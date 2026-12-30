import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/screens/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/shoplist.mjs" as List
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/style.mjs" as Style
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Profiles
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs" as Vehicles
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs" as Fleet
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/shop.mjs" as Rules
import "data/eisenwall-abstand.mjs" as Gaps

// Trader page with real profiles: every action runs through act(), as in the app.
Item {
    id: stage
    width: 2160; height: 1620

    Component { id: spies; SignalSpy {} }
    Component {
        id: shops
        ShopScreen {
            property int acts: 0
            onAct: action => {
                const done = Profiles.act(profile, action)
                acts++
                gained = done.gained
                message = done.message
                mood = done.ok ? "gut" : "warnung"
                profile = done.profile
            }
        }
    }

    TestCase {
        id: suite
        name: "EisenwallHaendler"
        when: windowShown
        property var stock: ({})        // played profiles, created once

        function init() { failOnWarning(/.*/); Input.holds = [] }
        function cleanupTestCase() { gc(); wait(300) }

        // --- Profiles ---

        function run(profile, action) {
            const done = Profiles.act(profile, action)
            verify(done.ok, JSON.stringify(action) + ": " + done.message)
            return done.profile
        }
        function newcomer() { return Profiles.createProfile({ name: "Lena", emblem: "wolf", tank: "keiler", difficulty: "soldat" }, 77) }
        // wins open missions one after the other
        function veteran(name, count) {
            let profile = Profiles.createProfile({ name: name, emblem: "wolf", tank: "keiler", difficulty: "soldat" }, 4711)
            for (let n = 0; n < count; n++) {
                const next = Missions.MISSIONS.filter(entry => !entry.repeat && entry.stages === null && Missions.stateOf(profile, entry.id) === "offen")[0]
                if (!next) break
                const built = Missions.buildSetup(profile, next.id, null), own = built.setup.units[0]
                profile = run(profile, { type: "abrechnen", setup: built.setup, won: true, tally: { turns: 6, rounds: 6, shots: 6, hits: 4, damage: 200, taken: 20,
                    kills: built.setup.units.filter(unit => unit.side === 1).map(unit => unit.foe), shellsUsed: { standard: 6 }, weaponShots: 0, fuelUsed: 0, driven: 90, direct: 2,
                    best: 38, group: 1, falls: 0, abilities: 0, friendly: 0, hpLeft: Math.max(1, Math.round(own.hp * 0.8)), hpMax: own.stats.hp, baseHp: 0, baseMax: 0, fighters: 1, extras: [true, false, false] } })
            }
            return profile
        }
        function changed(profile, more) { return Object.assign(JSON.parse(JSON.stringify(profile)), more) }
        function sample(which) {
            if (stock[which]) return stock[which]
            let made = null
            if (which === "frisch") made = newcomer()
            else if (which === "mitte") {
                made = veteran("Jonas", 17)
                for (const action of [{ type: "kaufen", kind: "part", id: "langrohr", count: 1 }, { type: "einbauen", uid: 1, slot: "kanone", id: "langrohr" },
                    { type: "kaufen", kind: "part", id: "periskop", count: 1 }, { type: "kaufen", kind: "shell", id: "spreng", count: 6 }]) made = run(made, action)
            } else {
                made = changed(veteran("WWWWWWWWWWWWWW", 52), { money: 200000 })
                for (const id of ["hirsch", "kranich", "findling", "molch", "luchs", "keiler"]) made = run(made, { type: "kaufen", kind: "vehicle", id: id, count: 1 })
                for (const id of ["jagdrohr", "werkstattkran", "funkpeiler", "schildprojektor", "schwermg", "grossmagazin"]) made = run(made, { type: "kaufen", kind: "part", id: id, count: 1 })
                const uid = made.vehicles.filter(own => own.type === "hirsch")[0].uid
                for (const action of [{ type: "waehlen", uid: uid }, { type: "einbauen", uid: uid, slot: "modul", id: "werkstattkran" }, { type: "einbauen", uid: uid, slot: "modul", id: "funkpeiler" }]) made = run(made, action)
                made = changed(made, { money: 9999999 })
                made.vehicles.forEach((own, n) => { own.name = "WWWWWWWWWWWWWW"; if (n % 2) own.hp = 0.42 + n * 0.07 })
                made.shells.spreng = 996
            }
            verify(Profiles.readProfile(JSON.parse(JSON.stringify(made))), which + " ist kein gültiges Profil")
            stock[which] = made
            return made
        }

        // --- Operating ---

        function make(profile, values) {
            const page = createTemporaryObject(shops, stage, Object.assign({ profile: profile }, values || {}))
            verify(page)
            waitForRendering(page, 1000)
            return page
        }
        function spy(target, name) { return createTemporaryObject(spies, stage, { target: target, signalName: name }) }
        function shown(item) {
            for (let at = item; at; at = at.parent) if (!at.visible) return false
            return true
        }
        function see(page, name) {
            const item = findChild(page, name)
            verify(item && shown(item), "nicht sichtbar: " + name)
            return item
        }
        function hidden(page, name) {
            const item = findChild(page, name)
            verify(!item || !shown(item), "sichtbar: " + name)
        }
        function tap(page, name) {
            waitForPolish(stage.Window.window)      // columns only arrange themselves before drawing
            const key = see(page, name)
            const area = findChild(key, "tap")
            verify(area && area.enabled && key.enabled, "gesperrt: " + name)
            mouseClick(area)
        }
        function barred(page, name) { return !see(page, name).enabled }
        function pick(page, key) {
            const at = page.list.findIndex(ware => ware.key === key)
            verify(at >= 0, "nicht im Angebot: " + key)
            while (Style.validPage(page.leaf, page.list.length, page.per) < Math.floor(at / page.per)) tap(page, "leaf.next")
            tap(page, "card." + (page.area === "angebote" ? page.cards.findIndex(ware => ware !== null && ware.key === key) : at % page.per))
            compare(page.current.key, key)
        }
        function lastHold() { return Input.holds.length > 0 ? Input.holds[Input.holds.length - 1] : 0 }
        function each(item, visit) {
            if (!item.visible || item.opacity === 0) return
            visit(item)
            for (const child of item.children) each(child, visit)
        }

        // texts large enough, not truncated, within the page and without overlap. Tap areas large enough.
        function look(root, where) {
            const boxes = []
            each(root, item => {
                if (item.containsPress !== undefined) verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.width + " × " + item.height)
                if (item.contentWidth === undefined || !item.text) return
                const quote = where + ": «" + item.text + "» "
                verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                verify(!item.truncated, quote + "ist gekürzt")
                verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                verify(!/[ß!]/.test(item.text), quote + "enthält ein verbotenes Zeichen")
                const box = root.mapFromItem(item, 0, 0, item.width, item.height), wide = item.contentWidth, high = item.contentHeight * 0.72
                const left = item.horizontalAlignment === Text.AlignRight ? box.x + box.width - wide : item.horizontalAlignment === Text.AlignHCenter ? box.x + (box.width - wide) / 2 : box.x
                const top = item.verticalAlignment === Text.AlignTop ? box.y + item.contentHeight * 0.14 : item.verticalAlignment === Text.AlignBottom ? box.y + box.height - high - item.contentHeight * 0.14 : box.y + (box.height - high) / 2
                verify(left >= -1 && left + wide <= root.width + 1 && top >= -1 && top + high <= root.height + 1, quote + "ragt hinaus")
                for (const other of boxes) verify(left + 1 >= other.right || other.left + 1 >= left + wide || top + 1 >= other.bottom || other.top + 1 >= top + high, quote + "liegt über «" + other.text + "»")
                boxes.push({ left: left, right: left + wide, top: top, bottom: top + high, text: item.text })
            })
            verify(boxes.length > 0)
            compare(Gaps.tightPairs(root, 12).join(" | "), "", where + ": Ziele zu nah beisammen")
        }
        // the details end above the button and above the edge of the plate
        function room(page, where) {
            const body = see(page, "detail.body"), forward = findChild(page, "detail.forward")
            let end = body.y
            for (const child of body.children) if (child.visible) end = Math.max(end, body.y + child.y + child.height)
            const limit = forward.visible ? forward.y - 4 : body.parent.height
            verify(end <= limit, where + ": Einzelheiten enden bei " + Math.round(end) + ", Platz bis " + limit)
        }

        // --- Content ---

        function test_everyPage_data() { return [{ tag: "frisch" }, { tag: "mitte" }, { tag: "spaet" }] }
        function test_everyPage(data) {
            const page = make(sample(data.tag))
            compare(page.area, "angebote")
            look(page, data.tag + " angebote")
            for (const area of List.AREAS) {
                if (area.id !== "angebote") tap(page, "area." + area.id)
                compare(page.area, area.id)
                const pages = area.id === "angebote" ? 1 : Style.pageCount(page.list.length, page.per)
                for (let n = 0; n < pages; n++) {
                    waitForPolish(stage.Window.window)
                    look(page, data.tag + " " + area.id + " " + n)
                    if (n < pages - 1) tap(page, "leaf.next")
                }
            }
        }
        // every item of goods in the game fits on the right page with its details
        function test_everyDetail_data() { return [{ tag: "frisch" }, { tag: "mitte" }, { tag: "spaet" }] }
        function test_everyDetail(data) {
            const page = make(sample(data.tag))
            let seen = 0
            const visit = () => {
                for (const ware of page.list) {
                    page.choose(ware.key)
                    for (let place = 0; place < Math.max(1, page.info.places); place++) {
                        if (place > 0) tap(page, "detail.place")
                        waitForPolish(stage.Window.window)
                        room(page, data.tag + " " + ware.name)
                        look(see(page, "detail"), data.tag + " " + ware.name)
                    }
                    seen++
                }
            }
            for (const area of List.AREAS) { page.open(area.id); visit() }
            page.open("panzer"); page.narrow({ mine: true }); visit()
            verify(seen > 130)
        }
        function test_areas() {
            const page = make(sample("mitte"))
            compare(List.AREAS.map(area => area.name).join(), "Angebote,Panzer,Waffen,Munition,Bauteile,Spezialausrüstung,Reparatur")
            for (const area of ["panzer", "waffen", "munition", "bauteile", "spezial"]) {
                tap(page, "area." + area)
                compare(page.list.length, Rules.goods(page.profile, area, null).length)
                const useful = page.cards.filter(ware => List.isUseful(page.profile, page.stock.own, ware))
                verify(page.current !== null)
                if (useful.length > 0) compare(page.current.key, useful[0].key)
            }
            tap(page, "area.reparatur")
            compare(page.list.length, page.profile.vehicles.filter(own => own.hp < 1).length)
        }

        // Without a wish, nothing locked or already installed is ever in front as long as something better lies next to it.
        function test_firstPick() {
            for (const which of ["frisch", "mitte"]) for (const area of ["waffen", "munition", "bauteile", "spezial"]) {
                const page = make(sample(which), { given: { area: area } }), ware = page.current
                compare(ware.lock, "", which + " " + area); verify(!page.info.mounted, which + " " + area)
                if (page.cards.some(entry => List.isUseful(page.profile, page.stock.own, entry))) compare(page.info.warn, "", which + " " + area)
            }
        }
        // "Sub-purchase" only shows what fits into the barrel, unless something else was asked for.
        function test_fitWish() {
            const page = make(sample("frisch"), { given: { area: "munition", fit: true } })
            verify(page.filter.fit)
            for (const ware of page.list) verify(List.isUseful(page.profile, page.stock.own, Object.assign({}, ware, { lock: "" })), ware.name)
            compare(page.current.lock, "")
            const other = Rules.goods(page.profile, "munition", null).map(ware => ware.id).filter(id => !page.list.some(ware => ware.id === id))[0]
            verify(other)
            page.given = { area: "munition", id: other, fit: true }
            compare(page.current.id, other); verify(!page.filter.fit)
        }
        // Nobody buys a second identical part or an unsuitable one by mistake.
        function test_asksForUseless() {
            const page = make(changed(sample("mitte"), { money: 90000 }), { given: { area: "bauteile" } })
            const mounted = page.list.filter(ware => ware.mounted > 0 && ware.lock === "")[0]
            page.choose(mounted.key)
            verify(page.info.mounted)
            tap(page, "detail.buy")
            compare(page.ask, "kaufen"); compare(page.acts, 0)
            verify(/schon eingebaut/.test(page.words(false)))
            look(see(page, "confirm.plate"), "schon eingebaut")
            tap(page, "confirm.no")
            const misfit = page.list.filter(ware => { page.choose(ware.key); return ware.lock === "" && page.info.warn !== "" && !page.info.mounted })[0]
            page.choose(misfit.key)
            tap(page, "detail.buy")
            compare(page.ask, "kaufen"); compare(page.acts, 0)
            look(see(page, "confirm.plate"), "passt nicht")
        }
        // A switch calculates every stage once, and another card leaves the goods alone.
        function test_onceEach() {
            const page = make(sample("mitte"), { given: { area: "munition" } })
            compare(page.memory.stock.area, "munition")
            const watch = {}
            for (const name of ["stock", "shelf", "sheet", "pick", "info", "scene"]) watch[name] = spy(page, name + "Changed")
            tap(page, "area.bauteile")
            for (const name in watch) compare(watch[name].count, 1, name)
            const wares = page.stock.wares, list = page.list
            page.choose(page.cards[4].key)
            verify(page.stock.wares === wares); verify(page.list === list)
            tap(page, "leaf.next")
            verify(page.stock.wares === wares); verify(page.list === list)
            tap(page, "filter.switch.cheap")
            verify(page.stock.wares === wares); verify(page.list !== list)
        }
        // The same tank has the same stats here as in the garage.
        function test_sameAsGarage() {
            for (const which of ["frisch", "mitte"]) {
                const page = make(sample(which), { given: { area: "panzer", id: sample(which).vehicles[0].type } }), own = page.stock.own
                const real = {}
                for (const row of Fleet.describe(Fleet.statsOf(Vehicles.vehicleById(own.type), own.loadout, page.profile.perks, own.shells))) real[row.key] = row.text
                const rows = page.info.rows.filter(row => real[row.key] !== undefined)
                verify(rows.length > 3)
                for (const row of rows) compare(row.from || row.to, real[row.key], which + " " + row.label)
            }
        }
        // Lock and stock stand side by side, the label names quantity and price of the offer.
        function test_lockedButOwned() {
            const given = sample("frisch"), page = make(given, { given: { area: "munition" } })
            const ware = page.list.filter(entry => entry.lock !== "" && entry.owned !== "")[0]
            verify(ware)
            pick(page, ware.key)
            const card = findChild(page, "card." + page.cards.findIndex(entry => entry.key === ware.key))
            verify(shown(findChild(card, "lock")) && shown(findChild(card, "owned")))
            verify(/^Ab Rang \d+$/.test(findChild(card, "lock").text), findChild(card, "lock").text)
        }
        // The supplier is only named if it can deliver earlier than the rank.
        function test_hint() {
            const page = make(sample("frisch"), { given: { area: "munition" } }), told = {}
            for (const area of ["munition", "waffen", "bauteile", "spezial", "panzer"]) {
                page.open(area)
                for (const ware of page.list) { page.choose(ware.key); if (page.info.hint !== "") told[ware.id] = page.info.hint }
            }
            compare(told.leucht, undefined)
            verify(told.kleinreaktor.startsWith("Der Versuchsbau "), told.kleinreaktor)
            for (const id in told) if (/liefert/.test(told[id])) verify(/^(Der|Die|Das) /.test(told[id]), told[id])
        }
        // Every tab keeps its symbol next to number and text.
        function test_words() {
            const page = make(sample("mitte"))
            for (const area of List.AREAS) verify(see(page, "area").options.filter(entry => entry.value === area.id)[0].picture !== "", area.id)
            tap(page, "area.panzer")
            compare(see(page, "leaf").note, page.list.length + " Panzer")
        }

        // --- Filtering, sorting, paging ---

        function test_groups() {
            const page = make(sample("mitte"))
            for (const area of ["panzer", "waffen", "munition", "bauteile", "spezial"]) {
                tap(page, "area." + area)
                const all = page.list.length
                let sum = 0
                for (const group of List.groupsOf(area).slice(1)) {
                    tap(page, "filter.group." + group.value)
                    verify(page.list.length > 0, group.text)
                    verify(page.list.every(ware => ware.group === group.value))
                    sum += page.list.length
                }
                compare(sum, all)
                tap(page, "filter.group.alle")
                compare(page.list.length, all)
            }
        }
        function test_switches() {
            const page = make(sample("mitte"), { given: {area: "bauteile" } })
            const all = page.list.length
            tap(page, "filter.switch.cheap")
            verify(page.list.length > 0 && page.list.length < all)
            verify(page.list.every(ware => ware.lock === "" && ware.price <= page.profile.money))
            tap(page, "filter.switch.cheap")
            tap(page, "filter.switch.mine")
            verify(page.list.length > 0 && page.list.every(ware => ware.stored + ware.mounted > 0))
            tap(page, "filter.switch.mine")
            tap(page, "filter.switch.rare")
            verify(page.list.length > 0 && page.list.every(ware => ware.rarity !== "normal"))
            tap(page, "filter.switch.rare")
            tap(page, "filter.switch.fit")
            verify(page.list.length > 0 && page.list.length < all)
            for (const ware of page.list) { page.choose(ware.key); compare(page.info.warn, "", ware.name) }
            tap(page, "filter.switch.fit")
            compare(page.list.length, all)
            tap(page, "area.munition")
            tap(page, "filter.switch.fit")
            for (const ware of page.list) { page.choose(ware.key); compare(page.info.warn, "", ware.name) }
            // a new area begins without old filters
            tap(page, "area.waffen")
            verify(!page.filter.fit)
        }
        function test_sorting() {
            const page = make(sample("mitte"), { given: {area: "waffen" } })
            const rises = value => page.list.every((ware, n) => n === 0 || value(page.list[n - 1]) <= value(ware))
            verify(rises(ware => ware.full))
            tap(page, "filter.sort"); compare(page.filter.sort, "rang")
            verify(rises(ware => ware.rank))
            tap(page, "filter.sort"); compare(page.filter.sort, "name")
            tap(page, "area.bauteile"); compare(page.filter.sort, "name")
            tap(page, "filter.sort"); compare(page.filter.sort, "preis")
        }
        function test_empty() {
            const page = make(sample("frisch"), { given: {area: "spezial" } })
            hidden(page, "empty")
            tap(page, "filter.switch.mine")
            see(page, "empty"); compare(page.current, null)
            hidden(page, "detail.till"); hidden(page, "leaf")
            look(page, "leer")
            tap(page, "empty.reset")
            compare(lastHold(), 500)
            verify(page.list.length > 0); hidden(page, "empty")
            tap(page, "area.reparatur")
            see(page, "empty"); hidden(page, "empty.reset")
            look(page, "alles heil")
        }
        function test_paging() {
            const page = make(sample("mitte"), { given: {area: "bauteile" } })
            const pages = Style.pageCount(page.list.length, 9), seen = []
            for (let n = 0; n < pages; n++) {
                for (const ware of page.cards) seen.push(ware.key)
                verify(page.cards.some(ware => ware.key === page.current.key))
                if (n < pages - 1) tap(page, "leaf.next")
            }
            compare(seen.join(), page.list.map(ware => ware.key).join())
            tap(page, "leaf.back")
            compare(page.leaf, pages - 2)
        }

        // --- Arriving ---

        function test_arrival() {
            const page = make(sample("spaet"), { given: {slot: "ziel" } })
            compare(page.area, "bauteile"); compare(page.filter.group, "ziel")
            page.given = { slot: "modul", id: "werkzeugkran", uid: 1 }
            compare(page.area, "spezial"); compare(page.current.id, "werkzeugkran"); compare(page.stock.own.uid, 1)
            page.given = { area: "munition" }
            compare(page.area, "munition"); compare(page.stock.own.uid, page.profile.active)
            page.given = { area: "gibtsnicht" }
            compare(page.area, "munition")
        }
        function test_navigation() {
            const page = make(sample("mitte"))
            const go = spy(page, "go"), back = spy(page, "back"), pause = spy(page, "pauseRequested")
            tap(page, "top.back"); tap(page, "top.pause"); tap(page, "top.area.garage")
            compare(back.count, 1); compare(pause.count, 1); compare(go.signalArguments[0][0], "garage")
        }

        // --- Buying ---

        function test_buyPart() {
            const page = make(sample("frisch"), { given: {slot: "modul", id: "kanister" } })
            if (page.current.id !== "kanister") page.choose("part:" + page.list.filter(ware => ware.lock === "" && ware.price * 2 < 600 || ware.price === 400)[0].id)
            const id = page.current.id, price = page.price, before = page.profile.money
            hidden(page, "detail.forward")
            verify(barred(page, "detail.sell"))
            tap(page, "detail.buy")
            // more than half the funds: the trader asks to confirm
            compare(page.ask, "kaufen"); compare(page.acts, 0)
            look(see(page, "confirm.plate"), "Bestätigung")
            tap(page, "confirm.no")
            compare(page.ask, ""); compare(page.acts, 0); compare(lastHold(), 500)
            tap(page, "detail.buy"); tap(page, "confirm.yes")
            compare(page.acts, 1); compare(lastHold(), 500)
            compare(page.profile.money, before - price)
            compare(page.profile.parts[id], 1)
            compare(page.current.id, id, "Die Auswahl bleibt")
            compare(see(page, "notice").kind, "gut")
            // the way to the workshop
            const go = spy(page, "go")
            tap(page, "detail.forward")
            compare(go.signalArguments[0][0], "werkstatt")
            compare(go.signalArguments[0][1].uid, 1); compare(go.signalArguments[0][1].slot, "modul")
        }
        function test_buyCheapAtOnce() {
            const page = make(sample("mitte"), { given: {area: "bauteile" } })
            const ware = page.list.filter(entry => entry.price < 1000 && entry.offer < 0 && List.isUseful(page.profile, page.stock.own, entry))[0]
            pick(page, ware.key)
            const had = page.profile.parts[ware.id] || 0
            tap(page, "detail.buy")
            compare(page.ask, ""); compare(page.acts, 1); compare(page.profile.parts[ware.id], had + 1)
            compare(lastHold(), 500)
        }
        function test_buyVehicle() {
            const page = make(sample("mitte"), { given: {area: "panzer", id: "hermelin" } })
            const price = page.price, money = page.profile.money, count = page.profile.vehicles.length
            tap(page, "detail.buy"); compare(page.ask, "kaufen")
            tap(page, "confirm.yes")
            compare(page.profile.vehicles.length, count + 1); compare(page.profile.money, money - price)
            const go = spy(page, "go")
            tap(page, "detail.forward")
            compare(go.signalArguments[0][0], "garage")
            compare(go.signalArguments[0][1].uid, page.profile.vehicles[count].uid)
        }
        function test_amounts() {
            const page = make(sample("mitte"), { given: {area: "munition", id: "spreng" } })
            verify(barred(page, "detail.less")); verify(barred(page, "detail.less5"))
            const each = page.price, had = page.profile.shells.spreng, money = page.profile.money
            tap(page, "detail.more"); tap(page, "detail.more5"); compare(page.count, 7)
            compare(page.price, 7 * each)
            compare(see(page, "detail.after").amount, money - 7 * each)
            tap(page, "detail.less"); compare(page.count, 6)
            tap(page, "detail.less5"); compare(page.count, 1)
            tap(page, "detail.more5")
            tap(page, "detail.buy")
            compare(page.profile.shells.spreng, had + 6); compare(page.profile.money, money - 6 * each)
            compare(page.count, 6, "Die Menge bleibt für den nächsten Kauf")
            // never more than the funds allow
            page.profile = changed(page.profile, { money: each * 3 })
            page.choose("shell:spreng")
            tap(page, "detail.more5"); compare(page.count, 3)
            verify(barred(page, "detail.more"))
        }
        function test_fullStock() {
            const page = make(sample("spaet"), { given: {area: "munition", id: "spreng" } })
            tap(page, "detail.more5")
            compare(page.count, 3)
            tap(page, "detail.buy")
            compare(page.profile.shells.spreng, 999); compare(page.count, 1)
        }
        function test_tooDear() {
            const page = make(changed(sample("mitte"), { money: 10 }), { given: {area: "panzer", id: "hermelin" } })
            verify(barred(page, "detail.buy"))
            compare(see(page, "detail.after").amount, page.price - 10)
            verify(!see(page, "detail.after").enough)
        }
        function test_lockedGoods() {
            const page = make(sample("frisch"), { given: {area: "bauteile" } })
            const ware = page.list.filter(entry => entry.lock !== "")[0]
            page.choose(ware.key)
            verify(barred(page, "detail.buy"))
            verify(see(page, "detail.lock").text.startsWith(ware.lock))
        }

        // --- Offers and news ---

        function test_offers() {
            const page = make(sample("mitte"))
            const offers = Rules.offersOf(page.profile).list
            compare(page.stock.offers.offers.length, offers.length)
            for (const offer of offers) {
                pick(page, "offer:" + offer.index)
                compare(page.price, offer.price)
                const held = offer.kind === "part" ? "parts" : "shells", had = page.profile[held][offer.id] || 0, money = page.profile.money
                tap(page, "detail.buy")
                if (page.ask !== "") tap(page, "confirm.yes")
                compare(page.profile[held][offer.id], had + offer.count); compare(page.profile.money, money - offer.price)
                // a second time does not work
                verify(barred(page, "detail.buy")); verify(page.current.lock !== "")
            }
            look(page, "alles gekauft")
        }
        // a part on special offer also costs less in its area
        function test_offerElsewhere() {
            const page = make(sample("mitte"))
            for (const offer of Rules.offersOf(page.profile).list) {
                const part = offer.kind === "part"
                page.given = { area: part ? List.areaOf(page.list.filter(ware => ware.id === offer.id)[0].group) : "munition", id: offer.id }
                compare(page.current.id, offer.id); compare(page.current.badge, offer.count > 1 ? offer.count + " für " + Style.money(offer.price) : "Angebot")
                if (part) compare(page.price, offer.price)
                else {
                    tap(page, "detail.forward")
                    compare(page.area, "angebote"); compare(page.current.offer, offer.index)
                }
                page.open("angebote")
            }
        }
        function test_fresh() {
            const page = make(sample("mitte")), counts = List.freshCounts(page.profile)
            let sum = 0
            for (const area of ["panzer", "waffen", "munition", "bauteile", "spezial"]) {
                page.open(area)
                compare(page.list.filter(ware => ware.fresh).length, counts[area] || 0, area)
                sum += counts[area] || 0
            }
            verify(sum > 0)
            // what has been bought is no longer new
            page.open("spezial")
            const ware = page.list.filter(entry => entry.fresh)[0]
            pick(page, ware.key)
            tap(page, "detail.buy")
            if (page.ask !== "") tap(page, "confirm.yes")
            verify(!page.current.fresh); compare(page.current.badge, "")
            compare(List.freshCounts(page.profile).spezial || 0, counts.spezial - 1)
            compare(Object.keys(List.freshCounts(sample("frisch"))).length, 0)
        }

        // --- Selling ---

        function test_sellPart() {
            const page = make(sample("mitte"), { given: {slot: "ziel", id: "periskop" } })
            const money = page.profile.money, sum = Rules.sellPrice(page.profile, "part", "periskop"), had = page.profile.parts.periskop
            tap(page, "detail.sell")
            compare(page.ask, "verkaufen"); compare(page.acts, 0)
            look(see(page, "confirm.plate"), "Verkauf")
            tap(page, "confirm.yes")
            compare(page.profile.money, money + sum); compare(page.profile.parts.periskop || 0, had - 1); compare(lastHold(), 500)
        }
        function test_sellShells() {
            const page = make(sample("mitte"), { given: {area: "munition", id: "spreng" } })
            const had = page.profile.shells.spreng, one = Rules.sellPrice(page.profile, "shell", "spreng"), money = page.profile.money
            tap(page, "detail.more"); tap(page, "detail.more")
            tap(page, "detail.sell"); tap(page, "confirm.yes")
            compare(page.profile.shells.spreng, had - 3); compare(page.profile.money, money + 3 * one)
            // at most what is there is sold
            page.count = 50
            compare(page.sale.count, had - 3)
        }
        function test_sellVehicle() {
            const page = make(sample("spaet"), { given: {area: "panzer", id: "keiler" } })
            const count = page.profile.vehicles.length
            page.profile = changed(page.profile, { money: 5000 })       // with full funds nothing more would be added
            // several Keiler: first select which one
            tap(page, "detail.sell")
            compare(page.ask, ""); verify(page.filter.mine); compare(page.current.kind, "own"); compare(lastHold(), 500)
            compare(page.list.filter(ware => ware.kind === "own").length, page.list.length)
            const other = page.list.filter(ware => ware.uid !== page.profile.active && Rules.canSell(page.profile, "vehicle", ware.uid) === "")[0]
            page.choose(other.key)
            const money = page.profile.money, sum = Rules.sellPrice(page.profile, "vehicle", other.uid)
            hidden(page, "detail.buy")
            tap(page, "detail.sell"); compare(page.ask, "verkaufen")
            look(see(page, "confirm.plate"), "Panzer verkaufen")
            tap(page, "confirm.yes")
            compare(page.profile.vehicles.length, count - 1); compare(page.profile.money, money + sum)
        }
        function test_lastVehicle() {
            const page = make(sample("frisch"), { given: {area: "panzer", id: "keiler" } })
            tap(page, "detail.sell")
            compare(page.ask, ""); compare(page.acts, 0)
            compare(see(page, "notice").kind, "warnung")
            compare(see(page, "notice").text, Rules.canSell(page.profile, "vehicle", 1))
        }

        // --- Repair ---

        function test_repair() {
            const page = make(changed(sample("mitte"), {}))
            page.profile = changed(page.profile, { vehicles: page.profile.vehicles.map(own => Object.assign({}, own, { hp: 0.4 })) })
            tap(page, "area.reparatur")
            const full = page.price, money = page.profile.money
            verify(full > 0)
            const steps = page.steps
            compare(steps.map(step => step.value).join(), "0.6,0.8,1")
            tap(page, "detail.step.0.6")
            verify(page.price < full)
            const part = page.price
            tap(page, "detail.buy")
            fuzzyCompare(page.profile.vehicles[0].hp, 0.6, 0.011); compare(page.profile.money, money - part)
            page.target = 1
            tap(page, "detail.buy")
            compare(page.profile.vehicles[0].hp, 1); compare(page.list.length, 0)
            see(page, "empty"); compare(lastHold(), 500)
        }

        // whoever is in a tournament is neither repaired nor sold
        function test_cup() {
            const page = make(changed(sample("spaet"), { cup: { uid: sample("spaet").vehicles.filter(own => own.hp < 1)[0].uid } }), { given: {area: "reparatur" } })
            const uid = page.profile.cup.uid
            pick(page, "repair:" + uid)
            verify(barred(page, "detail.buy"))
            verify(/Turnier/.test(see(page, "detail.lock").text))
            look(page, "Turnier")
            page.open("panzer"); page.narrow({ mine: true }); page.choose("own:" + uid)
            tap(page, "detail.sell")
            compare(page.ask, ""); compare(see(page, "notice").kind, "warnung")
        }
        // an expensive repair also needs two steps
        function test_dearRepair() {
            const page = make(changed(sample("mitte"), {}), { given: {area: "reparatur" } })
            page.profile = changed(page.profile, { money: page.price + 1 })
            tap(page, "detail.buy")
            compare(page.ask, "kaufen"); compare(page.acts, 0)
            look(see(page, "confirm.plate"), "Reparatur")
            tap(page, "confirm.yes")
            compare(page.profile.money, 1); compare(page.profile.vehicles[0].hp, 1)
        }

        // --- States ---

        function test_viewOnly() {
            const page = make(sample("mitte"), { locked: true, given: {area: "munition", id: "spreng" } })
            for (const name of ["detail.buy", "detail.sell", "detail.more", "detail.more5"]) verify(barred(page, name), name)
            verify(/Gefecht/.test(see(page, "notice").text))
            look(page, "nur ansehen")
        }
        function test_messages() {
            const page = make(sample("mitte"), { given: {area: "bauteile" }, message: "Willkommen beim Händler.", mood: "gut" })
            compare(see(page, "notice").text, "Willkommen beim Händler."); compare(see(page, "notice").kind, "gut")
            tap(page, "card.3")
            verify(see(page, "notice").text !== "Willkommen beim Händler.")
            // the same answer also appears on the second identical purchase
            const ware = page.list.filter(entry => entry.price < 1000 && entry.offer < 0 && List.isUseful(page.profile, page.stock.own, entry))[0]
            pick(page, ware.key)
            tap(page, "detail.buy")
            const first = see(page, "notice").text
            pick(page, page.cards.filter(entry => entry.key !== ware.key)[0].key)
            verify(see(page, "notice").text !== first)
            pick(page, ware.key)
            tap(page, "detail.buy")
            compare(see(page, "notice").text, first)
        }
        // the second tap of a double tap never hits the confirmation
        function test_doubleTap() {
            const page = make(sample("mitte"), { given: {area: "panzer", id: "hermelin" } })
            const spot = name => { const item = see(page, name); return page.mapFromItem(item, item.width / 2, item.height / 2) }
            const over = (at, name) => { const item = see(page, name), box = page.mapFromItem(item, 0, 0, item.width, item.height); return at.x >= box.x && at.x <= box.x + box.width && at.y >= box.y && at.y <= box.y + box.height }
            const buy = spot("detail.buy"), sell = spot("detail.sell")
            tap(page, "detail.buy")
            verify(!over(buy, "confirm.yes")); verify(!over(sell, "confirm.yes"))
            mouseClick(page, buy.x, buy.y)
            compare(page.acts, 0)
            page.ask = ""
            for (const name of ["area.munition", "filter.group.schwer", "card.1", "detail.more", "leaf.next"]) {
                if (name === "leaf.next") page.open("bauteile")
                const at = spot(name)
                mouseClick(page, at.x, at.y); mouseClick(page, at.x, at.y)
                compare(page.acts, 0, name); compare(page.ask, "", name)
            }
        }
        // all drawings have been painted after switching the area
        function test_pictures() {
            const page = make(sample("mitte"))
            for (const area of ["spezial", "munition", "panzer", "waffen"]) {
                page.open(area)
                tryVerify(() => {
                    const image = grabImage(page)
                    return page.cards.every((ware, n) => {
                        const card = findChild(page, "card." + n), tall = card.tall
                        const x0 = card.x + 26, y0 = card.y + 124, wide = tall ? 380 : 140, high = tall ? 180 : 50
                        for (let x = x0; x < x0 + wide; x += 4) for (let y = y0; y < y0 + high; y += 4) if (image.red(x, y) < 90) return true
                        return false
                    })
                }, 4000, area)
            }
        }
        function test_speed() {
            const page = make(sample("spaet"))
            let built = 9999
            for (let n = 0; n < 4; n++) {
                const start = Date.now(), other = shops.createObject(stage, { profile: sample("spaet"), given: {area: "bauteile" } })
                built = Math.min(built, Date.now() - start)
                other.destroy(); wait(0)
            }
            const best = {}
            // Fixed computing task as a measure: if the PC is busy, everything takes correspondingly longer.
            let gauge = 9999
            for (let n = 0; n < 5; n++) {
                const start = Date.now()
                let sum = 0
                for (let i = 0; i < 1e6; i++) sum += i % 7
                verify(sum > 0)
                gauge = Math.min(gauge, Date.now() - start)
            }
            const limit = 150 * Math.max(1, gauge / 38)
            for (let n = 0; n < 3; n++) for (const area of ["panzer", "bauteile", "munition", "waffen", "spezial", "angebote"]) {
                const start = Date.now()
                page.open(area)
                best[area] = Math.min(best[area] || 9999, Date.now() - start)
                waitForRendering(page, 1000)
            }
            console.info("Mass " + gauge + " ms, Aufbau " + built + " ms, Wechsel " + JSON.stringify(best))
            verify(built < limit, "Aufbau: " + built + " ms, Grenze " + Math.round(limit))
            for (const area in best) verify(best[area] < limit, area + ": " + best[area] + " ms, Grenze " + Math.round(limit))
        }
    }
}
