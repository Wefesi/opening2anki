# Proposal

## Why

The command line works, but most users want to start a sync, watch progress and adjust settings without a terminal. This change builds the dashboard frame and its everyday controls; the analysis views follow in `add-dashboard-insights`.

Order: change 13 of 16. Depends on `add-rest-api`.

## What Changes

- Apply the binding visual style guide `docs/design.md` (printed chess opening book: serif typography, paper and ink colours, board colours as accents, fine rules instead of shadows, explicit list of generic "AI look" patterns to avoid), extended here with the dashboard specifics before any page is built.
- Light and dark mode, switchable in the header, remembered per browser, defaulting to the system preference.
- React + Vite + TypeScript + Tailwind single-page app with navigation for Overview, Games, Statistics and Settings (Games and Statistics as stubs here); English UI.
- First-start setup: a checklist of the prerequisites (Stockfish, Anki, AnkiConnect, Masters access, token, usernames) with live checks and fix instructions, then usernames, how many recent games to analyse (0 / 20 / 50 / custom) with an estimated duration, then the first sync starts in the background.
- Overview: sync button with live progress ("Analysing 12/20"), Anki status, pending cards with push button, last sync summary, key figures.
- Settings page: form for user settings with validation feedback and read-only environment status.
- Consistent error display when the backend is unreachable.
- CI lints, style-checks, type-checks, unit-tests (Vitest, coverage at least 70 % total and 80 % of changed lines) and builds the frontend.
- End-to-end tests with Playwright against the real backend and dashboard, with a seeded test database, a fake AnkiConnect server, mocked Lichess / Chess.com / Masters endpoints and real Stockfish at low depth: functional journeys in Chromium and Firefox, visual comparison of the main pages in light and dark mode, and automated accessibility checks (axe) in both modes.

## Capabilities

### New Capabilities
- `dashboard`: Pages, interactions and states of the web user interface (frame, overview, setup, settings).

### Modified Capabilities
- `ci`: adds frontend lint, type and build checks.

## Impact

- Docs: `docs/design.md` (dashboard section).
- Code: `frontend/` (incl. Tailwind theme tokens and self-hosted fonts), (`index.html`, `src/main.tsx`, router, layout, Overview and Settings pages, shared components, typed API client).
- Dependencies: `react-router-dom`, `@tanstack/react-query`, `tailwindcss`; dev: `eslint`, `vitest`, `@vitest/coverage-v8`, `@playwright/test`, `@axe-core/playwright`, `@types/*`.
- Tests: new `e2e/` (Playwright config, journeys, visual baselines), `backend/tests/e2e_support/` (seed script, fake AnkiConnect and platform mock servers).
- CI: Node job and E2E job in `.github/workflows/ci.yml`.
