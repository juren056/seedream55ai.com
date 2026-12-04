import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { WebhookEvent, WebhookEventData } from '@waffo/pancake-ts';

import { PaymentManager } from '../../src/core/payment';
import {
  PaymentEventType,
  PaymentInterval,
  PaymentType,
} from '../../src/core/payment/types';
import {
  WaffoProvider,
  WaffoWebhookVerificationError,
} from '../../src/core/payment/waffo';
import {
  readWaffoConfig,
  safeWaffoCheckoutUrl,
} from '../../src/lib/waffo-config';
import {
  fulfillAnnualD1,
  refundAnnualD1,
} from '../../src/modules/payment/annual-d1';
import { fulfillWaffoD1 } from '../../src/modules/payment/waffo-d1';

async function main() {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const config = readWaffoConfig({
    waffo_private_key: privateKey
      .export({ format: 'pem', type: 'pkcs8' })
      .toString()
      .replaceAll('\n', '\\n'),
    waffo_product_ids_mapping:
      '{"credits_boost":"PROD_AAAAAAAAAAAAAAAAAAAAAA","starter_monthly":"PROD_BBBBBBBBBBBBBBBBBBBBBB"}',
  })!;
  assert.equal(
    readWaffoConfig({ waffo_private_key: '<paste-your-private-key>' }),
    null
  );
  assert.throws(() =>
    safeWaffoCheckoutUrl(
      'https://pancake.waffo.ai.example.org/store/a/checkout/b'
    )
  );
  process.env.WAFFO_WEBHOOK_PROD_PUBLIC_KEY = publicKey
    .export({ format: 'pem', type: 'spki' })
    .toString();

  const now = new Date();
  const dateAfter = (days: number) =>
    new Date(now.getTime() + days * 86_400_000);
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  const transport: typeof fetch = async (url, init) => {
    const path = new URL(String(url)).pathname;
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('x-merchant-id'), config.merchantId);
    assert.ok(headers.get('x-signature'));
    const body = JSON.parse(String(init?.body));
    calls.push({ path, body });
    let data: unknown;
    if (path.endsWith('issue-session-token')) {
      assert.equal(body.buyerIdentity, 'user-1');
      data = { token: 'test-token', expiresAt: dateAfter(1).toISOString() };
    } else if (path.endsWith('create-session')) {
      assert.equal(headers.get('x-idempotency-key'), 'site-order-1');
      data = {
        sessionId: 'session-1',
        checkoutUrl:
          'https://pancake.waffo.ai/store/seedream/checkout/session-1',
        expiresAt: dateAfter(1).toISOString(),
      };
    } else if (body.query.includes('onetimeProducts')) {
      assert.equal(body.variables.store, config.storeId);
      data = {
        products: [
          {
            id: 'PROD_AAAAAAAAAAAAAAAAAAAAAA',
            status: 'active',
            prices: [{ currency: 'USD', priceInfo: { amount: '2.99' } }],
          },
        ],
      };
    } else if (body.query.includes('refundedAmount')) {
      data = {
        order: {
          payments: [
            {
              id: 'PAY_pack',
              refundedAmount: '1.00',
              refunds: [{ id: 'REF_fixture', status: 'succeeded' }],
            },
          ],
        },
      };
    } else {
      data = {
        order: {
          payments: [
            {
              id: 'PAY_sub',
              status: 'succeeded',
              amount: '7.99',
              periodNumber: 1,
              createdAt: now.toISOString(),
              snapshotAmountDetails: {
                currency: 'USD',
                subtotal: '7.99',
                total: '7.99',
              },
            },
            {
              id: 'PAY_renewal',
              status: 'succeeded',
              amount: '7.99',
              periodNumber: 2,
              createdAt: now.toISOString(),
              snapshotAmountDetails: {
                currency: 'USD',
                subtotal: '7.99',
                total: '7.99',
              },
            },
          ],
        },
      };
    }
    return Response.json({ data });
  };
  const provider = new WaffoProvider(config, transport);
  const manager = new PaymentManager();
  manager.addProvider(provider, true);
  assert.equal(manager.getProvider('stripe'), undefined);
  const input = {
    orderNo: 'site-order-1',
    productId: 'credits_boost',
    type: PaymentType.ONE_TIME,
    customer: { id: 'user-1', email: 'buyer@example.invalid' },
    price: { amount: 299, currency: 'usd' },
  };
  const checkout = await provider.createPayment({ order: input });
  assert.equal(
    checkout.checkoutInfo.checkoutUrl.split('#')[1],
    'token=test-token'
  );
  assert.equal(calls.at(-1)?.body.orderMerchantExternalId, input.orderNo);
  await assert.rejects(
    provider.createPayment({
      order: { ...input, price: { amount: 1, currency: 'usd' } },
    }),
    /catalog/
  );

  const event: WebhookEvent<WebhookEventData> = {
    id: 'delivery-1',
    eventId: 'PAY_pack',
    eventType: 'order.completed',
    mode: 'prod',
    storeId: config.storeId,
    storeName: 'Seedream',
    timestamp: now.toISOString(),
    data: {
      orderId: 'ORD_waffo',
      buyerEmail: input.customer.email,
      merchantProvidedBuyerIdentity: input.customer.id,
      orderMerchantExternalId: input.orderNo,
      orderMetadata: { product_id: input.productId },
      currency: 'USD',
      amount: '3.19',
      taxAmount: '0.20',
      productName: 'Mini',
      paymentId: 'PAY_pack',
      paymentStatus: 'succeeded',
      chargedAmount: '3.19',
      listPrice: { subtotal: '2.99', total: '3.19', taxAmount: '0.20' },
    },
  };
  const request = (item: typeof event, tampered = false, ageSeconds = 0) => {
    const body = JSON.stringify(item);
    const t = Date.now() - ageSeconds * 1000;
    const signature = sign(
      'RSA-SHA256',
      Buffer.from(`${t}.${body}`),
      privateKey
    ).toString('base64');
    return new Request('https://seedream55ai.com/api/payment/notify/waffo', {
      method: 'POST',
      body: tampered ? `${body} ` : body,
      headers: { 'x-waffo-signature': `t=${t},v1=${signature}` },
    });
  };
  const paid = await provider.getPaymentEvent({ req: request(event) });
  assert.equal(paid.eventType, PaymentEventType.CHECKOUT_SUCCESS);
  assert.equal(paid.paymentSession!.paymentInfo!.paymentAmount, 319);
  assert.equal(
    (
      await provider.getPaymentEvent({
        req: request({ ...event, id: 'duplicate-delivery' }),
      })
    ).eventResult.id,
    paid.eventResult.id
  );
  await assert.rejects(
    provider.getPaymentEvent({ req: request(event, true) }),
    WaffoWebhookVerificationError
  );
  await assert.rejects(
    provider.getPaymentEvent({ req: request(event, false, 2800) }),
    WaffoWebhookVerificationError
  );
  await assert.rejects(
    provider.getPaymentEvent({
      req: request({ ...event, storeId: 'STO_other' }),
    }),
    WaffoWebhookVerificationError
  );
  await assert.rejects(
    provider.getPaymentEvent({ req: request({ ...event, mode: 'test' }) }),
    WaffoWebhookVerificationError
  );
  await assert.rejects(
    provider.getPaymentEvent({
      req: request({
        ...event,
        data: { ...event.data, chargedAmount: '0.00' },
      }),
    }),
    /charge differs/
  );

  const subEvent: typeof event = {
    ...event,
    eventId: 'ORD_sub-active',
    eventType: 'subscription.activated',
    data: {
      ...event.data,
      orderId: 'ORD_sub',
      orderMerchantExternalId: 'site-order-2',
      orderMetadata: {
        product_id: 'starter_monthly',
        billing_type: 'subscription',
      },
      periodNumber: 1,
      billingPeriod: 'monthly',
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: dateAfter(30).toISOString(),
    },
  };
  const activation = await provider.getPaymentEvent({ req: request(subEvent) });
  assert.equal(
    activation.paymentSession!.subscriptionInfo!.interval,
    PaymentInterval.MONTH
  );
  assert.equal(
    activation.paymentSession!.paymentInfo!.transactionId,
    'PAY_sub'
  );
  const renewal = await provider.getPaymentEvent({
    req: request({
      ...subEvent,
      eventType: 'subscription.renewed',
      eventId: 'ORD_sub-renewed',
      data: {
        ...subEvent.data,
        periodNumber: 2,
        currentPeriodStart: dateAfter(30).toISOString(),
        currentPeriodEnd: dateAfter(60).toISOString(),
      },
    }),
  });
  assert.equal(renewal.eventType, PaymentEventType.PAYMENT_SUCCESS);
  const refund = await provider.getPaymentEvent({
    req: request({
      ...event,
      eventId: 'REF_fixture',
      eventType: 'refund.succeeded',
    }),
  });
  assert.equal(refund.paymentSession!.paymentResult.amount_refunded, 100);

  // Execute the actual D1 SQL against the production schema with atomic batches.
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync('drizzle/d1/0000_ambiguous_rattler.sql', 'utf8'));
  sqlite.exec(
    `INSERT INTO user(id,name,email) VALUES('user-1','Fixture','buyer@example.invalid');`
  );
  const binding = {
    prepare(sql: string) {
      return { bind: (...params: SQLInputValue[]) => ({ sql, params }) };
    },
    async batch(statements: { sql: string; params: SQLInputValue[] }[]) {
      sqlite.exec('BEGIN');
      try {
        const result = statements.map(({ sql, params }) => ({
          meta: { changes: Number(sqlite.prepare(sql).run(...params).changes) },
        }));
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  Object.assign(globalThis, { __CF_ENV__: { DB: binding } });
  const record = {
    orderNo: 'site-order-1',
    userId: 'user-1',
    userEmail: 'buyer@example.invalid',
    productId: 'credits_boost',
    productName: 'Mini',
    planName: 'Mini',
    paymentProductId: 'PROD_AAAAAAAAAAAAAAAAAAAAAA',
    amount: 299,
    currency: 'usd',
    creditsAmount: 100,
    creditsValidDays: 365,
  };
  const insert = sqlite.prepare(
    `INSERT INTO "order"(id,order_no,user_id,status,amount,currency,payment_provider,checkout_info) VALUES (?,?,'user-1','created',?,'usd','waffo','{}')`
  );
  insert.run('fixture-1', record.orderNo, record.amount);
  assert.deepEqual(await fulfillWaffoD1(record, paid.paymentSession!), {
    orderNo: record.orderNo,
    recorded: true,
  });
  assert.deepEqual(await fulfillWaffoD1(record, paid.paymentSession!), {
    orderNo: record.orderNo,
    recorded: false,
  });
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM credit').get()?.n, 1);
  const refundRecord = { ...record, paymentAmount: 319, paymentResult: '{}' };
  assert.equal(
    await refundAnnualD1(
      refundRecord,
      refund.paymentSession!.paymentResult,
      true
    ),
    true
  );
  assert.equal(
    sqlite
      .prepare(
        "SELECT remaining_credits AS n FROM credit WHERE transaction_type='grant'"
      )
      .get()?.n,
    68
  );
  const sub = {
    ...record,
    orderNo: 'site-order-2',
    productId: 'starter_monthly',
    creditsAmount: 400,
    amount: 799,
  };
  insert.run('fixture-2', sub.orderNo, sub.amount);
  await fulfillWaffoD1(sub, activation.paymentSession!);
  const renewalSource = { ...sub, subscriptionNo: 'WFS-site-order-2' };
  await fulfillWaffoD1(renewalSource, renewal.paymentSession!, true);
  await fulfillWaffoD1(renewalSource, renewal.paymentSession!, true);
  assert.equal(
    sqlite.prepare('SELECT COUNT(*) AS n FROM subscription').get()?.n,
    1
  );
  assert.equal(
    sqlite
      .prepare(
        "SELECT COUNT(*) AS n FROM credit WHERE transaction_type='grant'"
      )
      .get()?.n,
    3
  );

  const annual = {
    ...sub,
    orderNo: 'site-order-3',
    productId: 'starter_yearly_v2',
    amount: 9170,
  };
  insert.run('fixture-3', annual.orderNo, annual.amount);
  const annualSession = {
    ...activation.paymentSession!,
    subscriptionId: 'ORD_annual',
    paymentInfo: {
      ...activation.paymentSession!.paymentInfo!,
      transactionId: 'PAY_annual',
      paymentIntentId: 'PAY_annual',
      paymentAmount: 9170,
    },
    subscriptionInfo: {
      ...activation.paymentSession!.subscriptionInfo!,
      subscriptionId: 'ORD_annual',
      interval: PaymentInterval.YEAR,
      currentPeriodEnd: dateAfter(365),
    },
  };
  const yearly = await fulfillAnnualD1({
    source: annual,
    session: annualSession,
    provider: 'waffo',
  });
  assert.ok(yearly && yearly.recorded);
  assert.equal(
    sqlite.prepare('SELECT COUNT(*) AS n FROM subscription').get()?.n,
    2
  );
  sqlite.close();
  console.log(
    'Waffo signed checkout, webhook verification, D1 credit pack, renewal, refund, and annual tranche checks passed.'
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
