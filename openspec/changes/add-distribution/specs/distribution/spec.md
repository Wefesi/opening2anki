# Spec Delta

## Purpose

Makes opening2anki installable and runnable by other users on their own computers with a documented setup and a single start command.

## ADDED Requirements

### Requirement: Single-command start
After installation, one command SHALL start the backend and serve the dashboard under one local URL.

#### Scenario: Start the app
- **WHEN** the user runs `opening2anki serve` after installing and building the dashboard
- **THEN** opening `http://127.0.0.1:8000` in a browser shows the dashboard and the dashboard can reach the API

### Requirement: Double-click start
The repository SHALL provide a start file for Windows, macOS and Linux that starts the application and opens the dashboard in the default browser, without typing commands. Closing the start window SHALL stop the application.

#### Scenario: Start on Windows
- **WHEN** the user double-clicks `start-opening2anki.bat` after installation
- **THEN** a console window shows the server log and the default browser opens the dashboard

#### Scenario: Installation incomplete
- **WHEN** the user double-clicks the start file without uv installed
- **THEN** the window shows how to install uv and stays open until a key is pressed

### Requirement: Missing dashboard build
When the dashboard has not been built, the application SHALL still serve the API and SHALL show a page explaining how to build the dashboard instead of the dashboard.

#### Scenario: Not built
- **WHEN** the user runs `opening2anki serve` without having built the dashboard and opens the root URL
- **THEN** a page explains the build command and `/api/health` still answers ok

### Requirement: Supported platforms
The application SHALL install and run on Windows 10/11, macOS and Linux using uv, which provides a suitable Python (3.11 or newer) automatically, without requiring a manual Python installation, WSL, Docker or a database server.

#### Scenario: Fresh Windows machine
- **WHEN** a user without Python follows the README on Windows with Stockfish and Anki installed
- **THEN** the application starts and a first sync creates cards in Anki

### Requirement: Setup documentation
The README SHALL document prerequisites (uv, Node for building or the prebuilt release zip, Stockfish, Anki with AnkiConnect, optional Lichess API token), installation steps per operating system, every configuration key, the first-sync workflow, and troubleshooting for missing Stockfish, unreachable Anki and API rate limits.

#### Scenario: Configuration reference completeness
- **WHEN** a bootstrap or user setting exists in the application
- **THEN** it is described in the README configuration reference
