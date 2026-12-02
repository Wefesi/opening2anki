# Design

## Context

See proposal.md. CI (`ci.yml`) runs backend and frontend checks; the distribution change provides `npm run build` and `scripts/package-release.ts` for per-OS packages. Commit titles follow Conventional Commits (squash merges per change).

## Goals / Non-Goals

**Goals:**
- Releases without manual version bumps or changelog writing, with a human gate (merging the release PR).

**Non-Goals:**
- PyPI publication; releasing on every merge (would create releases for docs-only changes).

## Decisions

### release-please
Workflow `.github/workflows/release.yml`, triggered on `push` to `main` (i.e. every merge):
```
merge to main
   |
   v
[ci jobs: backend + frontend, Windows + Ubuntu]  (reused via workflow_call)
   |
   v  (only if green)
[release-please]
   |-- no release pending -> opens/updates "chore(main): release x.y.z" PR
   |                         (version bump + CHANGELOG.md)
   |
   '-- release PR was just merged -> creates tag vX.Y.Z + GitHub Release
                                       |
                                       v
                          [publish assets]
                          build + package per OS (windows, macos, ubuntu matrix): opening2anki-<version>-<os>-<arch>.zip
                          dashboard zip (frontend/dist)
                          upload to the GitHub Release
```
- Version bumps follow conventional commits: `fix:` -> patch, `feat:` -> minor, `feat!`/`BREAKING CHANGE` -> major (minor while < 1.0); `chore:`/`docs:` alone create no release.
- `release-please-config.json` (release type `node` for the root package, `extra-files` / `node-workspace` plugin for the `backend`, `frontend`, `board` and `e2e` package.json files) and `.release-please-manifest.json` keep all version numbers in sync. The first release is forced to `0.1.0` with `release-as`, removed afterwards.
- `ci.yml` gets a `workflow_call` trigger so the release workflow reuses the exact same checks instead of duplicating them.
- Permissions: `contents: write`, `pull-requests: write` with the default `GITHUB_TOKEN`; no extra secrets.
- Alternative semantic-release (release on every merge) rejected: no human gate, releases for every `fix:`. Alternative manual tagging rejected: error-prone version sync and changelog.

The CI jobs reused before tagging include the coverage thresholds and the end-to-end job (functional, visual and accessibility checks), so a release is never built from a commit that fails any of them.

## Risks / Trade-offs

- [Pull requests opened with `GITHUB_TOKEN` do not trigger other workflows, so the release PR shows no CI checks] -> The release workflow re-runs all CI jobs itself before tagging; the release PR only touches version files and the changelog.
- [Non-conventional commit messages are ignored in the changelog] -> Documented in README "Contributing"; squash-merge titles must follow the convention.
