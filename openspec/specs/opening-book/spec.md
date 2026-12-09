# opening-book Specification

## Purpose

Answers which moves count as opening theory in a given position, based on games of master players, so that the analysis can tell where a game left established theory.

## Requirements

### Requirement: Book moves from the Masters database
For a given position the system SHALL return the moves played there in the Lichess Masters database, each with its number of games and its white-win, draw and black-win counts.

#### Scenario: Starting position
- **WHEN** the book moves for the standard starting position are requested
- **THEN** the result contains `e4` and `d4`, each with a game count greater than zero

### Requirement: Book move definition
A move SHALL count as a book move in a position only if it was played in at least the configured minimum number of master games (default 10) in that position. Moves below the minimum MUST NOT count as book moves.

#### Scenario: Rare master move
- **WHEN** a move was played in 4 master games in a position and the minimum is 10
- **THEN** the move is not a book move

#### Scenario: Position without book moves
- **WHEN** every move in a position was played in fewer master games than the minimum
- **THEN** the position has no book moves

### Requirement: Position identity
Positions that differ only in the half-move clock or the full-move number SHALL be treated as the same position.

#### Scenario: Transposition with different move number
- **WHEN** the same position is reached at move 5 in one game and at move 6 in another
- **THEN** both lookups return the same book moves

### Requirement: Persistent lookup cache
The system SHALL cache lookups locally and persistently. A repeated lookup of a cached position MUST NOT make a network request, also after a restart. Changing the minimum master game setting SHALL NOT require refetching.

#### Scenario: Second lookup
- **WHEN** the same position is looked up twice
- **THEN** exactly one network request is made

#### Scenario: Minimum changed
- **WHEN** a position is cached and the minimum master games setting changes from 10 to 50
- **THEN** the next lookup returns book moves filtered by 50 without a network request

### Requirement: Authenticated requests
When a Lichess API token is configured the system SHALL send it with every Masters database request.

#### Scenario: Token configured
- **WHEN** `LICHESS_API_TOKEN` is set and an uncached position is looked up
- **THEN** the request carries the token as bearer authorization

### Requirement: Rate limiting and retries
The system SHALL limit its request rate to the Masters database, SHALL wait at least 60 seconds before retrying after an HTTP 429 response, and SHALL retry transient failures (timeouts, server errors) a bounded number of times.

#### Scenario: Rate limited once
- **WHEN** the first request returns HTTP 429 and the retry succeeds
- **THEN** the lookup succeeds and the retry is sent no earlier than 60 seconds after the 429

### Requirement: Lookup failure is an error, not an empty book
When a lookup fails after all retries the system SHALL report an error. A failed lookup MUST NOT be cached and MUST NOT be interpreted as a position without book moves.

#### Scenario: Service unavailable
- **WHEN** the Masters database is unreachable for all retries
- **THEN** the lookup reports an error and nothing is written to the cache
