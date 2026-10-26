import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import {
  CREATIVE_MODELS,
  getCreativeUnitCredits,
} from '../src/config/creative-studio';
import { pricingCatalog } from '../src/config/pricing';
import {
  SEEDREAM_FAMILY,
  SEEDREAM_GUIDE_SLUGS,
} from '../src/config/seedream-family';
import guides from '../src/config/seedream-guides.json';

assert.deepEqual(
  SEEDREAM_FAMILY.map((model) => model.name),
  ['Seedream 5.5', 'Seedream 5.0 Pro', 'Seedream 5.0 Lite', 'Seedream 4.5']
);
for (const [id, cents, credits] of [
  ['credits_boost', 299, 100],
  ['credits_flex_v2', 1099, 450],
  ['credits_power_v2', 2599, 1200],
  ['starter_monthly', 799, 400],
  ['creator_monthly', 1899, 1100],
  ['pro_monthly', 4499, 2800],
] as const) {
  assert.equal(pricingCatalog[id].priceInCents, cents);
  assert.equal(pricingCatalog[id].credits, credits);
}
for (const id of ['credits_boost', 'credits_flex_v2', 'credits_power_v2'])
  assert.equal(pricingCatalog[id].creditsValidDays, 365);
const nano = CREATIVE_MODELS.find((model) => model.id === 'nano-banana-2.1')!;
assert.deepEqual(nano.resolutionCredits, { '1K': 12, '2K': 18, '4K': 32 });
const target = CREATIVE_MODELS.find((model) => model.id === 'seedream-5.5')!;
assert.equal(target.productionEnabled, true);
assert.equal(target.backendModelId, 'seedream-5-pro');
assert.equal(
  target.endpoints.generate,
  'bytedance/seedream/v5/pro/text-to-image'
);
assert.equal(getCreativeUnitCredits(target, 'generate'), 12);
assert.equal(getCreativeUnitCredits(target, 'edit'), 14);
assert.equal(guides.length, 6);
for (const slug of SEEDREAM_GUIDE_SLUGS)
  for (const locale of ['en', 'zh']) {
    const file = `src/content/posts/${slug}.${locale}.mdx`;
    assert(existsSync(file));
    const text = readFileSync(file, 'utf8');
    assert(
      !/<img\b/.test(text),
      'The route template already renders the article hero: ' + file
    );
    assert(!/Nano Banana|nanobanana|Google:/.test(text), file);
    assert((text.match(/^## /gm) || []).length >= 7, file);
    assert(
      text.includes('## Frequently asked questions') ||
        text.includes('## 常见问题')
    );
    assert(text.includes('updated_at'));
  }
for (const locale of ['en', 'zh']) {
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  for (const [key, value] of Object.entries(messages)) {
    if (
      key.startsWith('nano_site.pricing.') ||
      key === 'landing.footer.tagline'
    ) {
      assert(!/Google|Nano Banana|nanobanana/.test(String(value)), key);
    }
  }
  for (const key of [
    'banana.pricing.title',
    'banana.faq.title',
    'seo_editorial.pricing_body',
    'nano_site.pricing.section_0.body',
    'common.sign.reward_description',
  ])
    assert(!/Nano Banana|nanobanana|Seedream 5.5 2/.test(messages[key]), key);
}
assert(
  !readFileSync('src/blocks/pricing.tsx', 'utf8').includes(
    'imageRequestEstimates'
  )
);
assert(
  !readFileSync('src/blocks/credit-pack-offer.tsx', 'utf8').includes('yellow-')
);
assert(
  !readFileSync('src/styles/creation-nudge.css', 'utf8').includes('253 224 71')
);
console.log(
  'Seedream family, twelve article files, brand copy, reviewed pricing catalog, preserved legacy products and model billing verified.'
);
