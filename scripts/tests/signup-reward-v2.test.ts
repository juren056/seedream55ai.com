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
const { user } = await import('../../src/config/db/schema');
const {
  grantForNewUser,
  grantGoogleVerificationReward,
  getBalance,
  welcomeRewardForGoogleLink,
} = await import('../../src/modules/credits/service');
const { withCreditCountry, observeCreditCountry } =
  await import('../../src/core/credit-geo');
const { config, credit } = await import('../../src/config/db/schema');
const { eq } = await import('drizzle-orm');
const { saveConfigs, getAdminConfigs, getCustomConfigs } =
  await import('../../src/modules/config/service');
const { registrationRewards, publicRegistrationRewards } =
  await import('../../src/lib/registration-rewards');
const { getRegistrationRewards } =
  await import('../../src/core/auth/registration-rewards');
for (const id of ['new', 'india', 'old', 'historical']) {
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
}
await withCreditCountry('IN', () => observeCreditCountry('india'));
for (const id of ['new', 'india', 'historical']) {
  await grantForNewUser({ userId: id, configs: {}, registration: true });
}
assert.equal(await getBalance('new'), 100);
assert.equal(await getBalance('india'), 0);
const [original] = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'historical'));
const priorReward = {
  ...original,
  id: 'historic-google-reward',
  transactionNo: 'google-verification-v2:historical',
  transactionScene: 'google_verification_v2',
  description: 'Google email verification reward',
  credits: 50,
  remainingCredits: 50,
};
await db().insert(credit).values(priorReward);
const before = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'historical'));
assert.equal(await getBalance('historical'), 150);
// A legacy positive DB value must not reactivate retirement.
await db()
  .insert(config)
  .values({ name: 'google_verification_reward_credits', value: '999' });
assert.equal((await getRegistrationRewards()).googleCredits, 0);
assert.equal(
  publicRegistrationRewards(
    registrationRewards({ google_verification_reward_credits: '999' })
  ).google_verification_reward_credits,
  '0'
);
assert.equal(
  (await getAdminConfigs()).google_verification_reward_credits,
  undefined
);
assert.ok(
  !(await getCustomConfigs()).some(
    (x) => x.key === 'google_verification_reward_credits'
  )
);
for (const id of ['new', 'india', 'old', 'historical']) {
  await Promise.all(
    Array.from({ length: 8 }, () => grantGoogleVerificationReward(id))
  );
  assert.equal(
    (await welcomeRewardForGoogleLink(id, {})).status,
    'unavailable'
  );
}
assert.equal(await getBalance('new'), 100);
assert.equal(await getBalance('india'), 0);
assert.equal(await getBalance('old'), 0);
assert.equal(await getBalance('historical'), 150);
assert.deepEqual(
  await db().select().from(credit).where(eq(credit.userId, 'historical')),
  before
);
await saveConfigs({
  registration_reward_credits: '240',
  registration_reward_valid_days: '14',
  google_verification_reward_credits: '75',
});
assert.deepEqual(await getRegistrationRewards(), {
  signupCredits: 240,
  googleCredits: 0,
  validDays: 14,
});
await db().insert(user).values({
  id: 'custom',
  name: 'custom',
  email: 'custom@example.test',
  emailVerified: true,
});
const start = Date.now();
await Promise.all(
  Array.from({ length: 8 }, () =>
    grantForNewUser({ userId: 'custom', configs: {}, registration: true })
  )
);
await grantGoogleVerificationReward('custom');
assert.equal(await getBalance('custom'), 240);
const entries = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'custom'));
assert.equal(entries.length, 1);
assert.ok(
  Math.abs(entries[0].expiresAt.getTime() - start - 14 * 86400000) < 10000
);
for (const value of ['0', '-1', '1.5', 'NaN'])
  await assert.rejects(
    saveConfigs({ registration_reward_credits: value }),
    /positive whole number/
  );
console.log(
  'PASS: Google reward retired despite legacy config and concurrent calls; historical 50 credits, remaining balance, expiry and ledger preserved; signup amount/validity/idempotency and India restriction retained.'
);
