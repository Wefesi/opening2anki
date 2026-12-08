# Tasks

## 1. Configuration

- [x] 1.1 Add `zod`, `dotenv`, `env-paths`, `pino`; implement `loadBootstrapSettings()` (zod schema; `DATABASE_PATH` defaulting to the per-user data folder, Stockfish path, engine threads/hash, AnkiConnect URL, Lichess token as a redacted secret) and the pino logger with redaction; verify `test/config.test.ts`: defaults without `.env` (incl. data-folder path, created on demand), overrides with `.env`, token absent from `JSON.stringify`, `util.inspect` and log output
- [x] 1.2 Rewrite `backend/.env.example` with every bootstrap key plus the optional seed keys (`LICHESS_USERNAME`, `CHESSCOM_USERNAME`), each commented; verify a test that every schema key appears in it

## 2. Persistence core

- [x] 2.1 Add `better-sqlite3`, `drizzle-orm` and dev `drizzle-kit`; implement `schema.ts` (`games`, `card_mapping`, `sync_state`, `settings`) and `openDatabase()` with the PRAGMAs; verify a test reading both PRAGMAs on a temp DB
- [x] 2.2 Write `test/db.test.ts`: game round trip, duplicate `(source, external_id)` rejected, duplicate `card_hash` rejected, two games linking one card, deleting the source game nulls `source_game_id`, duplicate sync cursor rejected; verify `npm test -w backend` passes

## 3. Migrations

- [x] 3.1 Configure drizzle-kit (`drizzle.config.ts`), generate and review the first migration; verify it creates all tables on an empty DB
- [x] 3.2 Implement `initDatabase()` (backup of an existing DB with pending migrations, migrate, seed settings, error naming the backup); verify tests: first start, second start (no backup, no change), older DB migrated with data kept and backup created, failing migration stops with backup name
- [x] 3.3 Add guard checks: CI step `drizzle-kit generate` must not create a new migration, test comparing a migrated DB with the schema, test that every table/column appears in `docs/db_schema.md`; verify each fails when a column is added without migration / documentation

## 4. User settings

- [x] 4.1 Implement user settings (zod schema with defaults as registry, read all, validated update incl. cross-field rules, seeding from env on first start), always passed via `AppContext`; verify tests for defaults, env seeding, DB-wins-after-seeding and rejection of invalid values with field names (incl. inaccuracy >= mistake threshold and depth ordering)

## 5. Documentation and cleanup

- [x] 5.1 Rewrite `docs/db_schema.md` (the old `schema.sql` was removed with the Python backend in change 1) for the core schema (incl. the migrations table and a note that feature tables are added by later migrations); verify `git grep schema.sql` finds nothing and the docs guard test passes
