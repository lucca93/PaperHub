# LANDMARKS: expansions for long-lasting fun

Supplements [LANDMARKS-STRUCTURE.md](LANDMARKS-STRUCTURE.md) and has the same rank. In case of contradiction, this document applies. The balance simulation may change numbers marked with *. They exist only in `rules/balance.mjs`, and this document is kept up to date.

Status: fixed after an independent review of the base game and of the design. All expansions are built (28 December 2026).

## 1. What the base game lacks

| Observation | Answer |
| --- | --- |
| In late rounds, resources lie unused in full storage | New costs from the balance simulation and **masterpieces** as a big goal |
| Every game offers the same nine buildings | Different **masterpieces** per game, plus **gifts**, more contracts, events and scenarios |
| After winning there is no further goal | **Chronicle**, **Map of the Day**, **honorary marks**, best values |
| Eight pages of rules before the first game | Book 1 of the chronicle introduces the game step by step, **hints** in the game, **advice** on request |
| Full maps are hard to read | **Overview** of the map with areas, influence and routes |
| The game shows points, but not the reason | Explanations in complete sentences (section 11) |

Principle: the base game stays simple. Masterpieces, gifts and events can be switched off individually. Nothing is locked, except the chapters of the chronicle, which follow one another. No streaks that can be lost, no reminders.

## 2. Masterpieces

Large, unique constructions. At the start three (short game: two) lie open and ready for everyone. Each is built only once. Whoever builds first has it. Building it is the build action of the turn, with the same site rules as any building (new tile or one of the eight squares around it, not built on). They cost 15 resources* with a focus, in short games 2 less*. So players save up for them deliberately. In medium games they should mostly be built in rounds 6 to 11, never as an opening.

`rules/works.mjs`, pure data with the same fields as `buildings.mjs` (`fits`, `ground`, `place`, `water`, `trades`, `reach`) and additionally `scenarios`, `final`, `perRoute`, `perOrder`. `buildings.mjs` supplies **one** source of information `kindOf(id)` for buildings and masterpieces. Engine, map, storage, computer opponents and texts now ask only this. The list of castles in `board.mjs` gives way to the field `reach` (0 = only its own tile, 1 = also the eight neighbouring squares).

| ID | Name | Wood, Stone, Food, Gold* | Points* | Terrain | Scenarios | Effect |
| --- | --- | --- | --- | --- | --- | --- |
| `dom` | Cathedral | 2,7,2,4 | 11 | meadow or road side | all | Place on roads. Every contract you fulfil afterwards earns 3 points* more |
| `universitaet` | University | 2,3,3,7 | 3 | meadow or road side | all | At the end 2 points* per different type of the nine ordinary buildings you own |
| `messe` | Exhibition hall | 5,1,3,6 | 9 | road side | all | Place on roads, bank 2:1. Each of your new routes earns 1 point* more, including those created by building it |
| `leuchtturm` | Lighthouse | 4,7,1,3 | 10 | lake side | `fluss`, `kueste`, `inseln` | Place on waters. Each of your new water routes earns 1 point* more |
| `bergfeste` | Mountain fortress | 2,8,2,3 | 13 | mountain side | where at least one fifth of the tiles have mountains | Influence 5*, also in all areas of the eight neighbouring squares |
| `jagdschloss` | Hunting palace | 7,2,4,2 | 5 | forest side | all except `inseln` | At the end 2 points* per tile of the largest forest in which you have influence and nobody has more than you, at most 16* |
| `zehntscheune` | Tithe barn | 6,2,6,1 | 12 | at least 2 meadow sides | all | Your storage holds 14* per resource. At the end the stock counts double, at most 12 points* |
| `muenze` | Mint | 1,5,2,7 | 8 | any landscape except pure water | all | Delivers 2 Gold* per turn. The bank trades your Gold 1:1* |
| `rathaus` | City Hall | 5,5,3,2 | 10 | meadow or road side | all | At the end 2 points* per own building on the eight neighbouring squares |

Precise rules:

