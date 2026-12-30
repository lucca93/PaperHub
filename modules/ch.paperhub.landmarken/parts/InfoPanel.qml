import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Information about a tile. Rows with cells show what is meant when tapped.
Item {
    id: panel
    property var card: null
    property var coats: []
    signal shown(var cells)
    signal closed()
    property int chosen: -1
    onCardChanged: chosen = -1

    TileArt {
        x: 4; y: 10
        size: 262
        line: 5
        tile: panel.card ? panel.card.entry.tile : -1
        rot: panel.card ? panel.card.entry.rot : 0
        kind: panel.card && panel.card.entry.building ? panel.card.entry.building.kind : ""
        coat: panel.card && panel.card.entry.building ? panel.coats[panel.card.entry.building.owner] : ""
    }
    // The button sits over the result panel, so a second tap after closing hits no other button.
    MapButton { objectName: "card.close"; x: 4; y: 290; width: 330; height: 110; sign: "schliessen"; text: "Schliessen"; onClicked: panel.closed() }
    Label { x: 4; y: 412; width: 340; height: 44; font.pixelSize: 32; text: I18n.tr(panel.card ? panel.card.landscapes : ""); fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28 }
    Label { objectName: "card.by"; x: 4; y: 458; width: 340; wrapMode: Text.WrapAtWordBoundaryOrAnywhere; role: "caption"; color: Theme.muted; text: I18n.tr(panel.card ? panel.card.by : "") }

    Column {
        x: 366; y: 10; width: panel.width - x
        spacing: 8
        Repeater {
            model: panel.card ? panel.card.lines : []
            Rectangle {
                id: line
                required property var modelData
                required property int index
                readonly property bool shows: modelData.cells.length > 0
                objectName: "line." + index
                width: parent.width; height: Math.max(shows ? 96 : 76, words.implicitHeight + 16)
                color: panel.chosen === index ? Look.GOLD : shows ? Look.PLATE : "transparent"
                radius: 10
                border.color: Look.FRAME
                border.width: shows ? 3 : 0
                Sign { x: 14; anchors.verticalCenter: parent.verticalCenter; name: line.modelData.sign; size: 52 }
                Label {
                    id: words
                    x: 86; width: parent.width - x - 16
                    anchors.verticalCenter: parent.verticalCenter
                    wrapMode: Text.WordWrap
                    font.pixelSize: 32
                    lineHeight: 0.98
                    text: I18n.tr(line.modelData.text)
                }
                MouseArea {
                    objectName: "tap"
                    anchors.fill: parent
                    visible: line.shows
                    onClicked: { panel.chosen = line.index; panel.shown(line.modelData.cells) }
                }
            }
        }
        Label { visible: panel.card !== null && panel.card.lines.length === 0; width: parent.width; height: 80; wrapMode: Text.WordWrap; text: I18n.tr("Hier ist noch nichts gebaut.") }
    }
}
