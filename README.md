# opening2anki

opening2anki imports your chess games from Lichess, Chess.com or PGN files, finds your first mistake in the opening and turns it into an Anki card. On the card you play the correct move on a board. Once you play it in 3 games in a row, the card is suspended.

- Moves are judged against the Lichess Masters database; where no master theory exists, Stockfish decides.
- At most one card per game, and only from the opening (the first 30 half-moves by default).
- Anki does all reviewing and scheduling. opening2anki only adds cards and suspends or unsuspends its own cards.
- Games are fetched when you start a sync; nothing runs in the background.

**Status:** in development. The tooling is in place; the features follow in the order listed in [CLAUDE.md](CLAUDE.md).

## Requirements

- [Node.js](https://nodejs.org/) 24 LTS
- [Stockfish](https://stockfishchess.org/), installed separately: either on your `PATH`, or set `STOCKFISH_PATH` in `backend/.env` to the full path of the executable
- [Anki](https://apps.ankiweb.net/) with the [AnkiConnect](https://ankiweb.net/shared/info/2055492159) add-on

opening2anki runs on your own computer against your own Anki. There is no hosted version.

## Development

```bash
npm ci                    # install exact versions from package-lock.json
npx biome check .         # lint and format check (npx biome check --write . to fix)
npm run typecheck         # TypeScript in all workspaces
npm test                  # Vitest in all workspaces
npm run test:coverage -w backend   # backend coverage, fails below 85 %
npm run licenses          # dependency licence check
```

Run all of them before you commit. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute.

## Directory structure

- `backend/`: Node.js backend (TypeScript): import, analysis, Anki cards, REST API, command line
- `frontend/`: React dashboard
- `board/`: shared chess board module for the cards and the dashboard (added later)
- `e2e/`: end-to-end tests (added later)
- `anki/`: Anki note type definition
- `scripts/`: repository scripts (licence check, diff coverage)
- `examples/`: sample PGN files
- `docs/`: [component overview](docs/project_overview.md), [database schema](docs/db_schema.md), [licensing](docs/licensing.md)
- `openspec/`: planned changes and specifications

## Third-party files

| File                              | Source                                                                                                       | Licence                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `backend/src/data/openings/*.tsv` | Opening names and ECO codes from [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) | CC0-1.0 (`backend/src/data/openings/COPYING.txt`) |

Dependencies installed through npm keep their own licence files; see [docs/licensing.md](docs/licensing.md) for the licence policy.

## License

opening2anki is open source under the [MIT License](LICENSE). You may use, change and share it for any purpose, including commercially, as long as you keep the copyright and licence notice.
