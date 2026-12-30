// The three landmarks of the map: the broken Iron Wall, the volcano Kesselberg and the compass rose.
import { kurve } from "../landmarken/plaettchen/grundlagen.mjs"
import { INK, ink, area, rubble, crater, smoke } from "./kampagne-karte-motive.mjs"

const FACE = "#7C8990", TOP = "#C6CDCB", DARK = "#54626B", RUST = "#B5532A"

// Returns parts with their depth so that trees stand correctly in front and behind. gate(x): a route passes through here.
export function wall(p, line, gate) {
    const parts = [], at = x => { for (let i = 1; i < line.length; i++) if (x <= line[i][0]) { const a = line[i - 1], b = line[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) } return line[line.length - 1][1] }
    const HGT = 24, step = 65, x0 = line[0][0], x1 = line[line.length - 1][0], n = Math.round((x1 - x0) / step)
    // 0 intact, 1 damaged, 2 broken away
    const state = i => [0, 0, 1, 2, 1, 0, 1, 2, 2, 1, 0, 0, 1, 2, 0, 1, 1, 2, 0, 0, 1, 0, 0][i % 23]
    for (let i = 0; i < n; i++) {
        const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, s = state(i), y = (at(a) + at(b)) / 2
        parts.push({ y: Math.min(at(a), at(b)) - 1, f() {
            if (s === 2) {
                // Breach: stumps left and right, rubble and craters in between
                for (const [u, v] of [[a, a + 14], [b, b - 13]]) { const q = [[u, at(u)], [u, at(u) - HGT], [(u + v) / 2, at(u) - HGT * .7], [v, at(v) - 6], [v + (v - u) * .3, at(v)]]; area(p, q, FACE); ink(p, q, 2, { closed: true }) }
                crater(p, (a + b) / 2, y - 6, 11); rubble(p, a + 24, y + 3, 24, "#A9B2B2"); rubble(p, b - 24, y + 2, 24, "#8D989C")
                return
            }
            const steps = 7, top = []
            for (let k = 0; k <= steps; k++) { const x = a + (b - a) * k / steps; top.push([x, at(x) - HGT - (s ? (k === 0 || k === steps ? 0 : -p.r(0, 11)) : 0)]) }
            const face = [[a, at(a)]].concat(top, [[b, at(b)]])
            if (!s) { const back = top.map(q => [q[0], q[1] - 7]); area(p, top.concat(back.slice().reverse()), TOP); ink(p, back, 1.6) }
            area(p, face, FACE)
            area(p, [[a, at(a)], [a, at(a) - 7], [b, at(b) - 7], [b, at(b)]], DARK)
            for (let k = 1; k < 4; k++) { const x = a + (b - a) * k / 4; ink(p, [[x, at(x)], [x, at(x) - HGT + (s ? 11 : 3)]], 1.4) }
            if (!s) for (let k = 0; k < 5; k++) { const x = a + (b - a) * (k + .3) / 5, w = (b - a) * .1, q = [[x, at(x) - HGT + 1], [x, at(x) - HGT - 6], [x + w, at(x) - HGT - 6], [x + w, at(x) - HGT + 1]]; area(p, q, "#9FAAAC"); ink(p, q, 1.4, { closed: true }) }
            else for (let k = 0; k < 3; k++) { const x = p.r(a + 8, b - 8), yy = at(x) - p.r(8, 15); ink(p, [[x, yy], [x + 4, yy + 4], [x + 2, yy + 8]], 1.5) }
            const r = p.r(a + 6, b - 10); p.line([[r, at(r) - HGT + 6], [r, at(r) - 9]], RUST, 2.2, { p: 1 })
            ink(p, face, 2.2, { closed: true })
        } })
    }
    for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = at(x), broken = state(i) === 2 && i % 2, big = i % 4 === 0
        parts.push({ y: y + 2, f() {
            const w = big ? 17 : 12, h = broken ? 26 : big ? 50 : 38
            const body = [[x - w, y + 4], [x - w * .86, y - h], [x + w * .86, y - h], [x + w, y + 4]]
            if (broken) body.splice(1, 2, [x - w * .9, y - h * .7], [x - w * .4, y - h], [x - w * .1, y - h * .62], [x + w * .5, y - h * .8], [x + w * .9, y - h * .3])
            area(p, body, "#9AA5A8")
            area(p, broken ? [[x + w * .2, y + 4], [x + w * .2, y - h * .66], [x + w * .9, y - h * .3], [x + w, y + 4]] : [[x + w * .25, y + 4], [x + w * .22, y - h], [x + w * .86, y - h], [x + w, y + 4]], "#5F6D76")
            if (!broken) {
                const cap = [[x - w * 1.15, y - h], [x - w * 1.15, y - h - 7], [x - w * .6, y - h - 7], [x - w * .6, y - h - 3], [x - w * .28, y - h - 3], [x - w * .28, y - h - 7], [x + w * .28, y - h - 7], [x + w * .28, y - h - 3], [x + w * .6, y - h - 3], [x + w * .6, y - h - 7], [x + w * 1.15, y - h - 7], [x + w * 1.15, y - h]]
                area(p, cap, TOP); ink(p, cap, 1.8, { closed: true })
                area(p, [[x - w * .5, y - h * .62], [x + w * .1, y - h * .62], [x + w * .1, y - h * .5], [x - w * .5, y - h * .5]], INK)
                if (big) { ink(p, [[x, y - h - 6], [x, y - h - 30]], 2); const f = [[x, y - h - 30], [x + 17, y - h - 26], [x + 12, y - h - 21], [x + 17, y - h - 16], [x, y - h - 17]]; area(p, f, "#A3231B"); ink(p, f, 1.5, { closed: true }) }
            } else ink(p, [[x - w * .3, y - 4], [x - w * .1, y - 10], [x - w * .4, y - 16]], 1.5)
            ink(p, body, 2.2, { closed: true })
        } })
    }
    // Archways where routes and river cross the wall
    for (let x = x0 + 20; x < x1 - 20; x += 6) if (gate(x)) {
        const g = x + 8, y = at(g)
        parts.push({ y: y + 1, f() { const o = [[g - 15, y + 3], [g - 15, y - 32], [g + 15, y - 32], [g + 15, y + 3]]; area(p, o, "#AEB8B8"); ink(p, o, 2.2, { closed: true }); const q = [[g - 8, y + 4], [g - 8, y - 14], [g - 4, y - 20], [g + 4, y - 20], [g + 8, y - 14], [g + 8, y + 4]]; area(p, q, "#33302B"); ink(p, q, 1.6, { closed: true }); ink(p, [[g - 15, y - 26], [g + 15, y - 26]], 1.4) } })
        x += 40
    }
    return parts
}

