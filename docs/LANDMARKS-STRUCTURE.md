# LANDMARKS: structure and rules framework

Binding specification for all parts of the module `ch.paperhub.landmarken`. The balance simulation may change numbers marked with *. In the code they exist in one place only (`rules/balance.mjs`), and this document is kept up to date.

Writing style everywhere: German with Swiss spelling ("ss" instead of "ß"), real umlauts, guillemets «…». Address the player as "du". Short, simple sentences.

## 1. Game idea

Two to four people or computer opponents take turns placing tiles on a shared map sheet and build on them. Everything is public. Whoever has the most victory points at the end wins. In a tie, the number of buildings decides, then the remaining resources; otherwise those involved share the victory.

- Map sheet: 15 × 15 squares, x and y from 0 to 14, start around the centre (7, 7).
- Length: short 10, medium 15, long 22 rounds*. Every player has the same number of turns.
- Stack: total turns + 4 + number of players. It is drawn from the weights in `tiles.mjs`, stratified by landscape group, and then shuffled. This gives every game a balanced mix.
- Display: three face-up tiles for everyone. The gap is filled after the turn.
- Starting stock*: 2 Wood, 1 Stone, 3 Food, 2 Gold. Players seated later receive a compensation* on top: seat 2 1 Food; seat 3 1 Wood, 1 Food, 1 Gold; seat 4 1 Wood, 1 Stone, 1 Food, 1 Gold.
- Storage: at most 9 per resource, 14* with the Tithe barn. Whatever does not fit is lost and is recorded in the history.
- Every player plays with one of the six characters, humans too. Characters and coats of arms are all different at the table. Names have at most 14 characters.
- Three switches: `events` Events, `works` Masterpieces, `gifts` Gifts. They do not change the stack.

## 2. Turn

1. **Choose.** A tile from the display or from your own hold slot.
   Once per turn and before placing, you may either (Wendel with gift: both, in any order)
   - put a tile from the display into your own empty hold slot (free, the gap is filled immediately), or
   - swap the whole display for 1 Gold* (the old three go to the bottom of the stack).
   If no tile in the display or the hold slot fits anywhere, the display is swapped at no cost, as often as necessary. This happens by itself at the start of the turn. If nothing in the whole stack fits any more, the game ends properly.
2. **Rotate** in quarter turns.
3. **Choose a square.** It must border at least one tile, and every touching side must carry the same letter.
4. **Confirm placement.** You immediately get
   - the printed yield `gain`,
   - 1 point* for each touching side where forest, mountains, road, river or lake grow together (meadow does not count),
   - finished trade routes and completed areas,
   - 3 points* for every closed area of 3 tiles or more, even if it belongs to someone else or to nobody.
5. **Build** (optional, at most once, twice under "Walking carpenters"): a building or masterpiece on the tile just placed or on one of the eight squares around it, provided there is no building there yet. Or upgrade one of your own villages anywhere on the map to a town, but not in the turn in which it was built.
   Before building, and in every phase of your own turn, you may trade with the bank: 3 of a kind for 1 resource of your choice; with your own Trading post, Port or Exhibition hall 2 for 1; on Market day 1 less, never below 1. With the Mint the bank takes Gold 1 for 1*. Jacob's gift makes the first trade per turn at a rate above 1 a 1-for-1 trade instead.
6. **Finish the turn.** Your own businesses deliver, contracts are checked, the display is refilled, the next player has their turn.

Undo: every step of the current turn up to finishing it, except across a step that has revealed new tiles (holding, swapping the display).

## 3. Buildings, masterpieces, gifts

Costs as [Wood, Stone, Food, Gold]*. Short games have their own costs and points (`BALANCE.short`).

