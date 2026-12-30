// Second batch of landscape images: Salzstrasse, Dunkler Forst and random (480 x 300), plus the three books of the Chronicle (1080 x 360).
// The same building blocks as bauten-szenen.mjs. Usage: node szenen-2.mjs [names]
import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { deflateSync } from "node:zlib"
import { ART, TINTE, TMP, abtasten, aquarell, dunkler, eckig, feder, federn, fleck, form, gruppe, heller, innen, kreis, kreisPfad, kurve, misch, pngLesen, rastern, rauschen, ring, schraffur, sichern, strahl, svg, umriss, verlauf, vieleck, zufall } from "./figuren-stift.mjs"
import { FARBE, auf, balken, berg, busch, flaeche, haus, kogge, laubbaum, mauer, mitte, raum, steine, tanne, turm } from "./bauten-bausteine.mjs"
import { BAUTEN } from "./bauten.mjs"

const bau = (name, x, y, k, ohne = 1) => gruppe(BAUTEN[name]().slice(ohne).flat(9), `translate(${x} ${y}) scale(${k})`)
const e = l => l.map(p => [...p, 1])

// ---- Landscape, as in bauten-szenen.mjs

function huegel(kamm, unten, farbe, { w = 2.6, schraff = true, zz = zufall(kamm[0][1]) } = {}) {
    const linie = abtasten(kamm, false, 8), s = []
    const o = [form(kurve(kamm) + `L${kamm[kamm.length - 1][0]} ${unten}L${kamm[0][0]} ${unten}Z`, farbe), form(kurve(kamm.map(p => [p[0], p[1] + 2])) + `L${kamm[kamm.length - 1][0]} ${kamm[kamm.length - 1][1] + 22}` + kurve(kamm.map(p => [p[0], p[1] + 16]).reverse()).replace("M", "L") + "Z", heller(farbe, 0.4), 0.5)]
    if (schraff) for (let i = 2; i < linie.length - 2; i++) { const [a, b] = [linie[i - 1], linie[i + 1]]; if (b[1] - a[1] > 0.5 && zz() < 0.75) { const l = zz.von(12, 26), x = linie[i][0] + zz.um(3); s.push([[x, linie[i][1] + 3], [x + l * 0.16, linie[i][1] + l * 0.5], [x + l * 0.42, linie[i][1] + l]]) } }
    o.push(federn(s, 1.5, { an: 0.8, o: 0.7 }), feder(linie.filter((_, i) => i % 3 === 0 || i === linie.length - 1), w * 1.25, { an: 0.55, ab: 0.45 }))
    return o
}
const wiese = (poly, n, zz, farbe = "#66702f") => { const o = [], p = abtasten(poly), xs = p.map(q => q[0]), ys = p.map(q => q[1]); for (let i = 0; i < n; i++) { const x = zz.von(Math.min(...xs), Math.max(...xs)), y = zz.von(Math.min(...ys), Math.max(...ys)); if (innen(p, x, y)) o.push([[x, y], [x - 2, y - 6]], [[x + 2, y], [x + 3, y - 7]], [[x + 4, y], [x + 7, y - 5]]) } return federn(o, 1.5, { farbe, an: 0.8 }) }
function acker(a, b, c, d, farbe, n, art) {
    const q = auf(a, b, c, d), t = dunkler(farbe, 0.45), l = Array.from({ length: n }, (_, i) => [q((i + 0.5) / n, 0.03), q((i + 0.5) / n, 0.97)])
    return [vieleck([a, b, c, d], farbe), federn(l, art === "korn" ? 3 : 2.2, { farbe: t, an: 0.6, ab: 0.6, o: 0.85 }), ring(eckig([a, b, c, d]), TINTE, 1.8)]
}
function wald(poly, n, von, bis, zz, nadel = 0.6) {
    const p = abtasten(poly), xs = p.map(q => q[0]), ys = p.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), b = []
    for (let v = 0; b.length < n && v < n * 40; v++) { const x = zz.von(Math.min(...xs), Math.max(...xs)), y = zz.von(y0, y1), h = von + (bis - von) * (y - y0) / (y1 - y0 || 1); if (innen(p, x, y) && b.every(t => Math.hypot(t[0] - x, (t[1] - y) * 2) > h * 0.3)) b.push([x, y, h * zz.von(0.85, 1.12), zz() < nadel]) }
    return b.sort((a, c) => a[1] - c[1]).map(([x, y, h, t]) => (t ? tanne : laubbaum)(x, y, h, { zz }))
}
// Edges of a band from the centre line [x, y, width]
function raender(linie) {
    const m = abtasten(linie.map(p => [p[0], p[1]]), false, 8), b = abtasten(linie.map(p => [p[2], 0]), false, 8), li = [], re = []
    m.forEach((p, i) => { const a = m[Math.max(0, i - 1)], c = m[Math.min(m.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, h = b[i][0] / 2; li.push([p[0] - (c[1] - a[1]) / l * h, p[1] + (c[0] - a[0]) / l * h * 0.72]); re.push([p[0] + (c[1] - a[1]) / l * h, p[1] - (c[0] - a[0]) / l * h * 0.72]) })
    return [li, re, m]
}
function fluss(linie, farbe = "#86aebb", glanz = "#e2eeea") {
    const [li, re, m] = raender(linie), z = zufall(4), s = []
    m.forEach((q, i) => { if (i % 5) return; const b = linie[Math.min(linie.length - 1, Math.floor(i / 8))][2], x = q[0] + z.um(b * 0.22), l = Math.min(16, b * 0.3); s.push([[x - l, q[1]], [x - l * 0.4, q[1] - l * 0.2], [x + l * 0.2, q[1]], [x + l, q[1] - l * 0.12]]) })
    return [vieleck([...li, ...re.slice().reverse()], farbe), ring(eckig(li, false), TINTE, 2.2), ring(eckig(re, false), TINTE, 2.2), federn(s, 1.8, { farbe: "#2f6474", an: 0.3 }), federn(s.map(k => k.map(([x, y]) => [x + 5, y + 5])), 1.8, { farbe: glanz, an: 0.3 })]
}
// Several paths together: first all edges, then all areas. This keeps the crossing open.
function wege(linien, farbe = "#e6d3a6") {
    const r = linien.map(raender), z = zufall(6), spur = []
    for (const [li, re] of r) for (let i = 3; i < li.length - 3; i += 2) { const b = Math.hypot(re[i][0] - li[i][0], re[i][1] - li[i][1]); if (b < 12) continue; for (const t of [0.3, 0.7]) if (z() < 0.6) { const p = mitte(li[i], re[i], t), q = mitte(li[i + 2], re[i + 2], t); spur.push([p, q]) } }
    return [...r.map(([li, re]) => ring(eckig(li, false), "#6b5334", 4) + ring(eckig(re, false), "#6b5334", 4)), ...r.map(([li, re]) => vieleck([...li, ...re.slice().reverse()], farbe)), federn(spur, 1.7, { farbe: "#b0946a", an: 0.3, ab: 0.3 })]
}
const wolke = (x, y, k, f = "#fbf6e6") => gruppe([umriss([[0, 0, 1], [6, -14], [22, -14], [30, -28], [54, -28], [62, -14], [82, -14], [92, 0, 1]], f, 2.6), federn([[[30, -6], [46, -10], [58, -5]], [[14, -5], [22, -9], [30, -6]]], 2, { an: 0.4, ab: 0.4, o: 0.7 })], `translate(${x} ${y}) scale(${k})`)
const vogel = (x, y, g) => federn([[[x - g, y - g * 0.3], [x - g * 0.45, y - g * 0.55], [x, y]], [[x, y], [x + g * 0.45, y - g * 0.55], [x + g, y - g * 0.35]]], g * 0.26, { an: 0.3, ab: 0.5 })
const sonne = (x, y, r, f = "#efbe55", s1 = "#b98222") => { const s = []; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; s.push([[x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * (i % 2 ? 1.7 : 2.1), y + Math.sin(a) * r * (i % 2 ? 1.7 : 2.1)]]) } return [federn(s, r * 0.16, { farbe: s1, an: 0.8 }), kreis(x, y, r + 1.4, TINTE), kreis(x, y, r - 0.8, f), fleck([[x + r * 0.2, y - r * 0.8], [x + r * 0.85, y - r * 0.2], [x + r * 0.7, y + r * 0.6], [x, y + r * 0.9], [x + r * 0.45, y]], misch(f, "#a5521a", 0.4), 0.6)] }
function bruecke(x, y, l, h, bogen = 3) {
    const o = [], st = "#dccfb2", r = l / bogen * 0.34
    let d = `M${x} ${y - h * 0.55}Q${x + l / 2} ${y - h * 1.35} ${x + l} ${y - h * 0.55}L${x + l} ${y}L${x} ${y}Z`, loch = ""
    for (let i = 0; i < bogen; i++) { const m = x + l * (i + 0.5) / bogen, rr = i === (bogen - 1) / 2 ? r * 1.12 : r; loch += `M${m - rr} ${y}A${rr} ${rr} 0 0 1 ${m + rr} ${y}Z` }
    o.push(`<path d="${d}${loch}" fill="${st}" fill-rule="evenodd"/>`, ring(d, TINTE, 2.6), ring(loch, TINTE, 2.2))
    // Wall joints and parapet
    const zz = zufall(9); let f = ""
    for (let i = 0; i < l / 9; i++) { const u = zz(), px = x + 4 + (l - 12) * u, py = y - h * (0.42 + 1.56 * u * (1 - u)) + zz.von(6, 12); if (!Array.from({ length: bogen }, (_, j) => x + l * (j + 0.5) / bogen).some(m => Math.hypot(px + 3 - m, py - y) < r * 1.12 + 5)) f += `M${px.toFixed(1)} ${py.toFixed(1)}l7 0l0 -4` }
    o.push(ring(f, "#8a7a62", 1.3), ring(`M${x} ${y - h * 0.4}Q${x + l / 2} ${y - h * 1.18} ${x + l} ${y - h * 0.4}`, TINTE, 1.6))
    for (let i = 1; i < bogen; i++) { const p = [[x + l * i / bogen - 4, y + 3], [x + l * i / bogen - 4, y - h * 0.45], [x + l * i / bogen + 4, y - h * 0.45], [x + l * i / bogen + 4, y + 3]]; o.push(vieleck(p, "#b9a684"), ring(eckig(p), TINTE, 1.8)) }
    return o
}
const meer = (y0, unten, x0, x1, zz, n = 40, farbe = "#7fabb9") => { const s = []; for (let i = 0; i < n; i++) { const y = zz.von(y0 + 8, unten), x = zz.von(x0, x1), l = 6 + (y - y0) / (unten - y0) * 16; s.push([[x, y], [x + l * 0.3, y - l * 0.2], [x + l * 0.6, y], [x + l, y - l * 0.1]]) } return [vieleck([[x0, y0], [x1, y0], [x1, unten], [x0, unten]], farbe), ring(`M${x0} ${y0}L${x1} ${y0}`, TINTE, 2), federn(s, 2, { farbe: "#2f6474", an: 0.3 }), federn(s.filter((_, i) => i % 2).map(k => k.map(([x, y]) => [x + 3, y + 5])), 2, { farbe: "#e4efec", an: 0.3 })] }
function insel(x, y, b, h, farbe = "#b6c07c") { return [umriss([[x - b / 2, y, 1], [x - b * 0.42, y - h * 0.6], [x - b * 0.15, y - h], [x + b * 0.2, y - h * 0.9], [x + b * 0.44, y - h * 0.5], [x + b / 2, y + 2, 1], [x + b * 0.2, y + h * 0.35], [x - b * 0.25, y + h * 0.3]], "#dcc595", 2.6), fleck([[x - b * 0.42, y - h * 0.18], [x - b * 0.36, y - h * 0.62], [x - b * 0.13, y - h * 0.94], [x + b * 0.2, y - h * 0.84], [x + b * 0.4, y - h * 0.46], [x + b * 0.42, y - h * 0.1], [x, y + h * 0.06]], farbe)] }

const TAG = [[0, "#cfdcd6"], [0.55, "#ece6cc"], [1, "#f3e6c2"]], MORGEN = [[0, "#bccfd3"], [0.42, "#e3dccb"], [0.75, "#f2cfa4"], [1, "#f4b98a"]], ABEND = [[0, "#a7a3b8"], [0.36, "#cfa9a6"], [0.7, "#eeb27c"], [1, "#f6d08a"]], NEBEL = [[0, "#a3b8ad"], [0.6, "#cdd8c6"], [1, "#e6e5cb"]]
function blatt(teile, w, h, stufen = TAG, defs = "") { return svg(w, h, [`<path d="M0 0L${w} 0L${w} ${h}L0 ${h}Z" fill="url(#h)"/>`, teile], verlauf("h", stufen, [0, 0, 0, h * 0.62]) + defs) }

// ---- Figures, animals and goods. Origin in the middle on the ground.

const bei = (o, x, y, k = 1, links = false) => gruppe(o.flat(9), `translate(${x} ${y}) scale(${links ? -k : k} ${k})`)

const fass = (x, y, k = 1, f = "#a5703f") => bei([umriss([[-9, -22, 1], [-11.5, -11], [-9, 0, 1], [0, 3], [9, 0, 1], [11.5, -11], [9, -22, 1]], f, 2.4), form(kreisPfad(0, -22, 9, 3.4), "#d5aa6e"), ring(kreisPfad(0, -22, 9, 3.4) + "M-11 -15Q0 -10 11 -15M-11 -6Q0 -1 11 -6", TINTE, 1.8), fleck([[3, -18], [9, -20], [10.5, -11], [8, 0], [3, 2]], "#3f2412", 0.4)], x, y, k)
const salzfass = (x, y, k = 1) => [fass(x, y, k), bei([umriss([[-9.5, -21, 1], [-6, -27], [0, -30], [6, -27], [9.5, -21, 1], [0, -18]], "#fbf8ee", 2)], x, y, k)]
const sack = (x, y, k = 1, f = "#f3ead2") => bei([umriss([[-11, 0, 1], [-13, -9], [-8, -19], [-3, -22, 1], [-6, -28, 1], [0, -26], [6, -28, 1], [3, -22, 1], [9, -19], [13, -9], [11, 0, 1], [0, 2]], f, 2.4), fleck([[4, -20], [10, -16], [12, -8], [10, 0], [2, 1], [6, -9]], "#8d7a5c", 0.45), ring("M-4 -22L4 -22", "#8c3a24", 3)], x, y, k)

function salzhaufen(x, y, b, h, zz) {
    const o = [umriss([[-b / 2, 0, 1], [-b * 0.34, -h * 0.42], [-b * 0.13, -h * 0.9], [0, -h], [b * 0.12, -h * 0.88], [b * 0.33, -h * 0.42], [b / 2, 0, 1], [b * 0.22, h * 0.1], [-b * 0.22, h * 0.1]], "#fdfaf0", 2.8), fleck([[b * 0.03, -h * 0.95], [b * 0.13, -h * 0.82], [b * 0.33, -h * 0.38], [b * 0.46, 0], [b * 0.2, h * 0.07], [-b * 0.05, h * 0.07], [b * 0.12, -h * 0.3]], "#a9b8c2", 0.75)], s = [], k = []
    for (let i = 0; i < b / 6; i++) { const t = zz.von(0.25, 0.9), u = zz.um(0.36) * t * b; k.push([[u, -h * (1 - t)], [u + 2.4, -h * (1 - t) + 1.6]]) }
    for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.17; s.push([[b * 0.1 * t + b * 0.04, -h * (1 - t)], [b * 0.36 * t + b * 0.02, -h * (1 - t) + h * 0.2]]) }
    return bei([...o, federn(k, 1.6, { farbe: "#6f7f8a", an: 0.6, ab: 0.6 }), federn(s, 1.9, { an: 0.7 })], x, y)
}

