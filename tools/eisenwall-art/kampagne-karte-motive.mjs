// Small motifs of the mission map. x, y = centre of the bottom edge, light from the left.
import { kurve } from "../landmarken/plaettchen/grundlagen.mjs"

export const INK = "#40352A"
const ink = (p, pts, w = 1.8, o) => p.line(pts, INK, w, Object.assign({ p: 1 }, o))
const area = (p, pts, color, o) => p.fill(pts, color, Object.assign({ p: 1 }, o))

export function fir(p, x, y, h, tone = ["#6F8A4C", "#4C6638"], snow) {
    const t = p.spruce(x, y, h), half = [[x, y - h]].concat(t.slice(1, Math.floor(t.length / 2) - 1), [[x + h * .03, y - h * .08]])
    area(p, t, tone[0]); area(p, half, tone[1])
    if (snow) area(p, [[x, y - h], [x + h * .1, y - h * .68], [x + h * .02, y - h * .74], [x - h * .12, y - h * .64]], "#FFFFFF")
    ink(p, t, 1.5, { closed: true })
}

export function tree(p, x, y, r, tone = ["#A9BA62", "#7F9446"]) {
    ink(p, [[x, y], [x, y - r]], 2.4)
    const pts = [], n = 8
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, k = r * p.r(.86, 1.12); pts.push([x + Math.cos(a) * k, y - r * 1.5 + Math.sin(a) * k * .92]) }
    area(p, pts, tone[0], { smooth: true })
    area(p, [[x + r * .1, y - r * .7], [x + r * .5, y - r * 1.2], [x + r * .55, y - r * 2], [x + r * .92, y - r * 1.6], [x + r * .8, y - r * .95], [x + r * .3, y - r * .62]], tone[1], { smooth: true })
    ink(p, pts, 1.6, { closed: true, smooth: true })
}

// Single mountain with ridge, snow cap and hatching on the shadow side
export function peak(p, x, y, w, h, o = {}) {
    const L = [x - w / 2, y], T = [x, y - h], R = [x + w * .54, y + 2], light = o.light || "#DCD8C2", dark = o.dark || "#98A19A", snow = o.snow === undefined ? .42 : o.snow
    const sil = p.fractal([L, [x - w * .22, y - h * .5], T, [x + w * .2, y - h * .56], R], .13, Math.max(6, w / 14)), m = sil.marks[2]
    const spine = [T]
    for (let i = 1; i <= 6; i++) spine.push([x + (i % 2 ? w * .07 : -w * .035) + w * .015 * i, y - h * (1 - i / 6)])
    const foot = []
    for (let i = 1; i < 6; i++) foot.push([R[0] + (L[0] - R[0]) * i / 6, y + p.n(3)])
    const shade = sil.slice(m).concat([[x + w * .3, y + 3]], spine.slice().reverse())
    area(p, sil.concat(foot), light); area(p, shade, dark)
    p.hatch(shade, 58, Math.max(5, w / 20), INK, 1.2, { min: 8, max: 26, keep: .7, inset: 3, p: 1, op: .7 })
    if (snow) {
        const line = y - h * (1 - snow), top = sil.filter(q => q[1] < line), zig = []
        const x0 = top[0][0], x1 = top[top.length - 1][0], n = Math.max(4, Math.round((x1 - x0) / (w * .07)))
        for (let i = 1; i < n; i++) { const t = 1 - i / n, roof = y - h + Math.abs(x0 + (x1 - x0) * t - x) / (w * .5) * h * .9; zig.push([x0 + (x1 - x0) * t, Math.max(roof + 3, line + (i % 2 ? h * p.r(.06, .16) : -h * p.r(.02, .1)))]) }
        const cap = top.concat(zig)
        area(p, cap, "#FFFFFF")
        const right = zig.filter(q => q[0] > x)
        area(p, sil.slice(m).filter(q => q[1] < line).concat(right, [[x + w * .02, line - h * .08], [x + w * .05, y - h * .8]]), "#C4D6DE")
        ink(p, zig, 1.3)
    }
    for (let k = 0; k < (o.ribs === undefined ? 2 : o.ribs); k++) { const sx = x - w * p.r(.1, .3), sy = y - h * p.r(.22, .42); ink(p, [[sx, sy], [sx + w * .04, sy + h * .1], [sx + w * .02, sy + h * .2]], 1.3) }
    ink(p, spine.slice(0, 5), 1.5)
    p.ribbon(sil, INK, o.w || 2.4, { p: 1, gap: .03 })
}

