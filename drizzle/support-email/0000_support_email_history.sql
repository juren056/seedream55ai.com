CREATE TABLE `support_email` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`actor_email` text NOT NULL,
	`recipient` text NOT NULL,
	`sender` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`status` text NOT NULL,
	`provider_id` text,
	`error_code` text,
	`created_at` integer NOT NULL,
	`completed_at` integer
);
--> statement-breakpoint
CREATE INDEX `idx_support_email_created` ON `support_email` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_support_email_recipient` ON `support_email` (`recipient`,`created_at`);