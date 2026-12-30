import QtQuick
import PaperHub 1.4

Rectangle {
    id: tile
    required property int value
    required property int clue
    required property url motif
    signal tapped()
    readonly property var colors: Theme.colorsFor(parent)
    radius: Theme.radius
    color: value === 2 ? "#ffcf65" : colors.paper
    border.width: value === 1 ? 2 : 4
    border.color: colors.ink

    Image {
        anchors.fill: parent
        anchors.margins: 5
        sourceSize: Qt.size(180,180)
        source: tile.value === 0 ? tile.motif : tile.value === 2 ? "../art/boje.svg" : ""
    }
    Label {
        anchors.centerIn: parent
        role: "heading"
        font.pixelSize: tile.width > 150 ? 84 : 60
        text: I18n.tr(tile.value === 1 && tile.clue ? tile.clue : "")
        color: tile.clue === 1 ? tile.colors.accent : tile.colors.ink
    }
    Rectangle {
        anchors.fill: parent
        radius: Theme.radius
        color: tile.value === 0 ? tile.colors.paper : tile.colors.ink
        visible: area.pressed
    }
    MouseArea {
        id: area
        anchors.fill: parent
        onClicked: tile.tapped()
        onCanceled: {} // The feedback follows pressed exclusively.
    }
}