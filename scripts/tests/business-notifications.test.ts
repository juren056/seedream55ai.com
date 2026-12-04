import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'business-notices-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const {
  user,
  config,
  credit,
  order,
  ticket,
  ticketMessage,
  aiTask,
  notificationEvent,
  systemNotification,
} = await import('../../src/config/db/schema');
const { eq, sql } = await import('drizzle-orm');
const events = await import('../../src/core/notifications/events');
const reconcile = await import('../../src/core/notifications/reconcile');
const service = await import('../../src/modules/notifications/service');
const { observeAccountNotification } =
  await import('../../src/core/notifications/account-state');
const { watchBackgroundTask, settleBackgroundTaskNotices } =
  await import('../../src/core/notifications/task-watch');
for (const id of ['alice', 'bob', 'admin'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
await db()
  .insert(config)
  .values({
    name: 'system_notifications_enabled_at',
    value: new Date(Date.now() - 60000).toISOString(),
  });
const paid = {
  userId: 'alice',
  type: 'payment_received' as const,
  sourceId: 'paid-1',
  payload: { amount: 400, currency: 'USD', reference: 'order-1' },
};
await Promise.all(
  Array.from({ length: 6 }, () => events.enqueueBusinessNotice(paid))
);
await Promise.all([
  events.deliverBusinessNotices(),
  events.deliverBusinessNotices(),
]);
let list = await service.listNotifications('alice');
assert.equal(list.total, 1);
assert.equal(list.items[0].payload.amount, 400);
assert.equal((await service.listNotifications('bob')).total, 0);
await assert.rejects(() => service.getNotification('bob', list.items[0].id));
await assert.rejects(() =>
  service.receiptNotification('bob', list.items[0].id)
);
await assert.rejects(() =>
  service.receiptNotification('alice', list.items[0].id, true)
);
assert.equal((await service.unreadNotifications('alice')).unread, 1);
await service.receiptNotification('alice', list.items[0].id);
await events.publishBusinessNotice(paid);
assert.equal((await service.unreadNotifications('alice')).unread, 0);
await assert.rejects(() =>
  events.enqueueBusinessNotice({
    ...paid,
    sourceId: 'unsafe',
    payload: { ...paid.payload, internalReason: 'secret' } as any,
  })
);

const now = new Date(),
  old = new Date(Date.now() - 86400000);
const lot = (id: string, credits: number, createdAt = now) => ({
  id,
  userId: 'alice',
  transactionNo: id,
  transactionType: 'grant',
  transactionScene: 'gift',
  credits,
  remainingCredits: credits,
  status: 'active',
  createdAt,
  updatedAt: createdAt,
});
await db()
  .insert(credit)
  .values([
    lot('historic', 100, old),
    lot('new-reward', 50),
    {
      ...lot('fragment-a', 3),
      transactionNo: 'restore:debit-no:a',
      metadata: JSON.stringify({ restoredFromConsumeId: 'debit' }),
    },
    {
      ...lot('fragment-b', 9),
      transactionNo: 'restore:debit-no:b',
      metadata: JSON.stringify({ restoredFromConsumeId: 'debit' }),
    },
    {
      ...lot('debit', -12),
      transactionNo: 'debit-no',
      transactionType: 'consume',
      status: 'reversed',
      metadata: JSON.stringify({ refundedCredits: 12 }),
    },
  ]);
await db().insert(order).values({
  id: 'paid-1',
  orderNo: 'order-1',
  userId: 'alice',
  status: 'paid',
  amount: 799,
  currency: 'usd',
  paymentAmount: 400,
  paymentCurrency: 'usd',
  discountAmount: 399,
  paymentProvider: 'stripe',
  checkoutInfo: '{}',
  paidAt: now,
  createdAt: now,
  updatedAt: now,
});
await db()
  .insert(ticket)
  .values({ id: 'ticket-1', userId: 'bob', title: 'Help' });
await db().insert(ticketMessage).values({
  id: 'reply-1',
  ticketId: 'ticket-1',
  userId: 'admin',
  role: 'admin',
  content: 'private reply',
  attachments: '[]',
  createdAt: now,
});
await reconcile.reconcileBusinessNotices();
await reconcile.reconcileBusinessNotices();
list = await service.listNotifications('alice');
assert.equal(
  list.items.filter((n: any) => n.eventType === 'credits_received').length,
  1
);
assert.equal(
  list.items.filter((n: any) => n.eventType === 'credits_refunded').length,
  1
);
assert.equal(
  list.items.find((n: any) => n.eventType === 'credits_refunded')?.payload
    .credits,
  12
);
assert(!list.items.some((n: any) => n.sourceId === 'historic'));
assert.equal(
  list.items.filter((n: any) => n.eventType === 'payment_received').length,
  1
);
assert.equal(
  (await service.listNotifications('bob')).items[0].eventType,
  'ticket_reply'
);
assert.equal((await service.listNotifications('admin')).total, 0);
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'tasks' })).total,
  0
);
assert.equal(
  (await service.listNotifications('alice', 1, { unread: true })).total,
  2
);
const state = {
  scope: 'generation' as const,
  status: 'restricted',
  until: new Date(Date.now() + 3600000).toISOString(),
  reason: 'repeated_violations' as const,
};
await observeAccountNotification('alice', state);
await observeAccountNotification('alice', state);
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'account' })).total,
  1
);
await observeAccountNotification('alice', {
  ...state,
  status: 'active',
  until: null,
});
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'account' })).total,
  2
);

