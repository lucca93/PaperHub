# WASTELAND: Interface

Supplements [`WASTELAND-STRUCTURE.md`](WASTELAND-STRUCTURE.md). Binding for `Main.qml`, `parts/`, `screens/`, `spiel.mjs` and `ablage.mjs`.

## 1. Design

**Guiding image:** the service book of Post 9. Old paper, a metal strip as the header, index tabs at the foot, stencil lettering for titles, Garamond for everything narrated, Noto for everything technical. The hallmark is the **wavy line of the Long Tone** under the header: it swings more strongly with every chapter.

Everything shared is in `parts/look.mjs` (colours `C`, type roles `TYPE`, sizes `M`, rarity `RARITY`, image paths `art() thing() sign() face()`). No own colours or fonts on the pages. Image paths are created only through `look.mjs`: at startup `Main.qml` reports the full address of the images there (`artFrom`).

| Building block | Purpose |
| --- | --- |
| `Txt` | text with `role`: title, head, label, body, strong, small, story, quote, num, big, logo. Font only via `role` and `size`, never via `font.…`. Setting a width means wrapping |
| `Key` | button: `kind` main (one per page), plain, danger, quiet, dark; `sub` second line (cost), `reason` reason when disabled, `sign`, `chosen` (dark fill and an ochre bar at the foot; two lines move up slightly to make room). danger is carried by "Delete", "Resign", "Overwrite" and "Disassembly" in storage, always with a sign so that they differ from the main button in greyscale too |
| `Panel` | slip with title strip, content with margin |
| `Choice`, `Pager` | toggle, paging. Both clean the display via `Look.leaf()`, `Choice` only with `leafs: true` (when there is different content behind it: tabs, filters, groups). Toggles within a comparison do not clean |
| `Meter`, `Delta`, `Rarity`, `Sign`, `Portrait` | bar (with preview `ghost`), ▲▼, rarity, sign, face |
| `Thing`, `ItemRow`, `Compare` | item as a tile, as a row, comparison table |
| `ThingArt` | picture of an item. If a weapon carries modules (`fitted` from `itemView` and `listView`), `WeaponArt` assembles it, otherwise the finished small image is enough. In the narrow rows at the trader and in the workshop for new items the small image is always used |
| `Facts`, `More` | values and traits of an item, footer line for paging on |
| `Mount` | which of your weapons a module fits, which module gives way there and what changes |
| `Cost`, `Goals`, `Reward` | cost with the stock in brackets, "40 (45)", if something is missing, with ▼ in front. Goals with progress, reward (wraps if it is wider than its space) |
| `Caption`, `Verdict`, `SlotMark` | caption with facts, "better" or "slightly weaker", sign of a slot |
| `Room*`, `Trip*`, `Fight*`, `RegionCard`, `WayMap` | parts of individual pages: rooms, expedition, combat, region sheet, route map |
| `Sheet` | page with header, wave, tabs, message. Content lies in `space` (1524 wide). The message is below the header. One line lies over no button; with a save error plus a notice it becomes two lines and covers the top edge of the content by about 20 px, taps pass through. `running` shows "Pause" only with a running life, `leave` replaces it with "Back to library" (end page), `help` shows next to it the question mark for the game rules (combat and on the way) |
| `Frame` | `Sheet`, already connected to `game` (tokens, day, chapter, tabs, message, pause) |
| `WeaponArt`, `FigureArt` | assembled weapon with modules, figure with clothing |

Rules: text at least 28 pixels, touch targets at least 96 × 96, at least 12 pixels between touch targets (the cells of combat and puzzles count as one board). No animation, no gradient, no shadow, no scrolling (always page). Colour never alone. One main button per page, at the bottom right; no other button with consequences is ever immediately there after tapping. Irreversible things ask for confirmation (`game.confirm`). Disabled buttons name the reason. Numbers come from the views of the rules, never from the page. Empty lists say what will go here and how to get it. No exclamation marks.
If a list does not fit its space, "Tap: 3 more entries" appears at the bottom. The touch area stays the same size on every sheet, so that repeated tapping in the same spot always pages on. It is called `blatt`, so that `test_turnLongLists` can check that every row is reachable.
For legendary and unique items (`special`), the special feature and story come before the numbers. Long lists hold a fixed number of rows and read their content via the index, so that when paging and tapping only what changes is redrawn.
Short forms: `Look.excerpt` shortens narrative text at the end of a sentence, `Look.brief` shortens value names for tables, `Look.tie` keeps number and unit on one line, `Look.fit` drops whole values at the end of an enumeration instead of ending in the middle of a word, `Look.leaves` splits values across sheets, `matWord` (`data/ausruestung.mjs`) chooses the singular or plural of a material.
Speed: on the tablet a page takes 0.2 to 0.5 seconds until it is drawn (measured without the display, without the paper refresh), about twice as long as on the PC. Every page is created anew when opened. To keep it that way
- never stretch images with `sourceSize` using anchors, but with `x y width height`: anchors only set the size after loading, and the image then loads three times.
- never load images via a relative address, otherwise Qt bypasses its cache.
- calculate once what several views need and pass it on (`equipView(state, stats)`, `capacity(state, stats)`). Lists that page and sort keep intermediate values in `memo`.
- give hidden signs an empty name, otherwise they load anyway.

