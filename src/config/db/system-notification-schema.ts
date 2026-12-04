import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

export const notificationHidden = sqliteTable(
  'notification_hidden',
  {
    recipientId: text('recipient_id').notNull(),
    notificationId: text('notification_id').notNull(),
    batchId: text('batch_id').notNull(),
    hiddenAt: integer('hidden_at', { mode: 'timestamp_ms' }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.recipientId, t.notificationId] }),
    index('idx_notification_hidden_batch').on(t.recipientId, t.batchId),
  ]
);

/** Durable notification work only; never a source of financial or access truth. */
export const notificationEvent = sqliteTable(
  'notification_event',
  {
    id: text('id').primaryKey(),
    recipientId: text('recipient_id').notNull(),
    eventType: text('event_type').notNull(),
    category: text('category').notNull(),
    sourceId: text('source_id').notNull(),
    payload: text('payload').notNull(),
    occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
    availableAt: integer('available_at', { mode: 'timestamp_ms' }).notNull(),
    deliveredAt: integer('delivered_at', { mode: 'timestamp_ms' }),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
  },
  (t) => [
    index('idx_notification_event_delivery').on(t.deliveredAt, t.availableAt),
    index('idx_notification_event_recipient').on(t.recipientId, t.occurredAt),
  ]
);

/** Structured system message and independent receipt state. Existing admin notices remain intact. */
export const systemNotification = sqliteTable(
  'system_notification',
  {
    id: text('id').primaryKey(),
    recipientId: text('recipient_id').notNull(),
    eventType: text('event_type').notNull(),
    category: text('category').notNull(),
    priority: text('priority').notNull(),
    sourceId: text('source_id').notNull(),
    payload: text('payload').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    readAt: integer('read_at', { mode: 'timestamp_ms' }),
  },
  (t) => [
    index('idx_system_notification_recipient_created').on(
      t.recipientId,
      t.createdAt
    ),
    index('idx_system_notification_recipient_read').on(t.recipientId, t.readAt),
  ]
);