await db().insert(aiTask).values({
  id: 'background-task',
  userId: 'alice',
  mediaType: 'image',
  provider: 'test',
  model: 'test',
  prompt: 'private',
  status: 'processing',
});
assert.equal(await watchBackgroundTask('bob', 'background-task', true), false);
await watchBackgroundTask('alice', 'background-task', true);
await events.deliverBusinessNotices();
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'tasks' })).total,
  0
);
await db()
  .update(aiTask)
  .set({
    status: 'success',
    safetyStatus: 'review',
    safetyReviewStatus: 'pending',
  })
  .where(eq(aiTask.id, 'background-task'));
await settleBackgroundTaskNotices();
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'tasks' })).total,
  0
);
await db()
  .update(aiTask)
  .set({
    safetyStatus: 'allowed',
    safetyReviewStatus: 'not_required',
    taskInfo: JSON.stringify({ images: [{ imageUrl: '/test.png' }] }),
  })
  .where(eq(aiTask.id, 'background-task'));
await settleBackgroundTaskNotices();
await settleBackgroundTaskNotices();
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'tasks' })).total,
  1
);
await db().insert(aiTask).values({
  id: 'foreground-task',
  userId: 'alice',
  mediaType: 'image',
  provider: 'test',
  model: 'test',
  prompt: 'private',
  status: 'processing',
});
await watchBackgroundTask('alice', 'foreground-task', true);
await watchBackgroundTask('alice', 'foreground-task', false);
await db()
  .update(aiTask)
  .set({ status: 'success' })
  .where(eq(aiTask.id, 'foreground-task'));
await settleBackgroundTaskNotices();
assert.equal(
  (await service.listNotifications('alice', 1, { category: 'tasks' })).total,
  1
);

// Failure after the queue write leaves a recoverable event and cannot reset a receipt.
const retryId = await events.enqueueBusinessNotice({
  ...paid,
  sourceId: 'retry',
});
await db().run(
  sql.raw(
    'ALTER TABLE system_notification RENAME TO system_notification_test_backup'
  )
);
await events.deliverBusinessNotices();
const [failed] = await db()
  .select()
  .from(notificationEvent)
  .where(eq(notificationEvent.id, retryId));
assert.equal(failed.attempts, 1);
assert.equal(failed.deliveredAt, null);
await db().run(
  sql.raw(
    'ALTER TABLE system_notification_test_backup RENAME TO system_notification'
  )
);
await db()
  .update(notificationEvent)
  .set({ availableAt: new Date(0) })
  .where(eq(notificationEvent.id, retryId));
