// The nine masterpieces, 300 x 300 with transparent background. All stand on a ground patch with a golden rim.
// The lower right corner stays free for the crest.
// Usage: node bauten-werke.mjs [names]   writes art/bauten/<name>.png
import { join } from "node:path"
import { ART, TINTE, TMP, abtasten, aquarell, dunkler, eckig, federn, fleck, form, gruppe, heller, hof, kreis, kreisPfad, kurve, misch, pngLesen, pngSchreiben, rastern, ring, schraffur, sichern, svg, umriss, vieleck, zufall } from "./figuren-stift.mjs"
import { FARBE, auf, balken, boden, busch, fahne, flaeche, laubbaum, mauer, mitte, raum, steine, tanne, tor, turm, wellen } from "./bauten-bausteine.mjs"

const GLAS = "#37444c", INNEN = "#33261e", BORD = "#e6b43c", ZIER = "#f1e6c9", KUPFER = "#6f9f8d", BACKSTEIN = "#cd8060"
const GRUND = [[16, 216], [44, 188], [110, 168], [190, 166], [254, 182], [284, 208], [264, 234], [206, 250], [150, 272], [84, 270], [34, 248]]

// ---- Surfaces: front (u, h) and side (v, h)
const vorn = (p, v = 0) => (u, h) => p(u, v, h)
const seit = (p, u) => (v, h) => p(u, v, h)
const feld = (F, a, b, u, o) => [F(a, o), F(b, o), F(b, u), F(a, u)]
const schatten = f => misch(f, "#74573f", 0.5)
const linien = (l, w = 2, farbe = TINTE, o) => ring(l.map(p => eckig(p, false)).join(""), farbe, w, o)

// Ground patch with golden rim, the common mark of the masterpieces
function goldboden(pts, farbe, m = {}) {
    const d = kurve(pts, true)
    return [ring(d, TINTE, 17), ring(d, dunkler(BORD, 0.28), 12.4), ring(kurve(pts.map(p => [p[0] - 0.8, p[1] - 1, p[2]]), true), BORD, 10.6), boden(pts, farbe, Object.assign({ w: 2.6 }, m))]
}

// Block: front and right side
function quader(p, [a, b], [c, d], u, o, farbe, m = {}) {
    const F = vorn(p, c), S = seit(p, b), f = feld(F, a, b, u, o), s = feld(S, c, d, u, o), out = [vieleck(s, m.seite || schatten(farbe)), vieleck(f, farbe)]
    if (m.stein) out.push(steine(auf(...f), m.zz, b - a, o - u, m.stein, m.fuge), steine(auf(...s), m.zz, d - c, o - u, m.stein, "#5f5040"))
    if (m.oben) out.push(flaeche([p(a, c, o), p(b, c, o), p(b, d, o), p(a, d, o)], m.oben === true ? heller(farbe, 0.4) : m.oben, 2))
    return [...out, ring(eckig([F(a, o), F(a, u), F(b, u), S(d, u), S(d, o)], false) + eckig([F(b, u), F(b, o)], false) + eckig([F(a, o), F(b, o), S(d, o)], false), TINTE, m.w || 2.3)]
}
// Surrounding cornice
const gesims = (p, [a, b], [c, d], h, farbe = ZIER, t = 4, v = 2) => [flaeche(feld(seit(p, b + v), c - v, d, h, h + t), misch(farbe, "#74573f", 0.42), 1.6), flaeche(feld(vorn(p, c - v), a - v, b + v, h, h + t), farbe, 1.6)]

// Arch on a surface. m: centre, b: half width, u and o: bottom and top
function bogen(F, m, b, u, o, spitz) {
    const l = [], n = 7, k = spitz ? 1.732 * b : b
    for (let i = 0; i <= n; i++) { const t = i / n * (spitz ? Math.PI / 3 : Math.PI / 2); l.push(spitz ? [b - 2 * b * Math.cos(t), 2 * b * Math.sin(t)] : [-b * Math.cos(t), b * Math.sin(t)]) }
    const s = [[-b, u], ...l.map(q => [q[0], o - k + q[1]])]
    return [...s, ...s.slice(0, -1).reverse().map(q => [-q[0], q[1]])].map(q => F(m + q[0], q[1]))
}
function oeffnung(F, m, b, u, o, { spitz, farbe = GLAS, rahmen = 0, rfarbe = ZIER, w = 1.7 } = {}) {
    const i = bogen(F, m, b, u, o, spitz), out = []
    if (rahmen) { const a = bogen(F, m, b + rahmen, u, o + rahmen * (spitz ? 1.5 : 1), spitz); out.push(vieleck(a, rfarbe), ring(eckig(a, false), TINTE, w)) }
    return [...out, vieleck(i, farbe), ring(eckig(i), TINTE, w)]
}
const scheibe = (F, m, h, r) => Array.from({ length: 28 }, (_, i) => F(m + Math.cos(i * Math.PI / 14) * r, h + Math.sin(i * Math.PI / 14) * r))
const viereck = (F, m, h, b, k, farbe = GLAS, w = 1.6) => flaeche(feld(F, m - b, m + b, h - k, h + k), farbe, w)

