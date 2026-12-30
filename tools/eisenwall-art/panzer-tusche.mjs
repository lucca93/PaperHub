// Drawing helpers for the tank graphics: ink outline with slightly curved edges, areas, hatching, tracks.
// Everything is derived from fixed seeds, the same input yields byte-for-byte identical files.

export const INK = '#0B2436'
export const CREAM = '#FFF6E3'
export const STEEL = { light: '#E1E8EC', base: '#A9B9C4', dark: '#667B89' }
export const BRASS = { light: '#FFE38A', base: '#F2B31E', dark: '#B87A08' }
export const CANVAS = { light: '#F0D49A', base: '#D5AC63', dark: '#9C7335' }
export const TRACK = { belt: '#8D9CA6', gap: '#173242' }

let state = 1
export function reseed(text) {
    state = 2166136261
    for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
}
export function rnd() {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const jitter = amp => (rnd() * 2 - 1) * amp

export const n = v => String(Math.round(v * 10) / 10)
export const at = (x, y) => n(x) + ' ' + n(y)

// Corners [x, y, radius?] with a uniform default value
function corners(pts, r) {
    return pts.map((p, i) => {
        const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]
        const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1])
        const q = Math.min(p.length > 2 ? p[2] : r, da * .48, db * .48)
        return { p, q,
            a: [p[0] + (a[0] - p[0]) / da * q, p[1] + (a[1] - p[1]) / da * q],
            b: [p[0] + (b[0] - p[0]) / db * q, p[1] + (b[1] - p[1]) / db * q] }
    })
}

export function outline(pts, r = 0, amp = .8) {
    const c = corners(pts, r)
    let d = 'M' + at(...c[0].b)
    for (let i = 1; i <= c.length; ++i) {
        const from = c[i - 1].b, k = c[i % c.length], to = k.a
        const len = Math.hypot(to[0] - from[0], to[1] - from[1])
        const w = len < 12 ? 0 : jitter(Math.min(amp, len / 40 + .3)) * 2
        if (w) d += 'Q' + at((from[0] + to[0]) / 2 - (to[1] - from[1]) / len * w, (from[1] + to[1]) / 2 + (to[0] - from[0]) / len * w) + ' ' + at(...to)
        else if (len > .1) d += 'L' + at(...to)
        if (k.q > .1) d += 'Q' + at(k.p[0], k.p[1]) + ' ' + at(...k.b)
    }
    return d + 'Z'
}

// The same shape as a polygon, basis for partial areas and hatching
export function flat(pts, r = 0) {
    const out = []
    for (const k of corners(pts, r)) {
        if (k.q < 1) { out.push([k.p[0], k.p[1]]); continue }
        for (const t of k.q > 5 ? [0, .33, .67, 1] : [0, .5, 1])
            out.push([0, 1].map(i => (1 - t) * (1 - t) * k.a[i] + 2 * t * (1 - t) * k.p[i] + t * t * k.b[i]))
    }
    return out
}

export const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
export const shift = (pts, dx, dy, s = 1) => pts.map(p => p.length > 2 ? [p[0] * s + dx, p[1] * s + dy, p[2] * s] : [p[0] * s + dx, p[1] * s + dy])
export const ring = (x, y, r, k = 20) => Array.from({ length: k }, (_, i) => [x + r * Math.cos(i / k * 2 * Math.PI), y + r * Math.sin(i / k * 2 * Math.PI)])

// Clip a polygon to a convex region
export function clip(poly, zone) {
    let area = 0
    zone.forEach((p, i) => { const q = zone[(i + 1) % zone.length]; area += p[0] * q[1] - q[0] * p[1] })
    const z = area < 0 ? zone.slice().reverse() : zone
    let out = poly
    for (let i = 0; i < z.length && out.length; ++i) {
        const a = z[i], b = z[(i + 1) % z.length]
        const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        const next = []
        out.forEach((p, k) => {
            const q = out[(k + 1) % out.length], sp = side(p), sq = side(q)
            if (sp >= 0) next.push(p)
            if (sp * sq < 0) { const t = sp / (sp - sq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]) }
        })
        out = next
    }
    return out
}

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

export const poly = pts => pts.length ? 'M' + pts.map(p => at(p[0], p[1])).join('L') + 'Z' : ''

// Parallel ink strokes within the polygon, angle in degrees, running out to different lengths
export function hatch(pts, angle = 60, gap = 9, inset = 3, fade = .35) {
    if (pts.length < 3) return ''
    const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180)
    const rot = pts.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c])
    const ys = rot.map(p => p[1]), top = Math.min(...ys), bottom = Math.max(...ys)
    let d = ''
    for (let y = top + gap * .7; y < bottom - 1; y += gap) {
        const cuts = []
        rot.forEach((p, i) => { const q = rot[(i + 1) % rot.length]; if ((p[1] <= y) !== (q[1] <= y)) cuts.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])) })
        cuts.sort((a, b) => a - b)
        for (let k = 0; k + 1 < cuts.length; k += 2) {
            const a = cuts[k] + inset, b = cuts[k + 1] - inset, end = a + (b - a) * (1 - fade * rnd())
            if (end - a > 3.5) d += 'M' + at(a * c - y * s, a * s + y * c) + 'L' + at(end * c - y * s, end * s + y * c)
        }
    }
    return d
}

