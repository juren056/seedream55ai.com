import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { withRegistrationLocation } from '../../src/core/registration-location';
import {
  countryCurrency,
  formatReferencePrice,
  normalizeReferenceRates,
  REFERENCE_MAX_AGE,
  referenceCurrency,
} from '../../src/lib/price-reference';

const now = Date.parse('2026-11-28T08:00:00Z');
const rows = [
  { base: 'USD', quote: 'HKD', rate: 7.8, date: '2026-11-27' },
  { base: 'USD', quote: 'JPY', rate: 150, date: '2026-11-27' },
  { base: 'USD', quote: 'EUR', rate: 0.95, date: '2026-11-27' },
  { base: 'USD', quote: 'BTC', rate: 0.001, date: '2026-11-27' },
  { base: 'USD', quote: 'CNY', rate: -2, date: '2026-11-27' },
  { base: 'USD', quote: 'GBP', rate: 1, date: '2020-01-01' },
  { base: 'USD', quote: 'AUD', rate: 2, date: '2030-01-01' },
];
for (const [country, code] of Object.entries({
  HK: 'HKD',
  CN: 'CNY',
  JP: 'JPY',
  ES: 'EUR',
  US: 'USD',
  GB: 'GBP',
  UA: 'UAH',
  AU: 'AUD',
  CA: 'CAD',
  IN: 'INR',
  KR: 'KRW',
}))
  assert.equal(countryCurrency(country), code);
assert.equal(countryCurrency('XX'), 'USD');
assert.equal(countryCurrency(null), 'USD');
const snapshot = normalizeReferenceRates(rows, now);
assert.deepEqual(snapshot.rates, { USD: 1, HKD: 7.8, JPY: 150, EUR: 0.95 });
assert.throws(() =>
  normalizeReferenceRates([{ quote: 'HKD', rate: 7.8, date: 'wrong' }], now)
);
const data = { country: 'HK', ...snapshot };
assert.equal(referenceCurrency(data, 'auto', now), 'HKD');
assert.equal(referenceCurrency(data, 'JPY', now), 'JPY');
assert.equal(referenceCurrency(data, 'EUR', now), 'EUR');
assert.equal(referenceCurrency(data, 'INVALID', now), 'USD');
assert.equal(referenceCurrency(data, 'auto', now + REFERENCE_MAX_AGE), 'USD');
assert.equal(referenceCurrency(undefined, 'HKD', now), 'USD');
for (const locale of ['en', 'zh', 'ja', 'es']) {
  const hkd = formatReferencePrice(799, locale, 'HKD', 7.8);
  assert(hkd.includes('HKD'));
  assert(/62[.,]32/.test(hkd));
  assert(formatReferencePrice(799, locale, 'JPY', 150).includes('JPY'));
  assert(
    formatReferencePrice(0.4, locale, 'USD').includes('004'),
    'Sub-cent reference estimates retain precision'
  );
}
assert.equal(formatReferencePrice(0, 'en', 'USD'), 'USD 0.00');
const savedFetch = globalThis.fetch,
  savedNow = Date.now;
let clock = now,
  calls = 0,
  offline = false;
Date.now = () => clock;
globalThis.fetch = async (input, init) => {
  calls++;
  assert.equal(String(input), 'https://api.frankfurter.dev/v2/rates?base=USD');
  assert.equal(
    init?.headers,
    undefined,
    'No IP, cookie or account headers forwarded'
  );
  if (offline) throw Error('Offline');
  return Response.json(rows);
};
try {
  const { getReferenceRates } =
    await import('../../src/core/payment/reference-rates');
  const result = await Promise.all(
    Array.from({ length: 12 }, () => getReferenceRates())
  );
  assert.equal(calls, 1, 'Concurrent requests share one feed lookup');
  for (const r of result) assert.equal(r.rates.HKD, 7.8);
  await getReferenceRates();
  assert.equal(calls, 1, 'Warm cache does not re-fetch');
  const { Route } = await import('../../src/routes/api/price-reference');
  const handler = (Route.options as any).server.handlers.GET;
  const response = await withRegistrationLocation('JP', '203.0.113.8', () =>
    handler()
  );
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  const payload = await response.json();
  assert.equal(payload.data.country, 'JP');
  assert(!JSON.stringify(payload).includes('203.0.113.8'));
  clock += 7 * 3600_000;
  offline = true;
  assert.deepEqual(await getReferenceRates(), { rates: { USD: 1 }, dates: {} });
  const before = calls;
  await getReferenceRates();
  assert.equal(calls, before, 'Outage backoff prevents fetch storms');
} finally {
  globalThis.fetch = savedFetch;
  Date.now = savedNow;
}
// All conversion outputs are independent from the fixed-price product catalog.
assert(
  readFileSync('src/config/pricing.ts', 'utf8').includes("currency: 'usd'")
);
for (const file of [
  'pricing-table',
  'banana-checkout',
  'generation-purchase-dialog',
  'banana-upgrade',
]) {
  const code = readFileSync(`src/components/${file}.tsx`, 'utf8');
  assert(
    /ReferencePrice|CurrencyNotice|currencyNotice/.test(code),
    file + ' is covered'
  );
}
console.log(
  'PASS: IP currencies, manual override, four languages, rounding, stale/invalid feeds, outage fallback/backoff, concurrent cache, private geography response, USD contract and price entry coverage.'
);