1. **Landmark:** no discount, no landmark points, does not count for "Protector". A monastery keeps its bonus for routes.
2. **Neutral place:** Cathedral and Exhibition hall take it over, and their connections count by the ordinary rule. All others leave it neutral. A Lighthouse on a jetty owns the water side; the road side stays neutral.
3. Routes are scored as soon as a construction has `place` **or** `water`.
4. Surcharges and discounts from events also apply to masterpieces; Flooding blocks them like all buildings. Discounts for castles do not apply to the Mountain fortress.
5. Masterpieces have influence 2* where nothing else is stated. They count as buildings for "Good neighbours", "Large country", "City Hall" and ties, not for "Diversity", "Castle owner" and the University.
6. Bonuses on routes are added after halving and stack with town, monastery and Trade boom.
7. A masterpiece never replaces a village and cannot be upgraded.
8. For the Cathedral, contracts fulfilled at the end of the same turn also count.
9. The card of each masterpiece shows who could afford it right now. That makes the race visible.

State: `state.works: [{ id, owner: null | seat, turn: null | turn }]`, empty when switched off. Build with `{ type: "bauen", building: "dom", x, y }`. `buildOptions` and `sites` supply them too, with `work: true` in addition. All points of the masterpieces (construction, contracts of the Cathedral, final points) are in the new category `werke` "Masterpieces"; bonuses on routes are with the trade routes.

**Bank:** rate = 3, or 2 with Trading post, Port or Exhibition hall (they do not add up), on Market day 1 less, never below 1. Jacob's gift makes one trade per turn 1:1. The Mint only makes giving Gold 1:1. Hence `bankRate(state, give)`; the bank shows the rate per resource.

**Storage:** `storeLimitOf(state, seat)`. The storage module checks tiles and masterpieces before the stocks.

## 3. Gifts

Every player plays with a character and its gift. Humans also choose one of the six characters, and the picture then appears for them too. Each character and each coat of arms sits at the table at most once. Without gifts, the character is only picture and preference.

| Character | Gift | Effect |
| --- | --- | --- |
| Kunigunde | Fortress right | Castles cost you 1 Wood, 1 Stone and 1 Gold less* |
| Jacob | Commercial skills | Once per turn the bank trades 1 for 1 for you |
| Adelheid | Vows | You have one more contract of your own |
| Konrad | Construction works | You can also build two squares away in a straight line. Towns cost you 1 Wood, 1 Stone and 1 Food less* |
| Vreni | Hard-working hands | Every second round* your Farmhouses deliver 2 Food instead of 1 |
| Wendel | Instinct | The new display costs you nothing, and you may also hold a tile in the same turn |

`rules/gifts.mjs`, data only. The rules ask `giftOf(state, seat)`, which without gifts switched on is an entry with no effect. Order of surcharges and discounts: event, scenario, gift, landmark, never below 0. Per turn Wendel may hold once and redraw the display once, in any order. Masterpieces benefit from Konrad's range. Jacob's trade is recorded in the state as `used.fair`. Goal of the simulation: each gift earns 4 to 8 points against the same style of play without a gift (medium game, two players), and all lie at most 3 points apart. The computer must know how to use each gift. Measured on 28 December 2026 (master, 336 games each, roughly ±2): Kunigunde 6.0, Jacob 8.8, Adelheid 4.8, Konrad 6.6, Vreni 7.3, Wendel 6.7 points.

## 4. More variety

- **Contracts:** at least 32 (previously 22). In every scenario at least 20 must be suitable (a long four-player game with Adelheid needs 16). Spatial contracts take precedence over mere counting. New, for example: a row of your own buildings (3, 3, 3), buildings in three to four corners of the map, places on one connected road (5, 6, 6), a building on each of the six landscapes (short and medium), being ahead in three areas at once, placing a tile so that it borders three others, a lake with your own ports (`fluss`, `kueste`, `inseln`), closing an area that belongs to someone else.
  - `builds` names the buildings without which a contract cannot be achieved. If a chapter forbids one of them, the contract is not laid out there.
  - Goal: a master who does not pursue the contract fulfils it in 55 to 85 of 100 games. None fulfils itself, none as early as round 1. Counting contracts such as "Builder" exist only as own contracts, not as common ones (`common: false`).
  - Whoever fulfils a common contract **in the same round** as the first player also counts as first.
