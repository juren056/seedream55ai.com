import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';

import { getAccountAccessState } from '@/core/auth/account-access';
import { db } from '@/core/db';
import { businessEmailStart } from '@/core/email/business-delivery';
import { observeAccountNotification } from '@/core/notifications/account-state';
import { userSafetyState } from '@/config/db/schema';
import { notificationEvent } from '@/config/db/system-notification-schema';
import { getUserViolationCooldown } from '@/modules/images/content-safety';
import { effectiveGenerationStatus } from '@/lib/account-status-view';

/** Check existing server permission rules; never infer recovery from a timer alone. */
export async function reconcileAccountRecoveryNotices() {
  const start = await businessEmailStart();
  const now = new Date();
  const rows = await db()
    .select()
    .from(notificationEvent)
    .where(
      and(
        inArray(notificationEvent.eventType, [
          'account_status',
          'generation_status',
        ]),
        gte(notificationEvent.occurredAt, start),
        sql`json_extract(${notificationEvent.payload}, '$.status') IN ('restricted','suspended')`,
        sql`json_extract(${notificationEvent.payload}, '$.until') <= ${now.toISOString()}`,
        sql`NOT EXISTS(SELECT 1 FROM notification_event newer WHERE newer.recipient_id=${notificationEvent.recipientId} AND newer.event_type=${notificationEvent.eventType} AND (newer.occurred_at>${notificationEvent.occurredAt} OR (newer.occurred_at=${notificationEvent.occurredAt} AND newer.id>${notificationEvent.id})))`
      )
    )
    .orderBy(asc(notificationEvent.occurredAt))
    .limit(100);
  for (const row of rows) {
    if (row.eventType === 'account_status') {
      const state = await getAccountAccessState(row.recipientId);
      if (state.status === 'active')
        await observeAccountNotification(row.recipientId, {
          scope: 'account',
          status: 'active',
          until: null,
          reason: 'manual_review',
        });
    } else {
      const [state] = await db()
        .select()
        .from(userSafetyState)
        .where(eq(userSafetyState.userId, row.recipientId))
        .limit(1);
      const cooldown = await getUserViolationCooldown(row.recipientId);
      const effective = effectiveGenerationStatus(
        {
          status: state?.status || 'active',
          restrictedUntil: state?.restrictedUntil || null,
        },
        cooldown.restrictedUntil,
        now
      );
      if (['active', 'warned'].includes(effective.status))
        await observeAccountNotification(row.recipientId, effective);
    }
  }
}
