// Base construction: components for the cross-section image of Post 9. Extends szenenbau.mjs with small rooms with an open front and their furnishings.
//
//   const R = zimmer("werkstatt", [562, 324, 424, 256])   doll's house: front edge equals the box, own camera
//   R.P(x, y, q)       sheet point. x in metres from the room centre, y height, q distance from the back wall (0 back, 3 front)
//   R.C(x, y, q, …)    drawing place (blatt2) at this spot, unit one centimetre
//   R.kiste({ x, q, y, b, h, t, farbe, auf })   cuboid, q is its back side
//   schale(R, …)       walls, ceiling, floor. Then come the furnishings from back to front
import * as S from "./szenenbau.mjs"
export const { F, L, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, glatt, textur, klecks, zacken, zug, streifen, huelle, linienzug, kiste2, reihe, klemme, mix, auf2, beschnitten, blatt2, teil, schlauch, satz, dampf, laterne, becher, kerze, mensch, schatten } = S

export const n1 = v => Math.round(v * 10) / 10
export const zug2 = l => l.map(p => eckig(p, false)).join("")          // many polylines in one path
export const bogen = (x, y, rx, ry, a, b, n = 16) => reihe(n + 1, i => { const g = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(g) * rx, y + Math.sin(g) * ry] })
export const M0 = L.stimmung({ dunst: "#D8D4BE", licht: "#FFF0C2", schatten: "#46525A", himmel: "#C9D6CB", sonne: [-0.5, 0.78, -0.4] })

// ---- Rooms

export function zimmer(id, [x, y, w, h], { slab = 30, auge = 2.3, s0 = 74, s1 = 56, tief = 3 } = {}) {
    const f = tief / (1 / s1 - 1 / s0), Z0 = f / s0, Z1 = f / s1, K = L.kamera({ cx: x + w / 2, horizont: y + h - slab - s0 * auge, f, auge, sicht: 1e9 })
    K.fern = () => 0
    const R = { id, box: [x, y, w, h], K, M: M0, tief, B: w / s0 / 2, H: (h - slab) / s0, Z0, Z1, vorn: y + h - slab }
    R.P = (a, b, q = 0) => K.p(a, b, Z1 - q)
    R.mass = q => K.mass(Z1 - q)
    R.C = (a, b, q = 0, mehr = {}) => { const p = R.P(a, b, q); return blatt2(R.M, p[0], p[1], R.mass(q) / 100 * (mehr.gross || 1), { w: 1.9, strich: 0.45, ...mehr }) }
    R.kiste = ({ x: a, q = 0, y: v = 0, b, h: hh, t, ...mehr }) => L.quader(K, R.M, { x: a, y: v, z: Z1 - q - t / 2, b, h: hh, t, w: 2, schmutz: 0.2, ...mehr })
    R.rohr = (a, b, r, mehr = {}) => L.rohr(K, R.M, [a[0], a[1], Z1 - (a[2] || 0)], [b[0], b[1], Z1 - (b[2] || 0)], r, mehr.r1 === undefined ? r : mehr.r1, { w: 2, n: 18, abstand: 4, ...mehr })
    R.ort = (a, q, mehr = {}) => ({ x: a, z: Z1 - q, w: 1.8, ...mehr })
    R.linie = (pts, wi = 2, farbe, o) => linie(eckig(pts.map(p => R.P(...p)), false), wi, farbe, o)
    // Wall planes: E(a, b) → sheet point, plus dimensions
    R.wand = {
        hinten: [(a, b) => R.P(-R.B + a, b, 0), 2 * R.B, R.H], links: [(a, b) => R.P(-R.B, b, tief - a), tief, R.H], rechts: [(a, b) => R.P(R.B, b, a), tief, R.H],
        boden: [(a, b) => R.P(-R.B + a, 0, b), 2 * R.B, tief], decke: [(a, b) => R.P(-R.B + a, R.H, b), 2 * R.B, tief]
    }
    R.rahmen = [[x, y], [x + w, y], [x + w, y + h - slab], [x, y + h - slab]]
    return R
}
const rand4 = ([E, l, h], a0 = 0, b0 = 0, a1 = l, b1 = h) => [E(a0, b0), E(a1, b0), E(a1, b1), E(a0, b1)]

// ---- Surfaces. Each paints a panel a0…a1, b0…b1 of a wall

