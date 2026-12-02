# Design

## Context

See proposal.md. Input is a card event from the detector (position, played and reference move, evaluations, also-fine moves, master statistics, reference source, trigger) plus game metadata (colour, opening, time control, opponent, date, link). Output is a `CardPayload` (identity, fields, tags, media files) consumed by the Anki integration.

## Goals / Non-Goals

**Goals:**
- Cards that render identically on Anki Desktop, AnkiDroid and AnkiMobile.
- Deterministic output (same input -> same identity, fields and file names) for safe re-runs.

**Non-Goals:**
- Talking to Anki (next change); multiple card types (only `opening_deviation`).

## Decisions

### Note type "opening2anki Card"
Fields: `CardId` (hash, first field so Anki's own duplicate check works per card), `Fen` (position before the move), `Orientation` (`white`/`black`), `LastMove` (UCI of the opponent's last move or empty), `AcceptedMoves` (space-separated UCI: card move first, then also-fine moves), `FrontBoard` (static SVG, fallback), `SideToMove`, `Answer` (correct move in SAN), `BackBoard`, `ReferenceSource` ("Answer from master theory" / "No master theory in this position - answer by Stockfish"), `AlsoFine` ("Also fine: c4 (-5), Nc3 (-22)" or empty), `PlayedMove`, `CentipawnLoss`, `EvalBefore`, `EvalAfter`, `Opening`, `MasterStats`, `GameLink`, `GameInfo`. Front template contains a board container with `data-fen`, `data-orientation`, `data-last-move`, `data-accepted` from the fields, `<script src="_o2a_board.js">`, side to move and the line "Play the move on the board."; inside the container the static `{{FrontBoard}}` is rendered as fallback and replaced by the interactive board once the script runs. No `{{type:}}` field. `CardId` is not rendered. CSS kept mobile-friendly (board max-width 100%). Styling follows the printed-opening-book look (serif notation, paper/ink colours, hairline rules, no shadows or gradients); This change creates the core of `docs/design.md` (typography, light/dark palette tokens, notation and diagram style, don'ts incl. accessibility basics, writing rules), which the dashboard later extends. No third-party design or writing skills are used; the guide itself is the reference. Night mode: colours switch under Anki's `.nightMode` / `.night_mode` classes; board SVGs use colours readable on both backgrounds. Card texts follow the writing rules of `docs/design.md`.

### Interactive board (decided with the user)
- **Module:** `board/` - small framework-free TypeScript (no React, so it runs identically in Anki Desktop's Qt WebEngine, AnkiDroid's WebView and AnkiMobile's WKWebView). Renders the board as SVG with the design tokens (board squares, ink, mistake red, correct green; night-mode variants), highlights the opponent's last move, and accepts moves by click-click and drag (pointer events, so mouse and touch work). `chess.js` (BSD-2-Clause) provides legal moves, promotion and SAN; illegal drops snap back; promotion shows a four-piece picker.
- **Feedback:** after one move the board is locked. Played UCI equals the first accepted move -> "Correct", green arrow. Played UCI in the rest of `AcceptedMoves` -> "Also fine - the card move is Bd5", both arrows. Otherwise -> "Not this one - the move is Bd5", red arrow for the played move, green for the card move. A "Reset" link allows another try. The script never answers or grades the card: the user flips and grades with Anki's buttons as usual. Moves outside the accepted list are not engine-checked on the card (no engine in Anki); the back side explains alternatives.
- **Distribution:** esbuild bundles module + `chess.js` into `anki/media/_o2a_board.js` (+ `_o2a_board.css`) with license comments preserved; the leading underscore keeps the files when Anki's "Check Media" cleans unused media. The built files are committed so that users never need Node; CI rebuilds and fails if the committed bundle differs. The Anki integration uploads them with the note type.
- **Fallback:** when scripts do not run, the static SVG and the line "Find the move, then show the answer" remain; the back side works unchanged.
- **API and reuse (shared with the dashboard and a future own trainer):** `createBoard(element, {fen, orientation, lastMove, arrows, interactive, onMove})` returning `{setPosition, setArrows, reset, destroy}` for the browser, and `renderBoardSvg({fen, orientation, lastMove, arrows, theme})` returning an SVG string for the backend (card images); read-only mode for display, interactive mode for answering. The module lives at the repository root (`board/`), the Anki bundle is one build target of it, and the dashboard imports it as a local package.
- Alternatives rejected: type-in SAN (works without scripts, but no board interaction and only one accepted spelling); `chessground` (GPL-3.0, not suitable for bundling into an MIT project's card media); React-based boards (too heavy for card templates).

### Expected answer format
Used for display (feedback, back side): SAN from chess.js with `+` and `#` stripped; captures (`x`), disambiguation (`Nbd2`), castling (`O-O`) and promotion (`e8=Q`) kept. English piece letters.

### Images
`renderBoardSvg()` from the shared `board/` module (pure function returning an SVG string, used by the backend in Node) -> SVG files `o2a-<hash12>-front.svg` (orientation = user colour, `lastmove` = opponent's previous move) and `o2a-<hash12>-back.svg` (green arrow correct, red arrow played). Referenced with `<img src="...">`; uploaded by the Anki integration. Inline SVG in fields rejected: inconsistent rendering on mobile clients and bloated fields.

### Card identity
SHA-256 (`node:crypto`) of `normalised_fen + correct_uci + "opening_deviation"`, normalised FEN from `positions.normalise`.

### Tags
`opening2anki`, `o2a::color::white|black`, `o2a::opening::<Opening_Name_With_Underscores>`, `o2a::tc::rapid|classical|...`, `o2a::source::book|engine`, `o2a::trigger::mistake|habit`. Tags reflect the first game that produced the card.

### Evaluation display
All evaluations are shown from the user's perspective (+ = good for the user), as pawns with two decimals (`+0.99`), mate as `M3` / `-M3`.

## Risks / Trade-offs

- [Anki treats card JavaScript as unsupported and clients differ] -> Framework-free script, no storage or Anki APIs used, static fallback; manual checks on Anki Desktop and AnkiDroid (AnkiMobile if available) are part of the tasks.
- [Bundle in the repo can drift from its source] -> CI rebuild-and-compare check.

- [Duplicate check by first field] -> Relies on `CardId` staying the first field; documented in the note type JSON.
- [SVG support on old mobile clients] -> Current AnkiDroid/AnkiMobile render SVG via `<img>`; manual check on AnkiDroid is part of the tasks.
