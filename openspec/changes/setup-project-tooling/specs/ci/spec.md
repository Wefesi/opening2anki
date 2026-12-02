# Spec Delta

## Purpose

Defines the automated checks that run on every change to the repository so that regressions are caught before they reach the main branch.

## ADDED Requirements

### Requirement: Backend checks on every push and pull request
The repository SHALL run automated lint, format and test checks for the backend on every push and every pull request targeting `main`.

#### Scenario: Failing test
- **WHEN** a commit is pushed that makes a backend test fail
- **THEN** the CI run for that commit is reported as failed

#### Scenario: Lint violation
- **WHEN** a pull request introduces a lint or formatting violation
- **THEN** the CI run for that pull request is reported as failed

### Requirement: Cross-platform test execution
The backend checks SHALL run on Windows and on Linux with every supported Python version (3.11 and newer as declared by the package).

#### Scenario: Windows-only failure
- **WHEN** a test fails only on Windows
- **THEN** the CI run is reported as failed

### Requirement: Engine-dependent tests
Tests that need a Stockfish binary SHALL run on at least one CI platform where Stockfish is installed, and SHALL be skipped (not failed) where it is not available.

#### Scenario: Stockfish missing on a runner
- **WHEN** the tests run on a platform without Stockfish
- **THEN** engine-dependent tests are reported as skipped and the run can still pass
