# Spec Delta

## Purpose

Determines, for each game, the user's first mistake in the opening, judged against master theory where it exists and against Stockfish where it does not, and records where master theory ended.

## ADDED Requirements

### Requirement: Opening window
The system SHALL only judge the user's moves up to the configured maximum opening ply (default 30, i.e. 15 moves per side). Moves after that ply MUST NOT produce a mistake.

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

#### Scenario: Book position
- **WHEN** the position before the user's move has book moves
- **THEN** the move is judged in book mode

#### Scenario: Position without theory
- **WHEN** no move in the position before the user's move reaches the minimum master game count
- **THEN** the move is judged in engine mode

#### Scenario: Transposition back into theory
- **WHEN** the game left theory but later reaches a position that has book moves before a user move
- **THEN** that user move is judged in book mode

### Requirement: Book moves are accepted
In book mode a user move that is a book move SHALL be accepted as no mistake without engine evaluation.

#### Scenario: Book move played
- **WHEN** the user plays a book move
- **THEN** the engine is not called for that move and the analysis continues

### Requirement: Reference move
In book mode the reference move for a non-book user move SHALL be the book move with the best engine evaluation. In engine mode the reference move SHALL be the engine's best move.

#### Scenario: Several book moves
- **WHEN** the position has book moves `Nf3`, `Nc3` and `c4`, the engine ranks `Nf3` highest among them, and the user plays a non-book move
- **THEN** the reference move is `Nf3`, even if the engine's overall best move is a non-book move

#### Scenario: Engine mode reference
- **WHEN** a user move is judged in engine mode
- **THEN** the reference move is the engine's best move and the reference source is `engine`

### Requirement: First mistake
The system SHALL compute the centipawn loss of each judged user move relative to its reference move. The first move with a loss greater than or equal to the configured threshold SHALL be the mistake and SHALL end the analysis. A move with a smaller loss SHALL NOT end the analysis. The absolute evaluation of the position MUST NOT influence the decision.

#### Scenario: Sound sideline, later tactic missed
- **WHEN** the user plays a non-book move at their 4th move with a loss of 20 and misses a tactic at their 9th move with a loss of 250
- **THEN** the outcome is `bad_deviation` at the 9th move with reference source `engine`

#### Scenario: Loss at threshold
- **WHEN** the threshold is 50 and a judged move has a loss of exactly 50
- **THEN** that move is the mistake

#### Scenario: Already winning position
- **WHEN** the best move keeps +900 for the user, the played move only +600, and the threshold is 50
- **THEN** that move is the mistake

#### Scenario: Not punishing an opponent blunder
- **WHEN** the opponent hangs a piece and the user does not take it, losing 300 centipawns relative to the engine's best move
- **THEN** that move is the mistake with reference source `engine`

### Requirement: No mistake found
When no judged user move reaches the threshold within the opening window, the outcome SHALL be `no_mistake`. A game in which the user made no move SHALL be classified as `no_user_moves`.

#### Scenario: Clean opening
- **WHEN** all user moves up to ply 30 are book moves or have losses below the threshold
- **THEN** the outcome is `no_mistake` and no mistake is reported

### Requirement: Two-stage evaluation
The system SHALL first judge a non-book user move at the configured quick-check depth (default 10). Only when the quick loss is at least the configured deep-check minimum (default 30 centipawns) SHALL the move be judged again at the configured engine depth (default 18), and only the deep result SHALL decide whether the move is a mistake.

#### Scenario: Clearly fine move
- **WHEN** the quick check reports a loss of 10
- **THEN** no full-depth evaluation is run for that move and the move is not a mistake

#### Scenario: Quick check close to threshold, deep check fine
- **WHEN** the quick check reports a loss of 60 and the full-depth check reports 40 with a threshold of 50
- **THEN** the move is not a mistake

### Requirement: Theory exit
The system SHALL record the ply of the first user move that was judged without being a book move and whether theory was left by the user (non-book move in a book position) or by the opponent (no book moves in the position before the user's move). When every user move in the window was a book move, no theory exit SHALL be recorded.

#### Scenario: Opponent leaves theory
- **WHEN** after the opponent's move at ply 6 the position has no book moves
- **THEN** the theory exit is ply 7 by the opponent

#### Scenario: User leaves theory
- **WHEN** the user plays a non-book move at ply 9 in a position with book moves
- **THEN** the theory exit is ply 9 by the user

### Requirement: Mistake details
A `bad_deviation` result SHALL contain the position before the mistake, the played and the reference move in standard notation, the reference source (`book` or `engine`), the ply, the centipawn loss, the evaluations of the reference and the played move, the other evaluated moves whose loss is below the threshold (also fine), and the master statistics of the position (empty in engine mode).

#### Scenario: Alternative good move
- **WHEN** the reference is `Nf3`, the book move `c4` loses 5 centipawns against it, the user's move loses 120, and the threshold is 50
- **THEN** the mistake lists `c4` as also fine

#### Scenario: Playing as Black
- **WHEN** the user plays Black and the mistake is the user's 5th move
- **THEN** the reported ply is 10 and the position has Black to move

### Requirement: Progress reporting
The system SHALL report progress after each judged user move so that callers can display how far the analysis of a game has advanced.

#### Scenario: Progress callback
- **WHEN** a game with 12 user moves in the opening window is analysed
- **THEN** progress is reported for each judged move up to the end of the analysis

### Requirement: Analysis errors
When the opening book or the engine fails during detection, the system SHALL report an error for the game and MUST NOT report an outcome for it.

#### Scenario: Book unavailable
- **WHEN** the opening book lookup fails at ply 4
- **THEN** detection reports an error and no outcome
