CREATE TABLE `user_favourite_stops` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`stop_id` varchar(160) NOT NULL,
	`nickname` varchar(36),
	`alert_radius_meters` int NOT NULL DEFAULT 1000,
	`alert_enabled` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_favourite_stops_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_favourite_stops_user_stop_unique` UNIQUE(`user_id`,`stop_id`)
);
--> statement-breakpoint
CREATE TABLE `user_saved_routes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`route_id` varchar(160) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_saved_routes_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_saved_routes_user_route_unique` UNIQUE(`user_id`,`route_id`)
);
--> statement-breakpoint
CREATE INDEX `user_favourite_stops_user_index` ON `user_favourite_stops` (`user_id`);--> statement-breakpoint
CREATE INDEX `user_saved_routes_user_index` ON `user_saved_routes` (`user_id`);