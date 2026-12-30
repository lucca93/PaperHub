import QtQuick
import PaperHub 1.0

// A player's name in a fixed width. Long names first become narrower, then smaller, never truncated.
Label {
    id: label
    property int size: 56
    property int least: 28
    property int strength: 750
    readonly property bool tight: gauge.advanceWidth > width
    height: Math.round(size * 1.3)
    font.pixelSize: size
    font.weight: strength
    font.variableAxes: ({ wght: strength, wdth: tight ? 65 : 85 })
    fontSizeMode: Text.HorizontalFit
    minimumPixelSize: least
    TextMetrics {
        id: gauge
        font.family: Theme.sans
        font.pixelSize: label.size
        font.weight: label.strength
        font.variableAxes: ({ wght: label.strength, wdth: 85 })
        text: label.text
    }
}
