# Design

## Context

See proposal.md. The detector is pure and needs two lookups (`inaccuracy_count`, `cards_at`); this change provides them from the database and persists the results.

## Goals / Non-Goals

**Goals:**
- Safe re-runs: an interrupted run leaves no half-processed game.
- Same code path for CLI now and API later.

**Non-Goals:**
- Card mastery, learned/suspended state and dismissing (card lifecycle change); platform sync.

## Decisions

### Pipeline (`process_unprocessed`)
1. Snapshot settings; open one `EngineAnalyzer`; build provider. Engine missing -> abort before any game.
2. For each unprocessed game (oldest first, so habits follow the real game order), detection first (async: engine and network), then one short synchronous DB transaction per game for all writes:
   a. detect (lookups: habit count from `inaccuracies`, `cards_at` from `card_mapping`);
   b. store inaccuracies;
   c. card event: compute hash; create the card (pending, trigger, reference source, also-fine) if absent, else link the game (repeat); set `games.card_mapping_id`;
   d. store outcome, theory exit, event ply/trigger, `analysis_ms`, `processed_at`; clear `last_error`. On error: roll back, store `last_error`, leave unprocessed, continue.
3. Push pending cards through the configured card targets (`CardTarget`; v1: Anki only).
4. Return a `RunSummary`.
Extension point: a list of per-game hooks called after step 2c with the detection result (used by the card lifecycle change for card visits).

### Inaccuracies table
`inaccuracies`: `id`, `game_id` (FK -> games, `ON DELETE CASCADE`), `ply`, `fen` (normalised), `played_uci`, `reference_uci`, `cp_loss`, `created_at`; index (`fen`, `played_uci`); its own generated migration.

### Progress and locking
In-memory `RunProgress` (phase `fetching` | `analysing` | `pushing`, games done/total, current game id, user moves judged in the current game) updated through the detector's `on_progress`. A process-wide lock prevents concurrent runs (CLI and API share the same function; the API change adds a cross-process file lock if needed).

### CLI
`commander` with subcommands; `bin: { "opening2anki": ... }` in `backend/package.json` (development: `npm run cli -w backend -- <command>` via tsx). Exit codes: 0 ok, 1 fatal (e.g. Stockfish missing, DB unusable, file unreadable), 2 completed with per-game or per-card failures.

## Risks / Trade-offs

- [Long first runs] -> Progress output; cache makes later runs fast.
- [Transaction per game] -> Slightly slower than batching, but no partial state after a crash.