| ID | Name | Cost | short | Points | short | Terrain | Effect | Influence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hof` | Farmhouse | 1,0,0,2 | same | 2 | same | at least 2 meadow sides | +1 Food per turn | 1 |
| `saegewerk` | Sawmill | 0,0,3,1 | same | 2 | same | forest side | +1 Wood per turn | 1 |
| `steinbruch` | Stone quarry | 1,0,3,0 | same | 2 | same | mountain side | +1 Stone per turn, on a mine additionally +1 Gold every second round | 1 |
| `muehle` | Mill | 2,2,0,2 | 1,1,0,2 | 3 | same | river side or at least 2 meadow sides | at the end 3 points* per Farmhouse (others' too) on the eight neighbouring squares, at most 9* | 1 |
| `handelsposten` | Trading post | 1,0,4,0 | same | 2 | same | road side | place on roads, +1 Gold per turn, bank 2:1 | 1 |
| `dorf` | Village | 3,2,4,1 | 2,1,3,1 | 7 | 5 | meadow or road side | place on roads | 1 |
| `stadt` | Town | 2,4,4,4 | 1,3,3,3 | 14 | 9 | upgrade of your own village | place on roads, routes at this town give it +1 | 2 |
| `burg` | Castle | 2,6,2,4 | 1,4,2,3 | 7 | 4 | any landscape except pure water (MMMM) | influence also in all areas of the eight neighbouring squares (`reach: 1`) | 3 |
| `hafen` | Port | 3,2,3,1 | 2,1,3,1 | 4 | 3 | river or lake side | place on waters and roads, +1 Food per turn, bank 2:1 | 1 |

On a matching landmark the building costs 2 resources less* (taken from the largest cost type first, never below 0) and earns 2 points* in the "Landmarks" category.

**Masterpieces** (switch `works`): at the start 3 suitable ones, in short games 2, lie face up and ready. Each is built once, following the site rules of a building. Short games: 2 resources less*, taken from the largest cost type first.

| ID | Name | Cost | Points | Terrain | Effect on the card | Influence | Landscapes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `dom` | Cathedral | 2,7,2,4 | 11 | Needs a meadow or road side. | Connects trade routes. Every contract you fulfil afterwards earns you 3 more points. | 2 | all |
| `universitaet` | University | 2,3,3,7 | 3 | Needs a meadow or road side. | At the end earns 2 points for every type of ordinary building you own. | 2 | all |
| `messe` | Exhibition hall | 5,1,3,6 | 9 | Needs a road side. | Connects trade routes. Each of your new routes earns 1 point more. The bank trades 2 for 1. | 2 | all |
| `leuchtturm` | Lighthouse | 4,7,1,3 | 10 | Needs a lake side. | Connects water routes. Each of your new water routes earns 1 point more. | 2 | `fluss`, `kueste`, `inseln` |
| `bergfeste` | Mountain fortress | 2,8,2,3 | 13 | Needs a mountain side. | Has influence 5, also in all areas of the eight neighbouring squares. | 5 | `koenigreich`, `alpen`, `kueste`, `salz`, `forst` |
| `jagdschloss` | Hunting palace | 7,2,4,2 | 5 | Needs a forest side. | At the end earns 2 points per tile of the largest forest in which you have influence and nobody has more than you, at most 16. | 2 | `koenigreich`, `fluss`, `alpen`, `kueste`, `salz`, `forst` |
| `zehntscheune` | Tithe barn | 6,2,6,1 | 12 | Needs at least 2 meadow sides. | Your storage holds 14 of each kind. At the end the stock counts double, at most 12 points. | 2 | all |
| `muenze` | Mint | 1,5,2,7 | 8 | Stands anywhere except on open water. | Delivers 2 Gold per turn. The bank takes your Gold 1 for 1. | 2 | all |
| `rathaus` | City Hall | 5,5,3,2 | 10 | Needs a meadow or road side. | At the end earns 2 points per own building on the eight neighbouring squares. | 2 | all |

- No discount and no points from landmarks, does not count for "Protector". A monastery keeps its bonus.
- Cathedral and Exhibition hall are places on roads, the Lighthouse on waters. All others leave a neutral place neutral; the Lighthouse also leaves the road side of a jetty neutral.
- Events apply to them too; discounts for castles do not apply to the Mountain fortress. They never replace a building and cannot be upgraded.
- They count as buildings for all contracts that say "buildings" and in a tie, not for "Diversity", "Castle owner" and the University.
- Category `werke`: construction, contract points of the Cathedral, final points. Bonuses on routes are counted with the trade routes. The Tithe barn leaves the "Stock" category unchanged and contributes the rest: at most so much that both together reach 12*, never less than 0.
- The Cathedral also counts for contracts fulfilled at the end of the same turn.

**Gifts** (switch `gifts`):

| Character | Gift | Effect |
| --- | --- | --- |
| `kunigunde` | Fortress right | Castles cost you 1 Wood, 1 Stone and 1 Gold less. |
| `jakob` | Commercial skills | Once per turn the bank trades 1 for 1 for you. |
| `adelheid` | Vows | You have one more contract of your own. |
| `konrad` | Construction works | You can also build 2 squares away, but not diagonally. Towns cost you 1 Wood, 1 Stone and 1 Food less. |
| `vreni` | Hard-working hands | Every second round* your Farmhouses deliver 2 Food instead of 1. |
| `wendel` | Instinct | The new display costs you nothing, and you may also hold a tile in the same turn. |

Order of surcharges and discounts on costs: length, event, scenario, gift, landmark, never below 0. Konrad's two squares also apply to masterpieces.

## 4. Points

Categories of the scoring, ID and name: `landschaft` Landscape, `gebaeude` Buildings, `werke` Masterpieces, `landmarken` Landmarks, `routen` Trade routes, `gebiete` Areas, `auftraege` Contracts, `muehlen` Mills, `vorrat` Stock.

- **Places**: your own and others' villages, towns, trading posts, ports, Cathedral and Exhibition hall (on waters ports and Lighthouse) as well as landmarks with `place`, as long as nothing is built there. A building without the place property (for example a farmhouse) on such a landmark does not remove the place; it stays neutral.
- **Trade route**: two places are connected by roads without a third place in between. At least one end point is a building. Each pair counts once per type (road, water), with the shortest length at the moment of connection. Length = number of tiles including both ends. Points*: 2 tiles 1, 3 tiles 2, 4 tiles 4, 5 tiles 6, 6 tiles and more 9. If both ends belong to the same player: full points. Otherwise: each player involved gets half, rounded up. Then the bonuses are added and summed: monastery as an end +2*, your own town as an end +1*, Exhibition hall, Lighthouse, Salt road, Trade boom. Each player involved receives 1 Gold.
  Water routes connect ports, Lighthouse and jetties across river and lake by the same rule. A town on a jetty owns only the road side: for water routes the jetty stays neutral, and the town earns no bonus there.
  If a building is later added at a neutral place, its connections count anew as new pairs for the new owner, provided this owner has not received anything for this pair yet. Nobody receives points twice for the same pair.
- **Areas** (forest and mountains of 3 tiles or more*): an area is completed when no side is open any more (the map edge counts as closed). Whoever has the greatest influence there immediately receives 2 points* per tile, at most 16*. In a tie, all involved receive half, rounded up. Open areas count half at the end, rounded down. Each area counts once. Whoever places the tile that closes an area always receives 3 points* (category Areas). Without a building in the area, nobody receives points for influence on completion; it can then still count in full at the end if a building is added by then.
  A building's influence applies to all forest and mountain parts of its tile.
- **Contracts**: see below.
- **Stock** at the end: 1 point per 3 remaining resources*.

## 5. Contracts

`rules/orders.mjs` contains 35 contracts with ID, name, one sentence of description and a progress function. The target depends on the game length (`BALANCE.orderNeed`). In the game there are

- three common contracts: the first player receives 7*, every further one 4*. Whoever fulfils it in the same round as the first player also counts as first.
- two own, openly visible contracts per player (long game: three, Adelheid with gift one more) worth 6* each.

No contract may be impossible to fulfil in a scenario (`scenarios`, `lengths`); at least 20 are suitable in each. `common: false` means own contract only. The own contracts of a game are different and do not overlap with the common ones. They are checked at the end of the turn for all players.

| ID | Name | Target short, medium, long* | Text (medium) | common | not in |
| --- | --- | --- | --- | --- | --- |
| `siedler` | Settlers | 2, 3, 4 | Own 3 villages or towns. | no | – |
| `stadtherr` | City law | 1, 1, 2 | Own a town. | yes | – |
| `burgherr` | Castle owner | 1, 1, 3 | Own a castle. | yes | – |
| `kornkammer` | Grain chamber | 2, 2, 2 | Own 2 Farmhouses. | no | – |
| `waldwirt` | Forestry | 2, 2, 2 | Own 2 Sawmills. | no | `inseln` |
| `steinhauer` | Stone carvers | 2, 2, 2 | Own 2 Stone quarries. | no | `fluss`, `inseln` |
| `handelsnetz` | Trade network | 6, 7, 10 | Take part in 7 trade routes. | no | – |
| `fernweg` | Long distance | 5, 5, 5 | Take part in a trade route across at least 5 tiles. | yes | `salz` |
| `seefahrer` | Seafarers | 3, 3, 4 | Own 3 ports. | no | `koenigreich`, `alpen`, `salz`, `forst` |
| `wasserweg` | Waterway | 4, 5, 8 | Take part in 5 water routes. | yes | `koenigreich`, `alpen`, `salz`, `forst` |
| `waldhueter` | Forest guards | 4, 5, 5 | Have the greatest influence in a forest of at least 5 tiles. | yes | `inseln`, `forst` |
| `bergvogt` | Mountaineer | 5, 6, 7 | Have the greatest influence in a mountain range of at least 6 tiles. | yes | `fluss`, `kueste`, `inseln`, `salz`, `forst` |
| `schutzherr` | Protector | 2, 3, 4 | Build the matching building on 3 landmarks. | yes | – |
| `vielfalt` | Diversity | 6, 7, 8 | Own 7 different types of buildings, masterpieces not counted. | no | – |
| `speicher` | Full storage | 13, 17, 22 | Have 17 resources in storage at the end of a turn. | yes | – |
| `schatzkammer` | Treasury | 8, 8, 9 | Have 8 Gold in storage at the end of a turn. | yes | – |
| `grenzstein` | Boundary stone | 1, 1, 1 | Have the greatest influence when closing an area of 3 tiles or more. | yes | `fluss`, `inseln` |
| `muellerin` | Grinding right | 1, 1, 1 | Own a Mill with a Farmhouse on the neighbouring squares. | yes | – |
| `nachbarn` | Good neighbours | 4, 5, 6 | Own 5 buildings that touch each other, diagonally too. | yes | – |
| `weitsicht` | Large country | 7, 9, 10 | Two of your buildings are 9 squares apart, horizontally or vertically. | yes | – |
| `bauherr` | Builder | 9, 14, 19 | Own 14 buildings. | no | – |
| `baukunst` | Architecture | 32, 65, 120 | Reach 65 points in the Buildings category. | no | – |
| `haeuserzeile` | Houses line | 3, 3, 3 | 3 of your buildings stand in a row, horizontally or vertically and without a gap. | yes | – |
| `dorfplatz` | Village square | 3, 4, 5 | 4 buildings, others' too, stand around one of your villages or towns. | yes | – |
| `vierwinde` | Four winds | 3, 4, 4 | Own buildings in all four corners of the map. The middle row and column do not count. | yes | – |
| `marktweg` | Market route | 5, 6, 6 | A continuous road connects 6 places, one of which belongs to you. | yes | – |
| `landvogt` | Bailiff | 3, 3, 4 | Have the greatest influence in 3 areas of 3 tiles or more at the same time. | yes | `inseln` |
| `landeskunde` | Regional knowledge | 5, 6, 6 | Your buildings stand on 6 different landscapes. Every side of a tile counts. | yes | long games |
| `genauigkeit` | Good eyes | 1, 1, 1 | Place a tile so that it borders at least 3 others. | yes | – |
| `heimathafen` | Home port | 2, 2, 3 | 2 of your ports lie on one connected body of water. | yes | `koenigreich`, `alpen`, `salz`, `forst` |
| `grenzstreit` | Border dispute | 1, 1, 1 | Close an area in which only others have the greatest influence. | yes | `inseln` |
| `grenznachbar` | Onlookers | 5, 5, 6 | 5 buildings belonging to others stand around one of your buildings, diagonally too. | yes | – |
| `landundwasser` | Land and water | 3, 4, 5 | Take part in 4 road routes and 4 water routes. | yes | `koenigreich`, `alpen`, `salz`, `forst` |
| `handelspartner` | Trade partners | 4, 5, 7 | Share 5 trade routes with another player. | yes | – |
| `knotenpunkt` | Node point | 4, 4, 4 | 4 of your trade routes end at one place. | yes | – |

## 6. Events (can be switched off)

In every third round an event applies for the whole round and for everyone. It is announced one round in advance, and the announced one always applies.

| ID | Name | Effect |
| --- | --- | --- |
| `duerre` | Drought | Every building costs 1 Food more. |
| `winter` | Winter | Every building costs 1 Wood more. |
| `fruehling` | Spring | Every building costs 1 Wood less. |
| `ernte` | Rich harvest | Whoever places a tile with meadow receives 2 Food more. |
| `fund` | Resources found | Whoever places a tile with mountains receives 1 Stone and 1 Gold more. |
| `flut` | Flooding | No building on tiles with river or lake. |
| `handel` | Trade boom | Every new trade route earns 2 points more. |
| `markt` | Market day | The bank takes 1 resource less on every trade, but at least 1. |
| `zuzug` | Recruitment | New villages and towns earn 2 points more. |
| `fest` | Folk Festival | Every contract fulfilled in this round earns 4 points more. |
| `zimmerleute` | Walking carpenters | You may build twice in this round. |
| `pilger` | Pilgrimage | Whoever places a monastery or a tile next to a monastery receives 2 Gold and 1 point. |

Surcharges and discounts on costs also apply to upgrading to a town and to masterpieces. The point from the Pilgrimage is counted in the "Landmarks" category and is awarded once per tile, even next to two monasteries. The Folk Festival also counts for contracts fulfilled during another player's turn.

## 7. Scenarios

`rules/scenarios.mjs`: ID, name, two sentences of description, column in `weight`, start tiles with position and rotation, one special rule as data, events that do not occur. A further scenario needs only one entry and one weight column.

| ID | Name | Special rule | without |
| --- | --- | --- | --- |
| `koenigreich` | Medieval Kingdom | – | – |
| `fluss` | River landscape | Every Mill earns 1 point more. | `pilger` |
| `alpen` | Alpine region | Castles cost 1 Stone less. | – |
| `kueste` | Northern coast | Every Port earns 1 point more. | – |
| `inseln` | Island world | Villages and towns earn 1 point more. | `flut`, `fund`, `pilger` |
| `salz` | Salt road | Routes of 4 tiles or more earn 2 points more. | – |
| `forst` | Dark forest | Whoever closes a forest receives 6 points instead of 3. | – |

## 8. Computer opponents

Four levels: `lehrling` Apprentice (very easy, default of the first free game), `geselle` Journeyman (easy), `meister` Master (medium), `fuerst` Prince (hard). The fuzziness (`noise` in `SKILLS`) of Apprentice and Journeyman depends on the length: in long games mistakes even out, so both roll more randomly there than in short ones. Six characters with their own preference, which can be played at every level:

| ID | Name | Preference |
| --- | --- | --- |
| `kunigunde` | Knightess Kunigunde | castles, control of areas |
| `jakob` | Dealer Jacob | trading posts, ports, routes |
| `adelheid` | Abbess Adelheid | contracts, landmarks |
| `konrad` | Builder Konrad | villages and towns |
| `vreni` | Farmer Vreni | farmhouses, mills, stocks |
| `wendel` | Forester Wendel | forest, sawmills, completing areas |

The computer opponents only know public information, so not the order of the stack. They calculate in their own thread in short slices. Target time on the tablet: at most 4 seconds per turn. The search is limited by nodes and is repeatable with a seed, not by the clock.

## 9. Coats of arms

Six coats of arms. Colour and symbol differ, also in greyscale (division of the shield and brightness).

| ID | Name | Colour |
| --- | --- | --- |
| `hirsch` | Deer | Red `#B4231B` |
| `fisch` | Fish | Blue `#1D4F91` |
| `sonne` | Sun | Gold `#E0A100` |
| `turm` | Tower | Black `#1E1E22` |
| `distel` | Thistle | Violet `#6B3A83` |
| `eule` | Owl | Teal `#00706B` |

