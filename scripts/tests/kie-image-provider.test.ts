import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  imageProviderSetting,
  KIE_ROUTABLE_MODELS,
  validateImageProviderSettings,
} from '../../src/config/image-provider-routing';
import { seedream55ProviderSize } from '../../src/config/seedream55-size';
import { KieImageProvider } from '../../src/core/ai/kie-image';
import {
  buildKieImageRequest,
  selectedImageProvider,
} from '../../src/core/ai/kie-image-routing';
import {
  AIMediaType,
  AITaskStatus,
  type AIGenerateParams,
} from '../../src/core/ai/types';
import {
  getSettingGroups,
  getSettings,
} from '../../src/modules/config/settings';
import { getTestSpec } from '../../src/modules/config/settings-test-specs';

const request: AIGenerateParams = {
  mediaType: AIMediaType.IMAGE,
  model: 'bytedance/seedream/v5.5/text-to-image',
  prompt: 'A ceramic cup in morning sunlight',
  options: {
    image_size: seedream55ProviderSize('3:4', '1.5K'),
    num_images: 1,
    output_format: 'png',
    enable_safety_checker: true,
  },
};
const mapped = buildKieImageRequest(request)!;
assert.equal(mapped.model, 'seedream/5-5-text-to-image');
assert.deepEqual(mapped.input, {
  prompt: request.prompt,
  aspect_ratio: '3:4',
  size: '1.5K',
  output_format: 'png',
  nsfw_checker: true,
});
const configs = { [imageProviderSetting('seedream-5.5')]: 'kie' };
assert.equal(selectedImageProvider({}, 'fal', request), 'fal');
assert.equal(selectedImageProvider(configs, 'fal', request), 'kie');
for (const change of [
  { num_images: 2 },
  { image_size: 'auto_1K' },
  { seed: 123 },
  { mask_url: 'https://example.com/mask.png' },
  { output_format: 'webp' },
  { image_size: { width: 1400, height: 1300 } },
]) {
  const incompatible = {
    ...request,
    options: { ...request.options, ...change },
  };
  assert.equal(buildKieImageRequest(incompatible), null);
  assert.equal(selectedImageProvider(configs, 'fal', incompatible), 'fal');
}
assert.equal(
  buildKieImageRequest({ ...request, prompt: 'x'.repeat(5001) }),
  null
);
const edited = buildKieImageRequest({
  ...request,
  model: 'bytedance/seedream/v5.5/edit',
  options: {
    ...request.options,
    image_size: 'auto_2K',
    image_urls: ['https://example.com/ref.png'],
    background: 'transparent',
  },
})!;
assert.equal(edited.input.aspect_ratio, 'auto');
assert.equal(edited.input.background, 'transparent');
assert.deepEqual(edited.input.image_urls, ['https://example.com/ref.png']);
for (const [model, expected, options] of [
  [
    'bytedance/seedream/v5/pro/text-to-image',
    'seedream/5-pro-text-to-image',
    { image_size: 'square_hd', output_format: 'png' },
  ],
  [
    'bytedance/seedream/v5/flash/edit',
    'seedream/5-flash-image-to-image',
    {
      image_size: 'square_hd',
      output_format: 'png',
      image_urls: ['https://example.com/ref.png'],
    },
  ],
  [
    'fal-ai/bytedance/seedream/v4/text-to-image',
    'bytedance/seedream-v4-text-to-image',
    { image_size: 'square_hd' },
  ],
  [
    'fal-ai/bytedance/seedream/v3/text-to-image',
    'bytedance/seedream',
    { image_size: 'square_hd' },
  ],
  [
    'google/nano-banana-2.1',
    'nano-banana-2-1',
    {
      aspect_ratio: '16:9',
      resolution: '4K',
      output_format: 'png',
      limit_generations: true,
      safety_tolerance: '4',
    },
  ],
  [
    'fal-ai/nano-banana-2/edit',
    'nano-banana-2',
    {
      aspect_ratio: 'auto',
      output_format: 'jpeg',
      image_urls: ['https://example.com/ref.png'],
    },
  ],
  [
    'fal-ai/nano-banana-pro',
    'nano-banana-pro',
    { aspect_ratio: '1:1', output_format: 'png' },
  ],
] as const)
  assert.equal(
    buildKieImageRequest({ ...request, model, options })?.model,
    expected
  );
assert.equal(
  buildKieImageRequest({
    ...request,
    model: 'fal-ai/nano-banana-pro/edit',
    options: {
      aspect_ratio: 'auto',
      image_urls: Array(9).fill('https://example.com/ref.png'),
    },
  }),
  null
);
assert.equal(
  buildKieImageRequest({
    ...request,
    model: 'bytedance/seedream/v5.5/layerize',
  }),
  null
);
assert.equal(
  buildKieImageRequest({
    ...request,
    model: 'openai/gpt-image-2.5/flare/text-to-image',
  }),
  null
);
validateImageProviderSettings(configs);
assert.throws(() =>
  validateImageProviderSettings({
    [imageProviderSetting('seedream-5.5')]: 'unknown',
  })
);
assert.equal(
  getSettings().find((s) => s.name === 'kie_api_key')?.type,
  'password'
);
assert.ok(getSettingGroups().some((s) => s.name === 'kie'));
assert.equal(getTestSpec('kie')?.fields.length, 0);
for (const { id } of KIE_ROUTABLE_MODELS)
  assert.equal(
    getSettings().find((s) => s.name === imageProviderSetting(id))
      ?.defaultValue,
    'fal'
  );
