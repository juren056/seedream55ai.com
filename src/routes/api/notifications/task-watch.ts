import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import { watchBackgroundTask } from '@/core/notifications/task-watch';
import { respData, respErr } from '@/lib/resp';

async function POST({ request }: { request: Request }) {
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return respErr('Forbidden', { status: 403 });
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  const parsed = z
    .object({ taskId: z.string().min(1).max(191), away: z.boolean() })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return respErr('Invalid request', { status: 400 });
  try {
    if (
      !(await watchBackgroundTask(
        session.user.id,
        parsed.data.taskId,
        parsed.data.away
      ))
    )
      return respErr('Task not found', { status: 404 });
    return respData(
      { ok: true },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return respErr('Notification unavailable', { status: 503 });
  }
}
export const Route = createFileRoute('/api/notifications/task-watch')({
  server: { handlers: { POST } },
});
