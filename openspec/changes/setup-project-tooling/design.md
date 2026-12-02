# Design

## Context

See proposal.md. The backend is a FastAPI skeleton (`/health` only) with placeholder modules; tests are docstring-only files, so `pytest` currently collects nothing (exit code 5), which would fail CI. The user develops on Windows; macOS and Linux must work as well.

## Goals / Non-Goals

**Goals:**
- One importable Python package `opening2anki` and a reproducible toolchain that every later change builds on.
- CI that is green on the first push and catches lint, format and test regressions on Windows and Linux.

**Non-Goals:**
- Any feature code (settings, database, analysis) - those are later changes.
- Frontend checks in CI (added with the dashboard) and release automation (release pipeline change).

## Decisions

### Package layout: rename `backend/app` to `backend/opening2anki`
A generic top-level package named `app` collides easily once installed into an environment. The package is renamed and later the console entry point `opening2anki` points into it. Alternative (keep `app`, rename only the distribution) rejected: inconsistent with "opening2anki everywhere".

### Python toolchain: uv
- `backend/pyproject.toml` is a standard PEP 621 project (build backend `hatchling`), so it stays installable with plain pip as well.
- Dev tools in a PEP 735 dependency group `dev`; `uv sync` installs project + dev group into `backend/.venv`.
- `backend/uv.lock` is committed; CI uses `uv sync --locked` so an outdated lockfile fails.
- `backend/.python-version` pins the development Python (3.12); `requires-python = ">=3.11"`. uv downloads Python automatically if missing.
- Commands run through `uv run`; no manual venv activation.
- Alternative pip + venv rejected: manual Python install and activation steps, no lockfile.

### Lint and format
ruff for both (`ruff check`, `ruff format`), line length 100, import sorting enabled, target Python 3.11.

### Smoke test
`tests/test_smoke.py` imports `opening2anki` and calls `GET /health` via the FastAPI TestClient. The docstring-only placeholder test files are deleted; each later change adds its own test files.

### CI
GitHub Actions on push and pull_request to `main`; matrix `windows-latest` + `ubuntu-latest`, Python 3.11 and 3.13: `astral-sh/setup-uv` (with cache), `uv sync --locked --python <matrix version>`, `uv run ruff check`, `uv run ruff format --check`, `uv run pytest`. Ubuntu installs Stockfish via apt so engine tests (added later) run there; elsewhere they are skipped by a marker. macOS is left out to keep CI fast.

## Risks / Trade-offs

- [Package rename touches every path] -> Done first, before real code exists, so the cost is minimal.
- [Matrix doubles CI time] -> Four short jobs; acceptable, and Windows coverage is essential for the main user.
