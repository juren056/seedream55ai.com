/**
 * Verified against fal's public model catalog and per-endpoint OpenAPI schemas
 * on 2026-10-26. Provider capabilities are not site tariffs or a live-test claim.
 * https://api.fal.ai/v1/models?q=seedream&limit=100
 */
const STANDARD_SIZES = [
  'square_hd',
  'square',
  'portrait_4_3',
  'portrait_16_9',
  'landscape_4_3',
  'landscape_16_9',
] as const;

export const SEEDREAM_PROVIDER_CATALOG = [
  {
    id: 'seedream-5.5',
    generationCredits: 12,
    editingCredits: 14,
    acceptanceId: 'M11',
    label: 'Seedream 5.5',
    base: 'bytedance/seedream/v5.5',
    maxReferences: 10,
    sizes: ['auto_1K', 'auto_1.5K', 'auto_2K', ...STANDARD_SIZES],
    outputFormatParameter: true,
    maxImagesParameter: false,
  },
  {
    id: 'seedream-5-pro',
    generationCredits: 12,
    editingCredits: 14,
    acceptanceId: 'M07',
    label: 'Seedream 5.0 Pro',
    base: 'bytedance/seedream/v5/pro',
    maxReferences: 10,
    sizes: ['auto_1K', 'auto_1.5K', 'auto_2K', ...STANDARD_SIZES],
    outputFormatParameter: true,
    maxImagesParameter: false,
    layerize: 'bytedance/seedream/v5/pro/layerize',
  },
  {
    id: 'seedream-5-flash',
    generationCredits: 4,
    editingCredits: 4,
    acceptanceId: 'M12',
    label: 'Seedream 5.0 Flash',
    base: 'bytedance/seedream/v5/flash',
    maxReferences: 10,
    sizes: ['auto_1K', 'auto_1.5K', 'auto_2K', ...STANDARD_SIZES],
    outputFormatParameter: true,
    maxImagesParameter: false,
    layerize: 'bytedance/seedream/v5/flash/layerize',
  },
  {
    id: 'seedream-5-lite',
    generationCredits: 5,
    editingCredits: 5,
    acceptanceId: 'M13',
    label: 'Seedream 5.0 Lite',
    base: 'bytedance/seedream/v5/lite',
    maxReferences: 10,
    sizes: ['auto_2K', 'auto_3K', 'auto_4K', ...STANDARD_SIZES],
    outputFormatParameter: true,
    maxImagesParameter: true,
  },
  {
    id: 'seedream-4.5',
    generationCredits: 6,
    editingCredits: 6,
    acceptanceId: 'M14',
    label: 'Seedream 4.5',
    base: 'fal-ai/bytedance/seedream/v4.5',
    maxReferences: 10,
    sizes: ['auto_2K', 'auto_4K', ...STANDARD_SIZES],
    outputFormatParameter: false,
    maxImagesParameter: true,
  },
  {
    id: 'seedream-4',
    generationCredits: 4,
    editingCredits: 4,
    acceptanceId: 'M15',
    label: 'Seedream 4.0',
    base: 'fal-ai/bytedance/seedream/v4',
    maxReferences: 10,
    sizes: [
      'square_hd',
      'auto',
      'auto_2K',
      'auto_4K',
      ...STANDARD_SIZES.filter((size) => size !== 'square_hd'),
    ],
    outputFormatParameter: false,
    maxImagesParameter: true,
  },
  {
    id: 'seedream-3',
    generationCredits: 4,
    editingCredits: null,
    acceptanceId: 'M16',
    label: 'Seedream 3.0',
    base: 'fal-ai/bytedance/seedream/v3',
    maxReferences: 0,
    sizes: STANDARD_SIZES,
    outputFormatParameter: false,
    maxImagesParameter: false,
  },
] as const;

export function seedreamProviderSpec(id: string) {
  return SEEDREAM_PROVIDER_CATALOG.find((model) => model.id === id);
}
