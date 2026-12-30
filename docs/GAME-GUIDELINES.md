# Rules for PaperHub games

For AI coding sessions that build or change a game. Read it completely before the first change.

- **MUST**: requirement set by the user or condition of the platform.
- **SHOULD**: learned from the existing games. Deviate only for a reason.
- Precedence: the user's request, then this file, then the rest of the documentation.

## 1. Read first

| File | What for |
| --- | --- |
| `docs/DEVELOPMENT.md` | Manifest, skeleton of `Main.qml`, saving, packing |
| `docs/ARCHITECTURE.md` | Building blocks (`Theme`, `Label`, `ActionButton`, `ModalDialog`, `NameKeyboard`, `Cleaner`), services, contract between shell and game |
| `docs/BUILD.md` | Tool folder `PAPERHUB_TC` |
| the most similar game from section 12 | Template for structure and tests |

## 2. Limits (MUST)

**Tablet**
- Take over the display (`ph start`, `ph test`, stopping xochitl) only after a fresh yes from the user, every single time. If they are testing on it themselves, only read.
- No SSH over Wi-Fi. Never ask for passwords or keys. Do not change notebooks, cloud, boot or the root file system.
- Do not touch: `~/PaperHub-Test.tgz`, `~/PaperHubTest/`, `~/paperhub/probe-1/`, `~/paperhub/smart-refresh`.
- Before any access, check that nobody else is working on the tablet.

**Project**
- A game changes neither `ui/`, `src/`, `tests/mock`, `ShellCase.qml` nor other games. If the platform is missing something, ask the user.
- Only stop processes you started yourself. Leave no test images or intermediate files in the project.

**Content**
- Completely offline, no network, no accounts.
- Your own names, images and texts. Copy nothing from existing games.

## 3. What every game must have (MUST)

1. Its own folder `modules/<id>/` with `manifest.json`, `Main.qml`, `rules/`, `parts/`, `screens/`, `art/`.
2. A banner (section 4).
3. A colourful design of its own (section 5).
4. Fully playable with the finger **and** fully playable with the Marker (section 6).
5. Automatic saving after every turn, continuing after pause, sleep and crash (section 9).
6. During a game, "Pause" (`pauseRequested()`) is reachable on every page. The first and the last page show "Back to library" (`exitRequested()`).
   - From the pause menu the player also reaches the game's main menu (`canOpenMainMenu`, `openMainMenu()`, see ARCHITECTURE.md). Nobody is held in a running game or mission. Add the game to `tests/qml/tst_mainmenu.qml`.
7. A short overview of the rules in the game, an ending with a comprehensible result, a rematch.
8. Tests (section 13) and `docs/<GAME>.md` with flow, rules and structure. Test status in `docs/TEST-STATUS.md`.

Depending on the game, the user also expects: selectable difficulty, undo, statistics, variety for many games. Raise these while planning.

**Manifest, what DEVELOPMENT.md does not say**
- `hubApi` matches the highest interface used. For `slots`, `"1.0"` is enough. `PageHeader` needs `"1.2"`, `GameColors` needs `"1.3"` and `I18n` needs `"1.4"`. The import of `PaperHub` uses the same version.
- Leave `players` empty or set it to `"1"` when one person plays against the computer.
- Paths including the ID are at most 100 characters, otherwise packing aborts. Everything in the folder is packed.
- Increase `version` with every delivery.

## 4. Banner (MUST)

- Manifest field `preview`, an image of 1500 × 900. The library always shows it at 260 × 182, cropped to the centre. Never adjust the size in the game or in `ui/GameCard.qml`.
- Put important content in the middle 1280 pixels. A few large shapes, strong colours, no lettering, no fine lines.
- View it scaled down to 260 × 182, in colour and in greyscale. It must be distinguishable at a glance from the other banners.
- SVG as long as it is simple. Otherwise a PNG with a palette. If the image cannot be drawn, the tablet rejects the installation.

## 5. Design

