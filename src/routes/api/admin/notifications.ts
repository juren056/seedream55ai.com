import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import {
  listNotifications,
  NotificationError,
  sendNotification,
} from '@/modules/notifications/service';
import { hasPermission } from '@/modules/rbac/service';
import { respData, respErr } from '@/lib/resp';

const privateHeaders = { 'Cache-Control': 'private, no-store' };
function failure(error: unknown) {
  const status =
    error instanceof NotificationError
      ? error.status
      : error instanceof z.ZodError
        ? 400
        : 500;
  return respErr(
    status === 500
      ? 'Unable to process notification'
      : error instanceof z.ZodError
        ? error.issues[0].message
        : (error as Error).message,
    { status, headers: privateHeaders }
  );
}
function sameOrigin(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin)
    throw new NotificationError('Forbidden', 403);
}

async function actor(request: Request, permission: string) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) throw new NotificationError('Unauthorized', 401);
  if (!(await hasPermission(session.user.id, permission)))
    throw new NotificationError('Forbidden', 403);
  return session.user.id;
}
async function GET({ request }: { request: Request }) {
  try {
    await actor(request, 'admin.users.read');
    const params = new URL(request.url).searchParams;
    const id = z.string().min(1).max(191).parse(params.get('recipientId'));
    const page = z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .parse(params.get('page') || 1);
    return respData(await listNotifications(id, page), {
      headers: privateHeaders,
    });
  } catch (error) {
    return failure(error);
  }
}
async function POST({ request }: { request: Request }) {
  try {
    sameOrigin(request);
    const id = await actor(request, 'admin.users.write');
    return respData(await sendNotification(id, await request.json()), {
      headers: privateHeaders,
    });
  } catch (error) {
    return failure(error);
  }
}
export const Route = createFileRoute('/api/admin/notifications')({
  server: { handlers: { GET, POST } },
});
