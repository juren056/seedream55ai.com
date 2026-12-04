import {
  parameterUnitCredits,
  type CreativePricingParameters,
} from '@/config/creative-pricing';

import {
  SEEDREAM_PROVIDER_CATALOG,
  seedreamProviderSpec,
} from './seedream-provider-catalog';
import {
  normalizeSeedream55Size,
  SEEDREAM55_RATIOS,
  SEEDREAM55_RESOLUTIONS,
} from './seedream55-size';

export type CreativeProvider = 'fal' | 'openai' | 'gemini';
export type CreativeOperation =
  | 'layerize'
  | 'generate'
  | 'edit'
  | 'remove-background'
  | 'replace-background'
  | 'relight'
  | 'remove-object'
  | 'repaint'
  | 'outpaint'
  | 'upscale'
  | 'vectorize';

export type CreativeModelId =
  | 'nano-banana-2.1'
  | 'gpt-image-2.5-flare'
  | 'gpt-image-2.5-sunburst'
  | 'nano-banana-2'
  | 'nano-banana-2.5'
  | 'nano-banana-2-lite'
  | 'nano-banana-pro'
  | 'seedream-5-pro'
  | 'seedream-5-flash'
  | 'seedream-5-lite'
  | 'seedream-4.5'
  | 'seedream-4'
  | 'seedream-3'
  | 'seedream-5.5'
  | 'flux-2-pro';

export type CreativeModelDefinition = {
  acceptanceId:
    | 'M02'
    | 'M03'
    | 'M04'
    | 'M05'
    | 'M06'
    | 'M07'
    | 'M08'
    | 'M09'
    | 'M10'
    | 'M11'
    | 'M12'
    | 'M13'
    | 'M14'
    | 'M15'
    | 'M16';
  id: CreativeModelId;
  label: string;
  provider: CreativeProvider;
  credential: 'fal_api_key' | 'openai_api_key' | 'gemini_api_key';
  endpoints: Partial<Record<'generate' | 'edit', string>>;
  operations: readonly CreativeOperation[];
  maxPromptLength: number;
  maxReferences: number;
  sizes: readonly string[];
  qualities: readonly string[];
  resolutions?: readonly string[];
  resolutionCredits?: Readonly<Record<string, number>>;
  sizeParameter: 'image_size' | 'aspect_ratio';
  credits: Partial<Record<CreativeOperation, number>>;
  productionEnabled: boolean;
  commercialUse: 'approved' | 'pending';
};

const SEEDREAM_PRO_MODEL: CreativeModelDefinition = {
  acceptanceId: 'M07',
  id: 'seedream-5-pro',
  label: 'Seedream 5.0 Pro',
  provider: 'fal',
  credential: 'fal_api_key',
  endpoints: {
    generate: 'bytedance/seedream/v5/pro/text-to-image',
    edit: 'bytedance/seedream/v5/pro/edit',
  },
  operations: [
    'generate',
    'edit',
    'replace-background',
    'relight',
    'remove-object',
    'repaint',
    'outpaint',
  ],
  maxPromptLength: 10000,
  maxReferences: 10,
  sizes: seedreamProviderSpec('seedream-5-pro')!.sizes,
  qualities: [],
  sizeParameter: 'image_size',
  credits: {
    generate: 12,
    edit: 14,
    'replace-background': 14,
    relight: 14,
    'remove-object': 14,
    repaint: 14,
    outpaint: 14,
  },
  productionEnabled: true,
  commercialUse: 'approved',
};

/**
 * One authoritative registry for API validation, billing quotes and UI options.
 * Production eligibility requires explicit owner authorization and pricing;
 * runtime config remains a separate gate. This is not a paid live-test claim.
 */
