import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { getTableConfig } from 'drizzle-orm/sqlite-core';
import Stripe from 'stripe';

import { StripeProvider } from '../../src/core/payment/stripe';
import {
  checkoutForStripeEvent,
  observeStripeCheckout,
} from '../../src/core/payment/stripe-order-observation';
import { adminOrderSummary } from '../../src/lib/admin-order-summary';

const base = {
  id: 'cs_fixture',
  object: 'checkout.session',
  status: 'open',
  payment_status: 'unpaid',
  mode: 'payment',
  amount_subtotal: 799,
  amount_total: 400,
  total_details: { amount_discount: 399 },
  currency: 'usd',
  payment_intent: 'pi_fixture',
};
let checkout: any = { ...base };
let intent: any = {
  id: 'pi_fixture',
  status: 'requires_payment_method',
  last_payment_error: { code: 'card_declined', decline_code: 'fraudulent' },
  latest_charge: { outcome: { risk_level: 'highest' } },
};
let invoice: any = {
  id: 'in_fixture',
  billing_reason: 'subscription_create',
  parent: { subscription_details: { subscription: 'sub_fixture' } },
  payments: {
    data: [{ is_default: true, payment: { payment_intent: 'pi_fixture' } }],
  },
};
let calls: string[] = [];
const client = {
  checkout: {
    sessions: {
      retrieve: async () => {
        calls.push('GET session');
        return checkout;
      },
      list: async (params: any) => ({
        data: params.subscription ? [{ id: 'cs_fixture' }] : [],
      }),
    },
  },
  paymentIntents: {
    retrieve: async () => {
      calls.push('GET intent');
      return intent;
    },
  },
  subscriptions: { retrieve: async () => ({ latest_invoice: 'in_fixture' }) },
  invoices: { retrieve: async () => invoice },
  invoicePayments: {
    list: async () => ({ data: [{ invoice: 'in_fixture' }] }),
  },
} as unknown as Stripe;
const source = {
  status: 'created',
  amount: 799,
  currency: 'usd',
  paymentProvider: 'stripe',
  checkoutResult: JSON.stringify(base),
  paymentAmount: null,
};
assert.deepEqual(
  [
    adminOrderSummary(source).originalAmount,
    adminOrderSummary(source).discountAmount,
    adminOrderSummary(source).payableAmount,
  ],
  [799, 399, 400]
);
let observation = await observeStripeCheckout(client, 'cs_fixture');
assert.equal(observation.status, 'failed');
assert.equal(observation.riskLevel, 'highest');
intent = { ...intent, status: 'canceled', cancellation_reason: 'automatic' };
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture')).status,
  'canceled'
);
checkout = { ...checkout, status: 'expired' };
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture')).status,
  'expired'
);
checkout = { ...checkout, status: 'complete', payment_status: 'paid' };
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture')).status,
  'paid'
);
checkout = {
  ...base,
  payment_intent: null,
  mode: 'subscription',
  subscription: 'sub_fixture',
};
intent.status = 'requires_payment_method';
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture')).status,
  'failed'
);
invoice.billing_reason = 'subscription_cycle';
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture')).status,
  'created',
  'Renewal declines must not taint initial purchase'
);
const event = {
  type: 'payment_intent.payment_failed',
  data: { object: { id: 'pi_fixture' } },
} as Stripe.Event;
assert.equal(
  await checkoutForStripeEvent(client, event),
  undefined,
  'Renewal event ignored by initial order observation'
);
invoice.billing_reason = 'subscription_create';
assert.equal(await checkoutForStripeEvent(client, event), 'cs_fixture');
const stale = {
  ...source,
  checkoutResult: JSON.stringify({ ...base, _adminStripe: observation }),
};
for (const state of ['paid', 'refunded', 'partially_refunded', 'disputed'])
  assert.equal(
    adminOrderSummary({ ...stale, status: state, paymentAmount: 400 }).status,
    state
  );
assert.equal(
  adminOrderSummary({
    ...source,
    amount: 0,
    checkoutResult: JSON.stringify({
      ...base,
      amount_total: 0,
      total_details: { amount_discount: 799 },
    }),
  }).payableAmount,
  0
);
assert.equal(
  adminOrderSummary({ ...source, checkoutResult: 'broken json' }).payableAmount,
  799
);
assert.equal(
  adminOrderSummary({
    ...source,
    paymentProvider: 'waffo',
    discountAmount: 100,
  }).payableAmount,
  699
);