- MUST: colourful. The display is matt and darker than a PC screen: light, saturated areas, clear light/dark differences, no fine shades, no large gradients.
- MUST: understandable without colour. Show players, state and selection additionally with shape, symbol or word. View every page once in greyscale.
- MUST: text at least 28 pixels, touch targets at least 96 × 96 (default `Theme.touch` = 116). 9 pixels are about 1 mm.
- SHOULD: lines of 2 pixels or more. Background lighter and paler than the pieces. Disabled buttons recognisable in greyscale too.
- SHOULD: colours and fonts from `Theme`, buttons from `ActionButton`, dialogs and keyboard from the shell. Create an identity of its own through images and the playing area.
- MUST: set the font weight through the axis, for example `font.variableAxes: ({ wght: 700, wdth: 95 })`. `font.weight` alone has no effect in a `Label`, because the axis of the role wins.
- SHOULD: one main button (`primary`) per page. It stands for the usual next step and never ends the turn prematurely.
- MUST: UI source strings in this repository are German, with English translations in the catalogs under `ui/PaperHub/i18n/`. The German strings use Swiss spelling (ss, real umlauts, «…»), the informal "du" form, a factual tone and no exclamation marks. Titles are spelled the same everywhere, and game names are English in both languages. Use «Pause», «Neue Partie», «Fortsetzen» and «Zur Spielebibliothek» consistently (in English "Pause", "New game", "Continue", "Back to library"). Translated modules use the hub's language through `I18n` (interface 1.4). Project documentation is written in English.

**SVG for Qt 6.10**: `path rect circle ellipse line polyline polygon g defs use`, `transform`, `fill`, `stroke*`, `opacity`, gradients only on small areas. Do not use: `text filter mask clipPath pattern image style`. No BOM, no NaN values, cut nothing off at the edge of the `viewBox`. Set `sourceSize` in QML. Generate elaborate graphics as PNG with a palette. Generators belong in `tools/<game>/` with a fixed seed, not in the module.

## 6. Input with finger and Marker

**Behaviour of the platform**
- Both arrive as mouse events, `MouseArea` is enough. There is only one pointer, so no multi-finger gestures. Never assume hover.
- While the Marker is near, fingers do not count, also for 500 ms afterwards. A Marker touching down cancels a finger touch in progress: always handle `onCanceled` and discard the input.
- The palm is not filtered out during finger operation.
- `Input.device` is "Finger", "Marker" or "Maus" (mouse). Use it only for subtle differences in feedback, never for separate functions.

**Rules**
- MUST: every function reachable by tapping. Dragging only as a second way where it feels natural (piece, ship, slider).
- MUST: no double tap may trigger two things. Call `Input.hold(500)` **at the end** of the action, after the state change and saving, otherwise the lock expires while computation is still running. Longer after decisive changes.
- MUST: after an action there is no button with a different effect in the same place. This is the most common real operating error: confirming and then "End turn" in the same spot skips steps.
- MUST: anything irreversible needs two steps in different places, or an undo beforehand.
- SHOULD: show the selection as soon as the finger touches down, execute on release. Releasing in an invalid place changes nothing.
- SHOULD: about 60 pixels of slipping still count as a tap, 30 pixels next to the target still count as a hit.
- SHOULD: when adjusting (angle, slider), react only from about 15 pixels of movement and drag relatively, so that merely touching changes nothing. Dragging back cancels.
- SHOULD: draw little while dragging. Mark the target square only after about 120 ms of rest. Add − and + for precise adjustment.
- SHOULD: while computing, block the `MouseArea` instead of setting all buttons to `enabled: false`. The latter changes their appearance and redraws large areas.

Example: `modules/ch.paperhub.schach/parts/Board.qml` (tapping and dragging, both input devices mixed).

## 7. Flow and ease of use

