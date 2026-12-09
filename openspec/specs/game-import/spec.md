# game-import Specification

## Purpose

Turns PGN input (manual files or games downloaded from chess platforms) into stored, de-duplicated games with the metadata the analysis needs, and decides which games are eligible for opening analysis.

## Requirements

### Requirement: Multi-game PGN parsing
The system SHALL import every game contained in a PGN text or file. A game that cannot be parsed SHALL be skipped and reported with a reason, and MUST NOT prevent the remaining games from being imported.

#### Scenario: File with three games, one malformed
- **WHEN** a PGN file containing two valid games and one malformed game is imported
- **THEN** two games are stored and the summary reports one skipped game with reason `parse_error`

### Requirement: PGN file encoding
The system SHALL read PGN files as UTF-8 and SHALL fall back to Windows-1252 when the file is not valid UTF-8.

#### Scenario: Windows-1252 file
- **WHEN** a PGN file encoded in Windows-1252 with a player name containing "ü" is imported
- **THEN** the game is stored and the player name contains "ü"

### Requirement: Game metadata extraction
For each game the system SHALL store the players, the opponent, the user's colour, the result, the time the game was played, the time-control category, the opening name and ECO code, a link to the game (when present) and the full PGN.

#### Scenario: Lichess PGN
- **WHEN** a Lichess PGN with headers `Site`, `White`, `Black`, `Result`, `UTCDate`, `UTCTime`, `TimeControl` and `Opening` is imported
- **THEN** the stored game contains the game link, both players, the result, the played timestamp and the time-control category

### Requirement: Uniform opening classification
The system SHALL determine the opening name and ECO code of every game from its moves, using the deepest position of the game within the opening window that is listed in the bundled Lichess opening catalogue, independent of the source platform and of any opening headers in the PGN. A game without any listed position SHALL get the name "Unknown opening".

#### Scenario: Same opening from two platforms
- **WHEN** the same Giuoco Piano move sequence is imported once from Lichess and once from Chess.com with different opening headers
- **THEN** both games get the same opening name and ECO code

#### Scenario: Transposition
- **WHEN** a game reaches a catalogued position by a different move order than the catalogue line
- **THEN** the game gets that position's opening name

### Requirement: User colour detection
The system SHALL determine the user's colour by comparing the `White` and `Black` headers case-insensitively with the configured platform usernames. An explicitly supplied colour SHALL take precedence. A game where the colour cannot be determined SHALL be skipped with reason `unknown_color`.

#### Scenario: Username matches Black
- **WHEN** the configured Lichess username is `Alice` and the game has `[Black "alice"]`
- **THEN** the user's colour is black

#### Scenario: No match and no explicit colour
- **WHEN** neither header matches a configured username and no colour is supplied
- **THEN** the game is skipped with reason `unknown_color`

### Requirement: Time-control categorisation
For platform games the system SHALL use the category reported by the platform. For manually imported games the system SHALL derive the category from the `TimeControl` header using base time plus 40 times the increment: under 30 s ultrabullet, under 180 s bullet, under 480 s blitz, under 1500 s rapid, otherwise classical; `-` is correspondence and a missing header is unknown.

#### Scenario: Manual 10+5 game
- **WHEN** a manually imported game has `[TimeControl "600+5"]`
- **THEN** its category is rapid

### Requirement: Game eligibility
The system SHALL only store games for analysis that are standard chess from the normal starting position, not correspondence/daily, and contain at least 5 moves by the user. Platform games SHALL additionally be rated and in one of the configured time-control categories. Every ineligible game SHALL be reported with the first failing reason.

#### Scenario: Chess960 game
- **WHEN** a game with `[Variant "Chess960"]` is imported
- **THEN** it is not stored and is reported with reason `variant`

#### Scenario: Unrated platform game
- **WHEN** a casual (unrated) Lichess rapid game is imported through the sync
- **THEN** it is not stored and is reported with reason `unrated`

#### Scenario: Blitz platform game with default settings
- **WHEN** a rated Lichess blitz game is imported through the sync and the configured time controls are rapid and classical
- **THEN** it is not stored and is reported with reason `time_control`

#### Scenario: Manual game without time control
- **WHEN** a manually imported standard game without `TimeControl` header and with 20 user moves is imported
- **THEN** it is stored

#### Scenario: Aborted game
- **WHEN** a game in which the user made only 3 moves is imported
- **THEN** it is not stored and is reported with reason `too_short`

### Requirement: Duplicate-free import
The system SHALL NOT store a game twice. Platform games are identified by platform and platform game id; manually imported games are identified by a fingerprint of their moves, players and date. Duplicates SHALL be counted in the import summary.

#### Scenario: Importing the same file twice
- **WHEN** the same PGN file with 5 eligible games is imported twice
- **THEN** 5 games exist and the second summary reports 5 duplicates

### Requirement: Import summary
Every import SHALL return a summary with the number of games found, stored, duplicates, and skipped games grouped by reason.

#### Scenario: Mixed file
- **WHEN** a file with 4 eligible games, 1 Chess960 game and 1 malformed game is imported for the first time
- **THEN** the summary reports 6 found, 4 stored, 0 duplicates, and skipped `variant: 1`, `parse_error: 1`
