import QtQuick
import PaperHub 1.0

// fleet as silhouettes on the console, sunk ships crossed out
Flow {
    id: list
    property var fleet: []      // { kind, length, sunk }
    property int cell: 52
    spacing: 24
    Repeater {
        model: list.fleet.length
        Ship {
            id: ship
            required property int index
            readonly property var entry: list.fleet[index] || ({ kind: "", length: 1, sunk: false })
            objectName: "fleet." + index
            kind: entry.kind
            length: entry.length
            cell: list.cell
            tint: entry.sunk ? Theme.muted : Theme.white
            Rectangle {
                visible: ship.entry.sunk
                anchors.centerIn: parent
                width: parent.width + 12; height: 6
                color: Theme.white
            }
        }
    }
}
