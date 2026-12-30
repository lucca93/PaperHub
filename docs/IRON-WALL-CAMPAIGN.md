# IRON WALL Campaign: design and implementation status (version 1.3.0)

Extension of the module `ch.paperhub.panzerschlacht`. Existing game: `IRON-WALL.md`. Rules for all games: `GAME-GUIDELINES.md`.
This design fixes the division into parts and the interfaces. Where numbers are missing, the person in charge decides and enters them into the data. Anyone who has to change an interface reports it in their result and adds it here.

`M` = `modules\ch.paperhub.panzerschlacht`. Paths without `M` are relative to `M`.

## 1. Principles

1. **The two-player duel stays unchanged**: `rules/match.mjs`, its saved games, results, flows and graphics. Shared files (`ballistics`, `tanks`, `terrain`, `generate`, `lands`, `Field.qml` …) may be generalised if the duel afterwards computes bit-identically and looks the same. `AMMO`, `SKILLS`, `TANKS`, `LANDS` keep exactly their entries.
2. **Turn-based and deterministic.** Randomness only from `hash(seed, zug, zweck)`. No `Math.random` in `rules/`. No `Math.sin`; use `det.mjs` instead.
3. **Data before code.** Vehicles, components, shells, enemies, missions, skills and awards are lists of pure data. A new entry needs no new code as long as it uses existing effects. Every list has a test that checks all references.
4. **Every value has an effect.** No component, no skill, no attribute without a measurable consequence in battle or in the economy. No placeholders, no button without a function.
5. **Computer opponents play by the same rules**: same actions, same spread, same wind, only visible information. Strength comes from better decisions and better equipment, never from hidden bonuses.
6. **Fictional and abstract.** Own names, no real vehicles, manufacturers, states, conflicts or national insignia.
7. **No getting stuck.** Standard shells and an emergency repair are free. Even without money, a mission can always be played.

## 2. File layout

```
rules/
  ballistics, tanks, terrain, generate, lands   shared, generalised to n units
  match.mjs                                      duel, unchanged
  campaign/
    shells.mjs      shells
    vehicles.mjs    vehicles, classes
    components.mjs  components and slots
    fleet.mjs       computes the values from vehicle + components + skills
    paints.mjs      paint jobs and camouflage patterns (only ID, name, condition)
    perks.mjs       ranks and skill tree
    foes.mjs        enemies, bosses, structures
    missions.mjs    regions, map, missions, buildSetup()
    rewards.mjs     settlement of a mission
    shop.mjs        offers and prices
    awards.mjs      awards, records
    profile.mjs     player profile: create, check, change
    battle.mjs      battle with n units
    ai.mjs          decisions of the computer opponents
    aiworker.mjs    WorkerScript for it
parts/campaign/     building blocks of the campaign pages, tankart/ drawings of the vehicles
screens/campaign/   campaign pages
Campaign.qml        owns the campaign's profile and battle, switches its pages
Main.qml            contract with the shell, start page, duel, saved game
art/campaign/       map, icons, scenes
```

Paths inside the package, including the ID, are at most 100 characters.

## 3. Shells (`shells.mjs`)

```js
SHELLS: [{ id, name, short, note, direct, blast, radius, crater, burst,
           accuracy,          // factor on the spread, 1 = normal, smaller = more accurate
           price, weight,     // francs per shot ("crowns", see 11), weight in the ammunition store
           rank,              // rank from which the trader stocks it
           rarity,            // 'normal' | 'selten' | 'einzigartig'
           calibre,           // 'leicht' | 'mittel' | 'schwer' | 'energie'
           fan, bounces, drill, split, whole, harmless,   // as in arsenal.mjs
           effect }]          // null or { kind, ... } see below
shellById(id)
```

At least 14 types: the eight from the duel (same IDs, own values allowed), plus `splitter`, `emp`, `brand`, `energie` and at least two further ones of its own. `standard` costs 0 and is always available.
Effects (`effect.kind`): `brand` (damage at the end of the next own turns, `amount`, `turns`), `emp` (takes up to `ap` action points in the next turn, but never so many that no shot remains, and blocks all abilities except extinguishing in that turn), `rauch` (cloud), `frost` or something similar only if it differs clearly. The target's resistance (`resist`) reduces `brand`, `emp`, falls and hazard.
Compatibility: a cannon names its `calibres`. Only matching shells can be loaded. `standard` always fits. If nothing at all is left on board, a standard shell arrives every second round as an emergency load.

## 4. Vehicles (`vehicles.mjs`)

```js
CLASSES: [{ id: 'leicht'|'mittel'|'schwer'|'artillerie'|'spezial'|'zukunft', name, note }]
VEHICLES: [{ id, name, klass, role, note, pro, contra,     // one short sentence each
             price, rank, source,      // source: 'laden' | 'beute' (only as a reward), collect: true for collector's items
             base: { hp, armor, resist, force, blast, spread, preview, reach, fuel, climb, ap, cargo, chassis, stability },
             plugs: { neben: 0..1, schutz: 0..2, modul: 1..3 },
             start: { kanone, motor, panzerung, fahrwerk, ketten, ziel, lager, tank },   // basic equipment, counts as owned
             size }]                   // 1 = normal; bosses up to 1.4
vehicleById(id)
```

At least 18 vehicles for the player, all six classes with at least two each, among them at least three collector's items. The four from the duel (Luchs, Keiler, Wisent, Kranich) are among them; the starting tank is Keiler or Luchs, as chosen. No more expensive vehicle is better in all values than a cheaper one (test).

## 5. Components (`components.mjs`)

Eleven slots: `kanone neben panzerung motor fahrwerk ketten ziel lager tank schutz modul`. The eight fixed slots are always occupied; `neben`, `schutz`, `modul` according to `plugs`.

