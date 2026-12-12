CREATE TABLE `engine_cache` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fen` text NOT NULL,
	`depth` integer NOT NULL,
	`moves_key` text NOT NULL,
	`result_json` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `engine_cache_fen_depth_moves_key_unique` ON `engine_cache` (`fen`,`depth`,`moves_key`);