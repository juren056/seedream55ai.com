import { and, eq, gt, inArray, isNull, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import { credit, subscription } from '@/config/db/schema';

/** Active rights, including unexpired purchased credits; payment history alone does not qualify. */
export async function hasCurrentPaidRights(userId: string) {
  const now = new Date();
  const [funded] = await db()
    .select({ id: credit.id })
    .from(credit)
    .where(
      and(
        eq(credit.userId, userId),
        eq(credit.transactionType, 'grant'),
        eq(credit.status, 'active'),
        isNull(credit.deletedAt),
        gt(credit.remainingCredits, 0),
        sql`(${credit.expiresAt} IS NULL OR ${credit.expiresAt}>${now.getTime()})`,
        inArray(credit.transactionScene, [
          'payment',
          'subscription',
          'renewal',
          'seedream_55_image_pack',
        ])
      )
    )
    .limit(1);
  const [member] = await db()
    .select({ id: subscription.id })
    .from(subscription)
    .where(
      and(
        eq(subscription.userId, userId),
        inArray(subscription.status, ['active', 'pending_cancel']),
        gt(subscription.currentPeriodEnd, now),
        isNull(subscription.deletedAt)
      )
    )
    .limit(1);
  return Boolean(funded || member);
}