## 10. Technology

```
modules/ch.paperhub.landmarken/
  manifest.json            slots: true (several saved games)
  Main.qml                 flow, saving, computer opponents
  rules/  tiles.mjs        tiles (finished, change only by agreement)
          balance.mjs      all numbers
          words.mjs        words and sentence parts: pointsText, goodsText, listText
          buildings.mjs    buildings and the only source of information on buildings and masterpieces: kindOf
          works.mjs, gifts.mjs, orders.mjs, events.mjs, scenarios.mjs, characters.mjs
          chronicle.mjs    18 chapters in three books, goals, seals, limits of a game: limitsOf
          daily.mjs        map of the day and calendar
          honors.mjs       24 honorary marks
          lessons.mjs      hints in the game
          deck.mjs         randomness with a seed, stack
          board.mjs        map logic: placing, areas, routes
          engine.mjs       game: newGame, apply, information
          save.mjs         checking, writing, reading, game storage, counting on completion
          ai.mjs, worker.mjs  computer opponents and their own thread
          advice.mjs       puts the calculated move into words as advice
  parts/, screens/         user interface. NewPage, ChroniclePage, ChapterPage, DayPage and VictoryPage are loaded by Main.qml only when needed
  art/tiles/<id>-<r>.png   270 × 270, for r = plainRotation; objects stand upright in every rotation
  art/bauten/<gebäude>.png, art/klein/bauten and art/klein/tiles (small versions), art/wappen/<kennung>.svg,
  art/figuren/<kennung>-210.png and -400.png, art/zeichen/*.svg, art/schmuck/*, art/preview.png (1500 × 900 with palette)
tools/landmarken/          drawing program for the images, does not belong in the package
tests/rules/landmarken-*.test.mjs, tests/qml/tst_landmarken*.qml
```

