// Figure tools: helpers that the figure's tops, gloves, helmets, backpacks and accessories need in common. Basis: figurbau.mjs.
import * as B from "./figurbau.mjs"
const { F, RUMPF, S, armachse, armform, armstelle, auf, beinform, dick, ei, eins, form, halb, handform, kopf, kreisPfad, linie, metall, platte, quader, raumauf, schnitt, setze, stab, stoff, strichfeld, teil, vereint, vieleck, walze, weich, zufall } = B

// ---- Ghosts: hide what lies behind the head, arms, legs or torso
export const KOPFGEIST = () => kopf({}, {}).teile
export const ARMGEIST = () => [0, 1].map(i => teil("arm" + i, "geist", armform(S, i, { r: [2.0, 1.66, 1.2], bis: 0.94 })))
export const HANDGEIST = () => [0, 1].map(i => teil("hand" + i, "geist", handform(i)))
export const BEINGEIST = (d = 0) => [0, 1].map(i => teil("bein" + i, "geist", beinform(S, i, { r: [4.1 + d, 3.0 + d, 2.2 + d], wade: 0.12 })))
export const ROHGEIST = (d = 0) => [teil("rumpf", "geist", dick(RUMPF, d))]

// Hips including thighs; coat tails, stripes and pockets that hang over the trousers lie on top of them
export const HUEFTE = weich(1.2, dick(RUMPF, 0.4), beinform(S, 0, { r: [4.05, 3.0, 2.1] }), beinform(S, 1, { r: [4.05, 3.0, 2.1] }))

// ---- Materials shared by several layers
export const ST = {
    leder: stoff("#8E5F3A", { hell: "#C2905C" }), lederhell: stoff("#B58552", { hell: "#E0B784", dunkel: "#80572F" }), stahl: metall("#8D9A9C", { hell: "#D2DAD6", rost: 1 }), blank: metall("#A9B4B5", { hell: "#EDF0EA", glanz: 0.3 }), messing: metall("#D0A24A", { hell: "#F0D28A" }),
    moos: stoff("#66775F", { hell: "#97A888", dunkel: "#46543F" }), sand: stoff("#C8B992", { hell: "#E8DDBC", dunkel: "#97875F" }), gelb: stoff("#DDB23A", { hell: "#F6DD86", dunkel: "#A67A26", tief: "#6E5020", glanz: 0.5 }), blau: stoff("#4F8390", { hell: "#86B6BC", dunkel: "#355963", tief: "#243F48" }), wacht: stoff("#71889A", { hell: "#A6BAC4", dunkel: "#4E6272" }),
    gummi: stoff("#5A5B58", { hell: "#9A9A90", dunkel: "#3D3E3D", tief: "#292A2A", strichab: 0.36, glanz: 0.42 }), seil: stoff("#C9AA70", { hell: "#EBD6A2", strich: strichfeld(1, 0.8, 0.3, 0.4), strichab: 0.8, kreuz: null }), sehne: stoff("#E3D3A8", { hell: "#F6EBC8", strich: null, kreuz: null }), rot: stoff("#B5452C", { hell: "#DE7A58" }),
    fell: stoff("#6B5747", { hell: "#9B826A", dunkel: "#463930", strich: null, kreuz: null }), rinde: stoff("#A08560", { hell: "#CDB88C", dunkel: "#6E5740", tief: "#46372A", schmutz: 0.5, strich: strichfeld(1, 0.15, 0.3, 0.4) }), knochen: stoff("#E6D8B4", { hell: "#FBF3DC", dunkel: "#B49E72", tief: "#7E6A4A", strichab: 0.36 })
}

