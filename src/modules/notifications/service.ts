import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  inArray,
  isNotNull,
  isNull,
  lte,
  sql,
} from 'drizzle-orm';

import { db } from '@/core/db';
import { configuredD1Binding } from '@/core/db/d1';
import {
  userNotification as notice,
  ticket,
  ticketMessage,
  user,
  type UserNotification,
} from '@/config/db/schema';
import {
  notificationHidden,
  systemNotification,
} from '@/config/db/system-notification-schema';
import {
  noticePayloadSchema,
  type NotificationCategory,
} from '@/lib/system-notifications';
import { sendNotificationSchema } from '@/lib/user-notifications';

export class NotificationError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}
function visibleNotice(id: typeof notice.id | typeof systemNotification.id) {
  return sql`not exists (select 1 from ${notificationHidden} where ${notificationHidden.recipientId} = ${id === notice.id ? notice.recipientId : systemNotification.recipientId} and ${notificationHidden.notificationId} = ${id})`;
}
function systemView(row: typeof systemNotification.$inferSelect) {
  return {
    ...row,
    senderId: '',
    senderName: null,
    title: '',
    body: '',
    acknowledgedAt: null,
    appealTicketId: null,
    payload: noticePayloadSchema.parse(JSON.parse(row.payload)),
  };
}
export async function listNotifications(
  recipientId: string,
  page = 1,
  filter: { category?: NotificationCategory; unread?: boolean } = {}
) {
  const manualWhere = and(
    visibleNotice(notice.id),
    eq(notice.recipientId, recipientId),
    filter.unread ? isNull(notice.readAt) : undefined,
    filter.category && filter.category !== 'account' ? sql`0=1` : undefined
  );
  const systemWhere = and(
    visibleNotice(systemNotification.id),
    eq(systemNotification.recipientId, recipientId),
    filter.unread ? isNull(systemNotification.readAt) : undefined,
    filter.category
      ? eq(systemNotification.category, filter.category)
      : undefined
  );
  const systemSelect = db()
    .select({
      id: systemNotification.id,
      recipientId: systemNotification.recipientId,
      senderId: sql<string>`''`,
      title: sql<string>`''`,
      body: sql<string>`''`,
      createdAt: systemNotification.createdAt,
      readAt: systemNotification.readAt,
      acknowledgedAt: sql<Date | null>`null`,
      appealTicketId: sql<string | null>`null`,
      senderName: sql<string | null>`null`,
      eventType: systemNotification.eventType,
      category: systemNotification.category,
      priority: systemNotification.priority,
      sourceId: systemNotification.sourceId,
      payload: systemNotification.payload,
    })
    .from(systemNotification)
    .where(systemWhere);
  const [items, manualTotal, systemTotal, unread] = await Promise.all([
    db()
      .select({
        ...getTableColumns(notice),
        senderName: user.name,
        eventType: sql<string | null>`null`,
        category: sql<string>`'account'`,
        priority: sql<string>`'important'`,
        sourceId: sql<string | null>`null`,
        payload: sql<string | null>`null`,
      })
      .from(notice)
      .leftJoin(user, eq(user.id, notice.senderId))
      .where(manualWhere)
      .unionAll(systemSelect)
      .orderBy(desc(sql`created_at`), desc(sql`id`))
      .limit(20)
      .offset((page - 1) * 20),
    db().select({ value: count() }).from(notice).where(manualWhere),
    db().select({ value: count() }).from(systemNotification).where(systemWhere),
    unreadNotifications(recipientId),
  ]);
  return {
    items: items.map((r: any) => ({
      ...r,
      payload: r.eventType
        ? noticePayloadSchema.parse(JSON.parse(r.payload))
        : undefined,
    })),
    total: Number(manualTotal[0].value) + Number(systemTotal[0].value),
    unread: unread.unread,
  };
}
export async function unreadNotifications(recipientId: string) {
  const [manual, system] = await Promise.all([
    db()
      .select({ value: count() })
      .from(notice)
      .where(
        and(
          eq(notice.recipientId, recipientId),
          isNull(notice.readAt),
          visibleNotice(notice.id)
        )
      ),
    db()
      .select({ value: count() })
      .from(systemNotification)
      .where(
        and(
          eq(systemNotification.recipientId, recipientId),
          isNull(systemNotification.readAt),
          visibleNotice(systemNotification.id)
        )
      ),
  ]);
  return { unread: Number(manual[0].value) + Number(system[0].value) };
}
export async function getNotification(recipientId: string, id: string) {
  const [hidden] = await db()
    .select()
    .from(notificationHidden)
    .where(
      and(
        eq(notificationHidden.recipientId, recipientId),
        eq(notificationHidden.notificationId, id)
      )
    )
    .limit(1);
  if (hidden) throw new NotificationError('Notification not found', 404);
  if (id.startsWith('sys_')) {
    const [row] = await db()
      .select()
      .from(systemNotification)
      .where(
        and(
          eq(systemNotification.id, id),
          eq(systemNotification.recipientId, recipientId)
        )
      )
      .limit(1);
    if (!row) throw new NotificationError('Notification not found', 404);
    return systemView(row);
  }
  const [row] = await db()
    .select()
    .from(notice)
    .where(and(eq(notice.id, id), eq(notice.recipientId, recipientId)))
    .limit(1);
  if (!row) throw new NotificationError('Notification not found', 404);
  return row;
}
export async function sendNotification(senderId: string, input: unknown) {
  const parsed = sendNotificationSchema.parse(input);
  const [recipient] = await db()
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, parsed.recipientId))
    .limit(1);
  if (!recipient) throw new NotificationError('Recipient not found', 404);
  await db()
    .insert(notice)
    .values({
      id: parsed.requestId,
      senderId,
      recipientId: parsed.recipientId,
      title: parsed.title,
      body: parsed.body,
      createdAt: new Date(),
    })
    .onConflictDoUpdate({ target: notice.id, set: { id: parsed.requestId } });
  const row = await getNotification(parsed.recipientId, parsed.requestId);
  if (
    row.senderId !== senderId ||
    row.title !== parsed.title ||
    row.body !== parsed.body
  )
    throw new NotificationError(
      'Request already used for a different notification',
      409
    );
  return row;
}
export async function readAllNotifications(recipientId: string) {
  const now = new Date();
  await db()
    .update(notice)
    .set({ readAt: now })
    .where(
      and(
        eq(notice.recipientId, recipientId),
        isNull(notice.readAt),
        lte(notice.createdAt, now),
        visibleNotice(notice.id)
      )
    );
  await db()
    .update(systemNotification)
    .set({ readAt: now })
    .where(
      and(
        eq(systemNotification.recipientId, recipientId),
        isNull(systemNotification.readAt),
        lte(systemNotification.createdAt, now),
        visibleNotice(systemNotification.id)
      )
    );
  return {
    ...(await unreadNotifications(recipientId)),
    readAt: now.toISOString(),
  };
}
export async function hideNotifications(
  recipientId: string,
  input: { ids?: string[]; read?: boolean }
) {
  const now = new Date();
  const batchId = crypto.randomUUID();
  const writes = (connection: ReturnType<typeof db>) =>
    [notice, systemNotification].map((source) =>
      connection
        .insert(notificationHidden)
        .select(
          connection
            .select({
              recipientId: source.recipientId,
              notificationId: source.id,
              batchId: sql<string>`${batchId}`,
              hiddenAt: sql<Date>`${now.getTime()}`,
            })
            .from(source)
            .where(
              and(
                eq(source.recipientId, recipientId),
                lte(source.createdAt, now),
                input.read
                  ? isNotNull(source.readAt)
                  : inArray(source.id, input.ids || []),
                visibleNotice(source.id)
              )
            )
        )
        .onConflictDoNothing()
    );
  if (configuredD1Binding()) await db().batch(writes(db()));
  else
    await db().transaction(async (tx: ReturnType<typeof db>) => {
      for (const write of writes(tx)) await write;
    });
  const [result] = await db()
    .select({ value: count() })
    .from(notificationHidden)
    .where(
      and(
        eq(notificationHidden.recipientId, recipientId),
        eq(notificationHidden.batchId, batchId)
      )
    );
  return {
    batchId,
    count: Number(result.value),
    ...(await unreadNotifications(recipientId)),
  };
}
export async function restoreNotifications(
  recipientId: string,
  batchId: string
) {
  await db()
    .delete(notificationHidden)
    .where(
      and(
        eq(notificationHidden.recipientId, recipientId),
        eq(notificationHidden.batchId, batchId)
      )
    );
  return unreadNotifications(recipientId);
}
export async function receiptNotification(
  recipientId: string,
  id: string,
  acknowledge = false
) {
  await getNotification(recipientId, id);
  const now = new Date();
  if (id.startsWith('sys_')) {
    if (acknowledge)
      throw new NotificationError(
        'System notifications do not require acknowledgement'
      );
    await db()
      .update(systemNotification)
      .set({ readAt: now })
      .where(
        and(
          eq(systemNotification.id, id),
          eq(systemNotification.recipientId, recipientId),
          isNull(systemNotification.readAt)
        )
      );
    return getNotification(recipientId, id);
  }
  await db()
    .update(notice)
    .set({
      readAt: sql`coalesce(${notice.readAt}, ${sql.param(now, notice.readAt)})`,
      ...(acknowledge
        ? {
            acknowledgedAt: sql`coalesce(${notice.acknowledgedAt}, ${sql.param(now, notice.readAt)})`,
          }
        : {}),
    })
    .where(and(eq(notice.id, id), eq(notice.recipientId, recipientId)));
  return getNotification(recipientId, id);
}
// This service owns creation of the linked appeal; subsequent replies use tickets.
// Deterministic IDs and atomic writes make retries/concurrent submissions idempotent.
export async function appealNotification(
  recipientId: string,
  id: string,
  content: string
) {
  if (id.startsWith('sys_'))
    throw new NotificationError(
      'Use the linked account status or support page'
    );
  if (content.trim().length < 10 || content.trim().length > 5000)
    throw new NotificationError('Appeal must contain 10–5000 characters');
  const row = await getNotification(recipientId, id);
  if (row.appealTicketId) return row;
  const ticketId = 'notice-appeal-' + id,
    now = new Date();
  const writes = (connection: ReturnType<typeof db>) => [
    connection
      .insert(ticket)
      .values({
        id: ticketId,
        userId: recipientId,
        title: row.title,
        status: 'open',
        category: 'support',
        metadata: JSON.stringify({
          source: 'notification_appeal',
          notificationId: id,
        }),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({ target: ticket.id, set: { id: ticketId } }),
    connection
      .insert(ticketMessage)
      .values({
        id: ticketId + '-message',
        ticketId,
        userId: recipientId,
        role: 'user',
        content: content.trim(),
        attachments: '[]',
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: ticketMessage.id,
        set: { id: ticketId + '-message' },
      }),
    connection
      .update(notice)
      .set({
        appealTicketId: ticketId,
        readAt: sql`coalesce(${notice.readAt}, ${sql.param(now, notice.readAt)})`,
      })
      .where(and(eq(notice.id, id), eq(notice.recipientId, recipientId))),
  ];
  if (configuredD1Binding()) await db().batch(writes(db()));
  else
    await db().transaction(async (tx: ReturnType<typeof db>) => {
      for (const statement of writes(tx)) await statement;
    });
  return getNotification(recipientId, id);
}
