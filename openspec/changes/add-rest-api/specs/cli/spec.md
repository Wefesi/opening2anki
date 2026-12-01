# Spec Delta

## ADDED Requirements

### Requirement: Serve command
`opening2anki serve [--port N]` SHALL start the local API on the loopback interface (default port 8000) and print the URL. It SHALL exit with 1 if the port is already in use.

#### Scenario: Default port
- **WHEN** `opening2anki serve` is run
- **THEN** the API answers `GET http://127.0.0.1:8000/api/health` with status ok

#### Scenario: Port in use
- **WHEN** another program already listens on port 8000 and `opening2anki serve` is run
- **THEN** an error naming the port is printed and the exit code is 1
