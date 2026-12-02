# Design

## Context

See proposal.md. Depends on `add-game-import-and-opening-book` (provider) and `add-engine-analysis` (combined search with cache). The detector stays pure: settings snapshot, provider, engine and two read-only lookups (`inaccuracy_count(fen, played_uci)`, `cards_at(fen)`) are injected; persistence and Anki actions happen in the pipeline.

The rules were derived from a real game (Dutch Defence, user Black): 13...O-O (125 cp) is a clear mistake; 5...d6 (~40 cp at depth 22, only 1-26 cp at depths 10-18) is a recurring inaccuracy in that line and should become a card once it repeats.

## Goals / Non-Goals

**Goals:**
- Deterministic, fully testable orchestration with fake provider/engine/lookups.
- Reliable classification near the thresholds despite engine depth noise.
- A few seconds per game on average.

**Non-Goals:**
- Writing to the database or Anki (pipeline).
- Judging opponent moves, or any move after the opening window.

## Decisions

### Traversal
```
card_event = None
for each user move (ply <= max_opening_ply):
    if cards_at(fen): record visit(ply, fen, played)          # always, also after card_event
    if card_event: continue                                     # only visits after the event
    book = provider.get_book_moves(fen)                         # >= min_master_games
    if book and played in book: continue                        # accepted, no engine
    note theory exit on first such move (by user if book else opponent)
    judged = evaluate(board, played, book)                      # staged, see below
    if judged.loss >= mistake_threshold:  card_event = (MISTAKE, judged)
    elif judged.loss >= inaccuracy_threshold:
        record inaccuracy
        if inaccuracy_count(fen, played) + 1 >= habit_repeat_count: card_event = (HABIT, judged)
outcome = card_event ? card_event : no_mistake / no_user_moves
```

### Combined search (fixes inconsistent numbers seen in the example game)
- Book mode: one search with `root_moves = book moves + played`, multipv = all; reference = best book move.
- Engine mode: unrestricted multipv-5 search; if the played move is among the lines, use it; otherwise one search with `root_moves = top-5 + played`, and **all** numbers (reference, alternatives, played) come from that single search.
- loss = max(0, score(reference) - score(played)); `also_fine` = other evaluated moves with loss < inaccuracy threshold.

### Staged evaluation
1. Quick at `quick_check_depth` (12): loss < `inaccuracy_threshold - verify_margin` (30 - 15 = 15) -> fine, stop.
2. Normal at `engine_depth` (18): if the loss is not within `verify_margin` (15) of either threshold (i.e. outside 15..65 with defaults), its classification is final.
3. Verify at `verify_depth` (22): decides the close cases.
The deepest stage that ran provides all reported numbers. Every stage goes through the evaluation cache, so a recurring position (the typical habit case) is searched deeply only once.

### Result types
`OpeningOutcome`: `bad_deviation`, `no_mistake`, `no_user_moves`.
`Trigger`: `mistake`, `habit`.
`DetectionResult(outcome, trigger, theory_exit_ply, theory_exit_by, event: JudgedMove | None, inaccuracies: list[JudgedMove], card_visits: list[CardVisit])`.
`JudgedMove` = ply, fen_before, played (uci, san), reference (uci, san), reference_source, cp_loss, eval_reference, eval_played, mate flags, also_fine (san, loss), master_stats.
`CardVisit` = ply, fen, played_uci, card ids at that position.

### Progress and errors
`on_progress(ply)` after each judged user move. `OpeningBookUnavailable` / `EngineFailure` propagate; the pipeline keeps the game unprocessed.

## Risks / Trade-offs

- [Verification at depth 22 costs time] -> Only for close cases; cached per position; recurring lines are cheap after the first game.
- [Habit needs a second occurrence] -> Accepted: one-off inaccuracies are treated as noise by design.
- [Stricter one-card-per-game] -> A later mistake in a game whose card event was a habit is not carded in that game; it will surface in another game.
