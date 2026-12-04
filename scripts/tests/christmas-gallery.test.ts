import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import {
  christmasGallery,
  christmasGalleryHref,
} from '../../src/config/christmas-prompt-gallery';
import { resolveGeneratorEntry } from '../../src/lib/generator-entry';

assert.equal(new Set(christmasGallery.map((item) => item.id)).size, 3);
for (const item of christmasGallery) {
  assert(existsSync(`public/imgs/christmas-prompts/${item.id}.webp`));
  const url = new URL(christmasGalleryHref(item), 'https://seedream55ai.com');
  const result = resolveGeneratorEntry(
    url.searchParams,
    {
      model: 'nano-banana-2.1',
      prompt: 'old prompt',
      operation: 'generate',
      aspectRatio: 'square_hd',
      resolution: '4K',
      outputCount: 4,
    },
    null,
    'seedream-5.5'
  );
  assert.equal(result.draft?.prompt, item.prompt);
  assert.equal(result.draft?.model, 'seedream-5.5');
  assert.equal(result.draft?.operation, item.mode);
  assert.equal(result.draft?.resolution, '1K');
  assert.equal(result.draft?.outputCount, 1);
  assert.deepEqual(result.draft?.imageUrls, []);
  assert.equal(url.hash, '#tool-generator');
  assert.equal(result.missing, false);
}
console.log(
  'Three image/prompt handoffs replace stale drafts; no generation calls.'
);
