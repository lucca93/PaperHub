// Paints the terrain of a tile in ink style.
//
// All patterns depend only on world coordinates (column, height), never on the tile. Each tile computes
// MARGIN columns beyond its edge, so areas, lines and patterns continue seamlessly.
//
//   paintTile(ctx, tile, scene)    scene = { columns, land, hazard, decor, origin }
//   surfaceOf(columns)             open top edges per column, as a comparison for fresh craters (origin)
//   tileKey(columns, tile)         checksum of the columns that the image of a tile depends on
//   decorKey(decor, tile)          ID of the decoration that reaches into a tile
//   decorText(decor)               ID of the whole decoration

import { paletteOf } from "palette.mjs"
import { paintDecor, decorReach } from "FieldDecor.mjs"
import { blend, flatOf, patternOf, pebble, ripple, scatter, strokes } from "FieldTexture.mjs"
import { addLine, node, smooth, STEP, traceArea, traceLines, weave, xOf } from "FieldWeave.mjs"

export const SCALE = 2          // pixels per world unit
export const TILE = 180         // pixels
export const TILES = 12
export const PER_TILE = 45      // columns
export const HEIGHT = 1040
const MARGIN = 12               // columns: this is how far hatching reaches into the neighbouring tile
const INNER = 4                 // of which needed for the areas of the materials
const DEEP = 36                 // columns from which on a cave opening no longer matters
const BELOW = HEIGHT + 40       // bottom edge of the bedrock, outside the image
const LIFT = 14                 // how far a material area extends beyond the outer contour that clips it

const TURF = 1, SNOW = 2        // vegetation, see coverAt
export const WALL = 6
const SOIL = 1, ROCK = 2, ICE = 3, MASONRY = 4, STEEL = 5, BEDROCK = 7

const tones = {}
export function tonesOf(land) {
    if (tones[land]) return tones[land]
    const p = paletteOf(land), shadow = blend(p.rockDark, p.ink, 0.3)
    const t = Object.assign({}, p, {
        soilLight: blend(p.soil, "#ffffff", 0.3),
        soilDeep: blend(p.soilDark, p.ink, 0.45),
        fresh: blend(p.soilDark, p.ink, 0.72),
        topDark: blend(p.soilTop, p.soilDark, 0.55),
        rockLight: blend(p.rock, "#ffffff", 0.34),
        rockShade: blend(p.rock, p.rockDark, 0.62),
        rockInk: blend(p.rockDark, p.ink, 0.42),
        iceLight: blend(p.ice, "#ffffff", 0.62),
        masonryLight: blend(p.masonry, "#ffffff", 0.35),
        steelLight: blend(p.steel, "#ffffff", 0.45),
        steelDark: blend(p.steel, p.ink, 0.5),
        wallLight: blend(p.wall, "#ffffff", 0.4),
        wallDark: blend(p.wall, p.ink, 0.38),
        bedrockLight: blend(p.bedrock, "#ffffff", 0.24),
        bedrockDark: blend(p.bedrock, p.ink, 0.55),
        liquidDark: blend(p.liquid, p.ink, 0.42),
        cave: blend(p.sky, shadow, 0.36),
        caveInk: blend(p.sky, shadow, 0.62)
    })
    tones[land] = t
    return t
}

export function surfaceOf(columns) {
    const surface = []
    for (let i = 0; i < columns.length; i++) {
        const column = columns[i], tops = []
        for (let s = 0; s < column.length; s++) if (s === 0 || column[s - 1][1] < column[s][0]) tops.push(column[s][0])
        surface.push(tops)
    }
    return surface
}
export function tileKey(columns, tile) {
    let h = 7
    // cave shadows depend on openings up to DEEP columns next to the tile
    const from = Math.max(0, tile * PER_TILE - DEEP), to = Math.min(columns.length, (tile + 1) * PER_TILE + DEEP)
    const near = tile * PER_TILE - MARGIN, far = (tile + 1) * PER_TILE + MARGIN
    let cave = false
    for (let i = Math.max(0, near); i < Math.min(columns.length, far) && !cave; i++) {
        for (let s = 1; s < columns[i].length; s++) if (columns[i][s][0] > columns[i][s - 1][1]) cave = true
    }
    for (let i = from; i < to; i++) {
        if (!cave && (i < near || i >= far)) continue
        const column = columns[i]
        for (let s = 0; s < column.length; s++) h = Math.imul(h ^ (column[s][0] << 13) + (column[s][1] << 3) + column[s][2], 16777619) + i | 0
    }
    return h
}
function inTile(d, tile) {
    const reach = decorReach(d)
    return d.x + reach > tile * 90 && d.x - reach < (tile + 1) * 90
}
export function decorKey(decor, tile) {
    let key = ""
    for (const d of decor || []) if (inTile(d, tile)) key += nameOf(d)
    return key
}
function nameOf(d) { return d.kind + d.x + "/" + d.y + "/" + d.scale + ";" }
// ID of the whole decoration
export function decorText(decor) {
    let text = ""
    for (const d of decor || []) text += nameOf(d)
    return text
}

