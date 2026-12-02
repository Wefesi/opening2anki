# Tasks

## 1. Games

- [ ] 1.1 Add the shared board package (`file:../board`) and a React wrapper component; paginated games table with outcome/card badges and filters (colour, time control, outcome, theory exit by, card); verify each filter against the API response
- [ ] 1.2 PGN upload dialog with colour selection and summaries; verify uploading `examples/sample_games.pgn`

## 2. Game detail

- [ ] 2.1 Board with arrows and orientation, move list with theory-exit / inaccuracy / event markers and stepping; verify for a book-mode mistake, an engine-mode mistake after an opponent exit, and a `no_mistake` game
- [ ] 2.2 Mistake panel: reference source note, evaluations, also-fine moves, master stats, repeat count, external link, trigger, card status with mastery progress; verify with a habit game and a learned card
- [ ] 2.3 "Dismiss mistake" / "Restore" buttons with Anki hint; verify dismiss and restore update the detail view and the statistics

## 3. Statistics

- [ ] 3.1 Add `recharts`; mistake rate per opening, weekly rate and repeated mistakes list; verify with seeded data
- [ ] 3.2 "Learned from cards": cumulative chart, active/learned/dismissed counts, average time to learn, relapses, active cards with progress; verify with seeded data (4 of 12 learned)

## 4. Documentation and review

- [ ] 4.1 Add dashboard screenshots (taken from the E2E visual baselines) and a short usage section to `README.md`; verify images render on GitHub

- [ ] 4.2 Check all user-facing texts against the writing rules and every view against `docs/design.md` in light and dark mode; verify via the visual baselines of task 4.3 reviewed in the PR
- [ ] 4.3 E2E journeys for this change: filter games, upload a PGN, open a game detail (board, markers, mistake panel, stepping), dismiss and restore a mistake (statistics update), statistics page incl. "Learned from cards"; extend the seed data as needed; visual baselines and axe checks for Games, Game detail and Statistics in light and dark mode; verify green in Chromium and Firefox in CI
