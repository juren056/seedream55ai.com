import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import {
  appealNotification,
  getNotification,
  NotificationError,
  receiptNotification,
} from '@/modules/notifications/service';
import { respData, respErr } from '@/lib/resp';
import { notificationActionSchema } from '@/lib/user-notifications';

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

async function GET({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) throw new NotificationError('Unauthorized', 401);
    return respData(await getNotification(session.user.id, params.id), {
      headers: privateHeaders,
    });
  } catch (error) {
    return failure(error);
  }
}
async function POST({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) {
  try {
    sameOrigin(request);
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) throw new NotificationError('Unauthorized', 401);
    const action = notificationActionSchema.parse(await request.json());
    const result =
      action.action === 'appeal'
        ? await appealNotification(session.user.id, params.id, action.content)
        : await receiptNotification(
            session.user.id,
            params.id,
            action.action === 'acknowledge'
          );
    return respData(result, { headers: privateHeaders });
  } catch (error) {
    return failure(error);
  }
}
export const Route = createFileRoute('/api/notifications/$id')({
  server: { handlers: { GET, POST } },
});
