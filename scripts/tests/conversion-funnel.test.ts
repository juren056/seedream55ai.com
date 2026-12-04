import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

import {
  summarizeConversion,
  type ConversionEventView,
} from '../../src/lib/conversion-report';

const start = Date.UTC(2026, 10, 1),
  now = start + 31 * 86400000;
const users = ['complete', 'direct', 'wrong-order', 'recent'].map((id, i) => ({
  id,
  email: `${id}@example.test`,
  createdAt: new Date(i === 3 ? now - 3600000 : start),
  source: null,
  method: null,
  country: null,
}));
let serial = 0;
const event = (
  userId: string,
  kind: string,
  hours: number
): ConversionEventView => ({
  id: String(++serial),
  userId,
  kind,
  reference: '',
  detail: '{}',
  occurredAt: new Date(start + hours * 3600000),
});
const events = [
  event('complete', 'first_generation', 1),
  event('complete', 'purchase_click', 2),
  event('complete', 'checkout', 3),
  event('complete', 'failed', 4),
  event('complete', 'paid', 5),
  event('complete', 'paid', 6),
  event('complete', 'login', 1),
  event('direct', 'checkout', 1),
  event('direct', 'paid', 2),
  event('wrong-order', 'purchase_click', 1),
  event('wrong-order', 'first_generation', 2),
  event('wrong-order', 'checkout', 3),
  event('wrong-order', 'paid', 200),
];
const result = summarizeConversion(users, events, 7, now);
assert.deepEqual(result.counts, [4, 2, 1, 1, 1]);
assert.equal(
  result.paidUsers,
  2,
  'Direct buyers count in overall conversion; repeated paid events do not inflate users'
);
assert.equal(result.matureUsers, 3);
assert.equal(result.maturePaidUsers, 2);
assert.equal(result.loginUsers, 1);
assert.equal(
  result.rows.find((u) => u.id === 'complete')?.paidAt,
  events[4].occurredAt
);
assert.deepEqual(summarizeConversion([], [], 7, now).counts, [0, 0, 0, 0, 0]);

