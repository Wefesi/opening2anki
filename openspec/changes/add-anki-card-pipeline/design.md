# Design

## Context

See proposal.md. Depends on phases 1-4. Anki owns scheduling; the tool is an add-only producer of notes.

## Goals / Non-Goals

**Goals:**
- Cards that render identically on Anki Desktop, AnkiDroid and AnkiMobile.
- Safe re-runs: no duplicates, no lost cards when Anki is closed.

**Non-Goals:**
- Updating or deleting notes in Anki, reading review history.
- Multiple card types (only `opening_deviation`).

## Decisions

### Note type "opening2anki Card"
Fields: `CardId` (hash, first field so Anki's own duplicate check works per card), `FrontBoard`, `SideToMove`, `Answer` (expected SAN), `BackBoard`, `ReferenceSource` ("Answer from master theory" / "No master theory in this position - answer by Stockfish"), `AlsoFine` ("Also fine: c4 (-5), Nc3 (-22)" or empty), `PlayedMove`, `CentipawnLoss`, `EvalBefore`, `EvalAfter`, `Opening`, `MasterStats`, `GameLink`, `GameInfo`. Front template contains `{{FrontBoard}}`, side to move, the hint "Type the move in SAN (e.g. Nf3, exd5, O-O)" and `{{type:Answer}}`. `CardId` is not rendered. CSS kept mobile-friendly (board max-width 100%).

### Expected answer format
SAN from python-chess with `+` and `#` stripped; captures (`x`), disambiguation (`Nbd2`), castling (`O-O`) and promotion (`e8=Q`) kept. English piece letters.

### Images
`chess.svg.board` -> SVG files `o2a-<hash12>-front.svg` (orientation = user colour, `lastmove` = opponent's previous move) and `o2a-<hash12>-back.svg` (green arrow correct, red arrow played). Uploaded with `storeMediaFile` (base64), referenced with `<img src="...">`. Inline SVG in fields rejected: inconsistent rendering on mobile clients and bloated fields.

### Card identity
`sha256(normalised_fen + correct_uci + "opening_deviation")`. Normalised FEN = without move counters (same as cache key).

### Tags
`opening2anki`, `o2a::color::white|black`, `o2a::opening::<Opening_Name_With_Underscores>`, `o2a::tc::rapid|classical|...`, `o2a::source::book|engine`, `o2a::trigger::mistake|habit`. Tags reflect the first game that produced the card; they are not updated for repeats.

### Pipeline (`process_unprocessed`)
1. Snapshot settings; open one `EngineAnalyzer`; build provider.
2. For each unprocessed game (oldest first, so habits and streaks follow the real game order), inside one DB transaction per game:
   a. detect (lookups: habit count from `inaccuracies`, `cards_at` from non-dismissed cards);
   b. store inaccuracies;
   c. card event: compute hash; create the card (pending, `status=active`, trigger, reference source, also-fine) if absent, else link (event `repeated`); set `games.card_mapping_id`;
   d. card visits (incl. the event itself if it is at a card position): move == card move or in its also-fine list -> `correct`, streak + 1, at `mastery_streak` -> `learned`; any other move -> `wrong`, streak = 0, and if the card was `learned` -> `relapsed`, status `active`, relapse_count + 1;
   e. store outcome, theory exit, event ply/trigger, `processed_at`; clear `last_error`. On error: roll back, store `last_error`, leave unprocessed, continue.
3. Sync with Anki (if reachable): push pending, then reconcile suspension.
4. Return a `RunSummary`.

Progress: the run exposes an in-memory `RunProgress` (phase `fetching` | `analysing` | `pushing`, games done/total, current game id, user moves judged in the current game) updated through the detector's `on_progress` callback. CLI prints a progress line; the API reads the same object.
A process-wide lock prevents concurrent runs (CLI and API share the same function; the API phase adds a cross-process file lock if needed).

### Push pending
`ping` -> `ensure_deck` -> `ensure_note_type` -> for each pending card with `status=active`: `storeMediaFile` x2 -> `addNote` (`allowDuplicate: false`, deck, tags). On Anki's "duplicate" error: `findNotes "CardId:<hash>"` and store that id. Other errors: keep pending, record error, continue.

### Suspension reconcile
After pushing: cards with `status=learned` and `anki_suspended=false` -> `findCards "CardId:<hash>"` -> `suspend`; cards with `status=active` and `anki_suspended=true` -> `unsuspend`. Success updates `anki_suspended` and logs `suspended` / `unsuspended`. A learned card that was never pushed is simply not pushed. If Anki is unreachable, the reconcile runs next time; the desired state lives in `status`. Suspension does not touch review history or intervals.

### Evaluation display
All evaluations on cards are shown from the user's perspective (+ = good for the user), formatted as pawns with two decimals (`+0.99`), mate as `M3` / `-M3`.

### CLI
`argparse` with subcommands; console script `opening2anki = opening2anki.cli:main`. Exit codes: 0 ok, 1 fatal (e.g. Stockfish missing, DB unusable), 2 completed with per-game or per-card failures.

### Note type evolution
`ensure_note_type` compares the fields of the existing "opening2anki Card" note type (`modelFieldNames`) with the current field list and adds missing ones with `modelFieldAdd` at their intended position. Templates/CSS are only written when the note type is created; template changes in later versions are a separate, explicit step. Removing or renaming fields is never done automatically.

## Risks / Trade-offs

- [User renames/edits the note type in Anki] -> `ensure_note_type` only creates when missing; if fields are missing, push fails with a clear error naming the note type.
- [Duplicate check by first field] -> Relies on `CardId` staying the first field; documented in the note type JSON.
- [Pending cards accumulate when Anki is never opened] -> Visible in CLI summary and later in the dashboard.
