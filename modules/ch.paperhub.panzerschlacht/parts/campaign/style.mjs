// Design of the campaign pages: colours, small helpers and the overview of all building blocks in parts/campaign/.
//
// INCLUDING in screens/campaign/X.qml
//   import PaperHub 1.0                                  Theme, Label
//   import "../../parts"                                 Key, Glyph, NameLabel, Segment
//   import "../../parts/campaign"
//   import "../../parts/campaign/style.mjs" as Style     Style.C.ink, Style.money(…)
//
// STRUCTURE OF A PAGE, 2160 × 1620
//   Ground { }                                           at the very bottom
//   TopBar { … }                                         y 0 to 148
//   Content from y 180, margin 40, spacing 20 between panels, lowest edge at 1600
//   Loader { … ConfirmSheet { } }                        at the very top, only loaded while something is being asked
//
// RULES
//   - Buttons are Key: tone "gold" at most once per view, "rot" for irreversible things. On sand set onDark: false.
//     ActionButton belongs to the shell and does not occur on campaign pages.
//   - On a dark background (Plate tone "stahl" and "plan", Ground "plan") StatRow, DeltaRow, BudgetRow, Pips,
//     Money, RankPlate, Pager and Key need onDark: true. For your own Label: color: tafel.front
//   - Text from 28 pixels. Font weight only via font.variableAxes. Headings with Title, player names with NameLabel.
//   - Split long lists with Pager and pageOf(), never scroll.
//   - Set objectName: Tabs and Pager form the names of their buttons from it. The touch area in them is always called "tap".
//
// BUILDING BLOCKS: properties with defaults, then signals. Dimensions apply if width and height are missing.
//
//   Ground      tone "sand" | "plan". Fills the parent with map grid or drawing sheet.
//
//   Plate       Riveted panel, 800 × 600. Children lie in the free area, whose corner is x 0, y 0.
//               title "" (empty = no header), code "" (field on the left, such as the mission number), note "" (right in the header),
//               tone "sand" | "stahl" | "plan", head "stahl" | "oliv" own side | "rost" enemies and danger,
//               rivets true, pad 28. Read only: front (text colour), dark, headHeight 76,
//               chrome (height without the free area). Height by content: height: chrome + inhalt.height
//               Drawings on "plan": TankArt and PartArt with style: "plan"; paper: Style.C.plan
//
//   TopBar      2160 × 148. title, note "" (second line), canBack true. "Back" lies at the top left, "Pause" at the top right,
//               in battle (MissionHead) too. Full-page panels start below it and close with the same "Back".
//               areas [{ id, text, sign, count }] at most four, current (id of the open area),
//               money -1 (below 0 = gone), rank null (rankProgress(xp)).
//               back(), pauseRequested(), go(string page). Buttons "top.back", "top.pause", "top.area.<id>"
//               Signs for areas: "garage" garage, "shop" trader, "tree" skills, "file" record, "map" map.
//
//   Tabs        Tabs, 1200 × 112. options [{ value, text, sign, picture, count, lock }], value.
//               picked(var value). The chosen and the locked tab accept no tap. Buttons "<objectName>.<value>"
//               The area below begins at y + height in Style.C.sandLight, with Plate: leave out rivets and header.
//
//   ItemCard    Card for tanks, parts, projectiles, enemies. 500 × 330 "quer", 500 × 440 "hoch", size free.
//               title, note "" (class, slot), picture (Component, fills the picture area: PartArt, TankArt or Image),
//               layout "quer" picture on the left | "hoch" picture on top, traits [{ label, text, better }] from partTraits(),
//               shellTraits() or describe(), from the top, as many as there is room for,
//               rarity "normal", grade 0 to 4, threat 0 to 5, price -1 (below 0 = none), full 0 (old price),
//               enough true, owned "" (ownedText()), badge "" ("Neu", "Angebot"),
//               lock "" (lock reason, shown instead of price and ownership), chosen false, enemy false.
//               clicked(), also for locked cards: the page then shows details, but no buy button.
//               With goods(): price: g.price; full: g.full; enough: g.affordable; lock: g.ok ? "" : g.why
//
//   StatRow     Value with bar, 640 × 52. label, value (text), share -1 (0 to 1, below 0 = no bar),
//               onDark, labelWidth 34 % of the width, valueWidth 170. From describe(): label, value: d.text, share
//
//   DeltaRow    Before and after, 640 wide, the height follows the content (44 to about 160), so put it into a Column.
//               label, from, to, text, better 1 | 0 | -1, changed true, shareFrom -1, shareTo -1, onDark.
//               All values are supplied by deltaRows(compare(a, b), describe(a), describe(b), false)
//
//   BudgetRow   Weight, power, recoil, 660 × 44, 80 above the limit. label, value: b.text, note, share, ok from budgetsOf(), onDark
//
//   Bar         Bare bar, 320 × 28. share, from -1 (state before), mark -1 (limit), tone C.olive
//   Pips        Row of signs. count, total 5, size 32, onDark, shape "stern" rating | "gefahr" threat |
//               "stufe" quality | "punkt" action points
//   Badge       Status label, 44 high. text, sign "", tone "stahl" | "oliv" | "rost" | "gelb" | "hell"
//   CountMark   Round number. count, 0 = invisible
//   Money       Crowns with coin. amount, full 0 (old price, crossed out), enough true, signed false, size 40, onDark
//   RankPlate   Rank, 264 × 84. rank (rankProgress(xp)), onDark
//
//   Pager       Paging bar, 640 × 104, at least 600 wide, invisible with only one page. page from 0, pages 1, note "", onDark.
//               turned(int page). Buttons "<objectName>.back", "<objectName>.next"
//
//   Notice      Message, 1200 wide, at least 72 high, empty = invisible. text, kind "hinweis" | "gut" | "warnung"
//
//   ConfirmSheet  Only for confirmations with cost or comparison, fills the page and locks it. Plain questions use dialog.open().
//               title, text, confirmText, cancelText, danger false, cost 0 (below 0 = proceeds), money (cash before),
//               side "links" | "mitte" | "rechts": always where the triggering button does NOT lie.
//               Children are stacked between text and cost, 920 wide, such as DeltaRow.
//               confirmed(), canceled(). The page has to close it itself. Buttons "confirm.yes", "confirm.no"
//
//   Title       Embossed lettering in capitals. text, size 46, least 28. With width it fits itself in.
//   Sign        Signs. name, tint, width 48, height 48. All names from Glyph, plus down arrow same swap diamond warn info
//               crown map garage shop tree file wrench flag
//   Raster, Rivet   Lines and rivets for your own surfaces

