# Proposal

## Why

The dashboard needs a backend to talk to: listing analysed games, triggering syncs and imports, showing Anki status and statistics, and editing settings. A small, consistent REST API over the existing services keeps the UI thin.

Order: change 12 of 16. Depends on `add-game-processing`, `add-platform-sync`, `add-card-lifecycle`.

## What Changes

- FastAPI application bound to localhost with consistent JSON errors and CORS for the Vite dev server.
- Endpoints for games (list with filters, detail, PGN upload), sync (trigger in background, status), Anki (status, push pending), statistics (overview, mistake rate by opening, weekly rate, repeated mistakes), dismissing/restoring mistakes, card list with mastery progress, mastery statistics (learned from cards), and settings (read, validated update).
- `opening2anki serve` CLI command starting the API.

## Capabilities

### New Capabilities
- `rest-api`: HTTP endpoints, payloads, error format and access restrictions of the local backend.

### Modified Capabilities
- `cli`: adds the `opening2anki serve` command.

## Impact

- Code: `backend/opening2anki/main.py`, `backend/opening2anki/api/{routes_games,routes_sync,routes_anki,routes_stats,routes_settings}.py` (replaces `routes_repertoire.py`), `backend/opening2anki/stats/aggregator.py`, `backend/opening2anki/api/schemas.py`, tests `test_api_*.py`.
- Dependencies: `uvicorn`, `python-multipart`; dev: `httpx` (TestClient).
