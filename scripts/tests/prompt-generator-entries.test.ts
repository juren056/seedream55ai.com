import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { TARGET_IMAGE_MODEL_ID } from '../../src/config/brand';
import { CREATIVE_MODELS } from '../../src/config/creative-studio';
import {
  HOMEPAGE_SCENARIOS,
  scenarioSelection,
} from '../../src/config/homepage-scenarios';
import { launchRecipes } from '../../src/config/seedream-launch';
import {
  launchPromptGroups,
  launchPromptId,
} from '../../src/config/seedream-launch-prompts';
import textCases from '../../src/config/text-editing-cases.json';
import collections from '../../src/content/prompt-collections.json';
import { STUDIO_PROMPTS } from '../../src/content/studio-prompts';
import {
  generatorDraftFromSelection,
  normalizeGeneratorDraft,
  normalizePromptGeneratorDraft,
  publicRecipeDraft,
  resolveGeneratorEntry,
} from '../../src/lib/generator-entry';
import {
  promptHandoff,
  type PromptCatalog,
} from '../../src/lib/prompt-library';

const stale = {
  prompt: 'Old draft',
  model: 'seedream-5-pro',
  operation: 'edit',
  aspectRatio: 'square_hd',
  outputCount: 4,
  imageUrls: ['https://example.invalid/old.png'],
};
const assertCurrent = (draft: ReturnType<typeof normalizeGeneratorDraft>) => {
  assert.ok(draft);
  assert.equal(draft.model, TARGET_IMAGE_MODEL_ID);
  assert.ok(['1K', '1.5K', '2K'].includes(draft.resolution!));
  assert.ok(
    ['auto', '1:1', '3:4', '4:3', '9:16', '16:9'].includes(draft.aspectRatio)
  );
  assert.ok(
    CREATIVE_MODELS.find((m) => m.id === draft.model)!.resolutions?.length
  );
};
const catalog = JSON.parse(
  readFileSync('public/data/prompt-library-v1.json', 'utf8')
).data as PromptCatalog;
for (const item of catalog.items) {
  const h = promptHandoff(item);
  const resolved = resolveGeneratorEntry(
    new URLSearchParams('resume=recipe'),
    stale,
    h,
    TARGET_IMAGE_MODEL_ID,
    true
  );
  assertCurrent(resolved.draft);
  assert.equal(resolved.draft!.prompt, item.prompt.slice(0, 10000));
  const inline = generatorDraftFromSelection(
    normalizeGeneratorDraft(stale)!,
    { ...h, mode: h.operation },
    stale.model,
    true
  );
  assertCurrent(inline);
  assert.deepEqual(inline!.imageUrls, resolved.draft!.imageUrls);
}
const ids = [
  ...STUDIO_PROMPTS.map((p) => p.slug),
  ...Object.values(collections).flatMap((c) => c.cases.map((p) => p.id)),
  ...Object.keys(launchRecipes).map((id) => 'launch-' + id),
  ...Object.entries(launchPromptGroups).flatMap(([group, items]) =>
    items.map((_, i) =>
      launchPromptId(group as keyof typeof launchPromptGroups, i)
    )
  ),
  ...textCases.map((p) => 'text-edit-' + p.id),
];
for (const id of ids) {
  const d = publicRecipeDraft(id);
  assert.ok(d, id);
  assertCurrent(d);
  const e = resolveGeneratorEntry(
    new URLSearchParams({ recipe: id }),
    stale,
    stale,
    TARGET_IMAGE_MODEL_ID,
    true
  );
  assert.deepEqual(e.draft, d);
}
for (const item of textCases) {
  const applied = publicRecipeDraft('text-edit-' + item.id)!;
  assert.equal(applied.model, TARGET_IMAGE_MODEL_ID);
  assert.ok(
    applied.imageUrls[0]?.endsWith(item.input.replace('.webp', '.png')),
    'Text editing must preserve the original PNG reference; run with HTTPS VITE_APP_URL'
  );
}
for (const example of HOMEPAGE_SCENARIOS) {
  assertCurrent(
    generatorDraftFromSelection(
      normalizeGeneratorDraft(stale)!,
      scenarioSelection(example),
      TARGET_IMAGE_MODEL_ID,
      true
    )
  );
}
for (const legacy of [
  'square',
  'square_hd',
  'auto_1K',
  'auto_1.5K',
  'auto_2K',
]) {
  for (const mode of ['generate', 'edit']) {
    const raw = { ...stale, aspectRatio: legacy, operation: mode };
    const e = resolveGeneratorEntry(
      new URLSearchParams('resume=recipe'),
      stale,
      raw,
      TARGET_IMAGE_MODEL_ID,
      true
    );
    assertCurrent(e.draft);
    assert.equal(e.draft!.operation, mode);
    assert.deepEqual(e.draft!.imageUrls, mode === 'edit' ? raw.imageUrls : []);
    const q = resolveGeneratorEntry(
      new URLSearchParams({
        prompt: 'New brief',
        model: 'seedream-5-pro',
        ratio: legacy,
        mode,
      }),
      stale,
      stale,
      TARGET_IMAGE_MODEL_ID,
      true
    );
    assertCurrent(q.draft);
  }
}
// Honest boundaries: existing drafts and historical assets retain their selected model.
assert.equal(
  resolveGeneratorEntry(
    new URLSearchParams(),
    stale,
    null,
    TARGET_IMAGE_MODEL_ID,
    true
  ).draft!.model,
  'seedream-5-pro'
);
assert.equal(
  resolveGeneratorEntry(
    new URLSearchParams('resume=asset'),
    stale,
    stale,
    TARGET_IMAGE_MODEL_ID,
    true
  ).draft!.model,
  'seedream-5-pro'
);
for (const id of ['NB-05', 'NB-06', 'NB-07', 'NB-08', 'NB-16', 'NB-17'])
  assert.equal(publicRecipeDraft(id)!.model, 'nano-banana-2.1');
const nano = normalizePromptGeneratorDraft(
  {
    prompt: 'Nano brief',
    model: 'nano-banana-2.1',
    aspectRatio: '9:16',
    resolution: '4K',
  },
  TARGET_IMAGE_MODEL_ID,
  true
)!;
assert.equal(nano.model, 'nano-banana-2.1');
assert.equal(nano.resolution, '4K');
const longLegacyPrompt = normalizePromptGeneratorDraft(
  {
    prompt: 'x'.repeat(20000),
    model: 'seedream-5-pro',
    aspectRatio: '9:16',
    resolution: '2K',
  },
  TARGET_IMAGE_MODEL_ID,
  true
)!;
assert.equal(
  longLegacyPrompt.prompt.length,
  CREATIVE_MODELS.find((model) => model.id === TARGET_IMAGE_MODEL_ID)!
    .maxPromptLength
);
assert.equal(longLegacyPrompt.resolution, '2K');
assert.equal(longLegacyPrompt.aspectRatio, '9:16');
assert.equal(
  normalizePromptGeneratorDraft(
    { prompt: 'Invalid', model: 'missing' },
    TARGET_IMAGE_MODEL_ID,
    true
  )!.model,
  TARGET_IMAGE_MODEL_ID
);
console.log(
  `PASS ${catalog.items.length} community prompts, ${ids.length} public recipes, ${HOMEPAGE_SCENARIOS.length} homepage scenes; legacy query/handoff, source references, unchanged saved/assets/Nano evidence; no provider/payment calls`
);
