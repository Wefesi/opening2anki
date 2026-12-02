# Design

## Context

See proposal.md. Talks only to the REST API from `add-rest-api`. Games and Statistics pages are stubs here and are filled by `add-dashboard-insights`. During development Vite (port 5173) proxies `/api` to `127.0.0.1:8000`; in production the backend serves the built files (distribution phase), so the client always uses relative `/api` URLs.

## Goals / Non-Goals

**Goals:**
- Simple, fast, readable UI; works in current Chrome, Edge and Firefox on Windows/macOS/Linux.
- Every backend error surfaced with its message.

**Non-Goals:**
- Mobile-first layout (desktop browser on the same machine), i18n.

## Decisions

### Stack
React 18 + TypeScript + Vite 5, Tailwind 3, `react-router-dom` for `/`, `/games`, `/games/:id`, `/statistics`, `/settings`. Data fetching with a small typed client plus `@tanstack/react-query` (caching, polling of sync status every 2 s while running). Alternative (hand-written `useEffect` fetching) rejected: polling and invalidation would be re-implemented.

### Visual style: printed opening book (decided with the user)
The UI should look like a chess opening manual, not like a generic AI-generated dashboard. `docs/design.md` is the binding reference; its core (below) is created with the cards in `add-card-generation`, and this change adds the dashboard specifics before any page is built:
- **Typography:** a serif face for headings, move notation and numbers in tables (e.g. Source Serif 4), a sober sans-serif for controls (e.g. IBM Plex Sans), tabular figures; fonts are self-hosted in the repo (no external font CDN, works offline).
- **Palette as Tailwind tokens** (CSS variables, no default Tailwind colours in components): light = warm paper background, ink-black text, light/dark board-square tones as surfaces and accents, a deep red ink for mistakes, a muted green for correct moves; dark = "night print" with dark warm-grey paper and light ink, same semantic tokens.
- **Shapes:** hairline rules and borders instead of shadows, small radii (0-4 px), generous margins like a printed page, dense tables.
- **Notation as design element:** moves set in the serif face with move numbers, diagrams framed like book diagrams.
- **Don'ts:** purple/blue gradients, gradient text, glassmorphism, large rounded cards with soft shadows everywhere, emoji or sparkle icons as decoration, centered hero sections, unmodified component-library defaults, stock illustration.
- **Copy tone:** the writing rules of `docs/design.md` (short, factual, no marketing language).
- **Enforcement:** a style check in the frontend CI fails on raw colour values or default Tailwind colour classes outside the token definitions, gradient utilities, `transition: all`, and emoji in UI source; everything not machine-checkable is reviewed via light/dark screenshots in the PR. No third-party design skills are used.

### Light and dark mode (decided with the user)
Both modes are first-class. A switch in the header toggles light/dark; the choice is stored in `localStorage` (wrapped in try/catch) and applied before first paint via a `data-theme` attribute on `<html>`; without a stored choice the system preference (`prefers-color-scheme`) is used. Charts, board colours and arrows use the same tokens, so both modes stay consistent.

### Layout
Sidebar navigation + header with Anki status dot (green reachable / red not, pending count badge). Toasts for action results.

### Types
Response types hand-written in `src/api/types.ts` mirroring `api/schemas.py`; generating from OpenAPI is a later improvement.

### CI
Node 20 job: `npm ci`, `npm run lint`, `npm run typecheck` (`tsc --noEmit`), `npm run build` on ubuntu-latest and windows-latest.

## Risks / Trade-offs

- [Hand-written types drift from the API] -> Typecheck plus an API contract smoke test in the distribution change.
- [Polling while sync runs] -> Light load (one request every 2 s), only while running.
