import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CREATIVE_MODELS,
  getCreativeOutputLimit,
  validateCreativeRequest,
} from '../src/config/creative-studio';
import { buildCreativeImageOptions } from '../src/lib/creative-image-options';
import {
  displaySizeRatio,
  generatorSizeControls,
  isAutomaticSize,
  selectGeneratorShape,
} from '../src/lib/generator-size-controls';
import {
  seedream55EditInput,
  seedream55GenerateInput,
} from '../src/lib/seedream55-contract';

const snapshot = JSON.parse(
  readFileSync('docs/evidence/generator-model-contracts-20261026.json', 'utf8')
);
const nativeSnapshot = JSON.parse(
  readFileSync('docs/evidence/seedream55-fal-schema-20261113.json', 'utf8')
);
const contracts = [...snapshot.endpoints, ...nativeSnapshot.endpoints];
let payloads = 0;
function enums(schema: any, schemas: any): string[] {
  if (schema.$ref) return enums(schemas[schema.$ref.split('/').pop()], schemas);
  return [
    ...(schema.enum || []),
    ...(schema.anyOf || schema.oneOf || []).flatMap((s: any) =>
      enums(s, schemas)
    ),
  ];
}
for (const model of CREATIVE_MODELS.filter((m) => m.productionEnabled)) {
  const initial = generatorSizeControls(model, model.sizes[0]);
  assert.equal(new Set(initial.shapes).size, initial.shapes.length);
  assert(
    initial.shapes.every((v) => v === 'auto' || /^\d+:\d+$/.test(v)),
    model.id
  );
  for (const size of model.sizes) {
    const ui = generatorSizeControls(model, size);
    assert(ui.shapes.includes(ui.shape));
    assert(ui.sizeChoices.includes(size), `${model.id} ${size} inaccessible`);
    assert(!ui.shapes.some((v) => v.startsWith('auto_')));
    for (const shape of ui.shapes)
      assert(model.sizes.includes(selectGeneratorShape(model, shape, size)));
    for (const operation of ['generate', 'edit'] as const) {
      if (!model.endpoints[operation]) continue;
      const contract = contracts.find(
        (e: any) => e.endpoint === model.endpoints[operation]
      );
      assert(contract, model.id);
      const maxReferences = contract.inputs.image_urls?.maxItems;
      if (maxReferences !== undefined)
        assert(model.maxReferences <= maxReferences, `${model.id} refs`);
      for (const resolution of model.resolutions || [undefined]) {
        const request = validateCreativeRequest({
          model: model.id,
          operation,
          prompt: 'A ceramic cup',
          size,
          resolution,
          ...(operation === 'edit'
            ? { imageUrls: ['https://example.com/ref.png'] }
            : {}),
        });
        const payload: any = {
          prompt: request.prompt,
          ...buildCreativeImageOptions(request),
        };
        // FalProvider normalizes this endpoint's single-image response contract.
        if (model.id === 'flux-2-pro') delete payload.num_images;
        if (model.id === 'seedream-5.5') {
          // image_size is a union: enum presets OR custom width/height.
          // Validate the entire payload against its native strict schema.
          (operation === 'edit'
            ? seedream55EditInput
            : seedream55GenerateInput
          ).parse(payload);
        }
        for (const [key, value] of Object.entries(payload)) {
          const property = contract.inputs[key];
          assert(property, `${model.id} ${operation}: unsupported ${key}`);
          const allowed = enums(property, contract.schemas);
          if (allowed.length && typeof value !== 'object')
            assert(
              allowed.includes(value as string),
              `${model.id} ${key}=${value}`
            );
          if (typeof value === 'number') {
            if (property.minimum !== undefined)
              assert(value >= property.minimum);
            if (property.maximum !== undefined)
              assert(value <= property.maximum);
          }
        }
        for (const key of contract.required)
          assert(key in payload, `${model.id}: missing ${key}`);
        if (contract.inputs.num_images?.maximum !== undefined)
          assert(
            getCreativeOutputLimit(model.id) <=
              contract.inputs.num_images.maximum
          );
        payloads++;
      }
    }
  }
  for (const input of [
    { size: 'auto_999K' },
    { size: {} },
    { quality: 'unsupported-quality' },
    { outputFormat: 'gif' },
  ]) {
    assert.throws(
      () =>
        validateCreativeRequest({
          model: model.id,
          operation: 'generate',
          prompt: 'A cup',
          ...input,
        }),
      /Unsupported/
    );
  }
}
assert.throws(
  () =>
    validateCreativeRequest({
      model: 'flux-2-pro',
      operation: 'generate',
      prompt: 'A cup',
      outputFormat: 'webp',
    }),
  /WebP/
);
for (const model of CREATIVE_MODELS.filter((m) => m.productionEnabled)) {
  const contract = contracts.find(
    (e: any) => e.endpoint === model.endpoints.generate
  );
  const allowed = enums(contract.inputs.output_format || {}, contract.schemas);
  for (const quality of model.qualities)
    assert(
      enums(contract.inputs.quality || {}, contract.schemas).includes(quality)
    );
  for (const outputFormat of ['png', 'jpeg', 'webp']) {
    const input = {
      model: model.id,
      operation: 'generate',
      prompt: 'A cup',
      outputFormat,
    };
    if ((allowed.length ? allowed : ['png']).includes(outputFormat))
      validateCreativeRequest(input);
    else assert.throws(() => validateCreativeRequest(input), /format|WebP/);
  }
}
assert.equal(displaySizeRatio('square_hd'), displaySizeRatio('square'));
assert(isAutomaticSize('auto_1.5K'));
assert(!isAutomaticSize('square_hd'));
console.log(
  `Verified ${payloads} payloads against ${contracts.length} official model contracts; size grouping, model switching and invalid-parameter rejection passed. No paid calls.`
);
