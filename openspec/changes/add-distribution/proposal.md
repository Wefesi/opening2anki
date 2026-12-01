# Proposal

## Why

opening2anki is meant to be cloned and run by other chess players on their own machines. Today running it needs two processes and knowledge of the codebase. A single start command, clear setup documentation for Windows, macOS and Linux, and a tagged release make it usable for others.

## What Changes

- `opening2anki serve` additionally serves the built dashboard, so one command and one URL run the whole app.
- Clear message when the dashboard has not been built yet.
- Installation via `pip install -e backend` plus a frontend build step, documented for Windows (primary), macOS and Linux.
- README: pitch, features, prerequisites (Python, Stockfish, Anki + AnkiConnect, optional Lichess token), configuration reference, first-sync workflow, troubleshooting.
- End-to-end smoke test on a clean environment and tag `v0.1.0`.

## Capabilities

### New Capabilities
- `distribution`: Installation, single-command start, supported platforms and release.

### Modified Capabilities
- `cli`: `opening2anki serve` also serves the dashboard.

## Impact

- Code: `backend/opening2anki/main.py` (static files), build helper script `scripts/build_frontend.py`, `pyproject.toml` package data.
- Docs: `README.md`, `docs/`.
- Release: Git tag `v0.1.0`.
