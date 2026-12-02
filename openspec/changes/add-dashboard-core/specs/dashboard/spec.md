# Spec Delta

## Purpose

Provides a local web interface to run syncs and imports, inspect analysed games and their opening mistakes, follow progress statistics and adjust settings.

## ADDED Requirements

### Requirement: Navigation and language
The dashboard SHALL provide the pages Overview, Games, Statistics and Settings reachable from a persistent navigation, and all texts SHALL be in English.

#### Scenario: Navigate to statistics
- **WHEN** the user clicks "Statistics" in the navigation
- **THEN** the Statistics page is shown and the navigation stays visible

### Requirement: Light and dark mode
The dashboard SHALL offer a light and a dark mode that the user can switch at any time from every page. The choice SHALL be remembered in the browser; without a stored choice the dashboard SHALL follow the operating system's colour preference. All pages, charts and boards SHALL be readable in both modes.

#### Scenario: Switch to dark mode
- **WHEN** the user switches to dark mode on the Overview page and reloads the browser
- **THEN** all pages are shown in dark mode

#### Scenario: No stored choice
- **WHEN** the dashboard is opened for the first time on a system set to dark mode
- **THEN** the dashboard is shown in dark mode

### Requirement: Visual style guide
All dashboard pages SHALL follow the project's visual style guide (`docs/design.md`): its typography, colour tokens and shapes, and none of the patterns it lists as forbidden.

#### Scenario: New component
- **WHEN** a new component is added to the dashboard
- **THEN** it uses only the colour tokens and fonts defined in the style guide

#### Scenario: Forbidden pattern
- **WHEN** a change introduces a gradient utility or a raw colour value in a component
- **THEN** the frontend CI style check fails

### Requirement: Setup checklist
The first-start setup SHALL begin with a checklist of the setup prerequisites (Stockfish, Anki running, AnkiConnect, Masters database access, Lichess token, platform usernames) showing for each whether it is fulfilled and, if not, what to do. The checklist SHALL be re-checkable without reloading and SHALL also be reachable later from the Settings page. Missing optional items SHALL NOT block the setup.

#### Scenario: AnkiConnect missing
- **WHEN** a new user opens the dashboard with Anki running but without the AnkiConnect add-on
- **THEN** the checklist marks AnkiConnect as missing with the add-on code and installation steps, and after installing and clicking "Check again" it is marked fulfilled

#### Scenario: Optional token missing
- **WHEN** no Lichess token is configured but the Masters database is reachable
- **THEN** the token item is shown as optional and the user can continue

### Requirement: First-start setup
As long as no first sync has happened, the dashboard SHALL show a setup step that asks for the Lichess and Chess.com usernames and how many of the most recent games to analyse (0, 20, 50 or a custom number, default 20), shows an estimated duration based on the number of games, explains that 0 starts with future games only, saves the choices and starts the first sync in the background.

#### Scenario: Analyse 20 games
- **WHEN** a new user enters a Lichess username, keeps 20 games and confirms
- **THEN** the settings are saved, the first sync starts, and the overview shows its progress

#### Scenario: Start from now
- **WHEN** a new user chooses 0 games and confirms
- **THEN** the first sync imports no game and later syncs only fetch games played afterwards

#### Scenario: Estimate shown
- **WHEN** the user selects 50 games before any analysis has run
- **THEN** the setup shows an estimated duration of about 13 minutes (50 x 15 s) and that the dashboard can be used meanwhile

### Requirement: Anki status indicator
Every page SHALL show whether Anki is reachable and how many cards are pending.

#### Scenario: Anki closed with pending cards
- **WHEN** Anki is closed and 2 cards are pending
- **THEN** the indicator shows Anki as not reachable and 2 pending cards

### Requirement: Sync from the overview
The Overview page SHALL offer a sync button. While a sync runs the button SHALL be disabled and the page SHALL show the current phase and the number of games analysed out of the total, updated at least every few seconds; when it finishes the page SHALL show the sync summary. A rejected start (sync already running) SHALL be shown as a message.

#### Scenario: Successful sync
- **WHEN** the user clicks "Sync now"
- **THEN** the button is disabled until the sync finishes, the progress counts up (e.g. "Analysing 12/20"), and the summary with new games and new cards is displayed

### Requirement: Pending cards push
The Overview page SHALL show the number of pending cards and offer a button to push them to Anki, showing the result or the reason for failure.

#### Scenario: Push with Anki closed
- **WHEN** the user clicks "Send to Anki" while Anki is closed
- **THEN** a message states that Anki is not reachable and the pending count is unchanged

### Requirement: Overview key figures
The Overview page SHALL show the number of learned cards, the number of analysed games per outcome, how often the user and the opponent left theory first, mistakes against master theory and against Stockfish, total cards, repeated mistakes and games with analysis errors.

#### Scenario: Fresh installation
- **WHEN** no game has been imported yet
- **THEN** the key figures show zero

### Requirement: Settings page
The Settings page SHALL allow editing all user settings, SHALL show validation errors next to the affected fields without saving, SHALL confirm a successful save, SHALL state that changes only affect future analyses, and SHALL show read-only whether a Lichess token is configured, whether Stockfish was found, and where the database is stored.

#### Scenario: Invalid threshold
- **WHEN** the user enters 0 as deviation threshold and saves
- **THEN** an error is shown at the threshold field and no setting is changed

### Requirement: Backend errors
When the backend is unreachable or returns an error, the dashboard SHALL show the error message instead of empty or stale data.

#### Scenario: Backend stopped
- **WHEN** the backend is stopped while the dashboard is open and the user reloads the Games page
- **THEN** a message states that the backend is not reachable
