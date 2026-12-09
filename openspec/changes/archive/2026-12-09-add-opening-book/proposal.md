# Proposal

## Why

The core rule needs a trustworthy answer to "is this move opening theory?". The Lichess Masters database provides it, but it is a remote, rate-limited service, so lookups must be cached persistently and failures must never be mistaken for "no theory".

Order: change 4 of 16. Depends on `add-persistence`.

## What Changes

- A pluggable theory-source interface (`OpeningBookProvider`) so other books (e.g. a personal repertoire) can be added later without touching the detector.
- A provider backed by the Lichess Masters database: book moves with game counts and results per position, book-move definition by minimum master game count (default 10).
- Position normalisation (ignoring move counters), shared by all later caches and card identities.
- A persistent local cache (`opening_cache` table, own migration), authenticated (`LICHESS_API_TOKEN`) and rate-limited requests with retries; a failed lookup is an error, never an empty book.
- First task: verify from the user's machine whether the Masters API requires a token.

## Capabilities

### New Capabilities
- `opening-book`: Determining opening theory moves for a position from the Masters database, including caching, authentication and error behaviour.

### Modified Capabilities
<!-- none -->

## Impact

- Code: new `backend/src/opening_book/{base.ts,masters_explorer.ts}`, new `backend/src/positions.ts` (normalisation), `OpeningCache` model + migration, `backend/test/opening-book.test.ts`, `docs/db_schema.md`.
- External: `explorer.lichess.ovh/masters`.
- Dependencies: none at runtime (built-in `fetch`); dev: `msw` (MIT).
