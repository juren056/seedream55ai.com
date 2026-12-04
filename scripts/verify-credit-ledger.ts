import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

import {
  calculateExpirationBalanceSnapshots,
  consume,
  CreditStatus,
  CreditTransactionType,
  grant,
} from '../src/modules/credits/service';

type Grant = {
  id: string;
  transactionNo: string;
  remainingCredits: number;
};

function createCreditTransaction(grants: Grant[]) {
  const inserted: Record<string, unknown>[] = [];
  let updateIndex = 0;

  const tx = {
    select(fields?: Record<string, unknown>) {
      return {
        from() {
          return {
            where() {
              // No country restriction for this isolated ledger fixture.
              if (fields?.userId) return { limit: async () => [] };
              if (fields?.total) {
                return Promise.resolve([
                  {
                    total: String(
                      grants.reduce(
                        (total, item) => total + item.remainingCredits,
                        0
                      )
                    ),
                  },
                ]);
              }

              let limited = false;
              const query = {
                orderBy() {
                  return query;
                },
                limit() {
                  limited = true;
                  return query;
                },
                for() {
                  return Promise.resolve(
                    limited
                      ? grants.filter((item) => item.remainingCredits > 0)
                      : []
                  );
                },
              };
              return query;
            },
          };
        },
      };
    },
    update() {
      return {
        set(values: { remainingCredits?: number }) {
          return {
            where() {
              if (typeof values.remainingCredits === 'number') {
                grants[updateIndex].remainingCredits = values.remainingCredits;
                updateIndex += 1;
              }
              return Promise.resolve();
            },
          };
        },
      };
    },
    insert() {
      return {
        values(value: Record<string, unknown>) {
          inserted.push(value);
          return Promise.resolve();
        },
      };
    },
  };

  return { tx, inserted };
}

async function verifySingleGrantBalanceSnapshot() {
  const fixture = createCreditTransaction([
    { id: 'grant-1', transactionNo: 'grant-no-1', remainingCredits: 20 },
  ]);

  const result = await consume({
    userId: 'user-1',
    credits: 4,
    scene: 'ai_task',
    tx: fixture.tx,
  });

  assert.equal(result.success, true);
  assert.equal(fixture.inserted.length, 1);
  assert.equal(fixture.inserted[0].credits, -4);
  assert.equal(fixture.inserted[0].remainingCredits, 16);
  assert.equal(fixture.inserted[0].balanceBefore, 20);
  assert.equal(fixture.inserted[0].balanceAfter, 16);
}

async function verifyMultipleGrantBalanceSnapshot() {
  const fixture = createCreditTransaction([
    { id: 'grant-1', transactionNo: 'grant-no-1', remainingCredits: 3 },
    { id: 'grant-2', transactionNo: 'grant-no-2', remainingCredits: 10 },
  ]);

  const result = await consume({
    userId: 'user-2',
    credits: 5,
    scene: 'ai_task',
    tx: fixture.tx,
  });

  assert.equal(result.success, true);
  assert.equal(fixture.inserted.length, 1);
  assert.equal(fixture.inserted[0].remainingCredits, 8);
  assert.equal(fixture.inserted[0].balanceBefore, 13);
  assert.equal(fixture.inserted[0].balanceAfter, 8);
}

async function verifyGrantBalanceSnapshot() {
  const fixture = createCreditTransaction([
    { id: 'grant-1', transactionNo: 'grant-no-1', remainingCredits: 16 },
  ]);

  await grant({
    userId: 'user-3',
    credits: 20,
    scene: 'gift',
    tx: fixture.tx,
  });

  assert.equal(fixture.inserted.length, 1);
  assert.equal(fixture.inserted[0].credits, 20);
  assert.equal(fixture.inserted[0].remainingCredits, 20);
  assert.equal(fixture.inserted[0].balanceBefore, 16);
  assert.equal(fixture.inserted[0].balanceAfter, 36);
}

async function verifyFailedTaskRestoration() {
  // Exercise the real production D1 SQL and rollback behavior, rather than a query-order mock.
  execFileSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/tests/refund-unification.test.ts'],
    { stdio: 'inherit' }
  );
}

function verifyExpirationSnapshots() {
  const snapshots = calculateExpirationBalanceSnapshots(12, [5, 3]);
  assert.deepEqual(snapshots, [
    { amount: 5, balanceBefore: 20, balanceAfter: 15 },
    { amount: 3, balanceBefore: 15, balanceAfter: 12 },
  ]);
}

await verifySingleGrantBalanceSnapshot();
await verifyMultipleGrantBalanceSnapshot();
await verifyGrantBalanceSnapshot();
await verifyFailedTaskRestoration();
verifyExpirationSnapshots();

console.log('Credit ledger verification passed.');
