# Spec Delta

## Purpose

Makes opening2anki installable and runnable by other users on their own computers with a documented setup and a single start command.

## ADDED Requirements

### Requirement: Single-command start
After installation, one command SHALL start the backend and serve the dashboard under one local URL.

#### Scenario: Start the app
- **WHEN** the user runs `opening2anki serve` after installing and building the dashboard
- **THEN** opening `http://127.0.0.1:8000` in a browser shows the dashboard and the dashboard can reach the API

### Requirement: Missing dashboard build
When the dashboard has not been built, the application SHALL still serve the API and SHALL show a page explaining how to build the dashboard instead of the dashboard.

#### Scenario: Not built
- **WHEN** the user runs `opening2anki serve` without having built the dashboard and opens the root URL
- **THEN** a page explains the build command and `/api/health` still answers ok

### Requirement: Supported platforms
The application SHALL install and run on Windows 10/11, macOS and Linux with Python 3.11 or newer, without requiring WSL, Docker or a database server.

#### Scenario: Fresh Windows machine
- **WHEN** a user follows the README on Windows with Python, Node, Stockfish and Anki installed
- **THEN** the application starts and a first sync creates cards in Anki

### Requirement: Setup documentation
The README SHALL document prerequisites (Python, Node for building, Stockfish, Anki with AnkiConnect, optional Lichess API token), installation steps per operating system, every configuration key, the first-sync workflow, and troubleshooting for missing Stockfish, unreachable Anki and API rate limits.

#### Scenario: Configuration reference completeness
- **WHEN** a bootstrap or user setting exists in the application
- **THEN** it is described in the README configuration reference

### Requirement: Versioned release
Releases SHALL be tagged with semantic versions, starting with `v0.1.0`, after an end-to-end check on a clean environment.

#### Scenario: First release
- **WHEN** the end-to-end check passes
- **THEN** the tag `v0.1.0` exists on `main`
