CREATE TABLE `welcome_offer` (
	`user_id` text PRIMARY KEY NOT NULL,
	`starts_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
