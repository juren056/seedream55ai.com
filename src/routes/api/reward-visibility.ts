import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import {
  currentCountryBlocksRewards,
  freeCreditsBlocked,
} from '@/core/credit-geo';
import { respData } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  const showRewards =
    !currentCountryBlocksRewards() &&
    (!session?.user || !(await freeCreditsBlocked(session.user.id)));
  const response = respData({ showRewards });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const Route = createFileRoute('/api/reward-visibility')({
  server: { handlers: { GET } },
});
