// Patterns of the materials: earth with layers and stones, rock slabs, ice, bricks, sandbags.
//
// Each pattern is painted once per land onto a small auxiliary surface and afterwards only used as a fill.
// That makes a tile several times faster, and because the origin lies in the world, tiles fit together seamlessly.
// Patterns repeat without a seam: random values depend on the cell modulo the period, drawings at the edge
// are repeated on the opposite side.
//
//   useStock(canvas)               canvas with at least STOCK_WIDTH × STOCK_HEIGHT, provided by Field
//   dropStock(canvas)              deregisters it again, finished patterns stay valid
//   patternOf(material, land, c)   fill for ctx.fillStyle: pattern or, as a substitute, the base colour
//   scatter, ripple, blend         randomness from world coordinates and colour mixing

export const STOCK_WIDTH = 624
export const STOCK_HEIGHT = 440
const SOIL = 1, ROCK = 2, ICE = 3, MASONRY = 4, STEEL = 5, WALL = 6, BEDROCK = 7

export function scatter(a, b) {
    let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) | 0
    h = Math.imul(h ^ h >>> 13, 1274126177)
    return ((h ^ h >>> 16) >>> 0) / 4294967296
}
// continuous, 0 .. 1
export function ripple(x, seed) {
    const cell = Math.floor(x), t = x - cell
    const a = scatter(cell, seed), b = scatter(cell + 1, seed)
    return a + (b - a) * t * t * (3 - 2 * t)
}
export function blend(from, to, share) {
    let out = "#"
    for (let i = 1; i < 7; i += 2) {
        const a = parseInt(from.substr(i, 2), 16), b = parseInt(to.substr(i, 2), 16)
        const v = Math.round(a + (b - a) * share)
        out += (v < 16 ? "0" : "") + v.toString(16)
    }
    return out
}
const PACK = 4
export function strokes(ctx, list, tone, width) {
    ctx.strokeStyle = tone
    ctx.lineWidth = width
    // In batches: with the software renderer the effort grows much faster than the number of strokes per path.
    for (let from = 0; from < list.length; from += 4 * PACK) {
        const to = Math.min(list.length, from + 4 * PACK)
        ctx.beginPath()
        for (let k = from; k < to; k += 4) {
            ctx.moveTo(list[k], list[k + 1])
            ctx.lineTo(list[k + 2], list[k + 3])
        }
        ctx.stroke()
    }
}
// Hexagonal pebble, the same everywhere from four numbers
export function pebble(ctx, x, y, r, twist) {
    const flat = 0.62 + 0.2 * twist
    ctx.moveTo(x - r * 1.25, y + r * 0.15)
    ctx.lineTo(x - r * 0.7, y - r * flat)
    ctx.lineTo(x + r * (0.2 + 0.5 * twist), y - r * flat * 1.08)
    ctx.lineTo(x + r * 1.2, y - r * 0.1)
    ctx.lineTo(x + r * 0.75, y + r * flat)
    ctx.lineTo(x - r * 0.6, y + r * flat * 1.05)
    ctx.closePath()
}

let stock = null
let kept = { land: "", patterns: {} }   // only the current land, the pictures need about one megabyte each

export function useStock(canvas) { stock = canvas }
export function dropStock(canvas) { if (stock === canvas) stock = null }
export function flatOf(material, c) {
    return [c.soil, c.soil, c.rock, c.ice, c.masonry, c.steel, c.wall, c.bedrock][material]
}
export function patternOf(material, land, c) {
    if (kept.land !== land) kept = { land: land, patterns: {} }
    if (!(material in kept.patterns)) {
        const pattern = draw(material, land, c)
        if (!pattern) return flatOf(material, c)    // no auxiliary surface yet: try again next time
        kept.patterns[material] = pattern
    }
    return kept.patterns[material]
}
function draw(material, land, c) {
    if (!stock || !stock.available || material === STEEL) return null
    const ctx = stock.getContext("2d")
    if (!ctx) return null
    const size = material === MASONRY ? [360, 280] : material === WALL ? [180, 130] : [STOCK_WIDTH, STOCK_HEIGHT]
    ctx.reset()
    ctx.fillStyle = flatOf(material, c)
    ctx.fillRect(0, 0, size[0], size[1])
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    if (material === SOIL) soil(ctx, c, land)
    else if (material === ROCK) rock(ctx, c.rockLight, c.rockShade, c.rockInk, 52)
    else if (material === BEDROCK) rock(ctx, c.bedrockLight, c.bedrockDark, c.ink, 78)
    else if (material === ICE) ice(ctx, c)
    else if (material === MASONRY) bricks(ctx, c, size)
    else sandbags(ctx, c, size)
    const pattern = ctx.createPattern(ctx.getImageData(0, 0, size[0], size[1]), "repeat")
    return pattern || null
}
function wrap(value, period) { return (value % period + period) % period }
function wave(x, cells, seed) {
    const u = x / STOCK_WIDTH * cells, cell = Math.floor(u), t = u - cell
    const a = scatter(wrap(cell, cells), seed), b = scatter(wrap(cell + 1, cells), seed)
    return a + (b - a) * t * t * (3 - 2 * t)
}

