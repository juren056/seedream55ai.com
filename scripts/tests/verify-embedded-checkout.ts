import assert from 'node:assert/strict';
import Stripe from 'stripe';

import { StripeProvider } from '../../src/core/payment/stripe';
import {
  PaymentEventType,
  PaymentInterval,
  PaymentStatus,
  PaymentType,
  type PaymentOrder,
} from '../../src/core/payment/types';

const requests: Record<string, unknown>[] = [];
const provider = new StripeProvider({
  secretKey: 'test-fixture',
  publishableKey: 'public-fixture',
  allowPromotionCodes: true,
});
// Simulate the provider boundary: embedded sessions intentionally have no URL.
Object.defineProperty(provider, 'client', {
  value: {
    customers: { list: async () => ({ data: [{ id: 'customer_fixture' }] }) },
    checkout: {
      sessions: {
        create: async (params: Record<string, unknown>) => {
          requests.push(params);
          return {
            id: 'session_fixture',
            url: params.ui_mode ? null : 'https://checkout.stripe.com/fixture',
            client_secret: params.ui_mode ? 'fixture-client-secret' : null,
          };
        },
      },
    },
  },
});

const order: PaymentOrder = {
  type: PaymentType.ONE_TIME,
  price: { amount: 899, currency: 'usd' },
  description: 'Fixture credits',
  customer: { email: 'buyer@example.com' },
  metadata: { order_no: 'fixture-order', user_id: 'fixture-user' },
  successUrl: 'https://example.com/api/payment/callback?order_no=fixture-order',
  cancelUrl: 'https://example.com/checkout',
};
const hosted = await provider.createPayment({ order });
assert.equal(
  hosted.checkoutInfo.checkoutUrl,
  'https://checkout.stripe.com/fixture'
);
assert.equal(hosted.checkoutInfo.clientSecret, undefined);
assert.equal(requests[0].success_url, order.successUrl);
assert.equal(requests[0].cancel_url, order.cancelUrl);
assert.equal(requests[0].return_url, undefined);

const embedded = await provider.createPayment({
  order: {
    ...order,
    checkoutUi: 'embedded',
    paymentMethodTypes: ['card', 'alipay'],
  },
});
assert.equal(embedded.checkoutInfo.checkoutUrl, '');
assert.equal(embedded.checkoutInfo.clientSecret, 'fixture-client-secret');
assert.equal(requests[1].ui_mode, 'embedded');
assert.equal(requests[1].return_url, order.successUrl);
assert.equal(requests[1].redirect_on_completion, 'always');
assert.equal(requests[1].success_url, undefined);
assert.equal(requests[1].cancel_url, undefined);
assert.deepEqual(requests[1].payment_method_types, ['card', 'alipay']);
assert.deepEqual(requests[1].metadata, order.metadata);
assert.equal(requests[1].allow_promotion_codes, true);

await provider.createPayment({
  order: {
    ...order,
    checkoutUi: 'embedded',
    type: PaymentType.SUBSCRIPTION,
    paymentMethodTypes: ['card'],
    plan: { name: 'Starter', interval: PaymentInterval.MONTH },
  },
});
assert.equal(requests[2].mode, 'subscription');
for (const request of requests.slice(0, 3)) {
  assert.deepEqual(
    request.adaptive_pricing,
    { enabled: false },
    'USD settlement must not follow IP/reference currency'
  );
  assert.equal((request.line_items as any[])[0].price_data.currency, 'usd');
}
assert.deepEqual(requests[2].subscription_data, { metadata: order.metadata });
assert.equal(
  (
    requests[2].line_items as {
      price_data: { recurring: { interval: string }; unit_amount: number };
    }[]
  )[0].price_data.recurring.interval,
  'month'
);
assert.equal(
  (requests[2].line_items as { price_data: { unit_amount: number } }[])[0]
    .price_data.unit_amount,
  899
);
provider.configs.publishableKey = '';
await assert.rejects(
  () => provider.createPayment({ order: { ...order, checkoutUi: 'embedded' } }),
  /not configured/
);
assert.equal(requests.length, 3);
console.log(
  'Hosted/embedded checkout, callback, subscription metadata and provider validation passed.'
);

