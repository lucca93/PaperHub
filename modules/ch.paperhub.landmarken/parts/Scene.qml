import QtQuick
import "../rules/tiles.mjs" as Tiles
import "look.mjs" as Look

// Small map excerpt for the rules: [{ id, x, y, rot, kind, coat }]
Item {
    id: scene
    property var tiles: []
    property int unit: 210
    width: Math.max.apply(null, tiles.map(one => one.x + 1)) * unit
    height: Math.max.apply(null, tiles.map(one => one.y + 1)) * unit
    Repeater {
        model: scene.tiles
        TileArt {
            required property var modelData
            x: modelData.x * scene.unit; y: modelData.y * scene.unit
            size: scene.unit
            line: 0
            tile: Tiles.indexOf(modelData.id)
            rot: modelData.rot || 0
            kind: modelData.kind || ""
            coat: modelData.coat || ""
        }
    }
    Repeater {
        model: scene.tiles
        Rectangle {
            required property var modelData
            x: modelData.x * scene.unit; y: modelData.y * scene.unit
            width: scene.unit; height: scene.unit
            color: "transparent"
            border.color: Look.FRAME; border.width: 2
        }
    }
}
