import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/screens/campaign"
import "../../modules/ch.paperhub.panzerschlacht/parts/FieldMath.mjs" as Geo
import "../../modules/ch.paperhub.panzerschlacht/parts/campaign/gefecht.mjs" as Words
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/ai.mjs" as Ai
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/missions.mjs" as Missions
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/battle.mjs" as Battle
import "data/eisenwall-gefecht.mjs" as Lage

// Battle of the campaign with real missions: content, all buttons, double tap, text size, nothing truncated or overlapping.
Item {
    id: stage
    width: 2160; height: 1620

    // connects the page to a battle, as briefly as possible
    ModalDialog { id: ask; anchors.fill: parent; z: 10 }
    Component {
        id: maker
        MissionScreen {
            id: page
            dialog: ask
            property var battle
            property var calls: []
            function note(name, value) { calls = calls.concat([[name, value]]) }
            function tell(answer) { notice = answer.ok ? "" : answer.message; refresh() }
            function refresh() {
                view = battle.view(); terrain = battle.terrain(); preview = battle.preview(); reach = battle.reachable()
                over = view.phase === "ende"
            }
            forecast: x => battle.forecast(x)
            onAimed: angle => { note("aimed", angle); tell(battle.aim(angle)) }
            onPowered: power => { note("powered", power); tell(battle.charge(power)) }
            onLoaded: id => { note("loaded", id); tell(battle.load(id)) }
            onDriveRequested: x => { note("drive", x); tell(battle.drive(x)) }
            onAbilityUsed: kind => { note("ability", kind); tell(battle.useAbility(kind)) }
            onFire: turn => { note("fire", turn); tell(battle.fire(turn)) }
            onTurnEnded: turn => { note("end", turn); tell(battle.endTurn(turn)) }
            onProceeded: note("proceeded")
            onSurrendered: note("surrendered")
            onRulesRequested: note("rules")
            onSettingsRequested: note("settings")
            onPauseRequested: note("pause")
        }
    }

    TestCase {
        id: test
        name: "EisenwallGefecht"
        when: windowShown
        property var page: null
        readonly property var profiles: ({ fresh: Lage.fresh(), midway: Lage.midway(), hirsch: Lage.late("hirsch"), gewitter: Lage.late("gewitter"), wide: Lage.wide("wisent") })

        function init() { failOnWarning(/.*/); Input.holds = [] }
        function cleanup() { ask.close(); if (page) page.destroy(); page = null }
        // Otherwise Qt 6.10 accesses already released memory on quitting
        function cleanupTestCase() { gc(); wait(300) }
        function reply(id) { verify(ask.visible); mouseClick(findChild(ask, "action." + id)); verify(!ask.visible) }

        function show(battle) {
            if (page) page.destroy()
            page = createTemporaryObject(maker, stage, { battle: battle, view: battle.view(), terrain: battle.terrain(), reach: battle.reachable(), preview: battle.preview(), over: battle.view().phase === "ende" })
            verify(page)
            wait(20)
            return page
        }
        function open(profile, mission, round) {
            const battle = mission === "voll" ? Lage.crowd(profiles[profile], 7) : Lage.open(profiles[profile], mission, 7)
            if (round) Lage.play(battle, Ai.createBrain(), view => view.round > round)
            return show(battle)
        }
        function see(name) { const item = findChild(page, name); verify(item, name); return item }
        function seen(item) {
            for (let up = item; up && up !== stage; up = up.parent) if (!up.visible || up.opacity === 0) return false
            return true
        }
        function press(name) { const key = see(name); verify(seen(key), name + " ist nicht zu sehen"); mouseClick(findChild(key, "tap") || key) }
        function names() { return page.calls.map(call => call[0]).join() }
        function me() { return page.battle.view().tanks.filter(tank => tank.own)[0] }
        function each(item, visit) {
            if (!item.visible || item.opacity === 0) return
            visit(item)
            for (const child of item.children) each(child, visit)
        }
        // texts and tap areas of a part: large enough, not truncated, within the part, texts not on top of each other
        function look(root, where) {
            waitForPolish(stage.Window.window)
            const boxes = []
            each(root, item => {
                if (item.containsPress !== undefined && item.objectName === "tap") verify(item.width >= 96 && item.height >= 96, where + ": Tippfläche " + item.width + " × " + item.height)
                if (item.contentWidth === undefined || !item.text) return
                const quote = where + ": «" + item.text + "» "
                verify(item.fontInfo.pixelSize >= 28, quote + "ist nur " + item.fontInfo.pixelSize + " hoch")
                verify(!item.truncated, quote + "ist gekürzt")
                verify(item.contentWidth <= item.width + 1, quote + "braucht " + Math.round(item.contentWidth) + ", Platz " + Math.round(item.width))
                verify(item.contentHeight <= item.height + 14, quote + "braucht " + Math.round(item.contentHeight) + " Höhe, Platz " + Math.round(item.height))
                verify(!/[ß!]|undefined|NaN|null/.test(item.text), quote + "enthält Verbotenes")
                const left = item.horizontalAlignment === Text.AlignHCenter ? (item.width - item.contentWidth) / 2 : item.horizontalAlignment === Text.AlignRight ? item.width - item.contentWidth : 0
                const top = item.verticalAlignment === Text.AlignTop ? 0 : (item.height - item.contentHeight) / 2
                const box = root.mapFromItem(item, left, top + item.contentHeight * 0.15, item.contentWidth, item.contentHeight * 0.7)
                verify(box.x >= -1 && box.x + box.width <= root.width + 1 && box.y >= -4 && box.y + box.height <= root.height + 1, quote + "ragt hinaus")
                for (const other of boxes) {
                    verify(box.x >= other.x + other.width - 1 || other.x >= box.x + box.width - 1 || box.y >= other.y + other.height - 1 || other.y >= box.y + box.height - 1,
                        quote + "liegt auf «" + other.text + "»")
                }
                boxes.push({ x: box.x, y: box.y, width: box.width, height: box.height, text: item.text })
            })
            verify(boxes.length > 0, where + " ist leer")
        }
        function lookAll(where) { look(see("head"), where + ", Kopf"); look(see("console"), where + ", Pult") }

        // --- Content ---

        function test_01_everyMission_data() {
            const rows = []
            for (let i = 0; i < Missions.MISSIONS.length; i += 10) rows.push({ tag: "ab " + i, from: i })
            return rows
        }
        function test_01_everyMission(data) {
            Missions.MISSIONS.slice(data.from, data.from + 10).forEach((mission, i) => {
                if (mission.stages !== null) return
                const profile = ["fresh", "midway", "hirsch", "gewitter", "wide"][i % 5]
                open(profile, mission.id, 0)
                lookAll(profile + "/" + mission.id)
                compare(see("goal.text").text, page.view.goal.text)
                page.show("auftrag")
                look(see("sheet").item, mission.id + ", Auftrag")
                compare(see("order.goal").text, page.view.goal.text)
                const kills = see("order.kills")
                compare(kills.visible, mission.goal.rounds !== undefined, mission.id)
                if (kills.visible) compare(kills.text, "Besiege mindestens einen Gegner.")
                page.show("einheiten")
                for (const tank of page.view.tanks) {
                    if (tank.incoming) continue
                    see("sheet").item.index = tank.id
                    look(see("sheet").item, mission.id + ", " + tank.name)
                    const about = see("about"), plate = see("details")
                    verify(plate.mapFromItem(about, 0, about.height).y <= plate.height - 20, tank.name + " hat zu viel Text")
                }
            })
        }
        function test_02_course_data() {
            return [{ tag: "frisch", profile: "fresh", mission: "zwei-am-hang" }, { tag: "mitte", profile: "midway", mission: "lichtung" }, { tag: "spaet", profile: "hirsch", mission: "letzte-linie" },
                { tag: "nacht", profile: "gewitter", mission: "altes-moor" }, { tag: "breit", profile: "wide", mission: "ruinenkoenig" }, { tag: "korvin", profile: "wide", mission: "korvin" }]
        }
        // several rounds: every own turn, then every step of the opponents
        function test_02_course(data) {
            open(data.profile, data.mission, 0)
            const brain = Ai.createBrain()
            for (let round = 1; round <= 4 && page.view.phase === "zug"; round++) {
                Lage.play(page.battle, brain, view => view.round > round)
                page.refresh()
                lookAll(data.tag + " Runde " + round)
                if (page.over) break
                page.battle.endTurn(page.view.turn)
                page.refresh()
                Lage.foesAct(page.battle, brain, report => {
                    page.refresh()
                    lookAll(data.tag + " Runde " + round + ", " + report.kind)
                    if (!page.over && page.foesTurn) {
                        verify(!seen(see("fire")) && !seen(see("end")))
                        verify(seen(see("pause")))
                    }
                    return false
                })
                page.refresh()
                page.show("einheiten")
                for (const tank of page.view.tanks) if (!tank.incoming) { see("sheet").item.index = tank.id; look(see("sheet").item, data.tag + ", " + tank.name) }
                page.show("auftrag")
                look(see("sheet").item, data.tag + ", Verlauf")
                page.sheet = ""
            }
        }
        function test_03_fullField() {
            open("wide", "voll", 0)
            lookAll("volles Feld")
            page.show("einheiten")
            look(see("sheet").item, "acht Einheiten")
            page.sheet = ""
            page.battle.endTurn(page.view.turn); page.refresh()
            verify(page.foesTurn)
            page.thinking = true
            lookAll("volles Feld, Gegner")
            verify(see("foe.3"))
        }

        // --- Buttons of the desk ---

        function test_10_aim() {
            open("fresh", "zwei-am-hang", 0)
            const angle = me().angle, power = me().power
            press("angle.more10"); compare(me().angle, angle + 10)
            press("angle.less10"); compare(me().angle, angle)
            press("angle.flip"); compare(me().angle, 180 - angle)
            press("angle.flip")
            const minus = see("power").children, x = see("power")
            mouseClick(x, x.width - 40, 50); compare(me().power, power + 1)
            mouseClick(x, 40, 50); compare(me().power, power)
            const turn = see("angle")
            mouseClick(turn, turn.width - 40, 50); compare(me().angle, angle + 1)
            mouseClick(turn, 40, 50); compare(me().angle, angle)
        }
        function test_11_drive() {
            open("fresh", "zwei-am-hang", 0)
            compare(me().ap, 3)
            const x = me().x
            press("drive.right")
            verify(me().x > x)
            compare(me().ap, 2)
            compare(page.rightTrip.ap, 0)       // the remaining metres are paid for
            verify(/bezahlt/.test(see("drive.note").text))
            press("drive.left")
            verify(Math.abs(me().x - x) < 3)
        }
        function test_12_fire() {
            open("fresh", "zwei-am-hang", 0)
            press("fire")
            verify(page.armed)
            verify(!seen(see("fire")))
            look(see("console"), "scharf")
            press("fire.cancel")
            verify(!page.armed)
            press("fire"); press("angle.more10")
            verify(!page.armed, "eine Änderung entschärft")
            press("fire"); press("fire.confirm")
            compare(names().split(",").filter(name => name === "fire").length, 1)
            compare(me().ap, 1)
            verify(!seen(see("fire")))
            verify(see("fire.why").text !== "")
            look(see("console"), "nach dem Schuss")
            compare(see("end").tone, "gold")
            press("end")                        // nothing more possible, so without a confirmation question
            verify(!ask.visible)
            verify(/end$/.test(names()))
            verify(page.foesTurn)
        }
        function test_12b_direct() {
            open("hirsch", "letzte-linie", 0)
            page.direct = true
            press("fire")
            compare(names(), "fire")
            verify(!page.armed && !seen(see("fire.confirm")))
        }
        // One tap switches to the secondary weapon and back to the same shell, an armed shot is disarmed in the process.
        function test_12c_swap() {
            open("hirsch", "letzte-linie", 0)
            verify(me().weapon !== null)
            page.loaded("spreng")
            press("fire"); verify(page.armed)
            press("swap")
            verify(!page.armed)
            compare(me().ammo, "neben")
            verify(Input.holds.includes(300))
            compare(findChild(see("swap"), "tap").parent.text, "Zur\nHauptwaffe")
            look(see("console"), "Nebenwaffe gewählt")
            press("swap"); compare(me().ammo, "spreng")
            // After the main weapon's shot the button leads, it stays in its place.
            press("fire"); press("fire.confirm")
            if (me().ap >= me().weapon.ap && !page.over) {
                compare(see("swap").tone, "gold")
                verify(/Nebenwaffe kann noch/.test(see("result").text))
                look(see("console"), "Hauptwaffe leer geschossen")
                press("swap"); press("fire"); press("fire.confirm")
                compare(names().split(",").filter(name => name === "fire").length, 2)
            }
        }
        function test_12d_swapWithoutWeapon() {
            open("fresh", "zwei-am-hang", 0)
            compare(me().weapon, null)
            verify(!seen(see("swap")))
        }
        // The flamethrower only allows half power. Back on the main weapon the old one applies again, unless someone changed it.
        function test_12e_swapKeepsPower() {
            const p = Lage.late("hirsch")
            p.vehicles.forEach(own => { own.loadout = Object.assign({}, own.loadout, { neben: Array.isArray(own.loadout.neben) ? ["flammenwerfer"] : "flammenwerfer" }) })
            show(Lage.open(p, "letzte-linie", 7))
            compare(me().weapon.maxPower, 50)
            page.powered(80)
            press("swap"); compare(me().power, 50)
            press("swap"); compare(me().power, 80)
            press("swap"); page.powered(40)
            press("swap"); compare(me().power, 40)
        }
        // The last shot of the secondary weapon and the way via the shell tray keep shell and power as well.
        function test_12g_emptySecond() {
            const p = Lage.late("hirsch")
            p.vehicles.forEach(own => { own.loadout = Object.assign({}, own.loadout, { neben: Array.isArray(own.loadout.neben) ? ["flammenwerfer"] : "flammenwerfer" }) })
            show(Lage.open(p, "letzte-linie", 7))
            page.pick("spreng"); page.powered(80)
            press("swap"); compare(me().power, 50)
            press("ammo"); press("tile.standard"); compare(me().power, 80); press("tile.spreng"); press("tray.close")
            const raw = JSON.parse(page.battle.serialize()), own = raw.data.state.units[me().id]
            own.stock.neben = 1
            let h = 0x811c9dc5
            const text = JSON.stringify(raw.data)
            for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
            raw.check = h >>> 0
            const battle = Battle.restoreBattle(JSON.stringify(raw))
            verify(battle !== null)
            show(battle)
            compare(me().weapon.left, 1)
            press("swap"); compare([me().ammo, me().power], ["neben", 50])
            page.stage = 1                      // as in the game: the shot plays out, then the page is free again
            page.fire(page.view.turn)
            compare(me().weapon.left, 0)
            page.stage = 0
            verify(!page.over && !page.foesTurn)
            tryCompare(page, "owed", false)
            compare([me().ammo, me().power], ["spreng", 80])
            compare(page.cannon.ammo, "spreng")
            compare(see("swap").enabled, false)
        }
        function test_12f_swapWords() {
            const tank = (ammo, stock, main, left) => ({ ammo: ammo, stock: Object.assign({ neben: left }, stock), shot: { ready: main }, weapon: { left: left, ready: left > 0 } })
            compare(Words.swapOf({ weapon: null }, ""), null)
            compare(Words.swapOf(tank("standard", { standard: 5 }, true, 0), "").open, false)
            compare(Words.swapOf(tank("neben", { standard: 5, spreng: 2 }, true, 3), "spreng").id, "spreng")
            compare(Words.swapOf(tank("neben", { standard: 5, spreng: 0 }, true, 3), "spreng").id, "standard")
            compare(Words.swapOf(tank("neben", { standard: 0, spreng: 2 }, true, 3), "").id, "spreng")
            compare(Words.swapOf(tank("neben", { standard: 0 }, false, 3), "").open, false)
        }
        function test_13_endAsks() {
            open("hirsch", "letzte-linie", 0)
            press("end")
            verify(ask.visible)
            verify(Input.holds.includes(500))
            look(ask, "Rückfrage")
            reply("nein")
            compare(names(), "")
            press("end"); reply("ja")
            compare(names(), "end")
            verify(page.foesTurn)
        }
        function test_14_arsenal() {
            open("hirsch", "letzte-linie", 0)
            press("ammo")
            const tray = see("tray").item
            look(tray, "Geschosse 1")
            press("tile.spreng"); compare(me().ammo, "spreng")
            press("tile.neben"); compare(me().ammo, "neben")
            look(tray, "Nebenwaffe")
            press("tray.next"); look(tray, "Geschosse 2")
            press("tile.brand"); compare(me().ammo, "brand")
            press("tray.back")
            const before = names(); press("tile.standard"); press("tile.standard")
            compare(names(), before + ",loaded")
            press("tray.close"); compare(page.tray, "")
        }
        function test_15_abilities() {
            open("gewitter", "eiskoloss", 0)
            press("skills")
            look(see("tray").item, "Fähigkeiten")
            press("tray.use"); compare(names(), "")         // nothing selected yet
            const kind = me().abilities.filter(entry => entry.ready)[0]
            press("tile." + kind.kind)
            compare(names(), "")
            look(see("tray").item, "gewählt")
            press("tray.use")
            compare(names(), "ability"); compare(page.tray, "")
            compare(me().ap, 4 - kind.ap)
            press("skills"); press("tray.close"); compare(page.tray, "")
        }
        function test_16_head() {
            open("midway", "torwart", 0)
            press("foes.open"); compare(page.sheet, "einheiten")
            press("unit." + me().id); look(see("sheet").item, "eigener Panzer")
            press("foes.close"); compare(page.sheet, "")
            press("order.open"); press("settings.open"); compare(names(), "settings"); page.calls = []
            press("rules.open"); compare(names(), "rules")
            press("surrender")
            look(ask, "Aufgeben")
            reply("nein"); compare(page.sheet, "auftrag")
            press("surrender"); reply("ja"); compare(names(), "rules,surrendered")
            page.sheet = ""
            press("pause"); compare(names(), "rules,surrendered,pause")
        }
        function test_17_fieldOpensFoe() {
            open("midway", "torwart", 0)
            const foe = page.view.tanks.filter(tank => tank.side === 1)[0]
            mouseClick(see("field"), foe.x * 2, foe.y * 2 - 40)
            compare(page.sheet, "einheiten"); compare(page.picked, foe.id)
            verify(see("weakness.text").text !== "")
            compare(names(), "")
        }
        function test_18_dragDrives() {
            open("fresh", "zwei-am-hang", 0)
            const x = me().x * 2, y = me().y * 2 - 30, field = see("field")
            mousePress(field, x, y); mouseMove(field, x + 60, y); mouseMove(field, x + 120, y)
            verify(page.ghost >= 0)
            tryCompare(field, "fare", "1 AP")       // cost only once the finger rests
            look(see("console"), "Fahrt gezogen")
            mouseRelease(field, x + 120, y)
            compare(names(), "drive")
            compare(page.ghost, -1)
        }
        // The drive is only recalculated once the finger rests, and no longer on release
        function test_19_dragReckonsOnce() {
            open("fresh", "zwei-am-hang", 0)
            let asked = 0
            const battle = page.battle, field = see("field"), x = me().x * 2, y = me().y * 2 - 30
            page.forecast = at => { asked++; return battle.forecast(at) }
            asked = 0
            mousePress(field, x, y)
            let steps = 0, last = -1
            for (let dx = 4; dx <= 120; dx += 2) {
                mouseMove(field, x + dx, y)
                if (page.ghost !== last) { steps++; last = page.ghost }
            }
            compare(asked, 0, "während des Ziehens")
            verify(steps < 26, "das Ziel springt " + steps + " mal")
            tryVerify(() => page.ahead !== null)
            compare(asked, 1)
            compare(page.ahead.x, Math.round(page.ghost))
            mouseMove(field, x + 90, y); mouseMove(field, x + 2, y)      // withdrawn
            compare(page.ghost, -1); compare(page.ahead, null)
            mouseMove(field, x + 110, y)
            asked = 0
            mouseRelease(field, x + 110, y)
            compare(page.ahead, null)
            wait(180)
            verify(asked <= 2, "nach dem Loslassen rechnen nur noch die beiden Pfeiltasten, nicht " + asked)
            compare(page.ahead, null)
        }
        // angle and power change nothing about the consequences of the arrow keys
        function test_19_aimingSparesTrips() {
            open("fresh", "zwei-am-hang", 0)
            let asked = 0
            const battle = page.battle
            page.forecast = at => { asked++; return battle.forecast(at) }
            asked = 0
            press("angle.more10"); press("angle.flip")
            mouseClick(see("power"), see("power").width - 40, 50)
            compare(asked, 0)
            const right = page.rightTrip.x
            press("drive.right")
            verify(asked > 0); verify(page.rightTrip.x > right)
        }

        // --- Locked times ---

        function test_20_foesTurn() {
            open("hirsch", "letzte-linie", 0)
            page.battle.endTurn(page.view.turn); page.refresh()
            verify(page.foesTurn)
            for (const name of ["order.open", "foes.open"]) mouseClick(see(name))
            const desk = see("console")
            for (let x = 60; x < 1960; x += 90) for (const y of [60, 200, 330]) mouseClick(desk, x, y)
            const field = see("field"), own = me()
            mouseClick(field, own.x * 2, own.y * 2 - 30)
            compare(names(), ""); compare(page.sheet, ""); compare(page.tray, "")
            press("pause"); compare(names(), "pause")
        }
        function test_21_shotInSteps() {
            open("hirsch", "letzte-linie", 0)
            const before = { view: page.view, reach: page.reach }, points = see("own.points").text, ap = see("ap").text
            page.before = before; page.stage = 1
            page.battle.fire(page.view.turn); page.refresh()
            compare(see("ap").text, ap)     // the result does not give itself away
            compare(see("own.points").text, points)
            press("pause"); compare(names(), "pause")
            mouseClick(see("console"), 1990, 260); compare(names(), "pause")
            // All controls look as before the shot and accept nothing
            for (const name of ["order.open", "foes.open", "drive.left", "drive.right", "angle.more10", "fire", "end"]) {
                verify(see(name).enabled, name)
                mouseClick(see(name))
            }
            compare(names(), "pause"); compare(page.sheet, ""); verify(!ask.visible)
            page.stage = 0
            verify(see("ap").text !== ap)
            lookAll("nach dem Schuss")
        }
        function test_22_over() {
            for (const mission of ["zwei-am-hang", "letzte-linie"]) {
                const battle = Lage.open(profiles.hirsch, mission, 7)
                Lage.play(battle, Ai.createBrain(), () => false)
                compare(battle.view().phase, "ende")
                show(battle)
                lookAll(mission + ", Ende")
                verify(!seen(see("end")) && !seen(see("fire")))
                press("order.open"); verify(!see("surrender").visible); press("order.close")
                press("foes.open"); press("foes.close")
                press("proceed"); compare(names(), "proceeded")
            }
        }

        // --- Panels ---

        // words and direction of the bars as in garage and workshop
        function test_23_foeRows() {
            open("gewitter", "eiskoloss", 0)
            page.show("einheiten")
            const sheet = see("sheet").item, tank = page.view.tanks.filter(entry => entry.boss !== null)[0]
            sheet.index = tank.id
            const rows = sheet.rowsOf(Object.assign({}, tank, { spread: 0.2 })), poor = sheet.rowsOf(Object.assign({}, tank, { spread: 3.4 }))
            compare(rows.map(row => row.label).join(), "Lebenspunkte,Panzerung,Schaden,Aktionspunkte,Fahrweite,Streuung")
            compare(rows[5].share, 1); verify(poor[5].share < 0.1)
            const plate = see("details"), about = see("about")
            verify(plate.height <= 1250)
            verify(plate.height - plate.mapFromItem(about, 0, about.height).y < 60, "die Tafel endet mit dem Inhalt")
        }
        // the label of the reinforcements keeps its distance from the button next to it
        function test_24_waveKeepsOff() {
            let seenOne = 0
            for (const mission of Missions.MISSIONS) {
                if (mission.stages !== null || !["ueberleben", "verteidigen"].includes(mission.goal.kind)) continue
                open("hirsch", mission.id, 0)
                const view = page.battle.view(), badge = see("wave")
                page.view = Object.assign({}, view, { goal: Object.assign({}, view.goal, { now: 10, need: 13 }), next: { inRounds: 9, text: "" } })
                waitForPolish(stage.Window.window)
                verify(badge.width >= badge.implicitWidth, mission.id + ": Schild gekürzt, " + badge.width + " von " + badge.implicitWidth)
                verify(see("head").mapFromItem(badge, badge.width, 0).x <= see("order.open").x - 12, mission.id)
                seenOne++
            }
            verify(seenOne > 3)
        }
        // Rounds survived, kill missing: desk, header and panel say so, and everything has room. The deadline is one round short here.
        function test_26_overdue_data() {
            return Missions.MISSIONS.filter(entry => entry.goal.rounds !== undefined).map(entry => ({ tag: entry.id }))
        }
        function test_26_overdue(data) {
            const profile = JSON.parse(JSON.stringify(profiles.hirsch))
            for (const entry of Missions.MISSIONS) if (entry.id !== data.tag) profile.missions[entry.id] = { tries: 1, wins: 1, stars: 3, extras: [true, true, true], best: { turns: 9, hits: 50, taken: 20 } }
            const made = Missions.buildSetup(profile, data.tag, null)
            verify(made.ok, made.reason)
            const setup = JSON.parse(JSON.stringify(made.setup))
            setup.goal.rounds = 1
            const battle = Battle.createBattle(setup, 7)
            verify(battle)
            battle.endTurn(battle.view().turn)
            Lage.foesAct(battle, Ai.createBrain(), null)
            show(battle)
            compare(page.view.phase, "zug"); compare(page.view.round, 2)
            verify(see("result").text.startsWith("Du hast durchgehalten, aber dir fehlt noch ein Abschuss."), see("result").text)
            verify(see("goal.text").text.endsWith("esiege noch einen Gegner.") || see("goal.text").text === "Besiege jetzt noch einen Gegner.", see("goal.text").text)
            lookAll(data.tag)
            page.show("auftrag")
            look(see("sheet").item, data.tag + ", Auftrag")
            compare(see("order.end").text, "Runde 2 von 24. Danach ist das Gefecht verloren.")
            const goal = page.view.goal
            page.view = Object.assign({}, page.view, { goal: Object.assign({}, goal, { kills: Object.assign({}, goal.kills, { now: 1 }) }) })
            compare(see("order.end").text, "Runde 2 von 24. Danach ist das Gefecht vorbei.")
        }
        // flags of the buildings stay clear of labels
        function test_25_flagsStayFree() {
            for (const mission of ["archiv", "letzte-linie"]) {
                open("hirsch", mission, 0)
                const field = see("field"), view = page.view
                view.tanks.forEach(tank => {
                    const flag = Geo.flagBox(tank)
                    if (!flag) return
                    field.tags.forEach((tag, i) => verify(tag[2] === 0 || !Geo.covered(tag, [flag]), mission + ": Schild " + view.tanks[i].name + " auf der Fahne von " + tank.name))
                })
            }
        }

        // --- Double tap ---

        // A second tap at the same spot triggers no other intention, unless input was blocked in between
        function test_30_doubleTap_data() {
            return ["fire", "end", "ammo", "swap", "skills", "drive.left", "drive.right", "angle.flip", "order.open", "foes.open", "pause"].map(name => ({ tag: name, key: name }))
        }
        function test_30_doubleTap(data) {
            for (const armed of [false, true]) {
                open("hirsch", "letzte-linie", 0)
                if (armed) { if (data.key === "fire") continue; page.armed = true }
                twice(data.key)
                ask.close()
            }
        }
        function test_31_doubleTapElsewhere() {
            for (const name of ["fire.confirm", "fire.cancel"]) { open("hirsch", "letzte-linie", 0); page.armed = true; twice(name) }
            for (const name of ["tray.close", "tray.next", "tile.spreng", "tile.neben"]) { open("hirsch", "letzte-linie", 0); page.tray = "geschoss"; twice(name) }
            for (const name of ["tray.close", "tray.use", "tile.drohne"]) {
                open("hirsch", "letzte-linie", 0); page.tray = "faehigkeit"
                if (name === "tray.use") see("tray").item.chosen = "drohne"
                twice(name)
            }
            for (const name of ["foes.close", "order.close", "surrender"]) {
                open("hirsch", "letzte-linie", 0)
                page.show(name === "foes.close" ? "einheiten" : "auftrag")
                twice(name)
                ask.close()
            }
        }
        function state() { return [page.sheet, page.tray, page.armed, ask.visible].join("|") }
        function twice(name) {
            const key = see(name), spot = stage.mapFromItem(key, key.width / 2, key.height / 2)
            Input.holds = []
            mouseClick(stage, spot.x, spot.y)
            const calls = page.calls.length, last = calls ? page.calls[calls - 1][0] : "", then = state()
            if (Input.holds.length > 0) return
            mouseClick(stage, spot.x, spot.y)
            for (const call of page.calls.slice(calls)) compare(call[0], last, name + ": zweiter Tipp meldet etwas anderes")
            compare(state(), then, name + ": zweiter Tipp ändert die Ansicht")
        }

        // --- Texts ---

        function test_40_words() {
            compare(Words.apText(0), "frei"); compare(Words.apText(2), "2 AP")
            compare(Words.count(1, "Zug", "Züge"), "1 Zug")
            const battle = Lage.open(profiles.hirsch, "letzte-linie", 7), view = battle.view()
            compare(Words.recapOf(view), "")
            compare(Words.canStill(Words.ownOf(view)), "mit Hauptwaffe und Nebenwaffe schiessen")
            verify(Words.intentOf(view, 2).length > 0)
            compare(Words.turnsOf(view).length, view.order.length - 1)
        }
    }
}
