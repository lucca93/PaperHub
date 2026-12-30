import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.nordlot/rules/nordlot.mjs" as Rules

// NORDLOT from setup to rematch, operated through buttons and map,
// plus cleaning, "Restart", the open game in the setup and the game rules
Item {
    width: 1620; height: 2160

    ShellCase {
        name: "Ablauf"

        function placed(kind) { return placedShips().find(ship => ship.kind === kind) }
        function lie(kind) { const ship = placed(kind); return ship ? [ship.r, ship.c, ship.vertical ? 1 : 0] : null }
        function saves() { return Modules.storage(nordlot).saves }

        // --- Complete games ---

        function test_completeGame_data() {
            return [
                { tag: "Kompakt, Treffer schiesst weiter", variant: "kompakt", turnRule: "treffer", names: ["Jürg Ämisegg", "Zoë-Marlène"], first: 0, winner: 0, dragged: false },
                { tag: "Standard, gezogen", variant: "standard", turnRule: "wechsel", names: ["Özlem", "Änni"], first: 1, winner: 1, dragged: true },
                { tag: "Gross", variant: "gross", turnRule: "wechsel", names: ["Anna", "Björn"], first: 0, winner: 1, dragged: false }
            ]
        }
        function test_completeGame(data) {
            openSetup()
            chooseGame(data)
            compare(stage.game.view.names, data.names)
            for (const player of [0, 1]) {
                compare(textOf("handover.title"), "Tablet an " + data.names[player] + " übergeben")
                enterPlacement()
                verify(says("Flotte von " + data.names[player]))
                compare(see("placement.confirm").enabled, false)
                placeFleet(player, data.dragged)
                compare(see("placement.confirm").enabled, true)
                tap("placement.confirm")
                page("cleaning")
                compare(stage.cleaner.level, "secret")
                compare(textOf("cleaning.next"), player === 0 ? "Danach erhält " + data.names[1] + " das Tablet." : "Danach liegt das Tablet offen zwischen euch.")
                tap("cleaning.finish")
                settle()
            }
            page("ready")
            compare([textOf("ready.name.0"), textOf("ready.name.1")], data.names)
            compare(textOf("ready.first"), data.names[data.first] + " beginnt")
            tap("ready.begin")
            page("battle")
            compare(textOf("turn"), data.names[data.first])
            compare(textOf("result"), "Noch kein Schuss")
            compare(textOf("round"), "Runde 1")

            shoot(nextCell(1 - data.first, false))      // one miss, so that both get a turn
            fight(data.winner)

            for (const player of [0, 1]) {
                const shots = match.shot[1 - player], hits = shots.filter(index => slotAt(1 - player, index) >= 0).length
                compare(textOf("stat.shots." + player), String(shots.length))
                compare(textOf("stat.hits." + player), String(hits))
                compare(textOf("stat.accuracy." + player), Math.round(100 * hits / shots.length) + " %")
                compare(textOf("stat.sunk." + player), String(match.roster.filter((entry, slot) => isSunk(1 - player, slot)).length))
                compare(see("chart." + player).ships.length, match.roster.length)     // at the end both fleets are revealed
            }

            tap("rematch")
            page("handover")
            compare(textOf("handover.title"), "Tablet an " + data.names[0] + " übergeben")
            match = newMatch(data.variant, data.names, [spots[data.variant][1], spots[data.variant][0]])
            placeAndHide(0)
            placeAndHide(1)
            page("ready")
            compare([textOf("ready.name.0"), textOf("ready.name.1")], data.names)
            compare(textOf("ready.first"), data.names[1 - data.first] + " beginnt")
            tap("ready.begin")
            page("battle")
            compare(textOf("turn"), data.names[1 - data.first])
            compare(stage.game.view.rules.variant, data.variant)
            compare(stage.game.view.rules.turnRule, data.turnRule)
            shoot(nextCell(data.first, true))
        }
        function test_victoryLeadsOn() {
            storeGame("ende", {})
            resumeStored()
            page("victory")
            tap("leave")
            settle()
            compare(stage.game, null)
            tap("card.resume", card(nordlot))
            page("victory")
            tap("newGame")
            page("setup")
            verify(says("Anna", see("setup.name.0")))
            verify(says("Björn", see("setup.name.1")))
        }
        // A second tap on "New game" does not hit "Start game"; the page margin remains at the bottom.
        function test_newGameIsNotWhereTheSetupBegins() {
            storeGame("ende", {})
            resumeStored()
            page("victory")
            const box = name => { const item = see(name, stage.game); return stage.mapFromItem(item, 0, 0, item.width, item.height) }
            const again = box("newGame"), rematch = box("rematch")
            compare(rematch.y + rematch.height, stage.height - 60)
            tap("newGame")
            page("setup")
            verify(again.y + again.height <= box("setup.begin").y)
        }

        // --- Setup ---

        function test_nameKeyboard() {
            openSetup()
            tap("setup.name.0")
            compare(topmost().objectName, "keyboard")
            verify(says("Name für Person 1"))
            type("Ülkü-Zoë")
            verify(says("Ülkü-Zoë|"))
            tap("key.erase")
            tap("key.erase")
            type("ö Ñandú")
            tap("keyboard.accept")
            compare(stage.keyboard.visible, false)
            verify(says("Ülkü-Zö Ñandú", see("setup.name.0")))

            tap("setup.name.0")                         // cancel keeps the name
            type("x")
            tap("keyboard.cancel")
            verify(says("Ülkü-Zö Ñandú", see("setup.name.0")))

            tap("setup.name.1")                         // at most 14 characters
            type("Abcdefghijklmn")
            verify(says("14 / 14"))
            for (const name of ["key.o", "key.space"]) compare(see(name).enabled, false, name)
            mouseClick(see("key.o"))
            tap("key.erase")                            // deleting enables the keys again
            type("n")
            tap("keyboard.accept")
            verify(says("Abcdefghijklmn", see("setup.name.1")))
            verify(!says("Abcdefghijklmno", see("setup.name.1")))

            tap("setup.begin")
            page("handover")
            compare(stage.game.view.names, ["Ülkü-Zö Ñandú", "Abcdefghijklmn"])
        }
        // The substitute for Input does not block, it only records the requested blocks.
        function test_doubleTapHitsOnlyOneView() {
            const holdOf = name => { settle(); Input.holds = []; press(see(name)); return Math.max(...Input.holds) }
            openSetup()
            compare(holdOf("setup.name.0"), 500)
            compare(holdOf("keyboard.cancel"), 500)
            tap("setup.begin")
            tap("pause", stage.game)
            compare(holdOf("pause.restart"), 500)
            compare(holdOf("action.nein"), 500)
        }
        // finger rests on the fire button, the tablet falls asleep, the finger lifts
        function test_fingerUnderTheSleepPage() {
            storeGame("gefecht", { shots: [0, 63] })
            resumeStored()
            tapCell("chart.1", 5)
            settle()
            const fire = see("fire")
            mousePress(fire)
            Power.asleep = true
            mouseRelease(fire)
            settle()
            compare(stage.game.view.log.length, 2)
            Power.asleep = false
            tap("pause.continue")
            page("battle")
            compare(stage.game.view.log.length, 2)
        }
        function test_sleepWhileTyping() {
            openSetup()
            tap("setup.name.0")
            type("Lea")
            Power.asleep = true
            settle()
            compare(topmost().objectName, "sleep")
            Power.asleep = false
            settle()
            if (topmost().objectName === "keyboard") tap("keyboard.accept")
            tap("pause.continue")
            page("setup")
            verify(says("Lea", see("setup.name.0")))
        }
        function test_emptyAndEqualNames() {
            openSetup()
            tap("setup.begin")
            compare(stage.game.view.names, ["Person 1", "Person 2"])
            stage.leaveGame()
            Modules.storage(nordlot).clear()
            openSetup()
            for (const player of [0, 1]) {
                tap("setup.name." + player)
                type("Anna")
                tap("keyboard.accept")
            }
            tap("setup.begin")
            page("handover")
            compare(stage.game.view.names[0], "Anna")
            verify(stage.game.view.names[1] !== "Anna")
        }
        function test_lotAndRememberedOptions() {
            openSetup()
            compare(see("setup.first.lot").chosen, true)
            tap("setup.first.1")
            tap("setup.first.lot")
            tap("setup.variant.gross")
            tap("setup.turnRule.treffer")
            tap("setup.gap.off")
            tap("setup.begin")
            page("handover")
            verify([0, 1].includes(stage.game.view.first))
            stage.leaveGame()
            Modules.storage(nordlot).clear()
            openSetup()
            for (const name of ["setup.first.lot", "setup.variant.gross", "setup.turnRule.treffer", "setup.gap.off"]) compare(see(name).chosen, true, name)
        }

        // --- Placement ---

        function openPlacement(wish) {
            openSetup()
            chooseGame(wish)
            enterPlacement()
        }
        function test_invalidPlacement() {
            openPlacement({ variant: "standard" })
            const chart = see("placement.chart"), before = saves()
            tapCell("placement.chart", 8)               // battleship from I1 sticks out
            compare(textOf("placement.status"), "Das Schiff passt hier nicht ins Raster.")
            compare(placedShips().length, 0)
            compare(chart.preview.ok, false)
            compare(saves(), before)

            placeShip(0, [0, 0, 0])
            compare(lie("schlachtschiff"), [0, 0, 0])
            compare(saves(), before + 1)
            tapCell("placement.chart", 10)              // cruiser directly below
            compare(textOf("placement.status"), "Zwischen den Schiffen muss ein Feld frei bleiben, auch diagonal.")
            verify(chart.conflicts.length > 0)
            for (const index of chart.conflicts) verify([0, 1, 2, 3, 4].includes(index))
            compare(placedShips().length, 1)

            placeShip(1, [4, 4, 0])
            compare(chart.conflicts.length, 0)
            drag("placement.chart", 44, 1)              // dragged onto the battleship
            compare(textOf("placement.status"), "Hier liegt bereits ein anderes Schiff.")
            compare(chart.conflicts, [1, 2, 3, 4])
            compare(lie("kreuzer"), [4, 4, 0])
            compare(saves(), before + 2)
            compare(see("placement.confirm").enabled, false)
            mouseClick(see("placement.confirm"))
            compare(stage.game.view.phase, "aufstellung")
        }
        function test_dragShowsOnlyPreview() {
            openPlacement({ variant: "standard" })
            placeShip(0, [0, 0, 0])
            const chart = see("placement.chart"), grid = see("grid", chart), before = saves()
            const at = index => middle(grid, index, 10)
            mousePress(grid, at(2).x, at(2).y)          // grabbed at the third square
            mouseMove(grid, at(55).x, at(55).y)
            compare(chart.preview.ok, true)
            compare(chart.preview.cells, [53, 54, 55, 56, 57])
            compare(lie("schlachtschiff"), [0, 0, 0])
            compare(saves(), before)
            mouseRelease(grid, at(55).x, at(55).y)
            compare(chart.preview, null)
            compare(lie("schlachtschiff"), [5, 3, 0])
            compare(saves(), before + 1)

            mousePress(grid, at(53).x, at(53).y)        // released outside
            mouseMove(grid, at(33).x, at(33).y)
            mouseMove(grid, -30, at(33).y)
            compare(chart.preview, null)
            mouseRelease(grid, -30, at(33).y)
            compare(lie("schlachtschiff"), [5, 3, 0])
            compare(saves(), before + 1)
        }
        function test_strayTapMovesNothing() {
            openPlacement({ variant: "standard" })
            Input.holds = []
            placeShip(0, [0, 0, 0])
            compare(Input.holds, [500])
            tap("placement.ship.schlachtschiff")
            const before = saves()
            tapCell("placement.chart", 55)
            compare(lie("schlachtschiff"), [0, 0, 0])
            compare(placedShips().length, 1)
            compare(saves(), before)
            compare(textOf("placement.status"), "Schlachtschiff: zum Verschieben ziehen.")
        }
        function test_completeFleetSelectsNothing() {
            openPlacement({ variant: "kompakt" })
            placeFleet(0)
            for (const entry of match.roster) compare(see("placement.ship." + entry.kind).chosen, false, entry.kind)
            compare(see("placement.rotate").enabled, false)
            compare(textOf("placement.status"), "Alle Schiffe stehen. Bestätige die Flotte oder verschiebe ein Schiff.")
            tap("placement.undo")                       // the ship that is open again is selected right away
            compare(see("placement.ship.schnellboot").chosen, true)
            tap("placement.random")
            compare(see("placement.rotate").enabled, false)
        }
        function test_rotateRemoveUndoClear() {
            openPlacement({ variant: "standard" })
            compare(see("placement.undo").enabled, false)
            compare(see("placement.remove").enabled, false)
            compare(see("placement.clear").enabled, false)
            placeShip(0, [3, 3, 0])
            tap("placement.ship.schlachtschiff")
            tap("placement.rotate")
            compare(lie("schlachtschiff"), [3, 3, 1])
            placeShip(1, [0, 0, 1])
            compare(lie("kreuzer"), [0, 0, 1])

            tap("placement.ship.schlachtschiff")
            tap("placement.remove")
            compare(lie("schlachtschiff"), null)
            compare(placedShips().length, 1)
            tap("placement.undo")
            compare(lie("schlachtschiff"), [3, 3, 1])
            tap("placement.undo")                       // takes the cruiser back
            compare(lie("kreuzer"), null)
            tap("placement.undo")                       // and the rotation
            compare(lie("schlachtschiff"), [3, 3, 0])

            tap("placement.clear")
            compare(placedShips().length, 0)
            tap("placement.undo")
            compare(lie("schlachtschiff"), [3, 3, 0])
        }
        function test_rotateNearEdgeKeepsShipInside() {
            openPlacement({ variant: "standard" })
            placeShip(0, [9, 5, 0])
            tap("placement.ship.schlachtschiff")
            tap("placement.rotate")
            const ship = placed("schlachtschiff")
            compare(ship.vertical, true)
            verify(ship.r + ship.length <= 10)
        }
        function test_randomFleet_data() { return [{ tag: "kompakt" }, { tag: "standard" }, { tag: "gross" }] }
        function test_randomFleet(data) {
            openPlacement({ variant: data.tag })
            for (let round = 0; round < 5; round++) {
                tap("placement.random")
                const ships = placedShips()
                compare(ships.map(ship => ship.kind), match.roster.map(entry => entry.kind))
                ships.forEach((ship, slot) => {
                    const cells = Rules.cellsOf(ship, match.size), columns = cells.map(index => index % match.size)
                    verify(cells.every(index => index >= 0 && index < match.size * match.size))
                    compare(Math.max(...columns) - Math.min(...columns), ship.vertical ? 0 : ship.length - 1)
                    for (const other of ships.slice(slot + 1)) for (const b of Rules.cellsOf(other, match.size)) for (const a of cells)
                        verify(Math.abs(a % match.size - b % match.size) > 1 || Math.abs(Math.floor(a / match.size) - Math.floor(b / match.size)) > 1, ship.kind + " berührt " + other.kind)
                })
                compare(see("placement.confirm").enabled, true)
            }
            tap("placement.undo")
            compare(placedShips().length, match.roster.length)
        }
        function test_touchingAllowed() {
            const fleet = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]]
            openPlacement({ variant: "kompakt", gap: false, fleets: [fleet, fleet] })
            verify(says("Berühren erlaubt"))
            placeFleet(0)
            tap("placement.confirm")
            page("cleaning")
        }
        function test_cleaningAfterBothPlacements() {
            openSetup()
            chooseGame({ variant: "kompakt" })
            for (const player of [0, 1]) {
                enterPlacement()
                placeFleet(player)
                settle()
                stage.cleaner.pace = 0.2                // slow enough to see the state in between
                Display.calls = []
                press(see("placement.confirm"))
                compare(exists("placement"), false)
                compare(stage.cleaner.level, "secret")
                verify(stage.cleaner.running)
                const names = ["cleaning.finish", "cleaning.again"]
                for (const name of names) compare(see(name).enabled, false, name)
                compare(textOf("cleaning.title"), "Das Display wird gereinigt")
                mouseClick(see("cleaning.finish"))
                compare(stage.game.view.phase, "reinigung")
                settle()
                compare(Display.calls, ["BlinkNow"])
                for (const name of names) compare(see(name).enabled, true, name)
                stage.cleaner.pace = 0
                tap("cleaning.again")
                settle()
                compare(stage.cleaner.level, "secret")
                compare(Display.calls, ["BlinkNow", "BlinkNow"])
                tap("cleaning.finish")
                settle()
            }
            page("ready")
        }

        // --- Battle ---

        function test_turnRule_data() {
            return [
                { tag: "wechsel", hit: "Björn", sunk: "Björn" },
                { tag: "treffer", hit: "Anna", sunk: "Anna" }
            ]
        }
        function test_turnRule(data) {
            openBattle({ variant: "kompakt", turnRule: data.tag, names: ["Anna", "Björn"] })
            const passBack = () => { if (textOf("turn") === "Björn") compare(shoot(nextCell(0, false)), "Wasser") }
            compare(textOf("turn"), "Anna")
            compare(shoot(cellsOf(1, 3)[0]), "Treffer")
            compare(textOf("turn"), data.hit)
            passBack()
            compare(textOf("turn"), "Anna")
            compare(shoot(cellsOf(1, 3)[1]), "Versenkt")
            compare(textOf("turn"), data.sunk)
            compare(textOf("resultDetail"), "Schnellboot")
            compare(see("resultShip").kind, "schnellboot")
            compare(see("resultShip").length, 2)
            compare(textOf("remaining", see("battle")), data.tag === "treffer" ? "noch 3 von 4" : "noch 4 von 4")
            // The resting map names its state in the title line, the active one in the console
            compare(textOf(data.tag === "treffer" ? "remaining.0" : "remaining.1", see("battle")), data.tag === "treffer" ? "noch 4 von 4" : "noch 3 von 4")
            compare(find(data.tag === "treffer" ? "remaining.1" : "remaining.0", see("battle")), null)
            passBack()
            compare(shoot(nextCell(1, false)), "Wasser")
            compare(textOf("turn"), "Björn")
            compare(shoot(nextCell(0, true)), "Treffer")
            compare(textOf("turn"), data.tag === "treffer" ? "Björn" : "Anna")
        }
        function test_doubleClickFiresOnce_data() { return [{ tag: "wechsel" }, { tag: "treffer" }] }
        function test_doubleClickFiresOnce(data) {
            openBattle({ variant: "kompakt", turnRule: data.tag })
            const index = nextCell(1, true)
            tapCell("chart.1", index)
            tapCell("chart.1", index)                   // a second tap does not shoot
            compare(stage.game.view.log.length, 0)
            settle()
            mouseDoubleClickSequence(see("fire"))
            compare(stage.game.view.log.length, 1)
            compare(see("fire").enabled, false)
            compare(textOf("fire"), "Ziel wählen")

            const side = targetSide(), next = side === 1 ? index + 1 : nextCell(0, true)
            tapCell("chart." + side, next)
            settle()
            for (let i = 0; i < 4; i++) mouseClick(see("fire"))
            compare(stage.game.view.log.length, 2)
            compare(stage.game.view.last.index, next)
        }
        function test_shotCellKeepsTurn() {
            openBattle({ variant: "kompakt", names: ["Anna", "Björn"] })
            shoot(0)                                    // Anna hits A1
            shoot(63)                                   // Björn: water at H8
            compare(textOf("turn"), "Anna")
            const storage = Modules.storage(nordlot), payload = storage.payload, saved = storage.saves
            tapCell("chart.1", 0)
            compare(textOf("message"), "Auf A1 wurde schon geschossen: Treffer.")
            compare(see("fire").enabled, false)
            mouseClick(see("fire"))
            compare(textOf("turn"), "Anna")
            compare(stage.game.view.log.length, 2)
            compare(storage.payload, payload)
            compare(storage.saves, saved)

            tapCell("chart.1", 5)                       // a valid target clears the hint
            compare(textOf("fire"), "Feuer auf F1")
            tapCell("chart.1", 0)                       // and an invalid one the target
            compare(see("fire").enabled, false)
        }
        function test_ownWaterIsLocked() {
            openBattle({ variant: "kompakt" })
            tapCell("chart.0", 20)
            compare(see("fire").enabled, false)
            compare(see("chart.0").target, -1)
            compare(stage.game.view.log.length, 0)
        }

        // --- Cleaning, input block, restart, game rules ---

        function blinks() {
            settle()
            return Display.calls.filter(call => call === "BlinkNow").length
        }
        function test_everyPageChangeCleans() {
            const changes = action => { settle(); Display.calls = []; action(); return blinks() }
            openSetup()
            compare(changes(() => tap("setup.begin")), 1)
            compare(stage.game.view.phase, "uebergabe")
            match = newMatch("standard", ["Person 1", "Person 2"], spots.standard)
            for (const player of [0, 1]) {
                compare(changes(() => enterPlacement()), 1)
                placeFleet(player)
                tap("placement.confirm")
                page("cleaning")
                compare(changes(() => tap("cleaning.finish")), 1)
            }
            compare(changes(() => tap("ready.begin")), 1)
            fight(0)
            compare(changes(() => tap("rematch")), 1)
            page("handover")
            storeGame("ende", {})
            resumeStored()
            compare(changes(() => tap("newGame")), 1)
            page("setup")
        }
        // long battles: a blink after every eighth turn change, not more often
        function test_longBattleCleansNowAndThen() {
            openBattle({ variant: "standard" })
            const every = stage.game.cleanEvery
            compare(every, 8)
            Display.calls = []
            for (let shots = 1; shots <= 2 * every; shots++) {
                shoot(nextCell(targetSide(), false))
                compare(blinks(), Math.floor(shots / every), "nach Schuss " + shots)
                compare(see("fire").enabled, false)
            }
        }
        // With "Shoot again after a hit" only real turn changes count
        function test_hitsDoNotCountAsTurnChange() {
            openBattle({ variant: "standard", turnRule: "treffer" })
            Display.calls = []
            for (let shots = 0; shots < 8; shots++) shoot(nextCell(1, true))
            compare(blinks(), 0)
        }
        function test_shotAndToolsHoldTheInput() {
            const holdsAfter = name => { settle(); Input.holds = []; press(see(name)); return Input.holds[Input.holds.length - 1] }
            openPlacement({ variant: "kompakt" })
            compare(holdsAfter("placement.rotate"), 500)
            compare(holdsAfter("placement.random"), 500)
            tap("placement.ship.kreuzer")               // after "Accidental" no ship is selected
            compare(holdsAfter("placement.rotate"), 500)
            compare(holdsAfter("placement.undo"), 500)
            compare(holdsAfter("placement.clear"), 500)
            compare(holdsAfter("placement.undo"), 500)
            tap("placement.ship.kreuzer")
            compare(holdsAfter("placement.remove"), 500)
            storeGame("gefecht", {})
            resumeStored()
            tapCell("chart.1", 63)
            compare(holdsAfter("fire"), 500)
        }
        function test_undoWordAndDangerTool() {
            openPlacement({ variant: "kompakt" })
            compare(see("placement.undo").text, "Zurücknehmen")
            compare(see("placement.clear").kind, "danger")
            for (const name of ["placement.remove", "placement.undo", "placement.random"]) compare(see(name).kind, "secondary", name)
        }

        // "Restart" immediately begins the same game with the same settings again.
        function test_restartKeepsNamesAndRules_data() {
            return ["uebergabe.1", "aufstellung.0", "reinigung.0", "bereit", "gefecht"].map(at => ({ tag: at }))
        }
        function test_restartKeepsNamesAndRules(data) {
            storeGame(data.tag, { variant: "gross", turnRule: "treffer", first: 1 })
            resumeStored()
            const rules = JSON.stringify(stage.game.view.rules)
            tap("pause", stage.game)
            tap("pause.restart")
            tap("action.ja")
            settle()
            page("handover")
            compare(textOf("handover.title"), "Tablet an Anna übergeben")
            compare(stage.game.view.names, ["Anna", "Björn"])
            compare(JSON.stringify(stage.game.view.rules), rules)
            compare(stage.game.view.first, 1)
            compare(stage.game.view.log.length, 0)
            const saved = JSON.parse(Modules.storage(nordlot).payload)
            compare(saved.phase, "uebergabe")
            compare(saved.fleets.filter(fleet => fleet.some(ship => ship !== null)).length, 0)  // no old fleet
        }
        // Without a game (setup after sleep) only a fresh setup is created.
        function test_restartWithoutGame() {
            openSetup()
            Power.asleep = true
            settle()
            Power.asleep = false
            settle()
            tap("pause.restart")
            tap("action.ja")
            page("setup")
            compare(stage.game.view.phase, "leer")
            compare(Modules.storage(nordlot).exists, false)
        }

        // --- Open game in the setup ---

        function test_setupOffersTheOpenGame() {
            storeGame("gefecht", { shots: [0, 63] })
            boot()
            tap("card.new", card(nordlot))
            tap("action.neu")
            page("setup")
            compare(see("setup.resume").kind, "primary")
            compare(see("setup.begin").lead, false)                 // exactly one primary button
            compare(textOf("setup.summary"), "2 Schüsse, Anna am Zug")
            const payload = Modules.storage(nordlot).payload
            tap("setup.resume")
            page("battle")
            compare(stage.game.view.log.length, 2)
            compare(Modules.storage(nordlot).payload, payload)
        }
        function test_setupOffersTheCleaningPageSafely() {
            storeGame("reinigung.0", {})
            boot()
            tap("card.new", card(nordlot))
            tap("action.neu")
            page("setup")
            Display.calls = []
            tap("setup.resume")
            page("cleaning")
            settle()
            compare(stage.cleaner.level, "secret")
        }
        function test_setupWithoutOpenGame_data() { return [{ tag: "leer" }, { tag: "ende" }, { tag: "defekt" }] }
        function test_setupWithoutOpenGame(data) {
            if (data.tag !== "leer") storeGame(data.tag === "ende" ? "ende" : "gefecht", {})
            if (data.tag === "defekt") Modules.storage(nordlot).status = "defekt"
            boot()
            tap("card.new", card(nordlot))
            if (data.tag !== "leer") tap("action.neu")
            page("setup")
            compare(find("setup.resume"), null)
            compare(see("setup.begin").lead, true)
        }

        // --- Game rules ---

        function test_rulesFromSetup() {
            openSetup()
            tap("setup.name.0")
            type("Lea")
            tap("keyboard.accept")
            tap("setup.variant.gross")
            Display.calls = []
            tap("rules", stage.game)
            page("rulesPage")
            compare(blinks(), 1)
            compare(find("setup"), null)
            compare(find("pause", stage.game), null)        // without a game no pause
            compare(find("rules.current"), null)
            tap("rules.back")
            page("setup")
            compare(blinks(), 2)
            verify(says("Lea", see("setup.name.0")))         // the entries are still there
            compare(see("setup.variant.gross").chosen, true)
        }
        function test_rulesShowNumbersOfTheRules() {
            openSetup()
            tap("rules", stage.game)
            const rules = page("rulesPage")
            for (const id of Object.keys(Rules.VARIANTS)) {
                const variant = Rules.VARIANTS[id]
                verify(says(variant.size + " × " + variant.size + " Felder, " + variant.fleet.length + " Schiffe", rules), id)
                verify(says("Längen " + variant.fleet.slice(0, -1).join(", ") + " und " + variant.fleet[variant.fleet.length - 1], rules), id)
            }
            // The example comes from the rules: one sunk ship, hits, water
            const chart = see("rules.chart")
            compare(chart.ships.length, 1)
            for (const value of [1, 2, 3]) verify(chart.cells.includes(value), "Zeichen " + value)
        }
        function test_rulesFromEveryGamePage_data() {
            return ["uebergabe.0", "aufstellung.0", "reinigung.0", "bereit", "gefecht"].map(at => ({ tag: at }))
        }
        function test_rulesFromEveryGamePage(data) {
            storeGame(data.tag === "aufstellung.0" ? "uebergabe.0" : data.tag, {})
            resumeStored()
            if (data.tag === "aufstellung.0") {
                enterPlacement()
                placeShip(0, match.fleets[0][0])
                tap("placement.ship." + match.roster[1].kind)
                tap("placement.rotate")
            }
            if (data.tag === "gefecht") tapCell("chart.1", 63)
            const before = stage.game.view, payload = Modules.storage(nordlot).payload
            tap("rules", stage.game)
            page("rulesPage")
            compare(stage.cleaner.level, data.tag === "aufstellung.0" ? "secret" : "page")
            verify(says("Diese Partie: Kompakt, nach jedem Schuss wechseln, ein Feld frei."))
            tap("rules.back")
            settle()
            compare(stage.game.view, before)
            compare(Modules.storage(nordlot).payload, payload)
            if (data.tag === "aufstellung.0") {             // the page underneath stayed
                compare(see("placement", stage.game).vertical, true)
                compare(placedShips().length, 1)
            }
            if (data.tag === "gefecht") compare(textOf("fire"), "Feuer auf H8")
        }
        // Pause and sleep close the rules too; the placement starts neutral.
        function test_rulesClosedByPause_data() { return [{ tag: "Pause" }, { tag: "Ruhe" }] }
        function test_rulesClosedByPause(data) {
            openPlacement({ variant: "kompakt" })
            placeShip(0, match.fleets[0][0])
            tap("rules", stage.game)
            if (data.tag === "Pause") tap("pause", stage.game)
            else Power.asleep = true
            settle()
            compare(stage.game.rulesOpen, false)
            compare(exists("placement"), false)
            Power.asleep = false
            settle()
            tap("pause.continue")
            page("handover")
        }
    }
}
