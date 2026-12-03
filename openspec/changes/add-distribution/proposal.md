# Proposal

## Why

opening2anki is meant to be used by other chess players on their own machines (and possibly later as a public website). Today running it needs a clone, npm and knowledge of the codebase. A ready-to-run package per operating system, double-click start files and clear setup documentation make it usable for others with nothing but Node.js, Stockfish and Anki installed.

Order: change 15 of 16. Depends on `add-dashboard-insights` (complete UI).

## What Changes

- `opening2anki serve` additionally serves the built dashboard, so one command and one URL run the whole app.
- Clear message when the dashboard has not been built yet (developer clones).
- Production build: the backend bundled with esbuild into one JavaScript file, the dashboard built with Vite, migrations, card board media and opening data alongside.
- Release packages per operating system (Windows, macOS, Linux zip) containing the build, the production dependencies for that system (incl. the native SQLite module) and the start file; users only need Node.js LTS.
- Double-click start files for Windows, macOS and Linux that check for Node.js, start the app and open the dashboard in the default browser; starting again while the app runs just opens the dashboard.
- README: pitch, features, prerequisites (Node.js LTS, Stockfish, Anki + AnkiConnect, optional Lichess token), installation per OS, configuration reference, first-sync workflow, troubleshooting, third-party components.
- End-to-end runs against the built app, and a smoke test on clean Windows and Linux environments (macOS best effort).

## Capabilities

### New Capabilities
- `distribution`: Release packages, single-command start, start files, supported platforms and setup documentation.

### Modified Capabilities
- `cli`: `opening2anki serve` also serves the dashboard, opens the browser by default and detects an already running instance.

## Impact

- Code: `backend/src/main.ts` (static files via `@fastify/static`), `backend/src/cli.ts` (`serve` browser handling via `open`), `scripts/build.ts`, `scripts/package-release.ts`.
- Start files: `start-opening2anki.bat` (Windows), `start-opening2anki.command` (macOS), `start-opening2anki.sh` (Linux).
- Docs: `README.md`, `docs/`.
- Dependencies: `@fastify/static`, `open` (MIT); dev: `esbuild` (MIT).