Font: always via `Txt` and therefore `Look.font`. From `font.weight` 700 up, Qt additionally emboldens artificially on the tablet and smears the letters; you do not see this on the PC. `Look.font` therefore sets at most 600, the true weight is in the `wght` axis. Lines are about one pixel taller on the tablet and numbers in Noto Sans Mono about two percent wider than on the PC: leave some room in tight places.

Density: a page has a clear visual flow from top left to bottom right and white space. Better two views than one overcrowded one. Every page gets an image that carries it.

## 2. Page contract

`screens/<Name>Page.qml`, root `Item` with `property var game` and `property var args`. `game` is `Main.qml`:

```qml
game.life                     // game state (never modify) or null on title and creation. Not called "state", that belongs to Qt
game.shelf                    // shelf
game.act(action) → bool       // performs a rules action, saves, reports; false: rejected, the reason is already in the message
game.last                     // messages (items) of the last successful action
game.go(page, args)           // change page, cleans the display. Tabs reset the way back
game.back()                   // to the previous page
game.remember(args)           // remember the data of the current page so that "Back" finds it again
game.home()                   // page that the state requires
game.open(at)  game.begin(at)  game.found(at, { name, face, origin, attrs, difficulty })  game.erase(at)   // profiles. Merely opening the same life writes nothing
game.saveManual(at)  game.loadManual(at)  game.bury()  game.toTitle()  game.place   // saveManual reports "Secured." only when it is on disk. If only the settings fail, the save counts as secured and the notice about the save error stays
game.eraseLost(at)            // throw away an unreadable life
game.exit()                   // back to library: retry a failed save, otherwise ask
game.confirm({ title, text, yes, no, danger }, done)   // confirmation via the shell, the safe choice first and as main button. `yes` and `no` name the action, never "Yes" or "No". Never call directly from a row of a Repeater, but via a function of the page that receives all values: if the tablet goes to sleep meanwhile, the rows are recreated
game.type({ title, value, maximum, placeholder }, done)   // keyboard, done(text) only on apply
game.still()                  // lock input for 500 ms, at the end of every action on the page (`act` and `go` do it themselves)
game.renew()                  // the same plus cleaning, when a page swaps its entire content
game.say(text, grave)         // message below the header, stays until the next action or page
game.pref(name), game.setPref(name, value)
game.busy                     // enemies are to play
```

Every page calculates its view exactly once: `readonly property var view: Held.heroView(game.life)`. Selection within the page is page state. If the selected item disappears through a main button (bought, combined, accepted, retrieved), nothing is selected afterwards, so that a second tap does not hit the next one. Paged sheets are limited to the last existing one. All buttons carry an `objectName` so that tests can find them: `<page>.<action>`.
During an expedition the tabs change to route, character, equipment, workshop, journal. In combat there are no tabs.

## 3. Pages

Dimensions apply in the `space` area (1524 wide, 1832 high with tabs, otherwise 1956). They are a suggestion; the weighting is binding.

**`TitlePage`**: title picture full-screen (1620 × 2160), at the top the lettering "WASTELAND" very large in stencil type, below it "Chronicles of the Lost World" in Garamond. The main menu: `start(false)` always opens it. At the top right "Back to library", at the bottom right, one below the other, "Continue" (only with a running life, then the main button), "New game", "Saved games", "Statistics", "Game rules". A message appears in one line directly below the header button (save warning first, with a warning sign); the lettering then becomes smaller. At the bottom left the four lives as small cards. Deleting only on the Saved games page.

**`CreatePage`**: on the left a large portrait with a choice of ten, on the right the name with the "Edit" button (keyboard title "Name of person 1", default "Nine"), origin (six cards with a trait, the selected one with a wide ochre frame), attributes with − and + and effect, difficulty. Everything is preset, "Start game" is possible immediately. The origin box holds the longest of the six (test).

