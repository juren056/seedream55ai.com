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
sqlite
  .prepare(
    'INSERT INTO user (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)'
  )
  .run(
    'fixture-user',
    'Fixture',
    'fixture@example.invalid',
    Date.now(),
    Date.now()
  );
await grant({
  userId: 'fixture-user',
  credits: 100,
  scene: CreditTransactionScene.PAYMENT,
  description: 'Isolated fixture',
});
const task = {
  id: 'intent_fixture_unique',
  userId: 'fixture-user',
  mediaType: 'image',
  provider: 'fal',
  model: 'bytedance/seedream/v5.5/edit',
  prompt: 'Fixture only',
  costCredits: 14,
  options: { requestHash: 'fixture' },
};
const attempts = await Promise.allSettled(
  Array.from({ length: 8 }, () => createTask(task))
);
assert.equal(
  attempts.filter((result) => result.status === 'fulfilled').length,
  1
);
assert.equal(
  sqlite.prepare('SELECT COUNT(*) AS n FROM ai_task WHERE id=?').get(task.id)!
    .n,
  1
);
const balance = () =>
  Number(
    sqlite
      .prepare(
        "SELECT SUM(remaining_credits) AS n FROM credit WHERE transaction_type='grant' AND status='active'"
      )
      .get()!.n
  );
assert.equal(balance(), 86);
await updateTask({
  taskId: task.id,
  status: AITaskStatus.FAILED,
  taskResult: { errorMessage: 'Fixture rejection' },
});
await updateTask({ taskId: task.id, status: AITaskStatus.FAILED });
assert.equal(balance(), 100);
await updateTask({ taskId: task.id, status: AITaskStatus.SUCCESS });
assert.equal(
  sqlite.prepare('SELECT status FROM ai_task WHERE id=?').get(task.id)!.status,
  'failed'
);
assert.equal(balance(), 100);
const { saveProject, getProject, archiveProject } =
  await import('../../src/modules/creative-projects/service');
const { createEmptyStudioState, appendAsset } =
  await import('../../src/lib/creative-canvas');
const { selectEditAsset } = await import('../../src/lib/creative-edit-history');
let state = createEmptyStudioState();
for (let index = 0; index < 6; index++)
  state = appendAsset(state, {
    url: 'https://fixtures.invalid/asset.png',
    parentAssetId: state.selectedAssetId,
    operation: 'edit',
    sourceTaskId: `fixture-${index}`,
  });
state = selectEditAsset(state, state.assets[2].id, true);
state = appendAsset(state, {
  url: 'https://fixtures.invalid/branch.png',
  parentAssetId: state.selectedAssetId,
  operation: 'edit',
});
const project = await saveProject({
  userId: 'fixture-user',
  title: 'Isolated branch persistence',
  state,
});
const restored = await getProject('fixture-user', project.id);
assert.equal(restored?.state.assets.length, 7);
assert.equal(restored?.state.activeBranchId, state.activeBranchId);
assert.equal(await getProject('another-user', project.id), null);
await assert.rejects(() =>
  saveProject({
    userId: 'another-user',
    id: project.id,
    title: 'Hijack',
    state,
  })
);
assert.equal(balance(), 100);
await archiveProject('fixture-user', project.id);
assert.equal(await getProject('fixture-user', project.id), null);
console.log(
  'PASS: 8 concurrent intents, one stored task, one 14-credit debit, duplicate failure refunds once, late success cannot change terminal state. In-memory SQLite using actual D1/ledger services.'
);
console.log(
  'PASS: actual project save/reload preserves branch and parent chain; another account cannot read/update it; archive hides it. No credit changes.'
);
sqlite
  .prepare('INSERT INTO config (name,value) VALUES (?,?)')
  .run('fal_api_key', 'fixture-only');
const { getDbConfigs } = await import('../../src/modules/config/service');
await getDbConfigs(true);
const { completeImageTaskFromFalWebhook } =
  await import('../../src/modules/images/service');
const sharp = (await import('sharp')).default;
const opaque = await sharp({
  create: { width: 2, height: 2, channels: 4, background: '#ffffff' },
})
  .png()
  .toBuffer();
