# Proposal

## Why

The analysis pipeline needs two inputs before anything can be evaluated: the user's games in a normalised form, and a trustworthy answer to "is this move opening theory?". Both are pure-backend, network-light building blocks that can be verified in isolation before the engine and card phases depend on them.

## What Changes

- PGN import from text and files (multi-game, tolerant to malformed games, UTF-8 with fallback encoding), metadata extraction, user colour detection, time-control categorisation.
- Eligibility rules deciding which games are analysed: standard chess only, no custom start position, no correspondence, rated games only for platform games, configured time controls only, at least 5 own moves.
- Duplicate-free storage of imported games, with a content-derived id for manual PGN imports.
- Uniform opening names and ECO codes for all games, derived from the moves with the Lichess `chess-openings` dataset (CC0, bundled), independent of the platform's own PGN headers.
- An opening book backed by the Lichess Masters database: book moves with game counts and results per position, a book-move definition based on the minimum master game count, a persistent local cache, authenticated and rate-limited requests.
- A pluggable theory-source interface so other books (e.g. a personal repertoire) can be added later without touching the detector.
- Replace `examples/sample_repertoire.pgn` with `examples/sample_games.pgn` used for docs and tests.

## Capabilities

### New Capabilities
- `game-import`: Parsing PGN input into stored games, metadata and colour detection, opening classification, time-control categorisation, eligibility filtering and de-duplication.
- `opening-book`: Determining opening theory moves for a position from the Masters database, including caching, authentication and error behaviour.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/importer/pgn_importer.py`, new `backend/opening2anki/importer/opening_names.py` + bundled `backend/opening2anki/data/openings/*.tsv`, new `backend/opening2anki/opening_book/{base.py,masters_explorer.py}`, tests `test_pgn_importer.py`, `test_opening_book.py`.
- Data: writes `games`, `opening_cache`.
- External: `explorer.lichess.ovh/masters` (uses `LICHESS_API_TOKEN`).
- Dependencies: `chess` (python-chess), `requests`; dev: `responses`.
