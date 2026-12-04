import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  createSeedreamImagePackCheckout,
  getSeedreamImagePack,
  showSeedreamImagePack,
} from '@/modules/payment/service';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respData, respErr } from '@/lib/resp';

const privateResponse = { headers: { 'Cache-Control': 'private, no-store' } };

async function GET({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user)
    return respErr('Unauthorized', { ...privateResponse, status: 401 });
  const taskId = new URL(request.url).searchParams.get('taskId') ?? undefined;
  if (taskId !== undefined && (!taskId || taskId.length > 191))
    return respErr('Invalid task ID', { ...privateResponse, status: 400 });
  return respData(
    await getSeedreamImagePack(session.user.id, taskId),
    privateResponse
  );
}

async function POST({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user)
    return respErr('Unauthorized', { ...privateResponse, status: 401 });
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return respErr('Invalid origin', { ...privateResponse, status: 403 });
  const params = new URL(request.url).searchParams;
  const taskId = params.get('showForTask');
  if (taskId !== null) {
    if (!taskId || taskId.length > 191)
      return respErr('Invalid task ID', { ...privateResponse, status: 400 });
    return respData(
      await showSeedreamImagePack(session.user.id, taskId),
      privateResponse
    );
  }
  const limited = await enforceMinIntervalRateLimit(request, {
    intervalMs: 1500,
    keyPrefix: 'seedream-image-pack',
    extraKey: session.user.id,
    keyBy: 'extra',
  });
  if (limited) return limited;
  const locale = params.get('locale');
  const prefix =
    locale === 'zh' || locale === 'ja' || locale === 'es' ? `/${locale}` : '';
  try {
    const checkout = await createSeedreamImagePackCheckout({
      userId: session.user.id,
      email: session.user.email,
      returnPath: `${prefix}/settings/credits`,
    });
    return respData(
      { ...checkout, ...(await getSeedreamImagePack(session.user.id)) },
      privateResponse
    );
  } catch (error) {
    console.error(
      '[seedream-image-pack] checkout failed',
      error instanceof Error ? error.name : 'unknown'
    );
    return respErr('Checkout unavailable', { ...privateResponse, status: 503 });
  }
}

export const Route = createFileRoute('/api/payment/seedream-image-pack')({
  server: { handlers: { GET, POST } },
});
