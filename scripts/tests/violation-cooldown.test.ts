import assert from 'node:assert/strict';

import {
  isExplicitProviderViolation,
  violationCooldown,
} from '../../src/lib/violation-cooldown';

const now = Date.now(),
  minute = 60_000,
  day = 24 * 60 * minute;
const event = (id: number, age: number) => ({ id: String(id), at: now - age });
for (const text of [
  'Unexpected status code: 422',
  'HTTP 422: image_size required',
  'moderation service unavailable',
  'safety checker timed out',
  'content_policy_violation: moderation service unavailable',
  'NSFW detector error',
  'Request timed out',
  'HTTP 503 safety rejected',
])
  assert.equal(isExplicitProviderViolation(text), false, text);
for (const text of [
  'content_policy_violation',
  'Content safety policy violation',
  'flagged by a content checker',
  'Request rejected by content policy',
])
  assert.equal(isExplicitProviderViolation(text), true, text);
assert.equal(
  violationCooldown([event(1, 0), event(2, 0)], now).restrictedUntil,
  null
);
const three = [event(1, 2 * minute), event(2, minute), event(3, 0)];
assert.equal(
  violationCooldown(three, now).restrictedUntil?.getTime(),
  now + 30 * minute
);
assert.deepEqual(
  violationCooldown([...three, ...three], now),
  violationCooldown(three, now)
);
assert.equal(violationCooldown(three, now + 30 * minute).restrictedUntil, null);
assert.equal(
  violationCooldown([event(1, 11 * minute), event(2, minute), event(3, 0)], now)
    .restrictedUntil,
  null
);
const five = Array.from({ length: 5 }, (_, i) => event(i, i * 60 * minute));
assert.equal(
  violationCooldown(five, now).restrictedUntil?.getTime(),
  now + day
);
assert.equal(violationCooldown(five, now + day).restrictedUntil, null);
assert.equal(
  violationCooldown(five, now + day - 1).restrictedUntil?.getTime(),
  now + day
);
assert.equal(violationCooldown([event(1, -minute)], now).restrictedUntil, null);
console.log(
  'PASS: precise violation classification, 3/10m and 5/24h, expiry, duplicates and window boundaries'
);
