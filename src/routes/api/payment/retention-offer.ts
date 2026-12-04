import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import { readWelcomeOffer } from '@/modules/welcome-offers/service';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';
import {
  signRetentionOffer,
  verifyRetentionOffer,
} from '@/lib/retention-offer-signing';

async function POST({ request }: { request: Request }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) return respErr('Unauthorized', { status: 401 });
    const limited = await enforceMinIntervalRateLimit(request, {
      intervalMs: 1000,
      keyPrefix: `retention-offer:${session.user.id}`,
    });
    if (limited) return limited;
    if ((await readWelcomeOffer(session.user.id)).state !== 'expired')
      return respErr('The welcome offer window has not ended.', {
        status: 409,
      });
    const body = await request.json().catch(() => ({}));
    const now = Date.now();
    let token: string | undefined;
    if (body.previous_token !== undefined) {
      try {
        const previous = await verifyRetentionOffer(
          body.previous_token,
          session.user.id,
          envConfigs.auth_secret,
          now,
          true
        );
        if (previous.expiresAt > now) token = body.previous_token;
      } catch {
        return respErr('Invalid offer reference', { status: 400 });
      }
    }
    token ??= await signRetentionOffer(
      session.user.id,
      envConfigs.auth_secret,
      now
    );
    const offer = await verifyRetentionOffer(
      token,
      session.user.id,
      envConfigs.auth_secret,
      now,
      true
    );
    return respData(
      { ...offer, token },
      { headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' } }
    );
  } catch {
    return respErr('Offer is temporarily unavailable.', { status: 503 });
  }
}
export const Route = createFileRoute('/api/payment/retention-offer')({
  server: { handlers: { POST } },
});
