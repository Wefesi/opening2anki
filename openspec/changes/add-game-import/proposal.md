# Proposal

## Why

The analysis needs the user's games in a normalised form: who played which colour, which time control, which opening, and whether the game is worth analysing at all. One import path for manual PGN files and (later) platform games keeps this logic in one place and testable without any network.

Order: change 3 of 16. Depends on `add-persistence`.

## What Changes

- PGN import from text and files (multi-game, tolerant to malformed games, UTF-8 with cp1252 fallback), metadata extraction, user colour detection, time-control categorisation.
- Uniform opening names and ECO codes for all games, derived from the moves with the Lichess `chess-openings` dataset (CC0, bundled), independent of the platform's own PGN headers.
- Eligibility rules deciding which games are analysed: standard chess only, no custom start position, no correspondence, rated games only for platform games, configured time controls only, at least 5 own moves.
- Duplicate-free storage of imported games, with a content-derived id for manual PGN imports, and an import summary.
- Replace `examples/sample_repertoire.pgn` with `examples/sample_games.pgn` used for docs and tests.

## Capabilities

### New Capabilities
- `game-import`: Parsing PGN input into stored games, metadata and colour detection, opening classification, time-control categorisation, eligibility filtering and de-duplication.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/importer/pgn_importer.py`, new `backend/opening2anki/importer/opening_names.py` + bundled `backend/opening2anki/data/openings/*.tsv`, `backend/tests/test_pgn_importer.py`, `backend/tests/test_opening_names.py`, fixtures.
- Data: writes `games`.
- Dependencies: `chess` (python-chess).
