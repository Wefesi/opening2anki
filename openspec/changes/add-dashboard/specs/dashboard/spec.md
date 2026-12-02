# Spec Delta

## Purpose

Provides a local web interface to run syncs and imports, inspect analysed games and their opening mistakes, follow progress statistics and adjust settings.

## ADDED Requirements

### Requirement: Navigation and language
The dashboard SHALL provide the pages Overview, Games, Statistics and Settings reachable from a persistent navigation, and all texts SHALL be in English.

#### Scenario: Navigate to statistics
- **WHEN** the user clicks "Statistics" in the navigation
- **THEN** the Statistics page is shown and the navigation stays visible

### Requirement: First-start setup
As long as no first sync has happened, the dashboard SHALL show a setup step that asks for the Lichess and Chess.com usernames and how many of the most recent games to analyse (0, 20, 50 or a custom number, default 20), shows an estimated duration based on the number of games, explains that 0 starts with future games only, saves the choices and starts the first sync in the background.

#### Scenario: Analyse 20 games
- **WHEN** a new user enters a Lichess username, keeps 20 games and confirms
- **THEN** the settings are saved, the first sync starts, and the overview shows its progress

#### Scenario: Start from now
- **WHEN** a new user chooses 0 games and confirms
- **THEN** the first sync imports no game and later syncs only fetch games played afterwards

#### Scenario: Estimate shown
- **WHEN** the user selects 50 games before any analysis has run
- **THEN** the setup shows an estimated duration of about 13 minutes (50 x 15 s) and that the dashboard can be used meanwhile

### Requirement: Anki status indicator
Every page SHALL show whether Anki is reachable and how many cards are pending.

#### Scenario: Anki closed with pending cards
- **WHEN** Anki is closed and 2 cards are pending
- **THEN** the indicator shows Anki as not reachable and 2 pending cards

### Requirement: Sync from the overview
The Overview page SHALL offer a sync button. While a sync runs the button SHALL be disabled and the page SHALL show the current phase and the number of games analysed out of the total, updated at least every few seconds; when it finishes the page SHALL show the sync summary. A rejected start (sync already running) SHALL be shown as a message.

#### Scenario: Successful sync
- **WHEN** the user clicks "Sync now"
- **THEN** the button is disabled until the sync finishes, the progress counts up (e.g. "Analysing 12/20"), and the summary with new games and new cards is displayed

### Requirement: Pending cards push
The Overview page SHALL show the number of pending cards and offer a button to push them to Anki, showing the result or the reason for failure.

#### Scenario: Push with Anki closed
- **WHEN** the user clicks "Send to Anki" while Anki is closed
- **THEN** a message states that Anki is not reachable and the pending count is unchanged

### Requirement: Overview key figures
The Overview page SHALL show the number of learned cards, the number of analysed games per outcome, how often the user and the opponent left theory first, mistakes against master theory and against Stockfish, total cards, repeated mistakes and games with analysis errors.

#### Scenario: Fresh installation
- **WHEN** no game has been imported yet
- **THEN** the key figures show zero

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

### Requirement: Settings page
The Settings page SHALL allow editing all user settings, SHALL show validation errors next to the affected fields without saving, SHALL confirm a successful save, SHALL state that changes only affect future analyses, and SHALL show read-only whether a Lichess token is configured, whether Stockfish was found, and where the database is stored.

#### Scenario: Invalid threshold
- **WHEN** the user enters 0 as deviation threshold and saves
- **THEN** an error is shown at the threshold field and no setting is changed

### Requirement: Backend errors
When the backend is unreachable or returns an error, the dashboard SHALL show the error message instead of empty or stale data.

#### Scenario: Backend stopped
- **WHEN** the backend is stopped while the dashboard is open and the user reloads the Games page
- **THEN** a message states that the backend is not reachable
