# WASTELAND: Blueprint

Binding for all parts of the module `ch.paperhub.oedland`. Priority: the user's request, [`GAME-GUIDELINES.md`](GAME-GUIDELINES.md), this document. Numbers marked with * may be changed by the balance; they live only under `rules/balance/`.

**Language:** German, Swiss spelling (ss, real umlauts, «…», thousands with ’), informal "du" address, no exclamation marks. Tone: dry, adult, terse, quiet melancholy, the occasional dry joke. Gender-neutral address of the player character (the player only chooses name and portrait; in texts "du"). An original world, no allusions to existing games, films or books.
**Code:** identifiers in English, IDs and source texts in German, comments in English. Style like the existing files: ES modules, 4 spaces, no semicolons, `const`/`let`, short functions.

## 1. World

Sixty-one years ago the **Long Tone** sounded. The **pylons**, towers of the **Morgenrot Institute**, were meant to supply weather and electricity for everyone. One afternoon at ten to four they all sang at once. Whoever was in the cities fell asleep and never woke again. Machines went on running without orders, animals and plants changed near the towers. Since then all clocks have stood at 15:50.

The player character inherits **Post 9**, a shelter with a silent radio. One morning it crackles. The tone is back, quiet, and it is getting louder.

**Factions** (reputation from −1000 to 2000, ranks Hostile below −200, Stranger from −200, Known from 100, Respected from 350, Trusted from 800, Allied from 1500):

| ID | Name | Who | Sign, colour | Rival |
| --- | --- | --- | --- | --- |
| `gilde` | Chain Guild | traders and drivers, everything has its price | chain link, ochre | `ziegel` |
| `ziegel` | Brick League | settlements that build walls, sow and stick together | brick with a stalk, rust | `gilde` |
| `lampe` | Order of the Lamp | keepers of knowledge and old technology | lamp, petrol | `wacht` |
| `wacht` | Grey Guard | remnants of an army, order at any price | shield with bar, steel | `lampe` |

Hostile without reputation: **Rust Gang** (looters), **Ash Children** (cult that worships the tone), mutants, machines.

**People** (ID for `art/gesichter/<id>.png`): `n_oda` Oda, trader of the guild, sixty, eye patch, headscarf · `n_brack` Brack, weapons master of the Guard, bald, scar, collar · `n_fenna` Fenna, technician of the Order of the Lamp, magnifier on her forehead, short hair · `n_jarek` Jarek, master builder of the Brick League, beard, cap, brick dust · `n_ilke` Ilke, doctor, grey, glasses, scarf · `n_moos` Moos, travelling scrap dealer, hood, filter mask around the neck · `n_stille` The Silence, black market, face half veiled · `n_varga` Varga, guild master, fur collar, rings · `n_hedwig` Hedwig, speaker of the Brick League, braid, dungarees · `n_lucian` Lucian, lamp warden, gaunt, lantern, robe · `n_oberst` Colonel Tarn, Guard, peaked cap, glass eye · `n_stimme` The Voice on the Radio (radio with the reflection of a face) · `n_kind` Nele, about ten, a helmet far too big · `n_vael` Cantor Vael, Ash Children, stripes of ash, closed eyes.
Player character: `h_1` to `h_10`, ten very different people (age, skin tones, genders, hairstyles, one feature each such as glasses, scar, headscarf, dust mask, freckles, beard).

## 2. Loop and adjustments to the request

Base (equip, build, trade) → map → expedition along a branching route with places → combat, event, puzzle, find → return → sell, disassemble, improve. Each expedition counts as one **day**. Only expeditions make traders restock, research progress and facilities deliver. Resting costs 2 tins of stew and heals but produces nothing. So waiting never pays off.

Simplifications: ammunition and materials weigh nothing. Consumables are taken along on the **belt** (4 pouches*, one kind per pouch up to `stack`); only from there can they be used on the way. There is no hunger, only tins of stew as travel provisions (1 per leg; without provisions every leg costs 8 % health*). There is one item list: `stash` in storage, `trip.items` in the backpack on the way.

## 3. State

```js
state = {
  v: 1, seed, rng, nextId, day, seconds, difficulty,
  hero: { name, face, origin, level, xp, attrs: { st, au, wa, be, in, te, gl }, attrPoints, talentPoints, talents: { [id]: rang }, mastery: { [id]: n }, masteryPoints,
          hp, rad,                                   // rad: radiation 0–100
          equip: { helm, koerper, hose, hand, schuh, ruck, prim, sek, nah, zub1, zub2: Item|null }, active: "prim"|"sek"|"nah",
          belt: [{ id, n } | null, …] },
  stash: { items: [Item], loadouts: [{ name, uids: { [platz]: id } } | null, null, null] },
  goods: { money, mats: { [id]: n }, ammo: { [id]: n }, uses: { [id]: n } },            // uses.ration = tins of stew
  base: { rooms: { [id]: stufe 0–5 }, research: { done: [id], active: { id, left } | null }, known: [blueprint IDs], yield: last delivery },
  world: { regions: { [id]: { open, runs, wins, boss, stage, best } }, zone: deepest Grey Zone, flags: { [id]: wert } },
  trade: { [haendler]: { day, money, stock: [{ item } | { use|mat|ammo|plan, n, }] } },
  quests: { main: { chapter, step, progress, done }, active: [Job], board: [Job], done: { [art]: n }, rep: { [fraktion]: n }, ending: null|id },
  trip: null | { … section 6 },
  battle: null | { … section 5 },
  chronicle: { stats: { [id]: n }, found: { weapons: {}, mods: {}, gear: {}, uniques: {}, enemies: {}, uses: {} }, feats: { [id]: tag }, notes: [id] },
  news: [{ day, kind, text }]                        // at most 30
}
```

