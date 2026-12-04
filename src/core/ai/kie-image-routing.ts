import { imageProviderSetting } from '@/config/image-provider-routing';
import { seedream55SizeFromProvider } from '@/config/seedream55-size';

import schemas from './kie-image-schemas.json';
import type { AIGenerateParams } from './types';

const endpoints: Record<
  string,
  { id: string; generate: string; edit?: string }
> = {
  'bytedance/seedream/v5.5': {
    id: 'seedream-5.5',
    generate: 'seedream/5-5-text-to-image',
    edit: 'seedream/5-5-image-to-image',
  },
  'bytedance/seedream/v5/pro': {
    id: 'seedream-5-pro',
    generate: 'seedream/5-pro-text-to-image',
    edit: 'seedream/5-pro-image-to-image',
  },
  'bytedance/seedream/v5/flash': {
    id: 'seedream-5-flash',
    generate: 'seedream/5-flash-text-to-image',
    edit: 'seedream/5-flash-image-to-image',
  },
  'fal-ai/bytedance/seedream/v4': {
    id: 'seedream-4',
    generate: 'bytedance/seedream-v4-text-to-image',
    edit: 'bytedance/seedream-v4-edit',
  },
  'fal-ai/bytedance/seedream/v3': {
    id: 'seedream-3',
    generate: 'bytedance/seedream',
  },
  'google/nano-banana-2.1': {
    id: 'nano-banana-2.1',
    generate: 'nano-banana-2-1',
    edit: 'nano-banana-2-1',
  },
  'fal-ai/nano-banana-2': {
    id: 'nano-banana-2',
    generate: 'nano-banana-2',
    edit: 'nano-banana-2',
  },
  'fal-ai/nano-banana-pro': {
    id: 'nano-banana-pro',
    generate: 'nano-banana-pro',
    edit: 'nano-banana-pro',
  },
};

export function kieEndpoint(model = '') {
  for (const [base, value] of Object.entries(endpoints)) {
    if (model === base || model === `${base}/text-to-image`)
      return { ...value, model: value.generate };
    if (model === `${base}/edit` && value.edit)
      return { ...value, model: value.edit };
  }
  return undefined;
}

type Field = {
  type: string;
  enum?: unknown[];
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
};
type Schema = { required: string[]; fields: Record<string, Field> };

/** Return null BEFORE submission when the existing request cannot be preserved.
 * No truncation, resizing, output-count changes, or retry through a second vendor.
 * Schemas captured from docs.kie.ai on 2026-12-02.
 */
export function buildKieImageRequest(params: AIGenerateParams) {
  const endpoint = kieEndpoint(params.model);
  if (!endpoint || params.mediaType !== 'image') return null;
  const o: Record<string, unknown> = params.options || {};
  if ((o.num_images ?? 1) !== 1 || (o.max_images ?? 1) !== 1) return null;
  const allowed = new Set([
    'num_images',
    'max_images',
    'image_size',
    'aspect_ratio',
    'resolution',
    'output_format',
    'image_urls',
    'enable_safety_checker',
    'background',
    'limit_generations',
    'safety_tolerance',
    'seed',
  ]);
  if (Object.keys(o).some((key) => o[key] !== undefined && !allowed.has(key)))
    return null;
  const schema = (schemas as unknown as Record<string, Schema>)[endpoint.model];
  if (!schema) return null;
  const input: Record<string, unknown> = { prompt: params.prompt };
  const refs = o.image_urls;
  if (
    refs !== undefined &&
    (!Array.isArray(refs) ||
      refs.some((url) => typeof url !== 'string' || !/^https:\/\//.test(url)))
  )
    return null;
  if (Array.isArray(refs) && refs.length)
    input[schema.fields.image_input ? 'image_input' : 'image_urls'] = refs;
  if (endpoint.id.startsWith('nano-banana')) {
    input.aspect_ratio = o.aspect_ratio || 'auto';
    input.resolution = o.resolution || '1K';
    if (
      o.image_size !== undefined ||
      o.background !== undefined ||
      o.seed !== undefined
    )
      return null;
    // Site moderation remains in force; never send a safety-disable option.
    if (o.limit_generations !== undefined && o.limit_generations !== true)
      return null;
    if (o.safety_tolerance !== undefined && o.safety_tolerance !== '4')
      return null;
  } else if (endpoint.id === 'seedream-4' || endpoint.id === 'seedream-3') {
    if (
      typeof o.image_size !== 'string' ||
      o.resolution !== undefined ||
      o.aspect_ratio !== undefined ||
      o.background !== undefined
    )
      return null;
    input.image_size = o.image_size;
    if (endpoint.id === 'seedream-4') {
      input.image_resolution = '1K';
      input.max_images = 1;
    }
    if (o.seed !== undefined) input.seed = o.seed;
  } else {
    const size = seedream55SizeFromProvider(o.image_size);
    if (!size || o.seed !== undefined || o.resolution !== undefined)
      return null;
    input.aspect_ratio = size.aspectRatio;
    if (endpoint.id === 'seedream-5-pro') {
      if (size.resolution === '1.5K') return null;
      input.quality = size.resolution === '2K' ? 'high' : 'basic';
    } else input.size = size.resolution;
    if (o.background !== undefined) input.background = o.background;
  }
  if (o.output_format !== undefined) {
    input.output_format =
      o.output_format === 'jpeg' &&
      schema.fields.output_format?.enum?.includes('jpg')
        ? 'jpg'
        : o.output_format;
  }
  if (schema.fields.nsfw_checker) input.nsfw_checker = true;
  for (const key of schema.required) if (input[key] === undefined) return null;
  for (const [key, value] of Object.entries(input)) {
    const field = schema.fields[key];
    if (!field || (field.enum && !field.enum.includes(value))) return null;
    if (
      typeof value === 'string' &&
      (value.length < (field.minLength ?? 0) ||
        value.length > (field.maxLength ?? Infinity))
    )
      return null;
    if (
      Array.isArray(value) &&
      (value.length < (field.minItems ?? 0) ||
        value.length > (field.maxItems ?? Infinity))
    )
      return null;
  }
  return { model: endpoint.model, input };
}

export function selectedImageProvider(
  configs: Record<string, string>,
  original: string,
  params: AIGenerateParams
) {
  const endpoint = kieEndpoint(params.model);
  return original === 'fal' &&
    endpoint &&
    configs[imageProviderSetting(endpoint.id)] === 'kie' &&
    buildKieImageRequest(params)
    ? 'kie'
    : original;
}
