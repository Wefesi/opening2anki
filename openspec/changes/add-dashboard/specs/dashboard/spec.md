# Spec Delta

## Purpose

Provides a local web interface to run syncs and imports, inspect analysed games and their opening mistakes, follow progress statistics and adjust settings.

## ADDED Requirements

### Requirement: Navigation and language
The dashboard SHALL provide the pages Overview, Games, Statistics and Settings reachable from a persistent navigation, and all texts SHALL be in English.

#### Scenario: Navigate to statistics
- **WHEN** the user clicks "Statistics" in the navigation
- **THEN** the Statistics page is shown and the navigation stays visible

### Requirement: Anki status indicator
Every page SHALL show whether Anki is reachable and how many cards are pending.

#### Scenario: Anki closed with pending cards
- **WHEN** Anki is closed and 2 cards are pending
- **THEN** the indicator shows Anki as not reachable and 2 pending cards

### Requirement: Sync from the overview
The Overview page SHALL offer a sync button. While a sync runs the button SHALL be disabled and show progress; when it finishes the page SHALL show the sync summary. A rejected start (sync already running) SHALL be shown as a message.

#### Scenario: Successful sync
- **WHEN** the user clicks "Sync now"
- **THEN** the button is disabled until the sync finishes and the summary with new games and new cards is displayed

### Requirement: Pending cards push
The Overview page SHALL show the number of pending cards and offer a button to push them to Anki, showing the result or the reason for failure.

#### Scenario: Push with Anki closed
- **WHEN** the user clicks "Send to Anki" while Anki is closed
- **THEN** a message states that Anki is not reachable and the pending count is unchanged

### Requirement: Overview key figures
The Overview page SHALL show the number of analysed games per outcome, total cards, repeated mistakes and games with analysis errors.

#### Scenario: Fresh installation
- **WHEN** no game has been imported yet
- **THEN** the key figures show zero and a hint explains how to configure usernames and run the first sync

### Requirement: Games list
The Games page SHALL list games newest first with pagination, showing date, opponent, colour, time control, result, outcome and whether a card exists, and SHALL allow filtering by colour, time control, outcome and card presence.

#### Scenario: Filter games with cards
- **WHEN** the user selects the filter "with card"
- **THEN** only games linked to a card are listed

### Requirement: PGN upload
The Games page SHALL allow uploading a PGN file with a colour selection and SHALL display the import and processing summaries afterwards.

#### Scenario: Upload
- **WHEN** the user uploads a PGN file selecting "Black"
- **THEN** the summaries are displayed and the game list includes the new games

### Requirement: Game detail
The game detail view SHALL show the board from the user's perspective at the position before the deviation with arrows for the correct and the played move, the move list with the exit ply highlighted, centipawn loss and evaluations, the master move statistics, the number of games with the same mistake, and a link to the original game. The user SHALL be able to step through the moves.

#### Scenario: Game with bad deviation
- **WHEN** the user opens a game with outcome `bad_deviation`
- **THEN** the board shows the position before the mistake with both arrows and the deviation move is highlighted in the move list

#### Scenario: Game without deviation
- **WHEN** the user opens a game with outcome `opponent_left_book`
- **THEN** the view states that the opponent left theory first and highlights that move

### Requirement: Statistics page
The Statistics page SHALL show a chart of bad deviations per opening, a chart of the weekly deviation rate and a list of the most repeated mistakes linking to their games.

#### Scenario: Repeated mistakes list
- **WHEN** a mistake occurred in 3 games
- **THEN** it appears in the repeated mistakes list with count 3

### Requirement: Settings page
The Settings page SHALL allow editing all user settings, SHALL show validation errors next to the affected fields without saving, SHALL confirm a successful save, SHALL state that changes only affect future analyses, and SHALL show read-only whether a Lichess token is configured and whether Stockfish was found.

#### Scenario: Invalid threshold
- **WHEN** the user enters 0 as deviation threshold and saves
- **THEN** an error is shown at the threshold field and no setting is changed

### Requirement: Backend errors
When the backend is unreachable or returns an error, the dashboard SHALL show the error message instead of empty or stale data.

#### Scenario: Backend stopped
- **WHEN** the backend is stopped while the dashboard is open and the user reloads the Games page
- **THEN** a message states that the backend is not reachable
