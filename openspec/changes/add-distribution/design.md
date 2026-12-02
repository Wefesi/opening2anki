# Design

## Context

See proposal.md. Backend (FastAPI) and frontend (Vite build output) exist; the Python toolchain is uv (see `add-project-foundation`). Users may have neither Python nor Node.

## Goals / Non-Goals

**Goals:**
- One command after installation; works on Windows without WSL.

**Non-Goals:**
- PyPI publication, installers, Docker, bundled Stockfish.
- Releasing on every merge (would create releases for docs-only changes).

## Decisions

### Serving the frontend
`npm run build` writes to `frontend/dist`; `scripts/build_frontend.py` runs the build and copies the result to `backend/opening2anki/static/` (git-ignored). FastAPI mounts it at `/` with SPA fallback to `index.html` for non-`/api` paths. If the folder is missing, `/` returns a small HTML page explaining how to build the dashboard; the API keeps working.

### Installation path
```
install uv (one line, e.g. Windows: powershell -c "irm https://astral.sh/uv/install.ps1 | iex")
git clone ... && cd opening2anki
uv sync --project backend --no-dev            (downloads Python if needed)
uv run --project backend python scripts/build_frontend.py   (needs Node 20+, or use the release zip)
copy backend\.env.example backend\.env  -> set STOCKFISH_PATH, LICHESS_API_TOKEN
double-click start-opening2anki.bat   (or: uv run --project backend opening2anki serve)
```
Prebuilt frontend assets attached to the GitHub release (zip) are an alternative for users without Node; documented as optional.

### Start files and browser
- `opening2anki serve` waits until `/api/health` answers, then opens `http://127.0.0.1:<port>` with Python's `webbrowser` module. `--no-browser` disables this (used by CI and tests).
- If the port is busy, `serve` probes `/api/health`: an answering opening2anki instance -> open the browser and exit 0 (so a second double-click just shows the dashboard); anything else -> error, exit 1.
- Start files in the repo root run `uv run --project backend opening2anki serve` (no venv activation; uv syncs the environment if dependencies changed after a `git pull`). The console window stays open and shows the log; closing it (or Ctrl+C) stops the app. `uv` not found -> the start file prints the uv install command and waits for a key press instead of flashing closed.
  - Windows `start-opening2anki.bat` (double-click in Explorer; README shows how to pin a desktop shortcut).
  - macOS `start-opening2anki.command` (executable bit set in git).
  - Linux `start-opening2anki.sh` (executable bit set in git).
- Alternatives rejected for v1: a tray icon or native window (extra GUI dependency per OS), a packaged `.exe` (PyInstaller; larger build and antivirus false positives). Can be revisited after v0.1.0.

### Platforms
Windows 10/11 (primary, manual smoke test), macOS and Linux (CI for backend/frontend; macOS smoke test best effort). Paths via `pathlib`; no shell-specific scripts (Python helper instead of bash/PowerShell).

### Continuous delivery with release-please
Workflow `.github/workflows/release.yml`, triggered on `push` to `main` (i.e. every merge):
```
merge to main
   |
   v
[ci jobs: backend + frontend, Windows + Ubuntu]  (reused via workflow_call)
   |
   v  (only if green)
[release-please]
   |-- no release pending -> opens/updates "chore(main): release x.y.z" PR
   |                         (version bump + CHANGELOG.md)
   |
   '-- release PR was just merged -> creates tag vX.Y.Z + GitHub Release
                                       |
                                       v
                          [publish assets]
                          uv build (wheel + sdist, with built dashboard)
                          dashboard zip (frontend/dist)
                          upload to the GitHub Release
```
- Version bumps follow conventional commits: `fix:` -> patch, `feat:` -> minor, `feat!`/`BREAKING CHANGE` -> major (minor while < 1.0); `chore:`/`docs:` alone create no release.
- `release-please-config.json` (release type `python`, `extra-files` for `frontend/package.json`) and `.release-please-manifest.json` keep both version numbers in sync. The first release is forced to `0.1.0` with `release-as`, removed afterwards.
- `ci.yml` gets a `workflow_call` trigger so the release workflow reuses the exact same checks instead of duplicating them.
- Permissions: `contents: write`, `pull-requests: write` with the default `GITHUB_TOKEN`; no extra secrets.
- Alternative semantic-release (release on every merge) rejected: no human gate, releases for every `fix:`. Alternative manual tagging rejected: error-prone version sync and changelog.

## Risks / Trade-offs

- [Pull requests opened with `GITHUB_TOKEN` do not trigger other workflows, so the release PR shows no CI checks] -> The release workflow re-runs all CI jobs itself before tagging; the release PR only touches version files and the changelog.
- [Non-conventional commit messages are ignored in the changelog] -> Documented in README "Contributing"; squash-merge titles must follow the convention.

- [Node required to build the UI] -> Release zip with prebuilt assets as fallback.
- [AnkiConnect CORS / binding issues] -> Troubleshooting section covers `webBindAddress` and add-on installation.
