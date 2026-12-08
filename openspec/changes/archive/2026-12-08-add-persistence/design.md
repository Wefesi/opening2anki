# Design

## Context

See proposal.md. After `setup-project-tooling` the TypeScript `backend/` workspace exists with an empty source tree; the old `schema.sql` and `docs/db_schema.md` describe an older, partly obsolete schema. The user develops on Windows; macOS and Linux must work as well.

## Goals / Non-Goals

**Goals:**
- A stable settings and DB API that later changes build on.
- Safe schema evolution: later changes add their tables through migrations without losing user data.

**Non-Goals:**
- Feature tables owned by later changes (`opening_cache`, `engine_cache`, `inaccuracies`, `card_events`, card lifecycle columns).
- Down migrations in the app: the app only ever migrates forward; rollback = restore the automatic backup.

## Decisions

### No global single-user state (prepared for a future multi-user version)
The database handle and user settings are always passed in (an `AppContext` object created at start, function parameters, request decorations in the API, a settings snapshot per run), never read from module-level singletons. Only the bootstrap settings (`loadBootstrapSettings()`) are process-wide. A later `user_id` can then be added by migration and threaded through the same parameters without restructuring.

### Two-tier configuration
- **Bootstrap settings** (read from environment and `backend/.env` via dotenv, validated with a zod schema): `DATABASE_PATH`, `STOCKFISH_PATH`, `ENGINE_THREADS`, `ENGINE_HASH_MB`, `ANKICONNECT_URL`, `LICHESS_API_TOKEN` (later changes add base URLs). Changing them requires a restart. They are never written by the app. Defaults: database in the per-user data folder (below), Stockfish `stockfish` on PATH, 1 engine thread, 128 MB hash, AnkiConnect `http://localhost:8765`, no token. The token is wrapped so that it never appears in `JSON.stringify`, `util.inspect` or logs (pino redaction).
- **User settings** (table `settings`, key -> JSON value): `lichess_username`, `chesscom_username`, `mistake_threshold_cp` (50), `inaccuracy_threshold_cp` (30), `habit_repeat_count` (2), `mastery_streak` (3), `quick_check_depth` (12), `engine_depth` (18), `verify_depth` (22), `verify_margin_cp` (15), `min_master_games` (10), `max_opening_ply` (30), `anki_deck_name` ("opening2anki"), `time_controls` (["rapid","classical"]), `initial_sync_games` (20). Defined once as a zod schema with defaults; updates are validated with the same schema plus cross-field rules.
- Valid ranges: thresholds 1-1000, depths 1-40, verification margin 0-100, habit repeat count 2-10, mastery streak 1-10, minimum master games 1-10000, maximum opening ply 2-100, initial sync size 0-500; cross-field rules in the configuration spec; the time controls list must not contain duplicates; unknown setting keys are rejected.
- On first start, missing user settings are seeded from same-named environment variables if present (e.g. `LICHESS_USERNAME`), otherwise from the defaults. Afterwards the DB is authoritative.
- Alternative (write back to `.env`) rejected: rewriting a user-edited file is fragile and mixes secrets with UI state.

### Tables (core domain, `backend/src/db/schema.ts`)
- `games`: `id`, `external_id` (NOT NULL), `source` (`lichess` | `chesscom` | `manual`), `pgn`, `my_color`, `result`, `time_control`, `played_at`, `imported_at`, `processed`, `processed_at`, `eco`, `opening_name`, `site_url`, `opponent`, `opening_outcome` (`bad_deviation` | `no_mistake` | `no_user_moves`), `theory_exit_ply`, `theory_exit_by` (`user` | `opponent`), `mistake_ply` (ply of the card event), `trigger` (`mistake` | `habit`), `analysis_ms`, `card_mapping_id` (FK -> `card_mapping.id`, `ON DELETE SET NULL`), `last_error`; analysis columns nullable; UNIQUE(`external_id`, `source`).
- `card_mapping`: `id`, `card_hash` (unique), `card_type` (only `opening_deviation`), `anki_note_id` (NULL = pending upload), `source_game_id` (FK -> games, `ON DELETE SET NULL`; first game that produced the card), `fen`, `correct_move`, `played_move`, `deviation_ply`, `centipawn_loss`, `eval_before_cp`, `eval_after_cp`, `master_stats_json`, `reference_source` (`book` | `engine`), `trigger` (`mistake` | `habit`), `also_fine_json`, `created_at`, `last_synced_at`.
- `sync_state`: `id`, `source`, `username`, `last_synced_at`, `last_game_external_id`; UNIQUE(`source`, `username`).
- `settings`: `key` (PK), `value_json`, `updated_at`.
- Timestamps stored as ISO-8601 UTC text.
- Enum columns (`source`, `my_color`, `opening_outcome`, `theory_exit_by`, `trigger`, `card_type`, `reference_source`) have CHECK constraints; an unprocessed game cannot have an `opening_outcome`.
- Removed: `opening_cache` from the old reference schema (re-added by the opening book change), `repertoires`, `repertoire_entries`.

### Default database location
`DATABASE_PATH` defaults to `opening2anki.db` in the per-user data folder from `env-paths("opening2anki", {suffix: ""}).data`: Windows `%LOCALAPPDATA%\opening2anki\Data\`, macOS `~/Library/Application Support/opening2anki/`, Linux `$XDG_DATA_HOME/opening2anki/` (`~/.local/share/...`). The folder is created on start. An explicit `DATABASE_PATH` wins. The resolved path is exposed read-only to the API/dashboard.

### SQLite connection setup
`openDatabase(path)` creates a better-sqlite3 connection with `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` (dashboard reads while a sync writes) and wraps it in a Drizzle instance. better-sqlite3 is synchronous; long async work (engine, network) never happens inside a transaction - results are computed first and written in a short synchronous transaction.

### Migrations with drizzle-kit (decided with the user: automatic, with backup)
- `drizzle-kit generate` creates SQL migrations from `schema.ts` into `backend/drizzle/` (committed, shipped with the app); every schema change ships its reviewed migration. drizzle-kit is a dev dependency only; the app uses the runtime migrator of drizzle-orm. `backend/drizzle.config.ts` gives paths relative to the working directory with forward slashes (drizzle-kit breaks on absolute Windows paths), so it works from the repo root and from `backend/`.
- `initDatabase()` = if the DB file exists and has pending migrations: copy it to `opening2anki.db.bak-<last migration>-<timestamp>` -> apply migrations (each in a transaction) -> seed settings. On failure: stop with an error naming the backup.
- Guard checks: (a) CI runs `drizzle-kit generate` and fails if it would create a new migration (schema changed without migration); (b) a test migrates an empty DB and compares its tables/columns (`PRAGMA table_info`) with the Drizzle schema; (c) a test checks that every table and column appears in `docs/db_schema.md`.
- Alternative "push schema on start without migrations" rejected: existing databases (the user's own data from the CLI milestone on, other users after release) would be altered unpredictably.

### No hand-written schema.sql (decided with the user)
`schema.sql` is deleted: `schema.ts` is the single schema definition; `docs/db_schema.md` stays as the human-readable reference.

## Risks / Trade-offs

- [better-sqlite3 is a native module] -> Prebuilt binaries for Windows, macOS and Linux on Node 24 LTS; CI covers Windows, macOS and Linux; release zips are built per OS.
- [A migration fails on a user's database] -> Automatic backup copy before migrating; the error message names the backup file.
- [Settings seeded once from env] -> README and the settings page state that the DB wins after first start.
