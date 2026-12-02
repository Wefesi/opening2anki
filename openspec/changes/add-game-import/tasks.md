# Tasks

## 1. Dependencies and fixtures

- [ ] 1.1 Add `chess` (`uv add`); verify `uv sync --locked` succeeds and `uv.lock` is committed
- [ ] 1.2 Replace `examples/sample_repertoire.pgn` with `examples/sample_games.pgn` (several real-looking games incl. one as Black) and add test fixtures under `backend/tests/fixtures/` (multi-game, malformed, Chess960, SetUp/FEN, cp1252-encoded, 3-move game, Lichess and Chess.com header sets); verify python-chess reads the valid ones

## 2. Parsing and metadata

- [ ] 2.1 Implement `parse_pgn_string` / `parse_pgn_file` (multi-game, per-game error skip, UTF-8 with cp1252 fallback); verify tests for multi-game, malformed and cp1252 fixtures
- [ ] 2.2 Vendor the Lichess `chess-openings` TSV files (with CC0 note) as package data and implement the position-based classifier; verify tests: Giuoco Piano from Lichess- and Chess.com-style PGNs give the same name/ECO, a transposition, and "Unknown opening"
- [ ] 2.3 Implement `extract_metadata` (players, opponent, result, played_at, site URL, raw time control; opening via the classifier); verify a test on a Lichess and a Chess.com PGN header set
- [ ] 2.4 Implement `determine_user_color` with explicit-colour override; verify tests for match as White, match as Black (case-insensitive), override, and `unknown_color`
- [ ] 2.5 Implement time-control categorisation (platform category passthrough, Lichess formula for manual games, `-` and missing header); verify boundary tests (29 s, 179 s, 479 s, 1499 s, 1500 s)

## 3. Eligibility and storage

- [ ] 3.1 Implement eligibility checks with ordered skip reasons; verify one test per reason and the manual-import exemptions
- [ ] 3.2 Implement manual-game fingerprint, `to_game_row` and `save_games` with de-duplication and the import summary; verify re-importing `sample_games.pgn` stores nothing new and reports duplicates
