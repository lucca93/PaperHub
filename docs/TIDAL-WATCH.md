# Tidal Watch

A single-player minesweeper game in portrait orientation. In the setup you can change your name and choose a level. Bay has 7 × 7 squares and 5 mines, Channel 9 × 9 and 12, Sandbank 11 × 11 and 24.

The first exploring move opens a safe area. Numbers count only the four neighbours that share an edge. Empty squares open adjacent safe tidal flats as long as there is no buoy on them. Buoys are optional. To win, all safe squares must be open.

Every exploring, placing or removing of a buoy counts as one move. The statistics store, per level, the ten victories with the fewest moves, along with the names. In a tie, the earlier entry stays in front. They additionally count finished games and victories.

Main.qml manages pages, saved game and leaderboard. The deterministic rules are in rules/game.mjs, the touch square in parts/Tile.qml, the menu colours in parts/palette.mjs and the board in screens/Board.qml. The module requires the local hub interface 1.3 for the shared game colours.

## Menu and saved game

With an open game, the main menu shows "Continue" at the top, below it "New game", "Statistics" and "Game rules". "Continue" restores the name, level and card design of the open game, even if something else has since been chosen in the setup. Whether an open game may be replaced is already asked by the library on "New game" on the card; the game does not ask a second time.

An unreadable or newer save is only replaced after confirmation. Notices are shown in a framed line directly below the header. The display is cleaned on every page change, on every level change in the statistics and on the game page every 12 moves.

## Card designs from version 1.1.0

In "New game" you choose Surf, Shell or Compass. The motif on the covered squares and the accent colour change together. At the start, the game remembers the choice in the optional settings field design. Older settings receive Surf as the default. The golden buoy marks flagged squares in every variant.

## Alignment with the guidelines (version 1.2.0)

- "Continue" in the main menu.
- Confirmations "Could not read the saved game" and "This save was created by a newer version" with the fixed words and buttons.
- The notice about the loaded backup also appears on the way via "New game". The notice line has a frame instead of the "⚠" symbol, which is missing from the test fonts.
- "Continue", "Start game" and "Play again" with font size 46; in the setup, 48 spacing between the groups.
- Game rules at most 1100 wide with line height 1.15; in the statistics the level selection is at the top.
- "1 move" and "1 buoy" in the singular.

## Deliberate deviations

- There are 4 instead of at least 12 pixels between the squares of the minefield. The board was not changed during the alignment; even the smallest square measures 114 pixels.
- "Restart" from the pause menu keeps name, level and card design, but lays a new minefield. The same distribution would reveal where the mines are.