```js
SLOTS: [{ id, name, note, fixed }]
COMPONENTS: [{ id, slot, name, note, grade: 1..4, price, rank, rarity, source, weight, energy, classes: null | [klass],
               effects: { hp, armor, resist, force, blast, spread, preview, reach, fuel, climb, ap, cargo, power, supply, stability, calibres, recoil },
               ability: null | { kind, ... },      // for modul, schutz: an ability in battle
               weapon: null | { ... },             // for neben: values like a shell, plus stock and ap
               look }]                             // ID for the drawing on the tank, see 13
componentById(id)
```

Three budgets create the decisions; all three are visible in the workshop:
- **Weight against engine power**: `load = chassis + components + ammunition`, `ratio = power / load`. Below 1, `reach`, `climb` and fuel efficiency drop continuously; above 1 they rise, up to a limit.
- **Electricity**: the engine's `supply` against the `energy` of all components. Consuming more than is supplied is not a valid installation.
- **Recoil against stance**: the cannon's `recoil` above the `stability` of running gear and vehicle increases `spread`.

At least four components per slot, among them equivalent alternatives (not just grades 1 to 4 of the same thing), at least 60 in total, of which at least eight rare or unique ones.
Abilities in battle (`ability.kind`): `reparatur schild treibstoff verlegung verstaerkung` as in the duel, plus `zielhilfe` (next shot without spread, longer preview), `loeschen` (ends fire and EMP), `nachladen` (one fired special shell back), `drohne` (shows the whole flight) and others that differ clearly. Each has a `stock` per mission and `ap`.

## 6. Values of a vehicle (`fleet.mjs`)

```js
statsOf(vehicle, loadout, perks) -> {
  hp, armor, resist, force, blast,
  spread,        // degrees, largest deviation of the angle; the power deviates by spread * 1.2 percent
  preview,       // share of the range that the preview shows
  reach,         // metres per action point
  fuel, climb, ap, cargo, load, power, ratio, energy, supply, recoil, stability, size,
  calibres, weapon, abilities: [{ kind, name, stock, ap, ... }] }
fits(vehicle, loadout) -> []            // reasons why the installation is invalid, empty = valid
compare(before, after) -> [{ key, label, before, after, better: 1|0|-1, text }]
describe(stats) -> [{ key, label, value, text, share }]     // for bars, share 0..1
upgradesFor(...)                        // whatever the UI needs, free to design
```

`loadout = { kanone: id, neben: id|'', …, schutz: [id…], modul: [id…] }`. Limits: armor 0 to 0.45, resist 0 to 0.7, spread 0.2 to 4, ap 2 to 5, preview 0.1 to 0.6.

## 7. Battle (`battle.mjs`)

Sister of `match.mjs`, built the same way (view frozen, actions `{ ok, reason, message, report? }`, check number in the saved game). World, terrain, flight, driving and sliding come from the shared files.

```js
createBattle(setup, seed)    restoreBattle(text)    BATTLE_SCHEMA
```

`setup` is pure JSON from `missions.buildSetup()`:

```js
{ mission, land, weather, seedField,        // seedField: the field is fixed per mission and attempt
  turnLimit,                                 // rounds (everyone having had a turn once = 1 round)
  goal: { kind, ... },                       // see below
  extras: [{ id, kind, value, text }],       // side objectives
  units: [{ side: 0|1, kind: 'panzer'|'bau', name, title,
            look: { type, paint, camo, emblem, tint, mounts: {slot: look} },
            stats, shells: { id: n }, wave: 0.., place: 0..1,   // share of the field width, the battle looks for footing there
            brain: null | { level, style }, boss: null | { ... }, own: true|undefined }] }
```

`goal.kind`: `vernichten` (all enemies), `boss`, `ueberleben` (n rounds), `verteidigen` (own structure holds for n rounds or until all waves are defeated), `zerstoeren` (specific structures). Since 1.1.1, `ueberleben` and `verteidigen` additionally require `goal.kills` kills of your own (1 in all missions, set in `missions.mjs`). What counts is whatever falls to the player; structures without a barrel do not. If the kill is missing after the rounds, the battle goes on until it succeeds or the round limit is reached. If no enemy is left standing and none is still to come, the battle is won. A battle still saved from 1.1.0 has no `goal.kills` and ends by the old rule. Losing: own tank destroyed, structure to be protected destroyed, round limit exceeded.

**Turn and action points.** First the player, then each enemy individually. `ap` points per turn. A shot of the main weapon costs 2, secondary weapon and abilities according to the data (1 or 2), driving 1 per started `reach` metres (the started stretch remains usable within the turn). The main weapon fires at most once per turn, unless the equipment says otherwise. The turn ends at 0 points, when nothing is possible any more, or with `endTurn(turn)`.
**Spread**: every shot deviates according to `spread * accuracy`; weather and smoke increase it. The value is shown on screen before the shot.
**Structures** (base, bunker, depot, radio mast, generator, gun turret …) stand on the ground, have hit points and a hit area, and do not drive. A gun turret shoots. If the ground breaks away, they fall like tanks.
**Waves**: units with `wave > 0` appear when the previous wave is defeated, or after a number of rounds (`goal.waveEvery`), always announced and never closer than 300 metres.
**Bosses**: larger, own abilities, a weak spot or phase that demands a recognisable countermeasure. Announced in the briefing.
**Weather** (`WEATHERS` in `battle.mjs` or a file of its own): `klar wind sturm nebel regen schnee sandsturm nacht asche`, each with at most three clear effects (wind, spread, preview, grip, driving distance), described in words. They are in `weather.mjs`.
- **Wind**: `windRange(id, land)` names the limits; briefing and battle use the same ones. With wind, storm and sandstorm it always blows (`steady`), never weaker than half and always from the same direction.
- **Grip on slopes**: `gripFor(id, land, climb)` = grip of the land × weather, plus 0.5 degrees per degree of climbing ability above 34. So good tracks help even on ice.

