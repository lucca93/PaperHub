import QtQuick
import "tankart/paint.mjs" as Art

// A vehicle of the campaign. The drawing fills width × height in the ratio of the grid (288 × 176, bosses larger),
// ground = lower edge. Barrel, antennas and dozer blade jut out beyond it and are not cut off.
// part: "alles" with the barrel at elevation, "wanne" without the barrel, "rohr" alone (136 × 32, for bosses larger by barrel.scale,
// pivot point on the left in the middle).
// Bosses have a larger grid. Without further action they therefore fit into the same area as a tank and look equally large.
// With lifeSize, width × height apply to an ordinary tank: a boss stands on the same ground at the same scale and
// juts out at the top and sides. Do not set it where width is already multiplied by the boss's size.
Item {
    id: view
    property var look: null             // { type, paint, camo, tint, mounts }
    property string style: "farbe"      // or "plan"
    property string highlight: ""       // Component slot
    property bool mirrored: false       // Facing left
    property string part: "alles"
    property real elevation: 12         // Degrees
    property bool lifeSize: false
    property color paper: "#2F5270"     // Background of the technical drawing
    readonly property var art: look ? Art.artOf(look.type) : null
    readonly property real bore: art ? art.barrel.scale : 1
    readonly property var raster: part === "rohr" ? [136 * bore, 32 * bore] : art ? art.raster : [288, 176]
    readonly property var frame: !lifeSize ? raster : part === "rohr" ? [136, 32] : [288, 176]
    readonly property real unit: Math.min(width / frame[0], height / frame[1])
    implicitWidth: frame[0]
    implicitHeight: frame[1]

    onLookChanged: canvas.requestPaint()
    onStyleChanged: canvas.requestPaint()
    onHighlightChanged: canvas.requestPaint()
    onPartChanged: canvas.requestPaint()
    onElevationChanged: canvas.requestPaint()
    onPaperChanged: canvas.requestPaint()
    onUnitChanged: canvas.requestPaint()

    Canvas {
        id: canvas
        // Margin for everything jutting out of the grid, in grid units. A steep barrel needs more at the top than the antennas.
        readonly property real steep: view.elevation * Math.PI / 180
        readonly property real tip: view.bore * (136 * Math.sin(steep) + 16 * Math.abs(Math.cos(steep))) + 6
        readonly property int side: view.part === "rohr" ? 6 : 36
        readonly property int above: view.part === "rohr" ? 14 : view.part === "alles" && view.art ? Math.max(58, Math.ceil(tip - view.art.pivot[1])) : 58
        readonly property int below: 6
        readonly property real originX: (view.width - (view.part === "rohr" ? view.frame[0] : view.raster[0]) * view.unit) / 2
        readonly property real originY: view.part === "rohr" ? (view.height - view.raster[1] * view.unit) / 2 : view.height - view.raster[1] * view.unit
        x: Math.round(originX - side * view.unit)
        y: Math.round(originY - above * view.unit)
        width: Math.ceil((view.raster[0] + 2 * side) * view.unit) + 1
        height: Math.ceil((view.raster[1] + above + below) * view.unit) + 1
        renderStrategy: Canvas.Immediate
        smooth: true
        antialiasing: true
        transform: Scale { origin.x: view.width / 2 - canvas.x; xScale: view.mirrored ? -1 : 1 }
        onPaint: {
            const ctx = getContext("2d"), look = view.look
            ctx.reset()
            if (!look || view.unit <= 0) return
            const key = JSON.stringify([look.type, look.paint, look.camo, look.tint, look.mounts, view.style, view.part, view.highlight, view.unit, view.elevation, String(view.paper)])
            Art.paintOnce(ctx, key, () => {
                ctx.scale(view.unit, view.unit)
                // paintTank puts the barrel center at 16, also for a larger barrel
                ctx.translate(side, above + (view.part === "rohr" ? 16 * view.bore - 16 : 0))
                Art.paintTank(ctx, look, { style: view.style, part: view.part, highlight: view.highlight, unit: view.unit,
                    angle: view.elevation, paper: String(view.paper) })
            })
        }
    }
}