function soil(ctx, c, land) {
    const pale = land === "mond" || land === "arktis"
    // Layer lines, slightly wavy, with breaks
    ctx.beginPath()
    for (let layer = -1; layer <= 8; layer++) {
        const seed = wrap(layer, 8)
        let open = false
        for (let x = -8; x <= STOCK_WIDTH + 8; x += 8) {
            if (wave(x, 7, seed * 3 + 11) > 0.72) { open = false; continue }
            const y = layer * 55 + 30 * wave(x, 4, seed + 40) + 9 * wave(x, 13, seed + 90)
            if (open) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
            open = true
        }
    }
    ctx.strokeStyle = c.soilDark
    ctx.lineWidth = 3
    ctx.stroke()
    // Stones, short hatchings and dots from a staggered grid
    const stones = [], ticks = [], dots = []
    for (let gy = -1; gy <= 11; gy++) for (let gx = -1; gx <= 13; gx++) {
        const a = wrap(gx, 13), b = wrap(gy, 11), pick = scatter(a, b + 500)
        const x = (gx + 0.2 + 0.6 * scatter(a, b + 900)) * 48, y = (gy + 0.2 + 0.6 * scatter(a + 77, b)) * 40, long = 8 + 9 * scatter(a, b + 2100)
        if (pick < (pale ? 0.1 : 0.19)) stones.push(x, y, 5 + 6 * scatter(a, b + 1300), scatter(a, b + 1700))
        else if (pick < 0.54) ticks.push(x, y, x + long, y - 2, x + 5, y + 7, x + 3 + long * 0.7, y + 6)
        else if (pick < 0.86) dots.push(x, y)
    }
    strokes(ctx, ticks, c.soilDark, 2.5)
    ctx.beginPath()
    for (let k = 0; k < dots.length; k += 2) {
        ctx.rect(dots[k], dots[k + 1], 4, 3)
        ctx.rect(dots[k] + 9, dots[k + 1] + 6, 3, 3)
    }
    ctx.fillStyle = c.soilDark
    ctx.fill()
    ctx.beginPath()
    for (let k = 0; k < stones.length; k += 4) pebble(ctx, stones[k], stones[k + 1], stones[k + 2], stones[k + 3])
    ctx.fillStyle = pale ? c.soilLight : c.rockLight
    ctx.fill()
    ctx.strokeStyle = c.soilDeep
    ctx.lineWidth = 2.5
    ctx.stroke()
}

// Slanted slabs: lit and shaded faces, fracture edges, hatching in the shadow
function rock(ctx, light, shade, ink, w) {
    const h = 44, nx = STOCK_WIDTH / w, ny = STOCK_HEIGHT / h, bright = [], dark = [], edges = [], hatch = []
    const px = (gx, gy) => (gx + 0.08 + 0.84 * scatter(wrap(gx, nx), wrap(gy, ny) + 3000) + (wrap(gy, 2) ? 0.5 : 0)) * w
    const py = (gx, gy) => (gy + 0.05 + 0.8 * scatter(wrap(gx, nx) + 911, wrap(gy, ny))) * h
    for (let gy = -2; gy <= ny; gy++) for (let gx = -3; gx <= nx; gx++) {
        const a = wrap(gx, nx), b = wrap(gy, ny), kind = scatter(a + 5, b + 6000)
        const ax = px(gx, gy), ay = py(gx, gy), bx = px(gx + 1, gy), by = py(gx + 1, gy)
        const dx = px(gx, gy + 1), dy = py(gx, gy + 1), ex = px(gx + 1, gy + 1), ey = py(gx + 1, gy + 1)
        if (kind < 0.3) {
            bright.push(ax, ay, bx, by, dx, dy)
            edges.push(ax, ay, bx, by, ax, ay, dx, dy)
        }
        else if (kind < 0.62) {
            dark.push(bx, by, ex, ey, dx, dy)
            edges.push(bx, by, ex, ey, dx, dy, ex, ey)
            for (let s = 1; s < 5; s++) {
                const t = s / 5, u = 0.55 * (1 - t * 0.5), sx = bx + (dx - bx) * t, sy = by + (dy - by) * t
                hatch.push(sx, sy, sx + (ex - bx) * u, sy + (ey - by) * u)
            }
        }
        if (kind < 0.72) edges.push(bx, by, dx, dy)
        if (scatter(a, b + 7000) < 0.62) edges.push(ax, ay, bx, by)
        if (scatter(a, b + 8000) < 0.5) edges.push(ax, ay, dx, dy)
    }
    const area = (list, tone) => {
        ctx.beginPath()
        for (let k = 0; k < list.length; k += 6) {
            ctx.moveTo(list[k], list[k + 1])
            ctx.lineTo(list[k + 2], list[k + 3])
            ctx.lineTo(list[k + 4], list[k + 5])
            ctx.closePath()
        }
        ctx.fillStyle = tone
        ctx.fill()
    }
    area(bright, light)
    area(dark, shade)
    strokes(ctx, hatch, ink, 2)
    strokes(ctx, edges, ink, 3)
}

