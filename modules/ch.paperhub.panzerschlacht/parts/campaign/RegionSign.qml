import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Label of a region on the map: name, missions won, bar. Regions not yet reached are pale with a lock.
Rectangle {
    id: sign
    property string name
    property int won: 0
    property int total: 0
    property bool open: false
    readonly property bool complete: won === total && total > 0
    width: 196; height: 86
    radius: 8
    color: complete ? Style.C.oliveDark : open ? Style.C.sandLight : Style.C.stone
    border.color: open ? Style.C.ink : Style.C.muted
    border.width: 4
    readonly property color front: complete ? Style.C.white : open ? Style.C.ink : Style.C.muted
    Label {
        x: 12; y: 6; width: parent.width - 24; height: 40
        horizontalAlignment: Text.AlignHCenter
        font.pixelSize: 32
        font.variableAxes: ({ wght: 750, wdth: 80 })
        color: sign.front
        text: I18n.tr(sign.name)
    }
    Bar {
        visible: sign.open
        x: 14; y: 54; width: 92; height: 20
        tone: sign.complete ? Style.C.yellow : Style.C.olive
        share: sign.total > 0 ? sign.won / sign.total : 0
    }
    Label {
        visible: sign.open
        x: 110; y: 45; width: 76; height: 38
        horizontalAlignment: Text.AlignRight
        font.pixelSize: 28
        font.variableAxes: ({ wght: 750, wdth: 75 })
        color: sign.front
        text: I18n.tr(sign.won + "/" + sign.total)
    }
    Sign { visible: !sign.open; anchors.horizontalCenter: parent.horizontalCenter; y: 46; width: 32; height: 32; name: "lock"; tint: Style.C.muted }
}
