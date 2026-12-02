# Proposal

## Why

This is the core rule of opening2anki: find the moment in the opening that is worth learning and turn it into exactly one card per game. The reference for "correct" is master theory where it exists and Stockfish where it does not. Clear mistakes are learned immediately; small inaccuracies only become cards when they turn out to be a habit, so the user learns recurring gaps without flooding Anki with noise. The same pass also notices when the user reaches the position of an existing card, so learned cards can be retired.

Order: change 6 of 16. Depends on `add-opening-book`, `add-engine-analysis`. Pure analysis: no database writes and no Anki access.

## What Changes

- Walk the user's moves up to the configured maximum opening ply (default 30 = 15 moves per side). Opponent moves are not judged.
- Per user move, choose **book mode** (position has book moves with >= minimum master games) or **engine mode** (otherwise). Book moves are accepted without engine work.
- Classify every other user move by its loss against the reference move: **fine** (< inaccuracy threshold, default 30 cp), **inaccuracy** (30-49 cp), **mistake** (>= mistake threshold, default 50 cp); absolute evaluation is ignored.
- A **mistake** is a card event. An **inaccuracy** is recorded; when the same inaccuracy (same position, same move) occurs for the 2nd time (configurable), it is a card event (**habit**). The first card event ends the search for that game.
- Three-stage evaluation: quick check (depth 12) clears obviously fine moves, depth 18 confirms clear mistakes, and every remaining case is decided at depth 22, because small losses fluctuate strongly with depth (measured: 5...d6 = 3 cp at depth 18, 50 cp at depth 22). All candidate moves and the played move are evaluated in **one** engine search.
- Report visits to positions that already have a card (with the move played), across the whole opening window, for mastery tracking.
- Record theory exit (ply, user/opponent), inaccuracies, the card event (ply, trigger, reference source, also-fine moves).

## Capabilities

### New Capabilities
- `deviation-detection`: Determining, per game, the user's first card-worthy event in the opening (mistake or repeated inaccuracy), its reference move and source, recorded inaccuracies, theory exit and visits to existing card positions.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/analysis/deviation_detector.py`, `backend/tests/test_deviation_detector.py`.
- Uses: `opening-book`, `engine-analysis` (combined search, evaluation cache); settings `mistake_threshold_cp`, `inaccuracy_threshold_cp`, `habit_repeat_count`, `quick_check_depth`, `engine_depth`, `verify_depth`, `verify_margin_cp`, `min_master_games`, `max_opening_ply`.
- Inputs from persistence (injected lookups): previous inaccuracy counts per (position, move), existing cards per position.