Items:

```js
Weapon  { id, k: "w", base, lv, rar, aff: [[zusatz, wert]], leg: eigenheit|null, uq: einzigartig|null, mods: { [platz]: Module|null }, dur, rounds, fav, up,
          presets: [{ name, mods: { [platz]: modulId|null } } | null, null, null] }     // up: number of upgrades
Module  { id, k: "m", base, q: 1–5, fav }
Piece   { id, k: "g", base, lv, rar, aff, leg, uq, dur, fav, up }                       // clothing, backpack, accessories
```

`kern.mjs` (finished, do not change): randomness `roll/between/whole/chance/pick/weighted/shuffle/seedFrom`, `draft`, `perform`, `nextId`, `clamp`, text forms. **Action tables:** every area exports `ACTIONS = { "gebiet.name": { parts, run(d, action, out) } }`. `run` changes only `d.rng`, `d.nextId`, `d.day`, `d.seconds` and the sections named in `parts`, returns a German sentence with the reason when rejecting, and reports `{ kind, text, … }` in `out`. `spiel.mjs` combines all tables. Tests deep-freeze the input state. Views (`…View`) are pure functions without randomness.

`werte.mjs` (finished): all keys for bonuses. New effects use existing keys if possible, otherwise report them in the final report. `data/waffen.mjs`, `data/module.mjs`, `data/ausruestung.mjs`, `data/besonderes.mjs` (finished, those responsible may adjust numbers, not IDs).
Numbers: each area gets them directly from its file `balance/<gebiet>.mjs` (`grund` finished, plus `gegenstand`, `held`, `kampf`, `tour`, `basis`, `auftrag`). `balance.mjs` bundles them all for help and tests, so no name may occur twice. Each area file belongs to exactly one area. `e_kalt` exists as a weapon and as a module; the tables and image folders are separate.

## 4. Items and character

**`gegenstand.mjs`**

```js
makeWeapon(d, { base, lv, rar, uq })  makeGear(d, { base, lv, rar, uq })  makeMod(d, { base, q })   → item with ID nextId(d)
rollItem(d, { lv, luck, kinds: ["w","m","g"], minRar, maxRar, classes, slots })                    → item matching the level (from ≤ lv)
weaponStats(item, bonus) → { name, cls, min, max, avg, shots, use, ap, acc, crit, critd, range, best, near, covpen, pierce, mag, reload, kg, dur, durMax, wear, sparen, lebens,
                             chances: { brand, blut, gift, schock, frost }, versus: { tier, mensch, masch }, dtype, ammo, trait, fx: [abilities of the modules], leg, uq, perAp }
                             // bonus: sum of the hero values (heroStats().all) or nothing. perAp: expected damage per action point at ideal distance
gearStats(item) → { armor, kg, dur, durMax, stats }          // stats including affixes and unique effects
modStats(item) → { plus, minus, fx }                         // calculated with quality
fits(weapon, slot, mod) → "" | reason                        attach(weapon, slot, mod|null) → { weapon, removed }
itemName(item), shortName(item) without epithets, rarityOf(item), itemView(item, bonus) → { id, k, base, title, kind, rarity, lv, lines: [{ id, text, good }], traits: [{ name, text }], story, kg, dur, durMax, value, fav, fits, art,
                              affixes: [{ at, id, name, text, best, most }] }     // best: highest possible value with name, most: only the value, written the way valueText(stat, n) writes it
compareItems(new, old, bonus) → [{ id, name, now, before, text, better: -1|0|1 }]     // only meaningful lines, fixed order
powerOf(item, bonus) → number for sorting and for ▲▼         valueOf(item) → trade value in tokens
```
Damage = base × `grow(weapon, lv)` × rarity × (1 + sum of dmg %). At 0 durability: damage and accuracy × 0.6*, armour × 0.4*. The level of a find is around the region level (−2 to +1). The hero's technique strengthens module advantages by 1 % per point above 4*.
Both items are always compared with the same hero values, without the contribution of the piece taken off.

**`held.mjs`** (plus `data/talente.mjs`, `data/herkunft.mjs`, `balance/held.mjs`)

```js
newHero(d, { name, face, origin, attrs })       heroStats(state, { without: slot, weapons: false, sources: true }) → { all: { key: sum }, hpMax, apMax, armor, ausw, carry, weight, load: 0–1+, res: { wucht, energie, feuer, gift, strahl }, sets: [{ id, n, steps }], weapon: { prim, sek, nah } }
needXp(level)   gainXp(d, amount, out)   treeView(state, tree)   abilitiesOf(state) → [ability ID]   heroView(state)
ACTIONS: "held.attribut" { id }, "held.talent" { id }, "held.meisterschaft" { id }, "held.umlernen" {} (medical station 3)
```
Seven trees of 10 talents each in 5 rows, 1 to 3 ranks: `fernkampf`, `nahkampf`, `ueberleben`, `technik`, `medizin`, `handel`, `heimlichkeit`. Row n requires 0, 3, 7, 12, 18 points in the tree and the named predecessors. One to three active abilities per tree (`grants`) and a keystone in row 5 that shapes a play style. No two talents should ever just raise the same number. 1 point per level, 1 attribute point every 3 levels. After level 40: mastery, unlimited, 8 directions with a small, diminishing effect.
Origins (6), names without gender: `kurier` "From the courier station" · `werkhof` "From the workshop" · `kaserne` "From the barracks" · `lazarett` "From the hospital" · `kontor` "From the office" · `wildnis` "From the wilderness". Each with an attribute bonus, starting equipment, one trait, three sentences of backstory and a special answer in events (`need: { origin }`).