// Large glossy areas, slanted gloss lines, few cracks
function ice(ctx, c) {
    const w = 78, h = 88, shine = [], glint = [], cracks = [], facets = []
    for (let gy = -1; gy <= 6; gy++) for (let gx = -2; gx <= 8; gx++) {
        const a = scatter(wrap(gx, 8), wrap(gy, 5) + 100), b = scatter(wrap(gx, 8) + 31, wrap(gy, 5)), x = gx * w, y = gy * h
        const sx = x + 24 * a, sy = y + h * (0.6 + 0.36 * scatter(wrap(gx, 8) + 7, wrap(gy, 5) + 300)), l = 26 + 34 * b
        if (a < 0.62) {
            facets.push(sx, sy, sx + l, sy - l * 1.15, sx + l + 20, sy - l * 1.05, sx + 24, sy + 4)
            glint.push(sx + 34, sy + 2, sx + 34 + l * 0.6, sy + 2 - l * 0.68)
        }
        if (b > 0.55) {
            const kx = x + w * a, ky = y + h * 0.3
            cracks.push(kx, ky, kx + 16, ky + 20, kx + 16, ky + 20, kx + 8, ky + 42, kx + 16, ky + 20, kx + 36, ky + 28)
        } else shine.push(x + w * a, y + 14, x + w * a + 22, y - 10)
    }
    ctx.beginPath()
    for (let k = 0; k < facets.length; k += 8) {
        ctx.moveTo(facets[k], facets[k + 1])
        for (let j = 2; j < 8; j += 2) ctx.lineTo(facets[k + j], facets[k + j + 1])
        ctx.closePath()
    }
    ctx.fillStyle = c.iceLight
    ctx.fill()
    strokes(ctx, glint, "#ffffff", 4)
    strokes(ctx, shine, c.iceDark, 3)
    strokes(ctx, cracks, c.iceDark, 2.5)
}

function bricks(ctx, c, size) {
    const w = 30, h = 14, joints = []
    for (const tone of [[0, 0.16, c.masonryLight], [0.8, 1, blend(c.masonry, c.masonryDark, 0.55)]]) {
        ctx.beginPath()
        for (let gy = 0; gy < size[1] / h; gy++) for (let gx = -1; gx < size[0] / w; gx++) {
            const pick = scatter(wrap(gx, size[0] / w), gy + 40)
            if (pick >= tone[0] && pick < tone[1]) ctx.rect(gx * w + (gy % 2 ? w / 2 : 0), gy * h, w, h)
        }
        ctx.fillStyle = tone[2]
        ctx.fill()
    }
    for (let gy = 0; gy <= size[1] / h; gy++) {
        joints.push(-4, gy * h, size[0] + 4, gy * h)
        for (let gx = 0; gx <= size[0] / w; gx++) {
            const x = gx * w + (gy % 2 ? w / 2 : 0)
            joints.push(x, gy * h, x, gy * h + h)
        }
    }
    strokes(ctx, joints, c.masonryDark, 2)
}

function sandbags(ctx, c, size) {
    const w = 18, h = 13, shine = [], seams = []
    ctx.beginPath()
    for (let gy = -1; gy <= size[1] / h; gy++) for (let gx = -1; gx <= size[0] / w; gx++) {
        const l = gx * w + (wrap(gy, 2) ? w / 2 : 0), y = gy * h
        ctx.moveTo(l + 4, y)
        ctx.quadraticCurveTo(l + w / 2, y - 2, l + w - 4, y)
        ctx.quadraticCurveTo(l + w + 2, y + h / 2, l + w - 4, y + h - 1)
        ctx.quadraticCurveTo(l + w / 2, y + h + 1, l + 4, y + h - 1)
        ctx.quadraticCurveTo(l - 2, y + h / 2, l + 4, y)
        shine.push(l + 5, y + 4, l + 11, y + 3)
        seams.push(l + w - 5, y + 5, l + w - 4, y + 8)
    }
    ctx.strokeStyle = c.wallDark
    ctx.lineWidth = 2.5
    ctx.stroke()
    strokes(ctx, shine, c.wallLight, 3)
    strokes(ctx, seams, c.ink, 2)
}
