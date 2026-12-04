import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DATABASE_PROVIDER = 'sqlite';
process.env.DATABASE_URL =
  'file:' +
  join(mkdtempSync(join(tmpdir(), 'status-notice-')), 'test.db').replaceAll(
    '\\',
    '/'
  );
process.env.AUTH_SECRET = 'status-test-only-secret-at-least-32-characters';
process.env.VITE_APP_URL = 'http://localhost:3000';
process.env.NODE_ENV = 'test';
execFileSync(
  process.execPath,
  ['node_modules/drizzle-kit/bin.cjs', 'push', '--config=drizzle.config.ts'],
  { env: process.env, stdio: 'pipe' }
);
const { eq } = await import('drizzle-orm');
const { db } = await import('../../src/core/db');
const { user, credit, account, session, userAccountState } =
  await import('../../src/config/db/schema');
const geo = await import('../../src/core/credit-geo');
const credits = await import('../../src/modules/credits/service');
for (const id of ['allowed', 'india', 'history', 'blocked', 'admin'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
await credits.grantForNewUser({
  userId: 'allowed',
  configs: {},
  registration: true,
});
await credits.grantForNewUser({
  userId: 'allowed',
  configs: {},
  registration: true,
});
await credits.grantGoogleVerificationReward('allowed');
await credits.grantGoogleVerificationReward('allowed');
assert.equal(await credits.getBalance('allowed'), 150);
const rows = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'allowed'));
assert.equal(rows.length, 2);
assert(
  rows.every(
    (r: typeof credit.$inferSelect) =>
      r.expiresAt && +r.expiresAt > Date.now() + 29 * 86400000
  )
);
await geo.withCreditCountry('IN', async () => {
  await geo.observeCreditCountry('india');
  await credits.grantForNewUser({
    userId: 'india',
    configs: {},
    registration: true,
  });
  await credits.grantGoogleVerificationReward('india');
});
assert.equal(await credits.getBalance('india'), 0);
await credits.grantForNewUser({
  userId: 'history',
  configs: {},
  registration: true,
});
await geo.withCreditCountry('IN', () => geo.observeCreditCountry('history'));
await geo.withCreditCountry('US', async () => {
  await geo.observeCreditCountry('history');
  await credits.grantGoogleVerificationReward('history');
});
assert.equal(
  await credits.getBalance('history'),
  100,
  'Existing awards remain; historical region blocks new Google bonus'
);
assert.equal(
  (await credits.welcomeRewardForGoogleLink('history', {})).status,
  'unavailable'
);
for (const scene of ['signup_v2', 'google_verification_v2'])
  await assert.rejects(
    credits.grant({ userId: 'india', scene, credits: 50 }),
    /Free credits/
  );
await credits.grant({ userId: 'india', scene: 'payment', credits: 12 });
assert.equal(await credits.getBalance('india'), 12);
const view = await import('../../src/lib/account-status-view');
const packed = view.packStatusReason(
  'PRIVATE IP AND INTERNAL RISK NOTES',
  'account_security'
);
assert.equal(
  view.unpackStatusReason(packed).publicReasonCode,
  'account_security'
);
assert.equal(
  view.unpackStatusReason('PRIVATE LEGACY NOTES').publicReasonCode,
  'manual_review'
);
const now = new Date(),
  future = new Date(+now + 60000),
  later = new Date(+now + 120000);
assert.equal(
  view.effectiveGenerationStatus(
    { status: 'restricted', restrictedUntil: future },
    later,
    now
  ).until,
  later.toISOString()
);
assert.equal(
  view.effectiveGenerationStatus(
    { status: 'banned', restrictedUntil: null },
    later,
    now
  ).status,
  'banned'
);
assert.equal(
  view.effectiveGenerationStatus(
    { status: 'restricted', restrictedUntil: new Date(+now - 1) },
    null,
    now
  ).status,
  'active'
);
const { changeUserStatuses, getUserStatusDetails } =
  await import('../../src/modules/account-status/service');
