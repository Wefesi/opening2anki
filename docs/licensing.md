# Licensing

## The project

opening2anki is open source under the [MIT License](../LICENSE) (SPDX `MIT`). Anyone may use, change and share it for any purpose, including commercially, as long as the copyright and licence notice is kept.

Contributions are accepted under the MIT License, see [CONTRIBUTING.md](../CONTRIBUTING.md#licence-of-contributions).

## Dependency policy

Every dependency, bundled data file, font and script must allow commercial use. This keeps the project usable under the MIT License by everyone, including for a hosted or ad-funded version; a copyleft dependency would force its licence on the whole project.

| Status                                        | Licences                                                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Allowed                                       | CC0-1.0, Unlicense, 0BSD, MIT, MIT-0, ISC, BSD-2-Clause, BSD-3-Clause, PSF-2.0, Apache-2.0, BlueOak-1.0.0 |
| Allowed for data, with attribution            | CC-BY-4.0                                                                                                 |
| Allowed for fonts                             | OFL-1.1                                                                                                   |
| Only transitive or as a test tool, unmodified | MPL-2.0                                                                                                   |
| Not allowed                                   | GPL, AGPL, LGPL, SSPL, proprietary, unknown                                                               |

- The rule covers production and development dependencies, direct and transitive, in every workspace.
- An SPDX `OR` expression passes if one side is allowed; `AND` needs every part allowed.
- When two packages do the same job, use the one with the more permissive licence.
- **Exception:** external programs that you install separately and that run as separate processes, such as Stockfish (GPL-3.0), Anki (AGPL-3.0) and the AnkiConnect add-on. opening2anki does not ship them or link against them.
- Every bundled third-party file (data, fonts, scripts) keeps its licence file and is listed in the README.

## Automated check

```bash
npm run licenses
```

`scripts/check-licenses.ts` runs license-checker-rseidelsohn over the installed packages of all workspaces and compares each licence with the allowlist above. It fails with the package name, version and licence of every package that is not allowed. The project's own packages (`opening2anki*`) are skipped. CI runs the check on every push and pull request.

To check a saved license-checker JSON file instead, pass `--input <file>`.

## Overrides

A package whose reported licence is missing, wrong or outside the allowlist, but which is still acceptable, needs an entry in `scripts/license-overrides.json`:

```json
{
  "packages": {
    "some-package": {
      "license": "CC-BY-3.0",
      "reason": "Why it is acceptable: what it is, how it is used, why the licence allows commercial use."
    }
  },
  "mplTestTools": []
}
```

- `license` must match the licence the checker reports. If a new version changes its licence, the override stops applying and the check fails again.
- `reason` is required. It replaces a comment, since JSON has none.
- `mplTestTools` lists directly declared test tools allowed to use MPL-2.0.

To request an override, add the entry in the pull request that adds the dependency and explain it in the pull request description. Overrides are reviewed like code; a GPL, AGPL, LGPL or SSPL package is never overridden.
