import assert from 'node:assert/strict';

import {
  classifyProviderPolicy,
  resolveContentPolicyCategory,
} from '../../src/lib/content-policy-category';
import {
  isExplicitProviderViolation,
  violationCooldown,
} from '../../src/lib/violation-cooldown';

for (const [code, expected] of Object.entries({
  sexual: 'sexual_content',
  'sexual/minors': 'minor_safety',
  violence: 'violence',
  hate: 'hate',
  'self-harm': 'self_harm',
})) {
  assert.equal(
    classifyProviderPolicy(`content_policy_violation; category=${code}`),
    `provider_${expected}`
  );
}
for (const message of [
  '422',
  'NSFW',
  'blocked by content policy',
  'content_policy_violation; category=unknown',
  'content_policy_violation; category=sexual; category=hate',
  'moderation_error; category=sexual',
  'timeout content_policy_violation; category=sexual',
  'content_policy_violation; prompt="sexual violence"',
])
  assert.equal(classifyProviderPolicy(message), 'provider_policy_unspecified');
assert.equal(
  resolveContentPolicyCategory(
    'provider_policy',
    'provider',
    'content_policy_violation; category=hate'
  ),
  'provider_hate'
);
assert.equal(
  resolveContentPolicyCategory(
    'seeapi_nsfw',
    'external',
    'content_policy_violation; category=hate'
  ),
  'seeapi_nsfw'
);
assert.equal(
  classifyProviderPolicy('content_policy_violation; rejected for nudity'),
  'provider_sexual_content'
);
assert.equal(isExplicitProviderViolation('422'), false);
const now = Date.now();
assert.ok(
  violationCooldown(
    [0, 1, 2].map((i) => ({ id: String(i), at: now - i * 1000 })),
    now
  ).restrictedUntil
);
console.log(
  'Content policy categories: explicit evidence, ambiguous errors, history, source isolation, cooldown unchanged PASS'
);
