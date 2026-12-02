# Design

## Context

See proposal.md for motivation. The backend is a FastAPI skeleton with an empty `models.py`; `schema.sql` and `docs/db_schema.md` describe the intended tables but disagree (repertoire tables only in the docs). The user develops on Windows; macOS and Linux must work as well.

## Goals / Non-Goals

**Goals:**
- One importable Python package `opening2anki` with a stable settings and DB API that later phases build on.
- A schema that already covers everything later phases need, so later changes do not migrate tables.

**Non-Goals:**
- Schema migrations tooling (Alembic). v1 creates tables idempotently; a migration tool can be introduced once a released schema has to change.
- Personal repertoire support.

## Decisions

### Package layout: rename `backend/app` to `backend/opening2anki`
A generic top-level package named `app` collides easily once installed into an environment. The package is renamed and the console entry point `opening2anki` points into it. Alternative (keep `app`, rename only the distribution) rejected: inconsistent with "opening2anki everywhere".

### Python toolchain: uv
- `backend/pyproject.toml` is a standard PEP 621 project (build backend `hatchling`), so it stays installable with plain pip as well.
- Dev tools in a PEP 735 dependency group `dev` (`pytest`, `ruff`, later `responses`, `httpx`); `uv sync` installs project + dev group into `backend/.venv`.
- `backend/uv.lock` is committed for reproducible installs; CI uses `uv sync --locked` so an outdated lockfile fails.
- `backend/.python-version` pins the development Python (3.12); `requires-python = ">=3.11"`. uv downloads that Python automatically if it is missing, so neither the developer nor end users install Python manually.
- Commands run through `uv run` (`uv run pytest`, `uv run ruff check`, `uv run opening2anki ...`), no manual venv activation.
- Alternative pip + venv rejected: manual Python install and activation steps, no lockfile.

### Two-tier configuration
- **Bootstrap settings** (`pydantic-settings`, read from environment and `backend/.env`): `DATABASE_URL`, `STOCKFISH_PATH`, `ENGINE_THREADS`, `ENGINE_HASH_MB`, `ANKICONNECT_URL`, `LICHESS_API_TOKEN`. Changing them requires a restart. They are never written by the app.
- **User settings** (table `settings`, key -> JSON value): `lichess_username`, `chesscom_username`, `deviation_threshold_cp` (50), `engine_depth` (18), `min_master_games` (10), `max_opening_ply` (30), `quick_check_depth` (10), `deep_check_min_loss_cp` (30), `anki_deck_name` ("opening2anki"), `time_controls` (["rapid","classical"]), `initial_sync_games` (20).
- On first start, missing user settings are seeded from same-named environment variables if present (e.g. `LICHESS_USERNAME`), otherwise from the defaults. Afterwards the DB is authoritative.
- Alternative (write back to `.env`) rejected: rewriting a user-edited file is fragile and mixes secrets with UI state.

### Tables
- `games`: as in `schema.sql` plus `eco`, `opening_name`, `site_url`, `opponent`, `opening_outcome` (`bad_deviation` | `no_mistake` | `no_user_moves`, nullable until processed), `theory_exit_ply` (nullable), `theory_exit_by` (`user` | `opponent`, nullable), `mistake_ply` (nullable), `card_mapping_id` (FK -> `card_mapping.id`, `ON DELETE SET NULL`), `last_error` (nullable text). `external_id` becomes NOT NULL.
- `card_mapping`: as in `schema.sql` plus `reference_source` (`book` | `engine`), `also_fine_json` (alternative moves below the threshold), `dismissed_at` (nullable; set = dismissed as false positive); `card_type` only `opening_deviation`; `anki_note_id IS NULL` means "pending upload". `source_game_id` stays the first game that produced the card.
- `engine_cache`: `fen`, `depth`, `moves_key`, `result_json`, `created_at`; UNIQUE(`fen`, `depth`, `moves_key`).
- `opening_cache`, `sync_state`: unchanged.
- `settings`: `key TEXT PRIMARY KEY`, `value_json TEXT NOT NULL`, `updated_at TEXT NOT NULL`.
- `repertoires`, `repertoire_entries`: removed.

### Default database location
`DATABASE_URL` defaults to a file `opening2anki.db` in the per-user data folder from `platformdirs.user_data_dir("opening2anki", appauthor=False)`: Windows `%APPDATA%\opening2anki\` (roaming), macOS `~/Library/Application Support/opening2anki/`, Linux `$XDG_DATA_HOME/opening2anki/` (`~/.local/share/...`). The folder is created on start. Rationale: independent of the working directory (start files, updates, re-clones). An explicit `DATABASE_URL` still wins. The resolved path is exposed read-only to the API/dashboard.

### SQLite connection setup
Engine created from `DATABASE_URL`; a `connect` listener sets `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` (dashboard reads while a sync writes). `init_db()` = `SQLModel.metadata.create_all` + settings seeding; idempotent.

### schema.sql remains a reference
`schema.sql` is maintained by hand and checked by a test that compares table and column names against `SQLModel.metadata`, so drift fails CI.

### CI
GitHub Actions matrix `windows-latest` + `ubuntu-latest`, Python 3.11 and 3.13: `astral-sh/setup-uv` (with cache), `uv sync --locked --python <matrix version>`, `uv run ruff check`, `uv run ruff format --check`, `uv run pytest`. Ubuntu installs Stockfish via apt so engine tests run there; on Windows they are skipped by the Stockfish-missing marker introduced in the engine phase. macOS is left out to keep CI fast; added later if needed.

## Risks / Trade-offs

- [No migrations] -> Any schema change after v0.1.0 needs a manual migration; acceptable before the first release, revisit then.
- [Settings seeded once from env] -> Users may edit `.env` later and wonder why nothing changes; README and the settings page state that the DB wins after first start.
- [Package rename touches every path] -> Done first, before real code exists, so the cost is minimal.
