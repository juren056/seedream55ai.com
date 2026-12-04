-- Custom SQL migration file, put your code below! --
CREATE TABLE IF NOT EXISTS conversion_event (
 id text PRIMARY KEY NOT NULL,
 user_id text NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 kind text NOT NULL,
 reference text NOT NULL DEFAULT '',
 detail text NOT NULL DEFAULT '{}',
 occurred_at integer NOT NULL,
 recorded_at integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_conversion_user_time ON conversion_event(user_id, occurred_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_conversion_kind_time ON conversion_event(kind, occurred_at);
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'signup:' || id, id, 'signup', '', '{"backfilled":true,"timestampBasis":"registration"}', created_at, CAST(strftime('%s','now') AS integer)*1000 FROM user;
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'login:' || id, user_id, 'login', '', '{"backfilled":true,"timestampBasis":"session_creation"}', created_at, CAST(strftime('%s','now') AS integer)*1000 FROM session;
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'checkout:' || payment_session_id, user_id, 'checkout', order_no,
 '{"backfilled":true,"timestampBasis":"order_creation"}', created_at, CAST(strftime('%s','now') AS integer)*1000
 FROM "order" WHERE payment_session_id IS NOT NULL AND payment_session_id != '' AND deleted_at IS NULL;
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'order:' || id || ':paid', user_id, 'paid', order_no,
 '{"backfilled":true,"timestampBasis":"payment"}', paid_at, CAST(strftime('%s','now') AS integer)*1000
 FROM "order" WHERE paid_at IS NOT NULL AND status IN ('paid','refunded','partially_refunded','disputed') AND deleted_at IS NULL;
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'generation:' || user_id, user_id, 'first_generation', id,
 '{"backfilled":true,"timestampBasis":"last_task_update"}', updated_at, CAST(strftime('%s','now') AS integer)*1000
 FROM (SELECT id, user_id, updated_at, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY updated_at,id) AS n FROM ai_task WHERE status='success' AND media_type='image' AND deleted_at IS NULL) WHERE n=1;
--> statement-breakpoint
INSERT OR IGNORE INTO conversion_event
SELECT 'observed:' || id || ':' || json_extract(snapshot,'$.status'), user_id,
 json_extract(snapshot,'$.status'), order_no,
 '{"backfilled":true,"timestampBasis":"observed"}',
 json_extract(snapshot,'$.checkedAt'), CAST(strftime('%s','now') AS integer)*1000
 FROM (SELECT id, user_id, order_no,
 json_extract(CASE WHEN json_valid(checkout_result) THEN checkout_result ELSE '{}' END,'$._adminStripe') AS snapshot
 FROM "order" WHERE deleted_at IS NULL)
 WHERE json_extract(snapshot,'$.status') IN ('failed','canceled','expired')
 AND json_type(snapshot,'$.checkedAt') IN ('integer','real');
