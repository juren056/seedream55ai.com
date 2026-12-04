import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { SQL } from 'drizzle-orm';
import { getTableConfig, SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';

// The production D1 adapter and ledger execute against an in-memory SQLite
// binding. No env files, external DBs, model endpoints or payment APIs are used.
process.env.DATABASE_PROVIDER = 'd1';
process.env.VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED = 'true';
process.env.AUTH_SECRET = 'fixture-only-secret-never-use-in-production';
process.env.VITE_APP_URL = 'https://fixtures.invalid';
const sqlite = new DatabaseSync(':memory:');
const schema = await import('../../src/config/db/schema');
const dialect = new SQLiteSyncDialect();
for (const value of Object.values(schema)) {
  let table;
  try {
    table = getTableConfig(value as never);
  } catch {
    continue;
  }
  const columns = table.columns.map((column) => {
    let fallback = '';
    if (column.default instanceof SQL)
      fallback = ` DEFAULT ${dialect.sqlToQuery(column.default).sql}`;
    else if (column.default !== undefined)
      fallback = ` DEFAULT ${typeof column.default === 'string' ? `'${column.default.replaceAll("'", "''")}'` : Number(column.default)}`;
    return `"${column.name}" ${column.getSQLType()}${column.primary ? ' PRIMARY KEY' : ''}${fallback}`;
  });
  sqlite.exec(`CREATE TABLE "${table.name}" (${columns.join(',')})`);
  for (const index of table.indexes) {
    const config = index.config;
    if (config.columns.every((column) => 'name' in column))
      sqlite.exec(
        `CREATE ${config.unique ? 'UNIQUE ' : ''}INDEX "${config.name}" ON "${table.name}" (${config.columns.map((column) => `"${(column as { name: string }).name}"`).join(',')})`
      );
  }
}
class Statement {
  values: unknown[] = [];
  constructor(public query: string) {}
  bind(...values: unknown[]) {
    this.values = values;
    return this;
  }
  execute() {
    const statement = sqlite.prepare(this.query);
    const results = statement.all(...(this.values as never[]));
    return {
      results,
      success: true,
      meta: {
        changes: Number(sqlite.prepare('SELECT changes() AS n').get()!.n),
      },
    };
  }
  async all() {
    return this.execute();
  }
  async run() {
    return this.execute();
  }
  async raw() {
    const statement = sqlite.prepare(this.query);
    statement.setReturnArrays(true);
    return statement.all(...(this.values as never[]));
  }
  async first() {
    return this.execute().results[0] ?? null;
  }
}
(globalThis as any).__CF_ENV__ = {
  DB: {
    prepare: (query: string) => new Statement(query),
    async batch(statements: Statement[]) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const result = statements.map((statement) => statement.execute());
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  },
};
const privateObjects = new Map<string, { bytes: Uint8Array; mime: string }>();
let failPrivatePut = false;
let privatePuts = 0;
let failPrivateDelete = false;
(globalThis as any).__CF_ENV__.IMAGE_BUCKET = {
  async put(
    key: string,
    bytes: Uint8Array,
    options: { httpMetadata: { contentType: string } }
  ) {
    if (failPrivatePut) {
      failPrivatePut = false;
      throw new Error('Fixture bucket unavailable');
    }
    privatePuts++;
    privateObjects.set(key, {
      bytes: new Uint8Array(bytes),
      mime: options.httpMetadata.contentType,
    });
  },
  async get(key: string) {
    const object = privateObjects.get(key);
    return object
      ? {
          body: new Response(new Uint8Array(object.bytes)).body!,
          httpEtag: 'fixture',
          httpMetadata: { contentType: object.mime },
        }
      : null;
  },
  async delete(key: string) {
    if (failPrivateDelete) {
      failPrivateDelete = false;
      throw new Error('Fixture delete failure');
    }
    privateObjects.delete(key);
  },
};
const { grant, CreditTransactionScene } =
  await import('../../src/modules/credits/service');
const { createTask, updateTask, AITaskStatus } =
  await import('../../src/modules/ai-tasks/service');

const { getBalance } = await import('../../src/modules/credits/service');
const { validateCreativeRequest } =
  await import('../../src/config/creative-studio');
const { buildCreativeImageOptions } =
  await import('../../src/lib/creative-image-options');
for (const operation of ['generate', 'edit'])
  for (const count of [1, 2, 3, 4]) {
    const request = validateCreativeRequest({
      model: 'seedream-5.5',
      operation,
      prompt: 'Fixture product',
      size: 'auto_1K',
      outputCount: count,
      imageUrls:
        operation === 'edit' ? ['https://fixture.invalid/ref.png'] : [],
    });
    assert.equal(request.credits, (operation === 'edit' ? 14 : 12) * count);
    assert.equal(buildCreativeImageOptions(request).num_images, count);
  }
for (const count of [0, 5, 1.5, '2'])
  assert.throws(() =>
    validateCreativeRequest({
      model: 'seedream-5.5',
      operation: 'generate',
      prompt: 'Fixture',
      outputCount: count,
    })
  );
for (const [label, requested, delivered, unit, status] of [
  ['full', 4, 4, 12, 'success'],
  ['partial', 4, 2, 12, 'success'],
  ['edit', 4, 1, 14, 'success'],
  ['large', 2, 1, 24, 'success'],
  ['failed', 4, 0, 12, 'failed'],
  ['empty', 4, 0, 12, 'success'],
  ['canceled', 4, 0, 12, 'canceled'],
  ['duplicate', 4, 2, 12, 'success'],
  ['oversized', 2, 3, 12, 'success'],
  ['atomic', 4, 2, 12, 'success'],
] as const) {
  const uid = 'fixture-' + label;
  sqlite
    .prepare(
      'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
    )
    .run(uid, uid, uid + '@example.invalid', Date.now(), Date.now());
  await grant({ userId: uid, credits: 20, scene: 'payment' });
  await grant({ userId: uid, credits: 80, scene: 'payment' });
  const id = 'intent_batch_' + label;
  await createTask({
    id,
    userId: uid,
    mediaType: 'image',
    provider: 'fal',
    model:
      'bytedance/seedream/v5.5/' +
      (label === 'edit' ? 'edit' : 'text-to-image'),
    prompt: 'Fixture',
    costCredits: unit * requested,
    options: {
      num_images: requested,
      studioModelId: 'seedream-5.5',
      operation: label === 'edit' ? 'edit' : 'generate',
      image_size: 'auto_1K',
    },
  });
  assert.equal(await getBalance(uid), 100 - unit * requested);
  const images = Array.from({ length: delivered }, (_, i) => ({
    imageUrl:
      'https://fixture.invalid/' + (label === 'duplicate' ? 0 : i) + '.png',
  }));
  if (label === 'atomic') {
    sqlite.exec(
      `CREATE TEMP TRIGGER block_batch_settle BEFORE UPDATE ON ai_task WHEN NEW.id='${id}' AND NEW.status='success' BEGIN SELECT RAISE(ABORT,'fixture storage failure'); END`
    );
    await assert.rejects(
      updateTask({ taskId: id, status: status as any, taskResult: { images } })
    );
    assert.equal(
      await getBalance(uid),
      100 - unit * requested,
      'failed settlement rolls back refund'
    );
    sqlite.exec('DROP TRIGGER block_batch_settle');
  }
  await updateTask({
    taskId: id,
    status: status as any,
    taskResult: { images },
  });
  const invalid = ['empty', 'duplicate', 'oversized'].includes(label);
  const charged = status === 'success' && !invalid ? unit * delivered : 0;
  assert.equal(await getBalance(uid), 100 - charged, label);
  const allocations = sqlite
    .prepare(
      "SELECT consumed_detail FROM credit WHERE transaction_type='consume' AND user_id=?"
    )
    .get(uid)!;
  assert.equal(
    JSON.parse(String(allocations.consumed_detail)).reduce(
      (n: number, x: any) => n + x.creditsConsumed,
      0
    ),
    unit * requested,
    'original debit allocation remains immutable'
  );
  const settled = sqlite
    .prepare('SELECT cost_credits,status,task_result FROM ai_task WHERE id=?')
    .get(id)!;
  assert.equal(settled.cost_credits, charged, label);
  assert.equal(
    JSON.parse(String(settled.task_result)).batchSettlement.refundedCredits,
    unit * requested - charged
  );
  await updateTask({ taskId: id, status: AITaskStatus.FAILED });
  await updateTask({
    taskId: id,
    status: AITaskStatus.SUCCESS,
    taskResult: { images },
  });
  assert.equal(
    await getBalance(uid),
    100 - charged,
    'duplicate terminal ' + label
  );
  console.log(label, 'passed');
}
console.log(
  'Seedream batch validation, provider payload, per-image billing, partial/full/cancel refunds and callback idempotency passed.'
);
