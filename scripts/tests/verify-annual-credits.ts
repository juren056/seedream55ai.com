import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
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
import {
  PAYMENT_NOTIFICATION_SETTINGS,
  paymentNotificationEndpoint,
} from '../../src/lib/payment-notification-config';
import { sendPaymentNotification } from '../../src/lib/payment-notification-delivery';
import { PAYMENT_NOTIFICATION_SAMPLE } from '../../src/lib/payment-notification-template';

async function main() {
  process.env.DATABASE_PROVIDER = 'd1';
  process.env.VITE_APP_URL = 'https://seedream55ai.com';
  process.env.CONFIG_ENCRYPTION_KEY = 'fixture-only-config-encryption';
  process.env.STRIPE_SECRET_KEY = 'sk_test_fixture';
  const signingKey = 'fixture-only-stripe-signing';
  process.env.STRIPE_SIGNING_SECRET = signingKey;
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
  const { getPricingProduct } = await import('../../src/config/pricing');
  const product = getPricingProduct(process.argv[2] ?? 'starter_yearly_v2');
  assert(product?.creditSchedule);
  const monthlyCredits = product.credits;
  const paymentAmount = product.priceInCents;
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
    amount: paymentAmount,
    currency: 'usd',
    productId: product.productId,
    productName: 'Starter',
    planName: 'Starter',
    creditsAmount: monthlyCredits,
  };
  sqlite
    .prepare(
      `INSERT INTO "order"(id,order_no,user_id,status,amount,currency,product_id,product_name,plan_name,credits_amount,payment_type,payment_interval,payment_provider,checkout_info) VALUES (?,?,?,'created',?,'usd',?,'Starter','Starter',?,'subscription','year','stripe','{}')`
    )
    .run(
      source.id,
      source.orderNo,
      source.userId,
      paymentAmount,
      product.productId,
      monthlyCredits
    );
  const session = {
    paymentStatus: 'paid',
    subscriptionId: 'sub_annual_test',
    subscriptionInfo: { currentPeriodStart: start, currentPeriodEnd: end },
    paymentInfo: {
      paymentAmount,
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
  assert.deepEqual(
    await fulfillAnnualD1({ source, session, provider: 'stripe' }),
    { orderNo: source.orderNo, recorded: true }
  );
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
  assert.equal(spendable(), monthlyCredits);
  const duplicateAnnual = await Promise.all([
    fulfillAnnualD1({ source, session, provider: 'stripe' }),
    fulfillAnnualD1({ source, session, provider: 'stripe' }),
  ]);
  assert(duplicateAnnual.every((outcome) => outcome && !outcome.recorded));
  assert.equal(count('credit'), 1);
  assert.equal(spendable(), monthlyCredits);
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
  assert.equal(spendable(), monthlyCredits);
  // No carry-over for missed months. Only the current, unexpired month is issued.
  mock.timers.setTime(annualAnniversary(start, 4).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(count('credit'), 3);
  assert.equal(spendable(), monthlyCredits);
  sqlite.prepare(`UPDATE subscription SET status='pending_cancel'`).run();
  mock.timers.setTime(annualAnniversary(start, 5).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(spendable(), monthlyCredits);
  // Proportional refund adjusts unused current credits and future allotments.
  await refundAnnualD1(mapRow(), {
    amount: paymentAmount,
    amount_refunded: paymentAmount / 10,
  });
  assert.equal(spendable(), monthlyCredits * 0.9);
  await refundAnnualD1(mapRow(), {
    amount: paymentAmount,
    amount_refunded: paymentAmount / 10,
  });
  assert.equal(spendable(), monthlyCredits * 0.9);
  mock.timers.setTime(annualAnniversary(start, 6).getTime());
  await settleAnnualCreditTranches(source.userId);
  assert.equal(spendable(), monthlyCredits * 0.9);
  await refundAnnualD1(mapRow(), {
    amount: paymentAmount,
    amount_refunded: paymentAmount / 5,
  });
  assert.equal(spendable(), monthlyCredits * 0.8);
  await refundAnnualD1(mapRow(), {
    amount: paymentAmount,
    amount_refunded: paymentAmount / 10,
  });
  assert.equal(spendable(), monthlyCredits * 0.8);
  await refundAnnualD1(mapRow(), {
    amount: paymentAmount,
    amount_refunded: paymentAmount,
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
  assert.equal(spendable(), monthlyCredits);
  await fulfillAnnualD1({
    source: renewalSource,
    session: renewed,
    provider: 'stripe',
    renewal: true,
  });
  assert.equal(spendable(), monthlyCredits);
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

  const { getAllConfigs, getAdminConfigs, saveConfigs } =
    await import('../../src/modules/config/service');
  const { handleWebhook, handleSubscriptionRenewal } =
    await import('../../src/modules/payment/service');
  const { notifyPaidOrder } =
    await import('../../src/modules/payment/notifications');
  const { wecom, feishu, sign, template } = PAYMENT_NOTIFICATION_SETTINGS;
  const fixtureConfigs = {
    [wecom]:
      'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=fixture-only-wecom',
    [feishu]:
      'https://open.feishu.cn/open-apis/bot/v2/hook/fixture-only-feishu',
    [sign]: 'fixture-only-feishu-signing',
    [template]: '{订单号}\n{订单类型} · {商品名称}\n{币种} {实收金额}',
  };
  await saveConfigs(fixtureConfigs);
  const admin = await getAdminConfigs();
  const stored = sqlite
    .prepare('SELECT value FROM config WHERE name = ?')
    .get(wecom);
  assert.match(String(stored?.value), /^enc:v1:/);
  assert.match(admin[wecom], /^••••••••/);
  await saveConfigs(admin);
  assert.equal((await getAllConfigs(true))[wecom], fixtureConfigs[wecom]);
  await assert.rejects(saveConfigs({ [template]: '{email}' }), /Unknown/);
  for (const invalid of [
    'http://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=fixture-only-wecom',
    'https://qyapi.weixin.qq.com.evil.invalid/cgi-bin/webhook/send?key=fixture-only-wecom',
    'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=fixture-only-wecom&key=another',
  ])
    assert.throws(
      () => paymentNotificationEndpoint('wecom', invalid),
      /Invalid/
    );

  const sends: { channel: string; message: string }[] = [];
  const transport = mock.method(
    globalThis,
    'fetch',
    async (url: string, options: RequestInit) => {
      const body = JSON.parse(String(options.body));
      assert.equal(options.redirect, 'manual');
      if (url === fixtureConfigs[wecom]) {
        assert.equal(body.msgtype, 'text');
        sends.push({ channel: 'wecom', message: body.text.content });
        return Response.json({
          errcode: body.text.content.includes('FAIL-QA') ? 93000 : 0,
        });
      }
      assert.equal(url, fixtureConfigs[feishu]);
      assert.equal(body.msg_type, 'text');
      assert.equal(
        body.sign,
        createHmac(
          'sha256',
          `${body.timestamp}\n${fixtureConfigs[sign]}`
        ).digest('base64')
      );
      sends.push({ channel: 'feishu', message: body.content.text });
      return Response.json({ code: 0 });
    }
  );
  try {
    for (const channel of ['wecom', 'feishu'] as const) {
      await sendPaymentNotification(
        channel,
        await getAllConfigs(true),
        PAYMENT_NOTIFICATION_SAMPLE,
        true
      );
    }
    assert.equal(sends.length, 2);
    assert(
      sends.every(({ message }) => message.startsWith('【测试 · TEST】\nDEMO-'))
    );
    assert.equal(count('payment_event'), 0);
    await saveConfigs({ [template]: '' });
    sends.length = 0;

    sqlite
      .prepare(
        `INSERT INTO "order" (id,order_no,user_id,status,amount,currency,product_id,product_name,payment_type,payment_provider,payment_session_id,checkout_info,credits_amount) VALUES ('pack-qa','PACK-QA',?,'created',999,'usd','mini','Mini','one-time','stripe','cs_pack_qa','{}',100)`
      )
      .run(source.userId);
    function signedCheckout(eventId: string, paymentStatus: 'paid' | 'unpaid') {
      const payload = JSON.stringify({
        id: eventId,
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_pack_qa',
            status: 'complete',
            payment_status: paymentStatus,
            amount_total: 499,
            currency: 'usd',
            customer_email: 'billing@example.test',
          },
        },
      });
      const time = Math.floor(Date.now() / 1000);
      const sig = createHmac('sha256', signingKey)
        .update(`${time}.${payload}`)
        .digest('hex');
      return new Request('https://seedream55ai.com/api/payment/notify/stripe', {
        method: 'POST',
        body: payload,
        headers: { 'stripe-signature': `t=${time},v1=${sig}` },
      });
    }
    const checkout = (id: string, status: 'paid' | 'unpaid' = 'paid') =>
      handleWebhook({ provider: 'stripe', req: signedCheckout(id, status) });
    await checkout('evt_unpaid', 'unpaid');
    assert.equal(sends.length, 0);
    await Promise.all([checkout('evt_pack_one'), checkout('evt_pack_two')]);
    await checkout('evt_pack_one');
    assert.equal(sends.length, 2);
    assert.deepEqual(sends.map(({ channel }) => channel).sort(), [
      'feishu',
      'wecom',
    ]);
    assert(
      sends.every(
        ({ message }) =>
          message ===
          [
            '✅ 新订单收款成功',
            '🌐 网站：seedream55ai.com',
            '💰 金额：$4.99 USD',
            '📦 套餐：Mini',
            '🪙 积分：100 Credits',
            '🧾 类型：积分包购买',
            '💳 渠道：Stripe',
            '📧 邮箱：annual@example.test',
            '🔖 订单号：PACK-QA',
          ].join('\n')
      )
    );
    assert.deepEqual(
      sqlite
        .prepare(
          `SELECT status, payment_amount FROM "order" WHERE order_no='PACK-QA'`
        )
        .get(),
      Object.assign(Object.create(null), {
        status: 'paid',
        payment_amount: 499,
      })
    );
    assert.equal(
      sqlite
        .prepare(`SELECT COUNT(*) AS n FROM credit WHERE order_no='PACK-QA'`)
        .get()?.n,
      1
    );

    sends.length = 0;
    mock.timers.enable({ apis: ['Date'], now: nextEnd.getTime() });
    try {
      const renewal = {
        ...renewed,
        subscriptionInfo: {
          currentPeriodStart: nextEnd,
          currentPeriodEnd: annualAnniversary(nextEnd, 12),
        },
        paymentInfo: {
          ...renewed.paymentInfo,
          transactionId: 'invoice_annual_notification_qa',
        },
      };
      await handleSubscriptionRenewal(renewal, 'stripe');
      await handleSubscriptionRenewal(renewal, 'stripe');
      assert.equal(sends.length, 2);
      assert(
        sends.every(
          ({ message }) =>
            message.includes('📧 邮箱：annual@example.test') &&
            message.includes(
              `💰 金额：$${(paymentAmount / 100).toFixed(2)} USD\n📦 套餐：Starter\n🪙 积分：${monthlyCredits} Credits / 月\n🧾 类型：续费`
            )
        )
      );
    } finally {
      mock.timers.reset();
    }

    sends.length = 0;
    const failed = {
      orderNo: 'FAIL-QA',
      productName: 'Mini',
      kind: 'pack' as const,
      provider: 'stripe',
    };
    await Promise.all([notifyPaidOrder(failed), notifyPaidOrder(failed)]);
    await notifyPaidOrder(failed);
    assert.equal(sends.length, 2);
    assert.equal(
      sqlite
        .prepare(
          `SELECT status FROM payment_event WHERE id='pay-notice:wecom:FAIL-QA'`
        )
        .get()?.status,
      'notification_failed'
    );
    assert.equal(
      sqlite
        .prepare(
          `SELECT status FROM payment_event WHERE id='pay-notice:feishu:FAIL-QA'`
        )
        .get()?.status,
      'notification_sent'
    );
  } finally {
    transport.mock.restore();
  }
  sqlite.close();
  console.log(
    'PASS annual D1 acceptance: atomic rollback, concurrent callbacks, month-end/leap-day boundaries, monthly expiry, missed-month handling, cancel-renewal entitlement, partial/full refund and replay, annual renewal, signed scheduler. In-memory database only; no paid calls.'
  );
  console.log(
    'PASS payment notifications: encrypted/masked settings, signed test messages, verified Stripe checkout, actual charge amount, concurrent callback deduplication and independent delivery failure. No external messages or payments.'
  );
}
void main();
