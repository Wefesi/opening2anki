# Spec Delta

## Purpose

Provides an `opening2anki` command line so the core workflow (import, analyse, send to Anki) can be used and scripted without the dashboard.

## ADDED Requirements

### Requirement: Import PGN command
`opening2anki import-pgn <file> [--color white|black]` SHALL import the file, run a processing run and print the import and run summaries. The colour option SHALL apply to every game in the file.

#### Scenario: Import with explicit colour
- **WHEN** `opening2anki import-pgn games.pgn --color black` is run with Anki open
- **THEN** the games are imported as played with Black, analysed, cards are added to Anki and both summaries are printed

#### Scenario: Running the same import twice
- **WHEN** the same command is run a second time
- **THEN** no game and no card is added and the summary reports duplicates

### Requirement: Process command
`opening2anki process` SHALL run a processing run on all unprocessed games and print the run summary.

#### Scenario: Nothing to do
- **WHEN** `opening2anki process` runs and no game is unprocessed
- **THEN** it prints a summary with zero processed games and exits successfully

### Requirement: Push pending command
`opening2anki push-pending` SHALL push all pending cards to Anki and print how many were added and how many remain pending.

#### Scenario: Anki closed
- **WHEN** `opening2anki push-pending` runs while Anki is closed
- **THEN** it reports that Anki is not reachable and exits with a non-zero code

### Requirement: Progress output
Commands that run a processing run SHALL print progress (games analysed out of total) while the run is active.

#### Scenario: Import of a large file
- **WHEN** `opening2anki import-pgn` analyses 20 games
- **THEN** the output shows the advancing count of analysed games before the final summary

### Requirement: Exit codes
Commands SHALL exit with 0 on success, 1 on a fatal error (for example missing Stockfish, unusable database, unreadable file, Anki unreachable for `push-pending`) and 2 when the run completed but some games or cards failed.

#### Scenario: Missing file
- **WHEN** `opening2anki import-pgn missing.pgn` is run
- **THEN** an error naming the file is printed and the exit code is 1
