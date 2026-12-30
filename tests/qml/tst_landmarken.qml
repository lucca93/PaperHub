import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.landmarken/rules/engine.mjs" as Engine
import "../../modules/ch.paperhub.landmarken/rules/save.mjs" as Save
import "../../modules/ch.paperhub.landmarken/rules/ai.mjs" as Ai
import "../../modules/ch.paperhub.landmarken/rules/tiles.mjs" as Tiles
import "../../modules/ch.paperhub.landmarken/rules/chronicle.mjs" as Chronicle
import "../../modules/ch.paperhub.landmarken/rules/lessons.mjs" as Lessons
import "../../modules/ch.paperhub.landmarken/parts/texts.mjs" as Texts
import "../../modules/ch.paperhub.landmarken/parts/pages.mjs" as Pages

// LANDMARKS in the real shell, operated with the mouse only. The opponents compute in their own thread.
Item {
    width: 1620; height: 2160

    ShellCase {
        id: suite
        name: "Landmarken"
        readonly property string landmarken: "ch.paperhub.landmarken"
        readonly property url home: Qt.resolvedUrl("../../modules/ch.paperhub.landmarken/")
        readonly property var store: Modules.storage(landmarken)
        readonly property var game: stage ? stage.game : null
        games: [Modules.module(nordlot), {
            id: landmarken, title: "LANDMARKEN", subtitle: "Eine Welt aus kleinen Karten", description: "", version: "1.0.0", players: "1–4",
            landscape: false, slots: true, ok: true, problem: "", entry: home + "Main.qml", preview: home + "art/preview.png"
        }]
        SignalSpy { id: changes; signalName: "matchChanged" }
        SignalSpy { id: across; signalName: "offXChanged" }
        SignalSpy { id: down; signalName: "offYChanged" }
        SignalSpy { id: scale; signalName: "unitChanged" }
        SignalSpy { id: taps; signalName: "tapped" }
        Component { id: layer; Item { objectName: "layer"; readonly property int unit: parent.unit; readonly property int offX: parent.offX; readonly property int offY: parent.offY } }

        readonly property var anna: ({ name: "Anna", coat: "hirsch", kind: "mensch", character: "vreni" })
        readonly property var beat: ({ name: "Beat", coat: "eule", kind: "mensch", character: "wendel" })
        readonly property var broad: ({ name: "WWWWWWWWWWWWWW", coat: "sonne", kind: "mensch", character: "konrad" })
        readonly property var broader: ({ name: "Maximiliane Wy", coat: "distel", kind: "mensch", character: "vreni" })
        readonly property var everything: ({ works: true, gifts: true })     // everything that can be switched on, events apply in fresh() anyway
        readonly property var jakob: ({ name: "Jakob", coat: "fisch", kind: "computer", character: "jakob", level: "geselle" })
        readonly property var kunigunde: ({ name: "Kunigunde", coat: "turm", kind: "computer", character: "kunigunde", level: "geselle" })
        readonly property var adelheid: ({ name: "Adelheid", coat: "distel", kind: "computer", character: "adelheid", level: "geselle" })

        // As in ShellCase, but allows one message: Qt 6.10 prints it itself when starting every compute thread.
        function init() {
            failOnWarning(/^(?!.*invalid nullptr parameter)/)
            Modules.reset()
            Modules.list = games
            Power.asleep = false
            Host.selfTest = false
            Host.exits = 0
            Host.notes = []
            Display.calls = []
            Input.holds = []
            Input.device = "Finger"
            match = null
            boot()
        }
        // Bug in Qt 6.10.3: if the program ends in the middle of a garbage collection and a compute thread has ever run,
        // the collection accesses memory that has already been released. So finish cleaning up here first.
        function cleanupTestCase() { gc(); wait(50) }

        // --- Saves without the UI ---

        function fresh(players, wish) { return Engine.newGame(Object.assign({ scenario: "koenigreich", length: "kurz", events: true, players: players }, wish || {}), wish && wish.seed || 7) }
        function step(state) {
            if (state.phase === "legen") return Engine.apply(state, Ai.plainTurn(state)[0]).state
            const option = Engine.buildOptions(state).find(one => one.affordable && !one.reason)
            return Engine.apply(state, option ? { type: "bauen", building: option.building, x: option.x, y: option.y } : { type: "ende" }).state
        }
        function until(state, done) {
            for (let guard = 0; !done(state); guard++) { verify(guard < 400 && state.phase !== "ende", "Stand nicht erreicht"); state = step(state) }
            return state
        }
        function human(state, phase) { return state.phase === phase && state.players[state.current].kind === "mensch" }
        function put(states, prefs) {
            let shelf = Object.assign(Save.emptyShelf(), { prefs: prefs || { hints: false } })
            const first = Date.now() - states.length * 1000         // only just played, otherwise the review would come first
            states.forEach((state, at) => {
                shelf = Save.putGame(shelf, null, state, first + at * 1000)
                if (state.phase === "ende") shelf = Save.finishGame(shelf, shelf.active, first + at * 1000)
            })
            store.save(JSON.stringify(shelf), "Test", 1)
        }
        function saved() {
            const read = Save.parseShelf(store.payload)
            verify(read && !read.repaired, "Spielstand ist nicht einwandfrei")
            return read.shelf
        }

        // --- Operating ---

        function enter(how) {
            tap(how || "card.resume", card(landmarken))
            settle()
            game.pace = 0
        }
        function resume(states, prefs) { put(states, prefs); boot(); enter() }
        function map() { return see("map", game) }
        function spotPoint(x, y) { return Qt.point(map().offX + (x + 0.5) * map().unit, map().offY + (y + 0.5) * map().unit) }
        // With squares that are too small the first tap enlarges, only the second one hits.
        function tapField(x, y) {
            settle()
            const sheet = map()
            if (!sheet.sees({ x: x, y: y })) sheet.reveal([{ x: x, y: y }])
            if (!sheet.sees({ x: x, y: y })) sheet.place(sheet.width / 2 - x * sheet.unit, sheet.height / 2 - y * sheet.unit)
            const hit = () => {
                const at = spotPoint(x, y)
                verify(at.x > 0 && at.y > 0 && at.x < sheet.width && at.y < sheet.height, "Feld nicht sichtbar")
                mouseClick(sheet, at.x, at.y)
            }
            if (!sheet.touchable) { hit(); compare(sheet.unit, 150) }
            hit()
        }
        function screen() { return see("partie", game) }
        // Text of the result box with ordinary spaces. On the page number and word are bound together.
        function detail() { return textOf("detail").replace(/\u00a0/g, " ") }
        // tap the first fitting tile together with a square
        function aim() {
            const slot = [0, 1, 2, 3].find(index => screen().spots[index].length > 0)
            if (screen().slot !== slot) tap("slot." + slot)
            const spot = screen().spots[slot][0]
            tapField(spot.x, spot.y)
            verify(screen().draft, "kein Entwurf")
            return spot
        }
        function playTurn(build) {
            const turn = game.match.turn
            aim()
            tap("lay")
            compare(game.match.phase, "bauen")
            if (build) {
                const option = screen().options.find(one => one.affordable)
                if (option) { tap("build." + option.building); tap("build"); compare(game.match.used.builds, 1) }
            }
            tap("end")
            verify(game.match.turn > turn || game.match.phase === "ende")
        }
        function awaitHuman() {
            tryVerify(() => !game.thinking && !game.waiting && (game.match.phase === "ende" || game.match.players[game.match.current].kind === "mensch"), 60000, "Der Gegner wird nicht fertig")
        }

        // --- Games ---

        function test_wholeGameByTaps() {
            enter("card.new")
            tap("new")
            see("neu", game)
            tap("seat.1")
            tap("kind.mensch", see("seat", game))
            tap("seat.done", see("seat", game))
            tap("length.kurz")
            tap("events.on")
            compare(store.exists, false)                // selection alone saves nothing
            tap("begin")
            compare(game.match.players.map(player => player.kind), ["mensch", "mensch"])
            const sheet = map(), start = game.match.tiles.length
            compare(sheet.created, start)
            for (let guard = 0; game.match.phase !== "ende"; guard++) {
                verify(guard < 25)
                const saves = store.saves
                playTurn(guard % 2 === 0)
                verify(store.saves >= saves + 2)        // every confirmed action is saved
                saved()
                if (game.match.phase !== "ende") {
                    verify(map() === sheet, "Die Karte wurde neu aufgebaut")
                    compare(sheet.created, game.match.tiles.length)
                }
            }
            settle()
            see("sieg", game)
            compare(saved().finished.length, 1)
            compare(saved().stats.games, 1)
            compare(saved().games.length, 0)
            tap("map.small")
            see("map.page", game)
            tap("zoom.in"); tap("zoom.out"); tap("zoom.all"); tap("map.close")
            tap("table")
            see("tisch", game)
            tap("finished.0")
            see("abschluss", game)
            tap("close")
        }
        function test_setupChoices() {
            enter("card.new")
            tap("new")
            tap("seat.0")
            const seat = () => see("seat", game)        // new every time, the sheet is created each time it is opened
            compare(find("tap", see("coat.fisch", seat())).enabled, false)      // taken
            compare(find("tap", see("kind.frei", seat())).enabled, false)       // one human remains
            tap("rename", seat())
            type("Rosa")
            tap("keyboard.accept")
            tap("coat.eule", seat())
            tap("seat.done", seat())
            tap("seat.1")
            compare(find("tap", see("coat.eule", seat())).enabled, false)
            compare(find("tap", see("character.wendel", seat())).enabled, false)          // is already in slot 1
            tap("character.adelheid", seat())
            tap("level.geselle", seat())
            tap("seat.done", seat())
            tap("seat.2")
            compare(find("tap", see("character.adelheid", seat())).enabled, false)
            tap("seat.done", seat())
            tap("scenario.kueste"); tap("length.lang"); tap("events.on"); tap("events.off"); tap("begin")
            awaitHuman()
            const players = game.match.players
            compare(players.length, 3)
            compare([players[0].name, players[0].coat, players[1].name, players[1].level], ["Rosa", "eule", "Adelheid", "geselle"])
            compare([game.match.setup.scenario, game.match.setup.length, game.match.setup.events], ["kueste", "lang", false])
            boot()
            enter("card.new")                           // the choice is remembered
            tap("new")
            compare(see("neu", game).setup.seats[0].name, "Rosa")
            compare(see("neu", game).setup.scenario, "kueste")
        }

        // --- Placing ---

        function test_rotateAndInvalidTaps() {
            resume([fresh([anna, beat], { seed: 3 })])
            tapField(0, 0)
            compare(textOf("status"), "Wähle zuerst unten ein Plättchen")
            const page = screen(), slot = [0, 1, 2].find(index => page.spots[index].some(spot => spot.rots.length > 1))
            verify(slot !== undefined, "Startwert ohne drehbares Plättchen")
            tap("slot." + slot)
            tapField(0, 0)
            compare(textOf("status"), "Hier passt dieses Plättchen nicht")
            compare(page.draft, null)
            const spot = page.spots[slot].find(one => one.rots.length > 1)
            tapField(spot.x, spot.y)
            verify(spot.rots.indexOf(page.draft.rot) >= 0)
            const seen = [page.draft.rot]
            for (let i = 1; i < spot.rots.length; i++) { tapField(spot.x, spot.y); seen.push(page.draft.rot) }
            compare(seen.slice().sort(), spot.rots.slice().sort())              // tapping goes through all fitting rotations
            tap("turn.right")
            compare(page.draft.rot, seen[0])
            tap("turn.left")
            compare(page.draft.rot, seen[seen.length - 1])
            compare(game.match.tiles.length, fresh([anna, beat], { seed: 3 }).tiles.length)
            const wanted = page.preview.gains.points
            tap("lay")
            compare(game.match.players[0].points, wanted)                       // the preview kept its word
            const laid = game.match.tiles[game.match.tiles.length - 1]
            compare([laid.x, laid.y, laid.rot], [spot.x, spot.y, seen[seen.length - 1]])
        }
        // --- Map: a tap or a gesture moves it at most once ---

        function watchMap() {
            const sheet = map()
            for (const spy of [across, down, scale, taps]) { spy.target = sheet; spy.clear() }
            return sheet
        }
        function movedOnce(what) { for (const spy of [across, down, scale]) verify(spy.count <= 1, what + ": " + spy.signalName + " " + spy.count + " Mal"); for (const spy of [across, down, scale]) spy.clear() }
        function lateFour() { return until(fresh([anna, beat, jakob, kunigunde], { seed: 5, length: "lang" }), state => state.turn >= 78 && human(state, "legen")) }

        function test_dragNeverPlaces() {
            resume([until(fresh([anna, beat], { seed: 5, length: "mittel" }), state => state.turn >= 12 && human(state, "legen"))])
            const page = screen(), sheet = watchMap(), slot = [0, 1, 2].find(index => page.spots[index].length > 0), count = game.match.tiles.length
            tap("slot." + slot)
            while (sheet.unit < 210) { tap("zoom.in"); movedOnce("Vergrössern") }
            const spot = page.spots[slot][0]
            sheet.reveal([spot])
            movedOnce("Zeigen")
            const from = spotPoint(spot.x, spot.y), before = [sheet.offX, sheet.offY], moves = sheet.moves, way = sheet.offX < -315 ? 1 : -1, side = sheet.offY < -315 ? 1 : -1
            mousePress(sheet, from.x, from.y)
            for (let i = 1; i <= 8; i++) mouseMove(sheet, from.x + way * i * 40, from.y + side * i * 40)
            compare([sheet.offX, sheet.offY, sheet.moves], [before[0], before[1], moves])     // the map stands still under the finger
            mouseRelease(sheet, from.x + way * 320, from.y + side * 320)
            compare(sheet.moves, moves + 1)
            compare([sheet.offX - before[0], sheet.offY - before[1]], [way * 315, side * 315])  // three half squares of 105
            movedOnce("Ziehen")
            compare(taps.count, 0)
            compare(page.draft, null)
            compare(sheet.mode, "frei")
            compare(game.match.tiles.length, count)
            sheet.reveal([spot])
            const at = spotPoint(spot.x, spot.y)
            mousePress(sheet, at.x, at.y)
            mouseMove(sheet, at.x + 20, at.y - 15)                              // slight trembling stays a tap
            mouseRelease(sheet, at.x + 20, at.y - 15)
            verify(page.draft)
            const own = [sheet.unit, sheet.offX, sheet.offY]
            across.clear(); down.clear()
            tap("zoom.all")
            compare(sheet.mode, "ganz")
            movedOnce("Ganze Karte")
            tap("zoom.all")
            compare([sheet.mode, sheet.unit, sheet.offX, sheet.offY], ["frei"].concat(own))   // back to the own view
            movedOnce("Zurück")
            compare(game.match.tiles.length, count)
        }
        // The marker nearby cancels a touch. Then nothing may happen.
        function test_cancelledDrag() {
            resume([until(fresh([anna, beat], { seed: 5, length: "mittel" }), state => state.turn >= 12 && human(state, "legen"))])
            tap("zoom.in"); tap("zoom.in")
            const sheet = watchMap(), before = [sheet.unit, sheet.offX, sheet.offY, sheet.moves]
            mousePress(sheet, 600, 600)
            for (let i = 1; i <= 6; i++) mouseMove(sheet, 600 + i * 40, 600 + i * 40)
            sheet.visible = false                       // takes the touch away from the area, like a cancel
            sheet.visible = true
            mouseRelease(sheet, 840, 840)
            compare([sheet.unit, sheet.offX, sheet.offY, sheet.moves], before)
            compare(taps.count, 0)
            mouseClick(sheet, 600, 600)
            compare(taps.count, 1)
            compare(sheet.moves, before[3])
        }
        // In every corner and at every scale every square in the window can be tapped, no button lies over it.
        function test_noFieldUnderAButton() {
            resume([lateFour()])
            const sheet = watchMap(), page = screen(), window = stage.mapFromItem(sheet, 0, 0, sheet.width, sheet.height)
            eachVisible(page, item => {
                if (item.containsPress === undefined || within(item, sheet) || item.width >= stage.width) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height)
                verify(box.x >= window.x + window.width || box.x + box.width <= window.x || box.y >= window.y + window.height || box.y + box.height <= window.y, item.parent.objectName + " liegt über der Karte")
            })
            for (const unit of [96, 150, 210, 270]) for (const corner of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
                sheet.unit = unit
                sheet.place(corner[0] * 9999, corner[1] * 9999)
                let count = 0
                for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) {
                    if (!sheet.sees({ x: x, y: y }) || sheet.sees({ x: x - 1, y: y }) && sheet.sees({ x: x + 1, y: y }) && sheet.sees({ x: x, y: y - 1 }) && sheet.sees({ x: x, y: y + 1 })) continue
                    if (++count % 3) continue           // squares at the edge of the window, every third one
                    const at = stage.mapFromItem(sheet, sheet.offX + (x + 0.5) * unit, sheet.offY + (y + 0.5) * unit)
                    taps.clear()
                    mouseClick(stage, at.x, at.y)
                    compare(taps.count, 1, unit + " Pixel, Feld " + x + "/" + y)
                    compare([taps.signalArguments[0][0], taps.signalArguments[0][1]], [x, y])
                }
                verify(count > 5)
            }
        }
        // After choosing a tile all possible squares are visible. If they are too small, the first tap enlarges.
        function test_smallFieldsEnlargeFirst() {
            resume([lateFour()])
            const sheet = watchMap(), page = screen()
            for (const unit of [150, 210, 270]) for (const slot of [0, 1, 2, 3]) {
                if (!page.spots[slot].length) continue
                sheet.mode = "frei"
                sheet.show({ unit: unit, x: 0, y: 0 })
                movedOnce("Vorbereiten")
                tap("slot." + slot)
                movedOnce("Wahl bei " + unit)
                for (const spot of page.spots[slot]) verify(sheet.sees(spot), "Feld " + spot.x + "/" + spot.y + " fehlt bei " + unit)
                tap("undo")
                compare(page.slot, -1)
            }
            sheet.tiles = [{ x: 0, y: 0 }, { x: 14, y: 14 }].map(at => Object.assign({}, game.match.tiles[0], at)).concat(game.match.tiles)
            const slot = [0, 1, 2].find(index => page.spots[index].length > 0), spot = page.spots[slot][0]
            tap("slot." + slot)
            tap("zoom.all")
            verify(sheet.unit < 96 && !sheet.touchable, "Die Karte passt noch: " + sheet.unit)
            compare(textOf("status").includes("vergrössern"), true)
            watchMap()
            Display.calls = []; Input.holds = []
            const moves = sheet.moves, at = spotPoint(spot.x, spot.y)
            mouseClick(sheet, at.x, at.y)
            compare([taps.count, page.draft, sheet.unit, sheet.moves], [0, null, 150, moves + 1])
            verify(sheet.sees(spot))
            compare(Display.calls, ["BlinkLater"])
            compare(Input.holds, [500])
            tapField(spot.x, spot.y)
            verify(page.draft)
        }
        // The layer lies above the tiles, follows the map and lets taps through.
        function test_overlay() {
            resume([fresh([anna, beat])])
            const sheet = watchMap()
            sheet.overlay = layer
            const over = see("layer"), check = () => {
                compare([over.unit, over.offX, over.offY, over.width, over.height], [sheet.unit, sheet.offX, sheet.offY, 15 * sheet.unit, 15 * sheet.unit])
                const at = sheet.mapFromItem(over, 0, 0)
                compare([at.x, at.y], [sheet.offX, sheet.offY])
            }
            check()
            tap("zoom.in"); check()
            tap("zoom.all"); check()
            const tile = game.match.tiles[0]
            tapField(tile.x, tile.y)
            compare(taps.count, 1)
            compare(over.parent.objectName, "overlay")
            sheet.overlay = null
            compare(find("layer"), null)
        }
        // Exactly two image sizes, also for masterpieces and the draft
        function test_twoPictureSizes() {
            resume([lateFour()])
            const sheet = map(), works = ["dom", "leuchtturm", "bergfeste"]
            sheet.tiles = game.match.tiles.map((entry, at) => at < works.length ? Object.assign({}, entry, { building: { kind: works[at], owner: at, turn: 0 } }) : entry)
            for (const work of works) verify(shownPictures(sheet).some(source => source.endsWith("bauten/" + work + ".png")), work)
            for (const unit of [96, 125, 150, 180, 210, 270]) {
                sheet.show({ unit: unit, x: 0, y: 0 })
                sheet.draft = { x: 1, y: 1, tile: 3, rot: 1 }
                for (const source of shownPictures(sheet)) compare(source.includes("/klein/"), unit <= 150, unit + ": " + source)
            }
        }
        function shownPictures(sheet) {
            const list = []
            eachVisible(sheet, item => {
                const source = String(item.source || "")
                if (!/art\/(klein\/)?(tiles|bauten)\//.test(source)) return
                compare(item.status, Image.Ready, source)
                verify(item.sourceSize.width === item.implicitWidth)
                list.push(source)
            })
            verify(list.length > 0)
            return list
        }
        // The map brings new tiles outside the image into view, a square just tapped never moves it.
        function test_followsOnlyUnseenTiles() {
            resume([until(fresh([anna, beat], { seed: 5, length: "mittel" }), state => state.turn >= 20 && human(state, "legen"))])
            const sheet = watchMap(), page = screen()
            const spot = aim(), moves = sheet.moves
            tap("lay")
            compare(sheet.moves, moves)                 // the own square
            tap("undo.build")
            compare(sheet.moves, moves)
            tap("zoom.in"); tap("zoom.in")
            const far = page.spots.reduce((all, one) => all.concat(one), []).find(one => { sheet.place(one.x > 7 ? 9999 : -9999, one.y > 7 ? 9999 : -9999); return !sheet.sees(one) })
            verify(far, "kein Feld ausserhalb")
            watchMap()
            const unit = sheet.unit, slot = page.spots.findIndex(list => list.indexOf(far) >= 0)
            game.act({ type: "legen", slot: slot === 3 ? "merk" : slot, rot: far.rots[0], x: far.x, y: far.y })
            verify(sheet.sees(far))
            compare(sheet.unit, unit)
            movedOnce("Fremdes Plättchen")
        }

        function test_undo() {
            resume([until(fresh([anna, beat]), state => state.turn >= 4 && human(state, "legen"))])
            const before = JSON.stringify(game.match)
            compare(see("undo").enabled, false)
            aim()
            tap("undo")                                 // first discards the draft
            compare(screen().draft, null)
            aim()
            tap("lay")
            verify(JSON.stringify(game.match) !== before)
            tap("undo.build")
            compare(JSON.stringify(game.match), before)
            compare(JSON.stringify(saved().games[0].state), before)
            compare(map().created - 1, game.match.tiles.length)
            compare(see("undo").enabled, false)
            aim(); tap("lay"); tap("end")
            compare(see("undo").enabled, false)         // after the end of the turn there is nothing left to undo
        }
        // "Undo" first takes back the own selection. As long as something is still selected, every completed step stays.
        function test_undoTakesTheChoiceFirst() {
            const start = busy()
            start.players.forEach(player => { player.goods = [6, 6, 6, 6] })
            resume([start])
            const page = screen(), before = JSON.stringify(game.match)
            tap("bank"); tap("give.holz"); tap("take.gold"); tap("bank.trade"); tap("bank.close")
            const traded = JSON.stringify(game.match)
            verify(traded !== before)
            aim()
            const slot = page.slot, draft = JSON.stringify(page.draft)
            tap("slot." + slot)                         // tapping again changes nothing
            compare([page.slot, JSON.stringify(page.draft)], [slot, draft])
            tap("undo"); compare([page.draft, page.slot, JSON.stringify(game.match)], [null, slot, traded])
            verify(textOf("status").includes("«Zurücknehmen» legt das Plättchen zurück"), textOf("status"))
            tap("slot." + slot); compare(page.slot, slot)
            tap("undo"); compare([page.slot, JSON.stringify(game.match)], [-1, traded])
            tap("undo"); compare(JSON.stringify(game.match), before)
            compare(see("undo").enabled, false)
            aim(); tap("lay")
            const laid = JSON.stringify(game.match), kind = page.options.find(one => one.affordable).building
            tap("build." + kind); tap("build." + kind); compare(page.building, kind)
            verify(page.preview.gains.points > 0)
            tap("undo.build"); compare([page.building, JSON.stringify(game.match)], ["", laid])
            tap("undo.build"); compare(JSON.stringify(game.match), before)
        }
        function test_reserveAndSwap() {
            const rich = fresh([anna, beat])
            rich.players[0].goods = [2, 1, 2, 3]
            resume([rich])
            tap("slot.0")
            const kept = game.match.display[0]
            tap("hold")
            compare(game.match.players[0].hold, kept)
            compare(see("undo").enabled, false)         // a new card is open
            compare(see("swap").enabled, false)         // one of the two per turn
            tap("slot.1")
            compare(see("hold").enabled, false)
            aim(); tap("lay"); tap("end")
            const other = game.match.display.slice(), stack = game.match.stack.length
            if (game.match.players[1].goods[3] >= 1) {
                tap("swap")
                verify(JSON.stringify(other) !== JSON.stringify(game.match.display) || stack !== game.match.stack.length)
                compare(see("swap").enabled, false)
            }
            playTurn(false)
            if (screen().spots[3].length) {             // place the noted tile
                tap("slot.3")
                const spot = screen().spots[3][0]
                tapField(spot.x, spot.y)
                tap("lay")
                compare(game.match.players[0].hold, null)
                compare(game.match.tiles[game.match.tiles.length - 1].tile, kept)
            }
        }

        // --- Building ---

        // Exactly one resource is missing for the farmhouse, a trade helps. The costs come from the rules.
        function tradingGame() {
            const farm = state => Engine.buildOptions(state).find(option => option.building === "hof" && !option.reason && option.cost.some(amount => amount > 0))
            const state = until(fresh([anna, beat], { seed: 11 }), one => one.turn === 2 && human(one, "bauen") && !one.used.builds && farm(one))
            const names = ["holz", "stein", "nahrung", "gold"], plan = farm(state), goods = plan.cost.slice()
            const need = goods.findIndex(amount => amount > 0), give = goods.indexOf(0)
            goods[need]--
            goods[give] = 9
            state.players[0].goods = goods
            resume([state])
            if (screen().site.x !== plan.x || screen().site.y !== plan.y) tapField(plan.x, plan.y)
            return { goods: goods, cost: plan.cost, need: need, give: give, needed: names[need], given: names[give] }
        }
        function test_buildWithTrade() {
            const plan = tradingGame(), page = screen(), before = JSON.stringify(game.match)
            compare(textOf("status"), "Anna: Wähle ein Gebäude oder beende den Zug")
            compare(see("end").kind, "neben")           // with a trade something is affordable
            tap("build.hof")
            verify(says("Tauschen und bauen", see("build")))
            verify(detail().includes("Die Bank nimmt 3 ") && detail().includes(" und gibt 1 "), detail())
            const points = game.match.players[0].points + page.preview.gains.points, saves = store.saves
            tap("build")
            compare(store.saves, saves + 1)             // trade and building are one step
            compare(game.match.players[0].points, points)
            compare(game.match.players[0].goods[plan.give], 6)
            compare(game.match.players[0].goods[plan.need], 0)
            compare(game.match.tiles.filter(entry => entry.building && entry.building.turn === 2).length, 1)
            compare(see("build").enabled, false)        // one building per turn
            compare(see("end").kind, "haupt")
            tap("undo.build")
            compare(JSON.stringify(game.match), before)
            const poor = JSON.parse(before)
            poor.players[0].goods = [0, 0, 0, 0]
            resume([poor])
            compare(see("end").kind, "haupt")           // nothing is affordable
            compare(see("bank.build").enabled, true)
        }
        function test_bankDuringBuilding() {
            const plan = tradingGame(), before = JSON.stringify(game.match)
            tap("bank.build")
            compare(see("bank.trade").enabled, false)
            compare(see("bank.undo").enabled, false)    // placing does not take the bank back
            compare(find("tap", see("give." + plan.needed)).enabled, plan.goods[plan.need] >= 3)
            tap("give." + plan.given)
            compare(see("bank.undo").enabled, false)
            compare(find("tap", see("take." + plan.given)).enabled, false)
            tap("take." + plan.needed)
            tap("bank.trade")
            compare(game.match.players[0].goods[plan.need], plan.cost[plan.need])
            tap("bank.undo")
            compare(JSON.stringify(game.match), before)
            compare(see("bank.undo").enabled, false)
            compare(game.match.phase, "bauen")
            tap("give." + plan.given); tap("take." + plan.needed); tap("bank.trade"); tap("bank.close")
            compare(see("end").kind, "neben")           // now something is affordable
            tap("build.hof")
            verify(says("Bauen", see("build")) && !says("Tauschen", see("build")))
            tap("build")
            see("bank.build")                           // open even after building
            tap("bank.build"); tap("bank.close")
        }
        function test_quickOptionEndsTheTurn() {
            const state = until(fresh([anna, beat]), one => one.turn >= 2 && human(one, "bauen") && !one.used.builds && Engine.buildOptions(one).some(option => option.affordable && !option.reason))
            resume([state])
            tap("menu"); tap("menu.optionen"); tap("on", see("option.quick")); tap("close"); tap("close")
            compare(saved().prefs.quick, true)
            const option = screen().options.find(one => one.affordable)
            tap("build." + option.building); tap("build")
            compare(game.match.turn, state.turn + 1)
            // With two permitted buildings the turn only ends after the second.
            const two = Object.assign({}, state, { event: "zimmerleute", players: state.players.map(player => Object.assign({}, player, { goods: [9, 9, 9, 9] })) })
            resume([two], { quick: true, hints: false })
            verify(textOf("status").includes("zweimal"))
            tap("build." + screen().options.find(one => one.affordable).building); tap("build")
            compare([game.match.turn, game.match.used.builds], [state.turn, 1])
            verify(textOf("status").includes("noch einmal"))
        }
        function test_infoCard() {
            resume([until(fresh([anna, beat], { length: "mittel" }), one => one.turn >= 16 && human(one, "legen"))])
            const tile = game.match.tiles.find(one => one.building)
            verify(tile, "kein Gebäude im Stand")
            tapField(tile.x, tile.y)
            compare(textOf("status"), Tiles.TILES[tile.tile].name)
            verify(says("von " + game.match.players[tile.building.owner].name))
            tap("card.close")
            compare(screen().card, null)
            compare(textOf("status").includes("Wähle ein Plättchen"), true)
        }

        // --- Computer opponents ---

        function test_gameAgainstComputerToTheEnd() {
            resume([fresh([anna, jakob])])
            changes.target = game
            for (let guard = 0; game.match.phase !== "ende"; guard++) {
                verify(guard < 12)
                changes.clear()
                const turn = game.match.turn
                playTurn(guard % 3 === 0)
                awaitHuman()
                if (game.match.phase !== "ende") {
                    compare(game.match.turn, turn + 2)
                    verify(changes.count <= 4)          // place, build, end and exactly one change for the opponent
                    verify(detail().includes("Jakob"), detail())
                    compare(map().created, game.match.tiles.length)
                }
            }
            changes.target = null
            settle()
            see("sieg", game)
            const levels = saved().stats.levels.geselle
            compare(levels.played, 1)
        }
        function test_fourPlayers() {
            resume([until(fresh([anna, jakob, kunigunde, adelheid]), state => state.turn >= 28 && human(state, "legen"))])
            for (let guard = 0; game.match.phase !== "ende"; guard++) {
                verify(guard < 5)
                playTurn(true)
                awaitHuman()
            }
            settle()
            for (const at of [0, 1, 2, 3]) see("rank." + at, game)
            compare(saved().finished[0].players.length, 4)
        }
        function test_waitAfterRival() {
            resume([fresh([anna, jakob])], { wait: true })
            playTurn(false)
            tryVerify(() => game.waiting, 60000)
            see("proceed")
            verify(textOf("rival").length > 0)
            verify(see("player.1").active && !see("player.0").active, "Das Band gehört nicht zum beschriebenen Zug")
            boot()                                      // the turn is already saved
            enter()
            compare(game.match.turn, 2)
            compare(game.waiting, false)
            playTurn(false)
            tryVerify(() => game.waiting, 60000)
            tap("proceed")
            compare(screen().mine, true)
        }
        function thinkingGame(level) {
            const strong = Object.assign({}, jakob, { level: level })
            resume([until(fresh([anna, strong], { length: "lang", seed: 2 }), state => state.turn >= 24 && human(state, "bauen"))])
            tap("end")
        }
        function test_pauseWhileThinking() {
            thinkingGame("fuerst")
            game.pace = 700
            verify(game.thinking)
            const turn = game.match.turn
            stage.pauseGame ? stage.pauseGame() : game.pauseRequested()
            settle()
            compare(topmost().objectName, "pauseMenu")
            wait(1500)
            compare(game.match.turn, turn)              // in the pause nothing changes
            tap("pause.continue")
            awaitHuman()
            compare(game.match.turn, turn + 1)
        }
        function test_leaveWhileThinking() {
            thinkingGame("fuerst")
            const turn = game.match.turn, begun = Date.now()
            game.pauseRequested()
            tap("pause.leave")
            settle()
            compare(game, null)
            verify(Date.now() - begun < 3000)
            boot()
            enter()
            awaitHuman()                                // the opponent starts its turn anew
            compare(game.match.turn, turn + 1)
        }
        function test_tableAndRestartWhileThinking() {
            thinkingGame("fuerst")
            tap("menu"); tap("menu.tisch")
            see("tisch", game)
            wait(600)
            compare(game.match, null)                   // the late answer changes nothing
            tap("continue")
            game.pauseRequested()
            tap("pause.restart")
            if (stage.dialog.visible) tap("action." + (find("action.ja") ? "ja" : "neu"))
            settle()
            compare(game.match.turn, 0)
            compare(saved().games.length, 1)
            compare(game.match.players.map(player => player.name), ["Anna", "Jakob"])
        }
        // If the compute thread does not answer, the game continues anyway, and it says why.
        function test_silentRivalIsReplaced() {
            resume([fresh([anna, jakob])])
            game.patience = 100
            aim(); tap("lay")
            game.halted = true                          // no further slice is requested
            tap("end")
            game.job++                                  // and the answer belongs to an old order
            game.halted = false
            tryVerify(() => game.match.turn === 2, 5000)
            verify(textOf("status").includes("antwortete nicht"))
            aim(); tap("lay")
            verify(!textOf("status").includes("antwortete nicht"))
        }
        // Partial answers do not extend the upper limit.
        function test_slowRivalHasALimit() {
            thinkingGame("fuerst")
            const turn = game.match.turn
            game.cancelJob()
            game.patience = 60
            const begun = Date.now()
            game.ask()
            tryVerify(() => game.match.turn > turn, 20000)
            verify(textOf("status").includes("antwortete nicht"), "Der Gegner war schneller als die Grenze")
            saved()
        }

        // --- Masterpieces, gifts, events ---

        function test_worksInTheChoice() {
            const near = state => human(state, "bauen") && !state.used.builds && Engine.buildOptions(state).some(option => option.work && !option.reason)
            const state = until(fresh([anna, beat], Object.assign({ length: "mittel", scenario: "kueste", seed: 3 }, everything)), near)
            state.players.forEach(player => { player.goods = [9, 9, 9, 9] })
            resume([state])
            const work = Engine.buildOptions(state).find(option => option.work && !option.reason), page = screen()
            if (page.site.x !== work.x || page.site.y !== work.y) tapField(work.x, work.y)
            tap("build." + work.building)
            verify(detail().length > 20)        // effect in one sentence
            tap("build")
            const own = game.match.works.find(one => one.id === work.building)
            compare(own.owner, game.match.current)
            tap("menu"); tap("menu.bauten"); tap("tab.1")
            verify(says("Gehört", see("work." + work.building)) && says(game.match.players[own.owner].name, see("work." + work.building)))
            const other = game.match.works.find(one => one.owner === null)
            verify(says("Noch frei", see("work." + other.id)))
            tap("close"); tap("menu.verlauf")           // "Back" leads to the menu again
            verify(says("baut "))
            tap("close"); tap("close")
            tap("undo.build")
            compare(game.match.works.find(one => one.id === work.building).owner, null)
        }
        function test_giftsAreExplained() {
            resume([fresh([anna, jakob], everything)])
            tap("player.1")
            see("auftraege", game)
            const texts = [textOf("gift")]
            tap("tab.0")
            texts.push(textOf("gift"))
            verify(texts[0].startsWith("Gabe «") && texts[1].startsWith("Gabe «") && texts[0] !== texts[1], texts.join(" | "))
            tap("close")
            tap("orders")                               // for a human always their tasks
            compare(see("auftraege", game).seat, 0)
        }
        function test_fullStore() {
            const state = fresh([anna, beat])
            state.players[0].goods = [9, 2, 9, 0]
            resume([state])
            see("voll.holz", see("player.0")); see("voll.nahrung", see("player.0"))
            compare(find("voll.stein", see("player.0")), null)
            for (const index of [0, 1, 2]) for (const spot of screen().spots[index].slice(0, 1)) {
                if (screen().slot !== index) tap("slot." + index)
                tapField(spot.x, spot.y)
                const lost = Engine.preview(state, screen().lay()).items.some(item => item.kind === "verfall")
                compare(detail().includes("Lager voll"), lost)
            }
        }
        function test_endIsAnnounced() {
            const last = until(fresh([anna, beat], { length: "kurz" }), state => Engine.roundsLeft(state) === 1 && human(state, "legen"))
            resume([last])
            compare(textOf("round"), "Noch 2 Runden")
            verify(detail().includes("Danach zählen offene Gebiete"), detail())
            resume([until(last, state => Engine.roundsLeft(state) === 0 && human(state, "legen"))])
            compare(textOf("round"), "Letzte Runde")
        }
        // When a task is fulfilled, its name is in the preview beforehand and in the review afterwards.
        function test_ordersAreNamed() {
            let before = null
            for (let seed = 1; seed < 30 && !before; seed++) for (let state = fresh([anna, beat], { length: "mittel", seed: seed }); state.phase !== "ende" && !before; state = step(state))
                if (state.phase === "bauen" && Engine.roundsLeft(state) > 2 && Engine.preview(state, { type: "ende" }).items.some(item => item.kind === "auftrag" && item.player === state.current)) before = state
            verify(before, "kein Auftrag in dreissig Partien")
            resume([before])
            const seat = before.current, id = Engine.preview(before, { type: "ende" }).items.find(item => item.kind === "auftrag" && item.player === seat).order, name = Engine.progress(before, seat).find(order => order.id === id).name
            verify(detail().includes(name), detail())
            tap("end")
            playTurn(false)
            verify(detail().includes("Du hast «" + name + "» erfüllt"), detail())
            tap("menu"); tap("menu.verlauf")
            verify(says("«" + name + "»"))
        }
        // Points from others' turns name their reason: before placing, after, in the review, the history and the opponent box.
        // If there is no room for reasons, the last line names the remaining points. The sum then matches the number of the turn.
        function test_reasonsAddUp() {
            const match = fresh([anna, beat]), gain = (points, text) => ({ kind: "bauen", rubric: "gebaeude", player: 0, points: points, text: text })
            const items = [gain(7, "Ein Dorf: 7 Punkte."), gain(5, "Ein Wald: 5 Punkte."), gain(4, "Eine Route: 4 Punkte."), gain(2, "Ein Hof: 2 Punkte."), gain(1, "Eine Mühle: 1 Punkt.")]
            const plain = lines => lines.map(line => line.replace(/\u00a0/g, " "))
            compare(plain(Texts.reasonLines(match, items.slice(0, 4), 0, 4, 92, 4)), ["Ein Dorf: 7 Punkte.", "Ein Wald: 5 Punkte.", "Eine Route: 4 Punkte.", "Ein Hof: 2 Punkte."])
            compare(plain(Texts.reasonLines(match, items, 0, 4, 92, 5)), ["Ein Dorf: 7 Punkte.", "Ein Wald: 5 Punkte.", "Eine Route: 4 Punkte.", "Ein Hof: 2 Punkte.", "Dazu 1 Punkt aus einem weiteren Grund."])
            compare(plain(Texts.reasonLines(match, items, 0, 4, 92, 3)), ["Ein Dorf: 7 Punkte.", "Ein Wald: 5 Punkte.", "Dazu 7 Punkte aus weiteren Gründen."])
            compare(plain(Texts.reasonLines(match, items, 0, 4, 92, 3, ["Anna baut."])), ["Anna baut.", "Ein Dorf: 7 Punkte.", "Dazu 12 Punkte aus weiteren Gründen."])
        }

        function test_foreignPointsHaveReasons() {
            let before = null, after = null, laying = null
            for (let seed = 1; seed < 60 && !before; seed++) for (let state = fresh([anna, beat], { length: "mittel", seed: seed }); state.phase !== "ende" && !before; state = step(state)) {
                if (state.phase !== "legen" || Engine.roundsLeft(state) < 3) continue
                const actions = Ai.plainTurn(state), done = Engine.apply(state, actions[0])
                if (actions[0].type === "legen" && actions[0].slot !== "merk" && done.items.filter(item => item.player !== state.current && item.points).length === 1) { before = state; laying = actions[0]; after = done }
            }
            verify(before, "kein fremder Punkt in sechzig Partien")
            const gift = after.items.find(item => item.player !== before.current && item.points), other = before.players[gift.player].name, reason = other + ": " + gift.text
            resume([before])
            tap("slot." + laying.slot)
            screen().aim(screen().spots[laying.slot].find(spot => spot.x === laying.x && spot.y === laying.y), laying.rot)
            verify(detail().includes(reason), detail())
            tap("lay")
            verify(detail().includes(reason), detail())
            tap("end")
            const recap = Texts.recapOf(game.match, game.match.log[game.match.log.length - 1]), rubric = ({ routen: "Handelsrouten", gebiete: "Gebiete", auftraege: "Aufträge", werke: "Meisterwerke" })[gift.rubric]
            compare(recap.brief.endsWith(" (" + other + " +" + gift.points + " für " + rubric + ")"), true, recap.brief)
            verify(recap.text.replace(/\u00a0/g, " ").includes(gift.text), recap.text)
            tap("menu"); tap("menu.verlauf")
            const row = see("turn." + before.turn)
            verify(textOf("reasons", row).replace(/\u00a0/g, " ").includes(reason), textOf("reasons", row))
            tap("close"); tap("close")
            game.waiting = true                         // the same sentences as in an opponent's box
            verify(textOf("rival.lines").replace(/\u00a0/g, " ").includes(reason), textOf("rival.lines"))
        }
        // Several entries of another player are shown as a sum with their categories.
        function test_severalForeignPoints() {
            const match = fresh([anna, beat]), gain = (rubric, points, text) => ({ kind: "gebiet", player: 1, rubric: rubric, points: points, text: text, cells: [] })
            compare(Texts.reasonsOf(match, [gain("gebiete", 4, "a"), gain("routen", 6, "b"), gain("gebiete", 1, "c")], 0, 3), [["Beat erhält 11\u00a0Punkte, davon\u00a06 für Handelsrouten und\u00a05 für Gebiete.", "Beat erhält 11\u00a0Punkte für Handelsrouten und Gebiete."]])
            compare(Texts.reasonsOf(match, [gain("routen", 4, "a"), gain("routen", 6, "b")], 0, 3), ["Beat erhält 10\u00a0Punkte für Handelsrouten."])
        }
        // After building it shows what the building brought, even if a hint appeared before.
        function test_buildShowsTheResult() {
            const near = state => human(state, "bauen") && !state.used.builds && state.event !== "zimmerleute" && Engine.buildOptions(state).some(option => option.affordable && !option.reason && option.points !== 0)
            const state = until(fresh([anna, beat]), near)
            const hint = { id: "bauen", text: "Jetzt darfst du bauen." }
            const raise = () => { const one = screen().options.find(option => option.affordable); tap("build." + one.building); tap("build") }
            const result = what => { compare(game.lesson, null); verify(!detail().includes(hint.text) && /bringt|brachte/.test(detail()), what + ": " + detail()); compare(find("gain").visible, true, what) }
            resume([state])
            game.lesson = hint
            compare(detail(), hint.text)
            raise(); result("Bauen")
            tap("undo.build"); compare(game.lesson, null); verify(!detail().includes(hint.text))
            // two buildings among carpenters
            const two = Object.assign({}, state, { event: "zimmerleute", players: state.players.map(player => Object.assign({}, player, { goods: [9, 9, 9, 9] })) })
            resume([two])
            game.lesson = hint
            raise(); result("erster von zwei")
            const place = screen().sites.find(one => one.level === 2)
            verify(place, "kein zweiter Bau möglich")
            if (screen().site.x !== place.x || screen().site.y !== place.y) tapField(place.x, place.y)
            raise(); result("zweiter von zwei")
            // with a trade before it
            tradingGame()
            game.lesson = hint
            tap("build.hof"); tap("build"); result("Tauschen und bauen")
        }
        // In the last round only those still deliver who have their turn ahead of them.
        function test_lastDelivery() {
            const rich = state => state.players.every((_, seat) => Engine.income(state, seat).some(amount => amount > 0))
            for (const round of [9, 10]) {
                const state = until(fresh([anna, beat]), one => one.round === round && one.current === 1 && human(one, "legen"))
                verify(state.rounds === 10 && rich(state), "beide brauchen Betriebe")
                resume([state])
                tap("menu"); tap("menu.punkte")
                compare(says("Keine Lieferung mehr", see("income.0")), round === 10, "schon am Zug gewesen, Runde " + round)
                verify(!says("Keine Lieferung mehr", see("income.1")) && !says("Noch keine Betriebe", see("income.1")))
            }
        }
        function test_chapterGoals() {
            const plan = Chronicle.chapterGame("feld", anna), state = Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed)
            resume([state])
            tap("orders")
            verify(says("Das erste Feld"))
            for (const at of [0, 1, 2]) see("goal." + at)
            verify(says("0 von 3", see("goal.0")))
            tap("close")
            tap("menu")
            verify(says("Das erste Feld"))
            compare(find("resume", game), null)        // only one way back
            tap("close")
            see("partie", game)
        }

        // --- Hints, advice, overview, review ---

        function test_lessons() {
            resume([fresh([anna, beat])], {})
            compare(game.lesson.id, "legen")
            compare(detail(), game.lesson.text)
            compare(saved().prefs.seen || [], [])       // it is saved with the next step
            aim()
            verify(detail() !== game.lesson.text)
            tap("lay")
            compare(game.lesson.id, "bauen")            // a second one only because it belongs to building right now
            compare(detail().includes(game.lesson.text), true)
            const shown = ["legen", "bauen"]
            tap("undo.build"); compare(game.lesson, null)
            aim(); tap("lay"); compare(game.lesson, null)       // placing again brings no third one
            compare(saved().prefs.seen, shown)
            for (let guard = 0; guard < 9; guard++) {
                tap("end")
                if (game.lesson) { verify(!shown.includes(game.lesson.id), game.lesson.id + " erscheint zweimal"); shown.push(game.lesson.id) }
                const early = game.lesson
                aim(); tap("lay")
                if (game.lesson) { verify(!early || ["bank", "einfluss"].includes(game.lesson.id), game.lesson.id); verify(!shown.includes(game.lesson.id)); shown.push(game.lesson.id); compare(detail().includes(game.lesson.text), true) }
            }
            verify(shown.length >= 4 && shown.includes("auftraege"), shown.join())
            compare(saved().prefs.seen.slice().sort(), shown.sort())
            tap("menu"); tap("menu.optionen"); tap("off", see("option.hints"))
            compare(saved().prefs.hints, false)
            tap("close"); tap("close")
            for (let guard = 0; guard < 3; guard++) { tap("end"); compare(game.lesson, null); aim(); tap("lay"); compare(game.lesson, null) }
            tap("menu"); tap("menu.optionen"); tap("on", see("option.hints"))
            compare([saved().prefs.hints, saved().prefs.seen], [true, []])      // from the beginning
            tap("close"); tap("close")
        }
        // asks for advice and waits until it is there
        function askAdvice() {
            tap("advice")
            if (stage.dialog.visible) tap("action.ja")
            const since = Date.now()
            while (game.advising && Date.now() - since < 60000) wait(20)
            verify(game.advice !== null, "Der Rat bleibt aus nach " + (Date.now() - since) + " ms: " + JSON.stringify([game.notice, game.advising, game.halted, game.owed, game.job, game.patience]))
        }
        function test_advice() {
            const state = until(fresh([anna, jakob], Object.assign({ length: "mittel", seed: 4 }, everything)), one => one.turn >= 8 && human(one, "legen"))
            resume([state])
            tap("advice")
            verify(says("zählt nicht"))                 // beforehand it says what it costs
            tap("action.nein")
            compare([game.advising, game.match.advised || false], [false, false])
            const saves = store.saves
            askAdvice()
            compare(store.saves, saves + 1)             // the note is saved, otherwise nothing has happened
            compare(saved().games[0].state.advised, true)
            compare(JSON.stringify(Object.assign({}, game.match, { advised: undefined })), JSON.stringify(Object.assign({}, state, { advised: undefined })))
            verify(textOf("status").startsWith("Der Rat empfiehlt"))
            compare(detail(), game.advice.reason)
            // accept suggestions until the turn is over
            for (let guard = 0; game.match.turn === state.turn; guard++) {
                verify(guard < 8)
                const step = game.advice.step
                if (step === "legen") { compare([screen().draft.x, screen().draft.y, screen().draft.rot], [game.advice.x, game.advice.y, game.advice.rot]); tap("lay") }
                else if (step === "merken") tap("hold")
                else if (step === "auslage") tap("swap")
                else if (step === "bauen") { compare(screen().building, game.advice.building); tap("build") }
                else tap("end")
                compare(game.advice, null)              // every step needs new advice
                if (game.match.turn === state.turn) { askAdvice(); verify(!stage.dialog.visible) }
            }
            awaitHuman()
            // A tap discards advice and calculation, Undo keeps the note.
            tap("advice")
            tap("slot." + [0, 1, 2].find(index => screen().spots[index].length > 0))
            compare([game.advising, game.advice], [false, null])
            aim(); tap("lay"); tap("undo.build")
            compare(game.match.advised, true)
            tap("advice")
            tap("pause")
            compare(game.advising, false)
            tap("pause.continue")
            wait(300)
            compare(game.advice, null)
        }
        // In a chapter the question says what the advice looks out for. In book 1 it is on the chapter page.
        function test_adviceInAChapter() {
            const plan = Chronicle.chapterGame(Chronicle.CHAPTERS.find(one => one.book === 2).id, anna)
            resume([Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed)])
            awaitHuman()
            tap("advice")
            verify(says("Der Rat achtet auf Punkte, nicht auf die Ziele des Kapitels.") && says("zählt nicht"))
            tap("action.nein")
            resume([fresh([anna, beat])])
            tap("advice")
            compare(says("Ziele des Kapitels"), false)
            tap("action.nein")
        }
        // Even a long sentence of advice can be read in full, next to the sum and next to the symbol.
        function test_longAdviceFits() {
            const words = "Lege «Strassenmarkt» hier und baue danach einen Handelsposten. Zusammen bringt dir das 12 Punkte: 7 für die Handelsroute und 5 für das Gebäude. Von hier aus kannst du später weitere Handelsrouten bauen. Das bringt dich beim Auftrag «Landeskunde» weiter. ".repeat(3)
            const fits = length => {
                screen().tip = words.slice(0, length).replace(/ $/, ".")
                wait(0)
                const label = see("detail")
                return !label.truncated && label.contentHeight <= label.height && label.contentWidth <= label.width && label.fontInfo.pixelSize >= 28
            }
            const limits = [], stride = 5
            resume([until(fresh([anna, beat]), one => one.turn >= 2 && human(one, "legen"))])
            const spot = screen().spots[0][0]
            for (const step of ["legen", "merken"]) {
                game.advice = { step: step, slot: 0, x: spot.x, y: spot.y, rot: spot.rots[0], reason: "Kurz." }
                compare([screen().topic, find("gain") !== null], ["rat", step === "legen"])
                verify(fits(190), step + ": 190 Zeichen passen nicht")
                let most = 190
                while (most < 700 && fits(most + 10 * stride)) most += 10 * stride
                limits.push(most)
            }
            console.log("Längster Satz des Rats, der ganz passt: " + limits.join(" und ") + " Zeichen")
            verify(Math.min.apply(null, limits) >= 350, limits.join())
        }
        // In book 1 advice costs nothing and is not noted.
        function test_adviceInTheFirstBook() {
            const plan = Chronicle.chapterGame("feld", anna)
            resume([Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed)])
            tap("advice")
            compare(stage.dialog.visible, false)
            tryVerify(() => game.advice !== null, 60000)
            compare(game.match.advised || false, false)
        }
        // An undo must not make disappear advice that only came after placing.
        function test_adviceSurvivesUndo() {
            resume([until(fresh([anna, beat]), state => state.turn >= 4 && human(state, "legen"))])
            aim(); tap("lay")
            askAdvice()
            if (screen().building !== "") tap("undo.build")
            tap("undo.build")
            compare([game.match.phase, game.match.advised, saved().games[0].state.advised], ["legen", true, true])
        }
        function test_overviewOfOwnership() {
            resume([lateFour()])
            const sheet = watchMap(), page = screen(), before = [sheet.unit, sheet.offX, sheet.offY]
            Display.calls = []; Input.holds = []
            tap("overview")
            verify(find("besitz"))
            verify(find("region.0"), "kein Gebiet beziffert")
            // The symbol next to the number names the landscape, not only the colour of the edge.
            const kinds = []
            for (let at = 0; find("region." + at); at++) {
                const tag = see("region." + at), sign = find("region.kind", tag)
                compare(sign.name, tag.modelData.wood ? "gebiet-wald" : "gebiet-gebirge")
                compare(sign.status, Image.Ready)
                kinds.push(sign.name)
            }
            verify(kinds.includes("gebiet-wald") && kinds.includes("gebiet-gebirge"), kinds.join())
            compare(Display.calls, ["BlinkLater"])
            verify(Input.holds.includes(500))
            compare([sheet.unit, sheet.offX, sheet.offY], before)
            tap("zoom.in"); see("besitz")               // stays when enlarging
            tap("overview")
            compare(find("besitz"), null)
            tap("overview")
            tap("slot." + [0, 1, 2].find(index => page.spots[index].length > 0))
            compare(find("besitz"), null)               // one tile selected
            tap("overview"); see("besitz")
            aim(); tap("lay"); tap("overview"); tap("end")
            compare(find("besitz"), null)               // the turn changes
        }
        // If the advice is to end the turn, the building cards stay, and placing points are not next to its sentence.
        function test_adviceToEndKeepsTheChoice() {
            tradingGame()
            const kinds = screen().options.map(one => one.building).join(), site = JSON.stringify(screen().site)
            verify(kinds !== "")
            Input.holds = []
            game.advising = true
            game.counsel({ step: "ende", reason: "Das bringt dir 7 Punkte für den Auftrag «Schatzkammer»." })
            verify(Input.holds.indexOf(500) >= 0)       // the buttons switch by themselves
            compare(textOf("status"), "Der Rat empfiehlt: Zug beenden")
            compare(screen().options.map(one => one.building).join(), kinds)
            compare(JSON.stringify(screen().site), site)
            see("build." + kinds.split(",")[0])
            verify(!says("Lege weiter und baue im nächsten Zug", screen()))
            compare(find("gain", screen()), null)
            verify(detail().includes("Schatzkammer"), detail())
            compare(see("end").kind, "haupt")
            tap("bank.build"); tap("bank.close")
            compare(screen().options.map(one => one.building).join(), kinds)
        }

        // Under the bank and the review the map takes no move, and a fresh hint takes precedence over an old message.
        function test_mapWaitsForItsPanel() {
            resume([busy()])
            const slot = [0, 1, 2].find(index => screen().spots[index].length > 0), spot = screen().spots[slot][0]
            game.notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            compare(textOf("status"), game.notice)
            screen().touched(spot.x, spot.y)
            compare(textOf("status"), "Wähle zuerst unten ein Plättchen")
            game.notice = ""
            tap("slot." + slot)
            tap("bank")
            const x = see("bank.close").x
            screen().touched(spot.x, spot.y)
            compare(screen().draft, null)
            compare(see("bank.close").x, x)
            tap("bank.close")
            screen().touched(spot.x, spot.y)
            verify(screen().draft)
        }

        function test_recapAfterALongBreak() {
            const state = until(fresh([anna, jakob, kunigunde], { events: true }), one => one.turn >= 9 && one.nextEvent && human(one, "legen"))
            resume([state])
            compare(find("tap", see("event")).enabled, true)
            screen().recap = true
            compare(textOf("status"), "Was bisher geschah")
            for (const name of ["Anna", "Jakob", "Kunigunde"]) verify(textOf("recap.lines").includes(name + " "), name)
            compare(find("tap", see("event")).enabled, false)                  // otherwise the events would be shown afterwards
            tap("recap.close")
            compare(JSON.stringify(game.match), JSON.stringify(state))
            playTurn(false)
        }

        // All open tasks are shown, also next to an event. There are only more than seven if the rules grow.
        function test_recapNamesAllOrders() {
            let state = null
            for (let seed = 1; seed < 40 && !state; seed++) {
                const one = until(fresh([Object.assign({}, broad, { character: "adelheid" }), beat, jakob, kunigunde], Object.assign({ length: "lang", seed: seed }, everything)), late => late.turn >= 16 && human(late, "legen") && late.current === 0)
                if (one.nextEvent && Engine.progress(one, 0).filter(order => !order.done).length === 7) state = one
            }
            verify(state, "nie sieben offene Aufträge")
            const open = match => Engine.progress(match, 0).filter(order => !order.done).map(order => order.name)
            resume([state])
            screen().recap = true
            see("recap.event")
            for (const name of open(state)) verify(says(name), name)
            compare(find("recap.more"), null)
            look("Sieben Aufträge")
            const all = [].concat(state.players[0].orders, state.players[1].orders, state.players[2].orders).map(order => ({ id: order.id, done: false }))
            const more = Object.assign({}, state, { players: state.players.map((player, seat) => seat ? player : Object.assign({}, player, { orders: all })) })
            game.match = more
            compare(textOf("recap.more"), "und " + (open(more).length - 7) + " weitere")
            look("Mehr als sieben Aufträge")
            noProblems()
        }
        // If someone later builds at an ownerless place, the same path is in the list twice. The information counts it once.
        function test_infoCountsEachRouteOnce() {
            let seen = 0
            for (let seed = 901; seed < 906; seed++) {
                const state = until(fresh([anna, beat], { length: "mittel", scenario: "fluss", seed: seed }), one => one.round === one.rounds && human(one, "legen"))
                for (const entry of state.tiles) for (const kind of ["strasse", "wasser"]) {
                    const cell = entry.x + 15 * entry.y, routes = state.routes.filter(route => route.kind === kind && (route.a === cell || route.b === cell)), pairs = []
                    for (const route of routes) if (!pairs.includes(route.a + "-" + route.b)) pairs.push(route.a + "-" + route.b)
                    if (!routes.length) continue
                    if (pairs.length < routes.length) seen++
                    const line = Texts.tileCard(state, entry.x, entry.y).lines.find(one => one.sign === kind)
                    compare(line.text.split(" ")[0].split("\u00a0")[0], String(pairs.length), line.text)
                }
            }
            verify(seen > 0, "kein doppelt gewerteter Weg in fünf Partien")
        }
        // No tile advertises a building that does not exist in this game.
        function test_hintsNameOnlyKnownBuildings() {
            const plan = Chronicle.chapterGame("feld", anna), state = Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed)
            const kinds = Engine.openKinds(state).map(kind => kind.id), marked = Object.keys(Tiles.LANDMARKS).filter(id => Tiles.LANDMARKS[id].building)
            verify(marked.some(id => kinds.includes(Tiles.LANDMARKS[id].building)) && marked.some(id => !kinds.includes(Tiles.LANDMARKS[id].building)))
            for (const id of marked) {
                const known = kinds.includes(Tiles.LANDMARKS[id].building), tile = Tiles.TILES.findIndex(one => one.landmark === id)
                compare(Texts.landmarkHint(id, kinds) !== "", known, id)
                compare(Texts.tileCard(Object.assign({}, state, { tiles: [Object.assign({}, state.tiles[0], { tile: tile })] }), state.tiles[0].x, state.tiles[0].y).lines[0].text.includes("günstig für"), known, id)
            }
            const market = Tiles.TILES.findIndex(one => one.landmark === "markt"), yard = Tiles.TILES.findIndex(one => one.landmark === "gutshof")
            resume([Object.assign({}, state, { display: [market, yard, state.display[2]] })])
            compare(says("Günstig für", see("slot.0")), false)
            verify(says("Günstig für Bauernhof", see("slot.1")))
        }

        // --- Whole game with everything there is ---

        // Every turn uses something different. Against a journeyman, with events, masterpieces, gifts and hints.
        function test_wholeGameWithEverything() {
            resume([fresh([anna, jakob], Object.assign({ length: "mittel", scenario: "kueste", seed: 21 }, everything))], {})
            const used = { hold: 0, swap: 0, bank: 0, trade: 0, work: 0, second: 0, advice: 0 }
            for (let guard = 0; game.match.phase !== "ende"; guard++) {
                verify(guard < 20)
                const page = screen()
                if (guard % 5 === 1) { tap("overview"); tap("overview") }
                if (guard % 5 === 2) { tap("menu"); tap("menu.punkte"); tap("close"); tap("close"); tap("orders"); tap("close") }
                if (guard % 5 === 3) { tap("slot.0"); if (see("hold").enabled) { tap("hold"); used.hold++ } else tap("undo") }
                if (guard % 5 === 4 && see("swap").enabled) { tap("swap"); used.swap++ }
                if (guard % 6 === 5) { askAdvice(); used.advice++; if (page.draft) tap("undo") }
                aim(); tap("lay")
                const goods = game.match.players[0].goods, rates = Engine.bankRates(game.match), give = goods.findIndex((amount, at) => amount >= rates[at] + 3), take = goods.findIndex((amount, at) => amount < 3 && at !== give)
                if (guard % 3 === 0 && give >= 0 && take >= 0) { tap("bank.build"); tap("give." + ["holz", "stein", "nahrung", "gold"][give]); tap("take." + ["holz", "stein", "nahrung", "gold"][take]); tap("bank.trade"); tap("bank.close"); used.bank++ }
                for (let round = 0; round < 2; round++) {
                    const place = page.sites.find(one => one.level === 2) || page.sites.find(one => one.level === 1)
                    if (!place || !page.buildsLeft) break
                    if (page.site.x !== place.x || page.site.y !== place.y) tapField(place.x, place.y)
                    const option = page.options.find(one => one.work && (one.affordable || one.trade)) || page.options.find(one => one.affordable) || page.options.find(one => one.trade)
                    const points = game.match.players[0].points
                    tap("build." + option.building)
                    const wanted = page.preview.gains.points
                    tap("build")
                    compare(game.match.players[0].points, points + wanted)
                    if (option.work) used.work++
                    if (!option.affordable) used.trade++
                    if (round) used.second++
                }
                saved()
                tap("end")
                awaitHuman()
            }
            settle()
            see("sieg", game)
            compare(saved().finished.length, 1)
            for (const what of ["hold", "swap", "trade", "advice"]) verify(used[what] > 0, what + " kam nicht vor: " + JSON.stringify(used))
        }

        // --- Pause and interruption at every point ---

        // every view of the game: name, how to get there
        readonly property var places: [
            ["Zugbeginn", () => {}], ["Plättchen", () => tap("slot.0")], ["Entwurf", () => aim()], ["Bank", () => tap("bank")], ["Auskunft", () => tapField(game.match.tiles[0].x, game.match.tiles[0].y)],
            ["Besitz", () => tap("overview")], ["Rat", () => askAdvice()], ["Rückblick", () => { screen().recap = true }], ["Bauen", () => { aim(); tap("lay") }], ["Bank beim Bauen", () => { aim(); tap("lay"); tap("bank.build") }],
            ["Menü", () => tap("menu")], ["Punkte", () => { tap("menu"); tap("menu.punkte") }], ["Aufträge", () => tap("orders")], ["Verlauf", () => { tap("menu"); tap("menu.verlauf") }],
            ["Gebäude", () => { tap("menu"); tap("menu.bauten") }], ["Optionen", () => { tap("menu"); tap("menu.optionen") }], ["Regeln", () => { tap("menu"); tap("menu.regeln") }]
        ]
        function busy() { return until(fresh([anna, beat], Object.assign({ length: "mittel", seed: 5 }, everything)), state => state.turn >= 12 && human(state, "legen") && Engine.placements(state, 0).length > 0) }
        function test_pauseEverywhere() {
            resume([busy()])
            const shelf = game.shelf
            for (const place of places) {
                game.shelf = shelf
                game.sheet = ""
                game.page = ""                          // the page is created anew, nothing stays open
                game.open(1)
                settle()
                place[1]()
                settle()
                const state = JSON.stringify(game.match), sheet = game.sheet
                tap("pause")
                compare(topmost().objectName, "pauseMenu", place[0])
                tap("pause.continue")
                settle()
                compare([JSON.stringify(game.match), game.sheet], [state, sheet === "menue" ? "" : sheet], place[0])
            }
        }
        // Crash at every point: the last confirmed step is there, and it continues.
        function test_crashEverywhere() {
            const start = busy()
            for (const place of places) {
                resume([start])
                place[1]()
                const state = JSON.stringify(game.match)
                boot()
                enter()
                compare(JSON.stringify(game.match), state, place[0])
                if (game.match.phase === "legen") playTurn(false); else tap("end")
            }
        }
        // Buttons that fix or take back something. After a tap on another button they must not lie ready under it.
        readonly property var weighty: /^(lay|hold|swap|undo|undo\.build|build|end|proceed|bank\.trade|bank\.undo)$/
        function areaOf(item) { return stage.mapFromItem(item, 0, 0, item.width, item.height) }
        // name of the topmost button at this spot that listens to a tap
        function keyAt(point) {
            let found = ""
            const walk = item => {
                if (!item.visible || !item.enabled) return
                if (item.containsPress !== undefined) { const box = areaOf(item); if (point.x >= box.x && point.y >= box.y && point.x < box.x + box.width && point.y < box.y + box.height) found = item.objectName === "tap" ? item.parent.objectName : item.objectName }
                const kids = Array.from(item.children)
                for (const level of kids.map(kid => kid.z).filter((z, at, list) => list.indexOf(z) === at).sort((a, b) => a - b)) for (const kid of kids) if (kid.z === level) walk(kid)
            }
            walk(topmost())
            return found
        }
        function gridOf(box) { const list = []; for (const u of [0.04, 0.25, 0.5, 0.75, 0.96]) for (const v of [0.06, 0.5, 0.94]) list.push(Qt.point(box.x + u * box.width, box.y + v * box.height)); return list }
        // Taps and checks that afterwards no other weighty button lies ready at the same spot.
        function tapAndCompare(name, what) {
            const spots = gridOf(areaOf(see(name)))
            tap(name)
            settle()
            for (const spot of spots) { const under = keyAt(spot); verify(under === name || !weighty.test(under), what + ": Unter «" + name + "» liegt danach «" + under + "»") }
        }
        // Every button of every view blocks input after the first tap, except where repeated tapping is intended.
        function test_everyKeyBrakes_data() { return [{ tag: "Legen", from: 0, to: 8 }, { tag: "Bauen", from: 8, to: 16 }, { tag: "Blätter", from: 16, to: 99 }] }
        function test_everyKeyBrakes(data) {
            const start = busy()
            start.players.forEach(player => { player.goods = [6, 6, 6, 6] })
            resume([start])
            const raise = () => { aim(); tap("lay"); tap("build." + screen().options.find(one => one.affordable).building) }
            const sheets = place => ["Menü", "Punkte", "Aufträge", "Verlauf", "Gebäude", "Optionen", "Regeln"].includes(place[0])
            const views = places.filter(place => !sheets(place)).concat([["Gebäude gewählt", raise], ["Gebaut", () => { raise(); tap("build") }], ["Ereignis", () => { screen().eventsOpen = true }], ["Auskunft beim Bauen", () => { raise(); screen().openCard(game.match.tiles[0].x, game.match.tiles[0].y) }], ["Rückblick beim Bauen", () => { aim(); tap("lay"); screen().recap = true }], ["Ergebnis des Rats", () => { const at = [0, 1, 2].find(index => screen().spots[index].length > 0), spot = screen().spots[at][0]; game.advice = { step: "legen", slot: at, x: spot.x, y: spot.y, rot: spot.rots[0], reason: "Kurz." } }]]).concat(places.filter(sheets)).slice(data.from, data.to)
            const shelf = game.shelf, free = /^(turn\.|give\.|take\.|line\.|pause$|menu\.pause)/, open = place => { stage.dialog.visible = false; game.shelf = shelf; game.sheet = ""; game.page = ""; game.open(1); settle(); place[1](); settle() }
            let count = 0
            for (const place of views) {
                open(place)
                const names = []
                eachVisible(stage.game, item => { if (item.objectName === "tap" && item.enabled && item.width < 1500 && item.parent.enabled) names.push(item.parent.objectName) })
                for (const name of names) {
                    if (free.test(name)) continue
                    open(place)
                    Input.holds = []
                    if (!stage.game || stage.dialog.visible) continue
                    tapAndCompare(name, place[0])
                    verify(Math.max.apply(null, [0].concat(Input.holds)) >= 500 || stage.dialog.visible, place[0] + ": " + name + " sperrt nur " + Input.holds)
                    count++
                }
            }
            verify(count > 15, count + " Tasten")
        }

        // --- Storage ---

        function test_resumeEveryPhase_data() {
            return [{ tag: "legen", computer: false }, { tag: "bauen", computer: false }, { tag: "gebaut", computer: false }, { tag: "computer legt", computer: true }, { tag: "computer baut", computer: true }]
        }
        function test_resumeEveryPhase(data) {
            const tests = {
                "legen": state => human(state, "legen"), "bauen": state => human(state, "bauen") && !state.used.builds, "gebaut": state => human(state, "bauen") && state.used.builds > 0,
                "computer legt": state => state.phase === "legen" && !human(state, "legen"), "computer baut": state => state.phase === "bauen" && !human(state, "bauen")
            }
            const state = until(fresh([anna, jakob]), one => one.turn >= 5 && tests[data.tag](one))
            resume([state])
            see("partie", game)
            if (data.computer) { awaitHuman(); compare(game.match.turn, state.turn + 1) }
            else {
                compare(game.match, state)
                compare(see("undo" + (state.phase === "bauen" ? ".build" : "")).enabled, false)
                if (state.phase === "legen") playTurn(false); else tap("end")
            }
            saved()
        }
        function test_severalGames() {
            const names = ["koenigreich", "fluss", "alpen", "kueste", "inseln", "fluss"]
            resume(names.map((scenario, at) => until(fresh([anna, beat], { scenario: scenario, seed: at + 1 }), state => state.turn >= at && human(state, "legen"))))
            compare(game.matchId, 6)                    // the most recently played one
            tap("menu"); tap("menu.tisch")
            for (const id of [1, 2, 3, 4, 5]) see("game." + id, game)
            tap("game.3")
            compare(game.match.setup.scenario, "alpen")
            playTurn(false)
            boot(); enter()
            compare(game.matchId, 3)                    // now this one is the newest
            tap("menu"); tap("menu.tisch")
            tap("new")
            tap("begin")
            tap("action.nein")
            compare(saved().games.length, 6)
            tap("begin")
            tap("action.ja")                            // the oldest one gives way
            compare(saved().games.length, 6)
            compare(saved().games.some(entry => entry.id === 1), false)
            tap("menu"); tap("menu.tisch")
            tap("drop", see("game.4", game))
            tap("action.nein")
            see("game.4", game)
            tap("drop", see("game.4", game))
            tap("action.ja")
            compare(find("game.4", game), null)
            tap("drop.latest")
            tap("action.ja")
            compare(saved().games.length, 4)
        }
        function lastTurn(players) {
            const state = fresh(players)
            return until(state, one => one.turn === Engine.totalTurns(one) - 1 && one.phase === "bauen")
        }
        function test_finishCountsOnceAndRematch() {
            resume([lastTurn([anna, beat])])
            tap("end")
            settle()
            see("sieg", game)
            compare(saved().stats.games, 1)
            const seed = game.match.seed
            game.pauseRequested()
            tap("pause.continue")
            compare(saved().stats.games, 1)
            tap("rematch")
            compare(game.match.players.map(player => player.name), ["Beat", "Anna"])
            compare(game.match.turn, 0)
            verify(game.match.seed !== seed)
            compare(saved().finished.length, 1)
            boot(); enter()
            compare(saved().stats.games, 1)
            compare(game.match.players[0].name, "Beat")
            tap("menu"); tap("menu.tisch"); tap("stats")
            compare(textOf("stats.games").includes("1"), true)
            tap("close")
            tap("all"); tap("record.0")
            see("abschluss", game)
        }
        // New game, chronicle, chapter, day and victory only load when opened.
        function test_pagesLoadOnDemand() {
            resume([busy()])
            const name = "Page.qml", loaded = () => { let source = ""; each(game, item => { const own = String(item.source || ""); if (own.endsWith(name)) source = own.split("/").pop() }); return source }
            compare(loaded(), "")
            tap("menu"); tap("menu.tisch")
            compare(loaded(), "")
            for (const [page, file] of [["neu", "NewPage.qml"], ["chronik", "ChroniclePage.qml"], ["tag", "DayPage.qml"]]) { game.show(page); settle(); see(page, game); compare(loaded(), file) }
            game.showChapter("feld"); settle(); see("kapitel", game); compare(loaded(), "ChapterPage.qml")
            game.show("tisch"); settle(); see("tisch", game); compare(loaded(), "")
        }
        // If a page cannot be loaded, the table appears with a message, never an empty display.
        function test_brokenPageLeadsToTheTable() {
            resume([lastTurn([anna, beat])])
            game.pages.neu = "Fehlt"; game.pages.sieg = "Fehlt"
            ignoreWarning(/Fehlt\.qml/)
            tap("end")
            settle()
            see("tisch", game)
            compare(textOf("notice"), "Diese Seite liess sich nicht öffnen")
            compare([saved().finished.length, saved().stats.games], [1, 1])      // the result is saved
            tap("finished.0"); see("abschluss", game); tap("close")
            ignoreWarning(/Fehlt\.qml/)
            tap("new")
            settle()
            see("tisch", game)
            game.pages.neu = "NewPage"
            tap("new")
            see("neu", game)
        }
        // crash before the last "End turn" and in the middle of loading the victory page
        function test_crashAtTheEnd() {
            const state = lastTurn([anna, beat])
            resume([state])
            boot(); enter()
            compare(game.match, state)
            tap("end"); settle()
            see("sieg", game)
            for (const at of [0, 1]) see("rank." + at, game)
            compare(game.record.at, saved().finished[0].at)
            boot(); enter()                             // the game is finished and counted, not a second time
            see("tisch", game)
            compare([saved().stats.games, saved().games.length], [1, 0])
            // a finished save that is still among the open games
            const over = Engine.apply(state, { type: "ende" }).state, shelf = Save.putGame(Object.assign(Save.emptyShelf(), { prefs: { hints: false } }), null, over, Date.now())
            store.save(JSON.stringify(shelf), "Test", 1)
            boot(); enter()
            see("tisch", game); see("finished.0", game)
            compare([game.shelf.stats.games, game.shelf.games.length], [1, 0])
        }
        // An opened game stays the current one, even if nothing happened in it.
        function test_openedGameStaysCurrent() {
            resume([fresh([anna, beat], { scenario: "fluss" }), fresh([anna, beat], { scenario: "alpen", seed: 2 })])
            compare(game.matchId, 2)
            const saves = store.saves
            tap("menu"); tap("menu.tisch"); tap("continue")
            compare([game.matchId, store.saves], [2, saves])                     // the same game: nothing to save
            tap("menu"); tap("menu.tisch"); tap("game.1")
            compare([game.matchId, store.saves, saved().active], [1, saves + 1, 1])
            compare(store.summary.includes(Pages.titleOf(game.match.setup)), true)
            tap("menu"); tap("menu.tisch")
            boot(); enter()
            compare(game.matchId, 1)
        }
        // The chapter sheet leads back to where you came from.
        function test_chapterLeadsBack() {
            enter("card.new")
            see("tisch", game)
            game.showChapter("feld"); settle()          // this is how the button "New here? Start with chapter 1" calls it
            see("kapitel", game)
            compare(store.exists, false)                // no game has started yet
            tap("close"); see("tisch", game)
            tap("chronicle"); see("chronik", game)
            game.showChapter("feld"); settle(); see("kapitel", game)
            tap("close"); see("chronik", game)
            tap("close"); see("tisch", game)
            game.showChapter("feld"); settle(); tap("chapter.begin")
            see("partie", game)
            compare(game.match.setup.chapter, "feld")
        }
        function test_finishedOnlyShowsTheTable() {
            resume([until(lastTurn([anna, beat]), state => true)])
            tap("end")
            boot()
            enter()
            see("tisch", game)                          // no open game
            see("finished.0", game)
        }
        function test_damagedSaves_data() { return [{ tag: "defekt" }, { tag: "neuer" }, { tag: "unlesbar" }, { tag: "schema" }] }
        function test_damagedSaves(data) {
            put([fresh([anna, beat])])
            if (data.tag === "unlesbar") store.payload = "{kaputt"
            else if (data.tag === "schema") store.schema = 9
            else store.status = data.tag
            const payload = store.payload
            boot()
            enter()
            verify(stage.dialog.visible)
            compare(store.payload, payload)
            tap("action.bibliothek")
            settle()
            compare(game, null)
            compare(store.payload, payload)             // untouched
            enter()
            tap("action.neu")
            see("neu", game)
            compare(store.payload, payload)             // until the new game begins
            tap("begin")
            compare(saved().games.length, 1)
        }
        function test_backupAndPartialDamage() {
            put([fresh([anna, beat])])
            store.status = "sicherung"
            boot(); enter()
            see("partie", game)
            verify(textOf("status").includes("beschädigt"))
            put([fresh([anna, beat]), fresh([anna, beat], { seed: 9 })])
            const raw = JSON.parse(store.payload)
            raw.games[0].state.players[0].points = 77
            store.payload = JSON.stringify(raw)
            boot(); enter()
            verify(textOf("status").includes("Teil des Spielstands"))
            compare(game.shelf.games.length, 1)
        }
        function test_saveFailure() {
            resume([fresh([anna, beat])])
            store.failSave = true
            aim(); tap("lay")
            compare(game.saveFailed, true)
            compare(textOf("status"), "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter.")
            store.failSave = false
            tap("end")
            compare(game.saveFailed, false)
            compare(saved().games[0].state.turn, 1)
        }
        // A failed save is retried on pause, on the table and when leaving.
        function test_saveIsRepeated() {
            resume([fresh([anna, beat])])
            store.failSave = true
            aim(); tap("lay")
            store.failSave = false
            tap("pause")
            compare(game.saveFailed, false)
            compare(saved().games[0].state.phase, "bauen")
            tap("pause.continue")
            store.failSave = true
            tap("end")
            store.failSave = false
            tap("menu"); tap("menu.tisch")
            compare(game.saveFailed, false)
            compare(saved().games[0].state.turn, 1)
        }
        // Between two pages and after every confirmed step the shell briefly blocks input. The dummy only counts the blocks.
        // Without a block the second tap therefore works too. For steps that fix something it must no longer trigger anything.
        function test_doubleTaps() {
            resume([fresh([anna, beat])])
            const twice = (name, least, done) => {
                settle()                                // first the grid arranges its cards
                const button = see(name), at = button.mapToItem(stage, button.width / 2, button.height / 2)
                verify(button.enabled, name + " ist gesperrt")
                Input.holds = []
                mouseClick(stage, at.x, at.y)
                verify(Math.max.apply(null, [0].concat(Input.holds)) >= least, name + " sperrt " + Input.holds)
                if (!done) return
                done()
                const turn = game.match.turn, count = game.match.tiles.length, state = JSON.stringify(game.match)
                mouseClick(stage, at.x, at.y)
                compare(JSON.stringify(game.match), state, name + " wirkt doppelt")
                verify(screen().panel !== "bank", name + " öffnet die Bank")
            }
            aim()
            twice("lay", 500, () => compare(game.match.phase, "bauen"))
            twice("undo.build", 500, () => compare(game.match.phase, "legen"))
            aim(); tap("lay")
            twice("end", 500, () => compare(game.match.turn, 1))
            aim(); tap("lay")
            const option = screen().options.find(one => one.affordable)
            if (option) {
                twice("build." + option.building, 500, () => compare(screen().building, option.building))
                compare(screen().building, option.building)
                twice("build", 500, () => compare(game.match.used.builds, 1))
                tap("undo.build")
            }
            twice("bank.build", 500); if (screen().bank) twice("bank.close", 500); if (screen().bank) tap("bank.close")
            tap("end")
            twice("slot.0", 500, () => compare(screen().slot, 0))
            compare(screen().slot, 0)
            twice("bank", 500); if (screen().bank) twice("bank.close", 500); if (screen().bank) tap("bank.close")
            twice("hold", 500, () => verify(game.match.used.hold))
            for (const name of ["zoom.in", "zoom.out", "zoom.all"]) twice(name, 500)
            twice("menu", 500); tap("close")
            twice("orders", 500)
        }
        // "New expenses" costs gold and cannot be undone. It lies under no button that advances a turn.
        function test_buttonPlaces() {
            resume([fresh([anna, beat])])
            const place = name => areaOf(see(name)), apart = (a, b) => a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height
            const swap = place("swap"), hold = place("hold"), free = place("bank")
            verify(apart(swap, free) && apart(hold, free))
            tap("bank")
            compare([place("bank.close").x, place("bank.close").width], [free.x, free.width])   // a second tap only closes it
            tap("bank.close")
            aim()
            const lay = place("lay"), undo = place("undo"), bank = place("bank")
            verify(apart(lay, bank) && apart(bank, undo))
            tap("bank")
            compare([place("bank.close").x, place("bank.close").width], [bank.x, bank.width])
            tap("bank.close")
            tapAndCompare("lay", "Legen")
            const end = place("end"), build = place("build")
            verify(apart(lay, end), "«Zug beenden» liegt unter «Hierhin legen»")
            verify(apart(build, swap), "«Neue Auslage» liegt unter «Bauen»")
            verify(apart(end, swap), "«Neue Auslage» liegt unter «Zug beenden»")
            compare([build.x, build.width], [lay.x, lay.width])
            compare([end.x, end.width], [undo.x, undo.width])
            compare([place("bank.build").x, place("bank.build").width], [bank.x, bank.width])
            tapAndCompare("end", "Zugende")
        }
        // "Next" after a computer turn: the locked "Undo" is underneath. Under "Exchange and build" nothing then fixes anything.
        function test_buttonPlacesInPlay() {
            const place = name => areaOf(see(name)), apart = (a, b) => a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height
            resume([fresh([anna, beat])])
            const swap = place("swap"), undo = place("undo")
            resume([fresh([anna, jakob])], { wait: true, hints: false })
            playTurn(false)
            tryVerify(() => game.waiting, 60000)
            const go = place("proceed")
            verify(apart(go, swap), "«Neue Auslage» liegt unter «Weiter»")
            compare([go.x, go.width], [undo.x, undo.width])
            tapAndCompare("proceed", "Weiter")
            compare(see("undo").enabled, false)
            // "Building" with the setting "After the building, continue": afterwards the next player's turn begins.
            const rich = until(fresh([anna, beat], { seed: 5 }), one => one.turn >= 2 && human(one, "bauen") && !one.used.builds && one.event !== "zimmerleute" && Engine.buildOptions(one).some(option => option.affordable && !option.reason))
            resume([rich], { quick: true, hints: false })
            tap("build." + screen().options.find(one => one.affordable).building)
            tapAndCompare("build", "Gleich weiter")
            compare(game.match.turn, rich.turn + 1)
            tradingGame()
            tap("build.hof"); tapAndCompare("build", "Tauschen und bauen")
        }
        // The block only begins once the page or sheet is loaded and the action is done.
        function test_holdComesLast() {
            resume([busy()])
            const last = (action, ready) => { let seen = null; Input.holds = { push: ms => { if (ms >= 500) seen = ready() } }; action(); Input.holds = []; return seen }
            const slot = [0, 1, 2].find(index => screen().spots[index].length > 0)
            compare(last(() => tap("slot." + slot), () => screen().slot), slot)
            compare(last(() => tap("undo"), () => screen().slot), -1)
            compare(last(() => tap("bank"), () => screen().bank), true)
            compare(last(() => tap("bank.close"), () => screen().bank), false)
            aim(); tap("lay")
            const kind = screen().options[0].building
            compare(last(() => tap("build." + kind), () => screen().building), kind)
            compare(last(() => tap("menu"), () => find("menue", game) !== null), true)
            compare(last(() => tap("close"), () => find("menue", game) === null), true)
            tap("menu"); tap("menu.tisch")
            for (const [action, name] of [[() => tap("new"), "neu"], [() => game.showChapter("feld"), "kapitel"], [() => game.show("chronik"), "chronik"], [() => game.showDay(""), "tag"]]) compare(last(action, () => find(name, game) !== null), true, name)
        }
        function test_cleaning() {
            resume([fresh([anna, beat])])
            Display.calls = []
            aim(); tap("lay"); tap("end")
            settle()
            compare(Display.calls.length, 0)            // an ordinary turn cleans nothing
            tap("menu")
            settle()
            verify(Display.calls.length > 0)
            tap("close"); settle()
            const sheet = map()
            Display.calls = []
            tap("zoom.in")
            compare(Display.calls, ["BlinkLater"])
            aim(); tap("lay")
            Display.calls = []
            sheet.show({ unit: sheet.unit, x: sheet.offX - 105, y: sheet.offY })
            tap("end")
            compare(Display.calls, ["BlinkLater"])      // the map has moved since the last cleaning
            aim(); tap("lay")
            Display.calls = []
            sheet.show({ unit: sheet.unit, x: sheet.offX + 105, y: sheet.offY })
            const round = game.match.round
            tap("end")
            compare(Display.calls.length, game.match.round > round ? 1 : 0)      // at most once per round
        }
        function test_cleaningOfWholePages() {
            enter("card.new")
            tap("new")
            const cleaned = action => { settle(); Display.calls = []; action(); settle(); compare(Display.calls.filter(mode => mode === "BlinkNow").length, 1) }
            cleaned(() => tap("seat.0"))
            cleaned(() => tap("seat.done", see("seat", game)))
            resume([lastTurn([anna, beat])])
            tap("end"); settle()
            cleaned(() => tap("map.small"))
            cleaned(() => tap("map.close"))
            tap("table"); tap("rules")
            cleaned(() => tap("page.next"))
        }
        function test_zoomUsesRefreshPreference() {
            resume([fresh([anna, beat])])
            settle()
            Prefs.refreshEvery = 2
            Display.calls = []
            tap("zoom.in")
            compare(Display.calls, [])
            tap("zoom.out")
            compare(Display.calls, ["BlinkLater"])
            Prefs.refreshEvery = 0
            Display.calls = []
            tap("zoom.in")
            compare(Display.calls, [])
        }

        // --- Design: texts fit, buttons are large enough ---

        property var problems: []
        function cleanup() { problems = []; changes.target = null }
        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        function look(where, from) {
            settle()
            const top = from || topmost(), shown = texts(top)
            const report = what => { if (!problems.some(known => known.endsWith(what))) problems.push(where + ": " + what) }
            for (const text of shown) {
                const quote = "«" + text.text + "» "
                if (text.contentWidth > text.width + 1) report(quote + "ist " + Math.round(text.contentWidth) + " breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area)
                    const air = box.height / Math.max(1, text.lineCount) * (0.2 + Math.max(0, text.lineHeight - 1))      // empty space above and below the text, more with wide line spacing
                    if (box.x < -1 || box.y < -air || box.x + box.width > area.width + 1 || box.y + box.height > area.height + air) {
                        report(quote + "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName)
                        break
                    }
                }
                if (text.truncated) report(quote + "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(quote + "ist nur " + text.fontInfo.pixelSize + " hoch")
                if (/[ß!]/.test(text.text)) report(quote + "enthält ein verbotenes Zeichen")
                if (text.lineCount > 1 && /\d (Punkt|Gold|Holz|Stein|Nahrung|gegen \d)/.test(text.text)) report(quote + "kann eine Zahl von ihrem Wort trennen")
            }
            const boxes = shown.map(text => { const b = paintedIn(text, stage); return [b.x + 1, b.y + b.height * 0.2, b.x + b.width - 1, b.y + b.height * 0.8] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) report("«" + shown[i].text + "» überlappt «" + shown[j].text + "»")
            }
            eachVisible(top, item => {
                if (item.containsPress === undefined || item.width >= stage.width && item.height >= stage.height) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height)
                if (item.height < 96 || item.width < 96) report("Tippfläche " + item.parent.objectName + " misst " + Math.round(item.width) + "x" + Math.round(item.height))
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) report("Tippfläche " + item.parent.objectName + " ragt über den Rand")
            })
        }
        function noProblems() { compare(problems.join("\n"), "") }

        function test_layoutSheets() {
            const many = fresh([broad, broader, jakob, kunigunde], Object.assign({ length: "lang", seed: 4 }, everything)), late = until(many, state => state.turn >= 80 && human(state, "legen"))
            // A masterpiece already belongs to the player with the widest name.
            resume([late])
            game.match = Object.assign({}, late, { works: late.works.map((work, at) => at ? work : { id: work.id, owner: 0, turn: 60 }) })
            tap("menu")
            for (const name of ["punkte", "auftraege", "verlauf", "bauten", "optionen"]) {
                look("Menü"); tap("menu." + name); look(name)
                if (name === "auftraege") for (const at of [1, 2, 3]) { tap("tab." + at); look("Aufträge " + at) }
                if (name === "bauten") { tap("tab.1"); look("Meisterwerke") }
                tap("close")
            }
            tap("menu.verlauf")
            while (see("page.next").enabled) { tap("page.next"); look("Verlauf") }
            tap("close"); tap("close")
            noProblems()
        }
        // Four wide names, each gets points in another's turn: opponent box, review and history stay readable.
        function test_layoutForeignPoints() {
            const wide = [broad, broader, jakob, kunigunde].map((player, at) => Object.assign({}, player, { name: "WWWWWWWWWWWWW" + "MWOQ"[at] }))
            const state = until(fresh(wide, Object.assign({ length: "lang", seed: 6 }, everything)), one => one.turn >= 60 && human(one, "legen") && one.current === 0)
            const area = seat => ({ kind: "gebiet", player: seat, rubric: "gebiete", points: 12, cells: [], text: "Der grösste Einfluss im geschlossenen Gebirge aus 12 Plättchen bringt 12 Punkte." })
            const route = seat => ({ kind: "route", player: seat, rubric: "routen", points: 7, goods: [0, 0, 0, 1], cells: [], text: "Die geteilte Handelsroute Universität–Marktplatz über 10 Plättchen bringt 7 Punkte und 1 Gold, davon 2 für die eigene Stadt." })
            // Each turn a different player gets one entry, a second one several.
            const log = state.log.slice(0, -4).concat(state.log.slice(-4).map(entry => Object.assign({}, entry, { items: entry.items.concat(area((entry.player + 1) % 4), area((entry.player + 2) % 4), route((entry.player + 2) % 4)) })))
            resume([state])
            game.match = Object.assign({}, state, { log: log })
            look("Zugbeginn")
            // Every turn of the others is shown, and what the player to move received in it, with the category.
            for (const at of [1, 2, 3]) verify(detail().includes(wide[at].name + ": "), wide[at].name + " fehlt in " + detail())
            compare(detail().split(wide[0].name + " +").length - 1, 2, detail())
            verify(/\+\d+ für [A-Z]/.test(detail()), detail())
            screen().recap = true; look("Was bisher geschah"); tap("recap.close")
            game.waiting = true; look("Gegner fertig")
            for (const name of [wide[0].name, wide[1].name]) verify(textOf("rival.lines").includes(name + " erhält ") || textOf("rival.lines").includes(name + ": "), name)
            game.waiting = false
            // The history of the whole game: no sentence sticks out of its frame, and others' points are never missing.
            // In the last turn all four fulfil the same task.
            const shared = seat => ({ kind: "auftrag", player: seat, rubric: "auftraege", points: 7, order: "marktweg", cells: [], text: "Der gemeinsame Auftrag «Marktweg» ist zuerst erfüllt und bringt 7 Punkte." })
            const full = log.map((entry, at) => at < log.length - 1 ? entry : Object.assign({}, entry, { items: entry.items.concat([0, 1, 2, 3].map(step => shared((entry.player + step) % 4))) }))
            game.match = Object.assign({}, state, { log: full })
            tap("menu"); tap("menu.verlauf")
            for (let at = 1; ; at++) {
                look("Verlauf " + at)
                for (const entry of full) {
                    const row = find("turn." + entry.turn)
                    if (!row) continue
                    const text = see("reasons", row)
                    verify(text.contentHeight <= text.height + 8, "Zug " + entry.turn + " ragt um " + (text.contentHeight - text.height) + " über den Rahmen: " + text.text)
                    for (const other of Texts.gainsOf(entry.items, entry.player).others) verify(text.text.includes(wide[other.player].name), "Zug " + entry.turn + " verschweigt " + wide[other.player].name + ": " + text.text)
                }
                if (!see("page.next").enabled) break
                tap("page.next")
            }
            noProblems()
        }
        function test_layoutRules() {
            resume([fresh([anna, beat], everything)])
            tap("menu"); tap("menu.regeln")
            for (let at = 1; ; at++) { look("Regeln " + at); if (!see("page.next").enabled) break; tap("page.next") }
            noProblems()
        }
        // Six buildings side by side are the tightest case, some cost four kinds.
        function test_layoutSixBuildings() {
            const wide = ["sonnenhang", "almrand", "burgweg", "hafenweg"], slotOf = state => state.display.findIndex(tile => tile !== null && wide.includes(Tiles.TILES[tile].id))
            const state = until(fresh([broad, broader], { length: "lang", seed: 6 }), one => human(one, "legen") && slotOf(one) >= 0 && Engine.placements(one, slotOf(one)).length > 0)
            for (const player of state.players) player.goods = [0, 0, 0, 0]
            resume([state])
            const page = screen(), slot = slotOf(state), spot = page.spots[slot][0]
            tap("slot." + slot)
            page.aim(spot, spot.rots[0])
            tap("lay")
            compare(page.options.length, 6)
            look("Sechs Gebäude")
            for (const option of page.options) {
                const card = see("build." + option.building), cost = find("cost", card)
                verify(cost.width <= card.width - 24, option.building + ": Kosten " + cost.width + " in Karte " + card.width)
            }
        }
        // more than six buildings, including masterpieces, in two low rows
        function test_layoutManyBuildings() {
            let state = null
            for (let seed = 1; seed < 40 && !state; seed++) for (let one = fresh([broad, broader], Object.assign({ length: "mittel", scenario: "kueste", seed: seed }, everything)); one.phase !== "ende" && !state; one = step(one))
                if (human(one, "bauen") && !one.used.builds && Engine.sites(one).some(place => place.options.filter(option => !option.reason).length > 7)) state = one
            verify(state, "kein Platz mit acht Bauten")
            for (const goods of [[0, 0, 0, 0], [9, 9, 9, 9]]) {
                state.players.forEach(player => { player.goods = goods })
                resume([state])
                const place = screen().sites.reduce((best, one) => one.options.length > best.options.length ? one : best)
                if (screen().site.x !== place.x || screen().site.y !== place.y) tapField(place.x, place.y)
                verify(screen().options.length > 7)
                look("Viele Bauten " + goods[0])
                for (const option of screen().options) {
                    const card = see("build." + option.building), cost = find("cost", card)
                    verify(!cost || cost.x + cost.width <= card.width - 6, option.building + ": Kosten bis " + (cost && cost.x + cost.width) + " in Karte " + card.width)
                    tap("build." + option.building); look("Wahl " + option.building)
                }
            }
            noProblems()
        }
        // goals, gift and seven tasks together, plus the sheet with the title of a chapter
        function test_layoutChapter() {
            const plan = Chronicle.chapterGame("meisterstueck", broad)
            resume([until(Engine.newGame(Object.assign({}, plan.setup, { players: plan.players }), plan.seed), state => state.turn >= 10 && human(state, "legen"))])
            tap("orders"); look("Ziele"); tap("close")
            tap("menu"); look("Menü"); tap("menu.bauten"); look("Gebäude"); tap("tab.1"); look("Meisterwerke"); tap("close"); tap("close")
            noProblems()
        }
        // Every hint fits into the result box together with the review of three opponents.
        function test_layoutLessons() {
            const seen = {}
            for (let seed = 1; seed < 9; seed++) for (let state = fresh([broad, jakob, kunigunde, adelheid], Object.assign({ length: "mittel", seed: seed }, everything)); state.phase !== "ende"; state = step(state)) {
                if (!human(state, state.phase)) continue
                const lesson = Lessons.lessonFor(state, state.current, Object.keys(seen).concat("bank"))
                if (lesson && lesson.id !== "bank") seen[lesson.id] = [state, lesson]
            }
            verify(Object.keys(seen).length >= 9, Object.keys(seen).join())
            for (const id in seen) {
                resume([seen[id][0]])
                game.lesson = seen[id][1]
                compare(detail().includes(seen[id][1].text), true)
                look("Hinweis " + id)
            }
            noProblems()
        }
        function test_layoutGame_data() {
            return [
                { tag: "zwei", players: [broad, broader], length: "mittel", scenario: "fluss", turn: 12 },
                { tag: "drei", players: [broad, broader, jakob], length: "mittel", scenario: "inseln", turn: 27 },
                { tag: "vier", players: [broad, broader, jakob, kunigunde], length: "lang", scenario: "alpen", turn: 60 }
            ]
        }
        function test_layoutGame(data) {
            const state = until(fresh(data.players, Object.assign({ length: data.length, scenario: data.scenario, seed: 6 }, everything)), one => one.turn >= data.turn && human(one, "legen"))
            for (const player of state.players) player.goods = [9, 9, 9, 9]
            resume([state], { wait: true })
            look("Zugbeginn")
            screen().recap = true; look("Was bisher geschah"); tap("recap.close")
            tap("overview"); look("Besitz"); tap("overview")
            askAdvice(); look("Rat"); while (screen().slot >= 0) tap("undo")
            for (const index of [0, 1, 2]) { tap("slot." + index); look("Plättchen " + index); tap("undo") }
            aim(); look("Entwurf"); tap("lay"); look("Bauen")
            for (const option of screen().options) { tap("build." + option.building); look("Gebäude " + option.building) }
            if (find("bank.build").enabled) { tap("bank.build"); look("Bank"); tap("give.holz"); look("Bank gewählt"); tap("bank.close") }
            for (const entry of game.match.tiles.filter(one => one.building || Tiles.TILES[one.tile].landmark).slice(0, 12)) {
                screen().openCard(entry.x, entry.y)
                look("Auskunft")
                tap("card.close")
            }
            screen().eventsOpen = true; look("Ereignisse"); tap("event.close")
            if (data.players.length > 2) {
                game.pace = 100000
                while (human(game.match, game.match.phase)) { if (game.match.phase === "legen") { aim(); tap("lay") } tap("end") }
                look("Gegner überlegt")
                tryVerify(() => game.answer !== null, 60000)
                game.commit()
                look("Gegner fertig")
            }
            noProblems()
        }
    }
}
