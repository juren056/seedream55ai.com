import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import {
  HOMEPAGE_SCENARIOS,
  scenarioImage,
  scenarioSelection,
} from '../src/config/homepage-scenarios';
import { homepagePhotoSrcSet } from '../src/lib/evidence-preview';

assert.equal(HOMEPAGE_SCENARIOS.length, 15);
assert.equal(new Set(HOMEPAGE_SCENARIOS.map((s) => s.id)).size, 15);
for (const [group, count] of Object.entries({
  preview: 4,
  feature: 3,
  capability: 4,
  usecase: 4,
})) {
  assert.equal(
    HOMEPAGE_SCENARIOS.filter((s) => s.group === group).length,
    count,
    group
  );
}
const hashes = new Set<string>();
for (const scenario of HOMEPAGE_SCENARIOS) {
  assert.match(
    scenario.id,
    /^(preview|feature|capability|usecase)-[a-z0-9-]+$/
  );
  const file = `public${scenarioImage(scenario.id).split('?')[0]}`;
  const bytes = readFileSync(file);
  const hash = createHash('sha256').update(bytes).digest('hex');
  assert(!hashes.has(hash), `Repeated artwork: ${scenario.id}`);
  hashes.add(hash);
  for (const width of [384, 640])
    assert(existsSync(file.replace('.webp', `-${width}.webp`)));
  assert(homepagePhotoSrcSet(scenarioImage(scenario.id))?.includes('384w'));
  const selection = scenarioSelection(scenario);
  assert.equal(selection.model, 'seedream-5.5');
  if (scenario.mode === 'edit') {
    assert(scenario.referenceImage, `Missing reference: ${scenario.id}`);
    assert(existsSync(`public${scenario.referenceImage}`));
    assert(
      !scenario.referenceImage.includes('/scenes/'),
      'Never attach a comparison collage'
    );
  } else {
    assert.deepEqual(
      selection.imageUrls,
      [],
      'Text-to-image must clear stale references'
    );
  }

  assert.equal(selection.mode, scenario.mode);
  assert.equal(selection.prompt, scenario.prompt);
  assert.equal(selection.aspectRatio, scenario.ratio);
  assert.deepEqual(
    selection.imageUrls,
    scenario.referenceImage
      ? [
          new URL(
            scenario.referenceImage,
            process.env.VITE_APP_URL || 'http://localhost:3000'
          ).href,
        ]
      : [],
    'Only dedicated input panels may be attached'
  );
  assert(scenario.prompt.length > 80);
  assert(
    !/LEFT \d|RIGHT \d|LEFT:|RIGHT:/.test(scenario.prompt),
    'An artwork layout leaked into a user task'
  );
}
for (const locale of ['en', 'zh']) {
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  const ctas = [];
  for (const group of ['capabilities', 'cases']) {
    for (let i = 0; i < 4; i++) {
      for (const key of ['title', 'body', 'alt', 'cta'])
        assert(messages[`banana.${group}.${i}.${key}`]);
      ctas.push(messages[`banana.${group}.${i}.cta`]);
    }
  }
  assert.equal(new Set(ctas).size, 8, `Generic or repeated CTA in ${locale}`);
}
console.log(
  'Verified fifteen distinct artworks, 4/3/4/4 groups, responsive variants and task-specific safe handoffs.'
);
