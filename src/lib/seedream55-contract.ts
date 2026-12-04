import { z } from 'zod';

/** fal public API schema, checked 2026-11-18. Site limits are deliberately tighter. */
export const SEEDREAM55_SCHEMA_VERSION = 'fal-2026-11-18';
export const SEEDREAM55_MODELS = {
  generate: 'bytedance/seedream/v5.5/text-to-image',
  edit: 'bytedance/seedream/v5.5/edit',
  layerize: 'bytedance/seedream/v5.5/layerize',
} as const;
const imageUrl = z
  .string()
  .url()
  .refine((value) => {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      host.includes('.') &&
      !host.includes(':') &&
      !/^\d+(?:\.\d+){3}$/.test(host) &&
      !/(?:^|\.)(?:localhost|local|internal|lan)$/.test(host) &&
      !host.endsWith('.localhost') &&
      !host.endsWith('.local') &&
      !host.endsWith('.internal')
    );
  }, 'HTTPS image URL required');
const dimensions = z
  .object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict()
  .refine(
    ({ width, height }) =>
      width * height >= 921600 &&
      width * height <= 4624220 &&
      width / height >= 1 / 16 &&
      width / height <= 16,
    'Unsupported output dimensions'
  );
const size = z.union([
  z.enum([
    'square_hd',
    'square',
    'portrait_4_3',
    'portrait_16_9',
    'landscape_4_3',
    'landscape_16_9',
    'auto_1K',
    'auto_1.5K',
    'auto_2K',
  ]),
  dimensions,
]);
const common = {
  prompt: z.string().trim().min(1),
  image_size: size.optional(),
  num_images: z.number().int().min(1).max(4).default(1),
  output_format: z.enum(['png', 'jpeg']).default('png'),
  background: z.enum(['auto', 'opaque', 'transparent']).default('auto'),
  enable_safety_checker: z.literal(true).default(true),
  sync_mode: z.literal(false).optional(),
  watermark: z.boolean().optional(),
};
const transparentPng = (value: { background: string; output_format: string }) =>
  value.background !== 'transparent' || value.output_format === 'png';
export const seedream55GenerateInput = z
  .object(common)
  .strict()
  .refine(transparentPng, 'Transparent output requires PNG');
export const seedream55EditInput = z
  .object({ ...common, image_urls: z.array(imageUrl).min(1).max(10) })
  .strict()
  .refine(transparentPng, 'Transparent output requires PNG');
export const seedream55LayerizeInput = z
  .object({
    image_url: imageUrl,
    prompt: z.string().optional(),
    image_size: z
      .enum(['auto', 'auto_1K', 'auto_1.5K', 'auto_2K'])
      .default('auto'),
    max_images: z.union([z.literal(6), z.literal(15)]),
    enable_text_recognition: z.boolean().default(false),
    output_format: z.literal('png').default('png'),
    enable_safety_checker: z.literal(true).default(true),
    sync_mode: z.literal(false).optional(),
  })
  .strict();

export const seedream55Image = z
  .object({
    url: imageUrl,
    content_type: z.string().optional(),
    file_name: z.string().optional(),
    file_size: z.number().int().nonnegative().optional(),
    width: z
      .number()
      .int()
      .positive()
      .nullish()
      .transform((value) => value ?? undefined),
    height: z
      .number()
      .int()
      .positive()
      .nullish()
      .transform((value) => value ?? undefined),
  })
  .passthrough();
const coordinates = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);
// Preserve invalid coordinates for diagnosis; rendering must validate against the output base.
const bbox = z
  .object({ absolute: coordinates, normalized: coordinates })
  .passthrough();
export const seedream55Layer = z
  .object({
    image: seedream55Image,
    z_index: z.number().int().nonnegative(),
    bounding_box: bbox.nullish(),
    name: z.string().nullish(),
    description: z.string().nullish(),
    text_recognition: z
      .object({
        text: z.string(),
        lines: z.array(
          z
            .object({
              bounding_box: bbox,
              runs: z.array(
                z
                  .object({
                    text: z.string(),
                    style: z.record(z.string(), z.unknown()),
                  })
                  .passthrough()
              ),
            })
            .passthrough()
        ),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();
export const seedream55LayerizeOutput = z
  .object({
    images: z.array(seedream55Image).min(1).max(100),
    layers: z.array(seedream55Layer).min(1).max(100),
  })
  .passthrough()
  .superRefine((result, ctx) => {
    if (
      result.layers[0]?.z_index !== 0 ||
      result.images.length !== result.layers.length ||
      result.layers.some(
        (layer, index) =>
          layer.image.url !== result.images[index]?.url ||
          (index > 0 && layer.z_index <= result.layers[index - 1].z_index)
      )
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'Invalid base, image ordering or stacking order',
      });
    }
  });
export type Seedream55Layer = z.infer<typeof seedream55Layer>;

export function validateSeedream55Input(model: string, input: unknown) {
  if (model === SEEDREAM55_MODELS.generate)
    return seedream55GenerateInput.parse(input);
  if (model === SEEDREAM55_MODELS.edit) return seedream55EditInput.parse(input);
  if (model === SEEDREAM55_MODELS.layerize)
    return seedream55LayerizeInput.parse(input);
  return input;
}

/** Never infer dimensions from the uploaded source: fal may resize its base. */
export function layerPlacement(
  layer: Seedream55Layer,
  base: { width?: number | null; height?: number | null }
) {
  const { width, height } = base;
  if (!width || !height) return null;
  if (layer.z_index === 0) return { x: 0, y: 0, width, height };
  const box = layer.bounding_box?.absolute;
  if (!box) return null;
  const [left, top, right, bottom] = box;
  if (
    left < 0 ||
    top < 0 ||
    right <= left ||
    bottom <= top ||
    right > width ||
    bottom > height
  )
    return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}