Active abilities (rules in `kampf.mjs`, numbers `balance/kampf.mjs`, texts `data/faehigkeiten.mjs`, granted by talents): `gezielt` Targeted shot · `dauerfeuer` Continuous fire · `bereit` Readiness for fire · `wuchtschlag` Power stroke · `rundum` Sweeping blow · `ansturm` Rush · `zaehne` Grit your teeth · `faehrte` Reading the trail · `geschuetz` Deploy turret · `mine` Lay mine · `stoerimpuls` Interference · `ueberladen` Overloading · `notverband` Field dressing · `stimulans` Stimulant · `bestechen` Bribery (humans, costs tokens) · `anheuern` Recruitment (a Chain Guild mercenary helps for a few rounds) · `verschwinden` Disappearance · `rauchwand` Smoke wall · `kehlschnitt` Throat cut (from hiding).

**`inventar.mjs`**: `listView(state, { from: "lager"|"rucksack", sort: "neu"|"staerke"|"stufe"|"seltenheit"|"gewicht"|"wert", filter: "alle"|"waffen"|"module"|"kleidung"|"zubehoer"|"lieblinge", slot, cls, page, per }, memo)`, `equipView(state, stats)`, `capacity(state, stats)`. `stats`: finished `heroStats`, otherwise they calculate themselves. `memo`: empty object belonging to the view, holds strengths while paging, valid only for the same state.
ACTIONS: `inv.anlegen { id, slot }`, `inv.ablegen { slot }`, `inv.liebling { id }`, `inv.modul { weapon, slot, mod|null }`, `inv.vorlage.sichern { weapon, at, name }`, `inv.vorlage.laden`, `inv.set.sichern { at, name }`, `inv.set.laden { at }`, `inv.guertel { at, id|null }`, `inv.waffe { active }`. All apply in storage and on the way (then `trip.items`). Modules can be swapped anywhere free of charge.

## 5. Combat

Square field 9 × 9, row 0 at the top (enemies), player character at the bottom. Movement and distance in eight directions (Chebyshev), no diagonal between two full obstacles. Fights last 3 to 7 rounds.

```js
battle = { rng, round, turn: "held"|"gegner"|"ende", queue: [uid], result: null|"sieg"|"niederlage"|"flucht", region, ground, goal: { kind: "alle"|"halten"|"boss", rounds, waves: true (two waves), ward: undefined | { id, x, y, left, of } }, lv,
  objects: [{ id, kind, x, y, hp }],                       // obstacles
  zones: [{ kind: "feuer"|"gift"|"strahlung"|"rauch"|"schlamm"|"busch", x, y, left }],   // left -1 = stays
  units: [{ uid, kind, side: 0|1, x, y, hp, hpMax, ap, apMax, armor, ausw, res, lv, elite, status: { [id]: rounds|strength }, duck, hidden, intent, mem }],    // uid 1 = player character
  kit: { stats, weapons: { prim, sek, nah: { stats, rounds, base, name } }, active, belt, ammo, abilities: [{ id, wait, uses }], fx, used: {} }, moved, log: [latest messages] }
startBattle(d, { enemies: [{ id, lv, elite }], region, ground, goal, ambush }) → sets d.battle     finishBattle(d, out) → carries over health, ammunition, wear, belt
moveOptions(b) → [{ x, y, ap, path, danger }]    attackOptions(b) → [{ uid, ap, chance, min, max, crit, cover: 0|1|2, dist, kills, reason }]   // impossible ones too, with reason
useOptions(b, at), abilityOptions(b, id) → { ap, targets: [{ x, y, uid, chance, min, max, cells }], reason }      unitView(b, uid, full) → name, behaviour in one sentence, status effects, intent. full: additionally the fact sheet with all attacks, protection values and particularities
act(b, action) → { ok, battle, items } | { ok: false, error }
  { type: "zug", x, y } { type: "angriff", uid } { type: "nachladen" } { type: "deckung" } { type: "wechsel", to } { type: "mittel", at, x, y } { type: "faehigkeit", id, x, y, uid } { type: "flucht" } { type: "ende" }
enemyStep(b) → { battle, items, done }                     // exactly one enemy acts completely, done = it is the player character's round again
```
Both work only with `battle`, never with the whole state, and are reproducible from `battle.rng`. `worker.mjs` calls `enemyStep` in its own thread; the interface requests each step. The same function serves as a fallback if the thread does not respond.

