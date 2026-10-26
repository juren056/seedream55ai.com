import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { mock } from 'node:test';

import {
  annualAnniversary,
  annualTrancheNo,
  currentAnnualTranche,
} from '../../src/lib/annual-credit-policy';
import {
  annualCronSignature,
  verifyAnnualCronSignature,
} from '../../src/lib/annual-cron-auth';

async function main() {
  process.env.DATABASE_PROVIDER = 'd1';
  const sqlite = new DatabaseSync(':memory:');
  for (const file of readdirSync('drizzle/d1')
    .filter((f) => f.endsWith('.sql'))
    .sort())
    sqlite.exec(readFileSync('drizzle/d1/' + file, 'utf8'));
  let failBatch = false;
  class Statement {
    constructor(
      public query: string,
      public params: unknown[] = []
    ) {}
    bind(...params: unknown[]) {
      return new Statement(this.query, params);
    }
    execute() {
      const stmt = sqlite.prepare(this.query);
      const params = this.params.map((v) =>
        v === undefined ? null : typeof v === 'boolean' ? Number(v) : v
      ) as Array<null | string | number>;
      const results = stmt.columns().length ? stmt.all(...params) : [];
      if (!stmt.columns().length) stmt.run(...params);
      return {
        success: true,
        results,
        meta: {
          changes: Number(
            (sqlite.prepare('SELECT changes() AS n').get() as { n: number }).n
          ),
        },
      };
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
  const binding = {
    prepare: (q: string) => new Statement(q),
    batch: async (statements: Statement[]) => {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map((statement, index) => {
          const result = statement.execute();
          if (failBatch && index === 0) throw new Error('injected D1 failure');
          return result;
        });
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  (globalThis as any).__CF_ENV__ = { DB: binding };
  const { fulfillAnnualD1, refundAnnualD1 } =
    await import('../../src/modules/payment/annual-d1');
  const { settleAnnualCreditTranches } =
    await import('../../src/modules/credits/annual');
  const start = new Date('2026-01-31T12:00:00Z'),
    end = new Date('2027-01-31T12:00:00Z');
  mock.timers.enable({ apis: ['Date'], now: start.getTime() });
  sqlite
    .prepare(
      `INSERT INTO user(id,name,email) VALUES ('annual-test-user','Annual test','annual@example.test')`
    )
    .run();
  const source = {
    id: 'annual-order',
    orderNo: 'ANNUAL-QA',
    userId: 'annual-test-user',
    userEmail: 'annual@example.test',
    status: 'created',
    amount: 9170,
    currency: 'usd',
    productId: 'starter_yearly_v2',
    productName: 'Starter',
    planName: 'Starter',
    creditsAmount: 400,
  };
  sqlite
    .prepare(
      `INSERT INTO "order"(id,order_no,user_id,status,amount,currency,product_id,product_name,plan_name,credits_amount,payment_type,payment_interval,payment_provider,checkout_info) VALUES (?,?,?,'created',9170,'usd','starter_yearly_v2','Starter','Starter',400,'subscription','year','stripe','{}')`
    )
    .run(source.id, source.orderNo, source.userId);
  const session = {
    paymentStatus: 'paid',
    subscriptionId: 'sub_annual_test',
    subscriptionInfo: { currentPeriodStart: start, currentPeriodEnd: end },
    paymentInfo: {
      paymentAmount: 9170,
      paymentCurrency: 'usd',
      transactionId: 'invoice_annual_initial',
      paymentUserId: 'cus_annual_test',
      invoiceUrl: 'https://invoice.stripe.com/test-example',
    },
    paymentResult: { id: 'session_annual_test' },
  };
  const count = (table: string) =>
    Number(
      (
        sqlite.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as {
          n: number;
        }
      ).n
    );
  const spendable = () =>
    Number(
      (
        sqlite
          .prepare(
            `SELECT COALESCE(SUM(remaining_credits),0) AS n FROM credit WHERE transaction_type='grant' AND status='active' AND expires_at>?`
          )
          .get(Date.now()) as { n: number }
      ).n
    );
  const row = () =>
    sqlite
      .prepare('SELECT * FROM "order" WHERE order_no=?')
      .get(source.orderNo) as Record<string, any>;
  const mapRow = () => ({
    ...source,
    status: row().status,
    paymentResult: row().payment_result,
    paymentAmount: row().payment_amount,
  });
  failBatch = true;
  await assert.rejects(
    fulfillAnnualD1({ source, session, provider: 'stripe' }),
    /injected/
  );
  assert.equal(count('subscription'), 0);
  assert.equal(count('credit'), 0);
  assert.equal(row().status, 'created');
  failBatch = false;
  await fulfillAnnualD1({ source, session, provider: 'stripe' });
  assert.equal(count('subscription'), 1);
  assert.equal(
    (
      sqlite.prepare('SELECT payment_user_id FROM subscription').get() as {
        payment_user_id: string;
      }
    ).payment_user_id,
    'cus_annual_test'
  );
  assert.equal(count('credit'), 1);
  assert.equal(spendable(), 400);
  await Promise.all([
    fulfillAnnualD1({ source, session, provider: 'stripe' }),
    fulfillAnnualD1({ source, session, provider: 'stripe' }),
  ]);
  assert.equal(count('credit'), 1);
  assert.equal(spendable(), 400);
  assert.equal(
    annualAnniversary(start, 1).toISOString(),
    '2026-02-28T12:00:00.000Z'
  );
  assert.equal(
    annualAnniversary(start, 2).toISOString(),
    '2026-03-31T12:00:00.000Z'
  );
  assert.equal(
    annualAnniversary(new Date('2028-01-31T12:00:00Z'), 1).getUTCDate(),
    29
  );
  mock.timers.setTime(annualAnniversary(start, 1).getTime() - 1);
  await settleAnnualCreditTranches(source.userId);
  assert.equal(count('credit'), 1);
  mock.timers.setTime(annualAnniversary(start, 1).getTime());
  await Promise.all([
    settleAnnualCreditTranches(source.userId),
    settleAnnualCreditTranches(source.userId),
  ]);
  assert.equal(count('credit'), 2);
  assert.equal(spendable(), 400);
  // No carry-over for missed months. Only the current, unexpired month is issued.
  mock.timers.setTime(annualAnniversary(start, 4).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(count('credit'), 3);
  assert.equal(spendable(), 400);
  sqlite.prepare(`UPDATE subscription SET status='pending_cancel'`).run();
  mock.timers.setTime(annualAnniversary(start, 5).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(spendable(), 400);
  // Proportional refund adjusts unused current credits and future allotments.
  await refundAnnualD1(mapRow(), { amount: 9170, amount_refunded: 917 });
  assert.equal(spendable(), 360);
  await refundAnnualD1(mapRow(), { amount: 9170, amount_refunded: 917 });
  assert.equal(spendable(), 360);
  mock.timers.setTime(annualAnniversary(start, 6).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(spendable(), 360);
  await refundAnnualD1(mapRow(), { amount: 9170, amount_refunded: 1834 });
  assert.equal(spendable(), 320);
  await refundAnnualD1(mapRow(), { amount: 9170, amount_refunded: 917 });
  assert.equal(spendable(), 320);
  await refundAnnualD1(mapRow(), {
    amount: 9170,
    amount_refunded: 9170,
    refunded: true,
  });
  assert.equal(spendable(), 0);
  mock.timers.setTime(annualAnniversary(start, 7).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(spendable(), 0);
  // Late duplicate paid events cannot re-open a refunded order.
  await fulfillAnnualD1({ source, session, provider: 'stripe' });
  assert.equal(spendable(), 0);
  assert.equal(row().status, 'refunded');
  // Fresh paid annual renewal starts another monthly cycle; duplicate invoice is idempotent.
  const sub = sqlite.prepare('SELECT * FROM subscription').get() as Record<
    string,
    any
  >;
  const renewalSource = {
    ...source,
    subscriptionNo: sub.subscription_no,
    subscriptionId: sub.subscription_id,
  };
  mock.timers.setTime(end.getTime());
  const nextEnd = annualAnniversary(end, 12);
  const renewed = {
    ...session,
    subscriptionInfo: { currentPeriodStart: end, currentPeriodEnd: nextEnd },
    paymentInfo: {
      ...session.paymentInfo,
      transactionId: 'invoice_annual_renewal',
    },
  };
  await fulfillAnnualD1({
    source: renewalSource,
    session: renewed,
    provider: 'stripe',
    renewal: true,
  });
  assert.equal(spendable(), 400);
  await fulfillAnnualD1({
    source: renewalSource,
    session: renewed,
    provider: 'stripe',
    renewal: true,
  });
  assert.equal(spendable(), 400);
  assert.equal(currentAnnualTranche(start, end, end), null);
  assert.equal(
    annualTrancheNo(sub.subscription_no, end, 0),
    `annual:${sub.subscription_no}:${end.getTime()}:0`
  );
  const time = String(Date.now()),
    secret = 'test-only-annual-cron-key';
  const signature = await annualCronSignature(secret, time);
  assert(await verifyAnnualCronSignature(secret, time, signature));
  assert(!(await verifyAnnualCronSignature('wrong', time, signature)));
  assert(
    !(await verifyAnnualCronSignature(
      secret,
      time,
      signature,
      Date.now() + 61_000
    ))
  );
  mock.timers.reset();
  sqlite.close();
  console.log(
    'PASS annual D1 acceptance: atomic rollback, concurrent callbacks, month-end/leap-day boundaries, monthly expiry, missed-month handling, cancel-renewal entitlement, partial/full refund and replay, annual renewal, signed scheduler. In-memory database only; no paid calls.'
  );
}
void main();