```js
view() -> { phase: 'zug'|'ende', turn, round, limit, roundsLeft, active, order: [numbers], mission, goal: { kind, text, now, need, done }, extras: [{ id, text, state: 'offen'|'erfuellt'|'verfehlt' }],
  land, weather: { id, name, text }, gravity, wind, hazard, decor, clouds, fires,
  tanks: [{ id, side, kind, own, name, title, look, type, color, emblem, x, y, tilt, angle, power, ammo, hp, maxHp, armor,
            ap, maxAp, fuel, maxFuel, reach, reachLeft, spread, alive, shield, danger, smoked, burning, stunned,
            stock, abilities: [{ kind, name, note, left, ap, ready, why }], boss, size, wave, incoming }],
  last, shot, log: [the latest reports of this round], result: null | { won, reason, text }, tally }
```

`tanks` contains tanks **and** structures of both sides; dead units remain standing as wrecks. `type`, `color`, `emblem` stay set so that `Field.qml` treats duel and campaign alike.
Actions: `aim charge load drive fire endTurn useAbility forecast reachable preview terrain serialize summary giveUp`. `fire(turn)`, `endTurn(turn)` reject past turns. The report has the same form as in the duel, `player` is the number of the unit, plus `effects: [{ player, kind, text }]` and `arrived: [numbers]`.
`tally` delivers everything for the settlement: `{ turns, shots, hits, damage, taken, kills: [foeId], baseHp, shellsUsed: { id: n }, hpLeft, fuelUsed, extras }`.

**Implementation status.** The file header of `battle.mjs` is binding and complete. Compared with the above, the following was added:
- `checkSetup(setup)` returns `''` or the reason; `createBattle` returns `null` for an invalid setup. At most 8 units on the field at once, 14 in the whole battle. `units[]` additionally knows `foe`, `hp` and `shells.standard` (unlimited if not given).
- Side objectives: `zuege quote schaden leben geschosse bauwerk eigentreffer strecke faehigkeiten volltreffer wucht gruppe sturz gegner bauten`, with the sentence for each from `extraText(kind, value)`.
- Secondary weapon: `load('neben')`, then `fire(turn)`. Supply `stock.neben`, maximum power `maxPower`.
- `tanks[]`: `box target preview lit guard aid weapon shot moved past resist climb foe brain`. Do not draw units with `incoming`. View: `next` (announced wave), `clouds[].left`, `fires[]`.
- `clouds[].side` says who laid the smoke. `tanks[].smoked` means "stands in the enemy's smoke and sees badly", `tanks[].veiled` "stands in its own smoke and is hard to hit". Both at once is possible, and both are shown.
- `next` only announces waves that still arrive before the deadline ends. `units[].article` (`der die das`) inflects names of structures in sentences.
- Side objectives such as `zuege` count the current turn and are considered failed from the first turn too many.
- `forecast(x)` names `distance` and `ap`, `reachable()` additionally `shotFrom` and `shotTo`. Report: `kind: 'zugende'`, `cause: 'brand'`.
- `tally` additionally: `rounds weaponShots shellsLeft driven direct best group falls abilities friendly fighters hpMax baseMax`.

## 8. Computer opponents (`ai.mjs`, `aiworker.mjs`)

`level`: `anfaenger fortgeschritten veteran elite`. `style`: `offensiv defensiv mobil artillerie stationaer`. In addition, peculiarities per enemy (`traits`).
`createBrain()` → `begin(order)`, `step(tasks)` → `{ done, moves }`. Computes in slices by **number of tasks**, never by time. `moves` are ordinary battle actions, which `Campaign.qml` executes and displays one after another.
An enemy zeroes in: an aiming error per level that shrinks after its own misses and grows again after the target moves or the wind changes. It chooses shell, ability and position according to the situation, land and style, conserves scarce ammunition, hits no allies, and avoids lava and water. If there is no answer, there is a simple fallback turn.
What is measured: every level clearly beats the one below, but not always.

## 9. Campaign (`missions.mjs`, `foes.mjs`)

Setting: the invented peninsula of **Varland**. The Iron Wall, an old line of fortifications, has fallen; the Guard of **Marshal Korvin** holds the land. The player leads the **Juniper Company**. Tone: matter-of-fact, concise, adult. No glorification, no references to the real world.

```js
REGIONS: [{ id, name, land, note, order, box: [x, y, w, h] }]        // at least seven, among them desert, mountains, snow, forest, industry, ruined city
MISSIONS: [{ id, number, name, region, type, land, weather, tier: 1..10, threat: 1..5,
             at: [x, y],                 // place on the map, world 1560 × 1400
             needs: [[ids], …],          // open as soon as all missions of one of the groups are won
             side: false|true, hidden: null | { hint, when }, boss: bool, repeat: bool,
             brief, lines: [sentences], goal, extras: [3 side objectives], rules: { shells, vehicle, ammoCap, … },
             foes: [...], rewards: { money, xp, items: [{ kind, id, chance? }] } }]
buildSetup(profile, missionId, choice) -> { ok, reason, setup }
stateOf(profile, missionId) -> 'gesperrt' | 'offen' | 'gewonnen' | 'geheim'
```

At least 48 missions: around 30 on the main paths, 12 side missions, 3 hidden ones, 7 bosses (included in the number), plus 3 tournaments and repeatable challenges in the endgame (at least 5, with increasing level). Ten mission types from the brief, no two consecutive ones the same. At least three real branchings where one path is enough. The first three missions introduce the game (no prior knowledge needed, beginner enemies). Every mission carries its own situation, no copies with different numbers.
**Tournament**: several battles in a row with the same tank, partial repair in between. The progress is kept in the profile.
**Afterwards**: endgame with challenges and **New Campaign+** (`ng` 1, 2, 3 …): stronger enemies, better rewards, vehicles and skills remain.
Campaign difficulty is stored in the profile and can be changed at any time: `rekrut soldat veteran`. It changes the enemies' level and aiming error and the reward, never the rules.

