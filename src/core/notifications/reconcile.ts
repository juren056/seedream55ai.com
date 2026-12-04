import { and, asc, desc, eq, gt, gte, isNull, lte, or, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import {
  config,
  credit,
  generationFeedback,
  order,
  subscription,
  ticket,
  ticketMessage,
  userStatusAudit,
} from '@/config/db/schema';
import { notificationEvent } from '@/config/db/system-notification-schema';
import { unpackStatusReason } from '@/lib/account-status-view';
import { adminOrderSummary } from '@/lib/admin-order-summary';
import { noticeGrantKind } from '@/lib/system-notifications';

import {
  deliverBusinessNotices,
  enqueueBusinessNotice,
  type BusinessNoticeInput,
} from './events';

const startKey = 'system_notifications_enabled_at';
/** Activation is persisted once; historical ledger rows do not become unread mail. */
export async function notificationStart() {
  const [row] = await db()
    .select()
    .from(config)
    .where(eq(config.name, startKey))
    .limit(1);
  if (row?.value) return new Date(row.value);
  const now = new Date(Math.floor(Date.now() / 1000) * 1000);
  await db()
    .insert(config)
    .values({ name: startKey, value: now.toISOString() })
    .onConflictDoNothing();
  const [saved] = await db()
    .select()
    .from(config)
    .where(eq(config.name, startKey))
    .limit(1);
  return new Date(saved.value);
}
function metadata(raw: string | null) {
  try {
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
}

/** Source ledgers are the durable fallback when an immediate notification write fails.
 * Cursor advances only after every queue insert succeeds. Overlap is harmless because IDs
 * are deterministic. Bounded keyset pages avoid scanning the full transaction history.
 */
export async function reconcileBusinessNotices(userId?: string) {
  const start = await notificationStart();
  const end = new Date();
  const send = (input: BusinessNoticeInput) => enqueueBusinessNotice(input);
  async function stream(
    name: string,
    table: any,
    timestamp: any,
    visit: (row: any) => Promise<unknown>,
    owner = table.userId,
    extra?: any
  ) {
    const key = `notification_cursor:${name}:${userId || 'all'}`;
    const [saved] = await db()
      .select({ value: notificationEvent.payload })
      .from(notificationEvent)
      .where(eq(notificationEvent.id, key))
      .limit(1);
    let cursor: { at: string; id: string; catchingUp?: boolean } = {
      at: start.toISOString(),
      id: '',
    };
    try {
      if (saved?.value) cursor = JSON.parse(saved.value);
    } catch {}
    if (saved?.value && !cursor.catchingUp)
      cursor = {
        at: new Date(
          Math.max(start.getTime(), new Date(cursor.at).getTime() - 3600000)
        ).toISOString(),
        id: '',
      };
    // A bounded run can resume after the last row, even at identical timestamps.
    for (let page = 0; page < 5; page++) {
      const at = new Date(cursor.at);
      const rows = await db()
        .select()
        .from(table)
        .where(
          and(
            gte(timestamp, start),
            lte(timestamp, end),
            or(
              gt(timestamp, at),
              and(eq(timestamp, at), gt(table.id, cursor.id))
            ),
            userId ? eq(owner, userId) : undefined,
            extra
          )
        )
        .orderBy(asc(timestamp), asc(table.id))
        .limit(100);
      for (const row of rows) {
        await visit(row);
        const field =
          name === 'credits' || name === 'replies' || name === 'status'
            ? 'createdAt'
            : 'updatedAt';
        cursor = {
          at: new Date(row[field]).toISOString(),
          id: row.id,
          catchingUp: true,
        };
      }
      if (rows.length < 100)
        cursor = { at: end.toISOString(), id: '', catchingUp: false };
      await db()
        .insert(notificationEvent)
        .values({
          id: key,
          recipientId: userId || '__system__',
          eventType: 'reconcile_cursor',
          category: 'internal',
          sourceId: name,
          payload: JSON.stringify(cursor),
          occurredAt: end,
          availableAt: end,
          deliveredAt: end,
        })
        .onConflictDoUpdate({
          target: notificationEvent.id,
          set: { payload: JSON.stringify(cursor), deliveredAt: end },
        });
      if (rows.length < 100) break;
    }
  }
  await stream('credits', credit, credit.createdAt, async (r) => {
    if (
      r.deletedAt ||
      r.transactionType !== 'grant' ||
      r.credits <= 0 ||
      r.transactionNo.startsWith('restore:') ||
      metadata(r.metadata).restoredFromConsumeId
    )
      return;
    await send({
      userId: r.userId,
      type: 'credits_received',
      sourceId: r.id,
      occurredAt: r.createdAt,
      payload: {
        grantKind: noticeGrantKind(r.transactionScene),
        credits: r.credits,
        until: r.expiresAt?.toISOString() || null,
        reference: r.transactionNo,
      },
    });
  });
  await stream('refunds', credit, credit.updatedAt, async (r) => {
    const amount = Number(metadata(r.metadata).refundedCredits);
    if (
      r.transactionType !== 'consume' ||
      !['reversed', 'partially_refunded'].includes(r.status) ||
      !Number.isSafeInteger(amount) ||
      amount <= 0
    )
      return;
    await send({
      userId: r.userId,
      type: 'credits_refunded',
      sourceId: r.id,
      occurredAt: r.updatedAt,
      payload: { credits: amount, reference: r.transactionNo },
    });
  });
  await stream('orders', order, order.updatedAt, async (r) => {
    const type = (
      {
        paid: 'payment_received',
        failed: 'payment_failed',
        canceled: 'payment_canceled',
        cancelled: 'payment_canceled',
        expired: 'payment_expired',
      } as const
    )[adminOrderSummary(r).status as 'paid'];
    if (!type) return;
    await send({
      userId: r.userId,
      type,
      sourceId: r.id,
      occurredAt: r.paidAt || r.updatedAt,
      payload: {
        reference: r.orderNo,
        ...(type === 'payment_received' &&
        Number.isSafeInteger(r.paymentAmount) &&
        r.paymentAmount >= 0 &&
        /^[a-z]{3}$/i.test(r.paymentCurrency || '')
          ? {
              amount: r.paymentAmount,
              currency: r.paymentCurrency.toUpperCase(),
            }
          : {}),
      },
    });
  });
  await stream(
    'status',
    userStatusAudit,
    userStatusAudit.createdAt,
    async (r) => {
      if (r.previousStatus === r.nextStatus) return;
      await send({
        userId: r.userId,
        type: r.scope === 'account' ? 'account_status' : 'generation_status',
        sourceId: r.id,
        occurredAt: r.createdAt,
        payload: {
          status: r.nextStatus,
          until: r.effectiveUntil?.toISOString() || null,
          reason: unpackStatusReason(r.reason).publicReasonCode,
        },
      });
    }
  );
  // Replies are owned by the ticket, not by the administrator who wrote them.
  if (!userId)
    await stream(
      'replies',
      ticketMessage,
      ticketMessage.createdAt,
      async (r) => {
        if (r.role !== 'admin') return;
        const [parent] = await db()
          .select({ userId: ticket.userId })
          .from(ticket)
          .where(eq(ticket.id, r.ticketId))
          .limit(1);
        if (parent)
          await send({
            userId: parent.userId,
            type: 'ticket_reply',
            sourceId: r.id,
            occurredAt: r.createdAt,
            payload: { reference: r.ticketId },
          });
      }
    );
  await stream(
    'subscription',
    subscription,
    subscription.updatedAt,
    async (r) => {
      if (r.deletedAt || (r.createdAt < start && r.updatedAt <= start)) return;
      const payload = {
        status: r.status,
        until: (r.canceledEndAt || r.currentPeriodEnd)?.toISOString() || null,
        reference: r.subscriptionNo,
      };
      const [previous] = await db()
        .select({ payload: notificationEvent.payload })
        .from(notificationEvent)
        .where(
          and(
            eq(notificationEvent.recipientId, r.userId),
            eq(notificationEvent.eventType, 'subscription_changed'),
            sql`json_extract(${notificationEvent.payload}, '$.reference') = ${r.subscriptionNo}`
          )
        )
        .orderBy(desc(notificationEvent.occurredAt))
        .limit(1);
      if (previous) {
        const p = metadata(previous.payload);
        if (p.status === payload.status && p.until === payload.until) return;
      }
      await send({
        userId: r.userId,
        type: 'subscription_changed',
        sourceId: `${r.id}:${r.updatedAt.getTime()}`,
        occurredAt: r.updatedAt,
        payload: {
          status: r.status,
          until: (r.canceledEndAt || r.currentPeriodEnd)?.toISOString() || null,
          reference: r.subscriptionNo,
        },
      });
    }
  );
  await stream(
    'feedback',
    generationFeedback,
    generationFeedback.updatedAt,
    async (r) => {
      if (!['needs_changes', 'rejected', 'rewarded'].includes(r.status)) return;
      await send({
        userId: r.userId,
        type: 'feedback_review',
        sourceId: `${r.id}:${r.status}:${r.updatedAt.getTime()}`,
        occurredAt: r.updatedAt,
        payload: {
          status: r.status,
          ...(r.ticketId ? { reference: r.ticketId } : {}),
        },
      });
    }
  );
  await deliverBusinessNotices(userId);
}

export async function safelyReconcileBusinessNotices(userId?: string) {
  try {
    await reconcileBusinessNotices(userId);
  } catch {
    console.warn('[notifications] source reconciliation deferred');
  }
}

/** Daily reminder candidates use existing expiry indexes and one id per source/deadline. */
export async function reconcileExpiryNotices(now = new Date()) {
  const deadline = new Date(now.getTime() + 3 * 86400000);
  const rows = await db()
    .select({
      userId: credit.userId,
      expiresAt: credit.expiresAt,
      credits: sql<number>`sum(${credit.remainingCredits})`,
    })
    .from(credit)
    .where(
      and(
        eq(credit.transactionType, 'grant'),
        eq(credit.status, 'active'),
        isNull(credit.deletedAt),
        gt(credit.remainingCredits, 0),
        gt(credit.expiresAt, now),
        lte(credit.expiresAt, deadline),
        sql`NOT EXISTS(SELECT 1 FROM notification_event e WHERE e.event_type='credits_expiring' AND e.recipient_id=${credit.userId} AND e.source_id=('expiry:' || ${credit.expiresAt}))`
      )
    )
    .groupBy(credit.userId, credit.expiresAt)
    .orderBy(asc(credit.expiresAt))
    .limit(1000);
  for (const r of rows)
    await enqueueBusinessNotice({
      userId: r.userId,
      type: 'credits_expiring',
      sourceId: `expiry:${r.expiresAt.getTime()}`,
      payload: { credits: Number(r.credits), until: r.expiresAt.toISOString() },
    });
  const subs = await db()
    .select()
    .from(subscription)
    .where(
      and(
        isNull(subscription.deletedAt),
        gt(subscription.currentPeriodEnd, now),
        lte(subscription.currentPeriodEnd, deadline),
        sql`NOT EXISTS(SELECT 1 FROM notification_event e WHERE e.event_type='subscription_ending' AND e.recipient_id=${subscription.userId} AND e.source_id=(${subscription.id} || ':' || ${subscription.currentPeriodEnd} || ':' || CASE WHEN ${subscription.canceledAt} IS NULL THEN 'renew' ELSE 'cancel' END))`
      )
    )
    .orderBy(asc(subscription.currentPeriodEnd))
    .limit(1000);
  for (const r of subs)
    if (['active', 'trialing', 'pending_cancel'].includes(r.status))
      await enqueueBusinessNotice({
        userId: r.userId,
        type: 'subscription_ending',
        sourceId: `${r.id}:${r.currentPeriodEnd.getTime()}:${r.canceledAt ? 'cancel' : 'renew'}`,
        payload: {
          status: r.canceledAt ? 'canceled' : r.status,
          until: r.currentPeriodEnd.toISOString(),
          reference: r.subscriptionNo,
        },
      });
}