const tinteAuf = 0.55
export function ziegel(W, r, farbe, hell, { a0 = 0, b0 = 0, a1 = W[1], b1 = W[2], l = 0.34, h = 0.125, dichte = 0.8, bunt = 0.3, o = tinteAuf } = {}) {
    const [E] = W, dun = [], hel = []; let ink = ""
    for (let j = 0; b0 + j * h < b1 - 0.02; j++) {
        const y0 = b0 + j * h, y1 = Math.min(b1, y0 + h)
        for (let a = a0 - (j % 2 ? l / 2 : 0); a < a1; a += l) {
            const u = Math.max(a0, a), v = Math.min(a1, a + l); if (v - u < 0.05) continue
            const q = r(); if (q < bunt * 0.5) dun.push([E(u, y0), E(v, y0), E(v, y1), E(u, y1)]); else if (q < bunt) hel.push([E(u, y0), E(v, y0), E(v, y1), E(u, y1)])
            if (r() < dichte) ink += linienzug([E(v, y0), E(v, y1)])
            if (r() < dichte) ink += linienzug([E(u, y1), E(v, y1)])
        }
    }
    return (dun.length ? voll(dun, dunkler(farbe, 0.16), 0.75) : "") + (hel.length ? voll(hel, heller(farbe, 0.2), 0.75) : "") + linie(ink, 1.1, F.tinte, o)
}
export function kacheln(W, r, farbe, { a0 = 0, b0 = 0, a1 = W[1], b1 = W[2], s = 0.24, fehlt = 0.03, bunt = 0.16, o = 0.42, zwei = null } = {}) {
    const [E] = W, a = [], b = [], c = [], z = []; let ink = ""
    for (let i = 0; a0 + i * s < a1 - 0.01; i++) for (let j = 0; b0 + j * s < b1 - 0.01; j++) { const u = a0 + i * s, v = b0 + j * s, p = [E(u, v), E(Math.min(a1, u + s), v), E(Math.min(a1, u + s), Math.min(b1, v + s)), E(u, Math.min(b1, v + s))], q = r(); if (q < fehlt) c.push(p); else if (zwei && (i + j) % 2) z.push(p); else if (q < fehlt + bunt / 2) a.push(p); else if (q < fehlt + bunt) b.push(p) }
    for (let i = 0; a0 + i * s < a1 + 0.01; i++) ink += linienzug([E(a0 + i * s, b0), E(a0 + i * s, b1)])
    for (let j = 0; b0 + j * s < b1 + 0.01; j++) ink += linienzug([E(a0, b0 + j * s), E(a1, b0 + j * s)])
    return (z.length ? voll(z, zwei) : "") + (a.length ? voll(a, dunkler(farbe, 0.12)) : "") + (b.length ? voll(b, heller(farbe, 0.3)) : "") + (c.length ? voll(c, "#8E8672") : "") + linie(ink, 1, F.tinte, o)
}
// Boards: laengs = vertical on the wall, on the floor from front to back
export function bretter(W, r, farbe, { a0 = 0, b0 = 0, a1 = W[1], b1 = W[2], breit = 0.26, quer = false, bunt = 0.5, o = 0.6 } = {}) {
    const E = quer ? (a, b) => W[0](b, a) : W[0], [u0, u1, v0, v1] = quer ? [b0, b1, a0, a1] : [a0, a1, b0, b1], dun = [], hel = []; let ink = "", mas = "", nagel = ""
    for (let u = u0; u < u1 - 0.01; u += breit) {
        const w = Math.min(u1, u + breit), q = r(), p = [E(u, v0), E(w, v0), E(w, v1), E(u, v1)]; if (q < bunt / 2) dun.push(p); else if (q < bunt) hel.push(p)
        ink += linienzug([E(w, v0), E(w, v1)])
        let v = v0 + (v1 - v0) * r.von(0.2, 0.9); if (v1 - v0 > 1.2 && r() < 0.6) { ink += linienzug([E(u, v), E(w, v)]); nagel += [0.25, 0.75].map(t => kreisPfad(...E(mix(u, w, t), v + 0.05), 0.9)).join("") }
        for (let i = 0; i < 2; i++) { v = v0 + (v1 - v0) * r(); const t = r.von(0.2, 0.8), k = r.von(0.15, 0.5); mas += zug(E(mix(u, w, t), v), E(mix(u, w, t), Math.min(v1, v + k * (v1 - v0))), 0.8, r.um(2)) }
    }
    return (dun.length ? voll(dun, dunkler(farbe, 0.13)) : "") + (hel.length ? voll(hel, heller(farbe, 0.13)) : "") + form(mas, F.tinte, 0.4) + linie(ink, 1.2, F.tinte, o) + form(nagel, F.tinte, 0.7)
}
// Board-marked concrete: joints, tie holes, cracks, water streaks
export function schalbeton(W, r, farbe, { risse = 2, fahnen = 3, fugen = true, feld = 1.4 } = {}) {
    const [E, l, h] = W; let ink = "", loch = "", ri = "", fa = []
    if (fugen) { for (let b = 0.95; b < h - 0.1; b += 0.95) ink += linienzug([E(0, b), E(l, b)]); for (let a = feld * 0.7; a < l - 0.1; a += feld) ink += linienzug([E(a, 0), E(a, h)]); for (let a = feld * 0.7 - feld / 2; a < l; a += feld) for (let b = 0.45; b < h; b += 0.95) loch += kreisPfad(...E(klemme(a, 0.06, l - 0.06), b), 1.4) }
    for (let i = 0; i < risse; i++) { let a = l * r(), b = h * r.von(0.3, 1), pts = [E(a, b)]; const n = 5 + Math.floor(r() * 5), dx = r.um(0.2); for (let k = 0; k < n; k++) { a = klemme(a + dx + r.um(0.16), 0, l); b = klemme(b - r.von(0.06, 0.24), 0, h); pts.push(E(a, b)); if (r() < 0.3) ri += linienzug([E(a, b), E(klemme(a + r.um(0.3), 0, l), klemme(b - r.von(0, 0.2), 0, h))]) } ri += linienzug(pts) }
    for (let i = 0; i < fahnen; i++) { const a = l * r.von(0.04, 0.96), k = r.von(0.4, 1.5), b = r.von(0.04, 0.16); fa.push([E(Math.max(0, a - b), h), E(Math.min(l, a + b), h), E(Math.min(l, a + b * 0.4), h - k * 0.7), E(a, h - k), E(Math.max(0, a - b * 0.5), h - k * 0.6)]) }
    return (fa.length ? voll(fa, dunkler(farbe, 0.28), 0.5) : "") + linie(ink, 1.1, F.tinte, 0.35) + form(loch, F.tinte, 0.55) + linie(ri, 1.3, F.tinte, 0.75)
}
// Raw rock: large facets
export function felswand(W, r, farbe) {
    const [E, l, h] = W, hel = [], dun = []; let ink = ""
    for (let i = 0; i < Math.round(l * h * 1.7); i++) { const a = l * r(), b = h * r(), s = r.von(0.16, 0.42), n = 5, p = reihe(n, k => { const g = k / n * 6.28 + r(); return E(klemme(a + Math.cos(g) * s, 0, l), klemme(b + Math.sin(g) * s * 0.7, 0, h)) }); (r() < 0.5 ? hel : dun).push(p); ink += linienzug(p.slice(0, 3)) }
    return voll(dun, dunkler(farbe, 0.14), 0.7) + voll(hel, heller(farbe, 0.18), 0.6) + linie(ink, 1.3, F.tinte, 0.55)
}

