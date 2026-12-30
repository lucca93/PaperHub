# SUMMIT CHESS

Chess against six Alpine animals, module `ch.paperhub.schach`, version 1.3.0. It requires no change to PaperHub.

## Pages and paths

| Page | Content | Header |
|---|---|---|
| Opponent selection (main menu and setup in one) | "Continue" (only with an open game), "Game rules", mountain path with the opponents, colour, "Start game" | top right "Back to library" |
| Game | opponent with speech bubble, board, "Undo", "Tip", "Resign" | top right "Pause", below it "Game rules" |
| End (same page) | result, reason, scoring, "Rematch", "New game" | top right "Back to library", below it "Game rules" |
| Game rules, four sheets | pieces, special moves, check and end of game, controls | top left "Back", during a game top right "Pause" |
| Promotion (panel over the board) | four pieces, "Close" | "Pause" stays reachable |

- "New game" in the library leads to the opponent selection. As long as no new game has been started, the open one can be continued there.
- The game rules lie over the page: selection, game and turn are kept, and the computer goes on moving.
- A save error and a loaded backup appear as a notice line below the header, on the game, at the end, on the opponent selection and in the game rules. The backup notice disappears with your first own move.
- A failed save is retried when the page is covered (pause, idle screen) and before leaving.
- The control hint "Tap the figure or pull it to the target field" appears only until a move has been made once.
- The screen is cleaned on every page and sheet change, at the end of a game and, in long games, every 8 changes of turn after the opponent's reply (`freshAfter` in `Main.qml`). The interval still has to be determined on the display.

## Controls

Pen and finger can do both kinds, and you can mix them at any time.

| Input | Effect |
|---|---|
| Tap a piece | selects it already on touch-down and shows the legal squares |
| Tap a target square | moves |
| Drag from the piece to the target square | moves on release |
| Tap the selected piece again | cancels the selection |

- When dragging, the pen leaves a trail of dots; the finger does not, because it would cover it.
- If the stroke rests briefly on a legal square, it turns yellow. The path in between does not matter.
- Slipping by up to 60 pixels counts as a tap.
- If the stroke ends at most 30 pixels next to a single legal square, that square applies.
- If it otherwise ends on an illegal square, off the board or back on the piece, no move is made. The piece stays selected.
- Palm: PaperHub ignores the finger while the pen is nearby.

There are also undo, tip, resign and pause. The game is saved continuously.

## Opponents

| Animal | Altitude | Level | Search depth |
|---|---|---|---|
| Murmel, marmot | 600 m | Getting to know each other | 1, very inaccurate |
| Flocke, mountain hare | 1300 m | Easy | 1, inaccurate |
| Zora, goat | 2000 m | Medium | 2 |
| Rena, fox | 2700 m | Demanding | 3, with opening book |
| Gian, ibex | 3400 m | Strong | 4, with opening book |
| Aquila, golden eagle | 4200 m | Very strong | as deep as possible in 7 seconds |

Comparison on the PC with the final settings (wins, draws, losses of the higher level):

| Pairing | Result |
|---|---|
| Flocke against Murmel | 35, 5, 0 |
| Zora against Flocke | 37, 2, 1 |
| Rena against Zora | 19, 0, 2 |
| Gian against Rena | 25, 0, 8 |
| Aquila against Gian | 6, 0, 0 |

An Elo rating against humans has not been measured.

## Structure

- `rules/position.mjs`: board, move generator, evaluation
- `rules/thinker.mjs`: search in slices so that the interface stays usable
- `rules/worker.mjs`: separate thread
- `rules/match.mjs`: game, notation, saved game
- `rules/opponents.mjs`, `rules/book.mjs`: animals, openings
- `parts/Board.qml`: board and input
- `parts/diagrams.mjs`, `parts/Diagram.qml`: pictures for the game rules, the squares come from the move generator
- `parts/Notice.qml`: notice line
- `screens/`: opponent selection, game, game rules
- `Main.qml`: flow

Settings (`settings/ch.paperhub.schach.json`): `schema` 1, `opponent`, `side`, `wins`, `taught`. Older ones without `schema` are read. The saved game is unchanged (schema 1). The short summary on the card reads "Turn 12, your move against Murmel" or "Turn 12, Murmel to play".

On the first start of the thread, Qt reports `QObject::connect(QJSEngine, QtObject): invalid nullptr parameter`. This comes from Qt and had no consequences in any run. The tests expect the message.

## Design guidelines

Brought into line in 1.1.0: corner buttons and their wording, end page without "Pause", "Start game", "New game", "Resign" as a danger action, game rules, notice line, title SUMMIT CHESS, player count, font sizes, button dimensions, corners 10, check mark for the colour choice, "thinking", tip with square names, no exclamation mark and no red for victory or strength in the controls.

Deliberate deviations:

| Deviation | Reason |
|---|---|
| Opponent selection combines main menu and setup. "Game rules" is at the top left below "Continue", that is, above "Start game" | The setup's main button is at the bottom, the mountain path fills the page |
| "Rematch", although played alone | There is an opponent, and the colours alternate |
| "Game rules" on the game page is below "Pause" instead of in the footer area | There is no room at the bottom for a fourth button, and the place also stays the same at the end |
| Own corner buttons instead of `PageHeader` | they lie on the mountain picture, `hubApi` stays 1.0 |
| The animals' lines have exclamation marks | Character texts, not part of the controls |
| Control texts are in the QML files, not in `parts/texts.mjs` | pure reorganisation, postponed |
| Coordinates at the board edge with `font.weight` | playing field, unchanged |
| Board colours hard-coded | playing field, unchanged |
| Promotion pieces and colour choice as own tiles | show pieces, keep to the dimensions |
| Lines of the game rules across the full width, around 85 instead of 60 characters | otherwise more than four sheets are needed |

Open:

- **Statistics:** only the wins per opponent are counted (flags and "Your victories"). There is no "Statistics" page with games, draws and best performance. Whether one is wanted is for the user to decide.

## Test status

- **PC:** move generator on six reference positions, rules, saved game, pictures of the game rules (`tests/rules/schach.test.mjs`); interface, game rules, notice line, end page, legibility and contrast, pen and finger input with a stand-in for the PaperHub interface (`tests/qml/tst_schach.qml`). The changed pages were viewed as images, in colour and spot-checked in greyscale. With a fully loaded PC the computer move can fail to arrive in the test ("no answer"), because the computing thread runs at the lowest priority; repeat it on its own then.
- **Paper Pro without display (version 1.0.0):** module check, start 0.3 s, three moves each against every animal. Reply after 0.9 to 1.5 s, Gian up to 3.3 s, Aquila 5 to 7.4 s. This run took place before the adaptation to the PaperHub state of 27 December 2026, 22:00.
- **Open:** 1.1.0 has neither been packed nor run on the tablet. Only testable on the real display: colours, shadows after many moves and the cleaning interval, delay of the dot trail, feel of pen and finger.
