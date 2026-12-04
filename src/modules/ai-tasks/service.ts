import { and, desc, eq, inArray, isNull } from 'drizzle-orm';

import { freeImageSchedule } from '@/core/ai/free-image-schedule';
import { getPromotionalBudgetLimits } from '@/core/ai/promotional-budget';
import { recordGenerationConversion } from '@/core/conversion/events';
import { settleCreditRefund } from '@/core/credits/refunds';
import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import { envConfigs } from '@/config';
import { aiTask } from '@/config/db/schema';
import { consume, getPaidCreditBalance } from '@/modules/credits/service';
import { getUuid } from '@/lib/hash';
import { LAYERIZE_MODEL, LAYERIZE_SCENE } from '@/lib/layerize-pricing';
import {
  SEEDREAM_IMAGE_PACK,
  supportsSeedreamImagePack,
} from '@/lib/seedream-image-pack';
import { trialWindow } from '@/lib/trial-policy';

import { createLayerizeTask, finalizeLayerizeTask } from './layerize-ledger';
import { finalizeSeedreamBatch } from './seedream-batch-ledger';
import {
  createPackFundedTask,
  finalizePackFundedTask,
} from './seedream-image-pack';

export enum AITaskStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELED = 'canceled',
}

export type TaskSafetyMetadata = {
  safetyStatus: string;
  safetyCategory: string;
  safetySeverity: string;
  safetySource: string;
  safetyConfidence: number;
  safetyReviewStatus: string;
  safetyAction: string;
};

function forUpdate(query: any) {
  return typeof query.for === 'function' ? query.for('update') : query;
}

/**
 * Create an AI task with optional credit consumption.
 */
