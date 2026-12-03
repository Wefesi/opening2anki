# Spec Delta

## ADDED Requirements

### Requirement: Frontend checks
The repository SHALL lint, style-check, type-check, unit-test and build the frontend on every push and every pull request targeting `main`, on Windows, on macOS and on Linux.

#### Scenario: Type error
- **WHEN** a pull request introduces a TypeScript type error in the frontend
- **THEN** the CI run for that pull request is reported as failed

### Requirement: Frontend coverage threshold
The frontend checks SHALL run the unit tests with coverage and SHALL fail when total coverage is below 70 % or, on pull requests, when less than 80 % of the changed frontend lines are covered.

#### Scenario: Untested component logic
- **WHEN** a pull request adds frontend logic that is only 50 % covered
- **THEN** the CI run for that pull request is reported as failed

### Requirement: End-to-end tests
The repository SHALL run browser end-to-end tests of the main user journeys against the real backend and dashboard, with external services replaced by local mocks, in Chromium and Firefox on every push and pull request targeting `main`.

#### Scenario: Broken journey
- **WHEN** a change breaks saving the settings in the dashboard
- **THEN** the end-to-end job fails in both browsers and its report is downloadable from the run

### Requirement: Visual regression checks
The end-to-end suite SHALL compare screenshots of the main pages in light and dark mode with committed reference images and SHALL fail on unreviewed differences.

#### Scenario: Unintended style change
- **WHEN** a change alters the colour of the navigation in dark mode without updating the reference images
- **THEN** the end-to-end job fails and shows the image difference

### Requirement: Accessibility checks
The end-to-end suite SHALL check the main pages in light and dark mode for accessibility violations (WCAG 2.1 AA rules) and SHALL fail on serious or critical violations.

#### Scenario: Insufficient contrast
- **WHEN** a change introduces text with insufficient contrast in dark mode
- **THEN** the end-to-end job fails naming the element
