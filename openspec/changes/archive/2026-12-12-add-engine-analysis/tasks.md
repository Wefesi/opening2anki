# Tasks

## 1. Engine wrapper

- [x] 1.1 Add a Vitest helper (`describe.skipIf` when Stockfish is not found) for engine-dependent tests; verify engine tests show as skipped on a machine without Stockfish
- [x] 1.2 Implement engine discovery (`STOCKFISH_PATH`, PATH lookup) raising `EngineNotFound` with a helpful message; verify unit tests with a temporary fake path and an empty PATH
- [x] 1.3 Implement the UCI wrapper and `EngineAnalyzer` with `start()`/`stop()`, Threads/Hash options and info-line parsing; verify a test that starts and stops the engine twice without leaking processes
- [x] 1.4 Implement `analyse(board, depth) -> PositionEval` with side-to-move perspective; verify start position ~0 cp and a queen-up position positive for both colours to move
- [x] 1.5 Implement mate conversion (+-10000, mate flag); verify pure unit tests on parsed `score mate N` lines and an engine test on a mate-in-one position
- [x] 1.6 Implement crash/timeout recovery (restart once, then `EngineFailure`); verify a test that kills the engine process mid-run

## 2. Move comparison

- [x] 2.1 Implement `top_moves(board, depth, n)` (unrestricted multipv) and `rank_moves(board, depth, candidates)` via `searchmoves` multipv; verify `top_moves` returns n ordered distinct moves, and verify `e4` ranks above `a3` from the start position
- [x] 2.2 Implement `centipawn_loss` and `evaluate_with_played` (one search incl. the played move; re-search with `searchmoves = top5 + played` when it is missing); verify a test that all scores come from a single `analyse` call result, and verify tests: equal move -> 0, better move -> 0, hanging knight -> >= 200, boundary exactly at 50

## 3. Performance

- [x] 3.1 Add the `EngineCache` model with its generated migration and document it in `docs/db_schema.md`; verify the migration guard checks pass and a duplicate cache key is rejected
- [x] 3.2 Implement `cached_search` on top of `engine_cache` (key fen+depth+moves_key, JSON value); verify tests: second identical search makes no engine call (also with a new analyzer instance), different depth or candidate set triggers a search
- [x] 3.3 Send `ucinewgame` only when the game changes (hash kept within a game); verify with a fake engine that the new-game signal is sent once per game
