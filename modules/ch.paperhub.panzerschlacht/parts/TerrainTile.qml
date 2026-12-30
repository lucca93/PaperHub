import QtQuick
import "terrainpaint.mjs" as Paint

// A strip of the terrain, 180 pixels wide. Paints only when Field calls refresh().
Canvas {
    id: tile
    property int index: 0
    property var scene: null        // { columns, land, hazard, decor, origin }
    property int paints: 0          // Counter for the tests
    property bool pending: false    // requested but not yet painted
    x: index * Paint.TILE
    width: Paint.TILE
    height: Paint.HEIGHT
    renderStrategy: Canvas.Immediate
    renderTarget: Canvas.Image
    function refresh(next) {
        scene = next
        pending = true
        requestPaint()
    }
    onPaint: {
        if (!scene) return
        paints++
        pending = false
        Paint.paintTile(getContext("2d"), index, scene)
    }
}
