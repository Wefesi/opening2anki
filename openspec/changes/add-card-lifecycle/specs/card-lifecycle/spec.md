# Spec Delta

## Purpose

Tracks each card from creation to mastery: whether the user still needs it, has learned it by playing the correct move in real games, relapsed, or dismissed it as a false positive, and keeps a history of these events.

## ADDED Requirements

### Requirement: Card status and history
Each card SHALL have a status `active`, `learned` or `dismissed`, its current mastery streak, the number of relapses, when it was learned or dismissed, and whether it is currently suspended in Anki. Every creation, repeat, correct or wrong visit, status change and Anki suspension change SHALL be logged as a card event with its time and game.

#### Scenario: New card
- **WHEN** a card is created by a processing run
- **THEN** its status is `active`, its streak 0, and a `created` event is logged

#### Scenario: Event history
- **WHEN** a card was created, repeated once and then played correctly three times
- **THEN** its event log lists `created`, `repeated`, three `correct` events and `learned` in order

### Requirement: Mastery tracking
For each visit to the position of an active or learned card in a processed game, the system SHALL count the visit as correct when the played move is the card's move, one of its also-fine moves or a book move, or otherwise when the staged engine evaluation rates it below the inaccuracy threshold; all other moves are wrong. A correct visit SHALL increase the mastery streak, reaching the configured streak (default 3) SHALL mark the card as learned, and a wrong visit SHALL reset the streak to zero.

#### Scenario: Third correct game
- **WHEN** a card's streak is 2 and the user plays the card's move in its position again
- **THEN** the card is marked as learned

#### Scenario: Also-fine move counts
- **WHEN** the user plays a move from the card's also-fine list in its position
- **THEN** the visit is counted as correct

#### Scenario: Other book move counts
- **WHEN** the card's move is `Nf3` and the user plays the book move `c4`, which is not in the also-fine list
- **THEN** the visit is counted as correct without engine evaluation

#### Scenario: Unknown good move
- **WHEN** the user plays a move that is neither the card's move, an also-fine move nor a book move, and the engine rates its loss at 12
- **THEN** the visit is counted as correct

#### Scenario: Wrong move resets
- **WHEN** a card's streak is 2 and the user plays a move in its position that the engine rates at a loss of 40
- **THEN** the streak is 0

### Requirement: Relapse
A wrong visit to a learned card SHALL set the card back to active, count a relapse and reset its streak.

#### Scenario: Mistake after learning
- **WHEN** a learned card's position is reached and the user plays the original wrong move
- **THEN** the card is active again, its relapse count increases and it will be unsuspended in Anki

### Requirement: Dismiss and restore
A card SHALL be markable as dismissed (false positive) and SHALL be restorable to active. A dismissed card MUST NOT be created again for later games with the same mistake (the game is only linked), its visits do not change any streak, and its games SHALL be counted as games without mistake in statistics. Dismissing MUST NOT delete the card, its games or any Anki note.

#### Scenario: Dismiss and restore
- **WHEN** a card linked to two games is dismissed and later restored
- **THEN** while dismissed both games count as without mistake, and after restoring they count as mistakes again

#### Scenario: Repeated dismissed mistake
- **WHEN** a game produces the identity of a dismissed card
- **THEN** no new card is created and the game is linked to the dismissed card

### Requirement: Lifecycle in the run summary
The summary of a processing run SHALL additionally report the cards learned, the relapses and the Anki suspension changes of that run.

#### Scenario: Card learned during a run
- **WHEN** a run processes a game in which a card reaches its mastery streak and Anki is reachable
- **THEN** the summary reports one learned card and one suspension
