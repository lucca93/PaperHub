// Module parts: drawing parts that only the weapon modules need (module-*.mjs), building on waffenbau.mjs and waffenteile.mjs.
// Modules lie with the anchor at the origin, so coordinates may be negative.
import * as B from "./waffenbau.mjs"
import { G, funke, glas, reif } from "./waffenteile.mjs"
const { F, M, bahn, dunkler, eckig, feder, form, glatt, heller, istFein, kasten, kreisPfad, kurve, linie, mit, niete, nurFein, rillen, rohr, schraube, strang, teil, umriss } = B

export const C = { creme: "#E9E0C8", oliv: M.oliv, grau: "#9FAAA6", blau: "#5E8FB0", tuerkis: "#4E9C97", gelb: "#E0AE3E", orange: "#D9762E", rot: M.rotlack, alu: "#C2CBC8", knochen: "#EDE3C8", knochentief: "#B9A67F", gift: "#A9C22E", glut: "#F2A53A", bakelit: "#7A4530" }
const n1 = v => String(Math.round(v * 10) / 10)

// Dashed seam along a path
export const stich = (d, farbe = C.creme, w = 2.2, takt = "6 5") => nurFein(() => linie(d, w, farbe, 0.95).replace("/>", ` stroke-dasharray="${takt}"/>`))
// Foot of an attachment: clamp on the top edge, from x1 to x2, bottom edge 6 below the anchor
export const fuss = (x1, x2, h = 14, farbe = M.brueniert) => [teil(eckig([[x1 + 6, -h], [x2 - 6, -h], [x2, -2], [x2 - 4, 6], [x1 + 4, 6], [x1, -2]]), farbe, { schatten: 5, licht: 3 }), ...(x2 - x1 > 70 ? [x1 + 16, x2 - 16] : [(x1 + x2) / 2]).map(x => schraube(x, -h / 2 + 2, 5))]
// Clamp of an underbarrel mount: bracket that reaches 14 to 18 above the anchor
export const klemme = (x1, x2, tief = 10, farbe = M.brueniert, hoch = 18) => [teil(kasten(x1, -hoch, x2 - x1, hoch + tief, 4), farbe, { schatten: 6, licht: 3 }), ...(x2 - x1 > 44 ? [x1 + 11, x2 - 11] : [(x1 + x2) / 2]).map(x => schraube(x, -hoch / 2 + 2, 5))]
// Adjusting wheel or turret, upright: knurl with cap. (x, y) is the centre of the bottom edge
export const turm = (x, y, b, h, farbe = M.stahl, kappe = farbe) => [teil(kasten(x - b / 2, y - h, b, h, 3), farbe, { schatten: 4, licht: 2.4, w: 2.6, innen: [rillen(x - b / 2 + 4, x + b / 2 - 4, y - h + 4, y - 2, Math.round(b / 5), farbe, { w: 2.2 })] }), teil(kasten(x - b / 2 - 2, y - h - 4, b + 4, 7, 3), kappe, { schatten: 2, licht: 2, w: 2.4 })]
// Lens facing right: mount as a narrow ellipse, glass with a bright glow
export const linse = (x, y, rx, ry, glasfarbe = "#9CC9C4", fassung = M.stahl, w = 6, innen = []) => [glas(kreisPfad(x, y, rx - w * 0.5, ry - w * 0.7), glasfarbe, { innen: [form(kreisPfad(x + rx * 0.25, y + ry * 0.12, rx * 0.5, ry * 0.62), heller(glasfarbe, 0.45)), innen], glanz: [[[x - rx * 0.4, y - ry * 0.18], [x - rx * 0.3, y - ry * 0.46], [x + rx * 0.02, y - ry * 0.62]]], dick: Math.max(3.4, rx * 0.26), schatten: 4, rand: 2 }), reif(x, y, rx, ry, w, fassung, { w: 2.6 })]
// Ring clamp around a rifle scope with a foot down to the bottom edge
export const bock = (x, y, r, b = 18, farbe = M.brueniert) => [teil(eckig([[x - b / 2 - 5, 6], [x - b / 2 - 3, -8], [x - b / 2, y + r * 0.4], [x + b / 2, y + r * 0.4], [x + b / 2 + 3, -8], [x + b / 2 + 5, 6]]), farbe, { schatten: 5, licht: 2.6 }), teil(kasten(x - b / 2, y - r - 4, b, r * 2 + 8, 4), farbe, { schatten: 7, licht: 3 }), schraube(x, y + r * 0.5 + 2, 4.6), schraube(x, 0, 4)]
// Twisted cord along points
export function schnur(pts, w, farbe, { teilung = 7 } = {}) {
    const f = bahn(glatt(pts)), n = Math.max(3, Math.round(f.lang / teilung)), l = []; for (let i = 0; i < n; i++) { const p = f((i + 0.2) / n), q = f(Math.min(1, (i + 0.8) / n)), b = w * 0.4; l.push(`M${n1(p[0] - p[2] * b)} ${n1(p[1] - p[3] * b)}L${n1(q[0] + q[2] * b)} ${n1(q[1] + q[3] * b)}`) }
    return strang(kurve(pts), w, farbe, { glanz: 0.4 }) + (istFein() ? linie(l.join(""), 1.7, dunkler(farbe, 0.65), 0.9) : "")
}
// Chain of wire links along points
export function kette(pts, r = 5.5, farbe = M.stahl) {
    const f = bahn(glatt(pts)), n = Math.max(2, Math.round(f.lang / (r * 1.75))), out = []
    for (let i = 0; i < n; i++) { const p = f((i + 0.5) / n), a = Math.atan2(-p[2], p[3]) * 180 / Math.PI; out.push(i % 2 ? mit(`rotate(${n1(a)} ${n1(p[0])} ${n1(p[1])})`, () => [strang(`M${n1(p[0] - r)} ${n1(p[1])}L${n1(p[0] + r)} ${n1(p[1])}`, 3.6, farbe)]) : mit(`rotate(${n1(a)} ${n1(p[0])} ${n1(p[1])})`, () => [strang(kreisPfad(p[0], p[1], r * 1.15, r * 0.72), 3.2, farbe)])) }
    return out.join("")
}
// Webbing strap: flat fabric along points with ribs and two seams
export function gurt(pts, b, farbe, { rand = C.creme } = {}) {
    const f = bahn(glatt(pts)), n = Math.max(6, Math.round(f.lang / 9)), s = q => Array.from({ length: n + 1 }, (_, i) => { const p = f(i / n); return [p[0] + p[2] * b * q, p[1] + p[3] * b * q] }), d = kurve(s(-0.5)) + "L" + kurve(s(0.5).reverse()).slice(1) + "Z"
    const m = Math.round(f.lang / 5), l = Array.from({ length: m }, (_, i) => { const p = f(i / m); return `M${n1(p[0] - p[2] * b * 0.5)} ${n1(p[1] - p[3] * b * 0.5)}L${n1(p[0] + p[2] * b * 0.5)} ${n1(p[1] + p[3] * b * 0.5)}` }).join("")
    return teil(d, farbe, { schatten: b * 0.22, licht: 2.6, innen: [nurFein(() => linie(l, 1.4, dunkler(farbe, 0.45), 0.5)), stich(kurve(s(-0.3)), rand, 2), stich(kurve(s(0.3)), rand, 2)] })
}
// Glowing dot: coloured core with a light halo and dark rim, for lamps and tubes
export const leuchte = (x, y, r, farbe) => form(kreisPfad(x, y, r + 1.8), F.tinte) + form(kreisPfad(x, y, r), farbe) + form(kreisPfad(x, y, r * 0.62), heller(farbe, 0.6)) + form(kreisPfad(x - r * 0.25, y - r * 0.25, r * 0.24), "#FFFFFF")
// Rays around a point between two angles
export const strahlen = (x, y, r1, r2, von, bis, n, farbe = C.glut, w = 5) => Array.from({ length: n }, (_, i) => { const a = (von + (bis - von) * (n > 1 ? i / (n - 1) : 0.5)) * Math.PI / 180, k = i % 2 ? 0.86 : 1, p = [[x + Math.cos(a) * r1, y + Math.sin(a) * r1], [x + Math.cos(a) * r2 * k, y + Math.sin(a) * r2 * k]]; return feder(p, w + 3.6, { an: 0.7, ab: 0.4 }) + feder(p, w, { farbe, an: 0.7, ab: 0.3 }) }).join("")
// Threaded stub with which every barrel sits in the sleeve
export const stutzen = (r, farbe = M.stahl, x2 = 14) => rohr(-22, x2, 0, r, farbe, { innen: [rillen(-18, x2 - 4, -r + 2, r - 2, 7, farbe, { w: 2.2 })] })
// Antler tine, claw or thorn: runs along the points from width b to a sharp tip
export function horn(pts, b, farbe = C.knochen, { spitz = 0.12, tief = C.knochentief, ...o } = {}) {
    const f = bahn(glatt(pts)), n = 12, s = q => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = f(t), w = b / 2 * (1 - (1 - spitz) * Math.pow(t, 1.5)); return [p[0] + p[2] * w * q, p[1] + p[3] * w * q] })
    return teil(kurve(s(-1)) + "L" + kurve(s(1).reverse()).slice(1) + "Z", farbe, Object.assign({ schatten: b * 0.28, licht: b * 0.14, innen: [nurFein(() => [-0.3, 0.25].map(q => feder(Array.from({ length: 6 }, (_, i) => { const t = 0.06 + i * 0.13, p = f(t), w = b * q * (1 - t * 0.7); return [p[0] + p[2] * w, p[1] + p[3] * w] }), 2.2, { farbe: tief })).join(""))] }, o))
}
export { G, funke, glas, reif, niete, umriss }
