import QtQuick
import "look.mjs" as Look

// Coat of arms. On the map, grain is fixed, so that a different scale does not re-resolve the drawing.
Image {
    property string coat
    property int size: 80
    property int grain: size
    width: size; height: size
    source: coat === "" ? "" : Look.coatArt(coat)
    sourceSize: Qt.size(grain, grain)
}