// Dune with a curved crest: bright windward side on the left, shadow on the right
export function dune(p, x, y, w, h) {
    const q = (a, b) => [x + w * a, y + h * b]
    const left = kurve([q(-.5, .14), q(-.3, -.16), q(-.06, -.74), q(.1, -1)], false, 5), right = kurve([q(.1, -1), q(.24, -.62), q(.36, -.18), q(.5, .14)], false, 5)
    const ridge = kurve([q(.1, -1), q(.04, -.62), q(.12, -.24), q(.05, .1), q(-.06, .34)], false, 5)
    area(p, left.concat(ridge, [q(-.3, .3)]), "#FFEBB2")
    const lee = right.concat([q(.3, .36), q(.1, .44)], ridge.slice().reverse())
    area(p, lee, "#DDA652")
    p.hatch(lee, 32, 6, "#8A5F2C", 1.2, { min: 6, max: 24, keep: .7, p: 1 })
    ink(p, left.concat(right.slice(1)), 1.9); ink(p, ridge, 1.6)
    for (let i = 0; i < 3; i++) p.line([q(-.4 + i * .06, .1 - i * .2), q(-.26 + i * .06, -.02 - i * .24), q(-.12 + i * .05, .02 - i * .26)], "#C98F3C", 1.3, { p: 1, smooth: true })
}

export function rubble(p, x, y, w, tone = "#CDB795") {
    for (let i = 0; i < 4; i++) { const rx = x + (i - 1.5) * w / 4 + p.n(2), s = p.r(3, 6); const pts = [[rx - s, y + p.n(1)], [rx - s * .5, y - s], [rx + s * .5, y - s * p.r(.7, 1.1)], [rx + s, y]]; area(p, pts, tone); ink(p, pts, 1.4, { closed: true }) }
}

export function crater(p, x, y, r) {
    const oval = k => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI, q = r * k * p.r(.9, 1.1); return [x + Math.cos(a) * q, y + Math.sin(a) * q * .5] })
    area(p, oval(1), "#C6AC82", { smooth: true }); area(p, oval(.66), "#8D7350", { smooth: true })
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + i * .16) , c = Math.cos(a), s = Math.sin(a) * .5; ink(p, [[x + c * r * 1.15, y + s * r * 1.15], [x + c * r * 1.45, y + s * r * 1.45]], 1.2) }
}

// House ruin: jagged facade with empty windows, narrow side wall
export function shellHouse(p, x, y, w, h, tone) {
    const wall = tone || p.pick(["#E9D3AC", "#D9A888", "#E2C79C", "#C9BBA2"]), side = "#9C7F62", d = w * .28
    const jag = [[x - w / 2, y - h * p.r(.75, 1)]]
    for (let i = 1; i < 5; i++) jag.push([x - w / 2 + w * i / 5 + p.n(1.5), y - h * p.r(.45, 1)])
    jag.push([x + w / 2, y - h * p.r(.4, .8)])
    const end = jag[jag.length - 1], s = [[x + w / 2, y], end, [x + w / 2 + d * .5, end[1] - 4 + p.n(5)], [x + w / 2 + d, end[1] + 6 + p.n(4)], [x + w / 2 + d, y - 5]]
    area(p, s, side); ink(p, s, 1.7, { closed: true })
    const f = [[x - w / 2, y]].concat(jag, [[x + w / 2, y]])
    area(p, f, wall); ink(p, f, 1.8, { closed: true })
    const cols = Math.max(2, Math.round(w / 9)), rows = Math.max(1, Math.round(h / 13))
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const wx = x - w / 2 + (c + .5) * w / cols, wy = y - 6 - r * 12, roof = jag[Math.min(5, Math.round((c + .5) / cols * 5))][1]
        if (wy - 8 > roof) area(p, [[wx - 2, wy], [wx - 2, wy - 6], [wx + 2, wy - 6], [wx + 2, wy]], "#5A4636", { merge: true })
    }
}

