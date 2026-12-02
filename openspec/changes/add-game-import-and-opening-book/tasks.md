# Tasks

## 1. Dependencies and fixtures

- [ ] 1.1 Verify Masters API access from the user's machine before building the client: query `https://explorer.lichess.ovh/masters?fen=<start FEN>` once without and once with `LICHESS_API_TOKEN`; record in design.md whether the token is required and adjust README/settings wording accordingly
- [ ] 1.2 Add `chess`, `requests` (`uv add`) and dev dependency `responses` (`uv add --dev`); verify `uv sync --locked` succeeds and `uv.lock` is committed
- [ ] 1.3 Replace `examples/sample_repertoire.pgn` with `examples/sample_games.pgn` (several real-looking games incl. one as Black) and add test fixtures under `backend/tests/fixtures/` (multi-game, malformed, Chess960, SetUp/FEN, cp1252-encoded, 3-move game); verify python-chess reads the valid ones

## 2. PGN importer

- [ ] 2.1 Implement `parse_pgn_string` / `parse_pgn_file` (multi-game, per-game error skip, UTF-8 with cp1252 fallback); verify tests for multi-game, malformed and cp1252 fixtures
- [ ] 2.2a Vendor the Lichess `chess-openings` TSV files (with CC0 note) as package data and implement the position-based classifier; verify tests: Giuoco Piano from Lichess- and Chess.com-style PGNs give the same name/ECO, a transposition, and "Unknown opening"
- [ ] 2.2 Implement `extract_metadata` (players, opponent, result, played_at, site URL, raw time control; opening via the classifier); verify a test on a Lichess and a Chess.com PGN header set
- [ ] 2.3 Implement `determine_user_color` with explicit-colour override; verify tests for match as White, match as Black (case-insensitive), override, and `unknown_color`
- [ ] 2.4 Implement time-control categorisation (platform category passthrough, Lichess formula for manual games, `-` and missing header); verify boundary tests (29 s, 179 s, 479 s, 1499 s, 1500 s)
- [ ] 2.5 Implement eligibility checks with ordered skip reasons; verify one test per reason and the manual-import exemptions
- [ ] 2.6 Implement manual-game fingerprint, `to_game_row` and `save_games` with de-duplication and the import summary; verify re-importing `sample_games.pgn` stores nothing new and reports duplicates

## 3. Opening book

- [ ] 3.1 Implement `BookMoveInfo`, `OpeningBookProvider` base with the min-games filter and `is_in_book`; verify tests with an in-memory dummy provider (rare move excluded, empty position)
- [ ] 3.2 Implement FEN normalisation for cache keys; verify a test that two FENs differing only in move counters map to the same key
- [ ] 3.3 Implement the Masters HTTP client with bearer token, rate limiter, 429 (60 s) and transient retry handling raising `OpeningBookUnavailable`; verify `responses`-mocked tests with an injectable clock/sleep
- [ ] 3.4 Implement `MastersExplorerProvider` with persistent cache read/write (raw JSON, filter on read); verify tests: cache miss -> 1 request, cache hit -> 0 requests, changed minimum -> 0 requests, failed lookup -> nothing cached
