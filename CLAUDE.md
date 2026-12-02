# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Project

opening2anki is a self-hosted, single-user tool: it imports the user's chess games (Lichess, Chess.com, PGN files), finds the user's **first mistake in the opening** (judged against the Lichess Masters database or, where no theory exists, Stockfish) and creates **one Anki card per mistake or recurring inaccuracy** via AnkiConnect, on which the user plays the move on an interactive board, and retires cards (suspends them) once the user plays the correct move in 3 games in a row. FastAPI backend + React dashboard, SQLite storage. Reviewing happens in Anki itself; the app never implements its own review or scheduling UI.

It is shared as an open-source GitHub project: every user installs it locally and runs it against their own Anki (with AnkiConnect) and Stockfish. It is deliberately not a hosted or multi-user service.

### Module map (target layout)

- `backend/opening2anki/config.py`, `db/` - settings, SQLModel models, session, migrations
- `backend/opening2anki/positions.py` - position normalisation (cache keys, card identity)
- `backend/opening2anki/importer/` - PGN import, opening classification
- `backend/opening2anki/opening_book/` - `OpeningBookProvider` interface, Lichess Masters provider + cache
- `backend/opening2anki/analysis/` - Stockfish wrapper (`engine_analyzer.py`), first-mistake detection (`deviation_detector.py`)
- `backend/opening2anki/cards/` - card content, AnkiConnect client, card lifecycle
- `backend/opening2anki/pipeline.py` - processing run
- `backend/opening2anki/sync/` - Lichess / Chess.com clients, sync service
- `backend/opening2anki/api/`, `main.py`, `cli.py` - REST API, app, command line
- `board/` - shared chess board module (framework-free TypeScript): interactive board on the Anki cards (bundled to `anki/media/_o2a_board.js`) and read-only board in the dashboard
- `frontend/` - React dashboard

Details per module are in the corresponding change's `design.md`.

The full plan lives in OpenSpec: `openspec/changes/` (planned work) and `openspec/specs/` (implemented behaviour). Specs are the source of truth for behaviour; read the relevant spec and design before changing code.

## Workflow (OpenSpec, one change at a time)

Implement the changes strictly in this order; each builds on the previous ones:

1. `setup-project-tooling` - rename, license, uv, ruff, CI
2. `add-persistence` - settings, core SQLite schema, Alembic
3. `add-game-import` - PGN import, opening names, eligibility
4. `add-opening-book` - Lichess Masters provider + cache
5. `add-engine-analysis` - Stockfish wrapper + evaluation cache
6. `add-deviation-detection` - first mistake / habit rule (pure)
7. `add-card-generation` - card content, images, note type
8. `add-anki-integration` - AnkiConnect, pending cards
9. `add-game-processing` - processing run + CLI (milestone: usable via CLI)
10. `add-platform-sync` - Lichess / Chess.com sync
11. `add-card-lifecycle` - mastery, learned/suspend, relapse, dismiss
12. `add-rest-api`
13. `add-dashboard-core` - frame, first start, overview, settings
14. `add-dashboard-insights` - games, game detail, statistics
15. `add-distribution` - single command, start files, docs
16. `add-release-pipeline` - automated releases

Per change:

1. Create a branch from up-to-date `main`: `change/<change-name>` (e.g. `change/add-project-foundation`).
2. Implement with `/openspec-apply-change <change-name>`; tick tasks in `tasks.md` as they are done. Every task states how it is verified - run that verification.
3. If implementation reveals that a spec or design is wrong, update the change artifacts (`/openspec-update-change`) instead of silently diverging.
4. When all tasks are done: `/openspec-archive-change <change-name>` on the same branch, so `openspec/specs/` is updated in the same PR.
5. Open a PR to `main`; merge with **squash** and a conventional-commit title (e.g. `feat: add game import and opening book`). Release versions are derived from these titles.

Never work on two changes in one branch. Do not push directly to `main` except for small housekeeping (docs, OpenSpec planning edits).

## Commands

