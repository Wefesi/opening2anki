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

### Centipawn loss
`centipawn_loss(reference_score, played_score) = max(0, reference_score - played_score)`, both from the mover's view at the same depth. The played move's score comes from the same `root_moves` search as the reference where possible (one engine call with reference candidates + played move), avoiding inconsistencies between separate searches. Which move is the reference is decided by the deviation detector (see that change).

## Risks / Trade-offs

- [Engine non-determinism with Threads > 1] -> Small eval jitter near the threshold; acceptable, documented. Tests use Threads=1.
- [Depth 18 runtime on slow machines] -> Only one position per game is analysed, so total cost stays small.
