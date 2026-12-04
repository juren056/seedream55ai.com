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
    return `"${column.name}" ${column.getSQLType()}${column.primary ? ' PRIMARY KEY' : ''}${fallback}`;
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
const { grant, getBalance } = await import('../../src/modules/credits/service');
const { createTask, updateTask, AITaskStatus } =
  await import('../../src/modules/ai-tasks/service');
const { getPromotionalBudgetLimits } =
  await import('../../src/core/ai/promotional-budget');
const { promotionalBudgetLimits } =
  await import('../../src/lib/promotional-budget');
assert.deepEqual(await getPromotionalBudgetLimits(), {
  taskLimit: -1,
  creditLimit: 1000,
});
for (const value of ['-2', '1.5', 'abc', '', '1000000001'])
  assert.throws(() =>
    promotionalBudgetLimits({ promotional_daily_task_limit: value })
  );
const now = Date.now();
for (const uid of ['free', 'paid', 'reward-user'])
  sqlite
    .prepare(
      'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
    )
    .run(uid, uid, uid + '@example.test', now, now);
await grant({ userId: 'free', credits: 2000, scene: 'signup_v2' });
await grant({ userId: 'paid', credits: 100, scene: 'payment' });
const make = (id: string, userId = 'free', costCredits = 10) =>
  createTask({
    id,
    userId,
    mediaType: 'image',
    provider: 'fixture',
    model: 'fixture',
    prompt: 'Fixture',
    costCredits,
  });
for (let i = 0; i < 40; i++) {
  const t = await make('attempt-' + i);
  await updateTask({ taskId: t.id, status: AITaskStatus.SUCCESS });
}
assert.equal(await getBalance('free'), 1600);
const { saveConfigs } = await import('../../src/modules/config/service');
const set = (key: string, value: string) => saveConfigs({ [key]: value });
await assert.rejects(
  () => set('promotional_daily_credit_limit', '-2'),
  /whole numbers/
);
await set('promotional_daily_task_limit', '0');
await assert.rejects(
  () => make('zero-tasks'),
  /Free generation is unavailable/
);
await set('promotional_daily_task_limit', '40');
await assert.rejects(
  () => make('count-capped'),
  /Free generation is unavailable/
);
await set('promotional_daily_task_limit', '-1');
await set('promotional_daily_credit_limit', '410');
const exact = await make('exact');
await updateTask({ taskId: exact.id, status: AITaskStatus.FAILED });
assert.equal(await getBalance('free'), 1600, 'failure refund unchanged');
await updateTask({ taskId: exact.id, status: AITaskStatus.FAILED });
assert.equal(await getBalance('free'), 1600);
await assert.rejects(
  () => make('over-budget'),
  /Free generation is unavailable/
);
assert(await make('paid-after-cap', 'paid'));
assert.equal(await getBalance('paid'), 90);
await set('promotional_daily_credit_limit', '0');
await assert.rejects(
  () => make('zero-credits'),
  /Free generation is unavailable/
);
await set('promotional_daily_credit_limit', '1000');
assert(await make('raised-budget'));
await assert.rejects(
  () => make('parallel-same-account'),
  /Free generation is unavailable/
);
await updateTask({ taskId: 'raised-budget', status: AITaskStatus.SUCCESS });
await set('promotional_daily_credit_limit', '-1');
assert(await make('unlimited', 'free', 1100));
await updateTask({ taskId: 'unlimited', status: AITaskStatus.FAILED });
const used = Number(
  sqlite
    .prepare(
      "SELECT sum(cost_credits) n FROM ai_task WHERE scene='promotional_budget'"
    )
    .get()!.n
);
await set('promotional_daily_credit_limit', String(used + 10));
for (const uid of ['race-a', 'race-b']) {
  sqlite
    .prepare(
      'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
    )
    .run(uid, uid, uid + '@example.test', now, now);
  await grant({ userId: uid, credits: 100, scene: 'gift' });
}
const race = await Promise.allSettled(
  ['race-a', 'race-b'].map((uid) => make('race-' + uid, uid))
);
assert.equal(
  race.filter((r) => r.status === 'fulfilled').length,
  1,
  'atomic global budget cannot overspend'
);
await set('promotional_daily_credit_limit', '-1');
await grant({
  userId: 'reward-user',
  credits: 100,
  scene: 'signup_v2',
  transactionNo: 'signup-v2:reward-user',
});
await grant({
  userId: 'reward-user',
  credits: 50,
  scene: 'google_verification_v2',
  transactionNo: 'google-verification-v2:reward-user',
});
await grant({
  userId: 'reward-user',
  credits: 100,
  scene: 'signup_v2',
  transactionNo: 'restore:old:refund',
});
await grant({
  userId: 'reward-user',
  credits: 12,
  scene: 'signup',
  transactionNo: 'signup:legacy',
});
const { listAdminGenerations } =
  await import('../../src/modules/admin-generations/service');
const result = await listAdminGenerations({});
assert.deepEqual(result.summary.rewards, {
  signupGrants: 1,
  signupCredits: 100,
  googleGrants: 1,
  googleCredits: 50,
  totalCredits: 150,
});
assert.equal(result.summary.budget.taskLimit, -1);
assert.equal(result.summary.budget.creditLimit, -1);
assert.equal(
  sqlite
    .prepare(
      "SELECT count(*) n FROM ai_task WHERE id IN ('count-capped','over-budget','parallel-same-account')"
    )
    .get()!.n,
  0
);
console.log(
  'PASS: >30 attempts, configurable task/credit caps, exact budget boundary, immediate setting changes, paid continuity, refund idempotency, concurrency guard and actual 100/50 reward stats excluding refunds/legacy.'
);
sqlite.close();
