# Tasks

## 1. Client

- [ ] 1.1 Implement `invoke()` with error mapping and `ping()`; verify mocked tests for success, AnkiConnect error and connection refused
- [ ] 1.2 Implement `ensure_deck`, `ensure_note_type` (create when missing, add missing fields via `modelFieldAdd`, nothing else); verify mocked tests: existing complete note type -> no modify actions, older note type -> only `modelFieldAdd` for the missing field
- [ ] 1.3 Implement `store_media` and `add_note` with tags and `allowDuplicate: false`, plus duplicate recovery via `findNotes`; verify mocked tests incl. the duplicate path
- [ ] 1.4 Implement `ensure_board_media` (hash compare via `retrieveMediaFile`, `storeMediaFile` when missing or different; read the bundle files from `anki/media/`, shipped with the release); verify mocked tests: missing -> stored, identical -> no call, different -> replaced

## 2. Push

- [ ] 2.1 Implement `push_pending` (per-card isolation, error recording, note id stored, push summary); verify a test with three pending cards where one fails, and that no modifying action other than `addNote`/`storeMediaFile` (own files only)/`createDeck`/`createModel`/`modelFieldAdd` is ever sent
- [ ] 2.2 Define the `CardTarget` interface and implement `AnkiTarget` on top of the client; verify the pipeline-facing tests use only the interface (fake target in tests)
- [ ] 2.3 Manual check against a real Anki: push two generated cards, close Anki, create a third (stays pending), reopen and push; verify no duplicates and correct display on Anki Desktop and AnkiDroid
