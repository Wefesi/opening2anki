# Spec Delta

## Purpose

Fetches the user's new games from Lichess and Chess.com on request and feeds them into import and analysis, so new opening mistakes become cards without manual PGN handling.

## ADDED Requirements

### Requirement: Configured platforms only
A sync SHALL fetch games from each platform for which a username is configured and SHALL skip platforms without a username.

#### Scenario: Only Lichess configured
- **WHEN** a sync starts with a Lichess username and no Chess.com username
- **THEN** only Lichess is contacted and the summary marks Chess.com as not configured

### Requirement: First sync limit
When no sync cursor exists for a platform account, the sync SHALL import only the most recent games up to the configured initial sync size (default 20) that pass the eligibility rules, or all eligible games if fewer exist.

#### Scenario: Active player first sync
- **WHEN** an account with 300 rated rapid games is synced for the first time with the default settings
- **THEN** exactly the 20 most recent eligible games are stored

#### Scenario: Start from now
- **WHEN** the initial sync size is 0 and an account is synced for the first time
- **THEN** no game is imported, and the next sync fetches only games played after this first sync

### Requirement: Incremental sync
When a sync cursor exists, the sync SHALL fetch all games played after the cursor and SHALL NOT fetch older games again.

#### Scenario: Three new games
- **WHEN** three eligible games were played since the last sync
- **THEN** exactly those three games are stored

### Requirement: Platform filters
The sync SHALL only import rated standard chess games in the configured time-control categories, using the category reported by the platform. Chess.com daily games and all variants SHALL be excluded.

#### Scenario: Chess.com daily game
- **WHEN** the Chess.com archive contains a daily game and a rated rapid game
- **THEN** only the rapid game is stored

### Requirement: Lichess authentication
When a Lichess API token is configured the sync SHALL send it with Lichess requests.

#### Scenario: Token configured
- **WHEN** `LICHESS_API_TOKEN` is set and a sync runs
- **THEN** the Lichess game export request carries the token as bearer authorization

### Requirement: Polite API usage
Requests to Chess.com SHALL carry a User-Agent identifying opening2anki without personal data. On HTTP 429 from either platform the sync SHALL wait and retry a bounded number of times.

#### Scenario: Rate limited by Chess.com
- **WHEN** Chess.com answers an archive request with 429 once
- **THEN** the sync waits, retries, and continues

### Requirement: Cursor safety
The cursor of a platform account SHALL advance only after that platform's games were fetched and imported successfully. A failure on one platform MUST NOT prevent the other platform from syncing.

#### Scenario: Chess.com unavailable
- **WHEN** Lichess succeeds and Chess.com fails during a sync
- **THEN** the Lichess cursor advances, the Chess.com cursor stays unchanged, and the summary reports the Chess.com error

### Requirement: Username change
A sync cursor SHALL belong to one platform and username. After the username changes, the next sync for that platform SHALL behave as a first sync.

#### Scenario: New username
- **WHEN** the Lichess username changes from `alice` to `bob`
- **THEN** the next sync imports the most recent eligible games of `bob` up to the initial sync size

### Requirement: Analysis after sync
After fetching, a sync SHALL run a processing run (including pushing pending cards) and SHALL return a summary with, per platform, the games fetched, stored, duplicates, skipped by reason and errors, plus the processing run summary.

#### Scenario: Sync summary
- **WHEN** a sync stores 2 Lichess games that produce 1 new card
- **THEN** the summary shows 2 stored Lichess games and 1 new card

### Requirement: Manual trigger only
Syncs SHALL only start on explicit user request; the system MUST NOT sync in the background on a schedule. Only one sync or processing run SHALL be active at a time.

#### Scenario: Application idle
- **WHEN** the application runs for 24 hours without a sync request
- **THEN** no platform request is made
