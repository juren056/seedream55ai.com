import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  findCreativeModel,
  getCreativeUnitCredits,
  validateCreativeRequest,
} from '../../src/config/creative-studio';
import {
  closestExampleRatio,
  SEEDREAM55_RATIOS,
  SEEDREAM55_RESOLUTIONS,
  seedream55ProviderSize,
  seedream55SizeFromProvider,
} from '../../src/config/seedream55-size';
import { parseActiveCreativeTask } from '../../src/lib/banana-task-resume';
import { buildCreativeImageOptions } from '../../src/lib/creative-image-options';
import {
  normalizeGeneratorDraft,
  resolveGeneratorEntry,
} from '../../src/lib/generator-entry';
import {
  generatorSizeControls,
  selectGeneratorShape,
} from '../../src/lib/generator-size-controls';
import { promptHandoff } from '../../src/lib/prompt-library';
import { supportsSeedreamImagePack } from '../../src/lib/seedream-image-pack';
import {
  seedream55EditInput,
  seedream55GenerateInput,
} from '../../src/lib/seedream55-contract';

const model = findCreativeModel('seedream-5.5')!;
assert.equal(
  supportsSeedreamImagePack('nano-banana-2.1', 'generate', '3:4', 0, '4K'),
  false
);
assert.equal(
  supportsSeedreamImagePack('seedream-5.5', 'generate', '3:4', 0, '4K'),
  false
);
let combinations = 0;
for (const ratio of SEEDREAM55_RATIOS)
  for (const resolution of SEEDREAM55_RESOLUTIONS)
    for (const operation of ['generate', 'edit'] as const)
      for (const count of [1, 4]) {
        const raw = {
          model: model.id,
          operation,
          prompt: 'A ceramic cup',
          size: ratio,
          resolution,
          outputCount: count,
          imageUrls:
            operation === 'edit' ? ['https://example.invalid/ref.png'] : [],
        };
        const request = validateCreativeRequest(raw);
        const expected =
          (resolution === '2K' ? 24 : 12) + (operation === 'edit' ? 2 : 0);
        assert.equal(request.credits, expected * count);
        assert.equal(
          getCreativeUnitCredits(model, operation, resolution, {
            size: ratio,
            referenceCount: raw.imageUrls.length,
          }),
          expected
        );
        const options = buildCreativeImageOptions(request);
        assert.equal(options.resolution, undefined);
        (operation === 'edit'
          ? seedream55EditInput
          : seedream55GenerateInput
        ).parse({ prompt: raw.prompt, ...options });
        assert.deepEqual(seedream55SizeFromProvider(options.image_size), {
          aspectRatio: ratio,
          resolution,
        });
        assert.equal(
          supportsSeedreamImagePack(
            model.id,
            operation,
            ratio,
            raw.imageUrls.length,
            resolution
          ),
          operation === 'generate' && resolution !== '2K'
        );
        assert.equal(
          supportsSeedreamImagePack(
            model.id,
            operation,
            options.image_size,
            raw.imageUrls.length
          ),
          operation === 'generate' && resolution !== '2K'
        );
        if (typeof options.image_size === 'object') {
          const dims = options.image_size as { width: number; height: number };
          const pixels = dims.width * dims.height;
          assert(pixels >= 921600 && pixels <= 4624220);
          assert.equal(pixels > 2610000, resolution === '2K');
          const [x, y] = ratio.split(':').map(Number);
          assert.equal(dims.width * y, dims.height * x);
        }
        const draft = normalizeGeneratorDraft(
          { ...raw, aspectRatio: ratio },
          model.id,
          true
        )!;
        assert.equal(draft.resolution, resolution);
        assert.equal(draft.aspectRatio, ratio);
        for (const shape of generatorSizeControls(model, ratio).shapes) {
          const next: NonNullable<ReturnType<typeof normalizeGeneratorDraft>> =
            normalizeGeneratorDraft(
              {
                ...draft,
                aspectRatio: selectGeneratorShape(
                  model,
                  shape,
                  draft.aspectRatio
                ),
              },
              model.id,
              true
            )!;
          assert.equal(next.resolution, resolution);
        }
        const restored = resolveGeneratorEntry(
          new URLSearchParams(),
          JSON.parse(JSON.stringify(draft)),
          null,
          model.id,
          true
        );
        assert.deepEqual(restored.draft, draft);
        combinations++;
      }
for (const [legacy, ratio, resolution] of [
  ['auto_2K', 'auto', '2K'],
  ['auto_1.5K', 'auto', '1.5K'],
  ['square_hd', '1:1', '1K'],
  ['portrait_4_3', '3:4', '1K'],
] as const) {
  const draft = normalizeGeneratorDraft(
    { prompt: 'Legacy', model: model.id, aspectRatio: legacy },
    model.id,
    true
  )!;
  assert.equal(draft.aspectRatio, ratio);
  assert.equal(draft.resolution, resolution);
  const active = parseActiveCreativeTask(
    JSON.stringify({
      id: 'legacy-task',
      model: model.id,
      mode: 'generate',
      ratio: legacy,
    })
  );
  assert.equal(active?.ratio, ratio);
  assert.equal(active?.resolution, resolution);
}
for (const size of ['1:2', 'auto_4K', {}, 'square_hd:2K'])
  assert.throws(
    () =>
      validateCreativeRequest({
        model: model.id,
        operation: 'generate',
        prompt: 'Cup',
        size,
      }),
    /Unsupported/
  );
for (const resolution of ['4K', '8K', '', null, {}, 3])
  assert.throws(
    () =>
      validateCreativeRequest({
        model: model.id,
        operation: 'generate',
        prompt: 'Cup',
        resolution,
      }),
    /resolution/i
  );
const items = JSON.parse(
  readFileSync('public/data/prompt-library-v1.json', 'utf8')
).data.items;
const dragon = items.find((x: any) => x.id === 'prompt-59f008612e6cbd0c');
assert.equal(promptHandoff(dragon).aspectRatio, '3:4');
assert.equal(promptHandoff(dragon).resolution, '1K');
for (const item of items) {
  const actual = promptHandoff(item).aspectRatio;
  assert.equal(actual, closestExampleRatio(item.width, item.height));
  if (item.width > item.height)
    assert(Number(actual.split(':')[0]) > Number(actual.split(':')[1]));
  if (item.width < item.height)
    assert(Number(actual.split(':')[0]) < Number(actual.split(':')[1]));
}
console.log(
  `PASS ${combinations} size/operation/batch combinations, native payload schemas and cost tiers, legacy/resume state, pack eligibility and ${items.length} example handoffs; no provider calls`
);
