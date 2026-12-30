import QtQuick
import PaperHub 1.0

// Result of the last shot with the same symbols as on the chart.
ShotField {
    id: symbol
    property var last: null     // entry from view.last
    width: 108; height: 108
    value: last ? ["wasser", "treffer", "versenkt"].indexOf(last.result) + 1 : 0
    Cross {
        anchors.fill: parent
        visible: symbol.value > 1
    }
}
