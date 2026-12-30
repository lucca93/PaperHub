// Three outdoor places where events take place: bahnhof (Freight Station Seven), dorf (settlement with well and wall), vorgarten (fourteen gnomes). Sequence in szenen.mjs.
// Each function returns the parts of a 1500 × 700 image. Components: szenenbau.mjs, landschaft.mjs. People are deliberately missing: the texts name them, different ones each time.
import * as S from "./szenenbau.mjs"
import { feuer } from "./szenen-aussen.mjs"
import { stein } from "./szenen-neu-c.mjs"
const { W, H, F, L, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, glatt, textur, klecks, zug, streifen, huelle, schnitt, linienzug, blatt2, beschnitten, klemme, mix, auf2, reihe, n1, flur } = S
const T = F.tinte

// ================================================================ Shared

// Area from sheet points: tone, grain, outline in one go
const feld = (M, p, farbe, { hell = 0.5, fern = 0, w = 2.4, korn = true, betont = 1.4, rost = 0, schmutz = 0 } = {}) => voll(p, M.ton(farbe, hell, fern)) + (korn ? textur(p) : "") + (rost ? textur(p, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1 - fern) : "") + (schmutz ? textur(p, "schmutz", schmutz) : "") + (w ? umriss(p, w, M.tinte(fern), { betont }) : "")
// Lath, post or pipe between two sheet points, the half facing away from the sun dark
function latte(M, a, c, d, f, { d2 = d, fern = 0, rost = 0, w = klemme(d * 0.2, 1.2, 3.4) } = {}) {
    const p = streifen([a, c], d, d2), m0 = auf2(p[0], p[3], 0.5), m1 = auf2(p[1], p[2], 0.5), l = (p[0][0] - p[3][0]) * M.sonne[0] - (p[0][1] - p[3][1]) * M.sonne[1] > 0
    return voll(p, M.ton(f, 0.5, fern)) + voll(l ? [m0, m1, p[2], p[3]] : [p[0], p[1], m1, m0], M.ton(f, 0, fern)) + (rost ? textur(p, "rost1") : "") + umriss(p, w, M.tinte(fern), { betont: 1.3 })
}
// Place in the rotation sense of quader(): own axes a (right) and c (to the back) → world
const achsen = (x, z, dreh) => { const c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180); return (a, q) => [x + a * c - q * s, z + a * s + q * c] }
const wehen = (x, y, b, h, saat, tief = 0.12) => { const r = zufall(saat), n = r.um(0.06); return glatt([[x, y, 1], [x + b, y + r.um(2), 1], [x + b * (1.04 + n), y + h * 0.5], [x + b * (0.98 + n * 2), y + h * r.von(0.94, 1.04), 1], [x + b * (0.66 + n), y + h * (1 - tief * 0.4)], [x + b * 0.33, y + h * (1 + tief * 0.3)], [x + b * n, y + h * r.von(0.92, 1), 1], [x + b * (0.03 - n), y + h * 0.5]], true, 4) }

// ================================================================ Station
// Freight Station Seven in the evening: the gang has blocked the tracks with crash barriers and weighs whoever wants to get through. The old board keeps to the timetable, one line is right.

// Track straight to the back: ballast, sleepers, rails. All as areas, so that the strokes also get thinner with distance
function gleis(K, M, x, z0, z1, saat, { schwelle = "#8C715A", bett = "#A8967C" } = {}) {
    const r = zufall(saat), o = [], P = (a, y, z) => K.p(x + a, y, z), oben = [[], []], vorn = [], rand = []
    const kante = s => reihe(26, i => { const z = z0 * Math.pow(z1 / z0, i / 25); return P(s * (1.75 + r.um(0.16)), 0, z) }), be = [...kante(-1), ...kante(1).reverse()]
    o.push(voll(be, M.ton(bett, 0.4, 0.06)), textur(be, "schmutz", 0.3))
    for (let z = z1; z > z0; z -= z > 48 ? 1.9 : 0.86) {
        if (r() < 0.05) continue
        const d = r.um(0.07), s = r.um(0.05), l = 1.28, e = z - 0.3
        oben[r() < 0.5 ? 0 : 1].push([P(-l + d, 0.12, z), P(l + d, 0.12, z + s), P(l + d, 0.12, e + s), P(-l + d, 0.12, e)]); vorn.push([P(-l + d, 0.12, e), P(l + d, 0.12, e + s), P(l + d, 0, e + s), P(-l + d, 0, e)]); if (z < 21) rand.push([P(-l + d, 0.12, z), P(l + d, 0.12, z + s), P(l + d, 0, e + s), P(-l + d, 0, e)])
    }
    o.push(voll(vorn, M.ton(schwelle, 0, 0.04)), voll(oben[0], M.ton(schwelle, 0.5, 0.06)), voll(oben[1], M.ton(dunkler(schwelle, 0.14), 0.3, 0.06)))
    let masern = ""; for (const p of rand) if (p[3][1] > 460) for (let i = 0; i < 4; i++) { const t = r.von(0.1, 0.7), a = auf2(p[0], p[3], r.von(0.1, 0.5)), c = auf2(p[1], p[2], r.von(0.1, 0.5)); masern += zug(auf2(a, c, t), auf2(a, c, t + r.von(0.1, 0.26)), 1) } o.push(form(masern, T, 0.6), linie(rand.filter(p => p[2][1] > 420).map(p => eckig(p)).join(""), 2), linie(rand.filter(p => p[2][1] <= 420).map(p => eckig(p)).join(""), 0.9, M.tinte(0.2)))
    for (const s of [-0.72, 0.72]) { const Q = (a, c, y0, y1) => [P(s + a, y0, z1), P(s + c, y1, z1), P(s + c, y1, z0), P(s + a, y0, z0)]; o.push(voll(Q(-0.085, 0.125, 0.265, 0.1), T), voll(Q(-0.05, 0.105, 0.25, 0.12), M.ton("#8E5C44", 0.1)), voll(Q(-0.055, 0.04, 0.26, 0.26), M.ton("#D3D4C6", 0.6))) }
    return o.join("")
}
// Semaphore signal: mast with arm and lantern
function signal(K, M, x, z, h, neig, { fern = K.fern(z) * 0.7, k = 1 } = {}) {
    const p = K.p(x, 0, z), m = K.mass(z), q = K.p(x, h, z), t = M.tinte(fern), a = [q[0], q[1] + m * 0.5], g = neig * Math.PI / 180, e = [a[0] + k * Math.cos(g) * m * 1.9, a[1] - Math.sin(g) * m * 1.9], w = klemme(m * 0.05, 1, 2.6)
    let sp = ""; for (let i = 1; i < h / 0.45; i++) sp += linienzug([[p[0] - m * 0.13, p[1] - i * 0.45 * m], [p[0] + m * 0.13, p[1] - i * 0.45 * m]])
    return linie(sp, w * 0.6, t) + latte(M, p, q, m * 0.17, "#A9ADA2", { fern, w: w * 0.8 }) + feld(M, streifen([[a[0] - k * m * 0.4, a[1]], e], m * 0.34), F.rot, { fern, w, korn: false }) + form(kreisPfad(e[0], e[1], m * 0.32), M.ton(F.rot, 0.5, fern)) + linie(kreisPfad(e[0], e[1], m * 0.32), w, t) + form(kreisPfad(e[0], e[1], m * 0.17), M.ton(F.papier, 0.5, fern)) + form(kreisPfad(a[0] - k * m * 0.5, a[1] + m * 0.02, m * 0.17), M.ton("#F2B24A", 0.5, fern)) + linie(kreisPfad(a[0] - k * m * 0.5, a[1] + m * 0.02, m * 0.17), w * 0.8, t)
}
// Signal box on pillars, outside stairs on the right, walkable roof. x, z: centre
function stellwerk(K, M, x, z, dreh) {
    const o = [], A = achsen(x, z, dreh), f = 0.05, t = M.tinte(f), px = K.mass(z), P = (a, y, c) => { const q = A(a, c); return K.p(q[0], y, q[1]) }
    const q = (a, y, c, b, h, tt, farbe, m = {}) => { const e = A(a, c); return L.quader(K, M, { x: e[0], z: e[1], y, b, h, t: tt, dreh, farbe, fern: f, w: 2.4, ...m }) }, holz = "#7E9A92", eisen = "#96694E"
    for (const c of [1.6, -1.6]) {
        o.push(q(0, 4.3, c, 7, 0.34, 0.34, eisen, { rost: 0.3 }))
        for (const a of [-2.9, 0, 2.9]) o.push(q(a, 0, c, 0.95, 0.5, 0.95, F.betonhell), q(a, 0.5, c, 0.4, 3.9, 0.4, eisen, { rost: 0.4 }))
        for (const [a, e] of [[-2.9, -1.7], [0, -1.2], [0, 1.2], [2.9, 1.7]]) o.push(latte(M, P(a, 3.1, c), P(e, 4.4, c), px * 0.17, eisen, { fern: f }))
    }
    o.push(q(0, 4.64, 0, 7.6, 0.34, 5.2, "#A9A08E", { schmutz: 0.4 }))
    // Cabin: boards at the bottom, band of windows at the top. One pane is boarded up, a light burns in one
    o.push(q(-0.3, 4.98, 0, 6.6, 2.9, 4.3, holz, { auf: (E, i, [l, h]) => {
        if (i > 3) return ""; const n = i % 2 ? 3 : 5, s = (l - 0.3) / n, b = []; let d = ""; for (let u = 0.33; u < l; u += 0.33) d += linienzug([E(u, 0.05), E(u, 0.98)])
        b.push(linie(d, 1, t, 0.7), feld(M, E.eck(0, 0.98, l, 0.14, -0.08), "#D9CDA8", { hell: M.hell(E.n), fern: f, w: 1.4, korn: false }))
        for (let k = 0; k < n; k++) { const u = 0.15 + k * s + 0.07, br = s - 0.14, g = E.eck(u, 1.2, br, 1.28), licht = i === 0 && k === 3, brett = i === 0 && k === 1
            b.push(voll(g, licht ? "#F8CC62" : M.ton("#46545C", 0.2, f))); if (licht) b.push(voll(E.eck(u + br * 0.1, 1.3, br * 0.8, 0.8), "#FCE6A0")); else b.push(voll([E(u, 1.7), E(u + br * 0.55, 2.48), E(u + br * 0.95, 2.48), E(u, 1.3)], M.ton(i ? "#8FA3AA" : "#F0C286", 0.5, f), 0.8))
            b.push(linie(linienzug([E(u + br / 2, 1.2), E(u + br / 2, 2.48)]) + linienzug([E(u, 1.98), E(u + br, 1.98)]), 1.6, licht ? "#7A4A26" : t), linie(eckig(g), 2, t)); if (brett) for (const v of [1.32, 1.82]) b.push(feld(M, [E(u - 0.1, v), E(u + br + 0.1, v + 0.2), E(u + br + 0.1, v + 0.48), E(u - 0.1, v + 0.28)], "#B58A58", { fern: f, w: 1.6, korn: false })) }
        b.push(feld(M, E.eck(0, 2.58, l, 0.12, -0.06), "#D9CDA8", { hell: M.hell(E.n), fern: f, w: 1.2, korn: false })); return b.join("")
    } }))
    // Roof with railing, loudspeaker, flag of the Rust Gang
    o.push(q(-0.3, 7.88, 0, 7.8, 0.3, 5.5, "#8E5540", { rost: 0.3 }))
    let g = ""; for (const c of [2.5, -2.5]) { for (let a = -4; a <= 3.41; a += 1.48) g += linienzug([P(a, 8.18, c), P(a, 9.08, c)]); for (const y of [8.62, 9.08]) g += linienzug([P(-4, y, c), P(3.4, y, c)]) } for (const y of [8.62, 9.08]) g += linienzug([P(-4, y, 2.5), P(-4, y, -2.5)]); o.push(linie(g, 2, t))
    const fu = P(2.6, 8.18, 1.4), k = [fu[0], fu[1] - px * 2.9], m = px, fa = glatt([[k[0], k[1], 1], [k[0] + m * 0.8, k[1] + m * 0.2], [k[0] + m * 1.8, k[1] - m * 0.06, 1], [k[0] + m * 1.5, k[1] + m * 0.42, 1], [k[0] + m * 1.86, k[1] + m * 0.98, 1], [k[0] + m * 0.9, k[1] + m * 1.12], [k[0], k[1] + m * 1.02, 1]], true, 3); o.push(latte(M, fu, k, 5, "#8E8E84", { fern: f }), feld(M, fa, "#B5522A", { fern: f, w: 2.4 }), form(kreisPfad(k[0] + m * 0.78, k[1] + m * 0.62, m * 0.24), M.ton(F.knochen, 0.5, f)))
    const ls = P(-3.5, 8.18, -2.1), B = blatt2(M, ls[0], ls[1], px / 10, { w: 2, fern: f }); o.push(B.glied([[0, 0], [0, 13]], [1.4, 1.4], "#8E8E84"), B.teil([[0, 11, 1], [-2.6, 11.6], [-8, 9.4, 1], [-8, 16.6, 1], [-2.6, 14.2], [0, 14.6, 1]], "#D9CDA8", { tiefe: 1 }), B.teil([[0, 11, 1], [2.6, 11.6], [8, 9.4, 1], [8, 16.6, 1], [2.6, 14.2], [0, 14.6, 1]], "#D9CDA8", { tiefe: 1 }))
    // Stairs
    const st = u => [mix(3.8, 8.6, u), mix(4.98, 0, u)], wange = c => { const a = st(0), e = st(1); return feld(M, [P(a[0], a[1], c), P(e[0], e[1] + 0.06, c), P(e[0] - 0.44, e[1], c), P(a[0], a[1] - 0.42, c)], eisen, { fern: f, w: 1.8, rost: 0.3, korn: false }) }, stufen = reihe(13, i => { const a = st((i + 0.4) / 13); return [P(a[0], a[1], 0.5), P(a[0] + 0.32, a[1], 0.5), P(a[0] + 0.32, a[1], -0.5), P(a[0], a[1], -0.5)] })
    o.push(wange(0.5), voll(stufen, M.ton("#B08E6A", 0.5, f)), linie(stufen.map(p => eckig(p)).join(""), 1.5, t), wange(-0.5)); let gl = ""; for (const c of [0.5, -0.5]) { for (const u of [0, 0.25, 0.5, 0.75, 1]) { const a = st(u); gl += linienzug([P(a[0], a[1], c), P(a[0], a[1] + 1, c)]) } const a = st(0), e = st(1); gl += linienzug([P(a[0] - 0.6, a[1] + 1, c), P(a[0], a[1] + 1, c), P(e[0], e[1] + 1, c)]) } o.push(linie(gl, 2, t))
    return o.join("")
}
// Illegible split-flap character: a line run over a grid of three by four points, never a letter
const zeichenForm = r => { const p = []; let x = r() < 0.5 ? 0 : 2, y = Math.floor(r() * 4); for (let i = 0; i < 5; i++) { p.push([x / 2, y / 3]); const a = x, b = y; do { x = Math.floor(r() * 3); y = Math.floor(r() * 4) } while (a === x && b === y) } return p }
// Departure board with split flaps on two cast-iron posts. x, z: centre bottom, y0: standing height
function falltafel(K, M, x, z, y0, dreh) {
    const o = [], A = achsen(x, z, dreh), r = zufall(77), P = (a, y, c = 0) => { const q = A(a, c); return K.p(q[0], y0 + y, q[1]) }, q = (a, y, c, b, h, t, farbe, m = {}) => { const e = A(a, c); return L.quader(K, M, { x: e[0], z: e[1], y: y0 + y, b, h, t, dreh, farbe, fern: 0, w: 3, ...m }) }, gr = "#6B8078", px = K.mass(z), breit = 4.3, hoch = 2.5, unten = 2.05
    for (const a of [-1.62, 1.62]) { o.push(q(a, 0, 0, 0.56, 0.22, 0.5, F.beton), latte(M, P(a, 0.2), P(a, unten + 0.1), px * 0.17, gr, { rost: 1, w: 2.8 }), feld(M, [P(a - 0.16, 0.2), P(a + 0.16, 0.2), P(a + 0.11, 0.62), P(a - 0.11, 0.62)], gr, { w: 2.4, korn: false })); for (const v of [0.72, 1.5]) o.push(feld(M, [P(a - 0.14, v), P(a + 0.14, v), P(a + 0.14, v + 0.09), P(a - 0.14, v + 0.09)], gr, { w: 2, korn: false }))
        for (const k of [-1, 1]) { const c = glatt([P(a + k * 0.09, 1.52), P(a + k * 0.24, 1.66), P(a + k * 0.5, 1.9), P(a + k * 0.62, unten + 0.02)], false, 3), s = P(a + k * 0.26, 1.88); o.push(linie(linienzug(c), 6.4), linie(linienzug(c), 2.6, M.ton(gr, 0.5)), linie(kreisPfad(s[0], s[1], px * 0.09), 5.6), linie(kreisPfad(s[0], s[1], px * 0.09), 2.2, M.ton(gr, 0.5))) } }
    // Box with six lines
    o.push(q(0, unten, 0, breit, hoch, 0.55, gr, { rost: 0.25, w: 3.4, auf: (E, i) => {
        if (i) return ""; const b = [], tief = E.eck(0.14, 0.12, breit - 0.28, 1.98), fl = { zu: [], hell: [], loch: [], halb: [] }; let zei = "", gelb = "", fuge = "", ran = ""; b.push(voll(tief, M.ton("#39444A", 0.2)))
        const spalten = []; let u = 0.24; for (const [n, l] of [[4, 0.14], [9, 0.14], [2, 0]]) { for (let k = 0; k < n; k++) { spalten.push(u); u += 0.243 } u += l }
        for (let j = 0; j < 6; j++) { const v = 0.18 + (5 - j) * 0.318, an = j === 2
            for (const [k, s] of spalten.entries()) { const f = E.eck(s, v, 0.215, 0.278), p = r(), d = (a, c) => E(s + 0.215 * (0.2 + a * 0.6), v + 0.278 * (0.16 + c * 0.68))
                if (!an && p < 0.07) { fl.loch.push(f); fuge += linienzug([E(s + 0.05, v + 0.2), E(s + 0.16, v + 0.24)]); ran += eckig(f); continue }
                (an ? fl.hell : fl.zu).push(f); ran += eckig(f); fuge += linienzug([E(s, v + 0.139), E(s + 0.215, v + 0.139)])
                if (an ? k !== 9 : p < (j < 2 ? 0.72 : 0.42)) { const z = linienzug(zeichenForm(r).map(m => d(m[0], m[1]))); if (an) gelb += z; else zei += z }
                else if (!an && p > 0.9) fl.halb.push([E(s + 0.01, v + 0.139), E(s + 0.205, v + 0.139), E(s + 0.225, v + 0.03, -0.06), E(s - 0.01, v + 0.03, -0.06)]) } }
        b.push(voll(fl.zu, M.ton("#515F66", 0.4)), voll(fl.hell, "#3F4A50"), voll(fl.loch, M.ton("#23292D", 0)), linie(ran, 1.1), linie(zei, 2, M.ton("#D8D2BC", 0.4)), linie(gelb, 2.6, "#FFD766"), linie(fuge, 1.1, T, 0.8)); if (fl.halb.length) b.push(voll(fl.halb, M.ton("#E6DDC2", 0.5)), linie(fl.halb.map(p => eckig(p)).join(""), 1.4))
        b.push(linie(eckig(tief), 2.6))
        // Header strip: empty enamel sign with rusty edges
        const sc = E.eck(0.5, 2.18, breit - 1, 0.24); b.push(voll(sc, M.ton("#E9DFC4", 0.5)), textur(sc, "rost1"), linie(eckig(sc), 2)); for (const a of [0.26, breit - 0.26]) { const c = E(a, 2.3); b.push(form(kreisPfad(c[0], c[1], px * 0.05), T)) } return b.join("")
    } }))
    // Cast-iron gable and the clock. Like all of them it shows ten to four
    o.push(q(0, unten + hoch, 0, breit + 0.24, 0.14, 0.7, gr, { w: 2.8 })); const gi = glatt([P(-1.9, unten + hoch + 0.14), P(-1.3, unten + hoch + 0.22), P(-0.7, unten + hoch + 0.62), P(0, unten + hoch + 0.7), P(0.7, unten + hoch + 0.62), P(1.3, unten + hoch + 0.22), P(1.9, unten + hoch + 0.14)], false, 4); o.push(linie(linienzug(gi), 8), linie(linienzug(gi), 3.6, M.ton(gr, 0.5)))
    const c = P(0, unten + hoch + 0.6), R = px * 0.46; o.push(form(kreisPfad(c[0], c[1], R * 1.18), T), form(kreisPfad(c[0], c[1], R * 1.08), M.ton(gr, 0.5)), form(kreisPfad(c[0], c[1], R * 0.92), "#F6EBCB"), linie(kreisPfad(c[0], c[1], R * 0.92), 2.4)); let d = ""; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d += linienzug([[c[0] + Math.sin(a) * R * 0.68, c[1] - Math.cos(a) * R * 0.68], [c[0] + Math.sin(a) * R * 0.82, c[1] - Math.cos(a) * R * 0.82]]) } const zg = (g, l) => linienzug([c, [c[0] + Math.sin(g * Math.PI / 180) * R * l, c[1] - Math.cos(g * Math.PI / 180) * R * l]]); o.push(linie(d, 2.6), linie(zg(115, 0.46), 5), linie(zg(300, 0.72), 3.6), form(kreisPfad(c[0], c[1], 3.4), T))
    return o.join("")
}