export const CREATIVE_MODELS: readonly CreativeModelDefinition[] = [
  {
    ...SEEDREAM_PRO_MODEL,
    acceptanceId: 'M11',
    id: 'seedream-5.5',
    label: 'Seedream 5.5',
    endpoints: {
      generate: 'bytedance/seedream/v5.5/text-to-image',
      edit: 'bytedance/seedream/v5.5/edit',
    },
    sizes: [
      ...SEEDREAM55_RATIOS,
      ...seedreamProviderSpec('seedream-5.5')!.sizes,
    ],
    resolutions: SEEDREAM55_RESOLUTIONS,
    resolutionCredits: { '1K': 12, '1.5K': 12, '2K': 24 },
  },
  {
    acceptanceId: 'M10',
    id: 'nano-banana-2.1',
    label: 'Nano Banana 2.1',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'google/nano-banana-2.1',
      edit: 'google/nano-banana-2.1/edit',
    },
    operations: ['generate', 'edit'],
    maxPromptLength: 32000,
    maxReferences: 14,
    sizes: [
      'auto',
      '21:9',
      '16:9',
      '3:2',
      '4:3',
      '5:4',
      '1:1',
      '4:5',
      '3:4',
      '2:3',
      '9:16',
      '4:1',
      '1:4',
      '8:1',
      '1:8',
    ],
    qualities: [],
    resolutions: ['1K', '2K', '4K'],
    resolutionCredits: { '1K': 12, '2K': 18, '4K': 32 },
    sizeParameter: 'aspect_ratio',
    // Default 1K stays at 8 credits. Higher resolutions have explicit quotes;
    // Fal's measured 2K/4K costs are approximately 1.5x/3.4x the 1K cost.
    // https://fal.ai/nano-banana-2.1 (checked 2026-10-11)
    credits: { generate: 12, edit: 12 },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M02',
    id: 'gpt-image-2.5-flare',
    label: 'GPT Image 2.5 Flare',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'openai/gpt-image-2.5/flare/text-to-image',
      edit: 'openai/gpt-image-2.5/flare/edit',
    },
    operations: [
      'generate',
      'edit',
      'replace-background',
      'relight',
      'remove-object',
      'repaint',
      'outpaint',
    ],
    maxPromptLength: 32000,
    maxReferences: 16,
    sizes: [
      'square_hd',
      'landscape_4_3',
      'landscape_16_9',
      'portrait_4_3',
      'portrait_16_9',
      'auto',
    ],
    qualities: ['low', 'medium', 'high', 'xhigh', 'max', 'auto'],
    sizeParameter: 'image_size',
    credits: {
      generate: 8,
      edit: 8,
      'replace-background': 8,
      relight: 8,
      'remove-object': 8,
      repaint: 8,
      outpaint: 8,
    },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M03',
    id: 'gpt-image-2.5-sunburst',
    label: 'GPT Image 2.5 Sunburst',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'openai/gpt-image-2.5/sunburst/text-to-image',
      edit: 'openai/gpt-image-2.5/sunburst/edit',
    },
    operations: [
      'generate',
      'edit',
      'replace-background',
      'relight',
      'remove-object',
      'repaint',
      'outpaint',
    ],
    maxPromptLength: 32000,
    maxReferences: 16,
    sizes: [
      'square_hd',
      'landscape_4_3',
      'landscape_16_9',
      'portrait_4_3',
      'portrait_16_9',
      'auto',
    ],
    qualities: ['low', 'medium', 'high', 'xhigh', 'max', 'auto'],
    sizeParameter: 'image_size',
    credits: {
      generate: 8,
      edit: 8,
      'replace-background': 8,
      relight: 8,
      'remove-object': 8,
      repaint: 8,
      outpaint: 8,
    },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M04',
    id: 'nano-banana-2',
    label: 'Nano Banana 2',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'fal-ai/nano-banana-2',
      edit: 'fal-ai/nano-banana-2/edit',
    },
    operations: [
      'generate',
      'edit',
      'replace-background',
      'relight',
      'remove-object',
      'repaint',
      'outpaint',
    ],
    maxPromptLength: 32000,
    maxReferences: 14,
    sizes: ['auto', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'],
    qualities: [],
    sizeParameter: 'aspect_ratio',
    credits: {
      generate: 12,
      edit: 12,
      'replace-background': 12,
      relight: 12,
      'remove-object': 12,
      repaint: 12,
      outpaint: 12,
    },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M05',
    id: 'nano-banana-2-lite',
    label: 'Nano Banana 2 Lite',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'google/nano-banana-2-lite',
      edit: 'google/nano-banana-2-lite/edit',
    },
    operations: ['generate', 'edit'],
    maxPromptLength: 32000,
    maxReferences: 1,
    sizes: ['auto', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'],
    qualities: [],
    sizeParameter: 'aspect_ratio',
    credits: { generate: 6, edit: 6 },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M06',
    id: 'nano-banana-pro',
    label: 'Nano Banana Pro',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'fal-ai/nano-banana-pro',
      edit: 'fal-ai/nano-banana-pro/edit',
    },
    operations: [
      'generate',
      'edit',
      'replace-background',
      'relight',
      'remove-object',
      'repaint',
      'outpaint',
    ],
    maxPromptLength: 32000,
    maxReferences: 14,
    sizes: ['auto', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'],
    qualities: [],
    sizeParameter: 'aspect_ratio',
    credits: {
      generate: 24,
      edit: 24,
      'replace-background': 24,
      relight: 24,
      'remove-object': 24,
      repaint: 24,
      outpaint: 24,
    },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  SEEDREAM_PRO_MODEL,
  {
    acceptanceId: 'M08',
    id: 'flux-2-pro',
    label: 'FLUX.2 [pro] (fal/BFL)',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {
      generate: 'fal-ai/flux-2-pro',
      edit: 'fal-ai/flux-2-pro/edit',
    },
    operations: [
      'generate',
      'edit',
      'replace-background',
      'relight',
      'remove-object',
      'repaint',
      'outpaint',
    ],
    maxPromptLength: 10000,
    maxReferences: 9,
    sizes: [
      'square_hd',
      'landscape_4_3',
      'landscape_16_9',
      'portrait_4_3',
      'portrait_16_9',
    ],
    qualities: [],
    sizeParameter: 'image_size',
    credits: {
      generate: 5,
      edit: 7,
      'replace-background': 7,
      relight: 7,
      'remove-object': 7,
      repaint: 7,
      outpaint: 7,
    },
    productionEnabled: true,
    commercialUse: 'approved',
  },
  {
    acceptanceId: 'M09',
    id: 'nano-banana-2.5',
    label: 'Nano Banana 2.5',
    provider: 'fal',
    credential: 'fal_api_key',
    endpoints: {},
    operations: ['generate', 'edit'],
    maxPromptLength: 32000,
    maxReferences: 14,
    sizes: ['auto', '1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3'],
    qualities: [],
    sizeParameter: 'aspect_ratio',
    credits: {},
    productionEnabled: false,
    commercialUse: 'pending',
  },
  ...SEEDREAM_PROVIDER_CATALOG.filter(
    (model) => model.id !== 'seedream-5-pro' && model.id !== 'seedream-5.5'
  ).map(
    (model): CreativeModelDefinition => ({
      acceptanceId: model.acceptanceId,
      id: model.id,
      label: model.label,
      provider: 'fal',
      credential: 'fal_api_key',
      endpoints: {
        generate: `${model.base}/text-to-image`,
        ...(model.maxReferences ? { edit: `${model.base}/edit` } : {}),
      },
      operations: model.maxReferences
        ? [
            'generate',
            'edit',
            'replace-background',
            'relight',
            'remove-object',
            'repaint',
            'outpaint',
          ]
        : ['generate'],
      maxPromptLength: 10000,
      maxReferences: model.maxReferences,
      sizes: model.sizes,
      qualities: [],
      sizeParameter: 'image_size',
      // Owner-delegated tariffs, verified against fal per-image pricing.
      // The production config allowlist remains a separate availability gate.
      credits: {
        generate: model.generationCredits,
        ...(model.editingCredits !== null
          ? {
              edit: model.editingCredits,
              'replace-background': model.editingCredits,
              relight: model.editingCredits,
              'remove-object': model.editingCredits,
              repaint: model.editingCredits,
              outpaint: model.editingCredits,
            }
          : {}),
      },
      productionEnabled: true,
      commercialUse: 'approved',
    })
  ),
] as const;

