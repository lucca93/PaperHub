import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Rank: number on the shield, name, progress to the next one.
Item {
    id: plate
    property var rank: null             // rankProgress(xp), null = invisible
    property bool onDark: false
    visible: rank !== null
    implicitWidth: 244
    implicitHeight: 62
    Rectangle {
        width: 60; height: parent.height
        topLeftRadius: 8; topRightRadius: 8; bottomLeftRadius: 24; bottomRightRadius: 24
        color: Style.C.yellow
        border.color: plate.onDark ? Style.C.sandLight : Style.C.ink
        border.width: 4
        Title { anchors.centerIn: parent; anchors.verticalCenterOffset: -3; size: 38; color: Style.C.ink; text: I18n.tr(plate.rank ? plate.rank.rank : "") }
    }
    Label {
        x: 68; y: -3; width: parent.width - x; height: 44
        font.pixelSize: 32
        font.variableAxes: ({ wght: 700, wdth: 65 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: plate.onDark ? Style.C.sandLight : Style.C.ink
        text: I18n.tr(plate.rank ? plate.rank.name : "")
    }
    Bar { x: 68; y: 42; width: parent.width - x; height: 18; tone: Style.C.yellow; share: plate.rank ? plate.rank.share : 0 }
}