// Exercise serialization through the installed Stripe SDK as well as the
// provider logic. The old SDK's TypeScript definitions omit managed_payments.
const originalFetch = globalThis.fetch;
const submitted: URLSearchParams[] = [];
globalThis.fetch = async (input, init) => {
  assert.equal(String(input), 'https://api.stripe.com/v1/checkout/sessions');
  assert.equal(init?.method, 'POST');
  submitted.push(new URLSearchParams(String(init?.body)));
  return Response.json({
    id: 'cs_test_fixture',
    client_secret: 'fixture-client-secret',
  });
};

try {
  const signingSecret = 'offline-webhook-fixture';
  const managed = new StripeProvider({
    secretKey: 'test-fixture',
    publishableKey: 'public-fixture',
    signingSecret,
    managedPaymentsTaxCode: ' txcd_10105001 ',
  });
  const creditPack: PaymentOrder = {
    ...order,
    customer: undefined,
    checkoutUi: 'embedded',
    paymentMethodTypes: ['card'],
  };
  await managed.createPayment({ order: creditPack });
  await managed.createPayment({
    order: {
      ...creditPack,
      type: PaymentType.SUBSCRIPTION,
      plan: { name: 'Starter', interval: PaymentInterval.MONTH },
    },
  });
  for (const request of submitted) {
    assert.equal(request.get('managed_payments[enabled]'), 'true');
    assert.equal(
      request.get('line_items[0][price_data][product_data][tax_code]'),
      'txcd_10105001'
    );
    assert.ok(
      [...request.keys()].every(
        (key) =>
          !/^(payment_method_types|payment_method_options|invoice_creation)/.test(
            key
          )
      )
    );
  }
  assert.equal(submitted[1].get('mode'), 'subscription');
  assert.equal(
    submitted[1].get('subscription_data[metadata][order_no]'),
    'fixture-order'
  );

  await managed.createPayment({
    order: { ...creditPack, paymentMethodTypes: ['alipay'] },
  });
  assert.equal(submitted[2].get('managed_payments[enabled]'), 'false');
  assert.equal(submitted[2].get('payment_method_types[0]'), 'alipay');
  assert.equal(submitted[2].get('invoice_creation[enabled]'), 'true');

  const signer = new Stripe('test-fixture').webhooks;
  const scenarios = [
    [
      'completed',
      'unpaid',
      PaymentEventType.CHECKOUT_SUCCESS,
      PaymentStatus.PROCESSING,
    ],
    [
      'async_payment_succeeded',
      'paid',
      PaymentEventType.CHECKOUT_SUCCESS,
      PaymentStatus.SUCCESS,
    ],
    [
      'async_payment_failed',
      'unpaid',
      PaymentEventType.CHECKOUT_FAILED,
      PaymentStatus.FAILED,
    ],
  ] as const;
  for (const [
    event,
    paymentStatus,
    expectedEvent,
    expectedStatus,
  ] of scenarios) {
    const payload = JSON.stringify({
      type: `checkout.session.${event}`,
      data: {
        object: {
          id: 'cs_test_fixture',
          status: 'complete',
          payment_status: paymentStatus,
        },
      },
    });
    const result = await managed.getPaymentEvent({
      req: new Request('https://example.com/api/payment/notify/stripe', {
        method: 'POST',
        body: payload,
        headers: {
          'stripe-signature': signer.generateTestHeaderString({
            payload,
            secret: signingSecret,
          }),
        },
      }),
    });
    assert.equal(result.eventType, expectedEvent);
    assert.equal(result.paymentSession?.paymentStatus, expectedStatus);
    assert.equal(
      result.paymentSession?.paymentInfo?.transactionId,
      'cs_test_fixture'
    );
  }
  console.log(
    'Managed Payments checkout payload, Alipay routing and signed delayed payment events passed.'
  );
} finally {
  globalThis.fetch = originalFetch;
}

await provider.createPayment({
  order: {
    ...order,
    cancelUrl: 'https://example.com/es/checkout?product=fixture',
  },
});
assert.equal(requests.at(-1)?.locale, 'es');
assert.equal(requests.at(-1)?.success_url, order.successUrl);
assert.equal(requests[0].locale, undefined);
console.log(
  'Spanish Stripe locale preserves callback URLs and other locale defaults.'
);
