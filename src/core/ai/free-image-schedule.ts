import { and, eq, sql } from 'drizzle-orm';

import { hasCurrentPaidRights } from '@/core/ai/current-paid-rights';
import { db } from '@/core/db';
import { aiTask } from '@/config/db/schema';

export function freeImageDelay(successes: number) {
  return [0, 15, 30, 60, 90, 120][Math.min(Math.max(0, successes), 5)] * 1000;
}

/** Current rights only; never use historical orders as an exemption. */
export async function freeImageSchedule(userId: string) {
  if (await hasCurrentPaidRights(userId))
    return { restricted: false, delayMs: 0, maxOutputs: null };
  const [usage] = await db()
    .select({ count: sql<number>`count(*)` })
    .from(aiTask)
    .where(
      and(
        eq(aiTask.userId, userId),
        eq(aiTask.mediaType, 'image'),
        eq(aiTask.status, 'success')
      )
    );
  const count = Number(usage?.count || 0);
  return {
    restricted: true,
    delayMs: freeImageDelay(count),
    maxOutputs: count > 0 ? 1 : null,
  };
}
