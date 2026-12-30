import QtQuick
import PaperHub 1.4
import ".."
import "style.mjs" as Style

// Label of a component slot on the drawing sheet: slot, installed part, state.
Rectangle {
    id: tag
    property string slot
    property string title               // Name of the slot
    property string part                // installed part, empty = free
    property bool none: false           // the vehicle does not have this slot
    property bool chosen: false
    signal clicked()
    readonly property color front: chosen || touch.pressed ? Style.C.ink : none ? Style.C.planLine : Style.C.white
    width: 276; height: 104
    radius: 8
    color: chosen ? Style.C.yellow : touch.pressed ? Style.C.white : none ? Style.C.plan : Style.C.steelDark
    border.color: chosen ? Style.C.white : none || part === "" ? Style.C.planLine : Style.C.sandLight
    border.width: chosen ? 5 : part === "" ? 2 : 3
    Rectangle {
        x: 6; anchors.verticalCenter: parent.verticalCenter
        width: 50; height: 60; radius: 6
        color: tag.none ? "transparent" : Style.C.sandLight
        Image { anchors.centerIn: parent; width: 46; height: 46; opacity: tag.none ? 0.4 : 1; source: tag.slot === "" ? "" : Qt.resolvedUrl("../../art/campaign/slot-" + tag.slot + ".svg"); sourceSize: Qt.size(46, 46) }
    }
    Label {
        x: 61; y: 11; width: parent.width - x - 7; height: 38
        font.pixelSize: 28
        font.variableAxes: ({ wght: 500, wdth: 72 })
        color: tag.front
        text: I18n.tr(tag.title)
    }
    NameLabel {
        x: 61; y: 50; width: parent.width - x - 7; height: 42      // «Langstreckentank» fills it, all other names are shorter
        size: 32
        strength: 750
        color: tag.front
        text: I18n.tr(tag.none ? "kein Platz" : tag.part === "" ? "frei" : tag.part)
    }
    MouseArea { id: touch; objectName: "tap"; anchors.fill: parent; onClicked: tag.clicked() }
}
