import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'seedream-notices-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const { user, userNotification, ticket, ticketMessage } =
  await import('../../src/config/db/schema');
const { eq } = await import('drizzle-orm');
const service = await import('../../src/modules/notifications/service');
for (const id of ['admin', 'alice', 'bob'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
const input = {
  requestId: randomUUID(),
  recipientId: 'alice',
  title: 'Policy reminder',
  body: 'Review this notice. <script>alert(1)</script>',
};
const first = await service.sendNotification('admin', input);
assert.equal(first.readAt, null);
assert.equal(first.acknowledgedAt, null);
await service.sendNotification('admin', input);
assert.equal((await service.listNotifications('alice')).total, 1);
assert.equal((await service.unreadNotifications('alice')).unread, 1);
assert.equal((await service.listNotifications('bob')).total, 0);
await assert.rejects(() => service.getNotification('bob', first.id));
await assert.rejects(() => service.receiptNotification('bob', first.id, true));
await assert.rejects(() =>
  service.appealNotification('bob', first.id, 'Please review this decision.')
);
await assert.rejects(() =>
  service.sendNotification('admin', {
    ...input,
    title: 'Changed body under same request',
  })
);
await assert.rejects(() =>
  service.sendNotification('admin', {
    ...input,
    requestId: randomUUID(),
    recipientId: 'missing',
  })
);
await assert.rejects(() =>
  service.sendNotification('admin', {
    ...input,
    requestId: randomUUID(),
    body: 'x'.repeat(5001),
  })
);
const read = await service.receiptNotification('alice', first.id);
assert(read.readAt);
assert.equal(read.acknowledgedAt, null);
assert.equal((await service.unreadNotifications('alice')).unread, 0);
const again = await service.receiptNotification('alice', first.id);
assert.equal(again.readAt?.getTime(), read.readAt?.getTime());
const ack = await service.receiptNotification('alice', first.id, true);
assert(ack.acknowledgedAt);
assert.equal(ack.readAt?.getTime(), read.readAt?.getTime());
assert.equal(
  (
    await service.receiptNotification('alice', first.id, true)
  ).acknowledgedAt?.getTime(),
  ack.acknowledgedAt.getTime()
);
await assert.rejects(() =>
  service.appealNotification('alice', first.id, 'short')
);
const appealed = await service.appealNotification(
  'alice',
  first.id,
  'Please review the moderation decision.'
);
await service.appealNotification(
  'alice',
  first.id,
  'Retry with an additional explanation.'
);
assert.equal((await db().select().from(ticket)).length, 1);
assert.equal((await db().select().from(ticketMessage)).length, 1);
assert.equal(
  (await db().select().from(ticketMessage))[0].content,
  'Please review the moderation decision.'
);
assert(appealed.appealTicketId);
assert(appealed.acknowledgedAt);
const second = await service.sendNotification('admin', {
  ...input,
  requestId: randomUUID(),
});
const withoutAck = await service.appealNotification(
  'alice',
  second.id,
  'I want to appeal without acknowledging agreement.'
);
assert.equal(withoutAck.acknowledgedAt, null);
assert(withoutAck.readAt);
for (let i = 0; i < 21; i++)
  await service.sendNotification('admin', {
    ...input,
    requestId: randomUUID(),
  });
assert.equal((await service.listNotifications('alice')).items.length, 20);
assert.equal((await service.listNotifications('alice', 2)).items.length, 3);
assert.equal(
  (
    await db()
      .select()
      .from(userNotification)
      .where(eq(userNotification.id, first.id))
  )[0].body,
  input.body
);
console.log(
  'Notifications: recipient isolation, idempotent send/receipts/appeals, immutable content, independent acknowledgement, pagination and validation passed. Isolated SQLite only.'
);
