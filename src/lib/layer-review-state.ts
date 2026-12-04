import { z } from 'zod';

import { layerTransformSchema } from './layer-transform';

const lineKey = z.string().regex(/^\d{1,2}:\d{1,3}$/);
export const layerReviewStateSchema = z
  .object({
    taskId: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    editedText: z.record(lineKey, z.string().max(2000)),
    hidden: z.array(z.string().regex(/^(?:[0-9]|1[0-4])$/)).max(15),
    order: z
      .array(z.string().regex(/^(?:[0-9]|1[0-4])$/))
      .max(15)
      .default([]),
    transforms: z
      .record(z.string().regex(/^(?:[0-9]|1[0-4])$/), layerTransformSchema)
      .default({}),
    styles: z
      .record(
        lineKey,
        z
          .object({
            color: z
              .string()
              .regex(/^#[0-9a-f]{6}$/i)
              .optional(),
            fontSize: z.number().finite().min(8).max(200).optional(),
            align: z.enum(['left', 'center', 'right']).optional(),
          })
          .strict()
      )
      .default({}),
  })
  .strict()
  .refine(
    (value) =>
      Object.keys(value.editedText).length <= 200 &&
      Object.keys(value.styles).length <= 200,
    'Too many edited text lines'
  );
export type LayerReviewState = z.infer<typeof layerReviewStateSchema>;
