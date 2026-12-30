import QtQuick
import PaperHub 1.4

// Card in the selection panel: picture, name, effect, supply. Disabled with a lock and a reason.
Rectangle {
    id: tile
    property string title
    property string note
    property string count           // Supply, "∞" is drawn
    property string reason         // not empty = locked
    property url picture
    property bool chosen: false
    readonly property bool open: reason === ""
    signal clicked()

    width: 406; height: 126
    radius: 14
    color: !open ? Theme.ink : area.pressed ? Theme.gold : Theme.white
    border.color: chosen ? Theme.gold : open ? Theme.white : Theme.line
    border.width: chosen ? 7 : open ? 0 : 3

    Image {
        x: 14; y: 8
        width: 46; height: 46
        opacity: tile.open ? 1 : 0.45
        source: tile.picture
        sourceSize: Qt.size(46, 46)
    }
    Rectangle {     // Supply
        x: tile.width - width - 12; y: 12
        width: 48; height: 38
        radius: 8
        color: tile.open ? Theme.ink : "transparent"
        border.color: Theme.line
        border.width: tile.open ? 0 : 2
        Glyph { visible: !tile.open; anchors.centerIn: parent; width: 30; height: 30; name: "lock"; tint: Theme.mist }
        Infinity { visible: tile.open && tile.count === "∞"; anchors.centerIn: parent; tint: Theme.white }
        Label {
            visible: tile.open && tile.count !== "∞"
            anchors.centerIn: parent
            font.pixelSize: 32
            font.variableAxes: ({ wght: 750, wdth: 85 })
            color: Theme.white
            text: I18n.tr(tile.count)
        }
    }
    Label {
        x: 68; y: 10; width: tile.width - x - 68; height: 42
        font.pixelSize: 32
        font.weight: 750
        font.variableAxes: ({ wght: 750, wdth: 70 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: tile.open ? Theme.ink : Theme.mist
        text: I18n.tr(tile.title)
    }
    Label {
        x: 16; y: 51; width: tile.width - 28; height: 68
        verticalAlignment: Text.AlignTop
        wrapMode: Text.WordWrap
        font.pixelSize: 28
        lineHeight: 0.86
        font.variableAxes: ({ wght: 500, wdth: 70 })
        color: tile.open ? Theme.ink : Theme.gold
        text: I18n.tr(tile.open ? tile.note : tile.reason)
    }
    MouseArea { id: area; objectName: "tap"; anchors.fill: parent; enabled: tile.open; onClicked: tile.clicked() }
}
