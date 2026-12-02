# Spec Delta

## Purpose

Runs the opening analysis over all imported but not yet analysed games, turns bad deviations into cards and records each game's outcome.

## ADDED Requirements

### Requirement: Processing run
A processing run SHALL analyse every unprocessed game, oldest first, using the user settings as they were at the start of the run, and SHALL mark each successfully analysed game as processed with its outcome, theory exit and mistake ply.

#### Scenario: Two new games
- **WHEN** a run starts with two unprocessed games
- **THEN** both are processed and each has an outcome

### Requirement: Card creation and repeated mistakes
For a card event (trigger `mistake` or `habit`) the run SHALL create a new pending, active card if no card with the same identity exists; otherwise it SHALL link the game to the existing card and log a repeat, without creating a card.

#### Scenario: Repeated mistake
- **WHEN** a game produces a card identity that already exists
- **THEN** no new card is created, the game is linked to the existing card, and the card's repeat count increases by one

### Requirement: Inaccuracies are stored
The run SHALL store the inaccuracies reported for each game (position, played move, reference move, loss, game), processing games in the order they were played, and SHALL count how often the same played move was stored as inaccuracy in the same position. Deleting a game SHALL delete its inaccuracies.

#### Scenario: Habit across two runs
- **WHEN** 5...d6 was stored as inaccuracy in a game processed yesterday and today's game repeats it in the same position
- **THEN** today's game produces a card with trigger `habit`

### Requirement: Failure isolation
An error while analysing one game SHALL NOT stop the run. The failed game SHALL stay unprocessed with its error recorded and SHALL be retried in the next run.

#### Scenario: Opening book outage for one game
- **WHEN** the opening book fails for one of three games
- **THEN** two games are processed, one stays unprocessed with an error, and the next run retries it

### Requirement: Fatal preconditions
When the engine cannot be started the run SHALL abort before analysing any game and report the reason.

#### Scenario: Stockfish missing
- **WHEN** a run starts and Stockfish cannot be found
- **THEN** no game is processed and the run reports the missing engine

### Requirement: Single active run
Only one processing run SHALL be active at a time. A request to start a run while another is active SHALL be rejected with a message.

#### Scenario: Concurrent start
- **WHEN** a run is active and a second run is requested
- **THEN** the second request is rejected and the first continues

### Requirement: Run progress
While a run is active the system SHALL expose its progress: the current phase, the number of games analysed out of the total, and the progress within the current game.

#### Scenario: Progress during a run
- **WHEN** a run with 20 unprocessed games has finished 12 of them
- **THEN** the progress reports phase analysing and 12 of 20 games

### Requirement: Run summary
Every run SHALL report the number of processed games per outcome, new cards by trigger, repeated mistakes, inaccuracies found, failed games, and the result of pushing pending cards (pushed, still pending, Anki reachable or not).

#### Scenario: Summary after run
- **WHEN** a run processes 5 games (2 `bad_deviation`, 3 `no_mistake`) with 1 new card and 1 repeated mistake while Anki is closed
- **THEN** the summary lists the outcomes, 1 new card, 1 repeated mistake, 0 pushed, 1 still pending and that Anki was not reachable
