# WASTELAND: Overview

Module `modules/ch.paperhub.oedland`, title "WASTELAND, Chronicles of the Lost World". A role-playing game for one player in portrait format (1620 × 2160), in colour, without a network.

| Document | Content |
| --- | --- |
| this one | introduction, files, checking, regenerating images, limits |
| [`WASTELAND-STRUCTURE.md`](WASTELAND-STRUCTURE.md) | blueprint: world, IDs, data shapes, actions, image dimensions, target values |
| [`WASTELAND-UI.md`](WASTELAND-UI.md) | design, building blocks, page contract, storage |
| [`WASTELAND-BALANCE.md`](WASTELAND-BALANCE.md) | how the numbers are tuned and what they were measured with |

## 1. What the game contains

| | Count |
| --- | --- |
| Weapons | 40 base weapons in 8 classes |
| Modules | 69 in 8 slots, 5 quality grades each, all visible on the weapon |
| Clothing and accessories | 51 pieces in 7 slots, 5 sets |
| Consumables, materials | 15, 12, plus 5 ammunition types |
| Affixes, legendary traits, unique items | 36, 16, 20 |
| Talents | 70 in 7 trees, 8 masteries from level 40 |
| Combat abilities | 20 |
| Enemies | 34, including 12 bosses, 12 elite traits |
| Regions | 13, 3 stages each, the endless Grey Zone, 4 special expeditions |
| Events, notes | 113, 34 |
| Main story | 7 chapters and an aftermath, 37 steps, 3 endings |
| Jobs | 56 templates in 7 kinds, 4 faction series |
| Base | 9 rooms with 5 levels each, 30 research projects, 49 blueprints |
| Traders, factions | 7, 4 |
| Achievements | 76 |

The loop: base, map, expedition (choose paths, locations, fights, puzzles, loot), return home with the end of the day, then repair, rebuild, sell, expand, learn.

## 2. Files

```
Main.qml                state, saving, page changes, enemy turn, confirmations
rules/                  game rules, pure functions, know nothing about the interface
  spiel.mjs             apply(state, action), validation of a save, summary
  ablage.mjs            shelf: four profiles, own saves
  gesamt.mjs            preferences, memorial book, statistics and achievements across all lives (settings)
  kern.mjs werte.mjs    randomness, tools, calculating with values
  held inventar gegenstand beute basis handwerk handel missionen erfolge raetsel hilfe
  tour*.mjs wegkarte    expedition
  kampf*.mjs gegnerzug  combat, preview, enemy behaviour
  worker.mjs            calculates the enemies in the background
  balance/              all numbers
  data/                 all content
parts/                  building blocks of the interface, look.mjs with colours, fonts, image paths
  *bild.mjs             generated: positions of the image parts of weapons, figure, base, map
screens/                one file per page
art/                    images, all generated (see 5)
```

Three rules hold this together:

1. **The state is pure JSON.** Every change goes through `spiel.apply(state, action)`. It returns either a new state with messages or a reason for the rejection. The old state remains unchanged.
2. **Pages do not calculate.** They show views from the rules (`…View`) and report actions. Every number on the screen comes from the same function that also carries out the effect.
3. **Numbers and texts are kept apart from the mechanics.** Anyone who changes the balance only changes `rules/balance/`. Anyone who adds an item adds to `rules/data/` and draws the image.

## 3. Saving

- One file per save of the library (`slots`), containing a shelf with four profiles, each with three own saves. `SCHEMA = 1`. Preferences, memorial book and the statistics across all lives are kept separately in the game's settings (`OWN_SCHEMA = 1`) and survive an unreadable service book.
- The game saves after every accepted action, including after every single step of the enemies. An interruption in the middle of a fight continues exactly there.
- All rolls come from the random value in the save. Reloading changes no result.
- When loading, each rules file validates its part. A damaged profile does not affect the others: individual unknown items are dropped, otherwise the most recent own save steps in. The rejected save is never deleted; it stays unchanged on the shelf (`lost`) and returns as soon as a version can read it. A save from a newer version is not overwritten.
- "Unrelenting" difficulty: no own saves; a defeat ends the life and enters it in the memorial book.

