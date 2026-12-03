# Tasks

## 1. Repository housekeeping

- [ ] 1.1 Remove the Python placeholder backend (`backend/app/`, `backend/pyproject.toml`, `backend/tests/`) and the repertoire placeholders (`RepertoireBrowser.tsx`, `RepertoireTree.tsx`); rename `frontend/package.json` to `opening2anki-frontend` and the `anki/note_type.json` name to "opening2anki Card"; verify `git grep -i -e "opening.trainer" -e repertoire -e "\.py"` finds nothing outside `openspec/`
- [ ] 1.2 Replace `LICENSE` with the unmodified PolyForm Noncommercial License 1.0.0 text (from polyformproject.org) plus the required notice for "Simon Felix Wenzel"; set `"license": "PolyForm-Noncommercial-1.0.0"` and `"private": true` in every workspace `package.json`; add `CONTRIBUTING.md` (contributor licence grant incl. commercial relicensing by the copyright holder) and `.github/pull_request_template.md` with the confirmation checkbox; add a short "License" section to the README (source-available, noncommercial, contact for commercial licences); verify the licence text against the official version and that GitHub shows the licence after merge
- [ ] 1.3 Rewrite `.gitignore` for Node (node_modules, dist, coverage, `.env`, data files); verify `git status` is clean after a full install and test run

## 2. Toolchain

- [ ] 2.1 Add the root `package.json` (workspaces, scripts), `.nvmrc` (24), `engines`, `tsconfig.base.json` (strict, NodeNext) and the `backend/` workspace skeleton (`package.json`, `tsconfig.json`, `src/index.ts`); verify `npm ci` and `npm run typecheck -w backend` succeed on Windows from a fresh clone
- [ ] 2.2 Add Biome (`biome.json`: recommended rules, width 100, import sorting); verify `npx biome check .` passes and fails on a deliberate violation
- [ ] 2.3 Add Vitest with `@vitest/coverage-v8` in `backend/` (branch coverage, thresholds 85 %, exclusions per design) and `test/smoke.test.ts`; verify `npm test -w backend -- --coverage` passes and reports
- [ ] 2.4 Write `scripts/diff-coverage.ts` (lcov + git diff, threshold 90 %) with unit tests; verify it fails for an uncovered changed line and passes when covered

## 3. Licences

- [ ] 3.1 Write `docs/licensing.md` (policy per design, how to request an override) and `scripts/check-licenses.ts` with `scripts/license-overrides.json`; verify the check passes for the current dependencies and fails for a test fixture listing a GPL-3.0 package

## 4. Documentation and CI

- [ ] 4.1 Update `README.md` and `docs/project_overview.md` (TypeScript stack, Node 24 LTS, npm commands, no Python, no repertoire, manual sync); verify by reading both files
- [ ] 4.2 Add `.github/workflows/ci.yml` (jobs `backend` matrix Windows/Ubuntu x Node 22/24, coverage + diff coverage + Stockfish on Ubuntu/24, `licenses`; summaries and artifacts); verify the PR shows green runs on both OSes, the coverage summary, and that a deliberately untested function on a test branch fails the diff check
