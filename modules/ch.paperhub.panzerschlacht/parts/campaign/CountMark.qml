import QtQuick
import PaperHub 1.4
import "style.mjs" as Style

// Round number for new or open items. 0 = invisible.
Rectangle {
    id: mark
    property int count: 0
    visible: count > 0
    width: Math.max(44, number.implicitWidth + 20); height: 44; radius: 22
    color: Style.C.yellow
    border.color: Style.C.ink
    border.width: 3
    Label { id: number; anchors.centerIn: parent; font.pixelSize: 32; font.variableAxes: ({ wght: 800, wdth: 80 }); color: Style.C.ink; text: I18n.tr(mark.count) }
}
