# Tasks

## 1. Rename and repository housekeeping

- [ ] 1.1 Rename `backend/app` to `backend/opening2anki`, update the FastAPI title, `frontend/package.json` name and `anki/note_type.json` name to "opening2anki Card"; verify `grep -ri "opening.trainer"` returns no hits
- [ ] 1.2 Replace `LICENSE` with the full MIT text, copyright "2026 Simon Felix Wenzel"; verify against the SPDX MIT template
- [ ] 1.3 Delete `backend/opening2anki/importer/repertoire_loader.py`, `frontend/src/pages/RepertoireBrowser.tsx`, `frontend/src/components/RepertoireTree.tsx` and the docstring-only test files; verify no remaining references (`grep -ri repertoire backend frontend`)
- [ ] 1.4 Update `docs/project_overview.md` and `README.md` (no repertoire, no APScheduler, manual sync, new package path, uv commands); verify by reading both files

## 2. Toolchain

- [ ] 2.1 Set up uv in `backend/`: PEP 621 `pyproject.toml` (distribution `opening2anki`, hatchling), runtime dependency `fastapi`, dependency group `dev` (`pytest`, `ruff`, `httpx`), `.python-version` (3.12), committed `uv.lock`; verify `uv sync --locked` succeeds from a fresh clone on Windows without a preinstalled Python
- [ ] 2.2 Configure ruff (line length 100, import sorting, target py311); verify `uv run ruff check .` and `uv run ruff format --check .` pass
- [ ] 2.3 Add `tests/test_smoke.py` (import package, `GET /health` returns ok); verify `uv run pytest` passes
- [ ] 2.4 Configure coverage (`pytest-cov`, `diff-cover` in the dev group; branch coverage, `fail_under = 85`, omits/excludes per design); verify `uv run pytest --cov` reports and passes locally

## 3. Continuous integration

- [ ] 3.1 Add `.github/workflows/ci.yml` (push + pull_request to `main`; matrix windows-latest/ubuntu-latest x Python 3.11/3.13; `astral-sh/setup-uv`, `uv sync --locked`, `uv run ruff check`, `uv run ruff format --check`, `uv run pytest`; Stockfish via apt on Ubuntu; coverage threshold in the Ubuntu / 3.13 job, `diff-cover` at 90 % on pull requests, summary to `$GITHUB_STEP_SUMMARY`, `htmlcov/` as artifact); verify the PR shows green runs on both OSes, the coverage summary in the run, and a deliberately untested function on a test branch fails the diff check
