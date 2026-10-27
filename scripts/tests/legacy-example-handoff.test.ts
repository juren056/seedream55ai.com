import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';

import {
  generatorDraftFromSelection,
  publicRecipeDraft,
} from '../../src/lib/generator-entry';

for (const id of ['NB-05', 'NB-06', 'NB-07', 'NB-08', 'NB-16', 'NB-17']) {
  const recipe = publicRecipeDraft(id);
  assert(recipe, `Missing compatible recipe ${id}`);
  const draft = generatorDraftFromSelection(
    recipe,
    {
      prompt: recipe.prompt,
      model: recipe.model,
      mode: recipe.operation,
      imageUrls: recipe.imageUrls,
    },
    recipe.model,
    true
  );
  assert(draft);
  assert.equal(draft.operation, recipe.operation);
  if (recipe.operation === 'edit') {
    assert(recipe.imageUrls.length > 0, `${id} must retain its reference`);
  } else {
    assert.equal(recipe.imageUrls.length, 0);
  }
  assert.deepEqual(draft.imageUrls, recipe.imageUrls);
  for (const reference of draft.imageUrls) {
    const url = new URL(reference);
    assert.equal(url.origin, 'https://seedream55ai.com');
    assert(existsSync(path.join('public', url.pathname)));
  }
}
console.log(
  'Six historical example handoffs retain complete Seedream HTTPS reference URLs.'
);
