import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/core/db';
import { aiTask } from '@/config/db/schema';
import { notificationEvent } from '@/config/db/system-notification-schema';

import {
  deliverBusinessNotices,
  enqueueBusinessNotice,
  notificationId,
} from './events';

export async function watchBackgroundTask(
  userId: string,
  taskId: string,
  away: boolean
) {
  const [task] = await db()
    .select()
    .from(aiTask)
    .where(and(eq(aiTask.id, taskId), eq(aiTask.userId, userId)))
    .limit(1);
  if (!task) return false;
  const id =
    'watch_' +
    (await notificationId({
      userId,
      type: 'task_succeeded',
      sourceId: taskId,
    }));
  if (!away) {
    await db()
      .delete(notificationEvent)
      .where(
        and(
          eq(notificationEvent.id, id),
          eq(notificationEvent.recipientId, userId),
          eq(notificationEvent.eventType, 'task_watch')
        )
      );
    return true;
  }
  const now = new Date();
  await db()
    .insert(notificationEvent)
    .values({
      id,
      recipientId: userId,
      eventType: 'task_watch',
      category: 'tasks',
      sourceId: taskId,
      payload: '{}',
      occurredAt: now,
      availableAt: now,
    })
    .onConflictDoNothing();
  await settleBackgroundTaskNotices(userId);
  return true;
}
export async function settleBackgroundTaskNotices(userId?: string) {
  const rows = await db()
    .select()
    .from(notificationEvent)
    .where(
      and(
        eq(notificationEvent.eventType, 'task_watch'),
        isNull(notificationEvent.deliveredAt),
        userId ? eq(notificationEvent.recipientId, userId) : undefined
      )
    )
    .limit(100);
  for (const watch of rows) {
    const [task] = await db()
      .select()
      .from(aiTask)
      .where(
        and(eq(aiTask.id, watch.sourceId), eq(aiTask.userId, watch.recipientId))
      )
      .limit(1);
    if (!task || Date.now() - watch.occurredAt.getTime() > 7 * 86400000) {
      await db()
        .update(notificationEvent)
        .set({ deliveredAt: new Date() })
        .where(eq(notificationEvent.id, watch.id));
      continue;
    }
    if (!['success', 'failed'].includes(task.status)) continue;
    // Safety-pending/quarantined outputs must never be announced as ready.
    if (
      task.status === 'success' &&
      (task.safetyStatus === 'review' || task.safetyReviewStatus === 'pending')
    )
      continue;
    let media: any = {};
    try {
      media = JSON.parse(task.taskInfo || '{}');
    } catch {}
    const hasOutput = [
      ...(Array.isArray(media.images) ? media.images : []),
      ...(Array.isArray(media.videos) ? media.videos : []),
    ].some((item: any) => typeof (item.imageUrl || item.videoUrl) === 'string');
    if (task.status === 'success' && !hasOutput) continue;
    const success =
      task.status === 'success' &&
      task.safetyStatus !== 'blocked' &&
      task.safetyAction !== 'output_quarantined';
    await enqueueBusinessNotice({
      userId: task.userId,
      type: success ? 'task_succeeded' : 'task_failed',
      sourceId: task.id,
      occurredAt: task.updatedAt,
      payload: { reference: task.id },
    });
    await db()
      .update(notificationEvent)
      .set({ deliveredAt: new Date() })
      .where(eq(notificationEvent.id, watch.id));
  }
  await deliverBusinessNotices(userId);
}
