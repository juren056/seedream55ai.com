import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CHRISTMAS_TEMPLATES,
  christmasSelection,
} from '../../src/config/christmas-templates';
import {
  normalizeFunnelEvent,
  trackGenerationOutcome,
} from '../../src/lib/analytics-events';
import {
  claimAnalyticsObservation,
  ignoreAuthenticationReferrer,
  isAnalyticsTestIdentity,
} from '../../src/lib/analytics-observation';
import { normalizeGeneratorDraft } from '../../src/lib/generator-entry';
import { purchaseObservation } from '../../src/lib/payment-analytics';

const memory = new Map<string, string>();
const storage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
};
assert.equal(
  claimAnalyticsObservation('generation', 'task-dedup', storage),
  true
);
assert.equal(
  claimAnalyticsObservation('generation', 'task-dedup', storage),
  false
);
assert.equal(
  claimAnalyticsObservation('purchase', 'task-dedup', storage),
  true
);
memory.set('seedream:analytics:generation:v1:previous-tab', '1');
assert.equal(
  claimAnalyticsObservation('generation', 'previous-tab', storage),
  false
);
assert.equal(
  ignoreAuthenticationReferrer('https://accounts.google.com/o/oauth'),
  true
);
assert.equal(
  ignoreAuthenticationReferrer('https://accounts.google.com.evil.test'),
  false
);
assert.equal(
  ignoreAuthenticationReferrer('https://www.google.com/search?q=seedream'),
  false
);
assert.equal(isAnalyticsTestIdentity('marcushuang6279@gmail.com'), true);
assert.equal(isAnalyticsTestIdentity('customer@example.test', '#cheers'), true);
assert.equal(isAnalyticsTestIdentity('real-customer@example.test'), false);

const now = Date.now();
const order = {
  id: 'test-fixture-order',
  status: 'paid',
  paymentAmount: 769,
  paymentCurrency: 'USD',
  paidAt: new Date(now - 1000),
  paymentResult: JSON.stringify({ livemode: true }),
};
assert.deepEqual(
  purchaseObservation(order, { email: 'customer@example.test' }, now)?.params,
  { transaction_id: order.id, value: 7.69, currency: 'USD' }
);
for (const patch of [
  { status: 'pending' },
  { status: 'failed' },
  { paymentAmount: 0 },
  { paymentAmount: -1 },
  { paidAt: null },
  { paidAt: new Date(now - 86400001) },
  { paymentResult: JSON.stringify({ livemode: false }) },
  { paymentResult: 'invalid json' },
])
  assert.equal(purchaseObservation({ ...order, ...patch }, {}, now), null);
assert.equal(
  purchaseObservation(order, { email: 'marcushuang4595@gmail.com' }, now),
  null
);
assert.deepEqual(
  normalizeFunnelEvent('generation_outcome', {
    task_id: 'private',
    prompt: 'secret',
    status: 'failed',
  }).params,
  { status: 'failed' }
);
const events: unknown[][] = [];
Object.assign(globalThis, {
  window: {
    localStorage: storage,
    sessionStorage: storage,
    location: { pathname: '/ai-christmas-photo-generator', search: '' },
    gtag: (...args: unknown[]) => events.push(args),
  },
});
assert.equal(trackGenerationOutcome('canceled-task', 'canceled'), true);
assert.equal(trackGenerationOutcome('canceled-task', 'canceled'), false);
assert.deepEqual(
  events.map((x) => x[1]),
  ['generation_outcome', 'generate_canceled']
);
assert(!events.some((x) => x[1] === 'generate_failed'));
Reflect.deleteProperty(globalThis, 'window');

assert.equal(CHRISTMAS_TEMPLATES.length, 12);
assert.equal(new Set(CHRISTMAS_TEMPLATES.map((t) => t.id)).size, 12);
for (const t of CHRISTMAS_TEMPLATES) {
  const selected = christmasSelection(t);
  const draft = normalizeGeneratorDraft(selected, 'seedream-5.5');
  assert(draft);
  assert.equal(draft.model, 'seedream-5.5');
  assert.equal(draft.operation, t.photo ? 'edit' : 'generate');
  assert.equal(draft.aspectRatio, t.ratio);
  assert.equal(draft.resolution, '1K');
  assert.deepEqual(draft.imageUrls, []);
  assert.equal(draft.outputCount, 1);
}
const robots = readFileSync('src/routes/robots[.]txt.ts', 'utf8');
assert.equal(robots.split('Allow: /es/api/$').length - 1, 4);
assert.equal(robots.split('Disallow: /es/api/').length - 1, 4);
const api = readFileSync('src/routes/api/payment/analytics.ts', 'utf8');
assert(
  api.includes('eq(order.userId, session.user.id)') ||
    api.includes('eq(order.userId,session.user.id)')
);
assert(api.includes('private, no-store'));
console.log(
  'PASS: purchase fixtures, test-mode exclusion, identity/ownership guard, dedup, canceled outcome, OAuth source, 12 model/ratio handoffs, scoped robots rule. No provider or payment calls.'
);