// Roof surface a, b on top, c, d at the bottom. Counts the tiles per row so that trapezoids work too.
function dachhaut(a, b, c, d, farbe, { zz, dicht = 0.6, reihe = 7, art = "ziegel", w = 2.4, muster } = {}) {
    const q = auf(a, b, c, d), o = [vieleck([a, b, c, d], farbe)], hoehe = Math.hypot((a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2), n = Math.max(2, Math.round(hoehe / reihe)), tief = dunkler(farbe, 0.45)
    if (muster) o.push(muster(q))
    o.push(vieleck([q(0, 0.74), q(1, 0.74), c, d], dunkler(farbe, 0.3), 0.32), vieleck([a, b, q(1, 0.18), q(0, 0.18)], heller(farbe, 0.4), 0.42))
    if (art === "bretter") {
        const m = Math.round(Math.hypot(c[0] - d[0], c[1] - d[1]) / 8), l = []
        for (let i = 1; i < m; i++) l.push([q(i / m, 0.02), q(i / m + zz.um(0.01), 0.98)])
        o.push(federn(l, 1.7, { farbe: tief, an: 0.5, ab: 0.5 }))
    } else {
        let s = ""
        for (let r = 1; r < n; r++) {
            const l = q(0, r / n), e = q(1, r / n), m = Math.max(1, Math.round(Math.hypot(e[0] - l[0], e[1] - l[1]) / (reihe * 1.05)))
            for (let i = 0; i < m; i++) {
                const x = (i + (r % 2) / 2) / m, y = x + 0.92 / m
                if (zz() > dicht || y > 1.01) continue
                const f = v => v.map(z => z.toFixed(1)).join(" ")
                s += `M${f(q(x, r / n))}Q${f(q((x + y) / 2, (r + 0.62) / n))} ${f(q(y, r / n))}`
            }
        }
        o.push(ring(s, tief, 1.45, 0.95))
    }
    return [...o, ring(eckig([a, b, c, d]), TINTE, w)]
}

// House with gable at the front. vorne and seitlich draw on the two walls before the roof goes on top.
function giebelhaus(p, w, d, h, r, m) {
    const zz = m.zz, F = vorn(p), S = seit(p, w), e = m.traufe ?? 5, k = e * r / (w / 2), o = []
    o.push(vieleck(feld(S, 0, d, 0, h), m.seite || schatten(m.wand)), vieleck([F(0, 0), F(w, 0), F(w, h), F(w / 2, h + r), F(0, h)], m.wand))
    if (m.stein) o.push(steine(auf(...feld(F, 0, w, 0, h)), zz, w, h, m.stein), steine(auf(...feld(S, 0, d, 0, h)), zz, d, h, m.stein, "#5f5040"))
    if (m.seitlich) o.push(m.seitlich(S))
    o.push(vieleck(feld(S, 0, d, h - 7, h), TINTE, 0.4), ring(eckig([F(0, h), F(0, 0), F(w, 0), S(d, 0), S(d, h)], false) + eckig([F(w, 0), F(w, h)], false), TINTE, 2.4))
    if (m.vorne) o.push(m.vorne(F))
    const first = p(w / 2, -e, h + r), first2 = p(w / 2, d + e, h + r), tr = p(w + e, -e, h - k), tr2 = p(w + e, d + e, h - k), tl = p(-e, -e, h - k)
    o.push(dachhaut(first, first2, tr2, tr, m.dach, { zz, art: m.dachart, dicht: m.dicht, reihe: m.reihe }))
    if (!m.ohneOrt) o.push(ring(eckig([tl, first, tr], false), TINTE, m.ortbreit || 6.8), ring(eckig([tl, first, tr], false), m.ort || heller(m.dach, 0.3), (m.ortbreit || 6.8) - 3.6))
    return o
}
// Dormer on the right roof surface of a gabled house
function gaube(p, w, h, r, v, b, hu, hw, hg, dach, wand, m = {}) {
    const U = z => w / 2 + (h + r - z) * (w / 2) / r, S = seit(p, U(hu)), o = []
    const g = [S(v, hu), S(v + b, hu), S(v + b, hu + hw), S(v + b / 2, hu + hw + hg), S(v, hu + hw)]
    o.push(flaeche(g, wand, 2), m.zeichnen ? m.zeichnen(S) : viereck(S, v + b / 2, hu + hw * 0.55, b * 0.2, hw * 0.34, INNEN))
    const x = 2.4, a = p(U(hu) + 3, v + b / 2, hu + hw + hg), c = p(U(hu + hw + hg), v + b / 2, hu + hw + hg), z = hu + hw - x * hg / (b / 2), d = p(U(z), v - x, z), e = p(U(hu) + 3, v - x, z), f = p(U(hu) + 3, v + b + x, z)
    return [...o, flaeche([a, c, d, e], dach, 2.1), linien([[a, f]], 5.2), linien([[a, f]], 2.2, heller(dach, 0.3))]
}
// Four-sided pointed spire. h: eaves, s: height
function helm(p, [a, b], [c, d], h, s, dach, m = {}) {
    const e = m.e ?? 3, sp = p((a + b) / 2, (c + d) / 2, h + s), A = p(a - e, c - e, h), B = p(b + e, c - e, h), C = p(b + e, d + e, h), t = m.reihen || [0.2, 0.4, 0.6, 0.8]
    return [flaeche([A, B, sp], dach, 2.4), flaeche([B, C, sp], dunkler(dach, 0.42), 2.4), federn(t.flatMap(x => [[mitte(A, sp, x), mitte(B, sp, x)], [mitte(B, sp, x), mitte(C, sp, x)]]), 1.6, { farbe: dunkler(dach, 0.6), an: 0.6, ab: 0.6 })]
}
const kreuz = (x, y, k = 1) => [ring(`M${x} ${y}l0 ${-14 * k}m${-5 * k} ${5 * k}l${10 * k} 0`, TINTE, 5 * k), ring(`M${x} ${y}l0 ${-13.4 * k}m${-4.6 * k} ${5 * k}l${9.2 * k} 0`, FARBE.gold, 2.2 * k)]
const knauf = (x, y, r = 3.4) => [ring(`M${x} ${y + r + 4}L${x} ${y}`, TINTE, 2.4), kreis(x, y, r + 1.2, TINTE), kreis(x - 0.3, y - 0.3, r - 0.4, BORD)]

// ---- Goods
const fass = (x, y, k = 1) => [umriss([[x - 9 * k, y - 22 * k, 1], [x - 11.5 * k, y - 11 * k], [x - 9 * k, y, 1], [x, y + 3 * k], [x + 9 * k, y, 1], [x + 11.5 * k, y - 11 * k], [x + 9 * k, y - 22 * k, 1]], "#a5703f", 2.4), form(kreisPfad(x, y - 22 * k, 9 * k, 3.4 * k), "#d5aa6e"), ring(kreisPfad(x, y - 22 * k, 9 * k, 3.4 * k) + `M${x - 11 * k} ${y - 15 * k}Q${x} ${y - 10 * k} ${x + 11 * k} ${y - 15 * k}M${x - 11 * k} ${y - 6 * k}Q${x} ${y - 1 * k} ${x + 11 * k} ${y - 6 * k}`, TINTE, 1.8), fleck([[x + 3 * k, y - 18 * k], [x + 9 * k, y - 20 * k], [x + 10.5 * k, y - 11 * k], [x + 8 * k, y], [x + 3 * k, y + 2 * k]], "#3f2412", 0.4)]
const kiste = (x, y, w, h, farbe = "#c0915a") => { const p = raum(x, y), t = w * 0.8; return [flaeche(feld(vorn(p), 0, w, 0, h), farbe, 2.2), flaeche(feld(seit(p, w), 0, t, 0, h), dunkler(farbe, 0.35), 2.2), flaeche([p(0, 0, h), p(w, 0, h), p(w, t, h), p(0, t, h)], heller(farbe, 0.35), 2.2), federn([[p(0, 0, h * 0.5), p(w, 0, h * 0.5)], [p(w, 0, h * 0.5), p(w, t, h * 0.5)]], 2)] }
const sack = (x, y, k = 1, farbe = "#dcc79c") => [umriss([[-11, 0, 1], [-16, -17], [-5, -29, 1], [-9, -36, 1], [7, -36, 1], [3, -29, 1], [15, -17], [11, 0, 1]].map(q => [x + q[0] * k, y + q[1] * k, q[2]]), farbe, 2.4), fleck([[4, -27], [13, -16], [10, -1], [2, -1], [8, -13]].map(q => [x + q[0] * k, y + q[1] * k]), "#6d5130", 0.42), ring(`M${x - 6 * k} ${y - 29 * k}L${x + 4 * k} ${y - 29 * k}`, "#8c3a24", 3.4 * k), federn([[[x - 9 * k, y - 18 * k], [x - 6 * k, y - 10 * k], [x - 7 * k, y - 3 * k]]], 1.7)]
// Stack of coins, seen from the side slightly from above
const stapel = (x, y, n, r = 9) => { const o = [], k = r * 0.44; for (let i = 0; i < n; i++) { const z = y - i * 4.6; o.push(form(kreisPfad(x, z + 3.2, r + 1.4, k + 1.4) + kreisPfad(x, z, r + 1.4, k + 1.4), TINTE), form(kreisPfad(x, z + 2.8, r - 0.6, k - 0.4), "#a8720f"), form(kreisPfad(x, z - 0.4, r - 0.6, k - 0.4), "#efc044")) } return [...o, ring(kreisPfad(x, y - (n - 1) * 4.6 - 0.4, r * 0.5, k * 0.5), "#94640c", 1.6)] }
const stoffbahn = (F, m, b, o, l, farbe) => [flaeche([F(m - b, o), F(m + b, o), F(m + b, o - l), F(m, o - l + b * 0.9), F(m - b, o - l)], farbe, 2), linien([[F(m - b + 0.5, o - 5), F(m + b - 0.5, o - 5)]], 2.2, BORD), linien([[F(m - b - 2, o + 0.5), F(m + b + 2, o + 0.5)]], 4.2), linien([[F(m - b - 2, o + 0.5), F(m + b + 2, o + 0.5)]], 1.8, "#c0915a")]

// ---- Cathedral: two towers with pointed spires, rose window, transept
function rose(F, m, h, r) {
    const o = [vieleck(scheibe(F, m, h, r + 4), ZIER), ring(eckig(scheibe(F, m, h, r + 4)), TINTE, 2), vieleck(scheibe(F, m, h, r), "#2b2f3c")]
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; o.push(vieleck(scheibe(F, m + Math.cos(a) * r * 0.64, h + Math.sin(a) * r * 0.64, r * 0.25), ["#d2604a", "#e8bd55"][i % 2])) }
    return [...o, vieleck(scheibe(F, m, h, r * 0.26), "#7fb0cc"), ring(eckig(scheibe(F, m, h, r)), TINTE, 2)]
}
function dom() {
    const zz = zufall(31), o = [goldboden(GRUND, FARBE.gras, { zz, gras: 14 })], st = "#efe5ca", dach = FARBE.schiefer, p = raum(42, 236)
    const L = 164, H = 84, R = 42, sockel = { zz, stein: 0.2 }
    const schiff = (a, b) => {                                             // Aisle with pillars
        o.push(quader(p, [80, 104], [a, b], 0, 44, st, sockel))
        const S = seit(p, 104), n = Math.round((b - a) / 19)
        for (let i = 0; i < n; i++) o.push(oeffnung(S, a + (i + 0.5) * (b - a) / n, 3.8, 12, 36, { spitz: true }))
        o.push(dachhaut(p(80, a, 64), p(80, b, 64), p(107, b, 42), p(107, a, 42), dach, { zz }))
        for (let i = 0; i <= n; i++) { const v = a + i * (b - a) / n - 2; o.push(quader(p, [104, 110], [v, v + 4], 0, 40, st, { w: 1.7 }), helm(p, [104, 110], [v, v + 4], 40, 13, st, { e: 0.6, reihen: [] })) }
    }
    // Nave
    o.push(vieleck(feld(seit(p, 80), 30, L, 40, H), schatten(st)), linien([[p(80, L, 0), p(80, L, H)]], 2.4))
    for (let i = 0; i < 7; i++) o.push(oeffnung(seit(p, 80), 42 + i * 18, 4, 66, 82, { spitz: true, w: 1.4 }))
    o.push(dachhaut(p(54, 24, H + R), p(54, L + 3, H + R), p(84, L + 3, H - 4), p(84, 24, H - 4), dach, { zz }))
    schiff(130, L)
    // Transept with gable to the right
    const S = seit(p, 114), q = [94, 130]
    o.push(flaeche([S(q[0], 0), S(q[1], 0), S(q[1], H), S(112, H + 32), S(q[0], H)], schatten(st), 2.4), flaeche(feld(vorn(p, q[0]), 80, 114, 0, H), st, 2.4))
    o.push(rose(S, 112, 70, 9), ...[-7, 7].map(x => oeffnung(S, 112 + x, 3.8, 14, 46, { spitz: true })), dachhaut(p(56, 112, H + 34), p(117, 112, H + 34), p(117, 91, H - 3), p(76, 91, H - 3), dach, { zz }), linien([[p(117, 112, H + 34), p(117, 131, H)]], 5.2), linien([[p(117, 112, H + 34), p(117, 131, H)]], 2.2, heller(dach, 0.35)))
    schiff(36, 92)
    // Ridge turret
    const sp = p(54, 112, H + R + 52); o.push(quader(p, [49, 59], [107, 117], H + R - 8, H + R + 14, st, { w: 1.8 }), helm(p, [49, 59], [107, 117], H + R + 14, 38, KUPFER, { e: 1.6, reihen: [0.35, 0.7] }), kreis(...sp, 2.8, TINTE), kreis(...sp, 1.6, BORD))
    // Towers
    for (const [a, b] of [[0, 35], [73, 108]]) {
        const F = vorn(p), T = seit(p, b), c = [0, 34], h = 128, m = (a + b) / 2
        o.push(quader(p, [a, b], c, 0, h, st, { zz, stein: 0.22 }))
        for (const [z, w] of [[F, m], [T, 17]]) {
            for (const x of [-15, 15]) o.push(flaeche(feld(z, w + x - 2.4, w + x + 2.4, 0, h - 4), z === F ? heller(st, 0.4) : misch(st, "#74573f", 0.34), 1.5))
            o.push(oeffnung(z, w, 6.4, 52, 82, { spitz: true, rahmen: 2.4, rfarbe: z === F ? ZIER : "#c4b08c" }), linien([[z(w, 52), z(w, 80)]], 1.4, ZIER))
            for (const x of [-5.4, 5.4]) o.push(oeffnung(z, w + x, 3.7, 96, 119, { spitz: true, farbe: INNEN }))
        }
        o.push(oeffnung(F, m, 6.2, 0, 26, { spitz: true, rahmen: 2.6, farbe: "#6d3a22" }), oeffnung(T, 17, 5, 12, 34, { spitz: true }), gesims(p, [a, b], c, 43), gesims(p, [a, b], c, 88), gesims(p, [a, b], c, h - 3, ZIER, 5))
        const f = p(m, 17, h + 84)
        o.push(helm(p, [b - 7, b], [27, 34], h + 2, 20, st, { e: 0, reihen: [] }), helm(p, [a + 3, b - 3], [3, 31], h + 2, 82, dach), kreuz(f[0], f[1] + 2, 1.05))
        for (const u of [a, b - 7]) o.push(helm(p, [u, u + 7], [0, 7], h + 2, 20, st, { e: 0, reihen: [] }))
    }
    // Central structure with portal and rose, stands in front of the towers
    const M = vorn(p, -6), mt = 54
    o.push(flaeche([p(75, -6, 0), p(75, 0, 0), p(75, 0, 96), p(75, -6, 96)], schatten(st), 1.8), flaeche([M(33, 0), M(33, 98), M(mt, 134), M(75, 98), M(75, 0)], st, 2.4), steine(auf(...feld(M, 33, 75, 0, 96)), zz, 42, 96, 0.14), rose(M, mt, 69, 14.5))
    for (let i = 0; i < 4; i++) o.push(oeffnung(M, 39 + i * 10, 2.8, 92, 103, { w: 1.3 }))
    o.push(vieleck(scheibe(M, mt, 113, 4), GLAS), ring(eckig(scheibe(M, mt, 113, 4)), TINTE, 1.5), linien([[M(31, 97), M(mt, 136), M(77, 97)]], 5.4), linien([[M(31, 97), M(mt, 136), M(77, 97)]], 2.2, "#fbf4df"))
    o.push(gesims(p, [33, 75], [-6, -5], 87, ZIER, 3, 0), flaeche([M(37, 32), M(mt, 53), M(71, 32)], ZIER, 2), oeffnung(M, mt, 13.5, 0, 38, { spitz: true, farbe: "#b98e5a", w: 2 }), oeffnung(M, mt, 9.6, 0, 32, { spitz: true, farbe: "#6d3a22" }), linien([[M(mt, 0), M(mt, 30)]], 1.7))
    o.push(flaeche([p(30, -15, 0), p(78, -15, 0), p(78, -6, 0), p(30, -6, 0)], heller(st, 0.4), 2), flaeche(feld(vorn(p, -15), 30, 78, -4, 0), "#c9b994", 2))
    return o
}

