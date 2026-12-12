# Design

## Context

See proposal.md. Own UCI wrapper over `node:child_process` (no engine library); chess.js converts moves between UCI and SAN. Depth comes from user settings (default 18); threads and hash from bootstrap settings.

## Goals / Non-Goals

**Goals:**
- One engine process reused for a whole processing run.
- Results independent of score perspective confusion.

**Non-Goals:**
- Downloading or bundling Stockfish.
- Time-based search limits (depth only, for reproducibility).

## Decisions

### Discovery
`STOCKFISH_PATH` if set (must exist and be executable), else an own PATH lookup for `stockfish` (on Windows honouring `PATHEXT`, so `stockfish.exe` is found). Missing -> `EngineNotFound` with a message naming `STOCKFISH_PATH` and the README section.

### Lifecycle
`EngineAnalyzer` with `start()` / `stop()` (callers use `try/finally`): start spawns the process, sends `uci` / `isready` and sets `Threads` / `Hash`; stop sends `quit` and kills the process after a grace period. On unexpected process exit or a timeout (depth-scaled, generous) the analyzer restarts the engine once and retries the call; a second failure raises `EngineFailure`.

### UCI protocol
Per search: `position fen <fen>`, `setoption name MultiPV value <n>`, `go depth <d> [searchmoves <uci...>]`; the wrapper parses `info ... depth <d> ... multipv <k> score cp <x> | score mate <y> ... pv <moves>` lines and keeps the last line per `multipv` at the target depth, ending at `bestmove`. `searchmoves` restricts the search to given candidates (book moves, played move). One search at a time per engine process; requests are queued.

### Scores
All scores are returned from the perspective of the side to move in the analysed position (`score.pov(board.turn)`). Mate scores map to +-10000 cp (sign by who mates). `PositionEval` = score_cp, is_mate, best_move, pv.

### Candidate ranking
`rank_moves(board, depth, candidates)` uses `analyse(..., multipv=len(candidates), searchmoves=candidates)` and returns candidates ordered by score, each with its score from the mover's view.

### Combined search
`evaluate_with_played(board, depth, candidates|None, played)` returns reference, alternatives and played move from ONE search: with candidates (book mode) `searchmoves = candidates + played`; without (engine mode) an unrestricted multipv-5 search, and if `played` is missing from it, a second search with `searchmoves = top5 + played` whose results replace the first entirely. Separate searches for reference and played move are not used: in the example game they reported 5...d6 at -43 in its own search while the multipv search ranked it below -48.

### Centipawn loss
`centipawn_loss(reference_score, played_score) = max(0, reference_score - played_score)`, both from the mover's view at the same depth. The played move's score comes from the same `searchmoves` search as the reference where possible (one engine call with reference candidates + played move), avoiding inconsistencies between separate searches. Which move is the reference is decided by the deviation detector (see that change).

### Evaluation cache
Every search goes through `cached_search(board, depth, searchmoves=None|list)`. Key = normalised FEN (no move counters) + depth + sorted UCI list of `searchmoves` (`*<n>` for an unrestricted search with n lines, e.g. `*1`, `*5`, since the number of lines changes the result). Value = JSON of the multipv lines (move, score_cp, is_mate, pv). Stored in the new table `engine_cache` (`fen`, `depth`, `moves_key`, `result_json`, `created_at`; UNIQUE(`fen`, `depth`, `moves_key`); its own generated migration). Results of a deeper search are not reused for a shallower key (kept simple and deterministic). The cache is never expired; engine upgrades change evaluations only marginally and the user can clear it.

### Hash reuse
`ucinewgame` (the `ucinewgame` command) is sent only when the analysed game changes, so the transposition table is kept between the user moves of one game. The cache and hash reuse are independent: the cache skips searches entirely, the hash speeds up searches that still run.

## Risks / Trade-offs

- [Cache grows over time] -> One small row per searched position/depth; thousands of rows stay in the low MB range.

- [Engine non-determinism with Threads > 1] -> Small eval jitter near the threshold; acceptable, documented. Tests use Threads=1.
- [Depth 18 runtime on slow machines] -> Only one position per game is analysed, so total cost stays small.
