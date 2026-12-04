// Stable for this identity; changes only when the brand artwork changes.
export const BRAND_ASSET_VERSION = 'seedream-leaf-1';

export function brandAssetUrl(path: string) {
  return `${path}?v=${BRAND_ASSET_VERSION}`;
}

// Optimized rendition of the same approved artwork; retain the original asset.
export const DEFAULT_APP_LOGO = brandAssetUrl('/brand/seedream55-mark.webp');

// Product identity is separate from the provider registry and its readiness.
export const TARGET_IMAGE_MODEL_ID = 'seedream-5.5' as const;
export const TARGET_IMAGE_MODEL_NAME = 'Seedream 5.5';
