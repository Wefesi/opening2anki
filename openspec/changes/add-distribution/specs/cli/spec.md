# Spec Delta

## ADDED Requirements

### Requirement: Serve command hosts the dashboard
`opening2anki serve` SHALL serve the built dashboard at the root URL in addition to the API, and SHALL route all non-API paths to the dashboard so that deep links work.

#### Scenario: Deep link
- **WHEN** the user opens `http://127.0.0.1:8000/games/5` directly
- **THEN** the dashboard loads and shows the detail of game 5

### Requirement: Serve opens the browser
`opening2anki serve` SHALL open the dashboard in the default browser once the server is ready, unless `--no-browser` is given.

#### Scenario: Default start
- **WHEN** `opening2anki serve` is run
- **THEN** the default browser opens `http://127.0.0.1:8000` after the server answers its health check

#### Scenario: Browser disabled
- **WHEN** `opening2anki serve --no-browser` is run
- **THEN** no browser is opened

### Requirement: Already running instance
When the port is already used by a running opening2anki instance, `opening2anki serve` SHALL open the dashboard of that instance in the browser and exit with code 0 instead of failing. When the port is used by another program it SHALL fail with exit code 1.

#### Scenario: Second double-click
- **WHEN** the application is running and the start file is double-clicked again
- **THEN** the browser shows the dashboard and no second server is started