- **Action points**: moving 1 per cell (mud, bush 2), attack according to the weapon, reloading according to the weapon, cover 1, switching 1, consumables according to the list.
- **Hit chance** = accuracy + bonuses − 6* per cell beyond the ideal distance − cover (half 22*, full 38*, ducked ×1.5) − evasion − smoke 20* + surcharges, limited to 5 to 97. Cover applies if there is an obstacle directly next to the target between target and attacker. Full obstacles block line of sight. Close combat knows no cover.
- **Damage** × (1 − armour) × (1 − protection of the type), critical +50 % and more. Enemy families: `tier` (weak against fire), `mensch`, `maschine` (no poison, no bleeding, weak against energy), `asche`.
- **Status effects**: `blut`, `brand`, `gift` (damage per round), `schock` (−2 AP), `frost` (movement costs double), `fessel`, `blind` (−25 hit), `mark` (+15 hit, +10 critical), `eisen`, `adler`, `zorn`, `regen`, `verborgen`.
- **Objects**: `mauer`, `container`, `saeule`, `wrack` (full); `kiste`, `sandsack`, `stamm`, `fels`, `maschine` (half); `fass` (half, explodes), `gasflasche`. Maps are always connected, with at least 6 pieces of cover and patterns per terrain (street, hall, clearing, ruin, trench).
- **Intent**: before the player character's round, every enemy shows what it is planning (symbol and sentence). Large attacks mark the affected cells one round in advance.
- **Flight**: from the bottom edge, except against bosses. You return to the route map, the place remains.
- **Escort** (`goal.ward`, job kind `schutz`): what has to be protected (`WARDS` in `data/faehigkeiten.mjs`: wagon, cart, litter, trader, people, hospital) replaces an obstacle near the player character at the start and withstands `left` grabs (looters × rounds × `WARD.part`*, at least `WARD.least`*). Every second enemy wants to get there (`intent.loot`, announced with a sentence) and grabs for `WARD.ap`* action points. If the player character stands next to it, it fights them instead. At 0 the fight ends as `flucht`, the place remains for a new attempt. `goalView(b).ward` → `{ x, y, name, left, of }`. In a job, `ward` names only the ID.
- **Bosses**: change phase at most once per round and do not fall in the round of the change (`kampfkern.mjs` `leastOf`, `FOE.boss.hold`). This way you see every phase, even with the strongest equipment. The fact sheet says so.
- **Unique items with flags**: "the first hit of every round" is remembered by each effect for itself (`k.turn[uqfx]`), so two such pieces do not interfere. Shock and frost end on the enemy's turn. Therefore `mem.dazed` and `mem.chilled` record the round in which they wore off: "Quitting Time" and "Winter" also reliably crit in your own round after it (`heroEdge`).
- **The pick-me-up** works once per round. Avoiding a fight gives 35 %* of its experience (`SNEAK.xp`).

**Enemies** (`data/gegner.mjs`; image `art/gegner/<id>.png` and `art/gegner/k/<id>.png`). Behaviour: charger, pack, flanker, bruiser, shooter, sniper, thrower, helper, caller, exploder, sentry, swarm.

| ID | Name | Family, behaviour | Appearance |
| --- | --- | --- | --- |
| `aschhund` | Ash hound | tier, pack | lean grey dog, ribs, glowing eyes |
| `borkenkeiler` | Bark boar | tier, bruiser | wild boar with plates of bark |
| `spuckkroete` | Spitting toad | tier, shooter (poison) | giant toad, sacs on its neck |
| `krallenlaeufer` | Claw runner | tier, flanker | long-armed, hairless, hunched |
| `motten` | Moth swarm | tier, swarm | cloud of hand-sized moths with eye patterns |
| `moosmutter` | Moss mother | tier, helper | walking mound of moss with fungi |
| `glashirsch` | Glass deer | tier, charger | stag with crystal antlers |
| `pluenderer` | Looter | mensch, charger | rags, pipe wrench, tyre armour |
| `rostschuetzin` | Rust markswoman | mensch, shooter | protective goggles, rifle, scarf |
| `brandwerfer` | Firebomber | mensch, thrower | apron, bottles on the belt |
| `tuersteher` | Door bouncer | mensch, bruiser | person behind a car door as a shield |
| `fernblick` | Farsight | mensch, sniper | camouflage net, long barrel |
| `kettenboss` | Chain captain | mensch, caller | chains, megaphone |
| `deserteur` | Deserter | mensch, shooter | Guard uniform without insignia |
| `kehrdrohne` | Sweeper drone | maschine, charger | cleaning robot with brushes |
| `wachgeschuetz` | Guard gun | maschine, sentry (stationary) | tripod with a lens |
| `schreiter` | Strider | maschine, bruiser | two-legged load carrier |
| `flickspinne` | Patch spider | maschine, helper | six-legged repair robot |
| `rollbombe` | Rolling bomb | maschine, exploder | sphere with warning stripes |
| `aschekind` | Ash child | asche, charger | white ash, sickle, blindfolded eyes |
| `tonrufer` | Tone caller | asche, caller | bell on its back |
| `gluttraeger` | Ember bearer | asche, thrower (fire) | brazier on chains |
| `b_zahn` | Old Tooth | boss Rustgrove | huge scarred dog with a road sign in its back |
| `b_borke` | King of the Bark | boss Crowwood | boar, half tree |
| `b_schaffner` | The Conductor | boss freight station | giant of a man in a railway uniform, signal lantern |
| `b_witwe` | The Salt Widow | boss salt pans | scorpion spider made of salt crusts |
| `b_schmelz` | Melt Master | boss Ironmouth | industrial robot with a casting ladle |
| `b_vael` | Cantor Vael | boss Halmen | gaunt preacher with horn speakers |
| `b_rhun` | Commander Rhun | boss Dornwall | woman in an exo-armour |
| `b_glas` | Glass Jacket | boss Glass Fields | figure of fused glass |
| `b_winter` | The Winter Father | boss Grey Pass | old giant in furs, long rifle |
| `b_null` | Test Subject 0 | boss Morgenrot | floating person in a suit, multiply superimposed |
| `b_hausm` | The Caretaker | boss Deeprest | many-armed bunker machine with keys |
| `b_nadel` | Needle Heart | boss The Needle | pulsating core in a nest of cables |

## 6. Regions and expedition

`data/gebiete.mjs`; image `art/gebiete/<id>.png`. For every find spot (`places.fund`), `CACHES_AT` names which finds match its name. Level = enemy level. `ground` determines the floor and objects in combat.

