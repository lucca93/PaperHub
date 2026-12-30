import QtQuick
import PaperHub 1.5
import PaperHub.Host 1.0
import "../rules/tiles.mjs" as Tiles
import "../rules/buildings.mjs" as Buildings
import "../rules/engine.mjs" as Engine
import "../rules/events.mjs" as Events
import "../parts/texts.mjs" as Texts
import "../parts/pages.mjs" as Pages
import "../parts/look.mjs" as Look
import "../parts/view.mjs" as View
import "../parts"

// Game: header, player bar, map and a control panel that follows the phase.
// The page only holds the selection. Rules, saving, advice and computer opponents are in Main.qml.
Paper {
    id: page
    property var cleaner: null
    property var match
    property bool thinking: false       // a computer opponent is calculating
    property bool waiting: false        // its turn has been played and is waiting for "Next"
    property bool canUndo: false
    property string notice
    property var lesson: null           // hint { id, text } for this turn
    property bool advising: false       // the advice is being calculated
    property var advice: null           // suggestion from ai.mjs
    property bool recap: false          // on opening, first show what has happened so far
    signal acted(var action)            // one action, or several that count as one step
    signal undoRequested()
    signal proceed()
    signal adviceRequested()
    signal adviceDropped()
    signal sheetRequested(string name, int seat)
    signal pauseRequested()

    readonly property var me: match.players[match.current]
    readonly property bool mine: me.kind === "mensch" && match.phase !== "ende" && !waiting && !thinking
    // Via the text, so that the list is not rebuilt with every state and the map does not sync again
    readonly property string coatNames: match.players.map(player => player.coat).join()
    readonly property var coats: coatNames.split(",")
    readonly property var humans: match.players.map((player, seat) => seat).filter(seat => match.players[seat].kind === "mensch")
    readonly property bool severalHumans: humans.length > 1
    // whose contracts the button opens: with a single human always theirs
    readonly property int reader: severalHumans ? match.current : humans[0]
    property bool recapRead: false
    readonly property string panel: recap && !recapRead ? "rueckblick" : card ? "karte" : eventsOpen ? "ereignis" : !mine ? "gegner" : bank ? "bank" : match.phase

    // selection while placing
    property int slot: -1               // 0 to 2 display, 3 reserve slot
    property int rot: 0
    property var draft: null            // { x, y, tile, rot, rots }
    property var spots: [[], [], [], []] // possible cells per tile, calculated once per turn
    // selection while building
    property var sites: []
    property var site: null
    property string building
    property var preview: null          // { gains, lines, cells }: what the selection brings
    // extra content in the control panel
    property bool bank: false
    property bool eventsOpen: false
    property bool overview: false       // "Property" layer above the map
    property var card: null             // details about a tile, see texts.mjs
    property var marks: []
    property string hint                // why something is not possible
    property string tip                 // sentence of the advice, until the next tap
    property real seed: -1
    property string stamp               // turn and position that the selection belongs to
    property int cleanedRound: -1       // at most one cleanup per round, at the start of the own turn

    readonly property var tiles: match.display.concat([me.hold])
    readonly property var options: {
        const here = site ? sites.find(one => one.x === site.x && one.y === site.y) : null
        return here ? here.options : []
    }
    onOptionsChanged: {
        if (options.length) kinds.count = options.length
        View.deal(cards, picks, "option", options)
    }
    readonly property var option: options.find(one => one.building === building) || null
    readonly property bool possible: option !== null && (option.affordable || option.trade)
    readonly property int buildsLeft: Engine.buildsLeft(match)
    readonly property bool worthBuilding: buildsLeft > 0 && sites.some(one => one.level > 0)
    // buildings of this game, via the text as with coats
    readonly property string kindNames: Engine.openKinds(match).map(kind => kind.id).join()
    // Position of the "Bank" button and, in the bank, of the "Close" button: this way a second tap only opens or closes the bank.
    readonly property int bankX: match.phase === "legen" && draft === null ? 580 : 904
    readonly property int bankWidth: bankX === 580 ? 312 : 328

    // When the state changes, the values above may still come from the old one. The functions therefore ask for themselves.
    function owns() { return match.players[match.current].kind === "mensch" && match.phase !== "ende" && !waiting && !thinking }
    function tileOf(index) { return index === 3 ? match.players[match.current].hold : match.display[index] }
    function slotName(index) { return index === 3 ? "merk" : index }

    // --- New state ---

    onMatchChanged: renew()
    onMineChanged: renew()
    onAdviceChanged: if (advice) heed()
    onNoticeChanged: if (notice !== "") hint = ""       // otherwise the status line shows the hint for the last tap
    // The pool of building cards is created here, otherwise the first placement waits for it.
    Component.onCompleted: {
        renew()
        while (cards.count < 6) cards.append({ at: cards.count })
    }

    function renew() {
        if (!match) return
        const now = [match.seed, match.turn, match.phase, match.used.builds, match.display, tileOf(3), owns()].join()
        hint = ""
        if (match.seed !== seed) { seed = match.seed; sheet.mode = "selbst" }
        if (now !== stamp) {
            stamp = now
            tip = ""
            drop()
            bank = false
            eventsOpen = false
            overview = false
            closeCard()
            spots = [0, 1, 2, 3].map(index => owns() && match.phase === "legen" ? Engine.placements(match, slotName(index)) : [])
        }
        findSites()
        sheet.tiles = match.tiles
        look()
        if (sheet.stale && owns() && match.phase === "legen" && cleanedRound !== match.round) { cleanedRound = match.round; sheet.clean() }
    }
    // With every tap, advice is no longer valid. Every action ends with Input.hold(500), so that a double tap only triggers one thing.
    function leaveAdvice() {
        tip = ""
        if (advising || advice) adviceDropped()
    }
    function drop() {
        slot = -1
        draft = null
        site = null
        building = ""
        preview = null
    }

    // --- Placing ---

    function turnsOf(tile) { return [0, 1, 2, 3].filter(r => Tiles.plainRotation(Tiles.TILES[tile], r) === r) }
    // Tapping the same tile again changes nothing. "Undo" puts it back.
    function choose(index) {
        leaveAdvice()
        hint = ""
        overview = false
        if (index !== slot) pick(index)
        Input.hold(500)
    }
    function pick(index) {
        drop()
        // start with the rotation that fits on the most cells
        const turns = turnsOf(tileOf(index)), count = turn => spots[index].filter(spot => spot.rots.indexOf(turn) >= 0).length
        rot = turns.reduce((best, turn) => count(turn) > count(best) ? turn : best, turns[0])
        slot = index
        if (!spots[index].length) { hint = "Dieses Plättchen passt zurzeit nirgends"; return }
        sheet.reveal(spots[index])
    }
    function turn(direction) {
        leaveAdvice()
        const turns = draft ? draft.rots : turnsOf(tileOf(slot)), next = turns[(turns.indexOf(rot) + direction + turns.length) % turns.length]
        if (next === rot) return
        rot = next
        if (draft) aim(draft, next)
    }
    function aim(spot, wish) {
        rot = spot.rots.indexOf(wish) >= 0 ? wish : spot.rots[0]
        draft = { x: spot.x, y: spot.y, rots: spot.rots, tile: tileOf(slot), rot: rot }
        look()
    }
    function lay() { return { type: "legen", slot: slotName(slot), rot: draft.rot, x: draft.x, y: draft.y } }

    // --- Building ---

    function findSites() {
        const open = owns() && match.phase === "bauen" ? Engine.sites(match) : []
        sites = open.map(one => {
            const possible = one.options.filter(option => option.reason === "")
            return { x: one.x, y: one.y, options: possible, level: possible.some(option => option.affordable) ? 2 : possible.some(option => option.trade) ? 1 : 0 }
        }).filter(one => one.options.length)
        if (open.length && !sites.length && Events.eventById(match.event).floods) hint = "Überschwemmung: Hier wird diese Runde nicht gebaut"
        if (!sites.length) { site = null; building = ""; return }
        if (site && sites.some(one => one.x === site.x && one.y === site.y)) return
        // suggestion: the new tile, otherwise the first affordable site
        const fresh = one => one.x === match.placed.x && one.y === match.placed.y
        site = sites.find(one => one.level === 2 && fresh(one)) || sites.find(one => one.level === 2) || sites.find(one => one.level === 1 && fresh(one)) || sites.find(one => one.level === 1) || sites.find(fresh) || sites[0]
    }
    function chooseBuilding(kind) {
        leaveAdvice()
        hint = ""
        if (building !== kind) { building = kind; look() }
        Input.hold(500)
    }
    // Build, with the smallest trade before it if necessary. Both are one step.
    function buildSteps() {
        const build = { type: "bauen", building: building, x: site.x, y: site.y }
        return option.affordable ? [build] : Engine.tradePlan(match, option.cost).actions.concat(build)
    }

    // Calculates once per selection what it brings, including contracts that would be completed at the end of the turn.
    function look() {
        const seat = match.current, laying = owns() && match.phase === "legen" && draft, raising = owns() && match.phase === "bauen" && possible
        const actions = laying ? [lay()] : raising ? buildSteps() : []
        let state = match, items = [], most = 3
        for (const action of actions) {
            const answer = Engine.apply(state, action)
            if (!answer.ok) { preview = null; return }
            state = answer.state
            items = items.concat(answer.items)
        }
        if (!actions.length) {
            if (!owns() || match.phase !== "bauen") { preview = null; return }
            // nothing selected yet: what this turn has brought so far
            items = match.log[match.log.length - 1].items.filter(item => item.kind !== "tauschen")
            most = 4
        }
        const later = Engine.preview(state, { type: "ende" }).items, soon = later.filter(item => item.kind === "auftrag")
        const lapses = laying ? [] : later.filter(item => item.kind === "verfall" && item.player === seat)
        preview = {
            gains: Texts.gainsOf(items, seat), cells: actions.length ? Texts.cellsOf(items) : [],
            lines: Texts.reasonsOf(match, soon, seat, 3).map(line => [].concat(line).map(text => "Am Zugende: " + text)).concat(Texts.reasonsOf(match, items.filter(item => !actions.length || item.kind !== "bauen"), seat, most), Texts.reasonsOf(match, lapses, seat, 0).map(text => "Am Zugende ist das " + text))
        }
    }

    // --- Advice ---

    // Shows the suggestion as the own draft. The human has to carry it out themselves.
    function heed() {
        const place = site
        drop()
        if (advice.step === "ende") { site = place; findSites() }       // the building cards stay, in case the player wants to build after all
        hint = ""
        bank = false
        eventsOpen = false
        overview = false
        closeCard()
        if (advice.step === "legen") {
            slot = advice.slot === "merk" ? 3 : advice.slot
            sheet.reveal([{ x: advice.x, y: advice.y }])
            aim(spots[slot].find(one => one.x === advice.x && one.y === advice.y), advice.rot)
        } else if (advice.step === "merken") slot = advice.slot
        else if (advice.step === "bauen") {
            site = sites.find(one => one.x === advice.site.x && one.y === advice.site.y)
            sheet.reveal([advice.site])
            building = advice.building
        }
        look()
        tip = advice.reason
    }

    // --- Map ---

    function touched(x, y) {
        hint = ""
        const laid = match.tiles.some(entry => entry.x === x && entry.y === y)
        if (draft && draft.x === x && draft.y === y && panel === "legen") { turn(1); return }
        leaveAdvice()
        if (panel !== "rueckblick") meet(x, y, laid)
        Input.hold(500)
    }
    function meet(x, y, laid) {
        if (panel === "legen" && slot >= 0 && !laid) {
            const spot = spots[slot].find(one => one.x === x && one.y === y)
            if (spot) aim(spot, rot)
            else hint = "Hier passt dieses Plättchen nicht"
            return
        }
        const place = panel === "bauen" ? sites.find(one => one.x === x && one.y === y) : null
        if (place && !(site && site.x === x && site.y === y)) {
            site = place
            building = ""
            look()
            return
        }
        if (laid) openCard(x, y)
        else if (card) closeCard()
        else if (panel === "legen" && slot < 0) hint = "Wähle zuerst unten ein Plättchen"
    }
    function openCard(x, y) {
        eventsOpen = false
        card = Texts.tileCard(match, x, y)
        marks = [{ x: x, y: y }]
    }
    function closeCard() {
        card = null
        marks = []
    }
    function leaveCard() {
        leaveAdvice()
        closeCard()
        Input.hold(500)
    }
    function openBank(open) {
        leaveAdvice()
        bank = open
        Input.hold(500)
    }
    function openEvents(open) {
        leaveAdvice()
        closeCard()
        eventsOpen = open
        Input.hold(500)
    }
    function openOverview(open) {
        leaveAdvice()
        overview = open
        sheet.clean()
        Input.hold(500)
    }
    // First takes back the own selection, piece by piece. Only when nothing is selected any more, the last step.
    function back() {
        leaveAdvice()
        hint = ""
        if (draft) { draft = null; preview = null }
        else if (building !== "") { building = ""; look() }
        else if (slot >= 0) drop()
        else if (canUndo) undoRequested()
        Input.hold(500)
    }
    // In the bank, "Undo" only applies to a trade. Otherwise it would take back the placed tile.
    readonly property bool canUntrade: {
        const last = match.log[match.log.length - 1]
        return canUndo && last !== undefined && last.turn === match.turn && last.items.length > 0 && last.items[last.items.length - 1].kind === "tauschen"
    }
    readonly property bool canBack: mine && (draft !== null || building !== "" || slot >= 0 || canUndo)

    // --- Header ---

    Item {
        id: head
        x: 20; y: 4; width: 1540; height: 100       // "Pause" ends 60 before the right edge
        Row {
            height: 100
            spacing: 14
            Sign { anchors.verticalCenter: parent.verticalCenter; name: "runde"; size: 52 }
            Script {
                readonly property int rest: Engine.roundsLeft(page.match)
                objectName: "round"
                height: 100; size: 48
                color: rest < 2 ? Look.RED : Theme.ink
                text: I18n.tr(rest === 0 ? "Letzte Runde" : rest === 1 ? "Noch 2 Runden" : "Runde " + page.match.round + " von " + page.match.rounds)
            }
        }
        Rectangle {
            id: eventTag
            objectName: "event"
            readonly property var now: Events.eventById(page.match.event)
            readonly property var next: Events.eventById(page.match.nextEvent)
            anchors { right: buttons.left; rightMargin: 14; verticalCenter: parent.verticalCenter }
            visible: now.id !== null || next.id !== null
            width: eventRow.implicitWidth + 58; height: 96
            radius: 48
            color: now.id !== null ? Look.GOLD : "transparent"
            border.color: Look.FRAME
            border.width: now.id !== null ? 4 : 2
            Row {
                id: eventRow
                x: 22; anchors.verticalCenter: parent.verticalCenter
                spacing: 14
                Sign { anchors.verticalCenter: parent.verticalCenter; name: eventTag.now.id || eventTag.next.id || ""; size: 64 }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    Label { role: "caption"; height: 32; text: I18n.tr(eventTag.now.id !== null ? "Diese Runde" : "Nächste Runde") }
                    Script { size: 38; height: 44; text: I18n.tr(eventTag.now.name || eventTag.next.name) }
                }
            }
            MouseArea { objectName: "tap"; anchors.fill: parent; enabled: page.panel !== "rueckblick"; onClicked: page.openEvents(!page.eventsOpen) }
        }
        Row {
            id: buttons
            anchors { right: parent.right; verticalCenter: parent.verticalCenter }
            spacing: 12
            // With a word, not just with an icon. Font 32, otherwise round and event would have no room next to it.
            MapButton { objectName: "orders"; width: 250; height: 96; sign: "auftrag"; text: "Aufträge"; textSize: 32; onClicked: page.sheetRequested("auftraege", page.reader) }
            MapButton { objectName: "menu"; width: 200; height: 96; sign: "menue"; text: "Menü"; textSize: 32; onClicked: page.sheetRequested("menue", -1) }
            MapButton { objectName: "pause"; width: 132; height: 96; text: "Pause"; textSize: 32; onClicked: page.pauseRequested() }
        }
    }

    // --- Player bar ---

    Row {
        id: bar
        // After an opponent's turn, the band is worn by the player whose turn is described.
        readonly property int shown: page.waiting && page.match.log.length ? page.match.log[page.match.log.length - 1].player : page.match.current
        x: 20; y: 108; z: 1             // the pennant sticks out over the map edge
        spacing: 12
        Repeater {
            model: page.match.players.length
            PlayerCard {
                required property int index
                objectName: "player." + index
                width: (1580 - 12 * (page.match.players.length - 1)) / page.match.players.length
                player: page.match.players[index]
                gift: page.match.setup.gifts ? player.character : ""
                limit: Engine.storeLimitOf(page.match, index)
                active: bar.shown === index && page.match.phase !== "ende"
                onClicked: page.sheetRequested("auftraege", index)
            }
        }
    }

    // --- Map ---

    Component { id: ownership; Overview { objectName: "besitz"; match: page.match } }
    Item {
        id: chart
        x: 8; y: 254; width: 1484; height: 1216
        BorderImage {
            width: parent.width / scale; height: parent.height / scale
            scale: 0.5
            transformOrigin: Item.TopLeft
            source: "../art/schmuck/kartenrand.png"
            border { left: 64; right: 64; top: 64; bottom: 64 }
            horizontalTileMode: BorderImage.Round
            verticalTileMode: BorderImage.Round
        }
        Image { visible: sheet.isFree(22, 890, 240, 240); x: 54; y: parent.height - 294; width: 240; height: 240; source: "../art/schmuck/windrose.svg"; sourceSize: Qt.size(240, 240) }
        MapSheet {
            id: sheet
            objectName: "map"
            cleaner: page.cleaner
            x: 32; y: 32; width: parent.width - 64; height: parent.height - 64
            coats: page.coats
            // While building, the frames show the building sites, not the new tiles.
            since: page.mine && page.match.phase === "bauen" ? 9999 : page.match.turn - page.match.players.length + 1
            spots: page.mine && page.slot >= 0 ? page.spots[page.slot] : []
            rot: page.rot
            sites: page.panel === "bauen" ? page.sites : []
            marks: page.card ? page.marks : page.preview && page.preview.cells.length ? page.preview.cells : page.panel === "bauen" && page.site && !page.option ? [page.site] : []
            draft: !page.mine ? null : page.draft ? page.draft : page.option ? { x: page.site.x, y: page.site.y, kind: page.building, coat: page.me.coat } : null
            overlay: page.overview ? ownership : null
            onTapped: (x, y) => page.touched(x, y)
        }
    }
    // The buttons lie beside the map. This way they cover no cell at any scale.
    Column {
        anchors { left: chart.right; leftMargin: 4; top: chart.top }
        spacing: 12
        MapButton { objectName: "overview"; width: 116; height: 140; sign: "uebersicht"; text: "Besitz"; stacked: true; kind: page.overview ? "haupt" : "neben"; onClicked: page.openOverview(!page.overview) }
        MapButton {
            objectName: "advice"
            width: 116; height: 140; sign: "rat"; text: "Rat"; stacked: true
            enabled: page.mine && !page.advising && page.panel !== "rueckblick"
            onClicked: { page.leaveAdvice(); page.adviceRequested(); Input.hold(500) }
        }
    }
    Column {
        anchors { left: chart.right; leftMargin: 4; bottom: chart.bottom }
        spacing: 12
        MapButton { objectName: "zoom.in"; width: 116; height: 116; sign: "lupe-plus"; enabled: sheet.canEnlarge; onClicked: sheet.zoom(1) }
        MapButton { objectName: "zoom.out"; width: 116; height: 116; sign: "lupe-minus"; enabled: sheet.canReduce; onClicked: sheet.zoom(-1) }
        MapButton { objectName: "zoom.all"; width: 116; height: 116; sign: "ganze-karte"; kind: sheet.mode === "ganz" ? "haupt" : "neben"; onClicked: sheet.whole() }
    }

    // --- Control panel ---

    Item {
        id: desk
        x: 20; y: 1472; width: 1580; height: 688

        // Status line. A hint carries an icon, a message about saving also a frame.
        Rectangle {
            objectName: "status.frame"
            visible: page.hint === "" && page.notice !== ""
            width: parent.width; height: 58
            radius: Theme.radius
            color: Look.PLATE
            border.color: Look.RED
            border.width: 4
        }
        Sign { objectName: "status.sign"; x: 14; y: 7; size: 44; name: page.hint !== "" || page.notice !== "" ? "hinweis" : "" }
        Label {
            objectName: "status"
            x: page.hint !== "" || page.notice !== "" ? 72 : 4
            width: parent.width - x - 8; height: 58
            role: "heading"
            font.pixelSize: page.hint === "" && page.notice !== "" ? 38 : 46       // the descenders also stay within the frame
            fontSizeMode: Text.HorizontalFit
            minimumPixelSize: 28
            color: page.hint !== "" ? Look.RED : Theme.ink
            text: {
                if (page.hint !== "") return I18n.tr(page.hint)
                if (page.notice !== "") return I18n.tr(page.notice)
                if (page.panel === "rueckblick") return I18n.tr("Was bisher geschah")
                if (page.panel === "karte") return I18n.tr(page.card.name)
                if (page.panel === "ereignis") return I18n.tr("Ereignisse")
                if (page.panel === "gegner") return !page.waiting && page.me.kind === "computer" && page.match.phase !== "ende"
                    ? I18n.format("%1 denkt nach", [I18n.tr(page.me.name)]) : ""
                if (page.advising) return I18n.tr("Der Rat denkt nach")
                if (page.topic === "rat") {
                    const action = ({ merken: "Merken", auslage: "Neue Auslage", ende: "Zug beenden" })[page.advice.step]
                    return action ? I18n.format("Der Rat empfiehlt: %1", [I18n.tr(action)]) : I18n.tr("Der Rat empfiehlt diesen Zug")
                }
                const who = page.severalHumans ? I18n.playerName(page.me.name) + ": " : ""
                if (page.bank) return who + I18n.tr("Tausche bei der Bank")
                if (page.match.phase === "legen") return who + I18n.tr(page.slot < 0 ? "Wähle ein Plättchen" : !sheet.touchable ? "Tippe auf die Karte, um sie zu vergrössern" : !page.draft ? "Wähle ein Feld. «Zurücknehmen» legt das Plättchen zurück"
                    : page.draft.rots.length > 1 ? "Tippe nochmals auf das Feld, um zu drehen" : "Hier passt nur diese Drehung")
                if (page.buildsLeft === 0) return who + I18n.tr("Gebaut. Beende deinen Zug")
                if (!page.sites.length) return who + I18n.tr("Hier lässt sich nichts bauen. Beende deinen Zug")
                if (page.option) return who + I18n.format("%1 auf «%2»", [I18n.tr(Buildings.kindOf(page.building).name),
                    I18n.tr(Tiles.TILES[page.match.tiles.find(entry => entry.x === page.site.x && entry.y === page.site.y).tile].name)])
                return who + I18n.tr(page.buildsLeft > 1 ? "Wähle ein Gebäude. Du darfst zweimal bauen" : page.match.used.builds ? "Baue noch einmal oder beende den Zug" : "Wähle ein Gebäude oder beende den Zug")
            }
        }

        // display and reserve slot
        Row {
            y: 60
            spacing: 12
            visible: page.panel === "legen"
            Repeater {
                model: 4
                TileCard {
                    required property int index
                    objectName: "slot." + index
                    width: (1580 - 36) / 4
                    tile: page.tiles[index] === null ? -1 : page.tiles[index]
                    rot: picked ? page.rot : 0
                    picked: page.slot === index
                    usable: page.spots[index].length > 0
                    reserve: index === 3
                    kinds: page.kindNames.split(",")
                    onClicked: page.choose(index)
                }
            }
        }
        // buildings for the selected site, more than six in two low rows
        Grid {
            id: kinds
            property int count: 6           // stays as long as there is nothing to choose
            readonly property bool flat: count > 6
            y: 60
            columns: flat ? 5 : 6
            spacing: 12
            visible: page.panel === "bauen"
            ListModel { id: cards }         // pool of building cards
            Repeater {
                id: picks
                model: cards
                onItemAdded: (at, item) => { if (at < page.options.length) item.option = page.options[at] }
                BuildCard {
                    required property int index
                    visible: index < page.options.length
                    objectName: visible ? "build." + option.building : ""
                    width: kinds.flat ? (1580 - 48) / 5 : Math.min(300, (1580 - 12 * (kinds.count - 1)) / kinds.count)
                    flat: kinds.flat
                    picked: page.building === option.building
                    onClicked: page.chooseBuilding(option.building)
                }
            }
        }
        Script {
            y: 60; width: parent.width; height: 276
            visible: page.panel === "bauen" && page.options.length === 0
            horizontalAlignment: Text.AlignHCenter
            text: I18n.tr(page.buildsLeft === 0 ? "Pro Zug entsteht ein Gebäude" : "Lege weiter und baue im nächsten Zug")
        }

        // what the selection brings, otherwise a hint or what happened last
        Plate {
            id: result
            readonly property bool sums: page.preview !== null && page.urged !== "ende" && ["rat", "wahl", "zug"].indexOf(page.topic) >= 0
            readonly property string sign: sums ? "" : ({ besitz: "uebersicht", rat: "rat", hinweis: "hinweis" })[page.topic] || ""
            y: 346; width: parent.width; height: 190
            visible: page.panel === "legen" || page.panel === "bauen"
            Item {
                objectName: "gain"
                x: 24; width: 330; height: parent.height
                visible: result.sums
                Points { y: 18; text: result.sums ? "+" + page.preview.gains.points : ""; size: 70 }
                Goods { y: 120; amounts: result.sums ? page.preview.gains.goods : [0, 0, 0, 0]; signed: true; size: 38; spacing: 5 }
            }
            Sign { x: 26; anchors.verticalCenter: parent.verticalCenter; name: result.sign; size: 100 }
            Label {
                objectName: "detail"
                x: result.sums ? 366 : result.sign !== "" ? 150 : 28
                y: 3; width: parent.width - x - 24; height: parent.height - 10
                wrapMode: Text.WordWrap
                font.pixelSize: 32
                fontSizeMode: Text.Fit
                minimumPixelSize: 28
                lineHeight: 0.88
                text: I18n.tr(Pages.tied(page.story()))
            }
        }

        // Buttons while placing. Whatever lies in the same spot after a tap is disabled or harmless:
        // after "Laying down" the disabled "Building", after "Building" with an immediately ended turn "Notes" (disabled) and "Bank", after "End turn" and "Next" the disabled "Undo".
        // "New display" costs gold and cannot be undone. It therefore lies over none of these buttons.
        Item {
            y: 548
            visible: page.panel === "legen"
            MapButton { objectName: "turn.left"; width: 124; height: 120; sign: "drehen-links"; enabled: page.slot >= 0 && (page.draft ? page.draft.rots.length > 1 : page.turnsOf(page.tiles[page.slot]).length > 1); onClicked: page.turn(-1) }
            MapButton { objectName: "turn.right"; x: 136; width: 124; height: 120; sign: "drehen-rechts"; enabled: page.slot >= 0 && (page.draft ? page.draft.rots.length > 1 : page.turnsOf(page.tiles[page.slot]).length > 1); onClicked: page.turn(1) }
            MapButton {
                objectName: "hold"
                visible: page.draft === null
                x: 272; width: 296; height: 120
                sign: "merken"; text: "Merken"; kind: page.urged === "merken" ? "haupt" : "neben"
                enabled: page.slot >= 0 && page.slot < 3 && Engine.whyNotHold(page.match) === ""
                onClicked: page.acted({ type: "merken", slot: page.slot })
            }
            MapButton {
                readonly property int price: Engine.swapCostOf(page.match, page.match.current)
                objectName: "swap"
                visible: page.draft === null
                x: 904; width: 328; height: 120
                sign: "tauschen"; text: "Neue Auslage\n" + (price ? Pages.tied("für " + price + " Gold") : "kostenlos")
                textSize: 32; kind: page.urged === "auslage" ? "haupt" : "neben"
                enabled: Engine.whyNotSwap(page.match) === ""
                onClicked: page.acted({ type: "auslage" })
            }
            MapButton { objectName: "lay"; visible: page.draft !== null; x: 272; width: 620; height: 120; kind: "haupt"; sign: "haken"; text: "Hierhin legen"; textSize: 46; onClicked: page.acted(page.lay()) }
            MapButton { objectName: "bank"; x: page.bankX; width: page.bankWidth; height: 120; sign: "gold"; text: "Bank"; onClicked: page.openBank(true) }
            MapButton { objectName: "undo"; x: 1244; width: 336; height: 120; sign: "zurueck"; text: "Zurücknehmen"; textSize: 32; enabled: page.canBack; onClicked: page.back() }
        }
        // buttons while building
        Item {
            y: 548
            visible: page.panel === "bauen"
            MapButton { objectName: "undo.build"; width: 260; height: 120; text: "Zurücknehmen"; textSize: 32; enabled: page.canBack; onClicked: page.back() }
            MapButton {
                objectName: "build"
                x: 272; width: 620; height: 120
                kind: "haupt"; sign: "bauen"; textSize: 46
                text: page.option && !page.option.affordable && page.option.trade ? "Tauschen und bauen" : "Bauen"
                enabled: page.possible
                onClicked: page.acted(page.buildSteps())
            }
            MapButton { objectName: "bank.build"; x: page.bankX; width: page.bankWidth; height: 120; sign: "gold"; text: "Bank"; onClicked: page.openBank(true) }
            MapButton { objectName: "end"; x: 1244; width: 336; height: 120; kind: page.worthBuilding && page.urged !== "ende" ? "neben" : "haupt"; sign: "weiter"; text: "Zug beenden"; onClicked: page.acted({ type: "ende" }) }
        }

        BankPanel {
            anchors { fill: parent; topMargin: 60 }
            visible: page.panel === "bank"
            goods: page.me.goods
            rates: Engine.bankRates(page.match)
            limit: Engine.storeLimitOf(page.match, page.match.current)
            closeX: page.bankX
            closeWidth: page.bankWidth
            onTraded: (give, take) => page.acted({ type: "tauschen", give: give, take: take })
            onClosed: page.openBank(false)
            canUndo: page.canUntrade
            onUndoRequested: page.undoRequested()
        }
        InfoPanel {
            anchors { fill: parent; topMargin: 60 }
            visible: page.panel === "karte"
            card: page.card
            coats: page.coats
            onShown: cells => page.marks = cells
            onClosed: page.leaveCard()
        }
        EventPanel {
            anchors { fill: parent; topMargin: 60 }
            visible: page.panel === "ereignis"
            match: page.match
            onClosed: page.openEvents(false)
        }
        RivalPanel {
            anchors.fill: parent
            visible: page.panel === "gegner"
            match: page.match
            waiting: page.waiting
            onProceed: page.proceed()
        }
        Loader {
            anchors { fill: parent; topMargin: 60 }
            active: page.panel === "rueckblick"
            sourceComponent: RecapPanel {
                match: page.match
                seat: page.reader
                onClosed: { page.leaveAdvice(); page.recapRead = true; Input.hold(500) }
            }
        }
    }

    // --- Result panel ---

    readonly property string urged: topic === "rat" ? advice.step : ""      // step the advice recommends
    // what it is about
    readonly property string topic: overview ? "besitz" : tip !== "" && advice ? "rat" : option || draft ? "wahl" : slot >= 0 ? "felder" : lesson ? "hinweis" : match.phase === "bauen" ? "zug" : "rueckblick"
    function story() {
        const lines = []
        switch (topic) {
        case "besitz": return "Grosse Wappen sind Gebäude, Linien sind Handelsrouten. Schilder mit Bäumen gehören zu einem Wald, mit Bergen zu einem Gebirge. Die Zahl zählt die Plättchen, das kleine Wappen zeigt, wer vorne liegt. Dunkles Schild und dicker Rand: abgeschlossen."
        case "rat": return tip
        case "felder": return "Gelb mit Raute: passt in dieser Drehung. Gestrichelt: passt nach dem Drehen."
        case "wahl":
            if (option) lines.push(Buildings.kindOf(building).text)
            if (option && !possible) lines.push("Dafür fehlen dir Rohstoffe.")
            else if (option && !option.affordable) lines.push(Texts.tradeText(Engine.tradePlan(match, option.cost)))
            return Texts.fitLines(lines.concat(preview ? preview.lines : []), 84, 5, line => I18n.tr(line)).join("\n") || "Keine Punkte, aber Platz für mehr."
        case "zug": return preview && Texts.fitLines(preview.lines, 84, 5, line => I18n.tr(line)).join("\n") || "Dieser Zug brachte bisher keine Punkte."
        case "hinweis": lines.push(lesson.text); break
        default:
            // what happened last, own fulfilled contracts first
            lines.push(Texts.doneBefore(match).concat(Engine.roundsLeft(match) === 1 ? Texts.closingText(match) : []).join(" "))
        }
        const recaps = match.phase === "legen" ? Texts.recapsBefore(match) : []
        for (const recap of recaps) lines.push(recaps.length > 1 || lines[0] !== "" ? [recap.brief, recap.short] : [recap.text, recap.brief])
        return Texts.fitLines(lines.filter(line => line !== ""), 104, 5, line => I18n.tr(line)).join("\n") || "Lege Plättchen an, baue darauf und verbinde deine Orte."
    }
}