// Field stones scattered over the ground, small at the back. frei(x, z, u, v): one may lie here. rechts: the light comes from the right
function steine(K, M, { n, farbe, saat, frei, unten = H + 6, z1 = 60, gross = 0.15, rechts = false, abstand = 44 }) {
    const r = zufall(saat), y1 = K.horizont + K.f * K.auge / z1, li = []; for (let i = 0; i < n * 14 && li.length < n; i++) { const v = y1 + (unten - y1) * Math.pow(r(), 1.3), u = r.von(-10, W + 10), [x, z] = K.boden(u, v), q = K.mass(z) * r.von(0.04, gross); if (!frei(x, z, u, v) || li.some(s => Math.hypot(s[0] - u, (s[1] - v) * 2) < abstand + q)) continue; li.push([u, v, q, K.fern(z) * 0.6]) }
    return li.sort((p, s) => p[1] - s[1]).map(([u, v, q, f]) => { const s = stein(M, r, u, v, q, farbe, f); return rechts ? `<g transform="translate(${(2 * u).toFixed(1)} 0) scale(-1 1)">${s}</g>` : s }).join("")
}

export function bahnhof() {
    const M = L.stimmung({ dunst: "#DDC09A", licht: "#FFD892", schatten: "#465470", himmel: "#F0CB92", sonne: [0.5, 0.46, -0.72] }), K = L.kamera({ cx: 560, horizont: 356, f: 900, auge: 2.7, sicht: 120 }), r = zufall(301), b = []
    b.push(L.himmel(W, [[74, "#8299A6"], [142, "#9DAAA9"], [206, "#C2B89E"], [262, "#DFC292"], [314, "#F0CB8A"], [400, "#F8D896"]], { saat: 41, korn: 0.4 }))
    b.push(L.wolke(M, 1130, 116, 620, 40, { saat: 5, farbe: "#E6CDA2", schatten: "#B9AFA2" }), L.wolke(M, 330, 176, 520, 26, { saat: 8, farbe: "#EBD0A0", schatten: "#C6B698" }))
    b.push(L.berge(M, [[-60, 344], [90, 312], [250, 340], [430, 306], [600, 338], [820, 300], [1010, 336], [1220, 308], [1400, 338], [1560, 318]], 372, { saat: 6, farbe: "#8B8FA0", fern: 0.55, w: 1.4, abstand: 7 }))
    // Chimneys of platform 7, between the row of wagons and the signal box
    for (const [x, h] of [[-24, 35], [-17.6, 28], [14.6, 33]]) b.push(L.rohr(K, M, [x, 0, 230], [x, h, 230], 2.6, 1.8, { farbe: "#B0765A", fern: 0.5, w: 1.5, ringe: [[0.9, 0.06, F.papier], [0.74, 0.06, F.papier]] }))
    b.push(L.waldband(M, -30, W + 30, 366, 44, { saat: 12, farbe: "#6F7A5E", fern: 0.4, spitz: 1, abstand: 22 }))
    const bo = flur(366, 2, 4); b.push(voll(bo, M.ton("#B39E80", 0.5, 0.06)), textur(bo), textur(bo, "schmutz", 0.35)); b.push(L.bodenkorn(K, M, { unten: H + 10, z1: 90, n: 520, farbe: "#AA9678", saat: 6, steine: 0 }), steine(K, M, { n: 46, farbe: "#B7A78C", saat: 16, rechts: true, frei: (x, z, u, v) => Math.abs(x + 0.7) > 1.75 && Math.abs(x - 3.4) > 1.75 && !(x > 5.4 && z < 17.8) && !(v < 520 && u < 420) && Math.abs(u - 220) > 42 }))
    // Distant trains and signals
    b.push(gleis(K, M, 13.8, 16, 150, 5), gleis(K, M, -5.2, 15, 150, 4), gleis(K, M, 3.4, 5.4, 170, 3), gleis(K, M, -0.7, 5.4, 170, 2))
    for (const [x, z, f, a, tuer] of [[13.8, 96, "#8C5A3E", "kasten", "zu"], [13.8, 83, "#C9A24E", "offen", "zu"], [13.8, 70, "#7F8E94", "kasten", "zu"], [-5.2, 98, "#C9A24E", "kasten", "zu"], [-5.2, 86, "#7F8E94", "kasten", "zu"], [-5.2, 74, "#8C5A3E", "kasten", "zu"]]) b.push(L.waggon(K, M, { x, z, dreh: 90, farbe: f, art: a, tuer, saat: z }))
    b.push(L.waggon(K, M, { x: -0.7, z: 74, dreh: 90, farbe: "#8E5540", saat: 9 }), signal(K, M, -2.6, 62, 8, 40), signal(K, M, 1.5, 52, 8.4, 0), signal(K, M, 10.4, 66, 7.6, -30, { k: -1 }))
    // Rows on the left and right
    for (const [x, z, f, a, tuer, s] of [[13.8, 57, "#A5522F", "kasten", "zu", 3], [-5.2, 62, "#A5522F", "kasten", "zu", 7], [13.8, 44.5, "#8A8E5A", "kasten", "zu", 5], [-5.2, 50, "#8FA0A0", "kessel", "zu", 4], [-5.2, 38, "#C08A4A", "kasten", "zu", 5], [13.8, 32, "#9A9C8C", "kasten", "zu", 6]]) b.push(L.schattenwurf(K, M, { x, z, b: 2.8, t: 11, h: 4, o: 0.26 }), L.waggon(K, M, { x, z, dreh: 90, farbe: f, art: a, tuer, saat: s }))
    b.push(L.schattenwurf(K, M, { x: -5.2, z: 25.6, b: 2.8, t: 11, h: 4, o: 0.26 }), L.waggon(K, M, { x: -5.2, z: 25.6, dreh: 90, farbe: "#A8563A", tuer: "offen", saat: 8 }))
    b.push(L.schattenwurf(K, M, { x: 6.6, z: 24, b: 7, t: 5, h: 5, dreh: 20, o: 0.26 }), stellwerk(K, M, 6.6, 24, 20))
    // Platform on the right with the board
    b.push(L.quader(K, M, { x: 11.2, z: 10.5, b: 9, h: 0.42, t: 13, farbe: "#B9AE98", deckel: "#CDBF9F", fern: 0, w: 3, schmutz: 0.4, auf: (E, i, [l, h]) => { let d = ""; if (i === 4) { for (let v = 1.3; v < h; v += 1.3) d += linienzug([E(0, v), E(l, v)]); for (let u = 1.5; u < l; u += 1.5) d += linienzug([E(u, 0), E(u, h)]); return linie(d, 1.4, T, 0.5) + voll(E.eck(0.42, 0, 0.16, h), M.ton("#F0E3BC", 0.5), 0.8) } if (i === 3) for (let u = 1.3; u < l; u += 1.3) d += linienzug([E(u, 0), E(u, h)]); return linie(d, 1.6, T, 0.7) } }))
    b.push(L.schattenwurf(K, M, { x: 8.9, z: 11.6, y: 0.42, b: 4, t: 0.5, h: 1.6, dreh: -10, o: 0.24 }), falltafel(K, M, 8.55, 11.4, 0.42, -10))
    // Fallen flaps in front of the board
    for (const [x, z, d] of [[8.1, 9.5, 20], [8.7, 8.9, 70], [7.5, 8.8, 120], [8.2, 8.1, 40]]) { const A = achsen(x, z, d), p = [[-0.16, -0.1], [0.16, -0.1], [0.16, 0.1], [-0.16, 0.1]].map(q => { const e = A(...q); return K.p(e[0], 0.44, e[1]) }), m = zeichenForm(r).map(q => { const e = A(-0.1 + q[0] * 0.2, -0.06 + q[1] * 0.12); return K.p(e[0], 0.44, e[1]) }); b.push(voll(p.map(q => [q[0] - 2, q[1] + 3]), T, 0.4), voll(p, "#515F66"), linie(linienzug(m), 2, "#E9DFC4"), umriss(p, 1.8)) }
    b.push(sperre(K, M), waage(K, M, 5.8, 11.2), nahwagen(K, M))
    // Switch lantern in front, gone out
    { const p = K.p(-3.05, 0, 8.3), B = blatt2(M, p[0], p[1], 10.6, { w: 3, licht: [0.7, -0.6] }); b.push(S.schatten(M, p[0] - 26, p[1] + 1, 60, 9, 0.36), B.eck([[-3.4, 0], [3.4, 0], [3, 1.4], [-3, 1.4]], "#5E666C"), B.glied([[-0.4, 1.4], [-5, 6.4]], [0.8, 0.7], "#8F9A9C"), B.kreis(-5.2, 6.7, 1, "#B5432F", { tiefe: 0.3 }), B.eck([[-0.6, 1.4], [0.6, 1.4], [0.6, 8], [-0.6, 8]], "#7A8488", { rost: 0.3 }), B.eck([[-2.2, 8], [2.2, 8], [2.2, 12.4], [-2.2, 12.4]], "#6B7274", { tiefe: 0.8, rost: 0.3 }), B.kreis(0, 10.2, 1.45, "#E9E2CE", { tiefe: 0.4 }), B.striche([[[-0.9, 11], [0.3, 9.6]], [[-0.4, 9.3], [0.8, 10.9]]], 1.6), B.eck([[-2.8, 12.4], [2.8, 12.4], [1.4, 14], [-1.4, 14]], "#5E666C", { tiefe: 0.4 }), B.eck([[-0.7, 14], [0.7, 14], [0.7, 14.9], [-0.7, 14.9]], "#5E666C", { tiefe: 0.2 })) }
    for (let i = 0; i < 70; i++) { const z = 6.4 + Math.pow(r(), 1.6) * 34, x = r.aus([-3.4, 1.35, 1.2, 5.6, 5.2, -2.7]) + r.um(0.7), p = K.p(x, 0, z), g = K.mass(z) * r.von(0.24, 0.6); if (p[0] > -30 && p[0] < W + 30 && !(Math.abs(p[0] - 1050) < 90 && z < 12)) b.push(L.gras(M, p[0], p[1], g, { saat: i, farben: ["#D9BE6E", "#A8964C", "#6E6E3C"], n: g > 20 ? 11 : 6 })) }
    b.push(L.voegel(r, 6, 420, 110, 300, 80, 14, "#5E6670"))
    return b
}
// The barrier: a piece of crash barrier as a boom, fixed pieces on both sides, concrete block as a counterweight, red lantern
function sperre(K, M) {
    const o = [], z = 13, P = (x, y, c = 0) => K.p(x, y, z + c), st = "#B9C2BE"
    // W profile between two points: light ridge, dark groove, light ridge. rot: sections in warning colour
    const planke = (x0, y0, x1, y1, h, rot = [], w = 2.8) => { const Q = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(mix(x0, x1, u), mix(y0, y1, u) + v * h)), g = Q(0, 1, 0, 1), l = [voll(g, M.ton(st, 0.6))]; for (const [a, c] of rot) l.push(voll(Q(a, c, 0, 1), M.ton("#C2402A", 0.5))); l.push(voll(Q(0, 1, 0.38, 0.62), T, 0.4), voll(Q(0, 1, 0, 0.12), T, 0.26), textur(g, "rost1"), linie(linienzug([P(x0, y0 + 0.38 * h), P(x1, y1 + 0.38 * h)]) + linienzug([P(x0, y0 + 0.62 * h), P(x1, y1 + 0.62 * h)]), 1.3, T, 0.8), linie(linienzug([P(x0, y0 + 0.88 * h), P(x1, y1 + 0.88 * h)]), 1.8, "#FFF4DA", 0.8), umriss(g, w)); for (let u = 0.06; u < 1; u += 0.22) { const c = P(mix(x0, x1, u), mix(y0, y1, u) + 0.5 * h); l.push(form(kreisPfad(c[0], c[1], 2.6), T)) } return l.join("") }
    const pfahl = (x, h, c = 0.1) => L.quader(K, M, { x, z: z + c, b: 0.16, h, t: 0.12, farbe: "#8E8A80", fern: 0, w: 2.4, rost: 0.4 })
    const ss = (x0, x1) => voll([P(x0, 0), P(x1, 0), P(x1 - 1.2, 0, 1.7), P(x0 - 1.2, 0, 1.7)], T, 0.26)
    // A fixed section on the left
    o.push(ss(-6, -2.7), pfahl(-5.4, 1.3), pfahl(-3.6, 1.35), planke(-6.6, 0.28, -2.75, 0.34, 0.36), planke(-6.6, 0.84, -2.8, 0.8, 0.36, [[0.7, 0.86]]))
    // Fork for the free end, pivot with two posts
    o.push(ss(-2.4, 4.9), pfahl(-2.36, 1.12, -0.05)); { const a = P(-2.36, 1.1, -0.05); o.push(linie(linienzug([[a[0] - 11, a[1] - 20], [a[0] - 9, a[1] - 2], [a[0] + 9, a[1] - 2], [a[0] + 11, a[1] - 20]]), 7), linie(linienzug([[a[0] - 11, a[1] - 20], [a[0] - 9, a[1] - 2], [a[0] + 9, a[1] - 2], [a[0] + 11, a[1] - 20]]), 3, "#A9B0AC")) }
    o.push(pfahl(4.75, 1.75, 0.2), planke(-2.62, 1.14, 5.72, 1.3, 0.38, [[0.04, 0.13], [0.22, 0.31], [0.4, 0.49], [0.58, 0.67], [0.76, 0.85]], 3.2))
    // Counterweight: concrete block on two chains, a tyre under it
    const g0 = P(5.62, 1.32), kl = K.p(5.62, 0.42, z - 0.1), m = K.mass(z); o.push(linie(linienzug([[g0[0] - 13, g0[1]], [kl[0] - 13, kl[1] - m * 0.56]]) + linienzug([[g0[0] + 11, g0[1]], [kl[0] + 13, kl[1] - m * 0.56]]), 3.4, T), L.quader(K, M, { x: 5.62, z: z - 0.1, y: 0.42, b: 0.62, h: 0.56, t: 0.5, farbe: "#B9B2A2", fern: 0, w: 2.8, schmutz: 0.4 })); const re = K.p(5.62, 0, z); o.push(L.reifen(M, re[0], re[1] + 2, m * 0.42))
    o.push(pfahl(4.75, 1.85, -0.16), form(kreisPfad(...P(4.75, 1.48, -0.24), 7.4), T), form(kreisPfad(...P(4.75, 1.48, -0.24), 4.2), "#D3D4C6"))
    // Red lantern in the middle of the boom
    const la = P(1.35, 1.2, -0.05); o.push(form(kreisPfad(la[0], la[1] + 34, 46), "#F0563A", 0.12), form(kreisPfad(la[0], la[1] + 34, 29), "#F0563A", 0.2), S.laterne(M, la[0], la[1] + 52, 50, { farbe: "#8E8A80", flamme: "#E8452C" }))
    return o.join("")
}
// Freight scales with column and dial, next to them weights and the clipboard on a crate
function waage(K, M, x, z) {
    const o = [], px = K.mass(z), q = (a, y, c, b, h, t, farbe, m = {}) => L.quader(K, M, { x: x + a, z: z + c, y, b, h, t, farbe, fern: 0, w: 2.8, ...m }), gr = "#5E8078"
    o.push(voll([K.p(x - 0.6, 0, z - 0.5), K.p(x + 0.6, 0, z - 0.5), K.p(x - 0.9, 0, z + 1.6), K.p(x - 2.1, 0, z + 1.6)], T, 0.26))
    o.push(q(0, 0, 0, 1.1, 0.16, 0.96, gr, { rost: 0.4 }), q(0, 0.16, 0, 1.2, 0.09, 1.06, "#B58A58", { auf: (E, i, [l, h]) => i === 4 ? linie(reihe(4, k => linienzug([E(l * (k + 1) / 5, 0), E(l * (k + 1) / 5, h)])).join(""), 1.4, T, 0.7) : "" }), q(0, 0.25, 0.4, 0.24, 1.12, 0.2, gr, { rost: 0.3 }))
    const c = K.p(x, 1.72, z + 0.3), R = px * 0.42; o.push(form(kreisPfad(c[0], c[1], R * 1.12), T), form(kreisPfad(c[0], c[1], R * 1.02), M.ton(gr, 0.5)), form(kreisPfad(c[0], c[1], R * 0.85), "#F6EBCB"), linie(kreisPfad(c[0], c[1], R * 0.85), 2.2)); let d = ""; for (let i = 0; i <= 16; i++) { const a = (-130 + i * 16.25) * Math.PI / 180, l = i % 4 ? 0.7 : 0.6; d += linienzug([[c[0] + Math.sin(a) * R * l, c[1] - Math.cos(a) * R * l], [c[0] + Math.sin(a) * R * 0.78, c[1] - Math.cos(a) * R * 0.78]]) } const zg = 74 * Math.PI / 180; o.push(voll([[c[0] + Math.sin(0.9) * R * 0.5, c[1] - Math.cos(0.9) * R * 0.5], [c[0] + Math.sin(0.9) * R * 0.8, c[1] - Math.cos(0.9) * R * 0.8], [c[0] + Math.sin(1.5) * R * 0.8, c[1] - Math.cos(1.5) * R * 0.8], [c[0] + Math.sin(2.26) * R * 0.8, c[1] - Math.cos(2.26) * R * 0.8], [c[0] + Math.sin(2.26) * R * 0.5, c[1] - Math.cos(2.26) * R * 0.5], [c[0] + Math.sin(1.5) * R * 0.5, c[1] - Math.cos(1.5) * R * 0.5]], "#D9583A"), linie(d, 1.8), linie(linienzug([[c[0] - Math.sin(zg) * R * 0.2, c[1] + Math.cos(zg) * R * 0.2], [c[0] + Math.sin(zg) * R * 0.74, c[1] - Math.cos(zg) * R * 0.74]]), 3.6), form(kreisPfad(c[0], c[1], 4), T))
    // Crate with clipboard, three weights
    const kb = [0.86, -1.0]; o.push(q(kb[0], 0, kb[1], 0.72, 0.5, 0.56, "#A9774A", { schmutz: 0.3, auf: (E, i, [l, h]) => i === 0 ? linie(linienzug([E(0, h / 2), E(l, h / 2)]) + linienzug([E(0.1, 0), E(0.1, h)]) + linienzug([E(l - 0.1, 0), E(l - 0.1, h)]), 1.8) : i === 4 ? (() => { const p = [E(0.12, 0.1), E(0.5, 0.06), E(0.56, 0.42), E(0.2, 0.46)], k = [E(0.17, 0.13), E(0.47, 0.1), E(0.52, 0.38), E(0.22, 0.41)]; return voll(p, "#7A5233") + umriss(p, 1.6) + voll(k, "#F6EFDB") + linie(reihe(3, n => linienzug([auf2(k[0], k[3], 0.25 + n * 0.25), auf2(k[1], k[2], 0.25 + n * 0.25)])).join(""), 1.1, T, 0.7) })() : "" }))
    for (const [a, c2, s] of [[-0.86, -0.5, 0.17], [-0.62, -0.86, 0.13], [-1.02, -0.92, 0.1]]) { const p = K.p(x + a, 0, z + c2), B = blatt2(M, p[0], p[1], px * s / 10, { w: 2.2, licht: [0.7, -0.6] }); o.push(B.teil([[-10, 0, 1], [10, 0, 1], [10, 12], [5, 16], [4, 20, 1], [-4, 20, 1], [-5, 16], [-10, 12]], "#6E7678", { tiefe: 4 }), B.kreis(0, 21.5, 5, "#868F90", { ry: 3, tiefe: 1 })) }
    return o.join("")
}
// The sealed wagon front left: crossbar, lock, seal with tag, a gap in the door. Someone has counted strokes, nineteen
function nahwagen(K, M) {
    const x = -6.75, z = 12.9, dreh = 59, l = 11, br = 2.8, A = achsen(x, z, dreh), a = A(-l / 2, -br / 2), c = A(l / 2, -br / 2), E = L.ebene(K, [a[0], 1.29, a[1]], [c[0] - a[0], 0, c[1] - a[1]]), o = [], h = 2.9, T0 = l * 0.36, T1 = l * 0.64
    o.push(L.schattenwurf(K, M, { x, z, b: l, t: br, h: 4, dreh, o: 0.28 }), L.waggon(K, M, { x, z, dreh, farbe: "#B5603A", tuer: "zu", saat: 12, rost: 0.35, w: 3.4 }))
    // Gap at the right edge of the door: the door is warped and no longer closes completely
    const sp = [E(T1 - 0.3, 0.12, -0.12), E(T1 + 0.04, 0.12, -0.12), E(T1 + 0.04, h - 0.24, -0.12), E(T1 - 0.2, h - 0.24, -0.12)]; o.push(voll(sp, "#2C3238"), umriss(sp, 2.6))
    // Bar across the door, lock and seal in the middle
    const ri = E.eck(T0 - 0.3, 1.24, T1 - T0 + 0.6, 0.17, -0.2); o.push(feld(M, ri, "#A9B0AC", { w: 2.8, rost: 0.2 })); for (const u of [T0 - 0.18, T1 + 0.18]) o.push(feld(M, E.eck(u - 0.09, 1.12, 0.18, 0.42, -0.22), "#7F8886", { w: 2.4, korn: false }))
    const s = E((T0 + T1) / 2 + 0.2, 1.2, -0.24), B = blatt2(M, s[0], s[1], 2.6, { w: 2.6, licht: [0.7, -0.6] }); o.push(B.strich([[-3.2, -3], [-3.2, 2], [0, 4.4], [3.2, 2], [3.2, -3]], 5.4), B.strich([[-3.2, -3], [-3.2, 2], [0, 4.4], [3.2, 2], [3.2, -3]], 2.2, "#D3D4C6"), B.teil([[-5.6, -2.6, 1], [5.6, -2.6, 1], [5.6, -9], [3, -12], [-3, -12], [-5.6, -9]], "#D9A840", { tiefe: 2 }), B.punkt(0, -6.4, 1.3), B.strich([[0, -7], [0, -9.4]], 2.4))
    const p = E((T0 + T1) / 2 + 0.62, 1.2, -0.24), D = blatt2(M, p[0], p[1], 2.6, { w: 2.2, licht: [0.7, -0.6] }); o.push(D.strich([[-1, 2], [-1.6, -4], [0, -8]], 2), D.strich([[1, 2], [2, -4], [0, -8]], 2), D.kreis(0, -10, 3.4, "#C9CFCB", { tiefe: 1 }), D.kreis(0, -10, 1.8, "#AEB6B4", { tiefe: 0, w: 1.4 }), D.strich([[1.6, -12.6], [4, -16]], 1.8), D.teil([[2, -15.4, 1], [9, -17.4, 1], [12, -29, 1], [4.4, -30.6, 1]], "#F1E3BC", { tiefe: 1, w: 2.2 }), D.striche([[[4.6, -20], [8.8, -21]], [[5, -23], [9.6, -24]], [[5.4, -26], [8.4, -26.6]]], 1.4))
    // Nineteen chalk strokes: three bundles and four single ones
    let k = ""; const st = (u, v) => { k += zug(E(u, v, -0.02), E(u + 0.03, v + 0.34, -0.02), 1.6) }; for (let i = 0; i < 4; i++) { const u0 = T1 + 0.62 + (i % 2) * 0.86, v0 = i < 2 ? 1.9 : 1.34; for (let j = 0; j < 4; j++) st(u0 + j * 0.15, v0); if (i < 3) k += zug(E(u0 - 0.1, v0 + 0.05, -0.02), E(u0 + 0.58, v0 + 0.3, -0.02), 1.6) } o.push(form(k, "#FBF4E2"))
    return o.join("")
}

