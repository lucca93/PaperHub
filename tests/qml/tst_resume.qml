import QtQuick
import QtTest
import PaperHub.Host 1.0

// continuing, damaged and foreign saves, failed saving
Item {
    width: 1620; height: 2160

    ShellCase {
        name: "Fortsetzen"
        readonly property string unsaved: "Der Spielstand konnte nicht gesichert werden. Die Partie läuft weiter."
        function store() { return Modules.storage(nordlot) }

        // --- From every phase ---

        function test_everyPhase_data() {
            return [
                { tag: "uebergabe.0", page: "handover", summary: "Aufstellung, Anna am Zug" },
                { tag: "aufstellung.0", page: "handover", summary: "Aufstellung, Anna am Zug" },
                { tag: "reinigung.0", page: "cleaning", summary: "Displayreinigung, Anna am Zug" },
                { tag: "uebergabe.1", page: "handover", summary: "Aufstellung, Björn am Zug" },
                { tag: "aufstellung.1", page: "handover", summary: "Aufstellung, Björn am Zug" },
                { tag: "reinigung.1", page: "cleaning", summary: "Displayreinigung, Björn am Zug" },
                { tag: "bereit", page: "ready", summary: "Bereit zum Gefecht, Anna am Zug" },
                { tag: "gefecht", page: "battle", summary: "3 Schüsse, Björn am Zug" },
                { tag: "ende", page: "victory", summary: "Anna gegen Björn, Anna gewinnt nach 21 Schüssen" }
            ]
        }
        function test_everyPhase(data) {
            const known = storeGame(data.tag, { shots: [0, 63, 8] })
            boot()
            verify(says(data.summary, card(nordlot)))
            tap("card.resume", card(nordlot))
            page(data.page)
            compare(stage.dialog.visible, false)
            const view = stage.game.view, second = data.tag.endsWith(".1")
            compare(view.names, known.names)
            compare(view.rules, known.rules)
            compare(view.log, known.log)
            compare(view.waters, known.waters)
            compare(view.turn, known.turn)
            if (data.page === "handover") {
                compare(textOf("handover.title"), "Tablet an " + (second ? "Björn" : "Anna") + " übergeben")
                enterPlacement()
                compare(placedShips().length, data.tag.startsWith("aufstellung") ? 2 : 0)
            }
            if (data.page === "cleaning") {
                compare(stage.cleaner.level, "secret")
                compare(textOf("cleaning.next"), second ? "Danach liegt das Tablet offen zwischen euch." : "Danach erhält Björn das Tablet.")
            }
            if (data.page === "battle") {
                compare(textOf("turn"), "Björn")
                compare(textOf("result"), "A2: Versenkt")
                compare(textOf("round"), "Runde 2, 3 Schüsse")
            }
            playOn(0)
            compare(textOf("winner"), "Anna")
        }
        // the same without a prepared save: a new program start after every page
        function test_restartAfterEveryPage() {
            const again = name => { resumeStored(); page(name) }
            openSetup()
            chooseGame({ variant: "kompakt", names: ["Anna", "Björn"] })
            for (const player of [0, 1]) {
                again("handover")
                enterPlacement()
                placeShip(0, match.fleets[player][0])
                again("handover")
                enterPlacement()
                compare(placedShips().length, 1)
                placeFleet(player)
                tap("placement.confirm")
                again("cleaning")
                tap("cleaning.finish")
            }
            again("ready")
            tap("ready.begin")
            again("battle")
            for (let n = 0; n < 4; n++) {
                shoot(nextCell(targetSide(), n % 2 === 0))
                const known = JSON.stringify(stage.game.view)
                again("battle")
                compare(JSON.stringify(stage.game.view), known)
            }
            fight(1)
            again("victory")
            compare(textOf("winner"), "Björn")
            tap("rematch")
            again("handover")
        }
        function test_emptySave() {
            store().save('{"schema":1,"serial":0,"phase":"leer"}', "Noch keine Partie", 1)
            resumeStored()
            page("setup")
        }

        // --- Unusable saves ---

        function test_unreadable_data() {
            storeGame("gefecht", { shots: [0] })
            const good = JSON.parse(store().payload), changed = change => { const copy = JSON.parse(JSON.stringify(good)); change(copy); return JSON.stringify(copy) }
            return [
                { tag: "vom Speicher gemeldet", status: "defekt", payload: "" },
                { tag: "kein JSON", payload: "{\"schema\":1," },
                { tag: "leeres Objekt", payload: "{}" },
                { tag: "Schiff ausserhalb", payload: changed(save => save.fleets[1][0] = [0, 7, 0]) },
                { tag: "Schuss doppelt", payload: changed(save => save.shots = [[0, 0], [1, 5], [0, 0]]) },
                { tag: "Phase passt nicht", payload: changed(save => save.phase = "ende") }
            ]
        }
        function test_unreadable(data) {
            const storage = store()
            storage.save(data.payload, "Anna gegen Björn, 1 Schuss", 1)
            storage.status = data.status || ""
            resumeStored()
            verify(stage.dialog.visible)
            verify(says("Spielstand nicht lesbar"))
            tap("action.bibliothek")
            settle()
            compare(stage.game, null)
            verify(part("hub").visible)

            storage.status = data.status || ""
            tap("card.resume", card(nordlot))
            tap("action.neu")
            page("setup")
            tap("setup.variant.kompakt")
            tap("setup.begin")
            page("handover")
            compare(JSON.parse(storage.payload).phase, "uebergabe")
        }
        function test_newerSave_data() { return [{ tag: "Speicherformat", status: "neuer", schema: 1 }, { tag: "Aufbau der Partie", status: "", schema: 2 }] }
        function test_newerSave(data) {
            const storage = store(), payload = '{"schema":2,"etwas":"Neues"}', saves = 1
            storage.save(payload, "Anna gegen Björn", data.schema)
            storage.status = data.status
            resumeStored()
            verify(says("Spielstand stammt von einer neueren Version"))
            compare(storage.saves, saves)
            tap("action.bibliothek")
            settle()
            compare(stage.game, null)
            compare(storage.payload, payload)
            compare(storage.exists, true)
            compare(storage.saves, saves)

            tap("card.resume", card(nordlot))
            compare(storage.payload, payload)
            tap("action.neu")                           // only the explicit choice releases it
            page("setup")
            compare(storage.exists, false)
        }
        function test_backup() {
            storeGame("gefecht", { shots: [0, 63] })
            store().status = "sicherung"
            resumeStored()
            page("battle")
            const notice = "Der letzte Stand war beschädigt. Der vorherige wurde geladen."
            compare(textOf("message"), notice)
            compare(stage.game.view.log.length, 2)
            shoot(1)
            verify(!says(notice))
            compare(store().status, "")
        }
        function test_backupOfFinishedGame() {
            storeGame("ende", {})
            store().status = "sicherung"
            resumeStored()
            verify(stage.dialog.visible)
            verify(says("Älterer Stand geladen"))
            verify(says("Der letzte Stand war beschädigt. Der vorherige wurde geladen."))
            tap("action.ok")
            page("victory")
            compare(textOf("winner"), "Anna")
        }

        // --- Saving fails ---

        function test_failingSave() {
            const notice = () => verify(says(unsaved), "Hinweis fehlt")
            openSetup()
            store().failSave = true
            chooseGame({ variant: "kompakt", names: ["Anna", "Björn"] })
            for (const player of [0, 1]) {
                notice()
                enterPlacement()
                notice()
                verify(textOf("placement.status").includes("Tippe auf das Feld"))   // the instructions stay
                placeFleet(player)
                tap("placement.confirm")
                page("cleaning")
                notice()
                tap("cleaning.finish")
                settle()
            }
            page("ready")
            notice()
            tap("ready.begin")
            page("battle")
            notice()
            compare(shoot(nextCell(1, true)), "Treffer")
            notice()
            compare(store().saves, 0)

            store().failSave = false                    // storage free again: notice gone, save complete
            shoot(nextCell(0, false))
            verify(!says(unsaved))
            resumeStored()
            page("battle")
            compare(stage.game.view.log.length, 2)
        }
        // pause and sleep screen honestly say whether the state is saved
        function test_unsavedOnCoverPages() {
            storeGame("gefecht", { shots: [0, 63] })
            resumeStored()
            store().failSave = true
            shoot(1)
            tap("pause", stage.game)
            settle()
            compare(textOf("pause.saved"), "Der letzte Stand ist nicht gesichert. Beim Verlassen geht er verloren.")
            Power.asleep = true
            settle()
            compare(textOf("sleep.hint"), "Drücke kurz auf die Ein-/Aus-Taste oder tippe mit dem Marker, um weiterzuspielen.")
            verify(find("sleep.unsaved"))
            Power.asleep = false
            tap("pause.continue")
            store().failSave = false
            shoot(nextCell(targetSide(), false))
            Power.asleep = true
            settle()
            compare(find("sleep.unsaved"), null)
            Power.asleep = false
            settle()
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
        }
        // A failed save is retried when covering and before leaving.
        function test_retryOnConceal_data() { return [{ tag: "Pause" }, { tag: "Ruhe" }] }
        function test_retryOnConceal(data) {
            storeGame("gefecht", { shots: [0, 63] })
            resumeStored()
            store().failSave = true
            shoot(1)
            const saves = store().saves
            store().failSave = false
            if (data.tag === "Pause") tap("pause", stage.game)
            else Power.asleep = true
            settle()
            compare(store().saves, saves + 1)
            compare(stage.game.saveFailed, false)
            compare(JSON.parse(store().payload).shots.length, 3)
        }
        function test_retryBeforeLeavingTheVictoryPage_data() { return [{ tag: "leave" }, { tag: "newGame" }] }
        function test_retryBeforeLeavingTheVictoryPage(data) {
            storeGame("gefecht", {})
            resumeStored()
            store().failSave = true
            while (find("battle", stage.game)) shoot(nextCell(targetSide(), targetSide() === 1))
            tap("action.ok")
            store().failSave = false
            tap(data.tag)
            settle()
            compare(JSON.parse(store().payload).phase, "ende")
            if (data.tag === "leave") compare(stage.game, null)
            else {
                page("setup")
                compare(stage.game.saveFailed, false)
                compare(find("setup.resume"), null)
            }
        }
        // If storage stays full, the new setup keeps the warning and writes nothing empty.
        function test_newGameKeepsTheWarning() {
            storeGame("gefecht", {})
            resumeStored()
            const earlier = store().payload
            store().failSave = true
            while (find("battle", stage.game)) shoot(nextCell(targetSide(), targetSide() === 1))
            tap("action.ok")
            tap("newGame")
            page("setup")
            compare(stage.game.saveFailed, true)
            verify(says(unsaved))
            compare(find("setup.resume"), null)          // no offer to show the older state as current
            compare(store().payload, earlier)
            store().failSave = false
            Power.asleep = true
            settle()
            compare(store().payload, earlier)            // without a game nothing is written
        }
        // Old saves name the placeholders "Spieler n"; they load and continue to count as placeholders.
        function test_oldPlaceholderNames() {
            storeGame("ende", { names: ["Spieler 1", "Spieler 2"] })
            resumeStored()
            page("victory")
            compare(textOf("winner"), "Spieler 1")
            tap("newGame")
            page("setup")
            verify(says("Person 1", see("setup.name.0")))
            verify(says("Person 2", see("setup.name.1")))
        }

        function test_failingLastSave() {
            storeGame("gefecht", { shots: [0, 63] })
            resumeStored()
            store().failSave = true
            page("battle")
            while (find("battle", stage.game)) shoot(nextCell(targetSide(), targetSide() === 1))
            settle()
            verify(stage.dialog.visible)
            verify(says("Endstand nicht gesichert"))
            tap("action.ok")
            page("victory")
            compare(textOf("winner"), "Anna")
        }
    }
}
