/** Admin-only preferences. The public model catalog and tariffs never change. */
export const KIE_ROUTABLE_MODELS = [
  { id: 'seedream-5.5', label: 'Seedream 5.5' },
  { id: 'seedream-5-pro', label: 'Seedream 5.0 Pro' },
  { id: 'seedream-5-flash', label: 'Seedream 5.0 Flash' },
  { id: 'seedream-4', label: 'Seedream 4.0' },
  { id: 'seedream-3', label: 'Seedream 3.0' },
  { id: 'nano-banana-2.1', label: 'Nano Banana 2.1' },
  { id: 'nano-banana-2', label: 'Nano Banana 2' },
  { id: 'nano-banana-pro', label: 'Nano Banana Pro' },
] as const;

export function imageProviderSetting(id: string) {
  return `image_provider_${id.replace(/[^a-z0-9]/g, '_')}`;
}

export function validateImageProviderSettings(configs: Record<string, string>) {
  for (const { id } of KIE_ROUTABLE_MODELS) {
    const value = configs[imageProviderSetting(id)];
    if (
      value !== undefined &&
      value !== '' &&
      value !== 'fal' &&
      value !== 'kie'
    )
      throw new Error(`Invalid image provider for ${id}`);
  }
}
