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

const { db } = await import('../../src/core/db');
const { user, userRegistrationLocation } = schema;
const { freeCreditsBlocked } = await import('../../src/core/credit-geo');
const { networkPermanentlyDeniedRewards } =
  await import('../../src/core/credits/reward-policy');
const { grant, grantForNewUser, getBalance } =
  await import('../../src/modules/credits/service');
const { eq } = await import('drizzle-orm');
assert.equal(
  networkPermanentlyDeniedRewards('2800:0860:703a:7fff:0:0:0:1'),
  true
);
assert.equal(networkPermanentlyDeniedRewards('2800:860:703a:7ffe::1'), false);
assert.equal(networkPermanentlyDeniedRewards(''), false);
for (const id of ['legacy', 'new', 'neighbor']) {
  await db()
    .insert(user)
    .values({
      id,
      name: id,
      email: id + '@example.test',
      emailVerified: true,
      ip: 'network-v1:opaque-' + id,
    });
  await db()
    .insert(userRegistrationLocation)
    .values({
      userId: id,
      ipAddress:
        id === 'neighbor' ? '2800:860:703a:7ffe::1' : '2800:860:703a:7fff::123',
    });
}
// An already-issued reward is untouched by the new deny policy.
await db().insert(schema.credit).values({
  id: 'historic',
  userId: 'legacy',
  transactionNo: 'old-reward',
  transactionType: 'grant',
  transactionScene: 'signup_v2',
  credits: 28,
  remainingCredits: 28,
  status: 'active',
});
assert.equal(await freeCreditsBlocked('legacy'), true);
assert.equal(await freeCreditsBlocked('new'), true);
assert.equal(await freeCreditsBlocked('neighbor'), false);
for (const scene of [
  'gift',
  'signup_v2',
  'google_verification_v2',
  'reward',
  'referral',
  'new_promotion',
]) {
  await assert.rejects(
    grant({ userId: 'legacy', credits: 10, scene }),
    /Free credits/
  );
}
await grantForNewUser({ userId: 'new', configs: {}, registration: true });
assert.equal(await getBalance('new'), 0);
assert.equal(await getBalance('legacy'), 28);
await db().update(user).set({ ip: '8.8.8.8' }).where(eq(user.id, 'legacy'));
assert.equal(
  await freeCreditsBlocked('legacy'),
  true,
  'Changing current/legacy IP cannot bypass immutable registration snapshot'
);
for (const scene of [
  'payment',
  'subscription',
  'renewal',
  'refund',
  'seedream_55_image_pack',
])
  await grant({ userId: 'legacy', credits: 10, scene });
assert.equal(
  await getBalance('legacy'),
  68,
  'Image-pack credits use their separate balance'
);
assert.equal(
  sqlite
    .prepare(
      "SELECT sum(credits) n FROM credit WHERE user_id='legacy' AND transaction_type='grant'"
    )
    .get()!.n,
  78,
  'All purchased grants, including image packs, are retained'
);
await grant({ userId: 'neighbor', credits: 10, scene: 'gift' });
assert.equal(await getBalance('neighbor'), 10);
console.log(
  'PASS permanent /64 denial: existing/new users, every promotional scene, changed IP, neighboring network, historic balance, paid/subscription/refund preservation; isolated D1 adapter'
);

await grantForNewUser({ userId: 'neighbor', configs: {}, registration: true });
await db().insert(user).values({
  id: 'repeat',
  name: 'Repeat',
  email: 'repeat@example.test',
  emailVerified: true,
  ip: 'network-v1:repeat',
});
await db()
  .insert(userRegistrationLocation)
  .values({ userId: 'repeat', ipAddress: '2800:860:703a:7ffe::2' });
assert.equal(await freeCreditsBlocked('repeat'), true);
for (const scene of ['reward', 'referral', 'gift', 'new_promotion'])
  await assert.rejects(
    grant({ userId: 'repeat', credits: 10, scene }),
    /Free credits/
  );
await assert.rejects(
  grantForNewUser({ userId: 'repeat', configs: {}, registration: true }),
  /Free credits/
);
assert.equal(
  await freeCreditsBlocked('neighbor'),
  false,
  'Previously enrolled account remains eligible outside the permanent deny network'
);
await grant({ userId: 'repeat', credits: 10, scene: 'payment' });
assert.equal(
  await getBalance('repeat'),
  10,
  'Unrewarded duplicate can still purchase credits'
);
console.log(
  'PASS duplicate account denied all alternate promotional grants; signup still reaches atomic network guard; valid enrolled account and purchases preserved'
);