- It must be possible to start the first game without instructions: good defaults, an easy opponent, a short game. After that, remember the last choice.
- Always visible: whose turn it is, what to do now, what the last action caused.
- Show consequences before confirmation (preview, cost, danger). Reject impossible moves with a reason.
- Always give a reason for points and losses. Also for what happened during the others' turns, fulfilled objectives and anything that expired.
- Count the taps per turn. A frequent detour through a sub-window belongs in a single button.
- Two people on the tablet: hand over clearly after the turn, both sides equally large and equally readable.
- Final page: result first, then the score breakdown, then "Rematch".
- Generate numbers in texts from the rule constants, never hard-code them. Example pictures in the instructions must follow the rules; check this with a test.
- Names up to 14 characters, including 14 wide ones (WWWW…). Output them with `Theme.unbroken()`.
- "Restart" in the pause menu is possible even without a running game and must then do something sensible. The shell asks for confirmation; do not ask again.

## 8. E Ink and speed

- MUST: no animations, no recurring timers, no shaders, no shadows, no `QtQuick.Controls`. One-off `Timer`s are allowed.
- MUST: game logic never depends on screen rendering. Compute and save first, then show.
- Change only what changes. Keep the static background as a separate element. Split large `Canvas`es into tiles and repaint only the changed ones.
- Load pages with a `Loader` instead of hiding them, sub-pages only when needed.
- Ghosting: on page changes, request `cleaner.clean("page")`. In long games on the same page, additionally every few changes of turn, never in the middle of an input. The platform setting determines the frequency. After secret content, the thorough cleaning from section 10 always applies.
- The tablet is considerably slower than the PC (estimate: 10 to 20 times for JavaScript). An action should stay below 25 ms on the PC. Put anything longer into the worker (section 11).

## 9. Saving and continuing

- `Main.qml` owns the game, saving and page changes. After every turn `keep()`:
  `saveFailed = !storage.save(JSON.stringify(match), summary, SCHEMA)`
- The summary is public: most important first, short, never anything secret. The card shows at most two lines.
- `start(resume)` handles every `status`:

| Status | Behaviour |
| --- | --- |
| `ok` | check, continue |
| `sicherung` | continue and point it out visibly |
| `leer` | new game |
| `defekt` or unusable content | report it, then new game. Never a crash |
| 
euer` or `schema` larger than your own | overwrite nothing, ask: "Back to library" or "New game" |

- New field in the save: increase `SCHEMA`, keep reading older saves, update the validation. Keep published saves as test data.
- Show notices ("damaged", "not saved") on every start path and every page, also after "New game".
- Retry a failed save on `conceal()` and before leaving.
- Do not save slider values while dragging. `JSON.stringify` of large saves is more expensive than the rules.
- Settings, names and statistics go to `storage.storeSettings()`; they survive a new game. Limit per file 4 MB.
- The tablet's clock can jump: never derive an order from time alone.
- `slots: true` only for several concurrent games. Then `start(false)` and `restart()` must not delete any other one.

## 10. Secrets

Only for hidden information. Example: NORDLOT.
- The rules provide `publicView()` and a view for the entitled player. The interface never receives the whole state.
- Before switching to the other player, show a neutral page, then `cleaner.clean("secret", next)`. `secret: true` as long as anything secret is visible. `conceal()` hides it immediately.
- Reveal nothing through `summary`, log, undo, preview, hint or computer opponent, including hidden stacks.

## 11. Computer opponents

- MUST: compute in a `WorkerScript`, in short slices. The interface requests each slice. That way pause and return remain possible at any time.
- SHOULD: limit slices by number of tasks (LANDMARKS) rather than by time (chess, 400 ms). With a time limit, the move depends on the load and tests become flaky.
- MUST: use only information the opponent is allowed to know. Only legal moves, checked by the same rules.
- Pass along a job number (`job`) and discard outdated answers. `conceal()` stops, `reveal()` resumes.
- Minimum time before the answer (900 to 1200 ms), so that the move is noticeable. As a property `pace`; tests set it to 0.
- An upper limit for the whole move with a simple fallback move in case the worker does not answer.
- Measure strength, do not estimate it: each level clearly beats the one below, but not always. The easiest must be beatable for beginners.
- Measured on the Paper Pro (chess): start 0.3 s, answer mostly about 1 s, strongest level 5 to 7.4 s.

Examples: `rules/worker.mjs` and `Main.qml` in chess and LANDMARKS.

## 12. Existing games as templates

| | NORDLOT | SUMMIT CHESS | LANDMARKS | IRON WALL | WASTELAND |
| --- | --- | --- | --- | --- | --- |
| ID `ch.paperhub.…` | 
ordlot` | `schach` | `landmarken` | `panzerschlacht` | `oedland` |
| Type | Battleship | Chess against the computer | Lay tiles and build | Artillery duel | Role-playing game with expeditions and tactical combat |
| Format, players | landscape, 2 | portrait, 1 | portrait, 1–4 | landscape, 2 | portrait, 1 |
| Needed in particular | hidden fleets, handover, thorough cleaning | worker, six levels, tapping and dragging | several games, zoom, undo, statistics, rules sheet, many PNGs | computed physics, destructible terrain in tiles, best-of | many pages and lists, weapons built from layers, four profiles, enemies in the worker, about 1220 PNGs |
| Template for | secrets, notices on loading, landscape | input, computer opponent | large games, `balance.mjs`, storage checks | aiming, sliders, Canvas | lists with filter and comparison, equipment, long saves, grid combat |
| Documentation | `NORDLOT.md` | `SUMMIT-CHESS.md` | `LANDMARKS-STRUCTURE.md` | `IRON-WALL.md`, `IRON-WALL-CAMPAIGN.md` | `WASTELAND.md` |

