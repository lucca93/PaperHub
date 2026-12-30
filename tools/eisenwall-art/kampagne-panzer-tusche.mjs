// Construction kit for the campaign vehicles. Same handling as panzer-tusche.mjs, but instead of finished SVG colours
// it produces paint commands with colour roles, which the game paints with paint, camouflage and components (tankart/paint.mjs).
//
// A paint command: [path, fill, outline, width, slot, inner, fine]
//   fill, outline     colour role or ''. 'base' carries the camouflage pattern, 'plain' is the same colour without it
//   slot              component slot the surface belongs to, or ''. Used for highlighting in the workshop
//   inner             [[path, role, width]…] between fill and outline: light, shadow, hatching
//   fine              1 = only at large size (workshop, garage)
import { reseed, outline, flat, box, clip, poly, hatch, dot, dots, at, n, belt, ring, shift, rnd } from './panzer-tusche.mjs'

export { reseed, outline, flat, box, clip, poly, dot, dots, at, n, ring, shift, rnd }
export const INK = 'ink', CREAM = 'cream', LAMP = 'lamp', GLASS = 'glass', GLOW = 'glow', RED = 'red', WARN = 'warn', EMBER = 'ember'
export const PAINT = { light: 'light', base: 'base', dark: 'dark', plain: 'plain' }
export const STEEL = { light: 'steelL', base: 'steel', dark: 'steelD' }
export const BRASS = { light: 'brassL', base: 'brass', dark: 'brassD' }
export const CANVAS = { light: 'canvasL', base: 'canvas', dark: 'canvasD' }
export const TRACK = { belt: 'track', gap: 'gap' }

export const fill = (d, role) => d ? [d, role, '', 0] : null
export const line = (d, w = 5, role = INK) => d ? [d, '', role, Number(w)] : null
export const both = (d, role, w = 5) => [d, role, INK, Number(w)]
export const seg = (...pts) => 'M' + pts.map(p => at(p[0], p[1])).join('L')
export const lines = list => list.map(l => seg(...l)).join('')

// Split concave regions into triangles because clip only knows convex regions
function pieces(zone) {
    const turnAt = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    let area = 0
    zone.forEach((p, i) => { const q = zone[(i + 1) % zone.length]; area += p[0] * q[1] - q[0] * p[1] })
    const left = area < 0 ? zone.slice().reverse() : zone.slice(), out = []
    if (left.every((p, i) => turnAt(p, left[(i + 1) % left.length], left[(i + 2) % left.length]) >= 0)) return [zone]
    while (left.length > 3) {
        const m = left.length
        const ear = left.findIndex((b, i) => {
            const a = left[(i + m - 1) % m], c = left[(i + 1) % m]
            return turnAt(a, b, c) > 0 && left.every(p => p === a || p === b || p === c || turnAt(a, b, p) < 0 || turnAt(b, c, p) < 0 || turnAt(c, a, p) < 0)
        })
        if (ear < 0) throw new Error('Area overlaps itself: ' + JSON.stringify(zone))
        out.push([left[(ear + m - 1) % m], left[ear], left[(ear + 1) % m]])
        left.splice(ear, 1)
    }
    return out.concat([left])
}

const areaOf = pts => Math.abs(pts.reduce((sum, p, i) => { const q = pts[(i + 1) % pts.length]; return sum + p[0] * q[1] - q[0] * p[1] }, 0)) / 2

