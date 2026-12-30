import QtQuick
import PaperHub 1.3

// Carries its own colours on a light background and on a dark console. The values are also in tst_farben.qml.
GameModule {
    id: game
    gameColors: GameColors { ink: "#33241B"; paper: "#FCF5E0"; accent: "#7A3B12"; second: "#5B4A1E"; danger: "#A3281E"; faint: "#8C7B62" }
    function start(resume) { storage.save("{}", "Testpartie", 1) }
    function conceal() {}
    function reveal() {}
    function restart() {}

    Rectangle { anchors.fill: parent; color: game.gameColors.paper }
    PageHeader { objectName: "head"; title: "Farben"; canGoBack: true; corner: "pause"; onPauseRequested: game.pauseRequested() }
    ActionButton { objectName: "light"; x: 60; y: 300; text: "Partie beginnen" }
    Item {
        width: parent.width; height: 400; y: 600
        property var gameColors: GameColors { ink: "#FFFFFF"; paper: "#0B2436"; accent: "#FFC21A"; second: "#FFFFFF"; danger: "#FF9A8F" }
        Rectangle { anchors.fill: parent; color: parent.gameColors.paper }
        Row {
            x: 60; y: 60; spacing: 24
            ActionButton { objectName: "dark"; text: "Feuer" }
        }
    }
}
