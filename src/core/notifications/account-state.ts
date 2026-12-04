import { and, desc, eq } from 'drizzle-orm';

import { db } from '@/core/db';
import { notificationEvent } from '@/config/db/system-notification-schema';
import type { PublicRestriction } from '@/lib/account-status-view';

import { publishBusinessNotice } from './events';

/** Observe server-confirmed effective permissions. Never interpret a browser timer
 * as recovery, and never send a new notice for another rejected request. */
export async function observeAccountNotification(
  userId: string,
  state: PublicRestriction
) {
  try {
    const type =
      state.scope === 'account' ? 'account_status' : 'generation_status';
    const [last] = await db()
      .select()
      .from(notificationEvent)
      .where(
        and(
          eq(notificationEvent.recipientId, userId),
          eq(notificationEvent.eventType, type)
        )
      )
      .orderBy(desc(notificationEvent.occurredAt), desc(notificationEvent.id))
      .limit(1);
    const prior = last ? JSON.parse(last.payload) : undefined;
    if (!last && state.status === 'active') return;
    if (prior?.status === state.status && (prior.until || null) === state.until)
      return;
    await publishBusinessNotice({
      userId,
      type,
      sourceId: `state:${last?.id || 'initial'}:${state.status}:${state.until || 'indefinite'}`,
      payload: {
        status: state.status,
        until: state.until,
        reason: state.reason,
      },
    });
  } catch {
    console.warn('[notifications] account state observation deferred');
  }
}
