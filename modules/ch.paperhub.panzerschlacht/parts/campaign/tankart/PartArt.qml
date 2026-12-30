import QtQuick
import "paint.mjs" as Art

// A single component for cards and lists, aspect ratio 120 × 90, fitted and centered.
Canvas {
    id: view
    property string slot: ""        // Component slot
    property string look: ""        // Id of the drawing
    property string paint: "oliv"
    property string style: "farbe"  // or "plan"
    property color paper: "#2F5270"
    readonly property real unit: Math.min(width / 120, height / 90)
    implicitWidth: 120
    implicitHeight: 90
    renderStrategy: Canvas.Immediate
    onSlotChanged: requestPaint()
    onLookChanged: requestPaint()
    onPaintChanged: requestPaint()
    onStyleChanged: requestPaint()
    onPaperChanged: requestPaint()
    onUnitChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d")
        ctx.reset()
        if (unit <= 0) return
        Art.paintOnce(ctx, ["teil", slot, look, paint, style, unit, paper].join(" "), () => {
            ctx.translate((width - 120 * unit) / 2, (height - 90 * unit) / 2)
            ctx.scale(unit, unit)
            Art.paintPart(ctx, slot, look, { paint: paint, style: style, unit: unit, paper: String(paper) })
        })
    }
}