## 10. Progress (`perks.mjs`, `rewards.mjs`, `awards.mjs`)

20 ranks, one point per rank. Tree with six branches (accuracy, mobility, defence, technology, resources, special abilities), at least six skills each, with forks and one mutually exclusive pair per branch. Resetting costs money. Skills act through the same keys as components, or on prices, rewards and repairs.

```js
PERKS: [{ id, branch, name, note, cost, needs: [ids], excludes: [ids], effects, at: [column, row] }]
settle(profile, setup, tally, won) -> { money: [{ label, amount }], xp: [{ label, amount }], stars: 0..3, items, repair, shells, total }
```

The settlement always gives reasons: base pay, few rounds, hits, little damage, side objectives, strong enemies, first conquest. Repeats bring less, but never nothing. Ammunition used and damage are booked even on defeat and abort.
At least 30 awards with progress, plus records and statistics per profile, vehicle and shell.

## 11. Economy (`shop.mjs`)

Currency **crowns** (symbol `K`). Trader with the sections tanks, weapons, ammunition, components, special equipment, repair. Selling at 50 % of the price. Offers depend on rank, region and special missions. Every few missions a special offer derived from the profile's seed.
Goal: someone who plays reasonably well gets through the campaign without repeats and can afford two to four good vehicles including equipment, not everything. Someone who plays badly gets further with a few repeats. Measured with simulated campaigns.

## 12. Profile (`profile.mjs`)

Three independent slots. Pure JSON:

```js
{ v: 1, name, emblem, seed, difficulty, ng, money, xp, perks: [ids], spent,
  vehicles: [{ uid, type, name, hp,              // hp: share 0..1
               loadout, sets: [{ name, loadout, shells }], paint, camo, tint,
               shells: { id: n },                 // desired ammunition load
               log: { missions, wins, kills, damage, taken } }],
  active: uid, parts: { id: n }, shells: { id: n },
  missions: { id: { tries, wins, stars, extras: [bool], best: { turns, hits, taken } } },
  runs, settled, cup, offers, unlocked: { vehicles, parts, paints, camos, emblems }, awards: { id: run }, records, stats, news: [] }

createProfile(wish, seed)     readProfile(raw) -> profile | null     // checks everything, repairs nothing silently
act(profile, action) -> { ok, reason, message, profile, gained }
```

`act` never modifies the profile passed in. Actions: `kaufen verkaufen einbauen ausbauen beladen reparieren waehlen umbenennen wappen lackieren setSpeichern setLaden setLoeschen fertigkeit fertigkeitenZuruecksetzen schwierigkeit abrechnen weiterfuehren(NG+) gelesen`. `abrechnen` is protected against double booking: every battle carries a run number, `settled` is the last one booked.

**Storage.** `storage.storeSettings({ …duel settings, direct, campaign: { v: 1, last: 0..2, slots: [null | { now: text, check, old: text, oldCheck }] } })`. Settings survive "New game" and `clear()`. Before every write, the last valid state moves to `old`. On reading: `now`, otherwise `old` with a notice, otherwise an honest message; the slot is kept until someone deletes it.
**Saved game** `SAVE_SCHEMA = 2`: `{ v: 2, last: 'duell'|'kampagne', duel: <content of the duel>|null, campaign: { slot, run, battle }|null }`. Saves with schema 1 are pure duels and are still read. A running duel and a running battle exist side by side.
Order at the end of a mission: first write the profile with the settlement, then the saved game without the battle. If something breaks in between, `settled` detects the double booking.
"Continue" in the library leads exactly to where you last played: battle, campaign map or duel. Summary on the card, for example "Campaign: Rank 7, 18 of 48 missions".

**Addendum to 9 to 12** (applies where it differs from the text above; details in the file headers):

- `setup` additionally carries `run` (run number), `uid`, `loan` (provided tank), `given` (provided ammunition), `stage`, `heat`, `difficulty`, `ng`. Save them unchanged with the battle and pass them to `abrechnen`. `brain` also has `traits` and `error` (factor on the aiming error: recruit 1.35, soldier 1, veteran 0.8).
- `settle().total` is `{ money, xp }`, plus `extras` and `cup`.
- `needs` of a skill: **one** of them is enough. Points = rank + `ng`.
- Profile without `runs` (same as `settled`) and without `unlocked.emblems` (all emblems are free). `cup`: null or `{ mission, stage, uid, shells, extras }`, `offers`: `{ period, rank, taken }`. `rank` is the rank at the time the special offers change: a promotion only changes them with the next change.
- The garage holds 24 bought tanks (`VEHICLE_LIMIT`). Collector's items also go into a full garage, so `readProfile` reads up to 27.
- `act()` checks its result with the same check as `readProfile()`. If it would not be readable later, it answers with `reason: 'pruefung'` and leaves the campaign as it was (around 0.3 to 1 ms on the PC).
- `openSlot` in `Campaign.qml` knows `neuer` in addition to the states of `Vault.openSlot`: a profile from a newer version is left in place, is neither opened nor replaced by its predecessor. If the whole storage is newer (`vault.newer`), `Main.qml` never writes it; the duel remains playable.
- Only shells that are missing after the battle (`tally.shellsLeft`) are charged. Reloaded ones cost nothing. `stats.risen` counts victories after a defeat on the same mission.
- A new campaign is set to recruit. That is the recommendation from section 17.
- Before a new battle, a failed save is retried. If it fails, no new battle begins.
- Actions are called `action.type`. In addition, `turnierAufgeben`. During a tournament, other missions and changes to the competing tank are locked.
- `settled` increases with every settlement. A battle that has begun must be booked before a new one begins, even if it is aborted (`giveUp()`, then `abrechnen`). Otherwise an abort costs nothing.
- After every battle, the tank is restored for free to at least 40 % (emergency repair).

