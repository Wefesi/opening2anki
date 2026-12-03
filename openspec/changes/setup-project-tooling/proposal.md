# Proposal

## Why

Before any feature code lands, the repository needs a consistent name, a complete license, one reproducible TypeScript toolchain for all parts (backend, dashboard, board module, end-to-end tests), a licence policy for dependencies and a CI safety net. Today it still carries the old "opening-trainer" name, a Python placeholder backend that is being replaced (the GPL-licensed python-chess conflicts with the project's licence policy), placeholders for out-of-scope features and an incomplete license file in a public repository.

Order: change 1 of 16 (no dependencies).

## What Changes

- **BREAKING** (repository only): replace the Python placeholder backend (`backend/app`, `pyproject.toml`, Python tests) with a TypeScript workspace `backend/`.
- npm workspaces monorepo: `backend`, `frontend`, `board`, `e2e` (later changes fill them); Node.js 24 LTS (22 supported), TypeScript strict, committed `package-lock.json`.
- Biome for lint and format; Vitest for tests with branch coverage (backend: total at least 85 %, changed lines at least 90 % on pull requests via a small own diff-coverage script).
- Licence policy for dependencies and an automated licence check (allowlist) in CI.
- Rename consistently to `opening2anki` (package names, Anki note type name); license the project under the **PolyForm Noncommercial License 1.0.0** (decided with the user: anyone may use, modify, share and build parts into their own projects, but not for commercial purposes; the copyright holder keeps all commercial rights), with a contributor licence grant in `CONTRIBUTING.md`.
- Remove placeholders for out-of-scope features (`repertoire_loader`, `RepertoireBrowser`, `RepertoireTree`) and outdated statements (repertoire tables, APScheduler, Python) from the docs.
- GitHub Actions CI: lint, format check, type check, tests on Windows and Ubuntu with Node 22 and 24; coverage and licence check; summaries in the run.

## Capabilities

### New Capabilities
- `ci`: Automated lint, type, test, coverage and licence checks on every push and pull request.

### Modified Capabilities
<!-- none: no specs exist yet -->

## Impact

- Removed: `backend/app/`, `backend/pyproject.toml`, `backend/tests/*.py`, repertoire placeholders.
- New: root `package.json` (workspaces), `package-lock.json`, `tsconfig.base.json`, `biome.json`, `.nvmrc`, `backend/` workspace (`package.json`, `tsconfig.json`, `src/index.ts`, `test/smoke.test.ts`, `vitest.config.ts`), `scripts/diff-coverage.ts`, `scripts/check-licenses.ts`, `.github/workflows/ci.yml`, `.gitignore`.
- Docs: `LICENSE`, `CONTRIBUTING.md`, `.github/pull_request_template.md`, `README.md`, `docs/project_overview.md`, `docs/licensing.md`.
- Dev dependencies: `typescript`, `@biomejs/biome`, `vitest`, `@vitest/coverage-v8`, `tsx`, `license-checker-rseidelsohn`.