// A sheet collects paint commands and also the outline for the thick outer contour.
export function sheet() {
    const ops = [], shell = []
    let place = '', isFine = false
    const self = {
        ops,
        shell: () => shell.join('').replace(/\d+\.\d/g, v => Math.round(v)),
        slot(id) { place = id; return self },                       // applies to everything that follows
        fine(...list) { isFine = true; self.add(...list); isFine = false; return self },
        add(...list) {
            for (const op of list) {
                if (!op) continue
                const row = [op[0], op[1], op[2], op[3], place]
                if (op[5] || isFine) row.push(op[5] || 0)
                if (isFine) row.push(1)
                ops.push(row)
            }
            return self
        },
        under(d) { shell.push(d); return self },
        // o: r corner radius, facets [[role, region]…], hatch [[region, angle, spacing, edge]…], w stroke width,
        //    amp jitter of the edge, inner = not in the outer outline
        plate(pts, role, o = {}) {
            const d = outline(pts, o.r || 0, o.amp === undefined ? .8 : o.amp), area = flat(pts, o.r || 0)
            if (!o.inner) shell.push(d)
            const inside = (o.facets || []).map(f => [pieces(f[1]).map(z => poly(clip(area, z))).join(''), f[0], 0]).filter(f => f[0])
            const marks = (o.hatch || []).map(h => hatch(clip(area, h[0]), h[1], h[2], h[3], h[4])).join('')
            if (marks) inside.push([marks, INK, o.hw || 3.4])
            const op = [d, role === 'base' && areaOf(area) < 420 ? 'plain' : role, INK, o.w || 5, '', inside.length ? inside : 0]
            return self.add(op)
        },
        disc(x, y, r, role, w = 5, inner = false) {
            if (!inner) shell.push(dot(x, y, r))
            return self.add([dot(x, y, r), role, w ? INK : '', w])
        },
        // Pipe or pole along a path: ink outline, colour, highlight
        pipe(d, w, role = STEEL.base, gloss = '') {
            self.add(line(d, w + 5), line(d, w, role))
            if (gloss) self.add(line(d, w * .32, gloss))
            return self
        }
    }
    return self
}

// Track line in the middle of the band. The game paints the band itself depending on the track type.
export function chain(wheels, t, step = 11) {
    const path = belt(wheels.map(w => [w[0], w[1], w[2] + t / 2]), 0, 50).outer
    let length = 0, from = null, first = null
    for (const m of path.matchAll(/([MLA])([^MLAZ]*)/g)) {
        const v = m[2].trim().split(/[ ,]+/).map(Number), to = v.slice(-2)
        if (from) {
            const c = Math.hypot(to[0] - from[0], to[1] - from[1])
            length += m[1] === 'A' ? 2 * v[0] * Math.asin(Math.min(1, c / 2 / v[0])) : c
        } else first = to
        from = to
    }
    length += Math.hypot(first[0] - from[0], first[1] - from[1])
    return { path, t, step: Math.round(1e4 * length / Math.round(length / step)) / 1e4 }
}

// Road wheels [x, y, r]. style: 'nabe' (dish with bolts), 'speiche', 'scheibe' (plain, double ring)
export function wheels(s, list, style = 'nabe', bolts = 5) {
    let tyre = '', rim = '', bolt = '', hub = '', shine = '', spokes = '', groove = ''
    for (const [x, y, r] of list) {
        const m = r * .7
        tyre += dot(x, y, r); rim += dot(x, y, m); hub += dot(x, y, r * .3); groove += dot(x, y, m * .8)
        for (let i = 0; i < bolts; ++i) {
            const a = (i / bolts + .05) * 2 * Math.PI, c = Math.cos(a), q = Math.sin(a)
            bolt += dot(x + c * r * .5, y + q * r * .5, r * .085)
            spokes += seg([x + c * r * .28, y + q * r * .28], [x + c * m * .95, y + q * m * .95])
        }
        shine += `M${at(x - m * .82, y - m * .1)}A${n(m * .83)} ${n(m * .83)} 0 0 1 ${at(x + m * .1, y - m * .82)}`
    }
    const r = list[Math.floor(list.length / 2)][2]
    s.add(fill(tyre, INK), [rim, 'plain', '', 0])
    s.fine(line(groove, 1.4))
    s.add(line(shine, n(r * .2), PAINT.light))
    if (style === 'nabe') s.add(fill(bolt, INK))
    if (style === 'speiche') s.add(line(spokes, n(r * .15)))
    if (style === 'scheibe') s.add(line(list.map(w => dot(w[0], w[1], w[2] * .48)).join(''), n(r * .11)))
    s.add(both(hub, STEEL.light, n(r * .15)))
    return s
}