```bash
# Backend (Python toolchain: uv; run from backend/)
cd backend
uv sync                       # installs Python if needed, project + dev group, from uv.lock
uv run ruff check . && uv run ruff format --check .
uv run pytest --cov            # branch coverage, fails below 85 %
uv add <pkg> / uv add --dev <pkg>   # add dependencies; commit pyproject.toml + uv.lock

# Frontend (from phase 8 on)
cd frontend && npm ci && npm run lint && npm run lint:style && npm run typecheck && npm run test -- --coverage && npm run build

# Shared board module (from add-card-generation on); commit the rebuilt bundle in anki/media/
cd board && npm ci && npm test && npm run build

# End-to-end (from add-dashboard-core on; needs Stockfish)
cd e2e && npm ci && npx playwright install chromium firefox && npm run e2e
npm run e2e:update            # only for intentional visual changes; review the image diffs

# OpenSpec
npm install -g @fission-ai/openspec
openspec list
openspec validate --all --strict
```

Before every commit: `uv run ruff check`, `uv run ruff format --check` and `uv run pytest --cov` must pass (frontend changes: the frontend checks and `npm run e2e` too); `openspec validate --all --strict` must pass when OpenSpec files changed.

## Conventions

- **Python tooling**: uv only (no pip/venv instructions); `uv.lock` is committed and CI runs `uv sync --locked`.
- **Language**: code, comments, docs, OpenSpec artifacts and UI texts in English.
- **Commits**: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`); `feat!:` or `BREAKING CHANGE:` for breaking changes.
- **Commit authorship**: commits are authored as `Simon Felix Wenzel <120056448+Wefesi@users.noreply.github.com>`. Do not add `Co-Authored-By` trailers, `Claude-Session` links or any other AI attribution lines to commits or PR descriptions.
- **Windows first**: the main user develops on Windows. Use `pathlib`, no shell-specific scripts in the app, read files as UTF-8 (PGN: cp1252 fallback), find `stockfish.exe` via PATH. CI runs on Windows and Ubuntu.
- **Tests with every task**: each task lands its own tests; CI enforces coverage (backend 85 % total / 90 % of changed lines, frontend 70 % / 80 %) and runs Playwright E2E tests (Chromium + Firefox, visual baselines and axe checks in light and dark mode); network (Lichess, Chess.com, AnkiConnect) is mocked; Stockfish-dependent tests use the skip marker.
- **Visual design**: all UI and card styling follows `docs/design.md` (printed chess opening book look, light and dark mode, no generic "AI look": no gradients, glassmorphism, emoji decoration, soft-shadow card grids or unmodified component-library defaults). Only the colour tokens and fonts defined there are used; the frontend CI style check enforces the mechanical rules.
- **User-facing text** (UI, card texts, README, docs): follows the writing rules in `docs/design.md` (short, factual, no marketing language or typical AI phrasing).
- **Extensibility (future own trainer / hosted multi-user version)**: cards reach Anki only through the `CardTarget` interface (v1: `AnkiTarget`); DB sessions and user settings are always passed in (dependencies, parameters, settings snapshot), never module-level globals; the dashboard uses the shared `board/` module, no second board implementation.
- **Database access only through SQLModel** classes in `backend/opening2anki/db/models.py`; they are the single schema definition. No raw SQL in application code, no hand-written schema file.
- **Every model change ships with an Alembic migration** (`cd backend && uv run alembic revision --autogenerate -m "..."`, review the generated file, SQLite batch mode is enabled) and an updated `docs/db_schema.md`. Tests fail if the migrations or the docs do not match the models. The app applies migrations automatically on start (after backing up the DB file).

## Hard rules

- AnkiConnect changes are limited to: adding notes, adding missing note-type fields, storing/replacing opening2anki's own media files (board images, `_o2a_board.js` / `_o2a_board.css`), and suspending/unsuspending opening2anki cards for mastery (learned / relapse). Never change scheduling intervals, review history, note contents or tags; never delete notes.
- At most **one card per game**: the first card event within the opening window (`max_opening_ply`, default 30): a mistake (>= 50 cp) or a habit (the same inaccuracy of 30-49 cp in the same position for the 2nd time). Never generate middlegame/endgame cards.
- The Lichess API token comes only from `.env` / environment. Never store it in the DB, return it from the API, log it, or commit it.
- Personal repertoire support and background scheduling are out of scope for v1.
