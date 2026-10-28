import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

import { listPricingProducts, pricingCatalog } from '../../src/config/pricing';
import { StripeProvider } from '../../src/core/payment/stripe';
import { PaymentInterval, PaymentType } from '../../src/core/payment/types';
import {
  membershipOfferPrice,
  WELCOME_OFFER_MS,
  welcomeOfferView,
} from '../../src/lib/welcome-offer';

async function main() {
  process.env.DATABASE_PROVIDER = 'd1';
  const sql = new DatabaseSync(':memory:');
  sql.exec('PRAGMA foreign_keys=ON;CREATE TABLE user(id TEXT PRIMARY KEY)');
  sql.exec(
    readFileSync('drizzle/welcome-offer/0000_account_welcome_offer.sql', 'utf8')
  );
  class Statement {
    constructor(
      public query: string,
      public params: any[] = []
    ) {}
    bind(...params: any[]) {
      return new Statement(this.query, params);
    }
    execute() {
      const s = sql.prepare(this.query);
      const rows = s.columns().length ? s.all(...this.params) : [];
      if (!s.columns().length) s.run(...this.params);
      return { success: true, results: rows, meta: { changes: 1 } };
    }
    async all() {
      return this.execute();
    }
    async raw() {
      return this.execute().results.map((row) => Object.values(row));
    }
    async run() {
      return this.execute();
    }
  }
  (globalThis as any).__CF_ENV__ = {
    DB: { prepare: (q: string) => new Statement(q) },
  };
  const { ensureWelcomeOffer, readWelcomeOffer } =
    await import('../../src/modules/welcome-offers/service');
  sql.prepare('INSERT INTO user VALUES (?)').run('account-a');
  sql.prepare('INSERT INTO user VALUES (?)').run('account-b');
  const start = Date.now();
  assert.equal((await readWelcomeOffer('account-a', start)).state, 'preview');
  assert.equal(
    sql.prepare('SELECT count(*) AS n FROM welcome_offer').get()!.n,
    0,
    'Read-only pricing must not start a window'
  );
  const first = await ensureWelcomeOffer('account-a', start);
  assert.equal(first.state, 'active');
  assert.equal(first.expiresAt, start + WELCOME_OFFER_MS);
  assert.equal(
    (await ensureWelcomeOffer('account-a', start + 1000)).startsAt,
    start
  );
  assert.equal(
    (await ensureWelcomeOffer('account-a', start + WELCOME_OFFER_MS)).state,
    'expired'
  );
  const concurrent = await Promise.all(
    Array.from({ length: 8 }, (_, i) =>
      ensureWelcomeOffer('account-b', start + i)
    )
  );
  assert(concurrent.every((row) => row.startsAt === concurrent[0].startsAt));
  assert.equal(
    sql.prepare('SELECT count(*) AS n FROM welcome_offer').get()!.n,
    2
  );
  const preview = welcomeOfferView(null, start),
    active = welcomeOfferView(start, start),
    expired = welcomeOfferView(start, start + WELCOME_OFFER_MS);
  for (const product of listPricingProducts()) {
    const base = product.priceInCents;
    assert.equal(
      membershipOfferPrice(product, preview),
      product.membership ? Math.round(base / 2) : base
    );
    assert.equal(
      membershipOfferPrice(product, active),
      product.membership ? Math.round(base / 2) : base
    );
    assert.equal(membershipOfferPrice(product, expired), base);
  }
  assert.equal(
    membershipOfferPrice(pricingCatalog.starter_monthly, active),
    400
  );
  assert.equal(membershipOfferPrice(pricingCatalog.credits_boost, active), 299);
  assert.equal(
    membershipOfferPrice(pricingCatalog.creator_yearly_v2, active),
    10195
  );
  const params: any[] = [];
  const coupons = new Map<string, any>();
  const stripe = new StripeProvider({
    secretKey: 'fixture-only',
    publishableKey: 'fixture-only',
    allowPromotionCodes: true,
  });
  Object.defineProperty(stripe, 'client', {
    value: {
      coupons: {
        retrieve: async (id: string) => {
          if (!coupons.has(id))
            throw Object.assign(new Error('missing'), {
              code: 'resource_missing',
            });
          return coupons.get(id);
        },
        create: async (c: any, options: any) => {
          assert.equal(options.idempotencyKey, c.id);
          const coupon = { ...c, valid: true };
          coupons.set(c.id, coupon);
          return coupon;
        },
      },
      checkout: {
        sessions: {
          create: async (p: any) => {
            params.push(p);
            return {
              id: 'fixture-session',
              url: 'https://checkout.stripe.com/fixture',
              client_secret: 'fixture-client',
              expires_at: p.expires_at,
            };
          },
        },
      },
    },
  });
  const offer = {
    couponId: 'fixture-welcome50',
    amountOff: 399,
    expiresAt: Date.now() + WELCOME_OFFER_MS,
  };
  const order = {
    type: PaymentType.SUBSCRIPTION,
    price: { amount: 799, currency: 'usd' },
    description: 'Fixture membership',
    plan: { name: 'Starter', interval: PaymentInterval.MONTH },
    welcomeOffer: offer,
    successUrl: 'https://example.test/return',
  };
  await stripe.createPayment({ order });
  await stripe.createPayment({ order: { ...order, checkoutUi: 'embedded' } });
  assert.equal(coupons.size, 1);
  const coupon = coupons.get(offer.couponId);
  assert.equal(coupon.duration, 'once');
  assert.equal(coupon.amount_off, 399);
  assert.equal(coupon.redeem_by, Math.floor(offer.expiresAt / 1000));
  for (const p of params) {
    assert.equal(p.line_items[0].price_data.unit_amount, 799);
    assert.equal(p.line_items[0].price_data.recurring.interval, 'month');
    assert.deepEqual(p.discounts, [{ coupon: offer.couponId }]);
    assert.equal(p.allow_promotion_codes, undefined);
    assert(p.expires_at * 1000 > Date.now() + 30 * 60 * 1000);
  }
  assert.equal(params[1].ui_mode, 'embedded');
  await assert.rejects(
    () =>
      stripe.createPayment({
        order: {
          ...order,
          welcomeOffer: { ...offer, expiresAt: Date.now() - 1 },
        },
      }),
    /expired/i
  );
  await assert.rejects(
    () =>
      stripe.createPayment({
        order: { ...order, welcomeOffer: { ...offer, amountOff: 799 } },
      }),
    /invalid/i
  );
  coupons.set(offer.couponId, { ...coupon, duration: 'forever' });
  await assert.rejects(() => stripe.createPayment({ order }), /mismatch/);
  assert.equal(
    params.length,
    2,
    'Invalid or expired offers never create a checkout'
  );
  sql.prepare('DELETE FROM user WHERE id=?').run('account-a');
  assert.equal(
    sql.prepare('SELECT count(*) AS n FROM welcome_offer').get()!.n,
    1
  );
  console.log(
    'Welcome offer: durable 24h account boundary, concurrent/repeated login, expiry, pack exclusion, monthly/yearly pricing, rounding, coupon first-cycle/renewal, no stacking, hosted/embedded, invalid offers and cleanup passed. No real payment.'
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
