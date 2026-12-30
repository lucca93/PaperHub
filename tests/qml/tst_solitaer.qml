import QtQuick
import QtTest
import PaperHub 1.3
import PaperHub.Host 1.0
import "../../modules/ch.paperhub.solitaer/rules/game.mjs" as R

Item {
    width: 1620; height: 2160
    ShellCase {
        name: "Solitaer"
        readonly property string key: "ch.paperhub.solitaer"
        readonly property url folder: Qt.resolvedUrl("../../modules/ch.paperhub.solitaer/")
        games: [{id:key, title:"Solitär", subtitle:"Klondike mit Einzelzug", description:"", version:"1.2.0", players:"1",
            landscape:false, ok:true, problem:"", entry:folder+"Main.qml", preview:folder+"art/preview.svg"}]
        function look() {
            settle()
            for (const item of texts(stage.game)) {
                verify(!item.truncated && item.contentWidth <= item.width + 1, item.text)
                const pos = item.mapToItem(stage, 0, 0)
                verify(pos.x >= 0 && pos.y >= 0 && pos.x + item.width <= stage.width + 1 && pos.y + item.height <= stage.height + 1, item.text)
                verify(item.fontInfo.pixelSize >= 28)
            }
            eachVisible(stage.game, item => {
                if (item.containsPress !== undefined) verify(item.width >= 96 && item.height >= 96)
            })
        }
        function begin() { tap("card.new", card(key)); look(); tap("deal"); look() }
        function saved() { return Modules.storage(key) }
        function resume() { boot(); tap("card.resume", card(key)); settle() }
        function test_englishTextAndLayout() {
            Prefs.language = "en"
            tap("card.new", card(key)); look()
            verify(says("New game"))
            tap("settings"); look()
            verify(says("Compass rose"))
            tap("header.back")
            tap("rules"); look()
            verify(says("Tap to turn over a card"))
            tap("header.back"); tap("deal"); look()
            verify(says("0 of 52 placed"))
            saved().failSave = true
            tap("rack.0"); look()
            verify(says("The game could not be saved"))
            verify(!says("Der Spielstand"))
            saved().failSave = false
            tap("resign"); tap("action.end"); look()
            verify(says("Play again"))
        }
        function test_design() {
            tap("card.new", card(key)); tap("settings"); look()
            tap("deck.1"); tap("scene.2"); look()
            tap("header.back"); tap("deal"); look()
            compare(stage.game.deck,1); compare(stage.game.scene,2)
            tap("lane.0"); tap("settings"); tap("scene.1"); tap("deck.2")
            tap("header.pause"); tap("pause.continue"); tap("header.back")
            compare(stage.game.selected,0)
            resume()
            compare(stage.game.deck,2); compare(stage.game.scene,1)
            saved().storeSettings({schema:2,deck:7})
            tap("settings"); tap("deck.0"); compare(saved().settings().schema,2)
        }
        function test_play() {
            begin()
            const first = saved().payload
            tap("rack.0"); compare(stage.game.match.moves,1)
            tap("rack.1"); compare(stage.game.selected,7)
            tap("rules"); look(); tap("header.pause"); tap("pause.continue"); tap("header.back")
            compare(stage.game.selected,7)
            tap("header.pause"); tap("pause.leave"); resume()
            compare(stage.game.match.moves,1)
            tap("undo"); compare(saved().payload,first)
            tap("rack.0"); tap("header.pause"); tap("pause.restart"); tap("action.ja"); settle()
            compare(saved().payload,first)
            tap("resign"); tap("action.keep"); compare(stage.game.page,"play")
            tap("resign"); tap("action.end"); look(); compare(saved().exists,false)
            tap("deal"); compare(stage.game.page,"play")
            const colors = stage.game.gameColors
            for (const ink of [colors.ink, colors.second, colors.danger]) verify(Theme.contrast(ink, colors.paper) >= 4.5)
        }
        function test_errors_data() { return [{tag:"defekt",status:"defekt",schema:1},{tag:"neuer",status:"neuer",schema:1},
            {tag:"schema",status:"ok",schema:2},{tag:"inhalt",status:"ok",schema:1}] }
        function test_errors(data) {
            saved().save("?", "Partie", data.schema); saved().status = data.status
            resume(); tap("action.library"); compare(saved().payload,"?")
            resume(); tap("action.new"); settle(); compare(stage.game.page,"play"); verify(R.valid(stage.game.match))
        }
        function test_recovery() {
            begin(); saved().status = "sicherung"; resume(); verify(says("Der letzte Stand war beschädigt"))
            saved().failSave = true; tap("rack.0"); verify(stage.unsaved)
            // "Pause" always opens the pause menu, the confirmation question only comes when leaving
            tap("header.pause"); verify(part("pauseMenu").visible); verify(!part("dialog").visible)
            tap("pause.leave"); verify(says("Der letzte Stand liess sich nicht sichern"))
            tap("action.nein"); tap("pause.continue"); verify(stage.unsaved); compare(stage.game.page,"play")
            saved().failSave = false; tap("header.pause"); tap("pause.continue")
            verify(!stage.unsaved); compare(JSON.parse(saved().payload).current.moves,1)
        }
        // The own confirmation question on "Back to library". The dummy can only fail when saving,
        // not when deleting, so the test sets the error in the main menu itself.
        function test_leaveUnsaved() {
            tap("card.new", card(key)); settle()
            stage.game.saveFailed = true; verify(says("Der Spielstand konnte nicht gesichert werden"))
            tap("header.library"); verify(says("Der letzte Stand liess sich nicht sichern"))
            compare(see("action.leave").kind,"danger")
            tap("action.back"); compare(stage.game.page,"menu")
            tap("header.library"); tap("action.leave"); settle()
            verify(!stage.game); verify(!part("dialog").visible)
        }
        function test_menu() {
            begin(); tap("rack.0"); const stored = saved().payload
            tap("header.pause"); tap("pause.leave"); settle()
            // "New game" in the library leads to the main menu, the open game stays selectable
            tap("card.new", card(key)); tap("action.neu"); look()
            const carry = see("continue", stage.game), fresh = see("deal", stage.game)
            compare(carry.kind,"primary"); compare(carry.height,150); compare(carry.text,"Fortsetzen")
            compare(fresh.kind,"secondary"); compare(fresh.height,Theme.touch); compare(fresh.text,"Neue Partie")
            verify(carry.mapToItem(stage,0,0).y < fresh.mapToItem(stage,0,0).y)
            const last = see("settings", stage.game)
            verify(last.mapToItem(stage,0,last.height).y <= stage.height - Theme.margin)
            tap("rules"); look(); tap("header.back"); tap("settings"); tap("header.back")
            compare(saved().payload,stored)
            tap("continue"); look(); compare(stage.game.page,"play"); compare(stage.game.match.moves,1)
            compare(saved().payload,stored)
            tap("undo"); compare(stage.game.match.moves,0)
            // "New game" in the main menu replaces the save
            tap("rack.0"); tap("header.pause"); tap("pause.leave"); settle()
            saved().status = "sicherung"
            tap("card.new", card(key)); tap("action.neu"); look(); verify(says("Der letzte Stand war beschädigt"))
            tap("deal"); compare(stage.game.page,"play"); compare(stage.game.match.moves,0)
            compare(JSON.parse(saved().payload).current.moves,0); compare(stage.game.pending,null)
        }
        function test_menuWithoutMatch() {
            tap("card.new", card(key)); look()
            verify(!find("continue", stage.game))
            const main = see("deal", stage.game)
            compare(main.kind,"primary"); compare(main.height,150)
        }
        // closing page and back to the main menu, there is nothing to continue there
        function test_resultToMenu() {
            begin(); tap("resign"); tap("action.end"); look()
            verify(!find("header.pause", stage.game)); verify(see("header.library", stage.game))
            compare(see("deal", stage.game).text,"Nochmals spielen")
            tap("menu"); look(); compare(stage.game.page,"menu"); verify(!find("continue", stage.game))
            compare(see("deal", stage.game).kind,"primary")
        }
        function test_completeDealByTap() {
            saved().save(JSON.stringify({current:R.fresh(17),previous:null}),"Partie",1)
            resume()
            // A dot draws from the stock. A pair names source and target (7–a are foundation targets).
            const route = ("67 37 30 52 35 54 59 . . . 70 . 72 . 70 60 26 42 63 . . 75 . . 70 30 23 . . 73 " +
                ". . . 77 . 73 43 49 14 43 . 75 . 71 . . . 71 . 7a 7a . 77 . . 78 08 09 . . . 7a 0a 07 2a 0a " +
                "50 59 05 70 . 78 58 38 59 39 3a 58 . 71 41 . 70 60 67 57 60 67 . 7a 1a 0a . 77 17 . 78 58 " +
                ". 79 39 38 59 39 09 3a 39 58 18 08 57 17 07 18 5a 3a 59").split(" ")
            for (let i = 0; i < route.length; i++) {
                const step = route[i]
                if (step === ".") tap("rack.0")
                else {
                    const from = parseInt(step[0],16), to = parseInt(step[1],16)
                    tap(from === R.COLUMNS ? "rack.1" : "lane." + from)
                    tap(to < R.COLUMNS ? "lane." + to : "rack." + (to - R.COLUMNS + 3))
                }
                compare(stage.game.match.moves, i + 1)
            }
            verify(says("Alle Familien komplett"))
        }
        function test_win() {
            const s = R.fresh(1)
            s.columns = [[],[],[],[],[],[],[51]]; s.hidden.fill(0)
            s.home = [13,13,13,12]; s.stock = []; s.waste = []
            saved().save(JSON.stringify({current:s,previous:null}),"Partie",1)
            resume(); tap("lane.6"); tap("rack.6"); look()
            verify(says("Alle Familien komplett")); compare(saved().exists,false)
        }
    }
}
