// Scene construction: components for the 25 scenes of WASTELAND. Extends landschaft.mjs with interiors, furniture, people and nearby objects.
//
// Three levels:
//   teil(M, punkte, farbe, …)      a shape on the sheet with shadow side, hatching, grain and outline. The light comes from the direction `licht`.
//   blatt2(M, x, y, s, …)          drawing space for a thing: own units, can be mirrored and rotated. Returns teil, glied, zug, kreis …
//   mensch(M, x, y, s, …)          figure made of joint points. Units: a standing person is 100 high, feet at 0, facing right.
// Rooms: raum(K, M, …) returns the six planes of a room, lichtbahn() the patch of sun with its beam through a window.
import { F, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad } from "./stift.mjs"
import * as L from "./landschaft.mjs"

export const W = 1500, H = 700
export { F, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, L }
export const { voll, umriss, strichlage, glatt, textur, klecks, zacken, zug, streifen, huelle, schnitt, verlaufTon, linienzug, kiste2 } = L
export const klemme = (v, a, b) => v < a ? a : v > b ? b : v
export const mix = (a, b, t) => a + (b - a) * t
export const auf2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const n1 = v => Math.round(v * 10) / 10
export const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i))
let nr = 0
export const kennung = () => "z" + (++nr)
export const beschnitten = (p, inhalt) => { const id = kennung(); return `<clipPath id="${id}"><path d="${Array.isArray(p) ? eckig(p) : p}"/></clipPath><g clip-path="url(#${id})">${Array.isArray(inhalt) ? inhalt.flat(9).join("") : inhalt}</g>` }
// Ground down to the bottom edge, top edge slightly wavy
export const flur = (y, rau, saat, unten = H + 20) => { const n = rauschen(saat), p = [[-30, unten]]; for (let x = -30; x <= W + 30; x += 12) p.push([x, (typeof y === "function" ? y(x) : y) + n(x / 140) * rau + n(x / 31, 5) * rau * 0.35]); p.push([W + 30, unten]); return p }

// ================================================================ Shapes on the sheet

