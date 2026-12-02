# Proposal

## Why

A detected mistake only helps once it is a good flashcard: the right position, a clear question, an answer that can be typed and checked, and enough context on the back to understand why. This change builds the card content independently of Anki itself, so it can be tested without a running Anki.

Order: change 7 of 16. Depends on `add-deviation-detection` (event details) and `add-opening-book` (position normalisation).

## What Changes

- Stable card identity (hash of normalised position, correct move and card type).
- Front side: board image from the user's perspective with the opponent's last move, side to move, input hint, type-in answer field; no opening name, no evaluation.
- Expected answer in English SAN without check/mate signs.
- Back side: arrows for correct and played move, both moves, loss, evaluations from the user's perspective, reference source (master theory or Stockfish), master statistics (book mode only), also-fine moves, opening name, game info and link.
- Board images as SVG media files (Anki Desktop, AnkiDroid, AnkiMobile).
- Tags for colour, opening, time control, reference source and trigger.
- The project's binding visual style guide `docs/design.md` (core part): printed-opening-book look, typography, light and dark palette as named tokens, notation and diagram style, forbidden "AI look" patterns, accessibility basics and writing rules; later extended by the dashboard.
- The Anki note type definition `anki/note_type.json`, styled after that guide and readable in Anki's normal and night mode.

## Capabilities

### New Capabilities
- `card-generation`: Content, identity, images, tags and note type of opening cards.

### Modified Capabilities
<!-- none -->

## Impact

- Code: `backend/opening2anki/cards/card_generator.py`, `anki/note_type.json`, `backend/tests/test_cards.py`.
- Docs: new `docs/design.md`.
- No Anki communication (next change).
