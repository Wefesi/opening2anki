# Proposal

## Why

Importing PGN files by hand is tedious; the user's games live on Lichess and Chess.com. Fetching them on demand turns opening2anki into a one-click routine: press sync, get new cards.

Order: change 10 of 16. Depends on `add-game-processing`.

## What Changes

- Lichess client: download the user's rated standard rapid/classical games as PGN (with API token), incrementally since the last sync.
- Chess.com client: walk the monthly archives, newest first, with a proper User-Agent and rate-limit handling.
- First sync per account fetches only the most recent N eligible games (N chosen by the user at first start, default 20; N = 0 means "start from now" without importing old games); later syncs fetch everything newer than the stored cursor.
- Sync service: per platform fetch -> import (eligibility + de-duplication) -> advance cursor, then a processing run and pending-card push; per-platform failure isolation; one sync at a time.
- Manual trigger only (no background scheduler): CLI command `opening2anki sync` now, dashboard button later.

## Capabilities

### New Capabilities
- `platform-sync`: Fetching new games from Lichess and Chess.com, sync cursors, first-sync limit and sync summaries.

### Modified Capabilities
- `cli`: adds the `opening2anki sync` command.

## Impact

- Code: `backend/opening2anki/sync/{lichess_client.py,chesscom_client.py,sync_service.py}`, `backend/opening2anki/cli.py`, `backend/tests/test_sync.py`.
- Data: `sync_state`, `games`.
- External: `lichess.org/api/games/user/{user}`, `api.chess.com/pub/player/{user}/games/...`.
- Removes `APScheduler` from the plan.