`parts/pages.mjs` contains the shared texts of the pages: `outcomeText(record)` names the result the same way on the map table, the winner page and "Finished" ("Draw" if everyone is level), and `summaryOf` in `save.mjs` follows the same rule. `tied(text)` keeps numbers with their word, including "2 gegen 1". `ruleText(setup)` supplies the special rule for the menu and the chapter sheet, `chapterNote(chapter)` additionally what is new. If a chapter forbids exactly the buildings the rule is about, the prohibition is shown there instead.

The images are created in `tools/landmarken/`. To experiment, set `$env:LM_ART` to a folder outside the project (create the subfolder `schmuck` in it) and `$env:LM_TMP` for intermediate images. Without LM_ART the generators write directly into the module. `plaettchen.mjs` has `--ziel` and `--arbeit` for this. The same call produces the same files. `feinesPng()` from `plaettchen/png.mjs` saves large single images with at most 256 colours. To redraw the banner: `node tools/landmarken/bauten-szenen.mjs preview`.

The rules run in Node and in the JavaScript engine of Qt 6.10 (V4: no `structuredClone`, no optional `import.meta`, no Node modules, no `WeakMap`: it makes Qt 6.10.3 crash when cleaning up memory; be sparing with new language features). No dependencies. `rules/` knows nothing about the user interface.