// Paint the room. art/sockelArt/bodenArt: "beton" | "ziegel" | "kacheln" | "bretter" | "fels" | "glatt". alt: 0 well kept … 1 decayed
export function schale(R, { wand = F.beton, art = "beton", sockel = null, sockelArt = "glatt", sockelH = 1.05, leiste = null, decke = "#8F897B", deckeArt = "beton", boden = "#A79F8E", bodenArt = "beton", bodenQuer = false, bodenZwei = null, bodenS, alt = 0.6, hell = 0.5, saat = 1 } = {}) {
    const M = R.M, r = zufall(saat * 131 + 7), o = [], maler = (W, a, farbe, mehr) => a === "ziegel" ? ziegel(W, r, farbe, hell, mehr) : a === "kacheln" ? kacheln(W, r, farbe, { fehlt: alt * 0.08, ...mehr }) : a === "bretter" ? bretter(W, r, farbe, mehr) : a === "fels" ? felswand(W, r, farbe) : a === "beton" ? schalbeton(W, r, farbe, { risse: Math.round(alt * 3), fahnen: Math.round(alt * 5), ...mehr }) : ""
    const seite = (n, farbe, h, a, mehr = {}) => { const W = R.wand[n], p = rand4(W), f = M.ton(farbe, h); o.push(voll(p, f), textur(p), alt > 0.15 ? textur(p, "schmutz", alt * (n === "hinten" ? 0.3 : 0.55)) : "", maler(W, a, f, mehr)); return p }      // Keep the back wall calm: soft patches look like ghosting on E-Ink
    seite("hinten", wand, hell, art)
    const l = seite("links", wand, 0, art), re = seite("rechts", wand, 0.3, art)
    if (sockel) for (const [n, h] of [["hinten", hell], ["links", 0], ["rechts", 0.3]]) { const W = R.wand[n], p = rand4(W, 0, 0, W[1], sockelH), f = M.ton(sockel, h); o.push(voll(p, f), textur(p), alt > 0.3 ? textur(p, "schmutz", alt * 0.35) : "", sockelArt === "glatt" ? "" : maler(W, sockelArt, f, { b1: sockelH })); const k = rand4(W, 0, sockelH, W[1], sockelH + 0.07); o.push(voll(k, M.ton(leiste || heller(sockel, 0.35), h)), linie(eckig(k), 1.1, F.tinte, 0.8)) }
    o.push(strichlage(l, { winkel: 62, abstand: 5.5, w: 1.1, o: 0.5, saat: saat + 3, luecke: 0.05 }), strichlage(re, { winkel: 62, abstand: 9, w: 1, o: 0.28, saat: saat + 4, luecke: 0.3 }))
    const d = seite("decke", decke, 0, deckeArt); o.push(strichlage(d, { winkel: 8, abstand: 4, w: 1, o: 0.45, saat: saat + 5 }))
    seite("boden", boden, Math.max(0.46, hell), bodenArt, bodenArt === "bretter" ? { quer: bodenQuer } : bodenArt === "kacheln" ? { s: bodenS || 0.5, zwei: bodenZwei && M.ton(bodenZwei, 0.5), o: 0.5 } : { fugen: true, feld: 1.9, fahnen: 0 })
    // Shadows of the back wall edges
    const E = R.wand.hinten[0], B2 = 2 * R.B
    o.push(voll([E(0, R.H), E(B2, R.H), E(B2, R.H - 0.13), E(0, R.H - 0.2)], F.tinte, 0.16), voll([E(0, 0), E(0.16, 0), E(0.1, R.H), E(0, R.H)], F.tinte, 0.14))
    o.push(linie([[0, 0], [B2, 0], [B2, R.H], [0, R.H]].map(([a, b], i, v) => linienzug([E(a, b), E(...v[(i + 1) % 4])])).join("") + [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, j]) => linienzug([R.P(i * R.B, j * R.H, 0), R.P(i * R.B, j * R.H, R.tief)])).join(""), 2.1))
    for (const n of TUEREN[R.id] || []) o.push(durchgang(R, n))
    return o.join("")
}
// Doorways in the side walls: to the ladder shaft, from the forge to the storage, from the workshop to the gate chamber
const TUEREN = { forschung: ["rechts"], kranken: ["rechts"], wasser: ["rechts"], werkstatt: ["links", "rechts"], schmiede: ["links", "rechts"], lager: ["links"], generator: ["links"] }
function durchgang(R, n) {
    const [E] = R.wand[n], a = n === "links" ? 0.75 : 1.2, b = a + 1.05, h = 2.05, li = n === "links", k = 0.13
    const bogen4 = (u, v, hh) => [E(u, 0), E(v, 0), E(v, hh - 0.16), E(v - 0.2, hh), E(u + 0.2, hh), E(u, hh - 0.16)]
    const rahmen = bogen4(a - k, b + k, h + 0.12), loch = bogen4(a, b, h), hinten = li ? [E(b - 0.3, 0), E(b, 0), E(b, h - 0.16), E(b - 0.2, h), E(b - 0.3, h)] : [E(a, 0), E(a + 0.3, 0), E(a + 0.3, h), E(a + 0.2, h), E(a, h - 0.16)]
    return voll(rahmen, "#7F8E88") + linie(eckig(rahmen), 1.7) + voll(loch, "#E2D3A0") + beschnitten(loch, voll([E(a, 0), E(b, 0), E(b, 0.5), E(a, 0.36)], "#A79C86") + voll(hinten, "#8E8A7A")) + linie(eckig(loch), 1.7) + form([0.3, 1.0, 1.7].map(v => kreisPfad(...E(a - k / 2, v), 1) + kreisPfad(...E(b + k / 2, v), 1)).join(""), F.tinte)
}
export const rueckwand = R => [R.P(-R.B, 0, 0), R.P(R.B, 0, 0), R.P(R.B, R.H, 0), R.P(-R.B, R.H, 0)]
export const bodenflaeche = R => [R.P(-R.B, 0, 0), R.P(R.B, 0, 0), R.P(R.B, 0, R.tief), R.P(-R.B, 0, R.tief)]
// Light cone of a lamp on back wall and floor: two flat tones
export function kegel(R, x, y, q, { weit = 1.15, farbe = "#FFE9A6", o = 0.34, boden = true } = {}) {
    const a = R.P(x, y, q), wa = k => { const l = R.P(x - weit * k, 0, 0), re = R.P(x + weit * k, 0, 0); return [[a[0] - 5, a[1]], [a[0] + 5, a[1]], re, l] }, bo = k => { const p = R.P(x, 0, q), s = R.mass(q) * weit * k; return reihe(26, i => [p[0] + Math.cos(i / 13 * Math.PI) * s, p[1] + Math.sin(i / 13 * Math.PI) * s * 0.17]) }
    // Wall part only on the back wall, floor part only on the floor: otherwise the circle of light runs over side wall and door
    return beschnitten(rueckwand(R), voll(wa(1.12), farbe, o * 0.75) + voll(wa(0.7), "#FFF6D4", o * 0.8)) + (boden ? beschnitten(bodenflaeche(R), voll(bo(1.2), farbe, o) + voll(bo(0.75), "#FFF6D4", o)) : "")
}
export const fleck = (R, x, q, b, t, farbe = F.tinte, o = 0.3, saat = 1) => { const p = R.P(x, 0, q), s = R.mass(q); return voll(klecks(zufall(saat), p[0], p[1], b * s, t * s * 0.24, 0.12, 14), farbe, o) }

// ---- Lamps

export function haengelampe(R, x, q, y, { an = true, farbe = "#6F8F86", gross = 1, art = "schirm" } = {}) {
    const o = [R.linie([[x, R.H, q], [x, y + 0.12, q]], 1.8)], B = R.C(x, y, q, { gross })
    if (art === "birne") { o.push(B.eck([[-2.5, 6], [2.5, 6], [2.5, 12], [-2.5, 12]], "#3E3A34", { w: 1.5 }), B.teil([[-2.4, 6.4], [-6, 0], [-4.6, -6], [0, -8], [4.6, -6], [6, 0], [2.4, 6.4]], an ? "#FFE58A" : "#C9CCC0", { w: 1.6, tiefe: an ? 0 : 2 }), an ? B.striche([[[-10, 4], [-15, 7]], [[-11, -4], [-17, -4]], [[-7, -11], [-11, -16]], [[0, -13], [0, -19]], [[7, -11], [11, -16]], [[11, -4], [17, -4]], [[10, 4], [15, 7]]], 1.5, "#E8A93A") : B.strich([[-2, 3], [0, -2], [2, 3]], 1.1)); return o.join("") }
    o.push(an ? B.kreis(0, -1.5, 6.4, "#FFF3B0", { w: 1.4, tiefe: 0, korn: false }) : B.kreis(0, -1.5, 5, "#B9BDB2", { w: 1.4 }), B.teil([[-20, 0, 1], [-14, 8], [-6, 13], [-4, 18, 1], [4, 18, 1], [6, 13], [14, 8], [20, 0, 1], [0, -2]], farbe, { glanz: 0.6 }))
    return o.join("")
}
// Fluorescent tube on the ceiling
export const roehre = (R, x, q, b, an = true) => R.kiste({ x, q, y: R.H - 0.12, b, h: 0.09, t: 0.16, farbe: "#A9B0AC", w: 1.6 }) + voll([R.P(x - b / 2 + 0.05, R.H - 0.13, q + 0.16), R.P(x + b / 2 - 0.05, R.H - 0.13, q + 0.16), R.P(x + b / 2 - 0.05, R.H - 0.2, q + 0.13), R.P(x - b / 2 + 0.05, R.H - 0.2, q + 0.13)], an ? "#FFFBE0" : "#A8B0AC") + linie(eckig([R.P(x - b / 2 + 0.05, R.H - 0.13, q + 0.16), R.P(x + b / 2 - 0.05, R.H - 0.13, q + 0.16), R.P(x + b / 2 - 0.05, R.H - 0.2, q + 0.13), R.P(x - b / 2 + 0.05, R.H - 0.2, q + 0.13)]), 1.3)

