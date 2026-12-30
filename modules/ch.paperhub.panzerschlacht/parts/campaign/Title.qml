import QtQuick
import PaperHub 1.0

// Embossed lettering: narrow, bold capitals. Long titles first become narrower, then smaller, never truncated.
Label {
    id: title
    property int size: 46
    property int least: 28
    readonly property bool tight: gauge.advanceWidth > width + 2
    height: Math.round(size * 1.3)
    font.pixelSize: size
    font.capitalization: Font.AllUppercase
    font.letterSpacing: tight ? 0 : size * 0.03
    font.variableAxes: ({ wght: 800, wdth: tight ? 65 : 78 })
    fontSizeMode: Text.HorizontalFit
    minimumPixelSize: least
    TextMetrics {
        id: gauge
        font.family: Theme.sans
        font.pixelSize: title.size
        font.capitalization: Font.AllUppercase
        font.letterSpacing: title.size * 0.03
        font.variableAxes: ({ wght: 800, wdth: 78 })
        text: title.text
    }
}
