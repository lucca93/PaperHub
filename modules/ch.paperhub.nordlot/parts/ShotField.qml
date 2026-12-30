import QtQuick
import PaperHub 1.0

// Background of a shot-at square: water as an open ring, hit and sunk as a surface.
Rectangle {
    id: field
    property int value: 0       // 0 unknown, 1 water, 2 hit, 3 sunk
    property color tone: value === 1 ? Theme.petrol : Theme.red
    visible: value > 0
    color: value > 1 ? tone : Theme.paper
    Rectangle {
        visible: field.value === 1
        anchors.centerIn: parent
        width: Math.round(field.width * 0.29) * 2; height: width
        radius: width / 2
        color: "transparent"
        border.color: field.tone
        border.width: Math.round(field.width * 0.075)
    }
}
