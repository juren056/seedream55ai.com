import { freeImageSchedule } from '@/core/ai/free-image-schedule';
import {
  creativeAssetId,
  readCreativeAsset,
} from '@/core/storage/creative-assets';
import { getImageBucket, MEDIA_KEY_PATTERN } from '@/core/storage/r2-binding';
import {
  CREATIVE_PRICING_VERSION,
  parameterUnitCredits,
} from '@/config/creative-pricing';
import {
  findCreativeModel,
  validateCreativeRequest,
} from '@/config/creative-studio';
import { readImageDimensions } from '@/lib/image-dimensions';
import { LAYERIZE_MODEL, layerizePricing } from '@/lib/layerize-pricing';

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
  input: Parameters<typeof validateCreativeRequest>[0] & {
    maskUrl?: string;
    userId?: string;
  }
) {
  if (
    input.userId &&
    Number(input.outputCount || 1) > 1 &&
    (await freeImageSchedule(input.userId)).maxOutputs === 1
  )
    throw new Error('Only one image can be generated at a time.');
  if (input.operation === 'layerize') {
    if (input.model !== 'seedream-5.5' || !input.userId)
      throw new Error('Sign in to separate layers');
    if (input.maxImages !== 6 && input.maxImages !== 15)
      throw new Error('Choose at most 6 or 15 images, including the base');
    if (typeof input.recognizeText !== 'boolean')
      throw new Error('Invalid OCR option');
    if (
      input.outputCount !== 1 ||
      input.outputFormat !== 'png' ||
      input.maskUrl ||
      input.resolution
    )
      throw new Error('Layer separation requires one PNG task');
    if (input.quality) throw new Error('Unsupported layer quality');
    const prompt = (input.prompt ?? '').trim();
    if (prompt.length > 4000)
      throw new Error('Layer instructions must be at most 4000 characters');
    if (
      !Array.isArray(input.imageUrls) ||
      input.imageUrls.length !== 1 ||
      typeof input.imageUrls[0] !== 'string'
    )
      throw new Error('Upload exactly one source image');
    const id = creativeAssetId(input.imageUrls[0]);
    const image = id && (await readCreativeAsset(id, input.userId, 'HEAD'));
    if (!image) throw new Error('Upload an image owned by this account');
    const width = Number(image.headers.get('X-Image-Width'));
    const height = Number(image.headers.get('X-Image-Height'));
    const bytes = Number(image.headers.get('Content-Length'));
    if (
      !width ||
      !height ||
      bytes <= 0 ||
      bytes > 30 * 1024 ** 2 ||
      width * height < 512 ** 2 ||
      width * height > 6000 ** 2 ||
      width / height < 1 / 16 ||
      width / height > 16
    )
      throw new Error(
        'Source image dimensions or file size are outside layer limits'
      );
    const size = String(input.size ?? 'auto_1.5K');
    const quote = layerizePricing(size, input.maxImages);
    return {
      version: quote.version,
      inputMegapixels: [(width * height) / 1024 ** 2],
      request: {
        model: findCreativeModel('seedream-5.5')!,
        operation: 'layerize' as const,
        providerModel: LAYERIZE_MODEL,
        prompt,
        imageUrls: [input.imageUrls[0]],
        size,
        quality: '',
        resolution: undefined,
        outputFormat: 'png',
        outputCount: 1,
        credits: quote.credits,
      },
    };
  }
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
