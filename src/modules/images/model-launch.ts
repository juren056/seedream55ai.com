/** Isolated new-model workflow. Existing generators and their protected registry stay unchanged. */
import { and, eq, isNull, lt } from 'drizzle-orm';

import { FalProvider } from '@/core/ai/fal';
import { moderateConfiguredImages } from '@/core/ai/image-moderation';
import { KieMagiProvider } from '@/core/ai/kie-magi';
import { inspectProviderSafetyPayload } from '@/core/ai/moderation';
import { AIMediaType, AITaskStatus, type AIProvider } from '@/core/ai/types';
import { db } from '@/core/db';
import { R2Provider } from '@/core/storage';
import { MEDIA_KEY_PATTERN } from '@/core/storage/r2-binding';
import { aiTask, order } from '@/config/db/schema';
import {
  GPT26_MODELS,
  GPT26_VERSION,
  isGpt26Endpoint,
  validateGpt26,
} from '@/config/gpt26';
import { isMagi2Model, MAGI2_VERSION, validateMagi2 } from '@/config/magi2';
import { createTask, findTask, updateTask } from '@/modules/ai-tasks/service';
import { getAllConfigs, type ConfigMap } from '@/modules/config/service';
import {
  moderateAndEnforce,
  providerSafetyMetadata,
  shouldQuarantineGeneratedOutput,
} from '@/modules/images/content-safety';
import { fetchImageForDownload } from '@/modules/images/download';
import { getPublicGenerationError } from '@/lib/generation-errors';
import { imageModerationConfig } from '@/lib/image-moderation-config';

