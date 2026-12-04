import assert from 'node:assert/strict';

import { SELECTABLE_CREATIVE_MODELS } from '../../src/config/creative-studio';
import { validateGpt26 } from '../../src/config/gpt26';
import { validateMagi2 } from '../../src/config/magi2';
import { KieMagiProvider } from '../../src/core/ai/kie-magi';
import { AIMediaType, AITaskStatus } from '../../src/core/ai/types';
import {
  issueGenerationQuote,
  verifyGenerationQuote,
} from '../../src/lib/signed-generation-quote';

const input = {
  model: 'magi-2',
  operation: 'generate',
  prompt: 'A slow camera move',
  duration: 5,
  aspectRatio: '16:9',
  generateAudio: false,
  imageUrls: [],
};
assert.equal(validateMagi2(input).credits, 60);
assert.equal(validateMagi2({ ...input, duration: 30 }).credits, 360);
for (const duration of [3, 31, 5.5, '5', NaN])
  assert.throws(() => validateMagi2({ ...input, duration }));
assert.throws(() => validateMagi2({ ...input, generateAudio: 'false' }));
assert.throws(() => validateMagi2({ ...input, operation: 'edit' }));
const edit = validateMagi2({
  ...input,
  operation: 'edit',
  imageUrls: ['https://example.com/first.png', 'https://example.com/last.png'],
});
assert.equal(edit.options.first_frame_url, 'https://example.com/first.png');
assert.equal(edit.options.last_frame_url, 'https://example.com/last.png');
assert(!('aspect_ratio' in edit.options));
for (const variant of ['flare', 'sunburst']) {
  const request = validateGpt26({
    model: `gpt-image-2.6-${variant}`,
    operation: 'generate',
    prompt: 'A paper sculpture',
    quality: 'high',
    outputCount: 1,
    outputFormat: 'png',
    size: 'square_hd',
    imageUrls: [],
  });
  assert.equal(request.model, `openai/gpt-image-2.6/${variant}/text-to-image`);
  assert.equal(request.credits, 20);
  const options = request.options;
  assert.equal(options.reasoning_effort, 'low');
  assert.equal(options.enable_safety_checker, true);
  assert.throws(() =>
    validateGpt26({
      model: `gpt-image-2.6-${variant}`,
      operation: 'edit',
      prompt: 'Edit',
    })
  );
  assert.throws(() =>
    validateGpt26({
      model: `gpt-image-2.6-${variant}`,
      operation: 'generate',
      prompt: 'A',
      outputFormat: 'svg',
    })
  );
  assert(
    !SELECTABLE_CREATIVE_MODELS.some(
      (model) => String(model.id) === `gpt-image-2.6-${variant}`
    )
  );
}
const secret = 'contract-test-only-secret-at-least-32-characters';
const token = await issueGenerationQuote({
  userId: 'u',
  intent: 'intent_1234567890123456',
  input,
  credits: 60,
  version: 'v1',
  secret,
});
const verify = (body: Record<string, unknown>) =>
  verifyGenerationQuote({
    userId: 'u',
    intent: 'intent_1234567890123456',
    input: body,
    token,
    secret,
  });
assert.equal((await verify(input)).credits, 60);
for (const changed of [
  { duration: 30 },
  { generateAudio: true },
  { aspectRatio: '9:16' },
])
  await assert.rejects(() => verify({ ...input, ...changed }));
const nativeFetch = globalThis.fetch;
let calls = 0;
globalThis.fetch = (async (_url, init) => {
  calls++;
  const body = JSON.parse(String(init?.body));
  assert.equal(body.model, 'magi-2/text-to-video');
  assert.equal(body.input.duration, 5);
  assert.equal(body.input.generate_audio, false);
  assert(!('n_frames' in body.input));
  assert(!('size' in body.input));
  return Response.json({ code: 200, data: { taskId: 'known-task' } });
}) as typeof fetch;
const provider = new KieMagiProvider({
  apiKey: 'test-key',
  uploadFile: async () => ({ url: 'https://example.com/saved.mp4' }),
});
try {
  const quote = validateMagi2(input);
  const result = await provider.generate({
    params: {
      mediaType: AIMediaType.VIDEO,
      model: quote.model,
      prompt: quote.prompt,
      options: quote.options,
    },
  });
  assert.equal(result.taskId, 'known-task');
  assert.equal(calls, 1);
  globalThis.fetch = async () => new Response('', { status: 503 });
  await assert.rejects(
    () =>
      provider.generate({
        params: {
          mediaType: AIMediaType.VIDEO,
          model: quote.model,
          prompt: quote.prompt,
          options: quote.options,
        },
      }),
    /outcome unknown/
  );
  globalThis.fetch = async () =>
    Response.json({
      code: 200,
      data: {
        taskId: 'known-task',
        state: 'fail',
        failMsg: 'content policy rejected',
      },
    });
  assert.equal(
    (await provider.query({ taskId: 'known-task' })).taskStatus,
    AITaskStatus.FAILED
  );
  globalThis.fetch = async () =>
    Response.json({
      code: 200,
      data: { taskId: 'wrong-task', state: 'success' },
    });
  await assert.rejects(
    () => provider.query({ taskId: 'known-task' }),
    /identity/
  );
  // A successful supplier response is not success until valid media is stored.
  let stored = false;
  const outputProvider = new KieMagiProvider({
    apiKey: 'test-key',
    uploadFile: async ({ contentType }) => {
      assert.equal(contentType, 'video/mp4');
      stored = true;
      return { url: 'https://seedream55ai.com/saved.mp4' };
    },
  });
  const mp4 = new Uint8Array([
    0, 0, 0, 12, 102, 116, 121, 112, 105, 115, 111, 109,
  ]);
  globalThis.fetch = async (url) =>
    String(url).includes('recordInfo')
      ? Response.json({
          code: 200,
          data: {
            taskId: 'known-task',
            state: 'success',
            resultJson: JSON.stringify({
              resultUrls: ['https://tempfile.ai/result.mp4'],
            }),
          },
        })
      : new Response(mp4, { headers: { 'content-type': 'video/mp4' } });
  const completed = await outputProvider.query({ taskId: 'known-task' });
  assert(stored);
  assert.equal(
    completed.taskInfo?.videos?.[0]?.videoUrl,
    'https://seedream55ai.com/saved.mp4'
  );
  globalThis.fetch = async () =>
    Response.json({
      code: 200,
      data: {
        taskId: 'known-task',
        state: 'success',
        resultJson: JSON.stringify({
          resultUrls: ['http://127.0.0.1/private.mp4'],
        }),
      },
    });
  await assert.rejects(
    () => outputProvider.query({ taskId: 'known-task' }),
    /media host/
  );
} finally {
  globalThis.fetch = nativeFetch;
}
console.log(
  'Model contracts, signed price parameters, provider identity and uncertain submission checks passed. No live inference.'
);
