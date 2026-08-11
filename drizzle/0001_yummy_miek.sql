CREATE TABLE `remote_alert_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`device_token` varchar(255) NOT NULL,
	`favorite_stop_ids` text NOT NULL,
	`alert_radius_meters` int NOT NULL DEFAULT 1000,
	`enabled` boolean NOT NULL DEFAULT true,
	`recent_alert_log` text NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `remote_alert_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `remote_alert_subscriptions_device_token_unique` UNIQUE(`device_token`)
);