- **Events:** each must change at least 15 of 100 best moves. Previous ones without effect are replaced:
  - `duerre` Drought: every building costs 1 Food more.
  - `winter` Winter: every building costs 1 Wood more.
  - `ernte` Rich harvest: whoever places a tile with meadow receives 2 Food more.
  New:
  - `zuzug` Recruitment: villages and towns earn 2 points* more, including the upgrade.
  - `fest` Folk Festival: every contract fulfilled in this round earns 4 points* more, also during another player's turn.
  - `zimmerleute` Walking carpenters: you may build twice in this round, by the same site rule. A village just built does not become a town in the same turn. The computer saves up for this and uses the second construction.
  - `pilger` Pilgrimage: whoever places a monastery or a tile next to a monastery (eight squares) receives 2 Gold and 1 point* once. Not in `fluss` and `inseln`.
  The announced event always applies: `next.event = next.nextEvent`, only the one after next is calculated anew.
- **Scenarios:** two more with their own weight column in `tiles.mjs` and their own start card. `salz` Salt road: many roads and crossroads, at the start there is a road across 5 tiles without a place, routes of 4 tiles or more earn 2 points* more. `forst` Dark forest: large forests, whoever closes a forest receives 6 instead of 3 points*. Images: `art/schmuck/szenario-salz.png`, `szenario-forst.png`, `szenario-zufall.png`.
- **Random:** in "New game" the landscape can be drawn by lot. The drawn landscape is saved, and a rematch keeps it.

## 5. Chronicle

A journey in three books of six chapters each: "Years of training", "Journeyman years", "Princely years". Each chapter is a game with a fixed starting position, two to three short sentences of a character's story and three goals. Each goal earns a seal. The next chapter opens with the first seal. Each chapter can be played any number of times, and seals obtained remain.

`rules/chronicle.mjs`: `CHAPTERS = [{ id, book, name, story, teller, setup, players, seed, limits, goals: [{ text, have(state, seat, board), need, aim }], needs: [3 numbers] }]`. The numbers of the goals are stored with the chapter in `needs`, not in `balance.mjs`.

- `limits` are settings that `newGame` looks up via the chapter's ID rather than storing them freely: `rounds`, `orders: false`, `buildings: [allowed types]`, `goods`, `works: [IDs]`, `common` and `own` (contracts). The stack follows the chapter's number of rounds.
- `have` relies only on the state (tiles, buildings, routes, areas with their turn), never on the history.
- The human always sits on seat 0.
- The progress of the goals is shown during the game at the very top of the "Contracts" sheet.
- For chapters, the winner page shows the three goals with seals, a sentence from the character and "Next chapter" as the main button.

**Book 1, Years of training** (introduces exactly one thing per chapter)

| No. | Name | Narrator | Setup | Story | Goals |
| --- | --- | --- | --- | --- | --- |
| 1 | The first field | Vreni | Kingdom, 6 rounds, Vreni as apprentice, no contracts, only Farmhouse, Sawmill, Stone quarry | The land is empty, but the soil is good. Lay tiles and build your first businesses. They deliver something to you every turn. | 3 buildings; Farmhouse, Sawmill and Stone quarry; 30 points |
| 2 | The Road to the Market | Jacob | Kingdom, 8 rounds, Jacob as apprentice, plus Trading post and Village | Goods want to travel. Connect two places with a road, then the road earns points. If one end is mine, I earn too. | take part in 2 trade routes; 6 points from routes; a route across 4 tiles |
| 3 | Who owns the forest? | Wendel | Dark forest, 10 rounds, Kunigunde as apprentice, slightly more starting stock, plus Castle | Kunigunde says the forest is hers. Whoever has the greatest influence there is right. A castle counts as much as three businesses. | a castle; greatest influence in a forest of 7 tiles; greatest influence when closing an area |
| 4 | City law | Konrad | Kingdom, 9 rounds, Konrad as journeyman, contracts, all nine buildings | A village can become a town. Now contracts are added. Whoever fulfils a common one first receives more. | 2 contracts; 3 contracts; a town |
| 5 | The whims of the weather | Adelheid | River landscape, 10 rounds, Adelheid and Konrad as journeymen, events | On the river nothing stays as it is. You learn one round ahead what is coming. Use the time. | a port; 3 water routes; win |
| 6 | The masterpiece | Kunigunde | Kingdom, 15 rounds, Kunigunde as master, everything except gifts, two masterpieces (University, Mint) | Your apprenticeship is over. Two great constructions are waiting, and there is only one of each. I will give you nothing for free. | 7 different buildings; a masterpiece; win |

