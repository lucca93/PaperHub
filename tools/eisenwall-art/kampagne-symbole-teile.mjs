// Shared building blocks of the campaign icons. Style as in panzer-symbole.mjs: thick ink, light rim,
// light from the upper left, three tones per colour.
import { INK, CREAM, STEEL, BRASS, reseed, sheet, box, line, fill, dot, dots, poly, at } from './panzer-tusche.mjs'
import { shell, star } from './panzer-symbole.mjs'

export const RED = { light: '#FF8A6B', base: '#E8371F', dark: '#A31A10' }
export const EARTH = { light: '#D9A566', base: '#B0763A', dark: '#7A4A1E' }
export const TEAL = { light: '#7FD3C8', base: '#1C9C90', dark: '#0C5F5C' }
export const FLAME = { light: '#FFE169', base: '#FF9A1F', dark: '#D9560E' }
export const OLIVE = { light: '#B3C26C', base: '#74863B', dark: '#465426' }
export const SAND = { light: '#FBEFC9', base: '#E9D09A', dark: '#BF9A58' }
export const RUST = { light: '#E88A58', base: '#BF5328', dark: '#7F3214' }
export const NIGHT = { light: '#5D7A8C', base: '#33505F', dark: '#1B3442' }
export const SKY = { light: '#BDE6F5', base: '#56B4DC', dark: '#1F78A8' }

export { shell, star }

export const turn = (pts, deg, cx, cy) => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180)
    return pts.map(p => [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c].concat(p.slice(2)))
}

export function icon(name, paint) {
    reseed(name)
    const s = sheet(0), traces = []
    // Open lines need the light rim separately, otherwise their area would be filled
    s.trace = (d, w, color = INK) => { traces.push([d, w]); s.add(line(d, w, color)); return s }
    // Coloured stroke with ink outline
    s.cord = (d, w, color) => { traces.push([d, w + 7]); s.add(line(d, w + 7), line(d, w, color)); return s }
    paint(s)
    const shape = s.shell()
    return (shape ? `<path d="${shape}" fill="${CREAM}" stroke="${CREAM}" stroke-width="13"/>` : '')
        + traces.map(t => line(t[0], t[1] + 6, CREAM)).join('')
        + (shape ? `<path d="${shape}" fill="${INK}" stroke="${INK}" stroke-width="7.5"/>` : '') + s.done()
}

// Block from the front: light strip left or top, darker one right or bottom
export function slab(s, x0, y0, x1, y1, tone, o = {}) {
    const k = o.k || 5
    s.plate([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], tone.base, { r: o.r === undefined ? 3 : o.r, amp: .3, w: o.w || 5, inner: o.inner,
        facets: o.flat ? [[tone.light, box(x0, y0, x1, y0 + k)], [tone.dark, box(x0, y1 - k, x1, y1)]]
            : [[tone.light, box(x0, y0, x0 + k, y1)], [tone.dark, box(x1 - k, y0, x1, y1)]] })
    return s
}

// Small tank from the side. x, y = centre of the bottom edge, w = width of the track, up = barrel angle
export function mini(s, x, y, w, tone, o = {}) {
    const k = w / 54, m = o.flip ? -1 : 1, X = v => x + m * v * k, Y = v => y + v * k, W = o.w || 5
    const P = list => { const r = list.map(p => [X(p[0]), Y(p[1])].concat(p.length > 2 ? [p[2] * k] : [])); return m < 0 ? r.reverse() : r }
    const a = (o.up || 0) * Math.PI / 180, bx = 8, by = -26
    if (!o.bare) s.trace(`M${at(X(bx), Y(by))}L${at(X(bx + 24 * Math.cos(a)), Y(by - 24 * Math.sin(a)))}`, 6.5 * Math.max(.8, k))
    s.plate(P([[-14, -19], [-11, -32, 4], [9, -32, 5], [14, -19]]), tone.base, { r: 2, amp: .2, w: W, facets: [[tone.light, box(x - 40, Y(-40), x + 40, Y(-27))]] })
    s.plate(P([[-26, -10], [-20, -20, 3], [20, -20, 3], [27, -11]]), tone.base, { r: 2, amp: .2, w: W, facets: [[tone.light, box(x - 60, Y(-24), x + 60, Y(-16))]] })
    s.plate(P([[-27, -7, 5], [-20, -13, 4], [20, -13, 4], [27, -7, 5], [20, 0, 4], [-20, 0, 4]]), NIGHT.base, { r: 3, amp: 0, w: W })
    s.add(fill(dots([-16, -5.5, 5.5, 16].map(v => [X(v), Y(-6.5)]), 2.9 * k), CREAM))
    return s
}

// Cogwheel
export function gear(x, y, r, teeth, depth) {
    const g = []
    for (let i = 0; i < teeth; ++i) for (const [f, q] of [[-.3, r - depth], [-.19, r], [.19, r], [.3, r - depth]]) {
        const a = (i + f + .5) / teeth * 2 * Math.PI
        g.push([x + q * Math.cos(a), y + q * Math.sin(a)])
    }
    return g
}

export function bolt(s, x, y, k = 1, o = {}) {
    const P = [[6, -26], [-15, 5], [-2, 6], [-8, 28], [16, -6], [2, -7], [13, -26]]
    s.plate(P.map(p => [x + p[0] * k, y + p[1] * k]), FLAME.light, { r: 1.5 * k, amp: .1, w: o.w || 4.5, inner: o.inner,
        facets: [[FLAME.base, [[x + 2 * k, y - 6 * k], [x + 20 * k, y - 8 * k], [x - 10 * k, y + 34 * k], [x - 4 * k, y + 8 * k]]]] })
    return s
}

export function burst(s, x, y, r, k = 8, a0 = -80, o = {}) {
    s.plate(star(x, y, r, r * .55, k, a0, .16), o.color || FLAME.base, { r: 1, amp: .2, w: o.w || 4.5, inner: o.inner })
    s.add(fill(poly(star(x, y, r * .66, r * .38, k, a0)), o.core || FLAME.light))
    return s
}

export function crown(s, x, y, w, o = {}) {
    const h = w * .62, l = x - w / 2, r = x + w / 2
    s.plate([[l + w * .07, y], [l, y - h * .72, 1], [l + w * .27, y - h * .42], [x, y - h, 1], [r - w * .27, y - h * .42], [r, y - h * .72, 1], [r - w * .07, y]], BRASS.base, {
        r: 1, amp: .2, w: o.w || 5, inner: o.inner,
        facets: [[BRASS.light, [[l - 2, y - h], [x, y - h - 2], [x - w * .1, y], [l, y]]], [BRASS.dark, box(l, y - h * .2, r, y)]] })
    s.add(fill(dots([[l, y - h * .76], [x, y - h * 1.04], [r, y - h * .76]], w * .055), INK))
    return s
}

export { INK, CREAM, STEEL, BRASS, box, line, fill, dot, dots, poly, at }
