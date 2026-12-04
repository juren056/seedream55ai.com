import assert from 'node:assert/strict';

import { getTestSpec, runTest } from '../src/modules/config/settings-test';

const originalFetch = globalThis.fetch;
const webhook = 'https://seedream55ai.com/api/payment/notify/stripe';
let events = ['*'];
let url = webhook;
let charges = true;
const calls: string[] = [];
globalThis.fetch = (async (input, init) => {
  const address = String(input);
  calls.push(address);
  assert.ok(
    !init?.method || init.method === 'GET',
    'Health must never create a payment'
  );
  assert.equal(new URL(address).origin, 'https://api.stripe.com');
  const payload = address.endsWith('/account')
    ? { charges_enabled: charges }
    : {
        data: [
          { url, status: 'enabled', livemode: true, enabled_events: events },
        ],
        has_more: false,
      };
  return new Response(JSON.stringify(payload), { status: 200 });
}) as typeof fetch;
try {
  const configs = {
    app_url: 'https://seedream55ai.com',
    stripe_secret_key: 'sk_live_test-only',
    stripe_publishable_key: 'pk_live_test-only',
    stripe_signing_secret: 'test-only-signing-secret',
  };
  const check = () => runTest('stripe', { action: 'health' }, configs);
  assert.equal((await check()).success, true);
  events = ['checkout.session.completed'];
  const incomplete = await check();
  assert.equal(incomplete.success, false);
  assert.match(incomplete.details!['Missing events'], /charge.refunded/);
  const checkManaged = () =>
    runTest(
      'stripe',
      { action: 'health' },
      {
        ...configs,
        stripe_managed_payments_tax_code: 'txcd_10105001',
      }
    );
  const managedIncomplete = await checkManaged();
  assert.match(
    managedIncomplete.details!['Missing events'],
    /checkout\.session\.async_payment_succeeded.*checkout\.session\.async_payment_failed/
  );
  events = ['*'];
  assert.equal((await checkManaged()).success, true);
  url = 'https://other.example/api/payment/notify/stripe';
  assert.equal((await check()).success, false);
  url = webhook;
  charges = false;
  assert.equal((await check()).success, false);
  charges = true;
  assert.equal(
    (
      await runTest(
        'stripe',
        { action: 'health' },
        { ...configs, stripe_signing_secret: '' }
      )
    ).success,
    false
  );
  assert.equal(
    (
      await runTest(
        'stripe',
        { action: 'health' },
        { ...configs, stripe_publishable_key: 'pk_test_test-only' }
      )
    ).success,
    false
  );
  assert.equal(
    getTestSpec('stripe')?.fields.find((field) => field.name === 'action')
      ?.defaultValue,
    'health'
  );
  assert.ok(calls.length >= 12);
  console.log(
    'Stripe health: live/test mode, charges, site webhook, lifecycle events and signing-secret presence checked with mocked read-only calls.'
  );
} finally {
  globalThis.fetch = originalFetch;
}
