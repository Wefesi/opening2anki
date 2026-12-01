# Project Roadmap: opening2anki

This roadmap outlines the phased development plan for building the `opening2anki` application. It follows an **inside-out** architecture: core opening analysis and engine evaluation logic are built and verified first, followed by Anki note generation, platform syncing, FastAPI REST endpoints, and finally the React dashboard.

**Granularity rule:** every step (`X.Y.Z`) is a small unit of work — roughly one function, one class, or one test file — that can be implemented, verified and committed on its own (ideally one commit per step). Each task (`X.Y`) ends with a **Done when** line describing how to verify it.

---

## 📊 High-Level Build Sequence & Milestone Tracker

- [ ] **Phase 1: Database Foundation & Configuration**
- [ ] **Phase 2: PGN Importer & Modular Opening Book Provider (Master DB Explorer + Optional Repertoire)**
- [ ] **Phase 3: Stockfish Engine Analyzer (Centipawn Loss & Best Move Computation)**
- [ ] **Phase 4: Opening Deviation Detector (First Bad Opening Deviation Detection)**
- [ ] **Phase 5: Card Generator & AnkiConnect Integration** *(Milestone: Working Core / Usable without UI)*
- [ ] **Phase 6: Platform Integration & Automated Sync Service (Lichess & Chess.com)**
- [ ] **Phase 7: FastAPI REST API & Backend Service Layer**
- [ ] **Phase 8: Frontend Dashboard (React + Vite + Tailwind + Recharts)**
- [ ] **Phase 9: Packaging, Distribution & Self-Hosted Release**

---

## 🛠️ Phase-by-Phase Implementation Guide

### Phase 1: Database Foundation & Configuration
**Objective:** Establish the local SQLite database schema, full SQLModel entities, and environment configuration.

- **Target Files:** `backend/app/db/models.py`, `backend/app/db/session.py`, `backend/app/db/schema.sql`, `backend/app/config.py`, `backend/.env.example`, `backend/tests/test_db.py`

#### 1.1 SQLModel Definitions (`models.py`)
- [ ] 1.1.1 `Game` model (ID, `external_id`, `source`, `played_at`, `my_color`, `result`, `time_control`, `pgn`, `processed`, timestamps).
- [ ] 1.1.2 `Game`: unique constraint on (`external_id`, `source`).
- [ ] 1.1.3 `OpeningCache` model (`fen` UNIQUE, `master_data_json`, timestamps).
- [ ] 1.1.4 `CardMapping` model (`card_hash` UNIQUE, FK to `games`, FEN/move/eval fields, `master_stats_json`).
- [ ] 1.1.5 `SyncState` model with unique constraint on (`source`, `username`).
- [ ] 1.1.6 `Repertoire` model (name, color, created_at) — optional feature.
- [ ] 1.1.7 `RepertoireEntry` model (FK to `Repertoire`, `fen`, `move_san`, optional parent link) — optional feature.
- [ ] 1.1.8 Sync `schema.sql` with the final models and update `docs/db_schema.md`.

**Done when:** `SQLModel.metadata.create_all` creates all tables without errors and `schema.sql` matches the models.

#### 1.2 Engine & Session Management (`session.py`)
- [ ] 1.2.1 Create the SQLAlchemy engine (basic version exists).
- [ ] 1.2.2 Read `DATABASE_URL` from settings instead of the hardcoded string.
- [ ] 1.2.3 Add an engine `connect` event listener enabling `PRAGMA foreign_keys = ON`.
- [ ] 1.2.4 Add the same listener for `PRAGMA journal_mode = WAL`.
- [ ] 1.2.5 Implement the `get_session()` generator (FastAPI dependency style).
- [ ] 1.2.6 Keep `init_db()` and make it idempotent.

**Done when:** a throwaway DB reports `foreign_keys=1` and `journal_mode=wal`, and `get_session()` yields a working session.