for (const locale of ['en', 'zh', 'ja', 'es']) {
  const catalog = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  assert.ok(catalog['admin.settings.kie.help']);
  for (const { id } of KIE_ROUTABLE_MODELS)
    assert.ok(catalog[`admin.settings.fields.${imageProviderSetting(id)}`]);
}

const originalFetch = globalThis.fetch;
const calls: Array<{ url: string; body?: Record<string, unknown> }> = [];
let response: unknown = { code: 200, data: { taskId: 'test-task' } };
let httpStatus = 200;
globalThis.fetch = async (url, init) => {
  calls.push({
    url: String(url),
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  });
  assert.equal(
    new Headers(init?.headers).get('Authorization'),
    'Bearer test-only-placeholder'
  );
  return new Response(JSON.stringify(response), {
    status: httpStatus,
    headers: { 'Content-Type': 'application/json' },
  });
};
try {
  const provider = new KieImageProvider({ apiKey: 'test-only-placeholder' });
  const created = await provider.generate({
    params: { ...request, callbackUrl: 'https://example.com/fal-webhook' },
  });
  assert.equal(created.taskStatus, AITaskStatus.PENDING);
  assert.deepEqual(calls[0].body, mapped);
  assert.equal('callBackUrl' in calls[0].body!, false);
  response = { code: 200, data: 25.5 };
  assert.equal(await provider.balance(), 25.5);
  assert.ok(calls.at(-1)?.url.endsWith('/chat/credit'));
  assert.equal(calls.at(-1)?.body, undefined);
  for (const [state, expected] of [
    ['waiting', AITaskStatus.PENDING],
    ['queuing', AITaskStatus.PENDING],
    ['generating', AITaskStatus.PROCESSING],
    ['fail', AITaskStatus.FAILED],
  ] as const) {
    response = {
      code: 200,
      data: {
        taskId: 'test-task',
        state,
        failMsg: 'content policy violation',
        failCode: 'CONTENT_POLICY',
      },
    };
    const result = await provider.query({ taskId: 'test-task' });
    assert.equal(result.taskStatus, expected);
    if (state === 'fail')
      assert.equal(result.taskInfo?.errorMessage, 'content policy violation');
  }
  response = {
    code: 200,
    data: {
      taskId: 'test-task',
      state: 'success',
      resultJson: JSON.stringify({
        resultUrls: ['https://example.com/image.png'],
      }),
    },
  };
  assert.equal(
    (await provider.query({ taskId: 'test-task' })).taskInfo?.images?.[0]
      .imageUrl,
    'https://example.com/image.png'
  );
  let persistedType = '';
  const storing = new KieImageProvider({
    apiKey: 'test-only-placeholder',
    customStorage: true,
    saveFiles: async (files) => {
      persistedType = files[0].contentType;
      return files.map((f) => ({
        ...f,
        url: 'https://storage.example.com/saved.jpg',
      }));
    },
  });
  assert.equal(
    (
      await storing.query({
        taskId: 'test-task',
        taskResult: { outputFormat: 'jpeg' },
      })
    ).taskInfo?.images?.[0].imageUrl,
    'https://storage.example.com/saved.jpg'
  );
  assert.equal(persistedType, 'image/jpeg');
  for (const data of [
    { state: 'surprise' },
    { state: 'success', resultJson: 'bad' },
    { state: 'success', resultJson: '{"resultUrls":[]}' },
    { taskId: 'wrong', state: 'waiting' },
  ]) {
    response = { code: 200, data };
    await assert.rejects(() => provider.query({ taskId: 'test-task' }));
  }
  response = { code: 401, msg: 'invalid key test-only-placeholder' };
  await assert.rejects(
    () => provider.balance(),
    (e) => e instanceof Error && !e.message.includes('test-only-placeholder')
  );
  httpStatus = 503;
  await assert.rejects(() => provider.generate({ params: request }), /503/);
  assert.equal(
    calls.filter((c) => c.url.endsWith('/jobs/createTask')).length,
    2,
    'No automatic resubmission after rejection'
  );
  const before = calls.length;
  await assert.rejects(() =>
    provider.generate({
      params: { ...request, options: { ...request.options, num_images: 4 } },
    })
  );
  assert.equal(
    calls.length,
    before,
    'Unsupported request rejected before HTTP'
  );
} finally {
  globalThis.fetch = originalFetch;
}
const service = readFileSync('src/modules/images/service.ts', 'utf8');
assert.ok(service.includes('provider: provider.name'));
assert.ok(service.includes('resolveProvider(configs, task.provider)'));
assert.ok(service.includes('status: AITaskStatus.FAILED'));
assert.ok(service.includes('completeTaskAfterOutputSafety'));
console.log(
  'Kie contract tests passed: 8 model mappings, compatibility fallback, config/i18n, read-only key test, polling, failure, storage, no paid network calls.'
);