// ================================================================ Village
// A settlement that is not finished yet: the wall only reaches halfway round, the pump stands in the middle of the way, nineteen spoons hang by the kettle.

// Hut with a gable roof, built from whatever was there. Ridge along the width b. wand: "bretter" | "ziegel" | "putz" | "blech", dach: "blech" | "ziegel"
function huette(K, M, { x, z, dreh = 0, b = 6.6, t = 5, h = 2.5, first = 1.9, wand = "bretter", farbe = "#B5946A", dach = "blech", dachf = "#93A19E", saat = 1, tuer = 1, tuerf = "#5E8078", gardine = "#EADFC2", rohr = 0, fern = K.fern(z) * 0.8 }) {
    const r = zufall(saat), A = achsen(x, z, dreh), px = K.mass(z), w = klemme(px * 0.066, 1.2, 3), tk = M.tinte(fern), o = [], e = [A(-b / 2, -t / 2), A(b / 2, -t / 2), A(b / 2, t / 2), A(-b / 2, t / 2)], ue = 0.4
    const FLICK = ["#A5522F", "#C9A24E", "#7F9A94", "#B9B29C", "#8E6A4A"]
    for (let i = 0; i < 4; i++) {
        const a = e[i], c = e[(i + 1) % 4], l = i % 2 ? t : b, E = L.ebene(K, [a[0], 0, a[1]], [c[0] - a[0], 0, c[1] - a[1]]); if (!E.sichtbar) continue
        const he = M.hell(E.n), hoch = u => i % 2 ? h + first * (1 - Math.abs(u / l * 2 - 1)) : h, p = E.weg(i % 2 ? [[0, 0], [l, 0], [l, h], [l / 2, h + first], [0, h]] : [[0, 0], [l, 0], [l, h], [0, h]]), tn = (f, d = 0) => M.ton(f, he + d, fern)
        o.push(voll(p, tn(farbe)), textur(p)); const hellere = [], dunklere = []; let fug = ""
        if (wand === "bretter") for (let u = 0; u < l - 0.05;) { const br = r.von(0.22, 0.4), v = Math.min(l, u + br), q = E.weg([[u, 0], [v, 0], [v, hoch(v)], [u, hoch(u)]]), k = r(); if (k < 0.24) hellere.push(q); else if (k > 0.74) dunklere.push(q); fug += linienzug([E(v, r() < 0.2 ? r.von(0.1, 0.6) : 0), E(v, hoch(v))]); u = v }
        if (wand === "blech") { for (let u = 0.17; u < l; u += 0.17) fug += linienzug([E(u, 0), E(u, hoch(u))]); for (let u = 0; u < l; u += 1.1) { const v = Math.min(l, u + 1.1), q = E.weg([[u, 0], [v, 0], [v, Math.min(hoch(v), hoch(u))], [u, Math.min(hoch(v), hoch(u))]]), k = r(); if (k < 0.35) hellere.push(q); else if (k > 0.65) dunklere.push(q) } }
        const stein = (a0, b0, a1, b1, rund) => { for (let v = b0, j = 0; v < b1; v += 0.2, j++) { if (r() < 0.9) fug += linienzug([E(a0, v), E(a1, v)]); for (let u = a0 + (j % 2) * 0.22; u < a1; u += 0.44) { const hh = Math.min(v + 0.2, b1), vz = rund || hoch(u); if (hh > vz) continue; fug += linienzug([E(u, v), E(u, hh)]); if (r() < 0.16) (r() < 0.5 ? hellere : dunklere).push(E.weg([[u, v], [Math.min(a1, u + 0.44), v], [Math.min(a1, u + 0.44), hh], [u, hh]])) } } }
        if (wand === "ziegel") stein(0, 0, l, h)
        if (hellere.length) o.push(voll(hellere, tn(heller(farbe, 0.16)))); if (dunklere.length) o.push(voll(dunklere, tn(dunkler(farbe, 0.16))))
        o.push(linie(fug, w * 0.34, tk, 0.75))
        if (wand === "putz") for (let k = 0; k < 3; k++) { const cu = l * r.von(0.08, 0.92), cv = h * r.von(0.1, 0.8), uv = klecks(r, cu, cv, r.von(0.3, 0.7), r.von(0.25, 0.5), 0.35, 9, 1).map(q => [klemme(q[0], 0, l), klemme(q[1], 0, h)]), m = E.weg(uv); let f = ""; for (let v = cv - 0.5; v < cv + 0.5; v += 0.17) f += linienzug([E(cu - 0.8, v), E(cu + 0.8, v)]); o.push(voll(m, tn("#B9704E")), beschnitten(m, linie(f, w * 0.34, tk, 0.8)), linie(eckig(m), w * 0.4, tk)) }
        // Patches, fixed with nails
        for (let k = 0; k < (i % 2 ? 1 : 2); k++) { const br = r.von(0.6, 1.2), hh = r.von(0.4, 0.7), u = r.von(0.1, l - br - 0.1), v = r.von(0.05, 0.5), s = r.um(0.06), q = E.weg([[u, v + s], [u + br, v - s], [u + br, v + hh - s], [u, v + hh + s]], -0.03); o.push(feld(M, q, r.aus(FLICK), { hell: he, fern, w: w * 0.55, korn: false })) }
        // Openings: door and windows with drawn curtains at the front, a hatch in the gable
        const fe = (u, v, br, hh) => { const a2 = E.eck(u, v, br, hh), sp = r.von(0.42, 0.6); o.push(feld(M, E.eck(u - 0.1, v - 0.1, br + 0.2, hh + 0.2, -0.05), "#D9CDA8", { hell: he, fern, w: w * 0.6, korn: false }), voll(a2, M.ton("#46545C", 0.2, fern)), voll([E(u, v), E(u + br * (sp - 0.06), v), E(u + br * (sp - 0.02), v + hh), E(u, v + hh)], tn(gardine, 0.2)), voll([E(u + br * (sp + 0.08), v), E(u + br, v), E(u + br, v + hh), E(u + br * (sp + 0.02), v + hh)], tn(gardine, 0.2)), linie(reihe(4, q => { const m = u + br * [0.12, 0.28, 0.72, 0.88][q]; return linienzug([E(m, v + 0.02), E(m, v + hh)]) }).join(""), w * 0.3, tk, 0.6), linie(linienzug([E(u + br / 2, v), E(u + br / 2, v + hh)]) + linienzug([E(u, v + hh * 0.55), E(u + br, v + hh * 0.55)]), w * 0.7, M.ton("#D9CDA8", 0.5, fern)), linie(eckig(a2), w * 0.7, tk)) }
        if (i === 0) { const n = Math.round(b / 2.1), s = b / n; for (let k = 0; k < n; k++) if (k === tuer) { const u = k * s + s * 0.24, d = E.eck(u, 0, 0.98, 1.98); o.push(feld(M, E.eck(u - 0.12, 0, 1.22, 2.1, -0.04), "#CDBE98", { hell: he, fern, w: w * 0.6, korn: false }), voll(d, tn(tuerf)), linie(reihe(3, q => linienzug([E(u + 0.245 * (q + 1), 0), E(u + 0.245 * (q + 1), 1.98)])).join("") + linienzug([E(u, 0.4), E(u + 0.98, 0.4)]) + linienzug([E(u, 1.6), E(u + 0.98, 1.6)]), w * 0.45, tk), linie(eckig(d), w * 0.8, tk)); const kn = E(u + 0.84, 1); o.push(form(kreisPfad(kn[0], kn[1], w * 0.9), tk)); const st = [E(u - 0.2, 0, 0), E(u + 1.2, 0, 0), E(u + 1.2, 0, -0.5), E(u - 0.2, 0, -0.5)]; o.push(feld(M, st, "#C9BEA2", { fern, w: w * 0.6, korn: false })) } else fe(k * s + s * 0.24, 0.98, s * 0.5, 0.95) } else if (i % 2) { fe(t / 2 - 0.5, 0.98, 1, 0.9); fe(t / 2 - 0.35, h + 0.2, 0.7, 0.7) }
        if (!(i % 2)) o.push(strichlage(E.eck(0, h - 0.42, l, 0.42), { winkel: 62, abstand: klemme(w * 1.8, 3, 5), w: klemme(w * 0.42, 0.7, 1.4), farbe: tk, o: 0.65 }))
        if (he < 0.44) o.push(strichlage(p, { winkel: 60, abstand: klemme(w * 2.6, 4, 8), w: klemme(w * 0.42, 0.7, 1.4), farbe: tk, o: he < 0.12 ? 0.5 : 0.2, saat: saat + i }))
        o.push(umriss(p, w, tk))
    }
    // Roof: sheets of tin in two rows or tiles, each with odd pieces
    const hang = Math.hypot(first, t / 2), vor = ue / (t / 2) * hang
    for (const i of [2, 0]) {
        const a = e[i], c = e[i + 1 & 3], ux = (c[0] - a[0]) / b, uz = (c[1] - a[1]) / b, v = [-uz * t / 2 / hang, first / hang, ux * t / 2 / hang], E = L.ebene(K, [a[0] - ux * ue - v[0] * vor, h - v[1] * vor, a[1] - uz * ue - v[2] * vor], [ux, 0, uz], v); if (!E.sichtbar) continue
        const l = b + ue * 2, hh = hang + vor, he = M.hell(E.n), p = E.weg([[0, 0], [l, 0], [l, hh], [0, hh]]), g = {}; let fu = "", na = ""; o.push(voll(p, M.ton(dachf, he, fern)))
        const rein = (f, q) => (g[f] = g[f] || []).push(q)
        if (dach === "blech") for (const [v0, v1] of [[0, hh * 0.54], [hh * 0.5, hh]]) for (let u = -0.05; u < l;) { const br = r.von(0.8, 1.15), d = r.um(0.08), u1 = Math.min(l + 0.05, u + br), k = r(), f = k < 0.16 ? "#A5583A" : k < 0.26 ? "#C9A85E" : k < 0.55 ? heller(dachf, 0.2) : k < 0.8 ? dachf : dunkler(dachf, 0.12), q = E.weg([[u, v0 - (v0 ? 0 : Math.abs(d))], [u1, v0 - (v0 ? 0 : Math.abs(d))], [u1, v1], [u, v1]]); rein(f, q); for (let m = u + 0.13; m < u1; m += 0.13) na += linienzug([E(m, v0), E(m, v1)]); fu += eckig(q); u = u1 }
        else { for (let vv = 0.24; vv < hh; vv += 0.26) { if (r() < 0.95) na += linienzug([E(0, vv), E(l, vv)]); if (px > 22) for (let u = r() * 0.3; u < l; u += 0.3) na += linienzug([E(u, vv), E(u, vv - 0.2)]) } for (let k = 0; k < 3; k++) { const u = r.von(0.3, l - 1.8), v0 = r.von(0.3, hh - 1.2), q = E.weg([[u, v0], [u + r.von(0.9, 1.5), v0 + r.um(0.06)], [u + 1.3, v0 + 0.9], [u - 0.05, v0 + 0.85]]); rein(r.aus(FLICK), q); fu += eckig(q) } }
        for (const f in g) o.push(voll(g[f], M.ton(f, he, fern))); o.push(textur(p), dach === "blech" ? textur(p, "rost1", 0.7 * (1 - fern)) : textur(p, "schmutz", 0.4), linie(na, w * 0.3, tk, 0.6), linie(fu, w * 0.5, tk, 0.9)); if (he < 0.44) o.push(strichlage(p, { winkel: 64, abstand: klemme(w * 2.6, 4, 8), w: klemme(w * 0.4, 0.7, 1.4), farbe: tk, o: 0.3, saat }))
        o.push(umriss(p, w, tk)); if (px > 24) for (let k = 0; k < 3; k++) { const q = E(l * (0.2 + k * 0.3) + r.um(0.4), hh * r.von(0.2, 0.75)), s = klecks(r, q[0], q[1] - px * 0.06, px * 0.13, px * 0.09, 0.16, 7, 1); o.push(voll(s, M.ton("#B9B09C", 0.5, fern)), umriss(s, w * 0.6, tk)) }
        const first2 = E.weg([[-0.05, hh - 0.1], [l + 0.05, hh - 0.1], [l + 0.05, hh + 0.06], [-0.05, hh + 0.06]]); o.push(feld(M, first2, dunkler(dachf, 0.1), { hell: 0.5, fern, w: w * 0.7, korn: false }))
    }
    if (rohr) { const q = A(b * 0.24, -t * 0.08), y = h + first * 0.7; o.push(L.rohr(K, M, [q[0], y, q[1]], [q[0], y + 1.7, q[1]], 0.15, 0.15, { farbe: "#7F8A8A", fern, w: w * 0.8, rost: 0.5 }), L.rohr(K, M, [q[0], y + 1.78, q[1]], [q[0], y + 2, q[1]], 0.3, 0.05, { farbe: "#7F8A8A", fern, w: w * 0.7 })) }
    return o.join("")
}
// Half-finished brick wall from A (back, only one course high) to B (front, twelve courses). Returns { bild, E }
function ziegelmauer(K, M, A, B) {
    const r = zufall(17), l = Math.hypot(B[0] - A[0], B[1] - A[1]), E0 = L.ebene(K, [A[0], 0, A[1]], [B[0] - A[0], 0, B[1] - A[1]]), he = M.hell(E0.n), h = 0.2, o = [], beule = u => Math.exp(-Math.pow((u - 10.2) / 1.3, 2)), E = (u, v, t = 0) => E0(u, v - beule(u) * v * 0.09 + Math.sin(u * 1.9) * 0.02 * v, t - beule(u) * v * 0.13)
    const an = [0, 0.25, 1.5, 1.75, 2, 3.75, 4, 5.5, 5.75, 7, 7.25, 7.5], n = an.length, tief = 0.42, bogen = (u0, u1, v, t) => reihe(9, i => E(mix(u0, u1, i / 8), v, t))
    // Shadow to the right falls out of the village, hence only the joint on the ground. Then the top sides
    for (let j = 0; j < n; j++) { const u0 = an[j], u1 = j + 1 < n ? an[j + 1] : l, p = [...bogen(u0, u1, (j + 1) * h, 0), ...bogen(u0, u1, (j + 1) * h, tief).reverse()]; let f = ""; for (let u = u0 + 0.25; u < u1; u += 0.25) f += linienzug([E(u, (j + 1) * h, 0), E(u, (j + 1) * h, tief)]); o.push(voll(p, M.ton("#D08A66", 0.6)), linie(f, 1.2, T, 0.7), umriss(p, 2)) }
    const g = {}, um = []; for (let j = 0; j < n; j++) for (let u = an[j] - (j % 2 ? 0 : 0); u < l; u += 0.5) { const u0 = u + 0.02, u1 = Math.min(l, u + 0.48), v0 = j * h + 0.015, v1 = (j + 1) * h - 0.01, q = [E(u0, v0), E(u1, v0), E(u1, v1), E(u0, v1)]; if (q[0][0] > W + 60) break; const k = r(), f = k < 0.36 ? "#B9643F" : k < 0.62 ? "#C67850" : k < 0.82 ? "#A5563A" : k < 0.93 ? "#D29468" : "#8E5A48"; (g[f] = g[f] || []).push(q); um.push(q) }
    const kante = []; for (let j = n - 1; j >= 0; j--) kante.push(E(an[j], (j + 1) * h), E(an[j], j * h)); const ganz = [...bogen(an[n - 1], l, n * h, 0).reverse(), ...kante, ...bogen(0, l, 0, 0)]; o.push(voll(ganz, M.ton("#D8C8A8", he - 0.1)))
    for (const f in g) o.push(voll(g[f], M.ton(f, he))); o.push(textur(ganz), textur(ganz, "schmutz", 0.3)); const nah = um.filter(q => q[1][0] - q[0][0] > 15), weit = um.filter(q => q[1][0] - q[0][0] <= 15); o.push(linie(weit.map(q => eckig(q)).join(""), 0.8, T, 0.7), linie(nah.map(q => eckig(q)).join(""), 1.3, T, 0.85)); let ma = ""; for (const q of nah) if (r() < 0.4) { const t = r.von(0.3, 0.8), a = auf2(q[0], q[3], t), c = auf2(q[1], q[2], t); ma += zug(auf2(a, c, 0.15), auf2(a, c, r.von(0.4, 0.8)), 1) } o.push(form(ma, T, 0.5), linie(linienzug(ganz), 2.6), linie(linienzug(bogen(0, l, 0, 0)), 4))
    return { bild: o.join(""), E, l }
}
// Round stone well with a plank lid over the rear half, the hand pump on it. The shaft in front is open
function brunnen(K, M, x, z) {
    const o = [], R = 1.02, hoch = 0.78, px = K.mass(z), P = (g, y, q = R) => K.p(x + Math.cos(g) * q, y, z + Math.sin(g) * q), r = zufall(23), PI = Math.PI, bog = (a, c, y, q, n = 18) => reihe(n + 1, i => P(mix(a, c, i / n), y, q))
    o.push(voll(glatt([...bog(PI * 0.94, PI * 2.02, 0, R * 1.02, 12), K.p(x + 2.2, 0, z + 0.5), K.p(x + 2.1, 0, z + 1.2), K.p(x + 0.6, 0, z + 1.3)], true, 6), T, 0.28))
    const leib = [...bog(PI, 2 * PI, 0, R), ...bog(2 * PI, PI, hoch, R)]; o.push(voll(leib, M.ton("#8E8676", 0)))
    for (let j = 0; j < 3; j++) { let g = PI - r() * 0.3; while (g < 2 * PI) { const d = r.von(0.3, 0.5), a = Math.max(PI, g) + 0.02, c = Math.min(2 * PI, g + d) - 0.02; g += d; if (c - a < 0.06) continue; const y0 = j * 0.26 + 0.02, y1 = y0 + 0.23, m = (a + c) / 2, he = Math.cos(m) * M.sonne[0] + Math.sin(m) * M.sonne[2], q = glatt([[...P(a, y0), 1], [...P(m, y0)], [...P(c, y0), 1], [...P(c, y1), 1], [...P(m, y1 + 0.01)], [...P(a, y1), 1]], true, 5), f = r.aus(["#C6BCA4", "#B9AE98", "#D0C6AC", "#ADA38E"]); o.push(voll(q, M.ton(f, he)), textur(q)); if (he < 0.3) o.push(strichlage(q, { winkel: 62, abstand: 5, w: 1.2, o: he < 0.05 ? 0.6 : 0.3, saat: j * 9 + Math.round(g * 5) })); o.push(umriss(q, 2.2)) } }
    o.push(umriss(leib, 3.2))
    // Rim and shaft
    const aussen = bog(0, 2 * PI, hoch, R + 0.07, 40), innen = bog(0, 2 * PI, hoch, R - 0.27, 36), unten = bog(0, 2 * PI, hoch - 0.1, R + 0.07, 40); o.push(voll(huelle([...aussen, ...unten]), M.ton("#B9AE98", 0.1)), umriss(huelle([...aussen, ...unten]), 2.8), voll(aussen, M.ton("#D6CCB2", 0.6)), textur(aussen)); let f = ""; for (let i = 0; i < 11; i++) { const g = i / 11 * 2 * PI + 0.2; f += linienzug([P(g, hoch, R - 0.27), P(g, hoch, R + 0.07)]) } o.push(linie(f, 1.8), voll(innen, "#343F47"), beschnitten(innen, [voll([...bog(0, PI, hoch, R - 0.27), ...bog(PI, 0, hoch - 0.9, R - 0.27)], M.ton("#7E7868", 0)), linie([0.25, 0.5].map(t => linienzug(bog(0, PI, hoch - t, R - 0.27))).join("") + reihe(7, i => linienzug([P(0.3 + i * 0.42, hoch, R - 0.27), P(0.3 + i * 0.42, hoch - 0.26, R - 0.27)])).join(""), 1.5), voll([...bog(0, PI, hoch - 0.5, R - 0.27), ...bog(PI, 0, hoch - 1.6, R - 0.27)], "#2B343B")]), umriss(innen, 2.4), linie(eckig(aussen), 2.6))
    // Plank lid
    for (let k = 3; k >= 0; k--) { const z0 = z + 0.02 + k * 0.27, d = [0.04, -0.03, 0.06, 0][k], l = Math.sqrt(Math.max(0.1, Math.pow(R + 0.1, 2) - Math.pow(k * 0.27 + 0.1, 2))), q = [K.p(x - l + d, hoch + 0.06, z0), K.p(x + l + d, hoch + 0.06, z0), K.p(x + l + d, hoch + 0.06, z0 + 0.25), K.p(x - l + d, hoch + 0.06, z0 + 0.25)]; o.push(feld(M, q, k % 2 ? "#B58A58" : "#A9804F", { w: 2, hell: 0.6 })); if (!k) o.push(feld(M, [K.p(x - l + d, hoch, z0), K.p(x + l + d, hoch, z0), q[1], q[0]], "#8E6A44", { w: 2, hell: 0.1, korn: false })) }
    // Pump: green cast iron, spout to the right, handle to the left
    const c = K.p(x - 0.05, hoch + 0.07, z + 0.42), B = blatt2(M, c[0], c[1], px * 0.094, { w: 3, licht: [-0.8, -0.5] }), gu = "#4F8478", ei = "#7E8A8C"
    o.push(B.glied([[1, 9.2], [4.4, 10], [6.4, 9], [6.8, 6.8]], [2.4, 2.1, 1.9, 2.2], gu, { rund1: false }), B.eck([[5.5, 7.2], [8.1, 7.2], [8, 6.3], [5.6, 6.3]], gu, { w: 2.4 }), B.strich([[5.4, 10.4], [5.2, 11.4], [6.4, 11.4]], 3))
    o.push(B.glied([[0, 15], [0, 18.6]], [0.8, 0.8], ei, { w: 2.2 }), B.eck([[-2.8, 0], [2.8, 0], [2.6, 0.9], [-2.6, 0.9]], gu), B.teil([[-1.7, 0.9, 1], [1.7, 0.9, 1], [1.45, 5], [1.5, 10, 1], [-1.5, 10, 1], [-1.45, 5]], gu, { tiefe: 0.9, glanz: 0.6, rost: 0.2 }), B.eck([[-2.1, 3.4], [2.1, 3.4], [2.1, 4.1], [-2.1, 4.1]], gu, { w: 2.2 }), B.eck([[-2.3, 9.8], [2.3, 9.8], [2.3, 10.8], [-2.3, 10.8]], gu, { w: 2.4 }), B.teil([[-1.9, 10.8, 1], [1.9, 10.8, 1], [2.05, 13], [1.9, 14.8, 1], [-1.9, 14.8, 1], [-2.05, 13]], gu, { tiefe: 1, glanz: 0.6 }), B.teil([[-2.4, 14.8, 1], [2.4, 14.8, 1], [1.6, 16], [0, 16.6], [-1.6, 16]], gu, { tiefe: 0.6 }))
    o.push(B.glied([[-1.6, 13.2], [-3, 17.8]], [1, 0.9], gu, { w: 2.4 }), B.glied([[0.5, 18.7], [-2.8, 18.1], [-6.4, 15.6], [-9, 11], [-9.8, 6.8]], [0.9, 1.2, 1.1, 1.1, 1.3], ei, { w: 2.6, glanz: 0.6 }), B.kreis(-9.9, 6.2, 1.1, ei, { tiefe: 0.4 }), B.kreis(-2.9, 18, 0.7, "#C9CFCB", { w: 2, tiefe: 0 }), B.kreis(0, 18.6, 0.6, "#C9CFCB", { w: 2, tiefe: 0 }))
    // Cup on the rim, the name scratched on it with a nail
    const be = P(PI * 1.72, hoch, R - 0.1); o.push(S.becher(M, be[0], be[1] + 2, 27, { farbe: "#D3D8D2", henkel: 1, voll: "#5E6A6E", w: 2.4 }), linie(linienzug([[be[0] - 6, be[1] - 12], [be[0] - 3, be[1] - 8], [be[0] - 1, be[1] - 13]]) + linienzug([[be[0] + 1, be[1] - 8], [be[0] + 5, be[1] - 12]]), 1.3))
    return o.join("")
}

