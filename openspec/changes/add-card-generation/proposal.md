# Proposal

## Why

A detected mistake only helps once it is a good flashcard: the right position, a clear question, an answer the user plays directly on a board and gets checked, and enough context on the back to understand why. This change builds the card content independently of Anki itself, so it can be tested without a running Anki.

Order: change 7 of 16. Depends on `add-deviation-detection` (event details) and `add-opening-book` (position normalisation).

## What Changes

- Stable card identity (hash of normalised position, correct move and card type).
- Front side: **interactive board** from the user's perspective with the opponent's last move highlighted; the user plays the answer by clicking or dragging (mouse and touch), only legal moves are possible; immediate feedback (correct move, also-fine move, or not) with the correct move shown; grading stays with the user's Anki buttons. No opening name, no evaluation.
- Fallback when a client does not run card scripts: static diagram and "find the move, then show the answer".
- Board script and style as self-contained media files (`_o2a_board.js`, `_o2a_board.css`), built from a small framework-free TypeScript module (`board/`, shared later with the dashboard) with `chess.js`, committed as built files so users need no Node.
- Moves shown in English SAN without check/mate signs.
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

- Code: `backend/opening2anki/cards/card_generator.py`, `anki/note_type.json`, `backend/tests/test_cards.py`, new `board/` (TypeScript source, esbuild bundle, vitest tests) and built `anki/media/_o2a_board.js` / `_o2a_board.css`.
- Dependencies (board only, bundled): `chess.js` (BSD-2-Clause); dev: `esbuild`, `vitest`, `jsdom`.
- CI: small Node job that tests the board module and checks the committed bundle is up to date.
- Docs: new `docs/design.md`.
- No Anki communication (next change).
