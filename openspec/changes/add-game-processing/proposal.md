# Proposal

## Why

Import, detection, card generation and Anki integration exist as separate pieces. A processing run ties them together and a command line makes the whole chain usable: this is the first usable milestone - import a PGN and get cards in Anki, without any UI.

Order: change 9 of 16 (milestone: usable via CLI). Depends on `add-game-import`, `add-deviation-detection`, `add-card-generation`, `add-anki-integration`.

## What Changes

- Processing run over all unprocessed games, oldest first, with a settings snapshot, one engine instance, one transaction per game, failure isolation and a single-run lock.
- Store inaccuracies (`inaccuracies` table, own migration) and count habits for the detector.
- Create a card for a card event or link the game to an existing card (repeat); record outcome, theory exit, event ply/trigger and analysis time per game.
- Push pending cards at the end of every run.
- Live progress and a run summary.
- Command line: `opening2anki import-pgn`, `opening2anki process`, `opening2anki push-pending`, with progress output and exit codes.

## Capabilities

### New Capabilities
- `game-processing`: Processing runs that analyse unprocessed games, store inaccuracies, create or link cards and record outcomes.
- `cli`: Command line entry points for import, processing and pushing pending cards.

### Modified Capabilities
<!-- none -->

## Impact

- Code: new `backend/src/pipeline.ts`, new `backend/src/cli.ts`, `Inaccuracy` model + migration, `docs/db_schema.md`, tests `pipeline.test.ts`, `cli.test.ts`.
- Packaging: `bin` entry `opening2anki` in `backend/package.json`; dependency `commander` (MIT).