### Interface `engine.mjs`

The state is a pure JSON object. Functions never modify it, they return a new one. Read and written again it produces the same text.

```js
newGame({ scenario, length: "kurz"|"mittel"|"lang", events: bool, works: bool, gifts: bool,
          chapter: id|null, day: "YYYY-MM-DD"|null,
          players: [{ name, coat, kind: "mensch"|"computer", character, level }] }, seed) → state
// newGame replaces missing or duplicate characters and coats of arms with the first free ones, and shortens names to NAME_LIMIT = 14.

state = {
  version, seed, rng,
  setup: { scenario, length, events, works, gifts, chapter, day },      // never changes
  advised: bool,                        // advice used, set by the user interface
  round, rounds, turn,                  // round from 1, turn = turn number from 0
  current,                              // seat of the active player
  phase: "legen" | "bauen" | "ende",
  players: [{ name, coat, kind, character, level, goods: [h,s,n,g], points, tally: { rubric: number },
              hold: No|null, orders: [{ id, done }], routes, areas }],
  stack: [tile number], display: [No|null ×3],
  tiles: [{ x, y, tile, rot, by, turn, building: null | { kind, owner, turn, first } }],   // in order of placement, kind also masterpiece
                                        // first: turn of the first construction at this place, a town keeps that of its village
  works: [{ id, owner: seat|null, turn: turn|null }],                   // offered masterpieces
  used: { hold: bool, swap: bool, fair: bool, builds: 0..2 },           // in the current turn
  placed: { x, y } | null,
  orders: [{ id, done: [seat, …], rounds: [round, …] }],                // common ones, rounds belongs to done
  routes: [{ kind: "strasse"|"wasser", a, b, length, path: [square, …], turn, players: [seat], points: [number] }],
  areas: [{ key, kind: "F"|"B", size, open, turn, players: [seat], points: [number] }],
  event: id|null, nextEvent: id|null,
  log: [{ turn, player, items: [event line] }],   // at most the last 40 turns
  result: null | { ranking: [[seat, …], …], winners: [seat, …] }
}

apply(state, action) → { ok: true, state, items } | { ok: false, error: "German sentence" }
  action: { type: "merken", slot } | { type: "auslage" } |
          { type: "legen", slot: 0|1|2|"merk", rot, x, y } |
          { type: "bauen", building, x, y } |                           // building also a masterpiece
          { type: "tauschen", give, take, times? } | { type: "ende" }
  items:  [{ kind, player, rubric?, points?, goods?: [h,s,n,g], text, cells?: [{x,y}],
             lost?: [h,s,n,g],                    // verfall only
             order?, common?, first? }]           // auftrag only
preview(state, action) → like apply, without consequences and without anything hidden
```

