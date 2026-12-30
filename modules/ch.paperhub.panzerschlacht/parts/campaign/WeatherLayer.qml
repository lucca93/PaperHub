import QtQuick

// Weather over the field, 2160 × 1040. A still picture: it is painted once, afterwards anew only when the
// wind changes sides. Place: above landscape and terrain, below tanks, preview, trajectory and labels.
// Every weather has a shape of its own, so that it stays recognizable even without colour.
// Set land and surface before weather or together with it, otherwise it is painted twice unnecessarily.
Item {
    id: layer
    property string weather: "klar"
    property string land: ""        // Background: clouds and moon cover its sun
    property var surface: null      // Surface at the start from terrainpaint.surfaceOf(). Neither rain nor snow falls below it
    property real wind: 0           // Sign as in the rules: slanted strokes point to where it is blowing
    readonly property bool drawn: weather in painters
    property bool west: false       // Blowing direction left. In calm conditions the last direction stays
    onWindChanged: if (wind !== 0) west = wind < 0

    width: 2160
    height: 1040

    Canvas {
        id: sheet
        width: layer.drawn ? layer.width : 0; height: layer.drawn ? layer.height : 0      // even invisible, the area otherwise occupies 9 MB
        visible: layer.drawn
        renderStrategy: Canvas.Immediate
        renderTarget: Canvas.Image
        onPaint: {
            const ctx = getContext("2d")
            ctx.reset()
            if (!layer.drawn) return
            ctx.lineCap = ctx.lineJoin = "round"
            layer.seed = 7
            ctx.save()
            layer.painters[layer.weather](ctx)
            ctx.restore()
        }
    }
    onWeatherChanged: sheet.requestPaint()
    onLandChanged: sheet.requestPaint()
    onSurfaceChanged: sheet.requestPaint()
    onWestChanged: if (!["nacht", "nebel"].includes(weather)) sheet.requestPaint()

    // Sun of the backgrounds [x, y, radius], in the Arctic the moon. On the moon none shines.
    readonly property var suns: ({ alpen: [505, 205, 128], arktis: [1448, 90, 62], wueste: [1230, 236, 176], stadt: [980, 250, 104], vulkan: [1790, 210, 78], fjord: [990, 186, 60], wald: [1290, 232, 112], ruinen: [1330, 214, 92], mond: null, huegel: [1810, 132, 0] })

    // --- Painting ----------------------------------------------------------------

    property int seed: 7
    function random(low, high) {        // fixed sequence, every picture looks the same
        seed = (seed * 16807) % 2147483647
        return low + (high - low) * seed / 2147483647
    }
    function veil(ctx, color, alpha) {
        ctx.globalAlpha = alpha
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 2160, 1040)
        ctx.globalAlpha = 1
    }
    // From here on only paint above the ground, mirrored for west wind
    function sky(ctx, turn) {
        if (surface && surface.length) {
            const step = 2160 / surface.length
            ctx.beginPath()
            ctx.moveTo(-10, -30)
            ctx.lineTo(-10, 2 * surface[0][0])
            for (let i = 0; i < surface.length; i++) ctx.lineTo((i + 0.5) * step, 2 * surface[i][0])
            ctx.lineTo(2170, 2 * surface[surface.length - 1][0])
            ctx.lineTo(2170, -30)
            ctx.closePath()
            ctx.clip()
        }
        if (turn && west) { ctx.translate(2160, 0); ctx.scale(-1, 1) }
    }
    // Single cloud in front of the sun
    function shroud(ctx, fill, shade, ink) {
        const sun = suns[land]
        if (!sun || sun[2] === 0) return
        const x = west ? 2160 - sun[0] : sun[0], y = sun[1], r = sun[2] + 18, w = 1.75 * r
        const shape = s => {
            ctx.beginPath()
            ctx.moveTo(x - w * s, y + r * 0.86)
            ctx.bezierCurveTo(x - w * 1.36 * s, y + r * 0.3, x - w * 1.05 * s, y - r * 0.5, x - w * 0.6 * s, y - r * 0.4 * s)
            ctx.bezierCurveTo(x - w * 0.55 * s, y - r * 1.35 * s, x + w * 0.2 * s, y - r * 1.5 * s, x + w * 0.32 * s, y - r * 0.72 * s)
            ctx.bezierCurveTo(x + w * 0.85 * s, y - r * 1.1 * s, x + w * 1.2 * s, y - r * 0.2, x + w * 0.95 * s, y + r * 0.1)
            ctx.bezierCurveTo(x + w * 1.35 * s, y + r * 0.4, x + w * 1.2 * s, y + r * 0.86, x + w * 0.9 * s, y + r * 0.86)
            ctx.closePath()
        }
        shape(1)
        ctx.fillStyle = shade; ctx.fill()
        ctx.save()
        ctx.clip()
        ctx.translate(-0.08 * r, -0.34 * r)
        shape(1)
        ctx.fillStyle = fill; ctx.fill()
        ctx.restore()
        shape(1)
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke()
    }
    // Stroke with a light halo: readable on a bright sky and on dark earth
    function twice(ctx, path, halo, wide, color, thin) {
        ctx.beginPath()
        path()
        ctx.strokeStyle = halo
        ctx.lineWidth = wide
        ctx.stroke()
        ctx.strokeStyle = color
        ctx.lineWidth = thin
        ctx.stroke()
    }
    // Many short strokes [x, y, x, y, …]. Each on its own: in a shared path Qt needs several times as long.
    function dashes(ctx, list, color, thin) {
        ctx.strokeStyle = color
        ctx.lineWidth = thin
        for (const q of list) {
            ctx.beginPath()
            ctx.moveTo(q[0], q[1])
            for (let i = 2; i < q.length; i += 2) ctx.lineTo(q[i], q[i + 1])
            ctx.stroke()
        }
    }
    // Evenly scattered places: one per cell of a grid, offset within it
    function scatter(across, down, visit) {
        for (let r = 0; r < down; r++) for (let c = 0; c < across; c++) {
            visit((c + (r % 2 ? 0.75 : 0.25) + random(-0.28, 0.28)) * 2160 / across, (r + 0.5 + random(-0.34, 0.34)) * 1040 / down, c, r)
        }
    }
    // Gust that curls up at the end. up: upwards
    function gust(ctx, x, y, length, curl, up) {
        const s = up ? -1 : 1
        ctx.moveTo(x, y)
        ctx.bezierCurveTo(x + length * 0.3, y - 16 * s, x + length * 0.6, y + 14 * s, x + length, y)
        ctx.bezierCurveTo(x + length + curl * 1.5, y - 2 * s, x + length + curl * 1.5, y + 2.1 * curl * s, x + length + curl * 0.1, y + 1.9 * curl * s)
        ctx.bezierCurveTo(x + length - curl * 0.8, y + 1.75 * curl * s, x + length - curl * 0.5, y + 0.8 * curl * s, x + length + curl * 0.3, y + 1.05 * curl * s)
    }
    // Cloud cover at the top edge
    function ceiling(ctx, depth, fill, shade, ink) {
        const edge = shift => {
            let x = -40
            ctx.moveTo(x, -20)
            ctx.lineTo(x, depth * 0.6 + shift)
            for (let k = 0; x < 2200; k++) {
                const w = 118 + 70 * ((k * 37) % 11) / 11, drop = depth * (0.62 + 0.38 * ((k * 53) % 13) / 13) + shift
                ctx.bezierCurveTo(x + w * 0.08, drop + depth * 0.42, x + w * 0.92, drop + depth * 0.42, x + w, drop - depth * 0.12)
                x += w
            }
            ctx.lineTo(x, -20)
            ctx.closePath()
        }
        ctx.beginPath(); edge(0)
        ctx.fillStyle = shade
        ctx.fill()
        ctx.strokeStyle = ink
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.beginPath(); edge(-depth * 0.4)
        ctx.fillStyle = fill
        ctx.fill()
    }
    // Slanted strokes. lean: distance to the right per pixel of fall
    function slants(across, down, length, lean, low) {
        const list = []
        scatter(across, down, (x, y) => {
            if (y < low) return
            const l = length * random(0.65, 1.2)
            list.push([x, y, x + lean * l, y + l])
        })
        return list
    }
    function leaf(ctx, x, y, size, turn) {
        const c = Math.cos(turn) * size, s = Math.sin(turn) * size
        ctx.moveTo(x - c, y - s)
        ctx.quadraticCurveTo(x - 0.8 * s, y + 0.8 * c, x + c, y + s)
        ctx.quadraticCurveTo(x + 0.8 * s, y - 0.8 * c, x - c, y - s)
        ctx.moveTo(x - 1.5 * c, y - 1.5 * s)
        ctx.lineTo(x - c, y - s)
    }
    function leaves(ctx, list, tone) {
        ctx.beginPath()
        for (const q of list) leaf(ctx, q[0], q[1], q[2], q[3])
        ctx.fillStyle = tone
        ctx.fill()
        ctx.strokeStyle = "#3A4A3C"
        ctx.lineWidth = 3
        ctx.stroke()
    }

    readonly property var painters: ({
        wind: ctx => {
            sky(ctx, true)
            twice(ctx, () => {
                for (const g of [[90, 150, 420, 34, 1], [700, 92, 520, 42, 0], [1420, 176, 460, 36, 1], [260, 300, 360, 28, 0], [1060, 290, 400, 32, 1], [1690, 330, 300, 26, 0]]) gust(ctx, g[0], g[1], g[2], g[3], g[4] === 1)
                for (const g of [[180, 186, 250], [820, 134, 300], [1530, 214, 240], [330, 262, 190], [1150, 330, 230], [560, 214, 130], [1360, 108, 110], [1760, 292, 170]]) { ctx.moveTo(g[0], g[1]); ctx.quadraticCurveTo(g[0] + g[2] / 2, g[1] - 10, g[0] + g[2], g[1]) }
            }, "#FFFFFF", 13, "#4E7C93", 5)
            leaves(ctx, [[600, 262, 15, 0.4], [1010, 190, 13, -0.6], [1330, 372, 16, 0.2], [1960, 214, 14, -0.3], [140, 392, 13, 0.7], [1620, 104, 12, 0.5]], "#C98B2E")
        },
        sturm: ctx => {
            veil(ctx, "#2F4452", 0.24)
            sky(ctx, true)
            shroud(ctx, "#93A3AD", "#687B87", "#24363F")
            ceiling(ctx, 96, "#7F909B", "#566975", "#24363F")
            const drops = slants(22, 9, 46, 1.35, 140)
            dashes(ctx, drops, "#E8EEF1", 6)
            dashes(ctx, drops, "#3C5868", 3)
            twice(ctx, () => { for (const g of [[120, 236, 520, 44, 1], [840, 262, 600, 50, 0], [1500, 330, 420, 40, 1]]) gust(ctx, g[0], g[1], g[2], g[3], g[4] === 1) }, "#FFFFFF", 15, "#2F4A59", 6)
            // A bolt of lightning, off center
            ctx.beginPath()
            const bolt = [[1716, 128], [1654, 232], [1692, 232], [1640, 338], [1752, 206], [1708, 206], [1762, 128]]
            for (let k = 0; k < bolt.length; k++) ctx.lineTo(bolt[k][0], bolt[k][1])
            ctx.closePath()
            ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 15; ctx.stroke()
            ctx.strokeStyle = "#24363F"; ctx.lineWidth = 7; ctx.stroke()
            ctx.fillStyle = "#FFD64A"; ctx.fill()
            leaves(ctx, [[420, 396, 17, 0.7], [760, 168, 15, 0.3], [1180, 408, 18, 0.9], [1960, 270, 16, 0.5]], "#8E7A3E")
        },
        nebel: ctx => {
            veil(ctx, "#EEF3F3", 0.38)
            // Banks with a wavy upper edge, denser towards the bottom
            for (const b of [[-60, 236, 900, 40, 0.5], [1010, 196, 1010, 44, 0.45], [380, 352, 1240, 52, 0.55], [-80, 488, 1130, 60, 0.6], [1180, 470, 1060, 56, 0.6], [260, 628, 1560, 62, 0.62], [-60, 780, 1000, 56, 0.6], [1120, 800, 1100, 58, 0.6]]) {
                const x = b[0], y = b[1], w = b[2], h = b[3]
                ctx.beginPath()
                ctx.moveTo(x, y)
                for (let k = 0; k < 6; k++) ctx.quadraticCurveTo(x + (k + 0.5) * w / 6, y - h * (k % 2 ? 0.55 : 1), x + (k + 1) * w / 6, y - (k === 5 ? 0 : h * 0.18))
                ctx.quadraticCurveTo(x + w * 0.96, y + h * 0.62, x + w * 0.8, y + h * 0.56)
                ctx.lineTo(x + w * 0.16, y + h * 0.56)
                ctx.quadraticCurveTo(x + w * 0.02, y + h * 0.6, x, y)
                ctx.globalAlpha = b[4]
                ctx.fillStyle = "#FFFFFF"
                ctx.fill()
                ctx.globalAlpha = 1
                ctx.strokeStyle = "#8FA3A8"
                ctx.lineWidth = 3
                ctx.beginPath()
                for (let k = 0; k < 3; k++) { const at = x + w * (0.12 + 0.27 * k + 0.05 * (k % 2)), low = y + h * (0.02 + 0.2 * k); ctx.moveTo(at, low); ctx.quadraticCurveTo(at + w * 0.1, low - 9, at + w * 0.21, low) }
                ctx.stroke()
            }
        },
        regen: ctx => {
            veil(ctx, "#3E6176", 0.14)
            sky(ctx, true)
            shroud(ctx, "#D6DFE4", "#A9BAC4", "#53707F")
            ceiling(ctx, 66, "#C9D4DA", "#9DB0BB", "#53707F")
            const drops = slants(30, 11, 40, 0.42, 96)
            dashes(ctx, drops, "#FFFFFF", 7)
            dashes(ctx, drops, "#2F7395", 3.6)
        },
        schnee: ctx => {
            veil(ctx, "#E8F2F8", 0.24)
            sky(ctx, true)
            if (land !== "arktis") shroud(ctx, "#F4F8FA", "#C8D8E2", "#7D9BAE")
            const list = [], stars = [], rays = []
            const discs = (color, more) => { ctx.fillStyle = color; for (const q of list) { ctx.beginPath(); ctx.arc(q[0], q[1], q[2] + more, 0, 6.2832); ctx.fill() } }
            scatter(24, 12, (x, y, c, r) => { if ((c * 5 + r * 3) % 11 === 0) stars.push([x, y, random(16, 21), random(0, 1)]); else list.push([x, y, random(4, 7.5)]) })
            discs("#6E93AB", 2.6)
            discs("#FFFFFF", 0)
            for (const q of stars) for (let k = 0; k < 6; k++) {
                const a = q[3] + k * 1.0472, c = Math.cos(a) * q[2], s = Math.sin(a) * q[2]
                rays.push([q[0], q[1], q[0] + c, q[1] + s])
                rays.push([q[0] + 0.94 * c - 0.3 * s, q[1] + 0.94 * s + 0.3 * c, q[0] + 0.6 * c, q[1] + 0.6 * s, q[0] + 0.94 * c + 0.3 * s, q[1] + 0.94 * s - 0.3 * c])
            }
            dashes(ctx, rays, "#6E93AB", 9)
            dashes(ctx, rays, "#FFFFFF", 4.5)
        },
        sandsturm: ctx => {
            veil(ctx, "#D9A650", 0.42)
            sky(ctx, true)
            // Drifts, with coarse sand blowing in between
            for (const b of [[-80, 120, 1300, 46], [820, 230, 1460, 58], [-120, 372, 1500, 60], [900, 520, 1400, 56], [-60, 660, 1240, 50], [1000, 800, 1300, 54]]) {
                ctx.beginPath()
                ctx.moveTo(b[0], b[1])
                ctx.bezierCurveTo(b[0] + b[2] * 0.3, b[1] - b[3] * 1.5, b[0] + b[2] * 0.6, b[1] + b[3] * 0.8, b[0] + b[2], b[1] - b[3] * 0.4)
                ctx.bezierCurveTo(b[0] + b[2] * 0.7, b[1] + b[3] * 1.7, b[0] + b[2] * 0.3, b[1] - b[3] * 0.2, b[0], b[1])
                ctx.globalAlpha = 0.5
                ctx.fillStyle = "#F0CC86"
                ctx.fill()
                ctx.globalAlpha = 1
                ctx.beginPath()
                ctx.moveTo(b[0] + b[2] * 0.1, b[1] - b[3] * 0.24)
                ctx.bezierCurveTo(b[0] + b[2] * 0.34, b[1] - b[3] * 0.95, b[0] + b[2] * 0.6, b[1] + b[3] * 0.55, b[0] + b[2] * 0.84, b[1] - b[3] * 0.05)
                ctx.strokeStyle = "#A06F28"
                ctx.lineWidth = 4
                ctx.stroke()
            }
            const grains = []
            scatter(26, 15, (x, y, c, r) => grains.push([x, y, x + ((c + r) % 3 ? 5 : 30), y + ((c + r) % 3 ? 0 : -3)]))
            dashes(ctx, grains, "#7C5218", 6)
        },
        nacht: ctx => {
            veil(ctx, "#14284E", 0.56)
            sky(ctx, false)
            // The moon with its halo stands where the sun is otherwise in the picture. Stars only in the upper quarter.
            const moon = land in suns ? suns[land] : [1810, 132, 0]
            if (moon) {
                const x = moon[0], y = moon[1], halo = Math.max(94, moon[2] + 5)
                ctx.beginPath(); ctx.arc(x, y, halo, 0, 6.2832); ctx.fillStyle = "#8089A0"; ctx.fill()
                ctx.beginPath()
                ctx.arc(x, y, 62, -1.9, 2.2)
                ctx.bezierCurveTo(x + 30, y + 36, x + 34, y - 36, x + 62 * Math.cos(-1.9), y + 62 * Math.sin(-1.9))
                ctx.closePath()
                ctx.fillStyle = "#FFE9A0"; ctx.fill()
                ctx.strokeStyle = "#0B2436"; ctx.lineWidth = 5; ctx.stroke()
            }
            ctx.beginPath()
            scatter(17, 7, (x, y, c, r) => {
                y = y * 0.29 + 14
                if (moon && Math.abs(x - moon[0]) < Math.max(94, moon[2]) + 24) return
                const big = (c * 3 + r * 5) % 9 === 0, q = big ? 15 : 4.6
                if (!big) { ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, 6.2832); return }
                ctx.moveTo(x, y - q); ctx.quadraticCurveTo(x + 2, y - 2, x + q, y); ctx.quadraticCurveTo(x + 2, y + 2, x, y + q); ctx.quadraticCurveTo(x - 2, y + 2, x - q, y); ctx.quadraticCurveTo(x - 2, y - 2, x, y - q)
            })
            ctx.fillStyle = "#FFF6DC"
            ctx.fill()
        },
        asche: ctx => {
            veil(ctx, "#5B4650", 0.24)
            sky(ctx, true)
            shroud(ctx, "#A3939C", "#7C6A74", "#3A2C36")
            ceiling(ctx, 82, "#8D7D86", "#6A5862", "#3A2C36")
            const flake = (x, y, s, turn, wide) => {
                ctx.beginPath()
                for (let k = 0; k < 6; k++) {
                    const a = turn + k * 1.0472, q = s * (k % 2 ? 0.72 : 0.95), px = x + q * wide * Math.cos(a), py = y + q * Math.sin(a) * 0.8
                    if (k) ctx.lineTo(px, py)
                    else ctx.moveTo(px, py)
                }
                ctx.closePath()
            }
            const dark = [], glow = []
            scatter(25, 12, (x, y, c, r) => { if (y > 116) ((c * 7 + r * 4) % 13 === 0 ? glow : dark).push([x, y, random(6, 13), random(0, 6)]) })
            const flakes = (list, wide, rim, thick, tone) => {
                ctx.strokeStyle = rim; ctx.lineWidth = thick
                for (const q of list) { flake(q[0], q[1], q[2], q[3], wide); ctx.stroke() }
                ctx.fillStyle = tone
                for (const q of list) { flake(q[0], q[1], q[2], q[3], wide); ctx.fill() }
            }
            flakes(dark, 1.2, "#E9DFE2", 5, "#3F343C")
            flakes(glow, 1, "#5A1E10", 6, "#FF9A3C")
        }
    })
}