await events.deliverBusinessNotices();
assert.equal(
  (
    await db()
      .select()
      .from(systemNotification)
      .where(eq(systemNotification.id, retryId))
  ).length,
  1
);
const expiry = new Date(Date.now() + 86400000);
await db()
  .insert(credit)
  .values([
    { ...lot('expiring-a', 3), expiresAt: expiry },
    { ...lot('expiring-b', 9), expiresAt: expiry },
    { ...lot('exhausted', 10), remainingCredits: 0, expiresAt: expiry },
  ]);
await reconcile.reconcileExpiryNotices();
await reconcile.reconcileExpiryNotices();
await events.deliverBusinessNotices();
const expiring = (await db().select().from(systemNotification)).filter(
  (n: any) => n.eventType === 'credits_expiring'
);
assert.equal(expiring.length, 1);
assert.equal(JSON.parse(expiring[0].payload).credits, 12);
const { subscription } = await import('../../src/config/db/schema');
await db()
  .insert(subscription)
  .values({
    id: 'sub-1',
    subscriptionNo: 'sub-no',
    userId: 'alice',
    status: 'active',
    paymentProvider: 'stripe',
    subscriptionId: 'provider-sub',
    createdAt: new Date(Date.now() - 3000),
    updatedAt: new Date(Date.now() - 3000),
    currentPeriodEnd: new Date(Date.now() + 864000000),
  });
await reconcile.reconcileBusinessNotices();
await db()
  .update(subscription)
  .set({ status: 'pending_cancel', updatedAt: new Date(Date.now() - 2000) })
  .where(eq(subscription.id, 'sub-1'));
await reconcile.reconcileBusinessNotices();
await db()
  .update(subscription)
  .set({ status: 'active', updatedAt: new Date(Date.now() - 1000) })
  .where(eq(subscription.id, 'sub-1'));
await reconcile.reconcileBusinessNotices();
await reconcile.reconcileBusinessNotices();
assert.equal(
  (await db().select().from(systemNotification)).filter(
    (n: any) => n.eventType === 'subscription_changed'
  ).length,
  3
);
const { recordVerifiedPaymentResult } =
  await import('../../src/core/conversion/events');
await db()
  .insert(order)
  .values({
    id: 'failed-observation',
    orderNo: 'failure-no',
    userId: 'bob',
    status: 'created',
    amount: 799,
    currency: 'usd',
    paymentProvider: 'stripe',
    checkoutInfo: '{}',
    paymentSessionId: 'session-failed',
    checkoutResult: JSON.stringify({
      _adminStripe: {
        sessionId: 'session-failed',
        status: 'failed',
        originalAmount: 799,
        discountAmount: 399,
        payableAmount: 400,
        currency: 'usd',
        checkedAt: Date.now(),
      },
    }),
  });
await recordVerifiedPaymentResult('session-failed', {
  id: 'provider-event',
  type: 'payment_intent.payment_failed',
  created: Math.floor(Date.now() / 1000),
});
await reconcile.reconcileBusinessNotices();
assert.equal(
  (await db().select().from(systemNotification)).filter(
    (n: any) => n.eventType === 'payment_failed' && n.recipientId === 'bob'
  ).length,
  1
);
await db()
  .update(order)
  .set({ paymentSessionId: 'session-paid' })
  .where(eq(order.id, 'paid-1'));
await recordVerifiedPaymentResult('session-paid', {
  id: 'old-invoice-failure',
  type: 'invoice.payment_failed',
  created: Math.floor(Date.now() / 1000),
});
assert.equal(
  (await db().select().from(systemNotification)).filter(
    (n: any) => n.eventType === 'payment_failed' && n.sourceId === 'paid-1'
  ).length,
  0
);
console.log(
  'Business notifications passed: retry/concurrency dedupe, original charge refund total, no historic backfill, ownership, receipts, filters, state transitions, background results and moderation gate. Isolated SQLite only.'
);