## 13. Drawing of the vehicles (`parts/campaign/tankart/`)

No SVG per colour. Every vehicle is a list of paint commands with colour roles, painted on a `Canvas`:

```js
artOf(type) -> { ops: [[path, fill, outline, width, layer]], hull: path, mounts: { motor: [x, y, w, h], … }, barrel: { … } }
paintTank(ctx, look, { style: 'farbe'|'plan', part: 'wanne'|'rohr'|'alles', highlight: slot|'' })
```

- Grid as in the duel: 288 × 176, facing right, ground = bottom edge, turret centre (144, 64), barrel with pivot (0, 16) in 136 × 32. Paths as SVG text for `ctx.path` (Qt can do that) or an own reader.
- Colour roles: `light base dark` (paint), `ink track steel brass canvas glass`. Paint job and camouflage pattern set the roles and patches within `hull` (with `clip`).
- **Components are visible**: each `look` has its own build at the `mounts` anchors (add-on armour, exhaust, cannon length and muzzle, track type, optics, crates, barrels, launchers, antennas, drone …).
- Style `plan`: technical drawing in light lines on steel blue, without fills, with one slot highlighted.
- `TankArt.qml { look, style, highlight, mirrored }` scales freely. `TankView.qml` uses it as soon as `look` is set, otherwise the duel's SVG as before.
- Bosses are their own, considerably larger drawings.

## 14. Pages

| Page | Content |
|---|---|
| `HomeScreen` | Start page: at the top, what was last open, then campaign, two-player duel and "Game rules", "Back to library" top right |
| `ProfilesScreen` | three slots, create (name, emblem, starting tank, difficulty), load, delete with the shell's confirmation |
| `MapScreen` | illustrated map 1560 × 1400 on the left, on the right a panel for the selected mission; at the bottom or top the bar to garage, trader, skills, records |
| `BriefingScreen` | situation, objectives, side objectives, enemies, weather, reward; choose tank, load ammunition, warning in case of damage or poor suitability |
| `MissionScreen` | battle: header with objective and rounds, `Field`, console with action points |
| `DebriefScreen` | result, settlement with reasons, stars, loot, new missions, rank |
| `GarageScreen` | collection, active tank, name, paint, camouflage, statistics, repair, sale |
| `WorkshopScreen` | technical drawing with tappable slots, components, before/after comparison, budgets, saved loadouts |
| `ShopScreen` | sections, cards, sorting, filtering, comparison with what is installed, selling |
| `PerksScreen` | tree with six branches |
| `RecordsScreen` | awards, records, statistics, collection, rank ladder |
| `GuideSheet` | short guide to the campaign |

Landscape 2160 × 1620. **Design**: command panel, workshop and mission map. Colours in `parts/campaign/style.mjs`: olive green `#6B7A3A`, dark olive `#3C4726`, sand `#E9D9AE`, light sand `#F6EED6`, steel `#5D6B75`, dark steel `#2C3841`, rust `#B5532A`, signal yellow `#F2B21B`, signal red `#C8201A`, signal green `#3F8F4A`. Matte and darker on the device: surfaces light and saturated, text dark on sand or light on dark steel. Riveted panels, embossed lettering via the font axis (`wdth` 75 to 85, `wght` 700+), map grid, drawing title blocks. Shared building blocks only once: `Plate`, `TopBar`, `StatRow`, `DeltaRow`, `Tabs`, `ItemCard`, `Pips`, `Badge`, `Money` in `parts/campaign/`. Components are shown everywhere by `PartPicture` with the markers from `partmarks.mjs`, so that two components with the same drawing remain distinguishable.

The rules from `GAME-GUIDELINES.md` apply everywhere: text from 28 pixels, touch targets from 96, everything by tapping, two steps in different places for irreversible things, after an action nothing else lies in the same place, no animation, no running timer, a `Loader` per page, `cleaner.clean("page")` on page change, greyscale is enough.

Every page receives data as properties and reports intentions as signals. No page changes the profile itself: `signal act(var action)`, `signal go(string page, var data)`, `signal back()`. `Campaign.qml` answers via `message` (text) and the new `profile`.

## 15. Fixed IDs (binding for all areas)

More is allowed if the corresponding drawing is created along with it. Renaming is not.

**Vehicles** (21): light `luchs hermelin sperber`, medium `keiler gams hirsch`, heavy `wisent auerochs findling`, artillery `kranich reiher rohrdommel`, special `maulwurf salamander molch`, future `polarlicht quecksilber gewitter`. Collector's items `nachtfalter` (light), `graubart` (medium), `donnerkeil` (artillery).
**Bosses** (own drawing under the same ID): `torwart duenenfuerst waldschrat hochofen ruinenkoenig eiskoloss korvin`.
**Structures**: `basis bunker depot funkmast generator geschuetzturm`.
**Shells** (15): `standard spreng mehrfach abprall bohr gelaende streu rauch splitter emp brand energie lanze stoss leucht`. `lanze` pierces part of the armour, hardly any area effect. `stoss` pushes the target away. `leucht` exposes the target: spread and preview of your own side against this target are better, helps against fog and night.
**Lands**: the eight of the duel and, new, `wald` and `ruinen`. The new ones are in `MORE_LANDS`, not in `LANDS`. `landById` knows both.
**Paint** `oliv sand stahl rost schnee tanne nacht kupfer`, for enemies additionally `garde` (dark red) and `krone` (black-gold). **Camouflage** `keine flecken streifen splitter wolken raster`. **Emblems** as in the duel, plus `tanne` (Waldschrat) and `flocke` (Scout Firn) for enemies only. They are not in `EMBLEMS` and cannot be chosen.
**Regions** with land and box on the 1560 × 1400 map:

