# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

## Project

opening2anki is a self-hosted, single-user tool: it imports the user's chess games (Lichess, Chess.com, PGN files), finds the user's **first mistake in the opening** (judged against the Lichess Masters database or, where no theory exists, Stockfish) and creates **one Anki card per mistake or recurring inaccuracy** via AnkiConnect, on which the user plays the move on an interactive board, and retires cards (suspends them) once the user plays the correct move in 3 games in a row. TypeScript end to end: Node.js backend (Fastify, Drizzle ORM on SQLite, chess.js) + React dashboard. Reviewing happens in Anki itself; the app never implements its own review or scheduling UI.

It is shared as an open-source GitHub project under the **MIT License** (anyone may use, modify and share it for any purpose, including commercially): every user installs it locally and runs it against their own Anki (with AnkiConnect) and Stockfish. v1 is deliberately not a hosted or multi-user service.

**Long-term goal:** make it easy for everyone to use, possibly as a public website, possibly funded by ads (e.g. Google AdSense). Consequences for today: only dependencies whose licences allow commercial use (see licence policy), keep the extensibility rules below, and before any hosting check the Lichess/Chess.com API terms for commercial use and the legal requirements (imprint, privacy policy, cookie consent).

### Module map (target layout, npm workspaces)

- `backend/src/config.ts`, `db/` (`schema.ts`, migrations in `backend/drizzle/`), `settings/` - bootstrap and user settings, Drizzle schema, migrations
- `backend/src/positions.ts` - position normalisation (cache keys, card identity)
- `backend/src/importer/` - PGN import (chess.js), opening classification
- `backend/src/opening_book/` - `OpeningBookProvider` interface, Lichess Masters provider + cache
- `backend/src/analysis/` - Stockfish UCI wrapper (`engine_analyzer.ts`), first-mistake detection (`deviation_detector.ts`)
- `backend/src/cards/` - card content, `CardTarget` / AnkiConnect, card lifecycle
- `backend/src/pipeline.ts` - processing run
- `backend/src/sync/` - Lichess / Chess.com clients, sync service
- `backend/src/api/`, `main.ts`, `cli.ts` - REST API (Fastify), app, command line (commander)
- `board/` - shared chess board module (framework-free TypeScript): interactive board on the Anki cards (bundled to `anki/media/_o2a_board.js`), read-only board in the dashboard, SVG rendering for card images
- `frontend/` - React dashboard
- `e2e/` - Playwright end-to-end tests and local mocks

Details per module are in the corresponding change's `design.md`.

The full plan lives in OpenSpec: `openspec/changes/` (planned work) and `openspec/specs/` (implemented behaviour). Specs are the source of truth for behaviour; read the relevant spec and design before changing code.

## Workflow (OpenSpec, one change at a time)

Implement the changes strictly in this order; each builds on the previous ones:

1. `setup-project-tooling` - TypeScript monorepo, Biome, Vitest, licence check, CI
2. `add-persistence` - settings, core SQLite schema (Drizzle), migrations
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
15. `add-distribution` - build, per-OS packages, start files, docs
16. `add-release-pipeline` - automated releases

Per change:

1. Create a branch from up-to-date `main`: `change/<change-name>` (e.g. `change/add-project-foundation`).
2. Implement with `/openspec-apply-change <change-name>`; tick tasks in `tasks.md` as they are done. Every task states how it is verified - run that verification.
3. If implementation reveals that a spec or design is wrong, update the change artifacts (`/openspec-update-change`) instead of silently diverging.
4. When all tasks are done: `/openspec-archive-change <change-name>` on the same branch, so `openspec/specs/` is updated in the same PR.
5. Open a PR to `main`; merge with **squash** and a conventional-commit title (e.g. `feat: add game import and opening book`). Release versions are derived from these titles.

**Never commit or archive a change until the user explicitly says so.** Implement and verify the tasks, then stop and wait; the user reviews first and decides when to commit and when to run `/openspec-archive-change`.

Never work on two changes in one branch. Do not push directly to `main` except for small housekeeping (docs, OpenSpec planning edits).

## Commands

```bash
# All workspaces (from the repo root; Node.js 24 LTS, see .nvmrc)
npm ci                         # install from package-lock.json
npx biome check .              # lint + format check (npx biome check --write . to fix)
npm run typecheck              # tsc in all workspaces
npm test                       # Vitest in all workspaces
npm run test:coverage -w backend   # branch coverage, fails below 85 %
npm run licenses               # licence allowlist check
npm install <pkg> -w <workspace>   # add a dependency; commit package.json + package-lock.json

# Backend during development
npm run cli -w backend -- <command>        # e.g. serve, import-pgn, sync (runs TypeScript via tsx)
npx drizzle-kit generate --config backend/drizzle.config.ts   # after every schema change; review the SQL

# Frontend (from add-dashboard-core on)
npm run lint:style -w frontend && npm run build -w frontend

# Shared board module (from add-card-generation on); commit the rebuilt bundle in anki/media/
npm test -w board && npm run build -w board

# End-to-end (from add-dashboard-core on; needs Stockfish)
npx playwright install chromium firefox && npm run e2e -w e2e
npm run e2e:update -w e2e      # only for intentional visual changes; review the image diffs

# Production build and package (from add-distribution on)
npm run build && node dist/app/opening2anki.mjs serve

# OpenSpec
npm install -g @fission-ai/openspec
openspec list
openspec validate --all --strict
```

