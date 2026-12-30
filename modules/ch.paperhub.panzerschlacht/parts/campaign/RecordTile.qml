import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// A number with picture and name: record (wide, with origin) or statistic. Empty value = still open.
Rectangle {
    id: tile
    property string icon                // Picture from art/campaign
    property string label
    property string note                // second line, empty = none
    property string value
    property int crowns: -1             // from 0 the amount with a coin is shown instead of value
    property var place: []              // [mission, vehicle] of the record
    property real share: -1             // Bar below the name, below 0 = none
    property bool stacked: false        // Statistic: name on top, value below
    readonly property bool vacant: value === "" && crowns < 0

    implicitWidth: 1002
    implicitHeight: 202
    radius: 12
    color: vacant ? Style.C.sandLight : Style.C.white
    border.color: vacant ? Style.C.line : Style.C.ink
    border.width: vacant ? 3 : 4

    Rectangle {
        id: field
        x: 20; anchors.verticalCenter: parent.verticalCenter
        width: 100; height: 100; radius: 12
        color: tile.vacant ? "transparent" : Style.C.sand
        border.color: tile.border.color
        border.width: 3
        Image { anchors.centerIn: parent; width: 72; height: 72; opacity: tile.vacant ? 0.4 : 1; source: tile.icon === "" ? "" : Qt.resolvedUrl("../../art/campaign/" + tile.icon + ".svg"); sourceSize: Qt.size(72, 72) }
    }
    Column {
        x: 144; anchors.verticalCenter: parent.verticalCenter
        width: parent.width - x - (tile.stacked ? 24 : 52 + (tile.crowns >= 0 ? sum.width : tile.vacant ? open.implicitWidth : figure.implicitWidth))
        spacing: 2
        NameLabel { width: parent.width; size: tile.stacked ? 32 : 38; color: tile.vacant ? Style.C.muted : Style.C.ink; text: I18n.tr(tile.label) }
        Label { visible: text !== ""; width: parent.width; wrapMode: Text.WordWrap; font.pixelSize: 28; lineHeight: 0.96; font.variableAxes: ({ wght: 500, wdth: 82 }); color: Style.C.muted; text: I18n.tr(tile.note) }
        Bar { visible: tile.share >= 0; width: parent.width; share: tile.share }
        Title { visible: tile.stacked; width: parent.width; size: 46; font.capitalization: Font.MixedCase; text: I18n.tr(tile.stacked ? tile.value : "") }
        NameLabel { visible: tile.place.length > 0; width: parent.width; size: 32; strength: 650; text: I18n.tr(tile.place.length > 0 ? tile.place[0] + ", " + Theme.unbroken(tile.place[1]) : "") }
    }
    Title {
        id: figure
        objectName: "value"
        visible: !tile.stacked && !tile.vacant && tile.crowns < 0
        x: parent.width - width - 28; anchors.verticalCenter: parent.verticalCenter
        size: 60
        font.capitalization: Font.MixedCase
        text: I18n.tr(tile.value)
    }
    Money { id: sum; visible: tile.crowns >= 0; x: parent.width - width - 28; anchors.verticalCenter: parent.verticalCenter; size: 60; amount: Math.max(0, tile.crowns) }
    Label { id: open; visible: tile.vacant; x: parent.width - width - 28; anchors.verticalCenter: parent.verticalCenter; font.pixelSize: 32; font.variableAxes: ({ wght: 650, wdth: 82 }); color: Style.C.muted; text: I18n.tr("Noch offen") }
}
