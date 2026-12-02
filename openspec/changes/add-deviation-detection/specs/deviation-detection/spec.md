# Spec Delta

## Purpose

Determines, for each game, the user's first card-worthy moment in the opening (a mistake, or an inaccuracy that has become a habit), judged against master theory where it exists and against Stockfish where it does not, and reports theory exit, inaccuracies and visits to positions that already have a card.

## ADDED Requirements

### Requirement: Opening window
The system SHALL only judge the user's moves up to the configured maximum opening ply (default 30, i.e. 15 moves per side). Moves after that ply MUST NOT produce a card event, an inaccuracy or a card visit.

#### Scenario: Mistake at the user's 16th move
- **WHEN** the user plays White, makes no mistake in the first 15 moves and blunders at move 16 (ply 31) with a maximum opening ply of 30
- **THEN** the outcome is `no_mistake`

### Requirement: Only the user's moves are judged
The system SHALL judge only moves made by the user. Moves by the opponent, including rare or bad ones, MUST NOT end the analysis.

#### Scenario: Opponent plays a rare move
- **WHEN** the opponent plays a move with fewer master games than the minimum at ply 6
- **THEN** the analysis continues with the user's move at ply 7

### Requirement: Reference mode per position
For each user move the system SHALL use book mode when the position before the move has at least one book move, and engine mode otherwise. The decision SHALL be made per position, so a transposition back into a known position returns to book mode.

#### Scenario: Thin theory
- **WHEN** the position before the user's move occurs in 5 master games and no move in it reaches the minimum of 10
- **THEN** the move is judged in engine mode

#### Scenario: Transposition back into theory
- **WHEN** the game left theory but later reaches a position that has book moves before a user move
- **THEN** that user move is judged in book mode

### Requirement: Book moves are accepted
In book mode a user move that is a book move SHALL be accepted as fine without engine evaluation.

#### Scenario: Book move played
- **WHEN** the user plays a book move
- **THEN** the engine is not called for that move and the analysis continues

### Requirement: Reference move
In book mode the reference move for a non-book user move SHALL be the book move with the best engine evaluation. In engine mode the reference move SHALL be the engine's best move.

#### Scenario: Several book moves
- **WHEN** the position has book moves `Nf3`, `Nc3` and `c4`, the engine ranks `Nf3` highest among them, and the user plays a non-book move
- **THEN** the reference move is `Nf3`, even if the engine's overall best move is a non-book move

### Requirement: Consistent evaluation
The reference move, the alternative moves and the played move SHALL be evaluated in the same engine search, so that their losses are directly comparable.

#### Scenario: Played move outside the engine's top moves
- **WHEN** in engine mode the played move is not among the engine's five best moves
- **THEN** the reported scores of the reference, the alternatives and the played move all come from one search that includes the played move

### Requirement: Move classification
The system SHALL classify each judged user move by its centipawn loss against the reference move as fine (below the inaccuracy threshold, default 30), inaccuracy (from the inaccuracy threshold up to below the mistake threshold) or mistake (at or above the mistake threshold, default 50). The absolute evaluation of the position MUST NOT influence the classification.

#### Scenario: Clear mistake
- **WHEN** the user castles at move 13 losing 125 centipawns against the reference move
- **THEN** the move is a mistake

#### Scenario: Inaccuracy
- **WHEN** a judged move loses 40 centipawns
- **THEN** the move is an inaccuracy

#### Scenario: Already winning position
- **WHEN** the best move keeps +900 for the user and the played move only +600
- **THEN** the move is a mistake

### Requirement: Staged evaluation
A non-book user move SHALL be judged in up to three stages: quick-check depth (default 12) accepts it as fine below the inaccuracy threshold minus the verification margin (default 15); engine depth (default 18) classifies it as a mistake at or above the mistake threshold plus the margin; otherwise the verification depth (default 22) decides. The deepest stage that ran SHALL provide the reported numbers.

