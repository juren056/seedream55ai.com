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
const { adminUserSearch, ipSearchMatcher, matchingCountryCodes } =
  await import('../../src/core/admin-user-search');
const { eq, count, and } = await import('drizzle-orm');
for (const [id, name, email, ip, country] of [
  [
    'alice-id',
    'Alice',
    'alice@example.test',
    '2800:860:703a:7fff:a070:fee9:53ac:13c',
    'CR',
  ],
  ['bob-id', 'Bob', 'bob@example.test', '2800:860:703a:7fff::2', 'CR'],
  [
    'neighbor-id',
    'Neighbor',
    'neighbor@example.test',
    '2800:860:703a:7ffe::1',
    'JP',
  ],
  ['v4-id', 'Literal 100%_Real', 'literal@example.test', '203.0.113.7', 'ES'],
  ['no-location', 'No location', 'missing@example.test', null, null],
  [
    'near-ip',
    'Nearby address',
    'near@example.test',
    '2800:860:703a:7fff:a070:fee9:53ac:13c0',
    'US',
  ],
] as const) {
  await db().insert(user).values({ id, name, email, emailVerified: true });
  if (ip)
    await db()
      .insert(userRegistrationLocation)
      .values({ userId: id, ipAddress: ip, countryCode: country });
}
async function search(term: string) {
  const where = await adminUserSearch(term);
  const rows = await db()
    .select({ id: user.id })
    .from(user)
    .leftJoin(
      userRegistrationLocation,
      eq(user.id, userRegistrationLocation.userId)
    )
    .where(where);
  const [total] = await db()
    .select({ n: count() })
    .from(user)
    .leftJoin(
      userRegistrationLocation,
      eq(user.id, userRegistrationLocation.userId)
    )
    .where(where);
  assert.equal(rows.length, total.n, 'Count/list consistency');
  return rows.map((row: { id: string }) => row.id).sort();
}
assert.deepEqual(await search('alice'), ['alice-id']);
assert.deepEqual(await search('  bob-id  '), ['bob-id']);
assert.deepEqual(await search('missing@example'), ['no-location']);
assert.deepEqual(
  await search('100%_'),
  ['v4-id'],
  'SQL wildcard characters match literally'
);
assert.deepEqual(await search("x' OR 1=1 --"), []);
assert.deepEqual(
  await search('2800:0860:703a:7fff:a070:fee9:53ac:013c'),
  ['alice-id'],
  'Equivalent IPv6 spelling'
);
assert.deepEqual(
  await search('2800:860:703a:7fff:a070:fee9:53ac:13c'),
  ['alice-id'],
  'Exact IP must not prefix-match another address'
);
assert.deepEqual(await search('2800:860:703a:7fff::/64'), [
  'alice-id',
  'bob-id',
  'near-ip',
]);
assert.deepEqual(await search('2800:860:703a:7fff'), [
  'alice-id',
  'bob-id',
  'near-ip',
]);
assert.deepEqual(await search('203.0.113.0/24'), ['v4-id']);
assert.deepEqual(await search('203.0.113.7'), ['v4-id']);
for (const term of ['CR', 'Costa Rica', '哥斯达黎加', 'コスタリカ'])
  assert.deepEqual(await search(term), ['alice-id', 'bob-id']);
for (const term of ['España', 'Espana', '西班牙', 'スペイン', 'ES'])
  assert.deepEqual(await search('country:' + term), ['v4-id']);
assert.deepEqual(await search('日本'), ['neighbor-id']);
assert.deepEqual(await search(''), [
  'alice-id',
  'bob-id',
  'near-ip',
  'neighbor-id',
  'no-location',
  'v4-id',
]);
for (const invalid of [
  '2800:860::/129',
  '203.0.113.0/33',
  '::/no',
  '::/64/1',
  'garbage',
])
  assert.equal(ipSearchMatcher(invalid), null);
assert.equal(ipSearchMatcher('::/0')!('203.0.113.7'), false);
assert.equal(ipSearchMatcher('::ffff:192.0.2.1')!('::ffff:c000:201'), true);
assert.ok(matchingCountryCodes('United').includes('US'));
// Large CIDR groups use one JSON parameter on D1, rather than exceeding its bind limit.
for (let i = 0; i < 120; i++) {
  await db()
    .insert(user)
    .values({
      id: 'large-' + i,
      name: 'Large',
      email: 'large' + i + '@example.test',
    });
  await db()
    .insert(userRegistrationLocation)
    .values({
      userId: 'large-' + i,
      ipAddress: '2001:db8:9999::' + (i + 1).toString(16),
      countryCode: 'GB',
    });
}
assert.equal((await search('2001:db8:9999::/48')).length, 120);
assert.equal((await search('UK')).length, 120);
assert.equal((await search('::/0')).length, 124);
console.log(
  'PASS actual D1/SQLite query results: name/email/ID/IP, IPv6 normalization and CIDR, IPv4 CIDR, four-language countries, wildcard/injection handling, missing metadata, consistent totals and >100 recipients; isolated fixture only'
);

assert.deepEqual(await search('id:bob-id'), ['bob-id']);
assert.deepEqual(await search('country:ES'), ['v4-id']);
assert.deepEqual(await search('country:'), []);
assert.deepEqual(await search('ip:203.0.113.0/24'), ['v4-id']);
