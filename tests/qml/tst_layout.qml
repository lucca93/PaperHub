import QtQuick
import QtTest
import PaperHub.Host 1.0

// Texts fit into their areas, buttons are large enough. Checked with the widest names.
Item {
    width: 1620; height: 2160

    ShellCase {
        name: "Gestaltung"
        games: [Modules.module(nordlot), {
            id: "test.kurz", title: "ZWICKMÜHLE", subtitle: "Nimm-Spiel für zwei Personen", description: "", version: "1.1.0", players: "2",
            landscape: false, ok: true, problem: "", entry: example + "Main.qml", preview: example + "preview.svg"
        }, {
            // title with 24 characters, src/modules.cpp allows no more
            id: "test.lang", title: "Grosse Mühle für Winter.", subtitle: "Setzen, ziehen, springen, Felder sperren",description: "", version: "1.0.0",
            players: "2", landscape: false, ok: true, problem: "", entry: example + "Main.qml", preview: example + "preview.svg"
        }, {
            // ID instead of title and the longest message from src/modules.cpp
            id: "test.defekt", title: "ch.beispiel.muehle", ok: false, problem: "Das Spiel benötigt PaperHub-Schnittstelle 2.0. Vorhanden ist 1.0."
        }]
        readonly property var wide: ["WWWWWWWWWWWWWW", "MMMMMMMMMMMMMM"]
        property var problems: []           // "page: violation", each violation only once
        function cleanup() { problems = [] }

        // painted area of a text in the coordinates of target
        function paintedIn(text, target) {
            const across = text.effectiveHorizontalAlignment === Text.AlignRight ? 1 : text.effectiveHorizontalAlignment === Text.AlignHCenter ? 0.5 : 0
            const down = text.verticalAlignment === Text.AlignBottom ? 1 : text.verticalAlignment === Text.AlignVCenter ? 0.5 : 0
            return target.mapFromItem(text, across * (text.width - text.contentWidth), down * (text.height - text.contentHeight), text.contentWidth, text.contentHeight)
        }
        // All violations of the topmost view. names may be truncated, other texts may not.
        function faults(names) {
            const list = [], top = topmost(), shown = texts(top)
            const report = (text, what) => list.push("«" + text.text + "» " + what)
            for (const text of shown) {
                if (text.contentWidth > text.width + 1) report(text, "ist " + Math.round(text.contentWidth) + " Pixel breit, Platz ist für " + Math.round(text.width))
                else for (let area = text.parent; area; area = area === stage ? null : area.parent) {
                    if (area.width <= 0 || area.height <= 0) continue
                    const box = paintedIn(text, area)
                    if (box.x < -1 || box.y < -1 || box.x + box.width > area.width + 1 || box.y + box.height > area.height + 1) {
                        report(text, "ragt aus " + String(area).split(/_QML|\(/)[0] + " " + area.objectName)
                        break
                    }
                }
                if (text.truncated && !names.some(name => text.text.includes(name))) report(text, "ist gekürzt")
                if (text.fontInfo.pixelSize < 28) report(text, "ist nur " + text.fontInfo.pixelSize + " Pixel hoch")
                if (/[ß!]/.test(text.text)) report(text, "enthält ein verbotenes Zeichen")
            }
            // Overlapping texts. Line spacing above and below the text does not count.
            const boxes = shown.map(text => { const b = paintedIn(text, stage); return [b.x + 1, b.y + b.height * 0.2, b.x + b.width - 1, b.y + b.height * 0.8] })
            for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                const a = boxes[i], b = boxes[j]
                if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) report(shown[i], "überlappt «" + shown[j].text + "»")
            }
            eachVisible(top, item => {
                // grid squares and the blocking areas of opaque views are not buttons
                if (item.containsPress === undefined || item.objectName === "grid" || (item.width >= stage.width && item.height >= stage.height)) return
                const box = stage.mapFromItem(item, 0, 0, item.width, item.height)
                if (item.height < 96 || item.width < 96) list.push("Tippfläche " + item.parent.objectName + " misst " + Math.round(item.width) + "x" + Math.round(item.height))
                if (box.x < 0 || box.y < 0 || box.x + box.width > stage.width || box.y + box.height > stage.height) list.push("Tippfläche " + item.parent.objectName + " ragt über den Rand")
            })
            return list
        }
        function fits(where) {
            settle()
            note(where)
        }
        function note(where) {
            for (const fault of faults(match ? match.names : wide)) if (!problems.some(known => known.endsWith(fault))) problems.push(where + ": " + fault)
        }
        function noProblems() { compare(problems.join("\n"), "") }
        // open, check and close the game rules of NORDLOT
        function rulesFit(where) {
            tap("rules", stage.game)
            page("rulesPage")
            if (Prefs.language === "en") {
                verify(says("Whoever first sinks all the opponent's ships wins."))
                verify(says("A ship sinks when all its squares are hit."))
                verify(says("3 and 2"))
                verify(!says("3 und 2"))
                verify(!says("Beide stellen"))
            }
            fits("Spielregeln " + where)
            tap("rules.back")
        }

        function test_setupWithOpenGame() {
            storeGame("gefecht", { variant: "gross", names: wide, shots: [0, 0] })
            Modules.storage(nordlot).values = { names: wide }
            boot()
            tap("card.new", card(nordlot))
            tap("action.neu")
            page("setup")
            verify(see("setup.resume"))
            fits("Einrichtung mit offener Partie")
            noProblems()
        }
        function test_setupAfterFailedSave() {
            storeGame("gefecht", { names: wide })
            resumeStored()
            Modules.storage(nordlot).failSave = true
            while (find("battle", stage.game)) shoot(nextCell(targetSide(), targetSide() === 1))
            fits("Dialog Endstand")
            tap("action.ok")
            tap("newGame")
            page("setup")
            verify(says("Der Spielstand konnte nicht gesichert werden."))
            fits("Einrichtung mit Hinweis")
            noProblems()
        }
        function test_detectorFindsFaults() {
            openSetup()
            compare(faults([]), [])
            const button = see("setup.leave")
            button.text = "Zur sehr weit entfernten Bibliothek der Spiele"
            button.height = 90
            const found = faults([]).join("\n")
            verify(found.includes("ragt aus ConsoleButton setup.leave"), found)
            verify(found.includes("Tippfläche setup.leave misst"), found)
        }
        function test_library() {
            fits("Bibliothek ohne Spielstand")
            storeGame("ende", { names: wide })
            Modules.storage("test.kurz").save("{}", "15 Hölzer übrig", 1)
            // two buttons leave the least room: longest title and longest category
            Modules.storage("test.lang").save("{}", "Zug 12, Anna am Zug", 1)
            boot()
            fits("Bibliothek mit Spielstand")
            tap("card.new", card(nordlot))
            fits("Rückfrage zur gespeicherten Partie")
            tap("action.nein")
            match = null
            Modules.list = [games[0]]
            boot()
            fits("Bibliothek mit einem Spiel")
            Modules.list = []
            boot()
            fits("leere Bibliothek")
            noProblems()
        }
        function test_libraryPagesAndFavorites() {
            Modules.list = games.concat(games.slice(1).map((game, i) => Object.assign({}, game, { id: game.id + i })), games.slice(1).map((game, i) => Object.assign({}, game, { id: game.id + "x" + i })))
            Prefs.favorites = ["test.kurz"]
            storeGame("ende", { names: wide })
            boot()
            fits("Bibliothek Seite 1 von 2")
            tap("hub.next")
            fits("Bibliothek Seite 2 von 2")
            noProblems()
        }
        function test_settings() {
            tap("hub.settings")
            fits("Einstellungen")
            Prefs.saveFailed = true
            Power.lightFailed = true
            Power.keyWorks = false
            fits("Einstellungen mit Fehlern")
            Power.dimmable = false
            fits("Einstellungen ohne Frontlicht")
            Prefs.language = "en"
            Power.dimmable = true
            fits("Einstellungen auf Englisch")
            noProblems()
        }
        function test_sleepInLibrary() {
            Power.asleep = true
            fits("Ruhebild der Bibliothek")
            noProblems()
        }
        // the longest texts of the battery display next to title, count and buttons
        function test_battery_data() {
            return [{ tag: "niedrig", level: 8, charging: false }, { tag: "voll am Kabel", level: 100, charging: true }, { tag: "nicht lesbar", level: -1, charging: false }]
        }
        function test_battery(data) {
            Modules.list = games.concat(games.slice(1).map((game, i) => Object.assign({}, game, { id: game.id + i })), games.slice(1).map((game, i) => Object.assign({}, game, { id: game.id + "x" + i })))
            Power.battery = data.level
            Power.charging = data.charging
            boot()
            fits("Bibliothek mit Akku " + data.tag)
            tap("hub.settings")
            fits("Einstellungen mit Akku " + data.tag)
            tap("header.back")
            Power.asleep = true
            fits("Ruhebild mit Akku " + data.tag)
            Power.asleep = false
            storeGame("gefecht", {})
            resumeStored()
            tap("pause", stage.game)
            fits("Pause mit Akku " + data.tag)
            noProblems()
        }
        function test_crashNotice() {
            Modules.crash = Modules.module("test.lang")
            boot()
            fits("Hinweis nach einem Absturz")
            noProblems()
        }
        function test_flow_data() {
            const scenarios = [
                { tag: "kompakt, breiteste Namen", variant: "kompakt", names: wide },
                { tag: "standard, breiteste Namen", variant: "standard", names: wide },
                { tag: "gross, breiteste Namen", variant: "gross", names: wide },
                { tag: "gross, übliche lange Namen", variant: "gross", names: ["Anna-Magdalena", "Maximilian Weh"] }
            ]
            return scenarios.concat(scenarios.map(row => Object.assign({}, row, { tag: row.tag + ", English", language: "en" })))
        }
        function test_flow(data) {
            Prefs.language = data.language || "de"
            openSetup()
            fits("Einrichtung ohne Namen")
            rulesFit("aus der Einrichtung")
            tap("setup.name.0")
            fits("Tastatur leer")
            type(data.names[0])
            fits("Tastatur voll")
            tap("key.layer")
            fits("Tastatur Sonderzeichen")
            tap("keyboard.accept")
            chooseGame({ variant: data.variant, names: ["", data.names[1]] })
            match.names = data.names
            compare(stage.game.view.names, data.names)
            for (const player of [0, 1]) {
                fits("Übergabe")
                rulesFit("vor der Aufstellung")
                enterPlacement()
                if (Prefs.language === "en") verify(says("Tap the square for the left end."))
                fits("Aufstellung leer")
                rulesFit("aus der Aufstellung")
                tap("placement.rotate")
                if (Prefs.language === "en") verify(says("Tap the square for the top end."))
                fits("Aufstellung gedreht")
                tapCell("placement.chart", match.size * match.size - 1)
                verify(see("placement.chart").preview.ok === false)
                fits("Aufstellung ausserhalb")
                tap("placement.rotate")
                placeShip(0, match.fleets[player][0])
                const first = cellsOf(player, 0)[0]
                tap("placement.ship." + match.roster[1].kind)
                if (player === 0) {
                    tapCell("placement.chart", match.size)
                    fits("Aufstellung ohne Abstand")
                }
                placeFleet(player)
                fits("Aufstellung vollständig")
                settle()
                stage.cleaner.pace = 0.1
                press(see("placement.confirm"))
                note("Reinigung läuft")
                settle()
                stage.cleaner.pace = 0
                fits("Reinigung beendet")
                tap("cleaning.finish")
            }
            page("ready")
            fits("Bereit")
            tap("ready.begin")
            page("battle")
            fits("Gefecht ohne Ziel")
            tapCell("chart.1", match.size * match.size - 1)
            fits("Gefecht mit Ziel")
            for (let round = 0; round < match.roster[0].length; round++) {
                shoot(cellsOf(1, 0)[round])
                fits("Gefecht nach Treffer")
                if (find("battle", stage.game)) shoot(nextCell(0, false))
            }
            fits("Gefecht nach Fehlschuss")
            tapCell("chart.1", cellsOf(1, 0)[0])
            fits("Gefecht mit Ablehnung")
            rulesFit("aus dem Gefecht")
            tap("pause", stage.game)
            fits("Pause")
            tap("pause.restart")
            fits("Neustart")
            tap("action.nein")
            Power.asleep = true
            fits("Ruhebild")
            Power.asleep = false
            tap("pause.continue")
            fight(0)
            if (Prefs.language === "en") {
                verify(says("wins"))
                verify(!says("gewinnt"))
            }
            fits("Sieg")
            noProblems()
        }
        function test_victoryOfTheOther() {
            storeGame("gefecht", { variant: "gross", names: wide, shots: [0, 0] })
            resumeStored()
            fight(1)
            fits("Sieg der zweiten Person")
            noProblems()
        }
        function test_notices_data() {
            return ["uebergabe.0", "aufstellung.0", "reinigung.0", "bereit", "gefecht"].map(at => ({ tag: at }))
        }
        function test_notices(data) {
            storeGame(data.tag, { variant: "standard" })
            Modules.storage(nordlot).status = "sicherung"
            resumeStored()
            verify(says("Der letzte Stand war beschädigt."))
            fits("Hinweis auf die Sicherung")
            Modules.storage(nordlot).failSave = true
            const steps = {
                "uebergabe.0": () => enterPlacement(),
                "aufstellung.0": () => { enterPlacement(); placeFleet(0); tap("placement.confirm"); page("cleaning") },
                "reinigung.0": () => { tap("cleaning.finish"); page("handover") },
                "bereit": () => { tap("ready.begin"); page("battle") },
                "gefecht": () => shoot(0)
            }
            steps[data.tag]()
            verify(says("Der Spielstand konnte nicht gesichert werden."))
            fits("Hinweis auf den Speicherfehler")
            tap("pause", stage.game)
            fits("Pause mit Speicherfehler")
            Power.asleep = true
            fits("Ruhebild mit Speicherfehler")
            noProblems()
        }
        function test_dialogs() {
            for (const status of ["defekt", "neuer"]) {
                storeGame("gefecht", { names: wide })
                Modules.storage(nordlot).status = status
                resumeStored()
                verify(stage.dialog.visible)
                fits("Dialog " + status)
                tap("action.bibliothek")
            }
            storeGame("gefecht", { names: wide, shots: [0, 0] })
            resumeStored()
            Modules.storage(nordlot).failSave = true
            while (find("battle", stage.game)) shoot(nextCell(targetSide(), targetSide() === 1))
            verify(stage.dialog.visible)
            fits("Dialog Endstand")
            noProblems()
        }
    }
}
