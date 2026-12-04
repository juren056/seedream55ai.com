import { and, eq, isNull, ne, sql } from 'drizzle-orm';

import { db } from '@/core/db';
import { aiTask } from '@/config/db/schema';
import {
  waitingWindowProgress,
  type ImageQueueSnapshot,
} from '@/lib/image-queue';

/** Aggregate only: no other users' identifiers, payloads or prompts leave the server. */
export async function localImageQueueStatus(
  task: typeof aiTask.$inferSelect
): Promise<ImageQueueSnapshot | undefined> {
  if (task.status !== 'pending' || task.taskId || task.deletedAt)
    return undefined;
  let readyAt: unknown;
  try {
    readyAt = JSON.parse(task.taskResult || '{}')._localQueue?.readyAt;
  } catch {
    return undefined;
  }
  if (typeof readyAt !== 'number' || !Number.isFinite(readyAt))
    return undefined;
  const [row] = await db()
    .select({ count: sql<number>`count(distinct ${aiTask.userId})` })
    .from(aiTask)
    .where(
      and(
        eq(aiTask.mediaType, 'image'),
        eq(aiTask.status, 'pending'),
        isNull(aiTask.taskId),
        isNull(aiTask.deletedAt),
        ne(aiTask.userId, task.userId),
        sql`(${aiTask.createdAt}<${task.createdAt.getTime()} OR (${aiTask.createdAt}=${task.createdAt.getTime()} AND ${aiTask.id}<${task.id}))`,
        sql`json_extract(CASE WHEN json_valid(${aiTask.taskResult}) THEN ${aiTask.taskResult} ELSE '{}' END,'$._localQueue.readyAt') IS NOT NULL`
      )
    );
  const now = Date.now();
  return {
    source: 'local',
    unit: 'users',
    aheadCount: Number(row?.count || 0),
    waitProgress: waitingWindowProgress(task.createdAt.getTime(), readyAt, now),
    waitRemainingMs: Math.max(0, readyAt - now),
  };
}
