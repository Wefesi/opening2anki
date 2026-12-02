# Tasks

## 1. Preparation

- [ ] 1.1 Verify Masters API access from the user's machine before building the client: query `https://explorer.lichess.ovh/masters?fen=<start FEN>` once without and once with `LICHESS_API_TOKEN`; record in design.md whether the token is required and adjust README/settings wording accordingly
- [ ] 1.2 Add `requests` (`uv add`) and dev dependency `responses` (`uv add --dev`); verify `uv sync --locked` succeeds

## 2. Interface and normalisation

- [ ] 2.1 Implement `positions.normalise`; verify a test that two FENs differing only in move counters map to the same key
- [ ] 2.2 Implement `BookMoveInfo`, `OpeningBookProvider` base with the min-games filter and `is_in_book`; verify tests with an in-memory dummy provider (rare move excluded, empty position)

## 3. Masters provider

- [ ] 3.1 Add the `OpeningCache` model with migration `0002_opening_cache` and document it in `docs/db_schema.md`; verify the migration guard tests pass and a duplicate normalised FEN is rejected
- [ ] 3.2 Implement the Masters HTTP client (base URL from bootstrap setting `MASTERS_EXPLORER_URL`) with bearer token, rate limiter, 429 (60 s) and transient retry handling raising `OpeningBookUnavailable`; verify `responses`-mocked tests with an injectable clock/sleep
- [ ] 3.3 Implement `MastersExplorerProvider` with persistent cache read/write (raw JSON, filter on read); verify tests: cache miss -> 1 request, cache hit -> 0 requests (also with a new provider instance), changed minimum -> 0 requests, failed lookup -> nothing cached
