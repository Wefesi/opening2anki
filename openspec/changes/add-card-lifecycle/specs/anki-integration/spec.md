# Spec Delta

## ADDED Requirements

### Requirement: Learned cards are suspended
When a card's status is learned and its Anki card is not suspended, the system SHALL suspend it in Anki. When a card's status is active again after a relapse and its Anki card is suspended, the system SHALL unsuspend it. When Anki is not reachable, the change SHALL be applied on the next successful connection.

#### Scenario: Card learned
- **WHEN** a card reaches its mastery streak and Anki is reachable
- **THEN** the card is suspended in Anki, keeps its review history, and is recorded as suspended

#### Scenario: Relapse while Anki is closed
- **WHEN** a learned, suspended card relapses while Anki is closed and Anki is opened before the next run
- **THEN** the next run unsuspends the card

### Requirement: Dismissed and learned cards are not pushed
A pending card that is dismissed or already learned MUST NOT be added to Anki. Dismissing a card that is already in Anki MUST NOT change or delete the note.

#### Scenario: Pending card dismissed
- **WHEN** one of two pending cards is dismissed and a push runs
- **THEN** only the other card is added to Anki
