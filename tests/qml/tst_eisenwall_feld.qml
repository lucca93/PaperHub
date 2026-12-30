import QtQuick
import QtTest
import "../../modules/ch.paperhub.panzerschlacht/parts"
import "../../modules/ch.paperhub.panzerschlacht/parts/FieldMath.mjs" as Geo
import "../../modules/ch.paperhub.panzerschlacht/parts/terrainpaint.mjs" as Paint
import "../../modules/ch.paperhub.panzerschlacht/parts/FieldDecor.mjs" as Decor
import "../../modules/ch.paperhub.panzerschlacht/parts/FieldTexture.mjs" as Texture
import "../../modules/ch.paperhub.panzerschlacht/rules/match.mjs" as Rules
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/ai.mjs" as Ai
import "data/eisenwall-gefecht.mjs" as Lage

// Playing field of IRON WALL: input, targeted repainting and images of all countries.
Item {
    id: page
    width: 2160; height: 1040
    property bool dark: false
    Rectangle { anchors.fill: parent; color: "#203040"; visible: page.dark }

    Component { id: maker; Field {} }
    Component { id: spyMaker; SignalSpy {} }
    Component { id: cloudMaker; FieldCloud { x: 300; y: 300; reach: 140 } }
    Component { id: pictureMaker; Image { property string file; source: Qt.resolvedUrl("../../modules/ch.paperhub.panzerschlacht/art/" + file) } }

    TestCase {
        name: "EisenwallFeld"
        when: windowShown
        property var field: null
        property var match: null
        property var spies: ({})

        function init() { failOnWarning(/.*/) }
        function cleanupTestCase() { gc(); wait(300) }
        function cleanup() { if (field) field.destroy(); field = null }

        // match on a fixed country, player 0 begins
        function open(land, seed, extra) {
            match = Rules.createMatch(Object.assign({ names: ["Anna", "Bruno"], tanks: ["keiler", "wisent"], land: land, first: 0, wind: 0 }, extra || {}), seed)
            field = createTemporaryObject(maker, page)
            verify(field)
            show()
            settle()
            spies = {}
            for (const name of ["aimed", "aimFinished", "driveAimed", "driveFinished", "driveCanceled"]) {
                spies[name] = createTemporaryObject(spyMaker, page, { target: field, signalName: name })
            }
        }
        function show() {
            field.terrain = match.terrain()
            field.view = match.view()
            field.preview = match.preview()
            field.range = match.reachable()
        }
        // all requested images are painted
        function settle() {
            wait(20)
            for (let i = 0; i < 12; i++) tryCompare(findChild(field, "tile." + i), "pending", false)
            wait(20)
        }
        function counts() {
            const list = []
            for (let i = 0; i < 12; i++) list.push(findChild(field, "tile." + i).paints)
            return list
        }
        // numbers of the tiles that have repainted since before
        function painted(before) { return counts().map((n, i) => n > before[i] ? i : -1).filter(i => i >= 0) }
        function me() { return match.view().tanks[match.view().active] }
        function foe() { return match.view().tanks[1 - match.view().active] }
        // angle and power with which the shot lands closest to the target
        function sight(ammo, x) {
            const data = match.serialize(), turn = match.view().turn, right = x > me().x
            let best = [1e9, 45, 50]
            for (const steep of [50, 65]) for (let power = 25; power <= 100; power += 5) {
                const trial = Rules.restoreMatch(data), angle = right ? steep : 180 - steep
                trial.load(ammo); trial.aim(angle); trial.charge(power)
                const burst = trial.fire(turn).report.bursts[0]
                if (burst.kind !== "leer" && Math.abs(burst.x - x) < best[0]) best = [Math.abs(burst.x - x), angle, power]
            }
            return best
        }
        function shootAt(ammo, x) {
            const best = sight(ammo, x)
            match.load(ammo); match.aim(best[1]); match.charge(best[2])
            const answer = match.fire(match.view().turn)
            verify(answer.ok, answer.message)
            return answer.report
        }
        // Tiles on which something may change: the report including a margin. Cave shadows reach 36 columns far
        function touched(changed) {
            const list = []
            for (let i = 0; i < 12; i++) if (45 * i <= changed[1] + 40 && 45 * i + 44 >= changed[0] - 40) list.push(i)
            return list
        }

        // --- Calculating ---

        function test_01_math() {
            const tank = { x: 200, y: 300, tilt: 0 }
            compare(Geo.angleTo(tank, 800, 544), 0)
            compare(Geo.angleTo(tank, 400, 100), 90)
            compare(Geo.angleTo(tank, 100, 544), 180)
            compare(Geo.angleTo(tank, 500, 444), 45)
            compare(Geo.angleTo(tank, 100, 900), 180)
            compare(Geo.angleTo(tank, 900, 900), 0)
            // The whole tank image is the handle, the sky above it and the surroundings are not
            for (let x = -72; x <= 72; x += 8) for (let y = -88; y <= 0; y += 8) verify(Geo.grabs(tank, 400 + x, 600 + y), x + "," + y)
            verify(!Geo.grabs(tank, 400, 490))
            verify(!Geo.grabs(tank, 520, 570))
            verify(!Geo.grabs(tank, 400, 650))
            const slant = { x: 200, y: 300, tilt: 40 }      // nose down, rear up
            verify(Geo.grabs(slant, 455, 645))
            verify(Geo.grabs(slant, 345, 555))
            verify(!Geo.grabs(slant, 455, 520))
            compare(Geo.hurtOf([{ player: 1, amount: 10, cause: "sturz" }, { player: 1, amount: 24, cause: "direkt" }])[0], { player: 1, amount: 34, cause: "direkt" })
            compare(Geo.peakOf([[10, 200, 20, 50]]), null)
            compare(Geo.peakOf([[10, 200, 20, -50, 30, 100]]), { x: 40, height: 250 })
        }
        function test_02_tags_data() { return [{ tag: "nah", x: [500, 574] }, { tag: "links", x: [36, 110] }, { tag: "rechts", x: [970, 1044] }, { tag: "oben", x: [500, 574], y: 60 }] }
        function test_02_tags(data) {
            for (const active of [0, 1]) for (const wide of [200, 440]) {
                const tanks = data.x.map(x => ({ x: x, y: data.y || 300, tilt: 0, alive: true }))
                const tags = Geo.placeTags(tanks, active, [[wide, 68], [wide, 68]], [140, 140])
                const boxes = tags.concat(tanks.map(Geo.tankBox))
                for (const tag of tags) verify(tag[0] >= 0 && tag[1] >= 0 && tag[0] + tag[2] <= 2160 && tag[1] + tag[3] <= 1040, "im Bild")
                for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) {
                    if (i === k) continue
                    const a = boxes[i], b = boxes[k]
                    verify(a[0] >= b[0] + b[2] || b[0] >= a[0] + a[2] || a[1] >= b[1] + b[3] || b[1] >= a[1] + a[3], "Schild " + i + " überdeckt Kasten " + k)
                }
            }
        }

        // --- Aiming ---

        function test_10_aim() {
            open("huegel", 3)
            const t = Geo.turretOf(me())
            mousePress(field, t.x + 270, t.y - 270)
            compare(spies.aimed.count, 0)                // touching alone changes nothing
            compare(findChild(field, "guide").visible, false)
            compare(findChild(field, "reading").visible, false)
            mouseMove(field, t.x + 280, t.y - 280)
            compare(spies.aimed.count, 0)
            mouseMove(field, t.x + 300, t.y - 300)
            compare(spies.aimed.count, me().angle === 45 ? 0 : 1)
            compare(field.liveAngle, 45)
            compare(findChild(field, "tank.0").angle, 45)
            compare(findChild(field, "guide").visible, true)
            compare(findChild(field, "reading").visible, true)
            const before = spies.aimed.count
            mouseMove(field, t.x + 330, t.y - 330)      // same angle
            compare(spies.aimed.count, before)
            mouseMove(field, t.x, t.y - 400)
            compare(spies.aimed.count, before + 1)
            compare(spies.aimed.signalArguments[before][0], 90)
            mouseMove(field, t.x - 300, t.y + 200)      // below the turret: horizontally to the left
            compare(field.liveAngle, 180)
            mouseRelease(field, t.x - 300, t.y + 200)
            compare(spies.aimFinished.count, 1)
            compare(spies.aimFinished.signalArguments[0][0], 180)
            compare(spies.driveAimed.count + spies.driveFinished.count, 0)
            compare(findChild(field, "guide").visible, false)
            compare(findChild(field, "reading").visible, false)
        }
        function test_11_aim_silent() {
            open("huegel", 3)
            field.aiming = false
            const t = Geo.turretOf(me())
            mousePress(field, t.x + 300, t.y - 140)
            mouseMove(field, t.x + 300, t.y - 100)
            compare(findChild(field, "guide").visible, false)
            compare(findChild(field, "reading").visible, false)
            mouseRelease(field, t.x + 300, t.y - 100)
            compare(spies.aimFinished.count, 1)
        }
        function silent(what) { for (const name in spies) compare(spies[name].count, 0, what + ": " + name) }
        function test_13_touch_changes_nothing() {
            open("huegel", 3)
            const t = Geo.turretOf(me())
            for (const spot of [[t.x + 500, t.y - 300], [t.x + 1000, 900], [60, 900], [t.x, t.y - 200], [t.x + 90, t.y + 40]]) {
                mouseClick(field, spot[0], spot[1])
                silent("Tipp auf " + spot)
                mousePress(field, spot[0], spot[1]); mouseMove(field, spot[0] + 10, spot[1] + 8); mouseRelease(field, spot[0] + 10, spot[1] + 8)
                silent("Zittern auf " + spot)
            }
        }
        function test_14_earth_is_no_target() {
            open("huegel", 3)
            const y = 900
            mousePress(field, 1200, y); mouseMove(field, 1300, y + 20); mouseMove(field, 1000, y - 20); mouseRelease(field, 1000, y - 20)
            silent("Hand im Erdreich")
            compare(field.gesture, field.idle)
            // In the air below turret height, first the way upwards counts
            const t = Geo.turretOf(me())
            mousePress(field, t.x + 140, t.y + 10); mouseMove(field, t.x + 180, t.y + 14)
            silent("unter dem Turm")
            mouseMove(field, t.x + 200, t.y - 200)
            compare(field.liveAngle, 45)
            mouseRelease(field, t.x + 200, t.y - 200)
            compare(spies.aimFinished.count, 1)
        }
        function test_15_aim_taken_back() {
            open("huegel", 3)
            const t = Geo.turretOf(me()), start = me().angle
            for (const end of [[t.x - 196, t.y - 303], [t.x - 100, 1100]]) {     // to the start or down into the desk
                for (const name in spies) spies[name].clear()
                mousePress(field, t.x - 200, t.y - 300)
                mouseMove(field, t.x - 300, t.y - 100)
                compare(field.liveAngle, 162)
                mouseMove(field, end[0], end[1])
                compare(field.liveAngle, start)
                mouseRelease(field, end[0], end[1])
                compare(spies.aimed.signalArguments[spies.aimed.count - 1][0], start)
                compare(spies.aimFinished.count, 0)
            }
        }
        function test_16_hand_on_the_ground_blocks_no_key() {
            open("huegel", 3)
            const key = createTemporaryQmlObject("import QtQuick; MouseArea { x: 1900; y: 880; width: 200; height: 150; z: 5 }", page)
            const spy = createTemporaryObject(spyMaker, page, { target: key, signalName: "clicked" }), touch = touchEvent(page)
            touch.press(1, page, 1200, 900).commit()
            touch.stationary(1).press(2, page, 2000, 950).commit()
            touch.stationary(1).release(2, page, 2000, 950).commit()
            touch.release(1, page, 1200, 900).commit()
            compare(spy.count, 1)
            silent("Hand")
        }
        function test_12_aim_canceled() {
            open("huegel", 3)
            const t = Geo.turretOf(me()), start = me().angle
            mousePress(field, t.x, t.y - 300)
            mouseMove(field, t.x - 300, t.y - 100)
            findChild(field, "fieldTouch").canceled()
            compare(spies.aimed.signalArguments[spies.aimed.count - 1][0], start)
            mouseRelease(field, t.x - 300, t.y - 100)
            compare(spies.aimFinished.count, 0)
            compare(findChild(field, "tank.0").angle, start)
        }

        // --- Driving ---

        function test_20_drive() {
            open("huegel", 3)
            const tank = me(), x = 2 * tank.x, y = 2 * tank.y - 20
            mousePress(field, x + 10, y)
            compare(field.gesture, field.drive)
            mouseMove(field, x + 16, y)         // trembling
            compare(spies.driveAimed.count, 0)
            mouseMove(field, x + 50, y)
            compare(spies.driveAimed.count, 1)
            compare(spies.driveAimed.signalArguments[0][0], tank.x + 20)
            compare(findChild(field, "ghost").visible, true)
            compare(findChild(field, "ghost").x, 2 * (tank.x + 20))
            mouseMove(field, x + 50, y - 40)    // height does not matter
            compare(spies.driveAimed.count, 1)
            mouseMove(field, 2150, y)           // limited to the driving range
            compare(field.goal, Math.round(match.reachable().to))
            const goal = field.goal
            mouseRelease(field, 2150, y)
            compare(spies.driveFinished.count, 1)
            compare(spies.driveFinished.signalArguments[0][0], goal)
            compare(spies.aimed.count + spies.aimFinished.count, 0)
            compare(findChild(field, "ghost").visible, false)
        }
        function test_21_tap_on_tank_does_nothing() {
            open("huegel", 3)
            mouseClick(field, 2 * me().x, 2 * me().y - 20)
            for (const name in spies) compare(spies[name].count, 0, name)
        }
        function test_25_every_part_of_the_tank_is_a_handle_data() {
            return [{ tag: "Bug", x: 70, y: -12 }, { tag: "Heck", x: -70, y: -12 }, { tag: "Turmmitte", x: 0, y: -58 }, { tag: "Turm oben", x: 4, y: -84 }, { tag: "neben dem Bug", x: 84, y: -20 }]
        }
        function test_25_every_part_of_the_tank_is_a_handle(data) {
            open("huegel", 3)
            const x = 2 * me().x + data.x, y = 2 * me().y + data.y
            mousePress(field, x, y); mouseMove(field, x + 20, y); mouseMove(field, x + 40, y); mouseRelease(field, x + 40, y)
            compare(spies.driveFinished.count, 1)
            compare(spies.driveFinished.signalArguments[0][0], me().x + 20)
            compare(spies.aimed.count + spies.aimFinished.count, 0)
        }
        function test_26_drive_taken_back_data() { return [{ tag: "0", x: 0, y: 0 }, { tag: "4", x: 4, y: 0 }, { tag: "-15", x: -15, y: 0 }, { tag: "Pult", x: 60, y: 1060 }] }
        function test_26_drive_taken_back(data) {
            open("huegel", 3)
            field.driveAimed.connect(goal => field.ghostX = goal)
            field.driveCanceled.connect(() => field.ghostX = -1)
            const x = 2 * me().x, y = 2 * me().y - 24
            mousePress(field, x, y); mouseMove(field, x - 40, y)
            compare(findChild(field, "ghost").visible, true)
            const end = data.y || y
            mouseMove(field, x + data.x, end)
            compare(findChild(field, "ghost").visible, false)
            compare(findChild(field, "reading").visible, true)      // "steht"
            mouseRelease(field, x + data.x, end)
            compare(spies.driveFinished.count, 0)
            compare(field.ghostX, -1)                               // otherwise the ghost image would still be there after the next drive
        }
        function test_22_drive_canceled() {
            open("huegel", 3)
            const x = 2 * me().x, y = 2 * me().y - 20
            field.driveAimed.connect(goal => field.ghostX = goal)
            mousePress(field, x, y)
            mouseMove(field, x + 40, y)
            findChild(field, "fieldTouch").canceled()
            mouseRelease(field, x + 40, y)
            compare(spies.driveCanceled.count, 1)
            compare(spies.driveFinished.count, 0)
            compare(findChild(field, "ghost").visible, false)
            field.ghostX = me().x + 30          // a new target applies again
            compare(findChild(field, "ghost").visible, true)
        }
        function test_23_locked() {
            open("huegel", 3)
            field.locked = true
            mouseDrag(field, 1000, 200, 200, 50)
            mouseDrag(field, 2 * me().x, 2 * me().y - 20, 100, 0)
            for (const name in spies) compare(spies[name].count, 0, name)
            field.locked = false
            const x = 2 * me().x, y = 2 * me().y - 20
            mousePress(field, x, y)
            mouseMove(field, x + 60, y)
            field.locked = true                 // locked in the middle of dragging
            mouseRelease(field, x + 60, y)
            compare(spies.driveFinished.count, 0)
        }
        function test_24_enemy_tank_is_no_handle() {
            open("huegel", 3)
            const x = 2 * foe().x, y = 2 * foe().y - 20
            mousePress(field, x, y); mouseMove(field, x + 40, y); mouseMove(field, x + 80, y - 500); mouseRelease(field, x + 80, y - 500)
            compare(spies.driveAimed.count + spies.driveFinished.count, 0)
            compare(spies.aimFinished.count, 1)
        }

        // --- Repainting ---

        function test_30_paint_once() {
            open("huegel", 3)
            compare(counts(), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
        }
        function test_31_gestures_paint_no_tile() {
            open("alpen", 3)
            field.aimed.connect(angle => { match.aim(angle); show() })
            const before = counts(), t = Geo.turretOf(me())
            mousePress(field, t.x + 200, t.y - 200)
            for (let k = 0; k < 10; k++) { mouseMove(field, t.x + 200 + 20 * k, t.y - 300); wait(5) }
            mouseRelease(field, t.x + 400, t.y - 300)
            mouseDrag(field, 2 * me().x, 2 * me().y - 20, 80, 0)
            match.charge(70)
            show()
            settle()
            compare(painted(before), [])
        }
        function test_32_driving_paints_no_tile() {
            open("huegel", 3)
            const before = counts()
            verify(match.drive(me().x + 20).ok)
            show()
            settle()
            compare(painted(before), [])
            compare(findChild(field, "tank.0").x, Math.round(2 * me().x))
        }
        function test_33_crater_paints_only_its_tiles_data() {
            return ["huegel", "alpen", "stadt", "arktis"].map(land => ({ tag: land }))
        }
        function test_33_crater_paints_only_its_tiles(data) {
            open(data.tag, 5)
            const before = counts(), report = shootAt("standard", foe().x - 60)
            verify(report.changed !== null)
            show()
            settle()
            const now = painted(before), may = touched(report.changed)
            verify(now.length > 0)
            verify(now.length <= 4, "zu viele: " + now)
            for (const i of now) verify(may.includes(i), "Kachel " + i + " bei Änderung " + report.changed)
            for (const i of now) compare(counts()[i], before[i] + 1)
        }
        function test_34_stage_holds_the_result() {
            open("huegel", 3)
            const before = counts(), old = foe().hp, other = 1 - match.view().active
            field.stage = 1
            const report = shootAt("spreng", foe().x)
            show()
            settle()
            compare(painted(before), [])
            compare(findChild(field, "tag." + other).hp, old)
            compare(findChild(field, "shotLayer").shot, report)
            compare(findChild(field, "shotLayer").badges.length, 0)
            field.stage = 2
            settle()
            compare(painted(before), [])
            compare(findChild(field, "tag." + other).hp, old)
            field.stage = 0
            settle()
            verify(painted(before).length > 0)
            verify(findChild(field, "tag." + other).hp < old)
            const badges = findChild(field, "shotLayer").badges
            verify(badges.length > 0)
            compare(badges.filter(badge => badge.amount === old - match.view().tanks[other].hp).length, 1)
        }
        function test_35_trace_stays_for_next_turn() {
            open("huegel", 3)
            shootAt("standard", foe().x - 100)
            show()
            const layer = findChild(field, "shotLayer"), shot = layer.shot
            verify(layer.strips.some(strip => strip !== null))
            match.drive(me().x - 10)
            match.aim(120)
            show()
            compare(layer.shot, shot)
        }
        function test_36_new_field_paints_everything() {
            open("huegel", 3)
            const before = counts()
            match = Rules.createMatch({ land: "vulkan", first: 0 }, 8)
            show()
            settle()
            compare(painted(before).length, 12)
        }

        // all tiles show the terrain that currently applies
        function trueTiles(terrain, view, why) {
            for (let i = 0; i < 12; i++) {
                const tile = findChild(field, "tile." + i)
                verify(tile.scene.columns === terrain.columns && tile.scene.land === view.land, why + ", Kachel " + i)
                compare(field.keys[i], [view.land, view.hazard ? view.hazard.level : "", Paint.tileKey(terrain.columns, i), Paint.decorKey(view.decor, i)].join(), why + ", Kachel " + i)
            }
        }
        // Like the preview of the setup: view and terrain are two bindings, both orders occur.
        function test_37_other_match_same_revision() {
            open("huegel", 3)
            for (const first of ["view", "terrain"]) for (const land of ["huegel", "stadt", "stadt", "mond"]) {
                const before = counts()
                match = Rules.createMatch({ land: land, first: 0 }, 100 + counts()[0])
                compare(match.terrain().revision, field.terrain.revision)
                if (first === "view") { field.view = match.view(); field.terrain = match.terrain() }
                else { field.terrain = match.terrain(); field.view = match.view() }
                settle()
                trueTiles(match.terrain(), match.view(), first + " " + land)
                compare(counts(), before.map(n => n + 1))       // once, not first with the old terrain
            }
        }

        // --- Labels, preview and tracks ---

        function boxesOf(points, reach) { return Geo.dotBoxes(points, reach) }
        function test_50_preview_stays_free_data() {
            const list = []
            for (const x of [200, 90, 540, 990]) for (const flip of [false, true]) list.push({ tag: x + (flip ? " links" : " rechts"), x: x, flip: flip })
            return list
        }
        function test_50_preview_stays_free(data) {
            for (const reach of [30, 80]) for (let steep = 20; steep <= 90; steep += 5) {
                const angle = data.flip ? 180 - steep : steep, a = angle * Math.PI / 180, tank = { x: data.x, y: 400, tilt: 0, alive: true, angle: angle }
                const other = { x: data.x > 540 ? 200 : 900, y: 400, tilt: 0, alive: true, angle: 90 }, path = [data.x, 372]
                for (let d = 34; d <= 34 + reach; d += 8) path.push(data.x + d * Math.cos(a), 372 - d * Math.sin(a))
                const dots = Geo.beads(path, 32, 36), tags = Geo.placeTags([tank, other], 0, [[214, 68], [214, 68]], [176, 138], dots, [], [])
                for (const box of tags.concat([Geo.arrowBox(tank, true)])) verify(!Geo.covered(box, boxesOf(dots, 9)), angle + " Grad, Länge " + reach + ": " + box)
                verify(!Geo.covered(tags[0], [Geo.arrowBox(tank, true)]))
            }
        }
        function test_51_tags_leave_bursts_and_trail_free() {
            open("huegel", 3)
            shootAt("standard", foe().x)
            show()
            settle()
            const report = match.view().shot, burst = report.bursts[0], star = [2 * burst.x - 40, 2 * burst.y - 40, 80, 80]
            const line = Geo.beads(report.paths[0], 4, 5000)
            for (let i = 0; i < 2; i++) {
                const tag = findChild(field, "tag." + i), box = [tag.x, tag.y, tag.width, tag.height]
                verify(!Geo.covered(box, [star]), "Stern unter Schild " + i)
                verify(!Geo.covered(box, boxesOf(line.slice(-120), 3)), "Bahnende unter Schild " + i)
                verify(!Geo.covered(box, boxesOf(findChild(field, "preview").points, 9)), "Vorschau unter Schild " + i)
            }
            for (const badge of findChild(field, "shotLayer").badges) verify(!Geo.covered(badge.box, boxesOf(findChild(field, "preview").points, 9)), "Vorschau unter Schadenszahl")
        }
        function test_52_star_frees_the_tank_data() { return [{ tag: "Finger" }, { tag: "Tasten" }, { tag: "Fahrt" }, { tag: "danebengesetzt", miss: 150 }] }
        function test_52_star_frees_the_tank(data) {
            open("huegel", 3)
            const report = shootAt("standard", foe().x - (data.miss || 0))
            show()
            settle()
            compare(report.damage.length > 0, !data.miss)
            const star = findChild(field, "burst.0"), t = Geo.turretOf(me())
            compare(star.visible, true)
            if (data.tag === "Tasten" || data.miss) { match.aim(me().angle + 1); show() }
            else if (data.tag === "Fahrt") { match.drive(me().x + 10); show() }
            else { mousePress(field, t.x - 200, t.y - 300); compare(star.visible, true); mouseMove(field, t.x - 300, t.y - 200) }
            compare(star.visible, !!data.miss)
            compare(findChild(field, "shotLayer").badges.length, 0)
            if (data.tag === "Finger") mouseRelease(field, t.x - 300, t.y - 200)
        }
        function test_53_guide_starts_behind_the_preview() {
            open("huegel", 3)
            field.aimed.connect(angle => { match.aim(angle); show() })
            const t = Geo.turretOf(me())
            mousePress(field, t.x + 500, t.y - 500); mouseMove(field, t.x + 450, t.y - 520)
            const dots = findChild(field, "preview").points, guide = findChild(field, "guide").points
            verify(dots.length > 6 && guide.length > 2)
            verify(!boxesOf(guide, 7).some(box => Geo.covered(box, boxesOf(dots, 9))))
            mouseRelease(field, t.x + 450, t.y - 520)
        }
        // whoever stands in smoke sees their barrel and their wall there
        function test_54_smoke_leaves_a_clearing() {
            open("huegel", 3)
            match.load("rauch"); match.aim(90); match.charge(30)
            verify(match.fire(match.view().turn).ok)
            show()
            settle()
            const cloud = findChild(field, "cloud.0")
            verify(cloud)
            verify(cloud.gaps.length >= 4)
            const t = { x: 100, y: 200, alive: true }, columns = []
            for (let i = 0; i < 540; i++) columns.push(i >= 60 && i < 66 ? [[170, 200, Paint.WALL], [200, 520, 1]] : [[200, 520, 1]])
            compare(Geo.clearings({ x: 110, y: 180, r: 70 }, [t], columns, Paint.WALL).length, 8)          // tank and wall
            compare(Geo.clearings({ x: 110, y: 180, r: 70 }, [Object.assign({}, t, { alive: false })], columns, Paint.WALL).length, 4)
            compare(Geo.clearings({ x: 600, y: 180, r: 70 }, [t], columns, Paint.WALL).length, 0)
        }
        function test_55_clearing_is_clearer() {
            const white = gaps => {
                const cloud = createTemporaryObject(cloudMaker, page, { gaps: gaps })
                let n = 0
                for (let tries = 0; !n && tries < 60; tries++) {        // until the cloud is painted
                    wait(50)
                    const image = grabImage(page)
                    for (let y = 260; y < 340; y += 2) for (let x = 240; x < 360; x += 2) if (image.red(x, y) > 250 && image.blue(x, y) > 250 && image.green(x, y) > 250) n++
                }
                cloud.destroy()
                wait(20)
                return n
            }
            page.dark = true
            const full = white([]), open = white([0, 0, 104, 84])
            page.dark = false
            verify(full > 400, full)
            verify(open < 0.6 * full && open > 0, open + " von " + full)
        }
        // Shells fly through decorations: only solid things have the dark contour
        function test_56_decor_is_paler_than_ground() {
            for (const land of ["alpen", "arktis", "wueste", "stadt", "huegel", "vulkan", "fjord", "mond"]) {
                const c = Paint.tonesOf(land), ink = Qt.color(c.ink), tones = [], none = () => {}
                const ctx = { set strokeStyle(tone) { tones.push(tone) }, set fillStyle(tone) { tones.push(tone) } }
                for (const name of ["save", "restore", "translate", "scale", "rotate", "beginPath", "closePath", "moveTo", "lineTo", "arc", "ellipse", "rect", "quadraticCurveTo", "bezierCurveTo", "fill", "stroke", "fillRect", "strokeRect"]) ctx[name] = none
                for (const kind of ["tanne", "laubbaum", "strauch", "gras", "stein", "kaktus", "laterne", "fass", "zaun", "eisblock", "totholz", "dampf", "sonde", "fahne", "fluegel"]) Decor.paintDecor(ctx, { kind: kind, x: 100, y: 200, scale: 1 }, c, land)
                verify(tones.length > 30)
                for (const tone of tones) verify(Qt.color(tone).hslLightness > ink.hslLightness + 0.08, land + ": " + tone)
            }
        }
        function test_57_strokes_in_small_packs() {
            let run = 0, all = 0, most = 0
            const ctx = { beginPath() { run = 0 }, moveTo() { run++; all++ }, lineTo() {}, stroke() { most = Math.max(most, run) } }, list = []
            for (let i = 0; i < 4 * 103; i++) list.push(i)
            Texture.strokes(ctx, list, "#000000", 2)
            compare(all, 103)
            verify(most <= 4, most)
        }

        // --- Images ---

        function test_60_pictures_data() { return [{ tag: "preview.svg", w: 1500, h: 900 }, { tag: "tank-luchs-rot.svg", w: 304, h: 176 }, { tag: "tank-wisent-grau.svg", w: 304, h: 176 }, { tag: "wreck.svg", w: 304, h: 176 }] }
        function test_60_pictures(data) {
            const picture = createTemporaryObject(pictureMaker, page, { file: data.tag })
            compare(picture.status, Image.Ready)
            compare([picture.implicitWidth, picture.implicitHeight], [data.w, data.h])
        }
        // The library crops the title image at the sides: both tanks stay whole with room to the edge
        function test_61_preview_keeps_both_tanks() {
            const picture = createTemporaryObject(pictureMaker, page, { file: "preview.svg", width: 260, height: 182, fillMode: Image.PreserveAspectCrop, clip: true, "sourceSize.height": 182 })
            tryCompare(picture, "status", Image.Ready)
            wait(40)
            const image = grabImage(page)
            let red = 260, blue = 0
            for (let y = 90; y < 165; y++) for (let x = 0; x < 260; x++) {
                const r = image.red(x, y), g = image.green(x, y), b = image.blue(x, y)
                if (r > 190 && g < 70 && b < 60 && x < 100) red = Math.min(red, x)
                if (b > 190 && r < 70 && g < 160) blue = Math.max(blue, x)
            }
            verify(red >= 5 && red < 60, "Rot beginnt bei " + red)
            verify(blue <= 254 && blue > 200, "Blau endet bei " + blue)
        }

        function test_40_lands_data() {
            return ["alpen", "arktis", "wueste", "stadt", "huegel", "vulkan", "fjord", "mond"].map(land => ({ tag: land }))
        }
        function test_40_lands(data) {
            open(data.tag, 11, { tanks: ["luchs", "kranich"], colors: ["gelb", "violett"] })
            for (const ammo of ["mehrfach", "spreng", "rauch", "gelaende"]) {
                if (match.view().phase !== "zug") break
                match.load(ammo); match.aim(foe().x > me().x ? 55 : 125); match.charge(60)     // without target search, which takes long
                verify(match.fire(match.view().turn).ok)
                for (const stage of [1, 2, 0]) { field.stage = stage; show(); settle() }
            }
            const image = grabImage(field)
            // bedrock painted everywhere at the bottom, no tile showing through
            const sky = String(image.pixel(1080, 3))
            for (let i = 0; i < 12; i++) verify(String(image.pixel(180 * i + 90, 1030)) !== sky, "Kachel " + i)
        }
        function test_39_bound_from_the_start() {      // as in battle: state already set at creation
            match = Rules.createMatch({ land: "alpen", first: 0 }, 4)
            field = createTemporaryObject(maker, page, { view: match.view(), terrain: match.terrain(), preview: match.preview() })
            settle()
            compare(counts(), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
            compare(findChild(field, "tag.0").visible, true)
        }
        function test_41_empty() {
            field = createTemporaryObject(maker, page)
            settle()
            mouseClick(field, 500, 500)
            field.stage = 1
            field.stage = 0
        }
        function test_42_resumed() {
            open("fjord", 6)
            shootAt("spreng", foe().x)
            match = Rules.restoreMatch(match.serialize())
            show()
            settle()
            verify(findChild(field, "shotLayer").shot !== null)
        }

        // --- Campaign: up to eight units ---

        function cross(a, b) { return a[0] < b[0] + b[2] - 1 && b[0] < a[0] + a[2] - 1 && a[1] < b[1] + b[3] - 1 && b[1] < a[1] + a[3] - 1 }
        // labels within the picture, not on each other, not on units, not on the preview
        function clear(where) {
            const tags = []
            field.view.tanks.forEach((tank, i) => {
                const tag = findChild(field, "tag." + i), here = tank.alive && !tank.incoming
                verify(tag, where)
                compare(tag.visible, here, where + ": Schild von " + tank.name)
                if (here) tags.push([tag.x, tag.y, tag.width, tag.height, tank.name])
            })
            tags.forEach((tag, i) => {
                verify(tag[0] >= 0 && tag[1] >= 0 && tag[0] + tag[2] <= 2160 && tag[1] + tag[3] <= 1040, where + ": Schild von " + tag[4] + " ragt hinaus")
                for (let j = 0; j < i; j++) verify(!cross(tag, tags[j]), where + ": Schilder von " + tag[4] + " und " + tags[j][4])
                for (const tank of field.view.tanks) if (tank.alive && !tank.incoming) {
                    const body = [2 * tank.x - 40, 2 * tank.y - 60, 80, 56]     // core of the unit
                    verify(!cross(tag, body), where + ": Schild von " + tag[4] + " auf " + tank.name)
                }
                for (const dot of field.dots) verify(!cross(tag, [dot[0] - 9, dot[1] - 9, 18, 18]), where + ": Schild von " + tag[4] + " auf der Vorschau")
            })
        }
        function put(battle) {
            field.terrain = battle.terrain(); field.view = battle.view(); field.range = battle.reachable(); field.preview = battle.preview()
        }
        function test_70_campaign_data() {
            return [["fresh", "zwei-am-hang"], ["midway", "lichtung"], ["late", "archiv"], ["late", "letzte-linie"], ["wide", "ruinenkoenig"], ["wide", "korvin"], ["wide", "stollen"], ["late", "eiskoloss"],
                ["late", "packeis"], ["wide", "kuestenbatterie"], ["late", "duenenfuerst"], ["wide", "voll"]].map(row => ({ tag: row.join(" "), profile: row[0], mission: row[1] }))
        }
        function test_70_campaign(data) {
            const profile = Lage[data.profile](data.profile === "late" ? "gewitter" : "hirsch"), brain = Ai.createBrain()
            const battle = data.mission === "voll" ? Lage.crowd(profile, 7) : Lage.open(profile, data.mission, 7)
            field = createTemporaryObject(maker, page, { view: battle.view(), terrain: battle.terrain(), range: battle.reachable(), preview: battle.preview() })
            wait(30)
            clear(data.tag + " Beginn")
            verify(findChild(field, "tank.0"))
            for (let round = 1; round <= 5 && battle.view().phase === "zug"; round++) {
                Lage.play(battle, brain, view => view.round > round)
                put(battle)
                wait(10)
                clear(data.tag + " Runde " + battle.view().round)
            }
        }
        function test_71_unitTapped() {
            const battle = Lage.crowd(Lage.late("hirsch"), 7)
            field = createTemporaryObject(maker, page, { view: battle.view(), terrain: battle.terrain(), range: battle.reachable(), preview: battle.preview() })
            wait(30)
            const spy = createTemporaryObject(spyMaker, page, { target: field, signalName: "unitTapped" }), aim = createTemporaryObject(spyMaker, page, { target: field, signalName: "aimFinished" })
            const tag = findChild(field, "tag.3")
            mouseClick(field, tag.x + tag.width / 2, tag.y + tag.height / 2)
            compare(spy.count, 1); compare(spy.signalArguments[0][0], 3)
            const foe = battle.view().tanks[7]
            mouseClick(field, 2 * foe.x, 2 * foe.y - 40)
            compare(spy.signalArguments[1][0], 7)
            compare(aim.count, 0)
            field.locked = true
            mouseClick(field, 2 * foe.x, 2 * foe.y - 40)
            compare(spy.count, 2)
        }
        function test_72_shotStages() {
            const battle = Lage.crowd(Lage.late("hirsch"), 7)
            field = createTemporaryObject(maker, page, { view: battle.view(), terrain: battle.terrain(), range: battle.reachable(), preview: battle.preview() })
            for (const id of ["brand", "splitter", "lanze", "leucht"]) {
                if (battle.view().phase !== "zug") break
                battle.load(id); battle.aim(50); battle.charge(60)
                field.stage = 1
                if (!battle.fire(battle.view().turn).ok) { field.stage = 0; break }
                put(battle)
                compare(findChild(field, "shotLayer").shot !== null, true)
                field.stage = 2; wait(10)
                field.stage = 0; wait(10)
                clear(id)
                battle.endTurn(battle.view().turn)
                Lage.foesAct(battle, Ai.createBrain(), null)
                put(battle)
            }
        }
    }
}