function pferd(farbe = "#96653e") {
    const o = [], d = dunkler(farbe, 0.34)
    o.push(umriss([[13, -26, 1], [23, -26, 1], [26, -13], [32, -3, 1], [25, 0, 1], [18, -11]], d, 2.4), umriss([[-28, -26, 1], [-17, -26, 1], [-15, -13], [-10, -1, 1], [-18, 0, 1], [-22, -12]], d, 2.4))
    o.push(feder([[-29, -39], [-39, -33], [-38, -20], [-41, -10]], 9, { an: 0.5, ab: 0.2 }))
    o.push(umriss([[-31, -36], [-24, -43], [-8, -41], [6, -41], [15, -46], [23, -59], [29, -66], [31, -73, 1], [36, -65], [43, -57], [50, -47], [47, -42], [40, -43], [34, -48], [30, -40], [28, -29], [22, -21], [20, -12], [21, 0, 1], [13, 0, 1], [13, -12], [10, -20, 1], [-6, -18], [-17, -21, 1], [-21, -12], [-21, 0, 1], [-29, 0, 1], [-29, -13], [-33, -25]], farbe, 2.8))
    o.push(fleck([[-31, -30], [-20, -24], [-4, -24], [10, -26], [24, -34], [27, -28], [20, -21], [8, -20], [-8, -18], [-20, -21]], d, 0.65), federn([[[28, -67], [20, -60], [13, -48]], [[26, -62], [18, -54], [10, -46]], [[31, -70], [25, -64], [18, -57]]], 4.2, { an: 0.7 }))
    o.push(kreis(39, -56, 1.7, TINTE), ring("M44 -53L41 -45M34 -61L44 -53M34 -61L36 -47", "#7a2a1e", 2))
    // Horse collar and traces
    o.push(ring("M17 -45Q24 -32 27 -27", TINTE, 6), ring("M17 -45Q24 -32 27 -27", "#c0503a", 3), ring("M20 -36L-34 -32", TINTE, 2.2))
    return o
}
const rad = (x, y, r) => [kreis(x, y, r + 1.4, TINTE), kreis(x, y, r - 1.2, "#c79b62"), kreis(x, y, r * 0.68, TINTE), kreis(x, y, r * 0.68 - 1.6, "#8a6a45"), ring([0, 1, 2, 3].map(i => { const a = i * Math.PI / 4 + 0.3, c = Math.cos(a) * r * 0.72, s = Math.sin(a) * r * 0.72; return `M${x - c} ${y - s}L${x + c} ${y + s}` }).join(""), TINTE, 3.6), ring([0, 1, 2, 3].map(i => { const a = i * Math.PI / 4 + 0.3, c = Math.cos(a) * r * 0.72, s = Math.sin(a) * r * 0.72; return `M${x - c} ${y - s}L${x + c} ${y + s}` }).join(""), "#d9b27a", 1.5), kreis(x, y, 3.4, TINTE), kreis(x, y, 1.8, FARBE.gold)]
// Cart to the right. art: salz (open load), fass, plane
function karren(art) {
    const o = [ring("M30 -24L84 -32", TINTE, 5.4), ring("M30 -24L84 -32", FARBE.holzHell, 2.4)]
    if (art === "salz") o.push(umriss([[-38, -36, 1], [-32, -48], [-20, -60], [-5, -65], [10, -60], [24, -47], [32, -36, 1]], "#fdfaf0", 2.8), fleck([[0, -63], [12, -57], [24, -45], [30, -37], [0, -37], [12, -48]], "#a9b8c2", 0.75), federn([[[-22, -50], [-18, -46]], [[-10, -56], [-6, -52]], [[-28, -42], [-24, -39]], [[-6, -46], [-2, -43]], [[14, -52], [22, -44]], [[8, -58], [15, -51]]], 1.8, { an: 0.7, farbe: "#5f6f7a" }))
    if (art === "fass") for (const [x, y] of [[-27, -36], [-3, -36], [21, -36], [-15, -55], [9, -55]]) o.push(kreis(x, y - 9, 11.5, TINTE), kreis(x, y - 9, 9.4, "#c08a52"), ring(kreisPfad(x, y - 9, 6), "#7a4f26", 1.6), ring(`M${x - 6} ${y - 9}L${x + 6} ${y - 9}M${x} ${y - 15}L${x} ${y - 3}`, "#7a4f26", 1.2))
    if (art === "plane") o.push(umriss([[-40, -36, 1], [-42, -58], [-30, -72], [-4, -76], [24, -72], [36, -58], [34, -36, 1]], "#f3e7cb", 2.8), fleck([[18, -72], [34, -58], [32, -38], [10, -38], [22, -54]], "#a08a6c", 0.5), ring("M-22 -73C-28 -60 -26 -46 -24 -37M14 -74C20 -60 18 -46 16 -37", TINTE, 2.2), ring("M-40 -44L34 -44", "#b4322a", 2.4))
    o.push(flaeche([[-42, -37], [36, -37], [31, -17], [-37, -17]], "#a5703f", 2.6), vieleck([[-38, -21], [32, -21], [31, -17], [-37, -17]], "#3f2412", 0.45), federn([[[-41, -30], [34, -30]], [[-39, -23], [33, -23]]], 1.7, { an: 0.7, ab: 0.7 }), ring("M-18 -36L-17 -18M12 -36L11 -18", TINTE, 2.2))
    o.push(rad(-20, -14, 13.5), rad(18, -14, 13.5))
    return o
}
// Carter walking beside the wagon (from the side, to the right)
function fuhrmann(rock = "#3f6f92") {
    return [umriss([[-7, -22, 1], [0, -22, 1], [-4, -10], [-7, 0, 1], [-14, 0, 1], [-10, -10]], "#6b4a30", 2.2), umriss([[-1, -22, 1], [7, -22, 1], [9, -10], [13, 0, 1], [5, 0, 1], [2, -10]], "#80593a", 2.2), umriss([[-8, -48, 1], [6, -48, 1], [10, -18, 1], [-11, -18, 1]], rock, 2.4), fleck([[2, -46], [6, -46], [9, -20], [0, -20]], "#1c1420", 0.3), kreis(1, -54, 7.4, TINTE), kreis(1, -54, 5.6, "#ecc39b"), umriss([[-10, -57, 1], [-5, -59], [-4, -66], [5, -66], [6, -59], [13, -57, 1], [1, -55]], "#80593a", 2.2), ring("M2 -40L16 -34L22 -62", TINTE, 4.6), ring("M2 -40L15 -34.4", heller(rock, 0.15), 2.4), ring("M16.4 -34L22 -62", "#b98352", 1.8)]
}
const gespann = (x, y, k, art, m = {}) => bei([bei(karren(art), 0, 0), bei(pferd(m.pferd), 98, 2, 0.94), m.mann === undefined ? "" : bei(fuhrmann(m.rock), m.mann, 7, 0.95)], x, y, k, m.links)