// ---- Small things. B is a drawing place in centimetres

export const re = (B, x, y, w, h, farbe, mehr) => B.eck([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], farbe, mehr)
export const flasche = (B, x, y, h, farbe, { fuell = 0.6, saft = null, w = 1.5 } = {}) => { const b = h * 0.17; return B.teil([[x - b, y, 1], [x + b, y, 1], [x + b, y + h * 0.58], [x + b * 0.45, y + h * 0.76], [x + b * 0.42, y + h, 1], [x - b * 0.42, y + h, 1], [x - b * 0.45, y + h * 0.76], [x - b, y + h * 0.58]], farbe, { w, tiefe: 1.6, glanz: 0.7 }) + (saft ? B.eck([[x - b * 0.8, y + 1], [x + b * 0.8, y + 1], [x + b * 0.8, y + h * fuell * 0.8], [x - b * 0.8, y + h * fuell * 0.8]], saft, { w: 0, kontur: false, glanz: 0, tiefe: 0 }) : "") + re(B, x - b * 0.55, y + h * 0.97, b * 1.1, h * 0.1, "#6E4E34", { w: 1.1, tiefe: 0 }) }
export const glas = (B, x, y, b, h, saft, { deckel = "#8E8A78", w = 1.5 } = {}) => re(B, x - b / 2, y, b, h, "#DCE6DA", { w, tiefe: 1.2 }) + re(B, x - b / 2 + 1, y + 0.8, b - 2, h * 0.62, saft, { kontur: false, tiefe: 1.4, glanz: 0 }) + re(B, x - b / 2 - 0.5, y + h, b + 1, h * 0.16, deckel, { w: 1.2, tiefe: 0 })
export const dose = (B, x, y, b, h, farbe) => B.teil([[x - b / 2, y + h, 1], [x - b / 2, y, 1], [x, y - b * 0.12], [x + b / 2, y, 1], [x + b / 2, y + h, 1]], farbe, { w: 1.5 }) + B.kreis(x, y + h, b / 2, heller(farbe, 0.3), { ry: b * 0.14, w: 1.2, tiefe: 0 }) + B.striche([[[x - b / 2, y + h * 0.3], [x, y + h * 0.22], [x + b / 2, y + h * 0.3]]], 1)
export function buecher(B, r, x, y, breite, { h = 22, farben = ["#A2482C", "#4E6E68", "#C39A46", "#5C5A74", "#8C8468", "#6E7C3C"] } = {}) {
    const o = []; let a = x
    while (a < x + breite - 2) { const b = r.von(2.6, 5.4), hh = h * r.von(0.72, 1), f = r.aus(farben), schief = r() < 0.14 ? 4 : 0; o.push(B.eck([[a, y], [a + b, y], [a + b + schief, y + hh], [a + schief, y + hh]], f, { w: 1.3, tiefe: 0.9, korn: false }), B.striche([[[a + schief * 0.75, y + hh * 0.76], [a + b + schief * 0.75, y + hh * 0.76]], [[a + schief * 0.2, y + hh * 0.22], [a + b + schief * 0.2, y + hh * 0.22]]], 0.9, F.papier)); a += b + schief + 0.2 }
    return o.join("")
}
export const buchstapel = (B, x, y, n, saat = 1) => { const r = zufall(saat), o = []; let v = y; for (let i = 0; i < n; i++) { const b = r.von(18, 25), h = r.von(2.8, 4.6), dx = r.um(2.4), f = r.aus(["#A2482C", "#4E6E68", "#C39A46", "#5C5A74", "#8C8468"]); o.push(re(B, x - b / 2 + dx, v, b, h, f, { w: 1.3, tiefe: 1, korn: false }), re(B, x + b / 2 + dx - 2.2, v + 0.6, 2.2, h - 1.2, F.papier, { kontur: false, tiefe: 0 })); v += h } return o.join("") }
export const eimer = (B, x, y, h, farbe = "#8C989A", inhalt = null) => B.teil([[x - h * 0.5, y + h, 1], [x - h * 0.38, y, 1], [x, y - h * 0.06], [x + h * 0.38, y, 1], [x + h * 0.5, y + h, 1]], farbe, { glanz: 0.6 }) + B.kreis(x, y + h, h * 0.5, inhalt || dunkler(farbe, 0.4), { ry: h * 0.13, w: 1.6, tiefe: 0 }) + B.striche([[[x - h * 0.48, y + h * 0.86], [x, y + h * 0.74], [x + h * 0.48, y + h * 0.86]]], 1.1) + B.strich([[x - h * 0.5, y + h], [x - h * 0.44, y + h * 1.42], [x + h * 0.44, y + h * 1.42], [x + h * 0.5, y + h]], 1.3)
export const kanister = (B, x, y, h, farbe = F.rost) => { const b = h * 0.68; return B.teil([[x - b / 2, y, 1], [x + b / 2, y, 1], [x + b / 2, y + h * 0.74], [x + b * 0.28, y + h * 0.86, 1], [x - b * 0.5, y + h * 0.86, 1]], farbe, { rost: 0.2 }) + B.striche([[[x - b * 0.32, y + h * 0.14], [x + b * 0.32, y + h * 0.66]], [[x + b * 0.32, y + h * 0.14], [x - b * 0.32, y + h * 0.66]]], 1.4) + B.strich([[x - b * 0.36, y + h * 0.86], [x - b * 0.3, y + h], [x + b * 0.1, y + h], [x + b * 0.14, y + h * 0.86]], 2.4) + re(B, x + b * 0.22, y + h * 0.82, b * 0.2, h * 0.13, "#3E3A34", { w: 1.2 }) }
export const sack = (B, x, y, b, h, farbe = "#B79F6C") => B.teil([[x - b / 2, y + h * 0.1], [x - b * 0.44, y + h * 0.6], [x - b * 0.2, y + h * 0.86], [x - b * 0.26, y + h, 1], [x + b * 0.22, y + h * 0.98, 1], [x + b * 0.18, y + h * 0.86], [x + b * 0.46, y + h * 0.56], [x + b / 2, y + h * 0.08], [x + b * 0.3, y - 0.6, 1], [x - b * 0.32, y - 0.6, 1]], farbe, { schmutz: 0.3 }) + B.falten([[[x - b * 0.18, y + h * 0.84], [x + b * 0.18, y + h * 0.84], 0.1], [[x - b * 0.1, y + h * 0.8], [x - b * 0.24, y + h * 0.4], 0.1], [[x + b * 0.08, y + h * 0.8], [x + b * 0.2, y + h * 0.36], -0.1]], 1.2)
export const zettel = (B, x, y, b, h, dreh = 0, zeilen = 4, farbe = F.papier) => { const c = Math.cos(dreh), s = Math.sin(dreh), D = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return B.eck([D(0, 0), D(b, 0), D(b, h), D(0, h)], farbe, { w: 1.1, tiefe: 0.8, strich: 0, korn: false }) + B.striche(reihe(zeilen, i => [D(b * 0.14, h * (0.84 - i * 0.7 / zeilen)), D(b * (0.6 + (i * 37 % 10) * 0.03), h * (0.84 - i * 0.7 / zeilen))]), 0.8, "#5A5248", 0.85) + B.punkt(...D(b / 2, h * 0.95), 1.2, F.rot) }
// Clock: all clocks show 15.50
export const uhr = (B, x, y, R0, rand = "#6A5038") => { const z = (g, l) => [x + Math.sin(g * Math.PI / 180) * l, y + Math.cos(g * Math.PI / 180) * l]; return B.kreis(x, y, R0, rand, { glanz: 0.6 }) + B.kreis(x, y, R0 * 0.8, F.knochen, { w: 1.2, tiefe: 1, strich: 0, korn: false }) + B.striche(reihe(12, i => [z(i * 30, R0 * 0.62), z(i * 30, R0 * 0.73)]), 1) + B.strich([[x, y], z(115, R0 * 0.42)], 2) + B.strich([[x, y], z(300, R0 * 0.6)], 1.5) }
export const manometer = (B, x, y, R0, g = 40, farbe = "#B08A3C") => B.kreis(x, y, R0, farbe, { w: 1.6, glanz: 0.6 }) + B.kreis(x, y, R0 * 0.74, F.knochen, { w: 1, tiefe: 0, korn: false }) + B.striche(reihe(6, i => { const a = (-120 + i * 48) * Math.PI / 180; return [[x + Math.sin(a) * R0 * 0.5, y + Math.cos(a) * R0 * 0.5], [x + Math.sin(a) * R0 * 0.66, y + Math.cos(a) * R0 * 0.66]] }), 0.9) + B.strich([[x, y], [x + Math.sin(g * Math.PI / 180) * R0 * 0.62, y + Math.cos(g * Math.PI / 180) * R0 * 0.62]], 1.4, F.rot)
export const handrad = (B, x, y, R0, farbe = F.rot, ry = R0) => B.striche(reihe(3, i => { const a = i * Math.PI / 3 + 0.3; return [[x - Math.cos(a) * R0, y - Math.sin(a) * ry], [x + Math.cos(a) * R0, y + Math.sin(a) * ry]] }), 3.4) + B.striche(reihe(3, i => { const a = i * Math.PI / 3 + 0.3; return [[x - Math.cos(a) * R0, y - Math.sin(a) * ry], [x + Math.cos(a) * R0, y + Math.sin(a) * ry]] }), 1.5, farbe) + linie(kreisPfad(...B.P(x, y), R0 * B.s, ry * B.s), 4.6) + linie(kreisPfad(...B.P(x, y), R0 * B.s, ry * B.s), 2.2, farbe) + B.kreis(x, y, R0 * 0.24, dunkler(farbe, 0.2), { w: 1.2 })
export function katze(B, art = "schlaf", farbe = "#C9803E") {
    const hell = heller(farbe, 0.5), st = dunkler(farbe, 0.35)
    if (art === "schlaf") return B.teil([[-20, 0], [-22, 7], [-14, 14], [0, 16], [14, 13], [21, 6], [19, 0], [0, -1.5]], farbe) + B.glied([[17, 3], [8, 1], [-4, 1.6], [-10, 3.4]], [5, 5, 4.4, 2.6], farbe, { w: 1.6 }) + B.teil([[-22, 4], [-23, 9], [-22, 14, 1], [-18, 11.4], [-14.4, 11.6], [-11.6, 14.4, 1], [-10, 8], [-12, 3], [-17, 1.6]], farbe, { w: 1.7 }) + B.falten([[[-3, 15], [-1, 8], 0.1], [[4, 15], [6, 8], 0.1], [[11, 13], [12, 7], 0.1]], 2, 0.6) + B.striche([[[-19.4, 6.4], [-17.8, 5.6], [-16.4, 6.4]], [[-14.8, 6.6], [-13.4, 5.8], [-12, 6.8]]], 1.1) + B.teil([[-17, 4.6], [-15, 4.6], [-16, 3.2]], hell, { w: 0.8, tiefe: 0 })
    return B.glied([[9, 3], [18, 2], [22, 8], [20, 16]], [4.4, 4, 3.6, 2.4], farbe, { w: 1.6 }) + B.teil([[-9, 0, 1], [-9, 12], [-6, 24], [2, 26], [9, 18], [13, 6], [12, 0, 1]], farbe) + B.teil([[-7, 0, 1], [-7.4, 10], [-3.6, 18], [0, 10], [-1, 0, 1]], hell, { w: 1.1 }) + B.teil([[-10.6, 24], [-11, 31], [-11, 38, 1], [-6.4, 34.4], [-2, 34.6], [2.4, 38, 1], [2.8, 31], [1.8, 24], [-4, 21.4]], farbe, { w: 1.7 }) + B.punkt(-7, 29, 1.1, "#20302A") + B.punkt(-1.4, 29, 1.1, "#20302A") + B.striche([[[-4.2, 26.6], [-4.2, 25]], [[-9, 26.4], [-15, 27.4]], [[1, 26.4], [7, 27.4]]], 0.9) + B.falten([[[4, 25], [6, 18], 0.1], [[9, 19], [9, 12], 0.1]], 2, 0.6) + (st ? "" : "")
}
export const topfpflanze = (B, x, y, h, { topf = "#B0623C", blatt = "#6E8A3E", saat = 1, n = 7 } = {}) => { const r = zufall(saat), o = [B.teil([[x - h * 0.2, y + h * 0.34, 1], [x - h * 0.14, y, 1], [x + h * 0.14, y, 1], [x + h * 0.2, y + h * 0.34, 1]], topf, { w: 1.6 })]; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.3 + r.um(0.1), l = h * r.von(0.42, 0.68), u = x + Math.sin(a) * l, v = y + h * 0.34 + Math.cos(a) * l; o.push(B.teil([[x, y + h * 0.33, 1], [mix(x, u, 0.5) - h * 0.055, mix(y + h * 0.34, v, 0.6)], [u, v, 1], [mix(x, u, 0.5) + h * 0.055, mix(y + h * 0.34, v, 0.45)]], i % 2 ? blatt : heller(blatt, 0.15), { w: 1.3, tiefe: 1 })) } return o.join("") }

