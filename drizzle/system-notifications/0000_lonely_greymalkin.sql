CREATE TABLE `notification_event` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient_id` text NOT NULL,
	`event_type` text NOT NULL,
	`category` text NOT NULL,
	`source_id` text NOT NULL,
	`payload` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`available_at` integer NOT NULL,
	`delivered_at` integer,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text
);
--> statement-breakpoint
CREATE INDEX `idx_notification_event_delivery` ON `notification_event` (`delivered_at`,`available_at`);--> statement-breakpoint
CREATE INDEX `idx_notification_event_recipient` ON `notification_event` (`recipient_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `system_notification` (
	`id` text PRIMARY KEY NOT NULL,
	`recipient_id` text NOT NULL,
	`event_type` text NOT NULL,
	`category` text NOT NULL,
	`priority` text NOT NULL,
	`source_id` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`read_at` integer
);
--> statement-breakpoint
CREATE INDEX `idx_system_notification_recipient_created` ON `system_notification` (`recipient_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_system_notification_recipient_read` ON `system_notification` (`recipient_id`,`read_at`);