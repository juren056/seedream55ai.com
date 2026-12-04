import assert from 'node:assert/strict';

import { contentPolicyLabel } from '../../src/lib/content-policy-presentation';
import { setLocale } from '../../src/paraglide/runtime.js';

for (const locale of ['en', 'zh', 'ja', 'es'] as const) {
  setLocale(locale, { reload: false });
  for (const category of [
    'provider_sexual_content',
    'provider_minor_safety',
    'provider_violence',
    'provider_hate',
    'provider_self_harm',
    'provider_policy_unspecified',
    'provider_nsfw',
    'seeapi_nsfw',
  ]) {
    const label = contentPolicyLabel(category, 'provider');
    assert.ok(label && label !== category, `${locale}: ${category}`);
  }
}
console.log('All four locales render readable content policy labels PASS');
