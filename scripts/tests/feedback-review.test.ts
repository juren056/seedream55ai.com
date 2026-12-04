import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { feedbackQuality } from '../../src/lib/feedback-quality';

for (const text of [
  '',
  'No.',
  'good',
  '很好很好很好很好很好很好很好很好',
  '!!!!!',
  'good good good good good good good good',
])
  assert.ok(feedbackQuality(text));
const useful = '用于商品主图，背景很好但瓶身上的品牌文字拼错了。';
assert.equal(feedbackQuality(useful), null);
assert.equal(
  feedbackQuality(
    'The poster title is readable but the bottom text is distorted.'
  ),
  null
);
process.env.DATABASE_PROVIDER = 'd1';
const storage = new DatabaseSync(':memory:');
let failAudit = false;
class Statement {
  constructor(
    public query: string,
    public params: any[] = []
  ) {}
  bind(...params: any[]) {
    return new Statement(this.query, params);
  }
  execute() {
    if (failAudit && this.query.includes('INSERT INTO ticket_message'))
      throw new Error('Injected audit failure');
    const s = storage.prepare(this.query);
    const rows = s.columns().length ? s.all(...this.params) : [];
    let changes = 0;
    if (!s.columns().length) changes = Number(s.run(...this.params).changes);
    return { success: true, results: rows, meta: { changes } };
  }
  async all() {
    return this.execute();
  }
  async run() {
    return this.execute();
  }
  async raw() {
    return this.execute().results.map((r) => Object.values(r));
  }
}
(globalThis as any).__CF_ENV__ = {
  DB: {
    prepare: (q: string) => new Statement(q),
    batch: async (statements: Statement[]) => {
      storage.exec('BEGIN');
      try {
        const results = statements.map((s) => s.execute());
        storage.exec('COMMIT');
        return results;
      } catch (e) {
        storage.exec('ROLLBACK');
        throw e;
      }
    },
  },
};
const { getTableConfig } = await import('drizzle-orm/sqlite-core');
const schema = await import('../../src/config/db/schema');
for (const table of [
  schema.user,
  schema.aiTask,
  schema.credit,
  schema.creditGeoBlock,
  schema.generationFeedback,
  schema.ticket,
  schema.ticketMessage,
]) {
  const c = getTableConfig(table);
  storage.exec(
    `CREATE TABLE "${c.name}" (${c.columns.map((x) => `"${x.name}" ${x.getSQLType()}${x.name === 'id' ? ' PRIMARY KEY' : ''}`).join(',')})`
  );
}
storage.exec(
  'CREATE UNIQUE INDEX credit_no ON credit(transaction_no); CREATE UNIQUE INDEX feedback_user ON generation_feedback(user_id);'
);
const { db } = await import('../../src/core/db');
const { claimImpression, submitFeedback, reviewFeedback, feedbackForTicket } =
  await import('../../src/modules/generation-feedback/service');
await db()
  .insert(schema.user)
  .values([
    {
      id: 'owner',
      name: 'Owner',
      email: 'owner@example.test',
      emailVerified: true,
    },
    {
      id: 'admin',
      name: 'Admin',
      email: 'admin@example.test',
      emailVerified: true,
    },
  ]);
await db()
  .insert(schema.aiTask)
  .values({
    id: 'task',
    userId: 'owner',
    status: 'success',
    mediaType: 'image',
    taskResult: '{"images":["https://example.test/image.png"]}',
    costCredits: 12,
    model: 'test',
    createdAt: new Date(),
  });
await claimImpression({
  userId: 'owner',
  taskId: 'task',
  enabled: true,
  rewardCredits: 10,
});
const submit = () =>
  submitFeedback({
    userId: 'owner',
    taskId: 'task',
    usageScene: 'product_photo',
    feedbackOption: 'detail_error',
    customText: useful,
    rewardValidDays: 17,
  });
