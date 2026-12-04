import { configuredD1Binding } from '@/core/db/d1';
import { aiTask } from '@/config/db/schema';
import { getUuid } from '@/lib/hash';
import {
  LAYERIZE_MODEL,
  LAYERIZE_SCENE,
  layerizePricing,
} from '@/lib/layerize-pricing';
import { SEEDREAM_IMAGE_PACK } from '@/lib/seedream-image-pack';

type Task = typeof aiTask.$inferInsert;
/** D1 does not support callback transactions: debit + task must use one batch. */
export async function createLayerizeTask(task: Task) {
  const binding = configuredD1Binding();
  if (!binding) throw new Error('Layer separation requires atomic D1 storage');
  const now = Date.now(),
    amount = task.costCredits ?? 0,
    debitId = getUuid();
  if (task.model !== LAYERIZE_MODEL || amount <= 0)
    throw new Error('Invalid layer reservation');
  const options = JSON.parse(task.options || '{}');
  if (
    ![6, 15].includes(options.max_images) ||
    layerizePricing(options.image_size, options.max_images).credits !== amount
  )
    throw new Error('Layer reservation does not match the server tariff');
  const [debit] = await binding.batch([
    binding
      .prepare(
        `
      WITH lots AS (
        SELECT id,remaining_credits,
          SUM(remaining_credits) OVER (ORDER BY COALESCE(expires_at,9223372036854775807),created_at,id)-remaining_credits AS preceding,
          SUM(remaining_credits) OVER () AS balance
        FROM credit WHERE user_id=? AND transaction_type='grant' AND status='active'
          AND deleted_at IS NULL AND remaining_credits>0 AND (expires_at IS NULL OR expires_at>?)
          AND COALESCE(transaction_scene,'')<>?
      )
      INSERT INTO credit (id,user_id,transaction_no,transaction_type,transaction_scene,
        credits,remaining_credits,status,description,consumed_detail,created_at,updated_at)
      SELECT ?,?,?,'consume',?, ?,0,'active','AI layer separation reservation',
        json_group_array(json_object('creditId',id,'creditsConsumed',MIN(remaining_credits,?-preceding))),?,?
      FROM lots WHERE preceding<? HAVING MAX(balance)>=?
      AND (?=0 OR NOT EXISTS(SELECT 1 FROM ai_task WHERE user_id=? AND media_type='image' AND status IN ('pending','processing') AND deleted_at IS NULL AND created_at>=?))
    `
      )
      .bind(
        task.userId,
        now,
        SEEDREAM_IMAGE_PACK.scene,
        debitId,
        task.userId,
        `layer-reserve:${task.id}`,
        LAYERIZE_SCENE,
        -amount,
        amount,
        now,
        now,
        amount,
        amount,
        options._freeRestricted ? 1 : 0,
        task.userId,
        now - 30 * 60_000
      ),
    binding
      .prepare(
        `UPDATE credit SET remaining_credits=remaining_credits-(
      SELECT json_extract(item.value,'$.creditsConsumed') FROM credit d,json_each(d.consumed_detail) item
      WHERE d.id=?1 AND json_extract(item.value,'$.creditId')=credit.id),updated_at=?2
      WHERE id IN (SELECT json_extract(item.value,'$.creditId') FROM credit d,json_each(d.consumed_detail) item WHERE d.id=?1)
    `
      )
      .bind(debitId, now),
    binding
      .prepare(
        `INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,options,status,cost_credits,
      scene,credit_id,task_info,created_at,updated_at,safety_status,safety_category,safety_severity,safety_source,safety_confidence,safety_review_status,safety_action)
      SELECT ?,?,?,?,?,?,?,'pending',?,?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM credit WHERE id=?)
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
        LAYERIZE_SCENE,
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
  if (!debit.meta?.changes) throw new Error('Insufficient credits');
  return { ...task, scene: LAYERIZE_SCENE, creditId: debitId };
}

/** Refund and terminal state commit together; repeated webhooks do nothing. */
export async function finalizeLayerizeTask(input: {
  task: typeof aiTask.$inferSelect;
  status: 'success' | 'failed' | 'canceled';
  taskResult?: Record<string, any>;
  safety?: Partial<Task>;
}) {
  const { task, status, taskResult, safety } = input;
  const binding = configuredD1Binding();
  if (!binding) throw new Error('Layer settlement requires atomic D1 storage');
  const options = JSON.parse(task.options || '{}');
  const count = status === 'success' ? taskResult?.layers?.length : 0;
  if (
    status === 'success' &&
    (!Number.isInteger(count) ||
      count < 1 ||
      count > options.max_images ||
      taskResult?.images?.length !== count)
  )
    throw new Error('Layer result requires reconciliation');
  const reserved = layerizePricing(
    options.image_size,
    options.max_images
  ).credits;
  if (task.costCredits !== reserved || !task.creditId)
    throw new Error('Invalid reservation ledger');
  const actual =
    status === 'success'
      ? layerizePricing(options.image_size, count).credits
      : 0;
  const refund = reserved - actual,
    now = Date.now();
  const result = {
    ...taskResult,
    billing: {
      reservedCredits: reserved,
      chargedCredits: actual,
      refundedCredits: refund,
      outputImages: count,
    },
  };
  await binding.batch([
    binding
      .prepare(
        `
      WITH details AS (
        SELECT json_extract(item.value,'$.creditId') AS source_id,json_extract(item.value,'$.creditsConsumed') AS amount,
          COALESCE(SUM(json_extract(item.value,'$.creditsConsumed')) OVER (ORDER BY CAST(item.key AS INTEGER) DESC ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS preceding
        FROM credit d,json_each(d.consumed_detail) item WHERE d.id=?1
      )
      INSERT INTO credit (id,user_id,user_email,order_no,subscription_no,transaction_no,transaction_type,transaction_scene,
        credits,remaining_credits,status,description,expires_at,metadata,created_at,updated_at)
      SELECT 'lr:'||?2||':'||s.id,s.user_id,s.user_email,s.order_no,s.subscription_no,'layer-refund:'||?2||':'||s.id,
        'grant',s.transaction_scene,MIN(d.amount,?3-d.preceding),MIN(d.amount,?3-d.preceding),'active','Unused layer reservation restored',
        CASE WHEN s.expires_at IS NOT NULL AND s.expires_at<=?4 THEN ?4+604800000 ELSE s.expires_at END,
        json_object('restoredFromConsumeId',?1,'restoredFromCreditId',s.id,'taskId',?2),?4,?4
      FROM details d JOIN credit s ON s.id=d.source_id WHERE d.preceding<?3
        AND EXISTS (SELECT 1 FROM ai_task WHERE id=?2 AND status IN ('pending','processing'))
    `
      )
      .bind(task.creditId, task.id, refund, now),
    binding
      .prepare(
        `UPDATE ai_task SET status=?,cost_credits=?,task_result=?,updated_at=?,
      safety_status=?,safety_category=?,safety_severity=?,safety_source=?,safety_confidence=?,safety_review_status=?,safety_action=?
      WHERE id=? AND status IN ('pending','processing')
    `
      )
      .bind(
        status,
        actual,
        JSON.stringify(result),
        now,
        safety?.safetyStatus ?? task.safetyStatus,
        safety?.safetyCategory ?? task.safetyCategory,
        safety?.safetySeverity ?? task.safetySeverity,
        safety?.safetySource ?? task.safetySource,
        safety?.safetyConfidence ?? task.safetyConfidence,
        safety?.safetyReviewStatus ?? task.safetyReviewStatus,
        safety?.safetyAction ?? task.safetyAction,
        task.id
      ),
  ]);
}
