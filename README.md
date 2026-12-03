# opening2anki

A personal spaced-repetition tool that analyzes the opening phase of your chess games to detect the first bad deviation from opening theory and automatically generates Anki flashcards via AnkiConnect.

## Directory Structure

- `backend/`: FastAPI backend, Stockfish analysis engine, opening book providers, and tests
- `frontend/`: Vite + React dashboard UI
- `anki/`: Anki note-type template definition
- `examples/`: Sample PGN files
- `docs/`: Architecture, database schema, and project documentation


## License

opening2anki is source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- You may use, change and share it, and reuse parts of it in your own projects, as long as it is not for a commercial purpose (personal use, study, hobby projects, non-profit organisations are fine).
- Commercial use, including running it as a paid or ad-funded service, is not covered by the license. For a commercial license, contact the copyright holder via GitHub ([@Wefesi](https://github.com/Wefesi)).
