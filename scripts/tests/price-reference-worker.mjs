import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Miniflare } from 'miniflare';

const root = path.resolve(
  process.argv[2] || '.artifacts/local-currency-20261128/output/server'
);
const config = JSON.parse(
  fs.readFileSync(path.join(root, 'wrangler.json'), 'utf8')
);
const modules = [
  config.main,
  ...fs
    .readdirSync(root, { recursive: true })
    .filter((f) => f !== config.main && /\.(mjs|js)$/.test(f)),
].map((f) => ({ type: 'ESModule', path: path.join(root, f) }));
const date = new Date().toISOString().slice(0, 10);
for (const country of ['HK', 'JP', 'ES', 'XX']) {
  let lookups = 0;
  const worker = new Miniflare({
    name: 'price-reference-fixture',
    modules,
    modulesRoot: root,
    cf: { country },
    compatibilityDate: config.compatibility_date,
    compatibilityFlags: config.compatibility_flags,
    d1Databases: { DB: 'reference-fixture' },
    r2Buckets: { IMAGE_BUCKET: 'reference-fixture' },
    assets: {
      directory: path.resolve(root, config.assets.directory),
      binding: 'ASSETS',
      routerConfig: { has_user_worker: true },
    },
    bindings: {
      ...config.vars,
      AUTH_SECRET: 'local-reference-fixture-only',
      NODE_ENV: 'production',
    },
    outboundService: async (request) => {
      assert.equal(
        request.url,
        'https://api.frankfurter.dev/v2/rates?base=USD'
      );
      for (const h of [
        'cookie',
        'cf-connecting-ip',
        'cf-ipcountry',
        'authorization',
      ])
        assert.equal(
          request.headers.get(h),
          null,
          'No visitor data leaves Worker'
        );
      lookups++;
      if (country === 'XX')
        return new Response('Offline fixture', { status: 503 });
      return Response.json([
        { base: 'USD', quote: 'HKD', rate: 7.8, date },
        { base: 'USD', quote: 'JPY', rate: 150, date },
        { base: 'USD', quote: 'EUR', rate: 0.95, date },
      ]);
    },
  });
  try {
    const call = () =>
      worker.dispatchFetch('https://seedream55ai.com/api/price-reference', {
        headers: { 'cf-ipcountry': 'US' },
      });
    const responses = await Promise.all([call(), call(), call()]);
    for (const response of responses) {
      assert.equal(response.status, 200);
      assert.match(response.headers.get('cache-control'), /private, no-store/);
      const json = await response.json();
      assert.equal(json.code, 0);
      assert.equal(
        json.data.country,
        country === 'XX' ? null : country,
        'Trusted CF metadata beats forged header'
      );
      assert.equal(json.data.rates.USD, 1);
      if (country !== 'XX') assert.equal(json.data.rates.HKD, 7.8);
      else assert.deepEqual(json.data.rates, { USD: 1 });
    }
    assert.equal(lookups, 1, 'Cold concurrency uses one feed request');
    const warm = await call();
    assert.equal(warm.status, 200);
    assert.equal(lookups, 1, 'Cache or failure backoff is effective');
    console.log(
      'PASS compiled Worker ' +
        country +
        ': private region response, concurrent cache, untrusted header isolation, ' +
        (country === 'XX' ? 'offline USD fallback' : 'local rate data')
    );
  } finally {
    await worker.dispose();
  }
}
