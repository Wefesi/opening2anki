# Spec Delta

## ADDED Requirements

### Requirement: Frontend checks
The repository SHALL lint, style-check, type-check and build the frontend on every push and every pull request targeting `main`, on Windows and on Linux.

#### Scenario: Type error
- **WHEN** a pull request introduces a TypeScript type error in the frontend
- **THEN** the CI run for that pull request is reported as failed
