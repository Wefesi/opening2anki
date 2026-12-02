# Proposal

## Why

Every later change stores or reads data and needs settings. This change provides the configuration model (bootstrap settings and secrets from the environment, user-tunable settings in the database) and the SQLite persistence layer with migrations, so that features can add their own tables safely and the user's data survives updates.

Order: change 2 of 16. Depends on `setup-project-tooling`.

## What Changes

- Two-tier configuration: bootstrap settings (paths, URLs, secrets) from environment / `.env`, and user-tunable settings in a `settings` table seeded with defaults (central registry for all settings of the project).
- Database stored by default in the per-user application data folder instead of the working directory.
- SQLite persistence with SQLModel entities for the core domain: `games` (incl. analysis outcome, theory exit, card event, ECO/opening name), `card_mapping` (card identity, Anki note id / pending, reference source, trigger, also-fine moves), `sync_state`, `settings`.
- **Alembic** migrations applied automatically on start, with a backup of the existing database file first; guard tests that models, migrations and `docs/db_schema.md` match.
- **BREAKING** (repository only): delete the hand-written `schema.sql` and the reference tables `repertoires` / `repertoire_entries` and card type `repertoire_deviation`.
- Feature tables are added later by their owning changes, each with its own migration: `opening_cache` (opening book), `engine_cache` (engine analysis), `inaccuracies` (game processing), card lifecycle columns and `card_events` (card lifecycle).

## Capabilities

### New Capabilities
- `configuration`: Bootstrap settings from the environment, user-tunable settings with defaults and validation, secret handling, default data location.
- `persistence`: Local SQLite storage of games, analysis outcomes, cards, sync cursors and settings, schema migrations and integrity rules.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/{config.py,db/models.py,db/session.py,db/migrations/}`, removal of `db/schema.sql`, `backend/.env.example`, `backend/tests/test_config.py`, `backend/tests/test_db.py`, `backend/tests/test_migrations.py`.
- Docs: `docs/db_schema.md`.
- Dependencies: `sqlmodel`, `alembic`, `pydantic-settings`, `platformdirs`.
