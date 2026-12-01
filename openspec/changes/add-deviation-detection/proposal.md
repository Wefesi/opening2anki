# Proposal

## Why

This is the core rule of opening2anki: find the first moment the user, not the opponent, leaves master theory and decide whether that was a real mistake. It combines the opening book and the engine into exactly one decision per game, and must be precise enough that every card is worth learning.

## What Changes

- Walk a game from the starting position, checking each move against the opening book until theory is left or the opening phase ends.
- If the opponent leaves theory first, the game ends without a card (`opponent_left_book`).
- On the user's first out-of-book move, pick the correct move (engine-best among book moves, or the engine's best move when the position has no book moves) and compute the centipawn loss of the played move against it.
- Classify the result as `bad_deviation` (loss >= threshold, regardless of the absolute evaluation), `sound_exit`, `stayed_in_book` or `no_user_moves`.
- Return a detailed deviation result (position, moves, evaluations, loss, master statistics) for card generation.

## Capabilities

### New Capabilities
- `deviation-detection`: Determining the opening outcome of a game and the first bad deviation of the user from master theory.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/analysis/deviation_detector.py`, `backend/tests/test_deviation_detector.py`.
- Uses: `opening-book` and `engine-analysis` capabilities; settings `deviation_threshold_cp`, `engine_depth`, `min_master_games`, `max_opening_ply`.
