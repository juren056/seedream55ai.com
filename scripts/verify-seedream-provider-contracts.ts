import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CREATIVE_MODELS,
  requireProductionCreativeModel,
  validateCreativeRequest,
} from '../src/config/creative-studio';
import { SEEDREAM_PROVIDER_CATALOG } from '../src/config/seedream-provider-catalog';
import { buildCreativeImageOptions } from '../src/lib/creative-image-options';
import { getSettingGroups, getSettings } from '../src/modules/config/settings';

// Independently downloaded official OpenAPI inputs, not generated from our registry.
const snapshot = JSON.parse(
  readFileSync(
    new URL(
      '../docs/evidence/seedream-fal-schema-20261026.json',
      import.meta.url
    ),
    'utf8'
  )
) as {
  endpoints: Array<{
    endpoint: string;
    required: string[];
    inputs: Record<
      string,
      { enum?: string[]; minimum?: number; maximum?: number }
    >;
  }>;
};
let checks = 0;
for (const spec of SEEDREAM_PROVIDER_CATALOG) {
  const model = CREATIVE_MODELS.find((item) => item.id === spec.id)!;
  assert.ok(model);
  assert.equal(model.maxReferences, spec.maxReferences);
  for (const [operation, providerModel] of Object.entries(model.endpoints)) {
    const contract = snapshot.endpoints.find(
      (item) => item.endpoint === providerModel
    )!;
    assert.ok(contract, `Missing official schema: ${providerModel}`);
    for (const size of model.sizes) {
      // A payload contract check never authorizes a production price or paid call.
      const request = {
        model,
        operation: operation as 'generate' | 'edit',
        providerModel,
        prompt: 'A cobalt blue cup on a white table.',
        imageUrls:
          operation === 'edit' ? ['https://example.com/reference.png'] : [],
        size,
        quality: '',
        resolution: undefined,
        outputFormat: 'png',
        outputCount: 1,
        credits: 0,
      };
      const payload: Record<string, unknown> = {
        prompt: request.prompt,
        ...buildCreativeImageOptions(request),
      };
      for (const [key, value] of Object.entries(payload)) {
        assert.ok(
          key in contract.inputs,
          `${providerModel}: unsupported ${key}`
        );
        const parameter = contract.inputs[key];
        if (parameter.enum)
          assert.ok(
            parameter.enum.includes(String(value)),
            `${providerModel}: ${key}=${value}`
          );
        if (typeof value === 'number') {
          if (parameter.minimum !== undefined)
            assert.ok(value >= parameter.minimum);
          if (parameter.maximum !== undefined)
            assert.ok(value <= parameter.maximum);
        }
      }
      for (const key of contract.required)
        assert.ok(key in payload, `${providerModel}: missing ${key}`);
      assert.equal(payload.enable_safety_checker, true);
      if (spec.maxImagesParameter) assert.equal(payload.max_images, 1);
      checks++;
    }
  }
  assert.equal(model.productionEnabled, true);
  assert.equal(requireProductionCreativeModel(model.id), model);
  const expected = (
    {
      'seedream-5-pro': [8, 10],
      'seedream-5-flash': [4, 4],
      'seedream-5-lite': [5, 5],
      'seedream-4.5': [6, 6],
      'seedream-4': [4, 4],
      'seedream-3': [4, null],
    } as const
  )[spec.id];
  for (const operation of model.operations) {
    for (const size of model.sizes) {
      const untrustedRequest = {
        model: model.id,
        operation,
        size,
        prompt: 'A cup',
        ...(operation !== 'generate'
          ? { imageUrls: ['https://example.com/reference.png'] }
          : {}),
        credits: 0, // A client cannot override the server tariff.
      };
      const quote = validateCreativeRequest(untrustedRequest);
      assert.equal(quote.credits, expected[operation === 'generate' ? 0 : 1]);
    }
  }
  assert.throws(
    () =>
      validateCreativeRequest({
        model: model.id,
        operation: 'generate',
        prompt: 'A cup',
        outputCount: 2,
      }),
    /Output count/
  );
  if (!spec.maxReferences) {
    assert.throws(
      () =>
        validateCreativeRequest({
          model: model.id,
          operation: 'edit',
          prompt: 'A cup',
          imageUrls: ['https://example.com/reference.png'],
        }),
      /support/
    );
  }
}
const pro = { model: 'seedream-5-pro', operation: 'generate', prompt: 'A cup' };
assert.equal(validateCreativeRequest(pro).credits, 8);
assert.equal(
  validateCreativeRequest({
    ...pro,
    operation: 'edit',
    imageUrls: ['https://example.com/a.png'],
  }).credits,
  10
);
assert.throws(
  () => validateCreativeRequest({ ...pro, outputFormat: 'webp' }),
  /WebP/
);
assert.throws(
  () => validateCreativeRequest({ ...pro, outputCount: 2 }),
  /Output count/
);
assert.throws(
  () =>
    validateCreativeRequest({
      ...pro,
      operation: 'edit',
      imageUrls: ['http://example.com/a.png'],
    }),
  /HTTPS/
);
const alias = requireProductionCreativeModel('seedream-5.5');
const backend = requireProductionCreativeModel('seedream-5-pro');
assert.equal(alias.backendModelId, backend.id);
assert.deepEqual(alias.endpoints, backend.endpoints);
assert.deepEqual(alias.credits, backend.credits);
assert.deepEqual(alias.sizes, backend.sizes);
for (const operation of alias.operations) {
  for (const size of alias.sizes) {
    const input = {
      model: alias.id,
      operation,
      size,
      prompt: 'A blue cup',
      ...(operation !== 'generate'
        ? { imageUrls: ['https://example.com/ref.png'] }
        : {}),
    };
    const quote = validateCreativeRequest(input);
    assert.equal(quote.credits, operation === 'generate' ? 8 : 10);
    assert.deepEqual(
      buildCreativeImageOptions(quote),
      buildCreativeImageOptions(
        validateCreativeRequest({ ...input, model: backend.id })
      )
    );
  }
}
assert.throws(
  () =>
    validateCreativeRequest({
      model: alias.id,
      operation: 'generate',
      prompt: 'A cup',
      outputFormat: 'webp',
    }),
  /WebP/
);
assert.throws(
  () =>
    validateCreativeRequest({
      model: alias.id,
      operation: 'generate',
      prompt: 'A cup',
      outputCount: 2,
    }),
  /Output count/
);
assert.equal(snapshot.endpoints.length, 13);
assert.ok(
  getSettingGroups().some(
    (group) => group.name === 'creative_studio' && group.tab === 'ai'
  )
);
assert.ok(
  getSettings().some(
    (field) =>
      field.name === 'creative_enabled_model_ids' &&
      field.group === 'creative_studio'
  )
);
console.log(
  `Seedream: ${checks} official-schema payload checks passed; billing and explicit Pro alias verified. No network requests.`
);
