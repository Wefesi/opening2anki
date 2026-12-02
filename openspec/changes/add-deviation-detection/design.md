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
2. Normal at `engine_depth` (18): loss >= `mistake_threshold + verify_margin` (50 + 15 = 65) -> mistake, stop.
3. Otherwise verify at `verify_depth` (22): its loss alone decides fine / inaccuracy / mistake.
The deepest stage that ran provides all reported numbers. Every stage goes through the evaluation cache, so a recurring position (the typical habit case) is searched deeply only once.

Measured on the example game (Stockfish 16, 2 threads, cloud container), loss in cp per depth:
```
move       d12   d18   d22
5...d6      35     3    50   <- depth 18 alone would call it fine
7...Qe7     17    32    24
11...Bd7    39    21    12
13...O-O   114   112   121   <- stable at every depth
```
Small losses are dominated by depth noise; only clear mistakes may skip verification. An earlier variant ("depth 18 is final unless close to a threshold") was rejected because it misses 5...d6.

### Result types
`OpeningOutcome`: `bad_deviation`, `no_mistake`, `no_user_moves`.
`Trigger`: `mistake`, `habit`.
`DetectionResult(outcome, trigger, theory_exit_ply, theory_exit_by, event: JudgedMove | None, inaccuracies: list[JudgedMove], card_visits: list[CardVisit])`.
`JudgedMove` = ply, fen_before, played (uci, san), reference (uci, san), reference_source, cp_loss, eval_reference, eval_played, mate flags, also_fine (san, loss), master_stats.
`CardVisit` = ply, fen, played_uci, card ids at that position.

### Progress and errors
`on_progress(ply)` after each judged user move. `OpeningBookUnavailable` / `EngineFailure` propagate; the pipeline keeps the game unprocessed.

## Risks / Trade-offs

- [Verification at depth 22 costs time: ~6-20 s per position in the cloud container, expected 3-5x faster on a desktop PC] -> Only moves not cleared by the quick check and not clear mistakes are verified (5 of 13 judged moves in the example game); results are cached per position, so recurring lines are cheap after the first game; all depths are user settings; a benchmark task measures the real runtime on the user's PC.
- [Even depth 22 is not exact for 30-50 cp losses] -> Accepted; the habit rule needs a repeat, and borderline cases may land on either side of a threshold.
- [Habit needs a second occurrence] -> Accepted: one-off inaccuracies are treated as noise by design.
- [Stricter one-card-per-game] -> A later mistake in a game whose card event was a habit is not carded in that game; it will surface in another game.
