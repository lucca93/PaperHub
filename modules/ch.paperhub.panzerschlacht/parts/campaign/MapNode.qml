import QtQuick
import "mapink.mjs" as Ink

// A single mission point, for instance for the legend. On the map, MapChart paints them all together.
Canvas {
    id: node
    property var spot: null         // { kind, state, near, stars }
    property real zoom: 1
    width: 110 * zoom; height: 120 * zoom
    renderStrategy: Canvas.Immediate
    onSpotChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d")
        ctx.reset()
        if (spot) Ink.paintNode(ctx, spot, width / 2, height / 2 - (spot.state === "gewonnen" ? 6 * zoom : 0), zoom)
    }
}