export async function createTask(params: {
  id?: string;
  userId: string;
  mediaType: string;
  provider: string;
  model: string;
  prompt: string;
  costCredits?: number;
  options?: any;
  safety?: Partial<TaskSafetyMetadata>;
}): Promise<any> {
  const {
    userId,
    mediaType,
    provider,
    model,
    prompt,
    costCredits,
    options,
    safety,
  } = params;

  await (
    await import('@/modules/credits/annual')
  ).settleAnnualCreditTranches(userId);

  const schedule =
    mediaType === 'image' ? await freeImageSchedule(userId) : null;
  const outputs = Number(
    options?.num_images ?? options?.outputCount ?? options?.num_outputs ?? 1
  );
  if (schedule?.maxOutputs === 1 && outputs > 1)
    throw new Error('Only one image can be generated at a time.');
  const scheduledOptions = {
    ...options,
    _freeRestricted: Boolean(schedule?.restricted),
    _freeQueueReadyAt:
      schedule?.restricted && schedule.delayMs
        ? Date.now() + schedule.delayMs
        : null,
  };

  const taskData = {
    id: params.id ?? getUuid(),
    userId,
    mediaType,
    provider,
    model,
    prompt,
    status: AITaskStatus.PENDING,
    costCredits: costCredits || 0,
    options: JSON.stringify(scheduledOptions),
    ...safety,
  };
  if (model === LAYERIZE_MODEL) return createLayerizeTask(taskData);
  if (
    mediaType === 'image' &&
    provider === 'fal' &&
    model === SEEDREAM_IMAGE_PACK.endpoint &&
    costCredits &&
    costCredits === options?.num_images * SEEDREAM_IMAGE_PACK.creditsPerImage &&
    supportsSeedreamImagePack(
      options.studioModelId,
      options.operation,
      options.image_size,
      options.image_urls?.length
    )
  ) {
    const funded = await createPackFundedTask(taskData);
    if (funded) return funded;
  }
  return db().transaction(async (tx: any) => {
    let paidOnly = false;
    const binding =
      envConfigs.database_provider === 'd1' ? configuredD1Binding() : undefined;
    const now = new Date();
    if (
      envConfigs.database_provider === 'd1' &&
      costCredits &&
      costCredits > 0
    ) {
      if (!binding) throw new Error('Task storage is unavailable');
      paidOnly = (await getPaidCreditBalance(userId, now, tx)) >= costCredits;
      if (!paidOnly) {
        const { taskLimit, creditLimit } = await getPromotionalBudgetLimits();
        const start = Date.parse(trialWindow(now));
        const result = await binding
          .prepare(
            `
          INSERT INTO ai_task (id,user_id,media_type,provider,model,prompt,options,status,
            cost_credits,scene,created_at,updated_at,safety_status,safety_category,safety_severity,
            safety_source,safety_confidence,safety_review_status,safety_action)
          SELECT ?,?,?,?,?,?,?,'pending',?,'promotional_budget',?,?,?,?,?,?,?,?,?
          WHERE COALESCE((SELECT SUM(remaining_credits) FROM credit WHERE user_id=? AND
            transaction_type='grant' AND status='active' AND transaction_scene IS NOT ?
            AND (expires_at IS NULL OR expires_at>?)),0)>=?
          AND NOT EXISTS (SELECT 1 FROM ai_task WHERE user_id=? AND (scene='promotional_budget' OR media_type='image')
            AND status IN ('pending','processing') AND deleted_at IS NULL AND created_at>=?)
          AND (? = -1 OR (SELECT COUNT(*) FROM ai_task WHERE scene='promotional_budget' AND created_at>=? AND created_at<?) < ?)
          AND (? = -1 OR (SELECT COALESCE(SUM(cost_credits),0) FROM ai_task WHERE scene='promotional_budget' AND created_at>=? AND created_at<?) + ? <= ?)
        `
          )
          .bind(
            taskData.id,
            userId,
            mediaType,
            provider,
            model,
            prompt,
            taskData.options,
            costCredits,
            now.getTime(),
            now.getTime(),
            safety?.safetyStatus ?? 'unchecked',
            safety?.safetyCategory ?? '',
            safety?.safetySeverity ?? '',
            safety?.safetySource ?? '',
            safety?.safetyConfidence ?? 0,
            safety?.safetyReviewStatus ?? 'not_required',
            safety?.safetyAction ?? '',
            userId,
            SEEDREAM_IMAGE_PACK.scene,
            now.getTime(),
            costCredits,
            userId,
            now.getTime() - 30 * 60_000,
            taskLimit,
            start,
            start + 86_400_000,
            taskLimit,
            creditLimit,
            start,
            start + 86_400_000,
            costCredits,
            creditLimit
          )
          .run();
        if (!result.meta?.changes) {
          console.info('[auth-trial] generation_not_reserved');
          throw new Error(
            'Free generation is unavailable: the daily promotional budget may be exhausted, another task may be in progress, or your credit balance is insufficient.'
          );
        }
      }
    }
    const [task] =
      binding && costCredits && costCredits > 0 && !paidOnly
        ? await tx.select().from(aiTask).where(eq(aiTask.id, taskData.id))
        : await tx.insert(aiTask).values(taskData).returning();

    // 2. Consume credits if cost > 0
    if (costCredits && costCredits > 0) {
      const result = await consume({
        userId,
        credits: costCredits,
        scene: 'ai_task',
        description: `AI ${mediaType} generation`,
        metadata: JSON.stringify({ taskId: task.id }),
        paidOnly,
        tx,
      }).catch(async (error) => {
        if (binding) await tx.delete(aiTask).where(eq(aiTask.id, task.id));
        throw error;
      });
      if (!result.success) {
        if (binding) await tx.delete(aiTask).where(eq(aiTask.id, task.id));
        throw new Error('Insufficient credits');
      }

      // Store consumed credit ID for potential revocation
      if (result.consumedCredit) {
        await tx
          .update(aiTask)
          .set({
            taskInfo: JSON.stringify({ creditId: result.consumedCredit.id }),
          })
          .where(eq(aiTask.id, task.id));
      }
    }

    return task;
  });
}

/**
 * Update task status. Revokes credits on failure.
 */