Before every commit: `npx biome check .`, `npm run typecheck`, `npm test` and `npm run licenses` must pass (frontend changes: the frontend checks and the E2E tests too); `openspec validate --all --strict` must pass when OpenSpec files changed.

## Conventions

- **Toolchain**: TypeScript strict, Node.js 24 LTS (the only supported version), npm workspaces; `package-lock.json` is committed and CI runs `npm ci`. No Python in the project.
- **Licence policy** (details in `docs/licensing.md`): dependencies, bundled data, fonts and scripts must allow commercial use. Allowed: CC0-1.0, Unlicense, 0BSD, MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, PSF-2.0, Apache-2.0, BlueOak-1.0.0, CC-BY-4.0 (data, with attribution), OFL-1.1 (fonts). MPL-2.0 only for transitive dependencies or test tools, unmodified. Not allowed: GPL, AGPL, LGPL, SSPL, proprietary or unknown licences - except external programs the user installs separately and that run as separate processes (Stockfish, Anki/AnkiConnect). Prefer the most permissive option when choosing between equivalent packages. The CI licence check enforces the allowlist; every bundled third-party file keeps its licence file and is listed in the README.
- **Project licence**: MIT (`LICENSE`, SPDX `MIT` in every workspace `package.json`, all workspaces `private` so nothing is published to npm). Contributions are accepted under MIT (`CONTRIBUTING.md`, PR template checkbox).
- **Language**: code, comments, docs, OpenSpec artifacts and UI texts in English.
- **Commits**: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`); `feat!:` or `BREAKING CHANGE:` for breaking changes.
- **Commit authorship**: commits are authored as `Simon Felix Wenzel <120056448+Wefesi@users.noreply.github.com>`. Do not add `Co-Authored-By` trailers, `Claude-Session` links or any other AI attribution lines to commits or PR descriptions.
- **Windows first**: the main user develops on Windows. Use `node:path`/`node:url` for paths, no shell-specific scripts in the app, read files as UTF-8 (PGN: windows-1252 fallback), find `stockfish.exe` via PATH (`PATHEXT`). CI runs on Windows, macOS and Ubuntu.
- **Tests with every task**: each task lands its own tests; CI enforces coverage (backend 85 % total / 90 % of changed lines, frontend 70 % / 80 %) and runs Playwright E2E tests (Chromium + Firefox, visual baselines and axe checks in light and dark mode); network (Lichess, Chess.com, AnkiConnect) is mocked; Stockfish-dependent tests use the Vitest skip helper.
- **Visual design**: all UI and card styling follows `docs/design.md` (printed chess opening book look, light and dark mode, no generic "AI look": no gradients, glassmorphism, emoji decoration, soft-shadow card grids or unmodified component-library defaults). Only the colour tokens and fonts defined there are used; the frontend CI style check enforces the mechanical rules.
- **User-facing text** (UI, card texts, README, docs): follows the writing rules in `docs/design.md` (short, factual, no marketing language or typical AI phrasing).
- **Extensibility (future own trainer / hosted multi-user version)**: cards reach Anki only through the `CardTarget` interface (v1: `AnkiTarget`); the database handle and user settings are always passed in (`AppContext`, parameters, settings snapshot), never module-level singletons; the dashboard uses the shared `board/` module, no second board implementation.
- **Database access only through Drizzle ORM** with the schema in `backend/src/db/schema.ts` as the single schema definition. No raw SQL in application code (except PRAGMAs), no hand-written schema file. better-sqlite3 is synchronous: never await engine or network work inside a transaction.
- **Every schema change ships with a drizzle-kit migration** (`npx drizzle-kit generate`, review the SQL) and an updated `docs/db_schema.md`. CI fails if the schema, migrations or docs do not match. The app applies migrations automatically on start (after backing up the DB file).

## Hard rules

- AnkiConnect changes are limited to: adding notes, adding missing note-type fields, storing/replacing opening2anki's own media files (board images, `_o2a_board.js` / `_o2a_board.css`), and suspending/unsuspending opening2anki cards for mastery (learned / relapse). Never change scheduling intervals, review history, note contents or tags; never delete notes.
- At most **one card per game**: the first card event within the opening window (`max_opening_ply`, default 30): a mistake (>= 50 cp) or a habit (the same inaccuracy of 30-49 cp in the same position for the 2nd time). Never generate middlegame/endgame cards.
- The Lichess API token comes only from `.env` / environment. Never store it in the DB, return it from the API, log it, or commit it.
- No dependency outside the licence allowlist (CI-enforced).
- Personal repertoire support and background scheduling are out of scope for v1.
