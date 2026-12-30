import QtQuick
import "style.mjs" as Style

// Row of small signs: filled = achieved, empty = open. The shape states the meaning.
Canvas {
    id: pips
    property int count: 0
    property int total: 5
    property string shape: "punkt"      // "stern" rating, "gefahr" threat, "stufe" quality, "punkt" action points
    property int size: 32
    property bool onDark: false
    readonly property int step: Math.round(size * (shape === "stufe" ? 0.6 : 1.16))
    readonly property string look: [count, total, shape, size, onDark].join()
    width: Math.max(1, step * total)
    height: size
    renderStrategy: Canvas.Immediate
    onLookChanged: requestPaint()
    onPaint: {
        const ctx = getContext("2d"), s = size
        const fill = ({ stern: Style.C.yellow, gefahr: onDark ? Style.C.yellow : Style.C.red, stufe: onDark ? Style.C.yellow : Style.C.ink, punkt: Style.C.yellow })[shape]
        ctx.reset()
        ctx.lineJoin = "miter"
        ctx.lineWidth = Math.max(2.5, s * 0.09)
        ctx.strokeStyle = onDark ? Style.C.sandLight : Style.C.ink
        ctx.fillStyle = fill
        const m = ctx.lineWidth / 2 + 0.5
        for (let i = 0; i < total; i++) {
            const x = i * step
            ctx.beginPath()
            if (shape === "stern") {
                for (let k = 0; k < 10; k++) {
                    const r = k % 2 ? s * 0.2 : s * 0.46, a = k * Math.PI / 5
                    ctx.lineTo(x + s / 2 + r * Math.sin(a), s * 0.53 - r * Math.cos(a))
                }
            } else if (shape === "gefahr") {
                ctx.moveTo(x + s / 2, m); ctx.lineTo(x + s - m, s - m); ctx.lineTo(x + m, s - m)
            } else if (shape === "stufe") {     // rising columns
                const high = (s - 2 * m) * (0.4 + 0.6 * i / Math.max(1, total - 1))
                ctx.rect(x + m, s - m - high, step - 2 * m - 3, high)
            } else ctx.arc(x + s / 2, s / 2, s / 2 - m - 1, 0, 2 * Math.PI)
            ctx.closePath()
            if (i < count) ctx.fill()
            ctx.stroke()
        }
    }
}
