import assert from 'node:assert/strict';

import { layerReviewStateSchema } from '../../src/lib/layer-review-state';
import {
  defaultLayerTransform,
  layerMatrix,
  orderedLayerIds,
  updateLayerTransform,
} from '../../src/lib/layer-transform';

const initial = defaultLayerTransform();
assert.deepEqual(layerMatrix(initial, 400, 200), [1, 0, -0, 1, 0, 0]);
assert.deepEqual(
  layerMatrix({ ...initial, x: 10, y: -20 }, 400, 200),
  [1, 0, -0, 1, 40, -40]
);
const [a, b, c, d, e, f] = layerMatrix({ ...initial, rotation: 90 }, 400, 200);
assert.ok(Math.abs(a * 200 + c * 100 + e - 200) < 1e-8);
assert.ok(Math.abs(b * 200 + d * 100 + f - 100) < 1e-8);
let state = {
  '0': { ...initial, group: 'pair' },
  '1': { ...initial, group: 'pair' },
};
state = updateLayerTransform(state, '0', { x: 12 }) as typeof state;
assert.equal(state['1'].x, 12);
state = updateLayerTransform(state, '1', { locked: true }) as typeof state;
assert.equal(updateLayerTransform(state, '0', { rotation: 45 }), state);
assert.equal(updateLayerTransform(state, '1', { opacity: 0 }), state);
assert.deepEqual(orderedLayerIds(3, ['2', '2', '99']), ['2', '0', '1']);
assert.equal(
  layerReviewStateSchema.safeParse({
    taskId: 'task',
    hidden: [],
    editedText: {},
    transforms: { '0': { ...initial, x: Infinity } },
  }).success,
  false
);
assert.deepEqual(
  layerReviewStateSchema.parse({ taskId: 'task', hidden: [], editedText: {} })
    .order,
  []
);
console.log(
  'PASS: shared export matrix, pivot invariance, grouped edits, lock protection, bounded state and legacy project defaults.'
);
