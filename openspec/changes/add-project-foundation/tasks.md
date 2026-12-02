# Tasks

## 1. Rename and repository housekeeping

- [ ] 1.1 Rename `backend/app` to `backend/opening2anki`, set the distribution name `opening2anki` in `pyproject.toml`, update the FastAPI title, `frontend/package.json` name and `anki/note_type.json` name to "opening2anki Card"; verify `grep -ri "opening.trainer"` returns no hits
- [ ] 1.2 Replace `LICENSE` with the full MIT text, copyright "2026 Simon Felix Wenzel"; verify against the SPDX MIT template
- [ ] 1.3 Delete `backend/opening2anki/importer/repertoire_loader.py`, `frontend/src/pages/RepertoireBrowser.tsx`, `frontend/src/components/RepertoireTree.tsx`; verify no remaining imports reference them
- [ ] 1.4 Update `docs/project_overview.md` and `README.md` (no repertoire tables, no APScheduler, manual sync, new package path); verify by reading both files

## 2. Packaging and dependencies

- [ ] 2.1 Set up uv in `backend/`: PEP 621 `pyproject.toml` with hatchling, runtime dependencies (`fastapi`, `sqlmodel`, `pydantic-settings`, `platformdirs`) via `uv add`, dependency group `dev` (`pytest`, `ruff`) via `uv add --dev`, `.python-version` (3.12), committed `uv.lock`; verify `uv sync --locked` and `uv run pytest` succeed from a fresh clone on Windows without a preinstalled Python
- [ ] 2.2 Configure ruff (line length, import sorting) and run `ruff check` / `ruff format --check` cleanly on the existing code

## 3. Configuration

- [ ] 3.1 Implement the bootstrap `Settings` class and cached `get_settings()` (database URL defaulting to the per-user data folder via `platformdirs`, Stockfish path, engine threads/hash, AnkiConnect URL, Lichess token); verify with `tests/test_config.py` that defaults apply without `.env` (incl. the data-folder path, created on demand) and values are overridden with one
- [ ] 3.2 Rewrite `backend/.env.example` with every bootstrap key plus the optional seed keys (`LICHESS_USERNAME`, `CHESSCOM_USERNAME`), each commented; verify every `Settings` field appears in it
- [ ] 3.3 Implement user settings access (read all, validated update, defaults, seeding from env on first start) on top of the `settings` table; verify tests for defaults, env seeding, DB-wins-after-seeding and rejection of invalid values with field names
- [ ] 3.4 Ensure the token never appears in `repr`/logs (`SecretStr`); verify a test asserting the token value is absent from `repr(get_settings())`

## 4. Persistence

- [ ] 4.1 Implement SQLModel entities `Game`, `OpeningCache`, `EngineCache`, `CardMapping`, `SyncState`, `Setting` per design.md; verify `SQLModel.metadata.create_all` on a temp DB creates all six tables
- [ ] 4.2 Implement `session.py`: engine from `DATABASE_URL`, `PRAGMA foreign_keys=ON` and `journal_mode=WAL` listener, `get_session()` generator, idempotent `init_db()` including settings seeding; verify a test reading both PRAGMAs and running `init_db()` twice
- [ ] 4.3 Write `tests/test_db.py`: game round trip, duplicate `(source, external_id)` raises `IntegrityError`, duplicate `card_hash` raises, two games linking one card, deleting the source game nulls `source_game_id`, duplicate sync cursor raises, duplicate engine cache key raises, dismissing/restoring a card only toggles `dismissed_at`; verify `pytest` passes
- [ ] 4.4 Update `schema.sql` and `docs/db_schema.md` to the final model (new game and card columns, `settings` and `engine_cache` tables, no repertoire tables) and add a test comparing table/column names of `schema.sql` with `SQLModel.metadata`; verify the test passes and fails when a column is removed from `schema.sql`

## 5. Continuous integration

- [ ] 5.1 Add `.github/workflows/ci.yml` (push + pull_request to `main`; matrix windows-latest/ubuntu-latest x Python 3.11/3.13; `astral-sh/setup-uv`, `uv sync --locked`, `uv run ruff`, `uv run pytest`; Stockfish via apt on Ubuntu); verify a pushed branch shows green runs on both OSes
