# Proposal

## Why

opening2anki is meant to be cloned and run by other chess players on their own machines. Today running it needs two processes and knowledge of the codebase. A single start command, double-click start files and clear setup documentation for Windows, macOS and Linux make it usable for others.

Order: change 15 of 16. Depends on `add-dashboard-insights` (complete UI).

## What Changes

- `opening2anki serve` additionally serves the built dashboard, so one command and one URL run the whole app.
- Clear message when the dashboard has not been built yet.
- Double-click start files for Windows, macOS and Linux that start the app and open the dashboard in the default browser automatically; starting again while the app runs just opens the dashboard.
- Installation via **uv** (installs the right Python automatically) plus a frontend build step, documented for Windows (primary), macOS and Linux.
- README: pitch, features, prerequisites (uv, Stockfish, Anki + AnkiConnect, optional Lichess token), configuration reference, first-sync workflow, troubleshooting.
- End-to-end smoke test on a clean Windows and Linux environment.

## Capabilities

### New Capabilities
- `distribution`: Installation, single-command start, start files, supported platforms and setup documentation.

### Modified Capabilities
- `cli`: `opening2anki serve` also serves the dashboard, opens the browser by default and detects an already running instance.

## Impact

- Code: `backend/opening2anki/main.py` (static files), `backend/opening2anki/cli.py` (`serve` browser handling), build helper script `scripts/build_frontend.py`, `pyproject.toml` package data.
- Start files: `start-opening2anki.bat` (Windows), `start-opening2anki.command` (macOS), `start-opening2anki.sh` (Linux) in the repository root.
- Docs: `README.md`, `docs/`.
