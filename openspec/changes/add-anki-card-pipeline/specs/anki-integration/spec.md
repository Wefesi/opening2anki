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
Besides adding notes, the system SHALL only suspend and unsuspend the cards of its own notes for mastery tracking. It MUST NOT change scheduling intervals, review history, contents or tags of existing notes, and MUST NOT delete notes.

#### Scenario: Repeated mistake
- **WHEN** a mistake that already has a note in Anki occurs in another game
- **THEN** no request that modifies the existing note is sent to Anki

### Requirement: Learned cards are suspended
When a card's status is learned and its Anki card is not suspended, the system SHALL suspend it in Anki. When a card's status is active again after a relapse and its Anki card is suspended, the system SHALL unsuspend it. When Anki is not reachable, the change SHALL be applied on the next successful connection.

#### Scenario: Card learned
- **WHEN** a card reaches its mastery streak and Anki is reachable
- **THEN** the card is suspended in Anki, keeps its review history, and is recorded as suspended

#### Scenario: Relapse while Anki is closed
- **WHEN** a learned, suspended card relapses while Anki is closed and Anki is opened before the next run
- **THEN** the next run unsuspends the card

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

### Requirement: Dismissed cards are not pushed
A card dismissed as a false positive MUST NOT be added to Anki, also when it is still pending. Dismissing a card that is already in Anki MUST NOT change or delete the note.

#### Scenario: Pending card dismissed
- **WHEN** one of two pending cards is dismissed and a push runs
- **THEN** only the other card is added to Anki

### Requirement: Existing note recovery
When Anki reports that a pending card already exists as a note, the system SHALL link the card to that note instead of creating a duplicate.

#### Scenario: Local database recreated
- **WHEN** the local database was lost and a card is pushed whose note already exists in Anki
- **THEN** the card is linked to the existing note and no duplicate note is created
