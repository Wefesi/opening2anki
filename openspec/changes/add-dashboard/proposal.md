# Proposal

## Why

The command line works, but checking progress, browsing mistakes and tuning settings is much easier in a graphical interface. The dashboard makes opening2anki usable for people who do not want a terminal and shows the statistics that motivate continued training.

## What Changes

- React + Vite + TypeScript + Tailwind single-page app with four pages: Overview, Games, Statistics, Settings; English UI.
- First-start setup: usernames, how many recent games to analyse (0 / 20 / 50 / custom) with an estimated duration, then the first sync starts in the background.
- Overview: sync button with live progress ("Analysing 12/20"), Anki status, pending cards with push button, last sync summary, key figures.
- Games: filterable paginated list, PGN upload with colour selection, game detail with board at the deviation, move list, correct vs played move, master statistics, repeat count.
- Statistics: mistake rate per opening, weekly mistake rate, most repeated mistakes (Recharts).
- "Dismiss mistake" / "Restore" in the game detail view.
- Inaccuracies marked in the game view; card status and mastery progress (e.g. "2/3 correct") shown per card; "Learned from cards" statistics.
- Settings: form for user settings with validation feedback and read-only environment status.
- CI builds and type-checks the frontend.

## Capabilities

### New Capabilities
- `dashboard`: Pages, interactions and states of the web user interface.

### Modified Capabilities
- `ci`: adds frontend build and type checks.

## Impact

- Code: `frontend/` (`index.html`, `src/main.tsx`, router, layout, pages, components, typed API client), removal of repertoire UI already done in phase 1.
- Dependencies: `react-router-dom`, `tailwindcss`, `recharts`, a static chessboard component (`react-chessboard`); dev: `eslint`, `@types/*`.
- CI: Node job in `.github/workflows/ci.yml`.
