import QtQuick
import PaperHub 1.4
import "look.mjs" as Look

// Button. kind: main (one per page), plain, danger, quiet, dark. sub: second line, such as the cost.
// reason: why the button is disabled. It then takes the place of sub.
Item {
    id: key
    property string text
    property string sub
    property string reason
    property string sign
    property string kind: "plain"
    property bool chosen: false             // permanently selected, for instance on switches
    property int size: 36
    readonly property bool down: tap.pressed && enabled
    readonly property bool filled: enabled && (kind === "main" || kind === "danger" || kind === "dark" || chosen) !== down
    readonly property color tone: kind === "main" ? Look.C.rust : kind === "danger" ? Look.C.bad : kind === "dark" || chosen ? Look.C.steel : Look.C.ink
    readonly property color front: !enabled ? Look.C.line : filled ? Look.C.card : kind === "main" || kind === "danger" ? tone : Look.C.ink
    readonly property string second: !enabled && reason !== "" ? reason : sub
    signal clicked()
    implicitWidth: Math.max(180, row.implicitWidth + 56)
    implicitHeight: Look.M.touch

    Rectangle {
        anchors.fill: parent
        radius: 10
        color: key.filled ? key.tone : key.enabled && key.kind !== "quiet" ? Look.C.card : "transparent"
        border.color: key.enabled ? (key.filled ? Look.C.ink : key.front) : Look.C.line
        border.width: key.kind === "quiet" || !key.enabled ? 2 : 4
    }
    // mark of the selected button: a light bar at the foot, recognisable in greyscale too
    Rectangle { objectName: "marke"; visible: key.chosen && key.enabled; x: 14; y: parent.height - 15; width: parent.width - 28; height: 9; radius: 4; color: Look.C.ochre }
    // foot edge: turns the button into a component and is absent while it is pressed or disabled
    Rectangle { visible: !key.chosen && key.enabled && !key.down && key.kind !== "quiet"; x: 6; y: parent.height - 12; width: parent.width - 12; height: 6; color: Look.C.ink; opacity: key.filled ? 0.45 : 0.22 }
    Row {
        id: row
        anchors.centerIn: parent
        anchors.verticalCenterOffset: key.chosen && key.enabled && key.second !== "" && key.height < 124 ? -7 : 0          // otherwise two lines would reach into the mark
        spacing: 16
        Sign { visible: key.sign !== ""; name: key.sign; light: key.filled; opacity: key.enabled ? 1 : 0.45; anchors.verticalCenter: parent.verticalCenter; size: Math.min(60, key.height - 40) }
        Column {
            anchors.verticalCenter: parent.verticalCenter
            Txt {
                readonly property real room: key.width - 24 - (key.sign !== "" ? 84 : 0)
                visible: key.text !== ""
                role: "strong"; size: key.size; text: I18n.tr(key.text); color: key.front
                width: Math.min(implicitWidth, room)
                wrapMode: Text.NoWrap; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 28; elide: Text.ElideRight
                anchors.horizontalCenter: key.sign === "" ? parent.horizontalCenter : undefined
            }
            Txt {
                readonly property real room: key.width - 40 - (key.sign !== "" ? 76 : 0)
                visible: key.second !== ""
                role: "small"; text: Look.tie(I18n.tr(key.second)); color: key.enabled ? key.front : Look.C.soft
                width: Math.min(implicitWidth, room)
                wrapMode: key.height > 130 ? Text.WordWrap : Text.NoWrap; elide: Text.ElideRight; maximumLineCount: 2
                anchors.horizontalCenter: key.sign === "" ? parent.horizontalCenter : undefined
            }
        }
    }
    MouseArea { id: tap; objectName: "tap"; anchors.fill: parent; onClicked: key.clicked() }
}
