import assert from 'node:assert/strict';

import { isLivePurchase, maskBuyerName } from '../../src/lib/purchase-activity';

const valid = {
  status: 'paid',
  paymentType: 'subscription',
  paymentProvider: 'stripe',
  paymentAmount: 1999,
  paymentResult: JSON.stringify({
    object: 'checkout.session',
    livemode: true,
    payment_status: 'paid',
    amount_total: 1999,
  }),
};
assert.equal(isLivePurchase(valid), true);
for (const patch of [
  { status: 'pending' },
  { status: 'refunded' },
  { paymentType: 'renew' },
  { paymentAmount: 0 },
  { paymentProvider: 'unknown' },
  { paymentResult: 'broken' },
  {
    paymentResult: JSON.stringify({
      object: 'checkout.session',
      livemode: false,
      payment_status: 'paid',
      amount_total: 1999,
    }),
  },
  {
    paymentResult: JSON.stringify({
      object: 'checkout.session',
      livemode: true,
      payment_status: 'unpaid',
      amount_total: 1999,
    }),
  },
])
  assert.equal(isLivePurchase({ ...valid, ...patch }), false);
assert.equal(maskBuyerName('Ethan Smith'), 'Et**');
assert.equal(maskBuyerName('person@example.com'), 'User **');
assert.equal(maskBuyerName('<script>'), 'User **');
assert.equal(maskBuyerName('A'), 'User **');
assert.equal(maskBuyerName(null), 'User **');
assert.ok(!maskBuyerName('Ethan Smith').includes('Smith'));
console.log(
  'PASS: live payment filtering, refunds/renewals/test/zero payment exclusion and name masking'
);

assert.equal(maskBuyerName('\u5f20\u4e09'), '\u5f20**');
