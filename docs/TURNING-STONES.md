# Turning Stones

Local Reversi for two players on the reMarkable Paper Pro. Module `ch.paperhub.wendestein`, version 1.4.0, portrait format, hub interface 1.4. No network, no accounts and no computer opponent.

## Playing a game

1. Select "Turning Stones" in the library and tap "New game". "Continue" on the card leads straight to the open board.
2. Choose "New game" in the main menu. "Edit" opens the name keyboard or the list of previous profiles. Each name of up to 14 characters denotes a local profile. Choosing the other player's name swaps the seats.
3. The first player sits at the bottom. "Exchange colours" swaps the two kinds of stones of the design. Who begins is independent of this. By default the bottom seat begins with black.
4. Under "Game board", "Series" and "Settings" you can change rules, display and aids. "Back" applies the selection. "Start game" starts with the chosen rules. The display aids (valid squares, count, last move, turned stones, rotated upper display) take effect immediately, also on the open game. Undo, move confirmation and handover belong to the game already started and apply from "New game" on. The further games of a series and the rematch keep them too.
5. Tap a marked square. You can change the target in the preview. "Apply" places the stone. With confirmation switched off, one tap is enough. A cancelled contact or lifting on a different square does not trigger a move.
6. During a game, "Undo" requires the consent of both players one after the other. The time stays used up. Finished games have been scored and can be viewed in the review.
7. "Game rules" can also be reached at the board. "Pause" always opens the platform's menu, even if the latest state has not been saved. The menu reports this and asks before leaving. The review from an interim result also has "Pause". "Restart" resets the current game with the same right to start and keeps the previous series results. After an interim result it begins the next game. "Rematch" starts the same game mode with the right to start swapped. In the review, "Previous move" and "Next move" page through move by move.

## Rules

The classic board has eight rows and eight columns. The four centre stones lie with matching colours diagonally in pairs. A move must enclose one or more of the opponent's stones between the new stone and one of your own stones in at least one of the eight straight directions. All affected lines are turned at the same time. There is no chain reaction. A player with no move passes automatically. When neither can move any more, the number of own stones decides. Equality is a draw. Empty squares are not points.

- Board edges with 6, 8, 10 or 12 squares. The two further starting formations arrange the centre colours in rows or columns.
- Obstacles block the four squares diagonally next to the corners. They end every line and count neither as a stone nor as a free square.
- Single game, best of 3, 5 or 7, and a free length of 1 to 99 games. The starting player alternates after every game. A win counts one point, a draw half a point each. In best of, the series ends early once one side has more than half of all possible points. With a free length, all games are played. Equal points at the end result in a tie.
- Optionally, each game has a shared time budget of 5, 10, 20 or 30 minutes. When it runs out, the current number of stones decides. The display shows the state at the last board action. A one-shot timer ends the game even without further input. Handover, game rules, undo request, pause and sleep screen stop the clock. After an unexpected interruption, the time at the last save point applies.

## Structure and data

- `Main.qml` controls the GameModule lifecycle, navigation, one-shot clock, consents and saving. A Loader loads the pages under `screens/` on demand.
- `rules/game.mjs` contains constants, move validation, passing, result, series, time, undo and reconstruction. `rules/book.mjs` manages profiles, comparisons and the archive. The interface provides the random value. The starting player is saved too.
- `parts/` contains board, discs, selection, palette and texts. `art/` contains original SVG drawings. The library uses the same preview as the icon.
- Saved game and settings carry schema 1, unchanged since 1.1.0. When loading and when changing, an open game takes over the display aids from the settings. The saved game contains the options of the current game, the previous round results, the move sequence and the remaining time. On loading, the move sequence is replayed. The last move is saved before the entry into the archive. Series ID and round number prevent double scoring after an interruption. After the end of the series the saved game is removed.
- The settings keep the last options, per profile the totals and records, and the head-to-head comparison. The largest margin is your highest winning margin. The review contains the last 512 games, so that the file stays below the platform limit. Older results still count in the profiles. "Statistics" → "Game history" opens the list with paging.
- If profile data is recognisably newer or invalid, the storage stays locked. The hub may return a completely unreadable settings file as empty storage. The module then cannot distinguish it from a first start.

