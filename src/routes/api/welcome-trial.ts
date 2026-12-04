import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { envConfigs } from '@/config';
import { getAllConfigs } from '@/modules/config/service';
import {
  grantForNewUser,
  welcomeTrialNeedsChallenge,
} from '@/modules/credits/service';
import { respData, respErr } from '@/lib/resp';
import { verifyTurnstileToken } from '@/lib/turnstile';

const privateResponse = { headers: { 'Cache-Control': 'no-store' } };

async function GET({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  const configs = await getAllConfigs();
  const siteKey =
    configs.turnstile_enabled === 'true' && configs.turnstile_secret_key
      ? configs.turnstile_site_key
      : undefined;
  const enabled =
    configs.initial_credits_enabled === 'true' &&
    Number(configs.initial_credits_amount) > 0;
  const needsChallenge =
    enabled && (await welcomeTrialNeedsChallenge(session.user.id));
  return respData(
    { needsChallenge, ...(needsChallenge && siteKey ? { siteKey } : {}) },
    privateResponse
  );
}

async function POST({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user?.emailVerified)
    return respErr('Verify your email first.', { status: 403 });
  const configs = await getAllConfigs();
  if (
    request.headers.get('origin') !==
    new URL(configs.app_url || envConfigs.app_url).origin
  )
    return respErr('Invalid request origin.', { status: 403 });
  if (
    configs.turnstile_enabled !== 'true' ||
    !configs.turnstile_site_key ||
    !configs.turnstile_secret_key
  )
    return respErr('Trial verification is temporarily unavailable.', {
      status: 503,
    });
  if (!(await welcomeTrialNeedsChallenge(session.user.id)))
    return respData({ claimed: false }, privateResponse);
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token : '';
  if (
    !(await verifyTurnstileToken({
      token,
      secretKey: configs.turnstile_secret_key,
      remoteIp: request.headers.get('cf-connecting-ip') || undefined,
      expectedAction: 'welcome_trial',
      expectedHostname: new URL(configs.app_url || envConfigs.app_url).hostname,
    }))
  )
    return respErr('Complete a fresh verification challenge.', { status: 400 });
  const result = await grantForNewUser({
    userId: session.user.id,
    configs,
    verifiedChallenge: token,
  });
  return respData({ claimed: Boolean(result) }, privateResponse);
}

export const Route = createFileRoute('/api/welcome-trial')({
  server: { handlers: { GET, POST } },
});
