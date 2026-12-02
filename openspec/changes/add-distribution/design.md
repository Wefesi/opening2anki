# Design

## Context

See proposal.md. Backend (FastAPI) and frontend (Vite build output) exist; the Python toolchain is uv (see `setup-project-tooling`). Users may have neither Python nor Node.

## Goals / Non-Goals

**Goals:**
- One command after installation; works on Windows without WSL.

**Non-Goals:**
- PyPI publication, installers, Docker, bundled Stockfish.
- Automated releases (release pipeline change).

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

## Risks / Trade-offs



- [Node required to build the UI] -> Release zip with prebuilt assets as fallback.
- [AnkiConnect CORS / binding issues] -> Troubleshooting section covers `webBindAddress` and add-on installation.
