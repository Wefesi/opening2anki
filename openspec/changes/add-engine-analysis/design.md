# Design

## Context

See proposal.md. Uses `python-chess` (`chess.engine.SimpleEngine.popen_uci`). Depth comes from user settings (default 18); threads and hash from bootstrap settings.

## Goals / Non-Goals

**Goals:**
- One engine process reused for a whole processing run.
- Results independent of score perspective confusion.

**Non-Goals:**
- Downloading or bundling Stockfish.
- Time-based search limits (depth only, for reproducibility).

## Decisions

### Discovery
`STOCKFISH_PATH` if set (must exist and be executable), else `shutil.which("stockfish")` (finds `stockfish.exe` on Windows via PATHEXT). Missing -> `EngineNotFound` with a message naming `STOCKFISH_PATH` and the README section.

### Lifecycle
`EngineAnalyzer` is a context manager: `start()` spawns the process and sets `Threads`/`Hash`; `stop()` quits. On `EngineTerminatedError` or a timeout (depth-scaled, generous) the analyzer restarts the engine once and retries the call; a second failure raises `EngineFailure`.

### Scores
All scores are returned from the perspective of the side to move in the analysed position (`score.pov(board.turn)`). Mate scores map to +-10000 cp (sign by who mates). `PositionEval` = score_cp, is_mate, best_move, pv.

### Candidate ranking
`rank_moves(board, depth, candidates)` uses `analyse(..., multipv=len(candidates), root_moves=candidates)` and returns candidates ordered by score, each with its score from the mover's view.

### Combined search
`evaluate_with_played(board, depth, candidates|None, played)` returns reference, alternatives and played move from ONE search: with candidates (book mode) `root_moves = candidates + played`; without (engine mode) an unrestricted multipv-5 search, and if `played` is missing from it, a second search with `root_moves = top5 + played` whose results replace the first entirely. Separate searches for reference and played move are not used: in the example game they reported 5...d6 at -43 in its own search while the multipv search ranked it below -48.

### Centipawn loss
`centipawn_loss(reference_score, played_score) = max(0, reference_score - played_score)`, both from the mover's view at the same depth. The played move's score comes from the same `root_moves` search as the reference where possible (one engine call with reference candidates + played move), avoiding inconsistencies between separate searches. Which move is the reference is decided by the deviation detector (see that change).

### Evaluation cache
Every search goes through `cached_search(board, depth, root_moves=None|list)`. Key = normalised FEN (no move counters) + depth + sorted UCI list of `root_moves` (`*` for an unrestricted search). Value = JSON of the multipv lines (move, score_cp, is_mate, pv). Stored in the new table `engine_cache` (`fen`, `depth`, `moves_key`, `result_json`, `created_at`; UNIQUE(`fen`, `depth`, `moves_key`); migration `0003_engine_cache`). Results of a deeper search are not reused for a shallower key (kept simple and deterministic). The cache is never expired; engine upgrades change evaluations only marginally and the user can clear it.

### Hash reuse
`ucinewgame` (python-chess `game=` argument) is sent only when the analysed game changes, so the transposition table is kept between the user moves of one game. The cache and hash reuse are independent: the cache skips searches entirely, the hash speeds up searches that still run.

## Risks / Trade-offs

- [Cache grows over time] -> One small row per searched position/depth; thousands of rows stay in the low MB range.

- [Engine non-determinism with Threads > 1] -> Small eval jitter near the threshold; acceptable, documented. Tests use Threads=1.
- [Depth 18 runtime on slow machines] -> Only one position per game is analysed, so total cost stays small.
