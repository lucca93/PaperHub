import QtQuick
import PaperHub 1.0

// Small section of the board in the colours of the playing board. Dot = move there, ring = capture.
Rectangle {
    id: diagram
    property var cells: []          // from diagrams.mjs
    property int columns: 5
    property int cell: 60

    width: columns * cell + 8
    height: Math.ceil(cells.length / columns) * cell + 8
    color: Theme.ink

    Grid {
        x: 4; y: 4
        columns: diagram.columns
        Repeater {
            model: diagram.cells
            Rectangle {
                id: field
                required property var modelData
                width: diagram.cell; height: diagram.cell
                color: modelData.dark ? "#62ADA3" : "#FBF1D3"
                Rectangle {
                    anchors { fill: parent; margins: 3 }
                    visible: field.modelData.mark === "schlag"
                    radius: width / 2
                    color: "transparent"
                    border.color: Theme.red; border.width: 5
                }
                Image {
                    anchors { fill: parent; margins: 3 }
                    visible: field.modelData.piece !== 0
                    source: field.modelData.piece ? "../art/" + "wb"[field.modelData.piece >> 3] + ".pnbrqk"[field.modelData.piece & 7] + ".svg" : ""
                    sourceSize: Qt.size(diagram.cell - 6, diagram.cell - 6)
                }
                Rectangle {
                    anchors.centerIn: parent
                    visible: field.modelData.mark === "zug"
                    width: diagram.cell / 3; height: width; radius: width / 2
                    color: Theme.ink
                    border.color: Theme.white; border.width: 3
                }
            }
        }
    }
}
