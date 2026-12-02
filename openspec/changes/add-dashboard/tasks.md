# Tasks

## 1. Setup

- [ ] 1.1 Add `index.html`, `src/main.tsx`, TypeScript config, Tailwind/PostCSS config and scripts `dev`, `build`, `lint`, `typecheck`; verify `npm run build` succeeds on Windows
- [ ] 1.2 Configure the Vite dev proxy `/api` -> `127.0.0.1:8000`; verify the health endpoint loads through the dev server
- [ ] 1.3 Add router, layout with sidebar and the four page stubs; verify navigation between all pages in the browser
- [ ] 1.4 Implement the typed API client (`types.ts`, error parsing into the backend error format) and react-query setup; verify a unit test (vitest) for error parsing
- [ ] 1.5 Extend `.github/workflows/ci.yml` with the frontend job (lint, typecheck, build on Windows and Ubuntu); verify a green run

## 2. Shared components

- [ ] 2.1 Implement the Anki status indicator (reachable, pending count, polling); verify manually with Anki open and closed
- [ ] 2.2 Implement the error/empty-state components and toasts; verify by stopping the backend and reloading a page

## 3. Overview

- [ ] 3.1 Sync button with disabled state, live progress (phase, games done/total) from status polling, summary display, 409 message; verify with a real sync and a double click
- [ ] 3.2 Pending cards panel with push button and result message; verify with Anki closed and open
- [ ] 3.3 Key figure tiles and first-run hint; verify on an empty and a populated database
- [ ] 3.4 First-start setup (shown while `first_sync_done` is false): usernames, number of recent games (0/20/50/custom) with estimate from `estimated_seconds_per_game`, save settings and trigger the first sync; verify with an empty database for 0 and 20 games

## 4. Games

- [ ] 4.1 Paginated games table with outcome/card badges and filters; verify each filter against the API response
- [ ] 4.2 PGN upload dialog with colour selection and summary; verify uploading `examples/sample_games.pgn`
- [ ] 4.3 Game detail: board with arrows and orientation, move list with distinct theory-exit and mistake markers and stepping, reference source note, evaluations, master stats, repeat count, external link; verify for a book-mode mistake, an engine-mode mistake after an opponent exit, and a `no_mistake` game
- [ ] 4.4 "Dismiss mistake" / "Restore" buttons with Anki hint; verify dismiss and restore update the detail view and the statistics
- [ ] 4.5 Mark inaccuracies (with loss) in the move list, show trigger (mistake/habit) and card status with mastery progress; verify with a habit game and a learned card

## 5. Statistics and settings

- [ ] 5.1 Statistics page with Recharts charts (mistake rate per opening with game counts, weekly rate, cumulative cards learned), mastery figures (active/learned/dismissed, average time to learn, relapses), active cards with progress, and repeated mistakes list; verify with seeded data
- [ ] 5.2 Settings form with field-level validation errors, success message, "future analyses only" note and read-only status (token, Stockfish, database location); verify an invalid and a valid save
- [ ] 5.3 Add dashboard screenshots and a short usage section to `README.md`; verify images render on GitHub
