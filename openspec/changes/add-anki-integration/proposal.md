# Proposal

## Why

Generated cards must reach the user's local Anki reliably: also when Anki is closed, without duplicates, and without ever interfering with Anki's scheduling or the user's own edits.

Order: change 8 of 16. Depends on `add-card-generation`, `add-persistence`.

## What Changes

- AnkiConnect client: reachability check, deck and note type setup (create when missing, add missing fields for newer versions), media upload, adding notes.
- Pending cards when Anki is unreachable; pushing all pending cards with per-card failure isolation.
- Duplicate protection: local identity first, Anki's first-field duplicate check as second line, recovery of an existing note.
- Strict limits on what may change in Anki: add notes and missing note-type fields; suspend/unsuspend only as defined by the card lifecycle change; never edit, delete or reschedule.

## Capabilities

### New Capabilities
- `anki-integration`: Communication with Anki through AnkiConnect, deck and note type setup, adding notes, pending handling and limits on changes.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/cards/ankiconnect_client.py`, `backend/opening2anki/cards/anki_sync.py` (`push_pending`), `backend/tests/test_ankiconnect.py`.
- External: AnkiConnect add-on on `ANKICONNECT_URL`.