await assert.rejects(() =>
  submitFeedback({
    userId: 'owner',
    taskId: 'task',
    usageScene: 'other',
    feedbackOption: 'great',
    customText: 'No.',
    rewardValidDays: 30,
  })
);
failAudit = true;
await assert.rejects(submit);
failAudit = false;
assert.equal(storage.prepare('SELECT count(*) n FROM ticket').get()!.n, 0);
const submitted = await Promise.all([submit(), submit()]);
assert.equal(storage.prepare('SELECT count(*) n FROM ticket').get()!.n, 1);
assert.equal(storage.prepare('SELECT count(*) n FROM credit').get()!.n, 0);
const ticketId = submitted[0].ticketId!;
assert.equal((await feedbackForTicket(ticketId))?.status, 'pending');
const act = (
  action: 'approve' | 'needs_changes' | 'reject',
  text = 'Specific task details reviewed'
) => reviewFeedback({ ticketId, actorId: 'admin', action, text });
await act('needs_changes', '请补充品牌文字具体错在哪里');
await assert.rejects(() =>
  reviewFeedback({
    ticketId,
    actorId: 'intruder',
    ownerId: 'intruder',
    action: 'supplement',
    text: useful,
  })
);
await assert.rejects(() =>
  reviewFeedback({
    ticketId,
    actorId: 'owner',
    ownerId: 'owner',
    action: 'supplement',
    text: 'No.',
  })
);
await reviewFeedback({
  ticketId,
  actorId: 'owner',
  ownerId: 'owner',
  action: 'supplement',
  text: useful + '期待品牌名字保持与原图一致。',
});
await assert.rejects(
  () =>
    reviewFeedback({
      ticketId,
      actorId: 'admin',
      action: 'approve',
      text: 'Specific review',
      expectedText: useful,
    }),
  /Feedback changed/
);
failAudit = true;
await assert.rejects(() => act('approve'));
failAudit = false;
assert.equal(
  storage.prepare('SELECT count(*) n FROM credit').get()!.n,
  0,
  'Batch failure must roll back grant'
);
assert.equal((await feedbackForTicket(ticketId))?.status, 'pending');
await Promise.all(Array.from({ length: 8 }, () => act('approve')));
await act('approve');
assert.equal(storage.prepare('SELECT count(*) n FROM credit').get()!.n, 1);
assert.equal((await feedbackForTicket(ticketId))?.status, 'rewarded');
const reward = storage.prepare('SELECT * FROM credit').get()!;
assert.equal(reward.credits, 10);
assert.equal(reward.transaction_no, 'feedback:first-generation:owner');
assert.equal(
  (reward.expires_at as number) - (reward.created_at as number),
  17 * 86400000
);
assert.equal(
  storage
    .prepare(
      "SELECT count(*) n FROM ticket_message WHERE content LIKE '[Feedback reward review: rewarded]%' "
    )
    .get()!.n,
  1
);
await assert.rejects(() => act('reject'));
assert.equal(await feedbackForTicket(ticketId, 'intruder'), null);
console.log(
  'PASS content screening, no instant grant, concurrent submit deduplication, supplementation/ownership, atomic rollback, concurrent approval, single ledger/audit, snapshotted validity and legacy reward preservation'
);
storage.exec(
  "UPDATE generation_feedback SET custom_text='No.' WHERE user_id='owner'"
);
const legacy = await submitFeedback({
  userId: 'owner',
  taskId: 'task',
  usageScene: 'other',
  feedbackOption: 'great',
  rewardValidDays: 30,
});
assert.equal(legacy.alreadyRewarded, true);
assert.equal(storage.prepare('SELECT count(*) n FROM credit').get()!.n, 1);
await db()
  .insert(schema.user)
  .values({
    id: 'second',
    name: 'Second',
    email: 'second@example.test',
    emailVerified: true,
  });
await db()
  .insert(schema.aiTask)
  .values({
    id: 'task2',
    userId: 'second',
    status: 'success',
    mediaType: 'image',
    taskResult: '{}',
    costCredits: 12,
    model: 'test',
    createdAt: new Date(),
  });
await claimImpression({
  userId: 'second',
  taskId: 'task2',
  enabled: true,
  rewardCredits: 10,
});
const second = await submitFeedback({
  userId: 'second',
  taskId: 'task2',
  usageScene: 'other',
  feedbackOption: 'great',
  customText: useful,
  rewardValidDays: 30,
});
await reviewFeedback({
  ticketId: second.ticketId!,
  actorId: 'admin',
  action: 'reject',
  text: 'Does not describe this particular generation',
});
await assert.rejects(() =>
  reviewFeedback({
    ticketId: second.ticketId!,
    actorId: 'admin',
    action: 'approve',
    text: 'Cannot approve rejected feedback',
  })
);
assert.equal(storage.prepare('SELECT count(*) n FROM credit').get()!.n, 1);
storage.close();
