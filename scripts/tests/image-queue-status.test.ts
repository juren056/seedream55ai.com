import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import {
  finalQueueCountdown,
  providerImageQueue,
  waitingWindowProgress,
} from '../../src/lib/image-queue';

assert.deepEqual(
  [
    undefined,
    NaN,
    Infinity,
    -1,
    0,
    1,
    999,
    1000,
    9999,
    10_000,
    10_001,
    15_000,
  ].map(finalQueueCountdown),
  [
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    1,
    1,
    1,
    10,
    10,
    undefined,
    undefined,
  ]
);

assert.deepEqual(
  [-1, 0, 25, 100, 200].map((n) => waitingWindowProgress(0, 100, n)),
  [0, 0, 25, 100, 100]
);
assert.equal(waitingWindowProgress(0, 0, 10), undefined);
assert.equal(waitingWindowProgress(0, NaN, 10), undefined);
assert.equal(providerImageQueue('IN_PROGRESS', 5), undefined);
assert.equal(providerImageQueue('IN_QUEUE', 0)?.aheadCount, 0);
for (const value of [-1, 1.2, NaN, Infinity, '5', undefined])
  assert.equal(providerImageQueue('IN_QUEUE', value)?.aheadCount, undefined);

const require = createRequire(import.meta.url);
const { Miniflare } = createRequire(require.resolve('wrangler/package.json'))(
  'miniflare'
);
process.env.DATABASE_PROVIDER = 'd1';
const mf = new Miniflare({
  modules: true,
  script: 'export default {fetch(){return new Response("ok")}}',
  compatibilityDate: '2025-01-01',
  d1Databases: { DB: 'queue-status-isolated' },
});
try {
  const binding = await mf.getD1Database('DB');
  Object.assign(globalThis, { __CF_ENV__: { DB: binding } });
  const { getTableConfig } = await import('drizzle-orm/sqlite-core');
  const { aiTask } = await import('../../src/config/db/schema');
  const table = getTableConfig(aiTask);
  await binding.exec(
    `CREATE TABLE "${table.name}" (${table.columns.map((c) => `"${c.name}" ${['number', 'date', 'boolean', 'bigint'].includes(c.dataType) ? 'INTEGER' : 'TEXT'}${c.name === 'id' ? ' PRIMARY KEY' : ''}`).join(',')})`
  );
  const now = Date.now();
  const queue = JSON.stringify({
    _localQueue: { readyAt: now + 60000, params: { prompt: 'private' } },
  });
  async function insert(
    id: string,
    user: string,
    created: number,
    status = 'pending',
    result = queue,
    provider: string | null = null,
    deleted: number | null = null
  ) {
    await binding
      .prepare(
        'INSERT INTO ai_task(id,user_id,media_type,status,created_at,task_result,task_id,deleted_at) VALUES(?,?,?,?,?,?,?,?)'
      )
      .bind(id, user, 'image', status, created, result, provider, deleted)
      .run();
  }
  await insert('current', 'owner', now - 60000);
  await insert('a', 'earlier', now - 70000);
  await insert('b', 'earlier', now - 69000); // Same person counts once.
  await insert('same-owner', 'owner', now - 70000);
  await insert('later', 'later-user', now - 1000);
  await insert(
    'deleted',
    'deleted-user',
    now - 80000,
    'pending',
    queue,
    null,
    now
  );
  await insert('done', 'completed-user', now - 80000, 'success');
  await insert('processing', 'processing-user', now - 80000, 'processing');
  await insert(
    'provider',
    'provider-user',
    now - 80000,
    'pending',
    queue,
    'remote'
  );
  await insert('malformed', 'broken-user', now - 80000, 'pending', '{bad');
  await insert('aa-tie', 'tie-user', now - 60000); // Stable same-time ordering.
  const { db } = await import('../../src/core/db');
  const { eq } = await import('drizzle-orm');
  const { localImageQueueStatus } =
    await import('../../src/core/ai/image-queue-status');
  const [current] = await db()
    .select()
    .from(aiTask)
    .where(eq(aiTask.id, 'current'));
  const first = await localImageQueueStatus(current);
  assert.equal(first?.aheadCount, 2);
  assert.equal(first?.unit, 'users');
  assert.ok(first!.waitProgress! >= 50 && first!.waitProgress! <= 60);
  assert.ok(first!.waitRemainingMs! > 0);
  assert.deepEqual(Object.keys(first!).sort(), [
    'aheadCount',
    'source',
    'unit',
    'waitProgress',
    'waitRemainingMs',
  ]);
  assert.equal(JSON.stringify(first).includes('private'), false);
  await binding
    .prepare("UPDATE ai_task SET status='processing' WHERE user_id='earlier'")
    .run();
  assert.equal((await localImageQueueStatus(current))?.aheadCount, 1);
  for (const status of ['processing', 'success', 'failed', 'canceled'])
    assert.equal(
      await localImageQueueStatus({ ...current, status }),
      undefined
    );
  assert.equal(
    await localImageQueueStatus({ ...current, taskResult: '{bad' }),
    undefined
  );
  assert.equal(
    await localImageQueueStatus({ ...current, taskId: 'provider' }),
    undefined
  );
  console.log(
    'PASS real distinct-user counts, tie ordering, updates, terminal/provider/malformed exclusions, privacy, waiting progress and unknown provider position.'
  );
} finally {
  await mf.dispose();
}
