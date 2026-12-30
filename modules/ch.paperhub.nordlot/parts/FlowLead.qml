import QtQuick
import PaperHub 1.4

// Leading button of a console: golden surface, only once per page.
// Without lead only an outline, if the page has a different main button.
Rectangle {
    id: button
    property string text
    property bool lead: true
    signal clicked()

    radius: Theme.radius
    color: !enabled ? "transparent" : area.pressed ? Theme.white : lead ? Theme.gold : "transparent"
    border.color: !enabled ? Theme.muted : lead ? color : Theme.white
    border.width: enabled ? 4 : 2

    Label {
        anchors.centerIn: parent
        text: I18n.tr(button.text)
        font.pixelSize: 46
        font.weight: 700
        font.variableAxes: ({ wght: 700, wdth: 85 })
        color: !button.enabled ? Theme.line : button.lead || area.pressed ? Theme.ink : Theme.white
    }
    MouseArea {
        id: area
        objectName: "tap"
        anchors.fill: parent
        onClicked: button.clicked()
    }
}