export function dorf() {
    const M = L.stimmung({ dunst: "#E6E4D2", licht: "#FFF1C6", schatten: "#4C5E72", himmel: "#E9E8D4", sonne: [-0.42, 0.62, -0.62] }), K = L.kamera({ cx: 750, horizont: 286, f: 900, auge: 2.9, sicht: 130 }), r = zufall(311), b = []
    b.push(L.himmel(W, [[66, "#A3BEC2"], [126, "#B9CEC9"], [184, "#D0DBCB"], [236, "#E4E5CE"], [330, "#F2EACF"]], { saat: 44, korn: 0.4 }), L.wolke(M, 1140, 92, 620, 42, { saat: 6, farbe: "#F3F0DE", schatten: "#CDD6CC" }), L.wolke(M, 300, 128, 520, 30, { saat: 9, farbe: "#EFEEDC", schatten: "#CBD6CE" }), L.wolke(M, 800, 206, 420, 18, { saat: 4, farbe: "#F7F0D8" }))
    b.push(L.berge(M, [[-60, 268], [120, 244], [300, 266], [520, 238], [720, 264], [900, 246], [1100, 268], [1300, 240], [1560, 262]], 300, { saat: 8, farbe: "#93A6AC", fern: 0.62, w: 1.3, abstand: 7 }))
    const bo = flur(292, 1.6, 6); b.push(voll(bo, M.ton("#DDD0AE", 0.5, 0.06)), textur(bo))
    b.push(L.bodenkorn(K, M, { unten: H + 10, z1: 60, n: 460, farbe: "#CFC09A", saat: 7, steine: 0 }))
    // Trodden paths cross at the well
    const weg = (pts, br) => { const n = glatt(pts, false, 0.5), l = [], q = []; for (let i = 0; i < n.length; i++) { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, w = br / 2 * (1 + r.um(0.2)); l.push([n[i][0] - (c[1] - a[1]) / d * w, n[i][1] + (c[0] - a[0]) / d * w]); q.push([n[i][0] + (c[1] - a[1]) / d * w, n[i][1] - (c[0] - a[0]) / d * w]) } return L.grund(K, [...l, ...q.reverse()].filter(v => v[1] > 3)) }
    const w1 = weg([[0.6, 3.4], [0.5, 5], [0.2, 7], [-0.2, 10], [0.6, 14], [1.4, 20], [2, 30], [6, 48]], 4), w2 = weg([[-14, 12.4], [-8, 12.6], [-3, 12.2], [1, 12], [4.4, 13], [6.6, 14.6]], 2.4); // The edge frays out in flat strokes
    const WF = M.ton("#E1D5B4", 0.6, 0.05), fransen = p => { let d = ""; for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j < 5; j++) { const m = auf2(p[i], p[i + 1], r()), t = m[1] - 286, k = t * r.von(0.08, 0.3), y = m[1] + r.um(2); d += zug([m[0] - k, y], [m[0] + k, y + r.um(1.5)], 1 + t * 0.016, r.um(2)) } return form(d, WF) }
    b.push(voll(w2, WF), fransen(w2), voll(w1, WF), fransen(w1), textur([...w1], "wash", 0.5), steine(K, M, { n: 30, farbe: "#C3B698", saat: 27, gross: 0.12, z1: 26, unten: H - 22, frei: (x, z, u, v) => v > 400 && Math.abs(x) > 2.5 && !(x < -2.2 && x > -9 && z < 13.6 && z > 6.4) && !(x > 2.6 && z < 12.4 && z > 6.2) && !(x > 5 + (23 - z) * 0.3) }), L.pinselstriche(r, 40, 260, 1200, 440, 700, M.ton("#C6B590", 0.3), { l: [30, 120], w: [1, 3], o: 0.6 }))
    // Houses in a semicircle, back first
    const hs = [
        { x: -10, z: 47, dreh: 18, wand: "putz", farbe: "#D6C8A6", dach: "ziegel", dachf: "#A5603F", saat: 21 }, { x: 5.4, z: 46, dreh: -10, wand: "bretter", farbe: "#A98A62", saat: 22, dachf: "#9AA7A2" }, { x: 12.4, z: 40, dreh: -30, wand: "blech", farbe: "#9FB0A8", saat: 23, dachf: "#A9774A" }, { x: -20.5, z: 36, dreh: 24, wand: "ziegel", farbe: "#B9704E", dach: "blech", saat: 24 },
        { x: 3.9, z: 30.5, dreh: -20, b: 7, wand: "ziegel", farbe: "#C07A56", dach: "blech", dachf: "#9FADA8", saat: 25, tuer: 1, tuerf: "#4F7F86", gardine: "#F1E6C8" }, { x: -3.4, z: 26.5, dreh: 8, b: 7.4, h: 2.7, first: 2.2, wand: "putz", farbe: "#DDD0AE", dach: "ziegel", dachf: "#B0633F", saat: 26, tuer: 2, tuerf: "#8A5A3E", rohr: 1, gardine: "#D9A08A" }, { x: -17.4, z: 25, dreh: 34, b: 7, wand: "blech", farbe: "#A9B4A6", dachf: "#A9774A", saat: 27, gardine: "#C9D3C2" },
        { x: -11.2, z: 19.4, dreh: 44, b: 7.4, h: 2.6, first: 2.1, wand: "bretter", farbe: "#B08A5E", dachf: "#93A19E", saat: 28, tuer: 1, tuerf: "#B5603E" }
    ].sort((a, c) => c.z - a.z)
    for (const q of hs) { b.push(L.schattenwurf(K, M, { x: q.x, z: q.z, b: q.b || 6.6, t: 5, h: 3.2, dreh: q.dreh, o: 0.24 }), huette(K, M, q)); if (q.rohr) { const A = achsen(q.x, q.z, q.dreh), e = A(q.b * 0.24, -0.4), p = K.p(e[0], q.h + q.first * 0.7 + 2.1, e[1]); b.push(L.rauch(M, p[0], p[1], 150, { saat: 6, wind: 0.55, dick: 19, farbe: "#B9B7AA", fern: 0.18, n: 12 })) } }
    // Bare tree behind the houses
    { const p = K.p(9.4, 0, 33); b.push(L.baum(M, p[0], p[1], 190, { saat: 14, laub: 0, dick: 0.9 })) }
    // Wall on the right: arc up to the first course, beyond it only the string
    const mw = ziegelmauer(K, M, [4.6, 23.6], [9.9, 8.4]); b.push(mw.bild)
    { const c = mw.E(3.7, 1.06, 0); b.push(linie(linienzug([K.p(3.3, 0, 27.4), K.p(3.3, 1.1, 27.4)]), 3), linie(linienzug([K.p(3.3, 0.9, 27.4), c]), 1.2)) }
    b.push(karren(K, M, 3.5, 15.2))
    // Ladder and prop at the leaning section
    { const E = mw.E, u = 8.3, fu = [E(u, 0, -1.05), E(u + 0.52, 0, -1.05)], ob = [E(u, 2.95, 0.12), E(u + 0.52, 2.95, 0.12)], s0 = E(u + 0.2, 0, -0.9), s1 = E(u + 1.4, 0, 0); b.push(voll([s0, E(u + 0.7, 0, -1), E(u + 1.9, 0, 0), s1], T, 0.26), voll([s1, E(u + 1.9, 0, 0), E(u + 1.62, 2.34, 0), E(u + 1.2, 2.34, 0)], T, 0.16))
        for (let i = 1; i < 10; i++) { const t = i / 10; b.push(latte(M, auf2(fu[0], ob[0], t), auf2(fu[1], ob[1], t), 6, "#C99A62", { w: 1.8 })) } for (const k of [0, 1]) b.push(latte(M, fu[k], ob[k], 8.6, "#B58A58", { w: 2.4 }))
        const v0 = E(10.5, 0, -1.7), v1 = E(10.3, 1.85, 0); b.push(voll([v0, E(10.8, 0, -1.7), E(11.6, 0, 0), E(11.3, 0, 0)], T, 0.24), latte(M, v0, v1, 15, "#B08452", { w: 2.8 }), latte(M, E(10.3, 1.3, -0.04), E(10.3, 2.2, -0.04), 14, "#9A7046", { w: 2.6 }), L.kraehe(...E(12.1, 2.42, 0.2), 27, { k: -1 })) }
    // Laundry between two poles
    { const p0 = K.p(-6.5, 0, 17.4), p1 = K.p(-1.15, 0, 18.4), o0 = K.p(-6.5, 2.5, 17.4), o1 = K.p(-1.15, 2.5, 18.4); b.push(latte(M, p0, o0, 6.6, "#A9774A"), latte(M, p1, o1, 6.6, "#A9774A"), L.kabel(o0, o1, 7, 2)); const sw = [["#C9603A", 30, 40], ["#F1EAD2", 52, 50], ["#7A9AA2", 26, 44], ["#EFE3BE", 44, 38], ["#D9A33C", 24, 34]]; let u = 0.07; for (const [i, [f, br, h]] of sw.entries()) { const x = mix(o0[0], o1[0], u), v = u, y = mix(o0[1], o1[1], u) + 14 * 4 * v * (1 - v) * 0.5, p = wehen(x, y, br, h, 60 + i); b.push(voll(p, M.ton(f, 0.5)), textur(p), form(zug([x + br * 0.34, y + 4], [x + br * 0.42, y + h - 5], 1.6, 3) + zug([x + br * 0.7, y + 4], [x + br * 0.78, y + h - 8], 1.4, 2), T, 0.6), umriss(p, 2), linie(linienzug([[x + 3, y - 4], [x + 3, y + 4]]) + linienzug([[x + br - 3, y - 4], [x + br - 3, y + 4]]), 2.4)); u += (br + 12) / (o1[0] - o0[0]) } }
    b.push(loeffel(K, M, -7.3, 11.6), kochstelle(K, M, -4.05, 10), brunnen(K, M, 0.35, 9.3), eimer(K, M, -1.35, 8), schuhe(K, M, -2.42, 9.5))
    b.push(S.spuren(K, [[-0.2, 5.6], [-0.5, 6.4], [-1.1, 7.1], [-2.1, 7.9], [-2.9, 8.7]], { farbe: "#B8A67E", saat: 5 }))
    // Front: stack of bricks, mortar trough, chopping block
    b.push(baustelle(K, M, 5.35, 8.3), hackklotz(K, M, -5.3, 7.5))
    // Timid green at the foot of the well, otherwise dry grass
    for (const [x, z, s] of [[-0.9, 8.9, 17], [-0.72, 8.66, 12], [1.42, 8.8, 15], [0.1, 8.2, 11], [1.55, 9.2, 12]]) { const p = K.p(x, 0, z); b.push(L.gras(M, p[0], p[1], s, { saat: Math.round(x * 90 + 200), farben: ["#A9B46A", "#8A9C56", "#6E8450"], n: 8, tinte: 0.35 })) }
    for (let i = 0; i < 46; i++) { const z = 6.6 + Math.pow(r(), 1.5) * 26, x = r.um(1) * (3 + z * 0.75), p = K.p(x, 0, z); if (p[0] < -20 || p[0] > W + 20 || Math.abs(x + 0.4) < 2.4 || (x > 2.6 && z < 12) || (x < -2.4 && x > -8.4 && z < 13.4) || x > 5 + (23 - z) * 0.3) continue; b.push(L.gras(M, p[0], p[1], K.mass(z) * r.von(0.16, 0.36), { saat: i + 3, farben: ["#D6C47E", "#B9A764", "#8E8650"], n: 7 })) }
    b.push(L.voegel(r, 6, 940, 150, 340, 70, 13, "#6A7678"))
    return b
}
// Tipped-over bucket with a rope: nothing comes out of the shaft
function eimer(K, M, x, z) {
    const p = K.p(x, 0, z), px = K.mass(z), B = blatt2(M, p[0], p[1], px * 0.036, { w: 2.6, licht: [-0.7, -0.6] })
    return S.schatten(M, p[0] + 10, p[1] + 1, px * 0.4, px * 0.06, 0.3) + B.strich([[-5.4, 8.6], [-9, 4], [-8.4, 0.8], [-12, 0.2], [-16, 1], [-19, 0], [-17, -1.6]], 4.6) + B.strich([[-5.4, 8.6], [-9, 4], [-8.4, 0.8], [-12, 0.2], [-16, 1], [-19, 0], [-17, -1.6]], 2.4, "#C9A56A") + B.teil([[-5, 9.4, 1], [6.4, 7.6, 1], [6.4, 1, 1], [-5, -0.4, 1]], "#A9B7B6", { tiefe: 2, rost: 0.3 }) + B.striche([[[0, 8.6], [0.8, 4.4], [0, 0.2]]], 1.6) + B.kreis(-5, 4.5, 4.9, "#6B787C", { ry: 4.9, tiefe: 0 }) + B.kreis(-5.4, 4.5, 3.6, "#3E4A50", { tiefe: 0, w: 1.6 })
}
// A pair of new shoes, still tied together
function schuhe(K, M, x, z) {
    const o = [], px = K.mass(z), p = K.p(x, 0, z); o.push(S.schatten(M, p[0] + 12, p[1] + 1, px * 0.3, px * 0.05, 0.3))
    for (const [a, c] of [[12, 5], [0, 0]]) { const B = blatt2(M, p[0] + a, p[1] - c, px * 0.026, { w: 2.4, licht: [-0.7, -0.6] }); o.push(B.teil([[-5, 0.8, 1], [-5, 8.6, 1], [0.4, 9, 1], [1, 5.2], [5, 4], [7.4, 2.4], [7.4, 0.8, 1]], "#B5502E", { tiefe: 1, glanz: 0.8 }), B.eck([[-5.4, -0.6], [7.8, -0.6], [7.8, 0.9], [-5.4, 0.9]], "#5A4636", { tiefe: 0.3, w: 2 }), B.striche([[[-0.6, 7.6], [1.4, 7]], [[-0.2, 6], [2, 5.6]]], 1.6, "#F6EBCB")) } return o.join("")
}
// Two-wheeled cart with two jerrycans, the drawbar on the ground
function karren(K, M, x, z) {
    const px = K.mass(z), p = K.p(x, 0, z), B = blatt2(M, p[0], p[1], px / 10, { w: 2.2, licht: [-0.7, -0.5] }), rad = (a, f) => B.kreis(a, 4.6, 4.6, f, { tiefe: 0, w: 2.4 }) + B.kreis(a, 4.6, 3.5, "#CFC3A0", { tiefe: 0, w: 1.6 }) + reihe(4, i => B.strich([[a + Math.cos(i * 0.785) * 3.5, 4.6 + Math.sin(i * 0.785) * 3.5], [a - Math.cos(i * 0.785) * 3.5, 4.6 - Math.sin(i * 0.785) * 3.5]], 1.6)).join("") + B.kreis(a, 4.6, 0.9, f, { tiefe: 0, w: 1.4 })
    return [S.schatten(M, p[0] + 8, p[1] + 1, px * 1.5, px * 0.14, 0.28), B.glied([[-8, 6], [-19, 0.6]], [0.9, 0.8], "#9A7046"), B.eck([[-3, 9.6], [1.4, 9.6], [1.4, 15.4], [-3, 15.4]], "#4F8478", { tiefe: 0.8 }), B.strich([[-2, 15.4], [-2, 16.6], [0.4, 16.6], [0.4, 15.4]], 2), B.eck([[2.4, 9.6], [6.8, 9.6], [6.8, 14.8], [2.4, 14.8]], "#C9A24E", { tiefe: 0.8 }), B.strich([[3.4, 14.8], [3.4, 16], [5.8, 16], [5.8, 14.8]], 2), B.eck([[-9.4, 5.8], [9.4, 5.8], [9.4, 10.2], [-9.4, 10.2]], "#B58A58", { tiefe: 0.8 }), B.striche([[[-9.4, 8], [9.4, 8]], [[-3.4, 5.8], [-3.4, 10.2]], [[3.6, 5.8], [3.6, 10.2]]], 1.4), rad(0.6, "#8E6A44")].join("")
}
// Board with nineteen spoons, each on its nail
function loeffel(K, M, x, z) {
    const o = [], br = 3.3, P = (a, y) => K.p(x + a, y, z), px = K.mass(z), r = zufall(19), s = P(-br / 2, 0), e = P(br / 2, 0); o.push(voll([[s[0] - 4, s[1]], [e[0] + 6, e[1]], [e[0] + 50, e[1] - 18], [s[0] + 40, s[1] - 18]], T, 0.2))
    for (const a of [-br / 2 + 0.12, br / 2 - 0.12]) o.push(latte(M, P(a, 0), P(a, 2.02), px * 0.12, "#9A7046"))
    const brett = [P(-br / 2 - 0.1, 1.26), P(br / 2 + 0.1, 1.24), P(br / 2 + 0.1, 1.9), P(-br / 2 - 0.1, 1.92)]; o.push(feld(M, brett, "#7A5A42", { w: 2.8 }), linie(linienzug([P(-br / 2 - 0.1, 1.58), P(br / 2 + 0.1, 1.57)]), 1.4))
    for (let i = 0; i < 19; i++) { const c = P(-br / 2 + 0.17 + i * (br - 0.34) / 18, 1.8), g = r.um(0.07), l = px * r.von(0.36, 0.44), D = (u, v) => [c[0] + u * Math.cos(g) - v * Math.sin(g), c[1] + v * Math.cos(g) + u * Math.sin(g)], f = i % 5 === 2 ? "#C99A62" : "#DCE0D8"; const la = reihe(10, k => D(Math.cos(k * 0.6283) * 3.7, l + Math.sin(k * 0.6283) * 5.4)); o.push(linie(linienzug([D(0, 0), D(0, l - 3)]), 4), voll(la, T), linie(eckig(la), 2.4), linie(linienzug([D(0, 0), D(0, l - 3)]), 1.8, f), voll(la, f), form(kreisPfad(c[0], c[1] - 1, 1.6), T)) }
    return o.join("")
}
// Large kettle on a tripod, next to it the bench with the bowls
function kochstelle(K, M, x, z) {
    const o = [], c = K.p(x, 0, z), px = K.mass(z), X = c[0], Y = c[1], oben = Y - px * 2.5; o.push(S.schatten(M, X, Y + 4, px * 0.95, px * 0.13, 0.3, 0.3))
    o.push(latte(M, [X + px * 0.3, Y - px * 0.22], [X, oben], px * 0.075, "#9A7046"), linie(linienzug([[X, oben + 8], [X, Y - px * 1.34]]), 3.2), feuer(M, X, Y - 2, px * 0.72, { saat: 5 }))
    const B = blatt2(M, X, Y - px * 1.42, px * 0.082, { w: 3.2, licht: [-0.8, -0.4] }); o.push(B.strich([[-8, -1.8], [-4.6, 1.6], [0, 2.6], [4.6, 1.6], [8, -1.8]], 3.6), B.teil([[-8.6, -2, 1], [8.6, -2, 1], [9.4, -6.4], [7.4, -11.4], [3, -13.4], [-3, -13.4], [-7.4, -11.4], [-9.4, -6.4]], "#6B7170", { tiefe: 3, glanz: 0.5 }), B.kreis(0, -2, 8.8, "#858C88", { ry: 1.7, tiefe: 0 }), B.kreis(0, -2.1, 7.4, "#C98A4A", { ry: 1.1, tiefe: 0, w: 2 }), B.striche([[[-9, -5.2], [-3, -6.2], [3, -6.2], [9, -5.2]]], 2), B.kreis(-9.2, -4.6, 1.1, "#858C88", { w: 2.4, tiefe: 0 }), B.kreis(9.2, -4.6, 1.1, "#858C88", { w: 2.4, tiefe: 0 }), B.strich([[2.4, -2.2], [7, 7.4], [8.4, 7]], 6), B.strich([[2.4, -2.2], [7, 7.4], [8.4, 7]], 2.8, "#C99A62"))
    o.push(latte(M, [X - px * 0.98, Y + px * 0.12], [X + 5, oben - 6], px * 0.085, "#B58A58"), latte(M, [X + px * 0.98, Y + px * 0.1], [X - 5, oben - 6], px * 0.085, "#A9774A"), linie(linienzug([[X - 9, oben + 5], [X + 9, oben + 1]]) + linienzug([[X - 9, oben + 10], [X + 9, oben + 7]]), 3.4, "#6E5238"))
    o.push(L.rauch(M, X + 4, Y - px * 1.68, px * 1.05, { saat: 9, wind: 0.34, dick: 15, farbe: "#F1EDDC", fern: 0.12, n: 8, w: 1.6 }))
    // Bench
    const bx = x - 2.15, bz = z - 0.5, q = (a, y, d, b, h, t, f) => L.quader(K, M, { x: bx + a, y, z: bz + d, b, h, t, farbe: f, fern: 0, w: 2.6 }); o.push(L.schattenwurf(K, M, { x: bx, z: bz, b: 1.5, t: 0.5, h: 0.5, o: 0.24 })); for (const a of [-0.6, 0.6]) o.push(q(a, 0, 0, 0.12, 0.5, 0.42, "#8E6A44")); o.push(q(0, 0.5, 0, 1.62, 0.09, 0.56, "#B58A58")); const pb = K.p(bx, 0.6, bz - 0.05)
    const schale = (u, v, f, s = 1) => { const D = blatt2(M, pb[0] + u, pb[1] + v, 4.6 * s, { w: 2.4 }); return D.teil([[-4.6, 4, 1], [-3.8, 1.6], [-1.8, 0], [1.8, 0], [3.8, 1.6], [4.6, 4, 1]], f, { tiefe: 1.2 }) + D.kreis(0, 4, 4.6, heller(f, 0.2), { ry: 1.1, tiefe: 0, w: 2 }) }; for (const [u, n, f] of [[-46, 4, "#C9B48A"], [2, 3, "#8FAAA6"]]) for (let i = 0; i < n; i++) o.push(schale(u + (i % 2 ? 1.6 : -0.6), -i * 10, f)); o.push(schale(48, 0, "#C9764E"))
    return o.join("")
}
// Stack of bricks on boards, mortar trough with trowel, spirit level
function baustelle(K, M, x, z) {
    const o = [], r = zufall(29), F1 = ["#B9643F", "#C67850", "#A5563A", "#D29468"], q = (a, y, d, b, h, t, f, m = {}) => L.quader(K, M, { x: x + a, y, z: z + d, b, h, t, farbe: f, fern: 0, w: 2.2, ...m })
    o.push(L.schattenwurf(K, M, { x, z: z + 0.3, b: 1.9, t: 1, h: 0.8, o: 0.26 })); for (const a of [-0.7, 0.7]) o.push(q(a, 0, 0.2, 0.2, 0.09, 1.1, "#9A7046"))
    for (const [j, n] of [[0, 4], [1, 4], [2, 4], [3, 3], [4, 2]]) for (const d of [0.5, 0]) for (let i = n - 1; i >= 0; i--) o.push(q(-0.72 + i * 0.48 + (j % 2) * 0.04 + r.um(0.02), 0.09 + j * 0.17, d, 0.45, 0.16, 0.46, r.aus(F1), { dreh: r.um(2.4), deckel: "#D8946C" })); for (const [a, d, g] of [[-1.35, -0.3, 24], [-1.1, -0.66, -34]]) o.push(q(a, 0, d, 0.45, 0.17, 0.22, r.aus(F1), { dreh: g, deckel: "#D8946C" }))
    // Trough
    const tx = x - 2.35, tz = z - 0.1, P = (a, y, d) => K.p(tx + a, y, tz + d), ob = [P(-0.62, 0.34, -0.34), P(0.62, 0.34, -0.34), P(0.62, 0.34, 0.34), P(-0.62, 0.34, 0.34)], un = [P(-0.48, 0, -0.24), P(0.48, 0, -0.24)]; o.push(voll([P(-0.4, 0, 0.3), P(0.5, 0, -0.24), P(1.1, 0, 0.2), P(0.9, 0, 0.6)], T, 0.26), feld(M, [un[0], un[1], ob[1], ob[0]], "#8A9A9A", { w: 2.8, rost: 0.4 }), feld(M, ob, "#A9B4B0", { w: 2.6, korn: false })); const mo = [P(-0.54, 0.3, -0.26), P(0.54, 0.3, -0.26), P(0.54, 0.3, 0.26), P(-0.54, 0.3, 0.26)], hu = glatt([mo[0], P(-0.2, 0.34, -0.2), P(0.2, 0.32, -0.26), mo[1], mo[2], P(0.26, 0.5, 0.16), P(-0.1, 0.56, 0.12), P(-0.4, 0.42, 0.2), mo[3]], true, 4); o.push(feld(M, hu, "#C9C2B0", { w: 2 }))
    const kp = P(0.12, 0.46, 0), B = blatt2(M, kp[0], kp[1], 4.4, { w: 2.4, dreh: 24 }); o.push(B.teil([[-7, 0.6, 1], [-1, 3, 1], [1, 0.4], [-1, -2.4, 1]], "#D3D8D2", { tiefe: 0.6 }), B.strich([[0.4, 0.4], [2.6, 2], [4, 2]], 3), B.glied([[4, 2], [8.6, 2.4]], [1.8, 1.6], "#B5603E", { w: 2.2 }))
    return o.join("")
}
// Chopping block with hatchet, split wood
function hackklotz(K, M, x, z) {
    const o = [], r = zufall(37), px = K.mass(z), scheit = (a, y, d, s) => { const p = K.p(x + a, y, z + d), l = px * 0.52, e = [p[0] + l * 0.86, p[1] - l * 0.16], q = px * 0.09 * s, ko = klecks(r, p[0], p[1], q * 1.1, q * 1.2, 0.14, 7, 1); return voll([[p[0], p[1] - q * 1.15], [e[0], e[1] - q], [e[0] + 3, e[1] + q * 0.8], [p[0], p[1] + q * 1.15]], M.ton("#8E6A4A", 0.3)) + linie(linienzug([[p[0] + q, p[1] - q * 0.2], [e[0], e[1] - q * 0.1]]), 1.2) + umriss([[p[0], p[1] - q * 1.15], [e[0], e[1] - q], [e[0] + 3, e[1] + q * 0.8], [p[0], p[1] + q * 1.15]], 2.4) + voll(ko, M.ton("#E0BC84", 0.6)) + linie(kreisPfad(p[0], p[1], q * 0.5), 1.1) + umriss(ko, 2.2) }
    const s = K.p(x + 1.4, 0, z); for (const [a, y, d, k] of [[1.06, 0.1, 0.2, 1.1], [1.3, 0.1, 0.14, 1], [1.56, 0.1, 0.1, 1.15], [1.18, 0.28, 0.2, 1], [1.44, 0.29, 0.14, 1.1], [1.3, 0.46, 0.16, 1]]) o.push(scheit(a, y, d, k))
    o.unshift(S.schatten(M, s[0] + 46, s[1] + 5, px * 0.62, px * 0.1, 0.28))
    const k0 = [x + 0.35, z - 0.1]; { const m = K.p(k0[0] + 0.5, 0, k0[1] + 0.12); o.unshift(S.schatten(M, m[0], m[1], px * 0.62, px * 0.11, 0.3)) } o.push(L.rohr(K, M, [k0[0], 0, k0[1]], [k0[0], 0.56, k0[1]], 0.36, 0.33, { farbe: "#8E6A4A", fern: 0, w: 3, deckel: "#E0BC84" })); const c = K.p(k0[0], 0.56, k0[1]); o.push(linie(kreisPfad(c[0], c[1], px * 0.2, px * 0.05) + kreisPfad(c[0], c[1], px * 0.1, px * 0.026), 1.3, T, 0.8))
    const B = blatt2(M, c[0] + 4, c[1] + 2, px * 0.055, { w: 2.6, dreh: 20 }); o.push(B.glied([[-0.4, 3.4], [-0.8, 9], [0, 15.4]], [1, 0.9, 1.2], "#C99A62"), B.teil([[-1.4, 4.6, 1], [1.2, 4.8, 1], [1.8, 3], [3, -0.4, 1], [-2.8, -0.6, 1], [-1.6, 2.4]], "#A9B4B4", { tiefe: 0.8, glanz: 0.6 }))
    return o.join("")
}