`text` is always a complete sentence with reason and gain, such as "The shared trade route Village–Marketplace across 4 tiles earns 4 points and 1 Gold, 2 of them for the monastery." `goods` states what actually went into storage or was paid. Types (`kind`):

| Type | What | Category |
| --- | --- | --- |
| `merken`, `auslage`, `austausch`, `tauschen`, `lieferung` | without points | |
| `legen` | printed yield | |
| `anschluss` | sides that have grown together | landschaft |
| `ertrag` | Rich harvest, Resources found, Pilgrimage | landmarken |
| `route` | trade or water route, `cells` is the path | routen |
| `gebiet` | influence in a closed area or one open at the end; without points the notice of an area without a building | gebiete |
| `schliessen` | points for closing | gebiete |
| `bauen` | building or masterpiece with cost | gebaeude, werke |
| `landmarke` | matching landmark | landmarken |
| `auftrag` | contract with `order`, `common`, `first` | auftraege |
| `dom` | bonus of the Cathedral | werke |
| `verfall` | full storage, amount in `lost` | |
| `muehle`, `werk`, `vorrat` | final scoring | muehlen, werke, vorrat |
| `ereignis`, `ankuendigung`, `ende` | notification | |

Information, all without effect on the state:

```js
placements(state, slot) → [{ x, y, rots: [0..3] }]          // rots cleaned up according to plainRotation
buildOptions(state) → [{ building, work: bool, x, y, cost, missing: [h,s,n,g], affordable,
                         trade,                             // not affordable, but one trade with the bank is enough
                         landmark, points, reason: ""|sentence }]   // reason: why building is not possible here, resources excepted
sites(state) → [{ x, y, options: […] }]                     // the same details per square
openKinds(state) → [buildings and masterpieces that can still be built]
buildsLeft(state) → 0 | 1 | 2                               // how many times the active player may still build
canAfford(state, seat, id) → bool                           // without trading and without landmark
tradePlan(state, cost) → { gives: [h,s,n,g], gets: [h,s,n,g], actions: [tauschen, …] } | null
                                                            // smallest trade, empty if it is already enough, null if it is never enough
bankRate(state, "holz"|"stein"|"nahrung"|"gold") → 3 | 2 | 1    // rate for the next trade, bankRates(state) for all four
storeLimitOf(state, seat), income(state, seat) → [h,s,n,g]  // storage and delivery at the end of the turn
swapCostOf(state, seat), whyNotHold(state), whyNotSwap(state)   // Gold for the new display, "" or sentence
roundsLeft(state), totalTurns(state)                        // rounds after the current one, 0 in the last
progress(state, seat) → [{ id, name, text, common, have, need, done, first, worth }]
standings(state) → [{ player, points, rank }]
finalOf(state, board, seat, id, cell) → { points, text, cells }     // final points of a masterpiece as things stand now
bankTerms, planTrades, routeBoost, closePoints, eventGains  // building blocks for the computer opponent
```

