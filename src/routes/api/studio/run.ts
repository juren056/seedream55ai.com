import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import { runCreativeImage } from '@/modules/images/service';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import { seedreamWorkflowsV2Enabled } from '@/lib/seedream-workflow-flags';
import { verifyGenerationQuote } from '@/lib/signed-generation-quote';

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respErr('Invalid request origin', { status: 403 });
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 3000,
    keyPrefix: 'creative-studio-run',
  });
  if (limited) return limited;
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return respErr('Sign in to use Creative Studio');
    const body = (await request.json()) as Record<string, unknown>;
    if (
      seedreamWorkflowsV2Enabled &&
      (typeof body.clientIntentId !== 'string' ||
        typeof body.quoteToken !== 'string')
    )
      return respErr('A signed quote and client intent are required', {
        status: 400,
      });
    const intent =
      body.clientIntentId !== undefined || body.quoteToken !== undefined
        ? await verifyGenerationQuote({
            token: typeof body.quoteToken === 'string' ? body.quoteToken : '',
            intent:
              typeof body.clientIntentId === 'string'
                ? body.clientIntentId
                : '',
            userId: session.user.id,
            input: body,
            secret: envConfigs.auth_secret,
          })
        : undefined;
    return respData(
      await runCreativeImage({
        userId: session.user.id,
        maxImages: body.maxImages,
        recognizeText: body.recognizeText,
        intent,
        editBranchId:
          typeof body.editBranchId === 'string' ? body.editBranchId : undefined,
        confirmedCredits: intent?.credits ?? body.confirmedCredits,
        pricingVersion: intent?.version ?? body.pricingVersion,
        editParentId:
          typeof body.editParentId === 'string' ? body.editParentId : undefined,
        model: typeof body.model === 'string' ? body.model : '',
        operation: typeof body.operation === 'string' ? body.operation : '',
        prompt: typeof body.prompt === 'string' ? body.prompt : '',
        imageUrls: Array.isArray(body.imageUrls)
          ? body.imageUrls.filter(
              (value): value is string => typeof value === 'string'
            )
          : [],
        size: body.size,
        quality: typeof body.quality === 'string' ? body.quality : undefined,
        // Forward unknown values to validation; do not silently default an
        // invalid high-resolution request to a cheaper resolution.
        resolution: body.resolution,
        outputFormat:
          typeof body.outputFormat === 'string' ? body.outputFormat : undefined,
        outputCount: body.outputCount,
        maskUrl: typeof body.maskUrl === 'string' ? body.maskUrl : undefined,
        conversationParts: Array.isArray(body.conversationParts)
          ? (body.conversationParts as Array<Record<string, unknown>>)
          : undefined,
      })
    );
  } catch (error) {
    return respErr(
      error instanceof Error ? error.message : 'Creative request failed'
    );
  }
}

export const Route = createFileRoute('/api/studio/run')({
  server: { handlers: { POST } },
});
