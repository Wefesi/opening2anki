# Design

## Context

See proposal.md. Reuses the importer (eligibility, dedup, platform time-control category) and `process_unprocessed` from the pipeline. Usernames come from user settings, the Lichess token from bootstrap settings.

## Goals / Non-Goals

**Goals:**
- Minimal requests: filter server-side where the API allows it.
- Cursor safety: never skip games because of a partial failure.

**Non-Goals:**
- Background scheduling, multiple accounts per platform, unrated or variant games.

## Decisions

### Base URLs
Bootstrap settings `LICHESS_BASE_URL` (default `https://lichess.org`) and `CHESSCOM_BASE_URL` (default `https://api.chess.com`) so tests and the end-to-end suite can point the clients to local mocks.

### Lichess
`GET /api/games/user/{user}?rated=true&perfType=rapid,classical&pgnInJson=false&clocks=false&evals=false&opening=true&sort=dateDesc` with `Accept: application/x-chess-pgn` (NDJSON alternative rejected: PGN is what the importer takes). `perfType` is built from the configured time controls. First sync: `max = initial_sync_games * 2` (headroom for games removed by the < 5 own moves rule), then the importer keeps the newest `initial_sync_games` eligible ones. Incremental: `since = cursor.last_synced_at (ms) + 1`. Category from the `Event` header ("Rated Rapid game") / perf type. Stream split on blank line before `[Event`.

### Chess.com
`/pub/player/{user}/games/archives` -> months newest first; for each month `/pub/player/{user}/games/{YYYY}/{MM}` JSON: use `pgn`, `time_class`, `rules == "chess"`, `rated`, `end_time`, `url` (as external id source: trailing numeric id). First sync stops after `initial_sync_games` eligible games; incremental stops at the first game with `end_time <= cursor`. `User-Agent: opening2anki/<version> (+https://github.com/Wefesi/opening2anki)`. 429 -> wait and retry (bounded).

### Cursor
`sync_state(source, username)`: `last_synced_at` = played time of the newest imported or skipped game, `last_game_external_id` for information. Written only after fetch and import of that platform succeed. A changed username has no cursor -> first-sync behaviour. With `initial_sync_games = 0` the first sync imports nothing and creates the cursor with the current time, so only games played afterwards are fetched.

### Orchestration
`sync_all()` acquires the same run lock as processing; for each configured platform: fetch -> import -> update cursor (errors recorded per platform); then `process_unprocessed()` (includes pending push). Returns `SyncSummary` (per-platform: fetched, stored, duplicates, skipped by reason, error; plus the run summary).

## Risks / Trade-offs

- [Lichess export rate limit] -> One streamed request per sync; token raises the limit.
- [Chess.com archives are large for active players] -> Monthly files are fetched only until enough games / the cursor is reached.
- [First sync of 20 eligible games may need many archive months for rare rapid players] -> Bounded by stopping at the first archive month older than 12 months on first sync.
