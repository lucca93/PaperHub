import QtQuick
import PaperHub 1.4

// Two buttons with a large number between them.
Item {
    id: stepper
    property string text
    property bool canLess: true
    property bool canMore: true
    signal less()
    signal more()
    width: 380; height: 110
    Key { objectName: stepper.objectName + ".less"; width: 116; height: parent.height; enabled: stepper.canLess; glyph: "minus"; glyphSize: 60; onClicked: stepper.less() }
    Label {
        objectName: stepper.objectName + ".value"
        x: 120; width: parent.width - 240; height: parent.height
        horizontalAlignment: Text.AlignHCenter
        font.pixelSize: 84
        font.weight: 750
        font.variableAxes: ({ wght: 750, wdth: 80 })
        color: Theme.white
        text: I18n.tr(stepper.text)
    }
    Key { objectName: stepper.objectName + ".more"; x: parent.width - width; width: 116; height: parent.height; enabled: stepper.canMore; glyph: "plus"; glyphSize: 60; onClicked: stepper.more() }
}