// ---- Position on a shape
// Point on the front of f at x, y together with the normal. heraus: distance above the shape
export function sitz(f, x, y, heraus = 0) { const p = auf(f, x, y, 14), e = 0.15, n = eins([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); return { p: p.map((v, i) => v + n[i] * heraus), n } }
// Space on the shape: z points outwards, y up. dreh: degrees around the normal
export function sitzraum(f, x, y, { heraus = 0, dreh = 0, neig = 0 } = {}) {
    const s = sitz(f, x, y, heraus), R = raumauf(s.p, [s.n[0], s.n[1] * (1 - neig), s.n[2]]), a = dreh * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), m = R.m, M = [m[0] * c + m[1] * q, m[1] * c - m[0] * q, m[2], m[3] * c + m[4] * q, m[4] * c - m[3] * q, m[5], m[6] * c + m[7] * q, m[7] * c - m[6] * q, m[8]], p = s.p
    return { m: M, um: [0, 0, 0], o: p, hin: ([u, v, w]) => [M[0] * u + M[1] * v + M[2] * w + p[0], M[3] * u + M[4] * v + M[5] * w + p[1], M[6] * u + M[7] * v + M[8] * w + p[2]], her: ([u, v, w]) => { u -= p[0]; v -= p[1]; w -= p[2]; return [M[0] * u + M[3] * v + M[6] * w, M[1] * u + M[4] * v + M[7] * w, M[2] * u + M[5] * v + M[8] * w] } }
}
// Sewn-on pocket with flap: { sack, klappe, knopf }
export function aufsatz(f, x, y, [b, h, t] = [1.7, 1.9, 0.6], dreh = 0) { const R = sitzraum(f, x, y, { heraus: t * 0.45, dreh }); return { R, sack: setze(quader([0, 0, 0], [b, h, t], 0.32), R), klappe: setze(quader([0, h * 0.6, t * 0.16], [b + 0.16, h * 0.44, t + 0.1], 0.28), R), knopf: R.hin([0, h * 0.32, t + 0.3]) } }
// Lamella that wraps a limb: flat ellipsoid across the arm
export const lamelle = (i, t, r, lang = 1.5, raus = 0.25) => { const s = i ? 1 : -1, p = armstelle(i, t), a = armachse(i, t), R = B.entlang(p, p.map((v, k) => v + a[k]), [0, 0, 1]); return setze(schnitt(0.15, ei([0, 0, 0], [lang * 1.7, r, r * 1.04]), halb([lang, 0, 0], [1, 0.12, 0])), R) }
// Rectangle with soft corners as points for platte and feld
export const rechteck = (x0, y0, x1, y1, neig = 0) => [[x0, y1], [x1, y1 + neig], [x1, y0 + neig], [x0, y0]]
export const kreis = (x, y, r, n = 14, ry = r) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * ry] })

// ---- Patterns: small symbols scattered on a part, every second row offset. zeichne(X, Y, ton, z) → SVG
export function streu(K, name, je, zeichne, { saat = 1, wackel = 0.2, versatz = 0.5 } = {}) {
    const { b } = K, nr = b.nummern(t => t.name === name), z = zufall(saat * 19 + 3), aus = []; let reihe = 0
    for (let y = je / 2; y < b.h; y += je * 0.86, reihe++) for (let x = je / 2; x < b.w; x += je) { const X = x + (reihe % 2) * je * versatz + z.um(je * wackel), Y = y + z.um(je * wackel), i = b.stelle(X, Y); if (i >= 0 && b.id[i] >= 0 && nr.has(b.id[i])) aus.push(zeichne(X, Y, b.ton[i], z)) }
    K.an(name).dazu(...aus)
}
export const blume = (x, y, r, farbe, kern = "#F3D88A") => { let d = ""; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 0.4; d += kreisPfad(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.48) } return form(d, farbe) + form(kreisPfad(x, y, r * 0.34), kern) }
// Warning symbol of the Yellow Column: three blades around a point, separate shape with a ring
export function fluegel(Z, x, y, r, farbe = "#2B2722") { for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5236 + Math.PI, p = []; for (let k = -4; k <= 4; k++) p.push([x + Math.cos(a + k * 0.13) * r, y + Math.sin(a + k * 0.13) * r]); for (let k = 4; k >= -4; k--) p.push([x + Math.cos(a + k * 0.13) * r * 0.36, y + Math.sin(a + k * 0.13) * r * 0.36]); Z.fleck(p, farbe, 1, 1) } Z.fleck(kreis(x, y, r * 0.2, 10), farbe, 1, 1) }
// Symbol of the Watch: shield with a bar
export function wappen(Z, x, y, r) { const p = [[-0.9, 1], [0.9, 1], [0.9, -0.1], [0.5, -0.8], [0, -1.2], [-0.5, -0.8], [-0.9, -0.1]].map(q => [x + q[0] * r, y + q[1] * r]); Z.feld(p, "#D7D9CB", { w: 3.4 }); Z.feld([[-0.84, 0.5], [0.84, 0.5], [0.84, 0.02], [-0.84, 0.02]].map(q => [x + q[0] * r, y + q[1] * r]), "#A33A26", {}) }