If the shape of the state changes: increase `SCHEMA` and convert the old save in `ablage.parse` before it is validated.

## 4. Checking

Rules (Node, without a device). Each file runs on its own, several may run at the same time:

```powershell
node --test tests/rules/oedland-kampf.test.mjs
```

Interface: `tools\test-ui.ps1 -Test tst_oedland.qml -Jobs 3`, `PAPERHUB_TC` as described in [`DEVELOPMENT.md`](DEVELOPMENT.md). A full run takes over half an hour on a busy PC, a single function a few seconds. The situations (early, middle, late, every station of an expedition) are in `tests/qml/data/oedland-lagen.mjs`. `test_layout` opens every page in three saves and reports truncated texts, touch targets that are too small or overlapping, and buttons without a label. `test_layoutNames` does the same with the longest names that items can have, `test_layoutFoes` with the fact sheet of every enemy, `test_layoutBossCard` with that of every boss under all status effects at once, `test_layoutSpecials` with every special expedition, `test_layoutWares` with every ware of every trader including the modules on every weapon you own. `test_randomTaps` taps at random and then checks the state.

Whole playthroughs: `tools/oedland/simulation.mjs` has simple test players with four styles play many expeditions and shows win rate, pace, tokens and loot. Target values are in the blueprint, section 12.

`tools/oedland/regelpruefen.mjs` searches for language features that Qt does not know.

## 5. Images

All images are created by drawing programs under `tools/oedland/`. They write SVG and have a local headless Edge convert it to palette PNG (`bildwerk.mjs`). No network is needed.

```powershell
node tools/oedland/waffen.mjs g_steppe
```

A name draws only that image; without a name everything is regenerated. `OEDLAND_TMP` sets the browser's working folder. At the end run `node tools/oedland/bildwerk.mjs --stop`.

| Program | Result |
| --- | --- |
| `waffen.mjs`, `module.mjs` | bodies, base parts and modules, plus `parts/waffenbild.mjs` |
| `figur.mjs`, `dinge.mjs` | clothing as layers (`parts/figurbild.mjs`), item icons |
| `gesichter.mjs`, `gegner.mjs` | people, enemies large and small |
| `orte.mjs`, `szenen.mjs`, `karte.mjs`, `titel.mjs` | regions, scenes, world map (`parts/kartenbild.mjs`), title and banner |
| `basis.mjs` | cutaway view and rooms, plus `parts/basisbild.mjs` |
| `kampffeld.mjs`, `zeichen.mjs`, `rahmen.mjs` | battle ground, obstacles, zones, ink signs, metal plates and paper |

A module fits on every weapon because both know the same anchor: the body names one point per slot, the module its counterpart.

## 6. Particularities for colour E Ink

- No animation, no scrolling, no gradients. Long lists are paged.
- Cleaning on page changes through the library's service; in combat only the changed cells.
- Every colour has a second feature: rarity with a sign and a word, better and worse with ▲ and ▼, combat zones with their own hatching.
- Enemy moves appear as one picture each with a sentence.
- While an enemy is calculating, the page stays usable. If the background does not respond for too long, `Main.qml` does the calculation itself.

## 7. Test status and limits

**Measured on the Paper Pro without the display** (29.12.2026, shipped package 1.0.0 with PaperHub 1.3.0, real C++ services, everything in `/tmp`, Xochitl kept running). One run, time from the tap to the finished image in memory:

| Operation | Value |
| --- | --- |
| Open the game, new life | 0.7 s |
| Continue with a late life, also with a full shelf | 1.0 s |
| Change page | 0.2 to 0.5 s, equipment with 151 items on first opening 0.6 s |
| Page or sort equipment | 0.4 s |
| Step or attack in combat | 0.1 to 0.3 s |
| From the won fight to the loot | 0.5 s |
| Save the state, 71 KB | 7 ms |
| Save the state, full shelf with four late lives and twelve own saves, 476 KB | 35 ms |
| One enemy's move in the worker | 27 to 54 ms |
| Peak memory use | 230 MB |
| 418 views in 24 life situations checked for truncated, overlapping and protruding texts | no findings |