export function paintTile(ctx, tile, scene) {
    const c = tonesOf(scene.land), columns = scene.columns
    const world = { ctx: ctx, c: c, land: scene.land, columns: columns, origin: scene.origin, most: columns.length - 1,
                    from: tile * PER_TILE - MARGIN, count: PER_TILE + 2 * MARGIN, left: tile * TILE, right: (tile + 1) * TILE,
                    level: scene.hazard ? scene.hazard.level * SCALE : 1e6 }
    const solid = [], present = [false, false, false, false, false, false, false, false]

    // outer shape: touching sections merged
    for (let k = 0; k < world.count; k++) {
        const source = columnOf(world, world.from + k)
        let head = null, open = null
        for (let s = 0; s < source.length; s++) {
            const seg = source[s], bottom = s === source.length - 1 ? BELOW : seg[1] * SCALE
            present[seg[2]] = true
            if (!open || open.b < seg[0] * SCALE) {
                const n = node(seg[0] * SCALE, bottom, seg[2], world.from + k)
                n.up = open
                if (open) open.down = n
                else head = n
                open = n
            } else open.b = open.by = bottom
            if (seg[2] <= ICE) open.grown += seg[1] - seg[0]
        }
        solid.push(head)
    }
    weave(solid)
    smooth(solid, 3)

    ctx.reset()
    ctx.save()
    ctx.translate(-tile * TILE, 0)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    traceArea(ctx, solid)
    ctx.fillStyle = patternOf(present[SOIL] ? SOIL : ROCK, scene.land, c)
    ctx.fill()

    ctx.globalCompositeOperation = "source-atop"
    for (const material of [BEDROCK, ROCK, ICE, MASONRY, STEEL, WALL]) if (present[material]) paintMaterial(world, material)
    const lines = traceLines(solid)
    paintSurface(world, lines)
    ctx.globalCompositeOperation = "destination-over"
    if (scene.hazard) paintLiquid(world, scene.hazard)
    paintCaves(world, solid)
    ctx.globalCompositeOperation = "source-over"
    paintContour(world, lines)
    for (const d of scene.decor || []) if (inTile(d, tile)) paintDecor(ctx, d, c, scene.land)
    ctx.restore()
}
function columnOf(world, i) { return world.columns[i < 0 ? 0 : i > world.most ? world.most : i] }
// material at a point in pixels, 0 = air
function materialAt(world, x, y) {
    const column = columnOf(world, Math.floor(x / STEP))
    for (let s = 0; s < column.length; s++) {
        if (y < column[s][0] * SCALE) return 0
        if (y < column[s][1] * SCALE) return column[s][2]
    }
    return BEDROCK
}

// ---------------------------------------------------------------- Materials