**Book 2, Journeyman years:** medium games against masters, one chapter each in River landscape, Alpine region, Northern coast, Island world, Salt road and Dark forest. The first chapter introduces the gifts.
**Book 3, Princely years:** tight starting positions, princes, up to three opponents, a long final game in the Kingdom.

| No. | Name | Setup | Goals |
| --- | --- | --- | --- |
| 7 | What you can do well | River landscape, Jacob | 2 ports; 5 water routes; more route points than Jacob |
| 8 | The High Pass | Alpine region, Kunigunde | greatest influence in a mountain range of 3 tiles; 2 castles; more area points than Kunigunde |
| 9 | A Light in the Storm | Northern coast, Adelheid and Jacob, Lighthouse is on offer | 4 contracts; Lighthouse; win |
| 10 | Between the islands | Island world, Vreni and Adelheid | a town; 6 buildings around one of your own villages or towns; win |
| 11 | The Salt Road | Salt road, Jacob and Konrad | a route across 5 tiles; one road connects 16 places; more route points than Jacob |
| 12 | In the Dark Forest | Dark forest, Wendel and Vreni | greatest influence in a forest of 4 tiles; close an area; win |
| 13 | Empty storage | River landscape, Vreni as prince, almost no stock, no gifts | 3 buildings in the first 5 rounds; 20 points from Mills; win |
| 14 | The Peace of the Castle | Alpine region without castles, Kunigunde as prince, Wendel as master | greatest influence in 3 areas; 30 points from areas; win |
| 15 | Five messengers | Island world, 10 rounds, Adelheid and Wendel as princes, five common contracts, no gifts | 4 contracts; 3 common ones first; win |
| 16 | The Great Fair | Salt road, Jacob as prince, tight stock, Exhibition hall and Cathedral | 35 points from routes; Exhibition hall; win |
| 17 | The Great Council | Dark forest, Konrad as prince, Wendel and Adelheid as masters | 2 villages or towns; 2 towns; win |
| 18 | The crown | Kingdom, long, Kunigunde and Konrad as princes | 8 different buildings; 2 masterpieces; win |

Measurement: book 1 with a journeyman on seat 0, first goal in at least 75, second in 50 to 85, third in 15 to 50 of 100 games. Books 2 and 3 with a master on seat 0, first at least 60, third 10 to 45.

Measured on 28 December 2026 with `tools/landmarken/eichen.mjs`, share of games in percent for goal 1 / 2 / 3. "Incidental" plays for points and does not know the goals; the targets apply to this (200 games, ±7). "Targeted" pursues the three goals, which is more how a human plays (100 games, ±10). "Fixed" is the chapter's fixed seed, played incidentally (36 games, ±17; for chapters 2 to 4 and 14, 120 games, ±9).

| No. | incidental | targeted | fixed |
| --- | --- | --- | --- |
| 1 | 100 / 72 / 26 | 100 / 91 / 27 | 97 / 69 / 14 |
| 2 | 100 / 61 / 25 | 100 / 84 / 28 | 100 / 63 / 30 |
| 3 | 74 / 68 / 21 | 89 / 73 / 19 | 82 / 77 / 10 |
| 4 | 94 / 76 / 33 | 96 / 80 / 38 | 99 / 93 / 41 |
| 5 | 100 / 68 / 42 | 100 / 97 / 32 | 100 / 69 / 28 |
| 6 | 90 / 67 / 20 | 100 / 84 / 12 | 92 / 75 / 22 |
| 7 | 83 / 50 / 27 | 100 / 99 / 53 | 86 / 56 / 28 |
| 8 | 71 / 60 / 12 | 83 / 91 / 25 | 86 / 61 / 14 |
| 9 | 88 / 16 / 38 | 92 / 52 / 25 | 97 / 17 / 36 |
| 10 | 82 / 38 / 33 | 84 / 94 / 19 | 86 / 31 / 28 |
| 11 | 68 / 67 / 22 | 79 / 83 / 38 | 67 / 64 / 28 |
| 12 | 76 / 49 / 24 | 88 / 62 / 15 | 94 / 53 / 22 |
| 13 | 86 / 7 / 25 | 82 / 92 / 6 | 100 / 19 / 33 |
| 14 | 79 / 22 / 35 | 95 / 32 / 30 | 79 / 43 / 37 |
| 15 | 89 / 45 / 27 | 96 / 69 / 25 | 89 / 47 / 31 |
| 16 | 68 / 27 / 12 | 77 / 41 / 7 | 100 / 36 / 14 |
| 17 | 69 / 7 / 21 | 100 / 19 / 6 | 69 / 14 / 33 |
| 18 | 85 / 51 / 32 | 100 / 58 / 23 | 83 / 36 / 33 |

