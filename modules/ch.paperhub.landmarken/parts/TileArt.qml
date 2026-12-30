import QtQuick
import "look.mjs" as Look

// tile with an ink border, optionally built on
Rectangle {
    id: art
    property int tile: -1
    property int rot: 0
    property string kind
    property string coat
    property int size: 210
    property int line: 3
    width: size; height: size
    color: Look.SAND
    Image { anchors.fill: parent; source: art.tile < 0 ? "" : Look.sized(Look.tileArt(art.tile, art.rot), art.size <= 150) }
    Loader {
        active: art.kind !== ""
        sourceComponent: Built { kind: art.kind; coat: art.coat; unit: art.size }
    }
    Rectangle { anchors.fill: parent; color: "transparent"; border.color: Look.FRAME; border.width: art.line }
}
