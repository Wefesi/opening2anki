# Proposal

## Why

Detected deviations only help once they become reviewable flashcards in Anki. This change closes the loop from PGN to Anki and is the first usable milestone: a user can import a PGN from the command line and get type-in cards on Anki Desktop and AnkiDroid, without any UI.

## What Changes

- Card content: board image from the user's perspective with the opponent's last move, type-in answer in English SAN without check/mate signs, back side with arrows, evaluations, master statistics (when available), whether the answer comes from master theory or Stockfish, moves that would also have been fine, opening name and game link.
- Stable card identity (hash of position, correct move and card type) so the same mistake never creates a second card.
- Board images stored as SVG media files in Anki (works on Desktop, AnkiDroid, AnkiMobile).
- One deck with tags for colour, opening and time control.
- AnkiConnect integration that only adds notes: never changes scheduling, never updates existing notes, never re-creates notes deleted in Anki.
- Pending cards when Anki is not reachable, pushed automatically on the next run or on demand; dismissed cards are never pushed or re-created.
- A processing run that analyses all unprocessed games, links repeated mistakes to the existing card, records outcomes, theory exit and mistake ply, and reports live progress.
- A command line: `opening2anki import-pgn`, `opening2anki process`, `opening2anki push-pending`.

## Capabilities

### New Capabilities
- `card-generation`: Content, identity, images and tags of opening deviation cards.
- `anki-integration`: Communication with Anki through AnkiConnect, deck and note type setup, adding notes, pending handling.
- `game-processing`: Processing runs that analyse unprocessed games, create or link cards and record outcomes.
- `cli`: Command line entry points for import, processing and pushing pending cards.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/cards/{card_generator.py,ankiconnect_client.py}`, new `backend/opening2anki/pipeline.py`, new `backend/opening2anki/cli.py`, `anki/note_type.json`, tests `test_cards.py`, `test_ankiconnect.py`, `test_pipeline.py`, `test_cli.py`.
- Packaging: console script `opening2anki` in `pyproject.toml`.
- External: AnkiConnect add-on on `ANKICONNECT_URL`.