// ================================================================ Front garden
// Rust Grove: fourteen gnomes in two rows. Thirteen are weathered and look towards the road, the last one is freshly painted and looks at a piece of lawn that someone has lifted before.

// Garden gnome from the front. ding: what it holds. f: colours { hut, jacke, hose }. spitze: "ab" = hat broken off
function zwerg(K, M, x, z, { f, ding = "hand", saat = 1, gross = 1, dreh = 0, spitze = 0, riss = 0, bart = "#E6DFC8" }) {
    const p = K.p(x, 0, z), px = K.mass(z), s = px * 0.66 * gross / 104, w = klemme(s * 2, 1.7, 2.8), B = blatt2(M, p[0], p[1], s, { w, dreh, licht: [-0.75, -0.55], glanz: 0.2 }), r = zufall(saat), o = [], matt = c => misch(c, "#C6BA9C", 0.34), haut = "#D9B490", hut = matt(f.hut), jacke = matt(f.jacke), hose = matt(f.hose), holz = "#A9834F", eisen = "#93A09E"
    const arm = (k, el, ha, h = true) => B.glied([[k * 12.4, 50.6], el, ha], [9.6, 9, 7.2], jacke, { w }) + (h ? B.kreis(ha[0], ha[1], 4, haut, { w, tiefe: 1 }) : ""), stiel = (a, c, d = 2.6) => B.glied([a, c], [d, d], holz, { w: w * 0.85 })
    const hinten = [], vorn = []
    if (ding === "spaten") { hinten.push(stiel([24, 14], [23, 62]), B.eck([[19.6, 62], [26.4, 62], [26.4, 65], [19.6, 65]], holz, { w: w * 0.85 }), B.teil([[18.6, 16, 1], [29.4, 16, 1], [29, 6], [24, 1], [19, 6]], eisen, { tiefe: 2 })); vorn.push(arm(-1, [-19, 40], [-13, 32]), arm(1, [20.6, 46], [23.4, 44])) }
    else if (ding === "laterne") { const q = B.P(24, 8); vorn.push(S.laterne(M, q[0], q[1], s * 28, { an: false, farbe: "#8E8A78" }), arm(1, [19.6, 44], [24, 37.4]), arm(-1, [-19, 40], [-14, 31])) }
    else if (ding === "angel") { hinten.push(B.striche([[[37, 88], [37.6, 60], [37, 44]]], 1.5), B.teil([[37, 45], [40.4, 41], [39.4, 35], [41.6, 30, 1], [37, 32], [32.6, 30, 1], [34.8, 35], [33.8, 41]], "#8FA6A2", { tiefe: 1.4, w: w * 0.8 })); vorn.push(stiel([12, 30], [37, 89], 2), arm(-1, [-19, 40], [-12, 33]), arm(1, [20, 42], [17.4, 42])) }
    else if (ding === "karre") { vorn.push(arm(-1, [-19, 40], [-15, 30]), arm(1, [20, 40], [18, 30]), stiel([18, 28], [30, 15]), B.kreis(39, 6.4, 6, "#5E5A50", { tiefe: 0, w }), B.kreis(39, 6.4, 2.4, "#C9BC98", { tiefe: 0, w: w * 0.7 }), B.eck([[20, 21], [45, 20], [39, 8.4], [25, 9]], "#B5654A", { tiefe: 2.4 }), B.teil([[22, 21, 1], [27, 26], [34, 27.4], [41, 24], [43.6, 20.2, 1]], "#8A6E4C", { tiefe: 1.4, w: w * 0.8 })) }
    else if (ding === "pilz") { hinten.push(B.teil([[24, 0, 1], [25.4, 16, 1], [33, 16, 1], [34.6, 0, 1]], "#E6DFC8", { tiefe: 2 }), B.teil([[15, 15, 1], [17.6, 24], [29, 30], [40.6, 24], [43, 15, 1], [29, 12]], matt("#C2402A"), { tiefe: 3 }), B.kreis(23, 21.6, 2.2, "#F3ECD6", { w: w * 0.5, tiefe: 0, ry: 1.7 }), B.kreis(31.6, 24.4, 2.4, "#F3ECD6", { w: w * 0.5, tiefe: 0, ry: 1.7 }), B.kreis(36.6, 18.6, 1.8, "#F3ECD6", { w: w * 0.5, tiefe: 0, ry: 1.4 })); vorn.push(arm(-1, [-19, 40], [-13, 32]), arm(1, [20.4, 42], [25, 32.6])) }
    else if (ding === "harke") { hinten.push(stiel([-23.4, 3], [-22, 84]), B.eck([[-31, 83], [-13, 84.6], [-13, 87.4], [-31, 86]], eisen, { w: w * 0.8, tiefe: 0.8 }), B.striche(reihe(6, i => [[-30 + i * 3.3, 86], [-30 + i * 3.3, 92.4]]), w * 0.9)); vorn.push(arm(1, [19, 40], [13, 32]), arm(-1, [-20.4, 47], [-22.6, 45])) }
    else if (ding === "buch") { vorn.push(arm(-1, [-19.4, 40], [-13, 36]), arm(1, [19.4, 40], [13, 36]), B.teil([[-15, 33, 1], [-7, 31.4], [0, 33.4, 1], [7, 31.4], [15, 33, 1], [16, 46, 1], [8, 44.6], [0, 46.6, 1], [-8, 44.6], [-16, 46, 1]], "#EFE6CC", { tiefe: 1.4 }), B.striche([[[0, 33.4], [0, 46.6]], [[-12.4, 42], [-3, 42.4]], [[-12, 38.6], [-3, 39]], [[3, 42.4], [12.4, 42]], [[3, 39], [10, 38.6]]], w * 0.5)) }
    else if (ding === "akkordeon") { vorn.push(arm(-1, [-22, 42], [-16, 35]), arm(1, [22, 42], [16, 35]), B.eck([[-10, 29], [10, 29], [12, 45], [-12, 45]], "#D9C9A0", { tiefe: 1 }), B.striche(reihe(6, i => [[-8 + i * 3.2, 29], [-9.4 + i * 3.8, 45]]), w * 0.6), B.eck([[-16, 28], [-10, 28.6], [-12, 45.6], [-18.6, 45]], matt("#A9382A"), { tiefe: 1.4 }), B.eck([[10, 28.6], [16, 28], [18.6, 45], [12, 45.6]], matt("#A9382A"), { tiefe: 1.4 })) }
    else if (ding === "kanne") { vorn.push(B.strich([[20, 28], [25, 36], [31, 29]], w * 1.6), B.glied([[31, 14], [38, 20], [42.6, 28]], [4, 3, 2.6], "#8FA6A0", { w: w * 0.9 }), B.eck([[17.6, 8], [32, 8], [31, 26], [18.6, 26]], "#8FA6A0", { tiefe: 3, rost: 0.3 }), B.kreis(43.6, 29.6, 3.4, "#8FA6A0", { tiefe: 0.6, w: w * 0.8 }), arm(-1, [-19, 40], [-13, 32]), arm(1, [21, 44], [24.6, 35.6])) }
    else if (ding === "topf") { hinten.push(B.striche([[[20, 40], [19, 54], [14, 63]], [[20, 42], [23, 56], [21, 68]], [[20.6, 40], [27, 52], [32, 60]], [[22.6, 54], [28, 62]]], w * 0.8, "#6E5638")); vorn.push(arm(-1, [-19, 40], [-13, 32]), B.eck([[12.4, 40], [29, 40], [26.4, 25], [15, 25]], "#C0724C", { tiefe: 3 }), B.eck([[11.4, 38], [30, 38], [30, 42.4], [11.4, 42.4]], "#C98058", { tiefe: 1.4 }), arm(1, [21.6, 41], [20, 29])) }
    else if (ding === "hacke") { hinten.push(stiel([14, 34], [27, 82]), B.glied([[14, 82], [21, 86.6], [28.4, 86], [36, 81], [40, 74]], [1.4, 4, 5, 4, 1.4], eisen, { w: w * 0.9 })); vorn.push(arm(-1, [-19, 40], [-13, 32]), arm(1, [21.4, 42], [16, 38])) }
    else if (ding === "pfeife") vorn.push(arm(-1, [-20, 40], [-10, 36]), arm(1, [20, 40], [10, 36]))
    else vorn.push(arm(-1, [-19.6, 40], [-8, 37]), arm(1, [19.6, 40], [8, 37]))
    // Base, boots, trousers, jacket with belt
    o.push(B.kreis(0, 1.6, 20, "#A8A286", { ry: 4.6, tiefe: 1.4 }), ...hinten)
    for (const k of [-1, 1]) o.push(B.teil([[k * 1.6, 3, 1], [k * 2, 9.4], [k * 7, 12.4], [k * 12.8, 10.4], [k * 15, 5.4], [k * 14, 2.4, 1]], matt("#5E4632"), { tiefe: 1.6 }))
    o.push(B.teil([[-12.6, 10, 1], [-14.4, 20], [-13.4, 31, 1], [13.4, 31, 1], [14.4, 20], [12.6, 10, 1], [2, 10, 1], [0, 19, 1], [-2, 10, 1]], hose, { tiefe: 2.4 }))
    o.push(B.teil([[-14.4, 24.6, 1], [-17.6, 34], [-16.8, 44], [-11.8, 54], [-4, 58], [4, 58], [11.8, 54], [16.8, 44], [17.6, 34], [14.4, 24.6, 1], [6, 23.2], [0, 24.6, 1], [-6, 23.2]], jacke, { tiefe: 4.4 }), B.strich([[0, 24.6], [0.6, 40]], w * 0.7))
    o.push(B.teil([[-17.2, 30.4, 1], [0, 28], [17.2, 30.4, 1], [17.4, 35, 1], [0, 32.6], [-17.4, 35, 1]], "#6E5A44", { tiefe: 1, w: w * 0.9 }), B.eck([[-3.6, 27.2], [3.6, 27.2], [3.6, 33.8], [-3.6, 33.8]], "#C9A65A", { tiefe: 0.6, w: w * 0.8 }))
    // Head: hair, face, beard, moustache, nose, eyes. They all look at the same point
    o.push(B.teil([[-13.4, 70], [-14.4, 61], [-10, 55], [10, 55], [14.4, 61], [13.4, 70]], bart, { tiefe: 2 }), B.kreis(0, 64.4, 11.2, haut, { ry: 10, tiefe: 2.4 }))
    o.push(B.teil([[-11.4, 63.4, 1], [-13.4, 54], [-10.6, 44], [-5.4, 37], [0.8, 31.4, 1], [5.8, 37], [10.6, 44], [13.4, 54], [11.4, 63.4, 1], [6.4, 58.4], [0, 56.6], [-6.4, 58.4]], bart, { tiefe: 3.4 }), B.falten([[[-7.6, 55], [-4.4, 42], 0.1], [[-2.6, 53], [-1, 38], 0.06], [[3, 53], [2, 38], -0.06], [[8, 55], [5, 43], -0.1]], w * 0.7))
    for (const k of [-1, 1]) o.push(B.teil([[0, 60.6], [k * 4.4, 62], [k * 9.8, 58.6], [k * 11.6, 54.4], [k * 5.4, 55], [0, 57.4]], heller(bart, 0.3), { tiefe: 1, w: w * 0.85 }))
    o.push(B.kreis(0, 62.8, 3.7, "#CF8E74", { tiefe: 1.1, w: w * 0.9 })); for (const k of [-1, 1]) o.push(B.kreis(k * 5, 67.4, 2.3, "#F7F0DC", { tiefe: 0, w: w * 0.55, korn: false }), B.punkt(k * 5, 67, 1.15), B.strich([[k * 8, 70], [k * 5, 71.4], [k * 2, 70.2]], w * 1.2, "#F3ECD6"), B.strich([[k * 8.2, 70.8], [k * 5, 72.2], [k * 2, 71]], w * 0.5))
    if (ding === "pfeife") o.push(B.strich([[3, 57.4], [9, 52], [12, 50.4]], w * 1.5), B.teil([[10.4, 50, 1], [16.6, 50, 1], [16, 57, 1], [11, 57, 1]], "#7A5233", { tiefe: 1.4, w: w * 0.9 }))
    // Pointed cap
    const t = r.um(6) + (saat % 2 ? 5 : -5), oben = spitze ? [[-6.4, 89, 1], [-3.4, 92, 1], [-0.6, 89.6, 1], [2.6, 92.6, 1], [6.2, 88.6, 1]] : [[-6.6 + t * 0.2, 90], [t - 1, 103.4], [t + 1.6, 103], [6.4 + t * 0.3, 90]]
    o.push(B.teil([[-13.6, 70, 1], [-12.4, 78], ...oben, [12.6, 78], [13.6, 70, 1], [7, 72.6], [0, 73.4], [-7, 72.6]], hut, { tiefe: 4.4 })); if (spitze) o.push(B.teil([[-6.2, 88.8, 1], [-3.4, 91.4, 1], [-0.6, 89, 1], [2.6, 92, 1], [6, 88.4, 1], [2, 86.6], [-3, 86.8]], "#5E564A", { tiefe: 0, w: w * 0.7 }))
    o.push(B.teil([[-14.6, 69, 1], [-7, 71.6], [0, 72.4], [7, 71.6], [14.6, 69, 1], [14.6, 73.4, 1], [7, 76.4], [0, 77.4], [-7, 76.4], [-14.6, 73.4, 1]], heller(hut, 0.12), { tiefe: 1.4 }), B.falten(spitze ? [[[-7, 78], [-4, 86], 0.1]] : [[[-7, 79], [-2 + t * 0.4, 93], 0.1], [[5, 79], [2 + t * 0.5, 91], -0.1]], w * 0.7))
    o.push(...vorn)
    // Weathering: flaked paint, cracks, moss on the base
    for (let i = 0; i < 6; i++) { const q = r.aus([[-9, 84], [6, 80], [-12, 46], [13, 42], [-7, 24], [8, 20], [2, 26], [-10, 34], [4, 88]]), k = klecks(r, ...B.P(q[0] + r.um(2), q[1] + r.um(3)), s * r.von(1.6, 3.4), s * r.von(1.2, 2.6), 0.4, 6, 1); if (spitze && q[1] > 85) continue; o.push(voll(k, "#D8CFB6"), linie(eckig(k), w * 0.35, T, 0.7)) }
    if (riss) o.push(B.strich([[-6 * riss, 53], [-9 * riss, 47], [-5 * riss, 43], [-8.6 * riss, 36]], w * 0.8), B.strich([[-9 * riss, 47], [-13 * riss, 45]], w * 0.6)); for (let i = 0; i < 5; i++) { const q = B.P(r.um(17), r.von(-0.6, 3)); o.push(form(kreisPfad(q[0], q[1], s * r.von(1.4, 2.8), s * r.von(0.9, 1.6)), i % 2 ? "#7F8A4E" : "#96A05A")) }
    return o.join("")
}
// The fourteenth, from the side, head bowed, hands behind its back. The paint shines and has dripped
function zwerg14(K, M0, x, z) {
    const M = { ...M0, ton: (c, h) => h > 0.12 ? c : misch(c, "#2C2C4E", 0.34) }
    const p = K.p(x, 0, z), s = K.mass(z) * 0.79 / 104, v = { hell: 0.3, w: 3, licht: [-0.75, -0.55], glanz: 0.5 }, B = blatt2(M, p[0], p[1], s, v), o = [], rot = "#D42A1A", blau = "#2F78B4", weiss = "#FFFDF2", bart = "#FFFBEE", haut = "#EDB48C", gl = (l, w = 3.4) => B.striche(l, w, weiss)
    o.push(B.kreis(0, 1.6, 20, "#8DAA48", { ry: 4.8, tiefe: 1.4 }), B.teil([[0, 3, 1], [0, 11, 1], [6, 12], [10, 8.4], [17, 7], [19, 3.6], [18, 2, 1]], "#4A3426", { tiefe: 1.2 }), B.teil([[-10, 9, 1], [-12, 20], [-11, 31, 1], [10, 31, 1], [11, 20], [8, 9, 1]], "#4E8A4A", { tiefe: 3 }), B.teil([[-8, 2.4, 1], [-8.4, 11, 1], [0, 12], [3.4, 8.6], [10.6, 7], [13, 3.4], [12, 1.4, 1]], "#6B4630", { tiefe: 1.4 }), gl([[[-5.6, 9.4], [-0.6, 9.6]]], 2.4))
    o.push(B.teil([[-11.4, 24.6, 1], [-14.2, 35], [-12.6, 47], [-6.6, 56.4], [1.4, 59], [8, 55], [14, 46], [16.4, 36], [13.4, 25.4, 1], [0, 23]], blau, { tiefe: 4.4 }), B.teil([[-14, 30.6, 1], [0, 28], [16, 31, 1], [16.4, 36, 1], [0, 33], [-14.4, 35.4, 1]], "#4A3426", { tiefe: 1 }), B.eck([[8.4, 28.4], [14.4, 29.4], [14.8, 36.2], [8.8, 35]], "#F0BE3C", { tiefe: 0.6, w: 2.4 }))
    o.push(B.kreis(-14.6, 32, 4.4, haut, { tiefe: 1.2 }), B.glied([[-1.6, 51.6], [-9.4, 44], [-13.4, 35.4]], [11, 10, 8], blau, { w: 3 }), gl([[[-5.4, 52.6], [-10.4, 47.4]]], 3.6))
    // Head turned at the neck: it looks down at the spot
    const n = B.P(2, 55.6), C = blatt2(M, n[0], n[1], s, { ...v, dreh: 24 }), hg = (l, w = 3.4) => C.striche(l, w, weiss)
    o.push(C.teil([[-7, 2], [-8.4, 10], [-6, 17], [2, 19.4], [9, 17], [11, 12.8], [10.8, 9.6], [9, 5], [4, 1]], haut, { tiefe: 1.8 }), C.teil([[-9.4, 17], [-11.6, 9], [-9.4, 1.6], [-4.4, 1.4], [-3.4, 8], [-1.4, 14]], bart, { tiefe: 2 }), C.kreis(-2, 9.6, 2.7, haut, { w: 2.4, tiefe: 0.8 }))
    o.push(C.teil([[-2.4, 6.4, 1], [-2.6, 0], [-0.4, -8], [4, -16], [11, -22.6, 1], [14.6, -13], [16, -3], [14.6, 5], [10, 7.4], [4, 6.4]], bart, { tiefe: 3 }), C.falten([[[1.6, 3], [3.6, -11], 0.08], [[6, 2], [8, -15], 0.06], [[10.6, 1], [11.6, -14], -0.06]], 2), C.teil([[8.6, 7.6], [14.4, 7.4], [18, 3], [13, 1.6], [7.4, 4]], "#FFFFFF", { tiefe: 1, w: 2.6 }))
    o.push(C.kreis(13.4, 8.6, 3.9, "#E08A66", { tiefe: 1, w: 2.8 }), C.punkt(12.2, 10, 0.9, weiss), C.kreis(6.6, 10.6, 3.1, "#FFFFFF", { tiefe: 0, w: 2, korn: false }), C.punkt(8, 9.4, 1.7))
    o.push(C.teil([[-10.8, 15.4, 1], [-10.8, 24], [-7, 36], [-3, 51], [-0.4, 51.4], [5, 37], [10.4, 26], [12.8, 16.6, 1], [2, 19.4]], rot, { tiefe: 4.4 }), C.teil([[-11.8, 14.6, 1], [1, 17.6], [13.8, 15.4, 1], [13.8, 20.4, 1], [1, 23.4], [-11.8, 19.6, 1]], "#EE4A34", { tiefe: 1.2 }), C.strich([[2.4, 14.4], [6.6, 15.4], [10.6, 13.4]], 5), C.strich([[2.6, 14.4], [6.6, 15.4], [10.4, 13.5]], 2.6, "#FFFFFF"), C.falten([[[4.4, 25], [1, 40], -0.08]], 2.2), hg([[[-6.4, 27], [-5.2, 32], [-3.8, 36.6]]], 3), hg([[[-3.2, 40], [-2.6, 42]]], 2.6), hg([[[-8.6, 18], [-5.4, 19]]], 2.6), gl([[[9.4, 49.4], [12, 45], [13.2, 41]]], 3))
    // Drops of paint on the base and in the grass
    for (const [a, c, q] of [[-13, 0.6, 1.5], [-10.6, -1.6, 1.1], [23, 1, 1.4], [27, -2.6, 1], [15, -4.4, 1.2]]) o.push(B.kreis(a, c, q, rot, { ry: q * 0.6, tiefe: 0, w: 1.2, korn: false, glanz: 0 }))
    return o.join("")
}
// Picket fence along a → b (world points [x, z]), back first. White paint that is peeling
function lattenzaun(K, M, a, c, { h = 0.95, schritt = 0.158, breit = 0.105, saat = 1, fehlt = 0.07, schief = 0.05, farbe = "#EDE5CE" } = {}) {
    const r = zufall(saat), l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(l / schritt), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, o = [], an = i => auf2(a, c, i / n), P = (q, u, y) => K.p(q[0] + dx * u, y, q[1] + dz * u)
    for (const y of [0.26, 0.7]) for (let i = 0; i < n; i += 11) { const q = an(i), e = an(Math.min(n, i + 11)); if (r() < 0.1) continue; const fall = r() < 0.12 ? 0.2 : 0, m = K.mass((q[1] + e[1]) / 2), k = [P(q, 0, y * h), P(e, 0, (y - fall) * h), P(e, 0, (y - fall) * h + 0.075), P(q, 0, y * h + 0.075)]; o.push([Math.max(q[1], e[1]) + 0.02, voll(k, M.ton("#B9AC8E", 0.1)) + umriss(k, klemme(m * 0.013, 0.9, 2.6))]) }
    for (let i = 0; i <= n; i++) {
        const q = an(i), px = K.mass(q[1]), w = klemme(px * 0.013, 0.9, 3); if (r() < fehlt) continue; const s = r() < 0.12 ? r.um(schief * 4) : r.um(schief * 0.4), hh = h * r.von(0.95, 1.03), b = breit / 2, stumpf = r() < 0.07 ? r.von(0.45, 0.8) : 1
        const p = stumpf < 1 ? [P(q, -b, 0), P(q, -b + s * stumpf, hh * stumpf), P(q, -b * 0.2 + s * stumpf, hh * (stumpf - 0.06)), P(q, b * 0.3 + s * stumpf, hh * (stumpf + 0.05)), P(q, b + s * stumpf, hh * (stumpf - 0.03)), P(q, b, 0)] : [P(q, -b, 0), P(q, -b + s, hh - 0.07), P(q, s, hh + 0.03), P(q, b + s, hh - 0.07), P(q, b, 0)]
        let d = voll(p, M.ton(farbe, r() < 0.78 ? 0.6 : 0.3)) + (px > 60 ? voll([p[p.length - 1], p[p.length - 2], auf2(p[p.length - 2], p[1], 0.24), auf2(p[p.length - 1], p[0], 0.24)], M.ton(farbe, 0)) : "")
        if (px > 60) { const v0 = 0.02, v1 = r.von(0.08, 0.3) * hh, f = [P(q, -b, v0), P(q, -b, v1), P(q, -b * 0.4, v1 * r.von(0.6, 0.9)), P(q, b * 0.1, v1 * r.von(0.9, 1.3)), P(q, b * 0.5, v1 * 0.7), P(q, b, v1 * r.von(0.5, 1)), P(q, b, v0)]; d += voll(f, "#B79E74"); if (r() < 0.6 && stumpf === 1) { const g = hh * r.von(0.4, 0.75), k = klecks(r, ...P(q, s * 0.5 + r.um(b * 0.3), g), px * b * 0.5, px * r.von(0.03, 0.09), 0.35, 7, 1); d += voll(k, "#B79E74") } for (const y of [0.3, 0.74]) if (y < stumpf) { const g = P(q, s * y, y * h); d += form(kreisPfad(g[0], g[1], klemme(px * 0.008, 0.8, 2.2)), T) } }
        o.push([q[1], d + umriss(p, w, T, { betont: 1.4 })])
    }
    return o.sort((u, v) => v[0] - u[0]).map(q => q[1]).join("")
}
// Terraced house: three identical sections under one roof. Axis a from right (0) to left (−), q into the house
const RH = { x: 4.4, z: 12.2, dreh: -6, br: 6.2, n: 3, h: 2.9, t: 4.2, first: 2.3 }
function reihenhaus(K, M) {
    const { br, n, h, t: tt, first } = RH, A = achsen(RH.x, RH.z, RH.dreh), o = [], r = zufall(71), f = 0.03, t = M.tinte(f), P = (a, y, q = 0) => { const e = A(a, q); return K.p(e[0], y, e[1]) }, kasten = (a, y, q, b, hh, tief, farbe, m = {}) => { const e = A(a, q); return L.quader(K, M, { x: e[0], z: e[1], y, b, h: hh, t: tief, dreh: RH.dreh, farbe, fern: f, w: 2.2, ...m }) }, F1 = i => { const a = A(-(i + 1) * br, 0), c = A(-i * br, 0); return L.ebene(K, [a[0], 0, a[1]], [c[0] - a[0], 0, c[1] - a[1]]) }
    // Empty window opening: reveal, dark room with a light back wall, shards in the frame, scraps of curtain
    const loch = (E, u, v, b, hh, { vorhang = 0, bild = 0, laden = 0, brett = 0, sprosse = 1 } = {}) => {
        const g = E.eck(u, v, b, hh), q = [feld(M, E.eck(u - 0.1, v - 0.1, b + 0.2, hh + 0.2, -0.04), "#EFE8D2", { hell: 0.6, w: 1.8, korn: false }), voll(g, M.ton("#46555E", 0.2))], in2 = [voll(E.eck(u + b * 0.12, v - 0.2, b * 1.1, hh * 0.86, 1.6), M.ton("#6F8086", 0.3))]
        if (bild) in2.push(voll([E(u + b * 0.5, v + hh * 0.3, 1.5), E(u + b * 0.72, v + hh * 0.36, 1.5), E(u + b * 0.68, v + hh * 0.74, 1.5), E(u + b * 0.46, v + hh * 0.68, 1.5)], M.ton("#B9A27A", 0.4)), linie(eckig([E(u + b * 0.5, v + hh * 0.3, 1.5), E(u + b * 0.72, v + hh * 0.36, 1.5), E(u + b * 0.68, v + hh * 0.74, 1.5), E(u + b * 0.46, v + hh * 0.68, 1.5)]), 1.4))
        const zack = (l) => l.map(s => E(...s)), sch = [zack([[u, v], [u + b * 0.2, v], [u + b * 0.09, v + hh * 0.16], [u, v + hh * 0.42]]), zack([[u + b, v + hh], [u + b * 0.8, v + hh], [u + b * 0.92, v + hh * 0.72], [u + b, v + hh * 0.5]]), zack([[u + b * 0.42, v], [u + b * 0.62, v], [u + b * 0.55, v + hh * 0.2]])]; in2.push(voll(sch, "#C9DAD6"), linie(sch.map(s => eckig(s)).join(""), 1.2, t)); q.push(beschnitten(g, in2))
        if (sprosse) q.push(linie(linienzug([E(u + b / 2, v), E(u + b / 2, v + hh)]), 4.6, t), linie(linienzug([E(u + b / 2, v), E(u + b / 2, v + hh)]), 2.2, "#EFE8D2"))
        if (vorhang) { const k = vorhang > 0 ? 0 : 1, U = s => k ? u + b - s : u + s, vf = [E(U(0), v + hh), E(U(b * 0.34), v + hh), E(U(b * 0.3), v + hh * 0.5), E(U(b * 0.2), v + hh * 0.34), E(U(b * 0.22), v + hh * 0.1), E(U(b * 0.1), v + hh * 0.24), E(U(0.02), v + hh * 0.06)]; q.push(voll(vf, M.ton("#D9A48A", 0.5)), linie(linienzug([E(U(b * 0.1), v + hh), E(U(b * 0.09), v + hh * 0.3)]) + linienzug([E(U(b * 0.22), v + hh), E(U(b * 0.2), v + hh * 0.42)]), 1.2, t, 0.8), umriss(vf, 1.8, t)) }
        if (laden) { const lh = hh * laden, p = [E(u - 0.02, v + hh, -0.05), E(u + b + 0.02, v + hh, -0.05), E(u + b + 0.02, v + hh - lh * 0.7, -0.05), E(u - 0.02, v + hh - lh * 1.2, -0.05)]; q.push(voll(p, M.ton("#A9A38C", 0.4)), linie(reihe(7, i => linienzug([auf2(p[0], p[3], (i + 1) / 8), auf2(p[1], p[2], (i + 1) / 8)])).join(""), 1.1, t, 0.8), umriss(p, 1.8, t)) }
        if (brett) for (const [a, c] of [[0.2, 0.34], [0.62, 0.52]]) q.push(feld(M, [E(u - 0.16, v + hh * a, -0.06), E(u + b + 0.16, v + hh * c, -0.06), E(u + b + 0.16, v + hh * c + 0.2, -0.06), E(u - 0.16, v + hh * a + 0.2, -0.06)], "#A9825A", { w: 1.8, korn: false }))
        q.push(linie(eckig(g), 2.4, t), feld(M, E.eck(u - 0.16, v - 0.17, b + 0.32, 0.1, -0.12), "#D6CCB0", { hell: 0.6, w: 1.6, korn: false })); return q.join("")
    }
    const putz = ["#DCD9BE", "#AFC0B6", "#D3AE90"], tueren = ["#B5503A", "#5E7F78", "#7A6A4E"]
    for (let i = n - 1; i >= 0; i--) {
        const E = F1(i), wand = [[0, 0], [br, 0], [br, h], [0, h]], p = E.weg(wand); o.push(voll(p, M.ton(putz[i], 0.6, f)), textur(p))
        // Plaster gone, bricks underneath
        for (const [cu, cv, ru, rv] of i === 0 ? [[5.75, 0.9, 0.5, 0.42], [2.25, 2.62, 0.55, 0.24]] : [[r.von(0.4, 1), r.von(0.5, 1.2), 0.5, 0.4], [5.6, 2.3, 0.6, 0.4]]) { const m = E.weg(klecks(r, cu, cv, ru, rv, 0.32, 10, 1).map(q => [klemme(q[0], 0, br), klemme(q[1], 0, h)])); let fu = ""; for (let v = cv - rv * 1.4, j = 0; v < cv + rv * 1.4; v += 0.13, j++) { fu += linienzug([E(cu - 1, v), E(cu + 1, v)]); for (let u = cu - 1 + (j % 2) * 0.14; u < cu + 1; u += 0.28) fu += linienzug([E(u, v), E(u, v + 0.13)]) } o.push(voll(m, M.ton("#B9704E", 0.5, f)), beschnitten(m, linie(fu, 0.9, t, 0.75)), linie(eckig(m), 1.5, t)) }
        const so = E.eck(0, 0, br, 0.34); o.push(voll(so, M.ton("#9C9682", 0.3, f)), linie(linienzug([E(0, 0.34), E(br, 0.34)]), 1.4, t))
        o.push(voll(E.eck(0, h - 0.5, br, 0.5), T, 0.13), strichlage(E.eck(0, h - 0.62, br, 0.6), { winkel: 62, abstand: 4.6, w: 1.2, farbe: t, o: 0.55, saat: i + 2 }))
        // Ground floor windows
        if (i === 0) o.push(loch(E, 2.75, 1.05, 2.3, 1.3, { vorhang: -1, bild: 1 })); else o.push(loch(E, 2.75, 1.05, 2.3, 1.3, i === 1 ? { laden: 0.55 } : { brett: 1 }))
        // Front door. At the middle garden it stands open
        const u = 0.75, v0 = 0.3, tb = 1.02, th = 2.12, g = E.eck(u, v0, tb, th); o.push(feld(M, E.eck(u - 0.13, v0, tb + 0.26, th + 0.14, -0.04), "#EFE8D2", { hell: 0.6, w: 2, korn: false }))
        if (i) o.push(voll(g, M.ton(tueren[i], 0.5, f)), linie(eckig(E.eck(u + 0.16, v0 + 0.2, tb - 0.32, 0.66)) + eckig(E.eck(u + 0.16, v0 + 1.05, tb - 0.32, 0.8)), 1.4, t), linie(eckig(g), 2.2, t), form(kreisPfad(...E(u + tb - 0.12, v0 + 0.96), 2.6), t))
        else {
            const R = (a, b, c) => E(u + a, v0 + b, c), flur2 = [voll([R(0, 0, 0), R(tb, 0, 0), R(tb, 0, 4), R(0, 0, 4)], M.ton("#A58C68", 0.4)), voll([R(tb, 0, 0), R(tb, 0, 4), R(tb, th, 4), R(tb, th, 0)], M.ton("#7F9088", 0.2)), voll([R(0, 0, 4), R(tb, 0, 4), R(tb, th, 4), R(0, th, 4)], M.ton("#6B7B80", 0.2)), voll([R(0.24, 0, 3.95), R(tb - 0.2, 0, 3.95), R(tb - 0.2, 1.95, 3.95), R(0.24, 1.95, 3.95)], "#FBE7A8"), linie(linienzug([R(tb, 0, 0), R(tb, 0, 4), R(0, 0, 4)]) + linienzug([R(tb, 0, 4), R(tb, th, 4)]), 1.4, t)]
            o.push(voll(g, M.ton("#46555E", 0.1)), beschnitten(g, flur2)); const bl = [R(0.02, 0, 0.04), R(0.3, 0, 0.92), R(0.3, th, 0.92), R(0.02, th, 0.04)]; o.push(beschnitten(g, [voll(bl, M.ton(tueren[0], 0.5)), linie(eckig(bl), 2.2, t), linie(eckig([auf2(auf2(bl[0], bl[1], 0.24), auf2(bl[3], bl[2], 0.24), 0.5), auf2(auf2(bl[0], bl[1], 0.8), auf2(bl[3], bl[2], 0.8), 0.5), auf2(auf2(bl[0], bl[1], 0.8), auf2(bl[3], bl[2], 0.8), 0.9), auf2(auf2(bl[0], bl[1], 0.24), auf2(bl[3], bl[2], 0.24), 0.9)]), 1.3, t), form(kreisPfad(...auf2(auf2(bl[0], bl[1], 0.86), auf2(bl[3], bl[2], 0.86), 0.44), 2.4), "#E9C25E")])); o.push(linie(eckig(g), 2.8, t))
        }
        const e0 = -(i + 1) * br + u + tb / 2; o.push(kasten(e0, 0.15, -0.28, 1.5, 0.15, 0.56, "#B9B29C"), kasten(e0, 0, -0.46, 1.8, 0.15, 0.92, "#B9B29C"))
        o.push(linie(linienzug([E(0, 0), E(br, 0)]), 3, t), linie(linienzug([E(0, 0), E(0, h)]) + linienzug([E(br, 0), E(br, h)]), 2, t))
    }
    // Chimneys behind the ridge
    for (const [a, f2] of [[-br * 1.02, "#A9765A"], [-br * 2.02, "#A9765A"]]) o.push(kasten(a, h + first - 0.8, tt + 0.3, 0.9, 1.7, 0.7, f2, { auf: (E, k, [l, hh]) => { let d = ""; for (let v = 0.16; v < hh; v += 0.16) d += linienzug([E(0, v), E(l, v)]); return linie(d, 0.9, t, 0.7) } }), kasten(a, h + first + 0.9, tt + 0.3, 1.06, 0.13, 0.86, "#B9B29C"))
    { const a = P(-br * 0.8, h + first - 0.2, tt), y = K.mass(16) * 1.02; o.push(linie(linienzug([a, [a[0] + 5, a[1] - y]]) + linienzug([[a[0] - 24, a[1] - y * 0.86], [a[0] + 32, a[1] - y * 0.99]]) + reihe(6, i => linienzug([[a[0] - 20 + i * 9.4, a[1] - y * (0.87 + i * 0.021) - 7], [a[0] - 19 + i * 9.4, a[1] - y * (0.87 + i * 0.021) + 7]])).join(""), 2, t)) }
    // Roof
    const hang = Math.hypot(tt, first), qx = A(0, 1)[0] - A(0, 0)[0], qz = A(0, 1)[1] - A(0, 0)[1], a0 = A(-n * br, -0.42), D = L.ebene(K, [a0[0], h - 0.42 * first / tt, a0[1]], [A(1, 0)[0] - A(0, 0)[0], 0, A(1, 0)[1] - A(0, 0)[1]], [qx * tt / hang, first / hang, qz * tt / hang]), dl = n * br + 0.28, dh = hang * (1 + 0.42 / tt), dach = D.weg([[0, 0], [dl, 0], [dl, dh], [dl * 0.86, dh - 0.05], [dl * 0.7, dh + 0.02], [dl * 0.4, dh - 0.04], [0, dh]]), rot = "#B4643F"
    o.push(voll(dach, M.ton(rot, 0.6, f)), textur(dach)); { const hl = [], du = []; let z1 = "", z2 = ""; for (let v = 0.36, j = 0; v < dh; v += 0.36, j++) { z1 += linienzug([D(0, v), D(dl, v)]); for (let u = (j % 2) * 0.16; u < dl; u += 0.32) { if (r() < 0.8) z2 += linienzug([D(u, v), D(u, v - 0.34)]); const k = r(); if (k < 0.07) hl.push(D.eck(u, v - 0.36, 0.32 * Math.ceil(r() * 3), 0.36)); else if (k > 0.93) du.push(D.eck(u, v - 0.36, 0.32 * Math.ceil(r() * 3), 0.36)) } } o.push(beschnitten(dach, [voll(hl, M.ton("#CC8254", 0.6, f)), voll(du, M.ton("#97503A", 0.3, f)), linie(z1, 1.1, t, 0.75), linie(z2, 0.9, t, 0.55)])) }
    for (const [cu, cv, ru, rv] of [[dl - 1.35, 3.2, 0.85, 0.75], [dl - 11.4, 2.5, 0.8, 0.8]]) { const uv = klecks(r, cu, cv, ru, rv, 0.3, 11, 1), m = D.weg(uv), la = []; for (let u = cu - 1.6; u < cu + 1.6; u += 0.42) la.push(D.eck(u, cv - 1.4, 0.11, 2.8)); o.push(voll(m, "#46525A"), beschnitten(m, [voll(la, M.ton("#B98F5E", 0.5)), linie(la.map(q => eckig(q)).join(""), 1.1, t)]), umriss(m, 2.2, t)) }
    o.push(umriss(dach, 2.8, t)); for (let i = 1; i < n; i++) { const u = dl - 0.28 - i * br, q = [D(u - 0.13, -0.02, -0.12), D(u + 0.13, -0.02, -0.12), D(u + 0.13, dh + 0.04, -0.12), D(u - 0.13, dh + 0.04, -0.12)]; o.push(feld(M, q, "#C9C0A6", { w: 2, hell: 0.5, korn: false })) }
    o.push(feld(M, D.weg([[0, dh - 0.09], [dl, dh - 0.09], [dl, dh + 0.1], [0, dh + 0.1]]), "#9A5238", { w: 1.8, hell: 0.4, korn: false }))
    // Gutter and downpipes
    o.push(feld(M, D.weg([[0, 0.02], [dl, 0.02], [dl, -0.17], [0, -0.17]]), "#9FACA8", { w: 2, hell: 0.5, korn: false })); for (let i = 0; i < n; i++) o.push(latte(M, P(-i * br - 0.16, 0.1, -0.1), P(-i * br - 0.16, h - 0.36, -0.12), 6.4, "#9FACA8", { w: 1.8 }))
    // Dormers with their own gables
    for (let i = n - 1; i >= 0; i--) {
        const b = 2.1, gh = 1.12, q0 = 0.95, y0 = h + q0 * first / tt - 0.02, a1 = -(i + 0.5) * br - b / 2 + 0.2, a = A(a1, q0), c = A(a1 + b, q0), E = L.ebene(K, [a[0], y0, a[1]], [c[0] - a[0], 0, c[1] - a[1]]), hin = (y0 + gh - h) * tt / first
        for (const k of [0, b]) o.push(feld(M, [P(a1 + k, y0, q0), P(a1 + k, y0 + gh, q0), P(a1 + k, y0 + gh, hin)], "#8F9A94", { w: 1.8, hell: k ? 0 : 0.5, korn: false }))
        const p = E.weg([[0, 0], [b, 0], [b, gh], [b / 2, gh + 0.62], [0, gh]]); o.push(voll(p, M.ton(putz[i], 0.6, f)), textur(p), umriss(p, 2, t), loch(E, 0.42, 0.24, b - 0.84, 0.92, i === 0 ? { vorhang: 1 } : i === 1 ? {} : { laden: 0.7 }))
        for (const [u0, v0, u1, v1] of [[-0.24, gh - 0.14, b / 2, gh + 0.72], [b + 0.24, gh - 0.14, b / 2, gh + 0.72]]) o.push(latte(M, E(u0, v0, -0.16), E(u1, v1, -0.16), 9, "#E3DAC0", { w: 2 }))
    }
    // Lamp beside the door, flower box with stalks
    { const E = F1(0), l = E(2.16, 1.86, -0.12); o.push(feld(M, [[l[0] - 4, l[1] - 20], [l[0] + 4, l[1] - 20], [l[0] + 4, l[1] - 10], [l[0] - 4, l[1] - 10]], "#7A8684", { w: 1.8, korn: false }), form(kreisPfad(l[0], l[1] - 2, 8.6), T), form(kreisPfad(l[0], l[1] - 2, 6.6), "#EFE6CC")); const k = E.eck(2.7, 0.66, 2.4, 0.26, -0.26); let d = ""; for (let i = 0; i < 17; i++) { const q = E(2.8 + i * 0.135, 0.92, -0.2), g = r.um(9); d += linienzug([q, [q[0] + g * 0.5, q[1] - r.von(7, 16)], [q[0] + g * 1.6, q[1] - r.von(9, 15)]]) } o.push(linie(d, 1.5, "#7A6238"), feld(M, k, "#A8694A", { w: 2 })) }
    return o.join("")
}
// Letterbox on its post, flap open, sixty years of post
function briefkasten(K, M, x, z) {
    const o = [], q = (a, y, c, b, h, t, farbe, m = {}) => { const e = achsen(x, z, 16)(a, c); return L.quader(K, M, { x: e[0], z: e[1], y, b, h, t, dreh: 16, farbe, fern: 0, w: 3, ...m }) }, gelb = "#DDA73A"
    o.push(voll([K.p(x - 0.06, 0, z), K.p(x + 0.06, 0, z - 0.04), K.p(x + 0.95, 0, z + 0.62), K.p(x + 0.8, 0, z + 0.72)], T, 0.28), q(0, 0, 0.02, 0.1, 1.0, 0.1, "#9A7650"), q(0, 1.0, 0, 0.42, 0.31, 0.26, gelb, { rost: 0.3, auf: (E, i, [l, h]) => { if (i) return ""; const s = E.eck(0.05, 0.17, l - 0.1, 0.075), b = [voll(s, "#3E3A34")]; for (const [u, v, n, w2, f] of [[0.09, 0.13, 0.17, 0.12, "#F6EFDB"], [0.2, 0.14, 0.15, 0.13, "#E9DAB4"], [0.3, 0.12, 0.08, 0.13, "#F6EFDB"]]) { const p = [E(u, v), E(u + n, v + 0.015), E(u + n - 0.01, v + w2), E(u - 0.012, v + w2 - 0.012)]; b.push(voll(p, f), linie(linienzug([auf2(p[0], p[3], 0.7), auf2(p[1], p[2], 0.6)]), 1.2, T, 0.7), umriss(p, 1.9)) } b.push(voll(E.eck(0.04, 0.245, l - 0.08, 0.03, -0.05), M.ton(gelb, 0.6)), linie(eckig(E.eck(0.04, 0.245, l - 0.08, 0.03, -0.05)), 2), linie(eckig(E.eck(0.12, 0.03, l - 0.24, 0.07)), 1.8)); return b.join("") } }), q(0, 1.31, 0, 0.48, 0.035, 0.32, "#C4882E", { w: 2.6 }))
    // Letters on the ground
    for (const [a, c, g, f] of [[0.24, -0.02, 20, "#F6EFDB"], [0.36, 0.1, -36, "#E9DAB4"], [-0.18, 0.06, 64, "#F6EFDB"]]) { const e = achsen(x + a, z + c, g), p = [[-0.11, -0.07], [0.11, -0.07], [0.11, 0.07], [-0.11, 0.07]].map(v => { const w = e(...v); return K.p(w[0], 0.012, w[1]) }); o.push(voll(p.map(v => [v[0] + 2, v[1] + 3]), T, 0.35), voll(p, f), linie(linienzug([p[3], auf2(auf2(p[0], p[1], 0.5), auf2(p[3], p[2], 0.5), 0.45), p[2]]), 1.2, T, 0.8), umriss(p, 2)) }
    return o.join("")
}
// Child's bicycle on its side, training wheel on top, pennant in the grass. neig: angle of the frame plane to the ground
function kinderrad(K, M, x, z, dreh = 8, neig = 22, k = 0.94) {
    const g = dreh * Math.PI / 180, ebene = (ox, oy, oz, d, e) => { const c = Math.cos(d), s = Math.sin(d), cn = Math.cos(e * Math.PI / 180), sn = Math.sin(e * Math.PI / 180); return (a, b, t = 0) => { a *= k; b *= k; t *= k; return K.p(ox + c * a - s * cn * b + s * sn * t, oy + sn * b + cn * t, oz + s * a + c * cn * b - c * sn * t) } }, E = ebene(x, 0.02, z, g, neig), o = [], bl = "#3F93B0", R = 0.215
    const rohr = (pts, w, f) => linie(linienzug(pts), w + 3.4, T) + linie(linienzug(pts), w, f), rad = (E2, a, b, R2, n = 9) => { const ring = q => reihe(26, i => E2(a + Math.cos(i / 13 * Math.PI) * R2 * q, b + Math.sin(i / 13 * Math.PI) * R2 * q)), nabe = E2(a, b); return linie(eckig(ring(1)), 6.4, T) + linie(eckig(ring(0.8)), 2.2, "#D8DDD6") + linie(reihe(n, i => linienzug([nabe, E2(a + Math.cos(i / n * 6.283) * R2 * 0.8, b + Math.sin(i / n * 6.283) * R2 * 0.8)])).join(""), 1.1, "#5E6A6E") + form(kreisPfad(nabe[0], nabe[1], 3), T) }
    // Shadow on the ground
    const sc = [[-0.24, -0.05], [0.3, -0.08], [1.05, 0], [1.25, 0.34], [0.8, 0.66], [0.2, 0.62], [-0.1, 0.4]].map(q => K.p(x + Math.cos(g) * q[0] - Math.sin(g) * q[1], 0, z + Math.sin(g) * q[0] + Math.cos(g) * q[1])); o.push(voll(glatt(sc, true, 5), T, 0.3))
    const V = ebene(x + 0.72 * k * Math.cos(g), 0.03, z + 0.72 * k * Math.sin(g), g + 0.5, 36)
    // Pennant pole
    const w0 = E(-0.02, 0.24), w1 = E(-0.62, 0.98); o.push(linie(linienzug([w0, w1]), 3), linie(linienzug([w0, w1]), 1.2, "#EFE8D2")); const wi = [w1, [w1[0] - 30, w1[1] + 12], [w1[0] + 9, w1[1] + 15]]; o.push(voll(wi, "#E8862A"), umriss(wi, 2.2))
    o.push(rad(V, 0, R, R), rad(E, 0, R, R), rohr([E(0, R), E(0.27, R + 0.01), E(0.17, 0.5)], 4, bl), rohr([E(0, R), E(0.17, 0.5)], 3.4, bl), rohr([E(0.27, R + 0.01), E(0.58, 0.52)], 5.4, bl), rohr([E(0.19, 0.44), E(0.57, 0.55)], 5, bl), rohr([E(0.56, 0.6), V(0, R)], 4.6, "#D8DDD6"))
    o.push(form(eckig(reihe(16, i => E(0.27 + Math.cos(i / 8 * Math.PI) * 0.075, R + 0.01 + Math.sin(i / 8 * Math.PI) * 0.075, 0.03))), "#D8A43A"), linie(eckig(reihe(16, i => E(0.27 + Math.cos(i / 8 * Math.PI) * 0.075, R + 0.01 + Math.sin(i / 8 * Math.PI) * 0.075, 0.03))), 2), rohr([E(0.27, R + 0.01, 0.05), E(0.37, R - 0.08, 0.08)], 2.6, "#93A09E"))
    // Saddle, handlebars with red grips, training wheel
    const sa = glatt([E(0.02, 0.55), E(0.1, 0.6), E(0.28, 0.57), E(0.3, 0.53), E(0.16, 0.51), E(0.04, 0.5)], true, 3); o.push(voll(sa, "#4A423A"), umriss(sa, 2.4)); const l0 = E(0.55, 0.68, -0.12), l1 = E(0.5, 0.74, 0.2), lm = E(0.56, 0.62); o.push(rohr([lm, E(0.55, 0.7)], 3, "#D8DDD6"), rohr([l0, E(0.55, 0.7), l1], 3, "#D8DDD6"), rohr([l1, E(0.46, 0.745, 0.29)], 5, "#C8402C"), rohr([l0, E(0.54, 0.66, -0.17)], 5, "#C8402C")); o.push(rohr([E(0, R), E(-0.02, 0.12, 0.17)], 2.4, "#93A09E")); { const q = E(-0.02, 0.1, 0.19); o.push(form(kreisPfad(q[0], q[1], 10.4, 8.8), T), form(kreisPfad(q[0], q[1], 6, 5), "#E3DAC0"), form(kreisPfad(q[0], q[1], 2, 1.7), T)) }
    return o.join("")
}
// The patch of lawn: cut out, put back, not quite flush. One corner sticks up front left
function rasenstueck(K, M, x, z) {
    const r = zufall(41), A = achsen(x, z, 9), P = (a, c, y = 0) => { const e = A(a, c); return K.p(e[0], y, e[1]) }, o = [], ecken = [[-0.44, -0.26], [0.42, -0.28], [0.45, 0.27], [-0.41, 0.29]], rand = (k, y, am) => { const l = []; for (let i = 0; i < 4; i++) { const a = ecken[i], c = ecken[(i + 1) % 4]; for (let j = 0; j < 7; j++) { const t = j / 7, m = auf2(a, c, t); l.push(P(m[0] * k + r.um(am), m[1] * k + r.um(am), y(m[0], m[1]))) } } return l }
    const hoch = (a, c) => 0.004 + Math.max(0, (-a + 0.44 - (c + 0.26)) / 0.88 - 0.5) * 0.085, erde = rand(1.12, () => 0, 0.03); o.push(voll(erde, M.ton("#6E4E34", 0.1)), umriss(erde, 1.8)); const ob = []
    for (let i = 0; i < 4; i++) { const a = ecken[i], c = ecken[(i + 1) % 4]; for (let j = 0; j < 7; j++) { const m = auf2(a, c, j / 7), q = [m[0] + r.um(0.02), m[1] + r.um(0.02)]; ob.push([P(q[0], q[1], hoch(m[0], m[1])), P(q[0], q[1], Math.max(0, hoch(m[0], m[1]) - 0.032))]) } }
    const v = ob.slice(0, 8), kante = [...v.map(q => q[0]), ...v.map(q => q[1]).reverse()]; o.push(voll([...v.map(q => q[1]), P(0.42, -0.28, 0), P(-0.44, -0.26, 0)], "#2E2620"), voll(kante, M.ton("#8A6240", 0.4)), umriss(kante, 1.5)); const f = ob.map(q => q[0]); o.push(voll(f, M.ton("#A9A85C", 0.6)), textur(f), linie(eckig(f), 1.6))
    // Blades on the patch, shorter and greener than all around, plus crumbs
    let h1 = "", h2 = ""; for (let i = 0; i < 190; i++) { const rd = i % 5 < 2, e = rd ? auf2(ecken[i % 4], ecken[(i + 1) % 4], r()) : [r.um(0.4), r.um(0.24)], a = e[0], c = e[1], q = P(a, c, hoch(a, c)), h = r.von(6, rd ? 17 : 13), k = L.halm(q[0], q[1], h * r.um(0.5), h, 2.2); if (i % 3) h1 += k; else h2 += k } o.push(form(h2, "#6E7C38"), form(h1, "#C6C56A")); for (let i = 0; i < 26; i++) { const g = r() * 6.283, q = P(Math.cos(g) * r.von(0.5, 0.72), Math.sin(g) * r.von(0.34, 0.5)), k = klecks(r, q[0], q[1], r.von(2, 5.4), r.von(1.4, 3.4), 0.3, 6, 1); o.push(voll(k, "#7A5638"), umriss(k, 1.2)) }
    return o.join("")
}

