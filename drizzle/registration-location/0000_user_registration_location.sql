CREATE TABLE `user_registration_location` (
	`user_id` text PRIMARY KEY NOT NULL,
	`ip_address` text,
	`country_code` text,
	`recorded_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