| ID | Name | Land | Box x y w h |
|---|---|---|---|
| `grenzmark` | Borderland | huegel | 60 1040 480 320 |
| `nebelwald` | Misty Forest | wald | 80 680 460 330 |
| `duenenmeer` | Sea of Dunes | wueste | 580 1060 520 300 |
| `werkstadt` | Works Town | stadt | 600 700 460 330 |
| `hochalb` | High Alb | alpen | 90 300 470 350 |
| `altenstadt` | Old Town | ruinen | 1110 760 400 380 |
| `frostkap` | Frost Cape | arktis, some fjord | 300 40 620 230 |
| `kesselberg` | Cauldron Mountain | vulkan | 980 320 500 400 |

In the middle (600 320 340 330) lies the Mirror Lake. Sea in the south on the right and in the north on the left and right. Mission points are at least 104 pixels apart from each other and 60 from the edge of the map.

**Appearance of the components** (`look`), to be drawn in `tankart/mounts`:

| Slot | IDs |
|---|---|
| kanone | `kurz lang schwer haubitze zwilling spule` |
| neben | `mg werfer flamme rakete` |
| panzerung | `blank platten schuerzen keramik kaefig` |
| motor | `diesel doppelauspuff turbine reaktor` |
| fahrwerk | `feder balken hydraulik` |
| ketten | `normal breit stollen leise` |
| ziel | `visier periskop optik radar` |
| lager | `kiste magazin trommel` |
| tank | `intern faesser panzertank` |
| schutz | `nebel aktiv schild loescher` |
| modul | `funk kran drohne spaten batterie ersatz stuetzen` |

**Icons** in `art/campaign/`: `shell-<geschoss>.svg` (the eight known ones already exist as `art/ammo-<id>.svg`), `slot-<platz>.svg`, `branch-<ast>.svg` (`genauigkeit mobilitaet verteidigung technik ressourcen spezial`), `ability-<kind>.svg`, `weather-<id>.svg`, `goal-<kind>.svg`, `type-<missionsart>.svg` (`duell mehrere ueberleben verteidigung zerstoerung knapp vorgabe wetter boss turnier`), `item-geld item-xp item-stern item-kiste item-reparatur item-gewicht item-strom item-rueckstoss`, all 96 × 96. `map.png` 1560 × 1400 without mission points and without lettering, `build-<bau>.svg`.
`shell-<geschoss>.svg` exists for all 15 shells and `ability-<kind>.svg` for all 12 abilities (`reparatur schild treibstoff verlegung verstaerkung zielhilfe loeschen nachladen drohne ueberladen nebel abfangen`), the known ones as copies. That way a naming pattern is enough everywhere.

**Quiet spots on the map.** The draughting script reads `at` of all missions from `rules/campaign/missions.mjs` and keeps the ground there clear: mountains, houses and trees move aside. After every change to `at`, regenerate the map: `node tools/eisenwall-art/kampagne-karte.mjs` (about a minute, needs `qml.exe` on the search path).

**Scenes** in `art/campaign/`, all PNG, 2160 wide, show in original size (crop for a different format, do not distort):

| File | Size | Quiet area and reference points |
|---|---|---|
| `scene-start.png` | 2160 × 1620 | sky top left for the title (x 80 to 1150, y 60 to 420), dark ground from y 1040 for cards and buttons |
| `scene-garage.png` | 2160 × 1100 | stage for a tank: bottom edge of the tracks y 900, centre x 1080, space 1200 wide and 700 high. Quiet ground below |
| `scene-werkstatt.png` | 2160 × 1100 | drawing sheet in steel blue `#2B4C61`, free between x 120 and 2040, y 100 and 1000 |
| `scene-haendler.png` | 2160 × 420 | header band, quiet on the left (x 80 to 1000) |
| `scene-sieg.png`, `scene-niederlage.png` | 2160 × 620 | header band of the debriefing, quiet on the left (x 80 to 1050) |

## 16. Contract of the pages (stage 2)

Whoever builds a page first reads the header of `parts/campaign/style.mjs`.

**All campaign pages** have an `Item`/`Ground` root of 2160 × 1620 and:

```qml
property var profile            // frozen copy, read only
property var given: ({})        // arguments from the caller, see below. Never name it `data`: that is the children list of Item, the page would stay empty
property string message         // answer to the last action or notice about the saved game
property string mood: "info"    // "gut" | "warnung" | "info"
property var gained: null       // gained of the last action
property bool locked: false     // battle running: view only
property var keyboard; property var dialog      // keyboard and confirmations of the shell
property string scene           // only where there are sheets or tabs: when it changes, Campaign.qml cleans the display
signal act(var action)          // Campaign.qml calls profile.act(), saves and sets message, mood, gained, profile
signal go(string page, var data)
signal back()
signal pauseRequested()
```

After `act`, a page must not assume that it succeeded. It reads the new `profile`. Its own selection (tab, sheet, selected card) is preserved.

| ID | Page | `given` | additionally |
|---|---|---|---|
| `karte` | MapScreen | `{ mission? }` | |
| `besprechung` | BriefingScreen | `{ mission, sheet?, own? }` | `signal begin(var choice)`: tank, ammunition and whatever `buildSetup` needs. `signal remembered(var more)` supplements `given`: whoever goes from the ammunition sheet to the trader comes back there with the same selection |
| `gefecht` | MissionScreen | | see below |
| `auswertung` | DebriefScreen | `{ mission, won, result, gained, tally }` | `signal again()`, `signal proceeded()` |
| `garage` | GarageScreen | `{ uid? }` | |
| `werkstatt` | WorkshopScreen | `{ uid, slot? }` | |
| `haendler` | ShopScreen | `{ area?, slot?, id?, uid?, fit? }` | `uid` = tank for the comparison, `fit` = only what fits |
| `fertigkeiten` | PerksScreen | | |
| `akte` | RecordsScreen | `{ tab? }` | |
| `profile` | ProfilesScreen | | own interface, belongs to the control part |

