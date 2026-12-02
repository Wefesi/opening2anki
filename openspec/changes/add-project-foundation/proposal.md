# Proposal

## Why

The repository contains only placeholders and a reference SQL schema; every later phase (import, analysis, cards, sync, API, UI) needs a working database layer, a settings model and a CI safety net first. The project also still carries the old "opening-trainer" name and an incomplete license, which should be settled before any real code lands.

## What Changes

- Rename the project consistently to `opening2anki`: Python distribution and import package (`backend/app` -> `backend/opening2anki`), FastAPI title, frontend package name, Anki note type name, default database file name.
- Complete the MIT `LICENSE` (full text, copyright holder "Simon Felix Wenzel").
- Introduce a two-tier configuration: bootstrap settings (paths, URLs, secrets) from environment / `.env`, and user-tunable settings persisted in a `settings` table seeded with defaults.
- Implement the SQLite persistence layer with SQLModel entities for games, opening cache, card mappings, sync cursors and settings.
- Manage the schema with **Alembic** migrations, applied automatically on start (with a backup of the existing database file first).
- **BREAKING** (repository only): delete the hand-written `schema.sql`; the SQLModel classes are the single schema definition, `docs/db_schema.md` the human-readable reference.
- Extend the game record with the analysis outcome (`opening_outcome`), where theory ended (`theory_exit_ply`, `theory_exit_by`), the ply of the user's first mistake (`mistake_ply`) and a link to the card it produced or repeated (`card_mapping_id`).
- Store on each card whether its reference move came from master theory or from the engine (`reference_source`).
- Add an `engine_cache` table for persistent engine evaluations.
- Store the ECO code next to the normalised opening name of each game.
- Allow a mistake (card) to be dismissed as a false positive and restored again.
- Store the database by default in the per-user application data folder instead of the working directory.
- Two thresholds: mistakes from 50 cp, inaccuracies from 30 cp; staged engine depths 12 / 18 / 22; habit repeat count 2; mastery streak 3.
- Store recorded inaccuracies (for the habit rule), the trigger of each card (mistake or habit), the card lifecycle (active, learned, dismissed) with mastery streak, relapses and Anki suspension state, and an event log per card for statistics.
- Track whether a card is still pending upload to Anki.
- **BREAKING** (reference schema only): drop the optional `repertoires` / `repertoire_entries` tables and the `repertoire_deviation` card type; personal repertoires are out of scope for v1.
- Remove repertoire placeholders (`importer/repertoire_loader.py`, `RepertoireBrowser.tsx`, `RepertoireTree.tsx`) and the scheduler mention from the docs.
- Manage the Python toolchain with **uv**: dependencies and dev tools in `pyproject.toml` (dependency groups), a committed `uv.lock`, and a pinned Python version in `.python-version`.
- Add a GitHub Actions CI workflow running lint and tests on Windows and Ubuntu.

## Capabilities

### New Capabilities
- `configuration`: Bootstrap settings from the environment, user-tunable settings with defaults and validation, secret handling.
- `persistence`: Local SQLite storage of games, analysis outcomes, cards, opening cache, sync cursors and settings, including uniqueness and integrity rules.
- `ci`: Automated lint and test checks on every push and pull request.

### Modified Capabilities
<!-- none: no specs exist yet -->

## Impact

- Code: `backend/opening2anki/{config.py,db/models.py,db/session.py,db/migrations/}`, removal of `db/schema.sql`, `backend/pyproject.toml`, `backend/.env.example`, `backend/tests/test_db.py`, `backend/tests/test_config.py`.
- Repo: `backend/uv.lock`, `backend/.python-version`, `LICENSE`, `README.md`, `docs/db_schema.md`, `docs/project_overview.md`, `frontend/package.json`, `anki/note_type.json`, `.github/workflows/ci.yml`.
- Dependencies: `sqlmodel`, `alembic`, `pydantic-settings`, `platformdirs`; dev: `pytest`, `ruff`.
