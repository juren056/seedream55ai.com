import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'refund-fixture-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const { user } = await import('../../src/config/db/schema');
const { grant, consume, revoke, getBalance } =
  await import('../../src/modules/credits/service');
const { creditHistory } = await import('../../src/core/credits/history');
await db().insert(user).values({
  id: 'sqlite-refund',
  name: 'Fixture',
  email: 'fixture@example.test',
});
await grant({
  userId: 'sqlite-refund',
  credits: 3,
  scene: 'signup_v2',
  expiresAt: new Date(Date.now() + 86400000),
});
await grant({
  userId: 'sqlite-refund',
  credits: 7,
  scene: 'payment',
  expiresAt: null,
});
const debit = (await consume({ userId: 'sqlite-refund', credits: 5 }))
  .consumedCredit!;
await revoke(debit.id);
await revoke(debit.id);
assert.equal(await getBalance('sqlite-refund'), 10);
const history = await creditHistory({ userId: 'sqlite-refund', pageSize: 100 });
const refund = history.items.filter((r) => r.transactionScene === 'refund');
assert.equal(refund.length, 1);
assert.equal(refund[0].credits, 5);
assert.equal(refund[0].balanceBefore, 5);
assert.equal(refund[0].balanceAfter, 10);
assert.equal(refund[0].mixedExpiresAt, true);
assert.equal((await creditHistory({ userId: 'another-user' })).total, 0);
console.log(
  'PASS: portable SQL refund transaction, idempotency, actual balance snapshots and grouped history.'
);
