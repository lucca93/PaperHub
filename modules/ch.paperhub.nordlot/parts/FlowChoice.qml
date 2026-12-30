import QtQuick
import PaperHub 1.4

// One option from a group on the control panel. Selected = white surface and filled mark.
Rectangle {
    id: choice
    property string text
    property bool playerName: false
    property bool chosen: false
    readonly property color front: chosen || area.pressed ? Theme.ink : Theme.white
    signal clicked()

    width: parent.width
    height: 104
    radius: Theme.radius
    color: chosen || area.pressed ? Theme.white : "transparent"
    border.color: Theme.white
    border.width: 4

    FlowMark { id: mark; x: 28; anchors.verticalCenter: parent.verticalCenter; chosen: choice.chosen; tint: choice.front }
    Label {
        anchors { left: mark.right; leftMargin: 24; right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter }
        text: choice.playerName ? I18n.playerName(choice.text) : I18n.tr(choice.text)
        elide: Text.ElideRight
        color: choice.front
        font.weight: choice.chosen ? 700 : 500
        font.variableAxes: ({ wght: choice.chosen ? 700 : 500, wdth: 90 })
    }
    MouseArea { id: area; objectName: "tap"; anchors.fill: parent; onClicked: choice.clicked() }
}
