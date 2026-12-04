import assert from 'node:assert/strict';

import { classifyAnalyticsTraffic } from '../../src/lib/analytics-traffic';

for (const path of [
  '/admin',
  '/zh/admin/users',
  '/ja/admin/users',
  '/demos/purchase-activity/',
  '/ja/demos/test',
])
  assert.equal(classifyAnalyticsTraffic(path, ''), 'internal');
for (const path of ['/', '/pricing', '/ja/pricing', '/administrator'])
  assert.equal(classifyAnalyticsTraffic(path, ''), undefined);
const values = new Map<string, string>();
const storage = {
  getItem: (k: string) => values.get(k) ?? null,
  setItem: (k: string, v: string) => {
    values.set(k, v);
  },
};
assert.equal(classifyAnalyticsTraffic('/ja/admin', '', storage), 'internal');
assert.equal(classifyAnalyticsTraffic('/pricing', '', storage), 'internal');
console.log(
  'PASS localized internal paths, demo exclusion, customer paths and internal-session persistence'
);