// Suspension between hull (bottom edge top) and the road wheels road = [[x, y, r]…]
const SPRINGS = {
    feder(s, road, top) {       // Coil springs in the gaps between the wheels
        for (let i = 0; i + 1 < road.length; ++i) {
            const x = (road[i][0] + road[i + 1][0]) / 2, y0 = top - 2, y1 = (road[i][1] + road[i + 1][1]) / 2 + 1, w = 4.4, turns = Math.max(2, Math.round((y1 - y0) / 6.5))
            s.plate(box(x - w, y0, x + w, y1), STEEL.light, { w: 4, amp: 0, inner: true, r: 2 })
            let coil = ''
            for (let k = 0; k < turns; ++k) coil += seg([x - w, y0 + (k + .8) * (y1 - y0) / turns], [x + w, y0 + (k + .3) * (y1 - y0) / turns])
            s.add(line(coil, 2.8))
        }
    },
    balken(s, road, top) {      // two wheels on each rocker
        for (let i = 0; i < road.length; i += 2) {
            const a = road[i], b = road[i + 1] || [a[0] + (a[2] * 1.4) * (i ? -1 : 1), a[1] - 2, a[2]]
            const l = a[0] < b[0] ? a : b, r = l === a ? b : a, m = (l[0] + r[0]) / 2, y = (a[1] + b[1]) / 2
            s.plate([[m - 8, top - 3], [m + 8, top - 3], [m + 5, y - 5], [m - 5, y - 5]], STEEL.dark, { w: 4, amp: 0, inner: true })
            s.plate([[l[0] - 6, y - 5], [m - 9, y - 11], [m + 9, y - 11], [r[0] + 6, y - 5], [r[0] + 6, y + 5], [l[0] - 6, y + 5]], STEEL.base, {
                r: 4, w: 4, amp: .2, inner: true, facets: [[STEEL.light, box(l[0] - 9, y - 14, r[0] + 9, y - 3)]] })
            s.add(both(dots([[l[0], y], [r[0], y]], 3.4), STEEL.light, 3), fill(dot(m, y - 4, 3), INK))
        }
    },
    hydraulik(s, road, top) {   // slanted cylinders, all in the same direction
        for (const [x, y, r] of road) {
            const reach = Math.min(20, r * .95), x1 = x - reach, y1 = top + 1
            s.add(line(seg([x, y], [x1, y1]), 12), line(seg([x, y], [x1, y1]), 3.6, STEEL.light))
            const mx = x + (x1 - x) * .42, my = y + (y1 - y) * .42
            s.add(line(seg([mx, my], [x1, y1]), 14), line(seg([mx, my], [x1, y1]), 8, WARN))
            s.add(both(dot(x, y, 4.6), STEEL.light, 3.4))
        }
    }
}
export function suspension(road, top) {
    const out = {}
    for (const id of Object.keys(SPRINGS)) { const s = sheet().slot('fahrwerk'); SPRINGS[id](s, road, top); out[id] = s.ops }
    return out
}

// Additional armour. zones: cheek = polygon of the turret front, glacis = polygon of the hull front, skirt = [x0, x1, y0, y1, panels],
// cage = [[x0, y0, x1, y1]…] slanted grid frames (top edge, bottom edge) with width, group 'turret' or 'hull'
const towards = (pts, k) => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; return pts.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]) }
const boundsOf = pts => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]

