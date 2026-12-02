# Tasks

## 1. Card content

- [ ] 1.1 Implement `compute_card_hash` (normalised FEN + correct UCI + type); verify stability tests incl. different move counters
- [ ] 1.2 Implement expected-answer formatting (strip `+`/`#`, keep `x`, disambiguation, castling, promotion); verify a table-driven unit test
- [ ] 1.3 Implement front/back SVG rendering (orientation, last opponent move, green/red arrows) and deterministic media file names; verify snapshot-style tests on the SVG strings
- [ ] 1.4 Implement field building (side to move, hint, loss/"mate", evals from the user's perspective, reference source text, also-fine list, opening, master stats HTML top 5 only in book mode, game info/link) and tags incl. `o2a::source::*`; verify field and tag tests for a White and a Black example
- [ ] 1.5 Rewrite `anki/note_type.json` (fields with `CardId` first, front with `{{type:Answer}}`, back template, mobile-friendly CSS); verify by importing it in a test via the generator and by a manual check on Anki Desktop and AnkiDroid

## 2. AnkiConnect client

- [ ] 2.1 Implement `invoke()` with error mapping and `ping()`; verify mocked tests for success, AnkiConnect error and connection refused
- [ ] 2.2 Implement `ensure_deck`, `ensure_note_type` (create when missing, add missing fields via `modelFieldAdd`, nothing else); verify mocked tests: existing complete note type -> no modify actions, older note type -> only `modelFieldAdd` for the missing field
- [ ] 2.3 Implement `store_media` and `add_note` with tags and `allowDuplicate: false`, plus duplicate recovery via `findNotes`; verify mocked tests incl. the duplicate path
- [ ] 2.4 Implement `push_pending` (per-card isolation, error recording, only active cards pushed); verify a test with three pending cards where one fails and one dismissed card that is never sent
- [ ] 2.5 Implement suspension reconcile (`findCards` + `suspend` / `unsuspend` for learned / relapsed cards, `anki_suspended` + events); verify mocked tests: learned -> suspend once, relapse -> unsuspend, Anki closed -> applied next run, never-pushed learned card is not pushed

## 3. Processing pipeline

- [ ] 3.1 Implement `process_unprocessed` with settings snapshot, single engine instance, per-game error isolation, outcome/theory exit/mistake ply persistence, card create-or-link incl. `reference_source`, run lock and `RunProgress`; verify `test_pipeline.py` with fake provider/engine/Anki: new card, repeated mistake, failing game retried, concurrent run rejected, progress counts
- [ ] 3.2 Implement inaccuracy storage, card events (`created`/`repeated`), mastery tracking (correct/wrong visits, streak, learned, relapse) with `card_events` logging, one transaction per game; verify pipeline tests: habit across two runs (Dutch 5...d6), third correct game -> learned, also-fine counts, wrong move resets, relapse reactivates
- [ ] 3.3 Implement `RunSummary` incl. inaccuracies, learned, relapses and Anki sync results; verify the summary values in the pipeline tests

## 4. CLI

- [ ] 4.1 Add the console script and implement `import-pgn` (with `--color`), `process`, `push-pending`, progress output and exit codes; verify `test_cli.py` with fakes for each command and exit code
- [ ] 4.2 Document the CLI usage in `README.md`; verify the documented commands match `opening2anki --help`

## 5. Milestone verification

- [ ] 5.1 Manual end-to-end smoke test on Windows with real Stockfish, real Anki and `examples/sample_games.pgn`: cards appear in Anki Desktop and AnkiDroid, typing the answer is graded correctly, a second run creates no duplicates; record the result in the change notes
