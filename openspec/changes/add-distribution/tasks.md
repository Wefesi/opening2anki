# Tasks

## 1. Single-command app

- [ ] 1.1 Add `scripts/build_frontend.py` (npm ci + build, copy to `backend/opening2anki/static/`, cross-platform) and git-ignore the static folder; verify it runs on Windows and Linux
- [ ] 1.2 Mount static files with SPA fallback and the "not built" page in `create_app()`; verify TestClient tests for `/`, a deep link, `/api/health` and the not-built case
- [ ] 1.3 Include the static folder as package data in `pyproject.toml`; verify a wheel built with `uv build` and installed into a fresh environment serves the dashboard
- [ ] 1.4 Extend `opening2anki serve`: open the browser after the health check, `--no-browser`, detect a running instance on a busy port (open browser, exit 0) vs. foreign program (exit 1); verify CLI tests with a patched `webbrowser` and a dummy socket
- [ ] 1.5 Add `start-opening2anki.bat`, `start-opening2anki.command`, `start-opening2anki.sh` (run `uv run --project backend opening2anki serve`, helpful message with the uv install command + pause when uv is missing; executable bits in git); verify by double-clicking on Windows and running the scripts on Linux/macOS

## 2. Documentation

- [ ] 2.1 README: pitch, features, screenshots, prerequisites; verify by reading on GitHub
- [ ] 2.2 README: installation per OS (Windows first), double-click start incl. desktop shortcut, and Stockfish/AnkiConnect/Lichess token setup; verify by following it on a clean Windows user account
- [ ] 2.3 README: configuration reference for every bootstrap and user setting; verify against `Settings` and the user settings defaults
- [ ] 2.4 README: first-sync and manual-import workflows plus troubleshooting; verify each troubleshooting case by reproducing it
- [ ] 2.5 Refresh `docs/project_overview.md` to the final architecture; verify no references to removed features remain
- [ ] 2.6 README section "Third-party components" (Lichess chess-openings dataset CC0, bundled fonts SIL OFL, runtime dependencies) with source and licence; verify every bundled third-party file is listed and its licence file is present

## 3. Verification

- [ ] 3.1 Add a Playwright project that runs all E2E journeys against the built dashboard served by `opening2anki serve` (no Vite) and include it in the CI `e2e` job; verify green in Chromium and Firefox
- [ ] 3.2 End-to-end smoke test on a clean Windows environment (install, serve, sync, cards in Anki Desktop and AnkiDroid) and on Linux; verify and record the results