// Fragment of a steep thin vein: without a connection left and right there would be a string of beads instead of a vein.
function lone(world, i, seg) {
    if (seg[1] - seg[0] > 12) return false
    for (let side = -1; side <= 1; side += 2) {
        for (const other of columnOf(world, i + side)) if (other[2] === seg[2] && other[0] < seg[1] && other[1] > seg[0]) return false
    }
    return true
}
function paintMaterial(world, material) {
    const ctx = world.ctx, c = world.c, heads = []
    for (let k = MARGIN - INNER; k < world.count - MARGIN + INNER; k++) {
        const source = columnOf(world, world.from + k), last = source.length - 1
        let head = null, tail = null
        for (let s = 0; s <= last; s++) {
            const seg = source[s]
            if (seg[2] !== material || s > 0 && s < last && lone(world, world.from + k, seg)) continue
            const n = node(seg[0] * SCALE, s === last ? BELOW : seg[1] * SCALE, material, world.from + k)
            n.free = s === 0 || source[s - 1][1] < seg[0]
            n.freeBelow = s < last && source[s + 1][0] > seg[1]
            n.up = tail
            if (tail) tail.down = n
            else head = n
            tail = n
        }
        heads.push(head)
    }
    weave(heads)
    smooth(heads, 2)
    for (let k = 0; k < heads.length; k++) for (let n = heads[k]; n; n = n.down) {
        if (n.free) n.ty -= LIFT
        if (n.freeBelow) n.by += LIFT
    }
    traceArea(ctx, heads)
    const wood = world.land === "wald" && (material === MASONRY || material === STEEL)
    ctx.fillStyle = wood || material === STEEL ? flatOf(material, c) : patternOf(material, world.land, c)
    ctx.fill()
    const lines = traceLines(heads)
    if (wood || material === STEEL || material === MASONRY && world.land === "ruinen") {
        ctx.save()
        ctx.clip()
        if (material === STEEL && wood) paintBark(world)
        else if (material === STEEL) paintSteel(world, lines)
        else if (wood) paintLogs(world)
        else paintPlaster(world)
        ctx.restore()
    } else if (material === MASONRY) paintWindows(world)
    // edge of the material: fine ink line, the strong outer contour is drawn over it later
    ctx.beginPath()
    for (let k = 0; k < lines.length; k++) addLine(ctx, lines[k].points, 0)
    ctx.strokeStyle = c.ink
    ctx.lineWidth = material === ICE ? 2.5 : 3.5
    ctx.stroke()
}
// wood stack: end faces of the logs on the grid from rules/generate.mjs (LOG 15, ROW 13 units)
function paintLogs(world) {
    const ctx = world.ctx, c = world.c, ends = [], rest = []
    for (let gx = Math.floor(world.left / 30) - 1; gx * 30 < world.right + 30; gx++) {
        for (let odd = 0; odd < 2; odd++) {
            const x = gx * 30 + (odd ? 0 : 15), column = columnOf(world, Math.floor(x / STEP))
            for (let s = 0; s < column.length; s++) {
                if (column[s][2] !== MASONRY) continue
                const last = Math.ceil(column[s][1] * SCALE / 26)
                for (let row = Math.floor(column[s][0] * SCALE / 26); row < last; row++) {
                    if ((row % 2 === 1) !== (odd === 1)) continue
                    const y = row * 26 + 13
                    if (y > column[s][0] * SCALE - 4 && y < column[s][1] * SCALE + 4) ends.push(x, y, scatter(gx + 7000 * odd, row))
                }
            }
        }
    }
    // It is dark between the logs
    ctx.fillStyle = blend(c.masonryDark, c.ink, 0.6)
    ctx.fillRect(world.left - 60, 0, world.right - world.left + 120, HEIGHT)
    const discs = (test, radius, tone) => {
        ctx.beginPath()
        for (let k = 0; k < ends.length; k += 3) if (test(ends[k + 2])) { ctx.moveTo(ends[k] + radius, ends[k + 1]); ctx.arc(ends[k], ends[k + 1], radius, 0, 6.2832) }
        ctx.fillStyle = tone
        ctx.fill()
    }
    discs(() => true, 14.5, c.steelDark)
    discs(pick => pick < 0.6, 11.5, c.masonry)
    discs(pick => pick >= 0.6, 11.5, c.masonryLight)
    ctx.beginPath()
    for (let k = 0; k < ends.length; k += 3) {
        const x = ends[k] + 1.5, y = ends[k + 1] - 1, turn = 6.28 * ends[k + 2]
        for (const radius of [3, 7]) { ctx.moveTo(x + radius * Math.cos(turn), y + radius * Math.sin(turn)); ctx.arc(x, y, radius, turn, turn + 5.2) }
        rest.push(x, y, x + 11 * Math.cos(turn), y + 11 * Math.sin(turn))
    }
    ctx.strokeStyle = c.masonryDark
    ctx.lineWidth = 2
    ctx.stroke()
    strokes(ctx, rest, c.steelDark, 2)
}
// Bark: on lying logs the furrows run horizontally, on standing ones vertically.
function paintBark(world) {
    const ctx = world.ctx, c = world.c, dark = [], light = [], moss = []
    for (let i = world.from; i < world.from + world.count; i++) {
        const x = xOf(i), column = columnOf(world, i)
        for (let s = 0; s < column.length; s++) {
            if (column[s][2] !== STEEL) continue
            const top = column[s][0] * SCALE, bottom = column[s][1] * SCALE, tall = bottom - top
            if (tall < 62) {
                if (i % 3) continue
                for (let k = 0, y = top + 9; y < bottom - 3; k++, y += 9) {
                    const pick = scatter(i, k + 40), long = 12 + 18 * pick
                    if (pick < 0.62) (k === 0 ? light : dark).push(x, y, x + long, y + 2 * (scatter(i, k + 90) - 0.5))
                }
                if (scatter(i, 5) < 0.4 && !(s > 0 && column[s - 1][1] === column[s][0])) moss.push(x, top + 3, x + 11, top + 3)
                continue
            }
            const edge = side => materialAt(world, x + side * 2 * STEP, (top + bottom) / 2) !== STEEL
            if (edge(-1)) light.push(x, top + 10, x, bottom - 6)
            else if (edge(1)) dark.push(x, top + 6, x, bottom - 6, x - 3, top + 14, x - 3, bottom - 12)
            for (let k = Math.floor(top / 34); k * 34 < bottom; k++) {
                const pick = scatter(i, k + 11), y = k * 34 + 20 * pick
                if (pick < 0.44) dark.push(x, y, x + 3 * (scatter(i, k + 60) - 0.5), y + 14 + 22 * pick)
            }
        }
    }
    strokes(ctx, light, c.steelLight, 4)
    strokes(ctx, dark, c.steelDark, 3)
    strokes(ctx, moss, c.soilTop, 9)
}
// Ruins: patches of plaster still stick to the brick, the windows are blind and boarded up, cracks run across.
function paintPlaster(world) {
    const ctx = world.ctx, c = world.c, w = 88, h = 74, cracks = [], coat = blend(c.masonryLight, "#ffffff", 0.35)
    ctx.beginPath()
    for (let gx = Math.floor(world.left / w) - 1; gx * w < world.right + w; gx++) for (let gy = 1; gy * h < HEIGHT; gy++) {
        const pick = scatter(gx + 300, gy), x = (gx + 0.5) * w, y = (gy + 0.5) * h
        if (pick < 0.62) {
            for (let k = 0; k < 9; k++) {
                const a = 6.2832 * k / 9, reach = 0.36 + 0.3 * scatter(gx * 11 + k, gy + 900), px = x + w * reach * Math.cos(a) * 1.1, py = y + h * reach * Math.sin(a)
                if (k) ctx.lineTo(px, py)
                else ctx.moveTo(px, py)
            }
            ctx.closePath()
        }
        if (pick > 0.3 && pick < 0.75) {
            let px = x - 20 + 50 * scatter(gx, gy + 77), py = y - h * 0.5
            for (let k = 0; k < 4; k++) {
                const nx = px + 26 * (scatter(gx + k, gy + 55) - 0.42), ny = py + 12 + 12 * scatter(gx + k, gy + 31)
                cracks.push(px, py, nx, ny)
                px = nx
                py = ny
            }
        }
    }
    ctx.fillStyle = coat
    ctx.fill()
    ctx.strokeStyle = c.masonryDark
    ctx.lineWidth = 2.5
    ctx.stroke()
    strokes(ctx, cracks, blend(c.masonryDark, c.ink, 0.6), 3)
}
// windows from a fixed grid, only in complete wall
function paintWindows(world) {
    const ctx = world.ctx, c = world.c, panes = []
    for (let gx = Math.floor(world.left / 52) - 1; gx * 52 < world.right; gx++) {
        const left = gx * 52 + 14, column = columnOf(world, Math.floor((left + 12) / STEP)), seen = {}
        for (let s = 0; s < column.length; s++) {
            const seg = column[s]
            if (seg[2] !== MASONRY) continue
            for (let gy = Math.floor(seg[0] * SCALE / 70); gy * 70 < seg[1] * SCALE; gy++) {
                if (seen[gy]) continue
                seen[gy] = true
                const top = gy * 70 + 16
                let whole = true
                for (let x = -9; x < 34 && whole; x += 21) for (let y = -12; y < 47 && whole; y += 29) whole = materialAt(world, left + x, top + y) === MASONRY
                if (whole) panes.push(left, top, scatter(gx, gy + 60))
            }
        }
    }
    if (!panes.length) return
    ctx.beginPath()
    for (let k = 0; k < panes.length; k += 3) ctx.rect(panes[k] - 4, panes[k + 1] - 4, 32, 42)
    ctx.fillStyle = c.masonryLight
    ctx.fill()
    ctx.strokeStyle = c.ink
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.beginPath()
    for (let k = 0; k < panes.length; k += 3) ctx.rect(panes[k], panes[k + 1], 24, 34)
    ctx.fillStyle = blend(c.ink, c.masonryDark, 0.2)
    ctx.fill()
    ctx.beginPath()     // panes: intact ones bright, broken ones only as a shard
    for (let k = 0; k < panes.length; k += 3) {
        const x = panes[k], y = panes[k + 1]
        if (panes[k + 2] < 0.45) { ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 11, y + 3); ctx.lineTo(x + 3, y + 15); ctx.closePath() }
        else { ctx.rect(x + 3, y + 3, 7, 12); ctx.rect(x + 14, y + 3, 7, 12); ctx.rect(x + 3, y + 19, 7, 12) }
    }
    ctx.fillStyle = "#ffe9a8"
    ctx.fill()
}
// steel: chords at top and bottom, cross bracing in between
function paintSteel(world, lines) {
    const ctx = world.ctx, c = world.c, dark = [], light = [], rivets = [], bay = 32
    for (let i = Math.floor(world.from / 8) * 8; i < world.from + world.count; i += 8) {
        const x = xOf(i), column = columnOf(world, i)
        for (let s = 0; s < column.length; s++) {
            if (column[s][2] !== STEEL) continue
            const top = column[s][0] * SCALE, tall = column[s][1] * SCALE - top
            if (tall < 22) { rivets.push(x, top + tall / 2); continue }
            const storeys = Math.max(1, Math.round(tall / 44)), part = tall / storeys
            for (let k = 0; k < storeys; k++) {
                const a = top + k * part + 3, b = a + part - 6
                dark.push(x, a, x + bay, b, x + bay, a, x, b, x, a, x, b)
                light.push(x + 4, a + 1, x + bay + 4, b + 1)
                if (k > 0) dark.push(x, a - 3, x + bay, a - 3)
                rivets.push(x + bay / 2, a + part / 2 - 3)
            }
        }
    }
    strokes(ctx, light, c.steelLight, 5)
    strokes(ctx, dark, c.steelDark, 5)
    ctx.beginPath()
    for (const line of lines) if (line.nodes.length > 8) addLine(ctx, line.points, line.top ? LIFT + 6 : -LIFT - 6)
    ctx.strokeStyle = c.steelLight
    ctx.lineWidth = 6
    ctx.stroke()
    ctx.beginPath()
    for (let k = 0; k < rivets.length; k += 2) { ctx.moveTo(rivets[k] + 4, rivets[k + 1]); ctx.arc(rivets[k], rivets[k + 1], 4, 0, 6.3) }
    ctx.fillStyle = c.ink
    ctx.fill()
}