const sql = new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE user(id TEXT PRIMARY KEY,created_at INTEGER);
CREATE TABLE session(id TEXT,user_id TEXT,created_at INTEGER);
CREATE TABLE "order"(id TEXT,user_id TEXT,order_no TEXT,payment_session_id TEXT,created_at INTEGER,paid_at INTEGER,status TEXT,deleted_at INTEGER,checkout_result TEXT);
CREATE TABLE ai_task(id TEXT,user_id TEXT,updated_at INTEGER,status TEXT,media_type TEXT,deleted_at INTEGER);
INSERT INTO user VALUES ('fixture',1000);
INSERT INTO session VALUES ('session1','fixture',2000);
INSERT INTO "order" VALUES ('order1','fixture','ORD1','cs1',3000,4000,'paid',NULL,NULL);
INSERT INTO ai_task VALUES ('task1','fixture',2500,'success','image',NULL),('task2','fixture',2600,'success','image',NULL),('failed','fixture',1500,'failed','image',NULL);`);
const migration = readFileSync('drizzle/d1/0001_conversion_events.sql', 'utf8');
sql.exec(migration);
sql.exec(migration);
assert.equal(
  sql.prepare('SELECT count(*) AS n FROM conversion_event').get()!.n,
  5,
  'Migration rerun is idempotent'
);
assert.equal(
  sql
    .prepare(
      "SELECT reference FROM conversion_event WHERE kind='first_generation'"
    )
    .get()!.reference,
  'task1'
);
assert.equal(
  sql
    .prepare("SELECT occurred_at FROM conversion_event WHERE kind='paid'")
    .get()!.occurred_at,
  4000
);
assert.equal(sql.prepare('SELECT status FROM "order"').get()!.status, 'paid');
assert.equal(sql.prepare('SELECT count(*) AS n FROM ai_task').get()!.n, 3);
assert.equal(
  sql
    .prepare(
      "SELECT count(*) AS n FROM conversion_event WHERE kind='purchase_click'"
    )
    .get()!.n,
  0,
  'Never invent historical clicks'
);
assert.equal(
  sql
    .prepare(
      "SELECT count(*) AS n FROM conversion_event WHERE json_extract(detail,'$.backfilled')=1"
    )
    .get()!.n,
  5
);
sql.close();
console.log(
  'PASS conversion cohorts, ordered funnel, direct purchase, window maturity, duplicate users, empty data, non-destructive and idempotent historical backfill.'
);

// Real Drizzle/D1 persistence, independent of authentication or provider services.
process.env.DATABASE_PROVIDER = 'd1';
const storage = new DatabaseSync(':memory:');
class Statement {
  constructor(
    public query: string,
    public params: any[] = []
  ) {}
  bind(...params: any[]) {
    return new Statement(this.query, params);
  }
  execute() {
    const s = storage.prepare(this.query);
    const rows = s.columns().length ? s.all(...this.params) : [];
    if (!s.columns().length) s.run(...this.params);
    return { success: true, results: rows, meta: { changes: 1 } };
  }
  async all() {
    return this.execute();
  }
  async run() {
    return this.execute();
  }
  async raw() {
    return this.execute().results.map((r) => Object.values(r));
  }
}
(globalThis as any).__CF_ENV__ = {
  DB: { prepare: (q: string) => new Statement(q) },
};
const { getTableConfig } = await import('drizzle-orm/sqlite-core');
const schema = await import('../../src/config/db/schema');
for (const table of [
  schema.user,
  schema.order,
  schema.aiTask,
  schema.conversionEvent,
  schema.userAcquisition,
  schema.userRegistrationLocation,
]) {
  const c = getTableConfig(table);
  storage.exec(
    `CREATE TABLE "${c.name}" (${c.columns.map((x) => `"${x.name}" ${x.getSQLType()}${x.name === 'id' ? ' PRIMARY KEY' : ''}`).join(',')})`
  );
}
const {
  recordConversion,
  recordGenerationConversion,
  recordOrderConversion,
  recordVerifiedPaymentResult,
} = await import('../../src/core/conversion/events');
await Promise.all(
  Array.from({ length: 8 }, () =>
    recordConversion({ id: 'signup:test', userId: 'test', kind: 'signup' })
  )
);
assert.equal(
  storage.prepare('SELECT count(*) n FROM conversion_event').get()!.n,
  1
);
storage.exec(
  `INSERT INTO ai_task(id,user_id,status,media_type) VALUES ('t1','test','processing','image')`
);
await recordGenerationConversion('t1');
assert.equal(
  storage.prepare('SELECT count(*) n FROM conversion_event').get()!.n,
  1
);
storage.exec(`UPDATE ai_task SET status='success' WHERE id='t1'`);
await recordGenerationConversion('t1');
await recordGenerationConversion('t1');
assert.equal(
  storage
    .prepare(
      "SELECT count(*) n FROM conversion_event WHERE kind='first_generation'"
    )
    .get()!.n,
  1
);
storage.exec(
  `INSERT INTO "order"(id,order_no,user_id,status,amount,currency,payment_provider,payment_session_id,paid_at,payment_amount) VALUES ('o1','ORD1','test','paid',799,'usd','stripe','cs1',4000,400)`
);
await recordOrderConversion('cs1');
await recordOrderConversion('cs1');
assert.equal(
  storage
    .prepare("SELECT count(*) n FROM conversion_event WHERE kind='paid'")
    .get()!.n,
  1
);
assert.equal(
  storage
    .prepare("SELECT occurred_at FROM conversion_event WHERE kind='paid'")
    .get()!.occurred_at,
  4000
);

await recordVerifiedPaymentResult('cs1', {
  id: 'evt_failed',
  type: 'payment_intent.payment_failed',
  created: 3,
});
await recordVerifiedPaymentResult('cs1', {
  id: 'evt_failed',
  type: 'payment_intent.payment_failed',
  created: 3,
});
assert.equal(
  storage
    .prepare(
      "SELECT count(*) n FROM conversion_event WHERE id='stripe:evt_failed'"
    )
    .get()!.n,
  1
);
assert.equal(
  storage
    .prepare(
      "SELECT occurred_at FROM conversion_event WHERE id='stripe:evt_failed'"
    )
    .get()!.occurred_at,
  3000
);
storage.exec(
  "INSERT INTO user(id,email,created_at) VALUES ('test','test@example.test',1000)"
);
const { conversionReport, userTimeline } =
  await import('../../src/modules/conversion/service');
const report = await conversionReport({
  from: new Date(0),
  to: new Date(10000),
  windowDays: 7,
  page: 1,
  search: '',
  source: '',
  country: '',
  method: '',
});
assert.equal(report.total, 1);
assert.equal(report.paidUsers, 1);
assert.equal(report.rows[0].email, 'test@example.test');
const timeline = await userTimeline('test', 1);
assert.equal(timeline?.total, 4);
assert.equal(await userTimeline('other-user', 1), null);
storage.exec('DROP TABLE conversion_event');
await assert.doesNotReject(() =>
  recordConversion({ id: 'missing-table', userId: 'test', kind: 'login' })
);
assert.equal(
  storage.prepare('SELECT status FROM "order"').get()!.status,
  'paid'
);
storage.close();
console.log(
  'PASS concurrent event deduplication, successful-image-only tracking, payment timestamp, and telemetry failure isolation.'
);