/** Shared, owner-enabled image-model directory for every creation surface.
 * Runtime credentials/availability and operation compatibility are checked separately.
 */
export const SELECTABLE_CREATIVE_MODELS = CREATIVE_MODELS.filter(
  (model) => model.productionEnabled && model.commercialUse === 'approved'
).sort(
  (a, b) =>
    Number(!a.id.startsWith('seedream-')) -
    Number(!b.id.startsWith('seedream-'))
);

export const UTILITY_MODELS = {
  removeBackground: 'fal-ai/bria/background/remove',
  upscale: 'fal-ai/clarity-upscaler',
  vectorize: 'fal-ai/recraft/vectorize',
} as const;

export function findCreativeModel(id: string) {
  return CREATIVE_MODELS.find((model) => model.id === id);
}

export function requireProductionCreativeModel(id: string) {
  const model = findCreativeModel(id);
  if (!model) throw new Error('Unsupported creative model');
  if (model.commercialUse !== 'approved') {
    throw new Error(
      `${model.label} is coming soon. Commercial use has not been approved for this service.`
    );
  }
  if (!model.productionEnabled) {
    throw new Error(
      `${model.label} is coming soon. Its official API, parameters, and pricing must be verified before launch.`
    );
  }
  return model;
}

export function requireCreativeModel(id: string, operation: CreativeOperation) {
  const model = findCreativeModel(id);
  if (!model) throw new Error('Unsupported creative model');
  if (!model.operations.includes(operation as never)) {
    throw new Error(`${model.label} does not support ${operation}`);
  }
  return model;
}