// Wanderer from behind. m: rock, umhang, hut, buendel, stab, hund
function wanderer(m = {}) {
    const o = [], rock = m.rock || "#b98352", um = m.umhang, hut = m.hut || "#80593a"
    if (m.stab) o.push(ring("M-22 -70L-25 0", TINTE, 5), ring("M-22 -69L-25 -1", "#b98352", 2.4))
    // Legs in stride
    o.push(umriss([[-10, -36, 1], [-1, -36, 1], [-2, -18], [-4, -1, 1], [-12, 0, 1], [-12, -18]], "#6d5a48", 2.4), umriss([[1, -36, 1], [10, -36, 1], [12, -20], [10, -8, 1], [4, -8, 1], [3, -20]], "#5a4a3c", 2.4))
    o.push(umriss([[-13, -13, 1], [-3, -13, 1], [-3, 1, 1], [-15, 1, 1]], "#5a3719", 2.2), umriss([[3, -16, 1], [12, -17, 1], [12, -4, 1], [2, -3, 1]], "#4a2c14", 2.2))
    // Arms and coat
    o.push(umriss([[-13, -72, 1], [-19, -62], [-24, -50, 1], [-19, -46, 1], [-11, -54, 1]], dunkler(rock, 0.1), 2.4), kreis(-22, -48, 4.2, TINTE), kreis(-22, -48, 2.8, "#ecc39b"))
    o.push(umriss([[-12, -75], [0, -78], [12, -75], [14, -54], [18, -30, 1], [0, -27], [-17, -30, 1], [-14, -54]], rock, 2.8), fleck([[5, -75], [12, -73], [13, -54], [16, -31], [4, -29], [8, -52]], "#2a1a14", 0.35), ring("M-14 -52Q0 -48 14 -52", TINTE, 4.6), ring("M-14 -52Q0 -48 14 -52", "#5a3719", 2), federn([[[-6, -46], [-8, -32]], [[2, -46], [2, -30]]], 1.8))
    if (um) o.push(umriss([[-11, -79, 1], [0, -76], [11, -79, 1], [17, -62], [20, -38, 1], [0, -33], [-20, -38, 1], [-17, -62]], um, 2.8), fleck([[6, -76], [12, -74], [18, -40], [6, -36], [11, -58]], "#1c1420", 0.32), federn([[[-7, -68], [-10, -40]], [[1, -66], [1, -38]], [[8, -66], [12, -42]]], 2))
    // Stick with bundle over the right shoulder
    if (m.buendel) o.push(ring("M4 -58L34 -96", TINTE, 5), ring("M4 -58L34 -96", "#b98352", 2.4), umriss([[27, -92, 1], [38, -92], [47, -84], [46, -72], [36, -66], [25, -70], [22, -82]], m.buendel, 2.8), fleck([[38, -91], [46, -83], [45, -73], [36, -68], [28, -71], [40, -78]], "#2a1014", 0.35), ...[[30, -82], [37, -84], [33, -75], [41, -77]].map(([x, y]) => kreis(x, y, 1.5, "#f6ead0")), umriss([[27, -92, 1], [20, -98], [29, -99, 1], [33, -106], [36, -96, 1], [34, -91, 1]], m.buendel, 2.2), umriss([[8, -72, 1], [15, -68], [15, -60], [8, -56], [3, -60, 1]], heller(rock, 0.1), 2.4), kreis(8, -61, 4, TINTE), kreis(8, -61, 2.6, "#ecc39b"))
    // Head from behind
    o.push(kreis(0, -84, 9.4, TINTE), kreis(0, -84, 7.4, m.haar || "#7a4a26"), umriss([[-17, -87], [-9, -91, 1], [9, -91, 1], [17, -87], [8, -83], [-8, -83]], hut, 2.4), umriss([[-9, -90, 1], [-8, -100], [0, -104], [8, -100], [9, -90, 1], [0, -88]], hut, 2.4), fleck([[2, -102], [7, -99], [8, -91], [2, -90]], "#1c1420", 0.3), ring("M-8.6 -92Q0 -89.6 8.6 -92", m.schnur || "#b4322a", 2.6))
    if (m.feder) o.push(umriss([[7, -92, 1], [14, -102], [22, -110, 1], [20, -100], [11, -91, 1]], m.feder, 2))
    return o
}
const hund = f => [umriss([[-3, -11, 1], [1, -11, 1], [0, 0, 1], [-4, 0, 1]], dunkler(f, 0.4), 1.8), umriss([[-14, -10, 1], [-10, -10, 1], [-10, 0, 1], [-14, 0, 1]], dunkler(f, 0.3), 1.8), umriss([[7, -10, 1], [11, -10, 1], [12, 0, 1], [8, 0, 1]], dunkler(f, 0.3), 1.8), feder([[-15, -18], [-22, -24], [-23, -32]], 5, { an: 0.8 }), umriss([[-16, -15], [-10, -21], [3, -20], [7, -27], [12, -34], [19, -34], [22, -29], [30, -26], [29, -21], [20, -20], [14, -14], [12, -8], [4, -7], [-10, -8]], f, 2.4), umriss([[11, -33, 1], [15, -33], [15, -24], [11, -20], [8, -26]], dunkler(f, 0.45), 1.8), kreis(20, -29, 1.4, TINTE), kreis(29, -24.5, 1.8, TINTE), ring("M8 -22L13 -15", "#b4322a", 2.6)]

// Stag, head raised to the right
function hirsch(f = "#a86f3e", geweih = true) {
    const o = [], d = dunkler(f, 0.35), bein = (p, q) => umriss(p, q, 2.2)
    if (geweih) { const g = []; for (const [q, dx] of [[1, 0], [0.8, 7]]) g.push([[30 + dx, -76], [24 + dx, -88], [26 + dx, -100 * q - 4], [34 + dx, -112 * q]], [[25 + dx, -88], [17 + dx, -94], [15 + dx, -102]], [[25 + dx, -96 * q - 2], [35 + dx, -100 * q]]); o.push(federn(g, 5.4, { an: 0.9, ab: 0.35 }), federn(g, 2.4, { an: 0.9, ab: 0.3, farbe: "#e6d3a6" })) }
    o.push(bein([[13, -30, 1], [21, -30, 1], [20, -15], [22, 0, 1], [16, 0, 1], [15, -15]], d), bein([[-25, -32, 1], [-15, -32, 1], [-17, -18], [-13, -10], [-13, 0, 1], [-19, 0, 1], [-20, -10]], d))
    o.push(umriss([[-30, -44], [-22, -51], [-6, -49], [10, -50], [19, -56], [25, -69], [30, -78], [22, -83, 1], [33, -81], [40, -75], [50, -68], [49, -63], [40, -63], [35, -60], [31, -48], [28, -38], [24, -28], [25, -14], [27, 0, 1], [21, 0, 1], [19, -14], [16, -29, 1], [-4, -27], [-15, -31, 1], [-22, -19], [-23, -9], [-22, 0, 1], [-28, 0, 1], [-29, -10], [-29, -20], [-33, -32]], f, 2.8))
    o.push(fleck([[-30, -38], [-18, -33], [0, -32], [16, -36], [27, -46], [29, -38], [23, -28], [8, -28], [-8, -27], [-20, -28]], d, 0.6), fleck([[-33, -44], [-27, -43], [-27, -34], [-33, -34]], "#f6ead0"), fleck([[22, -52], [28, -58], [30, -48], [26, -40]], "#e6cfa0", 0.75), kreis(38, -72, 1.7, TINTE), kreis(49.4, -66.4, 2, TINTE))
    return o
}
const hahn = [feder([[-6, -13], [-15, -22], [-19, -12]], 5.4, { an: 0.8 }), feder([[-6, -12], [-13, -16], [-15, -6]], 4.6, { an: 0.8, farbe: "#2f5d4c" }), umriss([[-8, -12], [-2, -10], [3, -16], [5, -24], [10, -25], [11, -20], [9, -12], [5, -5], [-2, -3], [-7, -6]], "#c4622e", 2), umriss([[4, -24, 1], [4, -29], [7, -27, 1], [9, -30], [11, -25, 1]], FARBE.rot, 1.6), vieleck([[11, -23], [16, -21], [11, -20]], "#e9b93a"), ring("M0 -4L0 0M4 -5L4 0", TINTE, 1.8)]

const wegweiser = (x, y) => bei([flaeche([[-3, 0], [-3, -58], [3, -58], [3, 0]], "#8a5a35", 2.2), flaeche([[-6, -54], [22, -54], [30, -47], [22, -40], [-6, -40]], "#d2a56c"), flaeche([[6, -36], [-20, -36], [-28, -29.5], [-20, -23], [6, -23]], "#c0915a"), ring("M0 -47L18 -47M-16 -29.5L1 -29.5", "#7a5330", 2)], x, y)
// Fence of slats between foot points
function zaun(pts, h = 18) {
    const o = [], z = zufall(4)
    for (const k of [0.4, 0.78]) o.push(ring(kurve(pts.map(p => [p[0], p[1] - h * k])), TINTE, 4.6), ring(kurve(pts.map(p => [p[0], p[1] - h * k])), "#b98b58", 2.2))
    for (const p of pts) o.push(flaeche([[p[0] - 2.2, p[1]], [p[0] - 2.2, p[1] - h - z() * 2], [p[0] + 2.4, p[1] - h], [p[0] + 2.4, p[1]]], "#b98b58", 1.8))
    return o
}

