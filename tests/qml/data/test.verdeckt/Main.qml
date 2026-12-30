import QtQuick
import PaperHub 1.0

// Runs correctly, but on all calls from the pause throws an exception with a secret text.
GameModule {
    secret: true
    function start(resume) { storage.save("{}", "Testpartie", 1) }
    function conceal() { throw new Error("Geheimes Feld B7") }
    function reveal() { throw new Error("Geheimes Feld B7") }
    function restart() { throw new Error("Geheimes Feld B7") }
    Rectangle { anchors.fill: parent; color: Theme.red }
    ActionButton { objectName: "menu"; anchors.centerIn: parent; text: "Pause"; onClicked: parent.pauseRequested() }
}
