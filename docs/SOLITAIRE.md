# Solitaire

Solitaire is a Klondike card game for one player in portrait orientation. In the main menu, "New game" starts directly with a shuffled layout. "Continue" in the library opens the saved game.

If a game is open and you choose "New game" in the library, "Continue" is at the top of the main menu as the main button. "New game" below it is a secondary button and replaces the open save. You are asked only once, namely in the library.

## At the card table

- At the top left, the stock turns up one card at a time. Tap the empty stock to go through the waste again in the same order. The number of passes is unlimited.
- Tap the waste or one of the seven columns and then the destination. The selected source gets a thick frame and a golden fill. A second tap on it cancels the selection.
- In the columns, the ranks follow in descending order with alternating colours. For example, a red seven fits on a black eight. If the seven is within a face-up sequence, the matching part of the sequence moves along. Only a king with its sequence may go into an empty column. A newly uncovered card turns over automatically.
- At the top right, each suit grows from ace to king. Only the topmost free card can move to its suit. Cards placed on the foundations stay there.
- "Undo" takes back exactly the last move, even after continuing. This also applies to turning up and recycling the stock.
- The game ends with all 52 foundation cards or by confirmed resignation. The end page counts cards placed and moves. "Play again" shuffles anew. "Restart" in the pause menu repeats the same deal.

## Cards and table

Under "Settings", in the main menu and during the game, you can combine two motifs. Alpine gold, Compass rose and Flower wreath change card backs, paper, frames and ace medallion. The table shows mountains, a coast or a garden. The preview shows the chosen combination immediately. "Back" leads to the previous page and also keeps an already selected column.

From version 1.1.0, the selection is stored separately in the settings with schema 1. Without a saved choice, Solitaire starts with Alpine gold and Mountain lake. Saved games from 1.0.0 are still readable.

## Structure

The module `ch.paperhub.solitaer` requires PaperHub 1.3 for the game colours and the shared page header. The rules in `rules/game.mjs` manage one numbered card per rank and suit, a face-down count per column and the seed of the shuffle. The save contains the current layout and at most one predecessor for undo. It is saved after every move; at the end, the running save is removed.

`Main.qml` connects saving and navigation with the shell. `screens/Table.qml` sets up the columns and piles, `parts/Card.qml` draws the cards. Each suit has its own SVG symbol. Wording and game colours are in `parts/`. The banner is in `art/preview.svg`.

## Design decisions

The whole column is one touch target. The destination unambiguously determines the matching part of the sequence. This way even long columns remain usable without dragging or precisely tapping individual cards. The game has one rule variant and manages without setup and statistics. At the game table, the cards are the focus; the footer contains undo, rules and resign.

"Pause" always opens the pause menu, even if the state could not be saved. Saving is retried in the process. The confirmation "Could not save your progress" only comes on leaving: from the pause menu the shell shows it, on "Back to library" on the main menu and end page the module does.

## Alignment with the guidelines (1.2.0)

- "Continue" in the main menu as long as a game is open. For this, the title image and menu column moved up by 60 pixels.
- "Pause" leads to the pause menu even after a save error.
- Game rules with at most about 60 characters per line, line height 1.15 and 48 pixels between the sections.

Game rules, game table, cards and the format of the saved games are unchanged.

## Deviations with reasons

- No setup: there is only one rule variant, "New game" deals immediately. "New game" on the end page leads to the main menu.
- No statistics: the guidelines did not add a new statistics system.
- "New game" below "Continue" replaces the save as a secondary button without the danger role and without a second confirmation, because the library already had the replacement confirmed with "Replace the saved game?". NORDLOT, SUMMIT CHESS and Tidal Watch handle it the same way.
