# Proposal

## Why

opening2anki is meant to be cloned and run by other chess players on their own machines. Today running it needs two processes and knowledge of the codebase. A single start command, clear setup documentation for Windows, macOS and Linux, and a tagged release make it usable for others.

## What Changes

- `opening2anki serve` additionally serves the built dashboard, so one command and one URL run the whole app.
- Clear message when the dashboard has not been built yet.
- Double-click start files for Windows, macOS and Linux that start the app and open the dashboard in the default browser automatically; starting again while the app runs just opens the dashboard.
- Installation via **uv** (installs the right Python automatically) plus a frontend build step, documented for Windows (primary), macOS and Linux.
- README: pitch, features, prerequisites (Python, Stockfish, Anki + AnkiConnect, optional Lichess token), configuration reference, first-sync workflow, troubleshooting.
- Continuous delivery on GitHub: every merge to `main` updates an automated release pull request (version bump + changelog from conventional commits); merging that pull request tags the version and publishes a GitHub Release with the Python wheel and a prebuilt dashboard zip, but only if all CI checks pass.
- Versions kept in sync across `pyproject.toml` and `frontend/package.json`.
- End-to-end smoke test on a clean environment before the first automated release `v0.1.0`.

## Capabilities

### New Capabilities
- `distribution`: Installation, single-command start, supported platforms, and automated versioned releases.

### Modified Capabilities
- `cli`: `opening2anki serve` also serves the dashboard, opens the browser by default and detects an already running instance.

## Impact

- Code: `backend/opening2anki/main.py` (static files), `backend/opening2anki/cli.py` (`serve` browser handling), build helper script `scripts/build_frontend.py`, `pyproject.toml` package data.
- Start files: `start-opening2anki.bat` (Windows), `start-opening2anki.command` (macOS), `start-opening2anki.sh` (Linux) in the repository root.
- Docs: `README.md`, `docs/`.
- CI/CD: new `.github/workflows/release.yml`, `release-please-config.json`, `.release-please-manifest.json`, `CHANGELOG.md` (generated).
- Release: Git tag `v0.1.0` and later tags created automatically.