// Pointed church tower with nave, as in bauten.mjs
function kirche(x, y, k = 1, dach = FARBE.schiefer, schiff = FARBE.ziegelAlt) {
    const o = [], w = 30 * k, p = raum(x, y), h = 78 * k, s = 58 * k
    o.push(haus(x + 10 * k, y + 2 * k, 38 * k, 78 * k, 34 * k, 34 * k, { dach: schiff, tuer: 0, fenster: [], giebelfenster: 0, seitenfenster: [0.35, 0.6, 0.85] }), spitzturm(x, y, w, h, s, dach))
    const f = p(w * 0.5, 0, h - 20 * k), g = p(w, w * 0.5, h - 20 * k)
    for (const [a, b] of [f, g]) o.push(form(`M${a - 4 * k} ${b + 7 * k}L${a - 4 * k} ${b - 4 * k}A${4 * k} ${5 * k} 0 0 1 ${a + 4 * k} ${b - 4 * k}L${a + 4 * k} ${b + 7 * k}Z`, "#37302c"))
    return o
}
// Square tower with pyramid roof and cross
function spitzturm(x, y, w, h, s, dach, wand = FARBE.wand) {
    const p = raum(x, y), o = [], sp = p(w / 2, w / 2, h + s), u = w * 0.1
    o.push(flaeche([p(0, 0), p(w, 0), p(w, 0, h), p(0, 0, h)], wand, 2.4), flaeche([p(w, 0), p(w, w), p(w, w, h), p(w, 0, h)], misch(wand, "#8f6f4c", 0.45), 2.4))
    o.push(flaeche([p(-u, -u, h), p(w + u, -u, h), sp], dach, 2.4), flaeche([p(w + u, -u, h), p(w + u, w + u, h), sp], dunkler(dach, 0.4), 2.4))
    o.push(federn([0.3, 0.55, 0.8].map(t => [mitte(p(-u, -u, h), sp, 1 - t), mitte(p(w + u, -u, h), sp, 1 - t)]), 1.5, { farbe: dunkler(dach, 0.5), an: 0.6, ab: 0.6 }))
    o.push(ring(`M${sp[0]} ${sp[1]}l0 -11m-4 4l8 0`, TINTE, 4.2), ring(`M${sp[0]} ${sp[1]}l0 -10.6m-3.6 3.6l7.2 0`, FARBE.gold, 1.7))
    return o
}
// Large church with two towers, rose window and buttresses. x, y: foot at the front left
function dom(x, y, k = 1) {
    const o = [], p = raum(x, y, k), W = 78, w = 24, H = 108, wand = "#f0e6cd", seite = "#b8a283", spitz = (c, b, h) => { const [a, d] = c; return form(`M${a - b} ${d}L${a - b} ${d - h * 0.6}Q${a - b * 0.8} ${d - h * 0.9} ${a} ${d - h}Q${a + b * 0.8} ${d - h * 0.9} ${a + b} ${d - h * 0.6}L${a + b} ${d}Z`, "#37302c") }
    // Ship
    o.push(haus(...p(10, 14), (W - 20) * k, 128 * k, 62 * k, 40 * k, { dach: FARBE.schiefer, wand, tuer: 0, fenster: [], giebelfenster: 0, seitenfenster: [], reihe: 6 }))
    const S = W - 10
    for (let i = 0; i < 5; i++) { const v = 44 + i * 23; o.push(spitz(p(S, v + 9, 26), 3.6 * k, 26 * k)); o.push(flaeche([p(S, v, 0), p(S + 12, v, 0), p(S + 12, v, 26), p(S, v, 50)], wand, 1.9), flaeche([p(S + 12, v, 0), p(S + 12, v + 5, 0), p(S + 12, v + 5, 26), p(S + 12, v, 26)], seite, 1.7)) }
    // Ridge turret
    const r = p(W / 2, 96, 98); o.push(flaeche([[r[0] - 5 * k, r[1] + 8 * k], [r[0] - 4 * k, r[1] - 8 * k], [r[0], r[1] - 40 * k], [r[0] + 4 * k, r[1] - 8 * k], [r[0] + 5 * k, r[1] + 8 * k]], "#6f93ad", 2))
    // Towers and gables
    const t = (u, h) => { const [a, b] = p(u, 0); return [spitzturm(a, b, w * k, h * k, 62 * k, FARBE.schiefer, wand), spitz(p(u + w / 2, 0, h - 34), 3.4 * k, 24 * k), spitz(p(u + w, w / 2, h - 34), 3.2 * k, 24 * k), spitz(p(u + w / 2, 0, h - 72), 3.4 * k, 22 * k), spitz(p(u + w, w / 2, h - 72), 3.2 * k, 22 * k), federn([[p(u, 0, h - 40), p(u + w, 0, h - 40), p(u + w, w, h - 40)].map(q => [...q, 1]), [p(u, 0, h - 78), p(u + w, 0, h - 78), p(u + w, w, h - 78)].map(q => [...q, 1])], 2, { an: 0.8, ab: 0.8 })] }
    o.push(t(0, H))
    o.push(flaeche([p(w, 0), p(W - w, 0), p(W - w, 0, 76), p(W / 2, 0, 98), p(w, 0, 76)], wand, 2.4))
    const f = p(W / 2, 0, 62); o.push(kreis(f[0], f[1], 10.5 * k, TINTE), kreis(f[0], f[1], 8.6 * k, "#5f8fa8"), ring([0, 1, 2, 3].map(i => { const a = i * Math.PI / 4, c = Math.cos(a) * 8.6 * k, s = Math.sin(a) * 8.6 * k; return `M${f[0] - c} ${f[1] - s}L${f[0] + c} ${f[1] + s}` }).join(""), TINTE, 1.5), kreis(f[0], f[1], 2.8 * k, "#e9b93a"))
    o.push(spitz(p(W / 2, 0, 0), 9.5 * k, 40 * k), ring(`M${p(W / 2, 0, 0).join(" ")}l0 ${-36 * k}`, "#8a5a35", 2.4))
    o.push(t(W - w, H + 4))
    return o
}

// ---- Scenarios

function salz() {
    const zz = zufall(61)
    return [sonne(418, 40, 14), wolke(26, 52, 0.75), wolke(236, 40, 0.65), vogel(150, 46, 9), vogel(172, 56, 7),
        berg(40, 128, 150, 66, { schnee: 0.4 }), berg(124, 130, 130, 50, { schnee: 0.4 }), berg(452, 126, 130, 44, { schnee: 0.3 }),
        huegel([[-10, 122], [90, 110], [210, 124], [330, 106], [420, 118], [490, 108]], 300, "#a9bb90"), wald([[0, 122], [120, 112], [150, 128], [0, 138]], 20, 18, 26, zz, 0.7), wald([[360, 112], [480, 110], [480, 130], [380, 130]], 16, 18, 26, zz, 0.6),
        huegel([[-10, 154], [110, 138], [250, 148], [380, 134], [490, 146]], 300, "#bcc684"), acker([16, 164], [92, 154], [112, 176], [22, 188], "#dfba58", 10, "korn"), acker([104, 152], [164, 150], [184, 168], [122, 175], "#a9bd6b", 8),
        wege([[[262, 114, 4], [290, 122, 6], [240, 136, 9], [214, 148, 12], [290, 164, 16], [312, 180, 20], [246, 206, 26], [150, 228, 32], [180, 258, 40], [330, 276, 46], [500, 290, 54]], [[-14, 214, 17], [80, 206, 19], [200, 214, 21], [300, 196, 20], [396, 214, 17], [496, 206, 15]]]),
        gespann(266, 151, 0.3, "plane", { links: true }),
        // Inn at the crossroads
        laubbaum(474, 176, 56, { farbe: "#668f4c" }), haus(340, 178, 58, 74, 38, 42, { dach: FARBE.ziegel, fach: 1, licht: true, kamin: 0.62, rauch: 0.9, seitenfenster: [0.2, 0.5, 0.8], zz }),
        ring("M338 146L322 142M326 143L326 150", TINTE, 3), umriss(e([[316, 150], [335, 150], [335, 167], [326, 171], [316, 167]]), FARBE.gold, 2.2), form(eckig([[325.5, 153], [328, 158], [333, 158.5], [329, 162], [330.5, 167], [325.5, 164], [320.5, 167], [322, 162], [318, 158.5], [323, 158]]), "#7a2a1e"),
        fass(412, 214, 0.72), fass(426, 210, 0.72), wegweiser(218, 204),
        gespann(66, 213, 0.46, "fass", { pferd: "#6f5644" }), wiese([[0, 236], [110, 232], [70, 296], [0, 298]], 14, zz), wiese([[210, 226], [330, 220], [330, 250], [240, 246]], 12, zz), gespann(122, 272, 0.92, "salz", { mann: 35 }),
        busch(28, 262, 15), busch(12, 270, 13, "#9ab158"), laubbaum(22, 202, 44, { zz }),
        // Salt store at the front right
        salzhaufen(356, 264, 62, 34, zz), salzhaufen(412, 276, 84, 48, zz), salzfass(330, 284, 0.95), salzfass(354, 290, 0.95), sack(447, 291, 0.95), sack(376, 292, 0.8)]
}

// Distant fir in the haze, outline only
function dunsttanne(x, y, h, f, zz) {
    const b = h * 0.24, li = [], re = []
    for (let i = 1; i <= 4; i++) { const t = i / 4, yy = y - h * 0.95 + h * 0.95 * t, a = b * t ** 0.85 * zz.von(0.92, 1.08); li.push([x - a, yy]); re.push([x + a, yy]); if (i < 4) { li.push([x - a * 0.5, yy - h * 0.045]); re.push([x + a * 0.5, yy - h * 0.045]) } }
    const um = [[x, y - h], ...re, ...li.reverse()]
    return vieleck(um, f) + ring(eckig(um), dunkler(f, 0.32), Math.max(1.2, h * 0.014))
}
const dunst = (x0, x1, y0, y1, id) => `<path d="M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z" fill="url(#${id})"/>`
// Flat patch of mist with soft edge
const nebelfleck = (x, y, b, h) => gruppe(`<circle cx="0" cy="0" r="100" fill="url(#n)"/>`, `translate(${x} ${y}) scale(${b / 200} ${h / 200})`)
const DUNST = (id, y0, y1, o = 0.85) => verlauf(id, [[0, "#eef0e2", 0], [0.45, "#eef0e2", o], [1, "#eef0e2", 0]], [0, y0, 0, y1])

