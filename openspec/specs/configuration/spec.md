# configuration Specification

## Purpose

Defines how opening2anki obtains its configuration: machine-specific bootstrap settings and secrets from the environment, and user-tunable settings persisted in the database with defaults and validation.

## Requirements

### Requirement: Bootstrap settings from the environment
The system SHALL read bootstrap settings (database path, Stockfish path, engine threads and hash size, AnkiConnect URL, Lichess API token) from environment variables and an optional `.env` file, and SHALL fall back to documented defaults when a value is absent.

#### Scenario: No .env file present
- **WHEN** the application starts without a `.env` file and without related environment variables
- **THEN** the database is the file `opening2anki.db` in the user's application data folder (on Windows `%LOCALAPPDATA%\opening2anki\Data\`) and the AnkiConnect URL defaults to `http://localhost:8765`

#### Scenario: Value overridden in .env
- **WHEN** `.env` sets `ANKICONNECT_URL=http://127.0.0.1:9999`
- **THEN** the application uses `http://127.0.0.1:9999` for AnkiConnect

### Requirement: Default data location
Without an explicit database path the system SHALL store its database in the per-user application data folder of the operating system and SHALL create that folder if needed, independent of the directory the application was started from. The effective database location SHALL be available as read-only information.

#### Scenario: Started from different folders
- **WHEN** the application is started once from the repository folder and once via a start file from another working directory
- **THEN** both starts use the same database

#### Scenario: Explicit database path
- **WHEN** `DATABASE_PATH` is set to `D:/chess/o2a.db`
- **THEN** that file is used and reported as the database location

### Requirement: Secrets are never exposed
The Lichess API token SHALL only be read from the environment or `.env`. It MUST NOT be stored in the database, returned by any API response, shown in the UI, or written to logs.

#### Scenario: Token configured
- **WHEN** `LICHESS_API_TOKEN` is set and the settings are requested through the API
- **THEN** the response only states that a token is configured and does not contain the token value

### Requirement: User settings with defaults
The system SHALL persist user-tunable settings in the database with these defaults: mistake threshold 50 centipawns, inaccuracy threshold 30 centipawns, habit repeat count 2, mastery streak 3, quick-check depth 12, engine depth 18, verification depth 22, verification margin 15 centipawns, minimum master games 10, maximum opening ply 30, Anki deck name "opening2anki", analysed time controls rapid and classical, initial sync size 20 games, and no platform usernames.

#### Scenario: First start
- **WHEN** the application starts with an empty database
- **THEN** all user settings exist with their default values

#### Scenario: Seeding from environment
- **WHEN** the database has no user settings yet and the environment sets `LICHESS_USERNAME=alice`
- **THEN** the stored Lichess username is `alice`

#### Scenario: Database is authoritative after seeding
- **WHEN** a user setting already exists in the database and the environment provides a different value
- **THEN** the stored database value is kept

### Requirement: User settings validation
The system SHALL reject an update to user settings that contains an invalid value, SHALL report every invalid field by name, and SHALL leave all settings unchanged in that case. The valid ranges per setting are listed in the design document.

#### Scenario: Invalid depth
- **WHEN** an update sets engine depth to 0 and mistake threshold to 90
- **THEN** the update is rejected naming the engine depth field, and the mistake threshold remains unchanged

### Requirement: Cross-field setting rules
The inaccuracy threshold SHALL be below the mistake threshold, and the depths SHALL satisfy quick-check depth <= engine depth <= verification depth. The analysed time controls SHALL be a non-empty subset of ultrabullet, bullet, blitz, rapid and classical.

#### Scenario: Depth order violated
- **WHEN** an update sets the engine depth to 24 while the verification depth is 22
- **THEN** the update is rejected naming the engine depth field

#### Scenario: Inaccuracy threshold not below mistake threshold
- **WHEN** an update sets the inaccuracy threshold to 60 while the mistake threshold is 50
- **THEN** the update is rejected naming the inaccuracy threshold field

#### Scenario: Quick-check depth above engine depth
- **WHEN** an update sets the quick-check depth to 20 while the engine depth is 18 and the verification depth 22
- **THEN** the update is rejected naming the quick-check depth field

#### Scenario: Empty time control list
- **WHEN** an update sets the analysed time controls to an empty list
- **THEN** the update is rejected naming the time controls field

### Requirement: Settings changes apply to future analyses only
A change to user settings SHALL affect only games analysed after the change. Already analysed games, their outcomes and existing cards MUST NOT be changed.

#### Scenario: Threshold raised after analysis
- **WHEN** a game was analysed with outcome `bad_deviation` at mistake threshold 50 and the mistake threshold is then raised to 150
- **THEN** that game keeps its outcome and its card
