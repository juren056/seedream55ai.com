import { and, asc, eq, inArray, isNull, lte } from 'drizzle-orm';

import { db } from '@/core/db';
import {
  businessEmailStart,
  deliverBusinessEmails,
} from '@/core/email/business-delivery';
import {
  notificationEvent,
  systemNotification,
} from '@/config/db/system-notification-schema';
import {
  eventCategory,
  noticePayloadSchema,
  systemEventTypes,
  type NoticePayload,
  type SystemEventType,
} from '@/lib/system-notifications';

export type BusinessNoticeInput = {
  userId: string;
  type: SystemEventType;
  sourceId: string;
  payload: NoticePayload;
  occurredAt?: Date;
};
export async function notificationId(
  input: Pick<BusinessNoticeInput, 'userId' | 'type' | 'sourceId'>
) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(
      JSON.stringify([input.userId, input.type, input.sourceId])
    )
  );
  return (
    'sys_' +
    Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('')
  );
}
export async function enqueueBusinessNotice(input: BusinessNoticeInput) {
  try {
    await businessEmailStart();
  } catch {
    /* Mail must not block the inbox. */
  }
  const payload = noticePayloadSchema.parse(input.payload);
  const id = await notificationId(input),
    now = new Date();
  await db()
    .insert(notificationEvent)
    .values({
      id,
      recipientId: input.userId,
      eventType: input.type,
      category: eventCategory(input.type),
      sourceId: input.sourceId,
      payload: JSON.stringify(payload),
      occurredAt: input.occurredAt ?? now,
      availableAt: now,
    })
    .onConflictDoNothing();
  return id;
}
export async function deliverBusinessNotices(
  recipientId?: string,
  limit = 100
) {
  const rows: (typeof notificationEvent.$inferSelect)[] = await db()
    .select()
    .from(notificationEvent)
    .where(
      and(
        inArray(notificationEvent.eventType, [...systemEventTypes]),
        isNull(notificationEvent.deliveredAt),
        lte(notificationEvent.availableAt, new Date()),
        recipientId ? eq(notificationEvent.recipientId, recipientId) : undefined
      )
    )
    .orderBy(asc(notificationEvent.availableAt))
    .limit(limit);
  let delivered = 0;
  for (const row of rows) {
    try {
      noticePayloadSchema.parse(JSON.parse(row.payload));
      await db()
        .insert(systemNotification)
        .values({
          id: row.id,
          recipientId: row.recipientId,
          eventType: row.eventType,
          category: row.category,
          priority: [
            'account_status',
            'generation_status',
            'payment_failed',
            'security_changed',
          ].includes(row.eventType)
            ? 'important'
            : 'normal',
          sourceId: row.sourceId,
          payload: row.payload,
          createdAt: row.occurredAt,
        })
        .onConflictDoNothing();
      // Insertion and acknowledgement may be retried independently: the same
      // event ID cannot create a second inbox message or reset readAt.
      await db()
        .update(notificationEvent)
        .set({ deliveredAt: new Date(), lastError: null })
        .where(eq(notificationEvent.id, row.id));
      delivered++;
    } catch {
      await db()
        .update(notificationEvent)
        .set({
          attempts: row.attempts + 1,
          lastError: 'delivery_failed',
          availableAt: new Date(
            Date.now() +
              Math.min(3600000, 30000 * 2 ** Math.min(row.attempts, 7))
          ),
        })
        .where(eq(notificationEvent.id, row.id));
    }
  }
  try {
    await deliverBusinessEmails(recipientId);
  } catch {
    console.warn('[business-email] delivery deferred');
  }
  return delivered;
}
/** Call only after commit. A notification outage must never change a business result. */
export async function publishBusinessNotice(input: BusinessNoticeInput) {
  try {
    await enqueueBusinessNotice(input);
    await deliverBusinessNotices(input.userId);
  } catch {
    console.warn(
      '[notifications] delivery deferred; source reconciliation required'
    );
  }
}
