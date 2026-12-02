# Tasks

## 0. Design foundation

- [ ] 0.1 Extend `docs/design.md` (created in `add-card-generation`) with the dashboard specifics: page layout, navigation, tables, forms, charts, toasts, light/dark switch; verify by review with the user before any page is built

## 1. Setup

- [ ] 1.1 Add `index.html`, `src/main.tsx`, TypeScript config, Tailwind/PostCSS config and scripts `dev`, `build`, `lint`, `typecheck`, `test`; verify `npm run build` succeeds on Windows
- [ ] 1.1a Add the self-hosted fonts and the Tailwind theme (CSS variables for both modes, `data-theme` on `<html>`, no default Tailwind colours); verify a style sample page renders correctly in light and dark mode
- [ ] 1.2 Configure the Vite dev proxy `/api` -> `127.0.0.1:8000`; verify the health endpoint loads through the dev server
- [ ] 1.3 Add router, layout with sidebar and the four pages (Games and Statistics as stubs); verify navigation between all pages in the browser
- [ ] 1.4 Implement the typed API client (`types.ts`, error parsing into the backend error format) and react-query setup; verify a vitest unit test for error parsing
- [ ] 1.5 Add a style check script (`npm run lint:style`) that fails on raw colour values or default Tailwind colour classes outside the token file, `bg-gradient-*`/`gradient` utilities, `transition: all` and emoji in `src/`; verify it passes on the code base and fails on a sample violation of each rule
- [ ] 1.6 Extend `.github/workflows/ci.yml` with the frontend job (lint, style check, typecheck, test, build on Windows and Ubuntu); verify a green run

## 2. Shared components

- [ ] 2.1 Implement the Anki status indicator (reachable, pending count, polling); verify manually with Anki open and closed
- [ ] 2.2 Implement the error/empty-state components and toasts; verify by stopping the backend and reloading a page
- [ ] 2.3 Implement the light/dark switch in the header (stored in `localStorage` with try/catch, applied before first paint, system preference as default); verify switching, reload persistence and a first visit with the OS in dark mode

## 3. Overview and first start

- [ ] 3.1 First-start setup (shown while `first_sync_done` is false): usernames, number of recent games (0/20/50/custom) with estimate from `estimated_seconds_per_game`, save settings and trigger the first sync; verify with an empty database for 0 and 20 games
- [ ] 3.2 Sync button with disabled state, live progress (phase, games done/total) from status polling, summary display, 409 message; verify with a real sync and a double click
- [ ] 3.3 Pending cards panel with push button and result message; verify with Anki closed and open
- [ ] 3.4 Key figure tiles (learned cards, games per outcome, theory exits, mistakes by source, cards, repeats, errors); verify on an empty and a populated database

## 4. Settings

- [ ] 4.1 Settings form with field-level validation errors, success message, "future analyses only" note and read-only status (token, Stockfish, database location); verify an invalid and a valid save
- [ ] 4.2 Check all user-facing texts against the writing rules and every page against `docs/design.md` in both modes; verify with a screenshot of each page in light and dark mode attached to the PR
