import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/parts/FieldMath.mjs" as Geo
import "../../modules/ch.paperhub.panzerschlacht/parts/ui.mjs" as Ui
import "../../modules/ch.paperhub.panzerschlacht/rules/arsenal.mjs" as Arsenal
import "../../modules/ch.paperhub.panzerschlacht/rules/ballistics.mjs" as Flight
import "../../modules/ch.paperhub.panzerschlacht/rules/lands.mjs" as Lands
import "../../modules/ch.paperhub.panzerschlacht/rules/match.mjs" as Duel
import "../../modules/ch.paperhub.panzerschlacht/rules/tanks.mjs" as Tanks
import "../../modules/ch.paperhub.panzerschlacht/rules/terrain.mjs" as Ground
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vault.mjs" as Vault

// IRON WALL in the real shell, operated only by tapping and dragging. The window is upright like the
// tablet, so the game appears rotated, and half as large.
// The test calculates target values with the rules, they are set
// on the playing field and with the slider.
Item {
    width: 810; height: 1080

    ShellCase {
        id: suite
        name: "Eisenwall"
        readonly property string code: "ch.paperhub.panzerschlacht"
        function cleanupTestCase() { gc(); wait(300) }
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.panzerschlacht/")
        readonly property var store: Modules.storage(code)
        readonly property var game: stage ? stage.game : null
        readonly property string wide: "WWWWWWWWWWWWWW"
        Component { id: sack; QtObject { property list<string> of } }       // a list that is not a JavaScript array, as from C++
        games: [Modules.module(nordlot), {
            id: code, title: "EISENWALL", subtitle: "Artillerie-Duell und Feldzug", description: "Zwei Panzer, ein zerstörbares Schlachtfeld.",
            version: "1.3.0", players: "1–2", landscape: true, slots: true, ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.svg"
        }]

        // --- Paths ---

        function wishes(more) {
            return Object.assign({ names: ["Anna", "Björn"], tanks: ["keiler", "keiler"], colors: ["rot", "blau"], emblems: ["baer", "adler"],
                land: "huegel", rounds: 1, first: 0, wind: 1, scarce: false, skills: true, ammo: Ui.AMMO_ORDER, preview: true, show: "still" }, more || {})
        }
        function openSetup() { tap("card.new", card(code)); page("home"); tap("home.duel"); page("setup") }
        // starts a match with saved settings and a fixed battlefield
        function begin(more, seed) {
            store.values = wishes(more)
            openSetup()
            game.seed = seed || 4711
            tap("setup.begin")
            page("battle")
        }
        function resume() { tap("card.resume", card(code)); settle() }
        // new program start on the saved state
        function reopen() { boot(); resume() }
        function me() { return game.view.tanks[game.view.active] }
        function foe() { return game.view.tanks[1 - game.view.active] }
        function stored() { return Duel.restoreMatch(Vault.readSave(store.payload, Vault.SAVE_SCHEMA, "").duel) }
        // timer that saves angle, power and ammunition with a delay
        function later() { return Array.from(game.resources).find(item => item.objectName === "later") }

        // --- Operating ---

        // point on the field in this direction from the turret, within the picture and not on the own tank
        function spotFor(angle) {
            const t = Geo.turretOf(me()), a = angle * Math.PI / 180
            for (let r = 420; r > 60; r -= 10) {
                const x = t.x + r * Math.cos(a), y = t.y - r * Math.sin(a)
                if (x > 10 && x < 2150 && y > 10 && y < 1030 && !Geo.grabs(me(), x, y) && y < 2 * Geo.groundBelow(game.terrain.columns, x / 2, 0)) return Qt.point(x, y)
            }
            fail("kein Platz für " + angle + " Grad")
        }
        function drawField(points, stay) {
            settle()
            const field = see("field", stage.game)
            mousePress(field, points[0].x, points[0].y)
            for (let i = 1; i < points.length; i++) mouseMove(field, points[i].x, points[i].y)
            const last = points[points.length - 1]
            if (!stay) mouseRelease(field, last.x, last.y)
        }
        function aimAt(angle) {
            if (me().angle === angle) return
            const from = Math.abs(angle - 90) < 45 ? angle + 20 : angle < 90 ? angle + 25 : angle - 25
            drawField([spotFor(from), spotFor((from + angle) / 2), spotFor(angle)])
            // The finger is accurate to one degree, the buttons do the rest.
            for (let guard = 0; me().angle !== angle && guard < 3; guard++) {
                const steeper = angle <= 90 ? angle > me().angle : angle < me().angle
                tap(steeper ? "angle.more" : "angle.less")
            }
            compare(me().angle, angle)
        }
        function chargeTo(power) {
            settle()
            if (Math.abs(me().power - power) > 3) slideTo(power)
            // As with the angle: at the handle small movements change nothing, the buttons do the rest.
            for (let guard = 0; me().power !== power && guard < 4; guard++) tap(me().power < power ? "power.more" : "power.less")
            compare(me().power, power)
        }
        function slideTo(power) {
            const slider = see("power.slider", stage.game), y = 48
            mousePress(slider, slider.place(me().power), y)
            mouseMove(slider, slider.place((me().power + power) / 2), y)
            mouseMove(slider, slider.place(power), y)
            mouseRelease(slider, slider.place(power), y)
        }
        function fire() {
            tap("fire")
            tap("fire.confirm")
            settle()
        }
        function driveBy(way) {
            const x = 2 * me().x, y = 2 * me().y - 24
            drawField([Qt.point(x, y), Qt.point(x + way, y), Qt.point(x + 2 * way, y)])
        }
        function pickAmmo(id) {
            if (me().ammo === id) return
            tap("ammo")
            tap("ammo." + id)
            compare(me().ammo, id)
            tap("tray.close")
        }
        function useSkill(id) {
            tap("skills")
            tap("skill." + id)
            tap("tray.use")
            compare(find("tray.close"), null)
        }

        // area of a button in the picture and all buttons that a tap there could hit
        function placeOf(name) { const item = see(name, topmost()); return item.mapToItem(stage, 0, 0, item.width, item.height) }
        function keysAt(spot) {
            const list = []
            settle()
            const top = topmost(), close = find("tray.close", top), over = close ? close.parent : top      // the panel covers the whole desk
            eachVisible(over, item => {
                if (item.objectName !== "tap" || !item.enabled || item.width === 0) return
                const r = item.mapToItem(stage, 0, 0, item.width, item.height)
                if (r.x + 1 < spot.x + spot.width && spot.x + 1 < r.x + r.width && r.y + 1 < spot.y + spot.height && spot.y + 1 < r.y + r.height) list.push(item.parent.objectName)
            })
            return list
        }
        // Taps and checks: afterwards there is no button with a different effect at the same spot.
        function tapOnce(name) {
            const spot = placeOf(name)
            tap(name)
            compare(keysAt(spot), [], "zweiter Tipp nach " + name)
        }

        // "Back" is at the same place on every page: afterwards only "Back" may be there again,
        // and the block after the change catches the second tap.
        function tapBack(name, next) {
            const spot = placeOf(name)
            Input.holds = []
            tap(name)
            compare(keysAt(spot), next, "an der Stelle von " + name)
            verify(Input.holds.some(ms => ms >= 500), "keine Sperre nach " + name)
        }

        // best shot with the selected ammunition: { angle, power, score }, score from 1000 = direct hit
        function solve() {
            const view = game.view, by = view.active, land = Lands.landById(view.land), ammo = Arsenal.ammoById(me().ammo)
            const world = Flight.makeWorld(Ground.createTerrain(game.terrain.columns, land), view.tanks, land.gravity, view.wind)
            const right = foe().x > me().x, low = land.gravity < 0.7 ? 14 : 24, high = land.gravity < 0.7 ? 76 : 100
            const rate = (angle, power) => {
                const flight = Flight.shoot(world, by, ammo, angle, power), hurt = Flight.rawDamage(world.shapes, flight.bursts, ammo, 1)
                if (hurt.direct[by] + hurt.blast[by] > 0) return -5000
                if (hurt.direct[1 - by] > 0) return 1000 + hurt.direct[1 - by]
                if (hurt.blast[1 - by] > 0) return hurt.blast[1 - by]
                return -Math.min(...flight.bursts.map(burst => burst.lost ? 3000 : Tanks.shapeDistance(world.shapes[1 - by], burst.x, burst.y)))
            }
            let best = { score: -9999 }
            for (const steep of [55, 68, 42, 78, 30, 84]) {
                const angle = right ? steep : 180 - steep
                let peak = { score: -9999 }
                const take = power => {
                    if (power < 10 || power > 100) return
                    const score = rate(angle, power)
                    if (score > peak.score) peak = { score: score, angle: angle, power: power }
                }
                for (let power = low; power <= high; power += 4) take(power)
                for (const by of [-3, -2, -1, 1, 2, 3]) take(peak.power + by)
                if (peak.score > best.score) best = peak
                if (best.score >= 1000) break
            }
            return best
        }
        function shootWell() {
            const best = solve()
            aimAt(best.angle)
            chargeTo(best.power)
            fire()
            return best
        }
        // shoots backwards out of the playing field.
        function shootAway() {
            aimAt(foe().x > me().x ? 135 : 45)
            if (me().power < 65) chargeTo(70)
            fire()
        }
        // Plays the running round to the end: winner hits, the other player never.
        function playRound(winner) {
            for (let guard = 0; !find("proceed", stage.game); guard++) {
                verify(guard < 40, "Runde endet nicht")
                const by = game.view.active, turn = game.view.turn
                compare(textOf("turn"), game.view.tanks[by].name)
                compare(see("player." + by).active, true)
                compare(see("player." + (1 - by)).active, false)
                if (by === winner) shootWell()
                else shootAway()
                compare(game.view.turn, turn + 1)
                compare(stored().view().turn, turn + 1)
                if (game.view.phase === "zug") compare(game.view.active, 1 - by)
            }
            compare(game.view.result.winner, winner)
        }

        // --- Altered saves ---

        function seal(raw) {
            const data = JSON.stringify(raw.data)
            let h = 0x811c9dc5
            for (let i = 0; i < data.length; i++) h = Math.imul(h ^ data.charCodeAt(i), 0x01000193)
            raw.check = h >>> 0
            return JSON.stringify(raw)
        }
        function forge(more, change, seed) {
            const raw = JSON.parse(Duel.createMatch(wishes(more), seed || 77).serialize())
            change(raw.data.state)
            const text = seal(raw)
            verify(Duel.restoreMatch(text) !== null, "umgebauter Stand ungültig")
            return text
        }
        function load(text) {
            const match = Duel.restoreMatch(text)
            store.save(text, match ? match.summary() : "Test", Duel.SCHEMA)
            reopen()
        }
        function nearEnd(more) { return forge(more, state => { state.tanks[1].hp = 3; state.turn = 9; state.roundTurns = 8 }) }
        function closedRound(state) {
            state.phase = "runde"; state.result = { winner: 1, reason: "zerstoert" }; state.score = [0, 1]
            state.tanks[0].hp = 0; state.tanks[0].alive = false
            state.roundStats = [{ shots: 6, hits: 2, damage: 51, hp: 0 }, { shots: 6, hits: 4, damage: 100, hp: 49 }]
        }
        function closedGame(state) {
            state.phase = "ende"; state.round = 3; state.score = [2, 1]; state.result = { winner: 0, reason: "zerstoert" }
            state.tanks[1].hp = 0; state.tanks[1].alive = false
            state.stats = [{ shots: 117, hits: 59, damage: 1342, rounds: 2, best: 61 }, { shots: 116, hits: 46, damage: 1208, rounds: 1, best: 44 }]
            state.roundStats = [{ shots: 7, hits: 4, damage: 100, hp: state.tanks[0].hp }, { shots: 6, hits: 2, damage: 51, hp: 0 }]
        }

        // --- Layout ---

        // Text never sticks out, is never truncated, never overlaps, is at least 28 pixels high. Tap areas at least 96.
        function layout(where) {
            settle()
            const list = [], items = [], top = topmost()
            eachVisible(top, item => {
                if (item.contentWidth !== undefined && item.text) items.push(item)
                if (item.containsPress !== undefined && item.width < 1500 && (item.width < 96 || item.height < 96)) list.push("Tippfläche " + item.parent.objectName + " " + item.width + "x" + item.height)
            })
            const boxes = items.map(text => {
                const ax = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
                const ay = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
                return stage.mapFromItem(text, ax * (text.width - text.contentWidth), ay * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
            })
            const under = (item, name) => { for (let at = item; at; at = at.parent) if (at.objectName === name) return true; return false }
            items.forEach((text, i) => {
                const b = boxes[i], name = "«" + text.text + "»"
                if (text.contentWidth > text.width + 1) list.push(name + " braucht " + Math.round(text.contentWidth) + ", hat " + Math.round(text.width))
                if (text.contentHeight > text.height + 6 && text.wrapMode !== Text.NoWrap) list.push(name + " braucht Höhe " + Math.round(text.contentHeight) + ", hat " + Math.round(text.height))
                if (text.truncated) list.push(name + " gekürzt")
                if (text.fontInfo.pixelSize < 28) list.push(name + " nur " + text.fontInfo.pixelSize + " Pixel")
                if (b.x < 0 || b.y < -4 || b.x + b.width > stage.width || b.y + b.height > stage.height + 4) list.push(name + " über den Rand")
                for (let k = i + 1; k < boxes.length; k++) {
                    const c = boxes[k]
                    if (under(text, "tray") !== under(items[k], "tray")) continue      // the selection panel covers the desk
                    if (b.x + 1 < c.x + c.width - 1 && c.x + 1 < b.x + b.width - 1 && b.y + b.height * 0.2 < c.y + c.height * 0.8 && c.y + c.height * 0.2 < b.y + b.height * 0.8)
                        list.push(name + " überlappt «" + items[k].text + "»")
                }
            })
            compare(list, [], where)
        }

        // --- Preparation ---

        function test_01_cardAndLeaving() {
            const own = card(code)
            verify(says("EISENWALL", own) && says("Artillerie-Duell und Feldzug, 1–2 Personen", own))
            openSetup()
            compare(game.page, "vorbereitung")
            layout("Vorbereitung 1")
            tap("setup.back"); page("home")            // the way to the game library is from the main menu
            tap("home.leave")
            settle()
            compare(stage.game, null)
            compare(store.exists, false)
        }
        function test_02_everySetting() {
            openSetup()
            tap("setup.name.0"); type("Anna-Lena"); layout("Tastatur"); tap("keyboard.accept")
            tap("setup.name.1"); type("Björn"); tap("keyboard.accept")
            tap("setup.name.1"); tap("keyboard.cancel")                 // aborting changes nothing
            for (const tank of ["luchs", "keiler", "wisent", "kranich"]) { tap("setup.tank.0." + tank); compare(game.options.tanks[0], tank) }
            tap("setup.tank.1.wisent")
            for (const color of ["violett", "grau", "gruen"]) { tap("setup.color.0." + color); compare(game.options.colors[0], color) }
            tap("setup.color.1.gruen"); compare(game.options.colors[1], "blau")     // taken
            tap("setup.color.1.gelb")
            tap("setup.emblem.0.wolf"); tap("setup.emblem.1.wolf"); tap("setup.emblem.1.stern")
            tap("setup.step.2")
            layout("Vorbereitung 2")
            for (const land of ["zufall"].concat(Lands.LANDS.map(one => one.id))) {
                tap("setup.land." + land)
                compare(game.options.land, land)
                if (land !== "zufall") compare(textOf("setup.land"), Lands.landById(land).name)
                if (land !== "zufall") compare(game.sketch.view.land, land)
            }
            tap("setup.land.vulkan")
            const first = JSON.stringify(game.sketch.terrain.columns)
            tap("setup.reroll")
            const second = JSON.stringify(game.sketch.terrain.columns)
            verify(first !== second)
            for (const rounds of [1, 3, 5]) { tap("setup.rounds." + rounds); compare(game.options.rounds, rounds) }
            for (const starter of [-1, 0, 1]) { tap("setup.first." + starter); compare(game.options.first, starter) }
            for (const wind of [0, 1, 2, 3]) { tap("setup.wind." + wind); compare(game.options.wind, wind) }
            for (const id of Ui.AMMO_ORDER.slice(1)) { tap("setup.ammo." + id); compare(game.options.ammo.includes(id), false) }
            compare(game.options.ammo, ["standard"])
            tap("setup.ammo.standard"); compare(game.options.ammo, ["standard"])    // always included
            for (const id of ["bohr", "spreng"]) tap("setup.ammo." + id)
            for (const pair of [["scarce", true], ["skills", false], ["preview", false], ["show", "schritte"]]) {
                tap("setup." + pair[0] + "." + pair[1])
                compare(game.options[pair[0]], pair[1])
            }
            layout("Vorbereitung 2 geändert")
            tap("setup.step.1")
            compare(game.mode, "")
            tap("setup.begin")
            page("battle")
            const wish = { names: ["Anna-Lena", "Björn"], tanks: ["kranich", "wisent"], colors: ["gruen", "gelb"], emblems: ["wolf", "stern"], land: "vulkan",
                rounds: 5, first: 1, wind: 3, scarce: true, skills: false, ammo: ["standard", "spreng", "bohr"], preview: false, show: "schritte" }
            compare(JSON.stringify(game.view.wish), JSON.stringify(wish))
            compare(JSON.stringify(game.terrain.columns), second)       // the preview showed the real battlefield
            compare(game.view.active, 1)
            compare(game.preview.length, 0)
            compare(find("skills"), null)
            compare(store.summary, "Runde 1, Björn am Zug")
            // Next time the same settings are there.
            tap("pause"); tap("pause.leave"); settle()
            tap("card.new", card(code)); page("home"); tap("home.duel"); tap("action.neu"); page("setup")
            compare(JSON.stringify(game.options), JSON.stringify(wish))
        }
        function test_03_modes() {
            openSetup()
            for (const mode of Ui.MODES) {
                tap("setup.mode." + mode.id)
                compare(game.mode, mode.id)
                for (const key in mode.preset) compare(JSON.stringify(game.options[key]), JSON.stringify(mode.preset[key]), mode.id + " " + key)
            }
            tap("setup.step.2")
            tap("setup.rounds.3")
            compare(game.mode, "")
        }
        function test_04_quickStart() {
            openSetup()
            tap("setup.begin")
            page("battle")
            compare(game.view.wish.names, ["Person 1", "Person 2"])
            compare(store.saves, 1)
            compare(textOf("round"), "1/1")
            compare(textOf("result"), game.view.tanks[game.view.opener].name + " beginnt, dafür mit " + Duel.STARTER_HANDICAP + " Lebenspunkten weniger. Ziehe über dem Boden, um zu zielen, und am Panzer, um zu fahren.")
            layout("Beginn")
        }
        function test_05_rulesSheet() {
            openSetup()
            tap("setup.tank.0.luchs"); tap("setup.step.2")
            const wish = JSON.stringify(game.options)
            tapOnce("rules.open")
            compare(find("rules.pause"), null)          // no match yet
            for (const nr of [2, 3, 1]) { tap("rules.page." + nr); layout("Regelblatt " + nr) }
            verify(says("Volltreffer") === false && says("Nach " + Duel.TURN_LIMIT + " Zügen"))
            tapBack("rules.close", ["setup.back"])      // "Back" twice at the same spot
            compare(JSON.stringify(game.options), wish)
            see("setup.reroll")                         // still on the same sheet
            tap("setup.begin"); page("battle")
            driveBy(15); aimAt(70)
            tap("fire"); see("fire.confirm")
            const view = game.view, saves = store.saves
            tapOnce("rules.open")
            compare(find("field"), null)
            verify(says("Zerstöre den anderen Panzer"))
            tap("rules.pause"); tap("pause.continue")
            see("rules")
            tapOnce("rules.close")
            compare(game.view, view)
            verify(store.saves <= saves + 1)            // at most the angle that had not yet been saved
            see("fire.confirm")                         // the loaded cannon stays loaded too
        }
        // On the device the storage delivers lists from C++. For them Array.isArray() is false.
        function test_06_listsFromTheDevice() {
            const values = wishes({ tanks: ["wisent", "luchs"], colors: ["gelb", "grau"], emblems: ["wolf", "stern"], ammo: ["standard", "bohr"], rounds: 5 }), wanted = JSON.stringify(values)
            for (const key of ["names", "tanks", "colors", "emblems", "ammo"]) values[key] = sack.createObject(suite, { of: values[key] }).of
            verify(!Array.isArray(values.tanks))
            store.values = values
            openSetup()
            for (const key of ["names", "tanks", "colors", "emblems", "ammo", "rounds"]) compare(JSON.stringify(game.options[key]), JSON.stringify(JSON.parse(wanted)[key]), key)
        }
        // If the preview shows exactly the match that begins, it is not generated twice.
        function test_07_sketchBecomesTheMatch() {
            openSetup()
            tap("setup.step.2")
            const match = game.sketch.match
            tap("setup.begin"); page("battle")
            compare(game.match, match)
            tap("pause"); tap("pause.restart"); tap("action.ja"); page("setup")
            tap("setup.step.2")
            const second = game.sketch.match
            tap("setup.wind.3")                         // different rules, same terrain
            tap("setup.begin"); page("battle")
            verify(game.match !== second)
            compare(game.view.wish.wind, 3)
        }

        // --- Turn ---

        function test_10_aimByDragging() {
            begin()
            const saves = store.saves
            drawField([spotFor(20), spotFor(40), spotFor(70)], true)
            compare(me().angle, 70)
            compare(textOf("angle.value"), "70°")
            compare(store.saves, saves)
            compare(find("guide").visible, true)
            const end = spotFor(70)
            mouseRelease(see("field"), end.x, end.y)
            tap("angle.more"); tap("angle.less")
            compare(store.saves, saves)                 // saving happens only once nothing has changed for a while
            compare(later().running, true)
            later().interval = 50
            tryCompare(store, "saves", saves + 1)
            compare(stored().view().tanks[0].angle, 70)
            later().interval = 60000
            aimAt(120)
            compare(textOf("angle.value"), "60°")
            verify(says("links", see("angle.flip")))
            tap("angle.more"); compare(me().angle, 119)
            tap("angle.less"); compare(me().angle, 120)
            verify(game.preview.length > 4)
            tap("power.more")
            compare(me().power, 51)
            tap("power.less"); tap("power.less")
            compare(me().power, 49)
            for (const power of [10, 100, 43]) chargeTo(power)
            compare(textOf("power.value"), "43")
            compare(stored().view().tanks[0].power, 50)
            tap("pause"); tap("pause.continue")         // pause saves immediately
            compare(stored().view().tanks[0].power, 43)
            compare(later().running, false)
        }
        // Every angle can also be set by tapping alone.
        function test_10_aimByTapping() {
            begin()
            const steps = [["more10", 60], ["more10", 70], ["more10", 80], ["more10", 90], ["less10", 80], ["flip", 100], ["less10", 110], ["less", 111], ["more", 110], ["more10", 100], ["more10", 90]]
            for (const step of steps) { tap("angle." + step[0]); compare(me().angle, step[1], step[0]) }
            compare(see("angle.flip").enabled, false)
            compare(see("angle.more").enabled || see("angle.more10").enabled, false)
            for (let i = 0; i < 9; i++) tap("angle.less10")
            compare(me().angle, 0)
            compare(see("angle.less").enabled || see("angle.less10").enabled, false)
        }
        // At the handle touching and trembling change nothing, beside it the handle jumps to the finger.
        function test_10_powerSlider() {
            begin()
            const slider = see("power.slider"), y = 48, at = slider.place(50)
            for (const off of [-28, -14, 0, 14, 28]) {
                mousePress(slider, at + off, y); mouseMove(slider, at + off + 6, y); mouseRelease(slider, at + off + 6, y)
                compare(me().power, 50, "Griff " + off)
            }
            mousePress(slider, at + 24, y); mouseMove(slider, at + 40, y); mouseMove(slider, at + 24 + 10 * slider.run / 90, y); mouseRelease(slider, at + 24 + 10 * slider.run / 90, y)
            verify(Math.abs(me().power - 60) <= 1, me().power)
            mouseClick(slider, slider.place(25), y)
            verify(Math.abs(me().power - 25) <= 1, me().power)
        }
        function test_11_fireNeedsTwoSteps() {
            begin()
            const turn = game.view.turn
            const disarmed = why => { compare(find("fire.confirm"), null, why); see("fire"); compare(game.view.turn, turn, why) }
            const arm = () => { tap("fire"); see("fire.confirm"); compare(find("fire"), null) }
            arm()
            layout("scharf")
            compare(textOf("armed.angle"), "Winkel 50°")
            compare(textOf("armed.power"), "Stärke 50")
            tap("fire.cancel"); disarmed("abgebrochen")
            arm(); tap("angle.more"); disarmed("Winkel")
            arm(); drawField([spotFor(60), spotFor(67), spotFor(75)]); disarmed("Zielen auf dem Feld")
            arm(); driveBy(20); disarmed("Fahren")
            arm(); tap("drive.left"); disarmed("Fahrtaste")
            arm(); tap("ammo"); disarmed("Munitionsfach"); tap("ammo.spreng"); disarmed("Munition"); tap("tray.close")
            arm(); tap("skills"); disarmed("Fähigkeiten"); tap("tray.close")
            // Both buttons are at different places: twice at the same spot never shoots.
            settle()
            const spot = see("fire").mapToItem(stage, 141, 131)
            for (let i = 0; i < 4; i++) mouseClick(stage, spot.x, spot.y)
            compare(game.view.turn, turn)
            tap("fire.confirm")
            compare(game.view.turn, turn + 1)
            compare(game.view.active, 1)
        }
        function test_12_doubleTapFiresOnce() {
            begin()
            const turn = game.view.turn
            tap("fire")
            settle()
            const key = see("fire.confirm"), spot = key.mapToItem(stage, key.width / 2, key.height / 2)
            mouseDoubleClickSequence(stage, spot.x, spot.y)
            mouseClick(stage, spot.x, spot.y)
            compare(game.view.turn, turn + 1)
            compare(game.view.stats[0].shots, 1)
            compare(game.view.stats[1].shots, 0)
            game.fire(turn)                             // late tap on the old turn
            compare(game.view.turn, turn + 1)
            compare(game.notice, "")
        }
        // "Direct shooting": one tap shoots, a double tap does not also shoot for the other player.
        function test_12b_direct_data() { return [{ tag: "still", show: "still" }, { tag: "schritte", show: "schritte" }] }
        function test_12b_direct(data) {
            begin({ show: data.show, direct: true })
            verify(game.direct)
            const turn = game.view.turn
            Input.holds = []
            tap("fire")
            compare(find("fire.confirm"), null)
            compare(game.view.turn, turn + 1)
            verify(Input.holds.length > 0)
            tryVerify(() => game.stage === 0, 5000)
            settle()
            verify(Input.holds.includes(1000), Input.holds.join())
            compare(game.view.stats[0].shots, 1)
            compare(game.view.stats[1].shots, 0)
            tap("fire")
            tryVerify(() => game.stage === 0, 5000)
            compare(game.view.stats[1].shots, 1)
        }
        // Reachable from the rule sheet in the middle of the match, and afterwards everything is as before
        function test_12c_settingsInDuel() {
            begin()
            const view = game.view
            tapOnce("rules.open")
            tapOnce("rules.settings")
            layout("Einstellungen im Duell")
            tap("settings.direct.ein")
            compare(game.direct, true)
            compare(store.values.direct, true)
            compare(store.values.names, ["Anna", "Björn"])      // the choice for the duel stays
            layout("Einstellungen, direkt")
            tap("settings.pause"); tap("pause.continue")
            tapBack("settings.close", ["rules.close"])
            layout("Regelblatt, direkt")
            tapOnce("rules.close")
            compare(game.view, view)
            tap("fire")
            compare(game.view.turn, view.turn + 1)
            reopen()
            compare(game.direct, true)                          // survives the restart
            tap("rules.open"); tap("rules.settings"); tap("settings.direct.aus"); tap("settings.close"); tap("rules.close")
            const turn = game.view.turn
            tap("fire"); see("fire.confirm")
            compare(game.view.turn, turn)
            compare(store.values.direct, false)
        }
        function test_13_drive() {
            begin()
            const start = me().x, y = 2 * me().y - 24
            drawField([Qt.point(2 * start, y), Qt.point(2 * start + 40, y), Qt.point(2 * start + 60, y)], true)
            compare(me().x, start)                      // driving only happens on release
            const ghost = see("ghost")
            compare(ghost.x, 2 * (start + 30))
            const foot = ghost.y
            mouseRelease(see("field"), 2 * start + 60, y)
            compare(me().x, start + 30)
            compare(see("tank.0").y, foot)              // stands exactly at the ghost image
            verify(me().fuel < me().maxFuel)
            compare(stored().view().tanks[0].x, me().x)
            compare(game.view.active, 0)
            tap("drive.left"); compare(me().x, start + 10)
            driveBy(900)                                // further than allowed: stop at the limit
            compare(me().reach, 0)
            compare(see("drive.right").enabled, false)
            compare(see("drive.left").enabled, false)
            compare(textOf("drive.note"), "Weiter im nächsten Zug")
            const at = me().x
            driveBy(-100)
            compare(me().x, at)
            fire()
            compare(textOf("turn"), "Björn")
            see("drive.left"); compare(see("drive.left").enabled, true)
        }
        function test_14_ammunitionRunsOut() {
            begin({ scarce: true, wind: 0 })
            pickAmmo("bohr")
            compare(textOf("ammo.count"), "noch 1")
            aimAt(135); fire()
            shootAway()
            compare(me().stock.bohr, 0)
            compare(me().ammo, "standard")              // chooses by itself something that is still there
            tap("ammo")
            layout("Munition")
            verify(says("In dieser Runde aufgebraucht", see("ammo.bohr", see("tray"))))
            tap("ammo.bohr", see("tray"))
            compare(me().ammo, "standard")
            tap("ammo.spreng"); tap("ammo.spreng")      // the same card twice is like once
            compare(me().ammo, "spreng")
            see("tray.close")
            tap("tray.close")
            compare(find("tray.close"), null)
        }
        function test_15_nothingLeft() {
            load(forge({ scarce: true, first: 1 }, state => {
                for (const id in state.tanks[0].stock) state.tanks[0].stock[id] = 0
                state.tanks[0].stock.rauch = 1
            }))
            shootAway()
            compare(game.view.active, 0)
            compare(me().stock.standard, 1)             // emergency charge, so that there is never a standstill
            pickAmmo("rauch")
            pickAmmo("standard")
            aimAt(135); fire(); shootAway()
            compare(me().stock.standard, 1)
        }
        function test_16_skills() {
            load(forge({}, state => { state.tanks[0].hp = 40 }))
            tap("skills")
            layout("Fähigkeiten")
            compare(see("tray.use").enabled, false)
            tap("tray.close")
            useSkill("schild")
            compare(me().shield, true)
            compare(game.view.active, 0)
            see("player.0.shield")
            compare(see("skills").enabled, false)
            shootAway(); shootAway()
            const x = me().x, reach = me().reach
            useSkill("treibstoff")
            compare(me().reach, reach + 60)
            verify(me().fuel > 300)
            driveBy(300)
            verify(Math.abs(me().x - x) > 30, "gefahren " + (me().x - x))
            shootAway(); shootAway()
            const before = JSON.stringify(game.terrain.columns)
            useSkill("verstaerkung")
            verify(game.view.active === 0 && before !== JSON.stringify(game.terrain.columns))
            shootAway(); shootAway()
            const hp = me().hp
            useSkill("reparatur")
            compare(game.view.tanks[0].hp, Math.min(100, hp + 28))
            compare(game.view.active, 1)                // ends the turn
            shootAway()
            const from = me().x
            useSkill("verlegung")
            verify(Math.abs(game.view.tanks[0].x - from) >= 120)
            compare(game.view.active, Arsenal.skillById("verlegung").endsTurn ? 1 : 0)
            shootAway()
            if (game.view.active === 1) shootAway()
            compare(Object.values(me().skills), [0, 0, 0, 0, 0])
            compare(see("skills").enabled, false)
        }
        function test_17_smoke() {
            begin({ wind: 0 })
            pickAmmo("rauch")
            const hp = [me().hp, foe().hp]
            shootWell()
            verify(me().smoked, "Rauch trifft nicht")
            compare(game.preview.length, 0)
            verify(says("im Rauch"))
            see("cloud.0")
            compare([foe().hp, me().hp], hp)            // smoke harms nobody
        }
        // Drive into the lava: warning while dragging and afterwards, the announced damage occurs.
        function test_18_hazard() {
            // The lava is so high that only the end of the drive lies in it.
            const wish = { land: "vulkan", tanks: ["luchs", "luchs"] }
            let way = 0, level = 0, seed = 0
            while (way === 0 && ++seed < 40) {
                const match = Duel.createMatch(wishes(wish), seed), range = match.reachable(), tank = match.view().tanks[0]
                for (const x of [range.to, range.from]) {
                    const end = Math.abs(x - tank.x) < 20 ? null : match.forecast(x)
                    if (end && end.fall === 0 && end.y > tank.y + 12) { way = x - tank.x; level = end.y - 14 - 5; break }
                }
            }
            verify(way !== 0, "kein Weg bergab")
            load(forge(wish, state => { state.hazard.level = level }, seed))
            verify(!says("Lava"))
            const x = 2 * me().x, y = 2 * me().y - 24
            drawField([Qt.point(x, y), Qt.point(x + way, y), Qt.point(x + 2 * way, y)], true)
            const cost = game.view.hazard.damage
            compare(textOf("drive.note"), "Dort in der Lava: " + cost + " Schaden")
            compare(textOf("toll"), cost + " Schaden")      // also right at the driving target
            layout("Fahrziel in der Lava")
            mouseRelease(see("field"), x + 2 * way, y)
            compare(find("toll"), null)
            compare(textOf("lage"), "steht in der Lava: " + cost + " Schaden am Zugende")
            layout("in der Lava")
            const hp = me().hp
            shootAway()
            compare(game.view.tanks[0].hp, hp - cost)
            verify(!textOf("lage").includes("Lava"))
        }
        // Both see in their first turn how it works. The sentence only invites to drive if that is possible.
        function test_19_hints() {
            begin()
            driveBy(15)
            verify(textOf("result").includes("Panzer, um zu fahren"))
            shootAway()
            verify(textOf("result").includes("über das Spielfeld hinaus"))
            verify(textOf("result").includes("Ziehe über dem Boden"))
            layout("Hinweis nach dem Ergebnis")
            shootAway()
            verify(!says("Ziehe"))
            load(forge({}, state => { state.tanks[0].fuel = 0 }))
            verify(textOf("result").endsWith("Lebenspunkten weniger. Ziehe über dem Boden, um zu zielen."), textOf("result"))
            compare(textOf("drive.note"), "Kein Treibstoff mehr")
        }
        // "Start game" is at the bottom right, but not above "Fire". Below it in battle there are only the
        // power controls, below the centre the number: even with "Direct shooting" a second tap triggers no shot
        // anywhere and arms nothing.
        function test_19_secondTapAfterBegin_data() { return [{ tag: "bestätigen", direct: false }, { tag: "direkt", direct: true }] }
        function test_19_secondTapAfterBegin(data) {
            store.values = wishes({ rounds: 3, direct: data.direct })
            openSetup()
            compare(game.direct, data.direct)
            const low = placeOf("setup.begin")
            Input.holds = []
            tap("setup.begin"); page("battle")
            verify(Input.holds.some(ms => ms >= 500), "keine Sperre nach «Partie beginnen»: " + Input.holds)
            compare(keysAt(low).sort(), ["power.less", "power.more", "power.slider"])
            // On the centre, where the second tap most likely lands, nothing happens at all.
            const power = me().power
            mouseClick(stage, low.x + low.width / 2, low.y + low.height / 2); settle()
            compare(me().power, power)
            // Across the whole area of the old button: at most the power changes.
            for (let column = 0; column <= 8; column++)
                for (let line = 0; line <= 4; line++) mouseClick(stage, low.x + 2 + column * (low.width - 4) / 8, low.y + 2 + line * (low.height - 4) / 4)
            settle()
            compare(game.view.turn, 1)
            compare(game.view.stats[0].shots, 0)
            compare(find("fire.confirm"), null)
            compare(find("tray.close"), null)
        }
        // After every other button that concludes or opens something, no other button is in its place.
        function test_19_secondTapHitsNothing() {
            store.values = wishes({ rounds: 3 })
            openSetup()
            tap("setup.begin"); page("battle")
            for (const what of ["ammo", "skills"]) { tapOnce(what); tapOnce("tray.close") }
            tap("skills"); tap("skill.schild"); tapOnce("tray.use")
            compare(me().shield, true)
            tapOnce("fire"); tapOnce("fire.cancel"); tap("fire"); tapOnce("fire.confirm")
            compare(game.view.active, 1)
            load(forge({}, state => { state.tanks[0].hp = 40 }))
            tap("skills"); tap("skill.reparatur"); tapOnce("tray.use")
            compare(game.view.active, 1)                // ends the turn
            // The deciding shot: three times the same spot stays on the battlefield.
            load(nearEnd({ rounds: 3 }))
            const best = solve(); aimAt(best.angle); chargeTo(best.power)
            tap("fire"); settle()
            const key = see("fire.confirm"), spot = key.mapToItem(stage, key.width / 2, key.height / 2)
            Input.holds = []
            for (let i = 0; i < 3; i++) { mouseClick(stage, spot.x, spot.y); settle() }
            see("proceed")
            verify(Input.holds.every(ms => ms >= 1500), Input.holds.join())
            tapOnce("proceed"); page("round")
            tapOnce("next"); page("battle")
            load(nearEnd({ rounds: 1 }))
            shootWell()
            tapOnce("proceed"); page("final")
            const text = store.payload
            tapOnce("rematch"); page("battle")
            store.payload = text; reopen()
            tapOnce("newGame"); page("setup")
        }

        // --- Steps ---

        function startSteps() {
            begin({ show: "schritte" })
            tap("fire")
            press(see("fire.confirm"))
            compare(game.stage, 1)
            compare(game.view.turn, 2)
            compare(stored().view().turn, 2)            // long since calculated and saved
        }
        // appearance of all controls below the header of the desk
        function faces() {
            const list = []
            eachVisible(see("console"), item => {
                if (item.y < 126 && item.parent === see("console") && item.objectName !== "") return
                if (item.color !== undefined && item.mapToItem(see("console"), 0, 0).y >= 126) list.push([item.objectName, item.color, item.text || "", item.width].join())
            })
            verify(list.length > 40)
            return list.join("; ")
        }
        function test_20_steps() {
            begin({ show: "schritte", land: "alpen" })
            driveBy(400)                                // Björn's reach is different from what Anna has left
            const looks = faces()
            tap("fire"); press(see("fire.confirm"))
            compare(game.stage, 1)
            compare(textOf("turn"), "Anna")
            // locked, but drawn unchanged
            compare(faces(), looks)
            const angle = me().angle, power = me().power
            const field = see("field")
            mousePress(field, 900, 100); mouseMove(field, 1000, 120); mouseRelease(field, 1000, 120)
            for (const name of ["angle.more", "power.more", "drive.right", "ammo", "fire", "rules.open"]) mouseClick(see(name))
            compare([me().angle, me().power, find("tray.close"), find("rules")], [angle, power, null, null])
            tryVerify(() => game.stage === 2, 3000)
            compare(faces(), looks)
            compare(textOf("turn"), "Anna")
            tryVerify(() => game.stage === 0, 3000)
            compare(textOf("turn"), "Björn")
            compare(find("cover"), null)
            compare(game.before, null)
        }
        // The block starts once more when the new image has been painted.
        function test_20_holdAfterPainting_data() { return [{ tag: "still", show: "still" }, { tag: "Schritte", show: "schritte" }] }
        function test_20_holdAfterPainting(data) {
            begin({ show: data.show })
            let held = -1
            const best = solve(); aimAt(best.angle); chargeTo(best.power)
            tap("fire"); settle()
            for (let i = 0; i < 12; i++) see("tile." + i).painted.connect(() => { held = Input.holds.length })
            press(see("fire.confirm"))
            tryVerify(() => held >= 0 && game.stage === 0, 4000, "keine Kachel gemalt")
            tryVerify(() => Input.holds.length > held, 1000, "keine Sperre nach dem Malen")
            compare(Input.holds[Input.holds.length - 1], 500)
            const count = Input.holds.length
            tap("angle.more"); tap("angle.more"); settle()
            compare(Input.holds.length, count)          // ordinary settings block nothing
        }
        function test_21_pauseAmidSteps() {
            startSteps()
            mouseClick(see("pause"))
            settle()
            compare(topmost().objectName, "pauseMenu")
            compare(game.stage, 0)
            wait(1400)                                  // no timer keeps running out of sight
            compare(game.stage, 0)
            tap("pause.continue")
            compare(textOf("turn"), "Björn")
            verify(says(game.view.last.text))
        }
        function test_22_sleepAmidSteps() {
            startSteps()
            Power.asleep = true
            settle()
            compare(topmost().objectName, "sleep")
            compare(game.stage, 0)
            Power.asleep = false
            settle()
            tap("pause.continue")
            compare(textOf("turn"), "Björn")
            fire()
            tryVerify(() => game.stage === 0, 4000)
            compare(game.view.stats[1].shots, 1)
        }
        function test_23_leaveAmidSteps() {
            startSteps()
            const seen = JSON.stringify(game.view)
            mouseClick(see("pause")); tap("pause.leave"); settle()
            compare(stage.game, null)
            resume()
            compare(JSON.stringify(game.view), seen)
            compare(game.stage, 0)
        }

        // --- Pause, leaving, continuing ---

        function test_30_pauseAndRestart() {
            begin()
            const field = see("field"), start = me().angle, at = spotFor(100)
            // pause while the finger is still aiming: discarded
            mousePress(field, at.x, at.y)
            Power.asleep = true
            settle()
            mouseRelease(field, at.x, at.y)
            Power.asleep = false
            settle()
            tap("pause.continue")
            verify([start, 100].includes(me().angle))
            compare(see("field").gesture, 0)
            tap("pause")
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
            tap("pause.restart"); tap("action.nein")
            page("battle")
            tap("pause"); tap("pause.restart"); tap("action.ja")
            page("setup")
            compare(store.exists, false)
            compare(game.options.names, ["Anna", "Björn"])
            tap("setup.begin")
            page("battle")
            compare(game.view.turn, 1)
        }
        function phases() {
            return {
                "Zug": () => { begin({ rounds: 3 }); driveBy(15); pickAmmo("spreng"); fire(); aimAt(140); useSkill("schild") },
                "Runde steht noch": () => { load(nearEnd({ rounds: 3 })); shootWell(); see("proceed") },
                "Rundenseite": () => { load(nearEnd({ rounds: 3 })); shootWell(); tap("proceed"); page("round") },
                "Partie steht noch": () => { load(nearEnd({ rounds: 1 })); shootWell(); see("proceed") },
                "Siegerehrung": () => { load(nearEnd({ rounds: 1 })); shootWell(); tap("proceed"); page("final") }
            }
        }
        function test_31_leaveAndResume_data() { return Object.keys(phases()).map(name => ({ tag: name })) }
        function test_31_leaveAndResume(data) {
            phases()[data.tag]()
            settle()
            const view = JSON.stringify(game.view), ground = JSON.stringify(game.terrain), text = store.payload, card_ = store.summary
            const same = how => {
                compare(JSON.stringify(game.view), view, how)
                compare(JSON.stringify(game.terrain.columns), JSON.stringify(JSON.parse(ground).columns), how)
                compare(JSON.stringify(game.terrain.origin), JSON.stringify(JSON.parse(ground).origin), how)
                compare(game.notice, "", how)
                compare(find("round") !== null || find("final") !== null || find("battle") !== null, true, how)
            }
            // sleep screen and pause
            Power.asleep = true; settle(); Power.asleep = false; settle()
            tap("pause.continue")
            same("Ruhebild")
            // crash: new program start without leaving
            boot()
            verify(says(card_, card(code)), card_)
            resume()
            same("Neustart")
            // award ceremony and library, otherwise through the pause menu
            if (find("leave")) tap("leave")
            else { tap("pause"); tap("pause.leave") }
            settle()
            compare(stage.game, null)
            compare(store.payload, text)
            resume()
            same("Bibliothek")
            if (find("next")) { tap("next"); page("battle"); compare(game.view.round, 2) }
            else if (find("rematch")) { tap("rematch"); page("battle"); compare(game.view.score, [0, 0]) }
            else { fire(); compare(stored().view().turn, game.view.turn) }
        }
        function test_32_damaged() {
            const good = Duel.createMatch(wishes(), 5).serialize()
            const cases = { "kein JSON": "unlesbar", "leer": "", "leeres Objekt": "{}", "null": "null", "abgeschnitten": good.slice(0, good.length - 200),
                "Ziffer": good.replace('"power":50', '"power":51'), "defekt gemeldet": good }
            verify(cases["Ziffer"] !== good)
            for (const name in cases) {
                store.save(cases[name], "Runde 1", Duel.SCHEMA)
                if (name === "defekt gemeldet") store.status = "defekt"
                resume()
                verify(says("Spielstand nicht lesbar"), name)
                if (name === "defekt gemeldet") break
                tap("action.bibliothek"); settle()
                compare(stage.game, null)
            }
            layout("Meldung")
            tap("action.neu")
            page("home"); tap("home.duel"); page("setup")
            tap("setup.begin")
            page("battle")
            verify(stored() !== null)
        }
        function test_33_newer() {
            for (const how of ["schema", "status"]) {
                store.save("{}", "Runde 7", how === "schema" ? 99 : 1)
                if (how === "status") store.status = "neuer"
                reopen()
                verify(says("neueren Version"))
                layout("neuere Version")
                tap("action.bibliothek"); settle()
                compare(stage.game, null)
                compare(store.payload, "{}")            // is kept
            }
            resume()
            tap("action.neu")
            page("home"); tap("home.duel"); page("setup")
            compare(store.exists, false)
        }
        function test_34_backup() {
            store.save(nearEnd({}), "Test", 1)
            store.status = "sicherung"
            reopen()
            page("battle")
            verify(textOf("result").includes("Der vorherige wurde geladen"))
            tap("angle.more")
            verify(!textOf("result").includes("geladen"))
        }
        function test_35_saveFailure() {
            load(nearEnd({ rounds: 3 }))
            const kept = store.payload
            store.failSave = true
            later().interval = 50
            tap("angle.more")
            tryVerify(() => textOf("result").includes("nicht gesichert"), 3000)
            layout("Speicherfehler")
            tap("pause")
            verify(textOf("pause.saved").includes("nicht gesichert"))
            tap("pause.continue")
            shootWell()
            verify(says("nicht gesichert"))
            tap("proceed")
            verify(says("nicht gesichert"))
            layout("Speicherfehler Runde")
            compare(store.payload, kept)
            store.failSave = false
            tap("next")
            page("battle")
            compare(game.saveFailed, false)
            verify(!says("nicht gesichert"))
            compare(stored().view().round, 2)
        }
        // Once there is room again, pause and leaving catch up on saving. The shot cannot be taken back.
        function test_36_saveIsRepeated() {
            begin()
            store.failSave = true
            fire()
            compare(stored().view().turn, 1)
            store.failSave = false
            tap("pause")
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
            compare(stored().view().turn, 2)
            tap("pause.leave"); settle()
            resume()
            compare(game.view.turn, 2)
            load(nearEnd({ rounds: 1 }))
            store.failSave = true
            shootWell(); tap("proceed"); page("final")
            verify(says("nicht gesichert"))
            store.failSave = false
            tap("leave"); settle()
            compare(stored().view().phase, "ende")
        }
        // When continuing, only the page that is needed is created.
        function test_37_noPageBeforeTheStart() {
            const text = Duel.createMatch(wishes(), 5).serialize(), part = Qt.createComponent(home + "Main.qml")
            store.save(text, "Test", 1)
            const own = part.createObject(suite.parent, { storage: store, cleaner: stage.cleaner, dialog: stage.dialog, keyboard: stage.keyboard })
            verify(own, part.errorString())
            const seen = []
            compare(find("screenLoader", own).item, null)
            own.pageChanged.connect(() => seen.push(own.page))
            own.start(true)
            compare(seen, ["gefecht"])
            own.destroy()
        }

        // --- Whole matches ---

        function test_40_oneRound() {
            begin({ rounds: 1, skills: false, wind: 0 })
            playRound(1)
            layout("entschieden")
            tap("proceed")
            page("final")
            compare(textOf("winner"), "Björn")
            compare(textOf("final.score"), "1 : 0")
            compare(textOf("stat.shots.0"), String(game.view.stats[0].shots))
            compare(textOf("stat.damage.1"), String(game.view.tanks[0].maxHp - Duel.STARTER_HANDICAP))
            compare([textOf("stat.hp.0"), textOf("stat.hp.1")], ["0", String(game.view.tanks[1].hp)])
            compare(store.summary, "Björn hat gewonnen")
            layout("Ende")
        }
        function test_41_bestOfThree() {
            begin({ rounds: 3, tanks: ["luchs", "wisent"], land: "zufall", names: ["Anna", ""] }, 20)
            const names = ["Anna", "Person 2"], order = [0, 1, 0], lands = []
            let score = [0, 0]
            for (let round = 1; round <= 3; round++) {
                compare(textOf("round"), round + "/3")
                compare(textOf("score"), score.join(":"))
                compare(game.view.tanks.map((tank, i) => tank.hp === tank.maxHp - (i === game.view.opener ? Duel.STARTER_HANDICAP : 0) && tank.stock.spreng === 3), [true, true])
                compare(game.view.last, null)
                verify(!lands.includes(game.view.land) || round === 3)
                lands.push(game.view.land)
                playRound(order[round - 1])
                score[order[round - 1]]++
                tap("proceed")
                if (round === 3) break
                page("round")
                compare(textOf("winner"), names[order[round - 1]])
                compare(textOf("score"), score.join(" : "))
                layout("Runde " + round)
                tap("next")
                page("battle")
                compare(game.view.active, 1 - order[round - 1])     // whoever lost begins
            }
            page("final")
            compare(textOf("winner"), "Anna")
            compare(textOf("final.score"), "2 : 1")
            compare(store.summary, "Anna gewinnt 2:1")
            // rematch: same settings, the other player begins
            const wish = JSON.stringify(game.view.wish)
            tap("rematch")
            page("battle")
            compare(JSON.stringify(game.view.wish), wish)
            compare(game.view.active, 1)
            compare(game.view.score, [0, 0])
            compare(game.view.stats[0].shots, 0)
            compare(store.summary, "Runde 1, Person 2 am Zug")
            fire()
            compare(game.view.active, 0)
        }
        function test_42_newGameAfterTheEnd() {
            load(forge({ rounds: 3 }, closedGame))
            page("final")
            tap("newGame")
            page("setup")
            tap("setup.back"); page("home"); tap("home.leave"); settle()
            resume()                                    // the old result is kept until the start
            page("final")
            tap("newGame"); tap("setup.begin"); page("battle")
            compare(game.view.turn, 1)
        }
        function test_43_draw() {
            load(forge({ rounds: 3 }, state => {
                state.phase = "runde"; state.result = { winner: -1, reason: "beide" }
                for (const tank of state.tanks) { tank.hp = 0; tank.alive = false }
            }))
            page("round")
            compare(textOf("winner"), "Unentschieden")
            layout("Unentschieden")
            verify(says("Die nächste Runde beginnt Björn, mit " + Duel.STARTER_HANDICAP))
            tap("next")
            page("battle")
            compare(game.view.round, 1)
            compare(game.view.active, 1)
            compare(me().hp, me().maxHp - Duel.STARTER_HANDICAP)
        }
        function test_44_turnLimit() {
            load(forge({ rounds: 1 }, state => { state.tanks[1].hp = 50; state.turn = 60; state.roundTurns = 59 }))
            verify(says("noch 1 Zug bis zur Wertung"))
            shootAway()
            compare(game.view.result.reason, "punkte")
            tap("proceed")
            page("final")
            compare(textOf("winner"), "Anna")
            verify(says("nach Lebenspunkten"))
        }

        // In a long round the display is cleaned between turns too.
        function test_45_cleaning() {
            begin({ skills: false })
            Display.calls = []
            for (let turn = 1; turn <= 2 * game.washAfter; turn++) {
                shootAway()
                compare(Display.calls.length, Math.floor(turn / game.washAfter), "Zug " + turn)
            }
        }

        // --- Places, cleaning and settings file according to the shared guidelines ---

        function corner(name, x, y, width) {
            const item = see(name, topmost()), r = item.mapToItem(stage.game, 0, 0, item.width, item.height)     // dimensions of the display
            compare([r.x, r.y, r.width, r.height], [x, y, width || 300, 116], name)
        }
        function test_46_cornerKeys() {
            store.values = wishes({ rounds: 3 })
            openSetup()
            corner("setup.back", 60, 16); corner("rules.open", 1800, 16)
            tap("rules.open"); corner("rules.close", 60, 16); tap("rules.close")
            tap("setup.begin"); page("battle")
            corner("pause", 1800, 16)
            tap("rules.open"); corner("rules.close", 60, 16); corner("rules.pause", 1800, 16)
            tap("rules.settings"); corner("settings.close", 60, 16); corner("settings.pause", 1800, 16)
            tap("settings.close"); tap("rules.close")
            load(forge({ rounds: 3 }, closedRound)); page("round")
            corner("pause", 1800, 16)
            load(forge({ rounds: 3 }, closedGame)); page("final")
            corner("leave", 1620, 40, 480)
            compare(find("pause"), null)
        }
        // Every new sheet is cleaned and blocks input briefly.
        function washed(name) {
            settle()
            Display.calls = []
            Input.holds = []
            tap(name)
            verify(stage.cleaner.running || Display.calls.length > 0, name + " ohne Reinigung")
            verify(Input.holds.some(ms => ms >= 500), name + " ohne Sperre")
        }
        function test_47_newSheetsAreCleaned() {
            openSetup()
            washed("setup.step.2")
            washed("setup.step.1")
            washed("rules.open")
            washed("rules.page.2")
            washed("rules.page.3")
            washed("rules.close")
            load(forge({ rounds: 3 }, closedGame)); page("final")
            washed("newGame")
            page("setup")
        }
        function test_48_saveFailureInSettings() {
            begin()
            tap("rules.open"); tap("rules.settings")
            compare(find("settings.notice"), null)
            game.saveBroken = true
            verify(says("Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."))
            layout("Einstellungen mit Speicherfehler")
            game.saveBroken = false
        }
        function test_49_settingsSchema() {
            store.values = wishes({})                   // as written by 1.1.1, without a number
            openSetup()
            tap("setup.begin"); page("battle")
            compare(store.values.schema, 1)
            compare(store.values.names, ["Anna", "Björn"])
        }
        // A file of a newer version is read, but never overwritten.
        function test_49_newerSettings() {
            store.values = Object.assign(wishes({}), { schema: 2, future: "bleibt" })
            const before = JSON.stringify(store.values)
            openSetup()
            compare(game.vault.newer, true)
            tap("setup.begin"); page("battle")
            compare(JSON.stringify(store.values), before)
            compare(game.saveFailed, false)
        }

        // --- Long names and sizes ---

        function test_50_longestNames_data() { return [{ tag: "W", names: [wide, wide.replace(/W/g, "M")] }, { tag: "Bindestrich", names: ["Maximiliane-Eva", "Karl-Friedrich"].map(name => name.slice(0, 14)) }] }
        function test_50_longestNames(data) {
            const more = { names: data.names, tanks: ["wisent", "kranich"], colors: ["grau", "gelb"], rounds: 5, wind: 3, land: "stadt" }
            store.values = wishes(more)
            openSetup()
            layout("Vorbereitung 1")
            tap("setup.step.2"); layout("Vorbereitung 2")
            tap("setup.begin"); page("battle"); layout("Beginn")
            useSkill("schild"); layout("Schild")
            shootWell(); layout("nach dem Schuss")
            load(forge(more, state => { state.tanks[1].hp = 2; state.hp = undefined; delete state.hp }))
            shootWell(); see("proceed"); layout("entschieden")
            tap("proceed"); page("round"); layout("Runde")
            load(forge(Object.assign({}, more, { rounds: 3 }), closedGame))
            page("final"); layout("Ende")
            boot(); layout("Bibliothek")
        }

        // --- Random input ---

        function test_60_random_data() { return [{ tag: "still", s: 11, show: "still" }, { tag: "Schritte", s: 222, show: "schritte" }] }
        function test_60_random(data) {
            let h = data.s
            const rnd = n => { h = Math.imul(h ^ h >>> 15, 2246822519) + 7 | 0; return (h >>> 8) % n }
            const never = ["home.leave", "leave", "pause", "rules.pause", "action.bibliothek"]
            begin({ land: "zufall", rounds: 3, show: data.show }, data.s)
            for (let i = 0; i < 150; i++) {
                if (stage.keyboard.visible) { tap(rnd(2) ? "keyboard.accept" : "key.a"); continue }
                const field = find("field", stage.game), roll = rnd(10)
                if (field && roll < 4) {
                    const tank = me(), own = roll < 2, x = own ? 2 * tank.x : 60 + rnd(2000), y = own ? 2 * tank.y - 24 : 40 + rnd(800), way = rnd(400) - 200
                    mousePress(field, x, y); mouseMove(field, x + way / 2, y); mouseMove(field, x + way, y + rnd(20)); mouseRelease(field, x + way, y)
                    continue
                }
                const taps = [], tray = find("tray.close", stage.game)
                eachVisible(stage.game, item => {
                    if (item.objectName !== "tap" || !item.enabled || never.includes(item.parent.objectName) || item.width === 0) return
                    for (let at = item; at; at = at.parent) if (at.objectName === "tray") { taps.push(item); return }
                    if (!tray) taps.push(item)
                })
                const sure = find("fire.confirm", stage.game)
                mouseClick(sure && rnd(3) ? sure : taps[rnd(taps.length)])
                settle()
                if (i % 25 === 24) { Power.asleep = true; settle(); Power.asleep = false; settle(); tap("pause.continue") }
                if (!store.exists || !game.match) continue
                const copy = stored()
                verify(copy, "Stand unlesbar nach Schritt " + i)
                compare(copy.view().turn, game.view.turn)
                if (i % 40 === 39 && game.match) { game.secure(); const view = JSON.stringify(stored().view()); reopen(); compare(JSON.stringify(game.view), view) }
            }
        }
    }
}