// Tools, hanging downwards with the suspension point at (x, y)
export function werkzeug(B, name, x, y) {
    const D = l => l.map(p => [x + p[0], y + p[1], p[2]])
    if (name === "hammer") return B.glied(D([[0, 2], [0, -26]]), [3, 3.8], F.holz, { w: 1.5 }) + B.eck(D([[-8, 0], [8, 1], [8, 6], [-5, 6], [-9, 3]]), F.stahl, { w: 1.6 })
    if (name === "schluessel") return B.glied(D([[0, -4], [0, -24]]), [3.4, 4], F.stahlhell, { w: 1.5 }) + B.eck(D([[-5, -4], [-5.4, 2], [-2, 4.6], [-2, -0.4], [2, -0.4], [2, 4.6], [5.4, 2], [5, -4], [0, -6]]), F.stahlhell, { w: 1.5 }) + B.kreis(x, y - 25, 3.6, F.stahlhell, { w: 1.4 })
    if (name === "saege") return B.eck(D([[-3, -4], [6, -4], [3, -38], [-1, -38]]), "#C7D0CF", { w: 1.5 }) + B.striche([reihe(12, i => [x - 3 + i * 0.16 + (i % 2) * 1.6, y - 6 - i * 2.7])], 0.9) + B.teil(D([[-6, 5], [7, 6], [8, -4], [2, -6], [-6, -5]]), F.holz, { w: 1.6 }) + B.teil(D([[-2, 2.6], [4, 3], [4, -1.6], [-2, -2]]), "#D8CDB0", { w: 1, tiefe: 0 })
    if (name === "zange") return B.glied(D([[-2, 2], [1, -6], [4, -24]]), [3, 3, 3], F.rost, { w: 1.4 }) + B.glied(D([[2, 2], [-1, -6], [-4, -24]]), [3, 3, 3], F.rost, { w: 1.4 }) + B.teil(D([[-3.4, -4], [-3, 4], [0, 6, 1], [3, 4], [3.4, -4], [0, -7]]), F.stahl, { w: 1.4 })
    if (name === "dreher") return B.glied(D([[0, 0], [0, -10]]), [4.4, 4], F.rot, { w: 1.4 }) + B.glied(D([[0, -10], [0, -26]]), [1.6, 1.6], F.stahlhell, { w: 1.1 })
    if (name === "feile") return B.glied(D([[0, 1], [0, -8]]), [3.6, 3.2], F.holz, { w: 1.4 }) + re(B, x - 1.6, y - 30, 3.2, 22, F.stahl, { w: 1.3 }) + B.striche(reihe(6, i => [[x - 1.6, y - 28 + i * 3], [x + 1.6, y - 26.4 + i * 3]]), 0.7)
    if (name === "winkel") return B.eck(D([[0, 0], [3, 0], [3, -24], [20, -24], [20, -27], [0, -27]]), "#C7B26A", { w: 1.4 })
    if (name === "axt") return B.glied(D([[0, 2], [1, -16], [0, -36]]), [3, 3.2, 4], F.holz, { w: 1.5 }) + B.teil(D([[-2, 1, 1], [-11, 4], [-12, -8], [-2, -5, 1]]), F.stahl, { w: 1.6 })
    if (name === "kelle") return B.glied(D([[0, 1], [0, -10]]), [3.6, 3], F.holz, { w: 1.4 }) + B.eck(D([[-5, -12], [5, -12], [0, -28]]), F.stahlhell, { w: 1.4 })
    if (name === "bohrer") return re(B, x - 2, y - 6, 4, 8, F.stahldunkel, { w: 1.4 }) + B.glied(D([[0, -6], [0, -12], [6, -14], [6, -22], [0, -24], [0, -32]]), [2, 2, 2, 2, 2, 2], F.stahlhell, { w: 1.2 }) + B.kreis(x, y + 3, 4, F.holz, { w: 1.3 })
    return ""
}
export const schraubstock = (B, x, y, farbe = "#5E7C86") => re(B, x - 9, y, 18, 4, dunkler(farbe, 0.2)) + re(B, x - 5, y + 4, 10, 7, farbe) + re(B, x - 13, y + 9, 14, 9, farbe, { glanz: 0.6 }) + re(B, x + 3, y + 9, 9, 9, heller(farbe, 0.1)) + re(B, x - 1, y + 16, 5, 3, F.stahlhell, { w: 1.3 }) + B.glied([[x + 12, y + 12], [x + 21, y + 12]], [3, 3], F.stahlhell, { w: 1.4 }) + B.strich([[x + 21, y + 19], [x + 21, y + 4]], 2.4) + B.punkt(x + 21, y + 19, 1.8) + B.punkt(x + 21, y + 4, 1.8)
export const amboss = (B, x, y, s = 1, farbe = "#75858C") => B.teil([[-19, 26, 1], [-34, 25], [-45, 19, 1], [-26, 15], [-12, 11], [-11, 6], [-18, 0, 1], [18, 0, 1], [11, 6], [12, 13], [27, 16, 1], [27, 26, 1]].map(p => [x + p[0] * s, y + p[1] * s, p[2]]), farbe, { glanz: 0.8, rost: 0.15, w: 2.2 }) + B.striche([[[x - 19 * s, y + 21 * s], [x + 27 * s, y + 21.4 * s]]], 1.1)
export const klotz = (B, x, y, b, h) => B.teil([[x - b / 2, y + h, 1], [x - b / 2 - 1, y, 1], [x, y - 2.4], [x + b / 2 + 1, y, 1], [x + b / 2, y + h, 1]], "#8E6A46") + B.kreis(x, y + h, b / 2, "#C49A66", { ry: b * 0.13, w: 1.6, tiefe: 0 }) + B.falten([[[x - b * 0.3, y + h - 4], [x - b * 0.32, y + 3], 0.03], [[x, y + h - 5], [x + 1, y + 2], 0.03], [[x + b * 0.28, y + h - 4], [x + b * 0.3, y + 4], 0.03]], 1.2)

