import QtQuick
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../parts"
import "../../parts/campaign"
import "../../parts/campaign/style.mjs" as Style
import "../../parts/campaign/einsatz.mjs" as Einsatz
import "../../parts/campaign/shoplist.mjs" as Shop
import "../../rules/campaign/perks.mjs" as Perks
import "../../rules/campaign/profile.mjs" as Profiles

// Trader: the cards of an area on the left, the selected goods with comparison and till on the right.
// The page changes nothing itself, it reports act() and then reads the new profile.
Item {
    id: page
    property var profile: null
    property var given: ({})            // { area, slot, id, uid, fit }, uid = tank for the comparison, otherwise the active one, fit = only what fits
    property string message
    property string alarm               // save error, stays as long as it applies
    property string mood: "info"
    property var gained: null
    property bool locked: false
    property var keyboard: null
    property var dialog: null
    signal act(var action)
    signal go(string page, var given)
    signal back()
    signal pauseRequested()

    // --- Selection, persists through every action ---
    // One object, so that a switch happens in one go and an area nobody sees is never calculated.
    // Empty until arrive() knows where to go. picked = key of the selected card, uid = tank for the comparison
    property var seat: null             // { area, filter, leaf, picked, uid }
    readonly property string area: seat === null ? "angebote" : seat.area
    readonly property var filter: seat === null ? fresh("") : seat.filter
    readonly property int leaf: seat === null ? 0 : seat.leaf
    readonly property string scene: seat === null ? "angebote,0" : [seat.area, seat.leaf].join()
    readonly property string picked: seat === null ? "" : seat.picked
    property int place: -1              // compared slot for protection and modules, -1 = the next free one
    property int count: 1
    property real target: 1
    property string ask                 // "kaufen" or "verkaufen" while the confirmation is open
    property string told: message       // message shown, disappears with the next selection
    property string tone: mood

    readonly property int per: area === "panzer" || area === "reparatur" ? 6 : 9
    // Every stage depends only on the previous one and passes on what the next needs. If the list also depended on seat,
    // a tap on a tab would calculate everything several times. What does not change comes from memory.
    readonly property var memory: ({ stock: null, shelf: null })    // is only written and reports nothing
    readonly property var stock: stockOf(profile, seat)             // { seat, profile, area, own, wares, offers }
    readonly property var shelf: shelfOf(stock)                     // { stock, list }, filtered and sorted
    readonly property var sheet: sheetOf(shelf)                     // { stock, list, cards }, one page
    readonly property var pick: pickOf(sheet)                       // { profile, own, ware }
    readonly property var list: shelf.list
    readonly property var cards: sheet.cards
    readonly property var current: pick.ware
    readonly property var info: infoOf(pick, place)
    readonly property var sale: saleOf(pick, count)
    readonly property var patient: pick.ware !== null && pick.ware.kind === "repair" ? Profiles.vehicleOf(pick.profile, pick.ware.uid) : null
    readonly property var steps: patient === null ? [] : Shop.repairSteps(patient)
    readonly property real aim: patient !== null && target > patient.hp ? target : 1
    readonly property int price: pick.ware === null ? 0 : Shop.payOf(pick.profile, pick.ware, count, aim)
    readonly property int most: pick.ware !== null && pick.ware.kind === "shell" ? Shop.mostOf(pick.profile, pick.ware) : 1

    function fresh(group) { return { group: group, fit: false, cheap: false, mine: false, rare: false, sort: seat === null ? "preis" : seat.filter.sort } }
    function stockOf(profile, seat) {
        if (profile === null || seat === null) return null
        const own = Profiles.vehicleOf(profile, seat.uid || profile.active) || Profiles.vehicleOf(profile, profile.active)
        const old = memory.stock, deals = seat.area === "angebote"
        if (old === null || old.profile !== profile || old.area !== seat.area || old.own !== own)
            memory.stock = { profile: profile, area: seat.area, own: own, wares: deals ? [] : Shop.waresOf(profile, own, seat.area), offers: deals ? Shop.offerWares(profile, own) : null }
        return Object.assign({ seat: seat }, memory.stock)
    }
    function shelfOf(stock) {
        if (stock === null) return { stock: null, list: [] }
        const old = memory.shelf, filter = stock.seat.filter
        if (old === null || old.wares !== stock.wares || old.filter !== filter)
            memory.shelf = { wares: stock.wares, filter: filter, list: stock.offers !== null ? stock.offers.offers.concat(stock.offers.next)
                : stock.area === "reparatur" ? stock.wares : Shop.chosenWares(stock.profile, stock.own, stock.wares, filter) }
        return { stock: stock, list: memory.shelf.list }
    }
    function sheetOf(shelf) {
        const stock = shelf.stock, leaf = stock === null ? 0 : stock.seat.leaf
        let cards = []
        if (stock !== null && stock.offers !== null) {
            // Two rows of three: the offers at the top, below what is new or coming soon
            cards = stock.offers.offers.slice()
            while (cards.length < 3) cards.push(null)
            cards = cards.concat(stock.offers.next)
        } else if (stock !== null) cards = Style.pageOf(shelf.list, leaf, stock.area === "panzer" || stock.area === "reparatur" ? 6 : 9)
        return { stock: stock, list: shelf.list, cards: cards }
    }
    function pickOf(sheet) {
        const stock = sheet.stock
        if (stock === null) return { profile: null, own: null, ware: null }
        // What the filter hides after the purchase stays selected too. Otherwise different goods would suddenly be under the finger.
        const picked = stock.seat.picked
        const ware = picked === "" ? Shop.firstPick(stock.profile, stock.own, sheet.cards) : sheet.list.concat(stock.wares).filter(entry => entry.key === picked)[0]
        return { profile: stock.profile, own: stock.own, ware: ware || null }
    }

    function infoOf(pick, place) { return pick.ware === null ? null : Shop.detailsOf(pick.profile, pick.own, pick.ware, place) }
    function saleOf(pick, count) { return pick.ware === null ? null : Shop.saleOf(pick.profile, pick.ware, count) }
    /** New spot on the shelf. Quantity, comparison slot and message belonged to the old goods. */
    function sit(changes) {
        place = -1
        count = 1
        target = 1
        told = ""
        seat = Object.assign({}, seat, { picked: "" }, changes)
    }
    function choose(key) { sit({ picked: key }) }
    function open(next, group) { sit({ area: next, filter: fresh(group || ""), leaf: 0 }) }
    function narrow(change) { sit({ filter: Object.assign({}, filter, change), leaf: 0 }) }
    function turn(next) { sit({ leaf: next }) }
    // Keeps the preselected goods, so that they do not change after the purchase.
    function pin() { if (picked === "" && current !== null) seat = Object.assign({}, seat, { picked: current.key }) }
    function perform(action) {
        ask = ""
        act(action)
        // The same answer twice in a row triggers no change of message.
        told = message + (gained && gained.news ? gained.news.map(news => " " + news.text).join("") : "")
        tone = mood
        count = Math.min(count, most)
        Input.hold(500)
    }
    function trade(what) {
        pin()
        if (what === "verkaufen") {
            if (current.kind === "vehicle" && sale.count > 1) {
                const type = current.id
                sit({ filter: Object.assign({}, filter, { mine: true, group: current.group }), leaf: 0, picked: "own:" + profile.vehicles.filter(own => own.type === type)[0].uid })
                told = "Du besitzt mehrere davon. Wähle links, welchen du verkaufen willst."
                tone = "info"
                Input.hold(500)
            } else if (sale.why !== "") {
                told = sale.why
                tone = "warnung"
            } else ask = what
        } else if (current.kind === "vehicle" || info.mounted || info.warn !== "" || Shop.needsConfirm(price, profile.money)) ask = what
        else buy()
    }
    function buy() {
        const ware = current
        perform(ware.kind === "repair" ? { type: "reparieren", uid: ware.uid, to: aim } : ware.offer >= 0 ? { type: "kaufen", offer: ware.offer }
            : { type: "kaufen", kind: ware.kind, id: ware.id, count: ware.kind === "shell" ? count : 1 })
    }
    function sell() {
        const ware = current
        if (sale.uid) perform({ type: "verkaufen", kind: "vehicle", uid: sale.uid })
        else perform({ type: "verkaufen", kind: ware.kind, id: ware.id, count: sale.count })
    }
    function forward() {
        const goal = info.forward
        if (goal.page !== "") go(goal.page, goal.given)
        else {
            sit({ area: "angebote", filter: fresh(""), leaf: 0, picked: goal.given.key })
            Input.hold(500)
        }
    }
    function arrive() {
        const wish = given || {}
        const slot = wish.slot || ""
        const start = slot !== "" ? Shop.areaOf(slot) : wish.area
        const known = Shop.AREAS.some(entry => entry.id === start)
        const next = known || seat === null ? { area: known ? start : "angebote", filter: fresh(known ? slot : ""), leaf: 0, picked: "" } : Object.assign({}, seat)
        next.uid = wish.uid || 0
        if (wish.fit) next.filter = Object.assign({}, next.filter, { fit: true })
        if (wish.id && profile !== null && !find(next, wish.id) && wish.fit) {      // What was asked for comes first
            next.filter = Object.assign({}, next.filter, { fit: false })
            find(next, wish.id)
        }
        sit(next)
        told = message
        tone = mood
    }

    /** Sets the sheet and selection of next to the goods with this ID. */
    function find(next, id) {
        const wares = shelfOf(stockOf(profile, next)).list
        const at = wares.findIndex(ware => ["part:" + id, "shell:" + id, "vehicle:" + id].includes(ware.key))
        if (at < 0) return false
        next.leaf = Math.floor(at / (next.area === "panzer" ? 6 : 9))
        next.picked = wares[at].key
        return true
    }

    width: 2160; height: 1620
    onMessageChanged: { told = message; tone = mood }
    onMoodChanged: tone = mood
    onGivenChanged: if (ready) arrive()
    property bool ready: false
    Component.onCompleted: { arrive(); ready = true }

    Item {
        anchors.fill: parent
        Ground {}
        TopBar {
            title: "Händler"
            areas: page.profile === null ? [] : Einsatz.areasOf(page.profile)
            current: "haendler"
            money: page.profile === null ? -1 : page.profile.money
            rank: page.profile === null ? null : Perks.rankProgress(page.profile.xp)
            onBack: page.back()
            onPauseRequested: page.pauseRequested()
            onGo: id => page.go(id, {})
        }
        Tabs {
            objectName: "area"
            x: 40; y: 172; width: 2080
            readonly property var fresh: page.profile === null ? ({}) : Shop.freshCounts(page.profile)
            readonly property int hurt: page.profile === null ? 0 : page.profile.vehicles.filter(own => own.hp < 1).length
            value: page.area
            options: Shop.AREAS.map(area => {
                const count = area.id === "reparatur" ? hurt : fresh[area.id] || 0
                // Next to picture and number there is no room for the long word.
                return { value: area.id, text: area.id === "spezial" ? "Spezial" : area.name, count: count, picture: Qt.resolvedUrl("../../art/campaign/" + area.picture + ".svg") }
            })
            onPicked: value => { page.open(value); Input.hold(300) }
        }
        Rectangle { x: 40; y: 288; width: 2080; height: 1316; color: Style.C.sandLight; border.color: Style.C.ink; border.width: 4 }

        // --- Head of the list: filter or market stall ---
        FilterBar {
            objectName: "filter"
            x: 60; y: 304
            visible: page.area !== "angebote" && page.area !== "reparatur"
            groups: Shop.groupsOf(page.area)
            group: page.filter.group
            switches: (page.area === "panzer" ? [] : [{ id: "fit", text: page.area === "munition" ? "Passt in\ndas Rohr" : "Passt in\nden Panzer", on: page.filter.fit }]).concat([
                { id: "cheap", text: "Bezahlbar", on: page.filter.cheap }, { id: "mine", text: "Im Besitz", on: page.filter.mine },
                { id: "rare", text: page.area === "panzer" ? "Sammlerstücke" : "Selten", on: page.filter.rare }])
            sortText: Shop.SORTS.filter(entry => entry.id === page.filter.sort)[0].name
            onGrouped: value => page.narrow({ group: value })
            onSwitched: id => { const change = {}; change[id] = !page.filter[id]; page.narrow(change) }
            onSortTapped: {
                const at = Shop.SORTS.findIndex(entry => entry.id === page.filter.sort)
                page.narrow({ sort: Shop.SORTS[(at + 1) % Shop.SORTS.length].id })
            }
        }
        Loader {
            active: page.area === "angebote" && page.stock !== null
            x: 60; y: 304; width: 1380
            sourceComponent: Item {
                readonly property var offers: page.stock === null || page.stock.offers === null ? null : page.stock.offers
                Image {
                    width: 1380; height: 372
                    sourceClipRect: Qt.rect(780, 24, 1380, 372)
                    source: Qt.resolvedUrl("../../art/campaign/scene-haendler.png")
                    Rectangle { anchors.fill: parent; color: "transparent"; border.color: Style.C.ink; border.width: 4 }
                }
                component Head: Item {
                    id: header
                    property string text
                    property string note
                    width: 1380; height: 64
                    Title { width: 700; height: parent.height; size: 38; color: Style.C.ink; text: I18n.tr(header.text) }
                    Label { x: parent.width - width; height: parent.height; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); text: I18n.tr(header.note) }
                }
                Head { objectName: "offers.head"; y: 380; text: "Sonderangebote"; note: parent.offers === null ? "" : parent.offers.until }
                Head { objectName: "next.head"; y: 756; text: parent.offers === null ? "" : parent.offers.title; note: parent.offers === null ? "" : parent.offers.note }
                Rectangle {
                    visible: page.cards.length > 2 && page.cards[2] === null
                    x: 930; y: 444; width: 449; height: 304; radius: 12
                    color: "transparent"
                    border.color: Style.C.line
                    border.width: 4
                    Sign { anchors.horizontalCenter: parent.horizontalCenter; y: 48; width: 64; height: 64; name: "diamond"; tint: Style.C.steel }
                    Label { x: 30; y: 130; width: parent.width - 60; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap; font.pixelSize: 32; font.variableAxes: ({ wght: 550, wdth: 82 }); color: Style.C.muted; text: I18n.tr("Hier liegt bei jedem dritten Wechsel seltene Beute.") }
                }
            }
        }

        Item {
            visible: page.area === "reparatur" && page.list.length > 0
            x: 60; y: 312; width: 1380; height: 64
            Title { width: 700; height: parent.height; size: 38; color: Style.C.ink; text: I18n.tr("Beschädigte Panzer") }
            Label {
                objectName: "repair.sum"
                x: parent.width - width; height: parent.height
                font.pixelSize: 32
                font.variableAxes: ({ wght: 550, wdth: 82 })
                text: I18n.tr("Alle zusammen " + Style.money(page.list.reduce((sum, ware) => sum + ware.price, 0)) + " Kronen")
            }
        }

        // --- Cards ---
        Repeater {
            model: 9
            WareCard {
                required property int index
                readonly property int line: Math.floor(index / 3)
                objectName: "card." + index
                x: 60 + index % 3 * 465
                y: page.area === "angebote" ? 748 + line * 376 : page.area === "reparatur" ? 392 + line * 544 : 524 + line * (height + 16)
                width: 449; height: page.area === "reparatur" ? 528 : tall ? 464 : 304
                tall: page.per === 6
                ware: page.cards[index] || null
                chosen: ware !== null && page.current !== null && ware.key === page.current.key
                onClicked: page.choose(ware.key)
            }
        }
        Column {
            objectName: "empty"
            visible: page.cards.length === 0
            x: 250; y: page.area === "reparatur" ? 620 : 760; width: 1000
            spacing: 30
            Image { anchors.horizontalCenter: parent.horizontalCenter; width: 160; height: 160; sourceSize: Qt.size(160, 160); source: Qt.resolvedUrl("../../art/campaign/" + (page.area === "reparatur" ? "item-reparatur" : "item-kiste") + ".svg") }
            Label { width: parent.width; horizontalAlignment: Text.AlignHCenter; font.pixelSize: 38; font.variableAxes: ({ wght: 650, wdth: 85 }); text: I18n.tr(page.area === "reparatur" ? "Alle deine Panzer sind heil." : "Mit diesen Filtern bleibt nichts übrig.") }
            Key { objectName: "empty.reset"; visible: page.area !== "reparatur"; anchors.horizontalCenter: parent.horizontalCenter; onDark: false; text: "Alle Filter lösen"; onClicked: { page.narrow(page.fresh("")); Input.hold(500) } }
        }

        // --- Foot of the list ---
        Notice {
            objectName: "notice"
            readonly property string hint: page.locked ? "Ein Gefecht läuft. Bis zum Ende kannst du dich nur umsehen." : ""
            readonly property string about: Shop.AREAS.filter(area => area.id === page.area)[0].note
            x: 60; y: 1484 + (104 - height) / 2; width: page.area === "angebote" || !leaves.visible ? 1380 : 760
            text: page.told || page.alarm || hint || about
            kind: page.told === "" ? (page.alarm !== "" ? "warnung" : "hinweis") : page.tone === "gut" ? "gut" : page.tone === "warnung" ? "warnung" : "hinweis"
        }
        Pager {
            id: leaves
            objectName: "leaf"
            x: 840; y: 1484; width: 600
            page: Style.validPage(page.leaf, page.list.length, page.per)
            pages: page.area === "angebote" ? 1 : Style.pageCount(page.list.length, page.per)
            note: page.list.length + (page.area === "panzer" || page.area === "reparatur" ? " Panzer" : " Waren")
            onTurned: next => page.turn(next)
        }

        ShopDetail {
            objectName: "detail"
            x: 1460; y: 304
            ware: page.current; info: page.info; sale: page.sale
            emptyTitle: Shop.AREAS.filter(area => area.id === page.area)[0].name
            emptyText: page.area === "reparatur" && page.list.length === 0 ? "Hier stehen Panzer, die im Gefecht Schaden genommen haben." : "Wähle links eine Karte. Hier stehen dann Werte und Preis."
            money: page.profile === null ? 0 : page.profile.money
            price: page.price; count: page.count; most: page.most
            steps: page.steps; target: page.aim; health: page.patient === null ? 1 : page.patient.hp
            locked: page.locked
            onBought: page.trade("kaufen")
            onSold: page.trade("verkaufen")
            onForwarded: page.forward()
            onCounted: next => page.count = next
            onAimed: to => page.target = to
            onPlaceTapped: page.place = (page.info.place + 1) % page.info.places
        }

        Loader {
            active: page.ask !== ""
            anchors.fill: parent
            z: 500
            sourceComponent: ConfirmSheet {
                readonly property bool selling: page.ask === "verkaufen"
                readonly property string verb: selling ? "Verkaufen" : page.current !== null && page.current.kind === "repair" ? "Reparieren" : "Kaufen"
                readonly property int pieces: page.current === null ? 1 : selling ? page.sale.count : page.current.kind === "shell" && page.current.offer < 0 ? page.count : page.current.count
                readonly property string what: page.current === null ? "" : selling && page.sale.name ? page.sale.name : page.current.name
                title: (pieces > 1 ? pieces + " × " : "") + what + " " + verb.toLowerCase()
                text: page.current === null ? "" : page.words(selling)
                confirmText: verb
                danger: selling
                cost: page.current === null ? 0 : selling ? 0 - page.sale.sum : page.price
                money: page.profile.money
                onConfirmed: if (selling) page.sell(); else page.buy()
                onCanceled: { page.ask = ""; Input.hold(500) }
            }
        }
    }

    // consequence of the trade in one sentence
    function words(selling) {
        const tank = current.art === "tank"
        if (current.kind === "repair") return "Danach steht er bei " + Math.round(aim * 100) + " Prozent."
        if (selling) return tank ? "Der Panzer verlässt deine Garage. Teile, die du dazu gebaut hast, kommen ins Lager."
            : "Zurückkaufen kostet " + Style.money(current.price * sale.count) + " Kronen" + (current.lock !== "" ? ", sobald der Händler das wieder führt." : ".")
        if (info.mounted) return "Dieses Teil ist in deinem Panzer schon eingebaut. Das neue kommt ins Lager."
        if (tank) return "Er kommt mit Grundausstattung und steht sofort in deiner Garage. Aktiv bleibt " + Profiles.vehicleOf(profile, profile.active).name + "."
        return info.warn !== "" ? info.warn + (current.kind === "shell" ? " Die Geschosse bleiben im Lager, bis sie passen." : " Das Teil bleibt im Lager, bis es passt.") : current.kind === "shell" ? "Die Geschosse kommen ins Lager. An Bord nimmst du sie vor dem Gefecht." : "Das Teil kommt ins Lager. In der Werkstatt setzt du es ein."
    }
}