On average, incidental play earns 1.9 seals per game in book 1, 1.5 in book 2 and 1.3 in book 3; with a journeyman instead of a master, 1.1 and 0.9.

## 6. Map of the Day

`rules/daily.mjs`: `dayKey(date) → "2026-12-28"` only from year, month and day of local time, `isDay(text)` with back-calculation and limits 2026-01-01 to 2099-12-31, `dayGame(key) → { setup, players, seed }`. The same follows from the date for everyone: landscape, opponents, masterpieces and stack. Monday is leisurely, Sunday demanding. Short or medium length. Landscape and first opponent are never the same twice in a row.

| Day | Length | Opponents | Plus | Wins Master / Journeyman |
| --- | --- | --- | --- | --- |
| Monday | short | Apprentice | | 100 / 92 |
| Tuesday | short | Journeyman | events | 83 / 44 |
| Wednesday | short | two Journeymen | events, masterpieces | 67 / 33 |
| Thursday | medium | Journeyman, Master | events, masterpieces | 38 / 7 |
| Friday | short | two Masters | everything | 56 / 8 |
| Saturday | medium | two Masters | everything | 36 / 22 |
| Sunday | medium | Prince, Master | everything | 33 / 3 |

Wins in percent with a master or journeyman on seat 0, 84 days from 28 December 2026 with three games each (±17), Thursday with the final journeyman with eight games each (±10 and ±5).

- The day is determined when the map table is shown and again on tapping. After that only `setup.day` counts, even after midnight.
- The map may be played several times. The first attempt and the best result are shown. Without advice always ranks above with advice, then win above defeat, then points.
- A month page shows the days played. Past days can be played, future ones cannot. 400 days are kept.
- Before 2026: "The tablet's date is not right. Set it, then the Map of the Day will be here."

## 7. Honorary marks and best values

- `rules/honors.mjs`: 24 honorary marks `{ id, name, text, medal, check(record, state, shelf) }`. `medal` is one of the names `krone, karte, burg, handel, natur, stadt, buch, zeit, figuren, werk, landmarke, stern` (image `art/schmuck/medaille-<name>.svg`, not yet obtained `medaille-leer.svg`). The focus is on styles of play and discovery: a win without a trading post, a win with every character, every scenario, every masterpiece, a prince defeated, every length, a book completed; 100 wins are not needed. Point targets depend on the length and are at a master's 90th percentile, measured after the latest balance: short 130, medium 190, long 285. Wins against "masters or princes" do not count against journeymen and apprentices. "Without a trading post" also means without a port.
- Honorary marks apply to everyone on this tablet. Those of the "Prince defeated" kind require exactly one human at the table.
- All are visible from the start.
- Best value per scenario, length and masterpieces yes or no, only free games and first attempts of the Map of the Day, only without advice. The first entry of a class is saved silently. It is only called "New best value" once it is beaten.

## 8. Help in the game

