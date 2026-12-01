# Design

## Context

See proposal.md. Depends on `add-game-import-and-opening-book` (provider) and `add-engine-analysis` (analyzer). Settings are passed in as a snapshot so a run uses consistent values.

## Goals / Non-Goals

**Goals:**
- Pure, deterministic orchestration that is fully testable with fake provider and fake engine.
- No engine call for games that never reach a user deviation.

**Non-Goals:**
- Persisting results or creating cards (pipeline phase).
- Any analysis after the first user deviation.

## Decisions

### Traversal
```
board = start
for ply, move in mainline (ply 1-based):
    if ply > max_opening_ply:            -> STAYED_IN_BOOK
    book = provider.get_book_moves(board)
    if move by opponent:
        if move not in book:             -> OPPONENT_LEFT_BOOK (exit_ply = ply)
    else (user move):
        if move in book: continue
        -> evaluate deviation at this ply  (exit_ply = ply)
    board.push(move)
end of game while in book                -> STAYED_IN_BOOK (or NO_USER_MOVES if user never moved)
```
The book check for the opponent uses the same minimum master games rule as for the user.

### Correct move and loss (decided with the user)
- Book moves exist in the position: rank them with the engine (`rank_moves`); the highest-ranked book move is the correct move.
- No book moves in the position (reached by theory, but every continuation is below the minimum): the engine's best move is the correct move.
- Loss = score(correct move) - score(played move), floored at 0. Measuring against the correct move (not the overall engine best) keeps the card consistent: a move better than the shown answer can never produce a card.
- Absolute evaluation is ignored: a deviation in an already worse position (e.g. -2 in a gambit line) still produces a card when the loss reaches the threshold.

### Result type
`DetectionResult(outcome, exit_ply, deviation: DeviationResult | None)`; `DeviationResult` = fen_before, played (uci, san), correct (uci, san), ply, cp_loss, eval_before (score of correct move), eval_after (score of played move), is_mate flags, master_stats (book moves of the position).

### Errors
`OpeningBookUnavailable` and `EngineFailure` propagate unchanged; the pipeline marks the game as failed and retries it next run.

## Risks / Trade-offs

- [Book move count noise for the opponent] -> A rare but sound opponent move (< 10 master games) ends the opening without a card; accepted by design (cards only for the user's own deviations).
- [Ranking all book moves costs time] -> Typically < 10 candidates, one multipv search per game.
