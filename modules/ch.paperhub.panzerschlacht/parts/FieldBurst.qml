import QtQuick
import PaperHub 1.0
import "FieldTexture.mjs" as Texture

// Impact: jagged star with a cross in the middle, so that it stays unambiguous in grayscale too.
// Center at (x, y). reach = radius in pixels.
// Fire, EMP, energy and light in the campaign have outlines of their own: flames, bolts, rings and rays.
Item {
    id: burst
    property real reach: 60
    property string kind: "standard"
    property int number: 0          // different stars of the same shot look different
    readonly property string look: [Math.round(reach), kind, number].join()
    onLookChanged: paper.requestPaint()

    // White edge, ink, colour: that way every shape stands out from every background.
    function outline(ctx, r, fill) {
        const small = r < 34
        ctx.strokeStyle = "#ffffff"
        ctx.lineWidth = small ? 11 : 15
        ctx.stroke()
        ctx.strokeStyle = Theme.ink
        ctx.lineWidth = small ? 7 : 10
        ctx.stroke()
        ctx.fillStyle = fill
        ctx.fill()
    }
    readonly property var others: ({
        brand: (ctx, r, m) => {     // Ring of flames: tongues that all flare upwards
            const tongues = (size, foot) => {
                const count = 5, wide = 2 * size / count
                ctx.beginPath()
                ctx.moveTo(m - size, m + foot)
                for (let k = 0; k < count; k++) {
                    const x = m - size + k * wide, high = size * [0.7, 1.05, 1.3, 0.95, 0.75][k]
                    ctx.quadraticCurveTo(x - wide * 0.1, m - high * 0.35, x + wide * 0.62, m + foot - high - size * 0.25)
                    ctx.quadraticCurveTo(x + wide * 0.72, m - high * 0.2, x + wide, m + foot - size * 0.42)
                }
                ctx.quadraticCurveTo(m + size * 1.02, m + foot, m + size * 0.72, m + foot + size * 0.12)
                ctx.lineTo(m - size * 0.72, m + foot + size * 0.12)
                ctx.closePath()
            }
            tongues(r * 0.92, r * 0.5)
            burst.outline(ctx, r, "#e0301e")
            tongues(r * 0.66, r * 0.46)
            ctx.fillStyle = "#ff8a1c"
            ctx.fill()
            tongues(r * 0.38, r * 0.42)
            ctx.fillStyle = "#ffd83a"
            ctx.fill()
        },
        emp: (ctx, r, m) => {       // jagged ring with a bolt, open inside
            const ring = size => {
                ctx.beginPath()
                for (let k = 0; k < 24; k++) {
                    const a = Math.PI * k / 12, span = size * (k % 2 ? 0.86 : 1.06)
                    if (k) ctx.lineTo(m + span * Math.cos(a), m + span * Math.sin(a))
                    else ctx.moveTo(m + span * Math.cos(a), m + span * Math.sin(a))
                }
                ctx.closePath()
            }
            const band = r < 34 ? 5 : 11
            ring(r * 0.94)
            for (const pass of [["#ffffff", band + 13], [Theme.ink, band + 7], ["#7fd4ee", band]]) { ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1]; ctx.stroke() }
            const k = r * 0.62
            ctx.beginPath()
            ctx.moveTo(m + 0.15 * k, m - k); ctx.lineTo(m - 0.62 * k, m + 0.12 * k); ctx.lineTo(m - 0.08 * k, m + 0.12 * k); ctx.lineTo(m - 0.22 * k, m + k)
            ctx.lineTo(m + 0.62 * k, m - 0.2 * k); ctx.lineTo(m + 0.1 * k, m - 0.2 * k); ctx.lineTo(m + 0.5 * k, m - k); ctx.closePath()
            burst.outline(ctx, r, "#ffd83a")
        },
        energie: (ctx, r, m) => {   // ball in rings with four long points
            const spire = (size, waist) => {
                ctx.beginPath()
                for (let k = 0; k < 8; k++) {
                    const a = Math.PI * k / 4, span = size * (k % 2 ? waist : 1.16)
                    if (k) ctx.lineTo(m + span * Math.cos(a), m + span * Math.sin(a))
                    else ctx.moveTo(m + span * Math.cos(a), m + span * Math.sin(a))
                }
                ctx.closePath()
            }
            const disc = size => { ctx.beginPath(); ctx.arc(m, m, size, 0, 2 * Math.PI) }
            spire(r, 0.5)
            burst.outline(ctx, r, "#b8ecf7")
            disc(r * 0.62)
            burst.outline(ctx, Math.min(r, 33), "#2f9fd0")
            disc(r * 0.4)
            ctx.fillStyle = "#b8ecf7"
            ctx.fill()
            disc(r * 0.2)
            ctx.fillStyle = "#ffffff"
            ctx.fill()
        },
        licht: (ctx, r, m) => {     // sun of free rays, the field stays visible between them
            const rays = r < 34 ? 8 : 16
            for (const pass of [["#ffffff", 15], [Theme.ink, 10], ["#ffd83a", 4]]) {
                ctx.beginPath()
                for (let k = 0; k < rays; k++) {
                    const a = 2 * Math.PI * (k + 0.5) / rays, from = r * 0.46, to = r * (k % 2 ? 0.74 : 0.98)
                    ctx.moveTo(m + from * Math.cos(a), m + from * Math.sin(a))
                    ctx.lineTo(m + to * Math.cos(a), m + to * Math.sin(a))
                }
                ctx.strokeStyle = pass[0]
                ctx.lineWidth = r < 34 ? pass[1] * 0.7 : pass[1]
                ctx.stroke()
            }
            ctx.beginPath()
            ctx.arc(m, m, r * 0.26, 0, 2 * Math.PI)
            burst.outline(ctx, r, "#fff3b0")
        }
    })
    Canvas {
        id: paper
        x: -width / 2; y: -height / 2
        width: 2 * Math.ceil(burst.reach * 1.24 + 10); height: width
        renderStrategy: Canvas.Immediate
        onPaint: {
            const ctx = getContext("2d"), r = burst.reach, m = width / 2, seed = burst.number * 40 + burst.kind.length
            ctx.reset()
            ctx.lineJoin = "round"
            ctx.lineCap = "round"
            if (burst.kind in burst.others) { burst.others[burst.kind](ctx, r, m); return }
            const spikes = r < 34 ? 8 : r < 90 ? 11 : 14
            const star = (size, inner, turn) => {
                ctx.beginPath()
                for (let k = 0; k < 2 * spikes; k++) {
                    const a = Math.PI * (k + turn) / spikes, span = size * (k % 2 ? inner : 0.84 + 0.36 * Texture.scatter(k, seed + 3))
                    const x = m + span * Math.cos(a), y = m + span * Math.sin(a)
                    if (k) ctx.lineTo(x, y)
                    else ctx.moveTo(x, y)
                }
                ctx.closePath()
            }
            const smoke = burst.kind === "rauch"
            const tones = smoke ? ["#c9d2d6", "#e6ebec", "#ffffff"] : ["#e0301e", "#ff8a1c", "#ffd83a"]
            star(r, 0.66, 0)
            ctx.strokeStyle = "#ffffff"
            ctx.lineWidth = r < 34 ? 11 : 15
            ctx.stroke()
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = r < 34 ? 7 : 10
            ctx.stroke()
            ctx.fillStyle = tones[0]
            ctx.fill()
            star(r * 0.76, 0.6, 0.4)
            ctx.fillStyle = tones[1]
            ctx.fill()
            star(r * 0.5, 0.58, 0.9)
            ctx.fillStyle = tones[2]
            ctx.fill()
            if (r >= 60) {      // Ink strokes outwards
                ctx.beginPath()
                for (let k = 0; k < spikes; k++) {
                    const a = Math.PI * (2 * k + 0.5) / spikes, from = r * 0.5, to = r * (0.6 + 0.14 * Texture.scatter(k, seed + 7))
                    ctx.moveTo(m + from * Math.cos(a), m + from * Math.sin(a))
                    ctx.lineTo(m + to * Math.cos(a), m + to * Math.sin(a))
                }
                ctx.strokeStyle = Theme.ink
                ctx.lineWidth = 4
                ctx.stroke()
            }
            const arm = Math.max(8, Math.min(18, r * 0.24))
            ctx.beginPath()
            ctx.moveTo(m - arm, m - arm); ctx.lineTo(m + arm, m + arm)
            ctx.moveTo(m + arm, m - arm); ctx.lineTo(m - arm, m + arm)
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = r < 34 ? 5 : 7
            ctx.stroke()
        }
    }
}