const signingSecret = 'fixture-webhook-secret';
const verifier = new StripeProvider({
  secretKey: 'fixture-key',
  publishableKey: 'fixture-public',
  signingSecret,
});
for (const type of [
  'payment_intent.payment_failed',
  'payment_intent.canceled',
  'checkout.session.expired',
]) {
  const payload = JSON.stringify({
    id: 'evt_' + type,
    type,
    data: {
      object: type.startsWith('checkout')
        ? { ...base, status: 'expired' }
        : { id: 'pi_fixture' },
    },
  });
  const signature = new Stripe('fixture-key').webhooks.generateTestHeaderString(
    { payload, secret: signingSecret }
  );
  const verified = await verifier.getPaymentEvent({
    req: new Request('https://example.test/webhook', {
      method: 'POST',
      body: payload,
      headers: { 'stripe-signature': signature },
    }),
  });
  assert.equal(verified.eventResult.type, type);
  await assert.rejects(() =>
    verifier.getPaymentEvent({
      req: new Request('https://example.test/webhook', {
        method: 'POST',
        body: payload,
        headers: { 'stripe-signature': 'invalid' },
      }),
    })
  );
}

// Failed subscription Checkout can lack subscription/intent links until payment succeeds.
checkout = {
  ...base,
  mode: 'subscription',
  payment_intent: null,
  subscription: null,
  customer: 'cus_fixture',
  metadata: { order_no: 'fixture-order' },
};
invoice = {
  ...invoice,
  customer: 'cus_fixture',
  parent: {
    subscription_details: {
      subscription: 'sub_fixture',
      metadata: { order_no: 'fixture-order' },
    },
  },
};
const originalList = (client as any).checkout.sessions.list;
(client as any).checkout.sessions.list = async () => ({ data: [] });
assert.equal(
  await checkoutForStripeEvent(client, event, async (n) =>
    n === 'fixture-order' ? 'cs_fixture' : undefined
  ),
  'cs_fixture'
);
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture', 'pi_fixture')).status,
  'failed'
);
assert.equal(
  (await observeStripeCheckout(client, 'cs_fixture', 'pi_fixture'))
    .paymentIntentId,
  'pi_fixture'
);
checkout = { ...checkout, customer: 'cus_unrelated' };
assert.equal(
  await checkoutForStripeEvent(client, event, async () => 'cs_fixture'),
  undefined,
  'Reject metadata association to a different customer'
);
(client as any).checkout.sessions.list = originalList;

// Exercise real Drizzle compare-and-swap persistence against isolated SQLite.
process.env.DATABASE_PROVIDER = 'd1';
const sql = new DatabaseSync(':memory:');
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
    return this.execute().results.map((r) => Object.values(r));
  }
  async run() {
    return this.execute();
  }
}
(globalThis as any).__CF_ENV__ = {
  DB: { prepare: (q: string) => new Statement(q) },
};
const { order } = await import('../../src/config/db/schema');
const { syncStripeOrderObservation } =
  await import('../../src/modules/payment/order-observation');
const { db } = await import('../../src/core/db');
const table = getTableConfig(order);
sql.exec(
  `CREATE TABLE "${table.name}" (${table.columns.map((c) => `"${c.name}" ${c.getSQLType()}`).join(',')})`
);
sql
  .prepare(
    `INSERT INTO "${table.name}" (id,order_no,user_id,status,amount,currency,payment_provider,payment_session_id,checkout_result,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  )
  .run(
    'o1',
    'fixture-order',
    'u1',
    'created',
    799,
    'usd',
    'stripe',
    'cs_fixture',
    JSON.stringify(base),
    Date.now(),
    Date.now()
  );
const read = async () => (await db().select().from(order))[0];
let reads = 0;
const provider: any = {
  observeOrder: async () => {
    reads++;
    return { ...observation, checkedAt: Date.now() };
  },
};
const first = await syncStripeOrderObservation(await read(), provider);
assert.equal(
  first.status,
  'created',
  'A declined attempt cannot disable later fulfillment'
);
assert.equal(adminOrderSummary(first).status, 'failed');
await syncStripeOrderObservation(await read(), provider);
assert.equal(reads, 1, 'Cache avoids duplicate provider queries');
const concurrentSource = await read();
provider.observeOrder = async () => {
  sql
    .prepare(
      `UPDATE "${table.name}" SET status='paid',payment_amount=400 WHERE id='o1'`
    )
    .run();
  return { ...observation, status: 'expired' };
};
const afterRace = await syncStripeOrderObservation(
  concurrentSource,
  provider,
  true
);
assert.equal(afterRace.status, 'paid');
assert.equal(
  adminOrderSummary(afterRace).status,
  'paid',
  'Late failed notification cannot override a payment'
);
assert.equal(afterRace.paymentAmount, 400);
console.log(
  'PASS: 799/399/400 historical amounts, free/legacy/other-provider amounts; failed/canceled/expired/paid, renewal isolation, persisted retry-safe observations, cache and concurrent paid protection. No real payments.'
);
sql.close();
