# Tasks

## 1. Release automation

- [ ] 1.1 Add a `workflow_call` trigger to `.github/workflows/ci.yml`; verify CI still runs on push and pull requests
- [ ] 1.2 Add `release-please-config.json` (type node, all workspace package.json files kept in sync, `release-as: 0.1.0`) and `.release-please-manifest.json`; verify the config with `npx release-please release-pr --dry-run`
- [ ] 1.3 Add `.github/workflows/release.yml`: on push to `main`, run the CI jobs, then release-please; when a release is created, build and package on Windows, macOS and Linux and upload the three zips to the release; verify a merge to `main` opens a release PR proposing 0.1.0
- [ ] 1.4 Document the conventional-commit rules and the release flow in `README.md` ("Contributing" / "Releases"); verify the examples match the release-please behaviour
- [ ] 1.5 Merge the first release PR after the smoke test of `add-distribution`; verify tag `v0.1.0` and a GitHub Release with the three OS packages exist, then remove `release-as` from the config