### Data interfaces

```js
// buildings.mjs
kindOf(id) → { id, name, the: "Der Dom", a: "den Dom", work?, ground, text, fits(edges), from?, place?, water?, trades?, reach?, … } | null
numbersOf(id, length) → { cost, points }                    // without event, scenario, gift and landmark
costOf(state, seat, id, tile?), pointsOf(state, id)         // what it costs and earns now. With tile the landmark counts
isOnLandmark(id, tile), landmarkPointsOf(id, tile), yieldOf(state, seat, id, tile), ownsKind(state, seat, id)
firstTurn(building)                                          // turn of the first construction, in older saves without first, turn applies
// gifts.mjs   giftById(id) for display, giftOf(state, seat) for the effect (empty without the switch)
// events.mjs  eventById(id), without an event an entry with no effect and empty text
// scenarios.mjs  scenarioById(id), ruleOf(state)
// orders.mjs  orderById(id), suits(order, scenario, length), needOf(id, length), orderText(id, length), orderProgress(id, state, seat, board?) → { have, need }
// chronicle.mjs  CHAPTERS, chapterById(id), limitsOf(setup) → { rounds, orders, common, own, buildings, works, goods }, all optional, suitsChapter(chapter, setup, players)
```

`limits.goods` replaces the starting stock; the compensation by seat is added to it. `orders: false` means without contracts. `works` applies only with `setup.works`. Texts and numbers of the data are getters and follow `BALANCE`.

### Interface `board.mjs`

```js
createBoard(tiles) → board                                  // squares as the number y * 15 + x, cellOf(x, y), pointOf(cell)
regionFacts(board, players) → [{ kind: "F"|"B", size, open, key, cells, influence: [per seat], leaders: [seat], label }]
                                                            // all areas. label: square without a building for the size, or −1
routePath(route) → [{ x, y }]                               // path at the moment of scoring, from a to b. Later detours do not change it
routeValue(length), isPath(board, kind, path), networks(board, water), buildCells(cell, reach)
freshRoutes(board, cell, settled, boost)                    // boost from routeBoost(state) or NO_BOOST
```

`undo` belongs to the user interface: it keeps a list of earlier states of the same turn and clears it after `merken`, `auslage` and `ende`.

### Interfaces for chronicle, map of the day, honorary marks and hints

`person` is `{ name, coat, character }`, all optional. A game from a chapter or a day always starts like this:

```js
const game = chapterGame(id, person)                        // or dayGame(key, person)
const state = newGame(Object.assign({}, game.setup, { players: game.players }), game.seed)
```

