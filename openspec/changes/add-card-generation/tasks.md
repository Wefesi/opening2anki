# Tasks

## 0. Style guide

- [ ] 0.1 Write the core of `docs/design.md`: printed-opening-book look; serif/sans typography with self-hosted fonts (font files with their SIL Open Font License texts); light and dark palette as named tokens (paper, ink, board squares, mistake red, correct green); hairline rules instead of shadows, small radii; notation and diagram style; don'ts (gradients and gradient text, glassmorphism, card-in-card and soft-shadow card grids, emoji/sparkle icons, centered hero sections, unmodified component-library defaults, invented numbers, `transition: all`); accessibility basics (visible `:focus-visible`, `prefers-reduced-motion` fallbacks, sufficient contrast in both modes); writing rules (short and factual; no marketing words such as seamless/powerful/delve, no "not X but Y" constructions, no forced lists of three, no decorative bold, no chatbot phrases); verify by review with the user

## 1. Identity and answer

- [ ] 1.1 Implement `compute_card_hash` (normalised FEN + correct UCI + type); verify stability tests incl. different move counters
- [ ] 1.2 Implement expected-answer formatting (strip `+`/`#`, keep `x`, disambiguation, castling, promotion); verify a table-driven unit test

## 2. Content

- [ ] 2.1 Implement front/back SVG rendering (orientation, last opponent move, green/red arrows) and deterministic media file names; verify snapshot-style tests on the SVG strings
- [ ] 2.2 Implement field building (side to move, hint, loss/"mate", evals from the user's perspective, reference source text, also-fine list, opening, master stats HTML top 5 only in book mode, game info/link), tags and `CardPayload`; verify field and tag tests for a White and a Black example (Dutch game: Black, `+0.99` for `Bd5`)
- [ ] 2.3 Rewrite `anki/note_type.json` (fields with `CardId` first, front with `{{type:Answer}}`, back template, mobile-friendly CSS in the opening-book style with night-mode colours; card texts checked against the writing rules); verify a test that every payload field exists in the note type, and render one card manually on Anki Desktop and AnkiDroid
