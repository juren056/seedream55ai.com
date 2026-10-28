import assert from 'node:assert/strict';

import { welcomeReward } from '../../src/config/product-facts';
import { rewardRequestEstimate } from '../../src/lib/creator-rewards';

const config = {
  initial_credits_enabled: 'true',
  initial_credits_amount: '20',
  initial_credits_valid_days: '30',
};
assert.deepEqual(welcomeReward(config), { amount: 20, days: 30 });
assert.equal(
  welcomeReward({ ...config, initial_credits_enabled: 'false' }),
  null
);
assert.equal(welcomeReward({ ...config, initial_credits_amount: '-1' }), null);
assert.equal(
  welcomeReward({ ...config, initial_credits_valid_days: 'NaN' }),
  null
);
assert.equal(rewardRequestEstimate(20, 12), 1);
assert.equal(rewardRequestEstimate(20, 24), 0);
assert.equal(rewardRequestEstimate(100, 8), 12);
assert.equal(rewardRequestEstimate(20, 0), null);
assert.equal(rewardRequestEstimate(20, undefined), null);
assert.equal(rewardRequestEstimate(20, -8), null);
assert.equal(rewardRequestEstimate(20.5, 8), null);
console.log(
  'Welcome reward eligibility/config and model-dependent request estimates passed.'
);
