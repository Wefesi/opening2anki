# Spec Delta

## Purpose

Defines the local SQLite storage of opening2anki: games and their analysis outcomes, generated cards, the opening theory cache, sync cursors and user settings, including uniqueness and integrity guarantees.

## ADDED Requirements

### Requirement: Local database initialisation
The system SHALL store all data in a single local SQLite database at the configured database URL and SHALL create the database and all tables automatically on start. Initialisation MUST be idempotent and MUST NOT delete or alter existing data.

#### Scenario: First start
- **WHEN** the application starts and the database file does not exist
- **THEN** the file is created with all tables

#### Scenario: Restart with existing data
- **WHEN** the application starts a second time with an existing database containing games
- **THEN** all games are still present and no error occurs

### Requirement: Automatic schema upgrades
On start the system SHALL bring an existing database to the schema of the installed version automatically, without user action and without losing data. Before changing an existing database it SHALL create a backup copy of the database file. When an upgrade fails, the system SHALL stop with an error that names the backup file and MUST NOT start with a partially upgraded schema.

#### Scenario: Update adds a column
- **WHEN** a database created by an older version is opened by a version whose schema has an additional column
- **THEN** the column exists afterwards, all previous data is still present, and a backup file of the old database exists

#### Scenario: Database already current
- **WHEN** the application starts with a database that already has the current schema
- **THEN** no backup is created and no schema change is made

#### Scenario: Failed upgrade
- **WHEN** an upgrade step fails
- **THEN** the application does not start and the error message names the backup file

### Requirement: Game uniqueness
The system SHALL store at most one game per combination of source (`lichess`, `chesscom`, `manual`) and external game id. Every stored game MUST have an external id.

#### Scenario: Duplicate insert
- **WHEN** a game with source `lichess` and external id `abc123` is stored and a second game with the same source and id is stored
- **THEN** the second insert is rejected and only one game exists

#### Scenario: Same id on different platforms
- **WHEN** a `lichess` game and a `chesscom` game share the external id `42`
- **THEN** both games are stored

### Requirement: Game analysis outcome
The system SHALL record for every processed game its opening outcome (`bad_deviation`, `no_mistake` or `no_user_moves`), the ply and side (`user` or `opponent`) of the theory exit (if any), the ply and trigger (`mistake` or `habit`) of the card event (if any), the processing time, and the card it is linked to (if any). Unprocessed games MUST have no outcome.

#### Scenario: Processed game with mistake
- **WHEN** a game is processed in which the opponent left theory at ply 7 and the user's first mistake is at ply 13
- **THEN** the game is marked processed with outcome `bad_deviation`, theory exit ply 7 by the opponent, event ply 13 with trigger `mistake` and a link to the card

#### Scenario: Processed game without mistake
- **WHEN** a game is processed and the user makes no mistake within the opening window
- **THEN** the game has outcome `no_mistake`, no mistake ply and no card

### Requirement: Card uniqueness and multi-game linking
The system SHALL store at most one card per card identity. Several games MAY link to the same card; the card SHALL keep a reference to the first game that produced it.

#### Scenario: Same mistake in two games
- **WHEN** game A produces a card and later game B produces the same card identity
- **THEN** only one card exists, its source game is A, and both A and B link to it

### Requirement: Card reference source
Each card SHALL record whether its correct move came from master theory (`book`) or from the engine (`engine`).

#### Scenario: Engine-mode card
- **WHEN** a card is created for a mistake judged without master theory
- **THEN** the card's reference source is `engine`

### Requirement: Recorded inaccuracies
The system SHALL store every inaccuracy found in a game with its position, played move, reference move, loss and game, and SHALL be able to count how often the same played move occurred as inaccuracy in the same position. Deleting a game SHALL delete its inaccuracies.

#### Scenario: Habit count
- **WHEN** the inaccuracy 5...d6 in the same position was stored for two different games
- **THEN** the count for that position and move is 2

### Requirement: Card lifecycle
Each card SHALL have a status `active`, `learned` or `dismissed`, its trigger (`mistake` or `habit`), its current mastery streak, the number of relapses, when it was learned, and whether it is currently suspended in Anki. Every status change, repeat, correct or wrong visit and Anki suspension change SHALL be logged as a card event with its time and game.

#### Scenario: Learned card
- **WHEN** a card reaches its mastery streak
- **THEN** its status is `learned`, the learned time is stored and a `learned` event is logged

#### Scenario: Event history
- **WHEN** a card was created, repeated once and then played correctly three times
- **THEN** its event log lists `created`, `repeated` and three `correct` events in order

### Requirement: Dismissed mistakes
A card SHALL be markable as dismissed (false positive) and SHALL be restorable. A dismissed card MUST NOT be pushed to Anki, MUST NOT be created again for later games with the same mistake, and its games SHALL be counted as games without mistake in statistics. Dismissing MUST NOT delete the card, its games or any Anki note.

#### Scenario: Dismiss and restore
- **WHEN** a card linked to two games is dismissed and later restored
- **THEN** while dismissed both games count as without mistake, and after restoring they count as mistakes again

#### Scenario: Pending card dismissed
- **WHEN** a pending card is dismissed and Anki becomes reachable
- **THEN** the card is not added to Anki

### Requirement: Pending card state
A card that has not yet been added to Anki SHALL be stored as pending (no Anki note id). A card SHALL become synced once its Anki note id is stored.

#### Scenario: Card stored while Anki is closed
- **WHEN** a card is created and Anki is unreachable
- **THEN** the card is stored without an Anki note id and is reported as pending

### Requirement: Referential integrity on game deletion
Deleting a game SHALL keep every card. A card whose source game is deleted SHALL keep all its other data with an empty source game reference.

#### Scenario: Delete source game
- **WHEN** the source game of a card is deleted
- **THEN** the card still exists and its source game reference is empty

### Requirement: Cache and sync cursor storage
The system SHALL store at most one opening cache entry per normalised position, at most one engine evaluation per combination of normalised position, depth and searched moves, and at most one sync cursor per combination of source and username.

#### Scenario: Second cursor for same account
- **WHEN** a sync cursor for (`lichess`, `alice`) exists and another one for the same pair is inserted
- **THEN** the insert is rejected

### Requirement: Schema changes ship with migrations
Every change to the data model SHALL be accompanied by a migration, so that upgrading an empty database through all migrations yields exactly the current data model.

#### Scenario: Model changed without migration
- **WHEN** a column is added to the data model without a migration
- **THEN** the automated test suite fails

### Requirement: Schema documentation matches the data model
The database schema documentation SHALL describe every table and column of the data model.

#### Scenario: Undocumented column
- **WHEN** a column exists in the data model but is not described in the schema documentation
- **THEN** the automated test suite fails
