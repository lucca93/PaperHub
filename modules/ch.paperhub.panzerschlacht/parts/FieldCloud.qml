import QtQuick
import PaperHub 1.0
import "FieldTexture.mjs" as Texture

// Smoke cloud in ink. Half opaque through hatching instead of through transparency, which only looks grey on E-Ink.
// Center at (x, y), reach = radius of the effect in pixels.
Item {
    id: cloud
    property real reach: 140
    property int turns: 2           // remaining turns, the last round is thinner
    property var gaps: []           // Clearings around tanks and walls: [x, y, half width, half height, …] from the center
    readonly property string look: [reach, turns].concat(gaps).join()
    onLookChanged: paper.requestPaint()
    Canvas {
        id: paper
        x: -width / 2; y: -height / 2
        width: Math.ceil(2 * cloud.reach + 44); height: width
        renderStrategy: Canvas.Immediate
        onPaint: {
            const ctx = getContext("2d"), r = cloud.reach, m = width / 2, count = 11, puffs = []
            ctx.reset()
            for (let k = 0; k < count; k++) {
                const a = 2 * Math.PI * (k + 0.35 * Texture.scatter(k, 5)) / count, size = r * (0.3 + 0.1 * Texture.scatter(k, 9))
                puffs.push(m + (r - size + 8) * Math.cos(a), m + (r - size + 8) * Math.sin(a) * 0.94, size)
            }
            puffs.push(m, m, r * 0.72)
            // A single outline around all puffs: overlapping arcs would give holes when clipping.
            // Flatter at the bottom so that the cloud lies on the ground instead of in it.
            const trace = () => {
                ctx.beginPath()
                for (let step = 0; step < 240; step++) {
                    const a = Math.PI * step / 120, dx = Math.cos(a), dy = Math.sin(a)
                    let far = 0
                    for (let k = 0; k < puffs.length; k += 3) {
                        const px = puffs[k] - m, py = puffs[k + 1] - m, along = px * dx + py * dy, off = puffs[k + 2] * puffs[k + 2] - px * px - py * py + along * along
                        if (off >= 0) far = Math.max(far, along + Math.sqrt(off))
                    }
                    ctx.lineTo(m + far * dx, m + far * dy * (dy > 0 ? 0.5 : 1))
                }
                ctx.closePath()
            }
            ctx.lineJoin = "round"
            trace()
            ctx.strokeStyle = Theme.ink
            ctx.lineWidth = 11
            ctx.stroke()
            ctx.save()
            ctx.clip()
            ctx.clearRect(0, 0, width, height)
            // Slanted lines (s + t, height - t). In a clearing only every third one remains.
            const gap = cloud.turns > 1 ? 26 : 36, holes = cloud.gaps, lines = (shift, tone, thick) => {
                ctx.beginPath()
                for (let s = -height + shift, k = 0; s < width; s += gap, k++) {
                    const cuts = []
                    for (let h = 0; h < holes.length && k % 3; h += 4) {
                        const a = holes[h + 2], b = holes[h + 3], u = s - m - holes[h], v = height - m - holes[h + 1]
                        const qa = 1 / (a * a) + 1 / (b * b), qb = u / (a * a) - v / (b * b), root = qb * qb - qa * (u * u / (a * a) + v * v / (b * b) - 1)
                        if (root > 0) cuts.push([(-qb - Math.sqrt(root)) / qa, (-qb + Math.sqrt(root)) / qa])
                    }
                    cuts.sort((p, q) => p[0] - q[0])
                    let from = 0
                    for (const cut of cuts.concat([[height, height]])) {
                        if (cut[0] > from) { ctx.moveTo(s + from, height - from); ctx.lineTo(s + cut[0], height - cut[0]) }
                        from = Math.max(from, cut[1])
                    }
                }
                ctx.strokeStyle = tone
                ctx.lineWidth = thick
                ctx.stroke()
            }
            lines(0, "#ffffff", cloud.turns > 1 ? 10 : 8)
            lines(gap / 2 - 1, "#8a979e", 3)
            ctx.restore()
            // Bulges inside
            ctx.lineCap = "round"
            for (const pass of [["#ffffff", 14], [Theme.ink, 5]]) {
                ctx.beginPath()
                for (let k = 0; k < 6; k++) {
                    const a = 2 * Math.PI * (k + 0.5 * Texture.scatter(k, 31)) / 6, x = m + r * 0.52 * Math.cos(a), y = m + r * (Math.sin(a) > 0 ? 0.22 : 0.5) * Math.sin(a), size = r * (0.13 + 0.07 * Texture.scatter(k, 33))
                    const from = a - 1.2, to = a + 1
                    let bare = false
                    for (let h = 0; h < holes.length; h += 4) {
                        const dx = (x - m - holes[h]) / (holes[h + 2] + size), dy = (y - m - holes[h + 1]) / (holes[h + 3] + size)
                        if (dx * dx + dy * dy < 1) bare = true
                    }
                    if (bare) continue
                    ctx.moveTo(x + size * Math.cos(from), y + size * Math.sin(from))
                    ctx.arc(x, y, size, from, to)
                }
                ctx.strokeStyle = pass[0]
                ctx.lineWidth = pass[1]
                ctx.stroke()
            }
        }
    }
}
