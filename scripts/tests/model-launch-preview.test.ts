import assert from 'node:assert/strict';

import { MODEL_LAUNCH_PAGES } from '../../src/config/model-launch-pages';
import { isRetiredPublicPath } from '../../src/lib/public-brand';

for (const prefix of ['', '/zh', '/ja', '/es']) {
  assert.equal(isRetiredPublicPath(`${prefix}/nano-banana-3`), false);
  for (const retired of [
    '/nano-banana-2',
    '/nano-banana-pro',
    '/nano-banana-3/unknown',
  ]) {
    assert.equal(isRetiredPublicPath(`${prefix}${retired}`), true);
  }
}
assert.equal(
  MODEL_LAUNCH_PAGES['nano-banana-3'].examples.length,
  0,
  'Do not mislabel another model’s outputs'
);
for (const page of Object.values(MODEL_LAUNCH_PAGES)) {
  assert(!/\bFree\b/.test(page.title), 'No unverified free generation claim');
  for (const example of page.examples) {
    assert(example.source.startsWith('https://'));
    assert.equal(example.model.startsWith(page.name), true);
  }
}
console.log('Preview identities and narrow retired-route exception passed');
