# Design

## Context

See proposal.md. All business logic exists in services from the earlier changes (processing, sync, card lifecycle); routers only validate, delegate and serialise.

## Goals / Non-Goals

**Goals:**
- Stable JSON contracts for the dashboard.
- Long-running work never blocks a request.

**Non-Goals:**
- Authentication (localhost-only, single user), WebSockets, persisted run history.

## Decisions

### App structure
Fastify 5 with zod schemas (`fastify-type-provider-zod`) for requests and responses. `buildApp(ctx: AppContext)` factory (database, settings access, run lock, card targets passed in, no globals); `initDatabase()` runs before `listen`. Routes are Fastify plugins under `/api`; shared response schemas in `api/schemas.ts`; OpenAPI via `@fastify/swagger` at `/docs`. Tests use `app.inject()` (no network).

### Error format
All errors: `{"error": {"code": "<snake_case>", "message": "...", "details": {...}}}` via exception handlers for `HTTPException`, `RequestValidationError` (422, details = field errors) and domain errors (`EngineNotFound` -> 503 `engine_not_found`, `RunInProgress` -> 409 `run_in_progress`, `AnkiUnreachable` -> 503 `anki_unreachable`).

### Endpoints
| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | `{status:"ok"}` |
| GET | `/api/games` | `page`, `page_size` (<=100), `color`, `time_control`, `outcome` (`bad_deviation`/`no_mistake`/`no_user_moves`), `theory_exit_by`, `reference_source`, `has_card`; newest first |
| GET | `/api/games/{id}` | metadata, SAN move list, outcome, theory exit (ply, by), card event (ply, trigger, moves, loss, evals from the user's view, reference source, also-fine, master stats), inaccuracies (ply, moves, loss), card (status, pending/in Anki, streak x/3, relapses, repeat count) |
| POST | `/api/games/import-pgn` | multipart `file`, optional `color`; runs import + processing within the request (async; files are small) and returns both summaries; 409 if a run is active |
| POST | `/api/sync` | starts `sync_all()` as a background task in the same process (engine and network are async), 202; 409 if running |
| GET | `/api/sync/status` | `running`, `started_at`, `progress` (phase, games done/total, current game), `last_summary` (in memory) |
| GET | `/api/anki/status` | `reachable`, `version`, `pending_cards`, `due_cards` (findCards `deck:"<deck>" is:due`) |
| POST | `/api/anki/push-pending` | push summary; 503 if unreachable |
| GET | `/api/stats/overview` | games by outcome, card events by trigger, theory exits by user/opponent, mistakes by reference source, cards active/learned/dismissed, total cards, pending, repeated mistakes, games with error |
| GET | `/api/stats/by-opening` | per opening (normalised name + ECO): games, mistakes, mistake rate; `min_games` filter (default 3); sorted by mistake rate |
| GET | `/api/stats/weekly` | per ISO week: games analysed, bad deviations, rate |
| GET | `/api/stats/repeated` | cards ordered by number of linked games (> 1), top 20 |
| GET | `/api/cards` | `status` (`active`/`learned`/`dismissed`), `trigger`; paginated; per card: position, correct move, trigger, status, streak, relapses, repeat count, created/learned dates |
| GET | `/api/stats/mastery` | cards per status, learned per week (cumulative series), average days and games until learned, relapses, inaccuracies recorded, habits detected |
| POST | `/api/cards/{id}/dismiss` | mark as false positive; response says whether a note already exists in Anki (user must delete/suspend it there) |
| POST | `/api/cards/{id}/restore` | undo dismiss; a never-pushed card becomes pending again |
| GET | `/api/setup/checks` | list of setup checks, each `{id, ok, detail, help}`: `stockfish` (found, version), `anki` (reachable), `ankiconnect` (version >= 6), `masters_api` (reachable with the current token), `lichess_token` (configured, optional), `usernames` (at least one set); `help` is a short instruction with a link to the README section |
| GET | `/api/settings` | user settings + read-only `lichess_token_configured`, `stockfish_found`, `ankiconnect_url`, `database_path`, `first_sync_done` (any sync cursor exists), `estimated_seconds_per_game` (average `analysis_ms` of the last 50 games, default 15 s before any measurement) |
| PUT | `/api/settings` | partial update, validation per configuration spec, 422 with field errors |

Dismissed cards are counted as "no mistake" in all statistics endpoints.

### Time zone
Timestamps are stored in UTC. Weekly statistics group by ISO week in the local time zone of the computer running the backend (decided with the user), so a game on Sunday 23:30 local time counts for that week.

### Network exposure
`opening2anki serve` starts Fastify with `listen({host: "127.0.0.1", port: 8000})` (`--port` option). CORS allows only `http://localhost:5173` and `http://127.0.0.1:5173`.

## Risks / Trade-offs

- [In-memory sync status lost on restart] -> Acceptable; outcomes are persisted in `games`.
- [Synchronous PGN upload processing] -> Large uploads take longer; acceptable for single-user use, revisit if needed.
