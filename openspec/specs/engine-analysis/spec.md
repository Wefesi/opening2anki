# engine-analysis Specification

## Purpose

Provides objective position evaluations from a locally installed Stockfish engine, so the analysis can measure how much a move worsened the position.

## Requirements

### Requirement: Engine discovery
The system SHALL use the Stockfish binary at the configured Stockfish path, or otherwise the first `stockfish` executable found on the system path (including `stockfish.exe` on Windows). When no binary is found the system SHALL fail with an error message that names the `STOCKFISH_PATH` setting, and no game SHALL be marked as processed.

#### Scenario: Binary on PATH
- **WHEN** `STOCKFISH_PATH` is not set and `stockfish` is on the system path
- **THEN** the engine starts successfully

#### Scenario: Binary missing
- **WHEN** `STOCKFISH_PATH` is not set and no Stockfish is on the system path
- **THEN** analysis fails with a message mentioning `STOCKFISH_PATH` and all games remain unprocessed

### Requirement: Position evaluation
The system SHALL evaluate a position to the configured depth and return the score in centipawns from the perspective of the side to move, the best move and the principal variation.

#### Scenario: Starting position
- **WHEN** the starting position is evaluated at depth 18
- **THEN** the score is between -60 and +60 centipawns and the best move is a legal move

#### Scenario: Black to move
- **WHEN** a position where Black is a queen up is evaluated with Black to move
- **THEN** the score is strongly positive

### Requirement: Top moves of a position
The system SHALL be able to return the best moves of a position (up to a requested number) with their evaluations from the mover's perspective in a single search.

#### Scenario: Top three
- **WHEN** the top 3 moves of the starting position are requested at depth 18
- **THEN** three distinct legal moves are returned, ordered by evaluation

### Requirement: Mate score conversion
The system SHALL convert a forced-mate score into a centipawn value of +10000 when the side to move mates and -10000 when it gets mated, and SHALL indicate that the score is a mate score.

#### Scenario: Mate in one
- **WHEN** a position with mate in one for the side to move is evaluated
- **THEN** the score is +10000 and it is flagged as mate

### Requirement: Candidate move ranking
The system SHALL rank a given set of legal candidate moves in a position by their engine evaluation from the mover's perspective.

#### Scenario: Two candidates
- **WHEN** the candidates `e4` and `a3` are ranked in the starting position
- **THEN** `e4` is ranked above `a3`

### Requirement: Comparable move scores
When the system evaluates a played move together with candidate moves, all returned scores SHALL come from one engine search that includes the played move.

#### Scenario: Played move not among the best moves
- **WHEN** the best five moves of a position are requested together with a played move that is not among them
- **THEN** the result contains scores for the five moves and the played move, all from the same search

### Requirement: Centipawn loss of a move
The system SHALL compute the centipawn loss of a played move relative to a reference move as the reference move's evaluation minus the played move's evaluation, both from the mover's perspective at the same depth, and never less than zero.

#### Scenario: Played move equals reference
- **WHEN** the played move is the reference move
- **THEN** the centipawn loss is 0

#### Scenario: Played move better than reference
- **WHEN** the played move is evaluated higher than the reference move
- **THEN** the centipawn loss is 0

#### Scenario: Hanging a piece
- **WHEN** the played move loses a knight without compensation compared to the reference move
- **THEN** the centipawn loss is at least 200

### Requirement: Persistent evaluation cache
The system SHALL store the result of every engine search locally, keyed by position (ignoring move counters), depth and the set of searched moves, and SHALL answer an identical later search from this store without running the engine, also after a restart.

#### Scenario: Same position in two games
- **WHEN** the same position is searched at depth 18 with the same candidate moves in two different games
- **THEN** the engine runs only for the first game and both games get the same result

#### Scenario: Different depth
- **WHEN** a position is cached at depth 10 and is then searched at depth 18
- **THEN** the engine runs the depth-18 search

### Requirement: Engine crash recovery
When the engine process terminates or times out during an evaluation the system SHALL restart it once and retry. A second failure SHALL fail only the current analysis with an error.

#### Scenario: Single crash
- **WHEN** the engine process dies during an evaluation and the restart succeeds
- **THEN** the evaluation returns a result