Status on 30.12.2026 in the project: the LANDMARKS expansion is complete (version 1.1.0, instructions in `LANDMARKS.md`), IRON WALL is integrated (version 1.3.0 with campaign), WASTELAND is integrated (version 1.1.0). What is under `modules/` is authoritative.

**Turning Stones** (`ch.paperhub.wendestein`, version 1.2.0, portrait, two players) is another example of a shared board. It shows the optional rotation of the upper display, move confirmation, undo from both sides, series and a move archive with profiles in the settings. See [TURNING-STONES.md](TURNING-STONES.md).

**Tidal Watch** (ch.paperhub.wattwache, version 1.2.0, portrait, one player) shows a minesweeper field with four neighbours and a local leaderboard per level. See [TIDAL-WATCH.md](TIDAL-WATCH.md).

**Solitaire** (`ch.paperhub.solitaer`, version 1.2.0) shows a Klondike card game for one player. Whole columns are tap targets, the matching run of cards determines the destination. See [SOLITAIRE.md](SOLITAIRE.md).

**Sudoku** (`ch.paperhub.sudoku`, version 1.0.0, portrait, one player) shows a logic game with direct pen input and a number pad, three difficulty levels, undo and separately stored statistics. See [SUDOKU.md](SUDOKU.md).

## 13. Code and tests

**Rules**
- `rules/*.mjs` knows neither QML nor the display. The random seed and the time come in from outside, and the seed is saved. The same save and the same move always give the same result. State is pure JSON.
- `apply(state, action)` returns a new state or an error with a reason and changes nothing on error. Screens receive views and emit signals.
- All balance numbers in one place. Measure balance with many simulated games.

**JavaScript in Qt 6.10.3** (checked on the PC). Node accepts more, so problems only show up in QML.
- Missing: `{...a}` and object rest, `??=`, class fields, `catch {` without a variable, `async/await`, BigInt, `at flat flatMap findLast replaceAll trimEnd`, `Object.fromEntries`, `Object.hasOwn`, `structuredClone`, `setTimeout`, `Intl`, lookbehind, named groups, `\p{…}`.
- Forbidden: `WeakMap`. It makes Qt crash during garbage collection (reproduced on the PC).
- Works: array spread, `?.`, `??`, `Object.assign/keys/entries/values`, `includes`, `padStart`, template strings.
- `sort` is **not stable** in Qt, but it is in Node (demonstrated from 5 equal elements). Always resolve ties yourself, otherwise the computer plays differently in Node and on the tablet. `Math.exp` and `Math.pow` can differ in the last digit.
- Do not use in the module: `console.*`, `print`, `Host.note`, `qsTr`, `XMLHttpRequest`.

