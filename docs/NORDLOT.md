# NORDLOT: structure and design

Module `modules/ch.paperhub.nordlot`. Two people play on one tablet in landscape orientation (2160 × 1620 pixels, 228 ppi, 9 pixels are about 1 mm).

Two maps one above the other in portrait were compared with two side by side in landscape. In landscape the squares are about 17 percent larger (10.0 instead of 8.6 mm at 10 × 10), and both maps are at the same height. That is why landscape applies to all pages. A square measures 112, 90 or 75 pixels with 8, 10 or 12 squares per side.

## Files

```
manifest.json
Main.qml                    GameModule: session, saving, phase changes
rules/nordlot.mjs           rules, knows no user interface
screens/SetupScreen.qml     names, variant, rules, who starts, continue an open game
screens/HandoverScreen.qml  "Hand the tablet to Anna"
screens/PlacementScreen.qml secret deployment
screens/CleaningScreen.qml  screen refresh and check
screens/ReadyScreen.qml     both fleets ready
screens/BattleScreen.qml    joint battle
screens/VictoryScreen.qml   victory, both fleets, statistics, rematch
screens/RulesScreen.qml     game rules on one page, lies over the current page
parts/texts.mjs             texts of the game rules
parts/SeaChart.qml          grid as a sea chart
parts/Ship.qml              ship image by class
parts/*.qml                 further parts
art/schiff-<klasse>.svg     colour top view, viewBox "0 0 <length*100> 100", bow to the right
art/umriss-<klasse>.svg     single-colour silhouette, same viewBox
art/preview.svg             title image 1500 × 900
art/*.svg                   compass rose, sonar, further drawings
```

Classes and lengths: `traeger` 6, `schlachtschiff` 5, `kreuzer` 4, `fregatte` 4, `zerstoerer` 3, `uboot` 3, `korvette` 2, `schnellboot` 2.

## Interfaces between the parts

`Main.qml` owns the session (`Rules.createSession`). Screens receive only views and report intentions as signals. No screen gets the session itself, except `PlacementScreen` through the functions named below.

| Screen | Properties | Signals |
| --- | --- | --- |
| all except Setup and Rules | `view` (= `publicView()`) | |
| all except Setup, Victory and Rules | | `pauseRequested()`, `rulesRequested()` |
| all except Victory and Rules | `notice` (notice about the loaded or unsaved state, otherwise empty) | |
| Setup | `names`, `variant`, `turnRule`, `gap`, `first` (−1 = draw lots), `keyboard`, `resumable` (summary of the open game) | `begin(var options)`, `resume()`, `rulesRequested()`, `leaveRequested()` |
| Rules | `current` (rules of the running game, otherwise `null`) | `backRequested()`, `pauseRequested()` |
| Handover | `playerName`, `other` | `accepted()` |
| Placement | `placement` (= `placementView()`), `actions` (object with `checkShip`, `placeShip`, `rotateShip`, `removeShip`, `undo`, `clearFleet`, `randomFleet`) | `confirmed()` |
| Cleaning | `nextName` (empty after the second deployment), `busy` | `cleanAgain()`, `finished()` |
| Ready | | `begin()` |
| Battle | | `fire(int index, int revision)` |
| Victory | | `rematch()`, `newGame()`, `leaveRequested()` |

`actions.*` returns the answer of the rules (`ok`, `message`, `cells`, `conflicts`). `Main.qml` saves after every accepted change and sets `placement` anew. If saving fails, it sets `saveFailed`. The shell then warns in the pause menu and on the sleep screen.

`SeaChart.qml`:

```qml
SeaChart {
    size: 10                 // squares per side
    cell: 88                 // edge length of a square in pixels
    chartSeed: 0             // chart background, fixed per player: 0 or 1
    cells: []                // 0 unknown, 1 water, 2 hit, 3 sunk
    ships: []                // visible ships { kind, length, r, c, vertical }
    shipStyle: "umriss"      // "umriss" or "farbig"
    active: true             // active target chart, otherwise subdued
    marked: active           // golden edge mark, at the end for the winning player
    target: -1               // selected square, also highlighted in the edge scale
    last: -1                 // last shot
    preview: null            // { cells, ok } during deployment
    conflicts: []            // obstructing squares, the whole ship is framed
    readonly property int margin   // width of the edge scale; total size = size*cell + 2*margin
    signal pressed(int index); signal dragged(int index); signal released(int index)
}
```

Index = row × size + column. Columns are called A, B, C, rows 1, 2, 3. `dragged(-1)` and `released(-1)` mean: outside the grid. `SeaChart` only accepts input when `enabled` is true.

## Flow and secrecy

1. As soon as `phase` is no longer `aufstellung`, `PlacementScreen` no longer exists (Loader, not a merely hidden view).
2. After `confirmed()`: confirm the rules, save, show `CleaningScreen`, then `cleaner.clean("secret", …)`. Only then are the buttons "Clean again" and "No shadows visible" enabled. This applies after both deployments.
3. `conceal()` during deployment: `session.restore(session.serialize())`. The rules reset to `uebergabe` in the process. After the pause, the neutral handover page of the right player is shown again. Ships already placed are kept.
4. `secret` is true in the phases `aufstellung` and `reinigung`.
5. The battle draws only from `publicView()`. When the map view changes, position, order, timing behaviour and logging must not depend on hidden ships.
6. `storage.save(session.serialize(), session.summary(), Rules.SCHEMA)`. Never output the saved game or fleets with `console.*` or `Host.note`.
7. Error messages never name positions of hidden ships.
8. "Game rules" lies as a separate page over the current one; the latter stays loaded invisibly, selection and rotation direction are preserved. From deployment, a thorough cleaning (secret) is performed in the process. Pause and sleep close the rules.

