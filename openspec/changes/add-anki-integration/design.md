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

### Card target interface (prepared for a future own trainer)
The pipeline does not call AnkiConnect directly. It hands cards to configured card targets implementing `CardTarget` (`name`, `is_available()`, `push(cards) -> PushSummary`, `apply_status(cards)` for suspend/unsuspend). v1 has exactly one target, `AnkiTarget`, built from the functions below. A later own review mode can be added as a second target without touching the pipeline, detection or card lifecycle. Card content stays target-neutral (`CardPayload`); only `AnkiTarget` knows note types, media and AnkiConnect.

### Push pending
`ping` -> `ensure_deck` -> `ensure_note_type` -> for each pending card: `storeMediaFile` x2 (base64) -> `addNote` (`allowDuplicate: false`, deck, tags). On Anki's "duplicate" error: `findNotes "CardId:<hash>"` and store that id. Other errors: keep pending, record error, continue. Returns a push summary.

### Board media
`ensure_board_media()` runs after `ensure_note_type`: it reads `_o2a_board.js` / `_o2a_board.css` from the package, compares a content hash with Anki's copy (`retrieveMediaFile`) and stores them with `storeMediaFile` when missing or different. These are opening2anki's own files; no other media is touched.

### Note type evolution
`ensure_note_type` creates the note type from `anki/note_type.json` when missing; otherwise compares `modelFieldNames` with the current field list and adds missing ones with `modelFieldAdd` at their intended position. Templates/CSS are only written on creation. Removing or renaming fields is never done automatically.

## Risks / Trade-offs

- [User renames/edits the note type in Anki] -> Only creation and field adding are automatic; a broken note type produces a clear error naming it.
- [Pending cards accumulate when Anki is never opened] -> Visible in CLI summary and later in the dashboard.