| ID | Name | Level | Kind | ground | Enemies (boss) |
| --- | --- | --- | --- | --- | --- |
| `rosthain` | Rustgrove | 1–4 | abandoned suburb | `strasse` | aschhund, pluenderer, kehrdrohne, rostschuetzin (b_zahn) |
| `kraehenwald` | Crowwood | 3–7 | forest | `wald` | aschhund, borkenkeiler, spuckkroete, motten, pluenderer (b_borke) |
| `gleis7` | Freight Station Seven | 5–9 | trading station, occupied | `gleise` | pluenderer, rostschuetzin, brandwerfer, tuersteher, kettenboss (b_schaffner) |
| `salz` | Salt Pans | 8–12 | plain, motorway | `salz` | krallenlaeufer, motten, fernblick, rollbombe, glashirsch (b_witwe) |
| `eisenmund` | Ironmouth Works | 10–15 | factory | `halle` | kehrdrohne, schreiter, flickspinne, rollbombe, brandwerfer (b_schmelz) |
| `halmen` | Sunken Halmen | 13–18 | flooded town | `flut` | spuckkroete, krallenlaeufer, aschekind, tonrufer, gluttraeger (b_vael) |
| `dornwall` | Fort Dornwall | 16–21 | military ruin | `fort` | deserteur, fernblick, wachgeschuetz, tuersteher, schreiter (b_rhun) |
| `glasfelder` | Glass Fields | 19–24 | irradiated | `glas` | glashirsch, krallenlaeufer, moosmutter, motten, aschekind (b_glas) |
| `graupass` | Grey Pass | 22–27 | mountains | `schnee` | aschhund, borkenkeiler, fernblick, deserteur, glashirsch (b_winter) |
| `morgenrot` | Morgenrot Institute | 25–30 | research facility | `labor` | wachgeschuetz, flickspinne, schreiter, rollbombe, krallenlaeufer (b_null) |
| `tiefenruh` | Deeprest Bunker | 28–34 | bunker | `bunker` | kehrdrohne, wachgeschuetz, moosmutter, tonrufer, flickspinne (b_hausm) |
| `nadel` | The Needle | 32–36 | pylon, last place | `turm` | aschekind, tonrufer, gluttraeger, schreiter, deserteur (b_nadel) |
| `grauzone` | The Grey Zone | from 38 | after the main story, endless | all | all, bosses return |

After defeating the boss, each region opens **danger stage II** (+12 levels) and **III** (+24) with better loot, new affixes for enemies (elite traits) and its own display. The Grey Zone rises by 2 levels per depth and carries random rules at each depth ("Storm: visibility 5 cells"). A boss every fifth depth. Words in the game: "level" is only the number on a person, enemy and item, regions have "danger stage" or "depth", rooms "extension".

Jobs with a fight at the destination: **conquest** in two waves (`goal.waves`: half first, the rest in round `GROUP.wave` or, as soon as the field is empty, all together, elites last). **Rescue**: after the fight follows the place `ziel` with three answers from `RESCUE` (`data/wegtexte.mjs`): reputation, experience or tokens and materials. **Wanted poster**: one fight, elite from the start.
Special expeditions: occasionally (every fourth day*) a time-limited offer in an open region: `sturm`, `konvoi`, `signal`, `jagd`, with its own rule and a special reward.

```js
trip = { region, stage, lv, seed, special, mission, layers: [[{ kind, place, next: [spalten], known, seed }]], at: [ebene, spalte] | null, phase: "weg"|"ort"|"kampf"|"beute"|"ende", spot: { … current place },
         items: [Item], goods: { money, mats, ammo, uses }, xp, steps, saved: traits already used, log: [{ text }], outcome: null|"zurueck"|"sieg"|"niederlage" }
ACTIONS "tour.start { region, stage, special, mission }", "tour.weg { to }", "tour.wahl { option }", "tour.raetsel { move }", "tour.kampf {}", "tour.zug { action }" (passes on to kampf.act), "tour.gegner { battle, items }" (takes over a finished enemyStep), "tour.nehmen { ids|alles }", "tour.zerlegen { id }", "tour.liegenlassen { id }", "tour.weiter {}", "tour.mittel { at }", "tour.umkehren {}", "tour.heim {}"
tripView(state)  regionView(state, id)  spotView(state)
```
The route has 6 to 9 layers* with 2 to 3 places. You see the kind and symbol of the next two layers, more with tracking sense. Kinds: `kampf`, `elite`, `fund`, `ereignis`, `raetsel`, `haendler`, `rast`, `versteck` (visible only with tracking sense), `boss` or `ziel` at the end. You can turn back at any time outside combat and keep the loot. A region has a single route per day (seed from life, day and region). A short trip of fewer than 3 legs does not cost a day: the region remembers what it took (`world.regions[id].gone = { day, at: ["Ebene.Spalte"] }`), those places are empty until the next day (`node.bare`), you only pass through. Taken means what was pocketed or left lying, even if a fight still follows (`node.taken`). Whoever carries too much gets no further until they leave something behind, disassemble or equip it.
Defeat: the loot of the expedition is lost according to the difficulty (worn items never), you wake up in the base with 30 %* health. "Unrelenting": the character is lost and goes into the memorial book.

