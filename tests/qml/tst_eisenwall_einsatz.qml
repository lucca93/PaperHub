import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/screens/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/einsatz.mjs" as Einsatz
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Profile
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/shells.mjs" as Shells
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vehicles.mjs" as Vehicles
import "data/eisenwall-abstand.mjs" as Gaps

// Map, briefing and evaluation: content, all buttons, double tap, room for all missions and longest names.
Item {
    id: stage
    width: 2160; height: 1620

    Component { id: spies; SignalSpy {} }
    ModalDialog { id: ask; anchors.fill: parent; z: 10 }
    Component { id: maps; MapScreen { dialog: ask } }
    Component { id: briefings; BriefingScreen {} }
    Component { id: debriefs; DebriefScreen {} }

    TestCase {
        name: "EisenwallEinsatz"
        when: windowShown

        readonly property string wide: "WWWWWWWWWWWWWW"
        property var kept: ({})             // profiles are expensive, each is created only once

        function init() {
            failOnWarning(/.*/)
            Input.holds = []
        }
        function cleanupTestCase() { gc(); wait(300) }

        // --- Profiles ---

        function copy(value) { return JSON.parse(JSON.stringify(value)) }
        /** All reachable missions with a smaller number won, unlocked one after the other */
        function won(profile, number) {
            const p = copy(profile)
            p.settled = p.stats.battles = p.stats.wins = 3 * Missions.MISSIONS.length
            for (let found = true; found;) {
                found = false
                for (const entry of Missions.MISSIONS) {
                    if (entry.repeat || entry.number >= number || p.missions[entry.id] || Missions.stateOf(p, entry.id) !== "offen") continue
                    const all = number > 99 || entry.threat > 3
                    p.missions[entry.id] = { wins: 1, tries: 2, stars: all ? 3 : 2, extras: [true, all, all], best: { turns: 9, hits: 60, taken: 12 } }
                    found = true
                }
            }
            return p
        }
        function profileOf(kind) {
            if (kept[kind]) return copy(kept[kind])
            const fresh = Profile.createProfile({ name: "Lucie", emblem: "stern", tank: "keiler", difficulty: "soldat" }, 5)
            let p = fresh
            if (kind === "mitte") {
                p = won(fresh, 18)
                p.name = wide; p.money = 40; p.xp = 3000
                p.vehicles[0].name = wide; p.vehicles[0].hp = 0.42
            } else if (kind === "spaet" || kind === "ende" || kind === "turnier") {
                p = won(fresh, kind === "ende" ? 999 : 47)
                p.xp = 60000; p.money = 2000000; p.difficulty = "veteran"
                for (const type of Vehicles.VEHICLES) {
                    const bought = Profile.act(p, { type: "kaufen", kind: "vehicle", id: type.id })
                    if (bought.ok) p = bought.profile
                }
                for (const own of p.vehicles) own.name = wide
                for (const shell of Shells.SHELLS) if (shell.id !== "standard") p.shells[shell.id] = 9
                p.active = p.vehicles[0].uid
                p.vehicles[0].hp = 0.5
                p.money = 204127
                if (kind === "turnier") p = fight(p, Missions.MISSIONS.filter(entry => entry.stages !== null && Missions.stateOf(p, entry.id) === "offen")[0].id, true).profile
            }
            verify(Profile.readProfile(p) !== null, "ungültiges Profil " + kind)
            kept[kind] = p
            return copy(p)
        }
        /** A battle booked according to the rules, including the data for the evaluation */
        function fight(profile, id, success, reason, more) {
            const built = Missions.buildSetup(profile, id, null)
            verify(built.ok, id + ": " + built.reason)
            const own = built.setup.units.filter(unit => unit.own)[0], left = success ? Math.round(own.hp * 0.7) : 0
            const tally = Object.assign({
                turns: 9, rounds: 9, shots: 9, hits: 6, damage: 140, taken: own.hp - left, kills: success ? built.setup.units.filter(unit => unit.side === 1).map(unit => unit.foe) : [],
                shellsUsed: { standard: 6 }, weaponShots: 0, fuelUsed: 120, driven: 200, direct: 3, best: 44, group: 1, falls: 0, abilities: 1, friendly: 0,
                hpLeft: left, hpMax: own.stats.hp, baseHp: 0, baseMax: 0, fighters: 1, extras: [success, success, false]
            }, more || {})
            const booked = Profile.act(profile, { type: "abrechnen", setup: built.setup, tally: tally, won: success })
            verify(booked.ok, booked.message)
            return { profile: booked.profile, given: { mission: id, won: success, gained: booked.gained, tally: tally,
                result: { won: success, reason: success ? built.setup.goal.kind : reason || "panzer", text: success ? "Alle Gegner sind ausgeschaltet." : "Das Bauwerk, das du beschützen solltest, ist zerstört." } } }
        }

        // --- Helpers ---

        function make(kind, values) {
            const item = createTemporaryObject(kind, stage, values)
            verify(item)
            return item
        }
        function spy(target, name) { return createTemporaryObject(spies, stage, { target: target, signalName: name }) }
        function shown(item) {
            for (let one = item; one; one = one.parent) if (!one.visible) return false
            return true
        }
        function press(page, name) {
            const key = findChild(page, name)
            verify(key && shown(key), name + " fehlt")
            const at = stage.mapFromItem(key, key.width / 2, key.height / 2)
            mouseClick(stage, at.x, at.y)
            return at
        }
        /** Twice at the same spot. The device's block is a dummy here, so the reported duration counts. */
        function guarded(what) { verify(Input.holds.length > 0 && Input.holds[Input.holds.length - 1] >= 500, what + ": Doppeltipp ist nicht gesperrt") }
        function each(item, visit) {
            if (!item.visible || item.opacity === 0) return
            visit(item)
            for (const child of item.children) each(child, visit)
        }
        function inkOf(root, item) {
            const x = item.effectiveHorizontalAlignment === Text.AlignRight ? item.width - item.contentWidth : item.effectiveHorizontalAlignment === Text.AlignHCenter ? (item.width - item.contentWidth) / 2 : 0
            const y = item.verticalAlignment === Text.AlignBottom ? item.height - item.contentHeight : item.verticalAlignment === Text.AlignVCenter ? (item.height - item.contentHeight) / 2 : 0
            return root.mapFromItem(item, x, y + item.contentHeight * 0.18, item.contentWidth, item.contentHeight * 0.64)
        }
        /** Every text large enough, not truncated, on the page and clear of other texts. Every tap area large enough. */
        function look(root, where) {
            waitForRendering(root, 120)
            const texts = []
            each(root, item => {
                if (item.containsPress !== undefined) verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.width + " × " + item.height)
                if (item.contentWidth === undefined || !item.text) return
                const quote = where + ": «" + item.text + "» "
                verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                verify(!item.truncated, quote + "ist gekürzt")
                verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                verify(!/[ß!]|undefined|NaN|null/.test(item.text), quote + "enthält Falsches")
                const box = inkOf(root, item)
                verify(box.x >= -1 && box.x + box.width <= root.width + 1 && box.y >= -1 && box.y + box.height <= root.height + 1, quote + "ragt hinaus")
                for (const other of texts) verify(box.x >= other.box.x + other.box.width || other.box.x >= box.x + box.width || box.y >= other.box.y + other.box.height || other.box.y >= box.y + box.height,
                    quote + "liegt auf «" + other.text + "»")
                texts.push({ box: box, text: item.text })
            })
            compare(Gaps.tightPairs(root, 12).join(" | "), "", where + ": Ziele zu nah beisammen")
            verify(texts.length > 0, where + " ist leer")
        }
        /** The content ends within the box, below = what is underneath */
        function within(page, name, where, below) {
            const item = findChild(page, name)
            if (!item || !shown(item)) return
            const next = below ? findChild(page, below) : null, end = next && shown(next) ? next.y : item.parent.height
            verify(item.y >= -1 && item.y + item.height <= end + 1, where + ": " + name + " endet bei " + Math.round(item.y + item.height) + ", Platz bis " + Math.round(end))
        }
        function lookMap(page, where) {
            look(page, where)
            within(page, "card.facts", where, "card.foot")
        }
        function lookBriefing(page, where) {
            look(page, where)
            for (const name of ["figure.facts", "order.facts"]) within(page, name, where)
            for (const below of ["own.change", "own.fixed"]) within(page, "own.reasons", where, below)
            within(page, "ammo.rows", where, "ammo.missing"); within(page, "ammo.rows", where, "ammo.change")
        }
        function lookDebrief(page, where) {
            look(page, where)
            for (const name of ["advice", "extras", "news", "tankFacts", "tally"]) within(page, name, where)
            within(page, "pay", where)
            const pay = findChild(page, "pay"), rank = findChild(page, "rankBox")
            verify(pay.parent.y + pay.height <= rank.y, where + ": Abrechnung stösst an den Rang")
        }

        // --- Rules of the view ---

        function test_choice() {
            for (const kind of ["frisch", "mitte", "spaet", "ende", "turnier"]) {
                const p = profileOf(kind), spots = Einsatz.spotsOf(p)
                const chosen = Einsatz.firstChoice(p, "")
                verify(["offen", "gewonnen"].includes(Missions.stateOf(p, chosen)), kind + " wählt " + chosen)
                compare(Einsatz.firstChoice(p, "zwei-am-hang"), "zwei-am-hang")
                compare(Einsatz.firstChoice(p, "gibtesnicht"), chosen)
                for (const spot of spots) compare(Einsatz.spotAt(spots, spot.x + 30, spot.y - 30).id, spot.id)
                compare(Einsatz.spotAt(spots, -500, -500), null)
            }
            compare(Einsatz.firstChoice(profileOf("frisch"), ""), "erste-spur")
            compare(Einsatz.firstChoice(profileOf("turnier"), ""), profileOf("turnier").cup.mission)
        }
        function test_newsAlwaysFit() {
            const word = { kind: "auszeichnung", id: "x", text: "Auszeichnung: Ein Name mit vielen Buchstaben und noch einem." }
            for (const room of [276, 410]) for (let items = 0; items < 4; items++) for (let missions = 0; missions < 9; missions += 2) for (let awards = 0; awards < 8; awards++) {
                const gained = { settlement: { items: Array(items).fill({ kind: "shell", id: "spreng", text: "2 × Explosivgeschoss" }) },
                    missions: Missions.MISSIONS.slice(0, missions).map(entry => entry.id), news: Array(awards).fill(word) }
                const list = Einsatz.newsOf(gained, room)
                const high = list.reduce((sum, row) => sum + (row.kind === "mission" ? 112 : row.kind === "item" ? 64 : row.text.length > 38 ? 84 : 56), 0)
                verify(high <= room, [room, items, missions, awards].join() + " braucht " + high)
                const cut = list.some(row => row.id === "mehr")
                compare(list.length - (cut ? 1 : 0) === items + missions + awards, !cut, "nichts entfällt stillschweigend")
            }
        }
        function test_loads() {
            const p = profileOf("spaet")
            for (const entry of Missions.MISSIONS) for (const own of [p.vehicles[0], p.vehicles[p.vehicles.length - 1]]) {
                const load = Einsatz.usualLoad(p, entry.id, own.uid), fit = Einsatz.fitOf(p, entry.id, own.uid, load)
                verify(fit.reasons.length > 0 && fit.reasons.length <= 3 && fit.word !== "", entry.id)
                if (!["offen", "gewonnen"].includes(Missions.stateOf(p, entry.id))) continue
                const built = Missions.buildSetup(p, entry.id, { uid: own.uid, shells: load })
                verify(built.ok, entry.id + ": " + built.reason)
            }
        }

        // --- Map ---

        function test_mapStates_data() { return ["frisch", "mitte", "spaet", "ende", "turnier"].map(kind => ({ tag: kind })) }
        function test_mapStates(row) {
            const page = make(maps, { profile: profileOf(row.tag) })
            lookMap(page, row.tag)
            for (const region of Missions.REGIONS) verify(shown(findChild(page, "region." + region.id)))
            page.message = "Das Teil liegt jetzt im Lager und lässt sich in der Werkstatt einbauen."; page.mood = "gut"
            verify(shown(findChild(page, "notice")))
            page.locked = true
            lookMap(page, row.tag + " mit laufendem Gefecht")
            compare(findChild(page, "card.open").text, "Zum Gefecht")
        }
        function test_mapPicksNearby() {
            const page = make(maps, { profile: profileOf("ende") })
            const chart = findChild(page, "chart")
            for (const spot of chart.spots) {
                mouseClick(chart, Math.max(2, spot.x - 34), Math.max(2, spot.y - 30))
                compare(page.chosen, spot.id)
                verify(shown(findChild(page, "map.frame")))
            }
        }
        function test_mapCards_data() { return ["frisch", "mitte", "spaet", "ende", "turnier"].map(kind => ({ tag: kind })) }
        function test_mapCards(row) {
            const page = make(maps, { profile: profileOf(row.tag) })
            for (const spot of findChild(page, "chart").spots) {
                page.chosen = spot.id
                const card = findChild(page, "card"), where = row.tag + ", " + spot.id
                look(card, where)
                within(page, "card.facts", where, "card.foot")
                compare(shown(findChild(page, "card.open")), spot.state === "offen" || spot.state === "gewonnen", where)
                if (spot.state === "geheim") compare(findChild(page, "card.brief").text, Missions.missionById(spot.id).hidden.hint)
                if (spot.state === "gesperrt") for (const need of Einsatz.needsOf(page.profile, spot.id).list) verify(shown(findChild(page, "card.need." + need.id)), where)
            }
        }
        /** With a tournament or battle running there is one more notice below the data. Even a never-won mission then has room. */
        function test_mapCardsBlocked_data() { return [{ tag: "Turnier", locked: false }, { tag: "Gefecht", locked: true }] }
        function test_mapCardsBlocked(row) {
            const cups = Missions.MISSIONS.filter(entry => entry.stages !== null)
            const page = make(maps, { profile: profileOf("ende") }), card = findChild(page, "card")
            let count = 0
            for (const entry of Missions.MISSIONS) {
                if (entry.stages !== null || entry.repeat) continue
                const one = profileOf("ende")
                delete one.missions[entry.id]
                if (!row.locked) one.cup = { mission: cups[count % cups.length].id, stage: 1, uid: one.active, shells: {}, extras: [true, true, true] }
                page.profile = one; page.chosen = entry.id
                card.battle = row.locked
                if (card.status !== "offen") continue
                const where = row.tag + ", " + entry.id
                look(card, where)
                within(page, "card.facts", where, "card.foot")
                count++
            }
            verify(count >= 30, "nur " + count + " Karten geprüft")
        }
        function test_mapKeys() {
            const page = make(maps, { profile: profileOf("mitte") })
            const go = spy(page, "go"), act = spy(page, "act"), back = spy(page, "back"), pause = spy(page, "pauseRequested")
            press(page, "top.back"); press(page, "top.pause")
            compare(back.count, 1); compare(pause.count, 1)
            for (const area of ["garage", "haendler", "fertigkeiten", "akte"]) { press(page, "top.area." + area); compare(go.signalArguments[go.count - 1][0], area) }
            press(page, "card.open")
            compare(go.signalArguments[4][0], "besprechung")
            compare(go.signalArguments[4][1].mission, page.chosen)
            const shut = findChild(page, "chart").spots.filter(spot => spot.state === "gesperrt")[0].id
            page.chosen = shut
            const need = Einsatz.needsOf(page.profile, shut).list[0].id
            press(page, "card.need." + need)
            compare(page.chosen, need)

            Input.holds = []
            press(page, "campaign")
            guarded("Schwierigkeit öffnen")
            look(findChild(page, "sheet"), "Schwierigkeit")
            press(page, "level.soldat")         // applies already
            compare(act.count, 0)
            Input.holds = []
            press(page, "level.veteran")
            guarded("Schwierigkeit wählen")
            compare(act.signalArguments[0][0].type, "schwierigkeit"); compare(act.signalArguments[0][0].value, "veteran")
            compare(page.sheet, "")
            verify(Profile.act(page.profile, act.signalArguments[0][0]).ok)
            press(page, "campaign"); Input.holds = []; press(page, "top.back")     // the panel closes with "Back"
            guarded("Tafel schliessen")
            compare(page.sheet, "")
            compare(back.count, 1)
            page.locked = true
            press(page, "card.open")
            compare(go.signalArguments[go.count - 1][0], "gefecht")
        }
        function test_mapCup() {
            const page = make(maps, { profile: profileOf("turnier") })
            const act = spy(page, "act"), cup = page.profile.cup.mission
            compare(page.chosen, cup)
            press(page, "card.leaveCup")
            look(ask, "Turnier aufgeben")
            press(ask, "action.nein")
            compare(act.count, 0)
            press(page, "card.leaveCup"); Input.holds = []; press(ask, "action.ja")
            guarded("Aufgeben")
            compare(act.signalArguments[0][0].type, "turnierAufgeben")
            verify(Profile.act(page.profile, act.signalArguments[0][0]).ok)
            page.chosen = "erste-spur"
            press(page, "card.open")            // leads to the tournament, not to the briefing
            compare(page.chosen, cup)
        }
        function test_mapNewCampaign() {
            const page = make(maps, { profile: profileOf("ende") })
            const act = spy(page, "act")
            page.act.connect(action => page.profile = Profile.act(page.profile, action).profile)
            press(page, "campaign")
            look(findChild(page, "sheet"), "Feldzug")
            const first = press(page, "campaign.again")
            look(ask, "Neuer Feldzug+")
            mouseClick(stage, first.x, first.y)
            compare(act.count, 0, "Doppeltipp darf den Feldzug nicht zurücksetzen")
            press(ask, "action.ja")
            compare(act.signalArguments[0][0].type, "weiterfuehren")
            compare(page.profile.ng, 1)
            compare(page.chosen, "erste-spur")
            lookMap(page, "Runde 2")
        }

        // --- Briefing ---

        function test_briefingMissions_data() {
            const rows = []
            for (const kind of ["mitte", "ende"]) for (let from = 0; from < Missions.MISSIONS.length; from += 8) rows.push({ tag: kind + " ab " + from, kind: kind, from: from })
            return rows
        }
        function test_briefingMissions(row) {
            const page = make(briefings, { profile: profileOf(row.kind), given: { mission: Missions.MISSIONS[row.from].id } })
            for (const entry of Missions.MISSIONS.slice(row.from, row.from + 8)) {
                page.chosen = -1
                page.given = { mission: entry.id }
                lookBriefing(page, entry.id)
                for (let n = 0; n < page.figures.length; n++) {
                    if (page.figures[n].mine) continue
                    page.chosen = n
                    look(findChild(page, "figurePlate"), entry.id + ", " + page.figures[n].name)
                    within(page, "figure.facts", entry.id + ", " + page.figures[n].name)
                }
                const open = ["offen", "gewonnen"].includes(Missions.stateOf(page.profile, entry.id))
                if (open) compare(findChild(page, "begin").enabled, page.built.ok, entry.id)
                if (!page.built.ok) verify(shown(findChild(page, "notice")), entry.id + ": Grund fehlt")
            }
        }
        function test_briefingBegins() {
            const page = make(briefings, { profile: profileOf("frisch"), given: { mission: "erste-spur" } })
            const begin = spy(page, "begin"), go = spy(page, "go"), back = spy(page, "back"), pause = spy(page, "pauseRequested")
            lookBriefing(page, "erste Mission")
            press(page, "top.back"); press(page, "top.pause"); press(page, "top.area.garage"); press(page, "top.area.haendler")
            compare(back.count, 1); compare(pause.count, 1); compare(go.count, 2)
            Input.holds = []
            press(page, "begin")
            guarded("Beginnen")
            compare(begin.count, 1)
            verify(Missions.buildSetup(page.profile, "erste-spur", begin.signalArguments[0][0]).ok)
            page.locked = true
            lookBriefing(page, "laufendes Gefecht")
            press(page, "begin")
            compare(begin.count, 1)
            compare(go.signalArguments[2][0], "gefecht")
        }
        function test_briefingFigures() {
            const page = make(briefings, { profile: profileOf("ende"), given: { mission: "korvin" } })
            verify(page.figures[page.chosen].name.includes("Korvin"), "Der Boss ist nicht vorgewählt")
            const other = page.figures.findIndex((figure, n) => !figure.mine && n !== page.chosen)
            press(page, "figure." + other)
            compare(page.chosen, other)
            press(page, "figure." + other)
            compare(page.chosen, -1)
            const mine = page.figures.findIndex(figure => figure.mine)
            press(page, "figure." + mine)
            compare(page.chosen, -1)
        }
        function test_briefingTank() {
            const page = make(briefings, { profile: profileOf("spaet"), given: { mission: "erste-spur" } })
            const act = spy(page, "act"), back = spy(page, "back")
            press(page, "own.change")
            guarded("Panzer wählen")
            const sheet = findChild(page, "sheet")
            verify(sheet.item.rows.length > 8)
            for (let n = 1; n < sheet.item.rows.length; n++) verify(sheet.item.rows[n - 1].fit.share >= sheet.item.rows[n].fit.share)
            look(sheet, "Panzer, Seite 1")
            press(page, "tank.pager.next")
            look(sheet, "Panzer, Seite 2")
            press(page, "top.back")
            compare(page.sheet, "")
            compare(back.count, 0)              // closes only the panel
            press(page, "own.change")
            const other = findChild(page, "sheet").item.rows.filter(row => row.own.uid !== page.uid)[0].own.uid
            Input.holds = []
            press(page, "tank." + other)
            guarded("Panzer gewählt")
            compare(act.count, 1)
            compare(act.signalArguments[0][0].type, "waehlen"); compare(act.signalArguments[0][0].uid, other)
            const done = Profile.act(page.profile, act.signalArguments[0][0])
            verify(done.ok)
            page.profile = done.profile
            compare(page.uid, other)
            lookBriefing(page, "anderer Panzer")
        }
        function test_briefingRepair() {
            const page = make(briefings, { profile: profileOf("spaet"), given: { mission: "erste-spur" } })
            const act = spy(page, "act")
            press(page, "own.repair")
            look(findChild(page, "confirm.plate"), "Reparieren")
            press(page, "confirm.no")
            compare(act.count, 0)
            press(page, "own.repair"); Input.holds = []; press(page, "confirm.yes")
            guarded("Repariert")
            const done = Profile.act(page.profile, act.signalArguments[0][0])
            verify(done.ok, done.message)
            page.profile = done.profile
            compare(page.tank.hp, 1)
            verify(!findChild(page, "own.repair").visible)
            page.message = done.message; page.mood = "gut"
            lookBriefing(page, "nach der Reparatur")
            // With little money repairs go as far as it reaches, without money not at all
            page.profile = profileOf("mitte")
            press(page, "own.repair")
            look(findChild(page, "confirm.plate"), "Teilreparatur")
            press(page, "confirm.yes")
            const part = Profile.act(page.profile, act.signalArguments[1][0])
            verify(part.ok, part.message)
            const poor = profileOf("mitte")
            poor.money = 0
            page.profile = poor
            press(page, "own.repair")
            look(findChild(page, "confirm.plate"), "kein Geld")
            press(page, "confirm.yes")
            compare(act.count, 2)
        }
        function test_briefingAmmo() {
            const page = make(briefings, { profile: profileOf("spaet"), given: { mission: "erste-spur" } })
            const act = spy(page, "act"), go = spy(page, "go"), begin = spy(page, "begin")
            press(page, "ammo.change")
            guarded("Munition öffnen")
            const sheet = findChild(page, "sheet")
            look(sheet, "Munition, Seite 1")
            press(page, "ammo.clear")
            compare(sheet.item.used, 0)
            const id = sheet.item.kinds[0].id
            press(page, "ammo." + id + ".less")
            compare(sheet.item.used, 0)
            for (let n = 0; n < 12; n++) press(page, "ammo." + id + ".more")
            verify(sheet.item.load[id] > 0 && sheet.item.used <= sheet.item.vehicle.stats.cargo)
            compare(findChild(page, "ammo." + id + ".more").enabled, false)
            look(sheet, "volles Lager")
            const count = sheet.item.load[id]
            press(page, "ammo." + id + ".less")
            compare(sheet.item.load[id], count - 1)
            if (sheet.item.kinds.length > 8) { press(page, "ammo.pager.next"); look(sheet, "Munition, Seite 2") }
            Input.holds = []
            press(page, "ammo.done")
            guarded("Fertig")
            compare(act.signalArguments[0][0].type, "beladen")
            verify(Profile.act(page.profile, act.signalArguments[0][0]).ok)
            compare(page.pack[id], count - 1)
            press(page, "begin")
            compare(begin.signalArguments[0][0].shells[id], count - 1)
            press(page, "ammo.change"); press(page, "ammo.auto"); press(page, "ammo.done")
            verify(Object.keys(page.pack).length > 0)
            press(page, "ammo.buy")
            compare(go.signalArguments[0][0], "haendler"); compare(go.signalArguments[0][1].area, "munition")
        }
        /** "Back" and "For the trader" take the draft along, afterwards it continues in the sheet. */
        function test_briefingAmmoKeepsDraft() {
            const page = make(briefings, { profile: profileOf("spaet"), given: { mission: "erste-spur" } })
            const act = spy(page, "act"), go = spy(page, "go"), kept = spy(page, "remembered"), back = spy(page, "back")
            press(page, "ammo.change"); press(page, "ammo.clear")
            const id = findChild(page, "sheet").item.kinds[0].id
            press(page, "ammo." + id + ".more")
            press(page, "top.back")
            compare(page.sheet, ""); compare(back.count, 0)
            compare(page.pack, JSON.parse('{"' + id + '":1}'))
            compare(act.count, 1)
            press(page, "ammo.change"); press(page, "top.back")         // nothing changed, nothing reported
            compare(act.count, 1)
            press(page, "ammo.change"); press(page, "ammo." + id + ".more")
            findChild(page, "sheet").item.shopWanted()                  // the button gives way to paging here
            compare(act.count, 2); compare(page.pack[id], 2)
            compare(go.signalArguments[0][0], "haendler"); compare(go.signalArguments[0][1].area, "munition")
            const note = kept.signalArguments[kept.count - 1][0]
            compare(note.sheet, "munition")
            const again = make(briefings, { profile: profileOf("spaet"), given: Object.assign({ mission: "erste-spur" }, note) })
            compare(again.sheet, "munition"); compare(again.pack[id], 2)
        }
        /** Provided ammunition is in the sheet, even if it does not count towards the store. */
        function test_briefingLentAmmo() {
            const page = make(briefings, { profile: profileOf("ende"), given: { mission: "waldschrat" } })
            press(page, "ammo.change")
            compare(findChild(page, "ammo.lent").text, "Von der Kompanie gestellt: 2 × Brandgeschoss")
            look(findChild(page, "sheet"), "gestellte Munition")
            const plain = make(briefings, { profile: profileOf("ende"), given: { mission: "erste-spur" } })
            press(plain, "ammo.change")
            compare(findChild(plain, "ammo.lent").text, "")
        }
        function test_briefingOnlyTank() {
            const page = make(briefings, { profile: profileOf("frisch"), given: { mission: "erste-spur" } })
            const go = spy(page, "go")
            press(page, "own.change")
            verify(shown(findChild(page, "tank.only")))
            look(findChild(page, "sheet"), "ein einziger Panzer")
            press(page, "tank.shop")
            compare(page.sheet, ""); compare(go.signalArguments[0][0], "haendler"); compare(go.signalArguments[0][1].area, "panzer")
            const many = make(briefings, { profile: profileOf("spaet"), given: { mission: "erste-spur" } })
            press(many, "own.change")
            verify(!shown(findChild(many, "tank.shop")) && !shown(findChild(many, "tank.only")))
        }
        /** A half-destroyed tank is never called suitable. */
        function test_fitNeedsHealth() {
            const p = profileOf("spaet")
            for (const own of p.vehicles) {
                own.hp = 1
                const whole = Einsatz.fitOf(p, "erste-spur", own.uid, {})
                own.hp = 0.42
                const worn = Einsatz.fitOf(p, "erste-spur", own.uid, {})
                verify(worn.grade >= 2 && worn.grade >= whole.grade && worn.mark === "warn", own.type)
                verify(worn.reasons.some(reason => /42 % Zustand, repariere/.test(reason.text)), own.type)
            }
        }
        /** Bonus goals: in a running tournament its state, otherwise what was achieved before */
        function test_extraRows() {
            const p = profileOf("turnier"), id = p.cup.mission
            p.cup.extras = [true, false, true]
            const running = Einsatz.extraRows(p, Missions.briefing(p, id))
            compare(running.list.map(row => row.mark).join(), "erfuellt,verfehlt,erfuellt")
            compare(running.note, "Stand in diesem Turnier")
            verify(running.list.every(row => !row.text.includes("In jedem Gefecht")))
            p.cup = null
            compare(Einsatz.extraRows(p, Missions.briefing(p, id)).note, "gelten in jedem Gefecht")
            compare(Einsatz.extraRows(p, Missions.briefing(p, "erste-spur")).note, "Haken: schon einmal geschafft")
            compare(Einsatz.extraRows(profileOf("frisch"), Missions.briefing(profileOf("frisch"), "erste-spur")).note, "mehr Lohn und Sterne")
            // The full pay applies to the cup, before that there is the stage pay of the settlement
            const won = fight(profileOf("turnier"), id, true).given.gained.settlement
            const step = won.money.filter(row => row.label.startsWith("Etappensieg"))[0]
            if (step) fuzzyCompare(Einsatz.rewardList(profileOf("turnier"), id).stage, step.amount, 1)
            compare(Einsatz.rewardList(p, "erste-spur").stage, 0)
        }
        function test_briefingMissingAmmo() {
            const p = profileOf("mitte")
            p.vehicles[0].shells = { spreng: 2 }
            p.shells = {}
            const page = make(briefings, { profile: p, given: { mission: "erste-spur" } })
            const go = spy(page, "go")
            verify(shown(findChild(page, "ammo.missing")))
            lookBriefing(page, "leeres Lager")
            press(page, "ammo.buy")
            compare(go.signalArguments[0][1].id, "spreng")
            press(page, "ammo.change")
            look(findChild(page, "sheet"), "nichts zu laden")
            press(page, "ammo.shop")
            compare(page.sheet, ""); compare(go.count, 2)
        }
        function test_briefingFixed() {
            const cup = make(briefings, { profile: profileOf("turnier"), given: { mission: profileOf("turnier").cup.mission } })
            lookBriefing(cup, "laufendes Turnier")
            verify(shown(findChild(cup, "own.fixed")) && !shown(findChild(cup, "own.change")) && !shown(findChild(cup, "ammo.change")))
            verify(findChild(cup, "begin").enabled)
            cup.destroy()
            const loan = Missions.MISSIONS.filter(entry => Missions.variantOf(profileOf("ende"), entry).rules.vehicle !== null)[0].id
            const page = make(briefings, { profile: profileOf("ende"), given: { mission: loan } })
            lookBriefing(page, "gestellter Panzer")
            verify(shown(findChild(page, "own.fixed")) && !shown(findChild(page, "own.repair")))
        }

        // --- Evaluation ---

        function test_debriefStates_data() {
            return ["sieg", "wieder", "niederlage", "bauwerk", "abbruch", "leihe", "boss", "etappe", "pokal", "ausgeschieden", "viel"].map(tag => ({ tag: tag }))
        }
        function debriefOf(tag) {
            const mid = profileOf("mitte"), end = profileOf("ende"), cup = profileOf("turnier")
            if (tag === "sieg") return fight(profileOf("frisch"), "erste-spur", true)
            if (tag === "wieder") return fight(profileOf("spaet"), "erste-spur", true)
            if (tag === "niederlage") return fight(mid, "erste-spur", false, "panzer", { friendly: 2 })
            if (tag === "bauwerk") return fight(end, Missions.MISSIONS.filter(entry => Missions.variantOf(end, entry).builds.some(bau => bau.side === 0))[0].id, false, "bauwerk", { shots: 9, hits: 1, driven: 0 })
            if (tag === "abbruch") return fight(mid, "erste-spur", false, "aufgabe", { shots: 0, hits: 0, damage: 0, direct: 0, rounds: 1, turns: 1 })
            if (tag === "leihe") return fight(end, Missions.MISSIONS.filter(entry => Missions.variantOf(end, entry).rules.vehicle !== null)[0].id, true)
            if (tag === "boss") return fight(end, "korvin", false, "runden")
            if (tag === "etappe") return fight(cup, cup.cup.mission, true)
            if (tag === "ausgeschieden") return fight(cup, cup.cup.mission, false)
            if (tag === "pokal") {
                let last = fight(cup, cup.cup.mission, true)
                while (!last.given.gained.settlement.cup.done) last = fight(last.profile, cup.cup.mission, true)
                return last
            }
            const before = won(mid, Missions.missionById("korvin").number)
            const used = {}
            for (const shell of Shells.SHELLS.slice(1, 9)) used[shell.id] = 2
            const big = fight(before, "korvin", true, "", { extras: [true, true, true], shellsUsed: used, taken: 0, hpLeft: 42, abilities: 0 })
            verify(big.given.gained.missions.length > 2)
            return big
        }
        function test_debriefStates(row) {
            const made = debriefOf(row.tag)
            const page = make(debriefs, made)
            guarded("Auswertung öffnen")
            lookDebrief(page, row.tag)
            page.message = "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."; page.mood = "warnung"
            lookDebrief(page, row.tag + " mit Meldung")
            compare(findChild(page, "verdict").text, { sieg: "Sieg", wieder: "Sieg", leihe: "Sieg", viel: "Sieg", niederlage: "Niederlage", bauwerk: "Niederlage", boss: "Niederlage",
                abbruch: "Abgebrochen", etappe: made.given.gained.settlement.cup && made.given.gained.settlement.cup.done ? "Pokal gewonnen" : "Etappensieg", pokal: "Pokal gewonnen", ausgeschieden: "Ausgeschieden" }[row.tag])
            compare(shown(findChild(page, "advicePlate")), !made.given.won)
            const again = spy(page, "again"), on = spy(page, "proceeded"), go = spy(page, "go"), pause = spy(page, "pauseRequested")
            press(page, "top.pause")
            compare(pause.count, 1)
            Input.holds = []
            press(page, "first")
            guarded("Haupttaste")
            const onward = made.given.won && !page.underway
            compare(on.count, onward ? 1 : 0); compare(again.count, onward ? 0 : 1)
            press(page, "second")
            if (page.underway) { compare(go.signalArguments[0][0], "karte"); compare(on.count, 0) }     // proceeded() led back to the briefing
            else { compare(on.count, 1); compare(again.count, 1) }
            const fresh = page.news.filter(entry => entry.kind === "mission")
            if (row.tag === "viel" || row.tag === "sieg") verify(fresh.length > 0)
            if (fresh.length > 0) {
                press(page, "new." + fresh[0].id)
                compare(go.signalArguments[go.count - 1][0], "karte"); compare(go.signalArguments[go.count - 1][1].mission, fresh[0].id)
            }
        }
        function test_adviceFits_data() { return ["panzer", "bauwerk", "runden", "aufgabe"].map(reason => ({ tag: reason })) }
        function test_adviceFits(row) {
            const end = profileOf("ende"), seen = []
            const page = make(debriefs, fight(end, "erste-spur", false, row.tag))
            for (const entry of Missions.MISSIONS) {
                verify(["offen", "gewonnen"].includes(Missions.stateOf(end, entry.id)), entry.id)
                const one = fight(end, entry.id, false, row.tag, { shots: 12, hits: 2, friendly: 1, driven: 0, abilities: 0 })
                const words = Einsatz.adviceFor(one.profile, entry.id, one.given.result, one.given.tally, one.given.gained.settlement)
                verify(words.length > 0 && words.length <= 2, entry.id)
                if (seen.includes(words.join())) continue
                seen.push(words.join())
                page.profile = one.profile; page.given = one.given
                lookDebrief(page, entry.id + ", " + row.tag)
            }
        }

        /** Held out, but defeated nobody: the reason comes first, even if other things went wrong. */
        function test_adviceNamesMissingKill() {
            const made = fight(profileOf("ende"), "lichtung", false, "runden", { shots: 14, hits: 4, friendly: 1, kills: [] })
            const words = Einsatz.adviceFor(made.profile, "lichtung", made.given.result, made.given.tally, made.given.gained.settlement)
            verify(words[0].startsWith("Durchhalten allein genügt nicht."), words[0])
            lookDebrief(make(debriefs, made), "ohne Abschuss")
        }

        /** Whoever never fired reads no advice about ammunition. */
        function test_adviceWithoutShots() {
            const made = fight(profileOf("mitte"), "erste-spur", false, "runden", { shots: 0, hits: 0, damage: 0, direct: 0, shellsUsed: {} })
            const words = Einsatz.adviceFor(made.profile, "erste-spur", made.given.result, made.given.tally, made.given.gained.settlement).join(" ")
            verify(words.includes("keinen Schuss abgegeben"), words)
            verify(!words.includes("Standardgeschosse verschossen"), words)
            lookDebrief(make(debriefs, made), "ohne Schuss")
        }

        // --- Across the pages ---

        /** The second tap of a double tap must not hit anything consequential on the next page. */
        function test_doubleTapAcrossPages() {
            const map = make(maps, { profile: profileOf("mitte") })
            const open = press(map, "card.open"), resume = open
            map.destroy()
            const made = debriefOf("niederlage")
            const debrief = make(debriefs, made)
            const again = findChild(debrief, "first"), edge = stage.mapFromItem(again, again.width, again.height / 2)
            const retry = press(debrief, "first")
            debrief.destroy()
            const page = make(briefings, { profile: profileOf("mitte"), given: { mission: "erste-spur" } })
            const counts = ["begin", "act", "go", "back"].map(name => spy(page, name))
            for (const at of [open, resume, retry, Qt.point(edge.x - 4, edge.y)]) mouseClick(stage, at.x, at.y)
            for (const count of counts) compare(count.count, 0)
            compare(page.sheet, "")
        }
    }
}
