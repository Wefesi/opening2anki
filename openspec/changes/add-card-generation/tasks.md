# Tasks

## 1. Identity and answer

- [ ] 1.1 Implement `compute_card_hash` (normalised FEN + correct UCI + type); verify stability tests incl. different move counters
- [ ] 1.2 Implement expected-answer formatting (strip `+`/`#`, keep `x`, disambiguation, castling, promotion); verify a table-driven unit test

## 2. Content

- [ ] 2.1 Implement front/back SVG rendering (orientation, last opponent move, green/red arrows) and deterministic media file names; verify snapshot-style tests on the SVG strings
- [ ] 2.2 Implement field building (side to move, hint, loss/"mate", evals from the user's perspective, reference source text, also-fine list, opening, master stats HTML top 5 only in book mode, game info/link), tags and `CardPayload`; verify field and tag tests for a White and a Black example (Dutch game: Black, `+0.99` for `Bd5`)
- [ ] 2.3 Rewrite `anki/note_type.json` (fields with `CardId` first, front with `{{type:Answer}}`, back template, mobile-friendly CSS); verify a test that every payload field exists in the note type, and render one card manually on Anki Desktop and AnkiDroid