**Mandatory tests**
- `tests/rules/<game>*.test.mjs`: rules, legal and illegal moves, end of game, saving and loading again, damaged saves.
- `tests/qml/tst_<game>.qml` on `ShellCase`: first game, continuing, all statuses from section 9, save errors, pause during the computer's move, restart, rematch, long names, layout. Template `tst_schach.qml` (with worker) or `tst_solitaer.qml`.
- `tst_layout.qml`, `tst_secrecy.qml` and `language.test.mjs` check the pages and files of NORDLOT, **not** a new game automatically. Take over the layout check from `tst_landmarken.qml` (`look()` and 
oProblems()`).

```powershell
node --test (Get-ChildItem tests\rules\<game>*.test.mjs).FullName
powershell -ExecutionPolicy Bypass -File tools\test-ui.ps1 -Test tst_<game>.qml
powershell -ExecutionPolicy Bypass -File tools\shot.ps1 -File <file> -Out <temp>\image.png
node tools\pack-module.mjs modules\ch.paperhub.<game> dist
```

`tools\build.ps1` runs all tests and packs the games under `modules/`.

**What the PC does not prove**: the double-tap lock (`Input.hold` is only a counter in the mock), Marker and palm, colours, ghosting, speed. In the report and in `TEST-STATUS.md`, keep these apart: PC, mock, tablet without display, real display, open.

## 14. Failure patterns

| Failure pattern | Cause and remedy |
| --- | --- |
| Almost all interface tests fail at once | A QML warning counts as an error, for example `… is used before its declaration`. Put the declaration before the use |
| `QObject::connect(QJSEngine, QtObject): invalid nullptr parameter` | Harmless, comes from the worker. Exempt it in `init()` as in `tst_schach.qml` |
| Tests run into time limits | PC under load. Repeat individually with `-Jobs 2`, and only then count it as a failure |
| The computer move or advice does not arrive in the test, for example "Der Rat bleibt aus" | On Windows the worker computes with the lowest priority and does not get its turn on a busy PC. Repeat individually, change nothing in the game |
| `Cannot override FINAL property` or `Final member left is overridden` | A property or signal is named like an anchor line of `Item` (`left`, `right`, `top` …). Name it differently |
| Error when leaving a page | The game was set to 
ull` before the page change. Change the page first |
| A page briefly shows mixed data | Bindings update one after another. Pass related values as one object |
| `Repeater.itemAt()` returns 
ull` | Not yet present during construction |
| Bold text smears, only on the tablet | From `font.weight: 700` Qt additionally emboldens. PaperHub 1.1.0 switches this off. In games, set only the `wght` axis (section 5) |
| A tile shows old content | The check key only covers a number. Include the content |
| A page change takes long with many images | Relative image addresses bypass Qt's cache. Resolve `Qt.resolvedUrl("art/")` once and prepend it. Do not use `sourceSize` together with `anchors.fill`, that loads three times: set position and size directly |
| Umlauts in `.ps1` are broken | Windows PowerShell 5.1 needs UTF-8 with BOM |
| SSH reports `Permission denied` | Check the SSH user and password under "GPLv3 Compliance", see [Installation](../README.md#installation) |
| `ph` not found | Full path `/home/root/paperhub/games-platform/ph` |
| Installation rejected | PaperHub is still running, or the message names the module error |

## 15. Acceptance

- [ ] Rule and interface tests passed, failures named honestly
- [ ] Every page viewed at original size, in colour and in greyscale
- [ ] Banner viewed at 260 × 182
- [ ] A whole game played by tapping only
- [ ] Tapped every button twice quickly in the same place: nothing unintended
- [ ] Interrupt and continue on every page, also during the computer's move
- [ ] The longest names and texts fit
- [ ] A new user would get through the first game without instructions
- [ ] Module packed, `docs/<GAME>.md` and `docs/TEST-STATUS.md` updated
- [ ] Existing games and library unchanged
- [ ] Checks still open on the device named

Afterwards, extend section 12 here. Add new failure patterns, delete obsolete ones.