// A shape with light from `licht` (direction it comes from, on the sheet). tiefe: width of the shadow side in pixels
export function teil(M, p, farbe, { licht = [-0.8, -0.6], tiefe, hell = 0.55, dunkel = 0, w = 3, strich = 0.55, korn = true, rost = 0, schmutz = 0, kontur = true, winkel = 62, abstand, glanz = 0.35, fern = 0, betont = 1.5, saat = 5, o, tinte } = {}) {
    if (p.length < 3) return ""
    const [a, b, c, d] = kiste2(p), v = tiefe === undefined ? Math.min(c - a, d - b) * 0.2 : tiefe, t = tinte || M.tinte(fern), id = kennung(), dp = eckig(p), out = [`<clipPath id="${id}"><path d="${dp}"/></clipPath>`]
    if (v > 0.4) {
        out.push(form(dp, M.ton(farbe, dunkel, fern)))
        if (strich) out.push(strichlage(p, { winkel, abstand: abstand || klemme(w * 1.9, 3.4, 7), w: klemme(w * 0.42, 0.7, 1.7), farbe: t, o: strich, saat, luecke: 0.05 }))
        out.push(`<g clip-path="url(#${id})"><path d="${dp}" fill="${M.ton(farbe, hell, fern)}" transform="translate(${n1(licht[0] * v)} ${n1(licht[1] * v)})"/></g>`)
    } else out.push(form(dp, M.ton(farbe, hell, fern)))
    if (korn) out.push(textur(p)); if (schmutz) out.push(textur(p, "schmutz", schmutz)); if (rost) out.push(textur(p, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1 - fern))
    if (glanz) out.push(`<g clip-path="url(#${id})"><path d="${dp}" fill="none" stroke="${heller(M.ton(farbe, hell, fern), 0.6)}" stroke-width="${n1(w * 1.5)}" opacity="${glanz}" transform="translate(${n1(-licht[0] * w)} ${n1(-licht[1] * w)})"/></g>`)
    if (kontur) out.push(umriss(p, w, t, { betont }))
    return o === undefined ? out.join("") : `<g opacity="${o}">${out.join("")}</g>`
}
// Centre line with thicknesses to an outline with round ends. pts [[x, y], …], dicken per point
export function schlauch(pts, dicken, { rund0 = true, rund1 = true, fein = 4 } = {}) {
    const n = pts.length, c = [], g = i => pts[klemme(i, 0, n - 1)]
    for (let i = 0; i < n - 1; i++) {
        const a = g(i - 1), b = g(i), e = g(i + 1), f = g(i + 2), l = Math.hypot(e[0] - b[0], e[1] - b[1]), k = Math.max(2, Math.round(l / fein))
        for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, q = m => 0.5 * (2 * b[m] + (e[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * e[m] - f[m]) * t2 + (3 * b[m] - a[m] - 3 * e[m] + f[m]) * t3); c.push([q(0), q(1), mix(dicken[i], dicken[i + 1], t * t * (3 - 2 * t))]) }
    }
    c.push([...pts[n - 1], dicken[n - 1]])
    const li = [], re = [], m = c.length
    for (let i = 0; i < m; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(m - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = c[i][2] / 2, nx = -(b[1] - a[1]) / h * r, ny = (b[0] - a[0]) / h * r; li.push([c[i][0] + nx, c[i][1] + ny]); re.push([c[i][0] - nx, c[i][1] - ny]) }
    const kappe = (p, q, r) => { const g0 = Math.atan2(p[1] - q[1], p[0] - q[0]); return reihe(4, i => { const a = g0 - (i + 1) / 5 * Math.PI; return [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r] }) }
    const e = c[m - 1], s = c[0]
    return [...li, ...(rund1 ? kappe(li[m - 1], e, e[2] / 2) : []), ...re.reverse(), ...(rund0 ? kappe(re[re.length - 1], s, s[2] / 2) : [])]
}
// Drawing space for a thing at (x, y): s pixels per unit, y up, k = −1 mirrors, dreh in degrees clockwise
export function blatt2(M, x, y, s, { k = 1, dreh = 0, ...vor } = {}) {
    const c = Math.cos(dreh * Math.PI / 180), d = Math.sin(dreh * Math.PI / 180), P = (a, b) => { a *= k; return [x + (a * c + b * d) * s, y - (b * c - a * d) * s] }
    const G = (pts, zu = true, fein) => glatt(pts.map(q => [...P(q[0], q[1]), q[2]]), zu, fein || klemme(s * 1.2, 2, 6)), w0 = vor.w || 3
    return {
        P, G, s, k, M,
        teil: (pts, farbe, mehr = {}) => teil(M, G(pts), farbe, { ...vor, ...mehr, ...(mehr.tiefe !== undefined ? { tiefe: mehr.tiefe * s } : {}) }),
        eck: (pts, farbe, mehr = {}) => teil(M, pts.map(q => P(q[0], q[1])), farbe, { ...vor, ...mehr, ...(mehr.tiefe !== undefined ? { tiefe: mehr.tiefe * s } : {}) }),
        glied: (pts, dicken, farbe, mehr = {}) => teil(M, schlauch(pts.map(q => P(q[0], q[1])), dicken.map(v => v * s), mehr), farbe, { tiefe: Math.max(...dicken) * s * 0.34, ...vor, ...mehr }),
        strich: (pts, w = w0 * 0.55, farbe, o) => linie(eckig(G(pts, false), false), w, farbe || M.tinte(vor.fern || 0), o),
        striche: (l, w = w0 * 0.5, farbe, o) => linie(l.map(p => eckig(G(p, false), false)).join(""), w, farbe || M.tinte(vor.fern || 0), o),
        // Folds: pen strokes [[x0, y0], [x1, y1], bulge]
        falten: (l, w = w0 * 0.5, o = 0.85) => form(l.map(([a, b, bauch = 0]) => zug(P(...a), P(...b), w, bauch * s * k)).join(""), M.tinte(vor.fern || 0), o),
        kreis: (a, b, r, farbe, mehr = {}) => teil(M, reihe(20, i => P(a + Math.cos(i / 10 * Math.PI) * r, b + Math.sin(i / 10 * Math.PI) * (mehr.ry || r))), farbe, { ...vor, ...mehr }),
        punkt: (a, b, r, farbe = F.tinte, o) => { const q = P(a, b); return form(kreisPfad(q[0], q[1], r * s), farbe, o) }
    }
}
export const schatten = (M, x, y, rx, ry, o = 0.36, dx = 0.25) => form(eckig(klecks(zufall(Math.round(x + rx)), x + rx * dx, y, rx, ry, 0.06, 14)), F.tinte, o)

// ================================================================ People

// Head in profile, facing right, centre (0, 0), height about 14
const PROFIL = [[-6.2, 0.6], [-5.8, 4.6], [-2, 7.1], [2.8, 6.5], [5.3, 3.8], [5.6, 1.4], [5.2, 0.5], [6.3, -1], [7.3, -2.2, 1], [5.7, -2.7], [6.1, -3.7], [5.5, -4.3], [5.9, -5], [5.2, -6.9], [2.6, -6.9], [-0.6, -4.6], [-2.2, -3], [-5.2, -3.4]]
// kopf: { art: "haar" | "zopf" | "kurz" | "kapuze" | "muetze" | "helm" | "schuessel" | "tuch" | "hut" | "glatze", haut, haar, farbe, bart, ansicht: "seite" | "hinten", dreh, zu }
export function kopf(B, [x, y], { art = "haar", haut = F.haut, haar = "#5A4230", farbe = "#6B6A52", bart = null, ansicht = "seite", dreh = 0, maske = null, zu = false, w = 2.4, gross = 1 } = {}) {
    const M = B.M, c = Math.cos(dreh * Math.PI / 180), d = Math.sin(dreh * Math.PI / 180), g = gross, D = ([a, b, e]) => [x + (a * c + b * d) * g, y + (b * c - a * d) * g, e], o = [], T = (p, f, m = {}) => B.teil(p.map(D), f, { w, ...m }), S = (l, ww = w * 0.55) => B.striche(l.map(p => p.map(D)), ww)
    if (ansicht === "hinten") {
        o.push(B.glied([D([0, -9]), D([0, -3])], [7.6, 7.2], haut, { w }))
        if (art !== "kapuze") for (const s of [-1, 1]) o.push(T([[s * 5.6, 1.6], [s * 7.2, 1.8], [s * 7, -1.4], [s * 5.6, -2.4]], haut))
        const rund = [[-6.2, -1.6], [-6.4, 2.6], [-4.4, 6.4], [0, 7.6], [4.4, 6.4], [6.4, 2.6], [6.2, -1.6], [4.2, -5.6], [0, -6.4], [-4.2, -5.6]]
        if (art === "glatze") o.push(T(rund, haut), S([[[-3, -4.6], [0, -5.2], [3, -4.6]]]))
        else if (art === "kapuze") o.push(T([[-7.6, -7.6], [-8, 0], [-6.2, 6.4], [-1, 9.4], [5.4, 7.4], [8, 1], [7.8, -7.6], [0, -9.4]], farbe, { tiefe: 3.4 }), S([[[-1, 9], [-1.4, 3], [-0.4, -4]], [[-5.4, -5], [-2, -7], [1.6, -7.4]], [[3.4, 5], [4.6, 0], [4.4, -5]]]))
        else {
            o.push(T(rund, haar, { tiefe: 3 }), S([[[-2.4, 6.4], [-3.6, 1], [-3, -5]], [[1, 7], [0.6, 1], [1, -5.8]], [[3.6, 5.6], [4.4, 0], [3.4, -5]], [[-5, 4], [-5.4, 0], [-4.6, -4]]]))
            if (art === "zopf") o.push(B.glied([D([0, -3]), D([0.8, -9]), D([0, -15]), D([1, -20])], [4, 4.6, 3.8, 1.4], haar, { w }), S([[[-1.6, -7], [2.6, -8.6]], [[-1.4, -10.6], [2.6, -12]], [[-1.8, -14], [1.8, -15.4]]]))
        }
        if (art === "muetze") o.push(T([[-6.8, 0.6], [-6.8, 4.4], [-3.6, 8.2], [1, 8.8], [5.2, 7.2], [7, 3.6], [6.8, 0.4], [0, 1.6]], farbe, { tiefe: 3 }), T([[-7.2, -0.6], [-7.2, 2.4], [0, 3.4], [7.2, 2.2], [7.2, -0.8], [0, 0.2]], dunkler(farbe, 0.15)))
        if (art === "tuch") o.push(T([[-6.8, -2.6], [-7, 3], [-4, 7.6], [1, 8.4], [5.4, 6.8], [7.2, 2.4], [6.8, -3], [2, -4.2], [0, -5.4], [-2, -4.2]], farbe, { tiefe: 3 }), T([[-1.6, -3.6], [1.6, -3.6], [3.4, -9.6], [1.2, -8.6], [-1.2, -10.4], [-2.6, -9]], farbe), S([[[-5.6, 2], [-1, -3.4]], [[5.8, 2], [1, -3.4]]]))
        if (art === "helm" || art === "schuessel") o.push(T([[-8.6, -2.6, 1], [-8.2, 3.4], [-4.8, 8.4], [0, 9.8], [4.8, 8.4], [8.2, 3.4], [8.6, -2.6, 1], [0, -1.2]], farbe, { tiefe: 3.8, glanz: 0.7 }), S([[[-8.2, -0.8], [0, 0.6], [8.2, -0.8]]]))
        if (art === "hut") o.push(T([[-13, 1.2], [-6, 3.4], [6, 3.4], [13, 1.2], [6, -0.8], [-6, -0.8]], farbe), T([[-6.4, 2.6, 1], [-6, 8], [-2, 9.6], [2.6, 9], [6, 7.6], [6.4, 2.6, 1], [0, 3.6]], farbe, { tiefe: 3 }), T([[-6.5, 2.2, 1], [-6.4, 4.4, 1], [0, 5.4], [6.4, 4.4, 1], [6.5, 2.2, 1], [0, 3.2]], dunkler(farbe, 0.4)))
        return o.join("")
    }
    o.push(B.glied([D([-3.4, -10]), D([-1.4, -3])], [8, 7], haut, { w }))
    o.push(T(PROFIL, haut, { tiefe: 2.6 }), S(zu ? [[[2.6, 0.2], [3.8, -0.4], [4.8, -0.1]], [[2.6, 1.9], [4.9, 1.8]]] : [[[3, 0.4], [4.6, 0.2]], [[2.4, 1.8], [5, 1.7]]], w * 0.75), S([[[4.4, -4.2], [5.7, -4.1]], [[5, -2.4], [4.4, -2], [4.6, -1.3]], [[2.2, -2.4], [2.6, -4.4]]], w * 0.5))
    if (!zu) { const auge = D([4, 0.2]); o.push(B.punkt(auge[0], auge[1], 0.8 * g)) }
    if (bart) o.push(T([[-0.8, -1.4], [2.2, -3], [4.4, -2.8], [6.2, -3], [6.4, -5.4], [5.6, -9], [2.4, -9.4], [-0.8, -6]], bart, { tiefe: 2 }), S([[[1, -4], [1.6, -7.4]], [[3, -4.6], [3.4, -8.4]], [[4.8, -4.8], [5, -8]], [[4, -4], [5.8, -4]]]))
    if (maske) o.push(T([[1, -0.6], [5.4, -0.4], [7.6, -2], [7.8, -4.6], [5.6, -7.6], [1.6, -7]], maske, { tiefe: 2 }), B.kreis(...D([7, -5.4]), 2.1 * g, F.stahl, { w }), S([[[1, -1], [-5.4, 1.4]], [[1.6, -5.6], [-4.6, -2.6]]], w * 0.9))
    if (["haar", "kurz", "zopf"].includes(art)) {
        o.push(T(art === "kurz" ? [[-6.7, -1], [-6.6, 4.6], [-2.6, 8], [3, 7.4], [5.8, 4.6], [4.2, 4.4], [1.6, 4.6], [0.6, 2], [-1, 1.8], [-2, -1.2], [-3.4, -3.4], [-5.6, -3.4]] : [[-7.4, -3], [-7.6, 4], [-3.4, 8.8], [3, 8.2], [6.6, 4.6], [6, 2.8], [3.8, 4.2], [1.6, 4], [0.8, 0.4], [-0.6, -3], [-1.6, -7], [-5, -8.4], [-7.2, -6.6]], haar, { tiefe: 2.6 }), S([[[-2, 7.4], [-4.8, 3], [-5, -2]], [[1, 7], [-1.6, 4], [-2.6, 0]], [[-5.6, 5], [-6.2, 1]]]))
        o.push(T([[-1.6, 1], [0.4, 0.8], [0.4, -1.6], [-0.8, -2]], haut))
        if (art === "zopf") o.push(B.glied([D([-6, 0]), D([-10, -4]), D([-10.6, -12]), D([-9, -18])], [4, 4.4, 3.6, 1.2], haar, { w }))
    }
    if (art === "kapuze") o.push(T([[3.4, 7.4, 1], [-1, 9.8], [-7, 7.6], [-9, 1], [-7.6, -6], [-6, -10.4], [1, -10.6], [3.4, -8.4, 1], [2, -4], [1.4, 0], [2.2, 4]], farbe, { tiefe: 3.4 }), S([[[1, 8.4], [-3.6, 6], [-5, 0]], [[-1.6, -8.6], [-4, -5], [-5.6, -1]], [[1, -5], [0, -8]]]))
    if (art === "muetze") o.push(T([[-7, 0], [-7.2, 4.8], [-3.6, 8.8], [2, 8.6], [6, 5.4], [6.2, 2.6], [0, 2.4], [-2, -0.6]], farbe, { tiefe: 3 }), T([[-7.4, -1], [-7.4, 1.4], [-1.6, 4], [6.6, 4.4], [6.9, 2], [-0.6, 1.4], [-4.4, -1.4]], dunkler(farbe, 0.15)))
    if (art === "tuch") o.push(T([[-7, -3], [-7.2, 4], [-3, 8.2], [3, 7.8], [6.2, 4.2], [5.6, 3], [0.6, 2.6], [-2.4, -2.6]], farbe, { tiefe: 3 }), T([[-6, -1.6], [-6.6, -4], [-10.6, -8.6], [-9, -9], [-7.4, -11], [-4.6, -4]], farbe), S([[[4, 4.6], [-2, 3], [-6, -1.6]], [[1, 7.4], [-4, 4], [-6.4, -0.6]]]))
    if (art === "helm" || art === "schuessel") o.push(T([[-9, -2.4, 1], [-8.6, 4], [-4.6, 9], [1, 9.8], [6.4, 7], [8.8, 2.4, 1], [2, 1.2]], farbe, { tiefe: 3.6, glanz: 0.7 }), S([[[-8.6, -0.8], [1.6, 2.6], [8.4, 3.6]]]))
    if (art === "hut") o.push(T([[-12, 2], [-4, 4], [6, 4.4], [13, 3.6], [6, 1.6], [-5, 1]], farbe), T([[-6.6, 3, 1], [-6, 8.4], [-1, 9.8], [4.4, 8.8], [6, 4, 1], [0, 4]], farbe, { tiefe: 3 }), T([[-6.7, 2.8, 1], [-6.5, 5, 1], [0, 6], [5.9, 6, 1], [6.1, 4, 1], [0, 3.9]], dunkler(farbe, 0.4)))
    return o.join("")
}
// Hand at point p, points in direction a (degrees, 0 = right, 90 = up). art: "offen" | "faust"
export function hand(B, p, a, haut, { art = "faust", w = 2.2, k = 1, s = 1 } = {}) {
    const g = a * Math.PI / 180, c = Math.cos(g), d = Math.sin(g), D = (u, v) => [p[0] + (u * c - v * d * k) * s, p[1] + (u * d + v * c * k) * s]
    if (art === "offen") return B.teil([D(-1, -2.2), D(2.6, -2.6), D(7.4, -1.6), D(8, -0.4), D(6.6, 0.8), D(3.4, 1.6), D(4.4, 3.8), D(3, 4.4), D(0.6, 2.4), D(-1, 2)], haut, { w }) + B.striche([[D(4, -1.4), D(7, -0.8)], [D(3.8, -0.2), D(6.6, 0)]], w * 0.45)
    return B.teil([D(-1, -2.3), D(2, -2.9), D(4.4, -2), D(4.8, 0.4), D(3.6, 2.4), D(1.2, 2.8), D(-1, 2.2)], haut, { w }) + B.striche([[D(2.4, -2.2), D(4, -1.8)], [D(2.6, -0.9), D(4.4, -0.7)], [D(2.4, 0.5), D(4.2, 0.7)]], w * 0.45)
}
// Boot: p ankle, a direction of the sole (0 = to the right, horizontal). hinten: view of the heel
export function stiefel(B, p, a, farbe, { w = 2.4, s = 1, hinten = false } = {}) {
    const g = a * Math.PI / 180, c = Math.cos(g), d = Math.sin(g), D = ([u, v, e]) => [p[0] + (u * c - v * d) * s, p[1] + (u * d + v * c) * s, e], T = (l, f, m) => B.teil(l.map(D), f, { w, ...m })
    if (hinten) return T([[-3.8, 7], [3.8, 7], [3.6, 0], [4.4, -4.6], [-4.4, -4.6], [-3.6, 0]], farbe, { tiefe: 2.2 }) + T([[-4.6, -3.4, 1], [4.6, -3.4, 1], [4.8, -5.6, 1], [-4.8, -5.6, 1]], dunkler(farbe, 0.45)) + B.striche([[[-3.6, 1.6], [0, 0.6], [3.6, 1.6]].map(D)], w * 0.5)
    return T([[-4, 7.6, 1], [3.8, 7.4, 1], [4, 2], [7.4, 0], [12, -1.6], [13, -4, 1], [-4.4, -4, 1], [-4.6, 0]], farbe, { tiefe: 2.2 }) + T([[-4.8, -3.4, 1], [13.2, -3.4, 1], [13, -5.6, 1], [4, -5.6, 1], [3.4, -4.6, 1], [-0.4, -4.6, 1], [-0.8, -5.8, 1], [-4.8, -5.8, 1]], dunkler(farbe, 0.45)) + B.striche([[[3.6, 4.6], [6, 3.4]], [[4, 2.6], [6.8, 1.4]], [[8.6, -0.6], [9.4, -3.2]]].map(l => l.map(D)), w * 0.5)
}
// Person made of joints. gel: { kopf, hals, s1, e1, h1 (rear arm), s2, e2, h2 (front arm), hu (hip), k1, f1 (rear leg), k2, f2 (front leg) }
// Hand directions a1, a2 and foot directions z1, z2 in degrees. ansicht: "seite" | "hinten". mantel: length of the coat tail below the hip. davor/dahinter: function (B) → SVG
export function mensch(M, x, y, s, { gel, k = 1, dreh = 0, licht, ansicht = "seite", jacke = "#7A6248", hose = "#5F6256", schuh = "#4E3B2C", haut = F.haut, kopf: ko = {}, mantel = 0, wehen = 0, rucksack = null, w = klemme(s * 1.5, 1.4, 3.4), fern = 0, hand1 = "faust", hand2 = "faust", handschuh = null, dahinter = null, davor = null, zwischen = null, breit = 1, armVorn = true, rock = null } = {}) {
    const vor = { w, fern, strich: s > 0.7 ? 0.5 : 0 }; if (licht) vor.licht = licht
    const B = blatt2(M, x, y, s, { k, dreh, ...vor }), g = gel, o = [], fh = handschuh || haut, winkel = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, tief = f => dunkler(f, 0.22), hinten = ansicht === "hinten"
    const bein = (hu, kn, fu, zeh, f, weit) => { const kd = Math.sign((kn[0] - hu[0]) * (fu[1] - kn[1]) - (kn[1] - hu[1]) * (fu[0] - kn[0])) || 1, r = B.glied([hu, kn, [fu[0], fu[1] + 5]], [12.4 * weit, 9.8 * weit, 8.6 * weit], f, { w }); const e = [kn[0] - (hu[0] - kn[0]) * 0.02, kn[1]]; void kd; return stiefel(B, fu, zeh, weit < 1 ? tief(schuh) : schuh, { w, hinten }) + r + B.falten([[[e[0] - 3.4, e[1] + 2.4], [e[0] + 2.6, e[1] + 0.8], 0.1], [[e[0] - 3, e[1] - 1.4], [e[0] + 3.2, e[1] - 2.6], 0.1], [[fu[0] - 3.4, fu[1] + 8.4], [fu[0] + 3, fu[1] + 7.2], 0.1], [[mix(hu[0], kn[0], 0.35) - 1, mix(hu[1], kn[1], 0.35) + 2], [mix(hu[0], kn[0], 0.6) + 2, mix(hu[1], kn[1], 0.6)], 0.08]], w * 0.42) }
    const arm = (sc, el, ha, a, f, art, weit) => hand(B, ha, a === undefined ? winkel(el, ha) : a, weit < 1 ? tief(fh) : fh, { art, w: w * 0.9, k }) + B.glied([sc, el, auf2(el, ha, 0.94)], [10 * weit, 8.4 * weit, 7 * weit], f, { w }) + B.falten([[[el[0] - 3, el[1] + 2], [el[0] + 2.4, el[1] + 0.4], 0.1], [[el[0] - 2.6, el[1] - 1.6], [el[0] + 2.8, el[1] - 2.4], 0.1], [auf2(sc, el, 0.3), auf2(sc, el, 0.66), 0.1]], w * 0.42)
    if (dahinter) o.push(dahinter(B))
    if (g.h1 && !hinten) o.push(arm(g.s1 || g.s2, g.e1, g.h1, g.a1, tief(jacke), hand1, 0.94))
    if (g.f1) o.push(bein(hinten ? [g.hu[0] - 5, g.hu[1]] : g.hu, g.k1, g.f1, g.z1 || 0, hinten ? hose : tief(hose), hinten ? 1 : 0.97))
    if (g.f2) o.push(bein(hinten ? [g.hu[0] + 5, g.hu[1]] : g.hu, g.k2, g.f2, g.z2 || 0, hose, 1))
    const h = g.hals, u = g.hu
    if (hinten) {
        const a = g.s1, b = g.s2, m = [(h[0] + u[0]) / 2, (h[1] + u[1]) / 2], q = 11.4 * breit
        if (g.h1 && !armVorn) for (const n of [1, 2]) o.push(arm(g["s" + n], g["e" + n], g["h" + n], g["a" + n], jacke, n === 1 ? hand1 : hand2, 1))
        const saum = u[1] - mantel, sb = q + mantel * 0.16
        o.push(B.teil([[h[0] - 4.4, h[1] + 1.4, 1], [a[0] - 1, a[1] + 3.4], [a[0] - 3.4, a[1] - 2], [m[0] - q * 1.12, m[1] + 3], [u[0] - q, u[1] + 3], [u[0] - sb + wehen, saum, 1], [u[0] + wehen * 0.6, saum - 1.6 + mantel * 0.03], [u[0] + sb + wehen * 0.4, saum + 0.6, 1], [u[0] + q, u[1] + 3], [m[0] + q * 1.12, m[1] + 3], [b[0] + 3.4, b[1] - 2], [b[0] + 1, b[1] + 3.4], [h[0] + 4.4, h[1] + 1.4, 1]], jacke, { tiefe: 6.4 }))
        o.push(B.falten([[[h[0] + 0.4, h[1] - 6], [u[0] + 0.6, u[1] + 4], 0.02], [[a[0] + 2, a[1] - 4], [m[0] - 4, m[1] - 2], 0.12], [[b[0] - 2, b[1] - 4], [m[0] + 5, m[1] - 3], -0.12], [[u[0] - 6, u[1] + 4], [u[0] - 7.4 + wehen, saum + 1], 0.05], [[u[0] + 1.6, u[1]], [u[0] + 1 + wehen * 0.6, saum + 1], 0.04], [[u[0] + 6.6, u[1] + 3], [u[0] + 8 + wehen * 0.4, saum + 2], -0.05]], w * 0.5))
        if (g.h1 && armVorn) for (const n of [1, 2]) o.push(arm(g["s" + n], g["e" + n], g["h" + n], g["a" + n], jacke, n === 1 ? hand1 : hand2, 1))
        if (rucksack) { const R = [m[0], m[1] + 6]; o.push(B.striche([[[a[0] + 4, a[1] + 2.6], [R[0] - 6, R[1] + 11]], [[b[0] - 4, b[1] + 2.6], [R[0] + 6, R[1] + 11]]], w * 1.4), B.teil([[R[0] - 8.6, R[1] + 10], [R[0] + 8.6, R[1] + 10], [R[0] + 10, R[1] - 2], [R[0] + 9, R[1] - 14], [R[0] - 9, R[1] - 14], [R[0] - 10, R[1] - 2]], rucksack, { tiefe: 5 }), B.teil([[R[0] - 9, R[1] + 11.4], [R[0], R[1] + 13], [R[0] + 9, R[1] + 11.4], [R[0] + 8.4, R[1] + 2.6], [R[0], R[1] + 1], [R[0] - 8.4, R[1] + 2.6]], heller(rucksack, 0.12), { tiefe: 3 }), B.teil([[R[0] - 5.4, R[1] - 3, 1], [R[0] + 5.4, R[1] - 3, 1], [R[0] + 5.4, R[1] - 11, 1], [R[0] - 5.4, R[1] - 11, 1]], rucksack, { tiefe: 2 }), B.glied([[R[0] - 10, R[1] + 15.4], [R[0] + 10, R[1] + 15.4]], [6, 6], "#9A8A62", {}), B.striche([[[R[0] - 5, R[1] + 18.2], [R[0] - 5, R[1] + 12.4], [R[0] - 4, R[1] - 2]], [[R[0] + 5, R[1] + 18.2], [R[0] + 5, R[1] + 12.4], [R[0] + 4, R[1] - 2]]], w * 0.9)) }
    } else {
        const m = g.brust || [mix(h[0], u[0], 0.42), mix(h[1], u[1], 0.42)]
        if (rucksack) { const dx = h[0] - u[0], dy = h[1] - u[1], l = Math.hypot(dx, dy) || 1, ex = dx / l, ey = dy / l, q = (a, b) => [m[0] - ey * a + ex * b, m[1] + ex * a + ey * b]; o.push(B.teil([q(6, 14), q(15, 13), q(18, 4), q(17, -11), q(7, -13), q(4, 0)], rucksack, { tiefe: 4.4 }), B.teil([q(14, 0), q(20, 0), q(20.6, -9), q(14, -9.6)], rucksack, { tiefe: 2 }), B.glied([q(6, 17), q(15.6, 16)], [5.6, 5.6], "#9A8A62", {}), B.striche([[q(6, 9), q(16.6, 8)], [q(9, 19), q(8.6, 9)]], w * 0.8)) }
        o.push(B.glied([[h[0] - 0.4, h[1] - 1], m, [u[0], u[1] - 1]], [13 * breit, 19.4 * breit, 16.4 * breit], jacke, { tiefe: 5.6 * s, w }))
        if (mantel) { const kn = [mix(u[0], (g.k1 ? g.k1[0] : u[0]), 0.7), mix(u[0], (g.k2 ? g.k2[0] : u[0]), 0.7)], a = Math.min(...kn, u[0]) - 8.6 - mantel * 0.1, b = Math.max(...kn, u[0]) + 8.4 + mantel * 0.08; o.push(B.teil([[u[0] - 8.6, u[1] + 6], [u[0] + 8.4, u[1] + 6], [b + wehen * 0.5, u[1] - mantel, 1], [(a + b) / 2 + wehen * 0.8, u[1] - mantel - 1.4], [a + wehen, u[1] - mantel + 1, 1]], jacke, { tiefe: 5 }), B.falten([[[u[0] - 4, u[1] + 3], [a + 5 + wehen, u[1] - mantel + 3], 0.05], [[u[0] + 1, u[1] + 2], [(a + b) / 2 + wehen * 0.8, u[1] - mantel + 1], 0.05], [[u[0] + 5, u[1] + 3], [b - 4 + wehen * 0.5, u[1] - mantel + 3], -0.05]], w * 0.5), B.strich([[u[0] - 8.6, u[1] + 5], [u[0], u[1] + 3.8], [u[0] + 8.4, u[1] + 5]], w * 1.3)) }
        o.push(B.falten([[[m[0] - 4, m[1] + 6], [m[0] + 2, m[1] - 4], 0.12], [[u[0] - 6, u[1] + 8], [u[0] + 3, u[1] + 5], 0.12], [[u[0] - 5, u[1] + 4], [u[0] + 5, u[1] + 2], 0.1]], w * 0.5))
        if (rucksack) o.push(B.strich([[h[0] - 3, h[1] - 2], [m[0] + 5, m[1] + 4], [m[0] + 1, m[1] - 9]], w * 1.8))
    }
    if (zwischen) o.push(zwischen(B))
    if (g.kopf) o.push(kopf(B, g.kopf, { ansicht, w: w * 0.92, ...ko }))
    if (!hinten || ko.kragen) o.push(B.teil([[h[0] - 6.6, h[1] - 2.6], [h[0] - 5.6, h[1] + 2.6], [h[0] + 4.4, h[1] + 1.4], [h[0] + 6, h[1] - 3], [h[0], h[1] - 5]], ko.kragen || heller(jacke, 0.08), { w: w * 0.9 }))
    if (rock) o.push(rock(B))
    if (g.h2 && !hinten) o.push(arm(g.s2, g.e2, g.h2, g.a2, jacke, hand2, 1))
    if (davor) o.push(davor(B))
    return o.join("")
}

// ================================================================ Rooms

// Room from x0 to x1, height h, back wall at z1, at the front up to z0 (beyond the lower image edge). Planes: (a, b) in metres
//   boden(a = x − x0, b = z − z0)   links(a = z − z0, b = height)   rechts(a = z1 − z, b = height)   hinten(a = x − x0, b = height)   decke(a = x − x0, b = z1 − z)
export function raum(K, M, { x0, x1, z0 = 1, z1, h }) {
    const R = { x0, x1, z0, z1, h, b: x1 - x0, t: z1 - z0 }
    R.boden = L.ebene(K, [x0, 0, z0], [1, 0, 0], [0, 0, 1]); R.links = L.ebene(K, [x0, 0, z0], [0, 0, 1]); R.rechts = L.ebene(K, [x1, 0, z1], [0, 0, -1]); R.hinten = L.ebene(K, [x0, 0, z1], [1, 0, 0]); R.decke = L.ebene(K, [x0, h, z1], [1, 0, 0], [0, 0, -1])
    R.wand = (E, farbe, mehr = {}) => { const l = E === R.links || E === R.rechts ? R.t : R.b, hh = E === R.boden || E === R.decke ? R.t : h, n = mehr.teile || (l === R.t ? 5 : 1); let o = ""; const p = E.weg([[0, 0], [l, 0], [l, hh], [0, hh]]); o += voll(p, M.ton(farbe, mehr.hell === undefined ? M.hell(E.n) : mehr.hell, mehr.fern || 0)) + textur(p) + (mehr.schmutz ? textur(p, "schmutz", mehr.schmutz) : ""); void n; const he = mehr.hell === undefined ? M.hell(E.n) : mehr.hell; if (he < 0.44 && mehr.strich !== 0) o += strichlage(p, { winkel: mehr.winkel || 64, abstand: mehr.abstand || 8, w: 1.4, farbe: M.tinte(mehr.fern || 0), o: he < 0.12 ? 0.42 : 0.2, saat: mehr.saat || 3, ton: mehr.ton || null }); return o }
    R.kanten = (w = 3, farbe) => { const q = [[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]].map(v => K.p(...v)), v = [[x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0]].map(a => K.p(...a)); return linie(eckig(q) + q.map((a, i) => linienzug([a, v[i]])).join(""), w, farbe || F.tinte) }
    return R
}
// Plank floor: boards in the direction of view (laengs) or across
export function dielen(K, M, R, farbe, { breit = 0.22, saat = 2, laengs = true, hell = 0.4, w = 1.5, z1 = R.z1 } = {}) {
    const r = zufall(saat), out = []; let ink = "", mas = ""
    if (laengs) for (let x = R.x0; x < R.x1; x += breit) { const a = K.p(x, 0, z1), b = K.p(Math.min(x + breit, R.x1), 0, z1), c = K.p(Math.min(x + breit, R.x1), 0, R.z0), d = K.p(x, 0, R.z0); if (Math.min(a[0], d[0]) > W + 20 || Math.max(b[0], c[0]) < -20) continue; out.push(voll([a, b, c, d], M.ton(r() < 0.5 ? farbe : r() < 0.5 ? dunkler(farbe, 0.1) : heller(farbe, 0.1), hell))); ink += linienzug([a, d]); for (let z = R.z0 + r() * 2.4; z < z1; z += r.von(1.2, 3)) ink += linienzug([K.p(x, 0, z), K.p(x + breit, 0, z)]); for (let i = 0; i < 3; i++) { const z = R.z0 + Math.pow(r(), 2) * R.t, u = x + breit * r.von(0.2, 0.8); mas += zug(K.p(u, 0, z), K.p(u + r.um(0.02), 0, z + r.von(0.3, 1.2)), 0.9, r.um(2)) } }
    else for (let z = R.z0; z < z1; z += breit) { const p = [K.p(R.x0, 0, z), K.p(R.x1, 0, z), K.p(R.x1, 0, z + breit), K.p(R.x0, 0, z + breit)]; out.push(voll(p, M.ton(r() < 0.6 ? farbe : dunkler(farbe, 0.1), hell))); ink += linienzug([p[0], p[1]]) }
    const p = R.boden.weg([[0, 0], [R.b, 0], [R.b, z1 - R.z0], [0, z1 - R.z0]])
    return out.join("") + textur(p) + form(mas, F.tinte, 0.45) + linie(ink, w, F.tinte, 0.7)
}
// Tiles or slabs on the floor
export function platten(K, M, R, farbe, { gross = 1, saat = 2, hell = 0.4, zwei = null, w = 1.4, fehlt = 0.04 } = {}) {
    const r = zufall(saat), p = R.boden.weg([[0, 0], [R.b, 0], [R.b, R.t], [0, R.t]]), a = [], b = [], c = []; let ink = ""
    for (let i = 0; i * gross < R.b; i++) for (let j = 0; j * gross < R.t; j++) { const q = R.boden.eck(i * gross, j * gross, gross, gross); if (Math.max(q[0][0], q[2][0], q[3][0], q[1][0]) < -20 || Math.min(q[0][0], q[1][0], q[2][0], q[3][0]) > W + 20) continue; const v = r(); if (v < fehlt) c.push(q); else if (zwei ? (i + j) % 2 : v < 0.2) b.push(q); else if (!zwei && v < 0.32) a.push(q) }
    for (let i = 0; i * gross <= R.b + 0.01; i++) ink += linienzug([K.p(R.x0 + i * gross, 0, R.z0), K.p(R.x0 + i * gross, 0, R.z1)]); for (let j = 0; j * gross <= R.t; j++) ink += linienzug([K.p(R.x0, 0, R.z0 + j * gross), K.p(R.x1, 0, R.z0 + j * gross)])
    return voll(p, M.ton(farbe, hell)) + (b.length ? voll(b, M.ton(zwei || dunkler(farbe, 0.1), hell)) : "") + (a.length ? voll(a, M.ton(heller(farbe, 0.14), hell)) : "") + (c.length ? voll(c, M.ton(dunkler(farbe, 0.35), 0)) : "") + textur(p) + linie(ink, w, F.tinte, 0.6)
}
// Sunbeam: opening (points in space) projected onto the floor. Returns { fleck, strahl } as sheet points. ziel: { y } floor or { x } wall
export function lichtbahn(K, M, punkte, { y = 0, zMin = 1.4 } = {}) {
    const s = M.sonne, f = punkte.map(([a, b, c]) => { const t = (b - y) / Math.max(0.05, s[1]); return [a - s[0] * t, y, Math.max(zMin, c - s[2] * t)] })
    return { raum: f, fleck: f.map(q => K.p(...q)), strahl: huelle([...punkte, ...f].map(q => K.p(...q))) }
}
// Mullioned window on a wall plane: reveal, sky, mullions. nach: function (glass area) → SVG for the view outside
export function fenster(K, M, E, u, v, b, h, { tief = 0.22, himmel = M.himmel, rahmen = F.betonhell, sprossen = [1, 1], w = 3, brett = true, scheiben = 0.6, saat = 1, nach = null, hell } = {}) {
    const r = zufall(saat), a = E.eck(u, v, b, h), i = schnitt(E.eck(u, v, b, h, tief), a), o = [voll(a, M.ton(rahmen, 0.1)), voll([E(u, v), E(u + b, v), E(u + b, v, tief), E(u, v, tief)], M.ton(rahmen, 0.8))]
    if (i.length > 2) { o.push(voll(i, himmel)); if (nach) o.push(beschnitten(i, nach(i))); o.push(linie(eckig(i), w * 0.8)) }
    const [n, m] = sprossen, d = 0.05, L2 = (p) => { const q = schnitt(p, a); return q.length > 2 ? voll(q, M.ton(rahmen, hell === undefined ? 0.5 : hell)) + linie(eckig(q), w * 0.6) : "" }
    for (let k = 1; k <= n; k++) o.push(L2(E.eck(u + b * k / (n + 1) - d / 2, v, d, h, tief * 0.8))); for (let k = 1; k <= m; k++) o.push(L2(E.eck(u, v + h * k / (m + 1) - d / 2, b, d, tief * 0.8)))
    for (let k = 0; k <= n; k++) for (let j = 0; j <= m; j++) if (r() < scheiben) { const x0 = u + b * k / (n + 1), y0 = v + h * j / (m + 1), bb = b / (n + 1), hh = h / (m + 1), q = schnitt([E(x0 + bb * 0.15, y0 + hh * 0.2, tief), E(x0 + bb * 0.3, y0 + hh * 0.1, tief), E(x0 + bb * 0.85, y0 + hh * 0.75, tief), E(x0 + bb * 0.7, y0 + hh * 0.9, tief)], a); if (q.length > 2) o.push(voll(q, "#FFFFFF", 0.4)) }
    o.push(linie(eckig(a), w)); if (brett) { const p = E.eck(u - 0.1, v - 0.08, b + 0.2, 0.08, -0.12), q = [E(u - 0.1, v, -0.12), E(u + b + 0.1, v, -0.12), E(u + b + 0.1, v, 0), E(u - 0.1, v, 0)]; o.push(voll(q, M.ton(rahmen, 0.8)), linie(eckig(q), w * 0.7), voll(p, M.ton(rahmen, 0.3)), umriss(p, w * 0.8)) }
    return o.join("")
}

// ================================================================ Furniture in the room

// A set of boxes with a shared origin: teile [{ a, y, q, b, h, t, farbe, … }] (centre a, q on the floor). Sorted by depth
export function satz(K, M, { x, z, y = 0, dreh = 0, fern = 0, w }, teile) {
    const c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180), W3 = (a, q) => [x + a * c - q * s, z + a * s + q * c]
    return teile.map(t => { const m = W3(t.a || 0, t.q || 0); return [Math.hypot(m[0], (t.y || 0) + t.h / 2 - K.auge, m[1]) - (t.vor || 0), t, m] }).sort((a, b) => b[0] - a[0]).map(([, t, m]) => typeof t.malen === "function" ? t.malen(m) : L.quader(K, M, { x: m[0], z: m[1], y: y + (t.y || 0), b: t.b, h: t.h, t: t.t, dreh: dreh + (t.dreh || 0), farbe: t.farbe || F.holz, fern, w: t.w || w || klemme(K.mass(z) * 0.02, 1.4, 3.6), schmutz: t.schmutz === undefined ? 0.3 : t.schmutz, rost: t.rost || 0, auf: t.auf, deckel: t.deckel || t.farbe || F.holz })).join("")
}
const bein4 = (b, t, h, d, farbe, y = 0) => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([i, j]) => ({ a: i * (b / 2 - d / 2), q: j * (t / 2 - d / 2), y, b: d, t: d, h, farbe }))
export const tisch = (K, M, ort, { b = 1.6, t = 0.8, h = 0.74, farbe = F.holz, dick = 0.05, zarge = true } = {}) => satz(K, M, ort, bein4(b, t, h - dick, 0.07, dunkler(farbe, 0.12))) + (zarge ? satz(K, M, { ...ort, y: (ort.y || 0) + h - dick - 0.1 }, [{ b: b - 0.1, t: t - 0.1, h: 0.1, farbe: dunkler(farbe, 0.12) }]) : "") + satz(K, M, { ...ort, y: (ort.y || 0) + h - dick }, [{ b, t, h: dick, farbe }])
// Chair, backrest at +q (away from the viewer at dreh 0)
export const stuhl = (K, M, ort, { farbe = F.holz, lehne = 0.92, sitz = 0.45, b = 0.42 } = {}) => {
    const c = Math.cos((ort.dreh || 0) * Math.PI / 180), lv = [{ a: -b / 2 + 0.02, q: b / 2 - 0.02, y: 0, b: 0.045, t: 0.045, h: lehne, farbe }, { a: b / 2 - 0.02, q: b / 2 - 0.02, y: 0, b: 0.045, t: 0.045, h: lehne, farbe }], quer = [0.62, 0.76, 0.89].map(v => ({ a: 0, q: b / 2 - 0.02, y: lehne * v, b: b - 0.06, t: 0.03, h: lehne * 0.09, farbe })), vorn = [{ a: -b / 2 + 0.02, q: -b / 2 + 0.02, b: 0.045, t: 0.045, h: sitz, farbe }, { a: b / 2 - 0.02, q: -b / 2 + 0.02, b: 0.045, t: 0.045, h: sitz, farbe }], si = [{ b, t: b, h: 0.04, y: sitz, farbe: heller(farbe, 0.08) }]
    return c >= 0 ? satz(K, M, ort, [...lv, ...quer]) + satz(K, M, ort, vorn) + satz(K, M, ort, si) : satz(K, M, ort, vorn) + satz(K, M, ort, si) + satz(K, M, ort, [...lv, ...quer])
}