// Foot of the volcano. The flows run between the missions on the Kesselberg.
export const PEAK = [1282, 522]
export const STREAMS = [
    [[1216, 512], [1186, 508], [1154, 528], [1146, 564], [1130, 596], [1106, 624], [1098, 664], [1104, 706]],
    [[1350, 512], [1354, 540], [1346, 576], [1350, 612], [1340, 650], [1342, 694]]
]
export function lava(p) {
    for (const s of STREAMS) {
        const k = kurve(s, false, 8)
        p.line(k, "#5A3A33", 21, { p: 1, smooth: true }); p.line(k, "#D9481C", 14, { p: 1, smooth: true }); p.line(k, "#FFB52E", 6, { p: 1, smooth: true })
    }
    for (const [x, y, w] of [[1104, 706, 32], [1342, 694, 28]]) {
        const o = k => Array.from({ length: 12 }, (_, i) => { const a = i / 6 * Math.PI; return [x + Math.cos(a) * w * k * p.r(.9, 1.1), y + Math.sin(a) * w * .36 * k] })
        area(p, o(1.2), "#5A3A33", { smooth: true }); area(p, o(1), "#D9481C", { smooth: true }); area(p, o(.6), "#FFB52E", { smooth: true })
    }
}

export function volcano(p) {
    const [x, y] = PEAK, L = [x - 132, y + 4], A = [x - 34, y - 178], B = [x + 30, y - 172], R = [x + 126, y + 2]
    const left = p.fractal([L, [x - 88, y - 60], A], .09, 9), right = p.fractal([B, [x + 74, y - 72], R], .09, 9)
    smoke(p, x - 4, y - 184, 1.9, "#E9DDD0", "#B9A79C"); smoke(p, x - 14, y - 180, 1.35, "#F6EEE2", "#CDBDB0")
    const body = left.concat([[x - 18, y - 170], [x + 2, y - 176], [x + 16, y - 168]], right), foot = [[x + 92, y + 9], [x + 50, y + 5], [x + 14, y + 12], [x - 24, y + 5], [x - 74, y + 10], [x - 104, y + 5]]
    area(p, body.concat(foot), "#B4806B")
    const shade = right.concat([[x + 60, y + 10], [x + 34, y + 7], [x + 52, y - 40], [x + 22, y - 84], [x + 34, y - 126], [x + 14, y - 160]])
    area(p, shade, "#6F4D46")
    p.hatch(shade, 60, 7, INK, 1.4, { min: 10, max: 34, keep: .75, p: 1 })
    for (const s of [[[x - 60, y - 118], [x - 66, y - 84], [x - 54, y - 58]], [[x - 84, y - 60], [x - 88, y - 30], [x - 74, y - 12]], [[x - 24, y - 90], [x - 34, y - 58], [x - 26, y - 34]]]) ink(p, s, 1.6)
    p.ribbon(left, INK, 3, { p: 1, gap: .02 }); p.ribbon(right, INK, 3, { p: 1, gap: .02 })
    // Glow in the crater and two flows
    const run = [[[x - 10, y - 172], [x - 26, y - 140], [x - 56, y - 104], [x - 62, y - 62], [x - 66, y - 34], [x - 88, y - 16], [x - 112, y - 4], [x - 129, y + 10]], [[x + 14, y - 170], [x + 30, y - 138], [x + 54, y - 104], [x + 60, y - 62], [x + 66, y - 34], [x + 70, y - 14], [x + 72, y + 12]]].map(s => kurve(s, false, 8))
    for (const [c, w] of [[INK, 17], ["#D9481C", 13], ["#FFB52E", 5.5]]) for (const s of run) p.line(s, c, w, { p: 1, smooth: true })
    const rim = [A, [x - 18, y - 166], [x + 2, y - 172], [x + 16, y - 164], B, [x + 10, y - 184], [x - 16, y - 186]]
    area(p, rim, "#FFB52E"); ink(p, rim, 2, { closed: true })
    for (const [dx, dy, r] of [[-52, -206, 3], [-34, -226, 2.4], [44, -204, 3], [58, -186, 2.2]]) p.circle(x + dx, y + dy, r, "#D9481C", `stroke="${INK}" stroke-width="1.2"`)
}

