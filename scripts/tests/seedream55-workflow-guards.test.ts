import assert from 'node:assert/strict';

import {
  referencePrompt,
  referenceSetSchema,
} from '../../src/lib/reference-sets';
import { assertSameOriginWrite } from '../../src/lib/request-origin';
import { workflowEventParams } from '../../src/lib/workflow-analytics';

const set = {
  id: 'set1',
  name: 'Original product',
  items: [
    { assetId: 'a', role: 'Product' as const },
    { assetId: 'b', role: 'Scene' as const },
  ],
};
assert.match(referencePrompt(set, true), /Image 1: previous edit result/);
assert.match(referencePrompt(set, true), /Image 2: product reference/);
assert.match(referencePrompt(set, true), /Image 3: scene reference/);
assert.throws(() =>
  referenceSetSchema.parse({ ...set, items: [set.items[0], set.items[0]] })
);
assert.throws(() =>
  referenceSetSchema.parse({
    ...set,
    items: [{ assetId: 'a', role: 'arbitrary instructions' }],
  })
);
assert.throws(() =>
  referencePrompt(
    {
      ...set,
      items: Array.from({ length: 10 }, (_, index) => ({
        assetId: String(index),
        role: 'Other',
      })),
    },
    true
  )
);
const payload = {
  workflow: 'layer_review' as const,
  count: 2,
  format: 'zip' as const,
  prompt: 'private',
  email: 'private',
  taskId: 'private',
  url: 'https://private.invalid',
  text: 'private',
};
assert.deepEqual(workflowEventParams(payload), {
  workflow: 'layer_review',
  count: 2,
  format: 'zip',
});
assertSameOriginWrite(
  new Request('https://example.test/api', {
    headers: { origin: 'https://example.test' },
  })
);
assert.throws(() =>
  assertSameOriginWrite(
    new Request('https://example.test/api', {
      headers: { origin: 'https://evil.test' },
    })
  )
);
assert.throws(() =>
  assertSameOriginWrite(
    new Request('https://example.test/api', {
      headers: { 'sec-fetch-site': 'cross-site' },
    })
  )
);
console.log(
  'PASS: ordered role references, parent-inclusive maximum, role/duplicate rejection, telemetry allowlist, cross-origin write guards.'
);
