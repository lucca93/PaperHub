import QtQuick
import PaperHub 1.4
import ".."
import "../ui.mjs" as Ui
import "style.mjs" as Style

// The crests to choose from. The chosen one is filled dark and carries a check mark.
Row {
    id: row
    property string emblem
    property string tint: "blau"
    signal picked(string id)

    spacing: 14
    Repeater {
        model: Ui.EMBLEMS
        Rectangle {
            id: crest
            required property var modelData
            readonly property bool chosen: row.emblem === modelData.id
            objectName: row.objectName + "." + modelData.id
            width: 150; height: 196
            radius: 12
            color: chosen ? Style.C.ink : touch.pressed ? Style.C.sand : Style.C.white
            border.color: Style.C.ink
            border.width: 4
            Emblem { x: 19; y: 16; width: 112; emblem: crest.modelData.id; tint: row.tint }
            NameLabel { x: 6; y: 138; width: parent.width - 12; horizontalAlignment: Text.AlignHCenter; size: 32; color: crest.chosen ? Style.C.white : Style.C.ink; text: I18n.tr(crest.modelData.name) }
            Glyph { visible: crest.chosen; x: parent.width - 48; y: 10; width: 38; height: 38; name: "check"; tint: Style.C.yellow }
            MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: row.picked(crest.modelData.id) }
        }
    }
}
