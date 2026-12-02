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

## 3. Release

- [ ] 3.1 End-to-end smoke test on a clean Windows environment (install, serve, sync, cards in Anki Desktop and AnkiDroid) and on Linux; verify and record the results
- [ ] 3.2 Add a `workflow_call` trigger to `.github/workflows/ci.yml`; verify CI still runs on push and pull requests
- [ ] 3.3 Add `release-please-config.json` (type python, `extra-files` for `frontend/package.json`, `release-as: 0.1.0`) and `.release-please-manifest.json`; verify the config with `npx release-please release-pr --dry-run`
- [ ] 3.4 Add `.github/workflows/release.yml`: on push to `main`, run the CI jobs, then release-please; when a release is created, build wheel/sdist (with dashboard) and the dashboard zip and upload them to the release; verify a merge to `main` opens a release PR proposing 0.1.0
- [ ] 3.5 Document the conventional-commit rules and the release flow in `README.md` ("Contributing" / "Releases"); verify the examples match the release-please behaviour
- [ ] 3.6 Merge the first release PR after the smoke test (3.1); verify tag `v0.1.0` and a GitHub Release with wheel and dashboard zip exist, then remove `release-as` from the config

## Workflow follow-up

- Archive all phase changes once implemented, so `openspec/specs/` reflects the released behaviour.