- **Hints:** `rules/lessons.mjs`, `[{ id, text, when(state, seat, facts) }]`, short sentences that appear once at the right moment: first placement, contracts in this game, first affordable build option, missing resources and bank, first possible castle including influence, first possible route, first area that can be closed to your own advantage, hold slot, first contract within reach, announced event, first masterpiece within reach, last two rounds. At most one at the start of the turn and one after placing, the latter only about building itself. In the result field, never over the status line. Can be switched off. What has been seen is in `prefs.seen`.
- **Advice:** a button lets the computer calculate as a master for your own player and shows the move as a suggestion on the map, with a short explanation: what placing and building earn together and, if another move would earn more points right now, what still speaks for the suggestion. Advice must never reveal anything hidden: if the plan begins with holding or a new display, it shows only this step. Placing remains your own decision. The note `state.advised` is set and saved before anything appears, and it survives undo. In book 1 there is no note.
- **Overview:** a button next to the map switches to the "Property" view: landscape faded, coat of arms large instead of building picture, for each forest and mountain range of 3 tiles or more its size, open or closed and who is ahead, routes as lines. A tree or mountain symbol next to the number says whether it is a forest or a mountain range. Tapping again leads back. Implementation: an additional layer with `Loader` over the existing tiles (85 percent veil in parchment), outline only on the outer edges of an area, size on a square without a building, routes as rectangles from square centre to square centre along the actual path (`board.mjs` supplies its squares), coats of arms on top. Calculate once on opening. Closes as soon as a tile is chosen or the turn changes.
- **Announce the end:** header "Another 2 rounds" and "Final round", plus once the sentence "After that, open areas, mills and stock count."

## 9. State and storage

There are no published saved games yet. `SCHEMA` and `VERSION` stay 1, the new fields are mandatory. Exceptions: `building.first` and the counter of the Apprentice level may be missing.

```js
setup    = { scenario, length, events, works, gifts, chapter: id|null, day: "YYYY-MM-DD"|null }   // never changes
state   += { advised: bool, works: [{ id, owner, turn }] }
used     = { hold: bool, swap: bool, fair: bool, builds: 0..2 }
player.character   mandatory for humans too, all different, as are the coats of arms
shelf   += { chronicle: { [chapter]: { seals: [3 × bool], alone: [3 × bool], points } },        // alone: without advice
             days: { [day]: { first: { points, won, advised }, best: { points, won, advised }, plays } },
             honors: { [id]: time },
             best: { ["scenario/length/0|1"]: { points, name, at } } }
stats   += { characters: { id: { played, won } }, works: { id: number } }
prefs.seen = [IDs]                                                                               // at most 40
completion += { chapter, day, advised, works, news: { honors: [id], seals: [0..2], best: bool } }
```

- Seals, days, honorary marks and best values are created in the same call of `finishGame` that takes the game out. This way nothing counts twice after a crash.
- **One order for "the current game":** `savedAt = max(now, largest value in storage + 1)`. `start(true)`, map table and library line ask the same function `currentGame(shelf)`.
- At most one open game per chapter and per day. Tapping again asks: "Continue", "Start over", "Cancel".
- Start over and "Once more" for chapter and day: same seed, same seats, `advised` false. Free games: new seed, the rematch changes who starts.
- **Checking:** a game is only dropped if it cannot be played. An unknown chapter, or a chapter that does not match scenario, length and seats, becomes `null`. Every built masterpiece matches exactly one tile (type, owner, turn). Two constructions per turn only under carpenters. A damaged entry in `days`, `chronicle`, `honors` or `best` is dropped on its own.
- **Write sparingly:** the text of every unchanged part (games, completions, days, chronicle, honorary marks, best values) is kept, recognised by object identity; only what changed is rewritten. The result is character-identical to `JSON.stringify`. The other games keep at most the last 8 turns of history.

| Case | Games | Levels, best values | Day and seals |
| --- | --- | --- | --- |
| Free game | yes | yes | – |
| Day, first completion | yes | yes, without advice | first and best |
| Day, repeated | yes | only a first win for level, character and length | best only |
| Chapter, first completion | yes | levels only | seals |
| Chapter, repeated | yes | only a first win for level, character and length | seals only |
| With advice | yes | no | with note |
| Aborted, replaced, deleted | no | no | no |

## 10. Interface of the new parts

