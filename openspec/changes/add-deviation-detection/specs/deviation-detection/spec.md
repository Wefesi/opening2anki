# Spec Delta

## Purpose

Determines, for each game, where the opening phase ended and whether the user's first departure from master theory was a mistake worth a flashcard.

## ADDED Requirements

### Requirement: Theory traversal from the starting position
The system SHALL check the moves of a game in order from the starting position against the opening book and SHALL stop at the first move of either side that is not a book move.

#### Scenario: Both sides follow theory for 8 plies
- **WHEN** the first 8 plies are book moves and the user's move at ply 9 is not
- **THEN** the traversal stops at ply 9

### Requirement: Opponent leaving theory ends the opening
When the opponent plays the first non-book move, the system SHALL classify the game as `opponent_left_book` with the ply of that move, SHALL NOT evaluate any move with the engine, and SHALL NOT produce a deviation, even if the user makes a mistake later.

#### Scenario: Opponent deviates, user blunders next move
- **WHEN** the opponent plays a non-book move at ply 6 and the user hangs a piece at ply 7
- **THEN** the outcome is `opponent_left_book` with exit ply 6 and there is no deviation

### Requirement: Correct move selection
At the user's first non-book move the system SHALL select as correct move the book move with the best engine evaluation. When the position has no book moves the system SHALL select the engine's best move.

#### Scenario: Several book moves
- **WHEN** the position has book moves `Nf3`, `Nc3` and `c4` and the engine ranks `Nf3` highest among them
- **THEN** the correct move is `Nf3`, even if the engine's overall best move is a non-book move

#### Scenario: Position without book moves
- **WHEN** the position was reached through book moves but no move in it reaches the minimum master game count
- **THEN** the correct move is the engine's best move

### Requirement: Bad deviation classification
The system SHALL compute the centipawn loss of the user's non-book move relative to the correct move. A loss greater than or equal to the configured threshold SHALL be classified as `bad_deviation`; a smaller loss as `sound_exit`. The absolute evaluation of the position MUST NOT influence the classification.

#### Scenario: Loss at threshold
- **WHEN** the threshold is 80 and the loss is exactly 80
- **THEN** the outcome is `bad_deviation`

#### Scenario: Small loss
- **WHEN** the threshold is 80 and the loss is 35
- **THEN** the outcome is `sound_exit` and there is no deviation

#### Scenario: Already worse position
- **WHEN** the position before the user's move is evaluated at -200 for the user and the loss is 120
- **THEN** the outcome is `bad_deviation`

### Requirement: Staying in book
When the configured maximum opening ply is exceeded or the game ends while all moves were book moves, the system SHALL classify the game as `stayed_in_book` without any engine evaluation. A game in which the user made no move SHALL be classified as `no_user_moves`.

#### Scenario: Long theoretical game
- **WHEN** all moves up to ply 30 are book moves and the maximum opening ply is 30
- **THEN** the outcome is `stayed_in_book` and the engine was not called

### Requirement: At most one deviation per game
The system SHALL report at most one deviation per game and MUST NOT analyse any move after the user's first non-book move.

#### Scenario: Later middlegame blunder
- **WHEN** the user's first non-book move at ply 11 is a sound exit and the user blunders at ply 25
- **THEN** the outcome is `sound_exit` and no deviation is reported

### Requirement: Deviation details
A `bad_deviation` result SHALL contain the position before the user's move, the played move and the correct move in standard notation, the ply, the centipawn loss, the evaluations of the correct and the played move, and the master statistics of the position.

#### Scenario: Playing as Black
- **WHEN** the user plays Black and the first non-book move is the user's 5th move
- **THEN** the reported ply is 10 and the position has Black to move

### Requirement: Analysis errors
When the opening book or the engine fails during detection, the system SHALL report an error for the game and MUST NOT report an outcome for it.

#### Scenario: Book unavailable
- **WHEN** the opening book lookup fails at ply 4
- **THEN** detection reports an error and no outcome
