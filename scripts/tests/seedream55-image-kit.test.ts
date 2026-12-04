import assert from 'node:assert/strict';

import {
  executeImageKit,
  KitTaskFailed,
  productKitSchema,
  productScenes,
  type ImageKit,
} from '../../src/lib/image-kit';

const plan: ImageKit = {
  signature: 'fixture',
  jobs: productScenes.map((scene, index) => ({
    scene,
    intent: `intent-${index}`,
    credits: 14,
    version: 'fixture',
    status: 'ready',
  })),
};
let submissions = 0;
const submitted: string[] = [];
const first = await executeImageKit(plan, {
  submit: async (job) => {
    submissions++;
    submitted.push(job.intent);
    return { id: job.intent };
  },
  result: async (id) => {
    if (id === 'intent-1') throw new TypeError('Network timeout');
    if (id === 'intent-2')
      throw new KitTaskFailed('Confirmed provider rejection');
    return `https://fixtures.invalid/${id}.png`;
  },
  changed: () => {},
});
assert.deepEqual(
  first.jobs.map((job) => job.status),
  ['success', 'reconciling', 'failed', 'success']
);
assert.equal(submissions, 4);
const resumed = await executeImageKit(JSON.parse(JSON.stringify(first)), {
  submit: async () => {
    throw new Error('Must not submit accepted jobs twice');
  },
  result: async (id) => `https://fixtures.invalid/${id}.png`,
  changed: () => {},
});
assert.equal(submissions, 4);
assert.equal(resumed.jobs.filter((job) => job.status === 'success').length, 4);
assert.equal(resumed.jobs[0].url, first.jobs[0].url);
assert.equal(new Set(submitted).size, 4);
await assert.rejects(() =>
  executeImageKit(
    { ...plan, jobs: [...plan.jobs, plan.jobs[0]] },
    {
      submit: async () => ({ id: 'never' }),
      result: async () => 'never',
      changed: () => {},
    }
  )
);
console.log(
  'PASS: four bounded child tasks, individual success/failure/unknown state, persisted resume without duplicate submission, successful output preservation, five-child rejection. Mock provider only.'
);
let unsafeSubmissions = 0;
await assert.rejects(
  () =>
    executeImageKit(plan, {
      submit: async () => {
        unsafeSubmissions++;
        return { id: 'must-not-submit' };
      },
      result: async () => 'never',
      changed: async () => {
        throw new Error('Project storage unavailable');
      },
    }),
  /Project storage unavailable/
);
assert.equal(unsafeSubmissions, 0);
const durable = {
  ...plan,
  modelId: 'seedream-5.5',
  prompt: 'Fixture product',
  imageUrls: ['https://fixtures.invalid/product.png'],
  jobs: plan.jobs.map((job) => ({
    ...job,
    intent: `fixture-durable-${job.intent}`,
  })),
};
assert.equal(productKitSchema.parse(durable).jobs.length, 4);
assert.throws(() =>
  productKitSchema.parse({
    ...durable,
    jobs: [durable.jobs[0], durable.jobs[0]],
  })
);
console.log(
  'PASS: failed pre-submission durable journal blocks all model calls; product project schema rejects duplicate scenes.'
);

const { reusableProductJobs, characterKitSchema } =
  await import('../../src/lib/image-kit');
const signature = JSON.stringify({
  model: 'seedream-5.5',
  prompt: 'Product',
  imageUrls: ['https://fixtures.invalid/source.png'],
  scenes: productScenes,
});
const retained = reusableProductJobs(
  { ...resumed, signature },
  JSON.stringify({
    model: 'seedream-5.5',
    prompt: 'Product',
    imageUrls: ['https://fixtures.invalid/source.png'],
    scenes: productScenes.slice(1),
  }),
  productScenes.slice(1)
);
assert.equal(retained.length, 3);
assert.ok(retained.every((job) => job.status === 'success'));
assert.equal(retained[0].intent, resumed.jobs[1].intent);
assert.equal(
  reusableProductJobs(
    { ...resumed, signature },
    JSON.stringify({
      model: 'changed',
      prompt: 'Product',
      imageUrls: ['https://fixtures.invalid/source.png'],
    }),
    productScenes
  ).length,
  0
);
assert.equal(
  characterKitSchema.safeParse({
    sourceUrl: 'https://fixtures.invalid/source.png',
    signature: 'fixture',
    jobs: durable.jobs.map((job) => ({ ...job, scene: 'wave' })),
  }).success,
  false
);
console.log(
  'PASS: removing a product scene preserves remaining successful intents; changed generation inputs invalidate reuse; duplicate character poses rejected.'
);
