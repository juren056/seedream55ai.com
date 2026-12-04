import { z } from 'zod';

export const productScenes = [
  'White background',
  'Studio',
  'Lifestyle',
  'Ad layout',
] as const;
export type KitJob = {
  scene: string;
  intent: string;
  taskId?: string;
  url?: string;
  status: 'ready' | 'processing' | 'success' | 'reconciling' | 'failed';
  credits: number;
  version: string;
  parentAssetId?: string;
  referenceSetId?: string;
};
export type ImageKit = { signature: string; jobs: KitJob[] };
export class KitTaskFailed extends Error {}

/** Fixed, finite plan. Resume accepted jobs; never silently buy replacement output. */
export async function executeImageKit(
  kit: ImageKit,
  actions: {
    submit: (job: KitJob) => Promise<{ id: string }>;
    result: (id: string) => Promise<string>;
    changed: (kit: ImageKit) => void | Promise<void>;
  }
) {
  if (
    kit.jobs.length < 1 ||
    kit.jobs.length > 4 ||
    new Set(kit.jobs.map((job) => job.scene)).size !== kit.jobs.length
  )
    throw new Error('Invalid image kit');
  const state = structuredClone(kit);
  const emit = () => actions.changed(structuredClone(state));
  for (const job of state.jobs) {
    if (job.status === 'success') continue;
    job.status = 'processing';
    await emit();
    try {
      if (!job.taskId) {
        job.taskId = (await actions.submit(job)).id;
        await emit();
      }
      job.url = await actions.result(job.taskId);
      job.status = 'success';
    } catch (error) {
      // The same intent/task is retained even when the HTTP response was lost.
      job.status = error instanceof KitTaskFailed ? 'failed' : 'reconciling';
    }
    await emit();
  }
  return state;
}

export const characterKitSchema = z
  .object({
    sourceUrl: z
      .string()
      .url()
      .max(4000)
      .refine((url) => new URL(url).protocol === 'https:'),
    signature: z.string().max(20000),
    jobs: z
      .array(
        z
          .object({
            scene: z.enum(['wave', 'celebrate', 'think', 'sleep']),
            intent: z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/),
            taskId: z
              .string()
              .regex(/^[a-zA-Z0-9_-]{1,100}$/)
              .optional(),
            url: z.string().url().max(4000).optional(),
            status: z.enum([
              'ready',
              'processing',
              'success',
              'reconciling',
              'failed',
            ]),
            credits: z.number().int().min(1).max(10000),
            version: z.string().max(100),
          })
          .strict()
      )
      .length(4)
      .refine(
        (jobs) => new Set(jobs.map((job) => job.scene)).size === 4,
        'Duplicate poses'
      ),
  })
  .strict();
export type CharacterKitState = z.infer<typeof characterKitSchema>;

export const productKitSchema = z
  .object({
    signature: z.string().max(20000),
    modelId: z.string().max(100),
    prompt: z.string().max(10000),
    imageUrls: z.array(z.string().url().max(4000)).min(1).max(10),
    jobs: z
      .array(
        characterKitSchema.shape.jobs.element.extend({
          scene: z.enum(productScenes),
          parentAssetId: z.string().max(100).optional(),
          referenceSetId: z.string().max(100).optional(),
        })
      )
      .min(1)
      .max(4),
  })
  .strict()
  .refine(
    (value) =>
      new Set(value.jobs.map((job) => job.scene)).size === value.jobs.length,
    'Duplicate scenes'
  );
export type ProductKitState = z.infer<typeof productKitSchema>;

/** Scene selection is not a new purchase intent for already completed work. */
export function reusableProductJobs(
  previous: ImageKit | undefined,
  signature: string,
  scenes: readonly string[]
) {
  if (!previous) return [];
  try {
    const old = JSON.parse(previous.signature),
      next = JSON.parse(signature);
    delete old.scenes;
    delete next.scenes;
    if (JSON.stringify(old) !== JSON.stringify(next)) return [];
    return previous.jobs.filter((job) => scenes.includes(job.scene));
  } catch {
    return [];
  }
}
