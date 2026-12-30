import QtQuick
import PaperHub 1.0

// Hit cross, fills a square cell. On a ship smaller, red and with a light fringe.
Item {
    id: cross
    property bool onShip: false
    property color tone: Theme.red
    Repeater {
        model: cross.onShip ? [[45, 0.66, 0.2, Theme.white], [-45, 0.66, 0.2, Theme.white], [45, 0.6, 0.12, cross.tone], [-45, 0.6, 0.12, cross.tone]]
                            : [[45, 0.86, 0.14, Theme.white], [-45, 0.86, 0.14, Theme.white]]
        Rectangle {
            required property var modelData
            anchors.centerIn: parent
            width: cross.width * modelData[1]; height: cross.width * modelData[2]
            rotation: modelData[0]
            color: modelData[3]
            antialiasing: true
        }
    }
}
