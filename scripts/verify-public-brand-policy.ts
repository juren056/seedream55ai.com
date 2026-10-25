import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { PUBLIC_MODEL_PAGES } from '../src/config/public-creative';
import publicPaths from '../src/config/public-prerender-paths.json';
import retiredPaths from '../src/config/retired-public-paths.json';
import { isSearchExcludedPath } from '../src/config/search-indexing';
import {
  isRetiredPublicPath,
  neutralPromptCopy,
} from '../src/lib/public-brand';

for (const path of retiredPaths) {
  for (const variant of [
    path,
    `/zh${path}`,
    `/zh-TW${path}/`,
    `/pl${path}.html`,
    `/hu${path}`,
    path.replace('nano', '%6eano'),
  ]) {
    assert(isRetiredPublicPath(variant), `Retired URL escaped: ${variant}`);
    assert(
      isSearchExcludedPath(variant),
      `Retired URL is discoverable: ${variant}`
    );
  }
}
for (const path of [
  '/',
  '/pricing',
  '/zh/blog/seedream-model-guide',
  '/seedream-5-pro',
  '/api/studio/models',
  '/settings/generate',
]) {
  assert(!isRetiredPublicPath(path), `Active URL incorrectly retired: ${path}`);
}
assert(!isRetiredPublicPath('/%zz'), 'Malformed encoding must not throw');
assert(publicPaths.every((path) => !isRetiredPublicPath(path)));
assert(
  PUBLIC_MODEL_PAGES.every((model) => !model.id.startsWith('nano-banana'))
);
assert(
  PUBLIC_MODEL_PAGES.some(
    (model) => model.id === 'seedream-5.5' && model.path === '/'
  )
);
assert.equal(
  neutralPromptCopy('Nano Banana 2.1 reference'),
  'image model reference'
);
assert.equal(
  neutralPromptCopy('nano-banana-pro portrait'),
  'image model portrait'
);
assert.equal(neutralPromptCopy('Seedream portrait'), 'Seedream portrait');
// Brand cleanup must not rewrite historical images into alleged Seedream outputs.
const credits = readFileSync('public/data/prompt-library-credits.txt', 'utf8');
assert(
  /nano.?banana/i.test(credits),
  'Original source attribution must remain truthful'
);
for (const locale of ['en', 'zh']) {
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  for (const [key, value] of Object.entries(messages)) {
    if (
      /^nano_site\.(api|mcp)\.|^prompts\.chinese\.|^free\.experience\.|^workflow\.title$/.test(
        key
      )
    ) {
      assert(
        !/nano.?banana/i.test(String(value)),
        `Current copy has legacy branding: ${key}`
      );
    }
  }
}
console.log(
  'Public retirement, locale variants, Seedream discovery and honest source attribution verified.'
);
