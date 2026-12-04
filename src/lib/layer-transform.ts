import { z } from 'zod';

export const layerTransformSchema = z
  .object({
    x: z.number().finite().min(-100).max(100).default(0),
    y: z.number().finite().min(-100).max(100).default(0),
    scale: z.number().finite().min(0.1).max(3).default(1),
    rotation: z.number().finite().min(-180).max(180).default(0),
    opacity: z.number().finite().min(0).max(1).default(1),
    locked: z.boolean().default(false),
    group: z.string().max(32).default(''),
  })
  .strict();
export type LayerTransform = z.infer<typeof layerTransformSchema>;
export const defaultLayerTransform = (): LayerTransform =>
  layerTransformSchema.parse({});
export function orderedLayerIds(count: number, order: string[]) {
  const ids = Array.from({ length: count }, (_, i) => String(i));
  return [...new Set([...order.filter((id) => ids.includes(id)), ...ids])];
}
/** Translation is in base-canvas percent; the shared pivot keeps grouped layers aligned. */
export function layerMatrix(t: LayerTransform, width: number, height: number) {
  const angle = (t.rotation * Math.PI) / 180;
  const a = Math.cos(angle) * t.scale,
    b = Math.sin(angle) * t.scale;
  return [
    a,
    b,
    -b,
    a,
    width / 2 + (t.x * width) / 100 - (a * width) / 2 + (b * height) / 2,
    height / 2 + (t.y * height) / 100 - (b * width) / 2 - (a * height) / 2,
  ] as const;
}
export function updateLayerTransform(
  transforms: Record<string, LayerTransform>,
  id: string,
  patch: Partial<LayerTransform>
) {
  const current = transforms[id] || defaultLayerTransform();
  if (current.locked && Object.keys(patch).some((key) => key !== 'locked'))
    return transforms;
  const next = { ...transforms };
  const groupEdit =
    current.group && !('group' in patch) && !('locked' in patch);
  const targets = groupEdit
    ? Object.keys(transforms).filter(
        (key) => transforms[key].group === current.group
      )
    : [id];
  // A locked group member blocks the group operation, preventing partial transforms.
  if (groupEdit && targets.some((key) => transforms[key].locked))
    return transforms;
  for (const key of targets)
    next[key] = layerTransformSchema.parse({
      ...(transforms[key] || defaultLayerTransform()),
      ...patch,
    });
  return next;
}