export const C = Object.freeze({
    ink: '#0B2436', white: '#FFFFFF',
    olive: '#6B7A3A', oliveDark: '#3C4726',
    sand: '#E9D9AE', sandLight: '#F6EED6', sandLine: '#D3BF8B',
    steel: '#5D6B75', steelDark: '#2C3841', steelLight: '#C9D3D8',
    rust: '#B5532A', yellow: '#F2B21B', red: '#C8201A', green: '#3F8F4A',
    muted: '#4B5358',       // Secondary text on sand
    stone: '#D5D3C8',       // Surface of locked cards
    line: '#9A9C90',        // Frames and lines of locked things
    plan: '#2B4C61', planGrid: '#3B6078', planLine: '#A9CBDD'
});

// 12400 -> "12 400" with a non-breaking space, signed adds + or −
export function money(amount, signed) {
    const size = String(Math.abs(Math.round(amount))).replace(/\B(?=(\d{3})+$)/g, '\u00A0');
    return (amount < 0 ? '\u2212' : signed && amount > 0 ? '+' : '') + size;
}

// There are exactly these three words for rare things: Selten, Einzigartig and, for tanks, Sammlerstück.
export const COLLECT = 'Sammlerstück';
export function rarityName(id, tank) {
    return id === 'normal' || !id ? '' : tank ? COLLECT : id === 'einzigartig' ? 'Einzigartig' : 'Selten';
}

// Ownership from stored and mounted, as supplied by goods()
export function ownedText(stored, mounted) {
    const words = [];
    if (mounted > 0) words.push(mounted === 1 ? 'Eingebaut' : mounted + ' eingebaut');
    if (stored > 0) words.push(stored + (mounted > 0 ? ' frei' : ' im Lager'));
    return words.join(', ');
}

// Combines compare() with the shares from describe() before and after into entries for DeltaRow.
// all = unchanged values too. Without bars the pure numeric difference is dropped, both numbers are shown anyway.
export function deltaRows(changes, before, after, all) {
    const shareOf = (list, key) => {
        for (const entry of list) if (entry.key === key) return entry.share;
        return -1;
    };
    return changes.filter(row => all || row.changed).map(row => {
        const shareFrom = shareOf(before, row.key), shareTo = shareOf(after, row.key);
        return {
            key: row.key, label: row.label, from: row.from, to: row.to, better: row.better, changed: row.changed,
            text: shareTo < 0 && /^[+\u2212]\d/.test(row.text) ? '' : row.text, shareFrom: shareFrom, shareTo: shareTo
        };
    });
}

// Paging: number of pages (at least 1), valid page, entries of a page
export function pageCount(total, per) {
    return Math.max(1, Math.ceil(total / per));
}
export function validPage(page, total, per) {
    return Math.max(0, Math.min(pageCount(total, per) - 1, page));
}
export function pageOf(list, page, per) {
    const start = validPage(page, list.length, per) * per;
    return list.slice(start, start + per);
}
