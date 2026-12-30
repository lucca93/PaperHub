import QtQuick
import "style.mjs" as Style

// Lines of a circuit in the wiring diagram. Current flows up to the skills that are now next in turn.
// links: [{ x1, y1, x2, y2, kind }] kind 2 = both ends learned, 1 = the next step is free, 0 = dead
// locks: [{ x, y1, y2 }] interlock between two skills that exclude each other
Canvas {
    id: wires
    property var links: []
    property var locks: []
    readonly property string look: JSON.stringify([links, locks, width, height])
    renderStrategy: Canvas.Immediate
    onLookChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d")
        ctx.reset()
        ctx.lineJoin = "round"
        ctx.lineCap = "butt"
        const draw = (link, tone, size) => {
            const half = Math.round((link.x1 + link.x2) / 2)
            ctx.strokeStyle = tone
            ctx.lineWidth = size
            ctx.beginPath()
            ctx.moveTo(link.x1, link.y1)
            ctx.lineTo(half, link.y1)
            ctx.lineTo(half, link.y2)
            ctx.lineTo(link.x2, link.y2)
            ctx.stroke()
        }
        // The dead lines first, so that the live ones lie on top
        for (const kind of [0, 1, 2]) {
            for (const link of links) if (link.kind === kind) draw(link, kind === 0 ? Style.C.line : Style.C.ink, kind === 0 ? 5 : 15)
            if (kind > 0) for (const link of links) if (link.kind === kind) draw(link, kind === 2 ? Style.C.yellow : Style.C.white, 6)
        }
        ctx.setLineDash([2, 2])
        ctx.strokeStyle = Style.C.rust
        ctx.lineWidth = 5
        for (const lock of locks) {
            ctx.beginPath()
            ctx.moveTo(lock.x, lock.y1)
            ctx.lineTo(lock.x, lock.y2)
            ctx.stroke()
        }
    }
}
