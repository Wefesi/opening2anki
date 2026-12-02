# Design

## Context

See proposal.md. Depends on `add-project-foundation` (settings, `Game` and `OpeningCache` tables). Platform clients (phase 6) will hand already-downloaded PGN plus platform metadata to the same importer.

## Goals / Non-Goals

**Goals:**
- One import path for manual PGNs and platform games.
- Zero repeated network calls for already-seen positions.

**Non-Goals:**
- Personal repertoire provider and provider composition (deferred; the interface allows it later).
- Cache expiry: master games change rarely; a manual cache clear is enough for v1.

## Decisions

### Import pipeline
`parse_pgn_string` -> per game `extract_metadata` -> `determine_user_color` -> `check_eligibility` -> `to_game_row` -> `save_games`. Parsing errors of one game (python-chess `game.errors`) skip that game only. Files are read as UTF-8, falling back to cp1252 (common for Windows-exported PGNs).

### External id for manual imports
`sha256` over the normalised movetext (UCI moves joined) plus `White`, `Black`, `Date` headers. Re-importing the same file therefore deduplicates even though PGNs carry no platform id. Platform games use the platform's game id.

### Opening classification
The Lichess `chess-openings` dataset (files `a.tsv`-`e.tsv`: eco, name, pgn; CC0) is vendored into `backend/opening2anki/data/openings/` with its license note. At start it is loaded into a dict `normalised EPD -> (eco, name)` by replaying each line's moves. For a game the importer replays the mainline and keeps the last matching position up to the maximum opening ply; that entry's ECO and name are stored. No match -> name "Unknown opening", ECO null. The platform `Opening`/`ECO` headers are ignored for consistency. Matching by position handles transpositions.

### Colour detection
Case-insensitive comparison of `White`/`Black` headers against the configured Lichess and Chess.com usernames. An explicit colour (CLI flag / upload field) wins. No match and no explicit colour -> skipped with reason `unknown_color`.

### Time-control category
Platform games carry the platform's own category (passed in by the sync clients). Manual PGNs use the Lichess formula on the `TimeControl` header: estimated = base + 40 x increment; < 30 s ultrabullet, < 180 s bullet, < 480 s blitz, < 1500 s rapid, otherwise classical; `-` means correspondence; missing header -> `unknown`.

### Eligibility
Applied in this order, first failing rule is the reported skip reason: `variant` (not standard), `custom_start` (SetUp/FEN header), `correspondence`, `unrated` (platform games only), `time_control` (category not in the configured list; platform games only), `too_short` (< 5 own moves). Manual imports skip the rated and time-control rules because OTB or exported games often lack that information and the user imported them deliberately.

### Opening book interface
`OpeningBookProvider.get_book_moves(fen) -> list[BookMoveInfo]` and `is_in_book(fen, move)`. `BookMoveInfo` = uci, san, total games, white/draw/black counts. Only `MastersExplorerProvider` is implemented. "In book" = move present with `total >= min_master_games`; the filter lives in the provider base so all future providers share it.

### Masters provider and cache
Request `GET https://explorer.lichess.ovh/masters?fen=<fen>&moves=20&topGames=0` with `Authorization: Bearer <token>` when configured. Cache key = FEN without halfmove/fullmove counters. Cache stores the raw response JSON; the min-games filter is applied on read so changing the setting needs no cache rebuild. Rate limiter: at most 1 request in flight, ~4 requests/s. HTTP 429 -> wait 60 s and retry (max 3 tries); timeouts / 5xx -> exponential backoff, max 3 tries; then raise `OpeningBookUnavailable`. A failed lookup is never cached and never treated as "no book moves".

## Risks / Trade-offs

- [Explorer may require authentication] -> Token support is built in; README tells users to create one.
- [Explorer downtime during a sync] -> Lookup raises, the affected games stay unprocessed and are retried next run; no false cards.
- [Content-hash ids] -> The same game exported twice with different header spellings creates two rows; acceptable for manual imports.