// These Fal Nano Banana schemas support num_images for generation and edits.
// Seedream 5.5 text-to-image/edit schemas also accept num_images (1–6).
// Site limit: four outputs. Verified 2026-11-21 against both Fal OpenAPI schemas.
// https://fal.ai/models/google/nano-banana-2.1/api
// https://fal.ai/models/fal-ai/nano-banana-2/api
// https://fal.ai/models/fal-ai/nano-banana-pro/api
// https://fal.ai/models/google/nano-banana-2-lite/api
export function getCreativeOutputLimit(modelId: string): number {
  return [
    'seedream-5.5',
    'nano-banana-2.1',
    'nano-banana-2',
    'nano-banana-pro',
    'nano-banana-2-lite',
  ].includes(modelId)
    ? 4
    : 1;
}

export function getCreativeUnitCredits(
  model: CreativeModelDefinition,
  operation: CreativeOperation,
  resolution?: string,
  parameters: CreativePricingParameters = {}
) {
  if (model.resolutions?.length) {
    const selected =
      model.id === 'seedream-5.5'
        ? normalizeSeedream55Size(parameters.size, resolution).resolution
        : (resolution ?? model.resolutions[0]);
    if (!model.resolutions.includes(selected))
      throw new Error(`Unsupported resolution for ${model.label}`);
    const base = model.resolutionCredits?.[selected];
    return base === undefined
      ? undefined
      : parameterUnitCredits(model.id, operation, base, selected, {
          size: model.sizes[0],
          quality: model.qualities[0],
          ...parameters,
        });
  }
  if (resolution !== undefined)
    throw new Error(`${model.label} uses its default output resolution`);
  const base = model.credits[operation];
  return base === undefined
    ? undefined
    : parameterUnitCredits(model.id, operation, base, resolution, {
        size: model.sizes[0],
        quality: model.qualities[0],
        ...parameters,
      });
}