#### 1.3 Environment & Configuration (`config.py`, `.env.example`)
- [ ] 1.3.1 Add `pydantic-settings` dependency and a `Settings` class skeleton.
- [ ] 1.3.2 Settings group "storage": `DATABASE_URL`.
- [ ] 1.3.3 Settings group "engine": `STOCKFISH_PATH`, `ENGINE_DEPTH`.
- [ ] 1.3.4 Settings group "Anki": `ANKICONNECT_URL`, `ANKI_DECK_NAME`.
- [ ] 1.3.5 Settings group "analysis": `DEVIATION_THRESHOLD_CP` (default 80–100), `MIN_MASTER_GAMES` (default 10).
- [ ] 1.3.6 Settings group "platforms": `LICHESS_USERNAME`, `CHESSCOM_USERNAME`.
- [ ] 1.3.7 Cached `get_settings()` accessor loading `.env`.
- [ ] 1.3.8 Update `.env.example` with all keys and comments.

**Done when:** `get_settings()` returns defaults without a `.env` and overrides them with one.

#### 1.4 Database Tests (`tests/test_db.py`)
- [ ] 1.4.1 Fixture: in-memory / temp-file SQLite engine.
- [ ] 1.4.2 Test: insert and read back a `Game`.
- [ ] 1.4.3 Test: duplicate `(external_id, source)` raises `IntegrityError`.
- [ ] 1.4.4 Test: duplicate `card_hash` raises `IntegrityError`.
- [ ] 1.4.5 Test: deleting a `Game` sets `CardMapping.source_game_id` to NULL.

---

### Phase 2: PGN Importer & Modular Opening Book Provider
**Objective:** Ingest games and build a modular opening book provider querying master game databases (with local cache) and optional user repertoires.

- **Target Files:** `backend/app/importer/pgn_importer.py`, `backend/app/opening_book/{base,masters_explorer,repertoire_book}.py`, `backend/tests/test_pgn_importer.py`, `backend/tests/test_opening_book.py`

#### 2.1 PGN Importer (`pgn_importer.py`)
- [ ] 2.1.1 `parse_pgn_string(text) -> list[chess.pgn.Game]` (multi-game support).
- [ ] 2.1.2 `parse_pgn_file(path)` wrapping the string parser (UTF-8 + fallback encoding).
- [ ] 2.1.3 Skip/log games with parse errors instead of aborting the whole import.
- [ ] 2.1.4 `extract_metadata(game)` → dataclass (players, result, time control, date, site, game ID).
- [ ] 2.1.5 `determine_user_color(game, usernames)` (match White/Black header against configured usernames).
- [ ] 2.1.6 Map raw time control (`300+3`) to category (bullet/blitz/rapid/classical).
- [ ] 2.1.7 `to_game_row(game, source)` → `Game` model instance.
- [ ] 2.1.8 `save_games(session, rows)` with dedup on `(external_id, source)`.
- [ ] 2.1.9 Tests with fixture PGNs (single game, multi game, malformed game, unknown color).

**Done when:** importing the same PGN file twice creates no duplicate rows.

#### 2.2 Opening Book Interface (`opening_book/base.py`)
- [ ] 2.2.1 `BookMoveInfo` dataclass (`uci`, `san`, `total_games`, `white/draw/black` counts, `frequency`).
- [ ] 2.2.2 `OpeningBookProvider` ABC with `get_book_moves(fen) -> list[BookMoveInfo]`.
- [ ] 2.2.3 Concrete default `is_in_book(fen, move)` built on `get_book_moves`.
- [ ] 2.2.4 Test with a tiny in-memory dummy provider.

**Done when:** the dummy provider passes `is_in_book` / `get_book_moves` tests.

#### 2.3 Master DB Explorer Provider (`opening_book/masters_explorer.py`)
- [ ] 2.3.1 Minimal HTTP client: query `explorer.lichess.ovh/masters` for one FEN.
- [ ] 2.3.2 Parse the API response into `BookMoveInfo` objects.
- [ ] 2.3.3 Handle HTTP errors: timeouts, 429 (backoff + retry), 5xx.
- [ ] 2.3.4 Add a simple rate limiter (max requests per second).
- [ ] 2.3.5 Cache read: look up `OpeningCache` by normalized FEN before any request.
- [ ] 2.3.6 Cache write: store the API response in `OpeningCache` (upsert).
- [ ] 2.3.7 FEN normalization (strip halfmove/fullmove counters) for cache keys.
- [ ] 2.3.8 Filter candidate moves by `MIN_MASTER_GAMES`.
- [ ] 2.3.9 Wire everything into a `MastersExplorerProvider(OpeningBookProvider)`.
- [ ] 2.3.10 Tests with mocked HTTP (cache miss → request, cache hit → no request, error handling).

