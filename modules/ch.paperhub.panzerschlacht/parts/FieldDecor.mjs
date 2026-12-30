// Decorations of the surface: trees, cacti, lanterns and more, drawn onto the terrain tile.
//
//   decorReach(d)                    half width in world units, so that every touched tile paints along
//   paintDecor(ctx, d, c, land)      d = { kind, x, y, scale }, c = colours from terrainpaint
// Drawing is done in pixels around the foot point (0, 0), y negative upwards, at scale 1.
// Projectiles fly through decorations. That is why lines and surfaces are paler than on the terrain:
// only what is solid has the strong dark contour.

import { blend } from "FieldTexture.mjs"

const LINE = 0.42, AREA = 0.2   // Share of sky in lines and surfaces
let haze = { sky: "", ink: "", tones: {} }
function tint(tone) {
    if (!haze.tones[tone]) haze.tones[tone] = blend(tone, haze.sky, tone === haze.ink ? LINE : AREA)
    return haze.tones[tone]
}

const REACH = { tanne: 22, laubbaum: 26, strauch: 18, gras: 14, stein: 18, kaktus: 18, laterne: 16, fass: 14, zaun: 12,
                eisblock: 20, totholz: 22, dampf: 20, sonde: 26, fahne: 20, fluegel: 46,
                farn: 18, pilze: 15, stumpf: 17, jungtanne: 14, krone: 44, truemmer: 22, schild: 17, balken: 24 }

export function decorReach(d) {
    return (REACH[d.kind] || 20) * Math.max(0.5, Number(d.scale) || 1) + 4
}
function twist(x, k) {
    const h = Math.imul(Math.round(x) * 31 + k, 2654435761) >>> 0
    return (h % 1009) / 1009
}
function shape(ctx, points, fill, width, ink) {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let k = 2; k < points.length; k += 2) ctx.lineTo(points[k], points[k + 1])
    ctx.closePath()
    paint(ctx, fill, width, ink)
}
function paint(ctx, fill, width, ink) {
    if (fill) { ctx.fillStyle = tint(fill); ctx.fill() }
    if (width) { ctx.strokeStyle = tint(ink); ctx.lineWidth = width; ctx.stroke() }
}
function marks(ctx, points, tone, width) {
    ctx.beginPath()
    for (let k = 0; k < points.length; k += 4) {
        ctx.moveTo(points[k], points[k + 1])
        ctx.lineTo(points[k + 2], points[k + 3])
    }
    ctx.strokeStyle = tint(tone)
    ctx.lineWidth = width
    ctx.stroke()
}
// Puffs of foliage or smoke from arcs, outlined once, therefore without inner lines
function puffs(ctx, list, fill, width, ink) {
    ctx.beginPath()
    for (let k = 0; k < list.length; k += 3) { ctx.moveTo(list[k] + list[k + 2], list[k + 1]); ctx.arc(list[k], list[k + 1], list[k + 2], 0, 6.2832) }
    ctx.strokeStyle = tint(ink)
    ctx.lineWidth = 2 * width
    ctx.stroke()
    ctx.fillStyle = tint(fill)
    ctx.fill()
}

