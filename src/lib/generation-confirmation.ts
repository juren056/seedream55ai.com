export type GenerationQuote = {
  credits: number;
  version: string;
  model: string;
  outputCount: number;
  inputCount: number;
  size: string;
  quality?: string;
  inputMegapixels: number[];
};

type Handler = (quote: GenerationQuote) => Promise<boolean>;
let handler: Handler | undefined;
export function registerGenerationConfirmation(next: Handler) {
  handler = next;
  return () => {
    if (handler === next) handler = undefined;
  };
}
export async function confirmGenerationQuote(quote: GenerationQuote) {
  if (!handler)
    throw new Error('The quote dialog is not ready. Please try again.');
  return handler(quote);
}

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
