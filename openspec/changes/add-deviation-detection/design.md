# Design

## Context

See proposal.md. Depends on `add-game-import-and-opening-book` (provider) and `add-engine-analysis` (analyzer with evaluation cache). Settings are passed in as a snapshot so a run uses consistent values.

## Goals / Non-Goals

**Goals:**
- Pure, deterministic orchestration, fully testable with fake provider and fake engine.
- No engine call for user moves that are book moves.
- Typical runtime of a few seconds per game at depth 18.

**Non-Goals:**
- Persisting results or creating cards (pipeline phase).
- Judging opponent moves or any move after the user's first mistake or after the maximum opening ply.
- Parallel analysis of several games.

## Decisions

### Traversal (decided with the user)
```
board = start; theory_exit = None
for ply, move in mainline (ply 1-based):
    if ply > max_opening_ply: break
    if move is by opponent: board.push(move); continue
    book = provider.get_book_moves(board)            # filtered by min_master_games
    if book and move in book: board.push(move); continue          # accepted, no engine
    if theory_exit is None:
        theory_exit = (ply, "user" if book else "opponent")
    reference_source = "book" if book else "engine"
    result = evaluate(board, move, book)              # two-stage, see below
    if result.loss >= threshold: return BAD_DEVIATION(ply, result, reference_source, theory_exit)
    board.push(move)
return NO_MISTAKE(theory_exit)   or NO_USER_MOVES if the user made no move
```
- The book is checked per position, so transpositions back into known positions return to book mode automatically.
- `theory_exit.by = "opponent"` means: the position before the user's move had no book moves (an opponent move, or theory simply thinning out, left the book). `"user"` means the user played a non-book move in a book position.
- Absolute evaluation is ignored: a loss >= threshold in an already winning or losing position is still a mistake.

### Reference move and loss
- Book mode: rank the book moves plus the played move in one `root_moves` multipv search; reference = highest-ranked book move.
- Engine mode: reference = engine best move from an unrestricted multipv-5 search (`top_moves`); played move scored with a `root_moves=[played]` search at the same depth unless it is among the top 5.
- loss = max(0, score(reference) - score(played)), mover's perspective. If the played move is the reference, loss = 0 without a second search.

### Also-fine moves (decided with the user)
For a mistake, `also_fine` = all evaluated moves other than the reference whose loss relative to the reference is below the threshold: in book mode the ranked book moves, in engine mode the multipv-5 lines. Taken from the deep search. Shown on the card back so the user can grade an alternative answer themselves.

### Two-stage evaluation
1. Quick check at `quick_check_depth` (default 10).
2. If quick loss < `deep_check_min_loss_cp` (default 30): accept the move as no mistake.
3. Otherwise repeat at `engine_depth` (default 18); the deep result alone decides and is the one reported on the card.
All searches go through the analyzer's evaluation cache.

### Engine state within a game
One engine instance per run; the hash table is not cleared between the moves of one game (`ucinewgame` only when a new game starts), so successive searches reuse work.

### Result types
`OpeningOutcome`: `bad_deviation`, `no_mistake`, `no_user_moves`.
`DetectionResult(outcome, theory_exit_ply, theory_exit_by, mistake: MistakeResult | None)`.
`MistakeResult` = fen_before, played (uci, san), reference (uci, san), reference_source (`book`/`engine`), ply, cp_loss, eval_reference, eval_played, mate flags, also_fine (list of san + loss), master_stats (book moves of the position; empty in engine mode).

### Progress and errors
The detector calls an optional `on_progress(game_ply)` callback after each judged user move (used by the pipeline for progress display). `OpeningBookUnavailable` and `EngineFailure` propagate; the pipeline keeps the game unprocessed and retries next run.

## Risks / Trade-offs

- [Engine work grows from one search per game to up to ~15 user moves] -> Book moves skip the engine; the quick check filters most moves; the evaluation cache removes repeated positions across games; hash reuse within a game. Expected a few seconds per game; depth settings are user-tunable.
- [Quick check misses a mistake only visible at full depth] -> The deep threshold is set well below the card threshold (30 vs 50) and is configurable; rare in opening positions.
- [More cards in sharp or one-sided positions] -> Accepted by design (absolute evaluation ignored).
