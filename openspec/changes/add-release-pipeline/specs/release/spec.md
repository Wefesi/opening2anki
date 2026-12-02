# Spec Delta

## Purpose

Publishes versioned releases of opening2anki automatically from the main branch, with a changelog and ready-to-use downloads, gated by the CI checks.

## ADDED Requirements

### Requirement: Versioned release
Releases SHALL be tagged with semantic versions, starting with `v0.1.0`, after an end-to-end check on a clean environment. The version SHALL be identical in the Python package, the frontend package and the tag.

#### Scenario: First release
- **WHEN** the end-to-end check passes and the first release pull request is merged
- **THEN** the tag `v0.1.0` exists on `main` and both packages report version 0.1.0

### Requirement: Automated release preparation on merge
Every merge to `main` SHALL run the full CI checks and, if they pass, SHALL create or update a release pull request that contains the next semantic version derived from the conventional commit messages since the last release and the corresponding changelog entries.

#### Scenario: Feature merged
- **WHEN** a commit `feat: add weekly chart` is merged to `main` after release 0.1.0
- **THEN** a release pull request proposes version 0.2.0 with the commit listed under features in the changelog

#### Scenario: Only maintenance commits
- **WHEN** only `chore:` and `docs:` commits were merged since the last release
- **THEN** no release pull request proposes a new version

#### Scenario: CI fails on main
- **WHEN** a merge to `main` breaks a test
- **THEN** the release pull request is not created or updated

### Requirement: Automated publication
Merging the release pull request SHALL create the version tag and a GitHub Release containing the changelog, the installable Python package with the built dashboard, and a zip archive of the prebuilt dashboard. Publication MUST only happen when all CI checks pass on that commit.

#### Scenario: Release pull request merged
- **WHEN** the release pull request for 0.2.0 is merged and all checks pass
- **THEN** tag `v0.2.0` and a GitHub Release with the wheel and the dashboard zip exist
