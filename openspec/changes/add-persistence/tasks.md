# Tasks

## 1. Configuration

- [ ] 1.1 Add `pydantic-settings` and `platformdirs` (`uv add`); implement the bootstrap `Settings` class and cached `get_settings()` (database URL defaulting to the per-user data folder, Stockfish path, engine threads/hash, AnkiConnect URL, Lichess token as `SecretStr`); verify `tests/test_config.py`: defaults without `.env` (incl. data-folder path, created on demand), overrides with `.env`, token absent from `repr(get_settings())`
- [ ] 1.2 Rewrite `backend/.env.example` with every bootstrap key plus the optional seed keys (`LICHESS_USERNAME`, `CHESSCOM_USERNAME`), each commented; verify every `Settings` field appears in it

## 2. Persistence core

- [ ] 2.1 Add `sqlmodel`; implement SQLModel entities `Game`, `CardMapping`, `SyncState`, `Setting` per design.md; verify `SQLModel.metadata.create_all` on a temp DB creates the four tables (fast path for unit tests)
- [ ] 2.2 Implement `session.py`: engine from `DATABASE_URL`, `PRAGMA foreign_keys=ON` and `journal_mode=WAL` listener, `get_session()` generator; verify a test reading both PRAGMAs
- [ ] 2.3 Write `tests/test_db.py`: game round trip, duplicate `(source, external_id)` raises `IntegrityError`, duplicate `card_hash` raises, two games linking one card, deleting the source game nulls `source_game_id`, duplicate sync cursor raises; verify `uv run pytest` passes

## 3. Migrations

- [ ] 3.1 Add `alembic`; migrations package `backend/opening2anki/db/migrations/` (package data), `env.py` with `render_as_batch=True` and `SQLModel.metadata`, `script.py.mako` importing `sqlmodel`, developer `alembic.ini`; autogenerate and review `0001_initial`; verify `uv run alembic upgrade head` creates all tables on an empty DB
- [ ] 3.2 Implement idempotent `init_db()`: backup copy of an existing DB with pending migrations, `upgrade head` from code, settings seeding, clear error naming the backup on failure; verify tests: first start, second start (no backup, no change), simulated older DB upgraded with data kept and backup created, failing migration stops with backup name
- [ ] 3.3 Add guard tests in `tests/test_migrations.py`: (a) empty DB upgraded to head matches `SQLModel.metadata` (Alembic `compare_metadata`), (b) every table/column appears in `docs/db_schema.md`; verify both fail when a model column is added without migration / documentation

## 4. User settings

- [ ] 4.1 Implement user settings access on the `settings` table (defaults registry for all project settings, read all, validated update incl. cross-field rules, seeding from env on first start); verify tests for defaults, env seeding, DB-wins-after-seeding and rejection of invalid values with field names (incl. inaccuracy >= mistake threshold and depth ordering)

## 5. Documentation and cleanup

- [ ] 5.1 Delete `backend/opening2anki/db/schema.sql`; rewrite `docs/db_schema.md` for the core schema (incl. `alembic_version`, note that feature tables are added by later migrations); verify `grep -r schema.sql` finds nothing and the docs guard test passes
