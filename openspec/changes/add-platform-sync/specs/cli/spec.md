# Spec Delta

## ADDED Requirements

### Requirement: Sync command
`opening2anki sync` SHALL run a sync for all configured platforms, including the processing run, and print the sync summary. It SHALL exit with 1 when no platform username is configured and with 2 when a platform or a game failed.

#### Scenario: Successful sync
- **WHEN** `opening2anki sync` runs with a configured Lichess username and the platform is reachable
- **THEN** the summary is printed and the exit code is 0

#### Scenario: No username configured
- **WHEN** `opening2anki sync` runs without any configured username
- **THEN** a message explains how to set a username and the exit code is 1
