import QtQuick
import PaperHub 1.4

// Sleep screen. Stays while the tablet sleeps and reveals nothing about the game.
Rectangle {
    id: page
    property bool playing: false    // a game is open
    property bool unsaved: false    // its latest state could not be saved
    property bool keyWorks: true    // the power button is recognised
    color: Theme.paper
    MouseArea { anchors.fill: parent }
    Column {
        anchors.centerIn: parent
        width: Math.min(parent.width - 2 * Theme.margin, 1100)
        spacing: 30
        Image {
            anchors.horizontalCenter: parent.horizontalCenter
            width: 700; height: 700
            source: "art/ruhe.svg"
            sourceSize: Qt.size(width, height)
        }
        Item { width: 1; height: 10 }
        Rectangle { width: parent.width; height: 8; color: Theme.ink }
        Label { width: parent.width; role: "display"; text: I18n.tr("PaperHub ruht") }
        Label { objectName: "sleep.hint"; width: parent.width; wrapMode: Text.WordWrap; text: I18n.tr((page.keyWorks ? "Drücke kurz auf die Ein-/Aus-Taste oder tippe" : "Tippe") + " mit dem Marker, um " + (page.playing ? "weiterzuspielen." : "PaperHub zu öffnen.")) }
        Label { objectName: "sleep.unsaved"; visible: page.unsaved; width: parent.width; color: Theme.red; text: I18n.tr("Der letzte Stand ist nicht gesichert.") }
        // The picture stays for hours, which is why it says what time the value is from.
        Battery { objectName: "sleep.battery"; prefix: "Akku beim Einschlafen: " }
        Rectangle { width: parent.width; height: 2; color: Theme.ink }
    }
}
