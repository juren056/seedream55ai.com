import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL = `file:.artifacts/purchase-activity-fixture-${Date.now()}.db`;
process.env.AUTH_SECRET = 'purchase-activity-test-only-not-production';
const client = createClient({ url: process.env.DATABASE_URL });
await client.execute(
  'CREATE TABLE user (id TEXT PRIMARY KEY, name TEXT NOT NULL)'
);
await client.execute(
  'CREATE TABLE "order" (id TEXT PRIMARY KEY, user_id TEXT, status TEXT, payment_type TEXT, payment_provider TEXT, payment_amount INTEGER, payment_result TEXT, product_id TEXT, updated_at INTEGER, deleted_at INTEGER)'
);
const now = Date.now();
const proof = JSON.stringify({
  object: 'checkout.session',
  livemode: true,
  payment_status: 'paid',
  amount_total: 1199,
});
for (const [i, status, amount, mode, ago, sku] of [
  [0, 'paid', 1199, true, 180000, 'starter_monthly'],
  [1, 'pending', 1199, true, 180000, 'starter_monthly'],
  [2, 'refunded', 1199, true, 180000, 'starter_monthly'],
  [3, 'paid', 0, true, 180000, 'starter_monthly'],
  [4, 'paid', 1199, false, 180000, 'starter_monthly'],
  [5, 'paid', 1199, true, 90000000, 'starter_monthly'],
  [6, 'paid', 1199, true, 180000, 'unknown_sku'],
] as const) {
  await client.execute({
    sql: 'INSERT INTO user VALUES (?,?)',
    args: [`user-${i}`, 'Ethan PrivateSurname'],
  });
  await client.execute({
    sql: 'INSERT INTO "order" VALUES (?,?,?,?,?,?,?,?,?,NULL)',
    args: [
      `order-${i}`,
      `user-${i}`,
      status,
      'subscription',
      'stripe',
      amount,
      mode ? proof : proof.replace('true', 'false'),
      sku,
      now - ago,
    ],
  });
}
const { listPurchaseActivity } =
  await import('../../src/modules/purchase-activity/service');
const rows = await listPurchaseActivity();
assert.equal(rows.length, 1);
assert.equal(rows[0].name, 'Et**');
assert.equal(rows[0].product, 'Starter');
assert.equal(rows[0].period, 'month');
assert.match(rows[0].key, /^[a-f0-9]{32}$/);
assert.deepEqual(Object.keys(rows[0]).sort(), [
  'key',
  'name',
  'paidAt',
  'period',
  'product',
]);
assert.ok(!JSON.stringify(rows).includes('PrivateSurname'));
assert.ok(!JSON.stringify(rows).includes('user-0'));
assert.ok(!JSON.stringify(rows).includes('order-0'));
client.close();
console.log(
  'PASS real SQLite service: eligibility, catalog allowlist, timestamp cutoff and public payload redaction'
);
