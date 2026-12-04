import assert from 'node:assert/strict';

process.env.VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED = 'true';
const { apiPost } = await import('../../src/lib/api-client');
const originalFetch = globalThis.fetch;
const runs: Array<Record<string, unknown>> = [];
let loseNextResponse = false;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const body = JSON.parse(String(init?.body));
  if (url === '/api/studio/quote')
    return Response.json({
      code: 0,
      data: {
        credits: 12,
        version: 'fixture',
        quoteToken: 'fixture-signed-token',
      },
    });
  assert.equal(url, '/api/studio/run');
  runs.push(body);
  await new Promise((resolve) => setTimeout(resolve, 5));
  if (loseNextResponse) {
    loseNextResponse = false;
    throw new TypeError('Network response lost after acceptance');
  }
  return Response.json({
    code: 0,
    data: { id: `stored-${body.clientIntentId}` },
  });
}) as typeof fetch;
try {
  const input = {
    model: 'seedream-5.5',
    operation: 'generate',
    prompt: 'Isolated test',
  };
  const concurrent = await Promise.all(
    Array.from({ length: 8 }, () =>
      apiPost<{ id: string }>('/api/studio/run', { ...input })
    )
  );
  assert.equal(runs.length, 1);
  assert.equal(new Set(concurrent.map((item) => item.id)).size, 1);
  assert.equal(runs[0].quoteToken, 'fixture-signed-token');
  const second = await apiPost<{ id: string }>('/api/studio/run', input);
  assert.notEqual(
    second.id,
    concurrent[0].id,
    'A deliberate new generation gets a new intent'
  );
  loseNextResponse = true;
  await assert.rejects(() => apiPost('/api/studio/run', input));
  const lost = runs.at(-1)?.clientIntentId;
  await apiPost('/api/studio/run', input);
  assert.equal(
    runs.at(-1)?.clientIntentId,
    lost,
    'Ambiguous retry reuses the accepted intent'
  );
  const beforePriceChange = runs.length;
  await assert.rejects(
    () =>
      apiPost('/api/studio/run', {
        ...input,
        confirmedCredits: 11,
        pricingVersion: 'fixture',
      }),
    /quote changed/
  );
  assert.equal(
    runs.length,
    beforePriceChange,
    'Changed quote must not submit a paid task'
  );
  console.log(
    'PASS: actual API client coalesces 8 concurrent clicks, forwards signed quote, creates fresh deliberate intent after success, reuses intent after lost response. All network calls mocked.'
  );
} finally {
  globalThis.fetch = originalFetch;
}