**Events** `data/ereignisse.mjs`: at least 60 with `{ id, scene, regions, from, once, title, text, options: [{ text, need: { attr, at } | { origin } | { item… } | { rep }, chance(attribute), good: effect, bad: effect }] }`. Effects are data (`{ money, mats, item, hp, rad, xp, rep, flag, fight, note, use }`), never code. Every choice shows beforehand the chance, cost and kind of possible consequence. At least 15 events set `flag`s that change later events, traders or jobs. At least 24 **notes** (`data/notizen.mjs`) tell the backstory.
**Puzzles** `raetsel.mjs`: `schalter` (lamp grid 3 × 3 or 4 × 4, tapping inverts neighbours), `schloss` (four-digit symbol lock with hints, 7 attempts), `rohre` (rotate pipes, 4 × 4 or 5 × 5). Always solvable, from a seed, pure functions. Cancelling is allowed.
**Loot** `beute.mjs`: `dropFor(d, { enemy|spot, lv, luck, stage })`, `lootView`. Guide values* per expedition: 6 to 10 items, on average at least one "Rarely" item, Epic about every third, Legendary about every twelfth from level 15, bad-luck protection after a long dry spell. Unique items at fixed sources, afterwards rarely again.
**Focus per region** (`loot` in `data/gebiete.mjs`): `text` is on the region sheet, the rest makes it come true. `kinds` weights weapon, module and clothing, `classes` and `slots` name preferred weapon types and slots, `mods` preferred modules (slots or IDs, otherwise everything that matches `classes`), `wear` preferred clothing (sets or IDs), `mats` the materials. `more` names what there is more of (`ammo`, `plan`, `use`, `fine`); how much more is in `LOOT_MORE` in `balance/tour.mjs`.

**Scenes** (`art/szenen/<id>.png`): `strasse` empty street with car wrecks · `haus` living room under dust · `keller` stairs into the dark · `lager` campfire with strangers · `haendler` cart with tarpaulins · `funkmast` radio mast in the fog · `bruecke` collapsed bridge · `tresor` vault door · `labor` lab benches, green glass · `schrein` shrine of the Ash Children · `wasser` flooded hall · `werkhalle` machines against the light · `wald` clearing with a pylon · `verletzt` person leaning against a wall · `kinder` playground with swings · `sturm` ash storm · `grab` graveyard with helmets · `zug` inside a railway carriage · `gipfel` view from the pass · `schlafsaal` a hundred beds · `pylon` core of the Needle · `bahnhof` goods wagons, signal box, barrier · `dorf` huts, well, half a wall · `vorgarten` fourteen garden gnomes · `salz` broken-off motorway in a white plain · `fort` concrete wall with a flagpole · `glas` glass wheat with a yellow suit · `posten` radio room of Post 9 · `nadeln` the same with nine pins in the map · `kolonne` seven yellow sleeping bags in a circle · `konzerthaus` choir in the flooded gallery · `amt` file room under water · `hotel` room above the water · `abgelegt` rifle against a stone · `wasserturm` concrete circle with tags on the wire · `ende_still` quiet morning over Post 9 · `ende_licht` lights come on · `ende_ton` singing towers · `tod` empty boots in the dust.

## 7. Base, crafting, trade

`data/basis.mjs`, `basis.mjs`, `handwerk.mjs`, `handel.mjs`, `balance/basis.mjs`. Levels 0 to 5, each with its own picture. Upgrading costs tokens, materials, partly reputation, hero level or generator level.

| ID | Name | Unlocks |
| --- | --- | --- |
| `werkstatt` | Weapons workshop (start 1) | make modules up to quality = level − 1, combine three identical modules into a better one, presets |
| `schmiede` | Forge | repair, raise the level of a weapon or piece up to the hero level, make weapons and clothing, from 4 reroll an affix, from 5 raise rarity (once per item, at most up to Legendary) |
| `lager` | Storage room (start 1) | slots 60, 90, 130, 180, 240, 320* |
| `kranken` | Medical station | healing after returning, make medicine, relearning from 3 |
| `handel` | Trade station | more traders visiting, larger range, better prices |
| `forschung` | Research station | projects (at least 24) in three branches, take 1 to 5 days |
| `wasser` | Water treatment | stew and iodine per day, less radiation |
| `generator` | Generator | power for level 3 and higher of all rooms |
| `gewaechs` | Greenhouse | cloth, chemicals, moss ointment per day |

Traders (`data/haendler.mjs`): `oda` guild, odds and ends and rarities · `brack` Guard, weapons and ammunition · `fenna` Order, modules and technology · `jarek` Brick League, clothing and materials · `ilke` medicine · `moos` travelling, scrap, blueprints, surprises · `stille` black market after an event, very expensive, epic goods. Each with their own buying rate, limited cash box, preference (pays more for their kind of goods), reputation affects price and range, exclusive goods from "Trusted".
**No money machine**: selling is always below buying, even with all bonuses (buying at least 1.15 × value, selling at most 0.55 × value*). Crafting always costs more, at the purchase price of the materials, than selling brings in. Disassembling returns at most 40 % of the material value. Tests prove this for all recipes and bonuses.
ACTIONS `basis.ausbauen { room }`, `basis.ruhen {}`, `basis.forschen { id }`, `werk.modul { base, q }`, `werk.verbinden { ids }`, `werk.waffe`, `werk.teil`, `werk.mittel { id, n }`, `werk.reparieren { id|alles }`, `werk.heben { id }`, `werk.zusatz { id, at }`, `werk.seltenheit { id }`, `werk.zerlegen { ids }`, `handel.kaufen { trader, at, n }`, `handel.verkaufen { trader, ids|mat|use, n }`. Views `baseView, roomView(state, id), recipeView, traderView(state, id)`. `dailyYield(d, out)` at the end of every expedition.

## 8. Missions, factions, achievements

