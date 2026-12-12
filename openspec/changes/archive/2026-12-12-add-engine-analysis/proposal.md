# Proposal

## Why

Deciding whether leaving theory was a mistake requires an objective evaluation. A local Stockfish binary provides it, but needs a robust wrapper: finding the binary on Windows/macOS/Linux, consistent score perspective, mate handling and crash recovery, so the deviation detector can rely on plain numbers.

Order: change 5 of 16. Depends on `add-persistence`, `add-opening-book` (position normalisation).

## What Changes

- Locate and run a user-installed Stockfish (configured path or system PATH, including `stockfish.exe` on Windows) with a clear error if it is missing.
- Evaluate positions at the configured depth, returning centipawn score from the side to move, best move and principal variation.
- Rank a restricted set of candidate moves (needed to pick the best book move).
- Compute centipawn loss of a played move relative to a reference move.
- Convert mate scores to a capped centipawn value.
- Recover from a crashed engine once, then fail the affected analysis.
- Persistent evaluation cache: an identical search (position, depth, searched moves) is answered from the local database instead of the engine, also across runs.
- Keep the engine's hash table between the searches of one game to reuse work.

## Capabilities

### New Capabilities
- `engine-analysis`: Local engine discovery, position evaluation, candidate ranking and centipawn-loss calculation.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/src/analysis/engine_analyzer.ts`, `backend/test/engine-analyzer.test.ts`, Vitest skip helper for Stockfish-dependent tests.
- Data: new `engine_cache` table with its own migration; `docs/db_schema.md`.
- External: Stockfish binary installed by the user (`STOCKFISH_PATH`, `ENGINE_THREADS`, `ENGINE_HASH_MB`).
- CI: engine tests run on Ubuntu (pinned, cached official Stockfish release), skipped elsewhere.