function forst() {
    const zz = zufall(62), reihe = (n, y, h, f, x0 = -10, x1 = 490) => Array.from({ length: n }, (_, i) => dunsttanne(x0 + (x1 - x0) * (i + zz.von(0.2, 0.8)) / n, y + zz.um(4), h * zz.von(0.78, 1.18), f, zz))
    const stammwerk = (x, w, y) => [umriss([[x - w * 0.5, -10, 1], [x + w * 0.5, -10, 1], [x + w * 0.46, y * 0.6], [x + w * 0.62, y - 14], [x + w * 1.05, y, 1], [x + w * 0.2, y + 3, 1], [x - w * 0.3, y + 2, 1], [x - w * 1.1, y, 1], [x - w * 0.62, y - 14], [x - w * 0.48, y * 0.6]], "#6b5038", 3.4), vieleck([[x + w * 0.12, -10], [x + w * 0.48, -10], [x + w * 0.44, y * 0.6], [x + w * 0.6, y - 12], [x + w * 0.9, y - 1], [x + w * 0.2, y]], "#2b201b", 0.6), federn([0.15, 0.32, 0.5, 0.68, 0.84].flatMap((t, i) => [[[x - w * 0.3, y * t], [x - w * 0.26, y * t + 22]], [[x + w * (i % 2 ? 0.05 : -0.1), y * t + 10], [x + w * 0.02, y * t + 34]]]), 2.2)]
    const zweig = [[-10, 40, 1], [16, 34, 1], [22, 46, 1], [38, 32, 1], [50, 47, 1], [62, 30, 1], [80, 42, 1], [86, 26, 1], [106, 34, 1], [102, 18, 1], [124, 20, 1], [112, 4, 1], [120, -10, 1], [-10, -10, 1]], nadeln = [[[6, 26], [22, 18], [44, 16]], [[30, 8], [54, 10], [76, 26]], [[70, 2], [88, 8], [104, 14]], [[48, 22], [58, 24], [64, 28]]]
    return [reihe(18, 126, 112, "#a5bcb0"), dunst(0, 480, 76, 150, "d1"), reihe(16, 150, 126, "#7b9f90"), dunst(0, 480, 108, 172, "d2"), reihe(17, 172, 112, "#527e6e"), dunst(0, 480, 132, 188, "d3"),
        huegel([[-10, 186], [90, 172], [230, 166], [370, 172], [490, 184]], 300, "#a6b878", { schraff: false }), [[166, 174, 62], [190, 172, 52], [326, 173, 64], [304, 171, 50]].map(([x, y, h]) => tanne(x, y, h, { zz, farbe: "#3d6c5d" })),
        [[140, 180, 82], [104, 185, 104], [66, 190, 124], [350, 178, 80], [384, 184, 104], [420, 190, 128]].map(([x, y, h], i) => tanne(x, y, h, { zz, farbe: i % 2 ? "#437262" : "#386656" })), nebelfleck(240, 186, 420, 34),
        fleck([[96, 226], [160, 200], [250, 190], [340, 198], [400, 224], [360, 262], [250, 280], [140, 264]], "#d3d79a", 0.8),
        wege([[[282, 206, 12], [268, 216, 15], [214, 226, 20], [240, 250, 28], [330, 268, 36], [350, 310, 48]]]),
        // Hut in the clearing
        haus(244, 200, 46, 52, 22, 27, { dach: FARBE.schindel, dachart: "bretter", wand: "#b98b58", bretter: true, traufe: 7, kamin: 0.62, rauch: 1.1, licht: true, seitenfenster: [0.3, 0.72], giebelfenster: 0, zz }),
        [[330, 214], [340, 217], [335, 206]].map(([x, y]) => [kreis(x, y, 6, TINTE), kreis(x, y, 4.4, "#ecc98e"), kreis(x, y, 1.3, "#9a6a35")]),
        nebelfleck(120, 212, 190, 20), nebelfleck(392, 226, 170, 20),
        bei(hirsch("#a86f3e", false), 196, 222, 0.42, true), bei(hirsch(), 128, 262, 0.78),
        // Frame of old trunks
        stammwerk(28, 34, 290), stammwerk(452, 38, 294), [p => p, p => [482 - p[0] * 1.08, p[1] * 1.1 + 3, 1]].map(m => [umriss(zweig.map(m), "#33604f", 3), federn(nadeln.map(l => l.map(m).map(q => q.slice(0, 2))), 2.6)]),
        busch(80, 296, 17, "#4d7d5c"), busch(400, 298, 18, "#4d7d5c"), busch(424, 290, 13, "#668f4c"),
        [[92, 282, 1], [104, 287, 0.8], [374, 284, 0.9]].map(([x, y, k]) => bei([umriss([[-3, 0, 1], [-2, -9, 1], [2, -9, 1], [3, 0, 1]], "#f3ead2", 1.8), umriss([[-9, -8, 1], [-6, -15], [0, -18], [6, -15], [9, -8, 1], [0, -7]], FARBE.rot, 2), kreis(-3, -13, 1.4, "#f6ead0"), kreis(3, -12, 1.4, "#f6ead0")], x, y, k)), wiese([[110, 270], [390, 270], [380, 298], [120, 298]], 20, zz)]
}

