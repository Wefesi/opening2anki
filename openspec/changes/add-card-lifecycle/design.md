# Design

## Context

See proposal.md. The detector already reports card visits (position, played move) for the whole opening window; the processing run offers per-game hooks; the Anki integration pushes pending cards.

## Goals / Non-Goals

**Goals:**
- Fair mastery: only moves the analysis itself would call bad reset a streak.
- Anki state follows the card status eventually, also when Anki was closed.

**Non-Goals:**
- API endpoints and UI (later changes).

## Decisions

### Data model (migration `0005_card_lifecycle`)
- `card_mapping` gains `status` (`active` | `learned` | `dismissed`, default `active`), `mastery_streak` (int), `learned_at`, `dismissed_at`, `relapse_count` (int), `anki_suspended` (bool).
- `card_events`: `id`, `card_id` (FK -> card_mapping, `ON DELETE CASCADE`), `game_id` (FK -> games, `ON DELETE SET NULL`, nullable), `event` (`created` | `repeated` | `correct` | `wrong` | `learned` | `relapsed` | `dismissed` | `restored` | `suspended` | `unsuspended`), `created_at`. Existing cards get a `created` event in the migration.

### Visit judgement (decided with the user)
For each card visit of a processed game (incl. the card event itself when it is at a card position), for cards with status `active` or `learned`:
1. played == card move, or in its also-fine list, or a book move of the position -> correct (no engine);
2. otherwise the detector's staged evaluation of the played move against the card move (cached) -> loss < inaccuracy threshold -> correct, else wrong.
Correct: streak + 1; at `mastery_streak` -> `learned` (+ `learned_at`). Wrong: streak = 0; if `learned` -> `relapsed`, status `active`, `relapse_count` + 1. Dismissed cards are ignored. Visits are processed in game order inside the game's transaction.

### Anki reconcile
Implemented as `AnkiTarget.apply_status` (card target interface from `add-anki-integration`). After pushing (pending cards with status `active` only): learned & not suspended -> `findCards "CardId:<hash>"` -> `suspend`; active & suspended -> `unsuspend`. Success updates `anki_suspended` and logs events. Never-pushed learned cards are not pushed. Suspension does not touch review history or intervals.

### Dismiss / restore
`dismiss(card_id)` sets status `dismissed` + `dismissed_at`, logs `dismissed`; reports whether an Anki note exists (the user deletes/suspends it manually). `restore` sets `active`, streak 0, logs `restored`; a never-pushed card becomes pending again. Card creation for a dismissed identity only links the game.

## Risks / Trade-offs

- [Engine evaluation of unknown moves at card positions costs time] -> Rare (most visits are the card move or a known move) and cached.
- [Suspend requires the note to exist] -> Learned cards that were never pushed simply stay unpushed.
