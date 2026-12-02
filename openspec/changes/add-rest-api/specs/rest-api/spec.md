# Spec Delta

## Purpose

Exposes opening2anki's data and actions over a local HTTP JSON API that the dashboard (and scripts) can use.

## ADDED Requirements

### Requirement: Local-only access
The API SHALL listen on the loopback interface only and SHALL allow cross-origin browser requests only from the local frontend development server.

#### Scenario: Default start
- **WHEN** the API is started with default options
- **THEN** it is reachable at `http://127.0.0.1:8000` and not on other network interfaces

### Requirement: Consistent error format
Every error response SHALL be JSON containing an error code, a human-readable message and optional details. Validation errors SHALL use status 422 and list the invalid fields.

#### Scenario: Unknown game
- **WHEN** `GET /api/games/999999` is requested for a non-existing game
- **THEN** the response has status 404 and error code `not_found`

### Requirement: Game list
`GET /api/games` SHALL return games newest first with pagination (page size at most 100) and SHALL support filtering by colour, time-control category, outcome, who left theory first, reference source of the mistake and whether a card is linked.

#### Scenario: Filter by outcome
- **WHEN** `GET /api/games?outcome=bad_deviation&page_size=10` is requested
- **THEN** at most 10 games are returned, all with outcome `bad_deviation`, together with the total count

### Requirement: Game detail
`GET /api/games/{id}` SHALL return the game metadata, the move list, the outcome, the theory exit, the card event details when present (including trigger and reference source), the recorded inaccuracies, and the linked card with its status, Anki state, mastery streak and the number of games sharing it.

#### Scenario: Repeated mistake detail
- **WHEN** the detail of a game linked to a card shared by 3 games is requested
- **THEN** the response contains the deviation and a repeat count of 3

### Requirement: PGN upload
`POST /api/games/import-pgn` SHALL accept a PGN file and an optional colour, import and analyse the games, and return the import and processing summaries.

#### Scenario: Upload with colour
- **WHEN** a PGN file with 2 eligible games is uploaded with colour white
- **THEN** the response contains an import summary with 2 stored games and a processing summary

### Requirement: Sync trigger and status
`POST /api/sync` SHALL start a sync in the background and respond immediately with status 202. While a sync or processing run is active, further start requests SHALL be rejected with status 409. `GET /api/sync/status` SHALL report whether a sync is running, its progress (phase, games analysed out of total) while running, and the summary of the last sync since the server started.

#### Scenario: Double click
- **WHEN** `POST /api/sync` is sent twice in quick succession
- **THEN** the first returns 202 and the second returns 409 with error code `run_in_progress`

#### Scenario: Progress while running
- **WHEN** `GET /api/sync/status` is requested while 7 of 20 games are analysed
- **THEN** the response reports running, phase analysing and 7 of 20 games

### Requirement: Anki status and push
`GET /api/anki/status` SHALL report whether Anki is reachable, the number of pending cards and, when reachable, the number of due cards in the configured deck. `POST /api/anki/push-pending` SHALL push pending cards and return the push summary, or status 503 when Anki is not reachable.

#### Scenario: Anki closed
- **WHEN** `GET /api/anki/status` is requested while Anki is closed and 2 cards are pending
- **THEN** the response reports not reachable and 2 pending cards

### Requirement: Statistics
The API SHALL provide an overview (games per outcome, card events by trigger, cards per status, theory exits by user and by opponent, mistakes by reference source, cards, pending cards, repeated mistakes, games with errors), statistics per opening (games, mistakes and mistake rate, for openings with a minimum number of games), a weekly series (games analysed, bad deviations, deviation rate per ISO week in the local time zone of the computer) and the most repeated mistakes.

#### Scenario: Week boundary in local time
- **WHEN** a game was played on Sunday at 23:30 local time, which is Monday in UTC
- **THEN** it is counted in the week of that Sunday

#### Scenario: Weekly series
- **WHEN** 4 games were analysed in one week, 1 of them a bad deviation
- **THEN** the weekly statistics for that week show 4 games, 1 bad deviation and a rate of 0.25

### Requirement: Card list
`GET /api/cards` SHALL list cards filtered by status and trigger, each with its correct move, trigger, status, mastery streak, relapse count, number of linked games and creation and learned dates.

#### Scenario: Cards in progress
- **WHEN** `GET /api/cards?status=active` is requested and one active card has a streak of 2 of 3
- **THEN** that card is listed with streak 2 and the required streak 3

### Requirement: Mastery statistics
`GET /api/stats/mastery` SHALL return the number of cards per status, a weekly series of cards learned (cumulative), the average days and games from creation to learned, the number of relapses, and the numbers of inaccuracies recorded and habits detected.

#### Scenario: Learned from cards
- **WHEN** 12 cards exist of which 4 were learned and 1 relapsed once
- **THEN** the response reports 4 learned cards and 1 relapse

### Requirement: Mistake rate per opening
`GET /api/stats/by-opening` SHALL return per normalised opening the number of games, mistakes and the mistake rate, SHALL omit openings with fewer games than a minimum (default 3), and SHALL sort by mistake rate, highest first.

#### Scenario: Rate per opening
- **WHEN** 10 Sicilian games contain 4 mistakes and 2 French games contain 1 mistake
- **THEN** the response lists the Sicilian with rate 0.4 and omits the French

### Requirement: Dismiss and restore mistakes
`POST /api/cards/{id}/dismiss` SHALL mark a card as dismissed and report whether a note for it already exists in Anki; `POST /api/cards/{id}/restore` SHALL undo it. Dismissed cards SHALL be counted as no mistake in all statistics.

#### Scenario: Dismiss a card already in Anki
- **WHEN** a card whose note exists in Anki is dismissed
- **THEN** the response confirms the dismissal and states that the note must be deleted or suspended in Anki manually

### Requirement: Setup checks
`GET /api/setup/checks` SHALL report for each setup prerequisite (Stockfish, Anki running, AnkiConnect, Masters database access, Lichess token, platform usernames) whether it is fulfilled, a short detail and an instruction how to fix it.

#### Scenario: Anki not running
- **WHEN** the checks are requested while Stockfish is installed and Anki is closed
- **THEN** the Stockfish check is fulfilled with its version and the Anki check is not fulfilled with an instruction to start Anki

### Requirement: First-run information
`GET /api/settings` SHALL report that the first sync has not happened yet as long as no platform account has been synced, and SHALL estimate the analysis time per game from previous analyses or a default of 15 seconds.

#### Scenario: Fresh installation
- **WHEN** the settings are requested on a new installation
- **THEN** the response states that the first sync has not happened and an estimated 15 seconds per game

### Requirement: Settings endpoints
`GET /api/settings` SHALL return all user settings and read-only status information (whether a Lichess token is configured, whether Stockfish was found, the database location, whether a first sync has happened, and the estimated analysis time per game). `PUT /api/settings` SHALL update user settings following the configuration validation rules and return the stored settings.

#### Scenario: Invalid update
- **WHEN** `PUT /api/settings` sets the engine depth to 99
- **THEN** the response has status 422, names the engine depth field, and no setting changes