const transparent = await sharp({
  create: {
    width: 2,
    height: 2,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .png()
  .toBuffer();
const originalFetch = globalThis.fetch;
let outputBytes = opaque;
globalThis.fetch = (async (url: string | URL | Request) => {
  assert.equal(String(url), 'https://fixtures.invalid/output.png');
  return new Response(outputBytes, {
    headers: { 'content-type': 'image/png' },
  });
}) as typeof fetch;
try {
  for (const [suffix, expected] of [
    ['opaque', 'failed'],
    ['transparent', 'success'],
    ['corrupt', 'failed'],
  ] as const) {
    const id = `intent_alpha_${suffix}`;
    await createTask({
      ...task,
      id,
      costCredits: 12,
      model: 'bytedance/seedream/v5.5/text-to-image',
      options: {
        background: 'transparent',
        output_format: 'png',
        num_images: 1,
      },
    });
    sqlite
      .prepare('UPDATE ai_task SET task_id=? WHERE id=?')
      .run(`provider-${suffix}`, id);
    outputBytes =
      suffix === 'transparent'
        ? transparent
        : suffix === 'corrupt'
          ? Buffer.from('not png')
          : opaque;
    const result = await completeImageTaskFromFalWebhook({
      localTaskId: id,
      providerTaskId: `provider-${suffix}`,
      status: 'OK',
      payload: { images: [{ url: 'https://fixtures.invalid/output.png' }] },
    });
    assert.equal(result.status, expected);
  }
  assert.equal(
    balance(),
    88,
    'Only the actual transparent fixture result remains charged'
  );
  console.log(
    'PASS: actual completion/webhook path validates decoded alpha before success; opaque/corrupt outputs refund; transparent output settles once. Provider/download network mocked.'
  );
} finally {
  globalThis.fetch = originalFetch;
}
// Historical completed task for project ownership tests, not a free submission.
// Paid Layerize creation is exercised in layerize-ledger.test.ts.
sqlite
  .prepare(
    'INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,status,cost_credits) VALUES (?,?,?,?,?,?,?,?)'
  )
  .run(
    'fixture_layers',
    'fixture-user',
    'image',
    'fal',
    'bytedance/seedream/v5.5/layerize',
    'Fixture',
    'success',
    0
  );
const reviewState = {
  ...createEmptyStudioState(),
  layerReview: {
    taskId: 'fixture_layers',
    order: [],
    transforms: {},
    editedText: { '1:0': 'Edited first', '1:1': 'Edited second' },
    hidden: ['0'],
    styles: {
      '1:0': { color: '#CC2233', fontSize: 24, align: 'center' as const },
    },
  },
};
const savedReview = await saveProject({
  userId: 'fixture-user',
  title: 'OCR fixture',
  state: reviewState,
});
assert.deepEqual(
  (await getProject('fixture-user', savedReview.id))?.state.layerReview,
  reviewState.layerReview
);
await assert.rejects(
  () =>
    saveProject({
      userId: 'another-user',
      title: 'Steal layer reference',
      state: reviewState,
    }),
  /Layer task unavailable/
);
await assert.rejects(() =>
  saveProject({
    userId: 'fixture-user',
    title: 'Invalid CSS',
    state: {
      ...reviewState,
      layerReview: {
        ...reviewState.layerReview,
        styles: { '1:0': { color: 'url(https://example.invalid)' } },
      },
    },
  })
);
console.log(
  'PASS: actual OCR project persistence restores text/color/size/alignment; foreign task references and unsafe styles rejected.'
);
sqlite
  .prepare('INSERT OR REPLACE INTO config (name,value) VALUES (?,?)')
  .run('creative_paid_models_enabled', 'true');
sqlite
  .prepare('INSERT OR REPLACE INTO config (name,value) VALUES (?,?)')
  .run('creative_enabled_model_ids', 'seedream-5.5');
await getDbConfigs(true);
const { runCreativeImage } = await import('../../src/modules/images/service');
const { CREATIVE_PRICING_VERSION } =
  await import('../../src/config/creative-pricing');
let submissions = 0;
const sizeStateProviderInputs: Array<Record<string, unknown>> = [];
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  assert.ok(
    String(url).startsWith(
      'https://queue.fal.run/bytedance/seedream/v5.5/text-to-image'
    )
  );
  submissions++;
  sizeStateProviderInputs.push(JSON.parse(String(init?.body)));
  return Response.json({
    request_id: 'fixture-concurrent-provider',
    status: 'IN_QUEUE',
  });
}) as typeof fetch;
try {
  const request = {
    userId: 'fixture-user',
    model: 'seedream-5.5',
    operation: 'generate',
    prompt: 'Signed intent integration fixture',
    size: 'auto_1K',
    outputCount: 1,
    outputFormat: 'png',
    confirmedCredits: 12,
    pricingVersion: CREATIVE_PRICING_VERSION,
    intent: { taskId: 'intent_full_path', requestHash: 'fixture_same_hash' },
  };
  const responses = await Promise.all(
    Array.from({ length: 8 }, () => runCreativeImage(request))
  );
  assert.equal(submissions, 1);
  assert.equal(new Set(responses.map((response) => response.id)).size, 1);
  assert.equal(balance(), 76);
  const replay = await runCreativeImage(request);
  assert.equal(replay.id, 'intent_full_path');
  assert.equal(submissions, 1);
  await assert.rejects(() =>
    runCreativeImage({
      ...request,
      intent: { ...request.intent, requestHash: 'changed' },
    })
  );
  console.log(
    'PASS: actual runCreativeImage path, 8 concurrent requests return one task and submit once to mocked fal; repeat returns stored task; changed hash rejected.'
  );
  const beforeCustom = balance();
  await runCreativeImage({
    ...request,
    prompt: 'Portrait size-state integration fixture',
    size: '9:16',
    resolution: '2K',
    confirmedCredits: 24,
    intent: {
      taskId: 'intent_size_state_2k',
      requestHash: 'fixture_size_state_2k',
    },
  });
  assert.equal(balance(), beforeCustom - 24);
  assert.equal(submissions, 2);
  const customInput = sizeStateProviderInputs.at(-1)!;
  assert.deepEqual(customInput.image_size, { width: 1512, height: 2688 });
  assert.equal(customInput.resolution, undefined);
  const recordedCustom = sqlite
    .prepare('SELECT options,cost_credits FROM ai_task WHERE id=?')
    .get('intent_size_state_2k')!;
  const customOptions = JSON.parse(String(recordedCustom.options));
  assert.equal(customOptions.aspect_ratio, '9:16');
  assert.equal(customOptions.resolution, '2K');
  assert.equal(recordedCustom.cost_credits, 24);
  await updateTask({
    taskId: 'intent_size_state_2k',
    status: AITaskStatus.FAILED,
  });
  assert.equal(balance(), beforeCustom);
  await assert.rejects(
    () => runCreativeImage({ ...request, size: {}, intent: undefined }),
    /Unsupported image size/
  );
  assert.equal(submissions, 2);
  assert.equal(balance(), beforeCustom);
  console.log(
    'PASS: actual 9:16 + 2K run submits custom Fal dimensions, debits 24 credits, stores both selectors, refunds once, and rejects invalid size before dispatch.'
  );
} finally {
  globalThis.fetch = originalFetch;
}
const referenceState = appendAsset(createEmptyStudioState(), {
  url: JSON.parse(
    String(
      sqlite
        .prepare(
          "SELECT task_result FROM ai_task WHERE id='intent_alpha_transparent'"
        )
        .get()!.task_result
    )
  ).images[0].imageUrl,
  sourceTaskId: 'intent_alpha_transparent',
  operation: 'generate',
});
referenceState.referenceSets = [
  {
    id: 'set-1',
    name: 'Owned outputs',
    items: [{ assetId: referenceState.assets[0].id, role: 'Product' }],
  },
];
const refProject = await saveProject({
  userId: 'fixture-user',
  title: 'Owned reference set',
  state: referenceState,
});
assert.deepEqual(
  (await getProject('fixture-user', refProject.id))?.state.referenceSets,
  referenceState.referenceSets
);
await assert.rejects(
  () =>
    saveProject({
      userId: 'another-user',
      title: 'Foreign reference',
      state: referenceState,
    }),
  /Reference asset unavailable/
);
await assert.rejects(
  () =>
    saveProject({
      userId: 'fixture-user',
      title: 'Forged output URL',
      state: {
        ...referenceState,
        assets: [
          {
            ...referenceState.assets[0],
            url: 'https://fixtures.invalid/foreign.png',
          },
        ],
      },
    }),
  /Reference asset unavailable/
);
console.log(
  'PASS: reference collections persist with owner-verified task output URLs; foreign ownership and forged URL rejected.'
);
const {
  persistCreativeAsset,
  readCreativeAsset,
  signCreativeAssetUrl,
  verifyCreativeAssetAccess,
  deleteCreativeAsset,
} = await import('../../src/core/storage/creative-assets');
const storageInput = {
  userId: 'fixture-user',
  taskId: 'storage-fixture',
  index: 0,
  model: 'bytedance/seedream/v5.5/layerize',
  load: async () => new Uint8Array(transparent),
};
const beforePuts = privatePuts;
const writes = await Promise.allSettled(
  Array.from({ length: 8 }, () => persistCreativeAsset(storageInput))
);
assert.equal(
  writes.filter((result) => result.status === 'fulfilled').length,
  1
);
assert.equal(privatePuts, beforePuts + 1);
const stored = await persistCreativeAsset({
  ...storageInput,
  load: async () => {
    throw new Error('Must reuse persisted file');
  },
});
assert.equal(await readCreativeAsset(stored.id, 'another-user'), null);
assert.equal(
  (await readCreativeAsset(stored.id, undefined, 'HEAD'))?.status,
  200
);
const head = await readCreativeAsset(stored.id, 'fixture-user', 'HEAD');
assert.equal(head?.headers.get('content-length'), String(transparent.length));
assert.equal(head?.body, null);
const signed = new URL(await signCreativeAssetUrl(stored.id, 'fixture-user'));
const access = signed.searchParams.get('access')!;
assert.equal(await verifyCreativeAssetAccess(stored.id, access), true);
assert.equal(
  (await readCreativeAsset(stored.id, undefined, 'HEAD', access))?.status,
  200
);
assert.equal(
  (await readCreativeAsset(stored.id, undefined, 'HEAD', 'invalid'))?.status,
  200
);
assert.equal(
  await verifyCreativeAssetAccess(stored.id, access, Date.now() + 301000),
  false
);
assert.equal(
  await verifyCreativeAssetAccess(
    stored.id,
    access.slice(0, -1) + (access.endsWith('0') ? '1' : '0')
  ),
  false
);
await assert.rejects(() => signCreativeAssetUrl(stored.id, 'another-user'));
failPrivatePut = true;
await assert.rejects(
  () => persistCreativeAsset({ ...storageInput, index: 1 }),
  /STORAGE_FAILED/
);
const resumedFile = await persistCreativeAsset({ ...storageInput, index: 1 });
assert.ok(resumedFile.sha256);
failPrivateDelete = true;
await assert.rejects(() => deleteCreativeAsset(stored.id, 'fixture-user'));
assert.equal(
  await readCreativeAsset(stored.id, 'fixture-user'),
  null,
  'Deletion tombstone must immediately revoke reads'
);
assert.equal(await deleteCreativeAsset(stored.id, 'fixture-user'), true);
assert.equal(await readCreativeAsset(stored.id, 'fixture-user'), null);
assert.equal(privateObjects.has(`private-workflows/${stored.id}`), false);
assert.equal(
  balance(),
  76,
  'Private persistence/retry/read/delete never changes credits'
);
console.log(
  'PASS: private storage journal, eight concurrent writers/one object, persisted-file reuse, failed-file resume, owner-only read, HEAD metadata, expiring/tamper-resistant provider link, retryable tombstone deletion. In-memory R2 only.'
);
await createTask({
  ...task,
  id: 'intent_storage_retry',
  model: 'bytedance/seedream/v5.5/text-to-image',
  costCredits: 12,
  options: { background: 'opaque' },
});
sqlite
  .prepare('UPDATE ai_task SET task_id=? WHERE id=?')
  .run('provider-storage-retry', 'intent_storage_retry');
globalThis.fetch = (async (url: string | URL | Request) => {
  assert.equal(String(url), 'https://fixtures.invalid/storage.png');
  return new Response(transparent, {
    headers: { 'content-type': 'image/png' },
  });
}) as typeof fetch;
const storageCallback = {
  localTaskId: 'intent_storage_retry',
  providerTaskId: 'provider-storage-retry',
  status: 'OK',
  payload: { images: [{ url: 'https://fixtures.invalid/storage.png' }] },
};
try {
  failPrivatePut = true;
  await assert.rejects(
    () => completeImageTaskFromFalWebhook(storageCallback),
    /STORAGE_FAILED/
  );
  assert.equal(
    sqlite
      .prepare("SELECT status FROM ai_task WHERE id='intent_storage_retry'")
      .get()!.status,
    'processing'
  );
  assert.equal(
    balance(),
    64,
    'Unknown storage outcome must not refund or double charge'
  );
  const complete = await completeImageTaskFromFalWebhook(storageCallback);
  assert.equal(complete.status, 'success');
  assert.equal(balance(), 64);
  const output = JSON.parse(
    String(
      sqlite
        .prepare(
          "SELECT task_result FROM ai_task WHERE id='intent_storage_retry'"
        )
        .get()!.task_result
    )
  );
  assert.match(output.images[0].imageUrl, /\/api\/studio\/assets\/asset_/);
  assert.equal(output.images[0].imageUrl.includes('storage.png'), false);
  console.log(
    'PASS: actual webhook output storage failure stays processing with original debit; same callback resumes private persistence and succeeds without another model submission or charge.'
  );
} finally {
  globalThis.fetch = originalFetch;
}

const { productScenes } = await import('../../src/lib/image-kit');
const productState = {
  ...createEmptyStudioState(),
  productKit: {
    signature: 'product-persistence-fixture',
    modelId: 'seedream-5.5',
    prompt: 'Authorized product',
    imageUrls: ['https://fixtures.invalid/product.png'],
    jobs: productScenes.map((scene, index) => ({
      scene,
      intent: `fixture-product-intent-${index}`,
      credits: 14,
      version: 'fixture',
      status: 'ready' as const,
    })),
  },
};
const productSaved = await saveProject({
  userId: 'fixture-user',
  title: 'Product recovery fixture',
  state: productState,
});
const productReload = await getProject('fixture-user', productSaved.id);
assert.deepEqual(productReload?.state.productKit, productState.productKit);
assert.equal(await getProject('another-user', productSaved.id), null);
console.log(
  'PASS: product kit exact inputs and four stable child intents survive actual SQLite project save/reload; foreign account denied.'
);

const { getEditWorkspace, saveEditWorkspace } =
  await import('../../src/modules/creative-projects/service');
const { EditWorkspaceWriter } = await import('../../src/lib/edit-workspace');

let releaseOld: () => void = () => {};
let announceOld: () => void = () => {};
const oldStarted = new Promise<void>((resolve) => {
  announceOld = resolve;
});
const oldGate = new Promise<void>((resolve) => {
  releaseOld = resolve;
});
const oldAttempt = persistCreativeAsset({
  ...storageInput,
  taskId: 'lease-race',
  load: async () => {
    announceOld();
    await oldGate;
    return new Uint8Array(transparent);
  },
}).then(
  (value) => ({ value }),
  (error) => ({ error })
);
await oldStarted;
const leased = sqlite
  .prepare(
    "SELECT id,content FROM post WHERE type='private_creative_asset' AND status='persisting'"
  )
  .all()
  .find((row) => JSON.parse(String(row.content)).taskId === 'lease-race')!;
const expired = JSON.parse(String(leased.content));
expired.leaseUntil = 0;
sqlite
  .prepare('UPDATE post SET content=? WHERE id=?')
  .run(JSON.stringify(expired), leased.id);
const newAttempt = await persistCreativeAsset({
  ...storageInput,
  taskId: 'lease-race',
});
releaseOld();
const oldOutcome = await oldAttempt;
assert.ok('error' in oldOutcome, 'Expired writer must not claim success');
const winning = sqlite
  .prepare('SELECT content FROM post WHERE id=?')
  .get(newAttempt.id)!;
assert.equal(JSON.parse(String(winning.content)).key, newAttempt.key);
assert.equal(
  (await readCreativeAsset(newAttempt.id, 'fixture-user', 'HEAD'))?.status,
  200
);
console.log(
  'PASS: expired storage lease cannot overwrite the newer immutable object or report success.'
);

const protectedAsset = await persistCreativeAsset({
  ...storageInput,
  taskId: 'shared-reference',
});
const protectedState = createEmptyStudioState();
protectedState.assets = [
  {
    id: 'protected',
    url: protectedAsset.url,
    version: 1,
    operation: 'generate',
    createdAt: new Date().toISOString(),
  },
];
const protectedProject = await saveProject({
  userId: 'fixture-user',
  title: 'Shared reference protection',
  state: protectedState,
});
const { createProjectShare, getProjectShare } =
  await import('../../src/modules/creative-projects/service');
const publicShare = await createProjectShare(
  'fixture-user',
  protectedProject.id
);
assert.ok(await getProjectShare(publicShare.token));
await assert.rejects(
  () => deleteCreativeAsset(protectedAsset.id, 'fixture-user'),
  /active project/
);
await archiveProject('fixture-user', protectedProject.id);
assert.equal(await getProjectShare(publicShare.token), null);
assert.equal(
  await deleteCreativeAsset(protectedAsset.id, 'fixture-user'),
  true
);
console.log(
  'PASS: active project references protect shared assets; archived project revokes public share; explicit unreferenced deletion succeeds.'
);

const beforeWorkspaceBalance = balance();
let workspace = await getEditWorkspace('fixture-user');
for (let round = 1; round <= 5; round++) {
  const id = `fixture_edit_round_${round}`;
  await createTask({
    ...task,
    id,
    costCredits: 0,
    options: { edit_round: round },
  });
  await updateTask({
    taskId: id,
    status: AITaskStatus.SUCCESS,
    taskResult: {
      images: [{ imageUrl: `https://fixtures.invalid/round-${round}.png` }],
    },
  });
  workspace = await saveEditWorkspace(
    'fixture-user',
    {
      parent: {
        id,
        image: `https://fixtures.invalid/round-${round}.png`,
        round: 99,
      },
      change: `Round ${round + 1}`,
      keep: 'Identity',
      selectedTaskId: id,
    },
    workspace.revision
  );
  assert.equal(workspace.state.parent?.round, round + 1);
  assert.deepEqual(await getEditWorkspace('fixture-user'), workspace);
}
workspace = await saveEditWorkspace(
  'fixture-user',
  {
    ...workspace.state,
    parent: {
      id: 'fixture_edit_round_2',
      image: 'https://fixtures.invalid/round-2.png',
      round: 3,
      branchId: 'branch-two',
    },
    compareId: 'fixture_edit_round_1',
  },
  workspace.revision
);
assert.equal(
  (await getEditWorkspace('fixture-user')).state.parent?.branchId,
  'branch-two'
);
const conflicting = await Promise.allSettled([
  saveEditWorkspace(
    'fixture-user',
    { ...workspace.state, change: 'Tab A' },
    workspace.revision
  ),
  saveEditWorkspace(
    'fixture-user',
    { ...workspace.state, change: 'Tab B' },
    workspace.revision
  ),
]);
assert.equal(conflicting.filter((x) => x.status === 'fulfilled').length, 1);
await assert.rejects(
  () => saveEditWorkspace('another-user', workspace.state, 0),
  /unavailable/
);
await assert.rejects(
  () =>
    saveEditWorkspace(
      'fixture-user',
      {
        ...workspace.state,
        parent: {
          ...workspace.state.parent,
          image: 'https://fixtures.invalid/forged.png',
        },
      },
      workspace.revision + 1
    ),
  /unavailable/
);
assert.equal(balance(), beforeWorkspaceBalance);
let workspaceWrites = 0;
const writer = new EditWorkspaceWriter(0, async (state, revision) => {
  workspaceWrites++;
  return { state, revision: revision + 1 };
});
const revisions = await Promise.all([
  writer.save({ change: 'a', keep: '' }),
  writer.save({ change: 'b', keep: '' }),
]);
assert.deepEqual(
  revisions.map((x) => x?.revision),
  [1, 2]
);
writer.close();
await assert.rejects(
  () => writer.save({ change: 'c', keep: '' }),
  /no longer active/
);
assert.equal(workspaceWrites, 2);
console.log(
  'PASS: five persisted edit rounds, round-two branch restore, concurrent-tab CAS, forged/foreign parent rejection, serialized workspaceWrites and account-close cancellation; no credit changes.'
);

// Old drafts must remain usable without making historical assets public.
const { moderateAndEnforce } =
  await import('../../src/modules/images/content-safety');
const legacyReferenceId = 'asset_' + 'e'.repeat(40);
sqlite
  .prepare(
    'INSERT INTO post (id,user_id,type,slug,status,content) VALUES (?,?,?,?,?,?)'
  )
  .run(
    legacyReferenceId,
    'reference-owner',
    'private_creative_asset',
    legacyReferenceId,
    'ready',
    '{}'
  );
const legacyReference = `https://fixtures.invalid/api/studio/assets/${legacyReferenceId}`;
const publicReference = 'https://fixtures.invalid/uploads/random-reference.png';
const detectorInputs: string[] = [];
let detectorFails = false;
let detectorFlagged = false;
globalThis.fetch = async (url, init) => {
  assert(String(url).startsWith('https://api.seeapi.com/v1/inferences'));
  if (init?.method === 'POST') {
    detectorInputs.push(JSON.parse(String(init.body)).input.image_url);
    return Response.json({ id: 'reference-check', status: 'queued' });
  }
  return Response.json(
    detectorFails
      ? { id: 'reference-check', status: 'failed', error: 'fixture failure' }
      : {
          id: 'reference-check',
          status: 'succeeded',
          result: {
            type: 'json',
            data: {
              flagged: detectorFlagged,
              categories: { nsfw: [], special_care: [] },
            },
          },
        }
  );
};
const checkReference = (userId: string, imageUrls: string[]) =>
  moderateAndEnforce({
    userId,
    imageUrls,
    prompt: '上半身几乎赤裸的卡通角色，穿着长裤。',
    mediaType: 'image',
    model: 'bytedance/seedream/v5.5/edit',
    moderation: { seeapi: { apiKey: 'fixture-only-detector-key' } },
  });
assert.equal(
  (await checkReference('reference-owner', [publicReference, legacyReference]))
    .allowed,
  true
);
assert(detectorInputs.includes(publicReference));
// Removing keyword rules must never bypass the configured image detector.
detectorFlagged = true;
await assert.rejects(
  () => checkReference('reference-owner', [publicReference]),
  /content policy/
);
detectorFlagged = false;
const externalBlock = sqlite
  .prepare(
    "SELECT safety_source, safety_category, cost_credits FROM ai_task WHERE user_id=? AND safety_category='seeapi_nsfw' ORDER BY created_at DESC LIMIT 1"
  )
  .get('reference-owner') as {
  safety_source: string;
  safety_category: string;
  cost_credits: number;
};
assert.equal(externalBlock.safety_source, 'external');
assert.equal(externalBlock.cost_credits, 0);
const beforeTextOnly = detectorInputs.length;
assert.equal((await checkReference('reference-owner', [])).allowed, true);
assert.equal(
  detectorInputs.length,
  beforeTextOnly,
  'SeeAPI remains image-only'
);
assert.equal(
  sqlite
    .prepare(
      "SELECT COUNT(*) AS count FROM ai_task WHERE user_id=? AND safety_source='local_rule'"
    )
    .get('reference-owner')?.count,
  0
);

const authorizedReference = new URL(
  detectorInputs.find((url) => url.includes('/api/studio/assets/'))!
);
assert.equal(
  await verifyCreativeAssetAccess(
    legacyReferenceId,
    authorizedReference.searchParams.get('access')!
  ),
  true
);
const beforeForeign = detectorInputs.length;
await assert.rejects(
  () => checkReference('another-owner', [legacyReference]),
  /Reference asset unavailable/
);
assert.equal(detectorInputs.length, beforeForeign);
detectorFails = true;
await assert.rejects(
  () => checkReference('reference-owner', [legacyReference]),
  /No credits were charged/
);
const failedReference = sqlite
  .prepare(
    "SELECT options,cost_credits,safety_category FROM ai_task WHERE user_id=? AND safety_category='moderation_unavailable' ORDER BY created_at DESC LIMIT 1"
  )
  .get('reference-owner')!;
assert.equal(failedReference.cost_credits, 0);
assert.equal(failedReference.safety_category, 'moderation_unavailable');
assert.equal(
  JSON.parse(String(failedReference.options)).image_urls[0],
  legacyReference
);
assert(!String(failedReference.options).includes('access='));
console.log(
  'PASS: public references unchanged; old private references get valid owner-only detector access; foreign references rejected before network; no signed token stored or credits charged on detector outage.'
);

// Failure detail lookup is read-only and must never block/refund twice.
const { getImageDownload, getOwnedImageDownload } =
  await import('../../src/modules/images/service');
const { prepareAnonymousImage } =
  await import('../../src/modules/images/service');
const nonsexualCartoonPrompt = '上半身几乎赤裸的卡通角色，穿着长裤。';
assert.equal(
  (await prepareAnonymousImage({ prompt: nonsexualCartoonPrompt })).prompt,
  nonsexualCartoonPrompt
);
await assert.rejects(
  () => prepareAnonymousImage({ prompt: '   ' }),
  /Prompt is required/
);
console.log(
  'PASS: local keyword classifier removed; nonsexual cartoon reaches reference moderation and anonymous preparation; external blocks, input validation and zero-charge outages remain enforced.'
);
assert(await getImageDownload('intent_alpha_transparent'));
assert.equal(await getImageDownload('intent_alpha_transparent', 4), null);
assert.equal(
  await getOwnedImageDownload('intent_alpha_transparent', 'foreign-user'),
  null
);
assert.equal(await getImageDownload('intent_alpha_opaque'), null);
const originalErrorFetch = globalThis.fetch;
try {
  for (const lookupFails of [false, true]) {
    const id = `callback_details_${lookupFails}`;
    const before = balance();
    await createTask({ ...task, id, costCredits: 12 });
    sqlite
      .prepare('UPDATE ai_task SET task_id=? WHERE id=?')
      .run(`provider-${id}`, id);
    let reads = 0;
    globalThis.fetch = (async (_url, init) => {
      assert.equal(init?.method, 'GET');
      reads++;
      if (lookupFails) throw new Error('offline');
      return Response.json(
        {
          detail: [
            {
              loc: ['body', 'image_size'],
              msg: 'Unsupported dimensions',
              type: 'value_error',
              input: { secret: 'never-store-input' },
            },
          ],
        },
        { status: 422 }
      );
    }) as typeof fetch;
    const callback = {
      localTaskId: id,
      providerTaskId: `provider-${id}`,
      status: 'ERROR',
      error: 'Unexpected status code: 422',
    };
    await completeImageTaskFromFalWebhook(callback);
    await completeImageTaskFromFalWebhook(callback);
    assert.equal(reads, 1);
    assert.equal(balance(), before);
    const storedFailure = String(
      sqlite.prepare('SELECT task_result FROM ai_task WHERE id=?').get(id)!
        .task_result
    );
    assert.match(
      storedFailure,
      lookupFails ? /422/ : /body.image_size: Unsupported dimensions/
    );
    assert(!storedFailure.includes('never-store-input'));
  }
} finally {
  globalThis.fetch = originalErrorFetch;
}
const payloadBefore = balance();
await createTask({ ...task, id: 'callback_payload', costCredits: 12 });
sqlite
  .prepare('UPDATE ai_task SET task_id=? WHERE id=?')
  .run('provider-payload', 'callback_payload');
let unexpectedLookup = false;
globalThis.fetch = (async () => {
  unexpectedLookup = true;
  throw new Error('must use payload');
}) as typeof fetch;
try {
  await completeImageTaskFromFalWebhook({
    localTaskId: 'callback_payload',
    providerTaskId: 'provider-payload',
    status: 'ERROR',
    error: 'Unexpected status code: 422',
    payload: {
      detail: [
        {
          loc: ['body', 'prompt'],
          msg: 'Request blocked',
          type: 'content_policy_violation',
        },
      ],
    },
  });
  assert.equal(unexpectedLookup, false);
  assert.equal(balance(), payloadBefore);
  assert.match(
    String(
      sqlite
        .prepare('SELECT task_result FROM ai_task WHERE id=?')
        .get('callback_payload')!.task_result
    ),
    /content_policy_violation/
  );
} finally {
  globalThis.fetch = originalErrorFetch;
}
const { listAdminGenerations } =
  await import('../../src/modules/admin-generations/service');
const adminErrors = await listAdminGenerations({
  page: 1,
  pageSize: 100,
  status: 'failed',
});
assert.match(
  adminErrors.items.find(
    (x: { id: string; errorMessage: string | null }) =>
      x.id === 'callback_details_false'
  )!.errorMessage!,
  /body.image_size: Unsupported dimensions/
);
const { sanitizeProviderError } =
  await import('../../src/lib/generation-errors');
assert(
  !sanitizeProviderError(
    'Authorization: Key fixture-private-secret; token=fixture-token https://example.test/?secret=fixture-url-secret'
  ).includes('fixture-')
);
console.log(
  'PASS: detailed callback errors saved; failed detail lookup still refunds; duplicate callbacks do not read or refund again.'
);
const {
  getUserViolationCooldown,
  getUserViolationCooldowns,
  assertUserSafetyAllowed,
  reviewSafetyTask,
} = await import('../../src/modules/images/content-safety');
const cooldownNow = Date.now();
for (let i = 0; i < 3; i++) {
  const id = `cooldown-provider-${i}`;
  await createTask({ ...task, id, costCredits: 0 });
  sqlite
    .prepare(
      "UPDATE ai_task SET user_id='cooldown-fixture', status='failed', safety_status='blocked', safety_source='provider', safety_review_status='not_required', safety_category='provider_policy', task_result=? WHERE id=?"
    )
    .run(
      JSON.stringify({ errorMessage: 'Content safety policy violation' }),
      id
    );
}
const cooling = await getUserViolationCooldown('cooldown-fixture');
assert.equal(cooling.count24h, 3);
assert(cooling.restrictedUntil);
const { effectiveGenerationStatus } =
  await import('../../src/lib/account-status-view');
const pageCooldowns = await getUserViolationCooldowns(
  ['cooldown-fixture', 'unrestricted-fixture'],
  Date.now()
);
assert.equal(
  sqlite
    .prepare(
      "SELECT count(*) AS n FROM user_safety_state WHERE user_id='cooldown-fixture'"
    )
    .get()!.n,
  0
);
const effectiveAdminStatus = effectiveGenerationStatus(
  { status: 'active', restrictedUntil: null },
  pageCooldowns.get('cooldown-fixture')!.restrictedUntil,
  new Date()
);
assert.equal(effectiveAdminStatus.status, 'restricted');
assert.equal(effectiveAdminStatus.until, cooling.restrictedUntil.toISOString());
assert.equal(pageCooldowns.get('unrestricted-fixture')!.restrictedUntil, null);
assert.equal((await getUserViolationCooldowns([])).size, 0);
assert.equal(
  effectiveGenerationStatus(
    { status: 'banned', restrictedUntil: null },
    cooling.restrictedUntil,
    new Date()
  ).status,
  'banned'
);
assert.equal(
  effectiveGenerationStatus(
    { status: 'restricted', restrictedUntil: new Date(cooldownNow - 1) },
    null,
    new Date(cooldownNow)
  ).status,
  'active'
);

const beforeCooldownBalance = balance();
await assert.rejects(
  () => assertUserSafetyAllowed('cooldown-fixture'),
  /temporarily restricted/
);
const { generateImage: generateDuringCooldown } =
  await import('../../src/modules/images/service');
await Promise.all(
  ['bytedance/seedream/v5.5/text-to-image', 'fal-ai/flux-2/pro'].map((model) =>
    assert.rejects(
      () =>
        generateDuringCooldown({
          userId: 'cooldown-fixture',
          prompt: 'A landscape',
          model,
        }),
      /temporarily restricted/
    )
  )
);
assert.equal(balance(), beforeCooldownBalance);
assert.equal(
  (
    await getUserViolationCooldown(
      'cooldown-fixture',
      cooldownNow + 31 * 60_000
    )
  ).restrictedUntil,
  null
);
sqlite
  .prepare(
    "UPDATE ai_task SET safety_review_status='false_positive' WHERE id='cooldown-provider-0'"
  )
  .run();
assert.equal(
  (await getUserViolationCooldown('cooldown-fixture')).restrictedUntil,
  null
);
await assertUserSafetyAllowed('cooldown-fixture');
sqlite
  .prepare(
    "UPDATE ai_task SET safety_review_status='not_required', task_result=? WHERE id='cooldown-provider-0'"
  )
  .run(JSON.stringify({ errorMessage: 'Unexpected status code: 422' }));
assert.equal((await getUserViolationCooldown('cooldown-fixture')).count24h, 2);
await reviewSafetyTask({
  taskId: 'cooldown-provider-1',
  action: 'release_account',
  actorUserId: 'fixture-admin',
});
assert.equal((await getUserViolationCooldown('cooldown-fixture')).count24h, 0);
assert.equal(
  (
    await getUserViolationCooldowns([
      'cooldown-fixture',
      'unrestricted-fixture',
    ])
  ).get('cooldown-fixture')!.restrictedUntil,
  null
);
console.log(
  'PASS: durable account cooldown denies before charging, expires, ignores generic 422 and false positives, administrator reset clears history.'
);
sqlite.close();