**`BasePage`** (Base tab): cutaway view 1524 × 1148 with nine tappable rooms, level as a badge, hint where an upgrade is possible. Below, on the left the next step of the story with a person, on the right what is worthwhile in the base and news. Main button "To the map". Plus resting, saved games, "Here today" with up to five guests; if there are more, "+3" leads to the trade station. Until the third day "Game rules" points to the help, until it has been opened once.

**`RoomPage`** (`args.id`): at the top the room picture large, next to it the upgrade with before and after and cost. Below, for each room its functions as separate building blocks (`parts/Room*.qml`): workshop (make modules, combine three), forge (repair, raise, make weapons and clothing, reroll an affix, raise rarity), storage (disassemble in quantities, materials), medical station (medicine, relearning), trade station (who is coming, rates, reputation), research (three branches), water, generator, greenhouse (delivery, effect).

**`HeroPage`** (Character tab): on the left the figure with clothing 520 × 910, above it name, level, experience. Seven attributes with +: points are first only reserved (underlined, values calculate with them), "Apply" assigns them. All learned abilities. Derived values, each tappable ("Where does this come from?"), abilities. At the bottom access to talents, chronicle, mastery from level 40.

**`TalentPage`** (`args.tree`): at the top seven trees as tabs with point counts. The tree as a drawn plan with five rows, connecting lines, ranks. On the right or below, the selected talent with its effect now and after the next rank, main button "Learn".

**`GearPage`** (Equipment tab, special priority): at the top the figure in the middle, around it eleven slots as tiles (weapons wide), next to it health, armour, carry weight with a bar, sets. Below, a list in two columns with filter, sorting, paging. Each row shows the comparison with what is worn. Tapping a row opens the **single item** sheet (`ItemPage`): large picture, rarity, comparison table, traits, affixes, story, damage calculation on request, equipping as the main button, favourite, to the workshop, disassembly. A tap on a slot filters the list to it. For a carried weapon, the "Into the hand" button replaces "Disassembly": the next fight begins with this weapon. Three equipment sets and the belt are on `KitPage`.

**`BenchPage`** (Workshop tab, special priority): at the top the workbench (`rahmen/werkbank.png`, 1524 × 772) with the weapon at full size. Each module slot has a marker with a sign and a line to the anchor, occupied or empty, the selected one highlighted. Below, on the left the matching modules for the slot with quality and effect, on the right before and after, underneath the main button to install. The preview shows the module on the weapon before you install it. Switching between values and situations ("near", "far", "against cover"). Three presets per weapon. Change weapon with back and next or from the list. Opened from an item, the header carries "Back"; as a tab it does not.

**`TraderPage`** (`args.id`): trader as a portrait with a sentence and reputation, two sides for buying and selling, cash box, comparison with what is worn before buying, price with justification. What is too expensive says "12 short". Buying and selling report item and amount. If the trader is not there, it states what they stock and buy. Selling allows multiple selection, favourites are protected.

**`MapPage`** (Map tab): map 1620 × 1500 without margin, places tappable with their state (open, locked with condition, defeated, job, special expedition). At the bottom brief information on the selected place and a view button. The region sheet (`parts/RegionCard.qml`): region picture, text, danger compared with your level, enemies as small pictures, loot focus, stage I to III, running jobs here, the most frequent materials, the sentence of the main story (`parts/ziel.mjs`), belt, main button to set out. Job and stage stay selected when you come back via the belt.

**`TripPage`**: route: route map as a drawn sketch with layers, next places tappable, state of the character, backpack with load, turning back. Place: scene 1524 wide, text in Garamond, answers as large buttons with chance and possible consequences, then the result. Rest, hideout, trader and puzzle show a picture of the region; the sign tells the kind. Puzzle: playing field large. Loot: tiles with comparison, with paging from the seventh item on. The take button is on the right, where "Next" was before, "Next" on the left; disassembling asks for confirmation from "Rarely" up. End: what the expedition brought, experience, main button "To the base".

**`FightPage`**: header with round and goal, field 1512 × 1512 (cell size 168) on the ground of the region. Below it health, action points as markers, weapon with magazine. Then the "What happens" line: preview of the selection (chance, damage, cost, cover with reason) or the latest message. Then actions. Tapping an enemy or cell selects it and shows the preview, the main button carries it out; a second tap on the same target also carries it out. Enemies show their intent as a sign, announced cells are hatched. Reachable cells with dots instead of fills, so that little is redrawn. Enemy moves appear as one picture each with a sentence. "Weapon", "Belt" and "Skills" open a drawer over the actions; "Close" is then always under the finger. The fact sheet over the field closes with "Close" or a tap on it. Both lock briefly, otherwise a double tap would attack the selected target underneath. Whatever is protected during an escort carries a badge with bar and number (`goalView(b).ward`). Save errors and a loaded backup come before the sentence of the "What happens" line, with a red frame and warning sign; the save warning also stays during preview and lock reason. If nobody can be hit from here, the line names the reason.

