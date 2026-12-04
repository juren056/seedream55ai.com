import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Isolated, additive D1/SQLite audit table. No financial or account state.
export const supportEmail = sqliteTable(
  'support_email',
  {
    id: text('id').primaryKey(),
    actorId: text('actor_id').notNull(),
    actorEmail: text('actor_email').notNull(),
    recipient: text('recipient').notNull(),
    sender: text('sender').notNull(),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    status: text('status').notNull(),
    providerId: text('provider_id'),
    errorCode: text('error_code'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
  },
  (t) => [
    index('idx_support_email_created').on(t.createdAt),
    index('idx_support_email_recipient').on(t.recipient, t.createdAt),
  ]
);
