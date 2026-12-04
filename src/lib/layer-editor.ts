import { layerPlacement, type Seedream55Layer } from './seedream55-contract';

/** Bounded character wrapping also handles CJK and explicit line breaks. */
export function wrapOcrText(
  text: string,
  width: number,
  measure: (value: string) => number
) {
  if (!Number.isFinite(width) || width <= 0 || text.length > 2000)
    throw new Error('Invalid text layout');
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const character of Array.from(paragraph)) {
      if (current && measure(current + character) > width) {
        lines.push(current);
        current = '';
      }
      current += character;
    }
    lines.push(current);
  }
  return lines;
}

export function editableOcrLines(
  layer: Seedream55Layer,
  base: { width?: number; height?: number }
) {
  return (layer.text_recognition?.lines || []).map((line) => {
    const box = layerPlacement(
      { ...layer, z_index: 1, bounding_box: line.bounding_box },
      base
    );
    const style = line.runs[0]?.style || {};
    return {
      text: line.runs.map((run) => run.text).join(''),
      box,
      fontFamily: 'sans-serif', // Never load arbitrary provider-supplied fonts/URLs.
      fontSize: box ? Math.max(8, Math.round(box.height * 0.8)) : 16,
      color:
        typeof style.foreground_color === 'string' &&
        /^#[0-9a-f]{6}$/i.test(style.foreground_color)
          ? style.foreground_color
          : '#111111',
      bold: style.bold === true,
      italic: style.italic === true,
      originalRuns: line.runs,
    };
  });
}

export function validateLayerInput(
  bytes: number,
  width: number,
  height: number,
  mime: string
) {
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(mime) ||
    !Number.isSafeInteger(bytes) ||
    bytes <= 0 ||
    bytes > 30 * 1024 * 1024 ||
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width * height < 512 ** 2 ||
    width * height > 6000 ** 2 ||
    width / height < 1 / 16 ||
    width / height > 16
  )
    throw new Error('Unsupported layer input');
}

/** No cost defaults: public submission remains closed until a tariff is approved. */
export function assertLayerizeReleaseReady(config: {
  enabled: boolean;
  verified: boolean;
  maxChargeCredits?: number;
  providerCostCapUsd?: number;
}) {
  if (
    !config.enabled ||
    !config.verified ||
    !Number.isFinite(config.maxChargeCredits) ||
    config.maxChargeCredits! <= 0 ||
    !Number.isFinite(config.providerCostCapUsd) ||
    config.providerCostCapUsd! <= 0
  )
    throw new Error(
      'Layerize is awaiting verified billing and release approval'
    );
}
