import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/core/db';
import type { StripeProvider } from '@/core/payment/stripe';
import { order, type Order } from '@/config/db/schema';
import {
  jsonRecord,
  type StripeOrderObservation,
} from '@/lib/admin-order-summary';

/** Separate display snapshot; never writes settlement status or grants credits. */
export async function syncStripeOrderObservation(
  source: Order,
  provider: StripeProvider,
  force = false,
  linkedIntentId?: string
) {
  const previous = jsonRecord(source.checkoutResult);
  const saved = previous._adminStripe as StripeOrderObservation | undefined;
  if (
    source.paymentProvider !== 'stripe' ||
    !source.paymentSessionId ||
    source.deletedAt
  )
    return source;
  if (
    ['paid', 'refunded', 'partially_refunded', 'disputed'].includes(
      source.status
    )
  )
    return source;
  if (
    !force &&
    saved &&
    (Date.now() - saved.checkedAt < 60_000 || saved.status === 'expired')
  )
    return source;
  const observation = await provider.observeOrder(
    source.paymentSessionId,
    linkedIntentId || saved?.paymentIntentId
  );
  if (observation.sessionId !== source.paymentSessionId)
    throw new Error('Stripe session mismatch');
  // Preserve an earlier decline when expiry has removed the PaymentIntent link.
  const next = {
    ...observation,
    failureCode: observation.failureCode || saved?.failureCode,
    declineCode: observation.declineCode || saved?.declineCode,
    riskLevel: observation.riskLevel || saved?.riskLevel,
    cancellationReason:
      observation.cancellationReason || saved?.cancellationReason,
  };
  const checkoutResult = JSON.stringify({ ...previous, _adminStripe: next });
  const [updated] = await db()
    .update(order)
    .set({ checkoutResult })
    .where(
      and(
        eq(order.id, source.id),
        eq(order.status, source.status),
        source.checkoutResult === null
          ? isNull(order.checkoutResult)
          : eq(order.checkoutResult, source.checkoutResult)
      )
    )
    .returning();
  // A concurrent fulfillment or fresher observation wins; never overwrite it.
  if (updated) return updated;
  const [latest] = await db()
    .select()
    .from(order)
    .where(eq(order.id, source.id))
    .limit(1);
  return latest || source;
}

export async function syncStripeOrderBySession(
  sessionId: string,
  provider: StripeProvider,
  linkedIntentId?: string
) {
  const [source] = await db()
    .select()
    .from(order)
    .where(
      and(
        eq(order.paymentProvider, 'stripe'),
        eq(order.paymentSessionId, sessionId),
        isNull(order.deletedAt)
      )
    )
    .limit(1);
  if (!source) return; // A shared Stripe account also emits other sites' orders.
  return syncStripeOrderObservation(source, provider, true, linkedIntentId);
}

export async function findStripeOrderSession(orderNo: string) {
  const [source] = await db()
    .select({ sessionId: order.paymentSessionId })
    .from(order)
    .where(
      and(
        eq(order.paymentProvider, 'stripe'),
        eq(order.orderNo, orderNo),
        isNull(order.deletedAt)
      )
    )
    .limit(1);
  return source?.sessionId || undefined;
}