// ---- University: arcades, large dome, open book
function kuppel(x, y, r, tr, h, farbe, st) {
    const k = 0.34, u = y - tr, o = [], z = zufall(5)
    o.push(form(`M${x - r} ${u}L${x - r} ${y}A${r} ${r * k} 0 0 0 ${x + r} ${y}L${x + r} ${u}Z`, st), form(`M${x + r * 0.25} ${u}L${x + r * 0.25} ${y + r * k * 0.97}A${r} ${r * k} 0 0 0 ${x + r} ${y}L${x + r} ${u}Z`, "#7c6148", 0.55), ring(`M${x - r} ${u}L${x - r} ${y}A${r} ${r * k} 0 0 0 ${x + r} ${y}L${x + r} ${u}`, TINTE, 2.4))
    for (let i = 0; i < 6; i++) { const a = Math.PI * (0.92 - i * 0.168), fx = x + Math.cos(a) * r, fy = y + Math.sin(a) * r * k - 4, b = 4.4 * Math.sin(a) ** 0.6; o.push(form(`M${fx - b} ${fy}L${fx - b} ${fy - tr + 13}A${b} ${b} 0 0 1 ${fx + b} ${fy - tr + 13}L${fx + b} ${fy}Z`, GLAS), ring(`M${fx - b} ${fy}L${fx - b} ${fy - tr + 13}A${b} ${b} 0 0 1 ${fx + b} ${fy - tr + 13}L${fx + b} ${fy}Z`, TINTE, 1.5)) }
    const R = r * 1.08, rand = `M${x - R} ${u - 4}L${x - R} ${u + 1}A${R} ${R * k} 0 0 0 ${x + R} ${u + 1}L${x + R} ${u - 4}Z`
    o.push(form(rand, ZIER), ring(rand, TINTE, 2))
    const s = u - 4, haut = `M${x - R} ${s}C${x - R} ${s - h * 0.62} ${x - r * 0.45} ${s - h * 0.94} ${x} ${s - h}C${x + r * 0.45} ${s - h * 0.94} ${x + R} ${s - h * 0.62} ${x + R} ${s}A${R} ${R * k} 0 0 1 ${x - R} ${s}Z`
    o.push(form(haut, farbe), form(`M${x + R * 0.3} ${s + R * k * 0.95}C${x + R * 0.42} ${s - h * 0.5} ${x + R * 0.2} ${s - h * 0.86} ${x} ${s - h}C${x + r * 0.45} ${s - h * 0.94} ${x + R} ${s - h * 0.62} ${x + R} ${s}A${R} ${R * k} 0 0 1 ${x + R * 0.3} ${s + R * k * 0.95}Z`, "#1d4640", 0.45), form(`M${x - R * 0.8} ${s - 4}C${x - R * 0.78} ${s - h * 0.55} ${x - r * 0.45} ${s - h * 0.84} ${x - 6} ${s - h * 0.95}C${x - r * 0.36} ${s - h * 0.7} ${x - R * 0.5} ${s - h * 0.4} ${x - R * 0.5} ${s + 4}Z`, "#e6f0d8", 0.42))
    for (const t of [-0.72, -0.3, 0.16, 0.6]) { const fx = x + R * t, fy = s + Math.sqrt(1 - t * t) * R * k; o.push(ring(`M${fx} ${fy}C${fx + (x - fx) * 0.02} ${s - h * 0.58} ${x + (fx - x) * 0.5} ${s - h * 0.9} ${x} ${s - h}`, TINTE, 1.9)) }
    let d = ""
    for (let i = 1; i < 6; i++) for (let j = 0; j < 7; j++) { if (z() > 0.42) continue; const a = Math.PI * (0.94 - j / 7 * 0.94), b = a - 0.3, q = i / 6.6, rr = R * Math.sqrt(1 - q ** 2.2), yy = s - h * q; d += `M${(x + Math.cos(a) * rr).toFixed(1)} ${(yy + Math.sin(a) * rr * k).toFixed(1)}L${(x + Math.cos(b) * rr).toFixed(1)} ${(yy + Math.sin(b) * rr * k).toFixed(1)}` }
    o.push(ring(d, "#345f52", 1.4), ring(haut, TINTE, 2.8))
    // Lantern
    const l = s - h + 3
    o.push(form(`M${x - 8} ${l}L${x - 8} ${l - 15}L${x + 8} ${l - 15}L${x + 8} ${l}Q${x} ${l + 4} ${x - 8} ${l}Z`, st), ring(`M${x - 8} ${l}L${x - 8} ${l - 15}L${x + 8} ${l - 15}L${x + 8} ${l}Q${x} ${l + 4} ${x - 8} ${l}Z`, TINTE, 2), ring(`M${x - 3.4} ${l - 1}l0 -9M${x + 3.4} ${l - 1}l0 -9`, TINTE, 3), umriss([[x - 11, l - 15, 1], [x - 6, l - 24], [x, l - 30, 1], [x + 6, l - 24], [x + 11, l - 15, 1], [x, l - 12]], BORD, 2.2), knauf(x, l - 35, 3.2))
    return o
}
function buch(x, y, k) {
    const q = l => l.map(e => [x + e[0] * k, y + e[1] * k, e[2]])
    return [umriss(q([[-31, 4, 1], [-29, -26, 1], [-14, -31], [0, -25, 1], [14, -31], [29, -26, 1], [31, 4, 1], [14, 1], [0, 9, 1], [-14, 1]]), "#8c3a2c", 2.4), umriss(q([[-27, 0, 1], [-25, -28, 1], [-12, -33], [0, -26, 1], [0, 5, 1], [-13, -3]]), "#fbf4df", 2), umriss(q([[27, 0, 1], [25, -28, 1], [12, -33], [0, -26, 1], [0, 5, 1], [13, -3]]), "#e9dcb9", 2),
        federn([[-20, -23], [-20, -16.5], [-20.5, -10]].flatMap(([a, b]) => [q([[a, b + 1], [-12, b - 3], [-5, b + 1.4]]), q([[-a, b + 1], [12, b - 3], [5, b + 1.4]])]), 2.2 * k, { an: 0.7, ab: 0.7 })]
}
function universitaet() {
    const zz = zufall(37), o = [goldboden(GRUND, FARBE.gras, { zz, gras: 12 })], st = "#f3e3bd", rot = "#b5553d", p = raum(42, 220), W = 146, D = 90, F = vorn(p), S = seit(p, W)
    o.push(laubbaum(228, 184, 58, { farbe: "#749a49" }), laubbaum(254, 198, 70, { farbe: "#86a64c" }))
    // Two storeys, arcade below
    o.push(quader(p, [0, W], [0, D], 0, 68, st, { zz }))
    for (let i = 0; i < 7; i++) if (i !== 3) o.push(oeffnung(F, 10.4 + i * 20.86, 6.4, 0, 28, { farbe: INNEN, rahmen: 1.8 }), oeffnung(F, 10.4 + i * 20.86, 3.8, 41, 59))
    for (let i = 0; i < 4; i++) o.push(oeffnung(S, 12 + i * 22, 6, 0, 27, { farbe: INNEN, rahmen: 1.8, rfarbe: "#cdb992" }), oeffnung(S, 12 + i * 22, 3.8, 41, 59))
    o.push(gesims(p, [0, W], [0, D], 32), gesims(p, [0, W], [0, D], 65, ZIER, 5))
    // Flat hipped roof
    const e = 6, h = 69, r = 26, a = p(34, D / 2, h + r), b = p(W - 34, D / 2, h + r)
    o.push(dachhaut(b, b, p(W + e, D + e, h), p(W + e, -e, h), dunkler(rot, 0.3), { zz }), dachhaut(a, b, p(W + e, -e, h), p(-e, -e, h), rot, { zz }))
    const m = p(W / 2, D / 2, 88); o.push(kuppel(m[0], m[1], 45, 22, 54, KUPFER, st))
    // Central structure with gable and book
    const V = vorn(p, -9), q = [54, 92]
    o.push(quader(p, q, [-9, 0], 0, 72, heller(st, 0.35), {}), oeffnung(V, 73, 9.4, 0, 32, { rahmen: 3, farbe: "#6d3a22", w: 2 }), linien([[V(73, 0), V(73, 30)]], 1.7), gesims(p, q, [-9, 0], 38, ZIER, 3))
    const gb = p(q[1] + 3, -11, 71), gc = p(73, -11, 94); o.push(flaeche([p(73, 6, 94), gc, gb, p(q[1] + 3, 6, 71)], dunkler(rot, 0.12), 2), flaeche([p(q[0] - 3, -11, 71), gb, gc], ZIER, 2.4), kreis(...V(73, 79), 5, TINTE), kreis(...V(73, 79), 3, BORD), knauf(gc[0], gc[1] - 6, 3.4))
    const bu = V(73, 52); o.push(viereck(V, 73, 54.5, 14.5, 12, "#7e3a2c", 1.8), buch(bu[0], bu[1] - 1, 0.4))
    for (const u of [2, W - 2]) { const t = p(u, 2, 70); o.push(knauf(t[0], t[1] - 13, 3.2)) }
    o.push(flaeche([V(q[0] - 4, 0), V(q[1] + 4, 0), p(q[1] + 4, -18, 0), p(q[0] - 4, -18, 0)], heller(st, 0.4), 2), flaeche(feld(vorn(p, -18), q[0] - 4, q[1] + 4, -4, 0), "#c9b994", 2))
    // Large book on a plinth
    o.push(quader(raum(40, 252), [0, 32], [0, 18], 0, 17, "#ddd0b0", { zz, stein: 0.3, oben: true }), buch(60, 236, 0.86))
    return o
}

