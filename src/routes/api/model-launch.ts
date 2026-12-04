import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import {
  launchAvailability,
  quoteLaunchModel,
  runLaunchModel,
} from '@/modules/images/model-launch';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import {
  issueGenerationQuote,
  verifyGenerationQuote,
} from '@/lib/signed-generation-quote';

async function GET() {
  try {
    return respData(await launchAvailability());
  } catch {
    return respErr('Availability temporarily unavailable');
  }
}
async function POST({ request }: { request: Request }) {
  if (
    request.headers.get('origin') &&
    request.headers.get('origin') !== new URL(request.url).origin
  )
    return respErr('Invalid origin', { status: 403 });
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 750,
    keyPrefix: 'model-launch',
  });
  if (limited) return limited;
  try {
    const user = (await getAuth().api.getSession({ headers: request.headers }))
      ?.user;
    if (!user) return respErr('Sign in to continue', { status: 401 });
    const body = await request.json();
    const quote = quoteLaunchModel(body);
    if (body.action === 'quote')
      return respData({
        credits: quote.credits,
        version: quote.version,
        quoteToken: await issueGenerationQuote({
          userId: user.id,
          intent: body.clientIntentId,
          input: body,
          credits: quote.credits,
          version: quote.version,
          secret: envConfigs.auth_secret,
        }),
      });
    if (body.action !== 'run') throw new Error('Invalid action');
    const intent = await verifyGenerationQuote({
      userId: user.id,
      intent: body.clientIntentId,
      input: body,
      token: body.quoteToken,
      secret: envConfigs.auth_secret,
    });
    return respData(await runLaunchModel(user.id, body, intent));
  } catch (error) {
    return respErr(error instanceof Error ? error.message : 'Request failed');
  }
}
export const Route = createFileRoute('/api/model-launch')({
  server: { handlers: { GET, POST } },
});
