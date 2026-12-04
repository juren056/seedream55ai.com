/** fal pricing read in the authenticated model playground on 2026-11-19.
 * Supplier USD is informational; site tariffs are integer credits, never USD.
 * max_images includes the base. No automatic/uncapped resolution is exposed.
 */
export const LAYERIZE_MODEL = 'bytedance/seedream/v5.5/layerize';
export const LAYERIZE_PRICING_VERSION = 'layerize-2026-11-19-v1';
export const LAYERIZE_SCENE = 'seedream55_layerize';
export const LAYERIZE_INPUT_CREDITS = 5;
export function layerizePricing(size: string, count: number) {
  if (!['auto_1K', 'auto_1.5K', 'auto_2K'].includes(size))
    throw new Error('Choose 1K, 1.5K or 2K');
  if (!Number.isInteger(count) || count < 1 || count > 15)
    throw new Error('Invalid layer image count');
  const unitCredits = size === 'auto_2K' ? 24 : 12;
  const supplierOutputMicros = size === 'auto_2K' ? 40500 : 30000;
  return {
    version: LAYERIZE_PRICING_VERSION,
    unitCredits,
    inputCredits: LAYERIZE_INPUT_CREDITS,
    credits: LAYERIZE_INPUT_CREDITS + count * unitCredits,
    supplierEstimateUsd: (12000 + count * supplierOutputMicros) / 1_000_000,
  };
}
