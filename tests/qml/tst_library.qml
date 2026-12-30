import QtQuick
import QtTest
import PaperHub 1.0
import PaperHub.Host 1.0

// game library, faulty modules and pause menu
Item {
    width: 1620; height: 2160

    ShellCase {
        name: "Bibliothek"
        warningPattern: /^(?!.*invalid nullptr parameter)/
        games: [
            Modules.module(nordlot),
            { id: "test.defekt", title: "test.defekt", ok: false, problem: "Eine Datei des Moduls ist beschädigt." },
            faulty("test.syntax", "SYNTAX"),
            faulty("test.wirft", "WIRFT"),
            faulty("test.fremd", "FREMD"),
            faulty("test.signal", "SIGNAL"),
            faulty("test.verdeckt", "VERDECKT")
        ]
        readonly property string started: "Das Spiel konnte nicht gestartet werden. Andere Spiele sind davon nicht betroffen."

        function faulty(id, title) {
            return {
                id: id, title: title, subtitle: "Testmodul", description: "", version: "1.0.0", players: "2", landscape: false,
                ok: true, problem: "", entry: Qt.resolvedUrl("data/" + id + "/Main.qml"), preview: example + "preview.svg"
            }
        }
        function turnTo(id) {
            while (!findCard(id)) tap("hub.next")
            return card(id)
        }

        function test_cardWithoutSave() {
            const box = card(nordlot)
            verify(says("NORDLOT", box))
            verify(says("Schiffe versenken, 2 Personen", box))
            compare(textOf("card.note", box), Modules.module(nordlot).description)
            let picture = null
            eachVisible(box, item => { if (String(item.source || "").includes("preview.svg")) picture = item })
            verify(picture)
            compare(picture.status, Image.Ready)
            verify(see("card.new", box))
            compare(find("card.resume", box), null)
            compare(says("Fortsetzen"), false)
        }
        // Every game gets the same card and the same banner, regardless of position, image format, save and number.
        function test_sameBannerForEveryGame() {
            const formats = {
                "test.schach": "../../modules/ch.paperhub.schach/art/preview.svg", "test.landmarken": "../../modules/ch.paperhub.landmarken/art/preview.png",
                "test.hoch": "data/banner-hoch.svg", "test.breit": "data/banner-breit.svg"
            }
            const all = [Modules.module(nordlot)].concat(Object.keys(formats).map(id => Object.assign(faulty(id, id), { preview: Qt.resolvedUrl(formats[id]) })))
            for (const list of [all, all.slice().reverse(), [all[0]], [all[3]]]) {
                Modules.list = list
                Modules.storage(list[0].id).save("{}", "Zug 3", 1)
                boot()
                for (const game of list) {
                    const box = card(game.id), banner = see("card.banner", box)
                    compare(banner.status, Image.Ready, game.id)
                    compare([box.width, box.height, banner.x, banner.y, banner.width, banner.height].join(), "1500,190,4,4,260,182", game.id)
                    verify(banner.clip && banner.fillMode === Image.PreserveAspectCrop)
                }
            }
        }
        function test_brightness() {
            compare(textOf("light.value"), "40 %")
            tap("light.more")
            compare(Power.brightness, 5)
            compare(textOf("light.value"), "50 %")
            for (let i = 0; i < 5; i++) tap("light.less")
            compare(textOf("light.value"), "Aus")
            compare(see("light.less").enabled, false)
            for (let i = 0; i < 10; i++) tap("light.more")
            compare(textOf("light.value"), "100 %")
            compare(see("light.more").enabled, false)
            Power.dimmable = false          // without a front light no buttons without effect
            compare(find("hub.light"), null)
        }
        function library(count) {
            const list = []
            for (let i = 1; i <= count; i++) list.push(Object.assign(faulty("test.n" + String(i).padStart(2, "0"), "Spiel " + String(i).padStart(2, "0")), { entry: example + "Main.qml" }))
            return list
        }
        // titles of the visible cards from top to bottom
        function shownTitles() {
            settle()            // the cards are only arranged afterwards
            const list = []
            eachVisible(part("hub"), item => { if (/^card\.\d+$/.test(item.objectName)) list.push([item.y, item.game.title]) })
            return list.sort((a, b) => a[0] - b[0]).map(entry => entry[1])
        }
        function test_sizes_data() { return [0, 1, 7, 8, 15, 30].map(count => ({ tag: count + " Spiele", count: count })) }
        function test_sizes(data) {
            Modules.list = library(data.count)
            boot()
            const seen = []
            for (let page = 0; ; page++) {
                settle()
                const titles = shownTitles()
                verify(data.count === 0 ? titles.length === 0 : titles.length > 0 && titles.length <= 7, "Seite " + page)
                seen.push(...titles)
                const next = find("hub.next")
                if (!next || !next.enabled) break
                tap("hub.next")
            }
            compare(seen.length, data.count)
            compare(seen, Modules.list.map(game => game.title))
            compare(!!find("hub.next"), data.count > 7)
        }
        function test_sortedByTitle() {
            Modules.list = [faulty("test.a", "Zebra"), faulty("test.b", "apfel"), faulty("test.c", "Mühle"), { id: "test.d", title: "Nuss", ok: false, problem: "Defekt." }]
            boot()
            compare(shownTitles(), ["apfel", "Mühle", "Nuss", "Zebra"])
        }
        function test_brokenFavoriteStaysInPlace() {
            Modules.list = [faulty("test.a", "apfel"), { id: "test.z", title: "Zebra", ok: false, problem: "Defekt." }]
            Prefs.favorites = ["test.z"]
            boot()
            compare(shownTitles(), ["apfel", "Zebra"])      // without a star not moved to the front either
        }
        function test_favorites() {
            Modules.list = library(15)
            boot()
            tap("hub.next"); tap("hub.next")
            const id = "test.n15"
            tap("card.favorite", card(id))
            compare(Prefs.favorites, [id])
            tap("hub.previous"); tap("hub.previous")
            compare(shownTitles()[0], "Spiel 15")                   // reachable from page 1
            verify(see("card.favorite", card(id)).active)
            boot()                                                  // restart
            compare(shownTitles()[0], "Spiel 15")
            tap("card.favorite", card(id))
            compare(Prefs.favorites, [])
            compare(shownTitles()[0], "Spiel 01")
        }
        function test_recentlyUsed() {
            Prefs.sort = "zuletzt"
            Modules.list = library(9)
            boot()
            tap("hub.next")
            tap("card.new", card("test.n09"))
            settle()
            compare(Array.from(Prefs.recent), ["test.n09"])
            stage.leaveGame()
            settle()
            verify(find("card.7"))                                   // the same page as before
            tap("hub.previous")
            compare(shownTitles()[0], "Spiel 09")
        }
        function test_failedStartIsNotRecent() {
            tap("card.new", turnTo("test.wirft"))
            compare(Array.from(Prefs.recent), [])
        }
        function test_pageStaysValid() {
            Modules.list = library(15)
            boot()
            tap("hub.next"); tap("hub.next")
            Modules.list = library(8)
            verify(find("card.7"))                                  // never an empty page
            compare(see("hub.next").enabled, false)
            Modules.list = library(1)
            verify(find("card.0"))
            compare(find("hub.next"), null)
        }
        function test_savedStandsOut() {
            const box = card(nordlot)
            compare(find("card.marker", box), null)
            const plain = see("card.note", box).color
            storeGame("gefecht", { shots: [0] })
            boot()
            verify(see("card.marker", card(nordlot)))               // a symbol in greyscale too
            verify(see("card.note", card(nordlot)).color !== plain)
        }
        // Next to two buttons there is little room: category and saved state stay fully readable.
        function test_savedCardKeepsSummary() {
            const summary = "Kapitel 1: Das erste Feld, Runde 1 von 8, Person 1 am Zug"
            Modules.list = [Object.assign(faulty("test.n01", "LANDMARKEN"), { entry: example + "Main.qml", subtitle: "Eine Welt aus kleinen Karten", players: "1–4" })]
            Modules.storage("test.n01").save("{}", summary, 1)
            boot()
            const box = card("test.n01")
            compare(see("card.facts", box).truncated, false)
            compare(see("card.note", box).text, summary)
            compare(see("card.note", box).truncated, false)
        }
        function test_fullProblemText() {
            const problem = "Das Spiel benötigt PaperHub-Schnittstelle 2.0. Vorhanden ist 1.3. Installiere zuerst eine neuere Plattform und starte PaperHub danach neu."
            Modules.list = [{ id: "test.lang", title: "Sehr altes Spiel", ok: false, problem: problem }]
            boot()
            tap("card.details", card("test.lang"))
            verify(stage.dialog.visible)
            verify(says(problem))
            tap("action.ok")
            compare(stage.dialog.visible, false)
            compare(stage.game, null)
        }
        function test_settings() {
            tap("hub.settings")
            verify(see("hub.options"))
            compare(find("card.0"), null)
            compare(textOf("settings.version"), "PaperHub " + Host.version + ", Spielschnittstelle " + Host.api)
            compare(textOf("settings.firmware"), "Firmware 3.30.0.121, Qt 6.10.3")
            compare(textOf("settings.key"), "Ein-/Aus-Taste: erkannt")
            verify(textOf("settings.gesture").endsWith("ausgeschaltet."))
            Host.gestureReady = true
            verify(textOf("settings.gesture").endsWith("eingeschaltet."))
            compare(Prefs.sleepMinutes, 10)
            compare(see("sleep.10").kind, "primary")
            tap("sleep.30")
            compare(Prefs.sleepMinutes, 30)
            compare(see("sleep.30").kind, "primary")
            compare(see("sleep.10").kind, "secondary")
            tap("sort.name")
            compare(Prefs.sort, "name")
            tap("light.more")
            compare(Power.brightness, 5)
            compare(find("settings.failed"), null)
            Prefs.saveFailed = true
            verify(see("settings.failed"))
            tap("header.back")
            compare(find("hub.options"), null)
            verify(see("card.0"))
        }
        function test_refreshIntervals_data() {
            return [
                { tag: "jedes Mal", interval: 1, expected: 6 },
                { tag: "jede zweite", interval: 2, expected: 3 },
                { tag: "jede dritte", interval: 3, expected: 2 },
                { tag: "nur wichtige", interval: 0, expected: 0 }
            ]
        }
        function test_refreshIntervals(data) {
            tap("hub.settings")
            tap("refresh." + data.interval)
            compare(Prefs.refreshEvery, data.interval)
            compare(see("refresh." + data.interval).kind, "primary")
            settle()
            Display.calls = []
            for (let i = 1; i <= 6; i++) {
                Input.holds = []
                stage.cleaner.clean("page")
                if (!data.interval || i % data.interval)
                    compare(Input.holds, [500])
                settle()
            }
            compare(Display.calls, Array(data.expected).fill("BlinkNow"))
        }
        function test_importantRefreshes() {
            tap("hub.settings")
            tap("refresh.0")
            Display.calls = []
            tap("header.back")
            compare(Display.calls, [])
            tap("card.new", card(nordlot))
            settle()
            stage.openPause()
            settle()
            stage.resume()
            settle()
            stage.leaveGame()
            settle()
            Power.asleep = true
            settle()
            Power.asleep = false
            settle()
            compare(Display.calls, Array(4).fill("BlinkNow"))
        }
        function test_languageAppliesToHubGameAndPause() {
            tap("hub.settings")
            compare(textOf("settings.language"), "Sprache")
            tap("language.en")
            compare(Prefs.language, "en")
            compare(textOf("settings.language"), "Language")
            tap("header.back")
            verify(textOf("card.facts", card(nordlot)).includes("Battleship"))
            tap("card.new", card(nordlot))
            verify(says("Game rules"))
            stage.openPause()
            verify(says("Back to library"))
            stage.leaveGame()
            tap("hub.settings")
            tap("language.de")
            compare(textOf("settings.language"), "Sprache")
            tap("header.back")
            verify(textOf("card.facts", card(nordlot)).includes("Schiffe versenken"))
        }
        function test_gamesUseHubLanguage_data() {
            return [
                { tag: "landmarken" }, { tag: "nordlot", landscape: true, marker: "Game rules" },
                { tag: "oedland", marker: "WASTELAND" }, { tag: "panzerschlacht", landscape: true },
                { tag: "schach", marker: "SUMMIT CHESS" }, { tag: "solitaer", marker: "Solitaire" },
                { tag: "sudoku", marker: "Sudoku" },
                { tag: "wattwache", marker: "Tidal Watch" }, { tag: "wendestein" }
            ]
        }
        function test_gamesUseHubLanguage(data) {
            const id = "ch.paperhub." + data.tag
            const base = Qt.resolvedUrl("../../modules/" + id + "/")
            const request = new XMLHttpRequest()
            request.open("GET", base + "manifest.json", false)
            request.send()
            const manifest = JSON.parse(request.responseText)
            const entry = base + manifest.entry
            Modules.list = [Object.assign(manifest, {
                entry, preview: base + manifest.preview, landscape: manifest.orientation === "landscape", ok: true
            })]
            Prefs.language = "en"
            settle()
            for (const field of ["card.title", "card.facts", "card.note"]) {
                const label = see(field, card(id))
                verify(!label.truncated && label.contentWidth <= label.width, label.text)
            }
            verify(!textOf("card.facts", card(id)).startsWith(manifest.subtitle))
            verify(textOf("card.note", card(id)) !== manifest.description)
            stage.launch(id, false)
            verify(stage.game, entry)
            verify(says(data.marker || "Back to library", stage.game))
        }
        function test_brightnessBars() {
            const bars = see("light.bars")
            for (let level = 1; level <= Power.brightnessSteps; level++) {
                mouseClick(bars, (level - 0.5) * bars.width / Power.brightnessSteps, bars.height / 2)
                compare(Power.brightness, level)
                compare(textOf("light.value"), level * 10 + " %")
            }
            compare(find("light.failed"), null)
            Power.lightFailed = true
            compare(textOf("light.failed"), "Nicht geändert")
        }
        // The block works as on the tablet: a second tap shortly afterwards reaches nothing.
        function test_doubleTap() {
            Input.locking = true
            Modules.list = library(22)
            boot()
            wait(600)
            const next = see("hub.next")
            mouseClick(next)
            wait(300)       // longer than the cleaning's block in the test, shorter than that of the library
            mouseClick(next)
            verify(says("2 / 4"))
            wait(600)
            mouseClick(see("hub.next"))
            verify(says("3 / 4"))
        }
        function test_doubleTapFavorite() {
            Input.locking = true
            Modules.list = library(3)
            boot()
            wait(600)
            const star = see("card.favorite", card("test.n03"))
            const at = stage.mapFromItem(star, star.width / 2, star.height / 2)
            mouseClick(stage, at.x, at.y)
            mouseClick(stage, at.x, at.y)
            compare(Array.from(Prefs.favorites), ["test.n03"])     // not the card that moved up as well
        }
        function test_doubleTapDialog() {
            Input.locking = true
            storeGame("gefecht", { shots: [0] })
            boot()
            wait(600)
            const button = see("card.new", card(nordlot))
            mouseClick(button); mouseClick(button)
            compare(stage.game, null)                               // the confirmation question is open, not answered
            verify(stage.dialog.visible)
        }
        // A finger that is already resting when falling asleep triggers nothing on release.
        function test_pressWhileFallingAsleep_data() {
            return [{ tag: "Bibliothek", name: "hub.exit" }, { tag: "Seite blättern", name: "hub.next" }, { tag: "Rückfrage", name: "action.neu" }]
        }
        function test_pressWhileFallingAsleep(data) {
            storeGame("gefecht", { shots: [0] })
            Modules.list = games.concat(library(8))
            boot()
            if (data.tag === "Rückfrage") tap("card.new", turnTo(nordlot))
            settle()
            const target = see(data.name, topmost())
            mousePress(target)
            Power.asleep = true
            settle()
            mouseRelease(target)
            Power.asleep = false
            settle()
            compare(Host.exits, 0)
            compare(stage.game, null)
            compare(stage.dialog.visible, data.tag === "Rückfrage")
            compare(part("hub").page, 0)
            tap(data.name)                                          // usable again afterwards
        }
        function test_rowShowsDescriptionUntilSaved() {
            const text = "Zwei kurze Zeilen passen hier gut hinein, auch mit Unterlängen."
            const solo = Object.assign(faulty("test.zeile", "ZEILE"), { players: "1", description: text })
            Modules.list = [Modules.module(nordlot), solo]
            boot()
            verify(says("Testmodul, 1 Person", card("test.zeile")))
            verify(says(text, card("test.zeile")))
            Modules.storage("test.zeile").save("{}", "Zug 3", 1)
            boot()
            verify(says("Zug 3", card("test.zeile")))
            verify(!says(text, card("test.zeile")))
        }
        function test_nothingStartsWhileAsleep() {
            storeGame("gefecht", { shots: [0] })
            boot()
            Power.asleep = true
            stage.launch(nordlot, true)
            compare(stage.game, null)
            Power.asleep = false
            settle()
            verify(part("hub").visible)
            tap("card.resume", card(nordlot))
            page("battle")
        }
        function test_newGameStartsAtOnceWithoutSave() {
            tap("card.new", card(nordlot))
            page("setup")
            compare(Modules.active, nordlot)
            compare(stage.dialog.visible, false)
            compare(part("hub").visible, false)
            tap("setup.leave")
            settle()
            compare(stage.game, null)
            compare(Modules.active, "")
            verify(part("hub").visible)
            compare(find("card.resume"), null)      // setting up alone leaves no save behind
        }
        function test_newGameAsksWhenSaved() {
            storeGame("gefecht", { shots: [0, 9] })
            const storage = Modules.storage(nordlot), payload = storage.payload
            boot()
            verify(see("card.resume", card(nordlot)))
            verify(says("2 Schüsse, Anna am Zug", card(nordlot)))

            tap("card.new", card(nordlot))
            verify(stage.dialog.visible)
            compare(stage.game, null)
            verify(says("Gespeicherte Partie ersetzen?"))
            verify(says("2 Schüsse, Anna am Zug"))
            tap("action.nein")
            compare(stage.dialog.visible, false)
            compare(stage.game, null)
            compare(storage.payload, payload)

            tap("card.new", card(nordlot))
            tap("action.weiter")
            page("battle")
            compare(stage.game.view.log.length, 2)
            stage.leaveGame()

            tap("card.new", card(nordlot))
            tap("action.neu")
            page("setup")
            compare(storage.payload, payload)       // it is only replaced when the new game begins
            tap("setup.begin")
            page("handover")
            verify(storage.payload !== payload)
        }
        function test_unavailableModule() {
            const box = card("test.defekt")
            verify(says("Nicht verfügbar", box))
            verify(says("Eine Datei des Moduls ist beschädigt.", box))
            compare(find("card.new", box), null)
            compare(find("card.resume", box), null)
            mouseClick(box)
            compare(stage.game, null)
            compare(stage.dialog.visible, false)
            // the other game stays playable
            openSetup()
        }
        function test_paging() {
            verify(find("card.6"))                  // seven games fit on one page
            compare(find("hub.next"), null)
            Modules.list = games.concat(faulty("test.acht", "ACHT"), faulty("test.neun", "NEUN"))
            boot()
            compare(textOf("hub.count"), "Spiele 1–7 von 9")
            verify(says("1 / 2"))
            compare(find("card.7"), null)
            compare(see("hub.previous").enabled, false)
            tap("hub.next")
            compare(see("hub.next").enabled, false)
            verify(says("WIRFT", card("test.wirft")))       // sorted by title it comes last
            compare(find("card.6"), null)
            tap("hub.previous")
            verify(find("card.0"))
            compare(find("card.7"), null)
        }
        function test_faultyModule_data() {
            return [
                { tag: "Syntaxfehler", id: "test.syntax", title: "SYNTAX", message: started, warning: /test\.syntax/ },
                { tag: "Ausnahme in start()", id: "test.wirft", title: "WIRFT", message: "Das Spiel hat beim Start einen Fehler gemeldet." },
                { tag: "kein Spielmodul", id: "test.fremd", title: "FREMD", message: started },
                { tag: "Signale fehlen", id: "test.signal", title: "SIGNAL", message: "Das Spiel hat beim Start einen Fehler gemeldet." }
            ]
        }
        function test_faultyModule(data) {
            if (data.warning) ignoreWarning(data.warning)
            tap("card.new", turnTo(data.id))
            settle()
            verify(stage.dialog.visible)
            verify(says(data.title))
            verify(says(data.message))
            compare(stage.game, null)
            compare(Modules.active, "")
            if (data.tag === "Ausnahme in start()") verify(/^start=Ausnahme in test\.wirft, Main\.qml:\d+$/.test(Host.notes[0]), Host.notes[0])
            tap("action.ok")
            compare(stage.dialog.visible, false)
            verify(part("hub").visible)
            // The library keeps working: the same error again, then a real game
            if (data.warning) ignoreWarning(data.warning)
            tap("card.new", turnTo(data.id))
            tap("action.ok")
            openSetup()
            chooseGame({ variant: "kompakt" })
            compare(stage.game.view.phase, "uebergabe")
        }
        // If conceal() throws, the pause must still cover the game. The text of the exception stays secret.
        function test_failingConceal_data() { return [{ tag: "Pause" }, { tag: "Ruhe" }] }
        function test_failingConceal(data) {
            tap("card.new", turnTo("test.verdeckt"))
            settle()
            if (data.tag === "Pause") press(see("menu", stage.game))
            else Power.asleep = true
            compare(topmost().objectName, data.tag === "Pause" ? "pauseMenu" : "sleep")
            compare(stage.cleaner.level, "secret")
            compare(Host.notes.map(note => note.replace(/:\d+$/, "")), ["conceal=Ausnahme in test.verdeckt, Main.qml"])
            settle()
            Power.asleep = false
            settle()
            // resume and restart: the game throws again, the shell still finishes its work
            tap("pause.continue")
            compare(stage.paused, false)
            verify(stage.cleaner.running)
            settle()
            press(see("menu", stage.game))
            settle()
            tap("pause.restart")
            tap("action.ja")
            compare(stage.paused, false)
            verify(stage.cleaner.running)
            settle()
            compare(Host.notes.map(note => note.replace(/:\d+$/, "")), ["conceal", "reveal", "conceal", "restart"].map(action => action + "=Ausnahme in test.verdeckt, Main.qml"))
            press(see("menu", stage.game))
            settle()
            tap("pause.leave")
            settle()
            compare(stage.game, null)
            verify(part("hub").visible)
        }
        function test_emptyLibrary() {
            Modules.list = []
            boot()
            verify(says("Noch kein Spiel installiert"))
            verify(textOf("hub.command").endsWith("/ph modul-installieren DATEI"))
            Prefs.language = "en"
            verify(says("No games installed yet"))
            verify(textOf("hub.command").endsWith("/ph modul-installieren FILE"))
            tap("hub.exit")
            compare(Host.exits, 1)
        }
        function test_crashNoticeWithoutSave_data() {
            return [
                { tag: "noch kein Spielstand", id: nordlot, text: "Es war noch keine Partie gespeichert." },
                { tag: "Modul nicht mehr brauchbar", id: "test.defekt", text: "Eine Datei des Moduls ist beschädigt." }
            ]
        }
        function test_crashNoticeWithoutSave(data) {
            Modules.crash = Modules.module(data.id)
            boot()
            verify(says("wurde unerwartet beendet"))
            verify(says(data.text))
            verify(!says("Fortsetzen"))
            tap("action.ok")
            verify(part("hub").visible)
        }
        function test_crashNotice() {
            storeGame("gefecht", { shots: [0] })
            Modules.crash = Modules.module(nordlot)
            boot()
            verify(says("NORDLOT wurde unerwartet beendet"))
            verify(says("Eine gespeicherte Partie ist vorhanden."))
            verify(says("Die letzten Änderungen sind möglicherweise verloren gegangen."))
            verify(!says("ist gesichert"))                          // promise nothing that has not been checked
            tap("action.ok")
            tap("card.resume", card(nordlot))
            page("battle")
            compare(stage.game.view.log.length, 1)
            boot()
            compare(stage.dialog.visible, false)    // report only once
        }
        function test_selfTestStaysQuiet() {
            Host.selfTest = true
            Modules.crash = Modules.module(nordlot)
            boot()
            compare(stage.dialog.visible, false)
            compare(Modules.crash.id, nordlot)
        }
        // charge level in library, settings, pause and sleep screen
        function test_battery() {
            compare(textOf("battery.text", see("hub.battery")), "76 %")
            const fill = see("battery.fill", see("hub.battery")), full = fill.parent.width - 12
            compare(fill.width, Math.round(full * 0.76))
            Power.battery = 16
            compare(textOf("battery.text", see("hub.battery")), "16 %")
            Power.battery = 15
            compare(textOf("battery.text", see("hub.battery")), "15 %, niedrig")
            compare(fill.width, Math.round(full * 0.15))
            Power.battery = 9
            compare(textOf("battery.text", see("hub.battery")), "9 %, niedrig")
            compare(see("battery.text", see("hub.battery")).color, Theme.red)
            Power.charging = true           // on the cable a low level is no warning
            compare(textOf("battery.text", see("hub.battery")), "9 %, lädt")
            tap("hub.settings")
            compare(textOf("battery.text", see("settings.battery")), "Akku: 9 %, lädt")
            compare(find("settings.battery.unknown"), null)
            Power.battery = -1              // never an invented value
            compare(find("settings.battery"), null)
            see("settings.battery.unknown")
            tap("header.back")
            compare(find("hub.battery"), null)
            Power.battery = 76
            Power.charging = false
            storeGame("gefecht", {})
            resumeStored()
            tap("pause", stage.game)
            compare(textOf("battery.text", see("pause.battery")), "Akku 76 %")
            Power.asleep = true
            compare(textOf("battery.text", see("sleep.battery")), "Akku beim Einschlafen: 76 %")
        }
        function test_sleepInLibrary() {
            Power.asleep = true
            settle()
            compare(topmost().objectName, "sleep")
            verify(says("PaperHub ruht"))
            compare(textOf("sleep.hint"), "Drücke kurz auf die Ein-/Aus-Taste oder tippe mit dem Marker, um PaperHub zu öffnen.")
            compare(find("sleep.unsaved"), null)
            Power.asleep = false
            settle()
            compare(topmost().objectName, "hub")
            openSetup()
        }
        // If the button is not monitored, neither the library nor the sleep screen promises this way out.
        function test_withoutPowerKey() {
            compare(textOf("hub.escape"), "Ein-/Aus-Taste drei Sekunden halten: zurück zu reMarkable")
            Power.keyWorks = false
            compare(textOf("hub.escape"), "Die Ein-/Aus-Taste wird nicht erkannt.")
            verify(see("hub.exit").enabled)
            Power.asleep = true
            settle()
            compare(textOf("sleep.hint"), "Tippe mit dem Marker, um PaperHub zu öffnen.")
        }
        function test_exit() {
            tap("hub.exit")
            compare(Host.exits, 1)
        }
        // Not saved: the shell only lets the game be unloaded after a confirmation.
        function test_leaveUnsaved() {
            storeGame("gefecht", {})
            resumeStored()
            const storage = Modules.storage(nordlot), kept = storage.payload, game = stage.game
            storage.failSave = true
            shoot(nextCell(targetSide(), false))
            compare(game.saveFailed, true)
            const known = JSON.stringify(game.view)

            tap("pause", stage.game)
            tap("pause.leave")
            verify(stage.dialog.visible)
            verify(says("Der letzte Stand liess sich nicht sichern"))
            compare(see("action.nein").kind, "primary")     // the safe choice first
            compare(see("action.ja").kind, "danger")
            tap("action.nein")
            compare(stage.game, game)
            compare(stage.paused, true)
            verify(part("pauseMenu").visible)
            compare(JSON.stringify(stage.game.view), known)

            // even after sleeping and waking the confirmation question stays
            tap("pause.leave")
            Power.asleep = true
            settle()
            Power.asleep = false
            settle()
            compare(stage.game, game)
            tap("action.ja")
            settle()
            compare(stage.game, null)
            compare(Modules.active, "")
            verify(part("hub").visible)
            compare(storage.payload, kept)                  // the saved state remains
        }
        // If the game leaves by itself, the same applies. If it has already asked, the shell does not ask again.
        function test_gameLeavesUnsaved_data() {
            return [{ tag: "ohne eigene Frage" }, { tag: "nach eigener Frage", kind: "danger" }, { tag: "nach harmloser Wahl", kind: "primary" }]
        }
        function test_gameLeavesUnsaved(data) {
            openSetup()
            stage.game.saveFailed = true
            if (!data.kind) stage.game.exitRequested()
            else {
                stage.dialog.open({ title: "Frage des Spiels", actions: [{ id: "weg", label: "Verlassen", kind: data.kind }] }, () => stage.game.exitRequested())
                tap("action.weg")
            }
            settle()
            if (data.kind === "danger") {
                compare(stage.dialog.visible, false)
                compare(stage.game, null)
                return
            }
            verify(says("Der letzte Stand liess sich nicht sichern"))
            compare(stage.dialog.confirming, false)
            tap("action.nein")
            verify(stage.game)
            compare(stage.paused, false)
        }
        function test_pauseMenu() {
            storeGame("gefecht", { shots: [0, 9], names: ["Lea", "Tim"] })
            const storage = Modules.storage(nordlot), payload = storage.payload
            resumeStored()
            const known = JSON.stringify(stage.game.view)
            tap("pause", stage.game)
            settle()
            verify(part("pauseMenu").visible)
            verify(says("NORDLOT"))
            compare(textOf("pause.saved"), "Der Spielstand ist gesichert.")
            compare(find("pause.exit"), null)       // only the library leads to reMarkable
            verify(!says("reMarkable"))
            tap("pause.continue")
            settle()
            compare(part("pauseMenu").visible, false)
            compare(JSON.stringify(stage.game.view), known)

            tap("pause", stage.game)
            tap("pause.restart")
            verify(says("Partie neu starten?"))
            verify(says("Die laufende Partie und ihr Spielstand gehen verloren."))
            tap("action.nein")
            settle()
            compare(part("pauseMenu").visible, false)
            compare(JSON.stringify(stage.game.view), known)
            compare(storage.payload, payload)

            tap("pause", stage.game)
            tap("pause.leave")
            compare(stage.dialog.visible, false)    // saved: no additional tap
            settle()
            compare(stage.game, null)
            compare(storage.payload, payload)
            tap("card.resume", card(nordlot))
            page("battle")

            // "Restart": the same game with the same names, saved immediately
            tap("pause", stage.game)
            tap("pause.restart")
            tap("action.ja")
            page("handover")
            compare(textOf("handover.title"), "Tablet an Lea übergeben")
            compare(stage.game.view.names, ["Lea", "Tim"])
            compare(stage.game.view.log.length, 0)
            compare(storage.exists, true)
            verify(storage.payload !== payload)
            compare(storage.summary, "Aufstellung, Lea am Zug")
        }
    }
}
