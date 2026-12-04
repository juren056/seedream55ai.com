import { eq } from 'drizzle-orm';

import { db } from '@/core/db';
import { publishBusinessNotice } from '@/core/notifications/events';
import { aiTask, conversionEvent, order } from '@/config/db/schema';
import { adminOrderSummary } from '@/lib/admin-order-summary';

export type ConversionKind =
  | 'signup'
  | 'login'
  | 'first_generation'
  | 'purchase_click'
  | 'checkout'
  | 'paid'
  | 'failed'
  | 'canceled'
  | 'expired'
  | 'refunded';

/** Optional telemetry must never change the outcome of a business operation. */
export async function recordConversion(input: {
  id: string;
  userId: string;
  kind: ConversionKind;
  reference?: string;
  occurredAt?: Date;
  detail?: Record<string, string | number | boolean | null>;
}) {
  try {
    await db()
      .insert(conversionEvent)
      .values({
        ...input,
        occurredAt: input.occurredAt || new Date(),
        reference: input.reference || '',
        detail: JSON.stringify(input.detail || {}),
      })
      .onConflictDoNothing();
  } catch {
    console.warn('[conversion] event_storage_unavailable');
  }
}

export async function recordGenerationConversion(taskId: string) {
  try {
    const [task] = await db()
      .select({
        userId: aiTask.userId,
        status: aiTask.status,
        mediaType: aiTask.mediaType,
      })
      .from(aiTask)
      .where(eq(aiTask.id, taskId))
      .limit(1);
    if (task?.status === 'success' && task.mediaType === 'image')
      await recordConversion({
        id: `generation:${task.userId}`,
        userId: task.userId,
        kind: 'first_generation',
        reference: taskId,
      });
  } catch {
    console.warn('[conversion] generation_observation_unavailable');
  }
}

export async function recordOrderConversion(
  sessionId: string,
  orderNo?: string
) {
  try {
    const [row] = await db()
      .select()
      .from(order)
      .where(
        orderNo
          ? eq(order.orderNo, orderNo)
          : eq(order.paymentSessionId, sessionId)
      )
      .limit(1);
    if (!row) return;
    const summary = adminOrderSummary(row);
    const status = summary.status;
    if (!['paid', 'failed', 'canceled', 'expired', 'refunded'].includes(status))
      return;
    if (['paid', 'failed', 'canceled', 'expired'].includes(status))
      await publishBusinessNotice({
        userId: row.userId,
        type:
          status === 'paid'
            ? 'payment_received'
            : status === 'failed'
              ? 'payment_failed'
              : status === 'canceled'
                ? 'payment_canceled'
                : 'payment_expired',
        sourceId: row.id,
        occurredAt: row.paidAt || new Date(),
        payload: {
          reference: row.orderNo,
          ...(status === 'paid' &&
          row.paymentAmount !== null &&
          row.paymentCurrency
            ? {
                amount: row.paymentAmount,
                currency: row.paymentCurrency.toUpperCase(),
              }
            : {}),
        },
      });
    await recordConversion({
      id: `order:${row.id}:${status}`,
      userId: row.userId,
      kind: status as ConversionKind,
      reference: row.orderNo,
      occurredAt: status === 'paid' && row.paidAt ? row.paidAt : new Date(),
      detail: {
        source: 'server',
        originalAmount: summary.originalAmount,
        discountAmount: summary.discountAmount,
        payableAmount: summary.payableAmount,
        currency: summary.amountCurrency,
        timestampBasis: status === 'paid' ? 'payment' : 'observed',
      },
    });
  } catch {
    console.warn('[conversion] payment_observation_unavailable');
  }
}

/** Called only after Stripe signature verification and order/session association. */
export async function recordVerifiedPaymentResult(
  sessionId: string,
  event: { id: string; type: string; created: number }
) {
  try {
    const kinds: Record<string, ConversionKind> = {
      'payment_intent.payment_failed': 'failed',
      'payment_intent.canceled': 'canceled',
      'checkout.session.expired': 'expired',
      'checkout.session.async_payment_failed': 'failed',
      'invoice.payment_failed': 'failed',
    };
    const kind = kinds[event.type];
    if (!kind || !event.id || !Number.isFinite(event.created)) return;
    const [row] = await db()
      .select({
        id: order.id,
        status: order.status,
        userId: order.userId,
        orderNo: order.orderNo,
      })
      .from(order)
      .where(eq(order.paymentSessionId, sessionId))
      .limit(1);
    if (
      row &&
      !['paid', 'refunded', 'partially_refunded', 'disputed'].includes(
        row.status
      )
    )
      await publishBusinessNotice({
        userId: row.userId,
        type:
          kind === 'failed'
            ? 'payment_failed'
            : kind === 'canceled'
              ? 'payment_canceled'
              : 'payment_expired',
        sourceId: row.id,
        occurredAt: new Date(event.created * 1000),
        payload: { reference: row.orderNo },
      });
    if (row)
      await recordConversion({
        id: `stripe:${event.id}`,
        userId: row.userId,
        kind,
        reference: row.orderNo,
        occurredAt: new Date(event.created * 1000),
        detail: { source: 'stripe_webhook', timestampBasis: 'provider_event' },
      });
  } catch {
    console.warn('[conversion] verified_event_unavailable');
  }
}
