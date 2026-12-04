import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'credit-geo-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const { user, userRegistrationLocation } =
  await import('../../src/config/db/schema');
const { withRegistrationLocation, registrationLocation } =
  await import('../../src/core/registration-location');
const { recordRegistrationLocation } =
  await import('../../src/modules/registration-location/service');
const { countryLabel } = await import('../../src/lib/country-label');
const { eq } = await import('drizzle-orm');
for (const id of ['in', 'jp', 'unknown', 'legacy'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test' });
await Promise.all([
  withRegistrationLocation('in', '192.0.2.10', async () => {
    await Promise.resolve();
    await recordRegistrationLocation('in');
  }),
  withRegistrationLocation('JP', '2001:db8::1', async () => {
    await Promise.resolve();
    await recordRegistrationLocation('jp');
  }),
]);
await withRegistrationLocation('US', '192.0.2.99', () =>
  recordRegistrationLocation('in')
);
await recordRegistrationLocation('unknown');
const rows: (typeof userRegistrationLocation.$inferSelect)[] = await db()
  .select()
  .from(userRegistrationLocation);
assert.equal(rows.length, 3);
assert.equal(rows.find((r) => r.userId === 'in')?.countryCode, 'IN');
assert.equal(rows.find((r) => r.userId === 'in')?.ipAddress, '192.0.2.10');
assert.equal(rows.find((r) => r.userId === 'jp')?.ipAddress, '2001:db8::1');
assert.equal(rows.find((r) => r.userId === 'unknown')?.countryCode, null);
assert.equal(
  rows.find((r) => r.userId === 'legacy'),
  undefined
);
assert.deepEqual(
  withRegistrationLocation('T1', '1.2.3.4,5.6.7.8', registrationLocation),
  { countryCode: null, ipAddress: null }
);
assert.deepEqual(
  withRegistrationLocation('XX', 'bad-ip', registrationLocation),
  { countryCode: null, ipAddress: null }
);
assert.equal(countryLabel('IN', 'en', 'Unknown'), 'India');
assert.equal(countryLabel(null, 'zh', 'Unknown'), 'Unknown');
await db().delete(user).where(eq(user.id, 'in'));
assert.equal(
  (
    await db()
      .select()
      .from(userRegistrationLocation)
      .where(eq(userRegistrationLocation.userId, 'in'))
  ).length,
  0
);
console.log(
  'PASS registration snapshots: IPv4/IPv6, immutable first record, concurrent context isolation, unknown/legacy, cascade deletion and country labels.'
);
