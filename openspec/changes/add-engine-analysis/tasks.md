# Tasks

## 1. Engine wrapper

- [ ] 1.1 Add a pytest marker/fixture that skips tests when Stockfish is not found; verify engine tests show as skipped on a machine without Stockfish
- [ ] 1.2 Implement engine discovery (`STOCKFISH_PATH`, PATH lookup) raising `EngineNotFound` with a helpful message; verify unit tests with a temporary fake path and an empty PATH
- [ ] 1.3 Implement `EngineAnalyzer` context manager with `start()`/`stop()` and Threads/Hash options; verify a test that starts and stops the engine twice without leaking processes
- [ ] 1.4 Implement `analyse(board, depth) -> PositionEval` with side-to-move perspective; verify start position ~0 cp and a queen-up position positive for both colours to move
- [ ] 1.5 Implement mate conversion (+-10000, mate flag); verify pure unit tests on `chess.engine.Mate` values and an engine test on a mate-in-one position
- [ ] 1.6 Implement crash/timeout recovery (restart once, then `EngineFailure`); verify a test that kills the engine process mid-run

## 2. Move comparison

- [ ] 2.1 Implement `top_moves(board, depth, n)` (unrestricted multipv) and `rank_moves(board, depth, candidates)` via `root_moves` multipv; verify `top_moves` returns n ordered distinct moves, and verify `e4` ranks above `a3` from the start position
- [ ] 2.2 Implement `centipawn_loss` and `evaluate_with_played` (one search incl. the played move; re-search with `root_moves = top5 + played` when it is missing); verify a test that all scores come from a single `analyse` call result, and verify tests: equal move -> 0, better move -> 0, hanging knight -> >= 200, boundary exactly at 50

## 3. Performance

- [ ] 3.1 Add the `EngineCache` model with migration `0003_engine_cache` and document it in `docs/db_schema.md`; verify the migration guard tests pass and a duplicate cache key is rejected
- [ ] 3.2 Implement `cached_search` on top of `engine_cache` (key fen+depth+moves_key, JSON value); verify tests: second identical search makes no engine call (also with a new analyzer instance), different depth or candidate set triggers a search
- [ ] 3.3 Send `ucinewgame` only when the game changes (hash kept within a game); verify with a fake engine that the new-game signal is sent once per game
