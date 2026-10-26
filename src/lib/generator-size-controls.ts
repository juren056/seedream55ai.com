import type { CreativeModelDefinition } from '@/config/creative-studio';

const RATIOS: Record<string, string> = {
  square_hd: '1:1',
  square: '1:1',
  portrait_4_3: '3:4',
  portrait_16_9: '9:16',
  landscape_4_3: '4:3',
  landscape_16_9: '16:9',
};
export function displaySizeRatio(size: string) {
  return RATIOS[size] || size;
}
export function isAutomaticSize(size: string) {
  return /^auto(?:_\d+(?:\.\d+)?K)?$/.test(size);
}
/** UI groups preserve the provider's mutually exclusive image_size presets. */
export function generatorSizeControls(
  model: CreativeModelDefinition,
  selected: string
) {
  const automatic = model.sizes.filter(isAutomaticSize);
  const shape = isAutomaticSize(selected) ? 'auto' : displaySizeRatio(selected);
  const shapes = [
    ...new Set(
      model.sizes.map((size) =>
        isAutomaticSize(size) ? 'auto' : displaySizeRatio(size)
      )
    ),
  ];
  const sizeChoices =
    shape === 'auto'
      ? automatic
      : model.sizes.filter(
          (size) => !isAutomaticSize(size) && displaySizeRatio(size) === shape
        );
  return { shape, shapes, automatic, sizeChoices };
}
export function selectGeneratorShape(
  model: CreativeModelDefinition,
  shape: string,
  current: string
) {
  if (
    (isAutomaticSize(current) ? 'auto' : displaySizeRatio(current)) === shape &&
    model.sizes.includes(current)
  )
    return current;
  return (
    model.sizes.find((size) =>
      shape === 'auto'
        ? isAutomaticSize(size)
        : !isAutomaticSize(size) && displaySizeRatio(size) === shape
    ) || model.sizes[0]
  );
}
