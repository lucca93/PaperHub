import QtQuick
import QtTest
import PaperHub.Host 1.0
import "../../ui"

// Shell, modules and C++ services together. Runs on the PC and, with the same files, offscreen
// on the tablet. The data directory contains NORDLOT and a defective module.
Item {
    id: root
    width: 1620; height: 2160

    Component {
        id: shell
        ShellStage { area: Qt.size(root.width, root.height); anchors.centerIn: parent; Component.onCompleted: cleaner.pace = 0 }
    }

    TestCase {
        name: "Zusammenspiel"
        when: windowShown
        property var stage

        function init() {
            failOnWarning(/TypeError|ReferenceError|overridden/)
            stage = createTemporaryObject(shell, root)
            verify(stage)
            // The previous case ended in the middle of a game. The shell rightly reports that.
            if (item("dialog").visible) tap("action.ok")
        }
        function item(name, parent) {
            const found = findChild(parent || stage, name)
            verify(found, "nicht gefunden: " + name)
            return found
        }
        function tap(name, parent) {
            const target = item(name, parent)
            verify(target.visible && target.enabled, "nicht bedienbar: " + name)
            wait(30)    // let the layout complete after a page change
            mouseClick(target)
        }
        function settle() { tryCompare(stage.cleaner, "running", false) }
        function card(id) {     // the library sorts by title
            for (let at = 0; at < Modules.list.length; at++) {
                const found = findChild(stage, "card." + at)
                if (found && found.game.id === id) return found
            }
            verify(false, "keine Karte für " + id)
        }
        function screen(name) { tryVerify(() => findChild(stage, name) !== null, 3000, "Seite " + name); settle(); return item(name) }

        function test_1_library() {
            compare(Modules.list.length, 2)
            compare(Modules.module("ch.paperhub.nordlot").ok, true)
            const broken = Modules.module("test.defekt")
            compare(broken.ok, false)
            verify(broken.problem !== "")
        }
        function test_3_nordlotSurvivesRestart() {
            const id = "ch.paperhub.nordlot"
            tap("card.new", card(id)); settle()
            tap("setup.begin", screen("setup"))
            for (let player = 0; player < 2; ++player) {
                tap("handover.accept", screen("handover"))
                const page = screen("placement")
                compare(item("placement.confirm", page).enabled, false)
                tap("placement.random", page)
                tap("placement.confirm", page)
                tap("cleaning.finish", screen("cleaning"))
            }
            tap("ready.begin", screen("ready"))
            screen("battle")
            const before = stage.game.view
            const side = 1 - before.turn
            const grid = item("grid", item("chart." + side))
            mouseClick(grid, grid.width / 20, grid.height / 20)     // square A1
            tap("fire")
            compare(stage.game.view.log.length, 1)
            compare(stage.game.view.last.coord, "A1")
            const known = JSON.stringify(stage.game.view)

            // new shell on the same data, as after a crash
            stage.destroy(); wait(0)
            stage = createTemporaryObject(shell, root)
            compare(item("dialog").visible, true)                   // notice about the unexpected end
            tap("action.ok")
            tap("card.resume", card(id)); settle()
            screen("battle")
            compare(JSON.stringify(stage.game.view), known)
        }
    }
}
