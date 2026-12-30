import QtQuick
import "look.mjs" as Look
import "view.mjs" as View

// Outline around cells of the map, only along the outer edges. The light fringe separates it from the drawing.
Item {
    id: outline
    property var cells: []              // [{ x, y }]
    property int unit: 150
    property int thick: 8
    property color color: Look.RED
    property bool seam: true
    readonly property var lines: cells.length ? View.edgesOf(cells) : []
    component Stroke: Rectangle {
        required property var modelData
        property int breadth: outline.thick
        x: modelData.x * outline.unit - breadth / 2; y: modelData.y * outline.unit - breadth / 2
        width: modelData.w * outline.unit + breadth; height: modelData.h * outline.unit + breadth
        color: outline.color
    }
    Repeater { model: outline.seam ? outline.lines : []; Stroke { breadth: outline.thick + 8; color: Look.PLATE } }
    Repeater { model: outline.lines; Stroke { } }
}