export const dot = (x, y, r) => `M${at(x - r, y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`
export const dots = (list, r) => list.map(p => dot(p[0], p[1], r)).join('')
export const fill = (d, color) => d ? `<path d="${d}" fill="${color}"/>` : ''
export const line = (d, w = 5, color = INK) => d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>` : ''
export const both = (d, color, w = 5, ink = INK) => `<path d="${d}" fill="${color}" stroke="${ink}" stroke-width="${w}"/>`

// A sheet collects parts. The outer outline is created by drawing all outlines wider at the very bottom.
export function sheet(outer = 10) {
    const parts = [], shell = []
    const self = {
        add(...s) { parts.push(...s); return self },
        // o: r corner radius, facets [[colour, region]…], hatch [[region, angle, spacing]…], w stroke width
        plate(pts, color, o = {}) {
            const d = outline(pts, o.r || 0, o.amp === undefined ? .8 : o.amp)
            if (!o.inner) shell.push(d)
            const area = flat(pts, o.r || 0), w = o.w || 5
            if (!o.facets && !o.hatch) { parts.push(both(d, color, w)); return self }
            parts.push(fill(d, color))
            for (const f of o.facets || []) parts.push(fill(pieces(f[1]).map(z => poly(clip(area, z))).join(''), f[0]))
            const marks = (o.hatch || []).map(h => hatch(clip(area, h[0]), h[1], h[2], h[3], h[4])).join('')
            parts.push(line(marks, o.hw || 3.4), line(d, w))
            return self
        },
        disc(x, y, r, color, w = 5, inner = false) {
            if (!inner) shell.push(dot(x, y, r))
            parts.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${color}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`)
            return self
        },
        under(d) { shell.push(d); return self },
        done() { return (shell.length && outer ? `<path d="${shell.join('').replace(/\d+\.\d/g, v => Math.round(v))}" fill="${INK}" stroke="${INK}" stroke-width="${outer}"/>` : '') + parts.join('') },
        shell() { return shell.join('') }
    }
    return self
}

// Track band around a group of wheels [x, y, r]: outside and inside as arcs and tangents, plus the link joints
export function belt(wheels, t, step = 11) {
    const around = extra => {
        const pts = []
        wheels.forEach((w, k) => { for (let i = 0; i < 180; ++i) { const a = i / 90 * Math.PI; pts.push([w[0] + (w[2] + extra) * Math.cos(a), w[1] + (w[2] + extra) * Math.sin(a), k]) } })
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1])
        const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
        const half = list => { const h = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop(); h.push(p) } h.pop(); return h }
        let hull = half(pts).concat(half(pts.slice().reverse()))
        const first = hull.findIndex((p, i) => p[2] !== hull[(i + hull.length - 1) % hull.length][2])
        hull = hull.slice(first).concat(hull.slice(0, first))
        let d = 'M' + at(hull[0][0], hull[0][1]), run = 0
        hull.forEach((p, i) => {
            const next = hull[(i + 1) % hull.length], r = n(wheels[p[2]][2] + extra)
            if (i > run && next[2] !== p[2]) d += `A${r} ${r} 0 0 1 ${at(p[0], p[1])}`
            if (next[2] !== p[2]) { run = i + 1; if (i + 1 < hull.length) d += 'L' + at(next[0], next[1]) }
        })
        return { d: d + 'Z', hull }
    }
    const outer = around(t), inner = around(0), h = outer.hull
    const lens = h.map((p, i) => Math.hypot(h[(i + 1) % h.length][0] - p[0], h[(i + 1) % h.length][1] - p[1]))
    const total = lens.reduce((a, b) => a + b, 0), count = Math.round(total / step)
    let ticks = '', i = 0, passed = 0
    for (let k = 0; k < count; ++k) {
        const goal = k * total / count
        while (passed + lens[i] < goal) passed += lens[i++]
        const p = h[i], q = h[(i + 1) % h.length], f = (goal - passed) / lens[i], x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f
        const nx = -(q[1] - p[1]) / lens[i], ny = (q[0] - p[0]) / lens[i]
        ticks += 'M' + at(x - nx * .4, y - ny * .4) + 'L' + at(x + nx * t, y + ny * t)
    }
    return { outer: outer.d, inner: inner.d, ticks }
}

export const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>\n`
