import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { getAuth } from '@/core/auth';
import {
  hideNotifications,
  listNotifications,
  NotificationError,
  readAllNotifications,
  restoreNotifications,
  unreadNotifications,
} from '@/modules/notifications/service';
import { respData, respErr } from '@/lib/resp';
import { notificationCategories } from '@/lib/system-notifications';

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
async function GET({ request }: { request: Request }) {
  try {
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) throw new NotificationError('Unauthorized', 401);
    const params = new URL(request.url).searchParams;
    const page = z.coerce
      .number()
      .int()
      .min(1)
      .max(10000)
      .parse(params.get('page') || 1);
    return respData(
      params.get('summary') === '1'
        ? await unreadNotifications(session.user.id)
        : await listNotifications(session.user.id, page, {
            category: z
              .enum(notificationCategories)
              .optional()
              .parse(params.get('category') || undefined),
            unread: params.get('unread') === '1',
          }),
      { headers: privateHeaders }
    );
  } catch (error) {
    return failure(error);
  }
}
async function POST({ request }: { request: Request }) {
  try {
    if (request.headers.get('origin') !== new URL(request.url).origin)
      throw new NotificationError('Forbidden', 403);
    const session = await getAuth().api.getSession({
      headers: request.headers,
    });
    if (!session?.user) throw new NotificationError('Unauthorized', 401);
    const input = z
      .discriminatedUnion('action', [
        z.object({ action: z.literal('read-all') }).strict(),
        z
          .object({
            action: z.literal('hide'),
            ids: z.array(z.string().min(1).max(191)).min(1).max(100),
          })
          .strict(),
        z.object({ action: z.literal('clear-read') }).strict(),
        z
          .object({ action: z.literal('restore'), batchId: z.string().uuid() })
          .strict(),
      ])
      .parse(await request.json());
    const result =
      input.action === 'read-all'
        ? await readAllNotifications(session.user.id)
        : input.action === 'restore'
          ? await restoreNotifications(session.user.id, input.batchId)
          : await hideNotifications(
              session.user.id,
              input.action === 'hide' ? { ids: input.ids } : { read: true }
            );
    return respData(result, { headers: privateHeaders });
  } catch (error) {
    return failure(error);
  }
}
export const Route = createFileRoute('/api/notifications')({
  server: { handlers: { GET, POST } },
});