- **Map table:** Resume, New game, Chronicle (with next goal), Map of the Day, below them the open games. At the bottom Game rules, Statistics, Finished, Library. Quick start is dropped in favour of the Map of the Day if there is not enough room. If storage is completely empty, `start(false)` also leads to the map table: "New here? Start with chapter 1" as the main button, next to it "Free game". The main button opens the page of chapter 1 with the three goals; only there does the game begin.
- **Default for the first free game:** apprentice, short, without events, masterpieces and gifts. After that the last choice applies.
- **New game:** seven landscapes and "Random", three switches for events, masterpieces and gifts.
- **Statistics:** pages for overview, best values and honorary marks.
- **Game:** masterpieces appear in the build selection as soon as a building site fits, and in the "Buildings" sheet with their owner. A tap explains them.
- If an open game is more than 7 days old, opening it first shows "What has happened so far": on the left the last round and the event, on the right all your open own contracts, at most 7, then "and n others".

## 11. Improvements to the base game (from the review)

1. **Button positions and lock:** `Input.hold(500)` at the end of `act()` and `undo()`, after saving. In the build phase, "End turn" must never lie under "Place here". On the pages directly before and after the game, all buttons that lead onwards end at y 2010. In the strip below lies "End turn" during the game. On these pages only "Done" and "Results" are there. Tested with `test_secondTapAfterTheGame` and `test_secondTapAfterTheSeat`. The lock is always the last thing in the action, also when paging and changing pages. Position in the control panel: without a draft Rotate 0, "Hold" 272, "Bank" 580, "New display" 904, "Undo" 1244; with a draft "Place here" 272 to 892, "Bank" 904, "Undo" 1244; while building "Undo" 0, "Building" 272, "Bank" 904, "End turn" 1244. "Next" in the opponent panel lies only on the right. No button that commits anything lies underneath any button afterwards. Tested with `test_buttonPlaces`, `test_buttonPlacesInPlay` and `test_everyKeyBrakes`. Tapping the chosen tile or building again changes nothing. "Undo" first takes back the draft, then the selection and only after that a real step.
2. **Explain points:** the result field shows up to three sentences of the rules, highest points first, and the squares involved are marked in the preview. Fulfilled contracts are always named, own and others', also in the review of your own last turn. Points from other players' turns have their reason too: a single item with the rule's sentence, several with their categories, in the short line the category, for example "(Anna +12 for Areas)". The history shows five turns per page so that three other players with their points also fit. After building, a hint disappears and the result of the construction appears.
3. **"Exchange and build":** if one trade is enough, the build button is called this, and the result field names the trade: "The Bank takes 6 Wood and gives 2 Stone." `tradePlan(state, cost)` gives from the most plentiful first. One step for undo. The "Bank" button stays open for the whole build phase.
4. **Storage full:** "Storage full: 1 Food is lost." in the preview, a "full" sign in the player bar, not only by colour.
5. **Build phase:** status "Choose a building or finish the turn". "End turn" is only the main button when nothing is affordable or something has already been built. Frames around freshly placed tiles disappear in this phase.
6. **Map:** once a tile is chosen, no possible square lies under a button or outside the view. "Zoom out" goes as far as the whole map. In the whole map, a tap zooms in at that spot.
7. **End:** the winner page shows "of which at the end" for each player.
8. **Rule book:** example maps must be laid according to the rules (test across all `Scene`). Numbers in texts always come from `balance.mjs`, also in `buildings.mjs`. Add: the map edge counts as closed; an area without a building only counts at the end, then in full; a pair that has received points earns nothing more when building at the other end; water routes are trade routes; free new display; simultaneity of contracts.
9. **Small things:** tile card "Favourable for Stone quarry" instead of "Landmark: Mine". With only a single human, the contracts button always opens theirs. No "No event" field. Label the stack count or leave it out.
10. **Robustness:** the notice about damaged games appears on every way into the game. A failed save is retried on pause, on the map table and on leaving; otherwise there is a prompt before leaving. An opponent has an upper limit for the whole turn that partial answers do not extend. "Restart" without an open game leads to "New game".

11. **Common rules:** [GAME-GUIDELINES.md](GAME-GUIDELINES.md) applies in full. For LANDMARKS this means in particular: "Pause" on every page of the game, including sheets; "Back to library" on the first and last page; consistently "Pause", "New game", "Continue"; 14 wide characters (WWWW…) fit everywhere; `hubApi` stays `"1.0"`; an action should stay under 25 ms on the PC. Exception to section 9 there: `SCHEMA` stays 1 because no saved game has been published yet.