`MissionScreen`: `view terrain preview reach stage before over notice forecast locked` as in `BattleScreen`, plus `thinking` (enemy is computing) and the signals `aimed powered loaded driveRequested abilityUsed fire(turn) turnEnded(turn) proceeded surrendered rulesRequested pauseRequested`. While enemies act, pause and the field remain visible, and the console shows who is acting and what they did. Because of the slow display, at most two screen updates per enemy action.

**Navigation.** Every page has "Back" top left and "Pause" top right (`TopBar`, in battle `MissionHead`). `Campaign.qml` remembers the trail of pages; "Back" leads to where you came from. Full sheets close with "Back", panels over part of the page with "Close". Pure questions are asked by `dialog.open()`. `ConfirmSheet` exists only where costs or a comparison belong to it: buying, selling, repairing, resetting skills.

**Stars.** Victory earns one star, one side objective the second, all three in the same battle the third. Side objectives are therefore shown everywhere with a box (`TickBox`); stars are used only for the rating.

**Deviations from the [game guidelines](GAME-GUIDELINES.md)**, with reasons
- "Fire immediately" in the settings switches off the second step before the shot, at the user's request (1.2.0). The default remains the confirmation.
- Start page without "Statistics": each of the three companies has its own, located in the records. The duel keeps none.
- "New campaign", "Start campaign", "Start battle" instead of "New game" and "Start game": campaign and duel exist side by side, and the word says what is beginning.
- The debriefing keeps "Pause" top right instead of "Back to library": it concludes a battle, not the campaign.
- Main button of the debriefing at the bottom centre: afterwards, "Start battle" lies at the bottom right. A double tap should not trigger anything.
- "Apply" in the ammunition sheet is at the bottom left, below the list it applies.
- `Key` with radius 14 as in the duel, so that both modes look alike.
- The trader has seven tabs and the records five; both additionally page within a tab. The guidelines provide for at most five tabs and never both. Reason: the sections correspond to the brief, and no section fits on one sheet with readable cards. A second level in front would cost one more page per switch on the display.
- Side objectives say "turn", the debriefing "round". A turn belongs to one unit, a round is everyone once. For the player the number is the same.
- The duel setup has "Back" to the start page top left, "Game rules" top right and, since 1.3.0, "Start game" bottom right, to the left of "Fire" on the battle page (see [`IRON-WALL.md`](IRON-WALL.md), section 10).
- The corner buttons start at y 16 instead of 40 to 60: the header bar is 148 high, the content starts right below it, and "Back" and "Pause" should be in the same place everywhere.
- The densely filled campaign pages are built with a margin of 40 and keep it. Notices there are placed at the location of the respective action and not below the header.

**Weapon switching** (1.2.0): if the tank carries a secondary weapon, "To secondary weapon" or "To main weapon" appears below the shell. One tap switches, without action points. Back, it returns to the last selected shell, and a power that was only lowered because of the secondary weapon's limit applies again. If only the other weapon can still fire, the button is gold. The shell tray remains alongside. The duel has no secondary weapons and does not need the button. `Words.swapOf()` decides where the switch leads; it is remembered only in `MissionScreen.qml`: after loading a save with the secondary weapon selected, switching leads to the standard shell.

**Load only when needed**: `Main.qml` loads `Campaign.qml` via `Loader { source }`, so that the duel neither starts more slowly nor needs more memory. The same for every page.
The first opening of garage, trader, workshop and skills took 2.4 to 3.6 seconds on the Paper Pro without display. That is why `Campaign.qml` precompiles the remaining pages one after another as soon as the first one is shown (`warmUp`), and pauses this during pause, sleep screen and battle. A page that has never been open is announced by a notice ("Opening garage"). The garage builds its tabs one at a time. Measured on 29.12.2026 on the Paper Pro without display: the notice appears after about 0.05 s, the page after 2.6 to 3 s the first time (records 1.2 s), under 1 s on the next opening from the same page, after 1.5 to 3 s from another page. So preloading saves only a little; the notice is the more important part.

**Decisions on the first stage**
- The module may be up to 5 MB. The "steuerung" (control) owner adapts `eisenwall-grenzen.test.mjs` (size, image list, `../` imports in `rules/campaign`, exception "mauer") without weakening any check.
- In the duel, only the previous eight lands remain allowed, also when loading. The check in `match.mjs` may use `LANDS` instead of `landById` for this; otherwise the file stays unchanged.
- `K` as a symbol is dropped; `Money` shows amounts with the coin, in text "crowns".
- Side objective `gegner` with all enemies: every fallen enemy counts.
- The spread values in `perks` and `foes` switch to the new scale.

## 17. Balance (measured on 29.12.2026)

**Caution:** the tables up to "Shells and components" date from before the latest rule changes (constant wind, grip according to climbing ability, EMP leaves one shot, smoke only against the opposing side, emergency load every second round, deadlines of individual missions). Only the next paragraph was re-measured after that. Whole campaigns and the comparisons of loadouts, shells and components were not.

**After the rule changes**, every mission with the equipment from the old campaigns, 16 battles each (`probe`, so individual values are only accurate to about ± 20 points):
- Practised on soldier: 87 % on average (previously 88 %). Hardest: Pack Ice 44, Rockfall and Suburb 50, Clearing and Works Yard 56 %.
- Novice on recruit: 79 % on average. Hardest: Coastal Battery 38, Wrecks, Rail Yard and Last Line 44, Blast Furnace, Works Yard and Korvin 50 %. No mission is unbeatable.
- Ending every turn immediately won, in 1.1.0 on recruit, the Rearguard in 98 % of battles, nine further missions with a round objective in 54 to 78 %, and even Counterstrike and Endless Watch in 6 and 10 % (200 battles each). On soldier it was Rearguard 71, Night Shift and Old Moor 44, Caravan 25, Works Yard 23, Pack Ice 13, Clearing 9 %, the others at most 2 %.