export async function updateTask(params: {
  taskId: string;
  status: AITaskStatus;
  taskResult?: any;
  safety?: Partial<TaskSafetyMetadata>;
}) {
  const { taskId, safety } = params;
  let { status, taskResult } = params;

  const outcome = await db().transaction(async (tx: any) => {
    const taskQuery = tx
      .select()
      .from(aiTask)
      .where(eq(aiTask.id, taskId))
      .limit(1);
    const [task] = await forUpdate(taskQuery);

    if (!task) throw new Error('Task not found');
    if (
      task.status === AITaskStatus.SUCCESS ||
      task.status === AITaskStatus.FAILED ||
      task.status === AITaskStatus.CANCELED
    ) {
      return;
    }
    let requested = 1;
    try {
      requested = Number(JSON.parse(task.options || '{}').num_images) || 1;
    } catch {
      /* Historical tasks can lack valid options. */
    }
    const batch =
      task.model.startsWith('bytedance/seedream/v5.5/') &&
      !task.model.endsWith('/layerize') &&
      requested > 1;
    if (batch && ['success', 'failed', 'canceled'].includes(status)) {
      const images = Array.isArray(taskResult?.images) ? taskResult.images : [];
      const validImages = images.filter(
        (image: any) =>
          typeof image?.imageUrl === 'string' &&
          image.imageUrl.startsWith('https://')
      );
      if (
        status === AITaskStatus.SUCCESS &&
        (!validImages.length ||
          validImages.length > requested ||
          new Set(validImages.map((image: any) => image.imageUrl)).size !==
            validImages.length)
      ) {
        status = AITaskStatus.FAILED;
        taskResult = {
          errorMessage:
            'The provider returned an invalid image batch. Credits were restored.',
        };
      }
      const delivered =
        status === AITaskStatus.SUCCESS ? validImages.length : 0;
      taskResult = {
        ...taskResult,
        images: status === AITaskStatus.SUCCESS ? validImages : [],
        batchSettlement: {
          requested,
          delivered,
          ...(task.scene === SEEDREAM_IMAGE_PACK.scene
            ? { refundedImages: requested - delivered }
            : {}),
          refundedCredits:
            (task.costCredits * (requested - delivered)) / requested,
        },
      };
      if (task.scene !== SEEDREAM_IMAGE_PACK.scene) {
        await finalizeSeedreamBatch({
          task,
          status: status as 'success' | 'failed' | 'canceled',
          taskResult,
          safety,
          executor: tx,
        });
        return;
      }
    }
    if (
      task.scene === SEEDREAM_IMAGE_PACK.scene &&
      (status === AITaskStatus.SUCCESS ||
        status === AITaskStatus.FAILED ||
        status === AITaskStatus.CANCELED)
    ) {
      await finalizePackFundedTask({ task, status, taskResult, safety });
      return;
    }
    if (
      task.scene === LAYERIZE_SCENE &&
      (status === AITaskStatus.SUCCESS ||
        status === AITaskStatus.FAILED ||
        status === AITaskStatus.CANCELED)
    ) {
      await finalizeLayerizeTask({ task, status, taskResult, safety });
      return;
    }

    const updateData: any = { status };
    if (taskResult) {
      updateData.taskResult = JSON.stringify(taskResult);
    }
    if (safety) Object.assign(updateData, safety);

    if (status === AITaskStatus.FAILED) {
      const debitId =
        task.creditId || JSON.parse(task.taskInfo || '{}').creditId;
      if (debitId) {
        await settleCreditRefund({
          debitId,
          executor: tx,
          task: { id: taskId, values: updateData },
        });
        return;
      }
      if (task.costCredits > 0)
        throw new Error('Task debit missing; refund requires reconciliation');
    }
    await tx
      .update(aiTask)
      .set(updateData)
      .where(
        and(
          eq(aiTask.id, taskId),
          inArray(aiTask.status, ['pending', 'processing'])
        )
      );
  });
  await recordGenerationConversion(taskId);
  return outcome;
}

/**
 * Get tasks for a user.
 */
export async function getTasks(params: {
  userId: string;
  mediaType?: string;
  status?: string;
  page?: number;
  limit?: number;
}) {
  const { userId, mediaType, status, page = 1, limit = 20 } = params;

  return db()
    .select()
    .from(aiTask)
    .where(
      and(
        eq(aiTask.userId, userId),
        mediaType ? eq(aiTask.mediaType, mediaType) : undefined,
        status ? eq(aiTask.status, status) : undefined,
        isNull(aiTask.deletedAt)
      )
    )
    .orderBy(desc(aiTask.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);
}

/**
 * Find task by ID.
 */
export async function findTask(taskId: string) {
  const [result] = await db()
    .select()
    .from(aiTask)
    .where(eq(aiTask.id, taskId))
    .limit(1);
  return result;
}
