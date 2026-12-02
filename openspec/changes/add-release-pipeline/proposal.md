# Proposal

## Why

Other users should get versioned downloads with a changelog, and releasing must not depend on manual version bumps. Merges to `main` already carry conventional-commit titles, which is all a release bot needs.

Order: change 16 of 16. Depends on `add-distribution` (wheel with dashboard, smoke test).

## What Changes

- Every merge to `main` runs the full CI and then updates an automated release pull request (version bump + changelog from conventional commits).
- Merging that pull request tags the version and publishes a GitHub Release with the Python wheel (incl. dashboard) and a prebuilt dashboard zip, only if all CI checks pass.
- Versions kept in sync across `pyproject.toml` and `frontend/package.json`; first release `v0.1.0`.
- README sections "Contributing" (commit rules) and "Releases".

## Capabilities

### New Capabilities
- `release`: Automated, CI-gated versioned releases with changelog and downloads.

### Modified Capabilities
<!-- none -->

## Impact

- CI/CD: `.github/workflows/ci.yml` (`workflow_call`), new `.github/workflows/release.yml`, `release-please-config.json`, `.release-please-manifest.json`, `CHANGELOG.md` (generated).
- Release: Git tag `v0.1.0` and later tags created automatically.
