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
const { user } = await import('../../src/config/db/schema');
const {
  withCreditCountry,
  observeCreditCountry,
  freeCreditsBlocked,
  currentCountryBlocksRewards,
} = await import('../../src/core/credit-geo');
assert.equal(currentCountryBlocksRewards(), false);
assert.equal(withCreditCountry('in', currentCountryBlocksRewards), true);
assert.equal(withCreditCountry('US', currentCountryBlocksRewards), false);
const { grant, grantForNewUser, getBalance } =
  await import('../../src/modules/credits/service');
for (const id of ['india', 'allowed', 'admin'])
  await db()
    .insert(user)
    .values({ id, name: id, email: id + '@example.test', emailVerified: true });
await grant({ userId: 'india', credits: 7, scene: 'gift' });
await withCreditCountry('IN', () => observeCreditCountry('india'));
assert.equal(await freeCreditsBlocked('india'), true);
await withCreditCountry('US', () => observeCreditCountry('india'));
assert.equal(
  await freeCreditsBlocked('india'),
  true,
  'Country switch cannot restore promotion eligibility'
);
for (const scene of [undefined, 'gift', 'signup', 'reward', 'new_promotion'])
  await assert.rejects(
    grant({ userId: 'india', credits: 12, scene }),
    /Free credits/
  );
await grantForNewUser({
  userId: 'india',
  configs: { initial_credits_enabled: 'true', initial_credits_amount: '12' },
});
assert.equal(await getBalance('india'), 7, 'No historical clawback');
for (const scene of ['payment', 'subscription', 'renewal', 'refund'])
  await grant({ userId: 'india', credits: 10, scene });
assert.equal(
  await getBalance('india'),
  47,
  'Paid and refunded credits preserved'
);
await withCreditCountry('IN', async () => {
  await observeCreditCountry('admin');
  await grant({ userId: 'allowed', credits: 5, scene: 'gift' });
});
assert.equal(
  await getBalance('allowed'),
  5,
  'Admin geography must not be attributed to recipient'
);
await Promise.all([
  withCreditCountry('IN', async () => {
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(await freeCreditsBlocked('india'), true);
  }),
  withCreditCountry('US', async () => {
    assert.equal(await freeCreditsBlocked('allowed'), false);
  }),
]);
console.log(
  'PASS: all free scenes denied; historical balance, purchases, subscription renewals and refunds preserved; persisted denial and admin target isolation.'
);
const { order, referral } = await import('../../src/config/db/schema');
const { rewardPendingReferralAfterFirstPurchase } =
  await import('../../src/modules/payment/service');
await db()
  .insert(order)
  .values({
    id: 'geo-paid',
    orderNo: 'geo-paid',
    userId: 'india',
    status: 'paid',
    amount: 299,
    currency: 'usd',
    paymentProvider: 'stripe',
    checkoutInfo: '{}',
  });
await db()
  .insert(referral)
  .values({
    id: 'geo-referral',
    referrerId: 'allowed',
    referredUserId: 'india',
    rewardCredits: 10,
  });
await db().transaction(async (tx: any) => {
  await grant({ userId: 'india', credits: 20, scene: 'payment', tx });
  await rewardPendingReferralAfterFirstPurchase({
    tx,
    userId: 'india',
    userEmail: 'india@example.test',
    orderNo: 'geo-paid',
    paidAmount: 299,
  });
});
assert.equal(
  await getBalance('india'),
  67,
  'Paid fulfillment commits despite ineligible referral recipient'
);
assert.equal(
  await getBalance('allowed'),
  15,
  'Eligible referrer still rewarded'
);
console.log(
  'PASS: mixed-geography referral skips only ineligible recipient and paid credits commit.'
);
