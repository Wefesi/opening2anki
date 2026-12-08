CREATE TABLE `card_mapping` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`card_hash` text NOT NULL,
	`card_type` text DEFAULT 'opening_deviation' NOT NULL,
	`anki_note_id` integer,
	`source_game_id` integer,
	`fen` text NOT NULL,
	`correct_move` text NOT NULL,
	`played_move` text NOT NULL,
	`deviation_ply` integer NOT NULL,
	`centipawn_loss` integer,
	`eval_before_cp` integer,
	`eval_after_cp` integer,
	`master_stats_json` text,
	`reference_source` text NOT NULL,
	`trigger` text NOT NULL,
	`also_fine_json` text,
	`created_at` text NOT NULL,
	`last_synced_at` text,
	FOREIGN KEY (`source_game_id`) REFERENCES `games`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "card_mapping_card_type_check" CHECK("card_mapping"."card_type" IN ('opening_deviation')),
	CONSTRAINT "card_mapping_reference_source_check" CHECK("card_mapping"."reference_source" IN ('book', 'engine')),
	CONSTRAINT "card_mapping_trigger_check" CHECK("card_mapping"."trigger" IN ('mistake', 'habit'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `card_mapping_card_hash_unique` ON `card_mapping` (`card_hash`);--> statement-breakpoint
CREATE TABLE `games` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`external_id` text NOT NULL,
	`source` text NOT NULL,
	`pgn` text NOT NULL,
	`my_color` text NOT NULL,
	`result` text NOT NULL,
	`time_control` text,
	`played_at` text,
	`imported_at` text NOT NULL,
	`processed` integer DEFAULT false NOT NULL,
	`processed_at` text,
	`eco` text,
	`opening_name` text,
	`site_url` text,
	`opponent` text,
	`opening_outcome` text,
	`theory_exit_ply` integer,
	`theory_exit_by` text,
	`mistake_ply` integer,
	`trigger` text,
	`analysis_ms` integer,
	`card_mapping_id` integer,
	`last_error` text,
	FOREIGN KEY (`card_mapping_id`) REFERENCES `card_mapping`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "games_source_check" CHECK("games"."source" IN ('lichess', 'chesscom', 'manual')),
	CONSTRAINT "games_my_color_check" CHECK("games"."my_color" IN ('white', 'black')),
	CONSTRAINT "games_opening_outcome_check" CHECK("games"."opening_outcome" IS NULL OR "games"."opening_outcome" IN ('bad_deviation', 'no_mistake', 'no_user_moves')),
	CONSTRAINT "games_unprocessed_without_outcome_check" CHECK("games"."processed" = 1 OR "games"."opening_outcome" IS NULL),
	CONSTRAINT "games_theory_exit_by_check" CHECK("games"."theory_exit_by" IS NULL OR "games"."theory_exit_by" IN ('user', 'opponent')),
	CONSTRAINT "games_trigger_check" CHECK("games"."trigger" IS NULL OR "games"."trigger" IN ('mistake', 'habit'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `games_external_id_source_unique` ON `games` (`external_id`,`source`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value_json` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sync_state` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source` text NOT NULL,
	`username` text NOT NULL,
	`last_synced_at` text,
	`last_game_external_id` text,
	CONSTRAINT "sync_state_source_check" CHECK("sync_state"."source" IN ('lichess', 'chesscom'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sync_state_source_username_unique` ON `sync_state` (`source`,`username`);