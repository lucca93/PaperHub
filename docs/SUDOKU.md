# Sudoku

Sudoku is a logic puzzle for one player in portrait format. Every row, column and 3 × 3 box contains each of the digits 1 to 9 once. The clues in bold stay fixed. Triangles mark digits that repeat within a group. As soon as all cells are filled according to the rules, the end page shows the number of moves.

## Controls

1. In the main menu choose "New game", then a difficulty and "Start game".
2. Write a digit directly into an editable cell. After the last stroke, wait briefly until the digit is set. Alternatively, first tap the cell and then a digit in the number bar. Both input methods also work on entries that are already set.
3. "Erase" empties the selected cell. "Undo" restores the previous entry. "Pause" opens the platform's pause menu. "Restart" resets the same puzzle.
4. After solving it, "Play again" starts a new puzzle at the same level. Under "Statistics" you find the completed games, wins and the fewest moves per level. An undo counts as a move.

Pen input evaluates strokes locally. It compares the evenly sampled shape with templates for the digits 1 to 9. After the pen is lifted, it collects further strokes for the same digit for 620 ms. If the shape is unclear, the existing entry is kept and the cell stays selected. Write the digit again or tap the number bar. Recognition is designed for single printed-style digits. Switching to Pause or Game rules discards a digit that has been started.

## Puzzles and saved game

- Five templates per level form the basis. The stored seed determines the template, the assignment of the digits and the reordering of rows, columns and boxes. The reorderings preserve the unique solution.
- "Easy" can be solved with cells that only one digit fits. On "Medium" it helps to look for the only place for a digit within a group. On "Hard", candidates confined to a row or column within a box are considered as well.
- The saved game with schema 1 contains level, seed, entries, move count and up to 200 changes for undo. Entries, erasing and undos are saved immediately. The library card shows the filled cells in relation to the cells that were empty at the start of the game.
- The level started last and the statistics are in the separate settings storage. On completion, the win is recorded before the saved game is deleted. The ID of the last recorded game protects against counting twice when continuing after an interruption.

## Structure and design

The module `ch.paperhub.sudoku` uses PaperHub interface 1.4 and adopts the hub's language. `Main.qml` connects the shell with the views in `screens/`. `rules/game.mjs` checks moves and saved games. `rules/puzzles.mjs` and `rules/handwriting.mjs` contain the puzzle templates and the recognition. `parts/palette.mjs` and `parts/texts.mjs` contain the colours and texts. The preview image is drawn for Sudoku.

The nine digits form a continuous input bar. Its buttons are 116 px high and around 121 px wide, so that all digits fit on one line with 24 px spacing. The grid has 142 px cells. The handwriting in progress draws only in one tile.

## Package and checks

```powershell
node --test tests/rules/sudoku.test.mjs
powershell -ExecutionPolicy Bypass -File tools/test-ui.ps1 -Test tst_sudoku.qml
node tools/pack-module.mjs modules/ch.paperhub.sudoku dist
```

The test status for PC and Paper Pro is in [TEST-STATUS.md](TEST-STATUS.md).