Everything follows the E-Ink rules: no animation, no recurring timers, redraw only changed areas, tap targets at least 96 pixels, text at least 28 pixels, colour never the only distinguishing feature.

## 12. Rule changes to the base game (from the simulation)

Goal: scarcity, races and blocking instead of even more points for everyone. Starting values, which the simulation tunes.

1. **Large buildings cost more and earn more:** Village 3,2,4,1 and 7 points; Town 2,4,4,4 and 14; Castle 2,6,2,4 and 7; Port 3,2,3,1 and 4; Mill 2,2,0,2 and 3. In short games the previous costs and points apply (`short` in `balance.mjs`). Texts and cards always show the price of the current game.
2. **Long routes pay off:** points by length 2 tiles 1, 3 = 2, 4 = 4, 5 = 6, 6 and up = 9 (`routePoints`). Connecting now or extending further becomes a decision. The computer has to learn to estimate length.
3. **Closing pays off:** whoever closes an area of 3 tiles or more receives 3 points*, even if it belongs to someone else (`areaClose`, category Areas).
4. **"Long distance"** needs 5, 5, 5 tiles and is not already half fulfilled on any start card.
5. Target values of the simulation (master, medium game, unless stated otherwise):

| Measure | Target |
| --- | --- |
| Turns in the last third in which resources are lost | under 25 of 100, long game under 35 |
| Whoever leads after two thirds wins | 45 to 65 of 100 |
| Changes of the leader with three or more players | at least 3 |
| One-sided style of play against balanced | 25 to 45 of 100, none above 50 |
| Seats | each at most 5 percentage points from the expected value |
| Master against Journeyman | short 75 to 92 of 100, measured around 90. Medium around 95 and long around 99 are intentional, see below |
| Prince against Master | 58 to 80 of 100, measured 76 (±8) |
| Simplest style of play (always the most visible points) against the Apprentice, without extras | 40 to 60 of 100, measured short 52 (±7), medium around 52 (±10), long 50 (±11) |
| Considered style of play (also minds stock and yield) against the Journeyman | 65 to 85 of 100, measured medium 82, long 80 (±8 each) |

**Why the Journeyman judges less accurately in medium and long games** (`noise` 7, 10, 8): someone who always just takes the most visible points and thereby wins about half the time against the Apprentice won only 9 of 100 medium and only 3 of 100 long games against the first Journeyman. Now it is 18 and 10, and someone who also minds stock and yield wins four out of five instead of two out of three. The Master is independent of this, which is why it almost always beats the Journeyman in long games.

## 13. Map and display on E-Ink (from the review)

1. **Dragging moves the map only on release**, once, in half squares. A cancelled drag (`onCanceled`) changes nothing.
2. **The map moves by itself only if the new tile would otherwise not be visible**, and then by around half a view at once. Never for your own square that you have just tapped. Target: under 10 of 100 turns.
3. At most **one** complete redraw of the map per tap or gesture, checked with a counter on position and scale.
4. **Exactly two image sizes** for tiles and buildings: 150 pixels (own, pre-scaled files, also for all smaller scales) and 270 pixels. No `sourceSize` for tiles.
5. The three map buttons lie next to the map, or the map leaves so much leeway on the right and bottom that every square can be uncovered. `sees()` knows about the buttons.
6. Below 96 pixels per square a tap never places; it zooms in to 150 at that spot.
7. **Cleaning:** `cleaner.clean("page")` for whole pages (winner map, seat choice, rule pages, month change). After a scale change, whole map and overview, `Display.ghostControl("BlinkLater")` once. At the start of your own turn once, if the map has moved since then, at most once per round.
8. **Contrast:** possible squares only after rotating, with a dashed or corner frame of 4 to 5 pixels in a strong colour. The reason why something is not possible is always in full ink; only the picture is faded. Text of disabled buttons in `Theme.muted`.
9. **Characters as PNG** in the sizes used (400 and 210); SVG remains the source in `tools`.
10. Create buildings as elements only where something stands (`Loader`). Each sheet loads its own file.
11. The chronicle shows one book per page; the month page shows only number, symbol and points per day and calls `dayGame` only on tapping. Goals are calculated only when the contracts are opened and at the end, honorary marks only in `finishGame`, hints once at the start of your own turn.
