export const GPT26_VERSION = 'gpt26-raster-2026-12-03-v1';
export const GPT26_MODELS = [
  'gpt-image-2.6-flare',
  'gpt-image-2.6-sunburst',
] as const;
export function isGpt26Endpoint(model?: string | null) {
  return Boolean(
    model &&
    /^openai\/gpt-image-2\.6\/(flare|sunburst)\/(text-to-image|edit)$/.test(
      model
    )
  );
}
export function validateGpt26(input: Record<string, unknown>) {
  if (!GPT26_MODELS.includes(input.model as (typeof GPT26_MODELS)[number]))
    throw new Error('Unsupported model');
  if (!['generate', 'edit'].includes(String(input.operation)))
    throw new Error('Unsupported operation');
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  if (!prompt || prompt.length > 4000)
    throw new Error('Prompt must contain 1–4,000 characters');
  if (
    !['square_hd', 'landscape_4_3', 'portrait_4_3'].includes(String(input.size))
  )
    throw new Error('Unsupported size');
  const rates: Record<string, number> = { low: 8, medium: 12, high: 20 };
  if (typeof input.quality !== 'string' || !Object.hasOwn(rates, input.quality))
    throw new Error('Unsupported quality');
  if (input.outputFormat !== 'png' || input.outputCount !== 1)
    throw new Error('This workspace supports one PNG output');
  const images = input.imageUrls;
  if (
    !Array.isArray(images) ||
    images.some(
      (url) =>
        typeof url !== 'string' ||
        url.length > 2048 ||
        !url.startsWith('https://')
    )
  )
    throw new Error('Invalid references');
  if (
    input.operation === 'edit'
      ? images.length < 1 || images.length > 4
      : images.length !== 0
  )
    throw new Error('Edit requires 1–4 reference images');
  const variant = input.model === GPT26_MODELS[0] ? 'flare' : 'sunburst';
  return {
    model: `openai/gpt-image-2.6/${variant}/${input.operation === 'edit' ? 'edit' : 'text-to-image'}`,
    prompt,
    imageUrls: images as string[],
    credits: rates[input.quality] + images.length * 4,
    options: {
      image_size: input.size,
      quality: input.quality,
      reasoning_effort: 'low',
      output_format: 'png',
      num_images: 1,
      enable_safety_checker: true,
      ...(images.length ? { image_urls: images } : {}),
    } as Record<string, unknown>,
  };
}