```js
// chronicle.mjs
BOOKS → [{ id: 1|2|3, name, text }]
CHAPTERS → [{ id, number: 1..18, book, name, teller: character, story, adds, setup, players, seed, limits, goals: [{ text, have, need, aim }], needs: [3 numbers], endings }]
chapterById(id), chapterTitle(id) → "Kapitel 2: Der Weg zum Markt"
chapterGame(id, person) → { setup, players, seed } | null   // the human sits on seat 0. Characters and coats of arms are already different
goalsOf(state, board?) → [{ text, have, need, done }] ×3    // empty outside the chronicle. The state at the end counts
isOpen(shelf, id), sealsOf(shelf, id) → [bool ×3]           // open from the first seal of the preceding chapter
nextGoal(shelf) → { chapter: id, text } | null              // null when all seals are there
closing(id, seals) → the character's sentence at the end    // seals = goalsOf(state).map(goal => goal.done)
notesAdvice(setup) → bool                                   // false in book 1: there the user interface does not set state.advised
// daily.mjs   key = "YYYY-MM-DD"
dayKey(new Date()) → key, isDay(key) → bool                 // false means: the tablet's clock is wrong
dayGame(key, person) → { setup, players, seed } | null      // on days with gifts (Friday to Sunday) the human's character is prescribed too
dayTitle(key) → "Montag, 28. Dezember 2026", weekdayOf(key) → 0 Monday … 6 Sunday
monthOf(key) → [{ key, day, weekday }], monthTitle(key) → "Dezember 2026", monthBeside(key, -1|1) → first day of the adjacent month | null
// honors.mjs
HONORS, honorById(id) → { name, text, medal, … }, honorsFor(shelf) → [{ id, name, text, medal, at: time|null, have, need }] ×24
// lessons.mjs
lessonFor(state, seat, seen, second) → { id, text } | null  // seen = prefs.seen. Call at the start of your own turn and after placing. second: one has already appeared in this turn
```

The numbers of the goals are stored with the chapter in `needs`, in the same order as `goals`. `BALANCE.chapterRounds` and `BALANCE.honors` contain the others. Everything is measured with `tools/landmarken/eichen.mjs`.

- **Chronicle:** book 1 introduces the game (three apprentices, then journeymen, finally Kunigunde as a master), book 2 shows one landscape per chapter against masters, book 3 gives tight stocks or other limits, each with at least one prince. Goals only read the state at the end, never the history. Turn numbers on tiles, buildings, routes and areas are allowed.
- **Map of the day:** Monday short against an apprentice, Sunday medium against a prince and a master; the plan is `WEEK` in `daily.mjs`. Every week each landscape comes up exactly once.
- **Honorary marks:** those with `count` count from storage, those with `check` apply to a single game. That game must also count for best values: free or first attempt of the day, without advice. For chapters and days, wins by level, character and length count on the first attempt, and afterwards only where none is recorded yet. So "Princely" is also awarded if the prince only falls on the second attempt.
- **Hints:** fourteen, in order of importance. At most one at the start of the turn and one after placing. This second one must relate to building right then ("bauen", "bank", "einfluss"). First placing, then building or bank, then everything else. Only "schluss" may jump the queue.

### Interface `save.mjs`

```js
SCHEMA = 1, MAX_GAMES = 6, MAX_FINISHED = 30, MAX_DAYS = 400
emptyShelf() → shelf
parseShelf(text) → { shelf, repaired: bool } | null         // checks everything, never throws. Broken games, days, chapters, honorary marks and best values are dropped individually
writeShelf(shelf) → text                                    // character-identical to JSON.stringify(shelf), rewrites only what changed
readState(raw) → state | null                               // one game: checks tiles and masterpieces before the stocks
shelf = { games: [{ id, savedAt, state }], active: id|null, finished: [completion], stats, chronicle, days, honors, best, prefs, nextId }
currentGame(shelf) → { id, savedAt, state } | null          // one answer for "Continue", map table and library
gameOf(shelf, setup) → open game of the same chapter or day | null      // then ask: "Continue", "Start over", "Cancel"
isFull(shelf), oldestGame(shelf)                            // the one not played for the longest time gives way
putGame(shelf, id|null, state, now) → shelf                 // at most 6 open games, one per chapter and day. Dormant ones keep 8 turns of history
dropGame(shelf, id) → shelf
againOf(state, seed, rematch) → { setup, players, seed }    // "Restart" and "Once more". Chapter and day: same seed, same seats. Free: seed, with rematch the next player begins
finishGame(shelf, id, now) → shelf                          // count the completion exactly once. Afterwards it is in finished[0]
bestOf(shelf, setup) → { points, name, at } | null           // setup of a game or a completion
summaryOf(shelf) → text for the library (at most 120 characters)