`data/geschichte.mjs`: main story in 7 chapters and an aftermath, 37 steps in total. Each step: title, narrative (two to six sentences, speaking person), goal as data (`{ kind: "besuche"|"besiege"|"boss"|"bringe"|"baue"|"stufe"|"finde"|"ruf", … }`), reward, possible decision with consequences. Chapters: 1 The Cracking (Rustgrove, Crowwood) · 2 Three Frequencies (Track 7, Salt) · 3 Who Sings There (Ironmouth, Halmen) · 4 The Wall (Dornwall; Guard or Order) · 5 Ten Before Four (Glass Fields, Grey Pass) · 6 Morgenrot (Institute, Deeprest) · 7 The Needle. Three endings: `ende_still` switch off, `ende_licht` give the network new tasks, `ende_ton` let it sing on. After that the Grey Zone and epilogue jobs.
`data/auftraege.mjs`: repeatable templates for all seven kinds from the request, with their own texts per faction, plus per faction a fixed series of 5 jobs with a finale and an exclusive item. Up to 5 offers are on the board, at most 4 run at the same time.
`missionen.mjs`: `boardView`, `journalView`, `onEvent(d, event, out)` (called by `spiel.mjs` with the messages after every action), ACTIONS `mission.annehmen`, `mission.abgeben`, `mission.aufgeben`, `mission.wahl { option }`, `mission.lesen`.
`erfolge.mjs`, `data/erfolge.mjs`: at least 45 achievements, statistics (`count(d, id, n)`), collection overview, `collectionView`, `featView`, `statsView`. Achievements give small one-off rewards.

## 9. Storage

`spiel.mjs`: `newGame(options, seed) → state`, `apply(state, action) → { ok, state, items } | { ok: false, error }` (all tables, then `onEvent` and achievements), `summaryOf(state)` (library, at most 110 characters), `check(state) → "" | reason`, `mend(state) → state | null` (unknown items are dropped, an unreadable expedition ends at Post 9, an unreadable trade starts over).
**Two storage areas.** `storage.save()` carries the service book (running lives and own saves), `storage.storeSettings()` everything above that: preferences, memorial book, statistics across all lives, achievements.

`gesamt.mjs` (`OWN_SCHEMA = 1`): `own = { v, prefs, memorial, lives: [{ key, name, level, day, seconds, wins, foes, bosses, quests, trips, done, end: ""|"gefallen"|"beendet" }], before, feats: { id: name } }`. It hangs on the shelf as `shelf.own` and is updated by keepState, addProfile, dropProfile and bury, but only on a new day, new level, new achievement or end of a life. The same object means: nothing to write. At most 40 lives individually, older ones as a sum in `before`. `ownOf(shelf)` → map for storeSettings or `null` (file from a newer version, never overwrite). `recordView(shelf)` for the "Statistics" page, `pref(shelf, name)`, `setPref(shelf, name, value)`. Every entry in the memorial book carries the key of its life (`key`, the seed): if the service book could not be written when making the entry, the next attempt replaces the entry. `endLife(own, key)` closes the row of a life that was unreadable and is being thrown away (`dropLost`). If preferences and memorial book were still in the service book (first version), `parse` takes them over.

`ablage.mjs`: `SCHEMA = 1`. Shelf `{ v: 1, active, serial, profiles: [{ state, savedAt, serial, manual: [{ state, savedAt, serial } | null ×3] } | null ×4], lost: [{ at, raw }] }`, plus `own` in memory. `emptyShelf(settings)`, `parse(text, settings) → { shelf, repaired, text } | null` (checks thoroughly, never throws, a broken profile does not affect the others). **Nothing unreadable is deleted:** what `check` rejects stays unchanged in `lost` and is written along (at most 8). In its place applies, in order, what `mend` rescues, the most recent own save, otherwise a free slot. If a later version can read it, `parse` puts it back in its own or a free slot. `text` is the sentence for the message about it. `shelfView(shelf).lost` shows `[{ at, name, level, day, sub, savedAt, saves, text }]`, `dropLost(shelf, at)` deletes on request. `write(shelf) → text` has a cache per unchanged section (list of the objects last written, compared by identity; `WeakMap` makes Qt 6.10.3 crash during cleanup), character-identical to `JSON.stringify`. Own saves only outside of fights, not on "Unrelenting".

## 10. Images

Tools `tools/oedland/stift.mjs` (style, colours `F`) and `tools/oedland/bildwerk.mjs` (SVG → palette PNG, contact sheet). **Style:** ink and gouache as in a drawn post-apocalyptic album. Strong dark outline, flat colour areas with grain, shadows as hatching, rust and dirt as stains, light from the top left. Muted palette (grey, brown, olive, rust, ochre), but bright enough: the display is matte and darker. Clear silhouette, light-dark separation from the background, no soft gradients, no writing in the image except tiny invented signs. Lots of detail: rivets, cables, patches, scratches, straps, folds.
Generators with a fixed seed under `tools/oedland/<bereich>.mjs`, output directly to `modules/ch.paperhub.oedland/art/…`. Only palette PNG (32 to 96 colours). Current stock 1221 files and about 35 MB, no image over 0.6 MB.

