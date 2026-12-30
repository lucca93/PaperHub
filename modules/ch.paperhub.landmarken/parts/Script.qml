import QtQuick
import PaperHub 1.0

// Map lettering for titles and names
Text {
    property int size: 44
    property int strength: 650
    color: Theme.ink
    textFormat: Text.PlainText
    renderType: Text.NativeRendering
    font.family: Theme.serif
    font.pixelSize: size
    font.variableAxes: ({ wght: strength })
    verticalAlignment: Text.AlignVCenter
}
