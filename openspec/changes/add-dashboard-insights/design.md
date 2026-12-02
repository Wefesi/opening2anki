# Design

## Context

See proposal.md. Built on the frame, API client and react-query setup of `add-dashboard-core`. Uses the games, cards and statistics endpoints of `add-rest-api`.

## Goals / Non-Goals

**Goals:**
- Understand a mistake in one view: position, both moves, why (loss, source), alternatives, and whether it is being learned.

**Non-Goals:**
- Analysing games interactively with an engine in the browser.

## Decisions

### Visual style
All views follow `docs/design.md` (from `add-dashboard-core`) in light and dark mode: game detail laid out like a book page (diagram + annotated move list), arrows and markers in the semantic colour tokens, charts in the palette tokens with hairline axes and no gradients.

### Board
The shared board module `board/` (created in `add-card-generation`, imported as a local package `"o2a-board": "file:../board"`) in read-only mode, wrapped in a thin React component: arrows (green correct, red played), oriented to the user's colour; stepping through the move list calls `setPosition`. Same look as on the Anki cards and ready for a future own trainer (interactive mode). Alternatives rejected: `react-chessboard` (second board implementation with a different look), backend SVG (no stepping).

### Move list markers
Theory exit (grey marker), inaccuracies (yellow, with loss), card event (red for mistake, orange for habit). Clicking a marker jumps the board to the position before that move.

### Charts
Recharts: horizontal bars for mistake rate per opening (label with game count, openings with >= 3 games), line for weekly mistake rate, cumulative line for cards learned.

## Risks / Trade-offs

- [Many games] -> Server-side pagination and filters; the client never loads all games.