// ================================================================ Small things (sheet)

export const dampf = (x, y, h, { farbe = "#FFFFFF", o = 0.75, w = 3, saat = 1, n = 3 } = {}) => { const r = zufall(saat); let d = ""; for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * h * 0.2; d += eckig(schlauch(reihe(5, j => [a + Math.sin(j * 1.5 + 0.6 + i * 0.35) * h * 0.075 * (0.4 + j * 0.25) + r.um(h * 0.012), y - h * j / 4 * r.von(0.85, 1)]), [0.4, w, w * 1.3, w, 0.4])) } return form(d, farbe, o) }
// Lantern with a handle; x, y standing point, s height in pixels
export function laterne(M, x, y, s, { an = true, farbe = "#7F8E94", flamme = "#F8C24E" } = {}) {
    const B = blatt2(M, x, y, s / 10, { w: klemme(s * 0.034, 1.6, 3.2) })
    return B.strich([[-2.4, 6.6], [-3, 9.4], [0, 11], [3, 9.4], [2.4, 6.6]], klemme(s * 0.03, 1.4, 3)) + B.eck([[-2.8, 0], [2.8, 0], [2.6, 1.5], [-2.6, 1.5]], farbe) + voll([B.P(-2.2, 1.5), B.P(2.2, 1.5), B.P(2.2, 6), B.P(-2.2, 6)], an ? "#FCE7A2" : "#A9BDB8") + (an ? B.teil([[0, 5.6, 1], [1.1, 3.6], [0.9, 2.2], [-0.9, 2.2], [-1.1, 3.6]], flamme, { kontur: false, tiefe: 0, glanz: 0 }) : "") + B.striche([[[-2.2, 1.5], [-2.2, 6]], [[2.2, 1.5], [2.2, 6]], [[0, 1.5], [0, 2.2]], [[-2.2, 3.8], [2.2, 3.8]]], klemme(s * 0.024, 1.2, 2.6)) + B.eck([[-2.7, 5.8], [2.7, 5.8], [1.8, 7.4], [-1.8, 7.4]], farbe) + B.eck([[-1.2, 7.4], [1.2, 7.4], [1, 8.6], [-1, 8.6]], farbe)
}
export function kerze(M, x, y, h, { b = h * 0.28, saat = 1, farbe = "#EFE3C2", an = true } = {}) {
    const r = zufall(saat), p = glatt([[x - b / 2, y, 1], [x - b / 2, y - h * 0.9], [x - b * 0.3, y - h, 1], [x + b * 0.3, y - h * 0.97, 1], [x + b / 2, y - h * 0.86], [x + b / 2, y, 1]], true, 2), t = glatt([[x - b * 0.7, y + 1, 1], [x - b * 0.5, y - h * r.von(0.2, 0.5)], [x - b * 0.3, y - h * 0.1], [x + b * 0.2, y - h * r.von(0.1, 0.3)], [x + b * 0.7, y + 1, 1]], true, 2)
    return teil(M, p, farbe, { w: 1.8, tiefe: b * 0.3, strich: 0.3, korn: false }) + teil(M, t, farbe, { w: 1.4, tiefe: 1, strich: 0, korn: false }) + (an ? form(eckig(glatt([[x, y - h * 1.02 - b * 1.6, 1], [x + b * 0.4, y - h - b * 0.6], [x + b * 0.24, y - h], [x - b * 0.24, y - h], [x - b * 0.4, y - h - b * 0.6]], true, 1.5)), "#F2A23A") + form(kreisPfad(x, y - h - b * 0.45, b * 0.17, b * 0.4), "#FFF3C4") : linie(linienzug([[x, y - h], [x + 1, y - h - b * 0.4]]), 1.6))
}
// Mug or cup
export const becher = (M, x, y, s, { farbe = "#E9E2CE", henkel = 1, voll: f = "#6B4A32", w = 2.2 } = {}) => { const B = blatt2(M, x, y, s / 10, { w }); return (henkel ? B.strich([[henkel * 4, 7.6], [henkel * 7, 7], [henkel * 6.6, 3.4], [henkel * 3.8, 2.6]], w * 2.6) + B.strich([[henkel * 4, 7.6], [henkel * 7, 7], [henkel * 6.6, 3.4], [henkel * 3.8, 2.6]], w * 1.1, M.ton(farbe, 0.5)) : "") + B.teil([[-4.4, 9, 1], [-4, 3], [-2.8, 0.2], [0, -0.4], [2.8, 0.2], [4, 3], [4.4, 9, 1]], farbe, { tiefe: 2.4 }) + B.kreis(0, 9, 4.4, farbe, { ry: 1.3, tiefe: 0 }) + form(kreisPfad(...B.P(0, 8.8), 3.4 * s / 10, 0.8 * s / 10), f) }

