# Design

## Context

See proposal.md. Input: `card_mapping` rows (pending = no `anki_note_id`) and `CardPayload`s from card generation. Anki owns scheduling.

## Goals / Non-Goals

**Goals:**
- Safe re-runs: no duplicates, no lost cards when Anki is closed.

**Non-Goals:**
- Updating or deleting notes, reading review history; suspension (card lifecycle change).

## Decisions

### Client
`invoke(action, **params)` (version 6 API) with error mapping: connection refused -> `AnkiUnreachable`; AnkiConnect `error` field -> `AnkiError`. `ping()` = `version`.

### Push pending
`ping` -> `ensure_deck` -> `ensure_note_type` -> for each pending card: `storeMediaFile` x2 (base64) -> `addNote` (`allowDuplicate: false`, deck, tags). On Anki's "duplicate" error: `findNotes "CardId:<hash>"` and store that id. Other errors: keep pending, record error, continue. Returns a push summary.

### Note type evolution
`ensure_note_type` creates the note type from `anki/note_type.json` when missing; otherwise compares `modelFieldNames` with the current field list and adds missing ones with `modelFieldAdd` at their intended position. Templates/CSS are only written on creation. Removing or renaming fields is never done automatically.

## Risks / Trade-offs

- [User renames/edits the note type in Anki] -> Only creation and field adding are automatic; a broken note type produces a clear error naming it.
- [Pending cards accumulate when Anki is never opened] -> Visible in CLI summary and later in the dashboard.
