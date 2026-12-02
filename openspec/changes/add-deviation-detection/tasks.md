# Tasks

## 1. Result types and fakes

- [ ] 1.1 Implement `OpeningOutcome` (`bad_deviation`, `no_mistake`, `no_user_moves`), `MistakeResult` and `DetectionResult` (incl. theory exit ply/by); verify they serialise to plain dicts in a unit test
- [ ] 1.2 Add deterministic fake provider and fake engine fixtures (book by FEN, scores by move and depth, call counter); verify they are importable from `tests/conftest.py`

## 2. Detector

- [ ] 2.1 Implement the traversal over user moves within `max_opening_ply`, skipping opponent moves, with per-position book/engine mode; verify tests: opponent rare move does not stop, transposition back into book, mistake at ply 31 ignored, `no_user_moves`
- [ ] 2.2 Implement reference selection (engine-best book move via one `root_moves` search, engine best in engine mode) and book-move acceptance without engine calls; verify tests incl. engine call counter = 0 for book moves
- [ ] 2.3 Implement two-stage evaluation (`quick_check_depth`, `deep_check_min_loss_cp`, `engine_depth`); verify tests: quick 10 -> no deep call, quick 60/deep 40 -> no mistake, quick 60/deep 120 -> mistake with deep values reported
- [ ] 2.4 Implement first-mistake logic (threshold inclusive, absolute eval ignored, sound moves continue); verify tests: sideline then tactic at move 9, loss exactly 50, winning +900 -> +600, unpunished opponent blunder
- [ ] 2.5 Record theory exit (ply, user/opponent) and build `MistakeResult` incl. reference source, also-fine moves (loss < threshold) and master stats; verify an also-fine test (`c4` listed) and verify tests for both exit kinds and a Black game reporting ply 10
- [ ] 2.6 Add the `on_progress` callback and propagate `OpeningBookUnavailable`/`EngineFailure`; verify a progress-count test and an error test

## 3. Integration check

- [ ] 3.1 Add an integration test (engine-dependent) with a cached Masters fixture and real Stockfish on a known game with a book-mode and an engine-mode mistake; verify ply, reference move and source, and that the run takes < 10 s at default depths
