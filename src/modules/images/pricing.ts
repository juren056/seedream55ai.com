import { getImageBucket, MEDIA_KEY_PATTERN } from '@/core/storage/r2-binding';
import {
  CREATIVE_PRICING_VERSION,
  parameterUnitCredits,
} from '@/config/creative-pricing';
import { validateCreativeRequest } from '@/config/creative-studio';
import { readImageDimensions } from '@/lib/image-dimensions';

async function referenceMegapixels(value: string) {
  const url = new URL(value);
  const own = url.origin === 'https://seedream55ai.com';
  let body: ReadableStream<Uint8Array> | null | undefined;
  if (own && url.pathname.startsWith('/api/storage/media/')) {
    const key = url.pathname.slice('/api/storage/media/'.length);
    if (!MEDIA_KEY_PATTERN.test(key))
      throw new Error('Invalid uploaded reference');
    body = (await getImageBucket()?.get(`uploads/${key}`))?.body;
  } else if (own && /^\/(?:images|imgs|evidence)\//.test(url.pathname)) {
    const assets = (
      globalThis as typeof globalThis & {
        __CF_ENV__?: {
          ASSETS?: { fetch(request: Request): Promise<Response> };
        };
      }
    ).__CF_ENV__?.ASSETS;
    const response = await assets?.fetch(new Request(url));
    if (response?.ok) body = response.body;
  } else if (
    url.protocol === 'https:' &&
    !url.username &&
    !url.password &&
    !url.port &&
    (url.hostname === 'fal.media' || url.hostname.endsWith('.fal.media'))
  ) {
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { Range: 'bytes=0-262143' },
    });
    if (response.ok) body = response.body;
  }
  if (!body)
    throw new Error(
      'Upload this reference to the website before requesting a FLUX quote.'
    );
  const { width, height } = await readImageDimensions(body);
  return Math.ceil((width * height) / 1024 ** 2);
}

/** No inference, moderation, task creation or credit mutation. */
export async function priceCreativeRequest(
  input: Parameters<typeof validateCreativeRequest>[0] & { maskUrl?: string }
) {
  const request = validateCreativeRequest(input);
  const measured: number[] = [];
  const references = [...request.imageUrls];
  if (input.maskUrl && !request.model.id.startsWith('gpt-image-2.5-')) {
    if (references.length >= request.model.maxReferences)
      throw new Error('No reference slot available for this mask');
    if (new URL(input.maskUrl).protocol !== 'https:')
      throw new Error('Mask must use HTTPS');
    references.push(input.maskUrl);
    request.credits =
      parameterUnitCredits(
        request.model.id,
        request.operation,
        request.model.credits[request.operation]!,
        request.resolution,
        {
          size: request.size,
          quality: request.quality,
          prompt: request.prompt,
          referenceCount: references.length,
        }
      ) * request.outputCount;
  }
  if (request.model.id === 'flux-2-pro') {
    // Sequential bounded header reads keep peak memory independent of upload size.
    for (const url of references) measured.push(await referenceMegapixels(url));
    request.credits =
      parameterUnitCredits(
        request.model.id,
        request.operation,
        5,
        request.resolution,
        {
          size: request.size,
          referenceCount: references.length,
          referenceMegapixels: measured,
        }
      ) * request.outputCount;
  }
  return {
    request,
    version: CREATIVE_PRICING_VERSION,
    inputMegapixels: measured,
  };
}

export function assertConfirmedQuote(
  credits: unknown,
  version: unknown,
  actual: number
) {
  if (credits !== actual || version !== CREATIVE_PRICING_VERSION)
    throw new Error(
      'The generation quote changed. Review and confirm the current credit cost.'
    );
}
