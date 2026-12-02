# Proposal

## Why

Cards should not live forever: once the user plays the correct move in real games several times in a row, the card has done its job. Conversely, false positives need a way out, and forgetting a learned move should bring the card back. Tracking this also gives the most motivating statistic of the tool: how many mistakes were really learned.

Order: change 11 of 16. Depends on `add-game-processing`, `add-anki-integration`; most useful after `add-platform-sync` (new games).

## What Changes

- Card status `active` / `learned` / `dismissed`, mastery streak, relapse count, Anki suspension state and an event log per card (`card_events`), with migration.
- Mastery tracking from card visits reported by the detector: card move, also-fine move or book move = correct; other moves are judged by the staged engine evaluation (below the inaccuracy threshold = correct); 3 correct games in a row (configurable) = learned.
- Learned cards are suspended in Anki; a wrong move on a learned card is a relapse that reactivates and unsuspends it.
- Dismiss / restore a card as false positive (domain logic; API and UI come later); dismissed and learned pending cards are never pushed.
- Lifecycle figures in the run summary.

## Capabilities

### New Capabilities
- `card-lifecycle`: Card status, mastery tracking, relapses, dismissing and the card event history.

### Modified Capabilities
- `anki-integration`: suspend learned cards, unsuspend relapsed cards, never push dismissed or learned pending cards.

## Impact

- Code: `backend/opening2anki/cards/lifecycle.py`, pipeline hook registration, `anki_sync.py` (reconcile), `CardEvent` model and new `card_mapping` columns + migration, `docs/db_schema.md`, tests `test_lifecycle.py`.