export function vorgarten() {
    const M = L.stimmung({ dunst: "#EADFB8", licht: "#FFEDB4", schatten: "#465262", himmel: "#EFE0B0", sonne: [-0.52, 0.62, -0.55] }), K = L.kamera({ cx: 700, horizont: 270, f: 900, auge: 1.65, sicht: 150 }), r = zufall(331), b = []
    b.push(L.himmel(W, [[56, "#AFC2BA"], [112, "#C6CFBA"], [166, "#DCDAB6"], [214, "#EEDFAC"], [300, "#F5D999"]], { saat: 47, korn: 0.4 }), L.wolke(M, 1230, 74, 560, 38, { saat: 6, farbe: "#F3EDD2", schatten: "#D3D3B8" }), L.wolke(M, 1420, 152, 420, 24, { saat: 3, farbe: "#F7EBC6", schatten: "#DDD3AC" }))
    // Distance: trees, water tower, two houses of the next street, overhead line
    b.push(L.waldband(M, 940, W + 30, 284, 44, { saat: 9, farbe: "#B0803F", fern: 0.5, spitz: 0, abstand: 26 }), wasserturm(K, M, 78, 108, 27, 5.6))
    const bo = flur(280, 1.5, 9); b.push(voll(bo, M.ton("#C9B56C", 0.5, 0.1)), textur(bo))
    b.push(voll(L.grund(K, [[5, 30], [90, 30], [90, 37], [5, 37]]), M.ton("#B9B1A2", 0.5, 0.2)), linie(linienzug([K.p(5, 0, 30), K.p(90, 0, 30)]), 1.8, M.tinte(0.2)))
    for (const [x, z, d, f, da, s] of [[41, 58, -16, "#C9BFA2", "#A5593A", 22], [27, 52, -12, "#D3C6A4", "#8C6A4E", 25]]) b.push(L.haus(K, M, { x, z, dreh: d, b: 10.5, farbe: f, dach: da, saat: s, schaden: 0.4, fern: 0.26 }))
    { const ma = [[27.5, 46], [25, 33]].map(([x, z], i) => L.mast(K, M, { x, z, h: 9, neigung: i ? 0.05 : -0.02, fern: 0.16, dreh: 24 })); for (let i = 0; i < 8; i++) b.push(L.kabel(ma[0].enden[i], ma[1].enden[i], 9 + i % 3 * 2, 1.2, M.tinte(0.2)), L.kabel(ma[1].enden[i], [W + 60, ma[1].enden[i][1] - 26 + (i % 4) * 5], 16 + i % 3 * 3, 1.6)); b.push(ma[0].bild, ma[1].bild); const e = ma[1].enden[2]; b.push(L.kraehe(e[0], e[1] + 2, 17, { k: -1 })) }
    { const p = K.p(9.3, 0, 21); b.push(L.schattenwurf(K, M, { x: 9.3, z: 21, b: 3, t: 3, h: 4, o: 0.24 }), L.baum(M, p[0], p[1], 300, { saat: 12, laub: "#C9702F", laubR: 0.082, dick: 22 })) }
    // Lawn of the garden: parched, a bit of green left in front of the house
    b.push(L.bodenkorn(K, M, { unten: H + 10, z1: 34, n: 420, farbe: "#C6AF66", saat: 17, steine: 0 })); { const g = L.grund(K, [[-1.7, 12.7], [4.3, 12.1], [3.95, 8.6], [2.4, 9.3], [0.8, 8.7], [-0.8, 9.4], [-2, 9]]); b.push(voll(glatt(g, true, 14), M.ton("#B3AE62", 0.5), 0.8)) }
    b.push(L.schattenwurf(K, M, { x: RH.x - 3, z: RH.z + 1, b: 6, t: 2, h: 3.4, dreh: -6, o: 0.2 }), reihenhaus(K, M))
    b.push(lattenzaun(K, M, [4.42, 12.1], [3.5, 3.9], { saat: 5 }), lattenzaun(K, M, [-1.86, 12.7], [-2.86, 3.95], { saat: 8 }))
    // Stepping stones from the gate to the door
    for (let i = 0; i < 11; i++) { const z = 11.3 - i * 0.74, x = -1.12 - (11.3 - z) * 0.115 + r.um(0.05), k = klecks(r, 0, 0, 0.33, 0.25, 0.12, 8, 1).map(q => K.p(x + q[0], 0.025, z + q[1])), u = k.map(q => [q[0], q[1] + K.mass(z) * 0.022]); b.push(voll(huelle([...k, ...u]), M.ton("#8E8772", 0)), voll(k, M.ton("#D9D0B4", 0.6)), textur(k), umriss(k, klemme(K.mass(z) * 0.013, 1.2, 2.8))); if (i % 3 === 1) b.push(linie(linienzug([k[1], auf2(k[2], k[5], 0.5), k[5]]), 1.6)) }
    // Everything that stands on the lawn, by depth
    const D = [], stell = (z, s) => D.push([z, s]), dinge = ["spaten", "buch", "laterne", "pilz", "harke", "akkordeon", "pfeife", "kanne", "hand", "karre", "topf", "hacke", "angel"], farben = [["#B5432F", "#3F6E94", "#7A6A4A"], ["#3F7A5A", "#B5653A", "#5A6270"], ["#B5432F", "#6E7F3A", "#5E5646"], ["#C98A2C", "#4A7A8E", "#6E5A44"], ["#B5432F", "#8A5A7A", "#5A6A5A"], ["#41719A", "#A8482F", "#6A6450"], ["#B5432F", "#C9973C", "#4F6A7A"], ["#6E8A3A", "#A8482F", "#5A5A60"], ["#B5432F", "#3F7A6E", "#7A5E44"], ["#41719A", "#B98A3A", "#6A5A4A"], ["#B5432F", "#5A6E9A", "#6E6A44"], ["#B06A3A", "#4F7A5A", "#5E5A54"], ["#B5432F", "#7A7F86", "#6A5240"]]
    let nr2 = 0; const plaetze = []; for (let i = 0; i < 7; i++) plaetze.push([(-172 + i * 112) * 5.8 / 900, 5.8]); for (let i = 0; i < 6; i++) plaetze.push([(-228 + i * 112) * 4.05 / 900, 4.05])
    const wurf = (x, z, h) => { const s = M.sonne, k = h / s[1], g = (a, c, m) => K.p(x + a - s[0] * k * m, 0, z + c - s[2] * k * m); return voll(glatt([[...g(-0.13, -0.02, 0), 1], [...g(0.13, -0.03, 0), 1], g(0.17, 0, 0.4), g(0.1, 0, 0.75), [...g(0.01, 0, 1.04), 1], g(-0.09, 0, 0.72), g(-0.15, 0, 0.4)], true, 5), T, 0.27) }
    for (const [x, z] of plaetze) { const i = nr2++; stell(z + 0.3, wurf(x, z, 0.7)); stell(z, zwerg(K, M, x, z, { f: { hut: farben[i][0], jacke: farben[i][1], hose: farben[i][2] }, ding: dinge[i], saat: i + 3, gross: 1.13 * [1, 0.95, 1.03, 0.98, 1.02, 0.96, 1, 1.02, 0.96, 1, 1.03, 0.97, 1.01][i], dreh: r.um(2.4), spitze: i === 5 || i === 8 ? 1 : 0, riss: [0, 1, 0, 0, -1, 0, 1, 0, 1, 0, 0, -1, 0][i] })) }
    stell(4.35, wurf(2, 4.05, 0.74)); stell(4.05, zwerg14(K, M, 2, 4.05)); stell(4.4, rasenstueck(K, M, 2.87, 4.22)); stell(4.7, kinderrad(K, M, -2.3, 4.62, 7))
    // Crow on a hat in the back row
    { const [x, z] = plaetze[5], p = K.p(x, 0, z), h = K.mass(z) * 0.66 * 1.13 * 0.96 / 104 * 91; stell(z - 0.01, L.kraehe(p[0], p[1] - h, 28, { k: 1 })) }
    const frei = (x, z) => { const p = K.p(x, 0, z)[0]; return p > -20 && p < W + 20 && x > -2.9 + (z - 3.95) * 0.11 && x < 3.5 + (z - 3.9) * 0.112 && !(Math.abs(x - 2.87) < 0.66 && Math.abs(z - 4.2) < 0.5) && !(Math.abs(x + 1.12 + (11.3 - z) * 0.115) < 0.42) && !(x < -1.3 && Math.abs(z - 5) < 0.6) }
    for (let i = 0; i < 210; i++) { const z = 3.7 + Math.pow(r(), 1.4) * 8, x = r.von(-3.4, 4.4); if (!frei(x, z)) continue; const p = K.p(x, 0, z), vorn = z < 4.15 && x > -1.6 && x < 2.3; stell(z, L.gras(M, p[0], p[1], K.mass(z) * r.von(0.05, vorn ? 0.1 : 0.17), { saat: i + 7, farben: ["#E3CD86", "#BFA757", "#8E8442"], n: 7, tinte: 0.24 })) }
    for (const [x, z, h, s] of [[2.46, 3.94, 20, 1], [2.72, 3.9, 14, 2], [3.02, 3.9, 23, 3], [3.2, 3.93, 15, 4]]) { const p = K.p(x, 0, z); stell(z, L.gras(M, p[0], p[1], h, { saat: s + 520, farben: ["#E3CD86", "#BFA757", "#8E8442"], n: 8, tinte: 0.24 })) }
    // The grass is left standing along the fences and by the house
    for (let i = 0; i < 40; i++) { const z = 4.3 + Math.pow(i / 40, 1.3) * 7.6, k = i % 2, x = k ? 3.42 + (z - 3.9) * 0.112 : -2.72 + (z - 3.95) * 0.114, p = K.p(x, 0, z); stell(z, L.gras(M, p[0], p[1], K.mass(z) * r.von(0.2, 0.42), { saat: i + 300, farben: ["#E3CD86", "#B39C4E", "#7F7A3C"], n: 9, aehren: 0.2 })) }
    for (const [x, z, h, s] of [[1.5, 12.0, 78, 5], [2.5, 11.95, 62, 9], [3.6, 11.85, 84, 13]]) { const p = K.p(x, 0, z); stell(z, L.baum(M, p[0], p[1], h, { saat: s, laub: 0, dick: 4, tiefe: 3, w: 1.6 })) }
    // Autumn leaves
    { const f = ["", "", ""]; for (let i = 0; i < 150; i++) { const z = 3.7 + Math.pow(r(), 1.2) * 8, x = r.von(-2.8, 4.2), p = K.p(x, 0, z), s = klemme(K.mass(z) * 0.026, 1.6, 6.4); f[i % 3] += eckig([[p[0] - s, p[1]], [p[0], p[1] - s * 0.55], [p[0] + s, p[1] + r.um(s * 0.3)], [p[0] + s * 0.1, p[1] + s * 0.5]]) } D.push([99, form(f[0], "#B5522A") + form(f[1], "#D9963C") + form(f[2], "#8A4A2C")]) }
    b.push(...D.sort((a, c) => c[0] - a[0]).map(q => q[1]))
    // In front the rest of the street fence: a piece left and right, only stumps in between
    for (const [x, h, k] of [[-1.36, 0.1, 1], [-1.2, 0.05, -1], [0.28, 0.11, -1], [0.44, 0.05, 1], [1.5, 0.07, 1], [1.66, 0.04, -1]]) { const z = 3.72, w = 0.042 * k, p = [K.p(x - w, 0, z), K.p(x - w, h * 0.5, z), K.p(x - w * 0.4, h * 0.62, z), K.p(x - w * 0.3, h * 0.52, z), K.p(x + w * 0.5, h, z), K.p(x + w * 0.6, h * 0.86, z), K.p(x + w, h * 1.12, z), K.p(x + w, 0, z)], q = [...p.slice(1, 7), K.p(x + w, h * 0.72, z), K.p(x - w, h * 0.3, z)]; b.push(voll(p, M.ton("#EDE5CE", 0.5)), voll(q, "#CDB384"), umriss(p, 2.2)) }
    { const g = flur(686, 1, 5); b.push(voll(g, M.ton("#B9B2A4", 0.5)), textur(g)); for (let x = -2.05; x < 2.9; x += 0.99) b.push(L.quader(K, M, { x: x + 0.49, z: 3.58, y: 0, b: 0.97, h: 0.045, t: 0.13, dreh: r.um(0.8), farbe: "#C9C1AA", deckel: "#DCD4BC", fern: 0, w: 2.6 })) }
    b.push(lattenzaun(K, M, [-3.6, 3.72], [-2.66, 3.62], { saat: 3, fehlt: 0 }), lattenzaun(K, M, [2.94, 3.62], [3.7, 3.7], { saat: 14, fehlt: 0 }), briefkasten(K, M, -2.32, 3.58))
    for (const [x, y, h, s] of [[16, 704, 96, 1], [66, 708, 74, 2], [196, 706, 44, 3], [1420, 706, 70, 4], [1474, 704, 98, 5], [1366, 708, 40, 6], [400, 708, 34, 8], [1240, 708, 30, 9]]) b.push(L.gras(M, x, y, h, { saat: s + 60, farben: ["#E3CD86", "#B39C4E", "#7F7A3C"], n: 15, aehren: 0.35 }))
    b.push(L.voegel(r, 5, 1200, 120, 260, 60, 13, "#6A6F6A"))
    return b
}
// Water tower of Rust Grove in the distance, the same landmark as in the region image
function wasserturm(K, M, x, z, h, R) {
    const o = [], f = 0.34, t = M.tinte(f), c = "#B5603A", y1 = h * 0.6, y2 = h * 0.86, P = (g, y) => K.p(x + Math.cos(g) * R * (1.1 - y / h * 0.25), y, z + Math.sin(g) * R * (1.1 - y / h * 0.25)), g = reihe(6, i => (i + 0.35) / 6 * Math.PI * 2)
    o.push(L.rohr(K, M, [x, 0, z], [x, y1, z], R * 0.16, R * 0.16, { farbe: F.stahl, w: 1.2, fern: f })); let a = "", d = ""; for (const [i, q] of g.entries()) { const m = g[(i + 1) % 6]; a += linienzug([P(q, 0), P(q, y1)]); for (const v of [0, 0.5]) d += linienzug([P(q, y1 * v), P(m, y1 * (v + 0.5))]) + linienzug([P(m, y1 * v), P(q, y1 * (v + 0.5))]) } o.push(linie(d, 0.9, t, 0.8), linie(a, 4.4, t), linie(a, 2.2, M.ton(c, 0.4, f)))
    o.push(L.rohr(K, M, [x, y1 - h * 0.07, z], [x, y1, z], R * 0.5, R, { farbe: dunkler(c, 0.1), w: 1.6, fern: f }), L.rohr(K, M, [x, y1, z], [x, y2, z], R, R, { farbe: misch(c, F.sand, 0.35), w: 1.6, fern: f, rost: 0.4, ringe: [[0.04, 0.05, F.stahl], [0.5, 0.03]] }), L.rohr(K, M, [x, y2, z], [x, h, z], R * 1.06, R * 0.06, { farbe: c, w: 1.6, fern: f })); return o.join("")
}
