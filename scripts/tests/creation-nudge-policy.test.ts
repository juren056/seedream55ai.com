import assert from 'node:assert/strict';

import {
  canShowCreationNudge,
  CREATION_NUDGE_DELAY_MS,
} from '../../src/lib/creation-nudge-policy';

assert(canShowCreationNudge(null, 100));
assert(!canShowCreationNudge('100', 200));
assert.equal(CREATION_NUDGE_DELAY_MS, 5000);
assert(!canShowCreationNudge('100', 100 + 10799999));
assert(canShowCreationNudge('100', 100 + 10800000));
assert(
  !canShowCreationNudge('200', 100),
  'Clock rollback does not create repeated nudges'
);
assert(canShowCreationNudge('broken', 100));
console.log(
  'Creation nudge five-second delay, three-hour cooldown and clock edge cases passed.'
);