const DRAW = {
    tanne(ctx, c, land, r) {
        const green = land === "arktis" ? "#4f8a78" : land === "fjord" ? "#2f7a56" : land === "wald" ? "#2c7550" : "#3f8a4a", dark = land === "wald" ? "#174a3a" : "#205a40", snow = land === "arktis"
        shape(ctx, [-5, 4, -4, -16, 4, -16, 5, 4], "#7a5030", 3.5, c.ink)
        const tiers = [[34, -12, -48], [28, -36, -72], [20, -60, -98]]
        for (const t of tiers) {
            const w = t[0], low = t[1], top = t[2]
            shape(ctx, [-w, low, -w * 0.45, low - 13, -w * 0.62, low - 13, 0, top, w * 0.62, low - 13, w * 0.45, low - 13, w, low, w * 0.4, low + 4, 0, low - 2, -w * 0.4, low + 4], green, 4, c.ink)
            shape(ctx, [2, top + 9, w * 0.5, low - 12, w * 0.4, low - 10, w - 7, low - 2, w * 0.4, low, 3, low - 6], dark, 0, c.ink)
            if (snow) shape(ctx, [0, top + 2, -w * 0.55, low - 15, -w * 0.3, low - 19, -w * 0.12, low - 14, 3, low - 21], "#ffffff", 0, c.ink)
        }
        if (r > 0.5) marks(ctx, [-20, -20, -13, -23, -16, -44, -10, -47], c.ink, 2.5)
    },
    laubbaum(ctx, c, land, r) {
        shape(ctx, [-7, 5, -4, -22, -14, -40, -9, -43, 0, -30, 8, -44, 13, -40, 5, -22, 8, 5], "#8a5a34", 3.5, c.ink)
        const crown = [-20, -52, 19, 20, -54, 18, -2, -74, 23, 0, -48, 18]
        puffs(ctx, crown, "#5fae3c", 4, c.ink)
        ctx.beginPath()     // Shadow at the bottom right
        ctx.moveTo(-14, -34); ctx.quadraticCurveTo(8, -40, 16, -58); ctx.quadraticCurveTo(24, -70, 20, -82)
        ctx.quadraticCurveTo(38, -66, 36, -50); ctx.quadraticCurveTo(28, -34, 16, -37); ctx.quadraticCurveTo(0, -26, -14, -34)
        ctx.closePath()
        paint(ctx, "#36813a", 0, c.ink)
        marks(ctx, [-28, -56, -20, -61, -14, -78, -6, -84, -22, -48, -15, -50, 6, -66, 11, -71], c.ink, 2.5)
        if (r > 0.55) {
            ctx.beginPath()
            for (const p of [[-16, -66], [4, -56], [-4, -84], [22, -52], [-24, -46]]) { ctx.moveTo(p[0] + 4, p[1]); ctx.arc(p[0], p[1], 4, 0, 6.2832) }
            paint(ctx, "#e2492f", 2, c.ink)
        }
    },
    strauch(ctx, c, land) {
        const dry = land === "wueste" || land === "stadt" || land === "ruinen"
        puffs(ctx, [-14, -7, 11, 2, -14, 14, 17, -6, 10, 3, -3, 9], dry ? "#a8a04c" : "#5c9f42", 3.5, c.ink)
        marks(ctx, [-18, -8, -11, -13, -2, -14, 6, -21, 12, -7, 18, -12, 2, -6, 8, -9], c.ink, 2.5)
    },
    gras(ctx, c) {
        const blades = [-16, 2, -23, -16, -10, 2, -12, -25, -3, 2, 0, -30, 4, 2, 10, -24, 11, 2, 21, -17]
        marks(ctx, blades, c.ink, 6)
        marks(ctx, blades, c.soilTop, 2.5)
    },
    stein(ctx, c, land, r) {
        const big = 0.72 + 0.35 * r
        shape(ctx, [-28 * big, 5, -25 * big, -12, -10 * big, -25 * big, 9 * big, -22 * big, 24 * big, -9, 29 * big, 5], c.rock, 4, c.ink)
        shape(ctx, [-20 * big, -11, -9 * big, -20 * big, 6 * big, -18 * big, -2, -9], c.rockLight, 0, c.ink)
        shape(ctx, [8 * big, -17 * big, 20 * big, -7, 24 * big, 3, 6, 3], c.rockShade, 0, c.ink)
        marks(ctx, [-2, -9, 6 * big, -20 * big, -2, -9, 6, 4, 14, -2, 20, -5, 12, 3, 19, 0], c.ink, 2.5)
    },
    kaktus(ctx, c, land, r) {
        const arms = r > 0.5 ? [[-24, -34, -58], [22, -26, -50]] : [[-22, -24, -48], [24, -38, -66]]
        const stroke = (tone, width) => {
            ctx.beginPath()
            ctx.moveTo(0, 4); ctx.lineTo(0, -78)
            for (const a of arms) { ctx.moveTo(0, a[1]); ctx.lineTo(a[0] * 0.7, a[1]); ctx.quadraticCurveTo(a[0], a[1], a[0], a[1] - 8); ctx.lineTo(a[0], a[2]) }
            ctx.strokeStyle = tint(tone)
            ctx.lineWidth = width
            ctx.stroke()
        }
        stroke(c.ink, 24)
        stroke("#4d9a52", 16)
        marks(ctx, [-3, -4, -3, -76, 4, -8, 4, -74, arms[0][0], arms[0][1] - 10, arms[0][0], arms[0][2], arms[1][0], arms[1][1] - 10, arms[1][0], arms[1][2]], "#2c6b40", 2.5)
        shape(ctx, [-7, -87, 0, -97, 7, -87, 0, -84], "#e8567a", 2.5, c.ink)
    },
    laterne(ctx, c) {
        shape(ctx, [-9, 4, -6, -8, 6, -8, 9, 4], "#5a666e", 3, c.ink)
        marks(ctx, [0, -8, 0, -96, 0, -96, 22, -100], c.ink, 7)
        marks(ctx, [0, -10, 0, -94], "#8d9aa2", 2)
        shape(ctx, [10, -100, 32, -104, 36, -92, 8, -88], "#5a666e", 3, c.ink)
        shape(ctx, [13, -87, 32, -90, 30, -83, 16, -81], "#ffd34a", 2.5, c.ink)
    },
    fass(ctx, c, land, r) {
        const barrel = (x, y, tone) => {
            shape(ctx, [x - 13, y - 34, x + 13, y - 34, x + 14, y - 17, x + 13, y, x - 13, y, x - 14, y - 17], tone, 3.5, c.ink)
            marks(ctx, [x - 13, y - 24, x + 13, y - 24, x - 13, y - 10, x + 13, y - 10], c.ink, 2.5)
            marks(ctx, [x - 7, y - 31, x - 7, y - 27, x - 8, y - 20, x - 8, y - 14], "#ffffff", 3)
        }
        barrel(-12, 3, "#d8703a")
        barrel(15, 4, r > 0.5 ? "#e0b03c" : "#4a93a0")
    },
    zaun(ctx, c, land) {
        const wire = land === "stadt", wood = wire ? "#98a2a6" : "#c08a50"
        for (const rail of [-25, -12]) shape(ctx, [-18, rail, 18, rail + 1, 18, rail + 7, -18, rail + 6], wood, 2.5, c.ink)
        for (const x of [-10, 10]) shape(ctx, [x - 4, 5, x - 4, -30, x, -36, x + 4, -30, x + 4, 5], wood, 2.5, c.ink)
    },
    eisblock(ctx, c, land, r) {
        const h = 40 + 16 * r
        shape(ctx, [-26, 5, -22, -h * 0.55, -8, -h, 5, -h * 0.72, 16, -h * 0.84, 27, -h * 0.3, 30, 5], c.ice, 4, c.ink)
        shape(ctx, [-19, -h * 0.5, -8, -h + 7, -3, -h * 0.6, -12, 2, -21, 2], "#ffffff", 0, c.ink)
        shape(ctx, [14, -h * 0.72, 23, -h * 0.28, 26, 3, 12, 3], c.iceDark, 0, c.ink)
        marks(ctx, [5, -h * 0.7, 2, -h * 0.3, 2, -h * 0.3, 10, 2, -8, -h + 8, -4, -h * 0.55], c.ink, 2.5)
    },
    totholz(ctx, c, land, r) {
        const side = r > 0.5 ? 1 : -1
        const limbs = [0, 4, 2 * side, -34, 2 * side, -34, -4 * side, -66, 2 * side, -30, 22 * side, -52, 22 * side, -52, 24 * side, -70, 14 * side, -44, 32 * side, -46, 0, -44, -20 * side, -58, -20 * side, -58, -24 * side, -72, -4 * side, -66, 6 * side, -82]
        marks(ctx, limbs, c.ink, 8)
        marks(ctx, limbs, "#8d7c78", 2.5)
        shape(ctx, [-10, 5, -5, -20, 5, -20, 10, 5], "#6e5d5c", 3.5, c.ink)
    },
    dampf(ctx, c) {
        shape(ctx, [-22, 5, -10, -13, 10, -13, 22, 5], c.rock, 3.5, c.ink)
        puffs(ctx, [0, -21, 7, 5, -31, 9, -3, -44, 12, 9, -55, 13, -5, -68, 14, 11, -80, 13, 24, -72, 8, -17, -60, 8], "#fff6ea", 3, c.ink)
        ctx.beginPath()
        ctx.arc(-3, -46, 8, 2.2, 4.4)
        ctx.moveTo(16, -76); ctx.arc(9, -76, 8, 0.2, 2)
        paint(ctx, "", 2.5, c.ink)
    },
    sonde(ctx, c) {
        marks(ctx, [-20, -26, -34, 4, 20, -26, 34, 4, -6, -26, -10, 3, 6, -26, 10, 3], c.ink, 5)
        marks(ctx, [-40, 4, -28, 4, 28, 4, 40, 4], c.ink, 6)
        shape(ctx, [-26, -26, -20, -50, 20, -50, 26, -26], "#e8b23c", 4, c.ink)
        marks(ctx, [-18, -30, -12, -46, -6, -30, 0, -46, 6, -30, 12, -46], "#a87418", 3)
        marks(ctx, [8, -50, 8, -70], c.ink, 5)
        ctx.beginPath()
        ctx.moveTo(-10, -80); ctx.quadraticCurveTo(8, -56, 30, -78); ctx.closePath()
        paint(ctx, "#ffffff", 3.5, c.ink)
        shape(ctx, [-46, -46, -28, -44, -28, -34, -46, -36], "#3f7fb4", 3, c.ink)
    },
    fahne(ctx, c) {
        marks(ctx, [0, 4, 0, -84], c.ink, 7)
        marks(ctx, [0, 2, 0, -82], "#e4e8ea", 2)
        shape(ctx, [3, -84, 38, -80, 30, -68, 38, -56, 3, -56], "#e2703a", 3.5, c.ink)
        marks(ctx, [10, -72, 24, -70, 10, -65, 22, -64], c.ink, 2.5)
    },
    jungtanne(ctx, c, land, r) {
        const h = 46 + 14 * r
        shape(ctx, [-3, 4, -3, -8, 3, -8, 3, 4], "#7a5030", 3, c.ink)
        shape(ctx, [-20, -6, -9, -h * 0.4, -14, -h * 0.4, -5, -h * 0.72, -9, -h * 0.72, 0, -h, 9, -h * 0.72, 5, -h * 0.72, 14, -h * 0.4, 9, -h * 0.4, 20, -6, 0, -2], "#5fa24a", 3.5, c.ink)
        shape(ctx, [2, -h + 10, 6, -h * 0.68, 3, -h * 0.66, 11, -h * 0.36, 6, -h * 0.34, 15, -7, 2, -6], "#35763a", 0, c.ink)
    },
    farn(ctx, c, land, r) {
        const fronds = [[-34, -16, -20, -38], [-20, -36, -12, -40], [2, -46, 0, -34], [22, -36, 12, -40], [35, -14, 20, -38]]
        for (const tone of [[c.ink, 7], ["#57a03c", 3.5]]) {
            ctx.beginPath()
            for (const f of fronds) {
                ctx.moveTo(0, 3); ctx.quadraticCurveTo(f[2], f[3], f[0], f[1])
                for (let k = 1; k < 5; k++) {        // Fronds on both sides of the rib
                    const t = 0.24 + k * 0.16, u = 1 - t, x = 2 * u * t * f[2] + t * t * f[0], y = 3 * u * u + 2 * u * t * f[3] + t * t * f[1], long = 11 * (1.15 - t)
                    ctx.moveTo(x - long * 0.75, y - long * 0.55); ctx.lineTo(x, y); ctx.lineTo(x + long * 0.75, y - long * 0.55)
                }
            }
            ctx.strokeStyle = tint(tone[0])
            ctx.lineWidth = tone[1]
            ctx.stroke()
        }
    },
    pilze(ctx, c, land, r) {
        const cap = (x, y, s, tone) => {
            shape(ctx, [x - 4 * s, y, x - 3 * s, y - 15 * s, x + 3 * s, y - 15 * s, x + 5 * s, y], "#fff1d2", 3, c.ink)
            ctx.beginPath()
            ctx.moveTo(x - 14 * s, y - 13 * s); ctx.quadraticCurveTo(x - 12 * s, y - 29 * s, x, y - 29 * s); ctx.quadraticCurveTo(x + 12 * s, y - 29 * s, x + 14 * s, y - 13 * s)
            ctx.closePath()
            paint(ctx, tone, 3.5, c.ink)
            marks(ctx, [x - 6 * s, y - 20 * s, x - 5 * s, y - 20 * s, x + 2 * s, y - 24 * s, x + 3 * s, y - 24 * s, x + 7 * s, y - 18 * s, x + 8 * s, y - 18 * s], "#fff6e4", 4)
        }
        const tone = r > 0.5 ? "#d8432e" : "#b9713a"
        cap(-9, 4, 1.15, tone)
        cap(14, 4, 0.8, tone)
    },
    stumpf(ctx, c, land, r) {
        shape(ctx, [-30, 5, -19, -5, -17, -27, 16, -30, 18, -6, 31, 5], c.steel, 4, c.ink)
        ctx.beginPath()
        ctx.moveTo(-17, -27); ctx.quadraticCurveTo(0, -38, 16, -30); ctx.quadraticCurveTo(0, -20, -17, -27)
        ctx.closePath()
        paint(ctx, c.masonry, 3, c.ink)
        marks(ctx, [-6, -29, 5, -30, -11, -17, -12, -5, -2, -18, -2, -3, 8, -18, 10, -4], c.ink, 2.5)
        if (r > 0.45) shape(ctx, [-19, -8, -12, -14, -4, -11, -9, -5], "#5fae3c", 2.5, c.ink)
    },
    // Crown of an old tree: the foot point is the top of the solid trunk, the branches hang above it.
    krone(ctx, c, land, r) {
        const pads = [[-46, 26, 34], [40, 8, 38], [-26, -16, 40], [24, -38, 34], [-4, -64, 26]]
        for (const p of pads) {
            const x = p[0], y = p[1], w = p[2]
            puffs(ctx, [x - w * 0.62, y, w * 0.38, x - w * 0.1, y - w * 0.16, w * 0.5, x + w * 0.5, y - w * 0.02, w * 0.42], "#2f7f4c", 4, c.ink)
            shape(ctx, [x - w * 0.7, y + w * 0.22, x + w * 0.1, y + w * 0.06, x + w * 0.8, y - w * 0.16, x + w * 0.7, y + w * 0.24, x, y + w * 0.3], "#1b5440", 0, c.ink)
            marks(ctx, [x - w * 0.6, y - w * 0.12, x - w * 0.4, y - w * 0.26, x - w * 0.05, y - w * 0.38, x + w * 0.2, y - w * 0.44], "#79c06a", 3)
        }
    },
    truemmer(ctx, c, land, r) {
        shape(ctx, [-36, 5, -32, -9, -19, -14, -8, -4, -6, 5], c.rock, 3.5, c.ink)
        shape(ctx, [-14, 5, -11, -17, 6, -26, 17, -12, 15, 5], c.masonry, 4, c.ink)
        shape(ctx, [4, -23, 17, -12, 15, 3, 5, 3], c.masonryDark, 0, c.ink)
        shape(ctx, [16, 5, 19, -8, 31, -11, 37, 5], c.masonryLight, 3.5, c.ink)
        marks(ctx, r > 0.5 ? [2, -24, 7, -40, -3, -21, -8, -36] : [6, -24, 22, -38], c.ink, 6)
        marks(ctx, r > 0.5 ? [2, -24, 7, -40, -3, -21, -8, -36] : [6, -24, 22, -38], c.steel, 2.5)
        marks(ctx, [-26, -8, -20, -3, -6, -8, 2, -10, 24, -5, 29, -2], c.ink, 2.5)
    },
    schild(ctx, c, land, r) {
        const lean = r > 0.5 ? 9 : -8
        marks(ctx, [0, 4, lean, -70], c.ink, 8)
        marks(ctx, [0, 2, lean, -69], "#aab4bc", 3)
        shape(ctx, [lean - 24, -80, lean + 22, -84, lean + 25, -56, lean - 21, -52], r > 0.3 ? "#3d7fb0" : "#c9482f", 3.5, c.ink)
        marks(ctx, [lean - 13, -71, lean + 12, -73, lean - 12, -62, lean + 5, -63], "#fff6e4", 4)
        marks(ctx, [lean + 14, -82, lean + 10, -70, lean + 10, -70, lean + 17, -64], c.ink, 2.5)
    },
    // Charred roof beams lying crosswise
    balken(ctx, c, land, r) {
        shape(ctx, [-44, 4, -40, -4, 30, -37, 34, -29], "#8a5b3c", 3.5, c.ink)
        shape(ctx, [40, 5, 42, -3, -20, -26, -23, -18], "#6b4836", 3.5, c.ink)
        marks(ctx, [-30, -5, -12, -14, 4, -21, 18, -28, 26, -3, 8, -10], c.ink, 2.5)
    },
    // Sail cross of the windmill: hub 12 units below the foot point
    fluegel(ctx, c) {
        ctx.save()
        ctx.translate(0, 24)
        ctx.rotate(0.36)
        for (let k = 0; k < 4; k++) {
            ctx.rotate(Math.PI / 2)
            shape(ctx, [2, -18, 20, -20, 20, -80, 2, -80], "#fff4dc", 3, c.ink)
            marks(ctx, [11, -22, 11, -78, 3, -34, 19, -34, 3, -49, 19, -49, 3, -64, 19, -64], c.ink, 2)
            marks(ctx, [0, 0, 0, -84], c.ink, 6)
        }
        ctx.beginPath()
        ctx.arc(0, 0, 8, 0, 6.2832)
        paint(ctx, "#c0523c", 3.5, c.ink)
        ctx.restore()
    }
}

export function paintDecor(ctx, d, c, land) {
    const draw = DRAW[d.kind]
    if (!draw || typeof d.y !== "number") return
    const scale = Math.max(0.5, Number(d.scale) || 1)
    if (haze.sky !== c.sky || haze.ink !== c.ink) haze = { sky: c.sky, ink: c.ink, tones: {} }
    ctx.save()
    ctx.translate(2 * d.x, 2 * d.y)
    ctx.scale(scale, scale)
    draw(ctx, c, land, twist(d.x, 3))
    ctx.restore()
}
