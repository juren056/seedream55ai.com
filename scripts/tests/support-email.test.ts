import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'support-mail-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
execFileSync(
  process.execPath,
  [
    'node_modules/drizzle-kit/bin.cjs',
    'push',
    '--config=drizzle.support-email.config.ts',
  ],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const { supportEmail } =
  await import('../../src/config/db/support-email-schema');
const { eq } = await import('drizzle-orm');
const service = await import('../../src/modules/support-email/service');
const { supportEmailFields } = await import('../../src/lib/support-email');
const realFetch = globalThis.fetch;
const actor = { id: 'admin', email: 'admin@example.test' };
const config = {
  resend_api_key: 'fixture-only',
  resend_sender_email: 'Support <support@example.test>',
};
const input = {
  requestId: randomUUID(),
  recipient: 'customer@example.test',
  subject: 'Account restored',
  body: 'Your account is active. <script>not HTML</script>',
};
let calls = 0;
let mode: 'success' | 'reject' | 'timeout' | 'server' | 'malformed' = 'success';
globalThis.fetch = (async (url, options) => {
  assert.equal(url, 'https://api.resend.com/emails');
  calls++;
  const message = JSON.parse(String(options?.body));
  assert.equal(message.reply_to, 'support@example.test');
  assert.equal(message.html, undefined);
  assert.equal(
    new Headers(options?.headers)
      .get('Idempotency-Key')
      ?.startsWith('support-email-'),
    true
  );
  if (mode === 'timeout')
    throw new Error('private secret must never be recorded');
  if (mode === 'reject')
    return Response.json(
      { message: 'private provider debug' },
      { status: 429 }
    );
  if (mode === 'server') return Response.json({}, { status: 500 });
  if (mode === 'malformed') return Response.json({}, { status: 200 });
  await new Promise((resolve) => setTimeout(resolve, 15));
  return Response.json({ id: 'provider-message-id' });
}) as typeof fetch;
try {
  const results = await Promise.all(
    Array.from({ length: 8 }, () =>
      service.sendSupportEmail(actor, input, config)
    )
  );
  assert.equal(calls, 1, 'Concurrent submissions must send once');
  assert(results.some((r) => r.status === 'accepted'));
  const stored = await service.getSupportEmail(input.requestId);
  assert.equal(stored.status, 'accepted');
  assert.equal(stored.body, input.body);
  assert.equal(stored.providerId, 'provider-message-id');
  await service.sendSupportEmail(actor, input, config);
  assert.equal(calls, 1, 'Retry must return existing record');
  await assert.rejects(() =>
    service.sendSupportEmail(actor, { ...input, body: 'Different' }, config)
  );
  await assert.rejects(() =>
    service.sendSupportEmail({ ...actor, id: 'another' }, input, config)
  );
  assert.equal(calls, 1);
  for (const bad of [
    { ...input, recipient: 'a@example.test,b@example.test' },
    { ...input, subject: 'Subject\r\nBcc: a@example.test' },
    { ...input, body: '' },
    { ...input, body: 'x'.repeat(20001) },
  ])
    assert.equal(supportEmailFields.safeParse(bad).success, false);
  await assert.rejects(() =>
    service.sendSupportEmail(actor, { ...input, requestId: randomUUID() }, {})
  );
  assert.equal((await service.listSupportEmails(1)).total, 1);
  for (const state of ['reject', 'timeout', 'server', 'malformed'] as const) {
    mode = state;
    const next = { ...input, requestId: randomUUID() };
    const row = await service.sendSupportEmail(actor, next, config);
    assert.equal(row.status, state === 'reject' ? 'failed' : 'unknown');
    assert(!JSON.stringify(row).includes('private'));
    const before: number = calls;
    await service.sendSupportEmail(actor, next, config);
    assert.equal(
      calls,
      before,
      'Unknown/failed requests must never auto-resend'
    );
  }
  const stale = randomUUID();
  await db()
    .insert(supportEmail)
    .values({
      id: stale,
      actorId: actor.id,
      actorEmail: actor.email,
      recipient: input.recipient,
      sender: config.resend_sender_email,
      subject: 'Crash before completion',
      body: 'audit record',
      status: 'sending',
      createdAt: new Date(Date.now() - 120000),
    });
  assert.equal((await service.getSupportEmail(stale)).status, 'unknown');
  for (let i = 0; i < 7; i++)
    await db()
      .insert(supportEmail)
      .values({
        id: randomUUID(),
        actorId: actor.id,
        actorEmail: actor.email,
        recipient: input.recipient,
        sender: config.resend_sender_email,
        subject: `Pagination ${i}`,
        body: 'text',
        status: 'accepted',
        createdAt: new Date(),
      });
  const first = await service.listSupportEmails(1),
    second = await service.listSupportEmails(2);
  assert.equal(first.total, 13);
  assert.equal(first.items.length, 10);
  assert.equal(second.items.length, 3);
  assert(!('body' in first.items[0]));
  assert(
    !first.items.some((a: { id: string }) =>
      second.items.some((b: { id: string }) => a.id === b.id)
    )
  );
  // Failure after sending cannot cause a duplicate request on retry.
  const target = input.requestId;
  await db()
    .update(supportEmail)
    .set({
      status: 'sending',
      providerId: null,
      createdAt: new Date(Date.now() - 120000),
      completedAt: new Date(Date.now() - 120000),
    })
    .where(eq(supportEmail.id, target));
  const before: number = calls;
  assert.equal(
    (await service.sendSupportEmail(actor, input, config)).status,
    'unknown'
  );
  assert.equal(calls, before);
  const migration = readFileSync(
    'drizzle/support-email/0000_support_email_history.sql',
    'utf8'
  );
  assert(!/\b(DROP|ALTER|DELETE|UPDATE)\b/i.test(migration));
  console.log(
    'PASS: validation, exact-once concurrent send, immutable request, failure/timeout safety, audit persistence, pagination, additive migration. No real emails sent.'
  );
} finally {
  globalThis.fetch = realFetch;
}