// ---- Fair hall: long hall with arches, diamond-pattern roof and flags
function messe() {
    const zz = zufall(41), o = [goldboden([[17, 212], [42, 182], [110, 163], [196, 167], [256, 184], [283, 210], [264, 236], [206, 254], [150, 274], [84, 264], [30, 242]], FARBE.erde, { zz, gras: 6 })], st = "#efe0ba", W = 186, D = 70, H = 80, R = 54, p = raum(24, 208), F = vorn(p), S = seit(p, W)
    // Right end with gable
    o.push(flaeche([S(0, 0), S(D, 0), S(D, H), S(D / 2, H + R), S(0, H)], schatten(st), 2.4), steine(auf(...feld(S, 0, D, 0, H)), zz, D, H, 0.2, "#5f5040"), oeffnung(S, D / 2, 16, 0, 52, { farbe: INNEN, rahmen: 3, rfarbe: "#c4b08c", w: 2 }), oeffnung(S, D / 2 - 10, 4.6, 68, 90, {}), oeffnung(S, D / 2 + 10, 4.6, 68, 90, {}), vieleck(scheibe(S, D / 2, 106, 6), GLAS), ring(eckig(scheibe(S, D / 2, 106, 6)), TINTE, 1.8))
    // Front with five arches
    o.push(flaeche(feld(F, 0, W, 0, H), st, 2.4), steine(auf(...feld(F, 0, W, 0, H)), zz, W, H, 0.12))
    const n = 5, t = W / n, ware = ["#c1392b", "#e2b34a", "#5f8b66", "#4c7ca3", "#d9812e"]
    for (let i = 0; i < n; i++) {
        const m = (i + 0.5) * t
        o.push(oeffnung(F, m, 13, 0, 54, { farbe: INNEN, rahmen: 3, w: 2 }))
        // Display in the arch
        o.push(flaeche(feld(F, m - 12, m + 12, 0, 13), "#b98352", 1.8), ...[-8, -2.6, 2.8, 8.2].map((x, j) => { const c = F(m + x, 15.5); return [kreis(c[0], c[1], 4.4, TINTE), kreis(c[0] - 0.3, c[1] - 0.3, 3, ware[(i + j) % 5])] }), linien([[F(m - 12, 7), F(m + 12, 7)]], 1.4))
    }
    o.push(gesims(p, [0, W], [0, D], 62, ZIER, 4))
    // Roof with diamond pattern
    const e = 4.5, k = e * R / (D / 2), raute = q => { const l = [], i2 = [], nx = 9, ny = 3; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const s = (i + 0.5) / nx, y = (j + 0.5) / ny, z = f => [q(s, y - 0.5 / ny * f), q(s + 0.5 / nx * f, y), q(s, y + 0.5 / ny * f), q(s - 0.5 / nx * f, y)]; l.push(z(0.94)); i2.push(z(0.42)) } return [form(l.map(x => eckig(x)).join(""), "#9b3f30"), form(i2.map(x => eckig(x)).join(""), "#f0dfae"), ring(l.map(x => eckig(x)).join(""), "#4d2018", 1.2)] }
    const A = p(-4, D / 2, H + R), B = p(W + 5, D / 2, H + R), C = p(W + 5, -e, H - k), E = p(-4, -e, H - k), G = p(W + 5, D + 1, H - 2)
    o.push(dachhaut(A, B, C, E, "#d9ab4a", { zz, dicht: 0.3, muster: raute, w: 2.8 }), linien([[C, B, G]], 7), linien([[C, B, G]], 3.2, "#f0dfae"), linien([[A, B]], 6.4), linien([[A, B]], 2.8, "#c9764f"))
    // Fabric strips on the pillars
    const bunt = [FARBE.rot, "#3f6d93", "#3f7a5c", "#6f4a86"]
    for (let i = 1; i < n; i++) o.push(stoffbahn(vorn(p, -3), i * t, 6.6, 62, 44, bunt[i - 1]))
    for (const [u, f] of [[3, FARBE.rot], [W / 2, FARBE.gold], [W - 1, "#3f6d93"]]) { const c = p(u, D / 2, H + R); o.push(fahne(c[0], c[1], 34, f, 28)) }
    // Goods in front
    o.push(fass(38, 240, 0.95), fass(56, 250, 0.95), kiste(76, 256, 24, 18), sack(122, 266, 0.8), sack(138, 270, 0.72, "#cfb27e"))
    return o
}

// Angular rock, light and dark fracture faces
const klotz = (pts, farbe, w = 3.2) => umriss(pts.map(p => [...p, 1]), farbe, w), HF = "#efe7d3", DF = "#5d5348"

