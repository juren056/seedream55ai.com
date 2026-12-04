import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { validateImageProviderSettings } from '../../src/config/image-provider-routing';
import { checkApineedConnection } from '../../src/core/ai/apineed-connection';
import { getSettings } from '../../src/modules/config/settings';

const original = globalThis.fetch;
assert.equal(
  getSettings().find((s) => s.name === 'apineed_api_key')?.type,
  'password'
);
for (const locale of ['en', 'zh', 'ja', 'es']) {
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'));
  for (const key of [
    'admin.settings.groups.apineed.title',
    'admin.settings.fields.apineed_api_key',
    'admin.settings.apineed.help',
  ])
    assert.ok(messages[key]);
}
let calls = 0;
try {
  globalThis.fetch = async (url, init) => {
    calls++;
    assert.equal(url, 'https://apineed.com/v1/models');
    assert.equal(init?.method, undefined);
    assert.equal(init?.body, undefined);
    assert.equal(init?.redirect, 'manual');
    assert.equal(
      (init?.headers as Record<string, string>).Authorization,
      'Bearer test-only'
    );
    return Response.json({ data: [{ id: 'seedream-5.0-pro' }] });
  };
  assert.deepEqual(await checkApineedConnection(' test-only '), {
    modelCount: 1,
  });
  await assert.rejects(checkApineedConnection(' '), /required/);
  assert.equal(calls, 1);
  for (const status of [401, 403, 429, 500]) {
    globalThis.fetch = async () => new Response('secret-test-only', { status });
    await assert.rejects(
      checkApineedConnection('test-only'),
      (e) =>
        e instanceof Error &&
        e.message === `APINeed connection rejected (${status})`
    );
  }
  globalThis.fetch = async (_url, init) => {
    assert.equal(init?.redirect, 'manual');
    return new Response(null, {
      status: 302,
      headers: { Location: 'https://example.invalid/credential-trap' },
    });
  };
  await assert.rejects(
    checkApineedConnection('test-only'),
    /APINeed connection rejected \(302\)/
  );
  for (const payload of [
    { success: true },
    { data: [{}] },
    { data: [{ id: 7 }] },
    null,
  ]) {
    globalThis.fetch = async () => Response.json(payload);
    await assert.rejects(
      checkApineedConnection('test-only'),
      /invalid model catalog/
    );
  }
  globalThis.fetch = async () => {
    throw new Error('test-only sensitive response');
  };
  await assert.rejects(
    checkApineedConnection('test-only'),
    (e) => e instanceof Error && !e.message.includes('test-only')
  );
  assert.throws(
    () =>
      validateImageProviderSettings({ image_provider_seedream_5_5: 'apineed' }),
    /Invalid/
  );
  console.log(
    'APINeed read-only credential checks passed; unsupported image routing remains blocked.'
  );
} finally {
  globalThis.fetch = original;
}
