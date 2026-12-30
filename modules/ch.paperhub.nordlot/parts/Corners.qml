import QtQuick
import PaperHub 1.0

// last shot: four corner brackets in navy with a light fringe
Item {
    id: corners
    readonly property int arm: Math.round(width * 0.3)
    Repeater {
        model: 4
        Item {
            required property int index
            anchors.fill: parent
            rotation: index * 90
            Rectangle { x: -2; y: -2; width: corners.arm + 4; height: 12; color: Theme.white }
            Rectangle { x: -2; y: -2; width: 12; height: corners.arm + 4; color: Theme.white }
            Rectangle { width: corners.arm; height: 8; color: Theme.ink }
            Rectangle { width: 8; height: corners.arm; color: Theme.ink }
        }
    }
}
