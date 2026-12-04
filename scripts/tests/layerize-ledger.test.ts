import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { SQL } from 'drizzle-orm';
import { getTableConfig, SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';

// The production D1 adapter and ledger execute against an in-memory SQLite
// binding. No env files, external DBs, model endpoints or payment APIs are used.
process.env.DATABASE_PROVIDER = 'd1';
process.env.VITE_SEEDREAM55_WORKFLOWS_V2_ENABLED = 'true';
process.env.VITE_SEEDREAM55_LAYERIZE_ENABLED = 'true';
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

const { createTask, updateTask, findTask, AITaskStatus } =
  await import('../../src/modules/ai-tasks/service');
const { grant, getBalance, CreditTransactionScene } =
  await import('../../src/modules/credits/service');
const { LAYERIZE_MODEL, layerizePricing } =
  await import('../../src/lib/layerize-pricing');
const { seedream55LayerizeOutput } =
  await import('../../src/lib/seedream55-contract');
globalThis.fetch = async () => {
  throw new Error('No network allowed in ledger tests');
};
assert.equal(layerizePricing('auto_1.5K', 6).supplierEstimateUsd, 0.192);
assert.equal(layerizePricing('auto_2K', 6).supplierEstimateUsd, 0.255);
assert.throws(() => layerizePricing('auto', 6));
const now = Date.now();
sqlite
  .prepare(
    'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
  )
  .run('layer-user', 'Fixture', 'fixture@example.invalid', now, now);
await grant({
  userId: 'layer-user',
  credits: 1000,
  scene: CreditTransactionScene.PAYMENT,
  description: 'Fixture',
});
const input = (id: string) => ({
  id,
  userId: 'layer-user',
  mediaType: 'image',
  provider: 'fal',
  model: LAYERIZE_MODEL,
  prompt: 'Fixture',
  costCredits: 77,
  options: { image_size: 'auto_1.5K', max_images: 6, requestHash: id },
});
const attempts = await Promise.allSettled(
  Array.from({ length: 8 }, () => createTask(input('intent_layer_one')))
);
assert.equal(attempts.filter((x) => x.status === 'fulfilled').length, 1);
assert.equal(await getBalance('layer-user'), 923);
const result = {
  images: Array.from({ length: 3 }, (_, i) => ({
    imageUrl: `https://fixtures.invalid/${i}.png`,
  })),
  layers: Array.from({ length: 3 }, (_, i) => ({
    image: {
      url: `https://fixtures.invalid/${i}.png`,
      width: null,
      height: null,
    },
    z_index: i,
    name: null,
    description: null,
    bounding_box: null,
    text_recognition: null,
  })),
};
assert.equal(
  seedream55LayerizeOutput.parse({
    ...result,
    images: result.layers.map((l) => l.image),
  }).layers.length,
  3
);
await Promise.all(
  Array.from({ length: 8 }, () =>
    updateTask({
      taskId: 'intent_layer_one',
      status: AITaskStatus.SUCCESS,
      taskResult: result,
    })
  )
);
assert.equal(await getBalance('layer-user'), 959);
assert.equal((await findTask('intent_layer_one')).costCredits, 41);
await updateTask({ taskId: 'intent_layer_one', status: AITaskStatus.FAILED });
assert.equal(await getBalance('layer-user'), 959);
await createTask(input('intent_layer_fail'));
assert.equal(await getBalance('layer-user'), 882);
await Promise.all(
  Array.from({ length: 8 }, () =>
    updateTask({ taskId: 'intent_layer_fail', status: AITaskStatus.FAILED })
  )
);
assert.equal(await getBalance('layer-user'), 959);
assert.equal((await findTask('intent_layer_fail')).costCredits, 0);
await createTask(input('intent_layer_cancel'));
await updateTask({
  taskId: 'intent_layer_cancel',
  status: AITaskStatus.CANCELED,
});
assert.equal(await getBalance('layer-user'), 959);
await createTask(input('intent_layer_invalid'));
await assert.rejects(() =>
  updateTask({
    taskId: 'intent_layer_invalid',
    status: AITaskStatus.SUCCESS,
    taskResult: { images: [], layers: [] },
  })
);
assert.equal((await findTask('intent_layer_invalid')).status, 'pending');
assert.equal(await getBalance('layer-user'), 882);
await updateTask({
  taskId: 'intent_layer_invalid',
  status: AITaskStatus.FAILED,
});
await assert.rejects(() =>
  createTask({ ...input('intent_layer_insufficient'), costCredits: 2000 })
);
assert.equal(await findTask('intent_layer_insufficient'), undefined);
assert.equal(await getBalance('layer-user'), 959);
console.log(
  'PASS: D1 atomic reservation, eight-way replay, actual-count settlement, repeated success/failure, cancellation, nullable official output, invalid results, insufficient funds; no network'
);
const assetId = 'asset_' + 'a'.repeat(40);
sqlite
  .prepare(
    'INSERT INTO post (id,user_id,type,slug,status,content) VALUES (?,?,?,?,?,?)'
  )
  .run(
    assetId,
    'layer-user',
    'private_creative_asset',
    assetId,
    'ready',
    JSON.stringify({
      key: `private-workflows/${assetId}`,
      mime: 'image/png',
      bytes: 1024,
      width: 1024,
      height: 1024,
    })
  );
(globalThis as any).__CF_ENV__.IMAGE_BUCKET = {
  get: async () => ({
    body: new ReadableStream({
      start(c) {
        c.close();
      },
    }),
  }),
};
const { priceCreativeRequest } =
  await import('../../src/modules/images/pricing');
const request = {
  userId: 'layer-user',
  model: 'seedream-5.5',
  operation: 'layerize',
  prompt: '',
  imageUrls: [`https://fixtures.invalid/api/studio/assets/${assetId}`],
  size: 'auto_1.5K',
  outputCount: 1,
  outputFormat: 'png',
  maxImages: 6,
  recognizeText: true,
};
const priced = await priceCreativeRequest(request);
assert.equal(priced.request.credits, 77);
await assert.rejects(() =>
  priceCreativeRequest({ ...request, userId: 'someone-else' })
);
await assert.rejects(() => priceCreativeRequest({ ...request, maxImages: 30 }));
await assert.rejects(() => priceCreativeRequest({ ...request, size: 'auto' }));
await assert.rejects(() =>
  priceCreativeRequest({
    ...request,
    imageUrls: ['https://untrusted.invalid/a.png'],
  })
);
sqlite
  .prepare('INSERT INTO config (name,value) VALUES (?,?)')
  .run('fal_api_key', 'fixture-not-a-real-key');
sqlite
  .prepare('INSERT INTO config (name,value) VALUES (?,?)')
  .run('creative_paid_models_enabled', 'true');
sqlite
  .prepare('INSERT INTO config (name,value) VALUES (?,?)')
  .run('creative_enabled_model_ids', 'seedream-5.5');
let submissions = 0;
globalThis.fetch = async (url, init) => {
  assert(
    String(url).startsWith(
      'https://queue.fal.run/bytedance/seedream/v5.5/layerize?'
    )
  );
  assert.equal(init?.method, 'POST');
  const payload = JSON.parse(String(init?.body));
  assert.equal(payload.max_images, 6);
  assert.equal(payload.num_images, undefined);
  assert.equal(payload.image_urls, undefined);
  assert.equal(payload.image_size, 'auto_1.5K');
  assert.equal(payload.enable_safety_checker, true);
  assert.equal(payload.enable_text_recognition, true);
  assert(payload.image_url.includes('access='));
  submissions++;
  return new Response(JSON.stringify({ request_id: 'fixture-provider-id' }), {
    status: 200,
  });
};
const { runCreativeImage } = await import('../../src/modules/images/service');
const submitted = await runCreativeImage({
  ...request,
  intent: { taskId: 'intent_layer_submit', requestHash: 'fixture-request' },
  confirmedCredits: 77,
  pricingVersion: priced.version,
});
assert.equal(submitted.status, 'processing');
await runCreativeImage({
  ...request,
  intent: { taskId: 'intent_layer_submit', requestHash: 'fixture-request' },
  confirmedCredits: 77,
  pricingVersion: priced.version,
});
assert.equal(submissions, 1);
await assert.rejects(() =>
  runCreativeImage({
    ...request,
    intent: { taskId: 'intent_layer_submit', requestHash: 'different' },
    confirmedCredits: 77,
    pricingVersion: priced.version,
  })
);
const { FalProvider } = await import('../../src/core/ai/fal');
const normalized = await new FalProvider({
  apiKey: 'fixture-only',
  customStorage: false,
}).normalizeWebhookPayload({
  ...result,
  images: result.layers.map((l) => l.image),
});
assert.equal(normalized.taskInfo?.layers?.length, 3);
console.log(
  'PASS: owner-only input, source constraints, layer quote, signed private reference, exact fal payload, one submission per intent, nullable provider normalization'
);

const { issueGenerationQuote, verifyGenerationQuote } =
  await import('../../src/lib/signed-generation-quote');
const q = {
  userId: 'layer-user',
  intent: 'fixture_layer_quote_123',
  input: request,
  credits: 77,
  version: priced.version,
  secret: 'fixture-only-secret-never-use-in-production',
};
const token = await issueGenerationQuote(q);
await verifyGenerationQuote({ ...q, token });
await assert.rejects(() =>
  verifyGenerationQuote({ ...q, token, input: { ...request, maxImages: 15 } })
);
await assert.rejects(() =>
  verifyGenerationQuote({
    ...q,
    token,
    input: { ...request, recognizeText: false },
  })
);
await assert.rejects(() =>
  verifyGenerationQuote({ ...q, token, userId: 'someone-else' })
);
const beforeFault = await getBalance('layer-user');
await createTask(input('intent_layer_atomic_fault'));
const binding = (globalThis as any).__CF_ENV__.DB;
const batch = binding.batch;
binding.batch = (statements: Statement[]) =>
  batch([...statements, new Statement('SELECT deliberately_missing_column')]);
await assert.rejects(() =>
  updateTask({
    taskId: 'intent_layer_atomic_fault',
    status: AITaskStatus.FAILED,
  })
);
assert.equal((await findTask('intent_layer_atomic_fault')).status, 'pending');
assert.equal(await getBalance('layer-user'), beforeFault - 77);
binding.batch = batch;
await updateTask({
  taskId: 'intent_layer_atomic_fault',
  status: AITaskStatus.FAILED,
});
assert.equal(await getBalance('layer-user'), beforeFault);
console.log(
  'PASS: quote binds layer count/OCR/account; forced D1 batch fault rolls back refund and terminal state, retry refunds exactly once'
);
sqlite
  .prepare(
    'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
  )
  .run('limited', 'Fixture', 'limited@example.invalid', now, now);
await grant({
  userId: 'limited',
  credits: 77,
  scene: CreditTransactionScene.PAYMENT,
  description: 'Fixture concurrency',
});
const limited = await Promise.allSettled(
  Array.from({ length: 8 }, (_, i) =>
    createTask({ ...input('intent_limited_' + i), userId: 'limited' })
  )
);
assert.equal(limited.filter((x) => x.status === 'fulfilled').length, 1);
assert.equal(await getBalance('limited'), 0);
const limitedTask = sqlite
  .prepare("SELECT id FROM ai_task WHERE user_id='limited'")
  .get()!;
sqlite
  .prepare(
    "UPDATE credit SET expires_at=? WHERE user_id='limited' AND transaction_type='grant'"
  )
  .run(now - 1000);
await updateTask({
  taskId: String(limitedTask.id),
  status: AITaskStatus.FAILED,
});
assert.equal(await getBalance('limited'), 77);
assert(
  Number(
    sqlite
      .prepare(
        "SELECT expires_at FROM credit WHERE user_id='limited' AND description='Unused layer reservation restored'"
      )
      .get()!.expires_at
  ) > Date.now()
);
const { SEEDREAM_IMAGE_PACK } =
  await import('../../src/lib/seedream-image-pack');
sqlite
  .prepare(
    'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
  )
  .run('pack-only', 'Fixture', 'pack@example.invalid', now, now);
await grant({
  userId: 'pack-only',
  credits: 120,
  scene: SEEDREAM_IMAGE_PACK.scene,
  description: 'Fixture promotional pack',
});
await assert.rejects(() =>
  createTask({ ...input('intent_no_pack'), userId: 'pack-only' })
);
console.log(
  'PASS: eight distinct tasks cannot overspend one reservation balance; expired-credit refunds remain usable; special image pack cannot fund Layerize'
);
