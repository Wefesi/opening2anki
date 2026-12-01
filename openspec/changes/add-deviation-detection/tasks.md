# Tasks

## 1. Result types and fakes

- [ ] 1.1 Implement `OpeningOutcome` enum (`bad_deviation`, `sound_exit`, `stayed_in_book`, `opponent_left_book`, `no_user_moves`), `DeviationResult` and `DetectionResult`; verify they serialise to plain dicts in a unit test
- [ ] 1.2 Add deterministic fake provider and fake engine fixtures (book by FEN, scores by move); verify they are importable from `tests/conftest.py`

## 2. Detector

- [ ] 2.1 Implement the traversal (opponent/user distinction, book check per ply, `max_opening_ply`, end of game); verify tests for `stayed_in_book` (engine never called), `opponent_left_book` and `no_user_moves`
- [ ] 2.2 Implement correct-move selection (engine-best book move, engine best when no book moves); verify both scenarios with the fakes
- [ ] 2.3 Implement loss calculation and classification against `deviation_threshold_cp`; verify tests: loss 80 at threshold 80 -> bad, loss 35 -> sound, worse starting eval still bad
- [ ] 2.4 Build `DeviationResult` incl. master stats; verify a test playing as Black reports ply 10 with Black to move
- [ ] 2.5 Ensure early return after the first user deviation and propagation of `OpeningBookUnavailable`/`EngineFailure`; verify a later-blunder test and an error test

## 3. Integration check

- [ ] 3.1 Add an integration test (marked engine-dependent) using a cached Masters fixture and real Stockfish on a known game; verify the detected ply and correct move match the expected values