#### Scenario: Clearly fine at quick depth
- **WHEN** the quick check reports a loss of 5
- **THEN** no deeper evaluation runs and the move is fine

#### Scenario: Depth 18 underestimates the loss
- **WHEN** the quick loss is 35, the depth-18 loss is 3 and the depth-22 loss is 50
- **THEN** the move is a mistake

#### Scenario: Verified inaccuracy
- **WHEN** the quick loss is 20, the depth-18 loss is 26 and the depth-22 loss is 41
- **THEN** the move is an inaccuracy

#### Scenario: Clear result at depth 18
- **WHEN** the quick loss is 114 and the depth-18 loss is 112
- **THEN** no verification runs and the move is a mistake

### Requirement: First card event ends the search
The first mistake SHALL be a card event with trigger `mistake`. An inaccuracy SHALL be recorded and the search SHALL continue, unless the same inaccuracy (same position and same played move) has already been recorded in earlier games at least the configured repeat count minus one times (default repeat count 2); then it SHALL be a card event with trigger `habit`. The first card event SHALL end the search for card events in that game.

#### Scenario: First occurrence of an inaccuracy
- **WHEN** the user plays 5...d6 losing 40 centipawns and this inaccuracy was never recorded before, and plays 13...O-O losing 125 centipawns later
- **THEN** 5...d6 is recorded as inaccuracy and 13...O-O is the card event with trigger `mistake`

#### Scenario: Inaccuracy becomes a habit
- **WHEN** the user plays 5...d6 in the same position losing 40 centipawns and this inaccuracy was recorded in one earlier game
- **THEN** 5...d6 is the card event with trigger `habit` and later moves of that game produce no card event

#### Scenario: Clean opening
- **WHEN** all user moves up to ply 30 are book moves, fine moves or first-time inaccuracies
- **THEN** the outcome is `no_mistake`

### Requirement: Card position visits
For every user move within the opening window, including moves after the card event, the system SHALL report when the position before the move is the position of an existing card, together with the move played.

#### Scenario: Card position reached again
- **WHEN** a card exists for the position after 13.Na5 and the user reaches that position in a new game and plays 13...Bd5
- **THEN** the result reports a visit to that card's position with the move `Bd5`

### Requirement: Also-fine moves
For a card event the system SHALL report the other evaluated moves whose loss against the reference move is below the inaccuracy threshold.

#### Scenario: Alternative good move
- **WHEN** the reference is `Bd5` and `Be4` loses 22 centipawns against it with an inaccuracy threshold of 30
- **THEN** `Be4` is reported as also fine

### Requirement: Theory exit
The system SHALL record the ply of the first user move that was judged without being a book move and whether theory was left by the user (non-book move in a book position) or by the opponent (no book moves in the position before the user's move).

#### Scenario: Opponent leaves theory
- **WHEN** after the opponent's move 5.c3 at ply 9 the position has no book moves
- **THEN** the theory exit is ply 10 by the opponent

### Requirement: Event details
A card event SHALL contain the trigger, the position before the move, the played and the reference move in standard notation, the reference source (`book` or `engine`), the ply, the centipawn loss, the evaluations of the reference and the played move from the user's perspective, the also-fine moves and the master statistics of the position (empty in engine mode). Each recorded inaccuracy SHALL contain the same move details.

#### Scenario: Playing as Black
- **WHEN** the user plays Black and the card event is the user's 13th move
- **THEN** the reported ply is 26 and the position has Black to move

### Requirement: Progress reporting
The system SHALL report progress after each judged user move.

#### Scenario: Progress callback
- **WHEN** a game is analysed
- **THEN** progress is reported for each judged move up to the end of the analysis

### Requirement: Analysis errors
When the opening book or the engine fails during detection, the system SHALL report an error for the game and MUST NOT report an outcome for it.

#### Scenario: Book unavailable
- **WHEN** the opening book lookup fails at ply 4
- **THEN** detection reports an error and no outcome
