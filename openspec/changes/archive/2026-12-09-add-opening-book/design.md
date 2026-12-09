# Design

## Context

See proposal.md. Depends on `add-persistence` (settings incl. `min_master_games`, bootstrap token, migrations). chess.js is available from `add-game-import`. HTTP uses the built-in `fetch`.

## Goals / Non-Goals

**Goals:**
- Zero repeated network calls for already-seen positions, also across restarts.
- Clear separation between "no theory here" and "lookup failed".

**Non-Goals:**
- Personal repertoire provider and provider composition (deferred; the interface allows it later).
- Cache expiry: master games change rarely; a manual cache clear is enough for v1.

## Decisions

### Position normalisation
`positions.normalise(board) -> str`: FEN without halfmove clock and fullmove number. Used as key by this cache and later by the engine cache and card identity.

### Opening book interface
`OpeningBookProvider.get_book_moves(fen) -> list[BookMoveInfo]` and `is_in_book(fen, move)`. `BookMoveInfo` = uci, san, total games, white/draw/black counts. Only `MastersExplorerProvider` is implemented. "In book" = move present with `total >= min_master_games`; the filter lives in the provider base so all future providers share it.

### Masters provider and cache
Base URL from the bootstrap setting `MASTERS_EXPLORER_URL` (default `https://explorer.lichess.ovh`; overridable for tests and end-to-end mocks). Request `GET <base>/masters?fen=<fen>&moves=20&topGames=0` with `Authorization: Bearer <token>` when configured. Cache table `opening_cache` (`fen` UNIQUE normalised, `master_data_json`, timestamps; its own generated migration). The cache stores the raw response JSON; the min-games filter is applied on read so changing the setting needs no cache rebuild. Rate limiter: at most 1 request in flight, ~4 requests/s. HTTP 429 -> wait 60 s and retry (max 3 tries); timeouts / 5xx -> exponential backoff, max 3 tries; then raise `OpeningBookUnavailable`. A failed lookup is never cached and never treated as "no book moves".

### Token check (task 1.1, 2026-12-09)
`GET https://explorer.lichess.ovh/masters?fen=<start FEN>&moves=20&topGames=0` from the user's machine returned HTTP 200 with full move data both without a token and with a valid `LICHESS_API_TOKEN`. The token is therefore optional for the Masters database: it is sent when configured, and the README and `.env.example` describe it as optional (higher rate limits), not as required.

## Risks / Trade-offs

- [Explorer may require authentication] -> Task 1.1 checks it first; token support is built in. Checked: not required (see "Token check"), so the token stays optional.
- [Explorer downtime during a sync] -> Lookup raises, the affected games stay unprocessed and are retried next run; no false cards.
