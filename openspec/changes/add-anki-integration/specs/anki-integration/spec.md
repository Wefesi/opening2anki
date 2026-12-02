# Spec Delta

## Purpose

Delivers generated cards into the user's local Anki collection through AnkiConnect without ever interfering with Anki's own scheduling or the user's edits.

## ADDED Requirements

### Requirement: Reachability check
The system SHALL detect whether AnkiConnect is reachable at the configured URL and SHALL report a clear message when it is not.

#### Scenario: Anki closed
- **WHEN** Anki is not running and a push is attempted
- **THEN** the system reports that Anki is not reachable and no card is lost

### Requirement: Deck and note type setup
Before adding cards the system SHALL create the configured deck and the opening2anki note type if they do not exist. When the existing opening2anki note type lacks fields that the current version needs, the system SHALL add the missing fields. Existing fields, templates, notes and scheduling MUST NOT be modified otherwise.

#### Scenario: Fresh Anki profile
- **WHEN** cards are pushed to an Anki profile without the deck and the note type
- **THEN** both are created and the cards are added to the deck

#### Scenario: Note type from an older version
- **WHEN** the note type in Anki was created by an earlier version without the field `AlsoFine`
- **THEN** the field is added to the note type, existing notes keep their content and review state, and new cards are added

### Requirement: Limited changes to existing notes
Besides adding notes, the system SHALL only store or replace its own media files (board images and the board script and style) and suspend and unsuspend the cards of its own notes for mastery tracking. It MUST NOT change scheduling intervals, review history, contents or tags of existing notes, and MUST NOT delete notes.

#### Scenario: Repeated mistake
- **WHEN** a mistake that already has a note in Anki occurs in another game
- **THEN** no request that modifies the existing note is sent to Anki

### Requirement: Board script delivery
Before adding cards the system SHALL make sure Anki's media collection contains the current versions of the card board script and style, and SHALL replace them when the installed version differs.

#### Scenario: Updated board script
- **WHEN** a newer version of opening2anki with a changed board script pushes cards
- **THEN** the board script in Anki's media collection is replaced and existing cards use the new version

### Requirement: Deleted notes stay deleted
A card that was added to Anki once SHALL never be added again, even if the user deleted the note in Anki.

#### Scenario: Note deleted by user
- **WHEN** the user deletes a note created by opening2anki and the same mistake occurs again
- **THEN** no new note is created

### Requirement: Pending cards
Cards that could not be added SHALL remain pending and SHALL be pushed automatically at the end of every processing run and on explicit request. A failure of one card MUST NOT prevent other pending cards from being pushed.

#### Scenario: Anki opened later
- **WHEN** three cards were created while Anki was closed and a push is requested after Anki is started
- **THEN** all three notes are added and no pending card remains

#### Scenario: One card fails
- **WHEN** one of three pending cards is rejected by Anki
- **THEN** the other two are added and the rejected card remains pending with its error

### Requirement: Existing note recovery
When Anki reports that a pending card already exists as a note, the system SHALL link the card to that note instead of creating a duplicate.

#### Scenario: Local database recreated
- **WHEN** the local database was lost and a card is pushed whose note already exists in Anki
- **THEN** the card is linked to the existing note and no duplicate note is created
