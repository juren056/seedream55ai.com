import assert from 'node:assert/strict';

import { canShowCreationNudge } from '../../src/lib/creation-nudge-policy';

assert(canShowCreationNudge(null, 100));
assert(!canShowCreationNudge('100', 200));
assert(!canShowCreationNudge('100', 100 + 86399999));
assert(canShowCreationNudge('100', 100 + 86400000));
assert(
  !canShowCreationNudge('200', 100),
  'Clock rollback does not create repeated nudges'
);
assert(canShowCreationNudge('broken', 100));
console.log('Creation nudge daily cooldown and clock edge cases passed.');
