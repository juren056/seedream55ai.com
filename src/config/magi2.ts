/** Kie MAGI-2 contract checked 2026-12-03. Website credits, not Kie credits. */
export const MAGI2_VERSION = 'magi2-2026-12-03-v1';
export const MAGI2_CREDITS_PER_SECOND = 12;
export const MAGI2_RATIOS = [
  '21:9',
  '16:9',
  '4:3',
  '1:1',
  '3:4',
  '9:16',
] as const;
export function isMagi2Model(model?: string | null) {
  return model === 'magi-2/text-to-video' || model === 'magi-2/image-to-video';
}
export function validateMagi2(input: Record<string, unknown>) {
  if (input.model !== 'magi-2') throw new Error('Unsupported video model');
  if (input.operation !== 'generate' && input.operation !== 'edit')
    throw new Error('Choose text or image to video');
  const prompt = typeof input.prompt === 'string' ? input.prompt.trim() : '';
  if (!prompt || prompt.length > 15000)
    throw new Error('Describe your video in 1–15,000 characters');
  const duration = input.duration;
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < 4 ||
    duration > 30
  )
    throw new Error('Duration must be 4–30 whole seconds');
  if (typeof input.generateAudio !== 'boolean')
    throw new Error('Choose whether to generate sound');
  if (
    !MAGI2_RATIOS.includes(input.aspectRatio as (typeof MAGI2_RATIOS)[number])
  )
    throw new Error('Unsupported aspect ratio');
  const images = input.imageUrls ?? [];
  if (
    !Array.isArray(images) ||
    images.some(
      (url) =>
        typeof url !== 'string' ||
        url.length > 2048 ||
        !url.startsWith('https://')
    )
  )
    throw new Error('Invalid frame image');
  if (
    input.operation === 'generate'
      ? images.length !== 0
      : images.length < 1 || images.length > 2
  )
    throw new Error(
      'Image to video requires a first frame and an optional last frame'
    );
  return {
    model:
      input.operation === 'generate'
        ? 'magi-2/text-to-video'
        : 'magi-2/image-to-video',
    prompt,
    imageUrls: images as string[],
    credits: duration * MAGI2_CREDITS_PER_SECOND,
    options: {
      duration,
      resolution: '1080p',
      generate_audio: input.generateAudio,
      ...(input.operation === 'generate'
        ? { aspect_ratio: input.aspectRatio }
        : {
            first_frame_url: images[0],
            ...(images[1] ? { last_frame_url: images[1] } : {}),
          }),
    } as Record<string, unknown>,
  };
}
