# Tasks

## 1. App skeleton

- [ ] 1.1 Add `fastify`, `fastify-type-provider-zod`, `@fastify/cors`, `@fastify/multipart`, `@fastify/swagger`, `@fastify/swagger-ui`; implement `buildApp(ctx)` with `initDatabase()` before listen, `/api/health`, CORS for the Vite origins and the error handler; verify an `app.inject()` test for health, a 404 and a 422 response shape
- [ ] 1.2 Add `api/schemas.ts` and empty route plugins; verify the app builds and `/docs` lists all routes

## 2. Games

- [ ] 2.1 Implement `GET /api/games` with pagination and filters (incl. `theory_exit_by`, `reference_source`); verify tests for each filter and the page size cap
- [ ] 2.2 Implement `GET /api/games/{id}` with card event, inaccuracies and card info (status, streak, repeat count); verify tests for a game with and without card
- [ ] 2.3 Implement `POST /api/games/import-pgn` (multipart, colour, 409 when a run is active); verify a test uploading `sample_games.pgn` with fake engine/provider/Anki

## 3. Sync and Anki

- [ ] 3.1 Implement `POST /api/sync` (background task, 202/409) and `GET /api/sync/status` incl. live progress; verify tests with a slow fake sync for the 409 case
- [ ] 3.2 Implement `GET /api/anki/status` (reachable, version, pending, due) and `POST /api/anki/push-pending` (503 when unreachable); verify mocked tests

## 4. Statistics

- [ ] 4.1 Implement `stats/aggregator.ts` (overview incl. theory exits by side and mistakes by source, mistake rate by opening with `min_games`, weekly ISO series, repeated mistakes; dismissed cards count as no mistake); verify aggregator unit tests on a seeded DB
- [ ] 4.2 Expose the four stats endpoints; verify one `app.inject()` test per endpoint

## 4b. Cards and mastery


- [ ] 4b.1 Implement `POST /api/cards/{id}/dismiss` and `/restore` (Anki note hint, pending card handling) and exclude dismissed cards from all stats; verify tests for dismiss/restore and stats before/after
- [ ] 4b.2 Implement `GET /api/cards` (status/trigger filters, streak, relapses, repeat count) and `GET /api/stats/mastery`; verify `app.inject()` tests on a seeded DB with active, learned, relapsed and dismissed cards

## 5. Settings and serve

- [ ] 5.1 Implement `GET`/`PUT /api/settings` incl. read-only status fields (incl. `database_path`, `first_sync_done`, `estimated_seconds_per_game`) and no secret values; verify tests for 422 field errors and that the token never appears in the response
- [ ] 5.2 Implement `opening2anki serve [--port]` on 127.0.0.1 with port-in-use handling; verify a CLI test and a manual `curl` against `/api/health`
- [ ] 5.3 Document the API (link to `/docs` OpenAPI page) in `README.md`; verify the link works with the server running
- [ ] 5.4 Implement `GET /api/setup/checks` (Stockfish, Anki, AnkiConnect version, Masters access with token, token configured, usernames; detail and help per check); verify tests with fakes for each failing and passing check
