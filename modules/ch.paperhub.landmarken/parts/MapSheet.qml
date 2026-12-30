import QtQuick
import PaperHub 1.0
import PaperHub.Host 1.0
import "look.mjs" as Look
import "view.mjs" as View

// The map sheet: 15 × 15 cells, can be enlarged in steps and moved by half cells.
// Placed tiles stay. A turn only adds one image, everything else is not redrawn.
// Position and scale change only in show(), at most once per tap or gesture.
Item {
    id: sheet
    property var cleaner: null
    property var tiles: []              // from the state of the game
    property var coats: []              // coat of arms per seat
    property int since: 9999            // tiles from this turn on count as new

    property var spots: []              // possible cells [{ x, y, rots }]
    property int rot: 0                 // rotation of the selected tile
    property var sites: []              // building sites [{ x, y, level }]: 2 affordable, 1 with a trade, 0 too expensive
    property var marks: []              // highlighted cells [{ x, y }], neighbours get a common outline
    property var draft: null            // { x, y, tile, rot } or { x, y, kind, coat }
    property Component overlay: null    // layer above the tiles, as large as the sheet. It reads parent.unit, parent.offX and parent.offY
    property bool active: true
    signal tapped(int x, int y)

    property bool rim: true             // show the edge of the sheet
    property string mode: "selbst"      // "selbst" shows everything in fitting steps, "ganz" likewise on request, "frei" belongs to the human
    property int unit: 150
    property int offX: 0
    property int offY: 0
    readonly property int line: Math.max(4, Math.round(unit * 0.042))
    readonly property bool small: unit <= 150           // images exist in exactly two sizes
    readonly property bool touchable: unit >= View.TOUCH // otherwise a tap enlarges instead of selecting a cell
    property int created: 0             // this many tile images have been created, for tests
    property int moves: 0               // this often position or scale changed
    property int cleaned: 0             // value of moves at the last cleanup request
    readonly property bool stale: moves !== cleaned
    property var touched: null          // last tapped cell
    property var kept: null             // own view before the whole map

    clip: true

    // --- Sync with the game ---

    ListModel { id: land }
    ListModel { id: news }              // frame around new tiles and buildings
    ListModel { id: fields }            // pool of markers for possible cells
    ListModel { id: plots }             // pool of markers for building sites
    readonly property var nowhere: ({ x: 0, y: 0, level: 0, rots: [] })
    onSpotsChanged: View.deal(fields, fieldMarks, "field", spots)
    onSitesChanged: View.deal(plots, plotMarks, "plot", sites)

    function artOf(entry) { return Look.tileArt(entry.tile, entry.rot) }
    function rowOf(entry) {
        const building = entry.building
        return { px: entry.x, py: entry.y, art: artOf(entry), kind: building ? building.kind : "", coat: building ? coats[building.owner] : "" }
    }
    function isFresh(entry) { return entry.turn >= since && entry.turn >= 0 || entry.building !== null && entry.building.turn >= since }
    function sync() {
        const before = land.count, common = Math.min(before, tiles.length)
        let same = before > 0
        for (let i = 0; i < common && same; i++) {
            const row = land.get(i)
            same = row.px === tiles[i].x && row.py === tiles[i].y && row.art === artOf(tiles[i])
        }
        if (!same) land.clear()
        while (land.count > tiles.length) land.remove(land.count - 1)
        for (let i = 0; i < tiles.length; i++) {
            const want = rowOf(tiles[i])
            if (i >= land.count) { land.append(want); continue }
            const row = land.get(i)
            for (const role of ["kind", "coat"]) if (row[role] !== want[role]) land.setProperty(i, role, want[role])
        }
        syncNews()
        if (!same || tiles.length < before - 1) {       // a different game, not an undo
            if (mode === "frei") mode = "selbst"
            kept = null
            frame()
        } else if (tiles.length > before) follow(tiles[tiles.length - 1])
    }
    function syncNews() {
        const want = tiles.filter(isFresh).map(entry => ({ px: entry.x, py: entry.y, placer: entry.building || entry.by < 0 ? "" : coats[entry.by] }))
        const equal = (a, b) => a.px === b.px && a.py === b.py && a.placer === b.placer
        for (let i = news.count - 1; i >= 0; i--) if (!want.some(row => equal(row, news.get(i)))) news.remove(i)
        const known = []
        for (let i = 0; i < news.count; i++) known.push(news.get(i))
        for (const row of want.filter(one => !known.some(other => equal(one, other)))) news.append(row)
    }
    onTilesChanged: sync()
    onWidthChanged: frame()
    onHeightChanged: frame()
    onCoatsChanged: if (land.count) sync()
    onSinceChanged: if (land.count) syncNews()
    onVisibleChanged: if (visible) cleaned = moves      // The page handles the cleanup when it is shown

    // --- Viewport ---

    // Functions instead of bindings: when switching games, derived values would otherwise still be the old ones.
    function win() { return { width: width, height: height } }
    function view() { return { unit: unit, x: offX, y: offY } }
    function filled() { return tiles && tiles.length > 0 && width > 0 && height > 0 }
    readonly property int least: filled() ? View.whole(tiles, win()).unit : View.TOUCH
    readonly property bool seesAll: !filled() || View.sees(view(), View.boxOf(tiles, 1), win())
    readonly property bool canEnlarge: unit < View.STEPS[View.STEPS.length - 1]
    readonly property bool canReduce: unit > least || !seesAll

    function show(next) {
        if (next.unit === unit && next.x === offX && next.y === offY) return false
        unit = next.unit
        offX = next.x
        offY = next.y
        moves++
        fetch()
        return true
    }
    function fetch() { for (let i = 0; i < pieces.count; i++) pieces.itemAt(i).fetch() }
    // First view of a game or of a window
    function frame() {
        if (!filled()) return
        if (!show(mode === "frei" ? View.place(unit, offX, offY, win()) : View.whole(tiles, win()))) fetch()    // a larger window shows more
        cleaned = moves
    }
    // A new tile moves the map only if it would otherwise not be visible, and never if it has just been tapped here.
    function follow(entry) {
        if (filled() && !(touched && touched.x === entry.x && touched.y === entry.y)) show(View.reveal(view(), [entry], tiles, win(), mode === "frei"))
        touched = null
    }
    // Brings all these cells into view
    function reveal(cells) {
        const before = unit
        if (filled() && cells.length && show(View.reveal(view(), cells, tiles, win(), mode === "frei")) && unit !== before) clean()
    }
    function place(x, y) { show(View.place(unit, x, y, win())) }
    function sees(cell) { return View.sees(view(), View.boxOf([cell]), win()) }
    // Is this rectangle empty paper, without tile, adjacent cell or sheet edge?
    function isFree(x, y, w, h) {
        const near = 0.9 * unit, world = View.FIELDS * unit
        return x >= offX && y >= offY && x + w <= offX + world && y + h <= offY + world && !(tiles || []).some(entry => offX + entry.x * unit - near < x + w && offX + (entry.x + 1) * unit + near > x && offY + entry.y * unit - near < y + h && offY + (entry.y + 1) * unit + near > y)
    }

    function clean() {
        if (cleaner && typeof cleaner.schedulePage === "function") cleaner.schedulePage()
        else Display.ghostControl("BlinkLater") // hub without adjustable cleanup
        cleaned = moves
    }
    // After every change of scale: clean once, and a quick second tap hits nothing
    function settle() {
        if (stale) clean()
        Input.hold(500)
    }
    function zoom(direction) {
        const next = direction > 0 ? View.STEPS.find(step => step > unit) : View.STEPS.filter(step => step < unit).pop()
        if (direction < 0 && (!next || next <= least)) { showWhole(); return }
        if (!next) return
        mode = "frei"
        show(View.scaled(view(), next, width / 2, height / 2, win()))
        settle()
    }
    function showWhole() {
        if (mode === "frei") kept = view()
        mode = "ganz"
        if (canReduce) show(View.whole(tiles, win()))
        settle()
    }
    // Whole map and back again to the own view from before
    function whole() {
        if (mode !== "ganz") { showWhole(); return }
        mode = kept ? "frei" : "selbst"
        if (kept) show(View.place(kept.unit, kept.x, kept.y, win()))
        kept = null
        settle()
    }
    // Cells too small: the map grows at this spot. The next time it is needed, it shows everything again.
    function enlarge(px, py) {
        mode = "selbst"
        show(View.scaled(view(), 150, px, py, win()))
        settle()
    }

    // red frame around the draft
    component Ring: Item {
        width: sheet.unit; height: sheet.unit
        Rectangle { anchors { fill: parent; margins: -4 } color: "transparent"; border.color: Look.PLATE; border.width: sheet.line + 6 }
        Rectangle { anchors { fill: parent; margins: -1 } color: "transparent"; border.color: Look.RED; border.width: sheet.line }
    }

    Item {
        x: sheet.offX; y: sheet.offY
        width: View.FIELDS * sheet.unit; height: width

        // sheet edge
        Rectangle { visible: sheet.rim; anchors { fill: parent; margins: -10 } color: "transparent"; border.color: Look.FRAME; border.width: 3 }
        Rectangle { visible: sheet.rim; anchors { fill: parent; margins: -3 } color: "transparent"; border.color: Look.HAIR; border.width: 2 }

        // Yellow with a diamond: fits in this rotation. Dashed: fits after rotating.
        // The markers have their own wrapper. As siblings of the tiles, they would make Qt redraw all of them when hidden.
        Item {
            width: parent.width; height: width
            Repeater {
                id: fieldMarks
                model: fields
                onItemAdded: (at, item) => { if (at < sheet.spots.length) item.field = sheet.spots[at] }
                Item {
                    id: spot
                    required property int index
                    property var field: sheet.nowhere
                    readonly property bool strong: field.rots.indexOf(sheet.rot) >= 0
                    visible: index < sheet.spots.length
                    objectName: visible ? "spot." + field.x + "." + field.y : ""
                    x: field.x * sheet.unit + 5; y: field.y * sheet.unit + 5
                    width: sheet.unit - 10; height: width
                    Rectangle { visible: spot.strong; anchors.fill: parent; radius: 6; color: "#F3D98C"; border.color: Look.FRAME; border.width: 5 }
                    BorderImage {
                        visible: !spot.strong
                        anchors.fill: parent
                        source: "../art/schmuck/feld-gestrichelt.png"
                        border { left: 20; right: 20; top: 20; bottom: 20 }
                        horizontalTileMode: BorderImage.Round
                        verticalTileMode: BorderImage.Round
                    }
                    Rectangle {
                        anchors.centerIn: parent
                        width: sheet.unit * (spot.strong ? 0.26 : 0.2); height: width
                        rotation: 45
                        color: spot.strong ? Look.RED : "transparent"
                        border.color: Look.FRAME
                        border.width: spot.strong ? 3 : 4
                    }
                }
            }
        }

        // Small images stay loaded, large ones are only added once their cell is shown large.
        Repeater {
            id: pieces
            model: land
            Item {
                id: piece
                required property int px
                required property int py
                required property string art
                required property string kind
                required property string coat
                property bool large: false
                function fetch() { if (!large && !sheet.small) large = sheet.offX + x < sheet.width && sheet.offY + y < sheet.height && sheet.offX + x + width > 0 && sheet.offY + y + height > 0 }
                objectName: "tile." + px + "." + py
                x: px * sheet.unit; y: py * sheet.unit
                width: sheet.unit; height: sheet.unit
                Component.onCompleted: { sheet.created++; fetch() }
                Image { anchors.fill: parent; visible: sheet.small; source: Look.sized(piece.art, true) }
                Image { anchors.fill: parent; visible: !sheet.small; source: piece.large ? piece.art : "" }
                Loader {
                    active: piece.kind !== ""
                    sourceComponent: Built { kind: piece.kind; coat: piece.coat; unit: sheet.unit; keepSmall: true; keepLarge: piece.large }
                }
            }
        }
        Repeater {
            model: news
            Item {
                id: fresh
                required property int px
                required property int py
                required property string placer
                objectName: "fresh." + px + "." + py
                x: px * sheet.unit; y: py * sheet.unit
                width: sheet.unit; height: sheet.unit
                Rectangle { anchors.fill: parent; color: "transparent"; border.color: Look.FRAME; border.width: sheet.line }
                Rectangle { anchors { fill: parent; margins: Math.floor(sheet.line / 4) } color: "transparent"; border.color: Look.GOLD; border.width: Math.ceil(sheet.line / 2) }
                Coat { x: 6; y: 6; coat: fresh.placer; size: sheet.unit * 0.26; grain: 97; visible: fresh.placer !== "" }
            }
        }

        Loader {
            objectName: "overlay"
            readonly property int unit: sheet.unit
            readonly property int offX: sheet.offX
            readonly property int offY: sheet.offY
            anchors.fill: parent
            sourceComponent: sheet.overlay
        }

        Outline { objectName: "marks"; cells: sheet.marks; unit: sheet.unit; thick: sheet.line }

        Repeater {
            id: plotMarks
            model: plots
            onItemAdded: (at, item) => { if (at < sheet.sites.length) item.plot = sheet.sites[at] }
            Item {
                id: site
                required property int index
                property var plot: sheet.nowhere
                objectName: index < sheet.sites.length ? "site." + plot.x + "." + plot.y : ""
                x: plot.x * sheet.unit; y: plot.y * sheet.unit
                width: sheet.unit; height: sheet.unit
                visible: index < sheet.sites.length && (!sheet.draft || sheet.draft.x !== plot.x || sheet.draft.y !== plot.y)
                Rectangle { anchors { fill: parent; margins: 4 } color: "transparent"; border.color: Look.PLATE; border.width: site.plot.level > 0 ? sheet.line + 4 : 7 }
                Rectangle { anchors { fill: parent; margins: 7 } color: "transparent"; border.color: Look.FRAME; border.width: site.plot.level > 0 ? Math.max(4, sheet.line - 2) : 2 }
                Rectangle {
                    x: 7; y: 7
                    visible: site.plot.level > 0
                    width: Math.max(40, sheet.unit * 0.3); height: width
                    color: site.plot.level > 1 ? Look.GOLD : Look.PLATE
                    border.color: Look.FRAME; border.width: 4
                    Sign { anchors.centerIn: parent; name: site.plot.level > 1 ? "bauen" : "tauschen"; size: parent.width * 0.7 }
                }
            }
        }

        Item {
            objectName: "draft"
            visible: sheet.draft !== null
            x: sheet.draft ? sheet.draft.x * sheet.unit : 0; y: sheet.draft ? sheet.draft.y * sheet.unit : 0
            width: sheet.unit; height: sheet.unit
            Image { anchors.fill: parent; source: sheet.draft && sheet.draft.tile !== undefined ? Look.sized(Look.tileArt(sheet.draft.tile, sheet.draft.rot), sheet.small) : "" }
            Built { kind: sheet.draft && sheet.draft.kind || ""; coat: sheet.draft && sheet.draft.coat || ""; unit: sheet.unit }
            Ring { }
        }
    }

    // Tapping selects a cell. Moving the finger further pans the map, and only on release.
    // If the marker cancels a touch, nothing happens.
    MouseArea {
        id: pointer
        property point begun
        property bool dragging: false
        anchors.fill: parent
        enabled: sheet.active
        onPressed: mouse => {
            begun = Qt.point(mouse.x, mouse.y)
            dragging = false
        }
        onPositionChanged: mouse => { if (Math.hypot(mouse.x - begun.x, mouse.y - begun.y) >= 60) dragging = true }
        onReleased: mouse => {
            if (dragging) {
                const step = Math.round(sheet.unit / 2), steps = way => Math.round(way / step) * step
                if (sheet.show(View.place(sheet.unit, sheet.offX + steps(mouse.x - begun.x), sheet.offY + steps(mouse.y - begun.y), sheet.win()))) sheet.mode = "frei"
                return
            }
            const cell = View.cellAt(sheet.view(), begun.x, begun.y)
            if (!cell) return
            if (!sheet.touchable) { sheet.enlarge(begun.x, begun.y); return }
            sheet.touched = cell
            sheet.tapped(cell.x, cell.y)
        }
    }
}
