# Tasks

## 1. Build and serve

- [ ] 1.1 Implement `scripts/build.ts` (board bundle, dashboard, esbuild backend bundle, copy migrations/anki/data/dashboard to `dist/app/`, paths relative to `import.meta.url`); verify `node dist/app/opening2anki.mjs --help` works from another working directory on Windows, macOS and Linux (macOS in CI)
- [ ] 1.2 Serve the dashboard with `@fastify/static` (SPA fallback) and the "not built" page; verify `app.inject()` tests for `/`, a deep link, `/api/health` and the not-built case
- [ ] 1.3 Extend `opening2anki serve`: open the browser after the health check (`open`), `--no-browser`, detect a running instance on a busy port (open browser, exit 0) vs. foreign program (exit 1); verify CLI tests with a mocked `open` and a dummy server

## 2. Packages and start files

- [ ] 2.1 Implement `scripts/package-release.ts` (staging, `npm ci --omit=dev`, copy build, start file, licences; zip per OS/arch); verify on Windows, macOS and Linux (macOS in CI) that an unpacked package starts without npm
- [ ] 2.2 Add `start-opening2anki.bat`, `.command`, `.sh` (Node >= 24 check with install hint and pause, run the app from the package or a built clone; executable bits); verify by double-clicking on Windows and running the scripts on Linux/macOS, with and without Node

## 3. Documentation

- [ ] 3.1 README: pitch, features, screenshots, prerequisites; verify by reading on GitHub
- [ ] 3.2 README: installation per OS (release package first, developer path second), double-click start incl. desktop shortcut, Stockfish/AnkiConnect/Lichess token setup (verify the AnkiConnect add-on code); verify by following it on a clean Windows user account
- [ ] 3.3 README: configuration reference for every bootstrap and user setting; verify against the zod schemas
- [ ] 3.4 README: first-sync and manual-import workflows plus troubleshooting; verify each troubleshooting case by reproducing it
- [ ] 3.5 README section "Third-party components" (chess.js, Lichess chess-openings dataset, bundled fonts, runtime dependencies) with source and licence, generated from the licence check output where possible; verify every bundled third-party file is listed and its licence file is present
- [ ] 3.6 Refresh `docs/project_overview.md` to the final architecture; verify no references to removed features remain

## 4. Verification

- [ ] 4.1 Add a Playwright project that runs all E2E journeys against the built app served by `opening2anki serve` (no Vite) and include it in the CI `e2e` job; verify green in Chromium and Firefox
- [ ] 4.2 End-to-end smoke test with the release package on a clean Windows environment (Node LTS, Stockfish, Anki: start, setup checklist, sync, cards in Anki Desktop and AnkiDroid) and on Linux, macOS best effort; verify and record the results