await changeUserStatuses({
  actorUserId: 'admin',
  userIds: ['blocked'],
  scope: 'account',
  accountStatus: 'banned',
  reasonCode: 'internal_secret_code',
  reason: 'PRIVATE IP AND INTERNAL RISK NOTES',
  publicReasonCode: 'account_security',
});
assert.equal(
  (await getUserStatusDetails('blocked')).account.reason,
  'PRIVATE IP AND INTERNAL RISK NOTES'
);
const access = await import('../../src/core/auth/status-access');
const cookie = await access.statusAccessCookie(
  'blocked',
  new Request('https://example.test')
);
assert(
  cookie.includes('HttpOnly') &&
    cookie.includes('Secure') &&
    cookie.includes('SameSite=Lax')
);
const req = new Request(
  'http://localhost:3000/api/account-status?userId=allowed',
  { headers: { cookie: cookie.split(';')[0] } }
);
assert.equal(await access.readStatusAccess(req), 'blocked');
assert.equal(
  await access.readStatusAccess(
    new Request(req.url, {
      headers: { cookie: cookie.replace(/\.[A-Za-z0-9_-]+;/, '.invalid;') },
    })
  ),
  null
);
const realNow = Date.now;
try {
  Date.now = () => realNow() + 16 * 60000;
  assert.equal(await access.readStatusAccess(req), null);
} finally {
  Date.now = realNow;
}
const getStatus = (
  (await import('../../src/routes/api/account-status')).Route.options.server!
    .handlers as { GET: (ctx: { request: Request }) => Promise<Response> }
).GET;
const unauth = await getStatus({ request: new Request(req.url) });
assert.equal(unauth.status, 401);
const response = await getStatus({ request: req });
assert.equal(response.status, 200);
assert(response.headers.get('cache-control')?.includes('no-store'));
const json = await response.json();
assert.equal(json.data.account.status, 'banned');
assert.equal(json.data.account.reason, 'account_security');
assert.equal(json.data.canGenerate, false);
assert.equal(json.data.limitedAccess, true);
assert(!JSON.stringify(json).includes('PRIVATE'));
assert(!JSON.stringify(json).includes('internal_secret_code'));
const { hashPassword } = await import('better-auth/crypto');
await db()
  .insert(account)
  .values({
    id: 'credential-blocked',
    userId: 'blocked',
    accountId: 'blocked',
    providerId: 'credential',
    password: await hashPassword('Test-password-123!'),
  });
const authHandler = (
  (await import('../../src/routes/api/auth/$')).Route.options.server!
    .handlers as { POST: (ctx: { request: Request }) => Promise<Response> }
).POST;
const signIn = (password: string) =>
  authHandler({
    request: new Request('http://localhost:3000/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({ email: 'blocked@example.test', password }),
    }),
  });
const wrong = await signIn('Wrong-password-123!');
assert(!wrong.headers.get('set-cookie')?.includes('seedream_status_access='));
const rejected = await signIn('Test-password-123!');
assert.equal(rejected.status, 403);
assert.equal((await rejected.json()).code, 'ACCOUNT_RESTRICTED');
assert(rejected.headers.get('set-cookie')?.includes('seedream_status_access='));
assert(
  !rejected.headers.get('set-cookie')?.includes('better-auth.session_token=')
);
assert.equal(
  (await db().select().from(session).where(eq(session.userId, 'blocked')))
    .length,
  0
);
const { getAuth } = await import('../../src/core/auth');
assert.equal(
  await getAuth().api.getSession({ headers: req.headers }),
  null,
  'Status-only capability grants no normal session'
);
await db()
  .update(userAccountState)
  .set({ status: 'suspended', suspendedUntil: new Date(Date.now() - 1000) })
  .where(eq(userAccountState.userId, 'blocked'));
const { getAccountAccessState } =
  await import('../../src/core/auth/account-access');
assert.equal((await getAccountAccessState('blocked')).status, 'active');
console.log(
  'PASS India/current/history reward restrictions, 100/50 idempotency and existing balances; public redaction, effective deadlines, private status API, verified blocked login, tamper/expiry and no session bypass.'
);
const { unpublishedLocaleTarget } =
  await import('../../src/config/locale/publication');
assert.equal(
  unpublishedLocaleTarget('/es/account-status'),
  null,
  'Status is a functional route in Spanish'
);
assert.equal(
  unpublishedLocaleTarget('/es/an-unpublished-article'),
  '/an-unpublished-article',
  'No expansion of Spanish indexed articles'
);
const { withStatusAuthAttempt, rememberBlockedStatusIdentity } = access;
const isolated = await Promise.all(
  ['first', 'second'].map((id) =>
    withStatusAuthAttempt(async () => {
      rememberBlockedStatusIdentity(id);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return id;
    })
  )
);
assert.deepEqual(
  isolated.map((v) => v.blockedUserId),
  ['first', 'second']
);
console.log(
  'PASS private Spanish functional route and concurrent identity isolation.'
);
const beforeRefund = await db()
  .select()
  .from(credit)
  .where(eq(credit.transactionNo, 'signup-v2:history'));
const debit = await credits.consume({
  userId: 'history',
  credits: 12,
  scene: 'image',
});
assert(debit.success && debit.consumedCredit);
assert.equal(await credits.getBalance('history'), 88);
await credits.revoke(debit.consumedCredit.id);
await credits.revoke(debit.consumedCredit.id);
assert.equal(
  await credits.getBalance('history'),
  100,
  'Regional reward restrictions must not block or duplicate refunds'
);
const refunded = await db()
  .select()
  .from(credit)
  .where(eq(credit.userId, 'history'));
const restoredLot = refunded.find((r: typeof credit.$inferSelect) =>
  r.transactionNo.startsWith('restore:')
);
assert(restoredLot);
assert.equal(restoredLot.transactionScene, 'signup_v2');
assert.equal(+restoredLot.expiresAt!, +beforeRefund[0].expiresAt!);
console.log(
  'PASS original signup-credit source, expiry and idempotent refunds remain available after historical regional restriction.'
);