// ---- Lighthouse: tall tower on cliffs, open fire
// Spray: many small puffs, first the ink, then the white
function gischt(pts, zz) {
    const l = abtasten(pts, false, 7).map(([x, y]) => [x + zz.um(1.6), y + zz.um(1.4), zz.von(2.2, 4.6)])
    return [form(l.map(q => kreisPfad(q[0], q[1], q[2] + 1.7, q[2] * 0.8 + 1.7)).join(""), TINTE), form(l.map(q => kreisPfad(q[0], q[1] - 0.3, q[2], q[2] * 0.8)).join(""), "#f8faf3"), federn(pts.slice(0, -1).map((a, i) => [[a[0] + 2, a[1] + 11], mitte([a[0] + 2, a[1] + 12.5], [pts[i + 1][0], pts[i + 1][1] + 12.5]), [pts[i + 1][0] - 5, pts[i + 1][1] + 11]]), 2.6, { farbe: "#eef5f0", an: 0.3 })]
}
function leuchtturm() {
    const zz = zufall(43), o = [goldboden([[17, 224], [40, 195], [104, 175], [196, 171], [258, 186], [283, 213], [263, 240], [204, 256], [150, 276], [82, 274], [30, 254]], FARBE.wasser, { zz, gras: 0 })], st = "#f1e6cc"
    o.push(wellen(26, 226, 2, 20), wellen(206, 236, 2, 18), wellen(40, 250, 2, 20), wellen(150, 266, 2, 20), wellen(238, 206, 2, 16))
    // Cliff
    const ek = l => l.map(p => [...p, 1])
    o.push(klotz([[40, 240], [50, 218], [62, 212], [68, 194], [94, 182], [150, 174], [204, 178], [228, 188], [234, 204], [250, 214], [240, 228], [206, 232], [182, 247], [146, 254], [112, 262], [68, 252]], "#cbbfa6"))
    o.push(vieleck([[150, 210], [178, 204], [206, 190], [227, 189], [233, 204], [249, 214], [239, 227], [205, 231], [181, 246], [148, 252], [158, 232]], DF, 0.8), vieleck([[41, 239], [51, 219], [63, 213], [78, 222], [70, 250]], HF), vieleck([[98, 208], [124, 212], [130, 232], [114, 260], [96, 258], [104, 234]], HF), vieleck([[69, 195], [94, 183], [150, 175], [204, 179], [226, 189], [206, 191], [178, 204], [150, 210], [98, 208]], "#b7c07e"))
    o.push(federn([ek([[69, 195], [98, 208], [150, 210], [178, 204], [206, 191], [226, 189]])], 2.8, { an: 0.6, ab: 0.5 }), federn([ek([[98, 208], [104, 234], [94, 257]]), ek([[124, 212], [130, 232], [114, 260]]), ek([[63, 213], [78, 222], [70, 250]]), ek([[78, 222], [84, 206]]), ek([[150, 210], [158, 232], [148, 252]]), ek([[178, 204], [186, 224], [182, 245]]), ek([[206, 191], [210, 212], [206, 231]])], 2.9, { an: 0.6, ab: 0.4 }))
    o.push(schraffur([[164, 212], [204, 196], [226, 192], [230, 206], [244, 214], [236, 224], [204, 228], [178, 244], [156, 248], [164, 232]], { winkel: 74, abstand: 7, w: 2 }))
    // Keeper's house
    const w = raum(166, 196); o.push(giebelhaus(w, 34, 40, 22, 26, { zz, wand: FARBE.wand, dach: FARBE.ziegel, reihe: 6, vorne: F => [oeffnung(F, 17, 5, 0, 16, { farbe: "#5b3a22" }), viereck(F, 17, 30, 3, 3.6)], seitlich: S => [viereck(S, 12, 12, 3, 4), viereck(S, 28, 12, 3, 4)] }))
    // Tower, slimmer towards the top
    const x = 124, y = 204, h = 104, u = 34, v = 22, k = 0.3, R = t => u + (v - u) * t ** 0.8, Y = t => y - h * t
    const rand = s => Array.from({ length: 13 }, (_, i) => [x + s * R(i / 12), Y(i / 12)]), bg = (t, n = 10, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => { const w = Math.PI * (1 - a - (b - a) * i / n); return [x + Math.cos(w) * R(t), Y(t) + Math.sin(w) * R(t) * k] })
    const rumpf = [...rand(-1).reverse(), ...bg(0), ...rand(1)]
    o.push(vieleck(rumpf, st))
    for (const [a, b] of [[0.3, 0.5], [0.7, 0.9]]) o.push(vieleck([...bg(a), ...bg(b).reverse()], "#b8442f"), linien([bg(a), bg(b)], 1.8))
    o.push(vieleck([...Array.from({ length: 13 }, (_, i) => [x + R(i / 12) * 0.28, Y(i / 12) + R(i / 12) * k * 0.94]).reverse(), ...bg(0, 6, 0.6, 1), ...rand(1)], "#4c3a30", 0.42), vieleck([...rand(-0.88), ...rand(-0.6).reverse()], "#fff8e6", 0.5))
    let d = ""
    for (let r = 1; r < 14; r++) for (let i = 0; i < 6; i++) { if (zz() > 0.34) continue; const t = r / 14.2, c = Math.PI * (0.95 - (i + (r % 2) / 2) / 6), e = c - 0.34, f = a => [x + Math.cos(a) * R(t), Y(t) + Math.sin(a) * R(t) * k]; if (e < 0.05) continue; const A = f(c), B = f(e); d += `M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}l0 -5` }
    o.push(ring(d, "#6d5a48", 1.3), ring(eckig(rumpf, false), TINTE, 2.8))
    o.push(tor(114, 213, 7.5, 26), ...[[116, 0.36], [120, 0.6], [117, 0.82]].map(([a, t]) => [form(`M${a - 3} ${Y(t) + 13}L${a - 3} ${Y(t) + 3}A3 3.4 0 0 1 ${a + 3} ${Y(t) + 3}L${a + 3} ${Y(t) + 13}Z`, INNEN), ring(`M${a - 3} ${Y(t) + 13}L${a - 3} ${Y(t) + 3}A3 3.4 0 0 1 ${a + 3} ${Y(t) + 3}L${a + 3} ${Y(t) + 13}Z`, TINTE, 1.4)]))
    // Glow, gallery and fire basket
    const s = Y(1), f = [x, s - 34]
    const strahl = []; for (let i = 0; i < 13; i++) { const a = Math.PI * (1.1 - i * 1.2 / 12), g = 41 + Math.sin(a) * 4, l = i % 2 ? 57 : 67; strahl.push([[f[0] + Math.cos(a) * g, f[1] - Math.sin(a) * g], [f[0] + Math.cos(a) * l * 1.08, f[1] - Math.sin(a) * l * 0.93]]) }
    o.push(federn(strahl, 8.6, { an: 0.9, ab: 0.25 }), federn(strahl.map(q => [mitte(q[0], q[1], 0.05), mitte(q[0], q[1], 0.92)]), 5, { farbe: "#edbb45", an: 0.9, ab: 0.2 }))
    const G = 29, platt = `M${x - G} ${s - 7}L${x - G} ${s}A${G} ${G * k} 0 0 0 ${x + G} ${s}L${x + G} ${s - 7}A${G} ${G * k} 0 0 1 ${x - G} ${s - 7}Z`
    o.push(form(`M${x - v} ${s + 9}L${x - G} ${s}L${x + G} ${s}L${x + v} ${s + 9}A${v} ${v * k} 0 0 1 ${x - v} ${s + 9}Z`, "#a08c70"), ring(`M${x - v} ${s + 9}L${x - G} ${s}M${x + G} ${s}L${x + v} ${s + 9}`, TINTE, 2.2), form(kreisPfad(x, s - 7, G, G * k), "#8a7a62"), ring(kreisPfad(x, s - 7, G, G * k), TINTE, 1.8))
    // Flame
    const fl = (g, dy) => [[-13, -12 - 0], [-17, -30], [-9, -42], [-10, -56, 1], [-1, -48], [3, -66, 1], [10, -48], [12, -54, 1], [16, -36], [13, -12]].map(q => [x + q[0] * g, s + dy + (q[1] + 12) * g, q[2]])
    o.push(umriss(fl(1.02, -17), "#dd6f2c", 2.8), fleck(fl(0.72, -17), "#f3b53f"), fleck(fl(0.4, -17), "#fdf0b8"))
    o.push(umriss([[x - 18, s - 26, 1], [x + 18, s - 26, 1], [x + 11, s - 8, 1], [x - 11, s - 8, 1]], "#5a4a40", 2.4), linien([[[x - 9, s - 25], [x - 6, s - 9]], [[x, s - 25], [x, s - 9]], [[x + 9, s - 25], [x + 6, s - 9]], [[x - 15, s - 18], [x + 15, s - 18]]], 1.8, "#c9b18a"))
    o.push(form(platt, heller(st, 0.2)), form(`M${x + G * 0.25} ${s - 7 + G * k * 0.96}L${x + G * 0.25} ${s + G * k * 0.96}A${G} ${G * k} 0 0 0 ${x + G} ${s}L${x + G} ${s - 7}Z`, "#6d5a48", 0.5), ring(platt, TINTE, 2.4))
    const gl = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [x + Math.cos(a) * G * 0.97, s - 7 + Math.sin(a) * G * k] })
    o.push(linien(gl.map(q => [q, [q[0], q[1] - 12]]), 2.2), linien([gl.map(q => [q[0], q[1] - 12])], 2.8))
    // Spray on the rocks
    o.push(gischt([[38, 238], [50, 247], [66, 253], [88, 261], [112, 263], [146, 256], [182, 249], [206, 233], [240, 229], [252, 214]], zz))
    return o
}

// ---- Mountain fortress: stronghold growing out of a steep rock. An arched bridge leads over from the gate rock.
function bergfeste() {
    const zz = zufall(47), o = [goldboden([[17, 222], [42, 192], [106, 171], [196, 169], [256, 186], [283, 211], [264, 237], [206, 252], [150, 274], [82, 272], [30, 252]], "#a9b180", { zz, gras: 10 })], st = "#e4d9c0", rot = "#a3453a", F1 = "#cbbfa6"
    o.push(tanne(246, 198, 44), tanne(262, 206, 50))
    o.push(turm(196, 118, 12, 60, { dach: rot, spitz: 40, wand: st, scharten: [[-0.2, 0.4]], fahne: FARBE.gold }))
    // Large rock with light surfaces on the left and shadow on the right
    o.push(klotz([[84, 262], [94, 238], [86, 216], [100, 196], [96, 170], [108, 152], [106, 130], [120, 118], [152, 108], [196, 106], [216, 114], [220, 138], [232, 152], [229, 178], [246, 192], [247, 214], [264, 226], [256, 238], [216, 246], [182, 258], [132, 268]], F1))
    o.push(vieleck([[158, 118], [216, 115], [219, 138], [231, 153], [228, 178], [245, 193], [246, 214], [262, 227], [255, 237], [216, 245], [182, 257], [158, 263], [168, 228], [152, 198], [166, 168], [150, 142]], DF, 0.82))
    o.push(vieleck([[108, 152], [106, 131], [120, 119], [136, 128], [130, 152], [118, 160]], HF), vieleck([[100, 196], [97, 171], [110, 154], [124, 168], [120, 194], [108, 204]], HF), vieleck([[94, 238], [88, 217], [102, 199], [116, 212], [110, 240], [98, 250]], HF), vieleck([[180, 150], [206, 142], [220, 140], [230, 153], [206, 160], [188, 166]], "#a5977f", 0.75), vieleck([[190, 204], [226, 180], [244, 194], [222, 204], [202, 216]], "#a5977f", 0.75))
    const k = l => l.map(p => [...p, 1])
    o.push(federn([k([[158, 118], [150, 142], [166, 168], [152, 198], [168, 228], [158, 263]]), k([[136, 128], [130, 152], [142, 178], [134, 206], [144, 232], [138, 264]])], 3.6, { an: 0.6, ab: 0.4 }))
    o.push(federn([k([[110, 154], [118, 160], [130, 152]]), k([[118, 160], [124, 168], [120, 194], [108, 204]]), k([[120, 194], [134, 206]]), k([[102, 199], [116, 212], [110, 240], [98, 250]]), k([[116, 212], [122, 236], [116, 262]]), k([[180, 150], [188, 166], [206, 160], [230, 153]]), k([[188, 166], [182, 190], [190, 204], [226, 180]]), k([[190, 204], [202, 216], [244, 194]]), k([[202, 216], [198, 236], [206, 246]]), k([[180, 122], [180, 150]]), k([[202, 122], [206, 142]]), k([[226, 206], [230, 226], [226, 241]])], 2.7, { an: 0.6, ab: 0.35 }))
    o.push(schraffur([[160, 128], [212, 122], [216, 138], [184, 148], [184, 190], [198, 218], [196, 246], [166, 256], [172, 228], [157, 198], [170, 168], [155, 142]], { winkel: 74, abstand: 7.5, w: 2.1 }), schraffur([[210, 164], [226, 160], [224, 178], [196, 198], [188, 188], [194, 170]], { winkel: 74, abstand: 7, w: 2 }), schraffur([[208, 220], [242, 200], [258, 228], [212, 242]], { winkel: 74, abstand: 7, w: 2 }))
    // Gate rock on the left
    o.push(klotz([[18, 252], [28, 228], [22, 210], [34, 198], [66, 194], [74, 206], [70, 226], [80, 244], [66, 258], [38, 262]], F1), vieleck([[52, 200], [66, 195], [73, 206], [69, 226], [79, 244], [66, 257], [50, 259], [56, 230]], DF, 0.75), vieleck([[23, 211], [34, 200], [46, 204], [42, 226], [30, 230]], HF), federn([k([[52, 202], [56, 230], [50, 259]]), k([[46, 204], [42, 226], [30, 230]]), k([[42, 226], [38, 258]])], 2.6, { an: 0.6, ab: 0.4 }), schraffur([[58, 204], [70, 204], [66, 228], [74, 244], [58, 254]], { winkel: 74, abstand: 6, w: 1.9 }))
    // Arched bridge
    const br = "M62 190L112 178L112 196L104 200A17 17 0 0 0 73 207L62 210Z"; o.push(form(br, st), ring(br, TINTE, 2.4), ring("M62 197L112 185", TINTE, 1.5), ring("M66 189L66 184M75 187L75 182M84 185L84 180M93 183L93 178", TINTE, 6.4), ring("M66 189L66 184M75 187L75 182M84 185L84 180M93 183L93 178", st, 3))
    o.push(turm(46, 202, 15, 48, { wand: st, dach: rot, spitz: 38, scharten: [[-0.1, 0.35]], fahne: FARBE.rot }), tor(45, 206, 6.6, 21))
    // Wall up the rock
    o.push(mauer([112, 188], [122, 146], 20, { wand: st, teilung: 9 }), turm(110, 190, 11, 34, { wand: st, scharten: [[-0.1, 0.5]] }))
    // Main tower with wooden battlement walk and steep roof
    const q = raum(137, 128), a = [0, 40], b = [0, 36]
    o.push(quader(q, a, b, 0, 58, st, { zz, stein: 0.34 }), oeffnung(vorn(q), 13, 3.4, 28, 42), oeffnung(vorn(q), 27, 3.4, 28, 42), oeffnung(seit(q, 40), 18, 3.4, 28, 42))
    const A = [-5, 45], B = [-5, 41]; o.push(quader(q, A, B, 52, 71, "#b58350", { w: 2.4, seite: "#6e4a2c" }))
    o.push(linien([...[1, 7, 13, 19, 25, 31, 37].map(i => [q(i, -5, 52), q(i, -5, 71)]), ...[2, 9, 16, 23, 30, 36].map(i => [q(45, i, 52), q(45, i, 71)])], 1.3), ...[5, 20, 35].map(i => viereck(vorn(q, -5), i, 63, 3, 3, INNEN, 1.3)), ...[8, 27].map(i => viereck(seit(q, 45), i, 63, 3, 3, INNEN, 1.3)), linien([[2, 10], [18, 26], [34, 40]].map(([i]) => [q(i, 0, 44), q(i, -5, 52)]), 3))
    o.push(helm(q, A, B, 71, 44, rot, { e: 4, reihen: [0.16, 0.32, 0.48, 0.64, 0.8] })); const sp = q(20, 18, 115); o.push(knauf(sp[0], sp[1] - 3, 3))
    // Curtain wall on the edge of the rock
    o.push(mauer([114, 138], [160, 152], 24, { wand: st }), mauer([160, 152], [218, 128], 24, { wand: st, schatten: true }))
    o.push(turm(114, 140, 11, 36, { wand: st, dach: rot, spitz: 26, scharten: [[-0.1, 0.5]] }), turm(218, 132, 12, 36, { wand: st }))
    for (const [x, y] of [[132, 137], [146, 141], [180, 137], [198, 129]]) o.push(linien([[[x, y - 5], [x, y + 3]]], 3.4))
    o.push(tanne(226, 250, 34), tanne(98, 270, 30), busch(118, 270, 9, "#668f4c"))
    return o
}

