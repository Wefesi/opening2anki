# Spec Delta

## ADDED Requirements

### Requirement: Serve command hosts the dashboard
`opening2anki serve` SHALL serve the built dashboard at the root URL in addition to the API, and SHALL route all non-API paths to the dashboard so that deep links work.

#### Scenario: Deep link
- **WHEN** the user opens `http://127.0.0.1:8000/games/5` directly
- **THEN** the dashboard loads and shows the detail of game 5
