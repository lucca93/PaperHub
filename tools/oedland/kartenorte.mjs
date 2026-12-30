// Landmarks of the world map. Each is drawn around its centre (0, 0), y up, about 160 × 160 pixels.
//   ORT[id](M, x, y) → SVG
import * as B0 from "./basisbau.mjs"
const { F, L, zufall, dunkler, heller, eckig, form, linie, kreisPfad, voll, strichlage, textur, klecks, glatt, linienzug, reihe, mix, beschnitten, blatt2, re } = B0

const blatt = (M, x, y, mehr = {}) => blatt2(M, x, y, 1, { w: 2.2, strich: 0.5, ...mehr })
// Box in oblique view: front, right side, lid. fen: [columns, rows, colour]
export function block(B, x, y, b, h, t, farbe, { dach = heller(farbe, 0.25), fen = null, rost = 0, zack = 0, saat = 1, w } = {}) {
    const dx = t * 0.72, dy = t * 0.42, r = zufall(saat), o = [], m = w ? { w } : {}
    const krone = zack ? reihe(7, i => [x + b - b * i / 6, y + h - (i % 2 ? r.von(0.3, 1) * zack : r() * zack * 0.4)]) : [[x + b, y + h], [x, y + h]]
    o.push(B.eck([[x + b, y], [x + b + dx, y + dy], [x + b + dx, y + dy + h - zack * 0.6], [x + b, krone[0][1]]], dunkler(farbe, 0.28), { ...m, rost }))
    if (!zack) o.push(B.eck([[x, y + h], [x + b, y + h], [x + b + dx, y + h + dy], [x + dx, y + h + dy]], dach, m))
    o.push(B.eck([[x, y], [x + b, y], ...krone], farbe, { ...m, rost }))
    if (fen) { const [c, z, f] = fen, fb = b / (c * 1.6 + 0.6), fh = (h - zack) / (z * 1.7 + 0.7), a = [], d = []; for (let i = 0; i < c; i++) for (let j = 0; j < z; j++) { const u = x + fb * 0.6 + i * fb * 1.6, v = y + fh * 0.7 + j * fh * 1.7; a.push([B.P(u, v), B.P(u + fb, v), B.P(u + fb, v + fh), B.P(u, v + fh)]) } void d; o.push(voll(a, f), linie(a.map(q => eckig(q)).join(""), 1)) }
    return o.join("")
}
// House with the gable in front and the roof surface to the back right
export function giebel(B, x, y, b, h, f, d, farbe, dach, { fen = "#5E6A66", schlot = true, loch = false, tuer = true, w } = {}) {
    const dx = d * 0.82, dy = d * 0.34, m = w ? { w } : {}, o = []
    o.push(B.eck([[x + b, y], [x + b + dx, y + dy], [x + b + dx, y + dy + h], [x + b, y + h]], dunkler(farbe, 0.25), m))
    o.push(B.eck([[x, y], [x + b, y], [x + b, y + h], [x + b / 2, y + h + f], [x, y + h]], farbe, m))
    if (schlot) o.push(B.eck([[x + b * 0.62 + dx * 0.55, y + h + f * 0.7 + dy * 0.5], [x + b * 0.62 + dx * 0.55 + 5, y + h + f * 0.7 + dy * 0.5], [x + b * 0.62 + dx * 0.55 + 5, y + h + f + dy + 7], [x + b * 0.62 + dx * 0.55, y + h + f + dy + 7]], "#9A5A44", { w: 1.5 }))
    o.push(B.eck([[x + b / 2 - 1, y + h + f + 2], [x + b / 2 + dx, y + h + f + dy + 2], [x + b + dx + 3, y + h + dy - 3], [x + b + 3, y + h - 3]], dach, m), B.strich([[x - 3, y + h - 3], [x + b / 2, y + h + f + 2]], 4.4), B.strich([[x - 3, y + h - 3], [x + b / 2, y + h + f + 2]], 1.8, dach))
    o.push(B.striche([0.25, 0.5, 0.75].map(t => [[x + b / 2 + (b / 2 + 3) * t, y + h + f + 2 - (f + 5) * t], [x + b / 2 + dx + (b / 2 + 3) * t, y + h + f + dy + 2 - (f + 5) * t]]), 0.9))
    if (loch) o.push(B.eck([[x + b * 0.7 + dx * 0.3, y + h + f * 0.55 + dy * 0.3], [x + b * 0.7 + dx * 0.7, y + h + f * 0.6 + dy * 0.7], [x + b * 0.85 + dx * 0.72, y + h + f * 0.25 + dy * 0.7], [x + b * 0.85 + dx * 0.36, y + h + f * 0.2 + dy * 0.3]], "#4A4038", { w: 1.2, tiefe: 0 }))
    const F1 = (u, v, s, k = s * 1.15) => re(B, u, v, s, k, fen, { w: 1.1, tiefe: 0, korn: false }); o.push(F1(x + b * 0.18, y + h * 0.42, b * 0.2), tuer ? re(B, x + b * 0.56, y, b * 0.24, h * 0.62, "#6E4E34", { w: 1.1, tiefe: 0 }) : F1(x + b * 0.6, y + h * 0.42, b * 0.2), F1(x + b * 0.41, y + h + f * 0.18, b * 0.18))
    o.push(B.eck([[x + b + dx * 0.25, y + h * 0.4 + dy * 0.25], [x + b + dx * 0.6, y + h * 0.4 + dy * 0.6], [x + b + dx * 0.6, y + h * 0.8 + dy * 0.6], [x + b + dx * 0.25, y + h * 0.8 + dy * 0.25]], fen, { w: 1.1, tiefe: 0, korn: false }))
    return o.join("")
}
// Chimney: foot (x, y), height h
const schlot = (B, x, y, h, r0, farbe, { ringe = true } = {}) => B.teil([[x - r0, y, 1], [x - r0 * 0.68, y + h, 1], [x + r0 * 0.68, y + h, 1], [x + r0, y, 1], [x, y - r0 * 0.3]], farbe, { w: 2, tiefe: r0 * 0.7 }) + (ringe ? B.striche([0.82, 0.9].map(t => [[x - r0 * mix(1, 0.68, t), y + h * t], [x + r0 * mix(1, 0.68, t), y + h * t]]), 2.4, F.rot) : "") + B.kreis(x, y + h, r0 * 0.7, "#4E463E", { ry: r0 * 0.24, w: 1.6, tiefe: 0 })
export const tannchen = (B, x, y, h, farbe = "#4E6B45") => { const b = h * 0.3, e = [[0, 1], [0.3, 0.68], [0.14, 0.68], [0.62, 0.4], [0.34, 0.4], [1, 0.08], [0, 0.02]], pts = [...e.map(([u, v]) => [x + u * b, y + v * h]), ...e.slice(1, -1).reverse().map(([u, v]) => [x - u * b, y + v * h])]; return B.striche([[[x, y - h * 0.06], [x, y + h * 0.1]]], 2.4) + form(eckig(pts.map(p => B.P(...p))), farbe) + form(eckig([[0, 1], [0.3, 0.68], [0.14, 0.68], [0.62, 0.4], [0.34, 0.4], [1, 0.08], [0.2, 0.05]].map(([u, v]) => B.P(x + u * b, y + v * h))), dunkler(farbe, 0.3)) + linie(eckig(pts.map(p => B.P(...p))), h > 40 ? 1.8 : 1.4) }
export const laubbaum = (B, x, y, h, farbe = "#93A25A", saat = 1) => { const p = klecks(zufall(saat), ...B.P(x, y + h * 0.64), h * 0.36, h * 0.34, 0.14, 11), d = klecks(zufall(saat + 1), ...B.P(x + h * 0.1, y + h * 0.54), h * 0.22, h * 0.2, 0.16, 9); return B.striche([[[x, y], [x, y + h * 0.4]]], 2.2) + voll(p, farbe) + voll(d, dunkler(farbe, 0.2)) + linie(eckig(p), 1.5) }
export const kahlbaum = (B, x, y, h, w = 1.6, k = 1) => B.strich([[x, y], [x + k * h * 0.04, y + h * 0.5], [x - k * h * 0.02, y + h]], w * 1.5) + B.striche([[[x + k * h * 0.02, y + h * 0.42], [x - h * 0.24, y + h * 0.78]], [[x + k * h * 0.03, y + h * 0.52], [x + h * 0.26, y + h * 0.86]], [[x - h * 0.12, y + h * 0.6], [x - h * 0.3, y + h * 0.58]], [[x + h * 0.15, y + h * 0.7], [x + h * 0.32, y + h * 0.68]], [[x, y + h * 0.72], [x + h * 0.1, y + h * 0.96]]], w)
const boden = (M, x, y, rx, ry, farbe, saat = 1) => { const p = klecks(zufall(saat), x, y, rx, ry, 0.1, 18); return voll(p, farbe) + textur(p) + linie(eckig(p), 1.2, F.tinte, 0.35) }
const schein = (B, x, y, r, farbe, o = 0.35) => form(kreisPfad(...B.P(x, y), r), farbe, o)

