import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  acquisitionTouch,
  isAcquisitionPage,
  nextAcquisition,
} from '../../src/lib/acquisition';
import {
  acquisitionCookieHeader,
  readAcquisition,
  signAcquisition,
} from '../../src/lib/acquisition-cookie';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(
    mkdtempSync(join(tmpdir(), 'seedream-acquisition-')),
    'test.db'
  ).replaceAll('\\', '/');
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { db } = await import('../../src/core/db');
const { user, userAcquisition } = await import('../../src/config/db/schema');
const { bindAcquisition, acquisitionMethod, acquisitionFilters } =
  await import('../../src/modules/acquisition/service');
const host = 'seedream55ai.com',
  secret = 'isolated-test-secret-not-production';
const start = new Date();
const first = nextAcquisition(
  null,
  {
    path: '/ja/blog/guide?email=secret@example.test',
    referrer: 'https://www.google.com/search?q=private',
    utm: {},
  },
  host,
  start
);
assert.equal(first.first.source, 'google');
assert.equal(first.first.path, '/ja/blog/guide');
assert.equal(first.first.referrerHost, 'www.google.com');
const tagged = nextAcquisition(
  first,
  {
    path: '/pricing',
    referrer: '',
    utm: {
      source: 'X',
      medium: 'social',
      campaign: 'nov_offer',
      content: 'post_a',
    },
  },
  host
);
const internal = nextAcquisition(
  tagged,
  { path: '/sign-up', referrer: 'https://seedream55ai.com/pricing', utm: {} },
  host
);
assert.deepEqual(internal.first, first.first);
assert.deepEqual(internal.last, tagged.last);
assert.equal(internal.currentPath, '/sign-up');
assert.equal(
  acquisitionTouch(
    { path: '/', utm: {}, referrer: 'https://accounts.google.com/' },
    host
  ).channel,
  'direct_unknown'
);
assert.equal(
  acquisitionTouch(
    { path: '/', utm: {}, referrer: 'https://google.com.evil.example/' },
    host
  ).channel,
  'referral'
);
assert.equal(
  acquisitionTouch(
    { path: '/', utm: {}, referrer: 'https://gemini.google.com/' },
    host
  ).channel,
  'ai'
);
assert.equal(
  acquisitionTouch(
    { path: '/', utm: {}, referrer: 'https://github.com/project' },
    host
  ).channel,
  'referral'
);
assert.equal(
  acquisitionTouch(
    { path: '/', utm: { source: 'Google', medium: 'CPC' }, referrer: '' },
    host
  ).channel,
  'paid'
);
assert.equal(isAcquisitionPage('/ja/settings/profile'), false);
assert.equal(isAcquisitionPage('/reset-password?token=private'), false);
const token = signAcquisition(internal, secret);
const request = new Request('https://' + host + '/api/auth/sign-up/email', {
  headers: { cookie: 'seedream_acquisition_v1=' + token },
});
assert.deepEqual(readAcquisition(request, secret), internal);
assert.equal(
  readAcquisition(request, secret, Date.now() + 31 * 86400000),
  null
);
assert.equal(readAcquisition(request, 'wrong-secret'), null);
assert.equal(
  readAcquisition(
    new Request(request.url, {
      headers: { cookie: 'seedream_acquisition_v1=' + token + 'forged' },
    }),
    secret
  ),
  null
);
assert(
  acquisitionCookieHeader(request, internal, secret).includes(
    'HttpOnly; SameSite=Lax'
  )
);
assert(acquisitionCookieHeader(request).includes('Max-Age=0'));
for (const id of ['alice', 'bob', 'legacy'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test' });
const alice = await bindAcquisition('alice', internal, 'google');
assert.equal(alice.source, 'x');
assert.equal(alice.signupMethod, 'google');
await bindAcquisition('alice', null, 'email');
const again = await bindAcquisition('alice', null, 'email');
assert.equal(again.source, 'x');
assert.equal(again.signupMethod, 'google');
const replay = await bindAcquisition('bob', internal, 'email');
assert.equal(replay.status, 'reused_cookie');
assert.equal(replay.source, 'direct_unknown');
const filtered = await db()
  .select()
  .from(userAcquisition)
  .where(
    acquisitionFilters(
      new URLSearchParams('source=x&campaign=nov_offer&channel=social')
    )
  );
assert.equal(filtered.length, 1);
assert.equal(
  acquisitionMethod(
    new Request('https://' + host + '/api/auth/callback/google')
  ),
  'google'
);
assert.equal(
  acquisitionMethod(
    new Request('https://' + host + '/api/auth/one-tap/callback')
  ),
  'google'
);
const expired = nextAcquisition(
  first,
  { path: '/zh', referrer: '', utm: {} },
  host,
  new Date(Date.now() + 31 * 86400000)
);
assert.notEqual(expired.visitorId, first.visitorId);
const { createClient } = await import('@libsql/client');
const cleanupClient = createClient({ url: process.env.DATABASE_URL! });
await cleanupClient.execute('PRAGMA foreign_keys = ON');
await cleanupClient.execute("DELETE FROM user WHERE id = 'bob'");
assert.equal(
  (
    await cleanupClient.execute(
      "SELECT user_id FROM user_acquisition WHERE user_id = 'bob'"
    )
  ).rows.length,
  0
);
cleanupClient.close();
console.log(
  'Acquisition: classification, first/last rules, privacy paths, signed cookie expiry/tampering, immutable binding, replay protection and combined filters passed. Isolated SQLite.'
);
