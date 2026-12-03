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
The backend checks SHALL run on Windows, on macOS and on Linux with the supported Node.js LTS version (24, as declared by the project).

#### Scenario: Windows-only failure
- **WHEN** a test fails only on Windows
- **THEN** the CI run is reported as failed

#### Scenario: macOS-only failure
- **WHEN** a test fails only on macOS
- **THEN** the CI run is reported as failed

### Requirement: Engine-dependent tests
Tests that need a Stockfish binary SHALL run on at least one CI platform where Stockfish is installed, and SHALL be skipped (not failed) where it is not available.

#### Scenario: Stockfish missing on a runner
- **WHEN** the tests run on a platform without Stockfish
- **THEN** engine-dependent tests are reported as skipped and the run can still pass

### Requirement: Backend coverage threshold
The backend checks SHALL measure branch coverage and SHALL fail when the total coverage is below 85 %. The coverage summary SHALL be visible in the CI run and the full report SHALL be downloadable from it.

#### Scenario: Coverage drops below threshold
- **WHEN** a change removes tests so that total backend coverage falls to 84 %
- **THEN** the CI run is reported as failed and shows the coverage summary

### Requirement: Coverage of changed code
On pull requests the CI SHALL fail when less than 90 % of the changed backend lines are covered by tests.

#### Scenario: Untested new module
- **WHEN** a pull request adds a backend module with 40 % of its lines covered
- **THEN** the CI run for that pull request is reported as failed

### Requirement: Dependency licence check
The CI SHALL fail when a production or development dependency (direct or transitive) has a licence that is not on the project's licence allowlist.

#### Scenario: GPL dependency added
- **WHEN** a pull request adds a dependency licensed under GPL-3.0
- **THEN** the CI run for that pull request is reported as failed and names the package and its licence

#### Scenario: Allowed licences only
- **WHEN** all dependencies are licensed under allowlisted licences
- **THEN** the licence check passes
