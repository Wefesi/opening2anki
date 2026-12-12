# Database Schema (SQLite)

opening2anki keeps all data in one SQLite file, by default `opening2anki.db` in the per-user data folder (Windows `%LOCALAPPDATA%\opening2anki\Data`, macOS `~/Library/Application Support/opening2anki`, Linux `~/.local/share/opening2anki`); `DATABASE_PATH` overrides it.

The schema is defined once, in `backend/src/db/schema.ts` (Drizzle ORM). This page is the human-readable reference; a test fails when a table or column of the schema is missing here.

- Migrations are generated with `npx drizzle-kit generate --config backend/drizzle.config.ts` into `backend/drizzle/`, reviewed and committed. CI fails when the schema changed without a migration.
- On start the app applies pending migrations in one transaction. Before changing an existing file it copies it to `opening2anki.db.bak-<last applied migration>-<timestamp>`. A failed upgrade stops the app with an error naming that backup; to roll back, restore the backup.
- Foreign keys are enforced (`PRAGMA foreign_keys = ON`); the journal mode is WAL.
- Timestamps are ISO-8601 UTC text. Booleans are `0`/`1`.

Core tables come from the first migration; feature tables are added by migrations of the changes that own them: `opening_cache` (opening book), `engine_cache` (engine analysis), `inaccuracies` (game processing), card lifecycle columns and `card_events` (card lifecycle).

## games

One row per imported game and its opening analysis. Analysis columns stay empty until the game is processed.

| Column          | Type              | Description                                                                       |
| --------------- | ----------------- | --------------------------------------------------------------------------------- |
| id              | INTEGER (PK)      | Internal id                                                                       |
| external_id     | TEXT, not null    | Game id on the platform; for PGN imports an id derived from the game              |
| source          | TEXT, not null    | `lichess` \| `chesscom` \| `manual`                                               |
| pgn             | TEXT, not null    | Full PGN                                                                          |
| my_color        | TEXT, not null    | `white` \| `black`                                                                |
| result          | TEXT, not null    | `1-0` \| `0-1` \| `1/2-1/2` \| `*`                                                |
| time_control    | TEXT              | `ultrabullet` \| `bullet` \| `blitz` \| `rapid` \| `classical`                    |
| played_at       | TEXT              | When the game was played                                                          |
| imported_at     | TEXT, not null    | When the game was imported                                                        |
| processed       | INTEGER, not null | 1 once the opening analysis has run (default 0)                                   |
| processed_at    | TEXT              | When the analysis finished                                                        |
| eco             | TEXT              | ECO code                                                                          |
| opening_name    | TEXT              | Opening name                                                                      |
| site_url        | TEXT              | Link to the game on the platform                                                  |
| opponent        | TEXT              | Opponent's name                                                                   |
| opening_outcome | TEXT              | `bad_deviation` \| `no_mistake` \| `no_user_moves`; empty while unprocessed       |
| theory_exit_ply | INTEGER           | Ply at which the game left master theory                                          |
| theory_exit_by  | TEXT              | `user` \| `opponent`: who left theory                                             |
| mistake_ply     | INTEGER           | Ply of the card event                                                             |
| trigger         | TEXT              | `mistake` \| `habit`: what caused the card event                                  |
| analysis_ms     | INTEGER           | Processing time in milliseconds                                                   |
| card_mapping_id | INTEGER (FK)      | Card this game links to; `card_mapping.id`, set to empty when the card is deleted |
| last_error      | TEXT              | Last processing error                                                             |

**Constraints:** `UNIQUE(external_id, source)`; CHECK on the enum columns; an unprocessed game has no `opening_outcome`.

## card_mapping

One row per card identity. Several games may link to the same card.

