import assert from 'node:assert/strict';

import {
  summarizeConversion,
  type ConversionEventView,
} from '../../src/lib/conversion-report';

const start = Date.UTC(2026, 10, 1),
  now = start + 10 * 86400000;
const ids = ['direct', 'trial', 'missing', 'later', 'wrong', 'recent'];
const users = ids.map((id) => ({
  id,
  email: id + '@example.test',
  createdAt: new Date(id === 'recent' ? now - 3600000 : start),
  source: null,
  method: null,
  country: null,
}));
let n = 0;
const e = (id: string, kind: string, h: number): ConversionEventView => ({
  id: String(n++),
  userId: id,
  kind,
  reference: '',
  detail: '{}',
  occurredAt: new Date(start + h * 3600000),
});
const events = [
  ...['direct', 'trial', 'later'].flatMap((id) => [
    e(id, 'purchase_click', 2),
    e(id, 'checkout', 3),
    e(id, 'paid', 4),
  ]),
  e('trial', 'first_generation', 1),
  e('later', 'first_generation', 5),
  e('missing', 'paid', 4),
  e('wrong', 'checkout', 1),
  e('wrong', 'purchase_click', 2),
  e('wrong', 'paid', 3),
  e('direct', 'paid', 6),
  e('recent', 'paid', 239.5),
];
const r = summarizeConversion(users, events, 7, now);
assert.deepEqual(r.purchaseCounts, [6, 4, 3, 3]);
assert.deepEqual(r.actualCounts, [6, 4, 4, 6]);
assert.equal(r.paidUsers, 6);
assert.equal(r.generatedUsers, 2);
assert.deepEqual(r.paths, {
  generatedBeforePaid: 1,
  noGenerationRecorded: 4,
  generatedAfterPaid: 1,
  missingPurchaseEvents: 3,
});
assert.deepEqual(r.counts, [6, 2, 1, 1, 1]);
assert.equal(r.matureUsers, 5);
assert.equal(r.maturePaidUsers, 5);
assert.equal(r.rows.find((u) => u.id === 'wrong')?.missingStep, 'checkout');
assert.equal(r.rows.find((u) => u.id === 'missing')?.actual[3], true);
assert.equal(r.rows.find((u) => u.id === 'missing')?.reached[3], false);
const outside = summarizeConversion(users, events, 1, start + 3600000);
assert.equal(outside.paidUsers, 0);
assert.deepEqual(
  summarizeConversion([], [], 7, now).purchaseCounts,
  [0, 0, 0, 0]
);
console.log(
  'PASS purchase before generation, original funnel, missing/out-of-order events, deduplication, future exclusion, maturity, actual stages, empty cohorts'
);
const sameSecond = [
  e('direct', 'purchase_click', 1),
  e('direct', 'checkout', 2),
  e('direct', 'paid', 2),
];
sameSecond[1].occurredAt = new Date(start + 2 * 3600000 + 298);
assert.deepEqual(
  summarizeConversion(users.slice(0, 1), sameSecond, 7, now).purchaseCounts,
  [1, 1, 1, 1],
  'Stripe second precision must not reverse checkout and payment in the same second'
);
sameSecond[1].occurredAt = new Date(start + 2 * 3600000 + 1000);
assert.deepEqual(
  summarizeConversion(users.slice(0, 1), sameSecond, 7, now).purchaseCounts,
  [1, 1, 1, 0],
  'Do not forgive genuinely different seconds'
);
