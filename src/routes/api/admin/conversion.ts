import { createFileRoute } from '@tanstack/react-router';

import { getAuth } from '@/core/auth';
import { conversionReport, userTimeline } from '@/modules/conversion/service';
import { hasPermission } from '@/modules/rbac/service';
import { respData, respErr } from '@/lib/resp';

async function GET({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  if (
    !(await hasPermission(session.user.id, 'admin.users.read')) ||
    !(await hasPermission(session.user.id, 'admin.payments.read'))
  )
    return respErr('Forbidden', { status: 403 });
  const p = new URL(request.url).searchParams;
  const page = Number(p.get('page') || 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000)
    return respErr('Invalid page', { status: 400 });
  if (p.has('userId')) {
    const data = await userTimeline(p.get('userId')!.slice(0, 191), page);
    return data ? respData(data) : respErr('Not found', { status: 404 });
  }
  const to = new Date(p.get('to') || Date.now());
  const from = new Date(p.get('from') || +to - 30 * 86400000);
  const windowDays = Number(p.get('window') || 7);
  if (
    !Number.isFinite(+from) ||
    !Number.isFinite(+to) ||
    +from >= +to ||
    +to - +from > 366 * 86400000 ||
    ![1, 7, 30].includes(windowDays)
  )
    return respErr('Invalid date range', { status: 400 });
  return respData(
    await conversionReport({
      from,
      to,
      windowDays,
      stage: p.get('stage') || '',
      membership: p.get('membership') || '',
      page,
      search: (p.get('search') || '').slice(0, 200),
      source: (p.get('source') || '').slice(0, 100),
      country: (p.get('country') || '').slice(0, 2).toUpperCase(),
      method: (p.get('method') || '').slice(0, 40),
    })
  );
}
export const Route = createFileRoute('/api/admin/conversion')({
  server: { handlers: { GET } },
});
