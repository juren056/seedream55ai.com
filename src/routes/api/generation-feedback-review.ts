import { createFileRoute } from '@tanstack/react-router';
import { eq } from 'drizzle-orm';

import { getAuth } from '@/core/auth';
import { db } from '@/core/db';
import { safelyReconcileBusinessNotices } from '@/core/notifications/reconcile';
import { ticket } from '@/config/db/schema';
import {
  feedbackForTicket,
  reviewFeedback,
} from '@/modules/generation-feedback/service';
import { hasPermission } from '@/modules/rbac/service';
import { respData, respErr } from '@/lib/resp';

async function handler({ request }: { request: Request }) {
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) return respErr('Unauthorized', { status: 401 });
  const admin = await hasPermission(session.user.id, 'admin.*');
  try {
    if (request.method === 'GET') {
      const id = new URL(request.url).searchParams.get('ticketId') || '';
      if (!id || id.length > 191)
        return respErr('Invalid ticket', { status: 400 });
      return respData(
        await feedbackForTicket(id, admin ? undefined : session.user.id)
      );
    }
    const body = await request.json();
    if (
      typeof body.ticketId !== 'string' ||
      body.ticketId.length > 191 ||
      typeof body.text !== 'string' ||
      body.text.length > 2000
    )
      return respErr('Invalid feedback', { status: 400 });
    if (
      !['approve', 'needs_changes', 'reject', 'supplement'].includes(
        body.action
      )
    )
      return respErr('Invalid action', { status: 400 });
    if (body.action !== 'supplement' && typeof body.expectedText !== 'string')
      return respErr('Refresh feedback before reviewing', { status: 400 });
    if (
      body.action !== 'supplement' &&
      (!admin || !(await hasPermission(session.user.id, 'admin.credits.write')))
    )
      return respErr('Forbidden', { status: 403 });
    const result = await reviewFeedback({
      ticketId: body.ticketId,
      actorId: session.user.id,
      action: body.action,
      text: body.text,
      expectedText:
        body.action === 'supplement' ? undefined : body.expectedText,
      ownerId: body.action === 'supplement' ? session.user.id : undefined,
    });
    try {
      const [row] = await db()
        .select({ userId: ticket.userId })
        .from(ticket)
        .where(eq(ticket.id, body.ticketId))
        .limit(1);
      if (row) await safelyReconcileBusinessNotices(row.userId);
    } catch {
      console.warn('[notifications] feedback delivery deferred');
    }
    return respData(result);
  } catch (e) {
    return respErr(e instanceof Error ? e.message : 'Request failed', {
      status: 400,
    });
  }
}
export const Route = createFileRoute('/api/generation-feedback-review')({
  server: { handlers: { GET: handler, POST: handler } },
});