The time the E Ink takes to refresh the page is not included.

**Version 1.1.0** (alignment with the shared guidelines: menu, end page, notices, wording, spacing, cleaning) has only been checked on the PC. It is not packaged and not on the tablet; the measurements above are from 1.0.0.

**Differences from the PC.** The number font runs about 2 % wider on the tablet, lines are about one pixel taller. Leave some reserve when sizing fields.

**Not yet verified on the real display:** colours, ghosting, finger, pen, palm and a whole expedition. The list is kept in [`TEST-STATUS.md`](TEST-STATUS.md).

**Library version.** PaperHub knows `slots` from 1.1.0. Under 1.0.0 the game runs the same, except that before "New game" the library asks whether the old one should be replaced. Nothing is replaced: `start(false)` opens the title, all four profiles remain.

## 8. Deliberate deviations from the shared guidelines

| Deviation | Reason |
| --- | --- |
| Corner buttons at y 12 with a 44 margin instead of y 40 to 60 with 60 | The wavy line and the content start below them; all pages are built to this measure |
| Page margin 48 instead of 60, usable width 1524 instead of 1500 | Equipment, workshop and combat are dense. All views are built and measured to this size |
| Own building blocks (`Key`, `Txt`, `Sheet`) instead of `ActionButton`, `Label`, `PageHeader` | Header and buttons belong to the metal and cardboard of the service book. Places, roles, words and minimum sizes still apply. `hubApi` stays at "1.0" this way |
| Buttons in the header and lists 96 high instead of 116, "Pause" 190 wide | Smallest permitted size. Otherwise there is no room in combat for a field of 168 per tile |
| Own type steps from 28 up | Tables and comparisons need steps between `caption` and `body` |
| Tab bar at the foot with six tabs | The tabs are places of the game (base, character, map and so on), not tabs of one page |
| Game rules with eight buttons in two rows | A reference work: every chapter can be reached with one tap. There is no paging there |
| Tabs and paging together in lists (storage, trade, forge) | The tabs sort by kind, paging happens within a kind. Up to 130 items do not fit on one sheet |
| Paging with arrows and position "2 / 5" instead of words | Two lists often sit side by side; there is not enough width for words |
| Difficulty "Normal" preset instead of the easiest level | The balance is measured on it. "Light" is to its left, the sentence below names the consequences |
| Four lives side by side, plus "Saved games" in the main menu | A life lasts many hours, several people in a household play. The limit is fixed, deleting asks for confirmation |
| "Restart" leads to the setup | A new life needs a name, origin and attributes. The previous one remains until the new game is confirmed |
| No "Settings" entry | There are no two settings that do not belong in the setup |
| "Saved games" in third place in the main menu, before "Statistics" | The place for further game modes: that is where another life is opened |
| Menu column 720 wide instead of 1000 to 1500 | Title picture: the figure and the four lives below it are on the left. A wider column would cover both |
| Own saves with "Save" and "Load" | Three saves per life are a game feature alongside the automatic saving. Removing it would take away existing saves |
| Default name "Nine" instead of "Person 1" | The name belongs to the world (Post 9) |
| Narrated text in EB Garamond, including longer paragraphs | Design of the service book. Factual notices are in Noto Sans |
| Spacing between buttons from 12 instead of 24 | Equipment, workshop, trade and combat are dense |
| End page with "Continue" and "New game" instead of "Rematch" | Played alone; after the ending the world stays open |
| Single item "Disassembly": ordinary button, the confirmation carries the danger. In the loot the confirmation is omitted below "Rarely" | The button sits next to the equip button and is used often; simple finds go into materials one after another. In storage, for many items at once, it is red |
| Main button and danger are both red; every danger button carries a sign | The colours belong to the service book |
| "End of round" and "The others are to play" | "Round" is a term of the rules, goals and help texts |
| Toggles within a comparison and the drawers in combat do not clean | Only a small part changes; a flash would be more disruptive |