// Map, compass and dice on the table
function zufallsbild() {
    const zz = zufall(63), o = [], B = [[-10, 58], [58, 128], [128, 196], [196, 262], [262, 310]]
    for (const [i, [a, b]] of B.entries()) o.push(vieleck([[-5, a], [485, a], [485, b], [-5, b]], ["#a97a4e", "#b48556", "#a3744a", "#b08052", "#a5764b"][i]))
    const m = []
    for (const [a, b] of B) for (let i = 0; i < 16; i++) { const y = zz.von(a + 6, b - 6), x = zz.von(-10, 470), l = zz.von(24, 90); m.push([[x, y], [x + l * 0.5, y + zz.um(2.4)], [x + l, y]]) }
    o.push(federn(m, 1.7, { farbe: "#6d4524", an: 0.3, o: 0.75 }), ring(B.slice(1).map(([a]) => `M-5 ${a}L485 ${a}`).join(""), TINTE, 2.6), ...[[70, 30], [398, 92], [30, 226]].map(([x, y]) => [ring(kreisPfad(x, y, 9, 4.5) + kreisPfad(x, y, 4, 2), "#6d4524", 1.7)]))
    // Map: four panels by two rows, folded in zigzag
    const X = [58, 146, 238, 328, 418], oben = [40, 26, 42, 26, 40], mit = [140, 128, 144, 128, 142], unt = [238, 228, 246, 230, 244], schief = [0, 3, 8, 13, 18], P = (i, r) => [X[i] + [0, 4, 9][r] * (i - 2) * 0.5 - 6 + schief[i] * 0.2, [oben, mit, unt][r][i]], q = (i, r) => auf(P(i, r), P(i + 1, r), P(i + 1, r + 1), P(i, r + 1))
    const aussen = [0, 1, 2, 3, 4].map(i => P(i, 0)).concat([P(4, 1)], [4, 3, 2, 1, 0].map(i => P(i, 2)), [P(0, 1)])
    o.push(vieleck(aussen.map(([x, y]) => [x + 9, y + 12]), "#3a2414", 0.5), umriss(e(aussen), "#f6ebcd", 3.4))
    // Terrain on the map: s, t run over the whole sheet
    const K = (s, t) => { const i = Math.min(3, Math.floor(s * 4)), r = t < 0.5 ? 0 : 1; return q(i, r)(s * 4 - i, t * 2 - r) }, zug = l => l.flatMap((p, i) => i < l.length - 1 ? Array.from({ length: 10 }, (_, j) => K(p[0] + (l[i + 1][0] - p[0]) * j / 10, p[1] + (l[i + 1][1] - p[1]) * j / 10)) : [K(...p)])
    const flaechen = (pts, f) => vieleck(zug([...pts, pts[0]]), f)
    o.push(flaechen([[0.012, 0.02], [0.988, 0.02], [0.988, 0.98], [0.012, 0.98]], "#cdd193"), flaechen([[0.62, 0.98], [0.66, 0.8], [0.76, 0.72], [0.86, 0.6], [0.988, 0.56], [0.988, 0.98]], "#86aebb"), ring(eckig(zug([[0.62, 0.98], [0.66, 0.8], [0.76, 0.72], [0.86, 0.6], [0.988, 0.56]]), false), TINTE, 2))
    const fl = abtasten([[0.52, 0.02], [0.5, 0.16], [0.57, 0.3], [0.53, 0.46], [0.62, 0.6], [0.7, 0.76]], false, 8).map(p => K(p[0], p[1])); o.push(ring(eckig(fl, false), TINTE, 9.6), ring(eckig(fl, false), "#86aebb", 5.6))
    o.push(schraffur([K(0.76, 0.86), K(0.96, 0.84), K(0.96, 0.95), K(0.76, 0.96)], { winkel: 2, abstand: 8, w: 1.8, farbe: "#2f6474" }))
    const w1 = abtasten([[0.06, 0.8], [0.2, 0.7], [0.34, 0.74], [0.42, 0.56], [0.36, 0.4], [0.44, 0.28], [0.66, 0.24], [0.82, 0.32]], false, 6).map(p => K(p[0], p[1]))
    o.push(ring(eckig(w1, false), "#6b5334", 7.4), ring(eckig(w1, false), "#ecdcb2", 4))
    // Fold shadows
    for (const i of [1, 3]) o.push(vieleck([P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)], "#5a4326", 0.17), vieleck([P(i, 1), P(i + 1, 1), P(i + 1, 2), P(i, 2)], "#5a4326", 0.17))
    const berge = [[0.09, 0.32, 42, 32], [0.2, 0.3, 50, 42], [0.15, 0.42, 44, 30]]
    for (const [s, t, b, h] of berge) { const p = K(s, t); o.push(berg(p[0], p[1], b, h, { w: 2.2, zz })) }
    for (const [s, t] of [[0.72, 0.42], [0.76, 0.46], [0.8, 0.42], [0.84, 0.47], [0.88, 0.42], [0.68, 0.48], [0.92, 0.47], [0.78, 0.52], [0.72, 0.54]].sort((a, b) => a[1] - b[1])) { const p = K(s, t); o.push(zz() < 0.6 ? tanne(p[0], p[1], 27, { zz }) : laubbaum(p[0], p[1], 25, { zz })) }
    o.push(ring([1, 2, 3].map(i => eckig([P(i, 0), P(i, 1), P(i, 2)], false)).join("") + eckig([0, 1, 2, 3, 4].map(i => P(i, 1)), false), TINTE, 1.7, 0.85), ring(eckig(aussen), TINTE, 2.4))
    const bu = K(0.84, 0.3), do1 = K(0.12, 0.8), do2 = K(0.33, 0.66), sch = K(0.9, 0.8)
    o.push(bau("burg", bu[0] - 32, bu[1] - 52, 0.22, 3), bau("dorf", do1[0] - 30, do1[1] - 48, 0.24), haus(do2[0], do2[1], 16, 18, 9, 10, { dach: FARBE.stroh, dachart: "stroh", fenster: [], seitenfenster: [], giebelfenster: 0, traufe: 3 }), kogge(sch[0] - 8, sch[1] + 6, 0.3))
    // Route of the journey, dashed
    const reise = abtasten([[0.17, 0.62], [0.27, 0.53], [0.36, 0.52], [0.47, 0.44], [0.56, 0.4], [0.7, 0.37]], false, 6)
    o.push(ring(reise.map((p, i) => i % 3 || !reise[i + 1] ? "" : eckig([K(...p), K(...reise[i + 1])], false)).join(""), FARBE.rot, 3.4))
    // Compass at the front right
    const c = [392, 218], z = (r, g) => [c[0] + Math.cos(g * Math.PI / 180) * r, c[1] + Math.sin(g * Math.PI / 180) * r]
    o.push(form(kreisPfad(c[0] + 7, c[1] + 10, 55), "#3a2414", 0.5), kreis(c[0], c[1] - 60, 11, TINTE), kreis(c[0], c[1] - 60, 7.6, FARBE.gold), kreis(c[0], c[1] - 60, 4.4, TINTE), flaeche([[c[0] - 7, c[1] - 57], [c[0] + 7, c[1] - 57], [c[0] + 8, c[1] - 46], [c[0] - 8, c[1] - 46]], "#c8902c", 2.2))
    o.push(kreis(...c, 54, TINTE), kreis(...c, 51.5, "#dca93a"), fleck([z(50, -40), z(50, 0), z(50, 45), z(50, 90), z(50, 125), z(43, 90), z(42, 45), z(43, 0)], "#7a4c10", 0.55), feder([z(47, 170), z(47, 205), z(47, 240)], 4, { farbe: "#fff3c8", an: 0.3 }), kreis(...c, 42.5, TINTE), kreis(...c, 40.5, "#f8efd6"))
    let d = ""; for (let i = 0; i < 24; i++) d += eckig([z(i % 6 ? 36 : 32, i * 15), z(39.5, i * 15)], false)
    o.push(ring(d, TINTE, 1.8), ...[0, 90, 180, 270].map(g => vieleck([z(27, g), z(7, g + 45), c, z(7, g - 45)], "#d9c694")))
    const n = -62; o.push(vieleck([z(34, n), z(8, n + 90), z(8, n - 90)], FARBE.rot), vieleck([z(34, n + 180), z(8, n + 90), z(8, n - 90)], "#2f5d7c"), vieleck([z(34, n), z(8, n + 90), c], "#6e1a14", 0.6), vieleck([z(34, n + 180), z(8, n + 90), c], "#122c40", 0.6), ring(eckig([z(34, n), z(8, n + 90), z(34, n + 180), z(8, n - 90)]), TINTE, 2.4), kreis(...c, 5, TINTE), kreis(...c, 2.8, "#f3dc97"))
    // Two dice at the front left
    const wuerfel = (x, y, s, dreh, f, augen) => { const a = dreh * Math.PI / 180, ex = [Math.cos(a), Math.sin(a) * 0.52], ey = [Math.sin(a) * -1, Math.cos(a) * 0.52], p = (u, v, h) => [x + (ex[0] * u + ey[0] * v) * s, y + (ex[1] * u + ey[1] * v) * s - h * s * 0.86], O = [p(-1, -1, 2), p(1, -1, 2), p(1, 1, 2), p(-1, 1, 2)], L = [p(-1, 1, 2), p(1, 1, 2), p(1, 1, 0), p(-1, 1, 0)], R = [p(1, 1, 2), p(1, -1, 2), p(1, -1, 0), p(1, 1, 0)]
        const punkte = (F, l) => l.map(([u, v]) => { const h = auf(...F), r = 0.095, k = Array.from({ length: 12 }, (_, i) => h(u + Math.cos(i * Math.PI / 6) * r, v + Math.sin(i * Math.PI / 6) * r)); return vieleck(k, f === FARBE.rot ? "#f8efd6" : TINTE) })
        return [vieleck([p(-1, 1, 0), p(1, 1, 0), p(1, -1, 0), [p(1, -1, 0)[0] + s * 0.7, p(1, -1, 0)[1] + s * 0.25], [p(1, 1, 0)[0] + s * 0.6, p(1, 1, 0)[1] + s * 0.3], [p(-1, 1, 0)[0] + s * 0.3, p(-1, 1, 0)[1] + s * 0.2]], "#3a2414", 0.5), flaeche(O, heller(f, 0.3), 3), flaeche(L, f, 3), flaeche(R, dunkler(f, 0.32), 3), punkte(O, augen[0]), punkte(L, augen[1]), punkte(R, augen[2])] }
    const A = { 1: [[0.5, 0.5]], 2: [[0.28, 0.28], [0.72, 0.72]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]], 5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]] }
    o.push(wuerfel(152, 252, 21, 26, "#f3e7cb", [A[5], A[3], A[1]]), wuerfel(86, 268, 21, 48, FARBE.rot, [A[3], A[2], A[4]]))
    return o
}

// ---- The three books of the Chronicle

function lehrjahre() {
    const zz = zufall(71), o = []
    o.push(sonne(268, 142, 27, "#f3b65a", "#c8742a"), wolke(92, 66, 0.95, "#fbeedb"), wolke(430, 54, 0.8, "#fbeedb"), wolke(900, 50, 0.9, "#fbeedb"), vogel(380, 96, 11), vogel(408, 108, 8), vogel(356, 112, 8))
    o.push(berg(560, 172, 200, 66, { schnee: 0.3 }), berg(690, 176, 190, 84, { schnee: 0.34 }))
    o.push(huegel([[-20, 156], [120, 134], [260, 158], [420, 138], [620, 160], [820, 146], [1100, 158]], 360, "#a9b894"), wald([[0, 154], [150, 140], [200, 158], [0, 172]], 26, 22, 32, zz, 0.4), wald([[400, 142], [560, 150], [560, 168], [420, 164]], 24, 20, 30, zz, 0.8))
    o.push(huegel([[-20, 196], [160, 176], [380, 186], [560, 176], [760, 190], [1100, 184]], 360, "#bcc586"), acker([120, 190], [224, 182], [266, 210], [142, 222], "#dfba58", 13, "korn"), acker([240, 184], [336, 184], [386, 206], [280, 212], "#a9bd6b", 11), acker([350, 188], [430, 184], [486, 204], [402, 212], "#c9a674", 9))
    // Village behind the wall
    const k = (x, y, w, d, h, r, m) => haus(x, y, w, d, h, r, Object.assign({ fach: 1, giebelfenster: 0, fenster: [0.22, 0.78], seitenfenster: [0.35, 0.75], zz, reihe: 6 }, m))
    o.push(laubbaum(700, 200, 78, { farbe: "#749a49" }), laubbaum(1052, 176, 84, { farbe: "#668f4c" }), kirche(852, 180, 1.02), k(746, 196, 50, 58, 36, 40, { dach: FARBE.stroh, dachart: "stroh", kamin: 0.6, rauch: 1.1 }), k(960, 196, 50, 60, 38, 40, { dach: FARBE.ziegel, kamin: 0.6, rauch: 1.2 }), k(830, 232, 54, 62, 38, 42, { dach: "#c9714a", kamin: 0.55, licht: true }), k(930, 254, 52, 66, 36, 40, { dach: FARBE.ziegelAlt, kamin: 0.6 }), laubbaum(1040, 262, 74, { farbe: "#86a64c" }))
    // Wall with gate, the gate side faces front left
    o.push(wiese([[220, 240], [540, 240], [540, 280], [220, 290]], 34, zz), wiese([[300, 330], [900, 338], [900, 358], [300, 358]], 44, zz), wiese([[960, 330], [1080, 300], [1080, 356], [960, 356]], 14, zz))
    o.push(wege([[[770, 236, 36], [724, 266, 40], [672, 288, 46], [580, 298, 48], [480, 302, 50], [380, 308, 54], [260, 332, 64], [160, 384, 80]]]))
    o.push(mauer([548, 208], [690, 253], 42), torhaus(690, 253))
    o.push(mauer([759, 274], [930, 328], 42), mauer([938, 330], [1090, 254], 42, { schatten: true }), turm(936, 334, 24, 84, { dach: FARBE.schiefer, spitz: 50, fahne: FARBE.gold, scharten: [[-0.2, 0.4]] }))
    o.push(turm(552, 212, 18, 62, { dach: FARBE.schiefer, spitz: 38 }))
    o.push(busch(600, 246, 14), busch(800, 312, 17), busch(826, 320, 13, "#9ab158"), busch(884, 336, 16, "#668f4c"))
    o.push(zaun([[24, 262], [60, 256], [98, 252], [136, 250], [172, 251]], 22), bei(hahn, 98, 230, 1.05))
    o.push(wegweiser(330, 286))
    o.push(bei(wanderer({ rock: "#4d7f96", buendel: FARBE.rot, hut: "#80593a", feder: "#f3ead2" }), 470, 322, 1.02))
    o.push(laubbaum(40, 344, 124, { zz, farbe: "#749a49" }), laubbaum(112, 366, 92, { zz, farbe: "#86a64c" }), busch(600, 350, 18), busch(636, 356, 14, "#9ab158"))
    return o
}
// Gatehouse: stone below, timber framing above. x, y: foot at the front left
function torhaus(x, y) {
    const w = 80, d = 48, h = 88, p = raum(x, y), o = [haus(x, y, w, d, h, 50, { dach: FARBE.ziegel, tuer: 0, fenster: [], seitenfenster: [], giebelfenster: 0 })], zz = zufall(5), g = 50
    const F = auf(p(0, 0, h), p(w, 0, h), p(w, 0), p(0, 0)), S = auf(p(w, 0, h), p(w, d, h), p(w, d), p(w, 0)), t = 1 - g / h
    o.push(vieleck([F(0.01, t), F(0.99, t), F(0.99, 0.99), F(0.01, 0.99)], FARBE.stein), vieleck([S(0.01, t), S(0.98, t), S(0.98, 0.99), S(0.01, 0.99)], "#a08e74"), steine((a, b) => F(a, t + (1 - t) * b), zz, w, g, 0.36), steine((a, b) => S(a, t + (1 - t) * b), zz, d, g, 0.34, "#6d5d49"))
    o.push(balken([[F(0, t), F(1, t)], [F(0.2, 0.02), F(0.2, t)], [F(0.5, 0.02), F(0.5, t)], [F(0.8, 0.02), F(0.8, t)], [F(0.02, t - 0.04), F(0.2, 0.06)], [F(0.98, t - 0.04), F(0.8, 0.06)], [S(0, t), S(1, t)], [S(0.5, 0.02), S(0.5, t)], [S(0, 0.02), S(1, 0.02)]], 3))
    for (const s of [0.35, 0.65]) { const f = [F(s - 0.07, 0.12), F(s + 0.07, 0.12), F(s + 0.07, 0.32), F(s - 0.07, 0.32)]; o.push(vieleck(f, "#e9c565"), ring(eckig(f), TINTE, 1.8)) }
    // Archway with open passage
    const bogen = (b, o1) => { const l = [F(0.5 - b, 1), F(0.5 - b, o1 + 0.18)]; for (let i = 1; i < 8; i++) { const a = Math.PI * (1 - i / 8); l.push(F(0.5 + Math.cos(a) * b, o1 + 0.18 - Math.sin(a) * 0.18)) } return [...l, F(0.5 + b, o1 + 0.18), F(0.5 + b, 1)] }
    o.push(vieleck(bogen(0.3, 0.5), "#efe4c6"), ring(eckig(bogen(0.3, 0.5), false), TINTE, 2.4), vieleck(bogen(0.235, 0.56), "#3a2a20"), ring(eckig(bogen(0.235, 0.56), false), TINTE, 2.4), vieleck([F(0.36, 0.99), F(0.36, 0.78), F(0.56, 0.72), F(0.735, 0.8), F(0.735, 0.99)], "#c9b27c"))
    o.push(ring(eckig([p(0, 0, h), p(0, 0)], false) + eckig([p(w, 0), p(w, 0, h)], false) + eckig([p(w, d, h), p(w, d), p(w, 0)], false), TINTE, 2.6))
    const s = F(0.5, 0.42); o.push(umriss([[s[0] - 7, s[1] - 7, 1], [s[0] + 7, s[1] - 6, 1], [s[0] + 7, s[1] + 2], [s[0], s[1] + 10, 1], [s[0] - 7, s[1] + 1]], FARBE.rot, 2.2))
    return o
}

