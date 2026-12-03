# Spec Delta

## Purpose

Makes opening2anki installable and runnable by other users on their own computers with a documented setup and a single start command.

## ADDED Requirements

### Requirement: Single-command start
After installation, one command SHALL start the backend and serve the dashboard under one local URL.

#### Scenario: Start the app
- **WHEN** the user starts opening2anki from an unpacked release package
- **THEN** opening `http://127.0.0.1:8000` in a browser shows the dashboard and the dashboard can reach the API

### Requirement: Double-click start
The repository SHALL provide a start file for Windows, macOS and Linux that starts the application and opens the dashboard in the default browser, without typing commands. Closing the start window SHALL stop the application.

#### Scenario: Start on Windows
- **WHEN** the user double-clicks `start-opening2anki.bat` after installation
- **THEN** a console window shows the server log and the default browser opens the dashboard

#### Scenario: Installation incomplete
- **WHEN** the user double-clicks the start file without Node.js 24 or newer installed
- **THEN** the window shows how to install the Node.js LTS version and stays open until a key is pressed

### Requirement: Ready-to-run release packages
For each supported operating system there SHALL be a release package that contains the application, the built dashboard, all runtime dependencies for that system and the start file, so that users neither install packages nor build anything.

#### Scenario: Unpack and start
- **WHEN** a user unpacks the macOS release package and runs the start file
- **THEN** the application starts without running `npm install` or a build

### Requirement: Missing dashboard build
When the dashboard has not been built, the application SHALL still serve the API and SHALL show a page explaining how to build the dashboard instead of the dashboard.

#### Scenario: Not built
- **WHEN** a developer runs `opening2anki serve` from a clone without having built the dashboard and opens the root URL
- **THEN** a page explains the build command and `/api/health` still answers ok

### Requirement: Supported platforms
The application SHALL run on Windows 10/11, macOS and Linux with an installed Node.js LTS (24 or newer) and without requiring Python, a compiler, WSL, Docker or a database server.

#### Scenario: Fresh Windows machine
- **WHEN** a user with Node.js LTS, Stockfish and Anki installed downloads the Windows release package and follows the README
- **THEN** the application starts and a first sync creates cards in Anki

### Requirement: Setup documentation
The README SHALL document prerequisites (Node.js LTS, Stockfish, Anki with AnkiConnect, optional Lichess API token), installation steps per operating system, every configuration key, the first-sync workflow, and troubleshooting for missing Stockfish, unreachable Anki and API rate limits.

#### Scenario: Configuration reference completeness
- **WHEN** a bootstrap or user setting exists in the application
- **THEN** it is described in the README configuration reference