export const ORT = {
    // Post 9: hill with concrete gate, greenhouse and radio mast
    basis(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 46, 98, 22, "#B9A871", 3)]
        o.push(B.teil([[-92, -46, 1], [-84, -10], [-52, 16], [-4, 26], [48, 18], [82, -8], [94, -46, 1], [0, -52]], "#98A45C", { w: 2.6, tiefe: 12 }), B.falten([[[-70, -2], [-78, -30], 0.05], [[60, 8], [74, -22], -0.05], [[-30, 18], [-36, 4], 0.05], [[30, 20], [40, 2], -0.05]], 1.6))
        // Mast
        const mx = -44, h = 104, br = t => mix(13, 3.4, t); let d = []; for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6; d.push([[mx - br(a), 14 + h * a * 0.82], [mx + br(b), 14 + h * b * 0.82]], [[mx + br(a), 14 + h * a * 0.82], [mx - br(b), 14 + h * b * 0.82]], [[mx - br(b), 14 + h * b * 0.82], [mx + br(b), 14 + h * b * 0.82]]) }
        o.push(B.striche(d, 2.6), B.striche(d, 1, "#C27A50"), ...[-1, 1].map(k => B.strich([[mx + k * 13, 12], [mx + k * 3.4, 14 + h * 0.82]], 4) + B.strich([[mx + k * 13, 12], [mx + k * 3.4, 14 + h * 0.82]], 1.8, "#C27A50")), B.strich([[mx, 98], [mx, 122]], 2.8), B.kreis(mx, 123, 4.2, F.rot, { w: 1.6 }), B.teil([[mx + 4, 70], [mx + 12, 82], [mx + 24, 80], [mx + 25, 68], [mx + 14, 62]], "#E3DCC4", { w: 1.8 }), B.teil([[mx - 1, 118, 1], [mx - 18, 116], [mx - 32, 119, 1], [mx - 28, 110], [mx - 33, 102, 1], [mx - 16, 104], [mx - 1, 104, 1]], F.ocker, { w: 1.8 }))
        // Greenhouse
        o.push(B.eck([[18, 20], [62, 14], [62, 34], [40, 48], [18, 38]], "#A9D6CA", { w: 2, glanz: 0.6 }), B.striche([[[40, 18], [40, 48]], [[18, 30], [62, 26]], [[29, 19], [29, 43]], [[51, 16], [51, 41]]], 1.3))
        // Gate
        o.push(B.eck([[-22, -46], [40, -46], [36, -2], [-18, -2]], "#CFC8B4", { w: 2.6 }), B.eck([[-10, -46], [28, -46], [28, -14], [20, -8], [-2, -8], [-10, -14]], "#5E7C86", { rost: 0.3 }), B.striche([[[9, -46], [9, -8]], [[-10, -34], [28, -34]], [[-10, -22], [28, -22]]], 1.5), B.kreis(9, -28, 8, F.ocker, { w: 1.8 }), B.striche([[[1, -28], [17, -28]], [[9, -36], [9, -20]]], 1.5), schein(B, -30, -20, 12, "#FFE9A6", 0.7), B.kreis(-30, -20, 4, "#FFF3C2", { w: 1.5, tiefe: 0 }))
        o.push(L.rauch(M, ...B.P(66, 6), 60, { saat: 4, farbe: "#C9C3B2", wind: 0.35, dick: 7, fern: 0.05, w: 1.2, n: 7 }))
        return o.join("")
    },
    // Rust Grove: terraced houses with hedges and street
    rosthain(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 28, 100, 40, "#A9A766", 5)]
        o.push(B.teil([[-98, -34], [-40, -28], [30, -40], [98, -58], [92, -66], [24, -50], [-44, -40], [-98, -46]], "#A9A294", { w: 1.8, tiefe: 2 }), B.striche([[[-86, -40], [-66, -38]], [[-48, -34], [-28, -35]], [[-6, -38], [14, -41]], [[36, -47], [56, -53]]], 1.8, F.papier))
        o.push(giebel(B, -20, 14, 30, 24, 20, 30, "#D9C49A", "#8E9A9A"), giebel(B, -82, 2, 32, 26, 22, 32, "#E0CDA2", "#B5522A", { loch: true }), giebel(B, 34, 6, 32, 26, 22, 30, "#C9B58C", "#A2482C"), laubbaum(B, -22, 0, 38, "#8E9A4A", 4))
        o.push(giebel(B, -56, -24, 32, 26, 22, 34, "#EADBB2", "#C4623A"), giebel(B, 6, -30, 34, 27, 24, 34, "#D9B98A", "#7F5A44", { loch: true }), B.teil([[-96, -22], [-94, -8], [-84, -4], [-72, -8], [-62, -10], [-62, -22]], "#6E8442", { w: 1.8 }), B.teil([[62, -28], [64, -14], [76, -12], [90, -18], [92, -36]], "#7E9248", { w: 1.8 }))
        o.push(B.strich([[72, -40], [72, 6], [62, 12]], 2.6), B.eck([[54, 9], [64, 12], [63, 7], [55, 5]], F.ockerhell, { w: 1.3 }), kahlbaum(B, -92, -20, 46, 1.6))
        return o.join("")
    },
    // Crow Forest: dense forest, a bare giant with crows, forester's hut
    kraehenwald(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 30, 100, 40, "#7F8C4C", 7)], r = zufall(9), G = ["#4E6B45", "#5C7A4C", "#3F5C42", "#688450"]
        for (const [a, b, h] of [[-84, -6, 58], [-62, 4, 72], [-38, 8, 66], [40, 8, 70], [64, 2, 76], [86, -8, 56], [-94, -24, 54], [94, -26, 52]]) o.push(tannchen(B, a, b, h, r.aus(G)))
        o.push(L.baum(M, ...B.P(4, -22), 128, { saat: 6, tiefe: 5, w: 1.6, farbe: "#7A6450" }))
        for (const [a, b, h] of [[-74, -28, 66], [-52, -18, 58], [58, -22, 64], [78, -34, 60], [-34, -40, 42], [36, -42, 40]]) o.push(tannchen(B, a, b, h, r.aus(G)))
        o.push(giebel(B, -22, -48, 24, 15, 17, 24, "#9A7147", "#6E7A46", { fen: "#FFD98A" }))
        for (const [a, b, k] of [[-26, 66, 1], [34, 74, -1], [12, 100, 1]]) o.push(L.kraehe(...B.P(a, b), 13, { k, saat: a + 40 })); o.push(L.voegel(r, 5, ...B.P(20, 96), 120, 34, 13))
        return o.join("")
    },
    // Freight Station Seven: engine shed, water tower, wagons, signal
    gleis7(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 32, 102, 38, "#B7A98C", 11)]
        const gleis = (a, b) => { let s = []; for (let i = 0; i <= 18; i++) s.push([[mix(a[0], b[0], i / 18) - 3, mix(a[1], b[1], i / 18) - 5], [mix(a[0], b[0], i / 18) + 3, mix(a[1], b[1], i / 18) + 5]]); return B.striche(s, 2.4, "#6E5638") + [-3, 3].map(k => B.strich([[a[0], a[1] + k], [b[0], b[1] + k]], 2.6) + B.strich([[a[0], a[1] + k], [b[0], b[1] + k]], 1, F.stahlhell)).join("") }
        // Hall with arched roofs
        for (const [a, f] of [[-30, "#B9785A"], [6, "#C28A66"], [42, "#B9785A"]]) o.push(B.teil([[a, 0, 1], [a, 38, 1], [a + 18, 54], [a + 36, 38, 1], [a + 36, 0, 1]], f, { w: 2.2 }), B.teil([[a + 7, 0, 1], [a + 7, 26], [a + 18, 34], [a + 29, 26], [a + 29, 0, 1]], "#5E5A50", { w: 1.6 }), B.kreis(a + 18, 43, 4, "#EFE3BE", { w: 1.3, tiefe: 0 }))
        o.push(B.teil([[78, 0, 1], [90, 8, 1], [90, 44, 1], [78, 38, 1]], "#8E5A44"), B.teil([[-30, 38, 1], [-12, 55], [6, 38, 1], [24, 55], [42, 38, 1], [60, 55], [78, 38, 1], [90, 44, 1], [74, 63], [-2, 63], [-18, 60]], "#7F8E8A", { rost: 0.5, w: 2.2 }))
        // Water tower
        o.push(B.striche([[[-76, -8], [-68, 46]], [[-46, -8], [-54, 46]], [[-74, 6], [-50, 24]], [[-48, 6], [-70, 24]], [[-72, 24], [-52, 42]], [[-50, 24], [-69, 42]]], 2.6), B.teil([[-82, 46, 1], [-82, 80, 1], [-61, 86], [-40, 80, 1], [-40, 46, 1], [-61, 40]], "#A9764E", { w: 2.4, rost: 0.3 }), B.striche([[[-82, 56], [-61, 51], [-40, 56]], [[-82, 72], [-61, 67], [-40, 72]]], 1.6), B.teil([[-86, 79, 1], [-61, 102, 1], [-36, 79, 1], [-61, 73]], "#6A7F86", { w: 2.2 }))
        // Tracks and wagons
        o.push(gleis([-100, -16], [100, -16]), gleis([-100, -40], [100, -40]))
        for (const [a, b, f, l] of [[-14, -12, "#6F8E7E", 48], [40, -12, "#C79A42", 48], [-88, -36, "#A7553A", 56], [-26, -36, "#5E7C86", 56]]) o.push(block(B, a, b, l, 21, 9, f, { rost: 0.4 }), B.striche([0.25, 0.5, 0.75].map(t => [[a + l * t, b], [a + l * t, b + 21]]), 1.3), re(B, a + l * 0.38, b, l * 0.24, 20, dunkler(f, 0.14), { w: 1.4 }), ...[0.18, 0.82].map(t => B.kreis(a + l * t, b - 1, 4.4, F.stahldunkel, { w: 1.5 })))
        o.push(B.strich([[60, -46], [60, 2]], 3), B.eck([[59, 0], [86, 9], [87, 2], [59, -8]], F.rot, { w: 1.8 }), B.strich([[70, 4], [72, -4]], 3, F.papier), B.kreis(60, -14, 4.4, "#7FD0A0", { w: 1.5 }))
        return o.join("")
    },
    // Salt Pans: stranded ship in front of a broken motorway bridge
    salz(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 24, 104, 46, "#F3EDDB", 13)]
        let ri = []; const r = zufall(4); for (let i = 0; i < 26; i++) { const a = r.um(92), b = -24 + r.um(34); ri.push([[a, b], [a + r.von(8, 18), b + r.um(5)], [a + r.von(18, 26), b + r.um(9)]]) } o.push(B.striche(ri, 1, "#A9A08A"))
        // Motorway on pillars
        const pf = (a, h) => B.eck([[a - 5, 6], [a + 5, 6], [a + 5, h], [a - 5, h]], "#B9B2A0", { w: 1.8 }) + B.eck([[a - 13, h - 6], [a + 13, h - 6], [a + 13, h], [a - 13, h]], "#CFC8B4", { w: 1.8 })
        o.push(pf(-76, 42), pf(-38, 48), pf(64, 50), B.eck([[-102, 40], [-16, 50], [-22, 58], [-14, 62], [-102, 54]], "#A9A294", { w: 2.2 }), B.striche([[[-102, 57], [-16, 66]]], 1.8), B.eck([[42, 50], [102, 44], [102, 58], [36, 64], [44, 57]], "#A9A294", { w: 2.2 }), B.striche([[[36, 68], [102, 62]]], 1.8), B.striche([[[-16, 54], [-8, 48]], [[-15, 58], [-5, 56]], [[42, 54], [34, 48]], [[38, 60], [29, 60]]], 1.4), B.striche([[[-90, 50], [-76, 51]], [[-66, 52], [-52, 54]], [[-42, 55], [-30, 56]], [[56, 56], [70, 54]], [[80, 53], [94, 52]]], 1.6, F.papier))
        o.push(B.teil([[-66, 56, 1], [-64, 63], [-56, 69], [-44, 69], [-38, 62], [-30, 61], [-30, 58, 1]], "#B5522A", { w: 1.8 }), B.kreis(-58, 57, 3.6, F.stahldunkel, { w: 1.2 }), B.kreis(-37, 59, 3.6, F.stahldunkel, { w: 1.2 }))
        // Ship
        o.push(B.teil([[-62, 6, 1], [-52, -34], [-30, -46, 1], [48, -40, 1], [70, -16], [82, 16, 1], [40, 4], [-20, 0]], "#A2553A", { w: 2.8, rost: 0.6, tiefe: 10 }), B.teil([[-58, -8], [-20, -12], [40, -8], [78, 4], [82, 16, 1], [40, 4], [-20, 0], [-62, 6, 1]], "#E3DCC8", { w: 2, rost: 0.2 }), block(B, -36, 0, 40, 20, 12, "#EDE6D2", { fen: [3, 1, "#5F7F86"] }), block(B, -26, 20, 22, 14, 10, "#D9D2BC", { fen: [2, 1, "#5F7F86"] }), B.eck([[-2, 20], [12, 20], [12, 44], [-2, 44]], "#C24A2E", { w: 2 }), B.striche([[[-2, 36], [12, 36]]], 3, F.papier), B.strich([[52, 8], [50, 52]], 2.6), B.striche([[[50, 50], [78, 14]], [[50, 50], [14, 20]]], 1.2))
        o.push(B.teil([[-76, -44], [-50, -42], [-10, -50], [40, -46], [84, -42], [60, -54], [0, -60], [-60, -54]], "#FBF7EA", { w: 1.6, tiefe: 3 }))
        return o.join("")
    },
    // Eisenmund ironworks: blast furnace, smokestacks, glowing maw
    eisenmund(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 34, 104, 36, "#A8937A", 17)]
        for (const [a, b, h, s] of [[-66, 78, 66, 3], [-40, 96, 60, 5], [66, 84, 64, 8]]) o.push(L.rauch(M, ...B.P(a, b - 6), h, { saat: s, farbe: "#A39A90", wind: 0.45, dick: 12, fern: 0.05, w: 1.5, n: 9 }))
        o.push(schlot(B, -66, -12, 90, 9, "#A8705A"), schlot(B, -40, -8, 104, 9, "#B98468"), schlot(B, 66, -10, 94, 9, "#A8705A"), schein(B, 6, -14, 62, "#FFB45A", 0.35))
        // Hall on the left with a sawtooth roof
        o.push(B.eck([[-96, -42], [-26, -42], [-26, 2], [-96, 2]], "#8E7F72", { w: 2.4, rost: 0.4 }), ...[0, 1, 2].map(i => B.eck([[-96 + i * 23.4, 2], [-72.6 + i * 23.4, 2], [-96 + i * 23.4, 18]], "#7F8E94", { w: 2 })), ...[0, 1, 2, 3].map(i => re(B, -90 + i * 16, -20, 10, 13, "#F2A64A", { w: 1.5, tiefe: 0 })))
        // Blast furnace
        o.push(B.teil([[-22, -46, 1], [-24, -8], [-14, 34], [-12, 60, 1], [24, 60, 1], [26, 34], [36, -8], [34, -46, 1]], "#6E7A7E", { w: 2.8, rost: 0.5, tiefe: 12 }), B.striche([[[-23, -12], [6, -17], [36, -12]], [[-16, 28], [6, 24], [28, 28]], [[-13, 46], [6, 42], [25, 46]]], 2), B.eck([[-18, 60], [30, 60], [22, 72], [-10, 72]], "#5E6A6E", { w: 2.2 }), B.glied([[6, 72], [6, 88], [40, 78], [48, 40]], [8, 8, 8, 8], "#8E9A9A", { w: 2 }))
        o.push(B.teil([[-12, -46, 1], [-13, -26], [-4, -14], [6, -11], [16, -14], [25, -26], [24, -46, 1]], "#D9502A", { w: 2.6, tiefe: 0 }), B.teil([[-6, -46, 1], [-6, -30], [6, -20], [18, -30], [18, -46, 1]], "#F7B54A", { kontur: false, tiefe: 0 }), B.teil([[0, -46, 1], [0, -36], [6, -30], [12, -36], [12, -46, 1]], "#FFF1BE", { kontur: false, tiefe: 0 }), B.striche([[[-10, -19], [-5, -28]], [[0, -14], [2, -23]], [[12, -14], [10, -23]], [[22, -19], [17, -28]]], 3))
        o.push(B.teil([[2, -46], [12, -46], [26, -56], [58, -60], [58, -66], [20, -64]], "#F7B54A", { w: 1.8, tiefe: 1 }))
        // Crane and hall on the right
        o.push(block(B, 44, -42, 40, 34, 14, "#A08A74", { fen: [3, 1, "#F2A64A"], rost: 0.4 }), B.strich([[30, 30], [92, 40]], 4), B.strich([[30, 30], [92, 40]], 1.8, F.ocker), B.striche([[[84, 38], [84, 14]]], 1.4), B.eck([[79, 6], [89, 6], [89, 14], [79, 14]], F.stahldunkel, { w: 1.5 }))
        return o.join("")
    },
    // Sunken Halmen: houses and church tower in the water
    halmen(M, x, y) {
        const B = blatt(M, x, y), w0 = -26, o = [], hs = (a, b, h, t, f, fen, z, s) => block(B, a, w0 - b * 0, b, h, t, f, { fen, zack: z, saat: s })
        o.push(hs(-88, 30, 74, 12, "#A9A896", [3, 5, "#4F6A6A"], 12, 3), hs(-48, 28, 104, 12, "#B7AE98", [3, 7, "#4F6A6A"], 10, 5), hs(26, 34, 88, 14, "#9FA79C", [4, 6, "#4F6A6A"], 14, 7), hs(66, 26, 58, 12, "#B9A98C", [3, 4, "#4F6A6A"], 8, 9))
        // Church tower
        o.push(B.eck([[-14, w0], [16, w0], [16, 58], [-14, 58]], "#C9B58C", { w: 2.4 }), B.eck([[16, w0], [25, w0 + 5], [25, 62], [16, 58]], "#8E7E62", { w: 2 }), B.teil([[-18, 57, 1], [1, 112, 1], [28, 62, 1], [16, 57, 1]], "#5E8A80", { w: 2.4 }), B.striche([[[1, 110], [16, 58]]], 1.6), B.strich([[1, 112], [1, 126]], 2.4), B.strich([[-5, 121], [7, 121]], 2.4), B.kreis(1, 40, 9, F.knochen, { w: 1.8 }), B.strich([[1, 40], [6, 37]], 1.8), B.strich([[1, 40], [-3, 44]], 1.8), B.teil([[-5, 8, 1], [-5, 22], [1, 28], [7, 22], [7, 8, 1]], "#4F6A6A", { w: 1.6 }))
        // Water above it
        const wa = klecks(zufall(5), x, y + 42, 106, 25, 0.05, 20); o.push(voll(wa, "#7FAFA8", 0.95), textur(wa), beschnitten(wa, reihe(4, i => voll([B.P([-86, -46, 28, 68][i], -8), B.P([-58, -20, 60, 92][i], -8), B.P([-62, -24, 56, 88][i], -56), B.P([-82, -42, 32, 72][i], -56)], "#4F7F80", 0.5)).join("") + voll([B.P(-13, -8), B.P(16, -8), B.P(9, -66), B.P(-6, -66)], "#A9A880", 0.45)))
        o.push(B.striche([[[-94, -24], [-60, -26]], [[-50, -26], [-18, -27]], [[-16, -26], [26, -27]], [[28, -26], [64, -26]], [[68, -25], [98, -24]]], 2.2, "#F1F6EA"), B.striche([[[-80, -38], [-56, -39]], [[-30, -44], [-2, -45]], [[34, -40], [62, -41]], [[-60, -54], [-34, -55]], [[10, -58], [36, -57]], [[66, -50], [84, -49]]], 1.8, "#E3F0E4"))
        // Boat
        o.push(B.teil([[34, -44, 1], [40, -54], [66, -54], [74, -43, 1], [54, -46]], "#A2482C", { w: 2 }), B.strich([[54, -46], [54, -26]], 2.2), B.eck([[55, -27], [68, -40], [55, -40]], F.papier, { w: 1.5 }))
        return o.join("")
    },
    // Fort Dornwall: star-shaped rampart with towers, thorn vines and cannon
    dornwall(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 30, 106, 40, "#A99C74", 19)], st = "#A8A08C"
        const turm = (a, b, h, r) => B.teil([[a - r, b, 1], [a - r, b + h, 1], [a + r, b + h, 1], [a + r, b, 1], [a, b - r * 0.4]], st, { w: 2.4, tiefe: r * 0.8 }) + B.kreis(a, b + h, r, heller(st, 0.2), { ry: r * 0.36, w: 2, tiefe: 0 }) + B.striche([[[a - r * 0.4, b + h * 0.55], [a - r * 0.4, b + h * 0.75]], [[a + r * 0.3, b + h * 0.5], [a + r * 0.3, b + h * 0.7]]], 2.6)
        o.push(B.eck([[-58, 10], [58, 10], [58, 34], [-58, 34]], dunkler(st, 0.12), { w: 2.2 }), turm(-60, 6, 40, 14), turm(60, 6, 40, 14))
        // Keep with flag
        o.push(block(B, -20, 8, 38, 52, 16, "#9A9382", { fen: [2, 2, "#4A4A44"] }), ...[0, 1, 2, 3].map(i => re(B, -20 + i * 10.6, 60, 6, 7, "#9A9382", { w: 1.8 })), B.strich([[6, 66], [6, 104]], 2.6), B.teil([[7, 103, 1], [22, 100], [38, 104, 1], [33, 93], [38, 84, 1], [20, 86], [7, 84, 1]], "#8E3F2A", { w: 1.8 }), B.strich([[12, 93], [28, 94]], 2.2, F.papier))
        // Front wall with gate
        o.push(B.eck([[-84, -44], [84, -44], [78, -6], [-78, -6]], st, { w: 2.8, tiefe: 9 }), B.striche([[[-80, -18], [80, -18]], [[-82, -31], [82, -31]], [[-50, -6], [-50, -18]], [[-34, -18], [-34, -31]], [[-62, -31], [-62, -44]], [[46, -6], [46, -18]], [[34, -18], [34, -31]], [[60, -31], [60, -44]]], 1.2), ...reihe(8, i => i === 3 || i === 4 ? "" : re(B, -76 + i * 20.4, -6, 11, 8, st, { w: 1.8 })))
        o.push(B.eck([[-22, -46], [22, -46], [20, 6], [-20, 6]], "#8E8672", { w: 2.6 }), B.teil([[-12, -46, 1], [-12, -20], [0, -8], [12, -20], [12, -46, 1]], "#5E4A3A", { w: 2.2 }), B.striche([[[-6, -46], [-6, -14]], [[0, -46], [0, -9]], [[6, -46], [6, -14]], [[-12, -34], [12, -34]], [[-12, -24], [12, -24]]], 1.6, "#A9B4B4"))
        o.push(turm(-86, -44, 38, 15), turm(86, -44, 38, 15), B.glied([[80, 2], [54, 12]], [6, 5], F.stahldunkel, { w: 1.8 }), B.kreis(84, 1, 6, F.stahl, { w: 1.6 }))
        const P = l => l.map(p => B.P(...p)); o.push(L.dornen(M, P([[-104, -52], [-70, -38], [-46, -52], [-26, -34]]), 7, 3, { saat: 3, farbe: "#7A5560", w: 1.6 }), L.dornen(M, P([[104, -54], [66, -46], [44, -30], [30, -48]]), 7, 3, { saat: 8, farbe: "#7A5560", w: 1.6 }))
        return o.join("")
    },
    // Glass Fields: splinters, solidified waves, glass stag
    glasfelder(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 28, 106, 42, "#6F8E88", 23), boden(M, x + 4, y + 30, 82, 30, "#8FC4B4", 24)]
        o.push(B.striche([[[-90, -30], [-50, -18], [-10, -26], [30, -14], [76, -24]], [[-72, -50], [-30, -40], [20, -50], [70, -42]]], 1.6, "#EAF9EE"))
        o.push(schein(B, 0, 14, 70, "#BFF3E2", 0.35))
        for (const [a, b, l, br, n, s] of [[-64, -20, 74, 24, -16, 3], [58, -16, 82, 26, 14, 5], [-30, -10, 104, 28, -7, 7], [28, -14, 112, 30, 8, 9], [-2, -20, 126, 34, 1, 11]]) o.push(L.splitter(M, ...B.P(a, b), l, br, n, { saat: s, w: 2.2 }))
        for (const [a, b, l, br, n, s] of [[-84, -38, 40, 16, -22, 13], [84, -36, 42, 16, 20, 15], [-52, -44, 46, 18, -14, 17], [56, -46, 40, 16, 16, 19]]) o.push(L.splitter(M, ...B.P(a, b), l, br, n, { saat: s, w: 2 }))
        // Glass stag: light body, head raised, antlers clear in front of the splinters
        const c = "#EAF6EC", D = blatt2(M, ...B.P(-6, -58), 1.3, { w: 2.2, strich: 0.3 })
        o.push(D.glied([[-13, 20], [-15, 9], [-14, 0]], [5, 3, 2.6], "#C6E2D8", { w: 1.6 }), D.glied([[13, 20], [15, 9], [14, 0]], [4.4, 3, 2.6], "#C6E2D8", { w: 1.6 }))
        o.push(D.teil([[-19, 24], [-17, 31], [-6, 33], [8, 32], [13, 36], [16, 45], [22, 46], [24, 40], [21, 28], [16, 19], [4, 17], [-12, 17], [-19, 20]], c, { w: 2.2, tiefe: 4 }), D.teil([[16, 44], [17, 51], [22, 53], [28, 49], [34, 46], [34, 43], [27, 42], [22, 40]], c, { w: 2 }), D.punkt(23, 48.6, 1.2), D.strich([[-19, 27], [-23, 25]], 3))
        o.push(D.glied([[-9, 20], [-8, 9], [-8, 0]], [5.4, 3.2, 2.8], c, { w: 1.7 }), D.glied([[9, 20], [9, 9], [9, 0]], [5, 3.2, 2.8], c, { w: 1.7 }))
        const gw = [[[19, 52], [15, 62], [18, 72]], [[16, 60], [8, 65]], [[16, 66], [10, 74]], [[23, 52], [28, 62], [27, 73]], [[27, 60], [35, 64]], [[27.6, 66], [34, 74]]]; o.push(D.striche(gw, 4.6), D.striche(gw, 2.2, "#F6FFF6"))
        return o.join("")
    },
    // Grey Pass: twin peaks with switchbacks, cable car and shelter hut
    graupass(M, x, y) {
        const B = blatt(M, x, y), o = []
        const berg = (sp, l, re2, f, s) => { const a = [], n = 5, r = zufall(s); a.push([...l, 1]); for (let i = 1; i < n; i++) a.push([mix(l[0], sp[0], i / n) + r.um(3), mix(l[1], sp[1], i / n) + r.um(4), 1]); a.push([...sp, 1]); const k = [[...sp, 1]]; for (let i = 1; i < n; i++) k.push([mix(sp[0], re2[0], i / n) + r.um(3), mix(sp[1], re2[1], i / n) + r.um(4), 1]); k.push([...re2, 1]); const mitte = [[sp[0], sp[1]], [sp[0] + 6, mix(sp[1], l[1], 0.25)], [sp[0] - 4, mix(sp[1], l[1], 0.5)], [sp[0] + 9, mix(sp[1], l[1], 0.75)], [sp[0] + 4, l[1]]], alle = [...a, ...k.slice(1)], g = alle.map(p => B.P(p[0], p[1])), d = [...mitte, ...k.slice().reverse()].map(p => B.P(p[0], p[1])), hs = sp[1] - l[1], sn = [[sp[0], sp[1]], [mix(sp[0], re2[0], 0.36), mix(sp[1], re2[1], 0.36)], [mix(sp[0], re2[0], 0.2), sp[1] - hs * 0.27], [mix(sp[0], re2[0], 0.13), sp[1] - hs * 0.44], [sp[0], sp[1] - hs * 0.28], [mix(sp[0], l[0], 0.12), sp[1] - hs * 0.5], [mix(sp[0], l[0], 0.24), sp[1] - hs * 0.31], [mix(sp[0], l[0], 0.42), mix(sp[1], l[1], 0.42)]].map(p => B.P(...p)); return voll(g, f) + textur(g) + voll(d, dunkler(f, 0.26)) + strichlage(d, { winkel: 58, abstand: 6, w: 1.4, o: 0.6, saat: s }) + voll(sn, "#F7F5E8") + voll([sn[0], sn[1], sn[2], sn[3], sn[4]], "#C9D6D8") + linie(eckig(sn), 1.6) + linie(eckig(g, false), 2.8) }
        o.push(berg([-52, 78], [-104, -34], [-2, -30], "#A3A6A2", 3), berg([48, 96], [-4, -30], [106, -36], "#9AA0A0", 5), berg([-80, 22], [-110, -46], [-42, -46], "#A9A79C", 7), berg([88, 26], [50, -48], [112, -48], "#A3A297", 9))
        o.push(B.teil([[-60, -46], [-34, -22], [-6, 2], [8, 2], [34, -20], [62, -48], [0, -56]], "#E3E3D4", { w: 1.8, tiefe: 6 }))
        const weg = [[-40, -60, 1], [16, -50, 1], [-30, -36, 1], [14, -26, 1], [-14, -14, 1], [8, -6, 1], [0, 2, 1]]; o.push(B.strich(weg, 7.4), B.strich(weg, 4.4, "#CDB98A"))
        o.push(giebel(B, 24, -46, 20, 13, 13, 20, "#8E6A46", "#EDEEE4", { fen: "#FFD98A" }), L.rauch(M, ...B.P(48, -14), 30, { saat: 6, farbe: "#D9D6C8", wind: 0.3, dick: 5, fern: 0.05, w: 1, n: 5 }))
        // Cable car and marker post
        o.push(B.strich([[-96, -6], [-48, 18], [6, 58], [30, 84]], 1.8), B.strich([[-34, 27], [-34, 18]], 1.6), B.eck([[-42, 4], [-26, 4], [-26, 18], [-42, 18]], F.rot, { w: 2 }), re(B, -39, 10, 10, 5, "#CFE4DE", { w: 1, tiefe: 0 }), ...[[-46, -44], [-8, -66], [54, -56]].map(([a, b]) => B.strich([[a, b], [a, b + 18]], 3) + B.strich([[a, b + 12], [a, b + 18]], 1.8, F.rot)))
        return o.join("")
    },
    // Morgenrot Institute: domed building with sun disc, dish and laboratory wings
    morgenrot(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 34, 106, 36, "#B9BBA6", 29)]
        o.push(block(B, -98, -40, 58, 38, 18, "#D9D6C2", { fen: [5, 2, "#5F8F96"], dach: "#EDEBDA" }), block(B, 42, -40, 46, 46, 18, "#D9D6C2", { fen: [4, 3, "#5F8F96"], dach: "#EDEBDA" }))
        // Dish on the left wing
        o.push(B.striche([[[-68, 4], [-62, 22]], [[-54, 4], [-60, 22]]], 3), B.teil([[-88, 48], [-84, 26], [-62, 14], [-44, 22], [-58, 40]], "#C9D2C8", { w: 2.4 }), B.teil([[-88, 48], [-76, 44], [-56, 32], [-44, 22], [-54, 40], [-72, 52]], "#EDEBDA", { w: 1.8 }), B.strich([[-66, 34], [-50, 58]], 1.8), B.kreis(-50, 58, 3.4, F.rot, { w: 1.4 }))
        // Dome
        o.push(B.eck([[-46, -46], [48, -46], [48, -4], [-46, -4]], "#E3DFCB", { w: 2.6 }), B.teil([[-52, -4, 1], [-48, 28], [-24, 56], [1, 62], [26, 56], [50, 28], [54, -4, 1], [0, -10]], "#D98A4A", { w: 2.8, glanz: 0.8, tiefe: 12 }), B.striche([[[1, 62], [-34, 40], [-38, -6]], [[1, 62], [-14, 36], [-16, -8]], [[1, 62], [16, 36], [18, -8]], [[1, 62], [36, 40], [40, -6]], [[-50, 20], [0, 14], [52, 20]], [[-36, 46], [0, 42], [38, 46]]], 1.6))
        o.push(B.eck([[12, 6], [28, 6], [24, 26], [13, 28]], "#5E4A44", { w: 1.6, tiefe: 0 }), B.strich([[1, 62], [1, 92]], 2.8), B.kreis(1, 94, 5, F.funkehell, { w: 1.8 }), B.striche([[[-9, 80], [11, 80]], [[-6, 72], [8, 72]]], 1.8))
        // Sun symbol above the entrance
        const s = reihe(9, i => { const g = Math.PI * i / 8; return [[Math.cos(g) * 14 + 1, Math.sin(g) * 14 - 24], [Math.cos(g) * 21 + 1, Math.sin(g) * 21 - 24]] }); o.push(B.striche(s, 2.6, F.rot), B.teil([[-9, -24, 1], [-7, -16], [1, -13], [9, -16], [11, -24, 1]], F.ocker, { w: 1.8 }), B.eck([[-10, -46], [12, -46], [12, -27], [-10, -27]], "#5E7C80", { w: 2 }), B.striche([[[1, -46], [1, -27]]], 1.6), ...[-34, 28].map(a => re(B, a, -34, 10, 16, "#8FD6CC", { w: 1.5, tiefe: 0 })))
        o.push(B.striche([[[-30, -56], [-10, -50]], [[32, -56], [12, -50]], [[-24, -62], [26, -62]]], 1.6), laubbaum(B, -76, -56, 20, "#B07A4A", 5), laubbaum(B, 84, -56, 22, "#A98A4A", 8))
        return o.join("")
    },
    // Bunker Tiefenruh: hill with a round armoured door and ventilation pipes
    tiefenruh(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 40, 106, 30, "#A9A892", 31)]
        for (const [a, b, h] of [[-78, 14, 34], [-60, 22, 28], [82, 6, 38], [66, 18, 30]]) o.push(kahlbaum(B, a, b, h, 1.6, a > 0 ? 1 : -1))
        o.push(B.teil([[-104, -48, 1], [-96, -6], [-62, 28], [-10, 44], [46, 34], [88, 4], [104, -48, 1], [0, -54]], "#8E9672", { w: 2.8, tiefe: 14 }), B.falten([[[-82, 0], [-92, -30], 0.05], [[-66, 18], [-74, 0], 0.05], [[78, 4], [90, -26], -0.05], [[60, 22], [70, 4], -0.05]], 1.7))
        for (const [a, b, h, k] of [[-46, 30, 30, -1], [44, 28, 36, 1], [20, 38, 26, 1]]) o.push(B.glied([[a, b], [a, b + h], [a + k * 13, b + h + 2]], [9, 9, 10], "#7F9094", { w: 2 }), B.kreis(a + k * 15, b + h + 2, 5, "#4A5254", { w: 1.6, tiefe: 0 }))
        // Concrete front and door
        o.push(B.eck([[-62, -50], [62, -50], [50, 18], [34, 26], [-34, 26], [-50, 18]], "#BDB6A2", { w: 2.8, tiefe: 8 }), B.striche([[[-56, -20], [-40, -20]], [[40, -20], [56, -20]], [[-52, 4], [-38, 4]], [[38, 4], [52, 4]]], 1.3))
        o.push(B.kreis(0, -14, 35, "#6A7478", { w: 2.6 }), B.kreis(0, -14, 28, "#8FA0A2", { w: 2.4, glanz: 0.7, rost: 0.3 }), form(reihe(12, i => kreisPfad(...B.P(Math.cos(i * 0.5236) * 31.6, -14 + Math.sin(i * 0.5236) * 31.6), 1.8)).join(""), F.tinte), B.kreis(0, -14, 13, "#5E6A6E", { w: 2 }), B.striche(reihe(3, i => { const g = i * Math.PI / 3 + 0.3; return [[-Math.cos(g) * 20, -14 - Math.sin(g) * 20], [Math.cos(g) * 20, -14 + Math.sin(g) * 20]] }), 4.6), B.striche(reihe(3, i => { const g = i * Math.PI / 3 + 0.3; return [[-Math.cos(g) * 20, -14 - Math.sin(g) * 20], [Math.cos(g) * 20, -14 + Math.sin(g) * 20]] }), 2, F.ocker), B.kreis(0, -14, 5, F.ocker, { w: 1.6 }))
        o.push(B.eck([[-26, -50], [26, -50], [40, -62], [-40, -62]], "#A79C86", { w: 2 }), ...[-1, 1].map(k => B.strich([[k * 54, -56], [k * 54, -20]], 3) + schein(B, k * 54, -17, 13, "#FFE9A6", 0.7) + B.kreis(k * 54, -17, 4.6, "#FFF3C2", { w: 1.6, tiefe: 0 })), B.striche([0, 1, 2, 3].map(i => [[-30 + i * 17, 19], [-23 + i * 17, 25]]), 3.4, F.ocker))
        return o.join("")
    },
    // The Needle: the great pylon with sound rings
    nadel(M, x, y) {
        const B = blatt(M, x, y), o = [boden(M, x, y + 44, 104, 26, "#A9A79A", 37)]
        o.push(L.schallringe(M, x, y - 128, { radien: [44, 72, 104, 140], flach: 0.42, farbe: "#F8F4E2", dicke: 7, saat: 4 }), L.schallringe(M, x, y - 128, { radien: [58, 88, 122], flach: 0.42, farbe: F.funke, dicke: 2.6, saat: 9 }))
        for (const [a, b, bb, h, s] of [[-92, -40, 20, 34, 3], [-68, -34, 16, 46, 5], [60, -34, 18, 42, 7], [82, -40, 18, 28, 9]]) o.push(block(B, a, b, bb, h, 8, "#A39E92", { zack: 9, saat: s, fen: [2, 3, "#5E625C"], w: 1.8 }))
        o.push(L.pylon(M, x, y + 50, 262, { nadel: true, fern: 0, w: 2.2, saat: 5, seile: false }))
        o.push(B.teil([[-60, -58], [-30, -44], [-8, -52], [16, -44], [54, -50], [66, -60], [0, -66]], "#8E8A7E", { w: 2 }), L.voegel(zufall(5), 5, ...B.P(-52, 86), 70, 44, 11))
        return o.join("")
    },
    // The Grey Zone: ashen streaks, crumbling houses, a door without a house
    grauzone(M, x, y) {
        const B = blatt(M, x, y), o = [], r = zufall(41)
        o.push(L.schallringe(M, x, y + 2, { radien: [56, 84, 112], flach: 0.5, farbe: "#E9E4D6", dicke: 8, saat: 6 }))
        o.push(boden(M, x, y + 36, 104, 32, "#8F8B82", 43))
        o.push(giebel(B, -88, -34, 34, 26, 22, 30, "#A9A498", "#7A766E", { fen: "#5A5852", loch: true }), block(B, 44, -34, 36, 60, 14, "#9C978C", { zack: 22, saat: 6, fen: [3, 5, "#5A5852"] }))
        // Decay: splinters rise
        const sp = []; for (let i = 0; i < 60; i++) { const a = r() < 0.5 ? r.von(-90, -30) : r.von(36, 96), b = r.von(24, 88), s = r.von(2, 6) * (1.1 - b / 110), g = r() * 3; sp.push([[a + Math.cos(g) * s, b + Math.sin(g) * s], [a + Math.cos(g + 2) * s, b + Math.sin(g + 2) * s], [a + Math.cos(g + 4) * s, b + Math.sin(g + 4) * s]].map(p => B.P(...p))) } o.push(voll(sp, "#8E897E"), linie(sp.map(p => eckig(p)).join(""), 1))
        // Door
        o.push(schein(B, 0, 4, 48, "#EDEBDD", 0.55), B.eck([[-22, -46], [22, -46], [22, 46], [-22, 46]], "#6E685E", { w: 2.8 }), B.eck([[-15, -46], [15, -46], [15, 39], [-15, 39]], "#F6F2E2", { w: 2.2, tiefe: 0, strich: 0 }), B.eck([[-15, -46], [-15, 39], [-34, 32], [-34, -56]], "#8A8478", { w: 2.4 }), B.striche([[[-30, -46], [-30, -10], [-20, -7], [-20, -42], [-30, -46]], [[-30, 2], [-30, 26], [-20, 30], [-20, 5], [-30, 2]]], 1.4), B.punkt(-31, -14, 2.4), B.teil([[-15, -46, 1], [15, -46, 1], [30, -62], [-6, -64]], "#E3DFD0", { w: 1.6, tiefe: 0 }))
        o.push(B.striche([[[-4, -40], [-4, -8], [2, 2], [8, -8], [7, -40]]], 1.2, "#B9B4A6"), B.teil([[-3, -36, 1], [-4, -16], [-2, -8], [4, -8], [6, -16], [6, -36, 1]], "#8E897E", { w: 1.8, tiefe: 2 }), B.kreis(1, -2, 4.6, "#8E897E", { w: 1.8, tiefe: 1 }))
        return o.join("")
    }
}
void beschnitten; void glatt; void linienzug
