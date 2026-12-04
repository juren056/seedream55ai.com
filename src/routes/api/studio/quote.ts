import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import { priceCreativeRequest } from '@/modules/images/pricing';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import { issueGenerationQuote } from '@/lib/signed-generation-quote';

async function POST({ request }: { request: Request }) {
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 500,
    keyPrefix: 'creative-quote',
  });
  if (limited) return limited;
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return respErr('Sign in to review a generation quote');
    const body = await request.json();
    const {
      request: quote,
      version,
      inputMegapixels,
    } = await priceCreativeRequest({
      userId: session.user.id,
      maxImages: body.maxImages,
      recognizeText: body.recognizeText,
      model: typeof body.model === 'string' ? body.model : '',
      operation: typeof body.operation === 'string' ? body.operation : '',
      prompt: typeof body.prompt === 'string' ? body.prompt : '',
      maskUrl: typeof body.maskUrl === 'string' ? body.maskUrl : undefined,
      imageUrls: body.imageUrls,
      size: body.size,
      quality: body.quality,
      resolution: body.resolution,
      outputFormat: body.outputFormat,
      outputCount: body.outputCount,
    });
    return respData({
      ...(typeof body.clientIntentId === 'string'
        ? {
            quoteToken: await issueGenerationQuote({
              userId: session.user.id,
              intent: body.clientIntentId,
              input: body,
              credits: quote.credits,
              version,
              secret: envConfigs.auth_secret,
            }),
          }
        : {}),
      credits: quote.credits,
      version,
      model: quote.model.label,
      outputCount: quote.outputCount,
      inputCount: quote.imageUrls.length,
      size: quote.size,
      quality: quote.quality,
      inputMegapixels,
    });
  } catch (error) {
    return respErr(
      error instanceof Error ? error.message : 'Cannot quote this request'
    );
  }
}

export const Route = createFileRoute('/api/studio/quote')({
  server: { handlers: { POST } },
});