export function smoke(p, x, y, k, light = "#EFE9DA", shade = "#C9C2B2") {
    const list = [[0, 0, 5], [5, -9, 7], [14, -18, 9], [27, -25, 11], [42, -30, 12]]
    const ring = (q, e) => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 2 * Math.PI; return [x + q[0] * k + Math.cos(a) * (q[2] + e) * k * p.r(.93, 1.08), y + q[1] * k + Math.sin(a) * (q[2] + e) * k * .85] })
    const all = list.map(q => ring(q, 0))
    for (const r of all) ink(p, r, 3.4, { closed: true, smooth: true })
    for (const r of all) area(p, r, light, { smooth: true })
    list.forEach(q => area(p, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI * .9; return [x + q[0] * k + Math.cos(a) * q[2] * .9 * k, y + q[1] * k + Math.sin(a) * q[2] * .78 * k] }), shade, { smooth: true }))
}

export function floe(p, x, y, w) {
    const top = [[x - w / 2, y], [x - w * .3, y - w * .13], [x + w * .1, y - w * .17], [x + w / 2, y - w * .05], [x + w * .3, y + w * .08], [x - w * .15, y + w * .1]]
    area(p, top.map(q => [q[0], q[1] + w * .07]), "#6FA9BC"); area(p, top, "#FFFFFF"); ink(p, top, 1.4, { closed: true })
}
export function berg(p, x, y, w, h) {
    const s = [[x - w / 2, y], [x - w * .34, y - h * .55], [x - w * .1, y - h], [x + w * .1, y - h * .7], [x + w * .26, y - h * .78], [x + w / 2, y]]
    area(p, s, "#FFFFFF"); area(p, [s[2], s[3], s[4], s[5], [x + w * .05, y], [x + w * .1, y - h * .4], [x - w * .02, y - h * .55]], "#A9D0DC"); ink(p, s, 1.8, { closed: true })
    ink(p, [s[2], [x - w * .02, y - h * .55], [x + w * .1, y - h * .4], [x + w * .05, y]], 1.3)
    p.line([[x - w * .6, y + 4], [x - w * .1, y + 5], [x + w * .5, y + 3]], "#4F8794", 1.5, { p: 1 })
}

export function column(p, x, y, n = 5) {
    for (let i = 0; i < n; i++) { const cx = x + (i - n / 2) * 7, h = p.r(12, 30); area(p, [[cx - 3.5, y], [cx - 3.5, y - h], [cx, y - h - 2.5], [cx + 3.5, y - h], [cx + 3.5, y]], "#8B7470"); area(p, [[cx + .8, y], [cx + .8, y - h], [cx + 3.5, y - h], [cx + 3.5, y]], "#5F4C4B"); ink(p, [[cx - 3.5, y], [cx - 3.5, y - h], [cx, y - h - 2.5], [cx + 3.5, y - h], [cx + 3.5, y]], 1.4) }
}
export function deadTree(p, x, y, h) {
    ink(p, [[x, y], [x + 1, y - h * .5], [x - 1, y - h]], 2.2); ink(p, [[x + 1, y - h * .45], [x + h * .28, y - h * .75], [x + h * .3, y - h * .95]], 1.6); ink(p, [[x, y - h * .6], [x - h * .26, y - h * .85]], 1.6)
}
export { ink, area }
