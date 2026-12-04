import { createFileRoute } from '@tanstack/react-router';

import { listPurchaseActivity } from '@/modules/purchase-activity/service';
import { respData } from '@/lib/resp';

async function GET() {
  try {
    return respData(await listPurchaseActivity(), {
      headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60' },
    });
  } catch {
    // Optional social proof must never break the page or expose payment errors.
    return respData([], { headers: { 'Cache-Control': 'no-store' } });
  }
}
export const Route = createFileRoute('/api/purchase-activity')({
  server: { handlers: { GET } },
});
