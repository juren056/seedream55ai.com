import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { PromptCatalog } from '../../src/lib/prompt-library';

process.env.VITE_APP_URL = 'https://seedream55ai.com';
const { HOMEPAGE_SCENARIOS, scenarioSelection } =
  await import('../../src/config/homepage-scenarios');
const { normalizeGeneratorDraft } =
  await import('../../src/lib/generator-entry');
const { promptHandoff } = await import('../../src/lib/prompt-library');

assert.equal(HOMEPAGE_SCENARIOS.length, 15);
assert.equal(new Set(HOMEPAGE_SCENARIOS.map((scene) => scene.id)).size, 15);
let originals = 0;
for (const scene of HOMEPAGE_SCENARIOS) {
  const selection = scenarioSelection(scene);
  const draft = normalizeGeneratorDraft(selection, 'seedream-5.5', true);
  assert(draft);
  assert.equal(draft.model, 'seedream-5.5');
  assert.equal(draft.prompt, scene.prompt);
  assert.equal(draft.operation, scene.mode);
  if (scene.mode === 'edit') {
    originals++;
    assert.equal(
      draft.imageUrls.length,
      1,
      `${scene.id}: missing source panel`
    );
    const url = new URL(draft.imageUrls[0]);
    assert.equal(url.origin, 'https://seedream55ai.com');
    assert(
      url.pathname.endsWith('-input.webp'),
      'Never use the finished collage as the original'
    );
    assert(existsSync(path.join('public', url.pathname)));
  } else assert.equal(draft.imageUrls.length, 0);
}
const catalog = JSON.parse(
  readFileSync('public/data/prompt-library-v1.json', 'utf8')
).data as PromptCatalog;
let edits = 0;
for (const item of catalog.items) {
  const draft = normalizeGeneratorDraft(
    promptHandoff(item),
    'seedream-5.5',
    true
  );
  assert(draft);
  assert.equal(draft.prompt, item.prompt.slice(0, draft.prompt.length));
  if (item.operation === 'edit') {
    edits++;
    assert.equal(
      draft.imageUrls.length,
      1,
      `${item.id}: reference handoff lost`
    );
    const url = new URL(draft.imageUrls[0]);
    assert.equal(url.origin, 'https://seedream55ai.com');
    assert(existsSync(path.join('public', url.pathname)));
  } else assert.equal(draft.imageUrls.length, 0);
}
console.log(
  `15 unique homepage tasks (${originals} edit sources), ${catalog.items.length} prompt handoffs (${edits} edits) verified.`
);
