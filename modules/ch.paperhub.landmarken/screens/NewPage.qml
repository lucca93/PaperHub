import QtQuick
import "../parts/setup.mjs" as Setup

// game is the root from Main.qml. It only loads this page when someone opens it.
NewScreen {
    required property var game
    objectName: "neu"
    setup: Object.assign(Setup.readSetup(game.shelf.prefs.setup, Setup.personOf(game.shelf.prefs)), game.wish ? { scenario: game.wish } : {})
    notice: game.report
    keyboard: game.keyboard
    onBegun: setup => game.choose(setup)
    onTurned: game.cleaner.clean("page")
    onClosed: { game.wish = ""; game.show("tisch") }
}
