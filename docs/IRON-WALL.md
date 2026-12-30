# IRON WALL

Turn-based artillery game: a single-player campaign and a duel for two on one tablet. PaperHub module `ch.paperhub.panzerschlacht`, title "IRON WALL", version 1.4.0, landscape 2160 × 1620. This file describes the duel, the rules of the battlefield and the shared parts. The campaign is in [`IRON-WALL-CAMPAIGN.md`](IRON-WALL-CAMPAIGN.md). The ID starts with "p" so that NORDLOT stays at the top of the library.

Contents: [1 How to play](#1-how-to-play) · [2 Rules and values](#2-rules-and-values) · [3 Structure](#3-structure) · [4 Interfaces](#4-interfaces) · [5 Extending](#5-extending) · [6 Generating images](#6-generating-images) · [7 Tests](#7-tests) · [8 Balance](#8-balance) · [9 Verification status](#9-verification-status) · [10 Known limitations](#10-known-limitations)

## 1. How to play

Two tanks stand on a destructible battlefield. Whoever destroys the other wins the round. In the game, "Game rules" (setup and battle) shows the same information on three sheets: sequence, arsenal, lands. "Back" at the top left leads to where you came from.

**Setup.** Sheet 1: game mode, name, tank, colour and emblem for both. Sheet 2: land with preview, "Roll again" for a different battlefield, rounds, who starts, wind, permitted ammunition, supply, abilities, aiming aid and how the shot is shown. The preview shows exactly the battlefield of the first round. "Start game" is at the bottom right on both sheets, "Back" to the start page at the top left, "Game rules" at the top right. The way to the game library is from the start page. A saved duel is kept.

| Mode | Rounds | Wind | Supply | Abilities |
|---|---|---|---|---|
| Classic duel | 1 | weak | normal | without |
| Best of 3 | 3 | medium | normal | with |
| Best of 5 | 5 | medium | normal | with |
| Scarce ammunition | 1 | weak | scarce | without |
| Special forces | 1 | strong | normal | with |
| Random battle | 1 | drawn by lot | normal | with |

The random battle also draws the tanks by lot and sets the land to "Random". A mode is only a preselection; every setting can be changed afterwards.

**A turn.**
1. **Drive** (optional): drag horizontally on your own tank or tap ◀ ▶ (20 metres per tap). While dragging, a ghost image appears at the destination, along with the distance and, if the drive costs something, the damage.
2. **Ammunition and ability** (optional): both open a panel above the control console. Tapping loads an ammunition type; the panel stays open until "Close". An ability is first selected and then triggered with "Use".
3. **Aim**: drag above the ground, the barrel follows the finger. − and + change by 1°, "flatter" and "steeper" by 10°, the button in between turns the barrel to the other side. The golden dots show the start of the trajectory.
4. **Power**: slider or − and +, 10 to 100.
5. **Fire**: "Fire" only arms the shot. Then "Confirm shot" and "Cancel" appear in the header of the console, in a different place from "Fire". Every change to the aim disarms again. If "Fire immediately" is set to "On" in the settings, "Fire" shoots at once.

**Settings** (`screens/SettingsSheet.qml`, since 1.2.0) can be reached from the main menu, from the duel's game rules and in the campaign under "Mission". "Fire immediately" applies to duel and campaign and is off by default. The page shows this single setting, with which the second step before the shot can be switched off.

A tap alone changes nothing: aiming and driving only count from 16 pixels of movement. Dragging back to the starting point or pulling the finger into the console takes the movement back. No drag begins in the soil below the turret, so a hand can rest there.

After the shot it is the other player's turn. Trajectory, impact and damage remain visible until they aim or drive. After the last shot of a round, the battlefield remains visible until someone taps to continue.

## 2. Rules and values

One unit of the world is called a "metre" in the texts and is two pixels wide.

**End of a round.** A tank is destroyed, or after 60 turns (`TURN_LIMIT`, both together) whoever has proportionally more hit points wins. If both are destroyed or it is a tie after 60 turns, the round is replayed, at most twice. After that, the higher damage of the whole match decides, otherwise a draw of lots. Best of 3 needs two round wins, Best of 5 three.

**Whoever starts** begins the round with 10 fewer hit points (`STARTER_HANDICAP`). Whoever loses a round starts the next one. On a replay and on a rematch, the other player starts.

**At the start of a round**, both barrels are at 50° towards the opponent, power at 50, on the moon at 30. Supplies and abilities are full again.

### Tanks (`rules/tanks.mjs`)

| | Lynx | Boar | Wisent | Crane |
|---|---|---|---|---|
| Role | light and agile | balanced | heavily armoured | artillery |
| Hit points | 88 | 100 | 118 | 96 |
| Armour (damage −) | 0 % | 5 % | 10 % | 0 % |
| Fuel per round | 420 | 300 | 200 | 160 |
| Drive per turn | 130 | 90 | 55 | 40 |
| Maximum slope | 38° | 34° | 30° | 28° |
| Damage to opponent | × 1.17 | × 1.00 | × 0.82 | × 1.08 |
| Effect radius and crater | × 1.00 | × 1.00 | × 1.00 | × 1.12 |
| Preview (share of range) | 22 % | 22 % | 22 % | 35 % |

Driving costs 1 fuel per metre, uphill an additional 2.2 per metre of height. No tank drives steeper than the smaller of its slope limit and the land's grip angle. It stops before obstacles, the other tank and a chasm. If it stands steeper than the grip angle, it slides down. A fall from 16 metres of height upwards costs `(height − 16) × 0.5`, at most 40 hit points.

### Ammunition (`rules/arsenal.mjs`)

| ID | Name | Direct hit | Proximity up to | Radius | Crater | Supply | scarce | Special feature |
|---|---|---|---|---|---|---|---|---|
| `standard` | Standard shell | 30 | 20 | 42 | 26 | ∞ | 8 | always allowed |
| `spreng` | Explosive shell | 30 | 34 | 72 | 42 | 3 | 2 | |
| `mehrfach` | Multiple shell | 13 | 9 | 32 | 17 | 3 | 2 | three shells, ± 3° |
| `abprall` | Ricochet shell | 32 | 19 | 40 | 24 | 3 | 2 | up to three bounces |
| `bohr` | Drilling shell | 36 | 24 | 44 | 32 | 2 | 1 | digs 70 through earth, 30 through rock |
| `gelaende` | Terrain charge | 20 | 18 | 80 | 74 | 2 | 1 | |
| `streu` | Cluster shell | 8 | 6 | 34 | 14 | 2 | 1 | five charges from the apex. If it hits before that: 26 / 18, radius 44, crater 26 |
| `rauch` | Smoke shell | 0 | 0 | 70 | 0 | 2 | 1 | cloud for two opposing turns |

Area damage falls off evenly from the edge of the tank to 0 at the radius. A direct hit counts only as a direct hit, not additionally as area damage. Self-inflicted fire does damage: armour counts, shield and the cannon's factor do not. Whoever stands in smoke has no aiming aid, and the shot deviates by up to ± 4° and ± 8 % power. If no damaging ammunition is left, the tank receives a standard shell.

### Abilities

Each once per round, at most one per turn.

| ID | Name | Effect | ends the turn |
|---|---|---|---|
| `reparatur` | Repair kit | + 28 hit points, at most up to the maximum | yes |
| `schild` | Protective shield | halves direct hits and area damage in the next opposing turn, not the fall | no |
| `treibstoff` | Extra fuel | + 120 fuel, + 60 metres in this turn | no |
| `verlegung` | Emergency relocation | to a free, safe spot in your own half, at least 120 metres away | no |
| `verstaerkung` | Terrain reinforcement | wall, 16 wide and 42 high, 58 metres in front of the tank | no |

Relocation and wall are refused if there is no room. In that case nothing is used up.

### Lands (`rules/lands.mjs`)

| ID | Name | Gravity | Wind | Grip angle | Hazard at end of turn |
|---|---|---|---|---|---|
| `alpen` | Alpine mountains | 100 % | × 0.8 | 38° | |
| `arktis` | Snowy Arctic | 100 % | × 1.4 | 22° | |
| `wueste` | Desert | 100 % | × 1.0 | 33° | |
| `stadt` | Abandoned industrial city | 100 % | × 0.7 | 38° | |
| `huegel` | Green hill country | 100 % | × 1.0 | 36° | |
| `vulkan` | Volcanic landscape | 100 % | × 0.8 | 34° | lava, 14 |
| `fjord` | Nordic fjords | 100 % | × 1.2 | 35° | water, 10 |
| `mond` | Moon surface | 40 % | none | 40° | |

"Random" picks a different land every round. The hazard only hits the tank whose turn is ending, and never once the round is already decided.

**Wind**: integer from −10 to 10, negative to the left. Limit per setting off / weak / medium / strong: 0 / 3 / 6 / 10, times the land's wind factor, at most 10. It changes by at most 2 per turn.

### Terrain (`rules/terrain.mjs`)

World 1080 × 520 units, y grows downwards, 540 columns of 2 units each. A column is a list `[top, bottom, material]`, at most 12 segments, always bedrock at the very bottom.

| No. | Material | Share of the crater | Behaviour |
|---|---|---|---|
| 1 | `SOIL` earth, sand, snow, ash | 100 % | falls and slides down |
| 2 | `ROCK` rock | 60 % | holds as long as connected |
| 3 | `ICE` ice | 100 % | holds as long as connected |
| 4 | `MASONRY` buildings | 80 % | holds as long as connected |
| 5 | `STEEL` bridge | 75 % | supports itself over any distance |
| 6 | `WALL` terrain reinforcement | 45 % | holds as long as connected |
| 7 | `BEDROCK` bedrock | 0 % | indestructible |

Everything except steel breaks if the nearest support is more than 60 columns away.

## 3. Structure

```
modules/ch.paperhub.panzerschlacht/
  manifest.json
  Main.qml          start page, duel, storage, locks, cleaning of the display
  Campaign.qml      campaign: profile, path through the pages, battle, enemies in their own computing thread
  rules/            pure computation without QML, same result everywhere
    det.mjs         sin, cos, atan2, randomness and noise without Math.sin and Math.random
    terrain.mjs     columns, craters, sliding
    lands.mjs       lands
    generate.mjs    battlefield from land and seed
    tanks.mjs       tank types, hit area, driving, sliding, falling
    arsenal.mjs     ammunition and abilities
    ballistics.mjs  flight and raw damage
    match.mjs       the match, only interface to the display
    campaign/       campaign rules: profile, missions, battle, enemies, trading
  screens/          Setup, Battle, Round, Final, RulesSheet, campaign/ with the campaign pages
  parts/
    Field.qml, FieldMath.mjs           playing field, input, conversion and placement of the labels
    TerrainTile.qml, terrainpaint.mjs  twelve tiles of 180 pixels, each with its own check number
    FieldTexture.mjs, FieldWeave.mjs, FieldDecor.mjs   patterns, hatching, trees and other accessories
    Backdrop, TankView, ShotLayer, FieldBurst, FieldCloud, FieldDots, FieldTag
    BattleConsole, AmmoPicker, TrayTile, PowerSlider, PlayerPanel, WindGauge   controls in battle
    PlayerSheet, Segment, TankPortrait, VersusTable, WinnerStage               other pages
    palette.mjs     colours per land, also used by the image generators
    ui.mjs          colours, emblems, game modes, words
    campaign/       building blocks of the campaign, the header of style.mjs describes them
  art/              66 SVG files of the duel, two symbols for enemies, campaign/ with icons, map and scenes
tools/eisenwall-art/         generates art/
tools/eisenwall-balance.mjs  measures the balance
tests/rules/eisenwall-*.test.mjs, tests/qml/tst_eisenwall*.qml
```

**Course of a shot.** The rules compute the shot immediately and completely, then it is saved. With "still", the result appears in a single screen update. With "Steps", trajectory, impact and result follow at intervals of 600 ms. Pause, sleep or leaving in the middle of it shows the result afterwards.

**Locks against double tapping** (`Input.hold`): 500 ms on turn change and page change, 1500 ms at the end of a round. With "Fire immediately" it is 1000 ms on a turn change in the duel, because a second tap on "Fire" would otherwise already shoot for the other player. `still()` restarts the lock with the next frame shown, so that it does not run out while painting. In addition, `fire(turn)` rejects every shot for a past turn.

**Saving.** Drive, ability, shot and round change immediately. Angle, power and ammunition 2 s after the last change; immediately on leaving, on pause and before sleep. A failed attempt is reported and retried.

**Cleaning the display** after every eight turn changes (`washAfter` in `Main.qml` and `Campaign.qml`), on every change of page, sheet, tab and paged sheet, and at the start of a match or round. After that, `Input.hold` briefly locks input.

**E Ink.** No animation, no recurring timer. Only tiles in the changed area repaint. A player's colour always appears together with emblem, name and field marking on the tank, so that greyscale is enough.

## 4. Interfaces

### Match (`rules/match.mjs`)

```js
SCHEMA, STARTER_HANDICAP, TURN_LIMIT, COLORS, EMBLEMS
readWish(raw)            // valid settings from arbitrary data
createMatch(wish, seed)  // new match, never throws
restoreMatch(payload)    // match from serialize() or null
```

Settings:

```js
{ names: ["", ""], tanks: ["keiler", "keiler"], colors: ["rot", "blau"], emblems: ["baer", "adler"],
  land: "zufall" | id, rounds: 1 | 3 | 5, first: 0 | 1 | -1 (draw of lots), wind: 0 .. 3,
  scarce: false, skills: true, ammo: [ids], preview: true, show: "still" | "schritte" }
```

The same file also holds `direct` (fire immediately, missing = off) and `campaign`.

Actions answer with `{ ok, reason, message, report? }`. With `ok: false`, nothing has changed.

| Method | Effect |
|---|---|
| `view()` | frozen view, the same object until something changes |
| `terrain()` | `{ revision, columns, dirty, origin }`, read only. `origin` = top edges at the start of the round |
| `reachable()` | `{ from, to }`, range of the possible drive |
| `forecast(x)` | consequences of a drive, without driving: `{ x, y, tilt, slid, fall, danger, stop }` or null |
| `drive(x)` | drives as close to x as possible |
| `aim(angle)`, `charge(power)` | integers, 0 to 180 (0 right, 90 up) and 10 to 100 |
| `load(id)`, `useSkill(id)` | ammunition, ability |
| `preview()` | points of the first flight segment `[x0, y0, x1, y1, …]` |
| `fire(turn)` | shoots, `turn` must be `view().turn` |
| `nextRound()`, `rematch(seed)` | next round, rematch |
| `serialize()`, `summary()` | saved game, summary for the library |

View:

```js
{ phase: "zug" | "runde" | "ende", turn, active, opener, round, rounds, needed, score: [0, 1],
  land, gravity, wind, hazard: null | { kind, level, damage }, decor, clouds: [{ x, y, r, left }],
  tanks: [{ name, type, color, emblem, x, y, tilt, angle, power, ammo, hp, maxHp, fuel, maxFuel, reach,
            alive, shield, danger, stock, skills, smoked }],
  skillUsed, last, shot, limit, turnsLeft, result: null | { winner: 0 | 1 | -1, reason: "zerstoert" | "punkte" | "beide" },
  stats: [{ shots, hits, damage, rounds, best }], roundStats: [{ shots, hits, damage, hp }], wish }
```

`last` is the report of the last action, `shot` that of the last shot. `danger` is the hit points that the location costs at the end of the turn.

Report:

```js
{ kind: "schuss" | "fahrt" | "faehigkeit", by, turn, ammo, skill, angle, power,
  paths: [[x, y, …], …], bursts: [{ x, y, r, kind }], changed: [from, to] | null,
  damage: [{ player, amount, cause: "direkt" | "flaeche" | "sturz" | "gefahr", x, y }],
  moved: [{ player, fromX, fromY, x, y }], text }
```

Randomness is never carried forward: every value comes from `hash(seed, zug, zweck)`. A resumed match therefore continues the same way.

### Playing field (`parts/Field.qml`, 2160 × 1040)

If the campaign sets `look` on a unit, `rich` applies: then `UnitsLayer` and `TagsLayer` draw instead of the two tanks of the duel, labels avoid the flags of structures (`flagBox`, `POLES` in `FieldMath.mjs`), and driving only reacts from 5 pixels of change. In the duel, none of this is active.

Inputs: `view`, `terrain`, `range` (from `reachable()`), `preview`, `ghostX` (drive destination or −1), `toll` (damage of the planned drive), `stage` (0 finished, 1 trajectory, 2 impact), `aiming`, `locked`. Signals: `aimed`, `aimFinished`, `driveAimed`, `driveFinished`, `driveCanceled`. Set `terrain` only once the field is built (`built` in `BattleScreen` and `SetupScreen`).

## 5. Extending

Always append new entries at the end of the lists. Then run all tests from section 7. The test "die Bedienung kennt alles, was die Regeln anbieten" (the controls know everything the rules offer) and the test of the drawings report forgotten places.

**Land**
1. `rules/lands.mjs`: entry in `LANDS`, accessories in `DECOR`.
2. `rules/generate.mjs`: build function, entry in `BUILDERS` and in `START_SPAN`.
3. `parts/palette.mjs`: colours. New accessories additionally in `parts/FieldDecor.mjs`. Grass on earth: condition in `parts/terrainpaint.mjs`.
4. `parts/ui.mjs`: short name in `LAND_NAMES`.
5. Background in `tools/eisenwall-art/landschaften-szenen.mjs` (`SCENES`), selection image in `landschaften-klein.mjs` (`THUMBS`).
6. Space: the grid in `SetupScreen.qml` and the "Lands" sheet in `RulesSheet.qml` are full with eight lands.

**Tank**
1. `rules/tanks.mjs`: entry in `TANKS`.
2. `tools/eisenwall-art/panzer-fahrzeuge.mjs`: ID in `TYPES`, drawing and barrel. Turret centre at (144, 64), ground = bottom edge.
3. Space: the selection in `PlayerSheet.qml` is built for four tanks.
4. `node tools/eisenwall-balance.mjs panzer`.

**Ammunition**
1. `rules/arsenal.mjs`: entry in `AMMO`. Possible without new code: `fan`, `bounces`, `drill`, `split` with `whole`, `harmless`. Other behaviour belongs in `rules/ballistics.mjs`.
2. `parts/ui.mjs`: `AMMO_ORDER` and short name in `SHORT`.
3. `tools/eisenwall-art/panzer-symbole.mjs`: icon `ammo-<kennung>`.
4. Space: `slots` in `AmmoPicker.qml`, the grid in `SetupScreen.qml` and the "Arsenal" sheet are full with eight types.
5. `node tools/eisenwall-balance.mjs strategie`.

Caution with matches in progress: `restoreMatch` requires exactly the IDs from `AMMO` and `SKILLS` in the supplies. After a new ammunition type or ability, old saved games are therefore considered unreadable as long as nobody adds a conversion.

## 6. Generating images

```powershell
node tools\eisenwall-art\landschaften.mjs          # 8 backgrounds, 9 selection images. Also: land, thumb, alpen …
node tools\eisenwall-art\panzer.mjs                # tanks, barrels, wreck, emblems (also those of the enemies), icons, title image
```

Both write directly to `modules/ch.paperhub.panzerschlacht/art`. The same call produces the same files. They abort on disallowed SVG elements, invalid numbers or files that are too large (background 60 KB, others 20 KB, title image its own limit in the generator).

| File | Size | Note |
|---|---|---|
| `land-<land>.svg` | 2160 × 1040 | without terrain |
| `thumb-<land>.svg` | 480 × 300 | also `zufall` |
| `tank-<typ>-<farbe>.svg`, `wreck.svg` | 304 × 176 | drawing 288 wide with 8 margin, without barrel |
| `barrel-<typ>.svg` | 136 × 32 | pivot (0, 16) |
| `emblem-…`, `ammo-…`, `skill-…` | 96 × 96 | |
| `preview.svg` | 1500 × 900 | important content in the middle, banner 260 × 182 |

## 7. Tests

Environment for Qt on the PC as described in `BUILD.md` (`$env:PAPERHUB_TC`).

```powershell
node --test (Get-ChildItem tests\rules\eisenwall-*.test.mjs).FullName   # rules, 287 tests
tools\test-ui.ps1 -Test tst_eisenwall_feld.qml -Jobs 2                   # playing field
tools\test-ui.ps1 -Test tst_eisenwall.qml -Jobs 2                        # duel: all controls in the shell
tools\test-ui.ps1 -Test tst_eisenwall_kampagne.qml -Jobs 2               # campaign: complete flows in the shell
# individual campaign pages: tst_eisenwall_{baukasten,einsatz,fortschritt,garage,gefecht,haendler}.qml
node tools\pack-module.mjs modules\ch.paperhub.panzerschlacht dist       # package
```

On a busy PC, the rule tests take six to ten minutes, all the controls around ten minutes.

```powershell
node tools\eisenwall-balance.mjs start 150      # starting advantage per land
node tools\eisenwall-balance.mjs panzer 100     # every tank against every other
node tools\eisenwall-balance.mjs strategie 100  # preferred ammunition
```

## 8. Balance

Measured with computer players on the PC. The 95 % range in square brackets. People aim differently, so this is an approximation.

**Final state, re-measured on 28.12.2026**
- Starting advantage, two computer players zeroing in, 1200 rounds: whoever starts wins 49.7 % [46.8 to 52.5]. Per land (150 rounds, about ± 8) 41.3 % (fjords) to 55.3 % (Alps).
- Average round length per land 18 to 25 turns. 37 of 1200 rounds ended on points.
- Tank against tank, 100 rounds each (about ± 10): 49 to 57 %. In this sample the Crane lost against Lynx (44 %) and Boar (43 %), both within the range.

**Measured during development, before the last change to the starting power**
- Starting advantage 48.0 % [46.6 to 49.4] in 4800 rounds, without the deduction of 10 hit points 59 %.
- Tank against tank 45.6 to 52.8 %, 320 rounds each.
- Preferred ammunition against standard only, 960 rounds each, about ± 3: used deliberately, Explosive 55 %, Ricochet 55 %, Drilling 59 %, Multiple 56 %, Terrain 49 %, Smoke 54 %. Relocation 55 %, Shield 63 %.
- The same setting in every round hits in at most 31 to 47 % of rounds, depending on land and measurement. The starting position itself hits in 0 to 2 % (60 rounds per land, final state).

## 9. Verification status

**Verified on the PC** (Windows, Qt 6.10.3, software renderer)
- Rules, playing field and controls with the tests from section 7: aiming, driving, double tapping, every setting, every mode, resuming from every phase, corrupt and newer saved games, save errors, pause and sleep in the middle of a shot, longest names, random matches.
- The shell with the new module: `tst_library`, `tst_layout`, `tst_resume`, `tst_flow`.
- Preview after 16 changes of land and dice: no difference from a freshly built preview.
- All pages, all eight lands and the card in the library viewed as images in colour, a selection in greyscale.
- Both image generators produce exactly the existing files: 66 of the duel, plus `emblem-tanne` and `emblem-flocke` for campaign enemies.
- 1.1.0 against 1.0.0: the same random matches played step by step with both rule versions; reports, views and saved games were identical (369 matches, 26 865 steps, 29.12.2026). Every save from 1.0.0 could be read in 1.1.0.

**Measured on the Paper Pro, without display** (28.12.2026, final state 1.0.0, installed program with software renderer, everything in `/tmp`, removed afterwards)

| Operation | Time until the finished frame |
|---|---|
| Start the game | 2.8 s |
| Start a match | 1.3 to 2.2 s |
| Change the angle | 20 to 25 ms |
| Shot "Steps" | 1.6 to 1.9 s, of which 1.2 s intentional |
| Shot "still" | 0.3 to 0.4 s |
| Open sheet 2 | 1.9 s |
| Change land, roll again | 0.9 to 1.1 s, 0.5 to 0.8 s |
| Continue | 1.6 s |

- Saving 37 ms, saved game 37 KB. Memory at most 206 MB for the whole program.
- With the compiled `GameStorage`: saved game identical after leaving, settings (names, tanks, colours, emblems, ammunition) identical after restart.
- `--modul-testen` accepts the package. Rendered images of the Alps and the city viewed, correct.
- The time the display itself needs to flip is not included.

**Still open on the Paper Pro**
- Lock times 500 and 1500 ms, cleaning after eight turn changes and when paging (not flashing too often), ghosting on the playing field
- Movement thresholds 16 pixels (field) and 12 pixels (power slider) with finger and Marker, heel of the hand on the soil
- Colours: pale background and accessories, golden dots on a light sky, six player colours side by side
- `tests/core` with the new module: the compiler is missing on the PC
- A complete match between two people

## 10. Known limitations

**Alignment with the [game guidelines](GAME-GUIDELINES.md) (1.3.0).** Menus, pages, sheets, labels and the arrangement of the controls were changed.
- "Back" at the top left and "Pause" at the top right are 300 × 116 in size and in the same place on every page, also in battle. "Back to library" is at the top right (start page and award ceremony).
- "Start game" bottom right, "Game rules" as the only name, "Person 1" and "Person 2" as placeholders, "Close" on the panels. After the duel "Rematch", after a campaign mission "Play again".
- "Start game" ends at x 1828 and not at the edge, because on the following page "Fire" lies from x 1848. Under the button there are only the power controls, under its middle the number, which accepts no tap. A second tap never shoots and arms nothing, even with "Fire immediately"; at the edge of the area it can change the power if it arrives after the lock. It is not possible to have nothing at all underneath at the bottom without rebuilding the battle console. "New game" at the award ceremony is therefore 400 wide and ends before this button.
- Notices are placed below the header with a symbol and frame (setup, round and winner page, settings). The save error stays visible even during the enemy turns and alongside other messages.
- The settings file carries `schema: 1`. Version 1.1.1 still reads it. A file with a higher number is not overwritten; the campaigns then stay closed.

**Deliberate deviations**
- The corner buttons start at y 16 instead of 40 to 60. The campaign's header bar is 148 high and the content starts right below it: from y 40, a button 116 high would have no room. In return, they are in the same place on all pages.
- The densely filled campaign pages are built with a margin of 40 and have not been rebuilt to 60.
- "Fire immediately" and the settings page with only this setting, at the user's request.
- The paging buttons (200 × 104) and the buttons in the battle consoles keep their dimensions.
- "Mission" and "Opponent" in the battle header are 140 instead of 150 wide, so that "Pause" has room with 300. The "Reinforcement" label there is therefore on two lines.
- `Key` with radius 14, own colours and buttons instead of `ActionButton`.
- Further deviations of the campaign: [`IRON-WALL-CAMPAIGN.md`](IRON-WALL-CAMPAIGN.md), section 16.

- The protective shield is the strongest ability (63 %).
- The terrain charge is weaker than the standard shell in volcano, fjords and on the moon (38 % each with only 120 rounds). The cause has not been investigated.
- A shot in steps takes at least 1.2 s because of the display. "Show shot: still" avoids that.
- In a narrow lava or water depression, a tank can get stuck. Emergency relocation helps; without abilities, only shooting.
