import assert from 'node:assert/strict';

import {
  isQueuePurchaseReturn,
  queuePurchaseReturnPath,
} from '../../src/lib/queue-purchase-return';

for (const prefix of ['', '/zh', '/ja', '/es']) {
  const path = queuePurchaseReturnPath(
    `${prefix}/?generation=resume&scene=poster`,
    'task_123'
  );
  assert.equal(path, `${prefix}/?scene=poster&queue_task=task_123#generator`);
  assert.equal(
    isQueuePurchaseReturn(
      new URL(path!, 'https://example.invalid').search,
      'task_123'
    ),
    true
  );
  assert.equal(isQueuePurchaseReturn('?queue_task=other', 'task_123'), false);
}
for (const path of [
  'https://evil.invalid/',
  '//evil.invalid/',
  '/\\evil.invalid/',
  'javascript:alert(1)',
])
  assert.equal(queuePurchaseReturnPath(path, 'task_123'), null);
for (const id of ['', '../other', 'task&generation=resume', 'x'.repeat(129)]) {
  assert.equal(queuePurchaseReturnPath('/', id), null);
  assert.equal(
    isQueuePurchaseReturn('?queue_task=' + encodeURIComponent(id), id),
    false
  );
}
console.log(
  'PASS locale-aware existing-task return, stale generation marker removal, mismatched IDs and unsafe redirect rejection.'
);
