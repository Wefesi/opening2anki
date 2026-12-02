# Design

## Context

See proposal.md. Depends on `add-persistence` (settings, `Game` table). The platform sync change will hand already-downloaded PGN plus platform metadata (game id, time-control category, rated flag) to the same importer.

## Goals / Non-Goals

**Goals:**
- One import path for manual PGNs and platform games.
- No network access in the importer.

**Non-Goals:**
- Opening theory lookups (opening book change) and analysis.

## Decisions

### Import pipeline
`parse_pgn_string` -> per game `extract_metadata` -> `determine_user_color` -> `check_eligibility` -> `to_game_row` -> `save_games`. Multi-game text is split into single games at each header block (`[Event ...`). Recursive annotation variations (parenthesised side lines) and NAGs are removed before parsing because chess.js parses the main line only; comments are kept and ignored. Parsing errors of one game (chess.js `loadPgn` throws) skip that game only. Files are read as UTF-8 (`TextDecoder` with `fatal: true`), falling back to `windows-1252` (common for Windows-exported PGNs).

### External id for manual imports
SHA-256 (`node:crypto`) over the normalised movetext (UCI moves joined) plus `White`, `Black`, `Date` headers. Re-importing the same file therefore deduplicates even though PGNs carry no platform id. Platform games use the platform's game id.

### Opening classification
The Lichess `chess-openings` dataset (files `a.tsv`-`e.tsv`: eco, name, pgn; CC0) is vendored into `backend/src/data/openings/` with its license note. At start it is loaded into a dict `normalised EPD -> (eco, name)` by replaying each line's moves. For a game the importer replays the mainline and keeps the last matching position up to the maximum opening ply; that entry's ECO and name are stored. No match -> name "Unknown opening", ECO null. The platform `Opening`/`ECO` headers are ignored for consistency. Matching by position handles transpositions.

### Colour detection
Case-insensitive comparison of `White`/`Black` headers against the configured Lichess and Chess.com usernames. An explicit colour (CLI flag / upload field) wins. No match and no explicit colour -> skipped with reason `unknown_color`.

### Time-control category
Platform games carry the platform's own category (passed in by the sync clients). Manual PGNs use the Lichess formula on the `TimeControl` header: estimated = base + 40 x increment; < 30 s ultrabullet, < 180 s bullet, < 480 s blitz, < 1500 s rapid, otherwise classical; `-` means correspondence; missing header -> `unknown`.

### Eligibility
Applied in this order, first failing rule is the reported skip reason: `variant` (not standard), `custom_start` (SetUp/FEN header), `correspondence`, `unrated` (platform games only), `time_control` (category not in the configured list; platform games only), `too_short` (< 5 own moves). Manual imports skip the rated and time-control rules because OTB or exported games often lack that information and the user imported them deliberately.

## Risks / Trade-offs

- [Opening catalogue loaded at start] -> ~3500 lines replayed once (< 1 s); cached in memory.
- [Content-hash ids] -> The same game exported twice with different header spellings creates two rows; acceptable for manual imports.