## Design and deliberate deviations

Version 1.1.0 changed the appearance. Game rules, operation, defaults, saved games and statistics remained unchanged. The colour scheme accompanies the board from setup to evaluation. The review uses the design of the respective game.

| Design | Board and stones | Border |
| --- | --- | --- |
| Classical | emerald green, black and white | gold and laurel |
| Japanese | light wood, deep black and ivory | indigo and bamboo |
| Marble | light stone with fine veins, dark and beige | petrol and golden fans |
| Nordic | slate blue, copper red and ice blue | ice crystals |
| Medieval | parchment with corner ornaments and heraldic stones | violet and golden lilies |

`parts/TablePaper.qml` draws the side decorations outside the touch areas. The four static tiles under the grid carry wood, marble or parchment. A light insert with "To play" marks the active side even with subdued colours.

The board uses 1450 × 1450 pixels. Even with twelve rows the squares are over 110 pixels wide. Input uses the whole cell without extending into the neighbouring square, so that closely adjacent valid squares remain unambiguous. Positions are calculated the same way for finger taps and the pen. Static squares remain separate elements. On page changes and after every six moves (`cleanEvery` in `Main.qml`) the game calls the shell's cleaner. The interval is a starting value for the device test.

By default the shared board stays visible to both sides. For passing the tablet, the neutral "I’m ready" page is available as an option. The upper display can be rotated separately. The two hints for valid squares and count can be selected individually. If both are active, the number replaces the dot.

The header is its own, made of ActionButtons and Label roles with the same corners and words as PageHeader. It was created while PaperHub 1.0.0 was running on the tablet. Since 29.12.2026 version 1.3.0 with PageHeader and GameColors has been running there, so this reason no longer applies. The header stays for now: it additionally carries "Game rules" and "Undo" and manages with `hubApi` 1.0. The series selection offers shorter "−" and "+" buttons under the exception for symbol buttons. The shared game timer has no running seconds display, so that the screen rests between inputs.

## Alignment with the guidelines (1.2.0)

Menus, secondary pages and flows were changed, not the game rules and not the board.

- "Pause" leads to the pause menu without a confirmation of its own. "Resume" retries a failed save.
- The review from an interim result belongs to the running series and has "Pause".
- Display aids take effect immediately (see above). "Time per game" is an "On | Off" row.
- No late second tap hits a forward button on the following page where "Apply" was. "New game" on the end page and "I’m ready" do not lie on "Start game".
- The series table has a header row with the names. The summary in the main menu, the notice in the settings and "To play" are no longer in the decorative font. Cards have a frame, the explanatory texts in the series are narrower.
- The menu colours of all five designs are checked for contrast in the test.
- "1 point" and "1 stone" are in the singular.

Deliberately different from the guidelines:

- On the result page the main button is at y 1652 and on the handover page at y 1826 (116 instead of 150 high there) instead of right at the bottom, so that it does not move to the place of "Apply", "Start game" or the respective previous main button. In return, without move confirmation the buttons of the result page are partly where the board was before. Only the input lock protects there.
- The header is its own (see above).
- "Restart" after an interim result begins the next game, because the previous one has already been scored.
- "Start game" asks again when a game is open, even after the library's question. Only here is the saved state replaced, and with it a running series would be lost.

## Checking and shipping

Run in the `paperhub-games` folder with the Qt environment described in [BUILD.md](BUILD.md).

```powershell
node --test tests/rules/wendestein.test.mjs
powershell -ExecutionPolicy Bypass -File tools/test-ui.ps1 -Test tst_wendestein.qml -Jobs 2
node tools/pack-module.mjs modules/ch.paperhub.wendestein dist
```

After every move, the rule tests compare all possible squares and stones to be turned with an independent search in the reverse direction. The QML tests use ShellCase and the simulated device services. Results and limits are in [TEST-STATUS.md](TEST-STATUS.md).

Single installation and update run with PaperHub stopped via `ph modul-installieren DATEI.tgz`. Use `ph modul-zurueck ch.paperhub.wendestein` for the previous version and `ph modul-entfernen ch.paperhub.wendestein` for removal. Saved games and settings are kept in the process. On the tablet, `ph` is located at `/home/root/paperhub/games-platform/ph`.
