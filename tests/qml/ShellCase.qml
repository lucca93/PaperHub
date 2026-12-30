import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../ui"
import "../../modules/ch.paperhub.nordlot/rules/nordlot.mjs" as Rules

// Basis of all UI tests: real ShellStage, services from tests/mock, operated with the mouse only.
// The window is upright like the tablet, so NORDLOT appears rotated.
TestCase {
    id: suite
    when: windowShown

    readonly property string nordlot: "ch.paperhub.nordlot"
    readonly property url example: Qt.resolvedUrl("data/test.leer/")
    property var games: [Modules.module(nordlot)]       // games of the library
    property var warningPattern: /.?/
    property var stage: null
    // Record of the running game, independent of publicView():
    // { size, roster, names, fleets: [layouts per slot], shot: [squares per water] }
    property var match: null

    // layouts per slot of the fleet: [row, column, vertical]
    readonly property var spots: ({
        kompakt: [[[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0]], [[0, 7, 1], [5, 7, 1], [7, 0, 0], [0, 0, 1]]],
        standard: [[[0, 0, 0], [2, 5, 0], [4, 0, 1], [4, 9, 1], [9, 0, 0]], [[2, 7, 1], [0, 0, 0], [7, 3, 0], [5, 0, 1], [9, 0, 0]]],
        gross: [[[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0], [8, 0, 0], [10, 0, 0], [0, 8, 0]], [[0, 11, 1], [7, 11, 1], [0, 0, 1], [0, 2, 1], [11, 0, 0], [6, 4, 1], [6, 6, 0]]]
    })

    Component {
        id: shell
        ShellStage { anchors.centerIn: parent; area: Qt.size(parent.width, parent.height); Component.onCompleted: cleaner.pace = 0 }
    }
    // Lies above the shell and swallows every press while the input block is in effect (Input.locking)
    Component { id: lock; MouseArea { anchors.fill: parent; z: 10000; visible: Input.blocked } }
    Item { id: plainItem }
    Rectangle { id: plainBox }
    Text { id: plainText }

    // Detaches games from Modules.list, because init() and individual tests change that list.
    function initTestCase() { games = Array.from(games) }
    function init() {
        failOnWarning(warningPattern)
        Modules.reset()
        Modules.list = games
        Power.asleep = false
        Power.dimmable = true
        Power.keyWorks = true
        Power.lightFailed = false
        Power.brightness = 4
        Power.battery = 76
        Power.charging = false
        Host.selfTest = false
        Host.exits = 0
        Host.notes = []
        Host.gestureReady = false
        Display.calls = []
        Input.reset()
        Prefs.reset()
        match = null
        boot()
        createTemporaryObject(lock, parent)
    }
    // new program start on the same data, as after a crash
    function boot() {
        if (stage) { stage.destroy(); wait(0) }
        stage = createTemporaryObject(shell, parent)
        verify(stage, "ShellStage lädt nicht")
        settle()
    }

    // --- Searching ---

    function each(item, visit) {
        visit(item)
        for (const child of Array.from(item.children)) each(child, visit)
    }
    function eachVisible(item, visit) {
        if (!item.visible) return
        visit(item)
        for (const child of Array.from(item.children)) eachVisible(child, visit)
    }
    function find(name, from) {
        const list = []
        eachVisible(from || stage, item => { if (item.objectName === name) list.push(item) })
        return list.length > 0 ? list[0] : null
    }
    function see(name, from) {
        const item = find(name, from)
        verify(item, "nicht sichtbar: " + name)
        return item
    }
    // non-breaking hyphens in names count as ordinary ones
    function plain(text) { return text.replace(/\u2011/g, "-") }
    function textOf(name, from) { return plain(see(name, from).text) }
    // invisible parts count too
    function exists(name) {
        let found = false
        each(stage, item => { if (item.objectName === name) found = true })
        return found
    }
    function part(name) { return Array.from(stage.children).find(item => item.objectName === name) }
    // Topmost view. Everything below is hidden.
    function topmost() {
        for (const name of ["sleep", "keyboard", "dialog", "pauseMenu"]) if (part(name).visible) return part(name)
        return stage.game || part("hub")
    }
    function texts(from) {
        const list = []
        eachVisible(from || topmost(), item => { if (item.contentWidth !== undefined && item.text) list.push(item) })
        return list
    }
    function says(text, from) { return texts(from).some(item => plain(item.text).includes(text)) }
    // The library sorts by title, so the ID counts and not the position in Modules.list
    function findCard(id) {
        const list = []
        eachVisible(stage, item => { if (/^card\.\d+$/.test(item.objectName) && item.game.id === id) list.push(item) })
        return list.length > 0 ? list[0] : null
    }
    function card(id) {
        const item = findCard(id)
        verify(item, "keine Karte für " + id)
        return item
    }

    // --- Operating ---

    function settle() {
        tryVerify(() => !stage.cleaner.running, 8000, "Reinigung endet nicht")
        waitForPolish(stage.Window.window)
    }
    function within(item, ancestor) {
        for (let at = item; at; at = at.parent) if (at === ancestor) return true
        return false
    }
    function press(item) {
        verify(item.enabled, "gesperrt: " + item.objectName)
        verify(within(item, topmost()), "verdeckt: " + item.objectName)
        mouseClick(item)
    }
    function tap(name, from) {
        settle()
        press(see(name, from || topmost()))
    }
    function page(name) {
        settle()
        return see(name, stage.game)
    }
    function middle(grid, index, size) {
        return Qt.point((index % size + 0.5) * grid.width / size, (Math.floor(index / size) + 0.5) * grid.height / size)
    }
    function tapCell(chart, index) {
        settle()
        const board = see(chart, stage.game), at = middle(see("grid", board), index, board.size)
        verify(within(board, topmost()))
        mouseClick(see("grid", board), at.x, at.y)
    }
    function drag(chart, from, to) {
        settle()
        const board = see(chart, stage.game), grid = see("grid", board), a = middle(grid, from, board.size), b = middle(grid, to, board.size)
        mousePress(grid, a.x, a.y)
        mouseMove(grid, (a.x + b.x) / 2, (a.y + b.y) / 2)
        mouseMove(grid, b.x, b.y)
        mouseRelease(grid, b.x, b.y)
    }
    function type(text) {
        const board = part("keyboard")
        for (const letter of text) {
            if (letter === " ") { tap("key.space"); continue }
            const key = letter.toLowerCase()
            if (!find("key." + key, board)) tap("key.layer")
            if (key !== key.toUpperCase() && see("key.shift", board).active !== (letter !== key)) tap("key.shift")
            tap("key." + key)
        }
    }

    // --- Playing NORDLOT ---

    function openSetup() {
        tap("card.new", card(nordlot))
        page("setup")
    }
    // wish: { names, variant, turnRule, gap, first, fleets }
    function chooseGame(wish) {
        const names = wish.names || ["", ""], variant = wish.variant || "standard"
        for (const player of [0, 1]) {
            if (!names[player]) continue
            tap("setup.name." + player)
            type(names[player])
            tap("keyboard.accept")
        }
        tap("setup.variant." + variant)
        tap("setup.turnRule." + (wish.turnRule || "wechsel"))
        tap("setup.gap." + (wish.gap === false ? "off" : "on"))
        tap("setup.first." + (wish.first || 0))
        tap("setup.begin")
        page("handover")
        match = newMatch(variant, names.map((name, player) => name || "Person " + (player + 1)), wish.fleets || spots[variant])
    }
    function newMatch(variant, names, fleets) {
        return { size: Rules.VARIANTS[variant].size, roster: Rules.fleetOf(variant), names: names, fleets: fleets, shot: [[], []] }
    }
    function enterPlacement() {
        tap("handover.accept")
        page("placement")
    }
    // choose a ship in the list, rotate if necessary, tap a square or drag there
    function placeShip(slot, spot, dragged) {
        tap("placement.ship." + match.roster[slot].kind)
        if (textOf("placement.rotate").includes("senkrecht") !== (spot[2] === 1)) tap("placement.rotate")
        const to = spot[0] * match.size + spot[1]
        if (dragged) drag("placement.chart", freeCell(), to)
        else tapCell("placement.chart", to)
    }
    // empty square in the middle, from which a new ship is dragged
    function freeCell() {
        const taken = placedCells()
        for (let i = Math.floor(match.size * match.size / 2); ; i++) if (!taken.includes(i)) return i
    }
    function placedShips() { return see("placement.chart", stage.game).ships }
    function placedCells() { return [].concat(...placedShips().map(ship => Rules.cellsOf(ship, match.size))) }
    function placeFleet(player, dragged) {
        const done = placedShips().map(ship => ship.kind)
        match.roster.forEach((entry, slot) => {
            if (!done.includes(entry.kind)) placeShip(slot, match.fleets[player][slot], dragged)
        })
        compare(placedShips().map(ship => [ship.r, ship.c, ship.vertical ? 1 : 0]), match.fleets[player])
    }
    function placeAndHide(player, dragged) {
        enterPlacement()
        placeFleet(player, dragged)
        tap("placement.confirm")
        page("cleaning")
        tap("cleaning.finish")
    }
    function openBattle(wish) {
        openSetup()
        chooseGame(wish)
        placeAndHide(0)
        placeAndHide(1)
        tap("ready.begin")
        page("battle")
    }

    function cellsOf(owner, slot) {
        const spot = match.fleets[owner][slot]
        return Rules.cellsOf({ r: spot[0], c: spot[1], vertical: spot[2] === 1, length: match.roster[slot].length }, match.size)
    }
    function slotAt(owner, index) { return match.roster.findIndex((entry, slot) => cellsOf(owner, slot).includes(index)) }
    function isSunk(owner, slot) { return cellsOf(owner, slot).every(index => match.shot[owner].includes(index)) }
    function hullCells(owner) { return [].concat(...match.roster.map((entry, slot) => cellsOf(owner, slot))) }
    // next square not yet shot at, with or without a ship
    function nextCell(owner, hit) {
        const hull = hullCells(owner), open = index => !match.shot[owner].includes(index)
        if (hit) return hull.find(open)
        for (let i = match.size * match.size - 1; i >= 0; i--) if (!hull.includes(i) && open(i)) return i
        return -1
    }
    function targetSide() { return see("chart.0", stage.game).active ? 0 : 1 }
    // Shoots through the UI and checks the display against the record.
    function shoot(index) {
        const owner = targetSide(), slot = slotAt(owner, index), coord = Rules.coord(index, match.size)
        tapCell("chart." + owner, index)
        verify(says((Prefs.language === "en" ? "Fire at " : "Feuer auf ") + coord, see("fire")))
        tap("fire")
        match.shot[owner].push(index)
        settle()
        const result = slot < 0 ? "Wasser" : isSunk(owner, slot) ? "Versenkt" : "Treffer"
        if (find("battle", stage.game))
            compare(textOf("result"), coord + ": " + (Prefs.language === "en"
                ? ({ Wasser: "Water", Versenkt: "Sunk", Treffer: "Hit" })[result] : result))
        return result
    }
    // winner always hits, the other player never
    function fight(winner) {
        page("battle")
        for (let guard = 0; find("battle", stage.game); guard++) {
            verify(guard < 2 * match.size * match.size, "Gefecht endet nicht")
            const owner = targetSide()
            shoot(nextCell(owner, 1 - owner === winner))
        }
        page("victory")
        compare(textOf("winner"), match.names[winner])
    }
    // Plays from each side until victory.
    function playOn(winner) {
        for (let guard = 0; !find("victory", stage.game); guard++) {
            verify(guard < 12, "Partie endet nicht")
            settle()
            if (find("handover", stage.game)) enterPlacement()
            else if (find("placement", stage.game)) { placeFleet(stage.game.view.placing); tap("placement.confirm") }
            else if (find("cleaning", stage.game)) tap("cleaning.finish")
            else if (find("ready", stage.game)) tap("ready.begin")
            else fight(winner)
        }
    }

    // --- Creating a save without the UI ---

    // at: "uebergabe.0", "aufstellung.0", "reinigung.0" (likewise .1), "bereit", "gefecht", "ende".
    // shots applies to the battle. In the placement the first two ships are set.
    function storeGame(at, wish) {
        const variant = wish.variant || "kompakt", names = wish.names || ["Anna", "Björn"]
        const session = Rules.createSession(() => 0)
        match = newMatch(variant, names, wish.fleets || spots[variant])
        session.newGame({ names: names, variant: variant, turnRule: wish.turnRule || "wechsel", gap: true, first: wish.first || 0 })
        const reach = () => {
            for (const player of [0, 1]) {
                if (at === "uebergabe." + player) return
                session.acceptHandover()
                for (let slot = 0; slot < match.roster.length; slot++) {
                    if (at === "aufstellung." + player && slot === 2) return
                    const spot = match.fleets[player][slot]
                    verify(session.placeShip(slot, spot[0], spot[1], spot[2] === 1).ok, "Lage " + variant + " " + player + "." + slot)
                }
                session.confirmFleet()
                if (at === "reinigung." + player) return
                session.finishCleaning()
            }
            if (at === "bereit") return
            session.startBattle()
            const fire = index => {
                const view = session.publicView()
                match.shot[1 - view.turn].push(index)
                verify(session.fire(index, view.revision).ok, "Schuss " + index)
            }
            for (const index of wish.shots || []) fire(index)
            while (at === "ende" && session.publicView().winner < 0) {
                const turn = session.publicView().turn
                fire(nextCell(1 - turn, turn === 0))
            }
        }
        reach()
        Modules.storage(nordlot).save(session.serialize(), session.summary(), Rules.SCHEMA)
        return session.publicView()
    }
    function resumeStored() {
        boot()
        tap("card.resume", card(nordlot))
        settle()
    }

    // --- Secrecy ---

    // Searches the whole scene tree including invisible parts for ships that are hidden according
    // to the record. own names the player who is currently placing their own fleet, otherwise -1.
    function leaks(own) {
        const found = [], open = {}, names = {}, battle = find("battle", stage.game || stage) !== null
        const key = (kind, r, c, vertical) => [kind, r, c, vertical ? 1 : 0].join()
        for (const owner of [0, 1]) match.roster.forEach((entry, slot) => {
            const spot = match.fleets[owner][slot]
            if (owner !== own && !isSunk(owner, slot)) return
            open[key(entry.kind, spot[0], spot[1], spot[2])] = true
            names[entry.name] = true
        })
        const secrets = match.fleets.map((fleet, owner) => owner === own ? "" : JSON.stringify(fleet))
        const report = (item, what) => found.push(String(item).split("_QML")[0] + " " + item.objectName + ": " + what)

        const inspect = (item, name, value, depth) => {
            if (typeof value === "string") {
                if (value.includes('"fleets"')) report(item, name + " enthält einen Spielstand")
                return
            }
            if (typeof value !== "object" || value === null || value.objectName !== undefined || depth > 6) return
            if (typeof value.kind === "string" && value.kind !== "" && value.r >= 0 && value.c >= 0 && !open[key(value.kind, value.r, value.c, value.vertical)])
                report(item, name + " nennt " + value.kind + " auf " + value.r + "/" + value.c)
            if (Array.isArray(value) && value.length === match.roster.length && secrets.includes(JSON.stringify(value)))
                report(item, name + " ist eine Flotte")
            for (const inner in value) inspect(item, name + "." + inner, value[inner], depth + 1)
        }
        each(stage, item => {
            for (const name in item) {
                if (plainItem[name] !== undefined || plainBox[name] !== undefined || name in plainText) continue
                inspect(item, name, item[name], 0)
            }
            // drawn ship on a map: only sunk ones, and only at their location
            const drawn = /(?:schiff|umriss)-(\w+)\.svg/.exec(String(item.source || item.look || ""))
            let chart = item
            while (drawn && chart && chart.shipStyle === undefined) chart = chart.parent
            if (drawn && chart) {
                const at = find("grid", chart), centre = at ? at.mapFromItem(item, item.width / 2, item.height / 2) : Qt.point(-1, -1)
                const index = Math.floor(centre.y / chart.cell) * match.size + Math.floor(centre.x / chart.cell)
                const owner = chart.objectName === "placement.chart" ? own : Number(chart.objectName.slice(-1))
                const slot = owner < 0 ? -1 : slotAt(owner, index)
                if (slot < 0 || match.roster[slot].kind !== drawn[1] || (owner !== own && !isSunk(owner, slot))) report(item, "zeichnet " + drawn[1])
            }
            if (item.contentWidth === undefined || !item.text || own >= 0) return
            for (const entry of match.roster) if (item.text.includes(entry.name) && !(battle && names[entry.name])) report(item, "Text «" + item.text + "»")
            // A square may only be named if it has been shot at or is currently selected
            for (const word of item.text.match(/\b[A-L]\d{1,2}\b/g) || []) {
                const index = (Number(word.slice(1)) - 1) * match.size + word.charCodeAt(0) - 65
                if (!battle || !match.shot[0].concat(match.shot[1]).includes(index) && see("chart." + targetSide()).target !== index) report(item, "nennt " + word)
            }
        })
        return found
    }

    // --- Images ---

    // image of the whole window once all drawings are loaded and nothing changes any more
    function snap() {
        settle()
        tryVerify(() => {
            let ready = true
            eachVisible(stage, item => { if (typeof item.isImageLoaded === "function" && item.look && !item.isImageLoaded(item.look.split(",")[1])) ready = false })
            return ready
        }, 5000, "Zeichnungen laden nicht")
        let image = grabImage(parent)
        for (let i = 0; i < 20; i++) {
            wait(20)
            const next = grabImage(parent)
            if (next.equals(image)) return next
            image = next
        }
        fail("Die Anzeige kommt nicht zur Ruhe")
    }
}
