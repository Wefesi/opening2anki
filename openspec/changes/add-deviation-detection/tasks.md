# Tasks

## 1. Result types and fakes

- [ ] 1.1 Implement `OpeningOutcome`, `Trigger`, `JudgedMove`, `CardVisit` and `DetectionResult`; verify they serialise to plain dicts in a unit test
- [ ] 1.2 Add deterministic fakes (provider by FEN, engine scores by move and depth with call counter, `inaccuracy_count` and `cards_at` lookups) in `backend/test/fakes.ts`; verify they are importable

## 2. Detector

- [ ] 2.1 Implement the traversal over user moves within `max_opening_ply` with per-position book/engine mode and theory exit; verify tests: opponent rare move does not stop, thin theory (5 master games) -> engine mode, transposition back into book, ply 31 ignored, `no_user_moves`
- [ ] 2.2 Implement reference selection and the combined search (book: book moves + played; engine: top-5, re-search with played move if missing) and book-move acceptance; verify tests incl. engine call counter = 0 for book moves and all numbers from one search when the played move is outside the top 5
- [ ] 2.3 Implement staged evaluation (quick 12 clears < 15; depth 18 >= 65 -> mistake; otherwise depth 22 decides); verify tests: quick 5 -> fine without deeper calls, 35/3/50 -> mistake, 20/26/41 -> inaccuracy, 114/112 -> mistake without verification
- [ ] 2.4 Implement classification and card events (mistake, habit via `inaccuracy_count`, first event ends the search, inaccuracies recorded); verify tests reproducing the Dutch game: first game 5...d6 inaccuracy + 13...O-O mistake; second game 5...d6 habit event
- [ ] 2.5 Report card visits over the whole window (also after the event) and also-fine moves (< inaccuracy threshold); verify tests for a visit after the event and `Be4` listed for a `Bd5` reference
- [ ] 2.6 Build event/inaccuracy details with evaluations from the user's perspective, `on_progress`, error propagation; verify a Black game reports ply 26 and positive evals for good Black moves, plus an error test

## 3. Integration check

- [ ] 3.1 Add an engine-dependent integration test (Threads=1) using the Dutch game (`backend/test/fixtures/dutch_c3.pgn`) with a cached Masters fixture (5 master games after 5.c3): verify theory exit ply 10 by the opponent, 5...d6 judged with loss >= 30 (inaccuracy or mistake), 13...O-O judged as mistake with reference `Bd5` when reached, and source `engine`
- [ ] 3.2 Add a benchmark command/test (not in CI) that analyses `examples/sample_games.pgn` with an empty cache and again with a warm cache and prints the time per game; run it on the user's Windows PC and record the numbers in design.md