// ---- Furniture in the room

// Wooden crate with slats; art: "holz" | "muni" | "blech" | "karton"
export function kiste3(R, { x, q, y = 0, b = 0.6, h = 0.45, t = 0.45, farbe, art = "holz", saat = 1 }) {
    const f = farbe || { holz: "#B58B55", muni: "#6F7A48", blech: "#7F9196", karton: "#BFA073" }[art]
    return R.kiste({ x, q, y, b, h, t, farbe: f, deckel: heller(f, 0.1), schmutz: 0.3, rost: art === "blech" ? 0.3 : 0, auf: (E, i, [l, hh]) => {
        const D = d => linie(d, 1.1, F.tinte, 0.8), z = (a, c, e, g) => linienzug([E(a, c), E(e, g)])
        if (i === 4) return art === "karton" ? D(z(0, hh / 2, l, hh / 2)) : art === "holz" ? D(z(0, hh * 0.33, l, hh * 0.33) + z(0, hh * 0.67, l, hh * 0.67)) : ""
        if (art === "holz") { const k = 0.07; return voll([[E(0, 0), E(k, 0), E(k, hh), E(0, hh)], [E(l - k, 0), E(l, 0), E(l, hh), E(l - k, hh)]], heller(R.M.ton(f, i === 0 ? 0.4 : 0), 0.14)) + D(z(0, hh * 0.36, l, hh * 0.36) + z(0, hh * 0.68, l, hh * 0.68) + z(k, 0, k, hh) + z(l - k, 0, l - k, hh)) + (i === 0 && saat % 3 === 0 ? D(z(k, 0, l - k, hh) + z(k + 0.06, 0, l - k, hh - 0.05)) : "") + form([0.18, 0.52, 0.84].flatMap(v => [k / 2, l - k / 2].map(u => kreisPfad(...E(u, hh * v), 0.9))).join(""), F.tinte) }
        if (art === "muni") return i === 0 ? D(z(0, hh * 0.72, l, hh * 0.72)) + voll([E(l * 0.42, hh * 0.6), E(l * 0.58, hh * 0.6), E(l * 0.58, hh * 0.84), E(l * 0.42, hh * 0.84)], "#C9CEBE") + D(eckig([E(l * 0.42, hh * 0.6), E(l * 0.58, hh * 0.6), E(l * 0.58, hh * 0.84), E(l * 0.42, hh * 0.84)])) + voll([E(l * 0.12, hh * 0.2), E(l * 0.36, hh * 0.2), E(l * 0.36, hh * 0.5), E(l * 0.12, hh * 0.5)], F.ockerhell, 0.8) : ""
        if (art === "blech") return D(z(0, hh * 0.8, l, hh * 0.8)) + (i === 0 ? D(eckig([E(l * 0.3, hh * 0.35), E(l * 0.7, hh * 0.35), E(l * 0.7, hh * 0.5), E(l * 0.3, hh * 0.5)])) : "")
        return i === 0 ? voll([E(l * 0.42, 0), E(l * 0.58, 0), E(l * 0.58, hh), E(l * 0.42, hh)], "#D9C79A", 0.8) + D(z(l * 0.42, 0, l * 0.42, hh) + z(l * 0.58, 0, l * 0.58, hh)) : ""
    } })
}
export const fass3 = (R, { x, q, y = 0, r = 0.28, h = 0.85, farbe = "#A7553A", offen = false, deckel, rost = 0.4 }) => R.rohr([x, y, q + r], [x, y + h, q + r], r, { farbe, rost, deckel: deckel || heller(farbe, 0.12), offen, ringe: [[0.33, 0.045], [0.67, 0.045]] })
// Shelf. boeden: heights; fuell(x, y, q, width, height, i) → SVG for the contents of a board
export function regal(R, { x, q = 0.02, b = 1.4, t = 0.45, h = 2, boeden = [0.12, 0.62, 1.12, 1.62], farbe = "#8E9A9A", pfosten = farbe, fuell, rueck = null, dick = 0.045, kopf: ko = true }) {
    const o = [], ob = [...boeden, h], rost = R.M === undefined ? 0 : 0.25
    if (rueck) o.push(voll([R.P(x - b / 2, 0.05, q), R.P(x + b / 2, 0.05, q), R.P(x + b / 2, h, q), R.P(x - b / 2, h, q)], rueck, 1))
    for (const k of [-1, 1]) o.push(R.kiste({ x: x + k * (b / 2 - 0.03), q, b: 0.06, h, t: 0.05, farbe: dunkler(pfosten, 0.2), w: 1.4 }))
    boeden.forEach((y, i) => { o.push(R.kiste({ x, q, y, b, h: dick, t, farbe, w: 1.6, rost })); if (fuell) o.push(fuell(x, y + dick, q + t * 0.5, b - 0.14, ob[i + 1] - y - dick - 0.05, i) || "") })
    if (ko) o.push(R.kiste({ x, q, y: h, b, h: dick, t, farbe, w: 1.6, rost }))
    for (const k of [-1, 1]) o.push(R.kiste({ x: x + k * (b / 2 - 0.03), q: q + t - 0.05, b: 0.06, h: h + dick, t: 0.05, farbe: pfosten, w: 1.6, rost }))
    return o.join("")
}
// Mixed goods on a board: fills the width with objects up to height hh (metres)
export function ware(R, r, x, y, q, b, hh, { arten = ["karton", "kiste", "dosen", "flaschen", "kanister", "buch", "sack", "glaeser", "radio", "helm"], dicht = 1, g = 1.35 } = {}) {
    const B = R.C(x, y, q, { gross: g, w: 1.6 }), o = [], H = hh * 100 / g, bis = b * 50 / g; let a = -bis + 1, vor = ""
    while (a < bis - 8) {
        let art = r.aus(arten); if (art === vor) art = r.aus(arten); vor = art; const platz = bis - a
        if (r() > dicht) { a += r.von(5, 12); continue }
        if (art === "karton" || art === "kiste") { const w = Math.min(platz, r.von(18, 32)), h = Math.min(H * 0.92, r.von(14, 28)), f = art === "karton" ? r.aus(["#C2A273", "#B08E60", "#CDB488"]) : r.aus(["#A67A48", "#6F7A48", "#7C5A3C", "#7F9196"]); o.push(re(B, a, 0, w, h, f, { tiefe: 3 }), B.striche(art === "karton" ? [[[a + w * 0.44, 0], [a + w * 0.44, h]], [[a + w * 0.56, 0], [a + w * 0.56, h]]] : [[[a, h * 0.34], [a + w, h * 0.34]], [[a, h * 0.68], [a + w, h * 0.68]]], 1)); if (h < H * 0.5 && r() < 0.6) o.push(re(B, a + 2, h, w * 0.7, Math.min(H * 0.92 - h, 12), r.aus(["#8E6A46", "#8C989A", "#A7553A"]), { tiefe: 2 })); a += w + r.von(1, 4) }
        else if (art === "dosen") { const n = Math.min(3, Math.floor(platz / 9)); for (let i = 0; i < n; i++) o.push(dose(B, a + 5 + i * 9, 0.8, 8, r.von(9, 12), r.aus(["#B8553A", "#C39A46", "#7F9196", "#6E7C3C"]))); if (n > 1 && H > 26) o.push(dose(B, a + 9.5, 12.5, 8, 9, "#C39A46")); a += n * 9 + 3 }
        else if (art === "flaschen") { const n = Math.min(3, Math.floor(platz / 9)); for (let i = 0; i < n; i++) o.push(flasche(B, a + 5 + i * 9, 0, Math.min(H * 0.86, r.von(20, 27)), r.aus(["#8FA77E", "#B9C9BE", "#A9713C", "#7FA7A0"]))); a += n * 9 + 2 }
        else if (art === "kanister") { const h = Math.min(H * 0.86, 28); if (platz > 20) o.push(kanister(B, a + 10, 0, h, r.aus(["#B5522A", "#6F7A48", "#5E7C86"]))); a += 23 }
        else if (art === "buch") { const w = Math.min(platz, r.von(14, 30)); o.push(buecher(B, r, a, 0, w, { h: Math.min(H * 0.85, 22) })); a += w + 3 }
        else if (art === "sack") { const w = Math.min(platz, r.von(20, 28)); o.push(sack(B, a + w / 2, 0, w, Math.min(H * 0.86, w * 0.95), r.aus(["#B79F6C", "#A39478", "#C2B28A"]))); a += w + 1 }
        else if (art === "glaeser") { const n = Math.min(4, Math.floor(platz / 9)); for (let i = 0; i < n; i++) o.push(glas(B, a + 5 + i * 9, 0, 8, Math.min(H * 0.7, r.von(9, 13)), r.aus(["#C58A2E", "#8C9A3C", "#A2482C", "#5E8C86", "#D9C28A"]))); a += n * 9 + 2 }
        else if (art === "radio") { if (platz > 24) o.push(re(B, a, 0, 23, 14, "#8C5A38"), B.kreis(a + 7, 7, 4.6, "#E2D2A4", { w: 1.2, tiefe: 0 }), B.striche([[[a + 14, 10], [a + 20, 10]], [[a + 14, 8], [a + 20, 8]], [[a + 2, 14], [a - 2, 26]]], 1.1), B.punkt(a + 15, 4, 1.4), B.punkt(a + 19.6, 4, 1.4)); a += 26 }
        else { if (platz > 22) o.push(B.teil([[a + 1, 1, 1], [a + 1, 9], [a + 6, 15], [a + 13, 15.6], [a + 19, 11], [a + 21, 3], [a + 23, 0.6, 1]], r.aus(["#6F7A48", "#8C989A", "#C39A46"]), { glanz: 0.6 })); a += 25 }
    }
    return o.join("")
}
// Pipe on the back wall with clamps; pts [[x, y], …] in metres
export function leitung(R, pts, { d = 0.09, farbe = "#8C989A", q = 0.04, schellen = 0.7, rost = 0, tinte = 1.6 } = {}) {
    const s = R.mass(q), p = pts.map(v => R.P(v[0], v[1], q)), o = [linie(eckig(p, false), d * s + tinte * 2), linie(eckig(p, false), d * s, R.M.ton(farbe, 0.3)), linie(eckig(p.map(v => [v[0] - d * s * 0.14, v[1] - d * s * 0.2]), false), d * s * 0.3, heller(farbe, 0.4))]; void rost
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / schellen); for (let k = 0; k <= n; k++) { const t = n ? (k + 0.5) / (n + 1) : 0.5, m = R.P(mix(a[0], b[0], t), mix(a[1], b[1], t), q), wa = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), h = d * s * 0.72; o.push(form(wa ? `M${n1(m[0] - 2)} ${n1(m[1] - h)}h4v${n1(h * 2)}h-4Z` : `M${n1(m[0] - h)} ${n1(m[1] - 2)}h${n1(h * 2)}v4h${n1(-h * 2)}Z`, dunkler(farbe, 0.35)), linie(wa ? `M${n1(m[0] - 2)} ${n1(m[1] - h)}h4v${n1(h * 2)}h-4Z` : `M${n1(m[0] - h)} ${n1(m[1] - 2)}h${n1(h * 2)}v4h${n1(-h * 2)}Z`, 1)) } }
    return o.join("")
}
// Cable hanging freely between points in the room
export const strippe = (R, pts, w = 2, farbe = F.tinte, hang = 0.12) => { let d = ""; for (let i = 0; i + 1 < pts.length; i++) { const a = R.P(...pts[i]), b = R.P(...pts[i + 1]); d += `M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 + hang * 110)} ${n1(b[0])} ${n1(b[1])}` } return linie(d, w + 1.6) + (farbe === F.tinte ? "" : linie(d, w, farbe)) }
// Switchboard or device with gauges, lamps and buttons on the front of a box. E from quader(auf)
export function armaturen(R, E, l, h, r, { zeiger = 2, lampen = 3, tasten = 4, schirm = null, farbe = "#31504E" } = {}) {
    const o = [], s = Math.hypot(E(1, 0)[0] - E(0, 0)[0], E(1, 0)[1] - E(0, 0)[1]); let a = l * 0.06, y = h * 0.6
    if (schirm) { const b = l * 0.46, p = [E(a, h * 0.36), E(a + b, h * 0.36), E(a + b, h * 0.9), E(a, h * 0.9)]; o.push(voll(p, schirm), linie(eckig(p), 1.6)); const n = 14; o.push(linie(eckig(reihe(n + 1, i => E(a + b * (0.06 + 0.88 * i / n), h * (0.63 + 0.16 * Math.sin(i * 1.35) * (i > 3 && i < 11 ? 1 : 0.3)))), false), 1.4, "#E6FFF0")); a += b + l * 0.06 }
    const rest = l * 0.94 - a
    for (let i = 0; i < zeiger; i++) { const p = E(a + rest * (i + 0.5) / zeiger, h * 0.68), q = Math.min(rest / zeiger * 0.4, h * 0.2) * s, g = r.um(1); o.push(form(kreisPfad(p[0], p[1], q), F.knochen), linie(kreisPfad(p[0], p[1], q), 1.5), linie(linienzug([[p[0], p[1] + q * 0.3], [p[0] + Math.sin(g) * q * 0.75, p[1] - Math.cos(g) * q * 0.75]]), 1.2, F.rot)) }
    y = h * 0.3
    for (let i = 0; i < lampen; i++) { const p = E(l * 0.1 + i * l * 0.12, h * 0.17); o.push(form(kreisPfad(p[0], p[1], 2.3), [F.rot, "#E8B93A", "#6FBF5A", "#5FD0C4"][i % 4]), linie(kreisPfad(p[0], p[1], 2.3), 1)) }
    for (let i = 0; i < tasten; i++) { const u = l * 0.54 + i * l * 0.4 / tasten, p = [E(u, h * 0.1), E(u + l * 0.3 / tasten, h * 0.1), E(u + l * 0.3 / tasten, h * 0.24), E(u, h * 0.24)]; o.push(voll(p, i % 3 ? F.papier : F.ocker), linie(eckig(p), 0.9)) }
    void y; return o.join("")
}
export const geraet = (R, { x, q, y, b, h, t, farbe = "#5F7F7A", saat = 1, ...mehr }) => R.kiste({ x, q, y, b, h, t, farbe, auf: (E, i, [l, hh]) => i === 0 ? armaturen(R, E, l, hh, zufall(saat), mehr) : "" })
