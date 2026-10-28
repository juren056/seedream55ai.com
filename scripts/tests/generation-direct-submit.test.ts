import assert from 'node:assert/strict';

import { apiPost } from '../../src/lib/api-client';

async function main() {
  const originalFetch = globalThis.fetch;
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  let quoteFails = false;
  let runFails = false;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push({ url, body: JSON.parse(String(init?.body)) });
    if (url === '/api/studio/quote')
      return Response.json(
        quoteFails
          ? { code: -1, message: 'Quote unavailable' }
          : { code: 0, data: { credits: 18, version: 'server-version' } }
      );
    if (runFails)
      return Response.json({ code: -1, message: 'Pricing changed' });
    return Response.json({ code: 0, data: { id: 'simulated-task' } });
  };
  try {
    const draft = {
      model: 'seedream-5.5',
      prompt: 'A small glass library',
      outputCount: 2,
      confirmedCredits: 1,
      pricingVersion: 'outdated',
    };
    assert.deepEqual(await apiPost('/api/studio/run', draft), {
      id: 'simulated-task',
    });
    assert.deepEqual(
      calls.map((call) => call.url),
      ['/api/studio/quote', '/api/studio/run']
    );
    assert.deepEqual(calls[1].body, {
      ...draft,
      confirmedCredits: 18,
      pricingVersion: 'server-version',
    });
    assert.equal(draft.confirmedCredits, 1, 'The caller draft is not mutated');
    calls.length = 0;
    quoteFails = true;
    await assert.rejects(
      apiPost('/api/studio/run', draft),
      /Quote unavailable/
    );
    assert.deepEqual(
      calls.map((call) => call.url),
      ['/api/studio/quote']
    );
    calls.length = 0;
    quoteFails = false;
    runFails = true;
    await assert.rejects(apiPost('/api/studio/run', draft), /Pricing changed/);
    assert.equal(
      calls.length,
      2,
      'Stale quote rejection must not retry inference'
    );
    calls.length = 0;
    runFails = false;
    await apiPost('/api/images/edit', {
      prompt: 'Keep the same product',
      image_urls: ['https://example.test/reference.webp'],
    });
    assert.equal(calls[0].body.operation, 'edit');
    assert.deepEqual(calls[0].body.imageUrls, [
      'https://example.test/reference.webp',
    ]);
    assert.equal(calls[1].url, '/api/images/edit');
    calls.length = 0;
    await apiPost('/api/check-in', {});
    assert.deepEqual(
      calls.map((call) => call.url),
      ['/api/check-in']
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
  console.log(
    'Direct generation: current quote, one submission, failure stops, legacy edit and unrelated actions passed. All requests mocked.'
  );
}
void main();