// ---- Hunting lodge: timber framing with green roof, large antlers, spruces
function hirschkopf(x, y, k) {
    const m = l => l.map(([a, b, c]) => [x + a * k, y + b * k, c]), seite = [[[4, -12], [11, -24], [25, -32], [35, -45], [35, -62]], [[11, -23], [9, -36], [14, -48]], [[23, -31], [23, -45], [29, -58]], [[32, -40], [43, -45], [50, -58]]], alle = [...seite, ...seite.map(l => l.map(([a, b]) => [-a, b]))].map(m), o = [], dick = [0, 4]
    for (const [w, f, ab] of [[11.4, TINTE, 0.5], [6.4, "#f8eed4", 0.18]]) { const l = f === TINTE ? alle : alle.map(q => [...q.slice(0, -1), mitte(q[q.length - 2], q[q.length - 1], 0.84)]); o.push(federn(l.filter((_, i) => dick.includes(i)), w * k * 1.1, { farbe: f, an: 0.9, ab }), federn(l.filter((_, i) => !dick.includes(i)), w * k, { farbe: f, an: 0.9, ab })) }
    const braun = "#a8713f"
    return [...o, ...[-1, 1].map(s => umriss(m([[7 * s, -8, 1], [15 * s, -15], [25 * s, -13, 1], [18 * s, -5], [8 * s, -2, 1]]), braun, 2.4)), umriss(m([[-9, -13], [0, -16], [9, -13], [11, -3], [6, 9], [6, 16], [0, 20], [-6, 16], [-6, 9], [-11, -3]]), braun, 2.8), fleck(m([[3, -14], [9, -11], [10, -3], [5, 9], [5, 16], [1, 18], [3, 4]]), "#4a2a14", 0.5), fleck(m([[-4.6, 9], [0, 7], [4.6, 9], [5, 15], [0, 18.6], [-5, 15]]), "#ead3a8"), fleck(m([[-3.4, 12], [0, 11], [3.4, 12], [0, 16]]), TINTE), kreis(x - 5.6 * k, y - 3 * k, 2.1 * k, TINTE), kreis(x + 5.6 * k, y - 3 * k, 2.1 * k, TINTE)]
}
function jagdschloss() {
    const zz = zufall(53), o = [goldboden(GRUND, FARBE.gras, { zz, gras: 16 })], gruen = "#64865f", p = raum(68, 236), w = 94, d = 98, h = 72, r = 72, wand = FARBE.wand
    o.push(tanne(54, 206, 128), tanne(36, 218, 94), tanne(236, 178, 126), tanne(258, 192, 102))
    // Stair tower at the back right
    o.push(turm(222, 204, 17, 86, { wand: "#e2d7bd", dach: gruen, spitz: 52, scharten: [[-0.2, 0.3], [0, 0.6]], fahne: FARBE.gold }))
    // Stone base, jettied timber framing above
    o.push(quader(p, [4, w - 2], [2, d], 0, 30, "#d9ccb0", { zz, stein: 0.42 }))
    const F0 = vorn(p, 2), S0 = seit(p, w - 2)
    o.push(oeffnung(F0, 47, 10, 0, 26, { rahmen: 3, farbe: "#5b3a22", w: 2 }), linien([[F0(47, 0), F0(47, 25)], [F0(38, 8), F0(56, 8)], [F0(38, 17), F0(56, 17)]], 1.5), oeffnung(F0, 19, 4.6, 8, 22), oeffnung(F0, 75, 4.6, 8, 22), ...[16, 40, 64, 86].map(v => oeffnung(S0, v, 4.4, 8, 22)))
    const og = (u, v, z = 0) => p(u, v, z + 28)
    o.push(giebelhaus(og, w, d, h - 28, r, { zz, wand, dach: gruen, traufe: 8, ort: "#d2a970", ortbreit: 7.6,
        seitlich: S => [balken([[S(0, 1), S(d, 1)], ...[0.2, 0.4, 0.6, 0.8].map(t => [S(d * t, 0), S(d * t, 44)]), [S(0, 22), S(d, 22)], [S(2, 2), S(17, 40)], [S(d - 2, 2), S(d - 17, 40)]], 3), ...[0.3, 0.5, 0.7].map(t => viereck(S, d * t, 28, 4.4, 7))],
        vorne: F => [balken([[F(0, 1), F(w, 1)], [F(1, 0), F(1, 44)], [F(w - 1, 0), F(w - 1, 44)], [F(0, 44), F(w, 44)], [F(26, 0), F(26, 44)], [F(68, 0), F(68, 44)], [F(2, 2), F(24, 42)], [F(w - 2, 2), F(70, 42)], [F(18, 71), F(76, 71)], [F(30, 44), F(30, 71)], [F(64, 44), F(64, 71)], [F(47, 71), F(47, 116)], [F(6, 46), F(28, 69)], [F(w - 6, 46), F(66, 69)]], 3.4), viereck(F, 38, 24, 6, 10), viereck(F, 56, 24, 6, 10), linien([[F(38, 14), F(38, 34)], [F(56, 14), F(56, 34)], [F(32, 24), F(44, 24)], [F(50, 24), F(62, 24)]], 1.3, ZIER), viereck(F, 47, 58, 7, 8), linien([[F(47, 50), F(47, 66)], [F(40, 58), F(54, 58)]], 1.3, ZIER)] }))
    const gi = p(w / 2, -8, h + r); o.push(hirschkopf(gi[0], gi[1] - 7, 1))
    // Small spruces in front, woodpile
    o.push(tanne(36, 252, 54), tanne(56, 264, 40))
    return o
}

