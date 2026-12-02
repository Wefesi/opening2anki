# Spec Delta

## Purpose

Turns a detected opening mistake into an interactive flashcard on which the user plays the move, showing the position before the mistake and teaches the correct theory move.

## ADDED Requirements

### Requirement: Card identity
Each card SHALL have an identity derived from the position (ignoring move counters), the correct move and the card type. The same mistake in the same position MUST always yield the same identity.

#### Scenario: Same mistake in two games
- **WHEN** two games reach the same position at different move numbers and the user deviates in both with the same correct move
- **THEN** both deviations yield the same card identity

### Requirement: Front side
The front side SHALL show an interactive board with the position before the user's move from the user's perspective, highlight the opponent's last move when there is one, and state the side to move. The front side MUST NOT show the opening name or any evaluation.

#### Scenario: User plays Black
- **WHEN** a card is generated for a game where the user plays Black
- **THEN** the front board is shown with Black at the bottom, the opponent's last move is highlighted, and the text states that Black is to move

### Requirement: Move notation
Moves shown on a card SHALL be written as the correct move in standard algebraic notation with English piece letters and without check or mate signs. Capture signs, disambiguation, castling notation and promotion notation SHALL be kept.

#### Scenario: Checking knight move
- **WHEN** the correct move is a knight move to f7 giving check
- **THEN** the card shows `Nf7`

#### Scenario: Ambiguous knight move
- **WHEN** the correct move is the knight from b1 to d2 and the other knight could also reach d2
- **THEN** the card shows `Nbd2`

### Requirement: Back side
The back side SHALL show a board with an arrow for the correct move and a differently coloured arrow for the played move, the correct and the played move, the centipawn loss (or "mate" for mate scores), the evaluations before and after, the opening name, the date and opponent of the source game and a link to the game when available.

#### Scenario: Back side content
- **WHEN** the back side of a card from a Lichess game is shown
- **THEN** it contains both arrows, both moves, the loss, both evaluations, the opening name, the master move statistics and a link to the Lichess game

### Requirement: Reference source on the back side
The back side SHALL state whether the correct move comes from master theory or from Stockfish. When it comes from master theory the back side SHALL list the most played master moves with game counts and score percentages; otherwise it SHALL list no master statistics.

#### Scenario: Book-mode card
- **WHEN** the back side of a card whose correct move comes from master theory is shown
- **THEN** it states that the answer comes from master theory and lists the master move statistics

#### Scenario: Engine-mode card
- **WHEN** the back side of a card whose correct move comes from Stockfish is shown
- **THEN** it states that there is no master theory in this position and contains no master move statistics

### Requirement: Also-fine moves on the back side
The back side SHALL list the other evaluated moves whose loss relative to the correct move is below the inaccuracy threshold, each with its loss, so the user can grade an alternative answer themselves. When there are none, the list SHALL be omitted.

#### Scenario: Alternative answer
- **WHEN** a card's correct move is `Nf3` and `c4` loses only 5 centipawns against it
- **THEN** the back side shows "Also fine" with `c4` and its loss

### Requirement: Evaluations from the user's perspective
All evaluations on a card SHALL be shown from the user's perspective, so that a positive value is good for the user regardless of colour.

#### Scenario: User plays Black
- **WHEN** the correct move gives Black an advantage of about one pawn and the user plays Black
- **THEN** the card shows a positive evaluation such as `+0.99` for the correct move

### Requirement: Cross-client images
Board images SHALL be stored as separate image files in Anki's media collection with names derived from the card identity, so that they display on Anki Desktop, AnkiDroid and AnkiMobile.

#### Scenario: Image file names
- **WHEN** a card is added to Anki
- **THEN** two image files whose names contain part of the card identity exist in the media collection

### Requirement: Tags
Each card SHALL carry the tags `opening2anki`, the user's colour, the opening name, the time-control category of the game that produced it, the reference source (`book` or `engine`) and the trigger (`mistake` or `habit`).

#### Scenario: Rapid game as White
- **GIVEN** a card is created from a rapid game in the Italian Game where the user played White
- **WHEN** the correct move comes from master theory
- **THEN** the note has the tags `opening2anki`, `o2a::color::white`, `o2a::opening::Italian_Game`, `o2a::tc::rapid`, `o2a::source::book` and `o2a::trigger::mistake`

### Requirement: Night mode
Cards SHALL be readable in Anki's normal and night mode, including the board images.

#### Scenario: Night mode on AnkiDroid
- **WHEN** a card is reviewed on AnkiDroid with night mode enabled
- **THEN** text, board and arrows are clearly readable on the dark background

### Requirement: Playing the answer on the board
The user SHALL answer by playing one move on the front-side board, by clicking the piece and the target square or by dragging, with mouse or touch. Only legal moves SHALL be accepted; a promotion SHALL ask for the piece. After one move the board SHALL be locked until the user resets it.

#### Scenario: Illegal move
- **WHEN** the user drags a bishop to a square it cannot reach
- **THEN** the piece returns to its square and no answer is recorded

#### Scenario: Touch input
- **WHEN** the user taps the knight and then its target square on AnkiDroid
- **THEN** the move is played

### Requirement: Immediate answer feedback
After the move the card SHALL show at once whether it is the card's move ("correct"), one of the card's also-fine moves ("also fine", together with the card's move), or another move ("not this one", together with the card's move), with arrows on the board. The card MUST NOT grade itself; grading stays with Anki's answer buttons.

#### Scenario: Correct move
- **WHEN** the card's move is `Bd5` and the user plays `Bd5`
- **THEN** the card shows "correct" and a green arrow for `Bd5`

#### Scenario: Also-fine move
- **WHEN** the card's move is `Bd5`, `Be4` is an also-fine move, and the user plays `Be4`
- **THEN** the card shows "also fine" and names `Bd5` as the card's move

#### Scenario: Other move
- **WHEN** the card's move is `Bd5` and the user castles
- **THEN** the card shows "not this one", a red arrow for the played move and a green arrow for `Bd5`

### Requirement: Fallback without card scripts
When a client does not run card scripts, the front side SHALL show a static diagram of the position and ask the user to find the move and then show the answer; the back side SHALL be unaffected.

#### Scenario: Scripts disabled
- **WHEN** a card is shown in a client that does not execute card scripts
- **THEN** the static diagram and the instruction are shown and the back side still shows the full solution
