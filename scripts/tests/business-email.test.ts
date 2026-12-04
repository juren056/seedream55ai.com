import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { SQL } from 'drizzle-orm';
import { getTableConfig, SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';

// The production D1 adapter and ledger execute against an in-memory SQLite
// binding. No env files, external DBs, model endpoints or payment APIs are used.
process.env.DATABASE_PROVIDER = 'd1';
process.env.VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED = 'true';
process.env.AUTH_SECRET = 'fixture-only-secret-never-use-in-production';
process.env.VITE_APP_URL = 'https://fixtures.invalid';
const sqlite = new DatabaseSync(':memory:');
const schema = await import('../../src/config/db/schema');
const dialect = new SQLiteSyncDialect();
for (const value of Object.values({
  ...schema,
  ...(await import('../../src/config/db/system-notification-schema')),
  ...(await import('../../src/config/db/support-email-schema')),
})) {
  let table;
  try {
    table = getTableConfig(value as never);
  } catch {
    continue;
  }
  const columns = table.columns.map((column) => {
    let fallback = '';
    if (column.default instanceof SQL)
      fallback = ` DEFAULT ${dialect.sqlToQuery(column.default).sql}`;
    else if (column.default !== undefined)
      fallback = ` DEFAULT ${typeof column.default === 'string' ? `'${column.default.replaceAll("'", "''")}'` : Number(column.default)}`;
    return `"${column.name}" ${column.getSQLType()}${column.primary ? ' PRIMARY KEY' : ''}${column.isUnique ? ' UNIQUE' : ''}${fallback}`;
  });
  sqlite.exec(`CREATE TABLE "${table.name}" (${columns.join(',')})`);
  for (const index of table.indexes) {
    const config = index.config;
    if (config.columns.every((column) => 'name' in column))
      sqlite.exec(
        `CREATE ${config.unique ? 'UNIQUE ' : ''}INDEX "${config.name}" ON "${table.name}" (${config.columns.map((column) => `"${(column as { name: string }).name}"`).join(',')})`
      );
  }
}
class Statement {
  values: unknown[] = [];
  constructor(public query: string) {}
  bind(...values: unknown[]) {
    this.values = values;
    return this;
  }
  execute() {
    const statement = sqlite.prepare(this.query);
    const results = statement.all(...(this.values as never[]));
    return {
      results,
      success: true,
      meta: {
        changes: Number(sqlite.prepare('SELECT changes() AS n').get()!.n),
      },
    };
  }
  async all() {
    return this.execute();
  }
  async run() {
    return this.execute();
  }
  async raw() {
    const statement = sqlite.prepare(this.query);
    statement.setReturnArrays(true);
    return statement.all(...(this.values as never[]));
  }
  async first() {
    return this.execute().results[0] ?? null;
  }
}
(globalThis as any).__CF_ENV__ = {
  DB: {
    prepare: (query: string) => new Statement(query),
    async batch(statements: Statement[]) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const result = statements.map((statement) => statement.execute());
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  },
};

sqlite.exec('CREATE UNIQUE INDEX fixture_config_name ON config(name)');
const { db } = await import('../../src/core/db');
const { user, config, order, credit, subscription, userAccountState } = schema;
const { eq } = await import('drizzle-orm');
const { notificationEvent } =
  await import('../../src/config/db/system-notification-schema');
const { supportEmail } =
  await import('../../src/config/db/support-email-schema');
const { businessEmailStart, deliverBusinessEmails, renderBusinessEmail } =
  await import('../../src/core/email/business-delivery');
const { renderSupportEmailTemplate, businessEmailTemplateKind } =
  await import('../../src/lib/support-email-templates');
const { enqueueBusinessNotice, deliverBusinessNotices } =
  await import('../../src/core/notifications/events');
const { reconcileAccountRecoveryNotices } =
  await import('../../src/core/notifications/recovery');
const sent: any[] = [];
let mode: 'ok' | 'quota' | 'timeout' = 'ok';
globalThis.fetch = async (_url, options) => {
  assert.equal(_url, 'https://api.resend.com/emails');
  const body = JSON.parse(String(options?.body));
  if (mode === 'timeout') throw new Error('Ambiguous network failure');
  if (mode === 'quota')
    return Response.json({ error: 'quota' }, { status: 429 });
  sent.push({ body, key: (options?.headers as any)['Idempotency-Key'] });
  return Response.json({ id: 'mail-' + sent.length });
};
for (const [name, value] of Object.entries({
  resend_api_key: 'fixture',
  resend_sender_email: 'Support <support@example.test>',
  app_url: 'https://fixtures.invalid',
  app_name: 'Fixture',
}))
  await db().insert(config).values({ name, value });
for (const [id, locale] of [
  ['en', 'en'],
  ['zh', 'zh'],
  ['ja', 'ja'],
  ['es', 'es'],
  ['unverified', 'zh'],
])
  await db()
    .insert(user)
    .values({
      id,
      name: id,
      email: id + '@example.test',
      emailVerified: id !== 'unverified',
      locale,
    });
const start = await businessEmailStart();
const base = {
  userId: 'zh',
  type: 'account_status' as const,
  sourceId: 'ban',
  payload: { status: 'banned', reason: 'manual_review' as const, until: null },
};
await enqueueBusinessNotice({
  ...base,
  sourceId: 'historical',
  occurredAt: new Date(start.getTime() - 1000),
});
await deliverBusinessEmails();
assert.equal(sent.length, 0, 'No historical mail');
await enqueueBusinessNotice(base);
await Promise.all(Array.from({ length: 8 }, () => deliverBusinessEmails()));
assert.equal(sent.length, 1, 'Concurrent delivery sends once');
assert.match(sent[0].body.text, /UTC/);
assert.match(sent[0].body.text, /zh\/account-status/);
assert(!sent[0].body.text.includes('internal'));
await enqueueBusinessNotice({
  ...base,
  sourceId: 'duplicate-observer',
  occurredAt: new Date(Date.now() + 10),
});
await deliverBusinessEmails();
assert.equal(sent.length, 1, 'Audit and observed state do not double send');
await enqueueBusinessNotice({
  ...base,
  sourceId: 'restored',
  occurredAt: new Date(Date.now() + 20),
  payload: { status: 'active', until: null },
});
await deliverBusinessEmails();
assert.equal(sent.length, 2);
assert.match(sent[1].body.subject, /恢复/);
await enqueueBusinessNotice({
  ...base,
  userId: 'unverified',
  sourceId: 'skip',
});
await deliverBusinessEmails();
assert.equal(sent.length, 2);
const [sample] = await db()
  .select()
  .from(notificationEvent)
  .where(eq(notificationEvent.sourceId, 'ban'));
for (const locale of ['en', 'zh', 'ja', 'es'] as const) {
  const msg = await renderBusinessEmail(
    sample,
    locale,
    'Fixture',
    'https://fixtures.invalid'
  );
  assert(
    msg.body.includes(
      locale === 'en'
        ? 'https://fixtures.invalid/account-status'
        : `https://fixtures.invalid/${locale}/account-status`
    )
  );
  assert(!msg.body.includes('undefined'));
  assert(msg.subject.length > 10);
  for (const [eventType, payload] of [
    [
      'generation_status',
      {
        status: 'restricted',
        reason: 'repeated_violations',
        until: '2026-11-28T22:00:13.159Z',
      },
    ],
    ['generation_status', { status: 'active', until: null }],
    ['account_status', { status: 'suspended', until: null }],
    [
      'payment_received',
      { amount: 400, currency: 'USD', reference: 'unavailable-order' },
    ],
    [
      'subscription_changed',
      { status: 'pending_cancel', reference: 'unavailable-subscription' },
    ],
    ['ticket_reply', { reference: 'ticket-1' }],
  ] as const) {
    const rendered = await renderBusinessEmail(
      { ...sample, eventType, payload: JSON.stringify(payload) },
      locale,
      'Fixture',
      'https://fixtures.invalid'
    );
    const kind = businessEmailTemplateKind(eventType, payload)!;
    const preview = renderSupportEmailTemplate({
      kind,
      locale,
      appName: 'Fixture',
      appUrl: 'https://fixtures.invalid',
    });
    assert.equal(
      rendered.subject,
      preview.subject,
      'Real automatic renderer uses corresponding admin template'
    );
    assert.equal(rendered.body.split('\n\n')[1], preview.body.split('\n\n')[1]);
    assert(
      !/[〔〕{}]/.test(rendered.body),
      'Missing optional records never leave template placeholders'
    );
    assert(rendered.body.includes('UTC'));
    if (eventType === 'generation_status' && payload.status === 'restricted') {
      assert(
        rendered.body.indexOf('UTC') < rendered.body.indexOf('2026'),
        'Timezone appears before dates'
      );
      assert(
        !rendered.body.includes('2026/11/29'),
        'Mail retains explicit UTC; admin displays local time'
      );
    }
  }
}
await db()
  .insert(order)
  .values({
    id: 'order',
    orderNo: 'order-1',
    userId: 'en',
    status: 'paid',
    amount: 799,
    currency: 'usd',
    paymentAmount: 400,
    paymentCurrency: 'usd',
    discountAmount: 399,
    paymentProvider: 'stripe',
    checkoutInfo: '{}',
  });
await db()
  .insert(credit)
  .values({
    id: 'grant',
    userId: 'en',
    orderNo: 'order-1',
    transactionNo: 'grant-1',
    transactionType: 'grant',
    credits: 100,
    remainingCredits: 100,
    status: 'active',
    expiresAt: new Date(Date.now() + 86400000),
  });
await enqueueBusinessNotice({
  userId: 'en',
  type: 'payment_received',
  sourceId: 'order',
  payload: { reference: 'order-1', amount: 400, currency: 'USD' },
});
await deliverBusinessEmails();
const purchase = sent.at(-1).body.text;
assert.match(purchase, /4\.00/);
assert.match(purchase, /7\.99/);
assert.match(purchase, /3\.99/);
assert.match(purchase, /100/);
await db()
  .insert(subscription)
  .values({
    id: 'sub',
    subscriptionNo: 'sub-1',
    userId: 'es',
    status: 'pending_cancel',
    paymentProvider: 'stripe',
    subscriptionId: 'sub-fixture',
    amount: 799,
    currency: 'usd',
    planName: 'Fixture plan',
  });
await enqueueBusinessNotice({
  userId: 'es',
  type: 'subscription_changed',
  sourceId: 'sub:1',
  payload: {
    reference: 'sub-1',
    status: 'pending_cancel',
    until: new Date(Date.now() + 86400000).toISOString(),
  },
});
await deliverBusinessEmails();
assert.match(sent.at(-1).body.text, /Fixture plan/);
assert.match(sent.at(-1).body.text, /es\/settings\/billing/);
await enqueueBusinessNotice({
  userId: 'ja',
  type: 'ticket_reply',
  sourceId: 'reply1',
  payload: { reference: 'ticket-1' },
});
await deliverBusinessEmails();
assert.match(sent.at(-1).body.text, /サポート/);
assert.match(sent.at(-1).body.text, /ticketId=ticket-1/);
const before = sent.length;
await enqueueBusinessNotice({
  userId: 'en',
  type: 'credits_received',
  sourceId: 'reward',
  payload: { credits: 100 },
});
await deliverBusinessEmails();
assert.equal(sent.length, before, 'No reward/marketing mail');
mode = 'quota';
await enqueueBusinessNotice({
  userId: 'en',
  type: 'ticket_reply',
  sourceId: 'quota',
  payload: { reference: 'q' },
});
await deliverBusinessEmails();
const [queued] = await db()
  .select()
  .from(supportEmail)
  .where(eq(supportEmail.status, 'queued'));
assert.equal(queued.errorCode, 'http_429');
mode = 'ok';
await deliverBusinessEmails();
assert.equal(sent.length, before, 'No immediate quota retry');
await db()
  .update(supportEmail)
  .set({ completedAt: new Date(Date.now() - 3600001) })
  .where(eq(supportEmail.id, queued.id));
await deliverBusinessEmails();
assert.equal(sent.length, before + 1);
mode = 'timeout';
await enqueueBusinessNotice({
  userId: 'en',
  type: 'ticket_reply',
  sourceId: 'unknown',
  payload: { reference: 'u' },
});
await deliverBusinessEmails();
mode = 'ok';
await deliverBusinessEmails();
assert.equal(sent.length, before + 1, 'Unknown send is never replayed');
mode = 'quota';
await enqueueBusinessNotice({
  userId: 'es',
  type: 'ticket_reply',
  sourceId: 'changed-email',
  payload: { reference: 'changed' },
});
await deliverBusinessEmails();
await db()
  .update(user)
  .set({ email: 'replacement@example.test' })
  .where(eq(user.id, 'es'));
await db()
  .update(supportEmail)
  .set({ completedAt: new Date(Date.now() - 3600001) })
  .where(eq(supportEmail.status, 'queued'));
mode = 'ok';
const recipientBefore = sent.length;
await deliverBusinessEmails();
assert.equal(
  sent.length,
  recipientBefore,
  'Queued mail must not disclose details to an old email'
);
assert.equal(
  (
    await db()
      .select()
      .from(supportEmail)
      .where(eq(supportEmail.errorCode, 'recipient_changed'))
  ).length,
  1
);
await db()
  .insert(userAccountState)
  .values({
    userId: 'ja',
    status: 'suspended',
    suspendedUntil: new Date(Date.now() - 1000),
  });
await enqueueBusinessNotice({
  userId: 'ja',
  type: 'account_status',
  sourceId: 'suspended',
  payload: {
    status: 'suspended',
    until: new Date(Date.now() - 1000).toISOString(),
  },
});
await reconcileAccountRecoveryNotices();
assert.equal(
  (
    await db()
      .select()
      .from(userAccountState)
      .where(eq(userAccountState.userId, 'ja'))
  )[0].status,
  'active'
);
await deliverBusinessNotices();
assert.equal(
  (await db().select().from(credit)).length,
  1,
  'Mail never changes credits'
);
console.log(
  'PASS: four languages, new-event boundary, eight concurrent senders, semantic status dedup, purchase totals and grant expiry, subscription, support, unverified recipients, quota backoff, ambiguous delivery, offline account recovery, unchanged credit ledger.'
);
