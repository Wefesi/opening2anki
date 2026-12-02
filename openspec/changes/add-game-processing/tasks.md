# Tasks

## 1. Storage

- [ ] 1.1 Add the `Inaccuracy` model with its generated migration and document it in `docs/db_schema.md`; verify the migration guard checks pass, the habit count query works and deleting a game cascades its inaccuracies

## 2. Processing run

- [ ] 2.1 Implement `process_unprocessed` (settings snapshot, single engine instance, transaction per game, failure isolation, run lock, `RunProgress`, per-game hooks); verify `pipeline.test.ts` with fake provider/engine/Anki: failing game retried next run, concurrent run rejected, Stockfish missing aborts before any game, progress counts
- [ ] 2.2 Implement inaccuracy storage, habit lookup and card create-or-link (repeat) with outcome, theory exit, event ply/trigger and `analysis_ms` persistence; verify pipeline tests: new card, repeated mistake, habit across two runs (Dutch 5...d6)
- [ ] 2.3 Push pending cards at the end of the run and implement `RunSummary`; verify summary values incl. Anki unreachable

## 3. CLI

- [ ] 3.1 Add the `bin` entry and `commander` and implement `import-pgn` (with `--color`), `process`, `push-pending`, progress output and exit codes; verify `cli.test.ts` with fakes for each command and exit code
- [ ] 3.2 Document the CLI usage in `README.md`; verify the documented commands match `opening2anki --help`

## 4. Milestone verification

- [ ] 4.1 Manual end-to-end smoke test on Windows with real Stockfish, real Anki and `examples/sample_games.pgn`: cards appear in Anki Desktop and AnkiDroid, typing the answer is graded correctly, a second run creates no duplicates; record the result in the change notes
