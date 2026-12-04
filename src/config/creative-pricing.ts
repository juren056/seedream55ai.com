/** Website tariffs, versioned independently of provider invoices. All amounts
 * are integer account credits. Token-priced models use published parameter
 * budgets, not an assertion about the provider's eventual token usage. */
export const CREATIVE_PRICING_VERSION = '2026-12-01-size-state-v3';

export const OUTPUT_PIXELS: Readonly<Record<string, number>> = {
  square: 512 * 512,
  square_hd: 1024 * 1024,
  landscape_4_3: 1024 * 768,
  landscape_16_9: 1024 * 576,
  portrait_4_3: 768 * 1024,
  portrait_16_9: 576 * 1024,
  auto_1K: 1024 * 1024,
  'auto_1.5K': 1536 * 1536,
  auto_2K: 2048 * 2048,
};

export type CreativePricingParameters = {
  size?: string;
  quality?: string;
  prompt?: string;
  referenceCount?: number;
  /** Rounded-up MP for each input; measured server-side for FLUX. */
  referenceMegapixels?: number[];
};

export function parameterUnitCredits(
  modelId: string,
  operation: string,
  base: number,
  resolution: string | undefined,
  params: CreativePricingParameters = {}
): number {
  const edit = operation !== 'generate';
  const refs = Math.max(edit ? 1 : 0, params.referenceCount ?? 0);
  if (modelId === 'seedream-5.5' || modelId === 'seedream-5-pro') {
    const large =
      modelId === 'seedream-5.5' && resolution
        ? resolution === '2K'
        : (OUTPUT_PIXELS[params.size ?? 'auto_1K'] ?? 2048 ** 2) > 1536 ** 2;
    return (large ? 24 : 12) + (edit ? 2 + Math.max(0, refs - 1) : 0);
  }
  // A 4,000-character prompt block and each reference consume a separately
  // priced input budget. No token count is claimed without provider usage.
  const textBlocks = Math.max(
    0,
    Math.ceil((params.prompt?.length ?? 0) / 4000) - 1
  );
  if (modelId === 'nano-banana-2.1') {
    return (
      ({ '1K': 12, '2K': 18, '4K': 32 }[resolution ?? '1K'] ?? base) +
      refs * 2 +
      textBlocks
    );
  }
  if (modelId === 'nano-banana-2-lite') return 6 + refs * 2 + textBlocks;
  if (modelId.startsWith('gpt-image-2.5-')) {
    // Covers quality-dependent output budgets, including auto at the maximum
    // tier. Larger known output presets scale with pixel area.
    const qualityRate: Record<string, number> = {
      low: 8,
      medium: 12,
      high: 20,
      xhigh: 32,
      max: 64,
      auto: 64,
    };
    const pixels = OUTPUT_PIXELS[params.size ?? 'square_hd'] ?? 2048 ** 2;
    return (
      Math.ceil(
        (qualityRate[params.quality ?? 'low'] ?? 64) *
          Math.max(1, pixels / 1024 ** 2)
      ) +
      refs * 4 +
      textBlocks * 3
    );
  }
  if (modelId === 'flux-2-pro') {
    const outputMP = Math.ceil(
      (OUTPUT_PIXELS[params.size ?? 'square_hd'] ?? 1024 ** 2) / 1024 ** 2
    );
    const inputMP =
      params.referenceMegapixels?.reduce((sum, mp) => sum + mp, 0) ?? refs * 4;
    // $0.03 first MP + $0.015 each extra/input MP, at 150 credits/USD.
    return Math.ceil(4.5 + Math.max(0, outputMP - 1 + inputMP) * 2.25);
  }
  return base;
}
