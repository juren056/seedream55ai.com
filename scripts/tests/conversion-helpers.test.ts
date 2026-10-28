import assert from 'node:assert/strict';

import { classifyAnalyticsTraffic } from '../../src/lib/analytics-traffic';
import { estimateQuotedRequests } from '../../src/lib/quoted-request-estimate';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => {
    values.set(key, value);
  },
};
assert.equal(classifyAnalyticsTraffic('/', '', storage), undefined);
assert.equal(
  classifyAnalyticsTraffic('/', '?source=homepage_5s', storage),
  undefined,
  'UI labels do not classify a customer as QA'
);
assert.equal(
  classifyAnalyticsTraffic('/zh/admin/users', '', storage),
  'internal'
);
assert.equal(
  classifyAnalyticsTraffic('/', '', storage),
  'internal',
  'Admin test visits stay tagged in this tab'
);
values.clear();
assert.equal(classifyAnalyticsTraffic('/', '?qa=1', storage), 'internal');
assert.equal(
  classifyAnalyticsTraffic('/administrator', '', undefined),
  undefined
);
assert.equal(estimateQuotedRequests(100, 12), 8);
assert.equal(estimateQuotedRequests(450, 14), 32);
assert.equal(estimateQuotedRequests(1200, 26), 46);
assert.equal(
  estimateQuotedRequests(100, 48),
  2,
  'The quote includes batch outputs'
);
assert.equal(estimateQuotedRequests(100, 0), null);
assert.equal(estimateQuotedRequests(100, Number.NaN), null);
assert.equal(estimateQuotedRequests(-1, 12), null);
console.log(
  'Internal/QA classification and server-quote request estimates passed.'
);