export function compass(p, x, y, r) {
    const q = (a, k) => [x + Math.sin(a * Math.PI / 180) * r * k, y - Math.cos(a * Math.PI / 180) * r * k]
    p.circle(x, y, r * 1.02, "#F6EED6", `stroke="${INK}" stroke-width="2.6"`); p.circle(x, y, r * .9, "none", `stroke="${INK}" stroke-width="1.4"`)
    for (let a = 0; a < 360; a += 15) ink(p, [q(a, .9), q(a, 1)], a % 45 ? 1.6 : 3)
    p.circle(x, y, r * .5, "#DCC98F", `stroke="${INK}" stroke-width="1.6"`)
    const ray = (a, long, wide, one, two) => { const t = q(a, long), l = q(a - 45, wide), g = q(a + 45, wide); area(p, [t, l, [x, y]], one); area(p, [t, g, [x, y]], two); ink(p, [l, t, g, [x, y]], 1.8, { closed: true }) }
    for (let a = 45; a < 360; a += 90) ray(a, .78, .2, "#8D989C", "#F6EED6")
    for (const a of [90, 180, 270]) ray(a, 1.16, .22, "#3C4726", "#F6EED6")
    ray(0, 1.42, .22, "#B5532A", "#F6EED6")
    p.circle(x, y, r * .08, "#F2B21B", `stroke="${INK}" stroke-width="1.6"`)
}
