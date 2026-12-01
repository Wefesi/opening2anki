# Design

## Context

See proposal.md. Talks only to the REST API from `add-rest-api`. During development Vite (port 5173) proxies `/api` to `127.0.0.1:8000`; in production the backend serves the built files (distribution phase), so the client always uses relative `/api` URLs.

## Goals / Non-Goals

**Goals:**
- Simple, fast, readable UI; works in current Chrome, Edge and Firefox on Windows/macOS/Linux.
- Every backend error surfaced with its message.

**Non-Goals:**
- Mobile-first layout (desktop browser on the same machine), dark-mode theming beyond Tailwind defaults, i18n.

## Decisions

### Stack
React 18 + TypeScript + Vite 5, Tailwind 3, `react-router-dom` for `/`, `/games`, `/games/:id`, `/statistics`, `/settings`. Data fetching with a small typed client plus `@tanstack/react-query` (caching, polling of sync status every 2 s while running). Alternative (hand-written `useEffect` fetching) rejected: polling and invalidation would be re-implemented.

### Board
`react-chessboard` in read-only mode with custom arrows (green correct, red played), oriented to the user's colour. Alternative (render backend SVG) rejected: the detail view needs interactive stepping through the move list.

### Layout
Sidebar navigation + header with Anki status dot (green reachable / red not, pending count badge). Toasts for action results.

### Types
Response types hand-written in `src/api/types.ts` mirroring `api/schemas.py`; generating from OpenAPI is a later improvement.

### CI
Node 20 job: `npm ci`, `npm run lint`, `npm run typecheck` (`tsc --noEmit`), `npm run build` on ubuntu-latest and windows-latest.

## Risks / Trade-offs

- [Hand-written types drift from the API] -> Typecheck plus an API contract smoke test in the distribution phase.
- [Polling while sync runs] -> Light load (one request every 2 s), only while running.