// ---- Tithe barn: huge roof, large gate, sacks of grain
function zehntscheune() {
    const zz = zufall(59), o = [goldboden(GRUND, "#cdbf84", { zz, gras: 14 })], dach = "#a8643f", p = raum(50, 222), w = 118, d = 134, h = 42, r = 98, wand = "#eedfba"
    o.push(giebelhaus(p, w, d, h, r, { zz, wand, dach, traufe: 9, reihe: 8, ort: "#dcb880", ortbreit: 7.6,
        seitlich: S => [steine(auf(...feld(S, 0, d, 0, h)), zz, d, h, 0.4, "#5f5040"), ...[0.14, 0.38, 0.62, 0.86].map(t => quader(p, [w, w + 7], [d * t - 4, d * t + 4], 0, 25, "#d9ccb0", { w: 1.8, oben: true })), ...[0.26, 0.5, 0.74].map(t => viereck(S, d * t, 20, 2.4, 6, INNEN))],
        vorne: F => [vieleck(feld(F, 0, w, 0, 30), "#d9ccb0"), steine(auf(...feld(F, 0, w, 0, 30)), zz, w, 30, 0.45),
            balken([[F(0, 31), F(w, 31)], [F(17, 60), F(w - 17, 60)], [F(34, 89), F(w - 34, 89)], [F(w / 2, 60), F(w / 2, h + r)], [F(20, 31), F(20, 60)], [F(w - 20, 31), F(w - 20, 60)], [F(38, 60), F(38, 89)], [F(w - 38, 60), F(w - 38, 89)], [F(2, 33), F(20, 58)], [F(w - 2, 33), F(w - 20, 58)], [F(22, 62), F(37, 87)], [F(w - 22, 62), F(w - 37, 87)]], 3.6),
            // Gate with open leaves, grain behind it
            oeffnung(F, w / 2, 25, 0, 56, { rahmen: 4, rfarbe: "#c79b62", farbe: INNEN, w: 2.2 }), vieleck([F(35, 0), F(38, 14), F(48, 26), F(58, 31), F(69, 25), F(79, 13), F(81, 0)], "#e3b64c"), federn([[F(44, 6), F(50, 20)], [F(54, 6), F(57, 24)], [F(64, 6), F(62, 22)], [F(73, 5), F(69, 17)]], 2, { farbe: "#8c6420" }), linien([[F(35, 0), F(38, 14), F(48, 26), F(58, 31), F(69, 25), F(79, 13), F(81, 0)]], 1.8)] }))
    const flg = (a, b, v) => { const q = (s, z) => p(a + (b - a) * s, v * s, z); return [flaeche([q(0, 0), q(0, 40), q(0.5, 47), q(1, 50), q(1, 0)], "#b07f4a", 2.4), linien([[q(0.33, 0), q(0.33, 44)], [q(0.66, 0), q(0.66, 48)]], 1.5), linien([[q(0, 10), q(1, 10)], [q(0, 36), q(1, 40)]], 3.2)] }
    o.push(flg(34, 16, -20), flg(84, 106, -14))
    // Hatch in the gable
    o.push(viereck(vorn(p), w / 2, 76, 8, 10, INNEN, 2))
    // Dormers and stork's nest
    for (const v of [26, 78]) o.push(gaube(p, w, h, r, v, 26, 74, 13, 13, dach, "#c9b18a"))
    const n = p(w / 2, d - 8, h + r); o.push(umriss([[n[0] - 13, n[1] - 9, 1], [n[0] + 13, n[1] - 10, 1], [n[0] + 8, n[1], 1], [n[0] - 8, n[1] + 1, 1]], "#9a7444", 2.2), linien([[[n[0] - 14, n[1] - 5], [n[0] + 12, n[1] - 8]], [[n[0] - 11, n[1] - 10], [n[0] + 14, n[1] - 4]]], 1.6))
    o.push(linien([[[n[0] - 2, n[1] - 10], [n[0] - 2, n[1] - 20]], [[n[0] + 2, n[1] - 10], [n[0] + 2, n[1] - 20]]], 1.8, "#b4322a"), umriss([[n[0] - 9, n[1] - 27], [n[0] - 4, n[1] - 32], [n[0] - 7, n[1] - 42, 1], [n[0] - 3, n[1] - 45], [n[0], n[1] - 41], [n[0] + 2, n[1] - 32], [n[0] + 14, n[1] - 25, 1], [n[0] + 4, n[1] - 19]], "#fbf6e6", 2), fleck([[n[0] + 4, n[1] - 27], [n[0] + 14, n[1] - 25], [n[0] + 5, n[1] - 21]], TINTE), umriss([[n[0] - 6, n[1] - 43, 1], [n[0] - 20, n[1] - 38, 1], [n[0] - 6, n[1] - 40, 1]], "#c1392b", 1.4))
    // Sacks
    o.push(sack(30, 238, 0.86), sack(50, 256, 1, "#cfb27e"), sack(32, 260, 0.96), sack(146, 268, 0.92), sack(166, 263, 0.8, "#cfb27e"))
    return o
}

// ---- Mint: defiant stone house, smoking chimney, large coin, chest
function muenzbild(x, y, r) {
    const o = [kreis(x + 2.4, y + 2.2, r + 1.4, TINTE), kreis(x + 2, y + 1.6, r - 0.4, "#a8720f"), kreis(x, y, r + 1.2, TINTE), kreis(x, y, r - 1, "#efc044"), ring(kreisPfad(x, y, r * 0.74), "#94640c", 2.2)]
    const k = r / 22; o.push(umriss([[-9, 7, 1], [-11, -7, 1], [-5, -1, 1], [0, -10, 1], [5, -1, 1], [11, -7, 1], [9, 7, 1]].map(([a, b, c]) => [x + a * k, y + b * k, c]), "#7c4f0c", 0.8), fleck([[-15, -8], [-8, -15], [0, -18], [-9, -12]].map(([a, b]) => [x + a * k * 1.1, y + b * k * 1.1]), "#fff6d0", 0.9))
    return o
}
function truhe(x, y, k = 1) {
    const q = raum(x, y, k), w = 40, d = 24, h = 18, o = [], holz = "#8f5c33"
    o.push(flaeche([q(0, d, h), q(w, d, h), q(w, d + 9, h + 20), q(0, d + 9, h + 20)], "#6b4226", 2.4), linien([[q(8, d, h), q(8, d + 9, h + 20)], [q(w - 8, d, h), q(w - 8, d + 9, h + 20)]], 2.6, "#c9a24a"), vieleck([q(0, 0, h), q(w, 0, h), q(w, d, h), q(0, d, h)], INNEN))
    const g = [q(2, 3, h), q(6, 14, h + 9), q(18, 14, h + 15), q(30, 13, h + 11), q(w - 2, 8, h + 1), q(w - 3, 2, h)]; o.push(umriss(g, "#efc044", 2.2))
    for (const [a, b, c] of [[9, 4, 3], [17, 6, 8], [26, 6, 5], [33, 4, 2], [21, 3, 2], [13, 10, 10], [25, 10, 11]]) { const m = q(a, b, h + c); o.push(form(kreisPfad(m[0], m[1], 4.4 * k, 2.6 * k), "#f7d871"), ring(kreisPfad(m[0], m[1], 4.4 * k, 2.6 * k), "#8a5c0c", 1.4)) }
    o.push(flaeche(feld(vorn(q), 0, w, 0, h), holz, 2.4), flaeche(feld(seit(q, w), 0, d, 0, h), dunkler(holz, 0.38), 2.4))
    for (const u of [8, w - 8]) o.push(flaeche(feld(vorn(q), u - 2.2, u + 2.2, 0, h), "#c9a24a", 1.4))
    o.push(viereck(vorn(q), w / 2, h - 6, 3.6, 4.4, "#e6b43c", 1.6), linien([[q(w, 0, h - 1), q(w, d, h - 1)]], 1.6, "#c9a24a"))
    return o
}
function muenze() {
    const zz = zufall(61), o = [goldboden(GRUND, "#cbbf96", { zz, gras: 10 })], st = "#d3cab5", dach = "#6b6660", p = raum(42, 222), w = 126, d = 94, h = 70, F = vorn(p), S = seit(p, w)
    // Chimney at the back with thick smoke
    const c = raum(176, 172), qualm = [[186, 60], [172, 52], [174, 38], [188, 34], [190, 22], [206, 14], [222, 20], [236, 14], [252, 24], [250, 38], [236, 44], [222, 40], [214, 50], [204, 60]]
    o.push(umriss(qualm.map(q => [q[0] + 8, q[1] + 3]), "#d9d3c6", 2.6), fleck([[206, 57], [216, 45], [232, 37], [250, 39], [258, 31], [255, 41], [236, 46], [222, 58]], "#7b7468", 0.55), federn([[[194, 43], [202, 37], [210, 43]], [[214, 27], [224, 23], [232, 31]], [[238, 25], [248, 23], [252, 31]]], 2, { an: 0.4, ab: 0.4 }))
    o.push(quader(c, [0, 30], [0, 27], 0, 112, "#cd8a6a", { zz, stein: 0.42, fuge: "#7d3f2b" }), quader(c, [-3, 33], [-3, 30], 96, 104, ZIER, { w: 2 }), flaeche([c(2, 2, 112), c(28, 2, 112), c(28, 25, 112), c(2, 25, 112)], INNEN, 2))
    // Walls with corner stones
    o.push(quader(p, [0, w], [0, d], 0, h, st, { zz, stein: 0.42 }))
    const eck = (G, x, s, f) => { const l = []; for (let i = 0; i < 6; i++) { const b = i % 2 ? 7 : 12; l.push(flaeche(feld(G, s > 0 ? x : x - b, s > 0 ? x + b : x, i * 11.6, i * 11.6 + 11.6), f, 1.6)) } return l }
    o.push(eck(F, 0, 1, "#f0e8d2"), eck(F, w, -1, "#f0e8d2"), eck(S, 0, 1, "#b3a48a"), eck(S, d, -1, "#b3a48a"))
    const gitter = (G, m, z, b, k) => [viereck(G, m, z, b, k, "#241d1c", 2), linien([[G(m - b / 3, z - k), G(m - b / 3, z + k)], [G(m + b / 3, z - k), G(m + b / 3, z + k)], [G(m - b, z), G(m + b, z)]], 1.5, "#c4b79c")]
    o.push(gitter(F, 28, 34, 8.6, 11), gitter(F, 98, 34, 8.6, 11), gitter(S, 30, 34, 8.4, 11), gitter(S, 64, 34, 8.4, 11))
    // Iron-studded gate
    o.push(oeffnung(F, 63, 14, 0, 42, { rahmen: 5, rfarbe: "#f0e8d2", farbe: "#7a4d2b", w: 2.2 }), linien([[F(49, 10), F(77, 10)], [F(49, 25), F(77, 25)]], 3.6), linien([[F(63, 0), F(63, 42)]], 1.8), ...[53, 58, 68, 73].flatMap(u => [10, 25].map(z => kreis(...F(u, z), 1.3, "#d9c79c"))))
    // Heavy hipped roof
    const e = 7, r = 44, a = p(w / 2 - 16, d / 2, h + r), b = p(w / 2 + 16, d / 2, h + r)
    o.push(gesims(p, [0, w], [0, d], h - 4, "#e6dcc4", 5), dachhaut(b, b, p(w + e, d + e, h), p(w + e, -e, h), dunkler(dach, 0.3), { zz }), dachhaut(a, b, p(w + e, -e, h), p(-e, -e, h), dach, { zz, dicht: 0.7 }), knauf(a[0], a[1] - 6), knauf(b[0], b[1] - 6))
    // Wall dormer gable with the large coin
    const V = vorn(p, -5), gb = bogen(V, 63, 32, h - 12, h + 48)
    const bo = Array.from({ length: 9 }, (_, i) => { const c = Math.PI * (0.56 - i * 0.07), u = 63 + 32 * Math.cos(c), z = h + 16 + 32 * Math.sin(c); return [V(u, z), p(u, Math.min(d / 2, (z - h) * 1.22 - e), z)] }), haut = [...bo.map(q => q[0]), V(95, h - 12), p(95, -5, h), ...bo.map(q => q[1]).reverse()]
    o.push(flaeche(haut, "#8b857c", 2.2), linien([2, 4, 6].map(i => bo[i]), 1.5, "#4a4540"), flaeche(gb, "#7a3329", 2.6), linien([gb], 7.4), linien([gb], 3.8, "#fbf4df"), gesims(p, [30, 96], [-5, -4], h - 14, "#fbf4df", 5, 0))
    const m = V(63, h + 17); o.push(muenzbild(m[0], m[1], 21.5))
    // Chest and coin stacks
    o.push(truhe(46, 254, 1.04), stapel(34, 250, 3), stapel(106, 269, 4), stapel(125, 271, 2))
    return o
}

