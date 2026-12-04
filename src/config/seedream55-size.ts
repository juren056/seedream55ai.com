/** One size contract for UI drafts, server quotes and Fal input.
 * Fal v5.5 supports custom dimensions: 921600–4624220 pixels, ratio 1/16–16.
 * https://fal.ai/models/bytedance/seedream/v5.5/text-to-image/api
 */
export const SEEDREAM55_RATIOS = [
  'auto',
  '1:1',
  '3:4',
  '4:3',
  '9:16',
  '16:9',
] as const;
export const SEEDREAM55_RESOLUTIONS = ['1K', '1.5K', '2K'] as const;
export type Seedream55Resolution = (typeof SEEDREAM55_RESOLUTIONS)[number];
const legacyRatios: Readonly<Record<string, string>> = {
  square: '1:1',
  square_hd: '1:1',
  portrait_4_3: '3:4',
  landscape_4_3: '4:3',
  portrait_16_9: '9:16',
  landscape_16_9: '16:9',
  auto_1K: 'auto',
  'auto_1.5K': 'auto',
  auto_2K: 'auto',
};
export function normalizeSeedream55Size(size = 'auto', resolution?: string) {
  const aspectRatio = legacyRatios[size] ?? size;
  if (!(SEEDREAM55_RATIOS as readonly string[]).includes(aspectRatio))
    throw new Error('Unsupported image size for Seedream 5.5');
  const selected =
    resolution ??
    (size === 'auto_2K' ? '2K' : size === 'auto_1.5K' ? '1.5K' : '1K');
  if (!(SEEDREAM55_RESOLUTIONS as readonly string[]).includes(selected))
    throw new Error('Unsupported resolution for Seedream 5.5');
  return { aspectRatio, resolution: selected as Seedream55Resolution };
}
export function seedream55ProviderSize(size: string, resolution?: string) {
  const selected = normalizeSeedream55Size(size, resolution);
  if (selected.aspectRatio === 'auto') return `auto_${selected.resolution}`;
  const [x, y] = selected.aspectRatio.split(':').map(Number);
  const edge = { '1K': 1024, '1.5K': 1536, '2K': 2048 }[selected.resolution];
  const scale = Math.round(Math.sqrt(edge ** 2 / (x * y)) / 8) * 8;
  return { width: x * scale, height: y * scale };
}
/** Recover our exact custom presets from a persisted task without guessing output quality. */
export function seedream55SizeFromProvider(size: unknown) {
  if (typeof size === 'string') {
    try {
      return normalizeSeedream55Size(size);
    } catch {
      return undefined;
    }
  }
  if (!size || typeof size !== 'object') return undefined;
  const candidate = size as { width?: unknown; height?: unknown };
  for (const aspectRatio of SEEDREAM55_RATIOS.filter((r) => r !== 'auto')) {
    for (const resolution of SEEDREAM55_RESOLUTIONS) {
      const expected = seedream55ProviderSize(aspectRatio, resolution);
      if (
        typeof expected !== 'string' &&
        candidate.width === expected.width &&
        candidate.height === expected.height
      )
        return { aspectRatio, resolution };
    }
  }
  return undefined;
}
/** Community artwork is adapted to the closest supported shape, not forced square. */
export function closestExampleRatio(width: number, height: number) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  )
    return 'auto';
  const ratio = width / height;
  const candidates = SEEDREAM55_RATIOS.filter((r) => {
    if (r === 'auto') return false;
    const [x, y] = r.split(':').map(Number);
    return width === height ? x === y : width > height ? x > y : x < y;
  });
  return candidates.reduce((best, r) => {
    const [x, y] = r.split(':').map(Number),
      [bx, by] = best.split(':').map(Number);
    return Math.abs(Math.log(ratio / (x / y))) <
      Math.abs(Math.log(ratio / (bx / by)))
      ? r
      : best;
  });
}
