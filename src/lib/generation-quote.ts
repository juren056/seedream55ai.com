export type GenerationQuote = {
  quoteToken?: string;
  credits: number;
  version: string;
  model: string;
  outputCount: number;
  inputCount: number;
  size: string;
  quality?: string;
  inputMegapixels: number[];
};

/** Normalize legacy public tools for the same authoritative pricing engine. */
export function pricingInput(url: string, body: Record<string, unknown>) {
  if (url === '/api/studio/run') return body;
  const options = (body.options ?? {}) as Record<string, unknown>;
  return {
    model: 'flux-2-pro',
    operation: url === '/api/images/edit' ? 'edit' : 'generate',
    prompt: body.prompt,
    size:
      typeof options.image_size === 'string' ? options.image_size : 'square_hd',
    imageUrls: url === '/api/images/edit' ? body.image_urls : [],
  };
}
