# Proposal

## Why

This is the core rule of opening2anki: find the user's first real mistake in the opening and turn it into exactly one card. The reference for "correct" is master theory where it exists and Stockfish where it does not, so the user also learns how to punish rare or inaccurate opponent moves, not only their own departures from theory.

## What Changes

- Walk the user's moves up to the configured maximum opening ply (default 30 = 15 moves per side). Opponent moves are not judged.
- Per user move, decide the reference mode from the position before the move: **book mode** if the position has book moves (>= minimum master games), otherwise **engine mode**.
- Book mode: a book move is accepted without engine work; any other move is compared with the engine-best book move.
- Engine mode: the move is compared with Stockfish's best move.
- The first user move whose centipawn loss reaches the threshold is the mistake (regardless of the absolute evaluation); the search stops there. Moves below the threshold do not stop the search.
- Two-stage evaluation to keep runtime low: a quick shallow check per move, the full-depth check only when the quick check is close to the threshold.
- Collect the moves that would also have been fine (loss below the threshold) for the card's back side.
- Record where theory ended (ply, and whether the user or the opponent caused it) and, for a mistake, whether the reference came from the book or the engine.
- Report progress per analysed move to the processing run.

## Capabilities

### New Capabilities
- `deviation-detection`: Determining the user's first opening mistake in a game, its reference move and reference source, and where master theory ended.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/analysis/deviation_detector.py`, `backend/tests/test_deviation_detector.py`.
- Uses: `opening-book` and `engine-analysis` (incl. its evaluation cache); settings `deviation_threshold_cp`, `engine_depth`, `quick_check_depth`, `deep_check_min_loss_cp`, `min_master_games`, `max_opening_ply`.
