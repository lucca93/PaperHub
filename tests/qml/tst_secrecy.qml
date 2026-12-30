import QtQuick
import QtTest
import Qt.labs.folderlistmodel
import PaperHub.Host 1.0

// NORDLOT reveals nothing about hidden ships: not in the scene tree, not in the image,
// not in the summary and not in the log.
Item {
    width: 1620; height: 2160

    Component { id: listing; FolderListModel { nameFilters: ["*.qml", "*.mjs"]; showDirsFirst: true } }

    ShellCase {
        name: "Geheimhaltung"

        function sealed(own) { compare(leaks(own === undefined ? -1 : own), []) }

        // --- Scene tree ---

        // Without this counter-check a blind detector would pass every test.
        function test_detectorFindsShips() {
            openSetup()
            chooseGame({ variant: "kompakt" })
            enterPlacement()
            placeShip(0, match.fleets[0][0])
            sealed(0)
            const found = leaks(-1).join("\n")
            verify(found.includes("nennt kreuzer auf 0/0"), found)
            verify(found.includes("zeichnet kreuzer"), found)
            verify(found.includes("Kreuzer"), found)

            storeGame("ende", {})
            resumeStored()
            page("victory")                             // now the winning player's fleet is revealed too
            verify(leaks(-1).join("\n").includes("zeichnet kreuzer"))
        }
        function test_nothingHiddenInTheTree() {
            openSetup()
            chooseGame({ variant: "kompakt", names: ["Anna", "Björn"] })
            for (const player of [0, 1]) {
                sealed()
                enterPlacement()
                sealed(player)                          // at most the own fleet is shown here
                placeFleet(player)
                sealed(player)
                settle()
                press(see("placement.confirm"))
                compare(exists("placement"), false)     // gone at once, even before the cleaning
                sealed()
                settle()
                sealed()
                tap("cleaning.again")
                sealed()
                tap("cleaning.finish")
                settle()
            }
            page("ready")
            sealed()
            tap("ready.begin")
            page("battle")
            sealed()
            for (let n = 0; find("battle", stage.game); n++) {
                const owner = targetSide(), index = nextCell(owner, owner === 1 || n % 4 === 1)
                tapCell("chart." + owner, index)
                sealed()
                shoot(index)
                if (find("battle", stage.game)) sealed()
                if (n === 6) {
                    tap("pause", stage.game)
                    settle()
                    sealed()
                    tap("pause.continue")
                    Power.asleep = true
                    settle()
                    sealed()
                    Power.asleep = false
                    tap("pause.continue")
                    page("battle")
                    sealed()
                }
            }
            page("victory")
        }

        // --- Pause and sleep ---

        function test_interruptedPlacement_data() {
            const rows = []
            for (const player of [0, 1]) for (const way of ["Pause", "Ruhe", "Ruhe beim Ziehen"]) rows.push({ tag: way + ", Person " + (player + 1), player: player, way: way })
            return rows
        }
        function test_interruptedPlacement(data) {
            openSetup()
            chooseGame({ variant: "kompakt", names: ["Anna", "Björn"] })
            if (data.player === 1) placeAndHide(0)
            page("handover")
            const title = "Tablet an " + match.names[data.player] + " übergeben"
            compare(textOf("handover.title"), title)
            const neutral = snap()

            enterPlacement()
            placeShip(0, match.fleets[data.player][0])
            placeShip(1, match.fleets[data.player][1])
            settle()
            const grid = see("grid", see("placement.chart"))
            if (data.way === "Pause") press(see("pause", stage.game))
            else {
                if (data.way === "Ruhe beim Ziehen") {
                    const from = middle(grid, cellsOf(data.player, 0)[0], match.size)
                    mousePress(grid, from.x, from.y)
                    mouseMove(grid, grid.width / 2, grid.height / 2)
                }
                Power.asleep = true
            }
            compare(exists("placement"), false)
            compare(stage.game.placement, null)
            compare(stage.cleaner.level, "secret")
            sealed()
            compare(topmost().objectName, data.way === "Pause" ? "pauseMenu" : "sleep")
            if (data.way === "Ruhe beim Ziehen") mouseRelease(stage)
            settle()
            sealed()
            if (data.way !== "Pause") {
                Power.asleep = false
                settle()
                compare(topmost().objectName, "pauseMenu")
                sealed()
            }

            tap("pause.continue")
            page("handover")
            compare(textOf("handover.title"), title)
            sealed()
            verify(snap().equals(neutral))              // the page does not reveal that ships are already placed
            enterPlacement()
            const spots = match.fleets[data.player].slice(0, 2)
            compare(placedShips().map(ship => [ship.r, ship.c, ship.vertical ? 1 : 0]), spots)
            placeFleet(data.player)
            tap("placement.confirm")
            page("cleaning")
        }
        function test_interruptedCleaning_data() { return [{ tag: "Pause" }, { tag: "Ruhe" }] }
        function test_interruptedCleaning(data) {
            storeGame("aufstellung.0", {})
            resumeStored()
            enterPlacement()
            placeFleet(0)
            settle()
            stage.cleaner.pace = 0.2
            press(see("placement.confirm"))
            verify(stage.cleaner.running)
            if (data.tag === "Pause") {
                settle()                                // buttons are locked during the cleaning
                press(see("pause", stage.game))
            } else Power.asleep = true
            compare(stage.cleaner.level, "secret")
            verify(stage.cleaner.running)
            sealed()
            stage.cleaner.pace = 0
            settle()
            Power.asleep = false
            tap("pause.continue")
            page("cleaning")
            compare(textOf("cleaning.next"), "Danach erhält Björn das Tablet.")
            compare(see("cleaning.finish").enabled, true)
            compare(see("cleaning.again").enabled, true)
        }
        // A thorough cleaning takes a good three seconds. Falling asleep and waking must not shorten it,
        // otherwise shadows of the ships remain under the pause menu or sleep screen.
        function test_deepCleaningIsNeverCutShort_data() {
            return [
                { tag: "Pause, dann Ruhe", steps: ["pause", "schlafen"] },
                { tag: "Ruhe, dann sofort geweckt", steps: ["schlafen", "wecken"] },
                { tag: "Pause, Ruhe, geweckt", steps: ["pause", "schlafen", "wecken"] },
                { tag: "Bestätigt, dann Ruhe", steps: ["bestätigen", "schlafen"] },
                { tag: "Bestätigt, Ruhe, geweckt", steps: ["bestätigen", "schlafen", "wecken"] },
                { tag: "Nur wichtige Refreshs", steps: ["bestätigen", "schlafen", "wecken"], refreshEvery: 0 }
            ]
        }
        function test_deepCleaningIsNeverCutShort(data) {
            if (data.refreshEvery === 0) Prefs.refreshEvery = 0
            storeGame("aufstellung.0", {})
            resumeStored()
            enterPlacement()
            placeFleet(0)
            settle()
            stage.cleaner.pace = 0.3
            const steps = [], actions = {
                "pause": () => press(see("pause", stage.game)),
                "bestätigen": () => press(see("placement.confirm")),
                "schlafen": () => { Power.asleep = true },
                "wecken": () => { Power.asleep = false }
            }
            stage.cleaner.stageChanged.connect(() => steps.push(stage.cleaner.level + stage.cleaner.stage))
            for (const step of data.steps) {
                actions[step]()
                wait(20)                                // in the middle of the first step, which takes 195 ms here
                verify(stage.cleaner.running)
            }
            settle()
            compare(exists("placement"), false)
            // the fourth step is the refresh after black, white and neutral view
            verify(steps.includes("secret4"), "Ablauf: " + steps.join())
        }
        function test_leavingPlacementCleansDeeply() {
            storeGame("aufstellung.1", {})
            resumeStored()
            enterPlacement()
            compare(stage.game.secret, true)
            settle()
            Display.calls = []
            press(see("pause", stage.game))
            compare(stage.cleaner.level, "secret")
            tap("pause.leave")
            settle()
            compare(stage.game, null)
            sealed()
        }

        // The game rules show a fixed example, nothing of the own placement underneath.
        function test_rulesPageIgnoresTheOwnFleet() {
            storeGame("uebergabe.0", {})
            resumeStored()
            enterPlacement()
            tap("rules", stage.game)
            page("rulesPage")
            const empty = snap()
            tap("rules.back")
            placeFleet(0)
            tap("rules", stage.game)
            page("rulesPage")
            compare(stage.cleaner.level, "secret")
            verify(snap().equals(empty))
        }

        // --- Same knowledge, same image ---

        // Plays a fixed sequence and reports every stop. In both placements from spots.standard
        // these shots have the same public results, but partly hit different ships.
        function playWorld(fleet, detour, stop) {
            const storage = () => Modules.storage(nordlot)
            const halt = name => stop(name, snap(), stage.game ? JSON.stringify(stage.game.view) : "", storage().summary)
            openSetup()
            chooseGame({ variant: "standard", names: ["Anna", "Björn"], fleets: [spots.standard[fleet], spots.standard[fleet]] })
            for (const player of [0, 1]) {
                halt("Übergabe " + player)
                enterPlacement()
                if (detour) for (const name of ["placement.random", "placement.random", "placement.clear", "placement.undo", "placement.clear"]) tap(name)
                placeFleet(player)
                tap("placement.confirm")
                page("cleaning")
                halt("Reinigung " + player)
                tap("cleaning.finish")
            }
            page("ready")
            halt("Bereit")
            Input.holds = []
            Display.calls = []
            tap("ready.begin")
            page("battle")
            halt("Gefecht")
            const shots = [[0, 99, 90, 91, 50, 27], [99, 0, 27, 90, 91, 44]]
            for (let round = 0; round < shots[0].length; round++) for (const player of [0, 1]) {
                const index = shots[player][round]
                if (round === 2) {
                    tapCell("chart." + (1 - player), index)
                    halt("Ziel " + player)
                    tapCell("chart." + (1 - player), shots[player][0])
                    halt("Ablehnung " + player)
                }
                shoot(index)
                halt("Schuss " + (round + 1) + " von Person " + (player + 1))
            }
            tap("pause", stage.game)
            settle()
            halt("Pause")
            tap("pause.leave")
            settle()
            halt("Bibliothek")
            tap("card.resume", card(nordlot))
            page("battle")
            halt("Fortgesetzt")
            return JSON.stringify([Input.holds, Display.calls, Host.notes])
        }
        function test_samePictureForSameKnowledge() {
            const stops = []
            const first = playWorld(0, false, (name, image, view, summary) => stops.push({ name: name, image: image, view: view, summary: summary }))
            const payload = Modules.storage(nordlot).payload
            Modules.reset()
            boot()
            let at = 0
            const second = playWorld(1, true, (name, image, view, summary) => {
                const other = stops[at++]
                compare(name, other.name)
                compare(view, other.view, name)
                compare(summary, other.summary, name)
                verify(image.equals(other.image), "Bild verschieden: " + name)
            })
            compare(at, stops.length)
            compare(second, first)                      // input blocks and refreshes are the same too
            verify(Modules.storage(nordlot).payload !== payload)        // the fleets really were different
            // counter-check: different public knowledge gives a different image
            const seen = name => stops.find(entry => entry.name === name).image
            verify(!seen("Gefecht").equals(seen("Schuss 1 von Person 1")))
            verify(!seen("Schuss 5 von Person 1").equals(seen("Schuss 6 von Person 1")))
        }

        // --- Summary and log ---

        function test_summary_data() {
            return ["uebergabe.0", "aufstellung.0", "reinigung.0", "uebergabe.1", "aufstellung.1", "reinigung.1", "bereit", "gefecht", "ende"].map(at => ({ tag: at }))
        }
        function test_summary(data) {
            const shots = [0, 63], wish = fleets => ({ fleets: fleets, shots: shots })
            storeGame(data.tag, wish([spots.kompakt[0], spots.kompakt[0]]))
            const storage = Modules.storage(nordlot), summary = storage.summary
            verify(summary !== "")
            for (const entry of match.roster) verify(!summary.includes(entry.name) && !summary.includes(entry.kind), summary)
            verify(!/\b[A-L]\d{1,2}\b|[[\]{}]/.test(summary), summary)
            if (data.tag === "ende") return             // here both fleets are public
            storeGame(data.tag, wish([spots.kompakt[1], spots.kompakt[1]]))
            compare(storage.summary, summary)
        }
        // Warnings make every test fail (init). console.log cannot be intercepted in QML,
        // so the source code must not print anything at all.
        function test_nothingIsLogged() {
            const forbidden = /\bconsole\s*[.[]|\bprint\s*\(|\bHost\s*\.\s*note\b|\bqsTr|XMLHttpRequest/
            verify(forbidden.test("console.log(1)"))
            let files = 0
            const scan = folder => {
                const model = createTemporaryObject(listing, null, { folder: folder })
                tryCompare(model, "status", FolderListModel.Ready)
                for (let i = 0; i < model.count; i++) {
                    const url = model.get(i, "fileUrl")
                    if (model.isFolder(i)) { scan(url); continue }
                    const request = new XMLHttpRequest()
                    request.open("GET", url, false)
                    request.send()
                    verify(request.responseText.length > 0, url)
                    const hit = forbidden.exec(request.responseText)
                    compare(hit ? hit[0] : "", "", String(url))
                    files++
                }
            }
            scan(Qt.resolvedUrl("../../modules/ch.paperhub.nordlot"))
            verify(files >= 27, "nur " + files + " Dateien gelesen")

            openBattle({ variant: "kompakt" })
            fight(0)
            compare(Host.notes, [])
        }
    }
}
