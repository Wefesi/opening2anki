# Tasks

## 0. Style guide

- [ ] 0.1 Write the core of `docs/design.md`: printed-opening-book look; serif/sans typography with self-hosted fonts (font files with their SIL Open Font License texts); light and dark palette as named tokens (paper, ink, board squares, mistake red, correct green); hairline rules instead of shadows, small radii; notation and diagram style; don'ts (gradients and gradient text, glassmorphism, card-in-card and soft-shadow card grids, emoji/sparkle icons, centered hero sections, unmodified component-library defaults, invented numbers, `transition: all`); accessibility basics (visible `:focus-visible`, `prefers-reduced-motion` fallbacks, sufficient contrast in both modes); writing rules (short and factual; no marketing words such as seamless/powerful/delve, no "not X but Y" constructions, no forced lists of three, no decorative bold, no chatbot phrases); verify by review with the user

## 1. Identity and answer

- [ ] 1.1 Implement `compute_card_hash` (normalised FEN + correct UCI + type); verify stability tests incl. different move counters
- [ ] 1.2 Implement move notation for display (strip `+`/`#`, keep `x`, disambiguation, castling, promotion); verify a table-driven unit test

## 2. Content

- [ ] 2.1 Implement front/back SVG rendering via `renderBoardSvg` from `board/` (orientation, last opponent move, green/red arrows) and deterministic media file names; verify snapshot-style tests on the SVG strings
- [ ] 2.2 Implement field building (side to move, hint, loss/"mate", evals from the user's perspective, reference source text, also-fine list, opening, master stats HTML top 5 only in book mode, game info/link), tags and `CardPayload`; verify field and tag tests for a White and a Black example (Dutch game: Black, `+0.99` for `Bd5`)
- [ ] 2.3 Rewrite `anki/note_type.json` (fields with `CardId` first incl. `Fen`, `Orientation`, `LastMove`, `AcceptedMoves`; front with the board container, script include and static fallback; back template; mobile-friendly CSS in the opening-book style with night-mode colours; card texts checked against the writing rules); verify a test that every payload field exists in the note type, and render one card manually on Anki Desktop and AnkiDroid

## 3. Interactive board

- [ ] 3.1 Create the shared module `board/` (TypeScript, `chess.js`, esbuild, vitest + jsdom) with the `createBoard` API (read-only and interactive mode, `setPosition`, `setArrows`, `reset`, `destroy`) and the pure `renderBoardSvg` function used by the backend for card images: SVG board with design tokens and night-mode variants, orientation, last-move highlight, click-click and drag via pointer events, legal-move check, promotion picker, lock after one move, reset; verify vitest tests for legal/illegal moves, promotion, orientation and touch-style pointer sequences
- [ ] 3.2 Implement the feedback logic (correct / also fine / not this one, arrows, texts per writing rules) reading `data-accepted`; verify vitest tests for all three outcomes with the Dutch card (`Bd5`, also fine `Be4`)
- [ ] 3.3 Bundle to `anki/media/_o2a_board.js` / `_o2a_board.css` with license comments, commit the built files, and add a CI job (Node) that runs the board tests, rebuilds and fails if the committed bundle differs; verify a deliberately stale bundle fails the check
- [ ] 3.4 Manual check of a generated card on Anki Desktop and AnkiDroid (touch), and AnkiMobile if available: play correct, also-fine and wrong moves in light and night mode; disable scripts (or use a client without them) to see the fallback; record the results in the change notes

