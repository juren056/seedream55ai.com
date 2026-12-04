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
for (const value of Object.values(schema)) {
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
const { user, credit, aiTask } = schema;
const { grant, consume, getBalance, revoke } =
  await import('../../src/modules/credits/service');
const { creditHistory, refundHistoryDetails } =
  await import('../../src/core/credits/history');
const { settleCreditRefund } = await import('../../src/core/credits/refunds');
const { updateTask, AITaskStatus } =
  await import('../../src/modules/ai-tasks/service');
const { eq } = await import('drizzle-orm');

async function setup(id: string, requested = 1) {
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
  const sources = [];
  for (const [i, amount] of [3, 1, 3, 1, 3, 1, 40].entries())
    sources.push(
      await grant({
        userId: id,
        credits: amount,
        scene: i % 2 ? 'signup_v2' : 'payment',
        orderNo: i % 2 ? '' : 'order-' + id,
        expiresAt: i % 2 ? null : new Date(Date.now() + 86400000),
      })
    );
  const debit = (
    await consume({
      userId: id,
      credits: requested * 12,
      scene: 'ai_generation',
    })
  ).consumedCredit;
  const task = {
    id: 'task-' + id,
    userId: id,
    mediaType: 'image',
    provider: 'fal',
    model: 'bytedance/seedream/v5.5/text-to-image',
    prompt: 'fixture',
    status: 'processing',
    costCredits: requested * 12,
    creditId: debit!.id,
    taskInfo: JSON.stringify({ creditId: debit!.id }),
    options: JSON.stringify({ num_images: requested }),
    scene: 'ai_generation',
  };
  await db().insert(aiTask).values(task);
  return { sources, debit: debit!, task };
}
const first = await setup('ordinary');
const before = await getBalance('ordinary');
await Promise.all(
  Array.from({ length: 8 }, () =>
    updateTask({ taskId: first.task.id, status: AITaskStatus.FAILED })
  )
);
assert.equal(await getBalance('ordinary'), before + 12);
await updateTask({ taskId: first.task.id, status: AITaskStatus.SUCCESS });
const view = await creditHistory({ userId: 'ordinary', pageSize: 100 });
const refunds = view.items.filter((r) => r.transactionScene === 'refund');
assert.equal(refunds.length, 1);
assert.equal(refunds[0].credits, 12);
assert.equal(refunds[0].balanceBefore, before);
assert.equal(refunds[0].balanceAfter, before + 12);
const lots = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'ordinary'));
const restored = lots.filter((r: any) =>
  r.transactionNo.startsWith('restore:')
);
assert.ok(restored.length > 1);
for (const r of restored) {
  const source = first.sources.find(
    (s) => s.id === JSON.parse(r.metadata).restoredFromCreditId
  )!;
  assert.equal(r.transactionScene, source.transactionScene);
  assert.equal(r.expiresAt?.getTime(), source.expiresAt?.getTime());
  assert.equal(r.orderNo, source.orderNo);
}
assert.equal(lots.find((r: any) => r.id === first.debit.id).credits, -12);
const byFragment = await creditHistory({
  search: restored[0].transactionNo,
  pageSize: 1,
});
assert.equal(byFragment.total, 1);
assert.equal(
  byFragment.items[0].credits,
  12,
  'search must include all source lots, not only matched fragment'
);
assert.equal(
  (await creditHistory({ userId: 'other', search: first.debit.transactionNo }))
    .total,
  0
);
const pages = [];
for (let page = 1; page <= view.total; page++)
  pages.push(
    ...(await creditHistory({ userId: 'ordinary', pageSize: 1, page })).items
  );
assert.equal(new Set(pages.map((r) => r.id)).size, view.total);
assert.equal(pages.filter((r) => r.transactionScene === 'refund').length, 1);

const partial = await setup('partial', 4);
await updateTask({
  taskId: partial.task.id,
  status: AITaskStatus.SUCCESS,
  taskResult: {
    images: [
      { imageUrl: 'https://fixture.test/1.png' },
      { imageUrl: 'https://fixture.test/2.png' },
    ],
  },
});
assert.equal(await getBalance('partial'), 52 - 24);
const partialView = await creditHistory({ userId: 'partial', pageSize: 100 });
assert.equal(
  partialView.items.find((r) => r.transactionScene === 'refund')?.credits,
  24
);
assert.equal(
  partialView.items.find((r) => r.id === partial.debit.id)?.credits,
  -48
);
await revoke(partial.debit.id);
assert.equal(
  await getBalance('partial'),
  28,
  'completed partial settlement cannot refund again'
);

const broken = await setup('rollback');
sqlite.exec(
  "CREATE TEMP TRIGGER fail_refund_terminal BEFORE UPDATE ON ai_task WHEN NEW.id='task-rollback' AND NEW.status='failed' BEGIN SELECT RAISE(ABORT,'fixture failure'); END"
);
await assert.rejects(
  updateTask({ taskId: broken.task.id, status: AITaskStatus.FAILED })
);
assert.equal(await getBalance('rollback'), 40);
assert.equal(
  (await creditHistory({ userId: 'rollback' })).items.filter(
    (r) => r.transactionScene === 'refund'
  ).length,
  0
);
assert.equal(
  sqlite.prepare('SELECT status FROM ai_task WHERE id=?').get(broken.task.id)!
    .status,
  'processing'
);
sqlite.exec('DROP TRIGGER fail_refund_terminal');
await updateTask({ taskId: broken.task.id, status: AITaskStatus.FAILED });
assert.equal(await getBalance('rollback'), 52);