function bolted(s, pts) {
    const [, y0, , y1] = boundsOf(pts)
    s.plate(pts, PAINT.light, { r: 3, w: 5, facets: [[PAINT.dark, box(-20, y1 - (y1 - y0) * .3, 400, y1 + 5)]] })
    s.add(fill(dots(towards(pts, .68), 3), INK))
    s.fine(line(outline(towards(pts, .86), 2, 0), 1.3))
}
function tiled(s, pts, tw = 14, th = 11) {
    const [x0, y0, x1, y1] = boundsOf(pts), area = flat(pts, 0)
    s.plate(pts, 'ceramic', { r: 1, w: 5, facets: [['ceramicD', box(-20, y1 - (y1 - y0) * .34, 400, y1 + 5)]] })
    let grid = ''
    for (let y = y0 + th, row = 0; y < y1 + th; y += th, ++row) {
        if (y < y1 - 3) grid += strokeIn(area, [[x0 - 5, y], [x1 + 5, y]])
        for (let x = x0 + (row % 2 ? tw / 2 : tw); x < x1; x += tw) grid += strokeIn(area, [[x, y - th], [x, y]])
    }
    s.add(line(grid, 3))
}
// Clip a segment to a polygon (accurate enough for joints)
function strokeIn(area, [a, b]) {
    const cuts = [0, 1], dx = b[0] - a[0], dy = b[1] - a[1]
    area.forEach((p, i) => {
        const q = area[(i + 1) % area.length], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex
        if (Math.abs(den) < 1e-9) return
        const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / den
        if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t)
    })
    cuts.sort((x, y) => x - y)
    let d = ''
    for (let i = 0; i + 1 < cuts.length; ++i) {
        const m = (cuts[i] + cuts[i + 1]) / 2, x = a[0] + dx * m, y = a[1] + dy * m
        let hit = false
        area.forEach((p, k) => { const q = area[(k + 1) % area.length]; if ((p[1] > y) !== (q[1] > y) && x < p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])) hit = !hit })
        if (hit && (cuts[i + 1] - cuts[i]) * Math.hypot(dx, dy) > 3) d += seg([a[0] + dx * cuts[i], a[1] + dy * cuts[i]], [a[0] + dx * cuts[i + 1], a[1] + dy * cuts[i + 1]])
    }
    return d
}
function skirts(s, [x0, x1, y0, y1, count]) {
    const w = (x1 - x0) / count
    for (let i = 0; i < count; ++i) {
        const a = x0 + i * w, b = a + w, first = i === 0, last = i === count - 1
        s.plate([[a, y0], [b, y0], [b - (last ? 9 : 0), y1], [a + (first ? 9 : 0), y1]], i % 2 ? PAINT.light : PAINT.base, {
            r: 2, facets: [[PAINT.dark, box(a - 5, y1 - (y1 - y0) * .32, b + 5, y1 + 5)], ...(i % 2 ? [[PAINT.base, box(a - 5, y0 + 7, b + 5, y1 - (y1 - y0) * .32)]] : [[PAINT.light, box(a - 5, y0 - 5, b + 5, y0 + 7)]])] })
        s.add(fill(dots([[a + w * .25, y0 + (y1 - y0) * .42], [a + w * .75, y0 + (y1 - y0) * .42]], 3), INK))
    }
}
// Grid frame: from (x0, y0) to (x1, y1), horizontal bars
function bars(s, [x0, y0, x1, y1]) {
    const rows = Math.max(3, Math.round((y1 - y0) / 9)), d = []
    for (let i = 0; i <= rows; ++i) d.push([[x0, y0 + (y1 - y0) * i / rows], [x1, y0 + (y1 - y0) * i / rows]])
    s.add(line(lines([[[x0 + 4, y0 - 2], [x0 + 4, y1 + 2]], [[x1 - 4, y0 - 2], [x1 - 4, y1 + 2]]]), 8), line(lines(d), 6.4), line(lines(d), 2.4, STEEL.light),
        line(lines([[[x0 + 4, y0], [x0 + 4, y1]], [[x1 - 4, y0], [x1 - 4, y1]]]), 3.4, STEEL.base))
}

export function armor(z) {
    const make = draw => {
        const hull = sheet().slot('panzerung'), turret = sheet().slot('panzerung')
        draw(hull, turret)
        return { hull: hull.ops, turret: turret.ops, shell: hull.shell() + turret.shell() }
    }
    return {
        platten: make((h, t) => { for (const g of z.glacis || []) bolted(h, g); for (const c of z.cheek || []) bolted(t, c) }),
        schuerzen: make(h => { if (z.skirt) skirts(h, z.skirt) }),
        keramik: make((h, t) => { for (const g of z.glacis || []) tiled(h, g); for (const c of z.cheek || []) tiled(t, c) }),
        kaefig: make((h, t) => { for (const c of z.cage || []) bars(c[4] === 'hull' ? h : t, c) })
    }
}
