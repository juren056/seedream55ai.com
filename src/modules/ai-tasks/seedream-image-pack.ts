import { and, eq, inArray } from 'drizzle-orm';

import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { aiTask } from '@/config/db/schema';
import { getUuid } from '@/lib/hash';
import { SEEDREAM_IMAGE_PACK as pack } from '@/lib/seedream-image-pack';

type Task = typeof aiTask.$inferInsert;

// A D1 batch prevents two simultaneous generations from spending the same images.
export async function createPackFundedTask(task: Task) {
  const binding = configuredD1Binding();
  if (!binding) return null;
  const amount = task.costCredits ?? 0;
  const now = Date.now();
  const debitId = getUuid();
  const [debit] = await binding.batch([
    binding
      .prepare(
        `
      WITH lots AS (
        SELECT c.id,c.remaining_credits,
          SUM(c.remaining_credits) OVER (ORDER BY c.created_at,c.id)-c.remaining_credits AS preceding,
          SUM(c.remaining_credits) OVER () AS balance
        FROM credit c JOIN "order" o ON o.order_no=c.order_no AND o.status IN ('paid','partially_refunded')
        WHERE c.user_id=? AND c.transaction_scene=? AND c.transaction_type='grant'
          AND c.status='active' AND c.deleted_at IS NULL AND c.remaining_credits>0
      )
      INSERT INTO credit (id,user_id,transaction_no,transaction_type,transaction_scene,
        credits,remaining_credits,status,description,consumed_detail,created_at,updated_at)
      SELECT ?,?,?,'consume',?, ?,MAX(balance)-?,'active','Seedream 5.5 image generation',
        json_group_array(json_object('creditId',id,'creditsConsumed',MIN(remaining_credits,?-preceding))),?,?
      FROM lots WHERE preceding<? HAVING MAX(balance)>=?
    `
      )
      .bind(
        task.userId,
        pack.scene,
        debitId,
        task.userId,
        `image-pack-debit:${task.id}`,
        pack.scene,
        -amount,
        amount,
        amount,
        now,
        now,
        amount,
        amount
      ),
    binding
      .prepare(
        `
      UPDATE credit SET remaining_credits=remaining_credits-(
        SELECT json_extract(item.value,'$.creditsConsumed')
        FROM credit debit,json_each(debit.consumed_detail) item
        WHERE debit.id=?1 AND json_extract(item.value,'$.creditId')=credit.id
      ),updated_at=?2
      WHERE id IN (SELECT json_extract(item.value,'$.creditId')
        FROM credit debit,json_each(debit.consumed_detail) item WHERE debit.id=?1)
    `
      )
      .bind(debitId, now),
    binding
      .prepare(
        `
      INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,options,status,cost_credits,
        scene,credit_id,task_info,created_at,updated_at,safety_status,safety_category,safety_severity,
        safety_source,safety_confidence,safety_review_status,safety_action)
      SELECT ?,?,?,?,?,?,?,'pending',?,?,?,?,?,?,?,?,?,?,?,?,?
      WHERE EXISTS (SELECT 1 FROM credit WHERE id=?)
    `
      )
      .bind(
        task.id,
        task.userId,
        task.mediaType,
        task.provider,
        task.model,
        task.prompt,
        task.options ?? null,
        amount,
        pack.scene,
        debitId,
        JSON.stringify({ creditId: debitId }),
        now,
        now,
        task.safetyStatus ?? 'unchecked',
        task.safetyCategory ?? '',
        task.safetySeverity ?? '',
        task.safetySource ?? '',
        task.safetyConfidence ?? 0,
        task.safetyReviewStatus ?? 'not_required',
        task.safetyAction ?? '',
        debitId
      ),
  ]);
  return debit.meta?.changes
    ? { ...task, scene: pack.scene, creditId: debitId }
    : null;
}

export async function finalizePackFundedTask(params: {
  task: typeof aiTask.$inferSelect;
  status: 'success' | 'failed' | 'canceled';
  taskResult?: { images?: Array<{ imageUrl?: string }> };
  safety?: Partial<Task>;
}) {
  const { task, status, taskResult, safety } = params;
  const binding = configuredD1Binding();
  if (!binding) throw new Error('Image pack storage is unavailable');
  const delivered =
    status === 'success'
      ? (taskResult?.images ?? []).filter((image) => image.imageUrl).length
      : 0;
  const restored = Math.max(
    0,
    task.costCredits - delivered * pack.creditsPerImage
  );
  const now = Date.now();
  const terminal = db()
    .update(aiTask)
    .set({
      status,
      ...(taskResult ? { taskResult: JSON.stringify(taskResult) } : {}),
      ...safety,
      costCredits: task.costCredits - restored,
      updatedAt: new Date(now),
    })
    .where(
      and(
        eq(aiTask.id, task.id),
        inArray(aiTask.status, ['pending', 'processing'])
      )
    );
  if (!restored) {
    await terminal;
    return;
  }
  const query = terminal.toSQL();
  await binding.batch([
    binding
      .prepare(
        `
      WITH details AS (
        SELECT json_extract(item.value,'$.creditId') AS id,
          json_extract(item.value,'$.creditsConsumed') AS amount,
          COALESCE(SUM(json_extract(item.value,'$.creditsConsumed')) OVER (
            ORDER BY CAST(item.key AS INTEGER) DESC ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
          ),0) AS preceding
        FROM credit debit,json_each(debit.consumed_detail) item
        WHERE debit.id=?1 AND EXISTS (SELECT 1 FROM ai_task
          WHERE id=?2 AND status IN ('pending','processing'))
      )
      UPDATE credit SET remaining_credits=remaining_credits+(
        SELECT MIN(amount,?3-preceding) FROM details WHERE details.id=credit.id
      ),updated_at=?4
      WHERE id IN (SELECT id FROM details WHERE preceding<?3)
        AND EXISTS (SELECT 1 FROM "order" WHERE order_no=credit.order_no
          AND status IN ('paid','partially_refunded','disputed'))
    `
      )
      .bind(task.creditId, task.id, restored, now),
    binding
      .prepare(
        `
      UPDATE credit SET credits=credits+?,status=CASE WHEN credits+?=0 THEN 'reversed' ELSE status END,updated_at=?
      WHERE id=? AND EXISTS (SELECT 1 FROM ai_task WHERE id=? AND status IN ('pending','processing'))
    `
      )
      .bind(restored, restored, now, task.creditId, task.id),
    binding.prepare(query.sql).bind(...query.params),
  ]);
}