**Done when:** a second query for the same position makes zero HTTP calls.

#### 2.4 Optional Repertoire Provider (`opening_book/repertoire_book.py`)
- [ ] 2.4.1 Parse a repertoire PGN (with variations) into a move tree.
- [ ] 2.4.2 Persist the tree as `RepertoireEntry` rows (needs 1.1.6/1.1.7).
- [ ] 2.4.3 `RepertoireBookProvider.get_book_moves(fen)` from stored entries.
- [ ] 2.4.4 Handle transpositions (lookup by FEN instead of path).
- [ ] 2.4.5 Tests with `examples/sample_repertoire.pgn`.

**Done when:** the provider returns the expected moves for known repertoire positions.

#### 2.5 Provider Composition (optional)
- [ ] 2.5.1 `CompositeBookProvider` combining several providers (e.g. repertoire first, masters as fallback).
- [ ] 2.5.2 Provider selection via settings.

---

### Phase 3: Stockfish Engine Analyzer
**Objective:** Wrap local Stockfish binary to evaluate positions and compute centipawn loss of moves leaving opening theory.

- **Target Files:** `backend/app/analysis/engine_analyzer.py`, `backend/tests/test_engine_analyzer.py`

#### 3.1 Stockfish UCI Wrapper
- [ ] 3.1.1 Locate Stockfish: `STOCKFISH_PATH` setting, fallback to `PATH`, clear error if missing.
- [ ] 3.1.2 `EngineAnalyzer` class with `start()` / `stop()` using `chess.engine.SimpleEngine.popen_uci`.
- [ ] 3.1.3 Context manager support (`with EngineAnalyzer(...) as engine`).
- [ ] 3.1.4 Configure engine options (threads, hash) from settings.
- [ ] 3.1.5 `analyse(board, depth) -> PositionEval` (score from the side-to-move's view, best move, PV).
- [ ] 3.1.6 Convert mate scores to a capped centipawn value.
- [ ] 3.1.7 Multi-PV variant: `analyse_multipv(board, depth, n)`.
- [ ] 3.1.8 Handle engine crash/timeouts (restart once, then raise).

**Done when:** the start position is evaluated at roughly 0 cp and `e2e4`/`d2d4` appear among the top moves.

#### 3.2 Centipawn Loss Calculation
- [ ] 3.2.1 `evaluate_move(board, move)`: eval after the played move (negated to the mover's view).
- [ ] 3.2.2 `centipawn_loss(board, move)` = best eval − eval after move (never negative).
- [ ] 3.2.3 Reuse a precomputed best-move evaluation to avoid analysing the same FEN twice.
- [ ] 3.2.4 `MoveClassification` enum + `classify_loss(cp_loss, threshold)` (sound sideline vs bad deviation).
- [ ] 3.2.5 Result dataclass: `best_move`, `played_move`, `eval_before`, `eval_after`, `cp_loss`, `classification`.

#### 3.3 Engine Tests (`test_engine_analyzer.py`)
- [ ] 3.3.1 Skip marker when Stockfish isn't installed.
- [ ] 3.3.2 Test: known blunder position yields a large loss.
- [ ] 3.3.3 Test: best move yields ~0 loss.
- [ ] 3.3.4 Test: mate-score conversion (pure unit test, no engine needed).
- [ ] 3.3.5 Test: classification threshold boundary (exactly at threshold).

---

### Phase 4: Opening Deviation Detector
**Objective:** Orchestrate the opening book check and engine analysis to find the **first bad opening deviation** in a game (at most 1 card per game, ignoring midgame blunders).

- **Target Files:** `backend/app/analysis/deviation_detector.py`, `backend/tests/test_deviation_detector.py`

#### 4.1 Result Types
- [ ] 4.1.1 `DeviationResult` dataclass (FEN, played move, correct move, ply, cp loss, evals, master stats).
- [ ] 4.1.2 `OpeningOutcome` enum: `BAD_DEVIATION`, `SOUND_EXIT`, `STAYED_IN_BOOK`, `NO_USER_MOVES`.

#### 4.2 Opening Traversal
- [ ] 4.2.1 Walk the mainline from the start position, tracking the board.
- [ ] 4.2.2 Skip opponent moves (but still push them on the board).
- [ ] 4.2.3 For each user move: ask the provider whether the move is in book.
- [ ] 4.2.4 In book → continue to the next user move.
- [ ] 4.2.5 Stop after `MAX_OPENING_PLY` (config, e.g. 30) if the game never leaves book → `STAYED_IN_BOOK`.
- [ ] 4.2.6 Edge case: the position itself is out of book before the user's move (opponent left theory) → treat as end of opening, no card.

**Done when:** a fully theoretical game returns `STAYED_IN_BOOK` without calling the engine.

#### 4.3 Deviation Evaluation
- [ ] 4.3.1 On the first out-of-book user move: call the engine analyzer on the pre-move position.
- [ ] 4.3.2 Pick the correct move: top master move if available, otherwise the engine's best move.
- [ ] 4.3.3 Compute cp loss of the played move (using 3.2).
- [ ] 4.3.4 `cp_loss >= DEVIATION_THRESHOLD_CP` → build `DeviationResult`, outcome `BAD_DEVIATION`.
- [ ] 4.3.5 `cp_loss < threshold` → outcome `SOUND_EXIT`, no result.
- [ ] 4.3.6 Attach the master statistics snapshot to the result.

#### 4.4 Single Card Rule & Midgame Exclusion
- [ ] 4.4.1 Return immediately after the first out-of-book user move (no further plies analysed).
- [ ] 4.4.2 Public API: `detect_deviation(game, provider, engine, settings) -> DetectionResult` (0 or 1 deviation).

#### 4.5 Detector Tests
- [ ] 4.5.1 Fake provider + fake engine fixtures (deterministic, no network).
- [ ] 4.5.2 Test: bad deviation detected at the correct ply.
- [ ] 4.5.3 Test: sound sideline produces no card.
- [ ] 4.5.4 Test: user never leaves book.
- [ ] 4.5.5 Test: playing as Black (ply offset correct).
- [ ] 4.5.6 Test: later midgame blunder is ignored.

---

### Phase 5: Card Generator & AnkiConnect Integration (Milestone 1)
**Objective:** Format opening deviation flashcards and push them to local Anki.

- **Target Files:** `backend/app/cards/card_generator.py`, `backend/app/cards/ankiconnect_client.py`, `anki/note_type.json`, `backend/tests/test_cards.py`

#### 5.1 Board Visualization
- [ ] 5.1.1 Render an SVG board for a FEN with `chess.svg.board`.
- [ ] 5.1.2 Orient the board from the user's color.
- [ ] 5.1.3 Highlight the last opponent move (context).
- [ ] 5.1.4 Back-side variant: arrows for correct move (green) and played move (red).
- [ ] 5.1.5 Decide the embedding format (inline SVG vs PNG file via AnkiConnect `storeMediaFile`).

#### 5.2 Card Content & Hash
- [ ] 5.2.1 `compute_card_hash(fen, correct_move, card_type)` (SHA256).
- [ ] 5.2.2 Build front fields: board, side to move, game context (opening name/date/opponent).
- [ ] 5.2.3 Build back fields: correct move (SAN), played move, cp loss, eval before/after.
- [ ] 5.2.4 Format master statistics (top moves with percentages) as HTML.
- [ ] 5.2.5 `CardPayload` dataclass bundling fields + hash.
- [ ] 5.2.6 Unit tests for hash stability and field formatting.

#### 5.3 Anki Note Type (`anki/note_type.json`)
- [ ] 5.3.1 Define fields (Front board, Side to move, Correct move, Played move, Stats, Hash).
- [ ] 5.3.2 Define the card template (front/back HTML) and CSS.

#### 5.4 AnkiConnect Client (`ankiconnect_client.py`)
- [ ] 5.4.1 Low-level `invoke(action, **params)` helper with error handling.
- [ ] 5.4.2 `ping()` / version check → clear error when Anki isn't running.
- [ ] 5.4.3 `ensure_deck(name)`.
- [ ] 5.4.4 `ensure_note_type()` (create from `note_type.json` if missing).
- [ ] 5.4.5 `store_media(filename, data)` if PNG route is chosen.
- [ ] 5.4.6 `add_note(payload)` returning the Anki note ID.
- [ ] 5.4.7 Duplicate check via `card_hash` (local DB first, Anki `findNotes` as fallback).
- [ ] 5.4.8 Tests with mocked `requests` responses.

#### 5.5 Persistence & Pipeline Glue
- [ ] 5.5.1 Save a `CardMapping` row after a successful add.
- [ ] 5.5.2 Mark the `Game` as `processed` (with `processed_at`).
- [ ] 5.5.3 `process_game(game_id)` — importer → detector → card generator → Anki, in one function.
- [ ] 5.5.4 Minimal CLI entry point: `python -m app.cli import-pgn <file>`.
- [ ] 5.5.5 Manual smoke test with a real PGN, real Anki and real Stockfish.

**Done when:** a PGN file passed to the CLI produces a card in Anki; running it again creates no duplicate.

---

### Phase 6: Platform Integration & Automated Sync Service
**Objective:** Automatically fetch recent games from Lichess and Chess.com, updating sync cursors.

- **Target Files:** `backend/app/sync/lichess_client.py`, `backend/app/sync/chesscom_client.py`, `backend/app/sync/sync_service.py`, `backend/tests/test_sync.py`

#### 6.1 Lichess API Client
- [ ] 6.1.1 Request `/api/games/user/{username}` with PGN output.
- [ ] 6.1.2 Stream the response and split it into single games.
- [ ] 6.1.3 `since` parameter from `SyncState`.
- [ ] 6.1.4 Filter by perf type (exclude ultra-bullet/bullet if configured).
- [ ] 6.1.5 Filter rated/casual and variant (standard only).
- [ ] 6.1.6 Optional API token support (rate limit).
- [ ] 6.1.7 Tests with a mocked stream.

#### 6.2 Chess.com API Client
- [ ] 6.2.1 Fetch the archive list (`/pub/player/{user}/games/archives`).
- [ ] 6.2.2 Fetch one monthly archive and extract PGNs.
- [ ] 6.2.3 Only fetch months newer than the last sync.
- [ ] 6.2.4 Filter by timestamp and variant.
- [ ] 6.2.5 Set a proper `User-Agent` header and handle 429.
- [ ] 6.2.6 Tests with mocked JSON.

#### 6.3 Sync Service
- [ ] 6.3.1 `sync_platform(source, username)`: read cursor → fetch → import (with dedup).
- [ ] 6.3.2 Analyse all new, unprocessed games via `process_game` (continue on single-game errors).
- [ ] 6.3.3 Advance `SyncState` only after a successful run.
- [ ] 6.3.4 Return a run summary (fetched / new / cards created / errors).
- [ ] 6.3.5 Concurrency guard so only one sync runs at a time.

#### 6.4 Scheduler
- [ ] 6.4.1 Set up `APScheduler` with a configurable interval.
- [ ] 6.4.2 Start/stop hooks for the app lifecycle.
- [ ] 6.4.3 Tests for sync logic with fake clients (no scheduler needed).

---

### Phase 7: FastAPI REST API & Service Layer
**Objective:** Expose the backend functionality via RESTful endpoints for frontend consumption.

- **Target Files:** `backend/app/api/routes_games.py`, `routes_repertoire.py`, `routes_sync.py`, `routes_stats.py`, `backend/app/main.py`

#### 7.1 App Skeleton
- [ ] 7.1.1 Minimal FastAPI app in `main.py` with `GET /api/health`.
- [ ] 7.1.2 DB session dependency.
- [ ] 7.1.3 CORS middleware for the Vite dev server.
- [ ] 7.1.4 Global exception handlers (consistent JSON errors).

#### 7.2 Games Endpoints
- [ ] 7.2.1 Pydantic response schemas for games and cards.
- [ ] 7.2.2 `GET /api/games` with pagination.
- [ ] 7.2.3 `GET /api/games/{id}` (detail incl. deviation info).
- [ ] 7.2.4 `POST /api/games/import-pgn` (file upload).

#### 7.3 Sync Endpoints
- [ ] 7.3.1 `POST /api/sync/trigger` (runs in the background, returns immediately).
- [ ] 7.3.2 `GET /api/sync/status` (last run summary, in-memory only).

#### 7.4 Repertoire Endpoints
- [ ] 7.4.1 `POST /api/repertoires/upload`.
- [ ] 7.4.2 `GET /api/repertoires`.
- [ ] 7.4.3 `GET /api/repertoires/{id}/tree`.
- [ ] 7.4.4 `DELETE /api/repertoires/{id}` (cascade).

#### 7.5 Stats & Anki Endpoints
- [ ] 7.5.1 `stats/aggregator.py`: overview counts (games, cards, sound exits).
- [ ] 7.5.2 Aggregator: deviations grouped by opening.
- [ ] 7.5.3 Aggregator: weekly deviation rate.
- [ ] 7.5.4 `GET /api/stats/overview`.
- [ ] 7.5.5 `GET /api/anki/status` (reachability + due counts).

#### 7.6 Settings Endpoints
- [ ] 7.6.1 `GET /api/settings`.
- [ ] 7.6.2 `PUT /api/settings` (writes back to `.env` or a settings table — decide first).

#### 7.7 Lifecycle & Tests
- [ ] 7.7.1 Start/stop DB and scheduler in the lifespan handler.
- [ ] 7.7.2 API tests with `TestClient` (one smoke test per router).

---

### Phase 8: Frontend Dashboard (React + Vite + Tailwind + Recharts)
**Objective:** Provide a clean, responsive graphical UI for repertoire inspection, game history, sync controls, and performance metrics.

- **Target Files:** `frontend/src/pages/*`, `frontend/src/components/*`, `frontend/src/api/client.ts`

#### 8.1 Project Setup
- [ ] 8.1.1 Vite + React + TypeScript scaffold, dependencies installed.
- [ ] 8.1.2 Tailwind CSS configured.
- [ ] 8.1.3 Router and the five page stubs.
- [ ] 8.1.4 Layout with sidebar navigation.
- [ ] 8.1.5 Typed API client (`client.ts`) with base URL + error handling.
- [ ] 8.1.6 Anki status indicator in the layout.
- [ ] 8.1.7 Sync trigger button with loading state.

#### 8.2 Games List
- [ ] 8.2.1 Fetch and render a paginated table.
- [ ] 8.2.2 Result and deviation badges.
- [ ] 8.2.3 Filters (color, time control, with/without card).

#### 8.3 Game Detail
- [ ] 8.3.1 `ChessboardPreview` component (static FEN).
- [ ] 8.3.2 Detail modal with the move list.
- [ ] 8.3.3 Highlight the deviation ply and show correct vs played move.

#### 8.4 Stats Dashboard
- [ ] 8.4.1 Overview tiles (games, cards, sound exits).
- [ ] 8.4.2 Recharts: deviations by opening.
- [ ] 8.4.3 Recharts: weekly deviation rate.
- [ ] 8.4.4 Last sync run summary.

#### 8.5 Repertoire Browser (optional feature)
- [ ] 8.5.1 PGN upload dropzone with color selector.
- [ ] 8.5.2 `RepertoireTree` component (collapsible).
- [ ] 8.5.3 Link tree selection to `ChessboardPreview`.

#### 8.6 Settings Page
- [ ] 8.6.1 Form for platform usernames.
- [ ] 8.6.2 Form for engine depth, deviation threshold, deck name.
- [ ] 8.6.3 Save + validation feedback.

---

### Phase 9: Packaging, Documentation & Open-Source Distribution
**Objective:** Finalize self-hosted installation instructions and zero-config local setup.

- **Target Files:** `README.md`, `pyproject.toml`, `docs/`

#### 9.1 Packaging
- [ ] 9.1.1 Complete `pyproject.toml` dependencies and entry points.
- [ ] 9.1.2 Verify `pip install -e .` in a fresh virtualenv.
- [ ] 9.1.3 `npm run build` verified.
- [ ] 9.1.4 Optional: FastAPI serves the built frontend as static files.
- [ ] 9.1.5 Single start command / script for backend + frontend.

#### 9.2 Documentation
- [ ] 9.2.1 README: project pitch and feature list.
- [ ] 9.2.2 Setup guide: Python and Stockfish.
- [ ] 9.2.3 Setup guide: AnkiConnect installation and config.
- [ ] 9.2.4 Configuration reference (all `.env` keys).
- [ ] 9.2.5 Example workflow: first sync → cards in Anki.
- [ ] 9.2.6 Example workflow: custom repertoire (White & Black).
- [ ] 9.2.7 Troubleshooting section.

#### 9.3 Release
- [ ] 9.3.1 End-to-end smoke test on a clean machine/environment.
- [ ] 9.3.2 Tag `v0.1.0`.