function wanderjahre() {
    const zz = zufall(72), o = []
    o.push(sonne(720, 62, 20), wolke(60, 60, 0.9), wolke(560, 66, 0.9), wolke(900, 54, 1), vogel(800, 100, 11), vogel(828, 112, 8), vogel(642, 110, 9))
    o.push(meer(170, 340, 480, 1090, zz, 90, "#7fabb9"), insel(952, 184, 112, 22), berg(962, 176, 60, 38, { schnee: 0 }), tanne(924, 178, 22, { zz }), tanne(992, 178, 24, { zz }), kogge(734, 214, 0.46, "#f3e7cb", "#2f5d7c", FARBE.gold), kogge(846, 198, 0.28, "#f3e7cb", FARBE.rot))
    // Mountains on the left
    o.push(berg(36, 196, 210, 130, { schnee: 0.42 }), berg(330, 198, 230, 128, { schnee: 0.42 }), berg(454, 200, 190, 90, { schnee: 0.36 }), berg(182, 204, 270, 184, { w: 3.4, schnee: 0.44 }))
    o.push(huegel([[-20, 190], [120, 176], [300, 190], [470, 180], [570, 192], [640, 216], [690, 262], [700, 372]], 372, "#a9ba84"), wald([[0, 188], [230, 180], [250, 206], [0, 214]], 46, 26, 40, zz, 0.9), wald([[380, 184], [560, 190], [580, 206], [400, 208]], 26, 24, 34, zz, 0.7))
    o.push(huegel([[-20, 234], [120, 220], [260, 226], [400, 240], [520, 262], [630, 300], [690, 376]], 376, "#bcc67f"))
    o.push(haus(516, 214, 34, 40, 20, 24, { dach: FARBE.stroh, dachart: "stroh", fach: 1, seitenfenster: [0.5], giebelfenster: 0, kamin: 0.6, rauch: 0.8 }), acker([586, 216], [630, 224], [640, 246], [588, 238], "#dfba58", 7, "korn"))
    // Coast on the right with beacon
    o.push(umriss([[690, 372, 1], [700, 300], [760, 268], [860, 262], [960, 246], [1090, 236, 1], [1090, 372, 1]], "#b6c17c", 2.8), fleck([[706, 304], [764, 274], [862, 268], [962, 252], [1084, 244], [1084, 262], [960, 272], [840, 290], [750, 312]], heller("#b6c17c", 0.4), 0.5), federn([[[770, 276], [780, 288], [782, 300]], [[866, 270], [874, 282], [876, 292]], [[964, 254], [974, 266], [976, 278]]], 1.6))
    // River, bridge and road
    o.push(fluss([[300, 190, 6], [330, 200, 12], [388, 212, 22], [440, 236, 46], [478, 274, 78], [540, 322, 116], [590, 384, 160]]))
    o.push(huegel([[640, 372], [676, 316], [760, 296], [900, 292], [1100, 282]], 372, "#aebc72", { schraff: false }))
    o.push(wege([[[-20, 330, 44], [90, 322, 40], [200, 300, 34], [300, 276, 30], [380, 258, 26]], [[562, 260, 26], [650, 262, 26], [760, 288, 28], [880, 288, 26], [980, 268, 20], [1100, 262, 16]]]))
    o.push(gespann(450, 246, 0.44, "plane", { pferd: "#7a5a44" }), bruecke(366, 286, 212, 50))
    o.push(turm(976, 258, 14, 74, { zinnen: 4, kopf: 8, scharten: [[-0.2, 0.3], [0, 0.62]] }), gruppe([umriss([[-7, 0, 1], [-11, -14], [-2, -26], [0, -38, 1], [10, -22], [10, -8], [5, 1, 1]], "#e08a34", 2.4), fleck([[-4, 0], [-5, -10], [1, -20], [5, -8], [3, 0]], "#f6d678")], "translate(976 176) scale(0.8)"), haus(1000, 256, 32, 38, 19, 24, { dach: FARBE.ziegel, fach: 1, seitenfenster: [0.5], giebelfenster: 0 }), haus(918, 264, 28, 34, 17, 20, { dach: FARBE.schiefer, fach: 1, seitenfenster: [0.5], giebelfenster: 0, kamin: 0.6, rauch: 0.7 }))
    // People on the move
    o.push(wiese([[110, 240], [350, 244], [340, 264], [110, 290]], 26, zz), wiese([[720, 306], [960, 306], [960, 350], [720, 356]], 30, zz), wiese([[120, 340], [380, 320], [400, 358], [120, 358]], 22, zz))
    o.push(bei(wanderer({ rock: "#8a5a35", umhang: "#5f8748", stab: true, hut: "#5a4a3c", schnur: FARBE.gold }), 236, 330, 0.98), bei(hund("#d9b27a"), 290, 334, 0.9))
    o.push(wegweiser(680, 306), laubbaum(1044, 356, 78, { zz, farbe: "#749a49" }), laubbaum(992, 366, 62, { zz, farbe: "#86a64c" }), tanne(34, 356, 132, { zz }), tanne(92, 372, 104, { zz }), tanne(396, 356, 62, { zz }), busch(356, 358, 18), busch(730, 350, 18), busch(764, 358, 14, "#9ab158"))
    return o
}

