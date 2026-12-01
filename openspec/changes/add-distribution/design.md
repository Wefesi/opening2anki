# Design

## Context

See proposal.md. Backend (FastAPI) and frontend (Vite build output) exist; users have Python 3.11+ and may not know Node.

## Goals / Non-Goals

**Goals:**
- One command after installation; works on Windows without WSL.

**Non-Goals:**
- PyPI publication, installers, Docker, bundled Stockfish.

## Decisions

### Serving the frontend
`npm run build` writes to `frontend/dist`; `scripts/build_frontend.py` runs the build and copies the result to `backend/opening2anki/static/` (git-ignored). FastAPI mounts it at `/` with SPA fallback to `index.html` for non-`/api` paths. If the folder is missing, `/` returns a small HTML page explaining how to build the dashboard; the API keeps working.

### Installation path
```
git clone ... && cd opening2anki
python -m venv .venv && .venv\Scripts\activate      (Windows)
pip install -e backend
python scripts/build_frontend.py                  (needs Node 20+)
copy backend\.env.example backend\.env  -> set STOCKFISH_PATH, LICHESS_API_TOKEN
opening2anki serve  -> http://127.0.0.1:8000
```
Prebuilt frontend assets attached to the GitHub release (zip) are an alternative for users without Node; documented as optional.

### Platforms
Windows 10/11 (primary, manual smoke test), macOS and Linux (CI for backend/frontend; macOS smoke test best effort). Paths via `pathlib`; no shell-specific scripts (Python helper instead of bash/PowerShell).

## Risks / Trade-offs

- [Node required to build the UI] -> Release zip with prebuilt assets as fallback.
- [AnkiConnect CORS / binding issues] -> Troubleshooting section covers `webBindAddress` and add-on installation.
