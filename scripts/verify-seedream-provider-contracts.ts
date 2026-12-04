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
const nativeSnapshot = JSON.parse(
  readFileSync(
    new URL(
      '../docs/evidence/seedream55-fal-schema-20261113.json',
      import.meta.url
    ),
    'utf8'
  )
) as typeof snapshot;
const contracts = [...snapshot.endpoints, ...nativeSnapshot.endpoints];
let checks = 0;
for (const spec of SEEDREAM_PROVIDER_CATALOG) {
  const model = CREATIVE_MODELS.find((item) => item.id === spec.id)!;
  assert.ok(model);
  assert.equal(model.maxReferences, spec.maxReferences);
  for (const [operation, providerModel] of Object.entries(model.endpoints)) {
    const contract = contracts.find((item) => item.endpoint === providerModel)!;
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
      'seedream-5.5': [12, 14],
      'seedream-5-pro': [12, 14],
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
      assert.equal(
        quote.credits,
        expected[operation === 'generate' ? 0 : 1]! +
          (size === 'auto_2K' &&
          (spec.id === 'seedream-5.5' || spec.id === 'seedream-5-pro')
            ? 12
            : 0)
      );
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
assert.equal(validateCreativeRequest(pro).credits, 12);
assert.equal(
  validateCreativeRequest({
    ...pro,
    operation: 'edit',
    imageUrls: ['https://example.com/a.png'],
  }).credits,
  14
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
const native = requireProductionCreativeModel('seedream-5.5');
const backend = requireProductionCreativeModel('seedream-5-pro');
assert.notDeepEqual(native.endpoints, backend.endpoints);
assert.deepEqual(native.credits, backend.credits);
for (const operation of ['generate', 'edit']) {
  const request = validateCreativeRequest({
    model: native.id,
    operation,
    prompt: 'A blue cup. Transparent background.',
    ...(operation === 'edit'
      ? { imageUrls: ['https://example.com/ref.png'] }
      : {}),
  });
  const options = buildCreativeImageOptions(request);
  assert.equal(options.background, 'transparent');
  assert.equal(options.output_format, 'png');
  assert.equal(
    buildCreativeImageOptions({ ...request, outputFormat: 'jpeg' }).background,
    undefined
  );
  assert.equal(
    buildCreativeImageOptions({ ...request, model: backend }).background,
    undefined
  );
}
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
  `Seedream: ${checks} official-schema payload checks passed; billing and native Seedream 5.5 verified. No network requests.`
);
