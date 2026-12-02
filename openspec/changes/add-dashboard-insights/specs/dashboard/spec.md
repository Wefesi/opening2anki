# Spec Delta

## ADDED Requirements

### Requirement: Games list
The Games page SHALL list games newest first with pagination, showing date, opponent, colour, time control, result, outcome and whether a card exists, and SHALL allow filtering by colour, time control, outcome, who left theory first and card presence.

#### Scenario: Filter games with cards
- **WHEN** the user selects the filter "with card"
- **THEN** only games linked to a card are listed

### Requirement: PGN upload
The Games page SHALL allow uploading a PGN file with a colour selection and SHALL display the import and processing summaries afterwards.

#### Scenario: Upload
- **WHEN** the user uploads a PGN file selecting "Black"
- **THEN** the summaries are displayed and the game list includes the new games

### Requirement: Game detail
The game detail view SHALL show the board from the user's perspective at the position before the mistake with arrows for the correct and the played move, the move list with the theory exit and the mistake marked differently, and who left theory first. The user SHALL be able to step through the moves.

#### Scenario: Game with mistake after the opponent left theory
- **WHEN** the user opens a game in which the opponent left theory at ply 7 and the user's mistake is at ply 13
- **THEN** ply 7 is marked as theory exit by the opponent, ply 13 is marked as mistake, the board shows the position before ply 13 with both arrows, and the view states that the answer comes from Stockfish

#### Scenario: Game without mistake
- **WHEN** the user opens a game with outcome `no_mistake`
- **THEN** the view states that no mistake was found in the opening and marks the theory exit if there is one

### Requirement: Mistake details in the game view
For a game with a mistake the detail view SHALL show whether the correct move comes from master theory or Stockfish, the moves that would also have been fine, the centipawn loss and evaluations, the master move statistics when available, the number of games with the same mistake, and a link to the original game.

#### Scenario: Repeated engine-mode mistake
- **WHEN** the user opens a game whose engine-mode mistake also occurred in 2 other games
- **THEN** the view shows that the answer comes from Stockfish, the loss and evaluations, no master statistics, a repeat count of 3 and the link to the game

### Requirement: Inaccuracies and card progress in the game view
The game detail view SHALL mark recorded inaccuracies in the move list with their loss, state whether the card was created from a mistake or a habit, and show the linked card's status and mastery progress.

#### Scenario: Habit card in progress
- **WHEN** the user opens a game whose card event is the habit 5...d6 and the card has been played correctly once since
- **THEN** 5...d6 is marked as habit, earlier inaccuracies are marked with their loss, and the card shows "1/3 correct"

### Requirement: Dismiss mistake
The game detail view SHALL offer a "Dismiss mistake" button for a game with a mistake and a "Restore" button for a dismissed one. After dismissing a card that is already in Anki the view SHALL tell the user to delete or suspend the note in Anki.

#### Scenario: Dismiss a false positive
- **WHEN** the user clicks "Dismiss mistake" on a game whose card is already in Anki
- **THEN** the mistake is shown as dismissed, the statistics no longer count it, and a hint explains how to remove the note in Anki

### Requirement: Statistics page
The Statistics page SHALL show a chart of the mistake rate per opening (openings with at least 3 games, highest rate first, with game counts), a chart of the weekly mistake rate and a list of the most repeated mistakes linking to their games.

#### Scenario: Mistake rate per opening
- **WHEN** the Sicilian has 10 games with 4 mistakes
- **THEN** the chart shows the Sicilian with 40 % and 10 games

#### Scenario: Repeated mistakes list
- **WHEN** a mistake occurred in 3 games
- **THEN** it appears in the repeated mistakes list with count 3

### Requirement: Learned from cards
The Statistics page SHALL show how many cards were learned (as a number and as a cumulative chart over time), how many are active and dismissed, the average time until a card is learned, the number of relapses, and a list of active cards with their mastery progress.

#### Scenario: Learning progress
- **WHEN** 4 of 12 cards are learned
- **THEN** the page shows 4 learned cards, the chart rises to 4, and the active cards list shows each card's streak such as "2/3"