export function validateCreativeRequest(input: {
  model: string;
  operation: string;
  prompt?: string;
  imageUrls?: unknown;
  size?: unknown;
  quality?: unknown;
  resolution?: unknown;
  outputFormat?: unknown;
  outputCount?: unknown;
  maxImages?: unknown;
  recognizeText?: unknown;
}) {
  const operation = input.operation as CreativeOperation;
  const model = requireCreativeModel(input.model, operation);
  const outputCount = input.outputCount === undefined ? 1 : input.outputCount;
  const outputLimit = getCreativeOutputLimit(model.id);
  if (
    typeof outputCount !== 'number' ||
    !Number.isInteger(outputCount) ||
    outputCount < 1 ||
    outputCount > outputLimit
  ) {
    throw new Error(
      `Output count must be an integer between 1 and ${outputLimit}`
    );
  }
  const prompt = (input.prompt || '').trim();
  if (!prompt || prompt.length > model.maxPromptLength) {
    throw new Error(
      `Prompt must contain 1–${model.maxPromptLength} characters`
    );
  }
  const imageUrls = Array.isArray(input.imageUrls)
    ? input.imageUrls.map((value) => {
        if (typeof value !== 'string' || value.length > 2048) {
          throw new Error('Invalid reference image URL');
        }
        const url = new URL(value);
        if (url.protocol !== 'https:') {
          throw new Error('Reference images must use HTTPS');
        }
        return value;
      })
    : [];
  if (operation !== 'generate' && imageUrls.length === 0) {
    throw new Error(`${operation} requires a reference image`);
  }
  if (imageUrls.length > model.maxReferences) {
    throw new Error(
      `${model.label} accepts at most ${model.maxReferences} reference images`
    );
  }
  if (
    input.size !== undefined &&
    (typeof input.size !== 'string' || !model.sizes.includes(input.size))
  )
    throw new Error(`Unsupported image size for ${model.label}`);
  if (
    input.quality !== undefined &&
    input.quality !== '' &&
    (typeof input.quality !== 'string' ||
      !model.qualities.includes(input.quality))
  )
    throw new Error(`Unsupported quality for ${model.label}`);
  if (
    input.outputFormat !== undefined &&
    !['png', 'jpeg', 'webp'].includes(String(input.outputFormat))
  )
    throw new Error('Unsupported output format');
  const rawSize = typeof input.size === 'string' ? input.size : model.sizes[0];
  const nativeSize =
    model.id === 'seedream-5.5'
      ? normalizeSeedream55Size(
          rawSize,
          typeof input.resolution === 'string' ? input.resolution : undefined
        )
      : undefined;
  const size = nativeSize?.aspectRatio ?? rawSize;
  const quality =
    typeof input.quality === 'string' && input.quality
      ? input.quality
      : model.qualities[0];
  const outputFormat =
    input.outputFormat === undefined ? 'png' : String(input.outputFormat);
  const seedreamSpec = seedreamProviderSpec(model.id);
  if ((seedreamSpec || model.id === 'flux-2-pro') && outputFormat === 'webp') {
    throw new Error(`${model.label} does not support WebP output requests`);
  }
  if (
    seedreamSpec &&
    !seedreamSpec.outputFormatParameter &&
    outputFormat !== 'png'
  ) {
    throw new Error(`${model.label} uses its provider-default output format`);
  }
  const providerModel =
    operation === 'generate' ? model.endpoints.generate : model.endpoints.edit;
  if (!providerModel) {
    throw new Error(`${model.label} has no ${operation} endpoint`);
  }
  if (input.resolution !== undefined && typeof input.resolution !== 'string')
    throw new Error('Resolution must be a string');
  const resolution =
    nativeSize?.resolution ??
    (model.resolutions?.length
      ? ((input.resolution as string | undefined) ?? model.resolutions[0])
      : (input.resolution as string | undefined));
  const credits = getCreativeUnitCredits(model, operation, resolution, {
    size,
    quality,
    prompt,
    referenceCount: imageUrls.length,
  });
  if (!credits) {
    throw new Error(`No billing rule exists for ${model.label} ${operation}`);
  }
  return {
    model,
    operation,
    prompt,
    imageUrls,
    size,
    quality,
    resolution,
    outputFormat,
    providerModel,
    outputCount,
    credits: credits * outputCount,
  };
}
