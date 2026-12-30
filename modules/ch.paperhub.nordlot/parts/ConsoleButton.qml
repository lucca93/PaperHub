import QtQuick
import PaperHub 1.4

// button on the naval console
Rectangle {
    id: button
    property string text
    property string kind: "secondary"   // "danger": red surface for tools with serious consequences
    property color fill: kind === "danger" ? Theme.red : "transparent"
    property int textSize: 38
    signal clicked()

    implicitWidth: 300
    implicitHeight: Theme.touch
    radius: Theme.radius
    color: !enabled ? "transparent" : area.pressed ? Theme.white : fill
    border.color: enabled ? Theme.white : Theme.muted
    border.width: enabled ? 4 : 2

    Label {
        anchors.centerIn: parent
        text: I18n.tr(button.text)
        font.pixelSize: button.textSize
        font.weight: 700
        font.variableAxes: ({ wght: 700, wdth: 85 })
        color: !button.enabled ? Theme.line : !area.pressed ? Theme.white : button.kind === "danger" ? Theme.red : Theme.ink
    }
    MouseArea {
        id: area
        objectName: "tap"
        anchors.fill: parent
        onClicked: button.clicked()
    }
}
