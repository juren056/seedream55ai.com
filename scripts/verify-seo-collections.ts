import assert from 'node:assert/strict';

import {
  CREATIVE_MODELS,
  getCreativeUnitCredits,
} from '../src/config/creative-studio';
import collections from '../src/content/prompt-collections.json';

process.env.VITE_APP_URL = 'https://seedream55ai.com';
const { publicRecipeDraft } = await import('../src/lib/generator-entry');

const model = CREATIVE_MODELS.find((m) => m.id === 'seedream-5-pro')!;
for (const [category, collection] of Object.entries(collections)) {
  assert.equal(collection.cases.length, 6);
  assert(collection.title.startsWith('Seedream'));
  for (const item of collection.cases) {
    const draft = publicRecipeDraft(item.id)!;
    assert(draft, item.id);
    assert.equal(draft.model, model.id);
    assert.equal(draft.prompt, item.prompt);
    assert.equal(draft.operation, item.mode);
    assert(model.sizes.includes(draft.aspectRatio));
    assert.equal(draft.outputCount, 1);
    assert.equal(draft.imageUrls.length, item.reference ? 1 : 0);
    if (item.reference)
      assert.equal(new URL(draft.imageUrls[0]).pathname, item.reference);
    assert.equal(publicRecipeDraft(item.id + '-invalid'), null);
    const quoted = getCreativeUnitCredits(
      model,
      draft.operation,
      draft.resolution,
      { size: draft.aspectRatio, referenceCount: draft.imageUrls.length }
    );
    assert(quoted && quoted > 0);
  }
  console.log(category + ': six complete safe handoffs');
}
const alias = CREATIVE_MODELS.find((m) => m.id === 'seedream-5.5')!;
assert.equal(alias.backendModelId, 'seedream-5-pro');
assert.deepEqual(alias.endpoints, model.endpoints);
assert.deepEqual(alias.credits, model.credits);
console.log(
  'Preview identity, endpoint and unchanged pricing contract passed.'
);
