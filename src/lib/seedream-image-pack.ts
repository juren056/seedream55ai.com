import {
  normalizeSeedream55Size,
  SEEDREAM55_RATIOS,
  SEEDREAM55_RESOLUTIONS,
  seedream55SizeFromProvider,
} from '@/config/seedream55-size';

export const SEEDREAM_IMAGE_PACK = {
  id: 'seedream-55-first-image-pack',
  scene: 'seedream_55_image_pack',
  name: 'Seedream 5.5 · 10 images',
  priceInCents: 99,
  images: 10,
  purchaseLimit: 3,
  creditsPerImage: 12,
  model: 'seedream-5.5',
  endpoint: 'bytedance/seedream/v5.5/text-to-image',
} as const;

export type SeedreamImagePackStatus = {
  eligible: boolean;
  available: boolean;
  remainingPurchases: number;
  checkoutPending: boolean;
  imagesRemaining: number;
  autoOffer?: 'first' | 'low_balance';
};

export const SEEDREAM_IMAGE_PACK_LOW_BALANCE = 1;

export function isSeedreamImagePackEnabled(configs: Record<string, string>) {
  return (
    configs.seedream_image_pack_enabled !== 'false' &&
    configs.creative_paid_models_enabled === 'true' &&
    (configs.creative_enabled_model_ids || '')
      .split(',')
      .some((value) => value.trim() === SEEDREAM_IMAGE_PACK.model) &&
    Boolean(configs.fal_api_key)
  );
}

const imagePackSizes: ReadonlySet<string> = new Set([
  'auto_1K',
  'auto_1.5K',
  'square_hd',
  'portrait_4_3',
  'portrait_16_9',
  'landscape_4_3',
  'landscape_16_9',
]);

export function supportsSeedreamImagePack(
  model: string,
  operation: string,
  size?: unknown,
  referenceCount = 0,
  resolution?: string
) {
  if (
    model !== SEEDREAM_IMAGE_PACK.model ||
    operation !== 'generate' ||
    referenceCount !== 0
  )
    return false;
  if (
    resolution !== undefined &&
    !(SEEDREAM55_RESOLUTIONS as readonly string[]).includes(resolution)
  )
    return false;
  const selected =
    typeof size === 'string' &&
    (SEEDREAM55_RATIOS as readonly string[]).includes(size)
      ? normalizeSeedream55Size(size, resolution)
      : typeof size === 'object'
        ? seedream55SizeFromProvider(size)
        : undefined;
  const eligibleSize = selected
    ? selected.resolution !== '2K'
    : typeof size === 'string' &&
      imagePackSizes.has(size) &&
      resolution !== '2K';
  return (
    model === SEEDREAM_IMAGE_PACK.model &&
    operation === 'generate' &&
    referenceCount === 0 &&
    eligibleSize
  );
}

/** Use a single balance for a batch. Dedicated image credits take priority. */
export function seedreamPackSpendableBalance(
  normalCredits: number,
  packImages: number,
  cost: number
) {
  const packCredits = packImages * SEEDREAM_IMAGE_PACK.creditsPerImage;
  return packCredits >= cost
    ? packCredits
    : Math.max(normalCredits, packCredits);
}
