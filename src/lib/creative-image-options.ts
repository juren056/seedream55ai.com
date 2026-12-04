import type { validateCreativeRequest } from '@/config/creative-studio';
import { seedreamProviderSpec } from '@/config/seedream-provider-catalog';
import { seedream55ProviderSize } from '@/config/seedream55-size';
import { requestsTransparentImage } from '@/lib/transparent-image';

/** Only validated server request values reach the provider payload. */
export function buildCreativeImageOptions(
  request: ReturnType<typeof validateCreativeRequest>
) {
  const options: Record<string, unknown> = {
    ...(request.size ? { [request.model.sizeParameter]: request.size } : {}),
    ...(request.quality ? { quality: request.quality } : {}),
    output_format: request.outputFormat,
    num_images: request.outputCount,
  };
  if (request.model.id === 'seedream-5.5')
    options.image_size = seedream55ProviderSize(
      request.size,
      request.resolution
    );
  else if (request.resolution) options.resolution = request.resolution;
  if (request.model.id === 'nano-banana-2.1') {
    options.limit_generations = true;
    options.safety_tolerance = '4';
  }
  const seedream = seedreamProviderSpec(request.model.id);
  if (seedream) {
    options.enable_safety_checker = true;
    if (!seedream.outputFormatParameter) delete options.output_format;
    // max_images defaults can expand sequential generation beyond the quote.
    if (seedream.maxImagesParameter) options.max_images = request.outputCount;
  }
  if (
    request.model.id === 'seedream-5.5' &&
    request.outputFormat === 'png' &&
    requestsTransparentImage(request.prompt)
  ) {
    options.background = 'transparent';
  }
  if (request.imageUrls.length) options.image_urls = request.imageUrls;
  return options;
}