function meisterjahre() {
    const zz = zufall(73), o = [], glut = f => misch(f, "#d98a4a", 0.12)
    o.push(sonne(236, 150, 34, "#f0943e", "#b85a22"), wolke(60, 58, 1, "#f3d3bd"), wolke(330, 52, 0.85, "#f3d3bd"), wolke(980, 44, 0.8, "#e6c3bb"), vogel(420, 84, 11), vogel(448, 96, 8), vogel(396, 100, 8))
    o.push(huegel([[-20, 160], [110, 146], [250, 164], [400, 150], [560, 160], [820, 140], [1100, 150]], 372, glut("#9fae8c")), wald([[0, 158], [130, 150], [180, 164], [0, 176]], 24, 20, 30, zz, 0.6), wald([[330, 156], [420, 154], [430, 172], [330, 174]], 14, 20, 30, zz, 0.6))
    o.push(huegel([[-20, 196], [140, 184], [330, 192], [460, 176], [620, 166], [900, 168], [1100, 178]], 372, glut("#b3bb7e")), acker([60, 196], [160, 190], [200, 212], [76, 222], glut("#dfba58"), 12, "korn"), acker([180, 192], [262, 190], [312, 208], [220, 214], glut("#a9bd6b"), 9))
    // Castle on the rock at the back right, cathedral in the middle
    const k = (x, y, w, d, h, r, m) => haus(x, y, w, d, h, r, Object.assign({ fach: 1, giebelfenster: 0, fenster: [0.22, 0.78], seitenfenster: [0.35, 0.75], zz, tuer: 0, reihe: 6 }, m))
    o.push(umriss([[770, 210, 1], [800, 168, 1], [840, 148, 1], [930, 138, 1], [1020, 146, 1], [1062, 176, 1], [1096, 210, 1]], "#b9ab8c", 3), vieleck([[960, 160], [1020, 148], [1060, 176], [1092, 208], [980, 208]], "#6d6052", 0.6), federn([[[806, 172], [796, 196]], [[840, 160], [834, 190]], [[1040, 172], [1046, 196]], [[1064, 186], [1072, 206]], [[1010, 168], [1012, 196]]], 3), bau("burg", 844, 18, 0.6, 0))
    const reihe1 = [[492, 196, 34, 38, 28, 28], [544, 190, 34, 36, 30, 28], [748, 192, 36, 40, 30, 30], [800, 200, 34, 38, 28, 28], [900, 206, 34, 40, 28, 28], [962, 212, 36, 40, 28, 30], [1020, 210, 34, 40, 30, 28]]
    const D = [FARBE.ziegel, FARBE.ziegelAlt, "#c9714a", FARBE.schiefer]
    for (const [i, b] of reihe1.entries()) o.push(k(...b, { dach: D[i % 3], kamin: i % 2 ? 0.6 : 0 }))
    o.push(dom(598, 214, 1))
    const reihe2 = [[440, 226, 40, 44, 34, 32], [500, 230, 38, 42, 32, 32], [556, 240, 40, 44, 34, 32], [742, 236, 42, 46, 36, 34], [808, 238, 40, 44, 32, 32], [866, 242, 40, 46, 36, 32], [926, 246, 42, 46, 32, 34], [992, 244, 40, 46, 36, 32]]
    for (const [i, b] of reihe2.entries()) o.push(k(...b, { dach: D[(i * 2 + 1) % 4], kamin: i % 3 ? 0.6 : 0, licht: true }))
    // Town wall with gate by the river
    const F = 292
    o.push(mauer([412, 250], [520, F - 6], 40), mauer([520, F - 6], [700, F], 40, { schatten: false }), mauer([742, F + 2], [920, F + 2], 40), mauer([920, F + 2], [1100, 276], 40, { schatten: true }))
    o.push(turm(412, 252, 17, 64, { dach: FARBE.schiefer, spitz: 38, fahne: FARBE.gold }), turm(522, F - 2, 20, 70, { dach: FARBE.schiefer, spitz: 42, fahne: FARBE.gold }), turm(612, F, 16, 56, { zinnen: 5 }), turm(836, F + 4, 17, 58, { zinnen: 5 }), turm(928, F + 6, 20, 72, { dach: FARBE.schiefer, spitz: 42, fahne: FARBE.gold }), turm(1036, 292, 17, 60, { zinnen: 5 }))
    o.push(turm(696, F + 4, 17, 74, { zinnen: 5 }), turm(748, F + 5, 17, 74, { zinnen: 5 }), flaeche([[708, F + 4], [708, F - 58], [738, F - 57], [738, F + 5]], FARBE.stein, 2.4), steine(auf([708, F - 58], [738, F - 57], [738, F + 5], [708, F + 4]), zz, 30, 62, 0.25), form(`M712 ${F + 4}L712 ${F - 22}A11 11 0 0 1 734 ${F - 22}L734 ${F + 5}Z`, "#33261e"), ring(`M712 ${F + 4}L712 ${F - 22}A11 11 0 0 1 734 ${F - 22}L734 ${F + 5}`, TINTE, 5), ring(`M712 ${F + 4}L712 ${F - 22}A11 11 0 0 1 734 ${F - 22}L734 ${F + 5}`, "#e8dcc0", 2.2), umriss([[716, F - 50, 1], [730, F - 50, 1], [730, F - 42], [723, F - 34, 1], [716, F - 42]], FARBE.rot, 2.2))
    // Shore and river in the evening light
    o.push(umriss([[330, 372, 1], [372, 330], [460, 312], [620, 306], [800, 308], [980, 304], [1090, 296, 1], [1090, 372, 1]], "#8fa3b4", 2.6))
    const s = [], g = []; for (let i = 0; i < 60; i++) { const y = zz.von(318, 356), x = zz.von(420, 1070), l = zz.von(8, 22); (i % 2 ? s : g).push([[x, y], [x + l * 0.3, y - l * 0.16], [x + l * 0.6, y], [x + l, y - l * 0.1]]) }
    o.push(federn(s, 2, { farbe: "#3a5a70", an: 0.3 }), federn(g, 2.4, { farbe: "#f3c08a", an: 0.3 }))
    o.push(kogge(888, 344, 0.62, "#f3e7cb", FARBE.rot), kogge(566, 334, 0.36, "#f3e7cb", "#2f5d7c", FARBE.gold))
    // Hill in the foreground: master and companion look at the town
    o.push(huegel([[-20, 264], [90, 250], [200, 262], [320, 292], [400, 330], [440, 376]], 376, glut("#a3b06a")))
    o.push(wege([[[30, 390, 64], [100, 342, 48], [190, 324, 38], [270, 314, 28], [334, 300, 18]]]))
    o.push(wiese([[130, 270], [330, 300], [320, 316], [130, 300]], 22, zz), wiese([[160, 340], [400, 346], [400, 358], [160, 358]], 18, zz))
    o.push(bei(wanderer({ rock: "#6d3b52", umhang: "#8c2c33", stab: true, hut: "#3a3f44", schnur: FARBE.gold, feder: FARBE.gold, haar: "#b9b0a2" }), 214, 336, 1.02), bei(wanderer({ rock: "#4d7f96", buendel: "#d9a441", hut: "#80593a" }), 276, 340, 0.8))
    o.push(laubbaum(48, 344, 132, { zz, farbe: "#6f9148" }), laubbaum(120, 366, 80, { zz, farbe: "#86a64c" }), busch(338, 358, 16, "#668f4c"))
    return o
}

// ---- Paper edge and lean PNG

// Irregular picture edge like bleeding watercolour
function randlos(bild, seed) {
    const r = rauschen(seed), { w, h, px } = bild
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = Math.min(x, y, w - 1 - x, h - 1 - y) - 9 - r(x / 24, y / 24) * 5 - r(x / 7 + 90, y / 7) * 2.4, t = (y * w + x) * 4, a = Math.max(0, Math.min(1, d / 3)), saum = Math.max(0, 1 - Math.max(0, d) / 7) * 0.22
        for (let c = 0; c < 3; c++) px[t + c] *= 1 - saum
        px[t + 3] = Math.round(px[t + 3] * a)
    }
    return bild
}

// PNG with at most 256 colours including opacity. Halves the size without it being visible.
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
function pngPalette(pfad, { w, h, px }, anzahl = 256) {
    const eimer = new Map(), key = t => px[t + 3] < 8 ? -1 : (px[t] >> 2) << 18 | (px[t + 1] >> 2) << 12 | (px[t + 2] >> 2) << 6 | px[t + 3] >> 2
    for (let t = 0; t < px.length; t += 4) { const k = key(t); if (k < 0) continue; let b = eimer.get(k); if (!b) eimer.set(k, b = [0, 0, 0, 0, 0]); for (let c = 0; c < 4; c++) b[c] += px[t + c]; b[4]++ }
    const p = [...eimer.values()].map(b => [b[0] / b[4], b[1] / b[4], b[2] / b[4], b[3] / b[4], b[4]])
    // Median cut, then three rounds of means
    const spanne = l => { let best = 0, c = 0; for (let i = 0; i < 4; i++) { let m = 0, q = 0, n = 0; for (const v of l) { m += v[i] * v[4]; n += v[4] } m /= n; for (const v of l) q += (v[i] - m) ** 2 * v[4]; if (q > best) { best = q; c = i } } return [best, c] }
    let kisten = [{ l: p, s: spanne(p) }]
    while (kisten.length < anzahl - 1) {
        kisten.sort((a, b) => b.s[0] - a.s[0]); const k = kisten.shift(); if (k.l.length < 2) { kisten.push(k); break }
        const c = k.s[1], l = k.l.sort((a, b) => a[c] - b[c]), n = l.reduce((a, v) => a + v[4], 0); let i = 0, q = 0
        while (i < l.length - 1 && q + l[i][4] / 2 < n / 2) q += l[i++][4]
        i = Math.max(1, i); kisten.push({ l: l.slice(0, i), s: spanne(l.slice(0, i)) }, { l: l.slice(i), s: spanne(l.slice(i)) })
    }
    const schnitt = l => { const m = [0, 0, 0, 0]; let n = 0; for (const v of l) { for (let i = 0; i < 4; i++) m[i] += v[i] * v[4]; n += v[4] } return m.map(v => v / n) }
    let farben = kisten.map(k => schnitt(k.l))
    const naechste = v => { let b = 1e9, j = 0; for (let i = 0; i < farben.length; i++) { const f = farben[i], d = (f[0] - v[0]) ** 2 * 0.9 + (f[1] - v[1]) ** 2 * 1.4 + (f[2] - v[2]) ** 2 * 0.7 + (f[3] - v[3]) ** 2; if (d < b) { b = d; j = i } } return j }
    for (let r = 0; r < 3; r++) { const g = farben.map(() => []); for (const v of p) g[naechste(v)].push(v); farben = farben.map((f, i) => g[i].length ? schnitt(g[i]) : f) }
    farben = farben.map(f => f.map(Math.round)).sort((a, b) => a[3] - b[3] || a[0] + a[1] + a[2] - b[0] - b[1] - b[2])
    const nummer = new Map([...eimer.entries()].map(([k, b]) => [k, naechste(b.map(v => v / b[4])) + 1])), roh = Buffer.alloc((w + 1) * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = key((y * w + x) * 4); roh[y * (w + 1) + 1 + x] = k < 0 ? 0 : nummer.get(k) }
    const stueck = (typ, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(typ, 4, "latin1"); d.copy(b, 8); let c = 0xFFFFFFFF; for (let i = 4; i < d.length + 8; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, d.length + 8); return b }
    const kopf = Buffer.alloc(13); kopf.writeUInt32BE(w, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = 3
    const alle = [[0, 0, 0, 0], ...farben]
    writeFileSync(pfad, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck("IHDR", kopf), stueck("PLTE", Buffer.from(alle.flatMap(f => f.slice(0, 3)))), stueck("tRNS", Buffer.from(alle.filter(f => f[3] < 255).map(f => f[3]))), stueck("IDAT", deflateSync(roh, { level: 9, memLevel: 9 })), stueck("IEND", Buffer.alloc(0))]))
}

const BILDER = {
    "szenario-salz": [salz, 480, 300], "szenario-forst": [forst, 480, 300, NEBEL, DUNST("d1", 76, 150) + DUNST("d2", 108, 172, 0.8) + DUNST("d3", 132, 188, 0.8) + strahl("n", [[0, "#f4f5e8", 0.85], [0.5, "#f4f5e8", 0.6], [1, "#f4f5e8", 0]], [0, 0, 100])], "szenario-zufall": [zufallsbild, 480, 300],
    "buch-1": [lehrjahre, 1080, 360, MORGEN], "buch-2": [wanderjahre, 1080, 360], "buch-3": [meisterjahre, 1080, 360, ABEND]
}
const nur = process.argv.slice(2)
for (const [n, [z, w, h, stufen, defs]] of Object.entries(BILDER)) {
    if (nur.length && !nur.includes(n)) continue
    const s = join(TMP, n + ".svg"), p = join(TMP, n + "-roh.png")
    sichern(s, blatt(z(), w, h, stufen, defs)); rastern([{ svg: s, png: p, w: w * 3, h: h * 3 }])
    pngPalette(join(ART, "schmuck", n + ".png"), randlos(aquarell(pngLesen(p), 3, { seed: n.length + z.name.length, korn: 0.035, wolken: 0.03 }), z.name.length + 3))
}
