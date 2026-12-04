CREATE TABLE `user_acquisition` (
	`user_id` text PRIMARY KEY NOT NULL,
	`visitor_id` text NOT NULL,
	`first_touch` text NOT NULL,
	`last_touch` text NOT NULL,
	`signup_path` text NOT NULL,
	`signup_method` text NOT NULL,
	`status` text NOT NULL,
	`source` text NOT NULL,
	`channel` text NOT NULL,
	`campaign` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_acquisition_visitor_id_unique` ON `user_acquisition` (`visitor_id`);--> statement-breakpoint
CREATE INDEX `idx_acquisition_source` ON `user_acquisition` (`source`);--> statement-breakpoint
CREATE INDEX `idx_acquisition_channel` ON `user_acquisition` (`channel`);--> statement-breakpoint
CREATE INDEX `idx_acquisition_campaign` ON `user_acquisition` (`campaign`);