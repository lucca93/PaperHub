import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/screens/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/partmarks.mjs" as Marks
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/workbench.mjs" as Bench
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/components.mjs" as Parts
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/fleet.mjs" as Fleet
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Profile
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs" as Vehicles
import "data/eisenwall-abstand.mjs" as Gaps

// Garage and workshop with real profiles: content, all buttons, double tap, room for every text.
Item {
    id: stage
    width: 2160; height: 1620
    property var profile: null
    property var actions: []
    property var ways: []
    property string typed               // answer of the keyboard, "" = cancelled
    property var asked: null

    QtObject {
        id: board
        function open(options, done) { stage.asked = options; done(stage.typed === "" ? null : stage.typed) }
    }
    ModalDialog { id: ask; anchors.fill: parent; z: 10 }
    Component { id: garages; GarageScreen { keyboard: board; dialog: ask } }
    Component { id: tags; SlotTag {} }
    Component { id: workshops; WorkshopScreen { keyboard: board; dialog: ask } }
    Component { id: spies; SignalSpy {} }

    TestCase {
        name: "EisenwallGarage"
        when: windowShown

        function init() {
            failOnWarning(/.*/)
            Prefs.language = "de"
            Input.holds = []
            stage.actions = []
            stage.ways = []
            stage.typed = ""
            stage.asked = null
        }
        function cleanupTestCase() { gc(); wait(300) }

        // --- Profiles ---

        function clone(value) { return JSON.parse(JSON.stringify(value)) }
        function done(profile, action) {
            const answer = Profile.act(profile, action)
            verify(answer.ok, JSON.stringify(action) + " " + answer.message)
            return answer.profile
        }
        function fresh() { return Profile.createProfile({ name: "Anna", tank: "keiler" }, 11) }
        function middle() {
            let profile = clone(fresh())
            profile.xp = 1300
            profile.money = 99999
            for (const id of ["luchs", "wisent", "kranich"]) profile = done(profile, { type: "kaufen", kind: "vehicle", id: id })
            profile = clone(profile)
            Object.assign(profile.parts, { langrohr: 1, granatwerfer: 1, schwerdiesel: 1 })
            profile.vehicles[3].hp = 0.46
            profile.money = 1900
            return profile
        }
        // all vehicles, parts in abundance, very long names
        function late() {
            let profile = clone(fresh())
            profile.name = "WWWWWWWWWWWWWW"
            profile.xp = 9000
            profile.money = 9999999
            for (const vehicle of Vehicles.VEHICLES) if (vehicle.source === "laden" && vehicle.id !== "keiler") profile = done(profile, { type: "kaufen", kind: "vehicle", id: vehicle.id })
            profile = clone(profile)
            for (const vehicle of Vehicles.VEHICLES) if (vehicle.source !== "laden") {
                const own = clone(profile.vehicles[0])
                profile.vehicles.push(Object.assign(own, { uid: profile.vehicles.length + 1, type: vehicle.id, name: vehicle.name, loadout: clone(Fleet.startLoadout(vehicle)) }))
            }
            for (const part of Parts.COMPONENTS) profile.parts[part.id] = 12
            for (const own of profile.vehicles) own.name = "WWWWWWWWWWWWWW"
            profile.money = 124850
            return profile
        }
        function own(uid) { return Profile.vehicleOf(stage.profile, uid) }

        // --- Controls ---

        function open(kind, profile, given) {
            stage.profile = profile
            const page = createTemporaryObject(kind, stage, { profile: profile, given: given || {} })
            verify(page)
            page.act.connect(action => {
                stage.actions.push(action)
                const answer = Profile.act(stage.profile, action)
                stage.profile = answer.profile
                page.profile = answer.profile
                page.gained = answer.gained
                page.mood = answer.ok ? "gut" : "warnung"
                page.message = answer.message
            })
            page.go.connect((target, given) => stage.ways.push([target, given]))
            return page
        }
        function spy(target, name) { return createTemporaryObject(spies, stage, { target: target, signalName: name }) }
        function seek(item, name) {
            if (!item.visible) return null
            if (item.objectName === name) return item
            for (const child of item.children) { const hit = seek(child, name); if (hit) return hit }
            return null
        }
        function shown(page, name) { return seek(page, name) !== null }
        function press(page, name) {
            waitForPolish(stage.Window.window)      // rows only arrange themselves before drawing
            const key = seek(page, name)
            verify(key, "sichtbar: " + name)
            mouseClick(findChild(key, "tap"))
        }
        // twice at the same point, like a finger that is too quick
        function twice(page, name) {
            waitForPolish(stage.Window.window)
            const spot = seek(page, name).mapToItem(stage, seek(page, name).width / 2, seek(page, name).height / 2)
            mouseClick(stage, spot.x, spot.y)
            mouseClick(stage, spot.x, spot.y)
        }
        function each(item, visit) {
            if (!item.visible || item.opacity === 0) return
            visit(item)
            for (const child of item.children) each(child, visit)
        }
        function inked(item) {
            const w = item.contentWidth, h = item.contentHeight * 0.62
            const x = item.horizontalAlignment === Text.AlignHCenter ? (item.width - w) / 2 : item.horizontalAlignment === Text.AlignRight ? item.width - w : 0
            const y = item.verticalAlignment === Text.AlignTop ? item.contentHeight * 0.19 : (item.height - h) / 2
            return stage.mapFromItem(item, x, y, w, h)
        }
        // Every visible text is large enough, not truncated, on the sheet and covered by no other.
        function look(page, where) {
            waitForRendering(page, 200)
            const texts = []
            each(page, item => {
                if (item.containsPress !== undefined) verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.objectName + " " + item.width + " × " + item.height)
                if (item.contentWidth === undefined || !item.text) return
                const quote = where + ": «" + item.text + "» "
                verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                verify(!item.truncated, quote + "ist gekürzt")
                verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                verify(!/[ß!]/.test(item.text), quote + "enthält ein verbotenes Zeichen")
                const box = inked(item)
                verify(box.x >= 0 && box.x + box.width <= 2160 && box.y >= 0 && box.y + box.height <= 1620, quote + "ragt hinaus")
                texts.push({ box: box, text: item.text })
            })
            for (let i = 0; i < texts.length; ++i) for (let k = i + 1; k < texts.length; ++k) {
                const a = texts[i].box, b = texts[k].box
                const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
                verify(wide < 2 || high < 2, where + ": «" + texts[i].text + "» liegt auf «" + texts[k].text + "»")
            }
            compare(Gaps.tightPairs(page, 12).join(" | "), "", where + ": Ziele zu nah beisammen")
            verify(texts.length > 3, where + " zeigt kaum Text")
        }
        function remarks(page) {
            const list = []
            const column = findChild(page, "remarks")
            for (const item of column.children) if (item.modelData !== undefined) list.push(item)
            return list
        }

        // --- Workshop ---

        // Before and after are next to the bar, never on it.
        function test_workshop_values_clear() {
            const page = open(workshops, late(), { uid: 1 })
            for (const slot of ["motor", "fahrwerk", "ketten", "panzerung", "kanone", "lager", "tank"]) {
                page.choose(slot, 0)
                for (const choice of page.choices) {
                    page.look(choice.id)
                    waitForPolish(stage.Window.window)
                    each(findChild(page, "values"), item => {
                        if (item.contentWidth === undefined || !item.text) return
                        const at = findChild(page, "values").mapFromItem(item, 0, 0).x
                        verify(at < 200 || at >= 590, choice.name + ": «" + item.text + "» beginnt bei " + Math.round(at) + ", der Balken endet bei 580")
                    })
                }
            }
        }
        // Two parts of the same slot never look the same.
        function test_workshop_marks() {
            const seen = {}
            for (const part of Parts.COMPONENTS) {
                const key = [part.slot, part.look, Marks.markOf(part.id)].join()
                compare(seen[key], undefined, part.id + " sieht aus wie " + seen[key])
                seen[key] = part.id
            }
            const page = open(workshops, late(), { uid: 1, slot: "tank" })
            const mark = id => seek(seek(page, "part." + id), "part.mark")
            compare(mark("innentank"), null)
            for (const id of ["doppeltank", "leichttank"]) tryCompare(mark(id), "status", Image.Ready)
        }
        // "Current values" belongs to the whole tank: no grade, no data about the cannon.
        function test_workshop_sets_words() {
            const page = open(workshops, middle(), { uid: 1 })
            press(page, "sheet.sets")
            verify(/^Sichere hier/.test(seek(page, "detail.note").text))
            compare(remarks(page).length, 0)
            each(page, item => verify(!(item.shape === "stufe" && item.count > 0), "Stufe bei den Ausstattungen"))
            press(page, "sheet.teile")
            verify(remarks(page).some(item => /^Passende Kaliber: /.test(item.modelData.text)))
        }

        function test_english_workshop_navigation_and_loadouts() {
            Prefs.language = "en"
            const garage = open(garages, middle(), { uid: 1 })
            const labels = []
            each(seek(garage, "workshop"), item => {
                if (item.contentWidth !== undefined) labels.push(item.text)
            })
            verify(labels.includes("Workshop"))
            look(garage, "English garage")
            press(garage, "workshop")
            compare(stage.ways[0][0], "werkstatt")
            garage.visible = false

            const workshop = open(workshops, stage.profile, stage.ways[0][1])
            press(workshop, "sheet.sets")
            compare(seek(workshop, "detail.note").text, "Tap an empty slot to save your current loadout.")
            look(workshop, "English loadouts")
        }

        function test_workshop_places() {
            const page = open(workshops, late()), seen = {}
            for (const vehicle of stage.profile.vehicles) {
                page.given = { uid: vehicle.uid }
                compare(page.own.uid, vehicle.uid)
                const places = Bench.placesOf(vehicle), slots = {}, cells = {}, plugs = JSON.stringify(Vehicles.vehicleById(vehicle.type).plugs)
                for (const place of places) {
                    slots[place.slot] = true
                    verify(!cells[place.cell.join()], vehicle.type + " doppelt " + place.slot)
                    cells[place.cell.join()] = true
                    // With every fitting that has slots, tap once, otherwise the selection is enough
                    if (seen[plugs]) page.choose(place.slot, place.index)
                    else press(page, "slot." + place.slot + "." + place.index)
                    compare(page.slot, place.slot)
                    if (place.part) compare(page.slotIndex, place.index)
                    compare(shown(page, "part." + (place.part ? place.part.id : "leer")), !place.none)
                }
                seen[plugs] = true
                compare(Object.keys(slots).length, 11)
                verify(!cells["3,3"], "dort liegt der Umschalter")
                compare(Bench.linesOf(vehicle, Bench.lookOf(vehicle), findChild(page, "blueprint").layout).length, places.filter(place => !place.none).length)
            }
            compare(stage.actions.length, 0)
        }
        function test_workshop_drawing() {
            const page = open(workshops, middle())
            const sheet = findChild(page, "blueprint")
            for (const zone of ["motor", "lager", "ziel"]) {
                page.choose("tank", 0)
                const line = sheet.lines.filter(entry => entry.slot === zone)[0], n = line.points.length
                mouseClick(sheet, line.points[n - 2], line.points[n - 1])
                compare(page.slot, zone)
            }
            press(page, "blueprint.farbe")
            compare(sheet.style, "farbe")
            press(page, "blueprint.plan")
            compare(sheet.style, "plan")
        }
        function test_workshop_fits_data() {
            return Parts.SLOTS.map(slot => ({ tag: slot.id, slot: slot.id }))
        }
        // Every part on a tight and a roomy vehicle: comparison, reasons and consequences have room.
        function test_workshop_fits(data) {
            const page = open(workshops, late())
            const types = data.slot === "schutz" || data.slot === "modul" ? ["reiher", "gewitter"] : ["luchs", "graubart"]
            for (const vehicle of stage.profile.vehicles) {
                if (!types.includes(vehicle.type)) continue
                page.given = { uid: vehicle.uid }
                page.choose(data.slot, 0)
                const list = page.choices
                list.forEach((choice, n) => {
                    if (vehicle.type !== types[0] && n % 5 !== 4) return
                    page.look(choice.id)
                    look(page, vehicle.type + " " + choice.name)
                    compare(page.plan.rows.length, 12)
                })
            }
        }
        // The labels on the plan hold every part that can be installed there.
        function test_workshop_tags() {
            const tag = createTemporaryObject(tags, stage)
            for (const part of Parts.COMPONENTS) {
                tag.slot = part.slot; tag.title = Parts.slotById(part.slot).name; tag.part = part.name
                each(tag, item => { if (item.text) verify(item.contentWidth <= item.width + 1 && item.x + item.width <= tag.width - 7, "«" + item.text + "» braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width)) })
            }
        }
        function test_workshop_remarks_data() { return Vehicles.CLASSES.map(entry => ({ tag: entry.id, klass: entry.id })) }
        // No notice gets lost: every part on every vehicle is calculated, the longest cases are looked at.
        function test_workshop_remarks(data) {
            const page = open(workshops, late()), cases = []
            for (const vehicle of stage.profile.vehicles) {
                if (Vehicles.vehicleById(vehicle.type).klass !== data.klass) continue
                for (const place of Bench.placesOf(vehicle)) {
                    if (place.none || place.index > 0) continue
                    for (const choice of Bench.partChoices(stage.profile, vehicle, place.slot, place.index)) {
                        const plan = Bench.planPart(stage.profile, vehicle, place.slot, place.index, choice.id)
                        cases.push({ uid: vehicle.uid, slot: place.slot, id: choice.id, size: plan.notes.reduce((sum, note) => sum + Math.ceil(note.text.length / 60), 0) })
                    }
                }
            }
            verify(cases.length > 150)
            for (const entry of cases.sort((a, b) => b.size - a.size).slice(0, 12)) {
                page.given = { uid: entry.uid }
                page.choose(entry.slot, 0)
                page.look(entry.id)
                for (const item of remarks(page)) verify(item.visible, entry.uid + " " + entry.id + ": «" + item.modelData.text + "» hat keinen Platz")
            }
        }
        function test_workshop_compare_first() {
            const page = open(workshops, middle(), { slot: "kanone" })
            verify(!shown(page, "deed"))
            compare(page.plan.state, "drin")
            press(page, "part.langrohr")
            verify(page.plan.rows.some(row => row.changed))
            verify(shown(page, "blueprint.caption"))
            verify(shown(page, "deed"))
            compare(stage.actions.length, 0)        // looking changes nothing
            compare(own(1).loadout.kanone, "feldkanone")
            compare(page.plan.budgets[2].used, page.plan.after.recoil)
        }
        function test_workshop_mount() {
            const page = open(workshops, middle())
            press(page, "part.langrohr")
            twice(page, "deed")
            verify(Input.holds[Input.holds.length - 1] >= 500)
            compare(stage.actions.length, 1)
            compare(own(1).loadout.kanone, "langrohr")
            compare(stage.profile.parts.feldkanone, 1)
            compare(page.plan.state, "drin")
            compare(page.slot, "kanone")
            verify(shown(page, "answer"))
            press(page, "part.stutzkanone")
            verify(!shown(page, "answer"))
        }
        function test_workshop_buy() {
            const page = open(workshops, middle())
            press(page, "slot.motor.0")
            press(page, "part.lichtmaschine")
            twice(page, "deed")
            compare(stage.actions.length, 0)        // ask first
            look(findChild(page, "confirm.plate"), "Rückfrage")
            press(page, "confirm.no")
            compare(stage.actions.length, 0)
            verify(!shown(page, "confirm.yes"))
            press(page, "deed")
            twice(page, "confirm.yes")
            compare(stage.actions.map(action => action.type).join(), "kaufen,einbauen")
            compare(own(1).loadout.motor, "lichtmaschine")
            compare(stage.profile.money, 600)
            compare(stage.profile.parts.lichtmaschine || 0, 0)
            compare(stage.profile.parts.felddiesel, 1)
        }
        function test_workshop_free_slot() {
            const page = open(workshops, middle())
            press(page, "slot.neben.0")
            press(page, "part.granatwerfer")
            press(page, "deed")
            compare(own(1).loadout.neben, "granatwerfer")
            press(page, "part.leer")
            compare(page.plan.state, "leeren")
            twice(page, "deed")
            compare(own(1).loadout.neben, "")
            compare(stage.profile.parts.granatwerfer, 1)
            compare(stage.actions.length, 2)
        }
        function test_workshop_blocked() {
            const profile = clone(fresh())
            const page = open(workshops, profile)
            press(page, "part.langrohr")            // rank missing
            verify(!shown(page, "deed"))
            verify(shown(page, "stamp"))
            compare(page.stamp.text, "Ab Rang 3")
            profile.xp = 9000
            page.profile = clone(profile)
            verify(!shown(page, "deed"))            // money missing
            compare(page.stamp.text, "Geld reicht nicht")
            verify(page.notes[0].text.indexOf("Dafür fehlen dir") === 0)
            profile.parts.koppelspule = 1
            page.profile = clone(profile)
            press(page, "part.koppelspule")
            verify(page.plan.reasons.length > 0)    // does not fit
            compare(page.stamp.text, "Passt so nicht")
            compare(page.notes[0].kind, "warn")
            look(page, "gesperrt")
            page.locked = true
            page.look("feldkanone")
            press(page, "part.koppelspule")
            verify(!shown(page, "deed"))
            compare(page.notes[0].text, page.block)
            compare(stage.actions.length, 0)
        }
        function test_workshop_cup() {
            const profile = middle()
            profile.cup = { mission: "gletscherpokal", uid: 1, stage: 1 }
            const page = open(workshops, profile)
            verify(page.block.indexOf("Gletscherpokal") > 0)
            press(page, "part.langrohr")
            verify(!shown(page, "deed"))
            look(page, "Turnier")
            page.given = { uid: 2 }                  // the other tanks are free
            compare(page.block, "")
        }
        function test_workshop_sets() {
            const page = open(workshops, middle())
            press(page, "sheet.sets")
            look(page, "leere Speicherplätze")
            press(page, "set.3")                    // the first free slot applies
            compare(page.pickedSet, 0)
            press(page, "deed")                     // keyboard cancelled
            compare(stage.actions.length, 0)
            stage.typed = "WWWWWWWWWWWWWW"
            press(page, "deed")
            compare(own(1).sets.length, 1)
            compare(stage.asked.maximum, 14)
            compare(page.plan.state, "drin")
            look(page, "gespeichert")

            press(page, "sheet.teile")
            press(page, "part.langrohr")
            press(page, "deed")
            press(page, "sheet.sets")
            press(page, "set.0")
            verify(page.plan.rows.some(row => row.changed))
            verify(shown(page, "blueprint.caption"))
            look(page, "Vergleich")
            twice(page, "deed")
            compare(own(1).loadout.kanone, "feldkanone")
            compare(stage.actions.filter(action => action.type === "setLaden").length, 1)

            press(page, "sheet.teile")
            press(page, "part.langrohr")
            press(page, "deed")
            press(page, "sheet.sets")
            press(page, "set.0")
            press(page, "set.replace")
            look(ask, "Ersetzen")
            twice(ask, "action.ja")
            compare(own(1).sets[0].loadout.kanone, "langrohr")
            compare(own(1).sets[0].name, "WWWWWWWWWWWWWW")

            twice(page, "set.delete")
            compare(own(1).sets.length, 1)
            look(ask, "Löschen")
            twice(ask, "action.nein")
            compare(own(1).sets.length, 1)
            press(page, "set.delete")
            twice(ask, "action.ja")
            compare(own(1).sets.length, 0)
            compare(page.pickedSet, -1)
        }
        function test_workshop_set_missing_parts() {
            const profile = middle()
            profile.vehicles[0].sets = [{ name: "Weit", loadout: Object.assign(clone(profile.vehicles[0].loadout), { ziel: "schnittbild", motor: "renndiesel" }), shells: {} }]
            const page = open(workshops, profile)
            press(page, "sheet.sets")
            press(page, "set.0")
            compare(page.plan.state, "fehlt")
            verify(!shown(page, "deed"))
            verify(page.notes[0].text.indexOf("Dafür fehlt im Lager") === 0)
            for (const item of remarks(page)) verify(item.visible, item.modelData.text)
            look(page, "Teile fehlen")
        }
        function test_workshop_ways() {
            const page = open(workshops, middle(), { uid: 2, slot: "ziel" })
            compare(page.own.uid, 2)
            compare(page.slot, "ziel")
            const back = spy(page, "back"), pause = spy(page, "pauseRequested")
            press(page, "top.back"); press(page, "top.pause")
            compare(back.count, 1); compare(pause.count, 1)
            press(page, "top.area.garage"); press(page, "top.area.haendler")
            compare(JSON.stringify(stage.ways), JSON.stringify([["garage", { uid: 2 }], ["haendler", { slot: "ziel", uid: 2 }]]))
        }
        // Coming from the trader, the bought part is ready for comparison right away.
        function test_workshop_from_shop() {
            const page = open(workshops, middle(), { uid: 1, slot: "kanone", id: "langrohr" })
            compare([page.slot, page.candidate], ["kanone", "langrohr"])
            press(page, "deed")
            compare(own(1).loadout.kanone, "langrohr")
        }

        // Fixed scale instead of fixed time: if the PC is busy, everything takes correspondingly longer.
        function gauge() {
            let best = 9999
            for (let n = 0; n < 5; n++) {
                const start = Date.now()
                let sum = 0
                for (let i = 0; i < 1e6; i++) sum += i % 7
                verify(sum > 0)
                best = Math.min(best, Date.now() - start)
            }
            return Math.max(1, best / 38)
        }
        function fastest(times, job) {
            let best = 9999
            for (let n = 0; n < times; n++) {
                const start = Date.now()
                job(n)
                best = Math.min(best, Date.now() - start)
            }
            return best
        }
        function test_speed() {
            const page = open(workshops, late(), { uid: 18, slot: "modul" }), hall = open(garages, stage.profile), limit = 150 * gauge()
            const ids = page.choices.map(choice => choice.id).filter(id => id !== "")
            const times = {
                teil: fastest(6, n => page.look(ids[n])),
                platz: fastest(6, n => page.choose(["modul", "schutz"][n % 2], 0)),
                sets: fastest(4, n => page.open(["sets", "teile"][n % 2])),
                panzer: fastest(6, n => hall.pick(hall.cards[n + 6]))
            }
            console.info("Zeiten in ms", JSON.stringify(times), "Grenze", Math.round(limit))
            for (const name of Object.keys(times)) verify(times[name] < limit, name + " braucht " + times[name] + " ms")
            page.choose("modul", 0)
            const before = page.choices
            page.look(ids[3])
            verify(page.choices === before, "Ansehen rechnet die Liste nicht neu")
        }

        // --- Garage ---

        function test_garage_fits_data() {
            return [{ tag: "frisch", make: fresh }, { tag: "mitten", make: middle }, { tag: "spaet", make: late }]
        }
        function test_garage_fits(data) {
            const page = open(garages, data.make())
            for (const entry of page.cards) {
                if (entry.kind === "shop") continue
                page.pick(entry)
                for (const tab of entry.kind === "own" ? ["werte", "aussehen", "lebenslauf"] : [""]) {
                    if (tab && page.tab !== tab) press(page, "tab." + tab)
                    look(page, data.tag + " " + entry.name + " " + tab)
                    if (tab && page.cards.length > 12 && entry.uid > 3) break
                }
            }
        }
        // An exceeded limit looks different from a good value, and everything stays on the panel.
        function test_garage_limits() {
            const profile = clone(late()), heavy = profile.vehicles[0]
            heavy.loadout.panzerung = "wallpanzer"
            heavy.loadout.kanone = "bastionskanone"
            const page = open(garages, profile, { uid: 1 })
            const wrong = Fleet.budgetsOf(page.stats).filter(entry => !entry.ok).map(entry => entry.key)
            verify(wrong.length >= 2, "zu wenig Überlast für den Test: " + wrong)
            for (const entry of Fleet.budgetsOf(page.stats)) {
                const row = seek(page, "budget." + entry.key)
                verify(row, entry.key)
                compare(row.ok, entry.ok)
                let told = false
                each(row, item => { if (item.text === entry.note) told = true })
                compare(told, !entry.ok, entry.key)
            }
            look(page, "Überlast")
            const values = seek(page, "values")
            verify(values.y + values.height <= values.parent.height - 8, "Werte enden bei " + (values.y + values.height) + " von " + values.parent.height)
        }
        // Hidden sheets are not built.
        function test_garage_lazy() {
            const page = open(garages, middle())
            const built = () => ["painter", "career", "unfound"].filter(name => findChild(page, name).item !== null).join()
            compare(built(), "")
            press(page, "tab.aussehen"); compare(built(), "painter")
            press(page, "tab.lebenslauf"); compare(built(), "career")
            press(page, "tab.werte"); compare(built(), "")
            press(page, "card.missgraubart"); compare(built(), "unfound")
        }
        // Label, picture, state and value each have their own place.
        function test_garage_cards() {
            const page = open(garages, middle())
            const card = seek(page, "card.own4")
            compare(seek(card, "health").text, "46 %")
            verify(/^Wert \d+$/.test(seek(card, "foot").text), seek(card, "foot").text)
            verify(shown(page, "active") && !shown(page, "activate"))
            press(page, "card.own4")
            verify(!shown(page, "active") && shown(page, "activate"))
        }
        function test_garage_strip() {
            const page = open(garages, late(), { uid: 20 })
            compare(page.own.uid, 20)
            verify(shown(page, "card.own20"))       // its sheet is open
            const seen = {}
            const strip = findChild(page, "strip")
            while (strip.page > 0) press(page, "strip.back")
            for (let n = 0; n < strip.pages; ++n) {
                for (const entry of page.cards) if (shown(page, "card." + entry.key)) seen[entry.key] = true
                if (n < strip.pages - 1) {
                    const before = page.scene
                    press(page, "strip.next")
                    verify(page.scene !== before, "Blättern ohne Reinigung")    // Campaign cleans and blocks when scene changes
                }
            }
            compare(Object.keys(seen).length, page.cards.length)
            compare(page.own.uid, 20)               // paging selects nothing
        }
        function test_garage_activate() {
            const page = open(garages, middle())
            press(page, "card.own2")
            twice(page, "activate")
            compare(stage.profile.active, 2)
            compare(stage.actions.length, 1)
            press(page, "workshop")
            compare(JSON.stringify(stage.ways[0]), JSON.stringify(["werkstatt", { uid: 2 }]))
        }
        function test_garage_rename() {
            const page = open(garages, middle())
            press(page, "rename")
            compare(stage.actions.length, 0)
            compare(stage.asked.value, "Keiler")
            stage.typed = "WWWWWWWWWWWWWW"
            press(page, "rename")
            compare(own(1).name, "WWWWWWWWWWWWWW")
            look(page, "langer Name")
        }
        function test_garage_crest() {
            const page = open(garages, middle())
            compare(stage.profile.emblem, "wolf")
            press(page, "crest")
            look(page, "Wappen")
            press(page, "crest.close")
            verify(!shown(page, "crests"))
            press(page, "crest"); twice(page, "crest.adler")
            compare([stage.profile.emblem, stage.actions.length], ["adler", 1])
            verify(!shown(page, "crests"))
            look(page, "neues Wappen")
        }
        function test_garage_repair() {
            const page = open(garages, middle())
            press(page, "repair")                   // undamaged, button locked
            verify(!shown(page, "confirm.yes"))
            press(page, "card.own4")
            twice(page, "repair")
            compare(stage.actions.length, 0)
            look(findChild(page, "confirm.plate"), "Reparatur")
            twice(page, "confirm.yes")
            compare(own(4).hp, 1)
            compare(stage.actions.length, 1)
        }
        function test_garage_repair_partly() {
            const profile = middle()
            profile.money = 60
            const page = open(garages, profile, { uid: 4 })
            press(page, "repair")
            look(findChild(page, "confirm.plate"), "Teilreparatur")
            press(page, "confirm.yes")
            verify(own(4).hp > 0.46 && own(4).hp < 1)
            verify(stage.profile.money >= 0)
            const empty = clone(stage.profile)
            empty.money = 0
            page.profile = empty
            press(page, "repair")
            verify(!shown(page, "confirm.yes"))
        }
        function test_garage_sell() {
            const page = open(garages, middle(), { uid: 2 })
            press(page, "tab.lebenslauf")
            twice(page, "sell")
            compare(stage.actions.length, 0)
            look(findChild(page, "confirm.plate"), "Verkauf")
            press(page, "confirm.no")
            compare(stage.profile.vehicles.length, 4)
            press(page, "sell")
            twice(page, "confirm.yes")
            compare(stage.profile.vehicles.length, 3)
            compare(own(2), null)
            compare(page.own.uid, stage.profile.active)
            compare(stage.actions.length, 1)
        }
        function test_garage_keeps_last() {
            const page = open(garages, fresh())
            press(page, "tab.lebenslauf")
            verify(!shown(page, "sell"))
            verify(shown(page, "keep"))
        }
        function test_garage_paint() {
            const page = open(garages, middle())
            press(page, "tab.aussehen")
            press(page, "paint.paint.sand")
            press(page, "paint.camo.flecken")
            press(page, "paint.tint.gelb")
            compare([own(1).paint, own(1).camo, own(1).tint].join(), "sand,flecken,gelb")
            press(page, "paint.paint.nacht")        // rank missing: view only
            compare(page.look.paint, "nacht")
            verify(!shown(page, "paint.buy"))
            compare(stage.actions.length, 3)
            look(page, "gesperrter Lack")
            press(page, "paint.paint.sand")
            compare(page.look.paint, "sand")
            press(page, "paint.paint.tanne")
            compare(own(1).paint, "sand")
            look(page, "Vorschau")
            twice(page, "paint.buy")
            compare(stage.actions.length, 3)
            look(findChild(page, "confirm.plate"), "Lack kaufen")
            twice(page, "confirm.yes")
            compare(own(1).paint, "tanne")
            compare(stage.profile.money, 1650)
            compare(stage.actions.length, 5)
        }
        function test_garage_missing() {
            const profile = middle()
            const page = open(garages, profile)
            for (const id of ["graubart", "nachtfalter"]) {
                press(page, "card.miss" + id)
                verify(page.missing)
                verify(page.card.hint.length > 20)
                verify(!shown(page, "workshop") && !shown(page, "sell") && !shown(page, "rename"))
                look(page, id)
            }
            compare(stage.actions.length, 0)
        }
        function test_garage_locked() {
            const page = open(garages, middle(), { uid: 4 })
            page.locked = true
            look(page, "gesperrt")
            press(page, "rename"); press(page, "repair"); press(page, "activate")
            press(page, "tab.aussehen")
            press(page, "paint.paint.sand")
            press(page, "paint.paint.tanne")
            press(page, "paint.buy")
            press(page, "tab.lebenslauf")
            press(page, "sell")
            verify(!shown(page, "confirm.yes"))
            compare(stage.actions.length, 0)
        }
        function test_garage_ways() {
            const page = open(garages, fresh())
            press(page, "card.shop")
            press(page, "top.area.haendler")
            press(page, "top.area.fertigkeiten")
            compare(JSON.stringify(stage.ways), JSON.stringify([["haendler", { area: "panzer" }], ["haendler", {}], ["fertigkeiten", {}]]))
        }
    }
}