**`JournalPage`** (Journal tab): main story with chapter and current step, running jobs with progress, board with offers, factions with reputation and next rank. Of several finished jobs only the topmost is the main button.

**`StoryPage`** (`args`): scene with the speaking person, text, decision with consequences as far as known. A choice is only made on the last text page. "Next page" leads forward; when rereading, the button disappears at the end, and only "Back" goes back. The reward names the item received. When a chapter begins, a sheet with title, picture and chapter sentence comes first, so the chapter is not in the message as well.

**`ChroniclePage`**: statistics, achievements, collection (weapons, modules, clothing, unique items, enemies), notes to read.

**`HelpPage`** ("Game rules"): short chapters with pictures from the game, numbers from `balance`.

**`SavesPage`** (`args.part`: leben, zahlen, erfolge, gedenken, unlesbar): tabs for saved games, statistics, achievements, memorial book and, if needed, unreadable (what could not be read stays until it is thrown away). "To the main menu" saves and goes to the title; the button also stays next to the paging, and "this life is saved" only appears without a save error. Saved games: autosave and three own saves per profile, load and overwrite with confirmation. On "Unrelenting" it explains why there are none.

**`EndPage`** (`args.again`: read the ending again; "Back" leads back to the journal): end of the story or death on "Unrelenting": picture, text, life story in numbers, at the top right "Back to library" instead of "Pause". At the bottom "Previous page", "Next page" and the position "n / m". On the last sheet after the end of the story "Continue" and next to it "New game" (leads to the main menu); on death "New game" with "into the memorial book first".

## 4. Storage

```js
// spiel.mjs
newGame({ name, face, origin, attrs, difficulty }, seed) → state
apply(state, action) → { ok: true, state, items } | { ok: false, error }
tick(state, seconds) → state               // play time
summaryOf(state) → Text                     // at most 110 characters, nothing secret
tabMarks(state) → { charakter: "2", journal: "1", … }   // stamps on the tabs
placeOf(state) → "kampf" | "tour" | "basis" | "ende"     // which page the state requires
check(state) → "" | reason

// ablage.mjs
SCHEMA = 1, PROFILES = 4, MANUALS = 3
emptyShelf(settings)   parse(text, settings) → { shelf, repaired, text } | null   write(shelf) → text
ownOf(shelf) → what belongs in the settings   pref(shelf, name)   recordView(shelf) → statistics and achievements of all lives   dropLost(shelf, at)
stateOf(shelf)   keepState(shelf, state, now)   addProfile(shelf, at, state, now)   switchTo(shelf, at)   dropProfile(shelf, at)
bury(shelf, state, now)                     // "Unrelenting": profile into the memorial book
saveManual(shelf, at, now) → shelf | Text   loadManual(shelf, at, now) → shelf | Text
shelfView(shelf) → { active, profiles: [{ at, name, face, level, chapter, day, time, place, difficulty, savedAt, manual: [{ at, text, savedAt } | null] } | null], memorial: [{ name, face, level, text }] }
setPref(shelf, name, value)   freePlace(shelf) → 0–3 | −1   summaryOf(shelf) → text without a running life
```

Two storage areas: `storage.save()` carries only the running lives and their saves. Memorial book, preferences, statistics and achievements are in `storage.storeSettings()`. `Main.qml` writes them first and only if they have changed. An unreadable saved game therefore never deletes them.
Messages that should appear below the header on every page (level reached, job completed, achievement, set complete) carry `note: true`.
A state that `spiel.check` rejects is never loaded. Saves are ordered by serial number, not by time.

## 5. Enemy turn

`Main.qml` requests each step individually from the `WorkerScript` (`{ job, battle }` → `{ job, battle, items, done }`), takes it over with `tour.gegner`, shows it for at least `pace` milliseconds (900, in tests 0) and requests the next one. `conceal()` pauses, `reveal()` resumes. If the worker does not respond for 12 seconds, `Main.qml` calculates the step itself with the same function. Outdated answers (`job`) are discarded. The game saves after every step taken over; a restart in the middle of the enemy round continues there.
