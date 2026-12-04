import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { creditHistory, refundHistoryDetails } from '@/core/credits/history';
import { hasPermission } from '@/modules/rbac/service';
import { respData, respErr, respPage } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) return respErr('Unauthorized');

    const isAdmin = await hasPermission(session.user.id, 'admin.credits.read');
    if (!isAdmin) return respErr('Forbidden');

    const { searchParams } = new URL(request.url);
    const refundId = searchParams.get('refundId');
    if (refundId) return respData(await refundHistoryDetails(refundId));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const pageSize = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get('pageSize') || '10'))
    );
    const result = await creditHistory({
      page,
      pageSize,
      transactionType: searchParams.get('transactionType'),
      status: searchParams.get('status'),
      search: searchParams.get('search'),
    });
    return respPage(result.items, result.total);
  } catch (error: any) {
    return respErr(error.message || 'Internal error');
  }
}

export const Route = createFileRoute('/api/admin/credits')({
  server: {
    handlers: { GET },
  },
});
