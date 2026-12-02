# Tasks

## 1. Lichess client

- [ ] 1.1 Add bootstrap settings `LICHESS_BASE_URL` / `CHESSCOM_BASE_URL` (documented in `.env.example`); implement the export request (rated, perfType from settings, opening, sort, `since`/`max`, bearer token) and PGN stream splitting; verify `responses`-mocked tests for request parameters and splitting of a 3-game stream
- [ ] 1.2 Map Lichess perf type to the time-control category and game id to the external id; verify unit tests
- [ ] 1.3 Handle 429 (wait >= 60 s, bounded retries) with an injectable sleep; verify a mocked 429-then-200 test

## 2. Chess.com client

- [ ] 2.1 Implement archive listing and monthly fetch with User-Agent and 429 handling; verify mocked tests incl. the User-Agent header
- [ ] 2.2 Implement newest-first iteration with first-sync limit, 12-month bound and cursor stop; filter `rules`, `rated`, `time_class`; verify tests with a mocked two-month archive containing a daily game

## 3. Sync service

- [ ] 3.1 Implement `sync_all()` (shared run lock, per-platform fetch -> import -> cursor update, per-platform error isolation, unconfigured platforms skipped, processing run afterwards) and `SyncSummary`; verify `sync.test.ts` with fake clients: first sync limit, incremental sync, Chess.com failure keeps its cursor, username change triggers first sync
- [ ] 3.2 Add the `opening2anki sync` CLI command with exit codes; verify CLI tests for success, no usernames (1) and platform failure (2)
- [ ] 3.3 Document the sync workflow and token setup in `README.md`; verify the documented steps match the CLI help
- [ ] 3.4 Support `initial_sync_games = 0` (no import, cursor = now) for both platforms; verify tests that the first sync stores nothing and the second fetches only newer games

## 4. Live check

- [ ] 4.1 Manual sync against the real Lichess and Chess.com accounts on Windows; verify 20 games on first sync, 0 new on an immediate second sync, cards in Anki
