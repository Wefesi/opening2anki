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
Fields: `CardId` (hash, first field so Anki's own duplicate check works per card), `FrontBoard`, `SideToMove`, `Answer` (expected SAN), `BackBoard`, `ReferenceSource` ("Answer from master theory" / "No master theory in this position - answer by Stockfish"), `AlsoFine` ("Also fine: c4 (-5), Nc3 (-22)" or empty), `PlayedMove`, `CentipawnLoss`, `EvalBefore`, `EvalAfter`, `Opening`, `MasterStats`, `GameLink`, `GameInfo`. Front template contains `{{FrontBoard}}`, side to move, the hint "Type the move in SAN (e.g. Nf3, exd5, O-O)" and `{{type:Answer}}`. `CardId` is not rendered. CSS kept mobile-friendly (board max-width 100%). Styling follows the printed-opening-book look (serif notation, paper/ink colours, hairline rules, no shadows or gradients); This change creates the core of `docs/design.md` (typography, light/dark palette tokens, notation and diagram style, don'ts incl. accessibility basics, writing rules), which the dashboard later extends. No third-party design or writing skills are used; the guide itself is the reference. Night mode: colours switch under Anki's `.nightMode` / `.night_mode` classes; board SVGs use colours readable on both backgrounds. Card texts follow the writing rules of `docs/design.md`.

### Expected answer format
SAN from python-chess with `+` and `#` stripped; captures (`x`), disambiguation (`Nbd2`), castling (`O-O`) and promotion (`e8=Q`) kept. English piece letters.

### Images
`chess.svg.board` -> SVG files `o2a-<hash12>-front.svg` (orientation = user colour, `lastmove` = opponent's previous move) and `o2a-<hash12>-back.svg` (green arrow correct, red arrow played). Referenced with `<img src="...">`; uploaded by the Anki integration. Inline SVG in fields rejected: inconsistent rendering on mobile clients and bloated fields.

### Card identity
`sha256(normalised_fen + correct_uci + "opening_deviation")`, normalised FEN from `positions.normalise`.

### Tags
`opening2anki`, `o2a::color::white|black`, `o2a::opening::<Opening_Name_With_Underscores>`, `o2a::tc::rapid|classical|...`, `o2a::source::book|engine`, `o2a::trigger::mistake|habit`. Tags reflect the first game that produced the card.

### Evaluation display
All evaluations are shown from the user's perspective (+ = good for the user), as pawns with two decimals (`+0.99`), mate as `M3` / `-M3`.

## Risks / Trade-offs

- [Duplicate check by first field] -> Relies on `CardId` staying the first field; documented in the note type JSON.
- [SVG support on old mobile clients] -> Current AnkiDroid/AnkiMobile render SVG via `<img>`; manual check on AnkiDroid is part of the tasks.