export function quoteLaunchModel(input: Record<string, unknown>) {
  return input.model === 'magi-2'
    ? { ...validateMagi2(input), version: MAGI2_VERSION, video: true }
    : { ...validateGpt26(input), version: GPT26_VERSION, video: false };
}
export async function launchAvailability() {
  const c = await getAllConfigs(),
    ids = (c.creative_enabled_model_ids || '')
      .split(',')
      .map((id) => id.trim());
  const storage = Boolean(
    c.r2_access_key && c.r2_secret_key && c.r2_bucket_name
  );
  return [...GPT26_MODELS, 'magi-2'].map((id) => ({
    id,
    configured:
      storage && Boolean(id === 'magi-2' ? c.kie_api_key : c.fal_api_key),
    enabled: c.creative_paid_models_enabled === 'true' && ids.includes(id),
  }));
}
function provider(c: ConfigMap, video: boolean): AIProvider {
  if (!c.r2_access_key || !c.r2_secret_key || !c.r2_bucket_name)
    throw new Error('Durable output storage is required');
  const storage = new R2Provider({
    accountId: c.r2_account_id || '',
    accessKeyId: c.r2_access_key,
    secretAccessKey: c.r2_secret_key,
    bucket: c.r2_bucket_name,
    uploadPath: c.r2_upload_path,
    region: 'auto',
    endpoint: c.r2_endpoint,
    publicDomain: c.r2_domain,
  });
  const upload: ConstructorParameters<
    typeof KieMagiProvider
  >[0]['uploadFile'] = async (file) => {
    const result = await storage.uploadFile(file);
    if (!result.success || !result.url)
      throw new Error('Output storage pending');
    return { url: result.url };
  };
  if (video) {
    if (!c.kie_api_key) throw new Error('Kie is not configured');
    return new KieMagiProvider({ apiKey: c.kie_api_key, uploadFile: upload });
  }
  if (!c.fal_api_key) throw new Error('Fal is not configured');
  const persisted = new Set<string>();
  const fal = new FalProvider({
    apiKey: c.fal_api_key,
    customStorage: true,
    saveFiles: async (files) =>
      Promise.all(
        files.map(async (file) => {
          const response = await fetchImageForDownload(file.url);
          const reader = response.body!.getReader(),
            parts: Uint8Array[] = [];
          let length = 0;
          try {
            while (true) {
              const next = await reader.read();
              if (next.done) break;
              length += next.value.length;
              if (length > 30 * 1024 ** 2)
                throw new Error('Image exceeds storage limit');
              parts.push(next.value);
            }
          } finally {
            await reader.cancel().catch(() => undefined);
          }
          const bytes = new Uint8Array(length);
          let offset = 0;
          for (const part of parts) {
            bytes.set(part, offset);
            offset += part.length;
          }
          if (
            bytes[0] !== 137 ||
            bytes[1] !== 80 ||
            bytes[2] !== 78 ||
            bytes[3] !== 71
          )
            throw new Error('Invalid PNG output');
          const saved = await upload({
            body: bytes,
            key: file.key,
            contentType: 'image/png',
          });
          persisted.add(saved.url);
          return { ...file, url: saved.url };
        })
      ),
  });
  return {
    name: fal.name,
    configs: fal.configs,
    generate: (args) => fal.generate(args),
    query: async (args) => {
      const result = await fal.query({ ...args, mediaType: AIMediaType.IMAGE });
      if (
        result.taskStatus === AITaskStatus.SUCCESS &&
        (!result.taskInfo?.images?.length ||
          result.taskInfo.images.some(
            (image) => !image.imageUrl || !persisted.has(image.imageUrl)
          ))
      )
        throw new Error('Output storage pending');
      return result;
    },
  };
}
type Intent = {
  taskId: string;
  requestHash: string;
  credits: number;
  version: string;
};
function publicTask(task: NonNullable<Awaited<ReturnType<typeof findTask>>>) {
  let result: Record<string, any> = {};
  try {
    result = JSON.parse(task.taskResult || '{}');
  } catch {
    /* historical data */
  }
  return {
    id: task.id,
    model: task.model,
    provider: task.provider,
    status: task.status,
    costCredits: task.costCredits,
    ...(task.status === 'success'
      ? { images: result.images || [], videos: result.videos || [] }
      : {}),
    errorMessage: result.reconciliationRequired
      ? 'Submission is being checked. Do not submit the same task again.'
      : getPublicGenerationError(result.errorMessage || ''),
  };
}
export async function runLaunchModel(
  userId: string,
  input: Record<string, unknown>,
  intent: Intent
) {
  const quote = quoteLaunchModel(input);
  if (intent.credits !== quote.credits || intent.version !== quote.version)
    throw new Error('Review the current quote');
  const previous = await findTask(intent.taskId);
  if (
    previous?.userId === userId &&
    JSON.parse(previous.options || '{}').requestHash === intent.requestHash
  )
    return publicTask(previous);
  const available = (await launchAvailability()).find(
    (item) => item.id === input.model
  );
  if (!available?.enabled || !available.configured)
    throw new Error('This model is awaiting activation');
  const configs = await getAllConfigs();
  const [dispute] = await db()
    .select({ id: order.id })
    .from(order)
    .where(and(eq(order.userId, userId), eq(order.status, 'disputed')))
    .limit(1);
  if (dispute)
    throw new Error(
      'Generation is unavailable while a payment dispute is open'
    );
  for (const value of quote.imageUrls) {
    const url = new URL(value);
    if (
      url.origin !== new URL(configs.app_url).origin ||
      url.search ||
      !url.pathname.startsWith('/api/storage/media/') ||
      !MEDIA_KEY_PATTERN.test(url.pathname.slice('/api/storage/media/'.length))
    )
      throw new Error('Upload reference images to this website first');
  }
  const ai = provider(configs, quote.video),
    mediaType = quote.video ? AIMediaType.VIDEO : AIMediaType.IMAGE;
  await moderateAndEnforce({
    userId,
    prompt: quote.prompt,
    imageUrls: quote.imageUrls,
    mediaType,
    model: quote.model,
    moderation: imageModerationConfig(configs),
  });
  const task = await createTask({
    id: intent.taskId,
    userId,
    mediaType,
    provider: ai.name,
    model: quote.model,
    prompt: quote.prompt,
    costCredits: quote.credits,
    options: {
      ...quote.options,
      requestHash: intent.requestHash,
      pricingVersion: quote.version,
      launchWorkflow: true,
    },
  }).catch(async (error) => {
    const existing = await findTask(intent.taskId);
    if (
      existing?.userId === userId &&
      JSON.parse(existing.options || '{}').requestHash === intent.requestHash
    )
      return { ...existing, replay: true };
    throw error;
  });
  if (task.replay) return publicTask(task);
  return submitLaunchTask(task);
}
async function submitLaunchTask(
  task: NonNullable<Awaited<ReturnType<typeof findTask>>>
) {
  const saved = JSON.parse(task.options || '{}');
  if (Number(saved._freeQueueReadyAt || 0) > Date.now())
    return publicTask(task);
  const configs = await getAllConfigs(),
    ai = provider(configs, isMagi2Model(task.model));
  const [lease] = await db()
    .update(aiTask)
    .set({ status: AITaskStatus.PROCESSING, updatedAt: new Date() })
    .where(
      and(
        eq(aiTask.id, task.id),
        eq(aiTask.status, AITaskStatus.PENDING),
        isNull(aiTask.taskId),
        isNull(aiTask.deletedAt)
      )
    )
    .returning({ id: aiTask.id });
  if (!lease) return publicTask((await findTask(task.id))!);
  const options = Object.fromEntries(
    [
      'duration',
      'resolution',
      'generate_audio',
      'aspect_ratio',
      'first_frame_url',
      'last_frame_url',
      'image_size',
      'quality',
      'reasoning_effort',
      'output_format',
      'num_images',
      'enable_safety_checker',
      'image_urls',
    ]
      .filter((key) => saved[key] !== undefined)
      .map((key) => [key, saved[key]])
  );
  try {
    const result = await ai.generate({
      params: {
        mediaType: task.mediaType as AIMediaType,
        model: task.model,
        prompt: task.prompt || '',
        options,
      },
    });
    await db()
      .update(aiTask)
      .set({
        taskId: result.taskId,
        status: AITaskStatus.PROCESSING,
        taskResult: JSON.stringify(result.taskResult || {}),
      })
      .where(eq(aiTask.id, task.id));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Submission failed';
    if (
      /unknown|timeout|timed.?out|network|fetch failed|abort|no request_id|\b50[234]\b/i.test(
        message
      )
    )
      await db()
        .update(aiTask)
        .set({
          status: AITaskStatus.PROCESSING,
          taskResult: JSON.stringify({ reconciliationRequired: true }),
        })
        .where(eq(aiTask.id, task.id));
    else
      await updateTask({
        taskId: task.id,
        status: AITaskStatus.FAILED,
        taskResult: { errorMessage: message },
        safety: providerSafetyMetadata(message) || undefined,
      });
  }
  return publicTask((await findTask(task.id))!);
}
export async function readLaunchTask(id: string, userId: string) {
  const task = await findTask(id);
  if (
    !task ||
    task.userId !== userId ||
    task.deletedAt ||
    !JSON.parse(task.options || '{}').launchWorkflow ||
    !(isMagi2Model(task.model) || isGpt26Endpoint(task.model))
  )
    throw new Error('Task not found');
  if (task.status === AITaskStatus.PENDING && !task.taskId)
    return submitLaunchTask(task);
  if (['success', 'failed', 'canceled'].includes(task.status) || !task.taskId)
    return publicTask(task);
  const [lease] = await db()
    .update(aiTask)
    .set({ updatedAt: new Date() })
    .where(
      and(
        eq(aiTask.id, id),
        lt(aiTask.updatedAt, new Date(Date.now() - 2000)),
        isNull(aiTask.deletedAt)
      )
    )
    .returning({ id: aiTask.id });
  if (!lease) return publicTask(task);
  const configs = await getAllConfigs(),
    ai = provider(configs, isMagi2Model(task.model));
  try {
    const result = await ai.query!({
      taskId: task.taskId,
      model: task.model,
      mediaType: task.mediaType,
      taskResult: JSON.parse(task.taskResult || '{}'),
    });
    if (result.taskStatus === AITaskStatus.SUCCESS) {
      let decision =
        inspectProviderSafetyPayload(result.taskResult) ||
        inspectProviderSafetyPayload(result.taskInfo);
      const images =
        result.taskInfo?.images?.flatMap((image) =>
          image.imageUrl ? [image.imageUrl] : []
        ) || [];
      if (images.length)
        decision =
          (await moderateConfiguredImages(
            imageModerationConfig(configs),
            images,
            { idempotencyPrefix: `launch:${id}` }
          )) || decision;
      if (shouldQuarantineGeneratedOutput(decision))
        await updateTask({
          taskId: id,
          status: AITaskStatus.FAILED,
          taskResult: {
            errorMessage:
              'The output was withheld by the safety system. Credits were restored.',
          },
          safety: {
            safetyStatus: 'blocked',
            safetyAction: 'output_quarantined',
          },
        });
      else
        await updateTask({
          taskId: id,
          status: AITaskStatus.SUCCESS,
          taskResult: result.taskInfo,
        });
    } else if (
      result.taskStatus === AITaskStatus.FAILED ||
      result.taskStatus === AITaskStatus.CANCELED
    )
      await updateTask({
        taskId: id,
        status: AITaskStatus.FAILED,
        taskResult: result.taskInfo,
        safety:
          providerSafetyMetadata(result.taskInfo?.errorMessage || '') ||
          undefined,
      });
    // A transient poll/storage error is not proof of failed inference. Retain
    // the task and debit until a terminal provider result is reconciled.
  } catch {
    /* retry status/storage only, never resubmit inference */
  }
  return publicTask((await findTask(id))!);
}
export async function getMagi2Download(id: string, userId: string) {
  const task = await findTask(id);
  if (
    !task ||
    task.userId !== userId ||
    task.deletedAt ||
    task.status !== 'success' ||
    !isMagi2Model(task.model) ||
    task.safetyStatus === 'blocked'
  )
    return undefined;
  return publicTask(task).videos?.[0]?.videoUrl as string | undefined;
}
