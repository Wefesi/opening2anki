# Proposal

## Why

Before any feature code lands, the repository needs a consistent name, a complete license, a reproducible Python toolchain and a CI safety net. Today it still carries the old "opening-trainer" name, placeholder files for features that are out of scope, an incomplete MIT license and no automated checks.

Order: change 1 of 16 (no dependencies).

## What Changes

- Rename the project consistently to `opening2anki`: Python distribution and import package (`backend/app` -> `backend/opening2anki`), FastAPI title, frontend package name, Anki note type name.
- Complete the MIT `LICENSE` (full text, copyright holder "Simon Felix Wenzel").
- Remove placeholders for out-of-scope features (`importer/repertoire_loader.py`, `RepertoireBrowser.tsx`, `RepertoireTree.tsx`) and outdated statements (repertoire tables, APScheduler) from the docs.
- Manage the Python toolchain with **uv**: PEP 621 `pyproject.toml`, dependency group `dev`, committed `uv.lock`, pinned `.python-version`; ruff for lint and formatting.
- Add a GitHub Actions CI workflow running lint, format check and tests on Windows and Ubuntu.
- Measure backend test coverage (branch coverage) in CI: total at least 85 %, and on pull requests at least 90 % of the changed lines; summary in the run, HTML report as artifact, no external service.
- Replace the empty placeholder test files with a minimal smoke test so the test suite is green from the start.

## Capabilities

### New Capabilities
- `ci`: Automated lint and test checks on every push and pull request.

### Modified Capabilities
<!-- none: no specs exist yet -->

## Impact

- Code: `backend/app` -> `backend/opening2anki`, `backend/opening2anki/main.py` (title), `backend/tests/test_smoke.py`; removal of placeholder test files and repertoire placeholders.
- Repo: `backend/pyproject.toml`, `backend/uv.lock`, `backend/.python-version`, `LICENSE`, `README.md`, `docs/project_overview.md`, `frontend/package.json`, `anki/note_type.json`, `.github/workflows/ci.yml`.
- Dependencies: `fastapi`; dev: `pytest`, `pytest-cov`, `diff-cover`, `ruff`, `httpx` (FastAPI TestClient).
