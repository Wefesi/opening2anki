# Design

## Context

See proposal.md. The repository holds a Python FastAPI placeholder (`/health` only) and a Vite/React frontend stub. The project switches to TypeScript end to end because the only mature Python chess library (python-chess) is GPL-3.0, which conflicts with the licence policy; `chess.js` (BSD-2-Clause) covers the chess logic in TypeScript. The user develops on Windows; macOS and Linux must work as well. Long-term goal: possibly a public website, possibly ad-funded, so every dependency must allow commercial use.

## Goals / Non-Goals

**Goals:**
- One toolchain (Node + npm) for all parts, reproducible from a fresh clone on Windows.
- CI that is green on the first push and catches lint, type, test, coverage and licence regressions on Windows and Linux.

**Non-Goals:**
- Any feature code (settings, database, analysis) - later changes.
- Frontend and end-to-end checks in CI (added with the dashboard) and release automation (release pipeline change).

## Decisions

### Monorepo with npm workspaces
Root `package.json` declares workspaces `backend`, `frontend`, `board`, `e2e` (folders created when first needed). npm is part of Node, so no extra tool (pnpm/yarn) is needed. `package-lock.json` is committed; CI uses `npm ci`. Shared `tsconfig.base.json` (strict, `module`/`moduleResolution` `NodeNext`, target ES2023). `.nvmrc` = 24; `engines.node` = `>=22`.

### Backend workspace skeleton
`backend/package.json` (name `opening2anki`, `type: module`, later `bin: opening2anki`), `src/index.ts` exporting the version, `test/smoke.test.ts`. Development runs TypeScript directly with `tsx`; release builds bundle with esbuild (distribution change). Paths always via `node:path` / `node:url` (Windows first).

### Lint and format: Biome
One tool for lint and format (`biome check`), replacing ESLint + Prettier; recommended rules, line width 100, import sorting. Alternative ESLint + Prettier rejected: two tools and more configuration for the same result.

### Tests and coverage
Vitest in every workspace, `@vitest/coverage-v8` with branch coverage. Backend thresholds: 85 % lines/branches/functions/statements (`coverage.thresholds`); excluded: generated migrations, type-only files, `*.d.ts`. `/* v8 ignore next */` only with a comment explaining why. Pull requests: `scripts/diff-coverage.ts` reads `lcov.info` and `git diff -U0 origin/main...HEAD` and fails when less than 90 % of changed, instrumented lines are covered (own ~100-line script instead of the Python tool diff-cover, to keep one toolchain). Enforced on Ubuntu / Node 24 only (Stockfish installed there; engine tests are skipped elsewhere).

### Licence policy and check (decided with the user)
Documented in `docs/licensing.md` and `CLAUDE.md`:
- Allowed for everything shipped or used: CC0-1.0, Unlicense, 0BSD, MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, PSF-2.0, Apache-2.0, BlueOak-1.0.0, CC-BY-4.0 (data only, with attribution); fonts: OFL-1.1.
- MPL-2.0 only for transitive dependencies or test tools, used unmodified.
- Not allowed: GPL, AGPL, LGPL, SSPL, proprietary or unknown licences. Exception: external programs the user installs separately and that are only started as separate processes (Stockfish, Anki with AnkiConnect).
- Every bundled third-party file (data, fonts, scripts) keeps its licence file and is listed in the README.
`scripts/check-licenses.ts` runs `license-checker-rseidelsohn --json` over all workspaces (production and dev), compares each package's SPDX expression with the allowlist (an `OR` expression passes if one side is allowed; MPL-2.0 passes only for packages not declared directly in a `package.json`, except listed test tools), and fails with package name, version and licence. Unknown licences require an explicit, commented entry in `scripts/license-overrides.json`.

### Project licence: PolyForm Noncommercial 1.0.0 (decided with the user)
- `LICENSE` contains the unmodified PolyForm Noncommercial License 1.0.0 text with the required notice `Required Notice: Copyright 2026 Simon Felix Wenzel (https://github.com/Wefesi/opening2anki)`. SPDX id `PolyForm-Noncommercial-1.0.0` in every workspace `package.json` (`"private": true` keeps them off the npm registry).
- Effect: personal, educational, research, hobby and non-profit use, modification, redistribution and reuse of parts are allowed; any commercial use (incl. ad-funded hosting) needs a separate licence from the copyright holder. The copyright holder is not bound by the licence and may run a commercial or ad-funded version.
- Not an OSI "open source" licence: README and docs call the project "source-available" and explain the licence in plain words.
- Contributions: `CONTRIBUTING.md` states that contributors license their contributions under the project licence **and** grant the copyright holder a perpetual, irrevocable right to use and relicense them, including commercially; the PR template contains a checkbox confirming this. Without such a grant, outside contributions would block the owner's own commercial use.
- Compatibility: all dependencies are permissively licensed (licence policy), so they may be used in a noncommercial-licensed project; their own licence files stay with them. The licence check skips the project's own workspaces (`opening2anki*` packages).
- The previous incomplete `LICENSE` ("MIT License" heading only) granted no clear rights; it was replaced directly on `main` by the official PolyForm Noncommercial 1.0.0 text (checked against the SPDX licence list) before any code was merged.

### CI
GitHub Actions on push and pull_request to `main`; job `backend` with matrix `windows-latest` + `ubuntu-latest` x Node 22 / 24: `npm ci`, `npx biome check`, `npm run typecheck -w backend`, `npm test -w backend`. Ubuntu / Node 24 additionally: Stockfish via apt, coverage thresholds, diff coverage on pull requests, coverage table to `$GITHUB_STEP_SUMMARY`, HTML report as artifact. Job `licenses` (ubuntu): licence check, result in the summary. No external services.

## Risks / Trade-offs

- [Native or platform-specific dependencies later (better-sqlite3)] -> CI covers Windows and Linux from the start.
- [Own diff-coverage script] -> Small, unit-tested, and replaceable; avoids a second language in CI.
- [Licence metadata of packages can be wrong or missing] -> Overrides file with comments; reviewed in PRs.
