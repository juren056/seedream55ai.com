import assert from 'node:assert/strict';

import {
  homeWorkflowFromSearch,
  homeWorkflowIds,
  workflowMode,
} from '../../src/lib/home-workflows';

for (const id of homeWorkflowIds) {
  assert.equal(homeWorkflowFromSearch(`?workflow=${id}`), id);
}
assert.equal(homeWorkflowFromSearch('?workflow=layerize'), undefined);
assert.equal(
  homeWorkflowFromSearch('?workflow=https://example.com'),
  undefined
);
assert.equal(homeWorkflowFromSearch('?productProject=saved-kit'), 'product');
assert.equal(
  homeWorkflowFromSearch('?characterProject=saved-kit'),
  'character'
);
assert.equal(
  homeWorkflowFromSearch('?productProject=saved-kit&workflow=edit'),
  'edit'
);
assert.equal(homeWorkflowFromSearch(''), undefined);
assert.equal(workflowMode('references'), 'edit');
assert.equal(workflowMode('edit'), 'edit');
assert.equal(workflowMode('transparent'), 'generate');
assert.equal(workflowMode('product'), 'edit');
assert.equal(workflowMode('character'), 'generate');
console.log(
  'PASS: homepage workflow allowlist, saved-project entry, explicit selection precedence and generator modes'
);
