CREATE TABLE `user_download_usage` (
	`user_id` text PRIMARY KEY NOT NULL,
	`used_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