// Legacy lots are projected into one event, without writing any historical data.
await db()
  .insert(user)
  .values({ id: 'legacy', name: 'Legacy', email: 'legacy@example.test' });
const legacyDebit = await grant({ userId: 'legacy', credits: 20 });
const ld = (await consume({ userId: 'legacy', credits: 12 })).consumedCredit!;
let running = 8;
for (const [index, value] of [3, 1, 3, 1, 3, 1].entries()) {
  await db()
    .insert(credit)
    .values({
      id: 'legacy-' + index,
      userId: 'legacy',
      transactionNo: `restore:${ld.transactionNo}:old-${index}`,
      transactionType: 'grant',
      transactionScene: 'gift',
      credits: value,
      remainingCredits: value,
      balanceBefore: running,
      balanceAfter: running + value,
      status: 'active',
      expiresAt: index % 2 ? null : new Date(Date.now() + 86400000),
      metadata:
        index === 0
          ? 'invalid'
          : JSON.stringify({ restoredFromConsumeId: ld.id }),
      createdAt: new Date(Date.now() + index),
    });
  running += value;
}
const snapshot = sqlite
  .prepare('SELECT * FROM credit WHERE user_id=? ORDER BY id')
  .all('legacy');
const legacyHistory = await creditHistory({ userId: 'legacy', pageSize: 100 });
const lr = legacyHistory.items.find((r) => r.transactionScene === 'refund')!;
assert.equal(lr.credits, 12);
assert.equal(lr.balanceBefore, 8);
assert.equal(lr.balanceAfter, 20);
assert.equal(lr.mixedExpiresAt, true);
assert.deepEqual(
  sqlite
    .prepare('SELECT * FROM credit WHERE user_id=? ORDER BY id')
    .all('legacy'),
  snapshot
);

// Existing expiry rules remain unchanged for each flow.
for (const preserve of [false, true]) {
  const item = await setup('expiry-' + preserve);
  const expired = Date.now() - 1000;
  for (const part of JSON.parse(item.debit.consumedDetail!))
    sqlite
      .prepare('UPDATE credit SET expires_at=? WHERE id=?')
      .run(expired, part.creditId);
  await settleCreditRefund({
    debitId: item.debit.id,
    preserveExpiredSources: preserve,
    task: { id: item.task.id, values: { status: 'failed' } },
  });
  const rows = sqlite
    .prepare(
      "SELECT * FROM credit WHERE user_id=? AND transaction_no LIKE 'restore:%'"
    )
    .all('expiry-' + preserve);
  for (const r of rows)
    assert.ok(
      preserve
        ? r.expires_at === expired
        : Number(r.expires_at) > Date.now() + 6 * 86400000
    );
  const event = (
    await creditHistory({ userId: 'expiry-' + preserve, pageSize: 100 })
  ).items.find((r) => r.transactionScene === 'refund')!;
  assert.equal(event.balanceAfter! - event.balanceBefore!, preserve ? 0 : 12);
}
const raced = await setup('terminal-race');
await Promise.all([
  updateTask({ taskId: raced.task.id, status: AITaskStatus.FAILED }),
  updateTask({
    taskId: raced.task.id,
    status: AITaskStatus.SUCCESS,
    taskResult: { images: [{ imageUrl: 'https://fixture.test/race.png' }] },
  }),
]);
const finalStatus = sqlite
  .prepare('SELECT status FROM ai_task WHERE id=?')
  .get(raced.task.id)!.status;
assert.equal(
  await getBalance('terminal-race'),
  finalStatus === 'failed' ? 52 : 40,
  'terminal state and money cannot disagree'
);
await updateTask({ taskId: raced.task.id, status: AITaskStatus.FAILED });
assert.equal(
  await getBalance('terminal-race'),
  finalStatus === 'failed' ? 52 : 40
);
console.log(
  'PASS: shared ordinary/batch settlement, eight concurrent failures, atomic rollback/retry, original debit, funding/expiry preservation, historical grouping before search/pagination, and user isolation.'
);

const detailBefore = sqlite.prepare('SELECT * FROM credit ORDER BY id').all();
const detailLots = await refundHistoryDetails(ld.id);
assert.equal(detailLots.length, 6);
assert.equal(
  detailLots.reduce((n, lot) => n + lot.credits, 0),
  12
);
assert.ok(
  detailLots.every(
    (lot) =>
      lot.sourceCreditId &&
      lot.transactionNo.startsWith(`restore:${ld.transactionNo}:`)
  )
);
assert.deepEqual(await refundHistoryDetails('missing'), []);
assert.deepEqual(await refundHistoryDetails(legacyDebit.id), []);
assert.deepEqual(
  sqlite.prepare('SELECT * FROM credit ORDER BY id').all(),
  detailBefore
);
console.log(
  'PASS read-only refund details: full legacy detailLots, totals, source identity, invalid IDs and no ledger mutation.'
);
