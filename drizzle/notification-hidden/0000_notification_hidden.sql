CREATE TABLE IF NOT EXISTS notification_hidden (
  recipient_id TEXT NOT NULL,
  notification_id TEXT NOT NULL,
  batch_id TEXT NOT NULL,
  hidden_at INTEGER NOT NULL,
  PRIMARY KEY (recipient_id, notification_id)
);
CREATE INDEX IF NOT EXISTS idx_notification_hidden_batch ON notification_hidden(recipient_id, batch_id);