// ---------------------------------------------------------------- Surface

// natural ground or thick walls above a cavity
function roofed(n) { return !!n.up && (n.up.grown >= 12 || n.up.b - n.up.t >= 80) }
// If there was no surface here at the start of the round, the ground is churned up and without vegetation.
function churned(world, n) {
    if (!world.origin || n.m >= MASONRY) return false
    const tops = world.origin[n.i < 0 ? 0 : n.i > world.most ? world.most : n.i], y = n.t / SCALE
    for (let k = 0; k < tops.length; k++) if (tops[k] - y <= 3 && tops[k] - y >= -3) return false
    return true
}
function slopeAt(p, k) {
    const a = k > 0 ? k - 1 : 0, b = 2 * k + 2 < p.length ? k + 1 : k, run = p[2 * b] - p[2 * a]
    return run > 0 ? (p[2 * b + 1] - p[2 * a + 1]) / run : 0
}
// 0 = bare, otherwise vegetation or snow. Nothing grows under water or in caves, high Alpine peaks are snow-capped.
function coverAt(world, n, x, y, slope) {
    if (n.raw || y > world.level + 6 || roofed(n)) return 0
    if (n.m <= ROCK && world.land === "alpen" && y < 480 + 60 * ripple(x / 40, 8)) return slope < 2.6 && slope > -2.6 ? SNOW : 0
    return n.m === SOIL ? TURF : 0
}
function paintSurface(world, lines) {
    const ctx = world.ctx, c = world.c, thick = c.topThickness * SCALE
    const inks = [[], [], []]       // hatching in earth, rock and fresh craters
    for (const line of lines) {
        const p = line.points, nodes = line.nodes
        if (line.top) {
            // top layer: contiguous pieces of the same kind
            let first = 0, cover = 0
            for (let k = 0; k <= nodes.length; k++) {
                const n = nodes[k]
                let now = 0
                if (n) {
                    n.raw = churned(world, n)
                    now = n.cover = coverAt(world, n, p[2 * k], p[2 * k + 1], slopeAt(p, k))
                }
                if (now === cover) continue
                if (cover && k - first > 1) paintTurf(world, p, first, cover === SNOW && now ? k : k - 1, cover === SNOW ? thick * 1.25 : thick, cover === SNOW)
                first = k
                cover = now
            }
        }
        // hatch strokes: fresh crater edges dense, steep slopes and undersides loose
        const side = line.top ? 1 : -1
        for (let k = 0; k + 1 < nodes.length; k++) {
            const n = nodes[k], m = nodes[k + 1]
            if (!n || (line.top && (n.m >= MASONRY || (m && m.m >= MASONRY)))) continue
            const x = p[2 * k], y = p[2 * k + 1], dx = p[2 * k + 2] - x, dy = p[2 * k + 3] - y, raw = line.top && n.raw
            if (line.top && !raw && ((dy <= 1.6 * dx && dy >= -1.6 * dx) || n.cover === SNOW)) continue
            const length = Math.sqrt(dx * dx + dy * dy), pieces = Math.max(1, Math.round(length / (raw ? 8 : 12)))
            if (length === 0 || (pieces === 1 && n.i % (raw ? 2 : 3))) continue
            // An underside can be made of a different material than the surface above it
            const stuff = line.top ? n.m : materialAt(world, STEP * n.i + 1, n.b - 3)
            if (stuff >= MASONRY || stuff === 0) continue
            const nx = -dy / length * side, ny = dx / length * side, list = inks[raw ? 2 : stuff === SOIL ? 0 : 1]
            for (let j = 0; j < pieces; j++) {
                const t = j / pieces, long = (raw ? 14 : 10) + (raw ? 17 : 12) * scatter(n.i * 5 + j, 77), sx = x + dx * t, sy = y + dy * t
                list.push(sx, sy, sx + (nx * 0.9 + 0.35) * long, sy + (ny * 0.9 + 0.25 * side) * long)
            }
        }
    }
    strokes(ctx, inks[0], c.soilDeep, 2.5)
    strokes(ctx, inks[1], c.rockInk, 2.5)
    strokes(ctx, inks[2], c.fresh, 3)
}
function paintTurf(world, p, from, to, thick, snow) {
    const ctx = world.ctx, c = world.c, low = [], marks = []
    ctx.beginPath()
    ctx.moveTo(p[2 * from], p[2 * from + 1] - LIFT)
    for (let k = from + 1; k <= to; k++) ctx.lineTo(p[2 * k], p[2 * k + 1] - LIFT)
    for (let k = to; k >= from; k--) {
        const x = p[2 * k], slope = slopeAt(p, k), deep = Math.min(2.2, Math.sqrt(1 + slope * slope))
        const y = p[2 * k + 1] + deep * thick * (0.75 + 0.75 * ripple(x / 13, 5)) + 2
        low.push(x, y)
        ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fillStyle = snow ? "#ffffff" : c.soilTop
    ctx.fill()
    ctx.beginPath()
    addLine(ctx, low, 0)
    ctx.strokeStyle = snow ? c.rockInk : c.soilDeep
    ctx.lineWidth = 2.5
    ctx.stroke()
    for (let k = from; k <= to; k++) {      // shading strokes in the top layer
        const x = p[2 * k], y = p[2 * k + 1] + 6, pick = scatter(Math.round((x - 2) / STEP), 21)
        if (pick < 0.34) marks.push(x, y, x + 3 - 6 * pick, y + 4 + thick * 0.5)
    }
    strokes(ctx, marks, snow ? c.rockLight : c.topDark, 2.5)
}
// outer contour as with a brush: strong throughout, wider in places. Plus tufts and grains.
function paintContour(world, lines) {
    const ctx = world.ctx, c = world.c, tufts = [], grains = []
    ctx.strokeStyle = c.ink
    ctx.beginPath()
    for (const line of lines) addLine(ctx, line.points, 0)
    ctx.lineWidth = 5.5
    ctx.stroke()
    ctx.beginPath()
    for (const line of lines) {
        const p = line.points, nodes = line.nodes
        let open = false
        for (let k = 0; k < nodes.length; k++) {
            const n = nodes[k], x = p[2 * k], y = p[2 * k + 1], wide = !!n && n.m < MASONRY && ripple(x / 60 + y / 90, 17) > 0.55
            if (wide && open) ctx.lineTo(x, y + 0.8)
            else if (wide) ctx.moveTo(x, y + 0.8)
            open = wide
            if (!n || !line.top || n.m !== SOIL || y > world.level) continue
            const pick = scatter(n.i, 313)
            if (pick > 0.3) continue
            const slope = slopeAt(p, k)
            if (slope > 1.7 || slope < -1.7) continue
            if (n.raw) { if (pick < 0.12) grains.push(x, y - 5, 4 + 3 * scatter(n.i, 9), pick * 8) }
            else if (n.cover === TURF) tufts.push(x, y, pick / 0.3, slope)
        }
    }
    ctx.lineWidth = 7.6
    ctx.stroke()
    if (tufts.length) paintTufts(world, tufts)
    if (!grains.length) return
    ctx.beginPath()
    for (let k = 0; k < grains.length; k += 4) pebble(ctx, grains[k], grains[k + 1], grains[k + 2], grains[k + 3])
    ctx.fillStyle = c.soil
    ctx.fill()
    ctx.strokeStyle = c.ink
    ctx.lineWidth = 2.5
    ctx.stroke()
}
function paintTufts(world, tufts) {
    const ctx = world.ctx, c = world.c, land = world.land
    if (land === "alpen" || land === "huegel" || land === "fjord" || land === "stadt" || land === "wald") {
        const blades = [], green = []
        for (let k = 0; k < tufts.length; k += 4) {
            const x = tufts[k], y = tufts[k + 1], s = (land === "stadt" ? 7 : 9) + 8 * tufts[k + 2]
            blades.push(x - 4, y, x - 9, y - s * 0.7, x, y, x + 1, y - s, x + 4, y, x + 10, y - s * 0.75)
            green.push(x - 2, y - 1, x - 5, y - s * 0.6, x + 2, y - 1, x + 5, y - s * 0.7)
        }
        strokes(ctx, blades, c.ink, 3)
        strokes(ctx, green, c.soilTop, 2.5)
        return
    }
    // snow, sand, ash, dust: flat crests instead of blades of grass
    ctx.beginPath()
    for (let k = 0; k < tufts.length; k += 4) {
        const slope = tufts[k + 3], x = tufts[k], y = tufts[k + 1], w = 12 + 70 * tufts[k + 2], h = land === "arktis" ? 9 : 6
        if (tufts[k + 2] > 0.2 || slope > 0.7 || slope < -0.7) continue
        ctx.moveTo(x - w, y + 1 - w * slope)
        ctx.quadraticCurveTo(x - w * 0.3, y - h * 1.8, x + w, y + 1 + w * slope)
        ctx.closePath()
    }
    ctx.fillStyle = c.soilTop
    ctx.fill()
    ctx.strokeStyle = c.ink
    ctx.lineWidth = 3
    ctx.stroke()
}

// ---------------------------------------------------------------- Behind the terrain: first the drawing, then the area

// Shadows in caves and under overhangs, so that no sky shines there.
// Light falls in at an angle from the open side: the further in, the deeper the shadow reaches.
function paintCaves(world, solid) {
    let any = false
    for (let k = 0; k < solid.length && !any; k++) for (let n = solid[k]; n; n = n.down) if (roofed(n)) any = true
    if (!any) return
    const ctx = world.ctx, c = world.c, rows = [], first = world.from + MARGIN - DEEP, count = PER_TILE + 2 * DEEP
    for (let k = 0; k < count; k++) {
        const list = [], source = columnOf(world, first + k)
        let grown = 0, thick = 0, bottom = -1e6
        for (let s = 0; s < source.length; s++) {
            const seg = source[s]
            if (seg[0] > bottom) {
                list.push({ t: bottom, b: seg[0], roofed: grown >= 12 || thick >= 40, left: DEEP, right: DEEP })
                grown = thick = 0
            }
            if (seg[2] <= ICE) grown += seg[1] - seg[0]
            thick += seg[1] - seg[0]
            bottom = seg[1]
        }
        rows.push(list)
    }
    const near = (gap, others, left) => {
        let best = DEEP
        for (let k = 0; k < others.length; k++) {
            const o = others[k]
            if (o.t < gap.b && gap.t < o.b) best = Math.min(best, o.roofed ? (left ? o.left : o.right) + 1 : 1)
        }
        return best
    }
    for (let k = 1; k < count; k++) for (const g of rows[k]) if (g.roofed) g.left = near(g, rows[k - 1], true)
    for (let k = count - 2; k >= 0; k--) for (const g of rows[k]) if (g.roofed) g.right = near(g, rows[k + 1], false)
    const marks = [], quads = [], fall = STEP * 1.25
    for (let k = MARGIN; k < count - MARGIN; k++) {
        const i = first + k, x = STEP * i
        for (const g of rows[k]) {
            if (!g.roofed) continue
            const inner = Math.min(g.left, g.right), closed = inner >= DEEP, lean = closed || g.left === g.right ? 0 : g.left < g.right ? 0.5 : -0.5
            const top = g.t * SCALE, floor = g.b * SCALE + 8
            const low = closed ? floor : Math.min(floor, top + fall * (inner - lean)), high = closed ? floor : Math.min(floor, top + fall * (inner + lean))
            if (k >= DEEP - 1 && k <= count - DEEP) quads.push(x, top - 8, low, high)
            const long = i % 3 ? 0 : Math.min(30 + 44 * scatter(i, 55), (low - top) * 0.6)
            if (long > 14) marks.push(x, top, x + long * 0.35, top + long)
        }
    }
    strokes(ctx, marks, c.caveInk, 3)
    ctx.beginPath()
    for (let k = 0; k < quads.length; k += 4) {
        ctx.moveTo(quads[k], quads[k + 1])
        ctx.lineTo(quads[k] + STEP, quads[k + 1])
        ctx.lineTo(quads[k] + STEP, quads[k + 3])
        ctx.lineTo(quads[k], quads[k + 2])
        ctx.closePath()
    }
    ctx.fillStyle = c.cave
    ctx.fill()
}

function paintLiquid(world, hazard) {
    const runs = []
    let first = -1
    for (let k = 0; k <= world.count; k++) {
        let open = false
        if (k < world.count) {
            const column = columnOf(world, world.from + k)
            for (let s = 0, above = -1; s < column.length && !open; s++) {      // air below the water level
                open = column[s][0] > above && column[s][0] > hazard.level
                above = column[s][1]
            }
        }
        if (open && first < 0) first = k
        if (!open && first >= 0) { runs.push(world.from + first - 1, world.from + k); first = -1 }
    }
    const ctx = world.ctx, c = world.c, level = hazard.level * SCALE, lava = hazard.kind === "lava", w = 54, h = 26
    for (let r = 0; r < runs.length; r += 2) {
        const x0 = runs[r] * STEP, x1 = (runs[r + 1] + 1) * STEP, crest = [], arcs = [], glow = []
        for (let x = x0; x <= x1; x += 4) crest.push(x, level + 5 * (ripple(x / 21, 3) - 0.5) + 2)
        ctx.beginPath()
        addLine(ctx, crest, 0)
        ctx.strokeStyle = c.ink
        ctx.lineWidth = 5
        ctx.stroke()
        // wave arcs and highlights
        for (let gy = 1; level + gy * h < HEIGHT; gy++) for (let gx = Math.floor(x0 / w) - 1; gx * w < x1; gx++) {
            const pick = scatter(gx, gy + 4200), x = (gx + 0.7 * pick + (gy % 2 ? 0.4 : 0)) * w, y = level + gy * h - 2
            if (pick < 0.55) arcs.push(x, y)
            else if (pick < 0.8) glow.push(x, y)
        }
        bows(ctx, arcs, 34, 8, c.liquidDark, 3)
        bows(ctx, glow, 28, 7, c.liquidTop, 4)
        // bright seam below the surface
        ctx.beginPath()
        addLine(ctx, crest, lava ? 9 : 7)
        ctx.strokeStyle = c.liquidTop
        ctx.lineWidth = lava ? 12 : 8
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(x0, HEIGHT)
        for (let k = 0; k < crest.length; k += 2) ctx.lineTo(crest[k], crest[k + 1])
        ctx.lineTo(x1, HEIGHT)
        ctx.closePath()
        ctx.fillStyle = c.liquid
        ctx.fill()
    }
}
function bows(ctx, list, long, rise, tone, width) {
    ctx.beginPath()
    for (let k = 0; k < list.length; k += 2) {
        const x = list[k], y = list[k + 1]
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + long * 0.25, y - rise, x + long * 0.5, y)
        ctx.quadraticCurveTo(x + long * 0.75, y + rise, x + long, y)
    }
    ctx.strokeStyle = tone
    ctx.lineWidth = width
    ctx.stroke()
}
