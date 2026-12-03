# Design

## Context

See proposal.md. Backend (Fastify, TypeScript), dashboard (Vite build output) and board module exist as npm workspaces. better-sqlite3 is a native module with prebuilt binaries per OS and Node ABI. Users may have neither Git nor npm experience.

## Goals / Non-Goals

**Goals:**
- One download and a double-click after installing Node.js LTS; works on Windows without WSL.

**Non-Goals:**
- Installers, bundling Node.js itself or Stockfish, npm registry publication (possible later), automated releases (release pipeline change).

## Decisions

### Production build (`npm run build`)
`scripts/build.ts`: (1) build `board/` (Anki bundle), (2) build the dashboard (`frontend/dist`), (3) bundle the backend with esbuild into `dist/app/opening2anki.mjs` (Node 24 target, ESM, better-sqlite3 kept external), (4) copy `backend/drizzle/` (migrations), `anki/` (note type, media), opening data and `frontend/dist` to `dist/app/`. The backend resolves these paths relative to its own file (`import.meta.url`), so it runs from any folder.

### Serving the dashboard
`@fastify/static` serves `dist/app/public` at `/` with SPA fallback to `index.html` for non-`/api` paths. If the folder is missing (developer clone without build), `/` returns a small HTML page explaining `npm run build`; the API keeps working.

### Release packages
`scripts/package-release.ts` runs on each OS (CI matrix windows-latest, macos-latest, ubuntu-latest): `npm ci --omit=dev` in a staging folder for the backend's runtime dependencies (installs the matching better-sqlite3 binary), copies `dist/app`, the start file for that OS, `LICENSE`, `README.md` and third-party licence files, and zips it as `opening2anki-<version>-<os>-<arch>.zip`. Packages are built for the Node major in `.nvmrc`; the start file checks the installed Node version and explains a mismatch.

### Start files and browser
- `opening2anki serve` waits until `/api/health` answers, then opens `http://127.0.0.1:<port>` with `open`. `--no-browser` disables this (CI, tests).
- If the port is busy, `serve` probes `/api/health`: an answering opening2anki instance -> open the browser and exit 0 (second double-click just shows the dashboard); anything else -> error, exit 1.
- Start files check for `node` (>= 24) and run `node app/opening2anki.mjs serve` (release package) or `node dist/app/opening2anki.mjs serve` (built clone). Missing or too old Node -> the window explains how to install the LTS version (link to nodejs.org) and waits for a key press. The console window shows the log; closing it stops the app.
  - Windows `start-opening2anki.bat`; macOS `start-opening2anki.command`; Linux `start-opening2anki.sh` (executable bits set in git and in the zip).
- Alternatives rejected for v1: a tray icon or native window, a single executable (Node SEA is not yet suitable with native modules), installers.

### Developer path
```
git clone ... && cd opening2anki
npm ci && npm run build
copy backend\.env.example backend\.env   -> set STOCKFISH_PATH, LICHESS_API_TOKEN
double-click start-opening2anki.bat     (or: node dist/app/opening2anki.mjs serve)
```

### Platforms
Windows 10/11 (primary, manual smoke test), macOS and Linux (CI build + package; macOS smoke test best effort). Paths via `node:path`; no shell-specific logic in the app.

## Risks / Trade-offs

- [Native module per OS and Node major] -> Packages built per OS on CI; start file checks the Node version.
- [AnkiConnect setup] -> Setup checklist in the dashboard and troubleshooting section cover add-on installation and `webBindAddress`.