// ---- Town hall: stepped gable, clock, outside staircase and bell tower
function uhr(F, m, h, r) {
    const z = (g, l) => F(m + Math.sin(g * Math.PI / 180) * r * l, h + Math.cos(g * Math.PI / 180) * r * l)
    return [vieleck(scheibe(F, m, h, r + 4.4), BORD), ring(eckig(scheibe(F, m, h, r + 4.4)), TINTE, 2), vieleck(scheibe(F, m, h, r), "#fdf7e6"), ring(eckig(scheibe(F, m, h, r)), TINTE, 1.8), linien(Array.from({ length: 12 }, (_, i) => [z(i * 30, 0.78), z(i * 30, 0.92)]), 1.8), linien([[z(0, 0), z(305, 0.5)]], 3), linien([[z(180, 0.12), z(0, 0.74)]], 2.4), kreis(...F(m, h), 2, "#b4322a")]
}
function rathaus() {
    const zz = zufall(67), o = [goldboden(GRUND, "#d9c597", { zz, gras: 6 })], w = 120, d = 104, h = 86, r = 68, n = 5, p = raum(44, 226), F = vorn(p), S = seit(p, w), dach = "#4f6f86"
    o.push(laubbaum(238, 196, 72, { farbe: "#749a49" }))
    // Side and roof
    o.push(flaeche(feld(S, 0, d, 0, h), schatten(BACKSTEIN), 2.4), steine(auf(...feld(S, 0, d, 0, h)), zz, d, h, 0.3, "#4f2a1f"))
    for (let i = 0; i < 4; i++) { const v = 14 + i * 25.4; o.push(oeffnung(S, v, 6.6, 4, 31, { rahmen: 2.4, rfarbe: "#c4b08c", farbe: INNEN }), oeffnung(S, v, 5.4, 45, 71, { spitz: true, rahmen: 2.4, rfarbe: "#c4b08c" }), linien([[S(v, 45), S(v, 69)]], 1.3, "#c4b08c")) }
    o.push(gesims(p, [w, w], [0, d], 36, ZIER, 4, 1))
    const R = r - 8, e = 6; o.push(vieleck(feld(S, 0, d, h - 7, h), TINTE, 0.4), dachhaut(p(w / 2, 5, h + R), p(w / 2, d + 4, h + R), p(w + e, d + 4, h - 6), p(w + e, 5, h - 6), dach, { zz }))
    for (const v of [22, 62]) o.push(gaube(p, w, h, R, v, 21, h + 14, 10, 11, "#b5553d", "#dccaa2"))
    // Bell tower on the ridge
    const g = 58, k = h + R - 8, tu = [w / 2 - 11, w / 2 + 11], tv = [g - 11, g + 11]
    o.push(quader(p, tu, tv, k, k + 12, "#e9dcb9", { w: 2 }), quader(p, tu, tv, k + 12, k + 34, "#e9dcb9", { w: 2 }))
    for (const [G, m] of [[vorn(p, tv[0]), w / 2], [seit(p, tu[1]), g]]) { o.push(oeffnung(G, m, 7.4, k + 13, k + 32, { farbe: "#4a3b33" })); const c = G(m, k + 23); o.push(umriss([[c[0] - 5.4, c[1] + 5, 1], [c[0] - 3.4, c[1] - 1], [c[0], c[1] - 6], [c[0] + 3.4, c[1] - 1], [c[0] + 5.4, c[1] + 5, 1]], BORD, 1.6)) }
    o.push(gesims(p, tu, tv, k + 33, ZIER, 3), helm(p, tu, tv, k + 36, 31, KUPFER, { e: 4.5 }))
    const sp = p(w / 2, g, k + 66); o.push(fahne(sp[0], sp[1], 16, FARBE.rot, 22))
    // Stepped gable
    const dx = w / 2 / (n + 0.6), s = r / n, t = 7, vor = [[0, h]]
    for (let i = 0; i < n; i++) vor.push([i * dx, h + (i + 1) * s], [(i + 1) * dx, h + (i + 1) * s])
    for (let i = 0; i < n; i++) { const x = w - i * dx, a = h + i * s; o.push(flaeche([p(x, 0, a), p(x, t, a), p(x, t, a + s), p(x, 0, a + s)], dunkler(BACKSTEIN, 0.42), 1.8)) }
    const links = vor.map(q => F(...q)), rechts = vor.slice().reverse().map(q => F(w - q[0], q[1])), um = [F(0, 0), ...links, ...rechts, F(w, 0)]
    for (let i = 0; i < n; i++) { const y = h + (i + 1) * s; for (const [a, b] of i === n - 1 ? [[i * dx, w - i * dx]] : [[i * dx, (i + 1) * dx], [w - (i + 1) * dx, w - i * dx]]) o.push(flaeche([p(a, 0, y), p(b, 0, y), p(b, t, y), p(a, t, y)], "#fbf4df", 1.8)) }
    o.push(vieleck(um, BACKSTEIN), steine(auf(F(0, h), F(w, h), F(w, 0), F(0, 0)), zz, w, h, 0.26, "#7d3b28"), steine(auf(F(30, h + 50), F(w - 30, h + 50), F(w - 30, h), F(30, h)), zz, 60, 50, 0.3, "#7d3b28"), ring(eckig(um), TINTE, 2.6))
    for (let i = 0; i < n; i++) { const y = h + (i + 1) * s; for (const [a, b] of i === n - 1 ? [[i * dx, w - i * dx]] : [[i * dx, (i + 1) * dx], [w - (i + 1) * dx, w - i * dx]]) o.push(flaeche(feld(F, a - 1, b + 1, y - 3.6, y + 0.6), "#fbf4df", 1.6)) }
    o.push(uhr(F, w / 2, h + 29, 17), knauf(F(w / 2, 0)[0], F(w / 2, h + r)[1] - 8, 3.4), gesims(p, [0, w], [0, 1], h - 2, ZIER, 4, 1), gesims(p, [0, w], [0, 1], 40, ZIER, 4, 1))
    for (let i = 0; i < 5; i++) o.push(oeffnung(F, 14 + i * 23, 6.4, 49, 78, { spitz: true, rahmen: 2.8 }), linien([[F(14 + i * 23, 49), F(14 + i * 23, 76)]], 1.5, ZIER))
    // Arcades, portal and outside staircase
    for (const u of [15, 105]) o.push(oeffnung(F, u, 8.4, 0, 31, { rahmen: 2.6, farbe: INNEN }))
    o.push(oeffnung(F, 60, 13, 18, 44, { rahmen: 4, farbe: "#6d3a22", w: 2.2 }), linien([[F(60, 18), F(60, 44)]], 1.7), linien([[F(47, 26), F(73, 26)]], 1.5))
    const a = 34, b = 86, n2 = 6, hs = 21 / n2, tr = 5, z0 = -9
    o.push(flaeche([p(a, z0, 21), p(b, z0, 21), p(b, 0, 21), p(a, 0, 21)], "#fbf4df", 1.6), vieleck([p(b, 0, 0), p(b, 0, 21), p(b, z0, 21), ...Array.from({ length: n2 }, (_, i) => [p(b, z0 - i * tr, 21 - (i + 1) * hs), p(b, z0 - (i + 1) * tr, 21 - (i + 1) * hs)]).flat()], "#9a866a"), ring(eckig([p(b, 0, 0), p(b, 0, 21), p(b, z0, 21), ...Array.from({ length: n2 - 1 }, (_, i) => [p(b, z0 - i * tr, 21 - (i + 1) * hs), p(b, z0 - (i + 1) * tr, 21 - (i + 1) * hs)]).flat(), p(b, z0 - (n2 - 1) * tr, 0)]), TINTE, 2))
    for (let i = 0; i < n2; i++) { const v = z0 - i * tr, y = 21 - i * hs; o.push(flaeche(feld(vorn(p, v), a, b, y - hs, y), "#cdbd9b", 1.5)); if (i < n2 - 1) o.push(flaeche([p(a, v - tr, y - hs), p(b, v - tr, y - hs), p(b, v, y - hs), p(a, v, y - hs)], "#fbf4df", 1.5)) }
    // Two posts with knobs
    for (const u of [a - 5, b]) { const v = z0 - (n2 - 1) * tr, c = p(u + 2.5, v - 2, 16); o.push(quader(p, [u, u + 5], [v - 4, v + 1], 0, 13, ZIER, { w: 1.8, oben: true }), knauf(c[0], c[1] - 1, 3)) }
    return o
}

// Shrinking relative to the foot: [scale, x, y]
const PASS = { leuchtturm: [0.97, 4, 11], bergfeste: [0.95, 8, 13], rathaus: [0.95, 7, 15] }

export const WERKE = { dom, universitaet, messe, leuchtturm, bergfeste, jagdschloss, zehntscheune, muenze, rathaus }

// Ground patch at full size, the building on top
const bild = n => { const [grund, ...rest] = WERKE[n](), [k, x, y] = PASS[n] || [1, 0, 0]; return [grund, gruppe(rest.flat(9), `translate(${x} ${y}) scale(${k})`)] }

if (process.argv[1].endsWith("bauten-werke.mjs")) {
    const nur = process.argv.slice(2), namen = Object.keys(WERKE).filter(n => !nur.length || nur.includes(n)), N = 3
    for (const n of namen) sichern(join(TMP, `werk-${n}.svg`), svg(300, 300, bild(n)))
    rastern(namen.map(n => ({ svg: join(TMP, `werk-${n}.svg`), png: join(TMP, `werk-${n}.png`), w: 300 * N, h: 300 * N })))
    for (const n of namen) pngSchreiben(join(ART, "bauten", n + ".png"), hof(aquarell(pngLesen(join(TMP, `werk-${n}.png`)), N, { seed: n.length * 7 + 3 })))
}
