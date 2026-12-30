import QtQuick
import QtTest
import PaperHub 1.4
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/vault.mjs" as Vault
import "../../modules/ch.paperhub.panzerschlacht/rules/campaign/profile.mjs" as Profiles
import "../../modules/ch.paperhub.wattwache/rules/game.mjs" as Tides

// «Zum Hauptmenü» in the pause menu, in every game: out of the running game into the game's own main menu
// and back with "Continue", without losing anything.
Item {
    width: 810; height: 1080

    ShellCase {
        id: suite
        name: "Hauptmenue"

        function entryOf(folder, landscape, preview) {
            const base = Qt.resolvedUrl("../../modules/ch.paperhub." + folder + "/")
            return { id: "ch.paperhub." + folder, title: folder, subtitle: "", description: "", version: "1.0.0", players: "1", landscape: landscape,
                     ok: true, problem: "", entry: base + "Main.qml", preview: base + "art/" + preview }
        }
        games: [Modules.module(nordlot), entryOf("schach", false, "preview.svg"), entryOf("landmarken", false, "preview.png"),
            entryOf("oedland", false, "preview.png"), entryOf("panzerschlacht", true, "preview.svg"), entryOf("wendestein", false, "preview.svg"),
            entryOf("solitaer", false, "preview.svg"), entryOf("sudoku", false, "preview.svg"), entryOf("wattwache", false, "watt.svg")]

        // As in ShellCase, but allows the message that Qt 6.10 itself prints when starting every compute thread.
        function init() {
            failOnWarning(/^(?!.*invalid nullptr parameter)/)
            Modules.reset()
            Modules.list = games
            Power.asleep = false
            Host.selfTest = false
            Host.exits = 0
            Host.notes = []
            Display.calls = []
            Input.reset()
            Prefs.reset()
            match = null
            boot()
        }
        // bug in Qt 6.10.3 when quitting with a compute thread, see tst_landmarken.qml
        function cleanupTestCase() { if (stage) stage.destroy(); wait(0); gc(); wait(300) }

        readonly property var game: stage ? stage.game : null
        // The library shows only some cards per page, so each test installs just its game.
        function only(folder) {
            Modules.list = [games.find(one => one.id === "ch.paperhub." + folder)]
            boot()
        }
        function open(folder) {
            only(folder)
            tap("card.new", card("ch.paperhub." + folder))
            settle()
            verify(game, "Spiel lädt nicht: " + JSON.stringify(Host.notes))
        }
        function pause() { game.pauseRequested(); settle(); verify(part("pauseMenu").visible) }
        function toMenu() {
            pause()
            tap("pause.menu")
            settle()
            verify(!part("pauseMenu").visible)
            compare(game.canOpenMainMenu, false)
            compare(Host.notes.length, 0)
        }
        // On the main menu the pause menu only appears after sleep, and then without the button.
        function noButtonOnMenu() {
            Power.asleep = true
            Power.asleep = false
            settle()
            verify(part("pauseMenu").visible)
            verify(!find("pause.menu", part("pauseMenu")))
            tap("pause.continue")
            settle()
        }

        function test_nordlot() {
            openSetup()
            chooseGame({})
            enterPlacement()
            toMenu()
            page("setup")
            noButtonOnMenu()
            tap("setup.begin")
            tap("action.nein")
            page("setup")
            tap("setup.resume")
            page("handover")
            toMenu()
            tap("setup.begin")
            tap("action.ja")
            page("handover")
        }
        function test_nordlotWhileNothingCanBeSaved() {
            openSetup()
            chooseGame({})
            enterPlacement()
            placeShip(0, match.fleets[0][0])
            Modules.storage(nordlot).failSave = true
            placeShip(1, match.fleets[0][1])
            toMenu()
            tap("setup.resume")
            enterPlacement()
            compare(placedShips().length, 2)
        }

        function test_chess() {
            open("schach")
            game.pace = 0
            tap("opponent.murmel")
            tap("side.0")
            tap("choice.begin")
            settle()
            for (const square of [12, 28]) { settle(); mouseClick(see("field." + square)) }     // e2 - e4
            tryVerify(() => game.view.yours, 20000, "keine Antwort")
            const played = game.match.serialize()
            toMenu()
            see("choice", game)
            tap("choice.begin")
            tap("action.nein")
            tap("choice.resume")
            settle()
            see("play", game)
            compare(game.match.serialize(), played)
        }
        function test_chessWhileTheComputerThinks() {
            open("schach")
            game.pace = 600000
            tap("opponent.murmel")
            tap("side.1")           // the computer moves first
            tap("choice.begin")
            settle()
            verify(game.thinking)
            toMenu()
            verify(!game.thinking)
            game.pace = 0
            tap("choice.resume")
            tryVerify(() => game.view.yours, 20000, "keine Antwort")
        }

        function test_landmarks() {
            open("landmarken")
            const people = [{ name: "Anna", coat: "hirsch", kind: "mensch", character: "vreni" }, { name: "Beat", coat: "eule", kind: "mensch", character: "wendel" }]
            game.begin({ setup: { scenario: "koenigreich", length: "kurz", events: true }, players: people, seed: 7 }, null)
            settle()
            const played = JSON.stringify(game.match)
            toMenu()
            see("tisch", game)
            noButtonOnMenu()
            tap("continue")
            settle()
            compare(game.page, "partie")
            compare(JSON.stringify(game.match), played)
            game.openSheet("regeln")
            toMenu()
            compare(game.sheet, "")
        }

        function test_wasteland() {
            open("oedland")
            game.pace = 0
            tap("titel.neu")
            tap("erstellen.los")
            settle()
            verify(game.life)
            const hero = JSON.stringify(game.life.hero)
            toMenu()
            compare(game.page, "titel")
            tap("titel.fortsetzen")
            settle()
            compare(game.page, game.place)
            compare(JSON.stringify(game.life.hero), hero)
        }

        function test_ironWallDuel() {
            open("panzerschlacht")
            tap("home.duel")
            tap("setup.begin")
            settle()
            see("battle", game)
            const before = JSON.stringify([game.view.turn, game.view.tanks])
            toMenu()
            see("home", game)
            noButtonOnMenu()
            tap("home.resume")
            settle()
            see("battle", game)
            compare(JSON.stringify([game.view.turn, game.view.tanks]), before)
        }
        function camp() { return find("campaign", game).item }
        // waits for a campaign page that has only been announced so far
        function arrived(name) {
            tryVerify(() => camp().coming === "", 20000, "Seite entsteht nicht")
            settle()
            see(name, game)
        }
        function test_ironWallCampaign() {
            const store = Modules.storage("ch.paperhub.panzerschlacht")
            const lena = Profiles.createProfile({ name: "Lena", tank: "keiler" }, 77), own = Profiles.vehicleOf(lena, lena.active)
            const brief = Object.assign(Profiles.summaryOf(lena), { difficulty: "Soldat", vehicles: 1, cup: "",
                look: { type: own.type, paint: own.paint, camo: own.camo, tint: own.tint, mounts: [] } })
            store.values = { campaign: Vault.vaultData(Vault.putSlot(Vault.readVault(null), 0, lena, brief)) }
            store.save(Vault.packSave(Object.assign(Vault.emptySave(), { last: "kampagne" })), "Kampagne", Vault.SAVE_SCHEMA)
            only("panzerschlacht")
            tap("card.resume", card("ch.paperhub.panzerschlacht"))
            settle()
            camp().pace = 0
            camp().go("besprechung", { mission: "erste-spur" })
            arrived("page.besprechung")
            tap("begin")
            tryVerify(() => camp().battle !== null, 20000, "kein Gefecht")
            arrived("page.gefecht")
            const fight = camp().battle.serialize()
            game.configure(true)        // the settings over the battle have a pause button too
            toMenu()
            see("home", game)
            verify(!game.configuring)
            tap("home.resume")
            settle()
            camp().pace = 0
            arrived("page.gefecht")
            compare(camp().battle.serialize(), fight)
        }

        function test_turningStones() {
            open("wendestein")
            tap("new")
            tap("begin")
            settle()
            tapCell("board", Number(Object.keys(game.match.targets)[0]))
            if (game.draft >= 0) tap("confirm")
            settle()
            const count = JSON.stringify(game.match.count)
            toMenu()
            compare(game.page, "home")
            noButtonOnMenu()
            tap("continue")
            settle()
            compare(game.page, "play")
            compare(JSON.stringify(game.match.count), count)
        }

        function test_solitaire() {
            open("solitaer")
            tap("deal")
            tap("rack.0")
            const played = JSON.stringify(game.match)
            toMenu()
            compare(game.page, "menu")
            noButtonOnMenu()
            tap("deal")
            tap("action.back")
            tap("continue")
            settle()
            compare(JSON.stringify(game.match), played)
            toMenu()
            tap("deal")
            tap("action.new")
            compare(game.match.moves, 0)
        }

        function test_sudoku() {
            open("sudoku")
            tap("menu.new")
            tap("setup.begin")
            settle()
            game.play({ type: "enter", index: game.clues.indexOf(0), digit: 5 }, "entered", { digit: 5 })
            const played = JSON.stringify(game.match)
            toMenu()
            compare(game.page, "menu")
            noButtonOnMenu()
            tap("menu.new")
            tap("setup.begin")
            tap("action.back")
            tap("header.back")
            tap("menu.resume")
            settle()
            compare(JSON.stringify(game.match), played)
            toMenu()
            tap("menu.new")
            tap("setup.begin")
            tap("action.new")
            compare(game.match.moves, 0)
        }

        function pressLabel(label) {
            settle()
            const item = texts(topmost()).find(t => plain(t.text) === label)
            verify(!!item, label)
            mouseClick(item)
        }
        function test_tidalWatch() {
            open("wattwache")
            pressLabel("Neue Partie")
            pressLabel("Partie beginnen")
            // a field on which the first tap does not already win
            let seed = 1
            while (Tides.apply(Tides.fresh(0, "Person 1", seed), 0, false).outcome) seed++
            game.match = Tides.fresh(0, "Person 1", seed)
            tap("tile.0")
            compare(game.match.moves, 1)
            const played = JSON.stringify(game.match)
            toMenu()
            compare(game.page, "menu")
            noButtonOnMenu()
            pressLabel("Neue Partie")
            pressLabel("Partie beginnen")
            tap("action.back")
            tap("header.back")
            tap("menu.resume")
            settle()
            compare(JSON.stringify(game.match), played)
        }
    }
}