**With a kill as part of the objective (1.1.1)**, the twelve missions with a round objective, same equipment and same seeds before and after:
- Only waiting: 0 victories in 1200 battles on recruit and in 720 on soldier.
- Practised on soldier (60 battles each): unchanged, at most 3 points less.
- Novice on recruit (60 battles each): Night Shift 63 instead of 83, Works Yard 52 instead of 60 %, everywhere else at most 5 points less. Someone who never hits at night no longer wins.
- Old Moor and Endless Watch were measured with the equipment from Waldschrat and Counterstrike, because the simulated campaigns rarely reach them.

Measured with `tools/eisenwall-kampagne.mjs`: real battles against `ai.mjs`, played by **simulated people** (novice, practised, strong) who buy, install, load, repair and choose skills. The numbers show ratios and are not predictions for real people.

**Whole campaigns**

| Player | Difficulty | finished | Battles |
|---|---|---|---|
| Practised | Soldier | 8 of 8 | 66 to 80 |
| Strong | Soldier | 5 of 5 | 66 to 70 |
| Novice | Recruit | 5 of 5 | 75 to 121 |
| Novice | Soldier | 1 of 5 | 129 to 181, fails late at ruinenkoenig, gegenschlag or korvin |
| Practised | Soldier, New Campaign+ | 8 of 8 | 71 to 111 |

- 64 victories are the minimum for all missions including cups. Practised players need at most 1.5 attempts per mission on average.
- Missions 1 to 5 are won by the novice in 71 to 100 % of attempts, at the latest on the third try.
- Single missions, practised: recruit 96 %, soldier 88 %, veteran 70 %. Strong on veteran 83 %. Whole campaigns on veteran have not been measured.
- Novices should be recommended the recruit level. That is why it is preselected.

**Loadout matters**: Hirsch, strong, victories in % from 80 battles each. Bold is the highest value of the column.

| | wracks | umspannwerk | bergstation | fjordbruecke | packeis | lavatreppe | halle-null | gardequartier | Mean |
|---|---|---|---|---|---|---|---|---|---|
| Factory | 63 | 54 | 73 | 59 | 33 | 35 | 20 | 39 | 46.7 |
| Fortress | **94** | 79 | 85 | 91 | **84** | 63 | **51** | 60 | 75.8 |
| Sniper | 91 | **86** | **93** | 85 | 74 | **83** | 41 | 54 | 75.8 |
| Siege | 83 | **86** | **93** | **95** | 68 | 70 | 45 | 44 | 72.8 |
| Speed | 90 | 75 | 86 | 88 | 63 | 71 | 46 | **79** | 74.7 |

Those who shoot less reliably do best with the Fortress (practised: 56 against 48 to 50 % on average), but not in every place.

**Classes** for 26 000 crowns each, practised, mean of the same eight places: Auerochs 74, Hirsch 70, Polarlicht 68, Reiher 64, Salamander 61, Sperber 58, Molch 56 %. The Auerochs is often ahead, but at the Mountain Station it is behind all others.

**Shells and components**: with and without the item, 300 battles each, fresh seed.
- 13 of 14 shells demonstrably win more often in their place. Incendiary only after a change of place to the Eiskoloss (45 against 35 %).
- 9 of 18 components with an ability are individually confirmed in the final run, 8 more only when all runs with their present values are added together. Their benefit is small, 4 to 8 points.
- **The long mast is not substantiated** (66 against 65 %).

**Rules that were added in the process**
- `ueberladen` allows a second shot of the cannon in the same turn.
- Smoke only blinds those standing in the enemy's smoke. In your own smoke you are hard to hit and shoot undisturbed: `view.tanks[].veiled`.
- Smoke and flare shells do a little damage and count as a shot. Only the smoke launcher is still harmless.
- Missions know `hp` per enemy (share of HP at the start) and `skill` (levels relative to `foes.mjs`), structures `tough`.
- With a loan tank, the enemies' thinking level does not rise in New Campaign+, because the loan tank does not grow along either.

## 18. Release

Note before installing on the tablet:
- **Ship only together with PaperHub 1.2.0.** Older versions of the platform can crash on exit while an enemy is computing. This is due to the platform and not to the module.
- **1.3.0** (alignment with the guidelines, see `IRON-WALL.md` section 10) has been on the tablet since 30.12.2026, with PaperHub 1.4.0, without a display test. The previous version 1.2.0 is available there for `ph modul-zurueck`. Its settings file carries `schema: 1`; 1.1.1 and 1.2.0 continue to read it.
- **Going back to 1.0.0 deletes the campaigns.** Before `ph modul-zurueck`, back up the file `settings/ch.paperhub.panzerschlacht.json` on the tablet. Version 1.0.0 does not know the campaign and, at the first duel, writes its settings without it.
- Together with the module, the following belong in the project: all `tests/rules/eisenwall-*`, `tests/qml/tst_eisenwall*` including `tests/qml/data/` and `tools/eisenwall-*`.

**Open, needs a decision or the device**
- *Copy of the profile in the saved game.* Today the previous state per slot (`old`) and the platform's backup provide protection. A third copy (about 24 KB per save) would only help if the whole settings file were lost. Not built.
- *Not verified on the device:* operation, colours and ghosting on the display, finger and Marker. Version 1.1.1 has been installed with PaperHub 1.3.0 since 29.12.2026; package check and module test passed, timings and memory not re-measured. Version 1.2.0 is packaged and not yet installed. What was measured without display is 1.1.0 with PaperHub 1.2.0 (29.12.2026): enemies compute 0.1 to 0.3 s per action, an enemy turn takes 3.6 to 6.7 s, the battle is ready after 3.3 to 4.1 s, peak memory 373 MB. Exited ten times while an enemy was computing, ten times without a crash.