| Column            | Type              | Description                                                                    |
| ----------------- | ----------------- | ------------------------------------------------------------------------------ |
| id                | INTEGER (PK)      | Internal id                                                                    |
| card_hash         | TEXT, unique      | Card identity (normalised position + correct move + card type)                 |
| card_type         | TEXT, not null    | `opening_deviation` (only type)                                                |
| anki_note_id      | INTEGER           | Anki note id; empty while the card is pending upload                           |
| source_game_id    | INTEGER (FK)      | First game that produced the card; `games.id`, empty when that game is deleted |
| fen               | TEXT, not null    | Position before the user's move                                                |
| correct_move      | TEXT, not null    | Move to play (from master theory or Stockfish)                                 |
| played_move       | TEXT, not null    | Move the user played                                                           |
| deviation_ply     | INTEGER, not null | Ply of the played move                                                         |
| centipawn_loss    | INTEGER           | Evaluation loss of the played move                                             |
| eval_before_cp    | INTEGER           | Evaluation before the played move                                              |
| eval_after_cp     | INTEGER           | Evaluation after the played move                                               |
| master_stats_json | TEXT              | Master database moves and statistics (JSON)                                    |
| reference_source  | TEXT, not null    | `book` \| `engine`: where the correct move came from                           |
| trigger           | TEXT, not null    | `mistake` \| `habit`                                                           |
| also_fine_json    | TEXT              | Other acceptable moves (JSON)                                                  |
| created_at        | TEXT, not null    | When the card was created                                                      |
| last_synced_at    | TEXT              | Last successful exchange with Anki                                             |

**Constraints:** `card_hash` unique; CHECK on `card_type`, `reference_source` and `trigger`.

## sync_state

One sync cursor per platform account.

| Column                | Type           | Description                   |
| --------------------- | -------------- | ----------------------------- |
| id                    | INTEGER (PK)   | Internal id                   |
| source                | TEXT, not null | `lichess` \| `chesscom`       |
| username              | TEXT, not null | Account name                  |
| last_synced_at        | TEXT           | Last sync                     |
| last_game_external_id | TEXT           | Newest game seen by that sync |

**Constraint:** `UNIQUE(source, username)`.

## settings

User settings, one row per key. Missing keys are added with their default (or a same-named environment variable such as `LICHESS_USERNAME`) on start; afterwards the database is authoritative. The keys, defaults and valid ranges are defined in `backend/src/settings/schema.ts`.

| Column     | Type           | Description   |
| ---------- | -------------- | ------------- |
| key        | TEXT (PK)      | Setting name  |
| value_json | TEXT, not null | Value as JSON |
| updated_at | TEXT, not null | Last change   |

## opening_cache

Answers of the Lichess Masters database, one row per position, so each position is fetched only once, also across restarts. The raw response is stored and the minimum master games rule is applied on read, so changing that setting needs no refetch. Failed lookups are never stored. There is no expiry; deleting rows forces a refetch.

| Column           | Type           | Description                                                           |
| ---------------- | -------------- | --------------------------------------------------------------------- |
| id               | INTEGER (PK)   | Internal id                                                           |
| fen              | TEXT, unique   | Normalised position: FEN without half-move clock and full-move number |
| master_data_json | TEXT, not null | Masters database response as JSON (moves with game and result counts) |
| fetched_at       | TEXT, not null | When the position was fetched                                         |

**Constraint:** `fen` unique.

## engine_cache

Stockfish search results, so an identical search is answered without running the engine, also across restarts. A search is identified by the position, the depth and the searched moves; a result of a deeper search is not reused for a shallower one. Scores are from the side to move. There is no expiry; deleting rows forces new searches.

| Column      | Type              | Description                                                                                                               |
| ----------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| id          | INTEGER (PK)      | Internal id                                                                                                               |
| fen         | TEXT, not null    | Normalised position: FEN without half-move clock and full-move number                                                     |
| depth       | INTEGER, not null | Search depth                                                                                                              |
| moves_key   | TEXT, not null    | Searched moves: sorted UCI moves separated by spaces, or `*<n>` for an unrestricted search with n lines (e.g. `*1`, `*5`) |
| result_json | TEXT, not null    | Evaluated moves, best first (JSON: move in UCI and SAN, score in centipawns, mate flag, principal variation)              |
| created_at  | TEXT, not null    | When the search ran                                                                                                       |

**Constraint:** `UNIQUE(fen, depth, moves_key)`.

## \_\_drizzle_migrations

Written by the drizzle-orm migrator: one row per applied migration. Not part of the Drizzle schema.

| Column     | Type         | Description                                   |
| ---------- | ------------ | --------------------------------------------- |
| id         | INTEGER (PK) | Internal id                                   |
| hash       | TEXT         | Hash of the migration SQL                     |
| created_at | NUMERIC      | Creation time of the migration (journal time) |

## Relationships

- `games.card_mapping_id` → `card_mapping.id`: at most one card per game; several games can link to one card.
- `card_mapping.source_game_id` → `games.id`: the game that first produced the card.
- Deleting a game never deletes a card.
