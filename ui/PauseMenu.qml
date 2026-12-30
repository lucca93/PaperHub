import QtQuick
import PaperHub 1.4

// Opaque pause menu. Shows nothing from the game apart from the game's name.
// Only the library leads to reMarkable.
Rectangle {
    id: menu
    property string gameTitle
    property bool saved: false      // there is a saved state
    property bool unsaved: false    // the latest state could not be saved
    property bool mainMenu: false   // the game is away from its own main menu and offers the way back
    signal continued()
    signal mainMenuRequested()
    signal restarted()
    signal libraryRequested()
    color: Theme.paper
    z: 700

    MouseArea { anchors.fill: parent }
    Column {
        anchors.centerIn: parent
        width: 1000
        spacing: Theme.gap + 4
        Label { width: parent.width; role: "chart"; text: I18n.tr(menu.gameTitle); color: Theme.petrol }
        Item {
            width: parent.width; height: pause.height
            Label { id: pause; role: "display"; text: I18n.tr("Pause") }
            Battery { objectName: "pause.battery"; prefix: "Akku "; anchors { right: parent.right; bottom: parent.bottom; bottomMargin: 26 } }
        }
        Rectangle { width: parent.width; height: 8; color: Theme.ink }
        Label {
            objectName: "pause.saved"
            width: parent.width
            visible: text !== ""
            wrapMode: Text.WordWrap
            color: menu.unsaved ? Theme.red : Theme.muted
            text: I18n.tr(menu.unsaved ? "Der letzte Stand ist nicht gesichert. Beim Verlassen geht er verloren."
                : menu.saved ? "Der Spielstand ist gesichert." : "")
        }
        Item { width: 1; height: 1 }
        ActionButton { objectName: "pause.continue"; width: parent.width; height: 150; text: "Weiterspielen"; textSize: 46; onClicked: menu.continued() }
        ActionButton { objectName: "pause.menu"; visible: menu.mainMenu; width: parent.width; kind: "secondary"; text: "Zum Hauptmenü"; onClicked: menu.mainMenuRequested() }
        ActionButton { objectName: "pause.restart"; width: parent.width; kind: "secondary"; text: "Neu starten"; onClicked: menu.restarted() }
        ActionButton { objectName: "pause.leave"; width: parent.width; kind: "secondary"; text: "Zur Spielebibliothek"; onClicked: menu.libraryRequested() }
    }
}
