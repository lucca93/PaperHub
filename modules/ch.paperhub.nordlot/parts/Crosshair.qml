import QtQuick
import PaperHub 1.0

// Selected target: golden frame, edged in navy, with crosshair.
Rectangle {
    id: sight
    readonly property int reach: Math.round(width * 0.3)
    color: Theme.white
    border.color: Theme.ink
    border.width: 15
    Rectangle {
        anchors.fill: parent
        anchors.margins: 3
        color: "transparent"
        border.color: Theme.gold
        border.width: 9
    }
    Repeater {
        model: 4
        Item {
            required property int index
            anchors.fill: parent
            rotation: index * 90
            Rectangle { x: sight.width / 2 - 2; y: 15; width: 4; height: sight.reach - 4; color: Theme.ink }
        }
    }
    Rectangle { anchors.centerIn: parent; width: 10; height: 10; color: Theme.red }
}
