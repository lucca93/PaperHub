import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// A vehicle value: name, bar, number. Matches the entries from describe().
Item {
    id: row
    property string label
    property string value
    property real share: -1             // below 0 = no bar
    property bool onDark: false
    property int labelWidth: Math.round(width * 0.34)
    property int valueWidth: 170
    readonly property color front: onDark ? Style.C.sandLight : Style.C.ink
    implicitWidth: 640
    implicitHeight: 52
    Label {
        width: row.labelWidth - 12; height: parent.height
        font.pixelSize: 32
        font.variableAxes: ({ wght: 550, wdth: 82 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: row.front
        text: I18n.tr(row.label)
    }
    Bar {
        visible: row.share >= 0
        x: row.labelWidth; width: parent.width - x - row.valueWidth
        anchors.verticalCenter: parent.verticalCenter
        share: row.share
    }
    Label {
        x: parent.width - width
        width: row.share >= 0 ? row.valueWidth - 14 : row.width - row.labelWidth
        height: parent.height
        horizontalAlignment: Text.AlignRight
        font.pixelSize: 32
        font.variableAxes: ({ wght: 750, wdth: 78 })
        fontSizeMode: Text.HorizontalFit
        minimumPixelSize: 28
        color: row.front
        text: I18n.tr(row.value)
    }
}