## Resuming and errors

- `load().status` is `ok` or `sicherung`: `restore(payload)`. With `sicherung`, a short notice "The last save was damaged. The previous one was loaded." The victory page has no room for it, so there it appears beforehand as a dialog.
- `defekt` or rejected by the rules: dialog "Could not read the saved game", then a new game or the library.
- `neuer`: dialog "This save was created by a newer version", overwrite nothing unless the user explicitly chooses a new game (then `storage.clear()` first).
- Saving fails: visible notice on every page, the game continues. During deployment it is above the tools, and the instructions remain visible. The final state reports it as a dialog.
- Continuing a finished game: victory page.
- `restart()` ("Restart"): the same game with the same names, rules and the same starting player begins immediately at the first handover and is saved. Without a game (setup), only a fresh setup is created. Nothing is deleted beforehand.
- If saving failed, it is retried in `conceal()`, before "Back to library" and before "New game" on the victory page. Without a game, nothing is ever written.
- If an open, readable game exists when the setup is opened, "Continue" with its summary is at the top as the main button, and "Start game" becomes an outline button. After a failed save, the offer does not appear, because the saved state would be older.
- Recently used names and rules are in `storage.settings()`. Older saves with the placeholders "Spieler 1" and "Spieler 2" load unchanged.
- Summary for the card: progress, then whose turn it is, for example "3 Shots, Björn to play".

## Controls

- Tapping selects a square, "Fire at C4" shoots. A second tap on the same square does not shoot.
- After the shot, the selection is empty and the button locked. A double tap cannot trigger a second shot (have `revision` checked).
- Squares already shot at cannot be selected; the console gives the reason.
- Deployment: choose a ship in the list, tap a square. Or drag a ship on the map. While dragging, only a preview appears; it is placed on release. Invalid positions immediately show the reason and the obstructing ships and change nothing.
- A placed ship moves only by dragging. A tap on open water moves nothing. When all ships are placed, none is selected any more.
- After every page change, every shot and every deployment tool, input rests for 500 ms (`Input.hold`). This way a double tap affects only one page and places only one ship.
- Buttons: rotate, remove, undo, clear fleet (red, consequential), random, "Confirm fleet" (only with a complete fleet).
- "Game rules" and "Pause" are side by side at the top right; in the setup, "Game rules" is to the left of the console, "Back to library" at the top right.
- Cleaning (`cleaner.clean("page")`) happens on every page change and in battle after every eighth turn change (`cleanEvery`), directly after the shot and never with a selected target.
- Touch targets at least 96 pixels high, grid squares as large as possible.
- No animations, no recurring timers.

## Design: command post and sea chart

Two materials. **Chart**: warm paper (`Theme.paper`), depth contours and soundings in petrol, italic serif as on official nautical charts (`Label` with `role: "chart"`), edge scale with alternating black and white segments as on a degree graduation. **Command post**: flat console in navy (`Theme.ink`) with a narrow grotesque in white, engraved dividing lines, control areas with a clear edge. No gradients, no shadows, no soft corners above 10 pixels, no cards-within-cards look.

- The active chart carries a strong golden edge mark and the title "Waters of Anna". The locked chart is considerably calmer, but readable.
- Soundings and depth contours are fixed for each player and never depend on ships. They remain so fine that hits, water and target catch the eye first.
- Symbols: hit = red square with white cross. Water = open ring in petrol. Sunk = silhouette on a red ground with crosses. Target = golden frame with crosshairs, plus letter and number of the edge scale in white on navy. Last shot = corner brackets in navy.
- Deployment: selected ship = golden frame with navy edge. Valid preview = frame in petrol. Invalid preview = red frame with a cross in the middle. Obstructing ship = red frame on a white edge.
- The console names a sunk ship with class and silhouette.
- Every symbol remains unambiguous in greyscale.
- "Fire at C4" is the largest button. It is at the bottom centre and red.
- Signature of the design: the edge scale and the soundings. Everything else stays restrained.
- In multi-line texts, names never break at a hyphen (`Theme.unbroken`). If space is lacking, they are set smaller or truncated.
- Texts: short and without exclamation marks. The source strings are German (Swiss spelling); the English versions come from the catalogues in `ui/PaperHub/i18n/`.
- The colour display is matte and shows colours more weakly than a monitor. Large areas in few shades, fine lines at least 2 pixels, text at least 28 pixels.

## Shared design guidelines

With version 1.1.0, the following were aligned with the [game guidelines](GAME-GUIDELINES.md): labels, corner buttons, game rules, continuing and restarting, saving again, cleaning, input locks, frames and font sizes.

Deliberate deviations:

- Own buttons `ConsoleButton`, `FlowLead` and `FlowChoice` remain. They comply with the dimensions and roles and are part of the style. `PageHeader` and `GameColors` are not used, `hubApi` is `1.4` for the language selection.
- In battle, the maps leave no room at the top. "Game rules" and "Pause" are at the very top of the right console (y 1174), on the other pages at y 60. The victory page has "Back to library" in the same place.
- Deployment: the four tools in two columns are 283 instead of 300 pixels wide (spacing 12), so that they fit into the console. The save notice is above the tools, and the instructions remain above the map. In battle it is in the middle column above "Fire".
- Handover, cleaning and ready: the main buttons are not at the bottom right but in changing places. This way a second tap after the page change hits no button.
- The setup shows its selections as rows with a ring and fill instead of a segmented row, because the texts are long.
- "Fire" is 276 pixels high and red: it is the game action, not a menu button.
- On the victory page, "Rematch" is the main button at the bottom right, with "New game" above it. This way "New game" is not where "Start game" follows in the setup. For that, "New game" is 96 instead of 116 pixels high.
- Very long names (14 wide characters) are truncated in map titles and table headers.
