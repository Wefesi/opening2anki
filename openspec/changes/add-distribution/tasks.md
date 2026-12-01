# Tasks

## 1. Single-command app

- [ ] 1.1 Add `scripts/build_frontend.py` (npm ci + build, copy to `backend/opening2anki/static/`, cross-platform) and git-ignore the static folder; verify it runs on Windows and Linux
- [ ] 1.2 Mount static files with SPA fallback and the "not built" page in `create_app()`; verify TestClient tests for `/`, a deep link, `/api/health` and the not-built case
- [ ] 1.3 Include the static folder as package data in `pyproject.toml`; verify a non-editable install serves the dashboard

## 2. Documentation

- [ ] 2.1 README: pitch, features, screenshots, prerequisites; verify by reading on GitHub
- [ ] 2.2 README: installation per OS (Windows first) and Stockfish/AnkiConnect/Lichess token setup; verify by following it on a clean Windows user account
- [ ] 2.3 README: configuration reference for every bootstrap and user setting; verify against `Settings` and the user settings defaults
- [ ] 2.4 README: first-sync and manual-import workflows plus troubleshooting; verify each troubleshooting case by reproducing it
- [ ] 2.5 Refresh `docs/project_overview.md` to the final architecture; verify no references to removed features remain

## 3. Release

- [ ] 3.1 End-to-end smoke test on a clean Windows environment (install, serve, sync, cards in Anki Desktop and AnkiDroid) and on Linux; verify and record the results
- [ ] 3.2 Bump version to 0.1.0 in `pyproject.toml` and `package.json`, tag `v0.1.0` and attach a zip with prebuilt dashboard assets to the GitHub release; verify the tag and release exist

## Workflow follow-up

- Archive all phase changes once implemented, so `openspec/specs/` reflects the released behaviour.
