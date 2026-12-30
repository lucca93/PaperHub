import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/style.mjs" as Style
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs" as Parts
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs" as Fleet
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/foes.mjs" as Foes
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/perks.mjs" as Perks
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs" as Shells
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs" as Vehicles

// Building blocks of the campaign pages: input, states, room for the longest texts from the rules.
Item {
    id: stage
    width: 2160; height: 1620

    Component { id: spies; SignalSpy {} }
    Component { id: bars; TopBar {} }
    Component { id: registers; Tabs { objectName: "tabs"; width: 2080 } }
    Component { id: cards; ItemCard { picture: dot } }
    Component { id: dot; Rectangle { color: "#6B7A3A" } }
    Component { id: pagers; Pager { objectName: "pager" } }
    Component { id: stats; StatRow {} }
    Component { id: deltas; DeltaRow { width: 620 } }
    Component { id: budgets; BudgetRow { width: 620 } }
    Component { id: plates; Plate { Rectangle { objectName: "child"; anchors.fill: parent } } }
    Component { id: signs; Sign { width: 48; height: 48 } }
    Component { id: badges; Badge {} }
    Component { id: moneys; Money {} }
    Component { id: ranks; RankPlate {} }
    Component { id: pipses; Pips {} }
    Component { id: notices; Notice { width: 700 } }
    Component { id: below; MouseArea { anchors.fill: parent } }
    Component { id: sheets; ConfirmSheet { title: "Kaufen"; text: "Das Teil kommt ins Lager."; DeltaRow { objectName: "inside"; width: parent.width; label: "Schaden"; from: "100 %"; to: "110 %"; better: 1 } } }

    TestCase {
        name: "EisenwallBaukasten"
        when: windowShown

        function init() { failOnWarning(/.*/) }
        function cleanupTestCase() { gc(); wait(300) }
        function make(kind, values) {
            const item = createTemporaryObject(kind, stage, values || {})
            verify(item)
            return item
        }
        function spy(target, name) { return createTemporaryObject(spies, stage, { target: target, signalName: name }) }
        function press(item, name) {
            const key = name ? findChild(item, name) : item
            verify(key, name)
            mouseClick(findChild(key, "tap"))
        }
        function each(item, visit) {
            if (!item.visible || item.opacity === 0) return
            visit(item)
            for (const child of item.children) each(child, visit)
        }
        // Every visible text is large enough, not truncated and lies within the block. Every tap area is large enough.
        function look(root, where) {
            waitForRendering(root, 300)
            each(root, item => {
                if (item.containsPress !== undefined) verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.width + " × " + item.height)
                if (item.contentWidth === undefined || !item.text) return
                const quote = where + ": «" + item.text + "» "
                verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                verify(!item.truncated, quote + "ist gekürzt")
                verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                const box = root.mapFromItem(item, 0, 0, item.width, item.height)
                verify(box.x >= -1 && box.x + box.width <= root.width + 1, quote + "ragt seitlich hinaus")
                const mid = box.y + box.height / 2, half = item.contentHeight * 0.4
                verify(mid - half >= -1 && mid + half <= root.height + 1, quote + "ragt oben oder unten hinaus")
                verify(!/[ß!]/.test(item.text), quote + "enthält ein verbotenes Zeichen")
            })
        }
        function grey(item, x, y) {
            const c = grabImage(item).pixel(x, y)
            return 255 * (0.299 * c.r + 0.587 * c.g + 0.114 * c.b)
        }

        // --- Helpers ---

        function test_helpers() {
            compare(Style.money(0), "0")
            compare(Style.money(124850), "124\u00A0850")
            compare(Style.money(1234567, true), "+1\u00A0234\u00A0567")
            compare(Style.money(-340), "\u2212340")
            compare(Style.ownedText(0, 0), "")
            compare(Style.ownedText(3, 1), "Eingebaut, 3 frei")
            compare(Style.pageCount(0, 8), 1)
            compare(Style.pageCount(17, 8), 3)
            compare(Style.validPage(7, 17, 8), 2)
            compare(Style.pageOf([1, 2, 3, 4, 5], 1, 2).join(), "3,4")
            compare(Style.pageOf([1, 2, 3], 9, 2).join(), "3")
            compare(Style.pageOf([], 0, 2).length, 0)
        }
        function test_deltaRows() {
            const keiler = Vehicles.vehicleById("keiler"), kit = Fleet.startLoadout(keiler)
            const before = Fleet.statsOf(keiler, kit, [], {})
            let seen = 0
            for (const slot of ["kanone", "panzerung", "motor", "ziel"]) for (const part of Parts.partsFor(slot)) {
                const after = Fleet.statsOf(keiler, Fleet.swap(kit, slot, part.id), [], {})
                const changes = Fleet.compare(before, after)
                const rows = Style.deltaRows(changes, Fleet.describe(before), Fleet.describe(after), false)
                compare(rows.length, changes.filter(row => row.changed).length)
                compare(Style.deltaRows(changes, Fleet.describe(before), Fleet.describe(after), true).length, changes.length)
                for (const row of rows) {
                    // The bar shows the same direction as the sign
                    if (row.shareTo >= 0 && row.shareFrom !== row.shareTo) compare(Math.sign(row.shareTo - row.shareFrom), row.better, row.label)
                    const item = make(deltas, { label: row.label, from: row.from, to: row.to, text: row.text, better: row.better, shareFrom: row.shareFrom, shareTo: row.shareTo })
                    look(item, part.name)
                    item.destroy()
                    seen++
                }
            }
            verify(seen > 40)
        }

        // --- Header bar ---

        function test_topBar() {
            const areas = [{ id: "garage", text: "Garage", sign: "garage" }, { id: "haendler", text: "Händler", sign: "shop" },
                { id: "fertigkeiten", text: "Fertigkeiten", sign: "tree", count: 12 }, { id: "akte", text: "Akte", sign: "file" }]
            const bar = make(bars, { title: "Einsatzbesprechung", note: "Hinterhalt am Hohlweg", areas: areas, current: "akte", money: 9999999, rank: Perks.rankProgress(8000) })
            for (const entry of Perks.RANKS) { bar.rank = Perks.rankProgress(entry.xp); look(bar, entry.name) }
            const go = spy(bar, "go"), back = spy(bar, "back"), pause = spy(bar, "pauseRequested")
            press(bar, "top.back"); press(bar, "top.pause")
            press(bar, "top.area.garage")
            press(bar, "top.area.akte")         // already open
            compare(back.count, 1); compare(pause.count, 1); compare(go.count, 1)
            compare(go.signalArguments[0][0], "garage")
            bar.canBack = false; bar.areas = []; bar.money = -1; bar.rank = null; bar.note = ""
            look(bar, "leer")
            verify(!findChild(bar, "top.back").visible)
            verify(!findChild(bar, "top.money").visible)
        }

        // --- Tabs and paging ---

        function test_tabs() {
            const tabs = make(registers, { value: "a", options: [{ value: "a", text: "Panzer" }, { value: "b", text: "Spezialausrüstung", sign: "wrench", count: 3 },
                { value: "c", text: "Verteidigung" }, { value: "d", text: "Bauteile" }, { value: "e", text: "Munition", lock: true }, { value: "f", text: "Reparatur" }] })
            look(tabs, "Register")
            const picked = spy(tabs, "picked")
            press(tabs, "tabs.a"); press(tabs, "tabs.e")
            compare(picked.count, 0)
            press(tabs, "tabs.b")
            compare(picked.count, 1)
            compare(picked.signalArguments[0][0], "b")
            compare(tabs.value, "a")            // the page decides
            const chosen = grey(tabs, 30, 60), normal = grey(tabs, tabs.cell * 2 + 30, 60), locked = grey(tabs, tabs.cell * 4 + 30, 60)
            verify(chosen - normal > 80, "gewählt und gewöhnlich gleichen sich: " + chosen + ", " + normal)
            verify(chosen - locked > 15, "gewählt und gesperrt gleichen sich: " + chosen + ", " + locked)
        }
        function test_pager() {
            const pager = make(pagers, { page: 0, pages: 3, note: "42 Teile" })
            look(pager, "Blättern")
            const turned = spy(pager, "turned")
            press(pager, "pager.back")
            compare(turned.count, 0)
            press(pager, "pager.next")
            compare(turned.signalArguments[0][0], 1)
            const place = findChild(pager, "pager.next").x
            pager.page = 2
            press(pager, "pager.next")
            compare(turned.count, 1)
            compare(findChild(pager, "pager.next").x, place)
            press(pager, "pager.back")
            compare(turned.signalArguments[1][0], 1)
            pager.pages = 1
            verify(!pager.visible)
        }

        // --- Cards ---

        function test_cardStates() {
            const card = make(cards, { title: "Feldkanone", note: "Kanone", price: 350, grade: 1 })
            const clicked = spy(card, "clicked")
            look(card, "frei")
            const plain = grey(card, 300, 60), body = grey(card, 350, 200)
            mousePress(card, 250, 200)
            const edge = grey(card, 9, 200)
            mouseRelease(card, 250, 200)
            compare(clicked.count, 1)
            verify(grey(card, 9, 200) - edge > 80, "gedrückt ist nicht erkennbar")
            card.chosen = true
            verify(grey(card, 300, 60) - plain > 80, "gewählt ist nicht erkennbar")
            card.chosen = false
            card.lock = "Ab Rang 12."
            look(card, "gesperrt")
            verify(body - grey(card, 350, 200) > 15, "gesperrt ist nicht erkennbar")
            press(card)
            compare(clicked.count, 2)           // still shows details
        }
        function test_cardsHoldAllContent() {
            const card = make(cards)
            const names = {}
            for (const slot of Parts.SLOTS) names[slot.id] = slot.name
            for (const part of Parts.COMPONENTS) {
                card.title = part.name; card.note = names[part.slot]; card.grade = part.grade; card.rarity = part.rarity
                card.price = part.price; card.full = part.price + 1000; card.traits = Fleet.partTraits(part); card.owned = Style.ownedText(3, 2)
                look(card, part.name)
                const cost = findChild(card, "cost"), owned = findChild(card, "owned")
                verify(cost.x + cost.width < owned.x, part.name + ": Preis und Besitz stossen zusammen")
            }
            card.grade = 0; card.full = 0
            for (const shell of Shells.SHELLS) {
                card.title = shell.name; card.note = "Geschoss"; card.rarity = shell.rarity; card.price = shell.price
                card.traits = Fleet.shellTraits(shell); card.owned = "120 im Lager"
                look(card, shell.name)
            }
            card.layout = "hoch"; card.owned = "Aktiv"
            for (const vehicle of Vehicles.VEHICLES) {
                const stats = Fleet.statsOf(vehicle, Fleet.startLoadout(vehicle), [], {})
                card.title = vehicle.name; card.note = Vehicles.classById(vehicle.klass).name; card.price = vehicle.price
                card.traits = Fleet.describe(stats).slice(0, 3)
                look(card, vehicle.name)
            }
            card.price = -1; card.owned = ""; card.traits = []; card.enemy = true; card.threat = 5
            for (const foe of Foes.FOES) { card.title = foe.name; card.note = foe.title; look(card, foe.name) }
            card.title = "WWWWWWWWWWWWWW"; card.chosen = true; card.threat = 0; card.grade = 4
            look(card, "breiter Name")
            card.lock = "Zuerst brauchst du «Ruhige Hand» oder «Langer Atem»."
            look(card, "langer Sperrgrund")
        }

        // --- Stats ---

        function test_statsAndBudgets() {
            for (const vehicle of Vehicles.VEHICLES) {
                const stats1 = Fleet.statsOf(vehicle, Fleet.startLoadout(vehicle), [], {})
                for (const entry of Fleet.describe(stats1)) {
                    const row = make(stats, { label: entry.label, value: entry.text, share: entry.share })
                    look(row, vehicle.name)
                    row.destroy()
                }
                for (const entry of Fleet.budgetsOf(stats1)) {
                    const row = make(budgets, { label: entry.label, value: entry.text, note: entry.note, share: entry.share, ok: entry.ok })
                    look(row, vehicle.name)
                    row.destroy()
                }
            }
            const over = make(budgets, { label: "Strom", value: "124 von 118", note: "Es fehlen 6, so nicht einbaubar", share: 1.05, ok: false })
            look(over, "Überlast")
        }
        function test_deltaHeights() {
            const row = make(deltas, { label: "Kaliber", from: "leicht, mittel, schwer", to: "leicht, mittel, schwer, Energie", better: 1 })
            look(row, "lange Angaben")
            verify(row.stacked)
            const high = row.height
            row.text = "neu Energie"
            look(row, "lange Angaben mit Satz")
            verify(!row.stacked && row.height < high)
            row.text = "Bringt den Panzer an eine freie, sichere Stelle der eigenen Seite, mindestens 120 Meter entfernt."; row.from = "keine"; row.to = "2 × für 1 AP"
            look(row, "Fähigkeit")
            row.changed = false; row.text = ""
            compare(row.height, 44)
        }
        function test_smallPieces() {
            for (const entry of Perks.RANKS) { const plate = make(ranks, { rank: Perks.rankProgress(entry.xp) }); look(plate, entry.name); plate.destroy() }
            for (const tone of ["stahl", "oliv", "rost", "gelb", "hell"]) { const badge = make(badges, { text: "Gewonnen", sign: "check", tone: tone }); look(badge, tone); badge.destroy() }
            const money = make(moneys, { amount: -340, signed: true })
            const wide = money.width
            money.amount = 340; money.full = 900
            tryVerify(() => money.width > wide + 40, 2000, "alter Preis fehlt")
            look(money, "Preis")
            const notice = make(notices, { text: "Zu wenig Strom: Die Teile brauchen 24, vorhanden sind 18. Nimm zuerst ein anderes Teil heraus." })
            verify(notice.height > 72)
            look(notice, "Meldung")
            notice.text = ""
            verify(!notice.visible)
        }
        function test_pipsShowCount() {
            for (const shape of ["stern", "gefahr", "stufe", "punkt"]) {
                const pips = make(pipses, { count: 2, total: 4, size: 48, shape: shape, onDark: false })
                const y = shape === "stufe" ? 42 : 30
                const row = () => { const shot = grabImage(pips); return [0, 1, 2, 3].map(at => shot.pixel(Math.round((at + 0.45) * pips.step), y).toString()) }
                tryVerify(() => { const c = row(); return c[0] === c[1] && c[2] === c[3] && c[1] !== c[2] }, 2000, shape)
                pips.destroy()
            }
        }
        function test_everySignIsDrawn() {
            const sign = make(signs, { tint: "black" })
            const empty = grabImage(make(signs, { name: "gibtesnicht" }))
            for (const name of Object.keys(sign.more).concat(sign.names)) {
                sign.name = name
                waitForRendering(sign, 300)
                const shot = grabImage(sign)
                let dark = 0
                for (let x = 1; x < 48; x += 2) for (let y = 1; y < 48; y += 2) if (shot.red(x, y) < 90 && shot.alpha(x, y) > 128) dark++
                verify(dark > 15, name + " ist leer")
            }
        }
        function test_plate() {
            const plate = make(plates, { width: 700, height: 400, code: "17", note: "3 Gegner", head: "rost" })
            for (const mission of Missions.MISSIONS) { plate.title = mission.name; look(plate, mission.id) }
            const child = findChild(plate, "child")
            compare(child.width, 700 - 56)
            compare(child.height, 400 - plate.chrome)
            plate.title = ""
            verify(child.height > 400 - 120)
        }

        // --- Confirming ---

        function test_confirm() {
            const under = spy(make(below), "clicked")
            Input.holds = []
            const sheet = make(sheets, { cost: 600, money: 1000 })
            verify(Input.holds.length > 0, "Doppeltipp ist nicht gesperrt")
            look(findChild(sheet, "confirm.plate"), "Bestätigen")
            verify(findChild(sheet, "inside").width > 800)
            const yes = spy(sheet, "confirmed"), no = spy(sheet, "canceled")
            mouseClick(sheet, 2100, 1500); mouseClick(sheet, 300, 700)
            compare(under.count + yes.count + no.count, 0)
            press(sheet, "confirm.yes"); press(sheet, "confirm.no")
            compare(yes.count, 1); compare(no.count, 1)
            compare(findChild(sheet, "confirm.rest").amount, 400)
            sheet.money = 200
            compare(findChild(sheet, "confirm.rest").amount, 400)
            press(sheet, "confirm.yes")
            compare(yes.count, 1)               // not enough money
            sheet.cost = -500
            compare(findChild(sheet, "confirm.rest").amount, 700)
            const plate = findChild(sheet, "confirm.plate")
            verify(plate.x + plate.width <= 1080)
            sheet.side = "rechts"
            verify(plate.x >= 1080)
        }
    }
}