// ================================================================ Sequence of the generators

export const staub = (r, n, x0, x1, y0, y1, farbe, { s = [1, 3], o = 0.8 } = {}) => { let d = ""; for (let i = 0; i < n; i++) { const q = r.von(...s); d += eckig(klecks(r, r.von(x0, x1), r.von(y0, y1), q * 1.3, q * 0.8, 0.3, 5, 1)) } return form(d, farbe, o) }
// Footprints in space: points [[x, z], …], alternately left and right. s: length in metres
export function spuren(K, pts, { farbe = F.tinte, o = 0.5, s = 0.28, spur = 0.11, schritt = 0.62, y = 0.005, barfuss = false, sohle = true } = {}) {
    let d = "", weg = 0, naechst = 0, k = 1
    for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
        while (naechst < weg + l) {
            const t = naechst - weg, cx = a[0] + ux * t - uz * spur * k, cz = a[1] + uz * t + ux * spur * k, Q = (u, v) => K.p(cx + ux * u * s + -uz * v * s, y, cz + uz * u * s + ux * v * s)
            if (cz > 0.6) {
                if (barfuss) { d += eckig(glatt([Q(-0.5, 0), Q(-0.4, 0.16), Q(-0.1, 0.1), Q(0.2, 0.2), Q(0.36, 0.14), Q(0.36, -0.16), Q(0.16, -0.2), Q(-0.1, -0.13 * k - 0.03), Q(-0.4, -0.16)], true, 2)); for (let z = 0; z < 5; z++) { const q = Q(0.5 - Math.abs(z - 1) * 0.035, (0.15 - z * 0.075) * k), m = Math.hypot(Q(0, 0.05)[0] - Q(0, 0)[0], 1) * (z ? 0.7 : 1.1); d += kreisPfad(q[0], q[1], Math.max(0.8, m), Math.max(0.6, m * 0.6)) } }
                else { d += eckig(glatt([Q(-0.5, 0.12), Q(-0.46, -0.12), Q(-0.18, -0.14), Q(-0.18, 0.14)], true, 2)); if (sohle) d += eckig(glatt([Q(-0.08, 0.12), Q(-0.08, -0.12), Q(0.2, -0.18), Q(0.46, -0.12), Q(0.5, 0), Q(0.44, 0.13), Q(0.2, 0.18)], true, 2)) }
            }
            naechst += schritt; k = -k
        }
        weg += l
    }
    return form(d, farbe, o)
}
