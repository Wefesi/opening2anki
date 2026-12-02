# Proposal

## Why

The point of opening2anki is to understand and fix one's opening mistakes. These views show every analysed game with its mistake, inaccuracies and card progress, and the statistics that show where the user loses the most and how much they have already learned.

Order: change 14 of 16. Depends on `add-dashboard-core`, `add-card-lifecycle`.

## What Changes

- Games page: filterable paginated list, PGN upload with colour selection.
- Game detail: board at the mistake with arrows, move list with theory exit, mistake and inaccuracies marked, reference source, evaluations, master statistics, also-fine moves, repeat count, card status and mastery progress ("2/3 correct"), "Dismiss mistake" / "Restore".
- Statistics page: mistake rate per opening, weekly mistake rate, most repeated mistakes, "Learned from cards" (cumulative chart, status counts, average time to learn, relapses, active cards with progress).
- README section with screenshots.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dashboard`: adds the games list, game detail and statistics views.

## Impact

- Code: `frontend/src/pages/{Games,GameDetail,Statistics}.tsx`, components (board, move list, charts).
- Dependencies: shared board module `board/` (local package), `recharts`.
