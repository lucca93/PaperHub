import QtQuick
import "palette.mjs" as Palette

// Landscape behind the terrain. Drawn once per land.
Rectangle {
    id: backdrop
    property string land: ""
    color: land === "" ? "white" : Palette.paletteOf(land).sky
    Image {
        anchors.fill: parent
        source: backdrop.land === "" ? "" : Qt.resolvedUrl("../art/land-" + backdrop.land + ".svg")
        sourceSize: Qt.size(backdrop.width, backdrop.height)
    }
}