| Folder | Size | Note |
| --- | --- | --- |
| `art/waffen/<id>.png` and `<id>-<platz>.png` | drawing area 1400 × 520, cropped | body without interchangeable parts, base parts per slot (lauf, griff, magazin, schaft, energie) individually. Muzzle to the right |
| `art/waffen/k/<id>.png` | 320 × 120 | whole weapon with base parts |
| `art/module/<id>.png` | at the scale of a rifle | on the weapon and on large areas (`Look.big`). Lists show the compact symbol from `art/dinge` |
| `parts/waffenbild.mjs` | generated | `WEAPON_ART = { id: { body: [x,y,w,h], parts: { platz: [x,y,w,h] }, anchors: { platz: [x,y] }, scale } }`, `MOD_ART = { id: { w, h, px, py, over } }`. The module lies with (px, py) on the anchor, size × scale. over: above the body |
| `art/figur/grund.png`, `art/figur/<teil>.png` | area 640 × 1120, cropped | standing person from the front, clothing as layers, `parts/figurbild.mjs`: `FIGURE = { id: [x,y,w,h,z] }`. `figureLayers(equip)` lays the layers from back to front, backpacks with a second image `<teil>_vorn` for the straps |
| `art/dinge/<id>.png` | 176 × 176 | symbol image for every piece, consumable, every material (`mat_<id>`), every ammunition (`ammo_<id>`), `marken`, `bauplan` |
| `art/gesichter/<id>.png`, `-k.png` | 420 × 520, 168 × 168 | with background area |
| `art/gegner/<id>.png`, `art/gegner/k/<id>.png` | 640 × 640, 168 × 168 | transparent, k = own composition, easy to read on the field |
| `art/gegner/k/held.png`, `geschuetz.png`, `soeldner.png` | 168 × 168 | |
| `art/gebiete/<id>.png` | 1500 × 620 | |
| `art/szenen/<id>.png` | 1500 × 700 | |
| `art/titel.png` | 1620 × 2160 | top third calm for the lettering, bottom calm for buttons |
| `art/karte.png` | 1620 × 1500 | drawn map, `parts/kartenbild.mjs`: `REGIONS_AT = { id: [x,y] }`, `BASE_AT` |
| `art/basis/grund.png`, `art/basis/<raum>-1..5.png` | 1540 × 1160 | cutaway of Post 9 with nine rooms, `parts/basisbild.mjs`: `ROOMS_AT = { id: { box: [x,y,w,h], art: [x,y] } }`, level 0 = empty room in the base image |
| `art/basis/gross/<raum>-0..5.png` | 1.8 times the room size, about 760 × 460 | the same room for the room page, with more detail |
| `art/kampf/boden-<ground>.png` | 1512 × 1512 | 12 floors, calm and light so that figures stand out |
| `art/kampf/<objekt>-<gruppe>.png` | 168 × 210, flush at the bottom | groups `stadt`, `natur`, `werk`, `eis` |
| `art/kampf/zone-<art>.png` | 168 × 168 | feuer, gift, strahlung, rauch, schlamm, busch, mine |
| `art/zeichen/<name>.png`, `<name>-hell.png` | 72 × 72 | ink signs for interface, attributes, status effects, places, intents, factions |
| `art/rahmen/*.png` | | metal plates, rivet strips, paper surfaces for `BorderImage` |
| `art/preview.png` | 1500 × 900 | banner |

## 11. Interface

Portrait format 1620 × 2160. Building blocks in `parts/`, pages in `screens/`. `Main.qml` owns state, saving, page changes, worker. Pages receive `game` (contract in [`WASTELAND-UI.md`](WASTELAND-UI.md)), calculate their view from it and report `act(action)` and `go(page, args)`.
Header (height 116): name of the page, tokens, day, "Pause". Footer in the base (height 150): six tabs Base, Character, Equipment, Workshop, Map, Journal.
Rarity always with colour **and** sign **and** word. Comparison with ▲ better and ▼ worse, plus a plus or minus sign; green and red are only an extra. Pages are paged instead of scrolled.

| Page | Content |
| --- | --- |
| `titel` | title picture, "Continue", four profiles, "New life", "How WASTELAND works", "Back to library" |
| `erstellen` | portrait, name, origin, attributes, difficulty. Good presets, can be started immediately |
| `basis` | cutaway view with tappable rooms, next step of the story, main button "To the map" |
| `raum` | per facility, upgrade with before and after and its functions (forge, crafting, research, medicine, storage, trader list) |
| `charakter` | figure with equipment, attributes, derived values, abilities, access to talents, statistics |
| `talente` | seven trees |
| `ausruestung` | eleven slots, list with sorting and filter |
| `stueck` | one item large, values, damage calculation, comparison with what is worn, equipping, "Into the hand", disassembly |
| `saetze` | three equipment sets, belt |
| `werkstatt` | large weapon with module slots, matching modules, before and after, three presets |
| `haendler` | range, your own selling, comparison with what is worn |
| `karte` | world map, region sheet with danger, loot, enemies, stage I–III, belt, start |
| `tour` | route map, place with scene and choice, puzzle, loot, conclusion |
| `kampf` | field, preview, actions, messages |
| `journal` | main story, running jobs, board, factions |
| `szene` | step of the story with picture, person, text and decision |
| `chronik` | statistics, achievements, collection, notes |
| `hilfe` | rules in short chapters, numbers from `balance` |
| `staende` | three own saves per profile, delete profile |
| `ende` | end of the story or of the life with life story |

## 12. Target values of the simulation

A simple, sensible player (`tools/oedland/simulation.mjs`) on "Normal": a fight takes 3 to 7 rounds, 92 to 98 % of fights won, 6 to 16 % of expeditions fail. Level 10 after 9 to 14 expeditions, 20 after 28 to 40, 30 after 55 to 75, main story possible after 60 to 90. Four play styles (rifle, close combat, technique, secretiveness) are at most 20 % apart. Tokens are scarce throughout the game but never empty. "Light" fails under 5 %, "Severe" 15 to 30 %.

## 13. Rules for the code

- The rules run in Node 20 **and** in Qt 6.10 (V4). For forbidden language features see [`GAME-GUIDELINES.md`](GAME-GUIDELINES.md) section 13. No `Date`, no `Math.random` in `rules/`.
- No placeholders, no button without a function, no faked content.
