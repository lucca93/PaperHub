import QtQuick
import "style.mjs" as Style

// Gauge bar. from >= 0 shows a change: gain solid and set off, loss hatched.
// mark >= 0 draws a limit line, whatever lies above it appears hatched as overload.
Canvas {
    id: bar
    property real share: 0              // 0 to 1
    property real from: -1
    property real mark: -1
    property color tone: Style.C.olive
    readonly property string look: [share, from, mark, tone, width, height].join()
    implicitWidth: 320
    implicitHeight: 28
    renderStrategy: Canvas.Immediate
    onLookChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d"), w = width, h = height
        const at = value => Math.round(Math.max(0, Math.min(1, value)) * w)
        const hatch = (a, b) => {
            if (b - a < 2) return
            ctx.save()
            ctx.beginPath(); ctx.rect(a, 0, b - a, h); ctx.clip()
            ctx.strokeStyle = Style.C.red
            ctx.lineWidth = 5
            for (let x = a - h; x < b; x += 13) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke() }
            ctx.restore()
        }
        const end = at(share), old = from < 0 ? end : at(from), limit = mark < 0 ? w : at(mark)
        ctx.reset()
        ctx.fillStyle = Style.C.white
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = tone
        ctx.fillRect(0, 0, Math.min(end, old, limit), h)
        if (end > old) {
            ctx.fillStyle = Style.C.green
            ctx.fillRect(old, 0, end - old, h)
            ctx.fillStyle = Style.C.white
            ctx.fillRect(old - 3, 0, 6, h)
        } else hatch(end, old)
        if (end > limit) hatch(limit, end)
        ctx.fillStyle = Style.C.ink
        if (mark < 0) for (const quarter of [0.25, 0.5, 0.75]) ctx.fillRect(at(quarter) - 1, h - 9, 2, 9)
        if (mark >= 0) ctx.fillRect(limit - 3, 0, 6, h)
        ctx.strokeStyle = Style.C.ink
        ctx.lineWidth = 3
        ctx.strokeRect(1.5, 1.5, w - 3, h - 3)
    }
}
