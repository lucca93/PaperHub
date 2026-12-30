// Enemy construction: full-size figures as spatial shapes, output as an ink drawing with a transparent background.
// Builds on plastik.mjs (shapes, sampling) and kopf.mjs (materials, faces). Here: crop, shadows, rim, drawing tools, limbs.
//
//   Description of a figure:
//   { bau(q) → { teile, blick, … }, stoffe, malt(K), davor(K), hinter(K) }        q.k: image for the battlefield (168 × 168)
//   Body units: x to the right, y up, z towards the viewer, about ±30. Ground at y = boden. blick turns the whole figure.
//   zeichne(beschreibung, nummer, klein) → { svg, w, h }
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { F, blatt, form, gruppe, kurve, linie, rauschen, zufall } from "./stift.mjs"
import { WELT, auf, aufnehmen, band, beule, bogen, dick, duenner, ei, gemerkt, halb, klemm, kugel, ohne, quader, raum, rausch3, reif, schlauch, schnitt, stab, teil, tuschekontur, vereint, vieleck, walze, weich, weichstufe } from "./plastik.mjs"
import { KOPF, auge, gesicht, kopfform, malen, ohrform } from "./kopf.mjs"

export const GROB = !!process.env.OEDLAND_GROB
const { abs, min, max, sin, cos, PI, hypot, floor, sqrt, atan2 } = Math

// ================================================================ Calculating with spaces and shapes

function ausMatrix(m, um, o) {
    return {
        m, um, o,
        hin: ([x, y, z]) => { x -= um[0]; y -= um[1]; z -= um[2]; return [m[0] * x + m[1] * y + m[2] * z + o[0], m[3] * x + m[4] * y + m[5] * z + o[1], m[6] * x + m[7] * y + m[8] * z + o[2]] },
        her: ([x, y, z]) => { x -= o[0]; y -= o[1]; z -= o[2]; return [m[0] * x + m[3] * y + m[6] * z + um[0], m[1] * x + m[4] * y + m[7] * z + um[1], m[2] * x + m[5] * y + m[8] * z + um[2]] }
    }
}
// Inside first, then outside
export function verbund(aussen, innen) {
    const a = aussen.m, b = innen.m, m = []
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j])
    return ausMatrix(m, innen.um, aussen.hin(innen.o))
}
// Space whose x axis points from a to b. oben: approximate direction of the y axis. Origin at a.
export function entlang(a, b, oben = [0, 1, 0]) {
    const u = eins(minus(b, a)), w = eins(kreuz(u, oben)), v = kreuz(w, u)
    return ausMatrix([u[0], v[0], w[0], u[1], v[1], w[1], u[2], v[2], w[2]], [0, 0, 0], a)
}
export const eins = v => { const l = hypot(...v) || 1; return v.map(q => q / l) }
export const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const minus = (a, b) => a.map((v, i) => v - b[i])
export const plus = (a, b, t = 1) => a.map((v, i) => v + b[i] * t)
export const mitte = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t)
export const weit = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
// Shape in a rotated and translated space
export function setze(f, r) {
    const R = r.m ? r : raum(r), m = R.m, [a, b, c] = R.o, [u, v, w] = R.um
    return (x, y, z) => { x -= a; y -= b; z -= c; return f(m[0] * x + m[3] * y + m[6] * z + u, m[1] * x + m[4] * y + m[7] * z + v, m[2] * x + m[5] * y + m[8] * z + w) }
}
export const mass = (f, k) => (x, y, z) => f(x / k, y / k, z / k) * k
export const seiten = fn => [fn(-1), fn(1)]
// Two bones: position of the joint between a and c, pol shows which way it gives
export function gelenk(a, c, l1, l2, pol) {
    const d = min(weit(a, c), l1 + l2 - 0.05), u = eins(minus(c, a)), h = (l1 * l1 + d * d - l2 * l2) / (2 * d), r = sqrt(max(0, l1 * l1 - h * h)), s = pol[0] * u[0] + pol[1] * u[1] + pol[2] * u[2], p = eins(pol.map((v, i) => v - u[i] * s))
    return a.map((v, i) => v + u[i] * h + p[i] * r)
}

// ---- Further shapes

// Body made of many ball-and-stick segments with soft transitions: [[x, y, z, r], …]
export const glied = (pts, k = 1.5) => weich(k, ...pts.slice(1).map((p, i) => stab(pts[i], p, pts[i][3], p[3])))
// Cone, tooth, spike
export const dorn = (a, b, r, spitz = 0.04) => stab(a, b, r, spitz)
export const horn = (pts, je = 5) => schlauch(pts, { je })
// Flap: polygon in x-y with depth z(x, y), thin as cloth
export function lappen(ecken, tiefe, d = 0.25) {
    const v = vieleck(ecken), xs = ecken.map(p => p[0]), ys = ecken.map(p => p[1]), x0 = min(...xs) - 1, x1 = max(...xs) + 1, y0 = min(...ys) - 1, y1 = max(...ys) + 1
    return (x, y, z) => { const k = max(x0 - x, x - x1, y0 - y, y - y1); if (k > 1) return k; const a = (abs(z - tiefe(x, y)) - d) * 0.65, b = v(x, y); return a > b ? a : b }
}
// Band along a line: points [x, y, z, half width], breit gives the direction of the width
export function streifen(pts, breit, d = 0.2, { je = 4, rund = 0.15 } = {}) {
    const p = bogen(pts, je), teile = []
    for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], r = typeof breit === "function" ? breit((i + 0.5) / (p.length - 1)) : breit, R = entlang(a, b, r), l = weit(a, b), h = (a[3] + b[3]) / 2
        teile.push(setze(quader([l / 2, 0, 0], [l / 2 + d * 0.8, h, d], rund), R))
    }
    const lo = [0, 1, 2].map(i => min(...p.map(q => q[i] - q[3]))), hi = [0, 1, 2].map(i => max(...p.map(q => q[i] + q[3]))), kiste = quader(lo.map((v, i) => (v + hi[i]) / 2), lo.map((v, i) => (hi[i] - v) / 2 + 0.1)), f = weich(0.35, ...teile)
    return (x, y, z) => { const e = kiste(x, y, z); return e > 2.5 ? e : f(x, y, z) }
}
// Skirt, coat tail, bell: conical shell from a to b with folds. platt squashes it along z, spalt opens it at an angle
export function rock(a, b, ra, rb, { falten = 7, tiefe = 0.8, platt = 0.75, d = 0.3, saat = 1, spalt = null, saum = 0, hoch = 1 } = {}) {
    const R = entlang(a, b, [0, 0, 1]), l = weit(a, b), r = rauschen(saat)
    // in its own space: x along the axis, y forwards, z across
    return setze((x, y, z) => {
        const t = klemm(x / l), w = atan2(z, y / platt), f = sin(w * falten + 1.7 * r(w * 1.3 + 5) + t * 0.7) * tiefe * t + r(w * 2 + 9) * tiefe * 0.5 * t, q = hypot(z, y / platt), e = (abs(q - (ra + (rb - ra) * t ** hoch) - f) - d) * 0.62
        let k = max(e, -x, x - l - (saum ? saum * r(w * 3.1, 7) : 0))
        if (spalt) k = max(k, (spalt[1] * (0.35 + 0.65 * t) - abs(((w - spalt[0] + 3 * PI) % (2 * PI)) - PI)) * q * 0.7)
        return k
    }, R)
}
// Grooves in a circle around an axis (tyre, hose, barrel)
export const ringe = (f, achse, je, tiefe) => { const [u, v, w] = eins(achse); return beule(f, (x, y, z) => tiefe * (abs(((x * u + y * v + z * w) / je) % 1 + 1) % 1 < 0.5 ? 1 : 0)) }
// Screw, rivet, nut
export const niete = (p, r = 0.35) => kugel(p[0], p[1], p[2], r)
export function zahnrad(p, n, r, d, zaehne = 10, h = 0.6) {
    const R = entlang(p, plus(p, n), [0, 1, 0.01])
    return setze((x, y, z) => { const q = hypot(y, z), w = atan2(z, y), k = q - r - h * (cos(w * zaehne) > 0 ? 1 : 0), e = abs(x) - d; return max(k * 0.7, e) }, R)
}
// Corrugated tube, cable with ribs
export const wellrohr = (pts, r, { je = 8, k = 0.3, ab = 1.1 } = {}) => { const p = bogen(pts.map(q => [q[0], q[1], q[2], q[3] || r]), je); let weg = 0; const kugeln = []; for (let i = 1; i < p.length; i++) { weg += weit(p[i], p[i - 1]); if (weg > ab) { weg = 0; kugeln.push(reif(p[i], minus(p[i], p[i - 1]), p[i][3] * 0.72, p[i][3] * 0.42)) } } return vereint(schlauch(p.map(q => [q[0], q[1], q[2], q[3] * 0.82]), { je: 1 }), ...kugeln) }
// Circular saw made of noise: rough surface
export const rauh = (seed, f, h) => { const r = rausch3(seed); return (x, y, z) => h * r(x * f, y * f, z * f) }
// Plates, floes, bark: cells with joints
export function schollen(seed, [a, b, c], fuge = 0.4, hoehe = 0.3) {
    const h = (i, j, k, n) => { let v = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483629) + Math.imul(seed * 7 + n, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296 }
    return (x, y, z) => {
        x *= a; y *= b; z *= c; const i = floor(x), j = floor(y), k = floor(z); let d1 = 9, d2 = 9, w = 0
        for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const u = i + p + h(i + p, j + q, k + r, 1) - x, v = j + q + h(i + p, j + q, k + r, 2) - y, o = k + r + h(i + p, j + q, k + r, 3) - z, d = u * u + v * v + o * o; if (d < d1) { d2 = d1; d1 = d; w = h(i + p, j + q, k + r, 4) } else if (d < d2) d2 = d }
        const s = sqrt(d2) - sqrt(d1); return hoehe * (w - 0.5) - (s < fuge ? (1 - s / fuge) * hoehe * 1.3 : 0)
    }
}

// ================================================================ People: skeleton and limbs
// Sole at y = −28, crown at 28 (upright). All values in body units, left in the picture = s −1.

export function skelett(p = {}) {
    const g = p.gross || 1, H = p.huefte || [0, 0, 0], C = p.brust || plus(H, [0, 10.6, 0.4]), Rh = raum({ gier: p.huefteGier || 0, roll: p.huefteRoll || 0, nick: p.huefteNick || 0, nach: H }), Rc = raum({ gier: p.brustGier || 0, roll: p.brustRoll || 0, nick: p.brustNick || 0, nach: C })
    const b = (p.breit || 7) * g, S = { g, H, C, Rh, Rc, breit: b }
    S.schulter = seiten(s => Rc.hin([s * b, 4.3 * g, -0.3])); S.gelenk = seiten(s => Rh.hin([s * 3.1 * g, -1.2 * g, 0]))
    S.hand = [p.handL || plus(S.schulter[0], [-2, -17, 1]), p.handR || plus(S.schulter[1], [2, -17, 1])]
    S.fuss = [p.fussL || [-4.5, -26, 1], p.fussR || [4.5, -26, -1]]
    const arm = (p.arm || 9.4) * g, unter = (p.unter || 8.8) * g, ob = (p.schenkel || 12.6) * g, wa = (p.wade || 12.4) * g
    S.ellbogen = [0, 1].map(i => gelenk(S.schulter[i], S.hand[i], arm, unter, (i ? p.polR : p.polL) || [i ? 0.7 : -0.7, -0.6, -0.7]))
    S.knie = [0, 1].map(i => gelenk(S.gelenk[i], S.fuss[i], ob, wa, (i ? p.kniepolR : p.kniepolL) || [i ? 0.35 : -0.35, 0.1, 1]))
    S.hals = Rc.hin([0, 6.4 * g, -0.4 * g])
    S.kopfm = (p.kopfm || 0.385) * g
    S.kopf = raum(Object.assign({ um: [0, -9 * S.kopfm, -2.5 * S.kopfm], nach: plus(S.hals, p.kopfv || [0, 1.0 * g, 0.3 * g]) }, p.kopf || {}))
    return S
}
// Torso: rib cage, belly, pelvis, shoulders. bauch: girth, dicke: depth
export function rumpf(S, { dick: dk = 1, bauch = 0, brust = 0, weich: k = 2.6, taille = 1 } = {}) {
    const g = S.g, C = f => setze(f, S.Rc), H = f => setze(f, S.Rh), b = S.breit, m = mitte(S.H, S.C, 0.5)
    return weich(k * g, C(ei([0, 0.6 * g, 0.1], [(b - 0.9 * g) * dk, 6.4 * g, 4.1 * g * dk + brust * 0.4])), C(stab([-b * 0.8, 4.2 * g, -0.4], [b * 0.8, 4.2 * g, -0.4], 1.9 * g * dk, 1.9 * g * dk)),
        ei([m[0], m[1] - 0.4 * g, m[2] + 0.4 + bauch * 0.7], [(4.9 * taille + bauch) * g * dk, 5.4 * g, (3.6 + bauch) * g * dk]), H(ei([0, -0.6 * g, -0.2], [5.1 * g * dk, 4.0 * g, 3.9 * g * dk])), ...(brust ? seiten(s => C(ei([s * 2.7 * g, 1.2 * g, 2.9 * g], [2.3 * g, 2.2 * g, 1.6 * g + brust]))) : []))
}
export const armform = (S, i, { r = [2.3, 1.85, 1.35], k = 1, bis = 1 } = {}) => { const g = S.g, a = S.schulter[i], e = S.ellbogen[i], h = mitte(e, S.hand[i], bis); return weich(k * g, stab(a, mitte(a, e, 0.55), r[0] * g, r[0] * 0.98 * g), stab(mitte(a, e, 0.55), e, r[0] * 0.98 * g, r[1] * g), stab(e, mitte(e, h, 0.4), r[1] * g, r[1] * 1.04 * g), stab(mitte(e, h, 0.4), h, r[1] * 1.04 * g, r[2] * g)) }
export const beinform = (S, i, { r = [3.6, 2.5, 1.7], k = 1.4, bis = 0.96, wade = 0.35 } = {}) => { const g = S.g, a = S.gelenk[i], e = S.knie[i], f = mitte(e, S.fuss[i], bis), w = mitte(e, f, 0.35); return weich(k * g, stab(a, e, r[0] * g, r[1] * g), stab(e, w, r[1] * g, (r[1] * 0.92 + wade) * g), stab([w[0], w[1], w[2] - 0.2], f, (r[1] * 0.92 + wade) * g, r[2] * g)) }
// Boots: vor = direction of the toe in the ground plane (degrees, 0 = forwards, positive to the right), heben = heel up
export function stiefel(S, i, { vor = 0, heben = 0, schaft = 0.42, r = [2.7, 2.1], lang = 1, breit = 1 } = {}) {
    const g = S.g, f = S.fuss[i], R = raum({ gier: vor, nick: heben, um: [0, 0, 0], nach: f }), o = mitte(f, S.knie[i], schaft)
    const fuss = weich(1.1 * g, ei([0, -0.6 * g, 3.0 * g * lang], [1.75 * g * breit, 1.35 * g, 2.6 * g * lang]), stab([0, 0.2, -0.5], [0, -0.5 * g, 2 * g], 1.8 * g, 1.55 * g), ei([0, -0.7 * g, -0.9 * g], [1.6 * g * breit, 1.25 * g, 1.6 * g]))
    return {
        leder: weich(0.9 * g, setze(schnitt(0.2, fuss, halb([0, -1.75 * g, 0], [0, -1, 0])), R), stab(f, o, r[1] * g, r[0] * g)),
        sohle: setze(vereint(schnitt(0.25, setze(walze([0, -2.4 * g, 0], [0, -1.6 * g, 0], 2.05 * g * breit), { nach: [0, 0, 3.4 * g * lang] }), quader([0, -2, 3 * g * lang], [3, 1.4, 3.6 * g * lang])), quader([0, -2.0 * g, 1.2 * g * lang], [1.75 * g * breit, 0.42 * g, 2.6 * g * lang], 0.25), quader([0, -2.1 * g, -1.1 * g], [1.65 * g * breit, 0.62 * g, 1.5 * g], 0.25)), R),
        stulpe: reif(o, minus(S.knie[i], f), r[0] * g * 1.0, 0.42 * g, 0.7 * g), R
    }
}
// Fist around a rod: p centre, achse direction of the rod, arm point at the wrist
export function faust(p, achse, arm, { g = 1, stange = 0.55 } = {}) {
    const a = eins(achse), zu = eins(minus(arm, p)), q = eins(kreuz(a, zu)), hin = kreuz(q, a), r = (stange + 0.55) * g, l = []
    for (let i = 0; i < 4; i++) { const m = plus(p, a, (i - 1.5) * 0.98 * g), w = t => plus(plus(m, hin, cos(t) * r), q, sin(t) * r); l.push(schlauch([[...w(0.5), 0.52 * g], [...w(1.5), 0.55 * g], [...w(2.6), 0.55 * g], [...w(3.7), 0.5 * g]], { je: 2 })) }
    const daumen = plus(p, a, 1.5 * g), d = t => plus(plus(daumen, hin, cos(t) * r * 1.05), q, sin(t) * r * 1.05)
    return weich(0.28 * g, ...l, weich(0.7 * g, stab(plus(plus(p, hin, r * 0.95), a, -0.95 * g), plus(plus(p, hin, r * 0.95), a, 0.95 * g), 0.95 * g), stab(plus(p, hin, r), arm, 0.95 * g, 1.1 * g)), schlauch([[...plus(plus(daumen, hin, r * 0.9), a, -0.4 * g), 0.6 * g], [...d(-0.6), 0.56 * g], [...plus(d(-1.6), a, 0.2 * g), 0.5 * g], [...plus(d(-2.5), a, 0.1), 0.42 * g]], { je: 2 }))
}
// Open hand: p wrist, hin direction of the fingers, flach normal of the palm, spreiz 0–1, krumm finger bend
export function handoffen(p, hin, flach, { g = 1, spreiz = 0.4, krumm = 0.35, daumen = 1, lang = 1, r = 0.5, spitz = 0.8 } = {}) {
    const u = eins(hin), n = eins(kreuz(kreuz(u, flach), u)), q = kreuz(n, u), O = (a, b, c) => p.map((v, i) => v + (u[i] * a + q[i] * b + n[i] * c) * g), l = []
    for (let i = 0; i < 4; i++) { const b = (i - 1.5) * 0.92, w = (i - 1.5) * 0.28 * spreiz, L = (i === 0 || i === 3 ? 2.2 : 2.7) * lang, c = krumm; const A = O(2.6, b, 0), B = O(2.6 + L * 0.5 * cos(c), b + L * 0.5 * sin(w), L * 0.5 * sin(c)), D = O(2.6 + L * 0.5 * cos(c) + L * 0.55 * cos(c * 2.4), b + L * 1.05 * sin(w), L * 0.5 * sin(c) + L * 0.55 * sin(c * 2.4)); l.push(stab(A, B, r * 1.08 * g, r * g), stab(B, D, r * g, r * spitz * g)) }
    return weich(0.35 * g, weich(0.6 * g, stab(O(0, 0, 0), O(1.2, 0, 0), 1.05 * g, 1.1 * g), stab(O(1.3, -0.8, 0), O(2.3, -1.15, 0), 0.8 * g, 0.72 * g), stab(O(1.3, 0.8, 0), O(2.3, 1.15, 0), 0.8 * g, 0.72 * g)), ...l, stab(O(0.7, daumen * 0.9, 0.2), O(1.9, daumen * (1.7 + spreiz * 0.6), 0.6), 0.66 * g, 0.55 * g), stab(O(1.9, daumen * (1.7 + spreiz * 0.6), 0.6), O(3.1, daumen * (1.9 + spreiz * 0.8), 0.9), 0.55 * g, 0.42 * g))
}
// Head from kopf.mjs in body units. mehr: further parts in head units, see kopfteil
export function kopfzeug(S, g = {}, { ohren = true } = {}) {
    const G = Object.assign({}, KOPF, g), k = S.kopfm, R = S.kopf, kf = gemerkt(kopfform(G), [0, 0, 0, 11, 14, 13]), hals = weich(1.2, stab([0, -7, -2.4], [0, -22, -4], (G.hals || 5) * 0.92, (G.hals || 5) * 1.1), stab([4.4, -7.4, -2.6], [1.2, -19, 1.2], 0.9, 0.8), stab([-4.4, -7.4, -2.6], [-1.2, -19, 1.2], 0.9, 0.8))
    const K = { G, kf, k, R, T: (name, st, f, mehr = {}) => teil(name, st, mass(f, k), R, Object.assign({ fein: 0.1, e: 0.03, sprung: 0.3 }, mehr)) }
    K.teile = [K.T("kopf", "haut", kopfform(G), { kopf: 1 }), ohren ? K.T("ohr", "haut", ohrform(G), { sprung: 0.18 }) : null, K.T("hals", "haut", hals)]
    return K
}

// ================================================================ Capture with crop and shadows

const HIER = fileURLToPath(import.meta.url)
let quelle = ""
function merkort(c, name) {
    if (!process.env.OEDLAND_MERK) return ""
    if (!quelle) quelle = readFileSync(HIER, "utf8").split("// ================================================================ Zeichnen")[0].replace(/\/\/.*\n/g, "") + readFileSync(HIER.replace("gegnerbau", "plastik"), "utf8").split("// ---- Flächen")[0]
    mkdirSync(process.env.OEDLAND_MERK, { recursive: true })
    return join(process.env.OEDLAND_MERK, name + "-" + createHash("sha1").update(quelle + c.bau + (c.quelle || "")).digest("hex").slice(0, 14))
}
// Drop shadow on the ground: coarse grid, every point marches towards the light
function schattenpfad(b, R, boden, L, weitweg = 34) {
    const z = b.zelle * (GROB ? 2 : 4), gw = Math.ceil(b.w / z), gh = Math.ceil(b.h / z), drin = new Uint8Array(gw * gh), l = R.m, Lw = [l[0] * L[0] + l[1] * L[1] + l[2] * L[2], l[3] * L[0] + l[4] * L[1] + l[5] * L[2], l[6] * L[0] + l[7] * L[1] + l[8] * L[2]]
    const T = b.teile.filter(t => t.schatten !== false).map(t => ({ f: b.form(t.name), r: t.raum }))
    const n = [l[1], l[4], l[7]] // Body y in world coordinates
    if (abs(n[2]) < 0.02) return ""
    for (let j = 0; j < gh; j++) for (let k = 0; k < gw; k++) {
        const X = (k + 0.5) * z, Y = (j + 0.5) * z, x = (X - b.X0) / b.s, y = (b.Y0 - Y) / b.s, o = R.hin([0, boden, 0]), t = o[2] - ((x - o[0]) * n[0] + (y - o[1]) * n[1]) / n[2]
        const i = b.stelle(X, Y); if (i >= 0 && b.id[i] >= 0 && b.tiefe[i] > t + 2.5) continue
        if (t < -45 || t > 45) continue
        let g = 0.4; for (let q = 0; q < 26 && g < weitweg; q++) { const p = [x + Lw[0] * g, y + Lw[1] * g, t + Lw[2] * g]; let d = 9; for (const e of T) { const u = e.r.her(p), v = e.f(u[0], u[1], u[2]); if (v < d) d = v } if (d < 0.12) { drin[j * gw + k] = 1; break } g += max(0.5, d * 0.95) }
    }
    return umriss(drin, gw, gh, z)
}
function umriss(drin, gw, gh, z) {
    const W = gw + 1, flag = new Uint8Array(W * (gh + 1)), d0 = [1, W, -1, -W], in2 = (k, j) => k >= 0 && j >= 0 && k < gw && j < gh && drin[j * gw + k]; let d = ""
    for (let j = 0; j < gh; j++) for (let k = 0; k < gw; k++) if (drin[j * gw + k]) { if (!in2(k, j - 1)) flag[j * W + k] |= 1; if (!in2(k + 1, j)) flag[j * W + k + 1] |= 2; if (!in2(k, j + 1)) flag[(j + 1) * W + k + 1] |= 4; if (!in2(k - 1, j)) flag[(j + 1) * W + k] |= 8 }
    for (let start = 0; start < flag.length; start++) while (flag[start]) {
        let v = start, r = [0, 1, 2, 3].find(q => flag[v] & 1 << q), p = []
        do { flag[v] &= ~(1 << r); p.push([v % W, floor(v / W)]); v += d0[r]; r = [(r + 1) % 4, r, (r + 3) % 4].find(q => flag[v] & 1 << q) } while (r !== undefined && v !== start)
        if (p.length < 10) continue
        for (let q = 0; q < 4; q++) p = p.map((a, i) => { const e = p[(i - 1 + p.length) % p.length], c = p[(i + 1) % p.length]; return [(e[0] + 2 * a[0] + c[0]) / 4, (e[1] + 2 * a[1] + c[1]) / 4] })
        d += "M" + p.filter((_, i) => i % 2 === 0).map(q => (q[0] * z).toFixed(1) + " " + (q[1] * z).toFixed(1)).join("L") + "Z"
    }
    return d
}

export const GROSS = 960, KLEIN = 504
function aufnahme(c, nr, k) {
    const W = k ? KLEIN : GROSS, e = c.bau({ k, z: zufall(nr * 131 + 7) }), R = raum(e.blick || {}), teile = e.teile.flat(9).filter(Boolean).map(t => Object.assign({}, t, { raum: t.raum === WELT ? R : verbund(R, t.raum) }))
    const gemeinsam = { licht: e.licht || [-0.36, 0.66, 0.7], gegen: e.gegen || [0.86, 0.2, -0.42], ferne: -46, schattenlaenge: 22 }, ort = merkort(c, c.id + (k ? "-k" : "") + (GROB ? "-g" : ""))
    // Crop: sample coarsely, then fit so that the figure fills the sheet
    let lage = ort && existsSync(ort + ".json") ? JSON.parse(readFileSync(ort + ".json", "utf8")) : null
    if (!lage) {
        const g = aufnehmen(teile, Object.assign({ w: 720, h: 720, s: 9, x: 360, y: 360, zelle: 9, glaetten: 0, rand: 2 }, gemeinsam)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
        for (let i = 0; i < g.id.length; i++) if (g.id[i] >= 0) { const [x, y] = g.xy(i); x0 = min(x0, x - 5); x1 = max(x1, x + 5); y0 = min(y0, y - 5); y1 = max(y1, y + 5) }
        const [l, o, r, u] = (e.rand || [26, 26, 26, 30]).map(v => v * W / GROSS * (k ? 1.25 : 1)), breit = (x1 - x0) / 9, hoch = (y1 - y0) / 9, s = min((W - l - r) / breit, (W - o - u) / hoch, e.smax ? e.smax * W / GROSS : 99)
        const frei = (W - l - r - breit * s) / 2 * (1 + (e.schieb || 0))
        lage = { s, x: l + frei - (x0 - 360) / 9 * s, y: W - u - (y1 - 360) / 9 * s }
        if (e.schweb) lage.y -= max(0, W - o - u - hoch * s) * e.schweb
        if (ort) writeFileSync(ort + ".json", JSON.stringify(lage))
    }
    const b = aufnehmen(teile, Object.assign({ w: W, h: W, zelle: GROB ? 4 : 2, speicher: ort ? ort + ".bin" : "" }, lage, gemeinsam))
    return { b, e, R, W, ort }
}

// ================================================================ Drawing

const punkte = p => "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")
let klippnr = 0
// Irregular frame just inside the image edge: a long shadow fades out in it instead of breaking off straight
function auslauf(W, nr) { const z = zufall(nr * 17 + 3), n = 60, seite = f => { const a = z() * 6, b = z() * 6; return Array.from({ length: n }, (_, i) => f(i / n * W, W * (0.024 + 0.01 * sin(i * 0.55 + a) + 0.006 * sin(i * 1.3 + b)))) }; return punkte([...seite((t, a) => [t, a]), ...seite((t, a) => [W - a, t]), ...seite((t, a) => [W - t, W - a * 0.6]), ...seite((t, a) => [a, W - t])]) + "Z" }

export function zeichne(c, nr, klein = false) {
    const { b, e, R, W, ort } = aufnahme(c, nr, klein), dk = (klein ? 1.2 : 0.92) * (e.strich || 1), schichten = new Map(), davor = [], hinter = []
    const teilvon = name => b.teile.find(t => t.name === name)
    const K = {
        b, e, dk, R, W, k: klein, s: b.s, z: zufall(nr * 77 + 5), nr, dazu: (...s) => { davor.push(...s) }, hinter: (...s) => { hinter.push(...s) },
        // Point in space → [X, Y, visible]. Default: body space
        P: (p, r = R, spiel = 0.7) => { const w = r.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, spiel)] },
        raum: name => teilvon(name).raum,
        // Path of the visible area of one or more parts
        flaeche: (...namen) => b.flaeche(() => true, { klein: 4, nr: b.nummern(t => namen.includes(t.name)) }),
        // Drawing tools on a part: coordinates x, y in the space of the part, the depth comes from the shape. Stays inside the part.
        an(name, { von = 26, frei = false, hinten = false, spiel = 0.8 } = {}) {
            const t = teilvon(name), f = t.f, liste = frei ? davor : schichten.get(name) || (schichten.set(name, []), schichten.get(name))
            const P = q => { const p = q.length > 2 ? q : auf(f, q[0], q[1], von), w = t.raum.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, spiel)] }
            const zug = (pts, je = 5) => { const drei = pts[0].length > 2; return bogen(pts.map(p => drei ? p : [p[0], p[1], 0]), je).map(p => P(drei ? p : [p[0], p[1]])) }
            const S = {
                P, zug, dazu: (...s) => { liste.push(...s) },
                strich(pts, w = 3, { farbe = F.tinte, o, je = 5, an = 0.25, ab = 0.2 } = {}) { let l = [], d = ""; const p = zug(pts, je), n = p.length - 1 || 1, raus = () => { if (l.length > 1) d += band(l.map(i => p[i]), i => { const t = l[i] / n; return max(0.8, w * dk * min(1, (t < 0.5 ? an : ab) + 4 * min(t, 1 - t))) }); l = [] }; p.forEach((q, i) => q[2] ? l.push(i) : raus()); raus(); if (d) liste.push(form(d, farbe, o)) },
                naht(pts, { farbe = "#E8DCBE", w = 2.4, je = 8 } = {}) { const p = zug(pts, je); let d = ""; for (let i = 0; i + 1 < p.length; i += 2) if (p[i][2] && p[i + 1][2]) d += band([p[i], p[i + 1]], () => w * dk); if (d) liste.push(form(d, farbe, 0.9)) },
                fleck(pts, farbe, o, je = 4) { const p = zug([...pts, pts[0]], je); if (p.filter(q => q[2]).length > p.length * 0.4) liste.push(form(punkte(p) + "Z", farbe, o)) },
                vieleck(pts, farbe, { w = 0, o } = {}) { const p = pts.map(P); if (p.filter(q => q[2]).length >= p.length * 0.5) liste.push(`<path d="${punkte(p)}Z" fill="${farbe}"${w ? ` stroke="${F.tinte}" stroke-width="${(w * dk).toFixed(1)}" stroke-linejoin="round"` : ""}${o ? ` opacity="${o}"` : ""}/>`) },
                knopf(x, y, r = 0.5, farbe = "#C9B074", w = 2.6) { const p = P(Array.isArray(x) ? x : [x, y]); if (Array.isArray(x)) { w = farbe && typeof farbe === "number" ? farbe : w; farbe = typeof r === "string" ? r : "#C9B074"; r = y } if (!p[2]) return; const q = r * b.s; liste.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${q.toFixed(1)}" fill="${farbe}" stroke="${F.tinte}" stroke-width="${(w * dk).toFixed(1)}"/><circle cx="${(p[0] - q * 0.3).toFixed(1)}" cy="${(p[1] - q * 0.35).toFixed(1)}" r="${(q * 0.32).toFixed(1)}" fill="#FFF6DC"/>`) }
            }
            return S
        },
        // Free pen stroke in the image (points from K.P or [X, Y])
        feder: (p, w, { farbe = F.tinte, o, an = 0.2, ab = 0.1 } = {}) => form(band(p, (i, t) => max(0.7, w * dk * min(1, (t < 0.5 ? an : ab) + 3 * min(t, 1 - t)))), farbe, o),
        klipp: (d, inhalt) => { const id = `kl${nr}${klein ? "k" : ""}-${++klippnr}`; return `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${[inhalt].flat(9).join("")}</g>` },
        // Face with the drawing helpers from kopf.mjs (auge, mund, nase, falten …), coordinates in head units
        gesicht(zeug, zieh, staerke = 1) {
            const t = teilvon("kopf"), k = zeug.k, eigen = Object.assign({}, b, { form: () => zeug.kf, px: b.px.map(v => v / k), py: b.py.map(v => v / k), pz: b.pz.map(v => v / k), s: b.s * k, nummern: () => b.nummern(q => q.name === "kopf") })
            eigen.sieht = (w, spiel) => b.sieht(w, 0.35)
            const S = gesicht(eigen, Object.assign({ nummer: nr * 10 + (klein ? 1 : 0) }, zeug.G), { hin: p => t.raum.hin(p.map(v => v * k)) }, dk * staerke)
            S.b = eigen; S.nr = b.nummern(q => q.name === "kopf"); zieh(S)
            schichten.set("kopf", [...(schichten.get("kopf") || []), ...S.teile])
        }
    }
    K.auge = auge
    if (c.malt) c.malt(K)
    const stoffe = typeof c.stoffe === "function" ? c.stoffe(klein) : c.stoffe
    const farbe = malen(b, stoffe, { dick: dk * (klein ? 1.05 : 0.8), saat: nr + 2, gegenfarbe: c.gegenfarbe || null }), ketten = b.linien({ glatt: GROB ? 4 : 6, sprung: klein ? 1.1 : 0.8, kurz: klein ? 12 : 7 })
    const kontur = form(tuschekontur(b, ketten, k => (k.art === 3 ? 7.6 : k.art === 2 ? 5.2 : 3.9) * dk * (k.von >= 0 && b.teile[k.von].kontur || 1), { saat: nr }), F.tinte)
    const lagen = [...schichten].filter(([, l]) => l.length).map(([name, l]) => K.klipp(K.flaeche(name), l))
    if (c.davor) c.davor(K)
    if (c.hinter) c.hinter(K)
    let schatten = ""
    if (e.boden !== undefined) {
        const datei = ort && ort + ".txt", d = datei && existsSync(datei) ? readFileSync(datei, "utf8") : schattenpfad(b, R, e.boden, e.sonne || (klein ? [-0.22, 1, 0.26] : [-0.42, 1, 0.3]))
        if (datei) writeFileSync(datei, d)
        if (d) schatten = `<clipPath id="aus${nr}${klein ? "k" : ""}"><path d="${auslauf(W, nr)}"/></clipPath><g clip-path="url(#aus${nr}${klein ? "k" : ""})"><path d="${d}" fill="#2B2622" opacity="${klein ? 0.34 : 0.26}"/>` + (klein ? "" : `<path d="${d}" fill="url(#sl)" opacity="0.5"/>`) + "</g>"
    }
    const figur = gruppe([hinter, farbe, lagen, kontur, davor], "", klein ? 'filter="url(#saum)"' : "")
    const defs = klein ? `<filter id="saum" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="7" result="d"/><feGaussianBlur in="d" stdDeviation="2.4" result="w"/><feComponentTransfer in="w" result="r"><feFuncA type="linear" slope="5" intercept="-1.6"/></feComponentTransfer><feFlood flood-color="#FBF5E4"/><feComposite in2="r" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : ""
    return { svg: blatt(W, W, [schatten, figur], { massstab: klein ? 1.7 : 1.25, saat: nr, defs }), w: klein ? 168 : 640, h: klein ? 168 : 640 }
}
// Glowing eye, lamp: p in space r, dark ring, bright core, short rays
export function glut(K, p, r, { farbe = "#F6B23C", kern = "#FFF3C4", raum: R = K.R, strahlen = 7, spiel = 1.2, ring = 1 } = {}) {
    const [x, y, da] = K.P(p, R, spiel); if (!da) return ""
    const q = r * K.s, z = K.z; let d = ""
    for (let i = 0; i < strahlen; i++) { const a = i / strahlen * 2 * PI + z() * 0.5, l = q * (1.9 + z() * 0.9); d += band([[x + cos(a) * q * 1.45, y + sin(a) * q * 1.45], [x + cos(a) * l, y + sin(a) * l]], (j, t) => 2.6 * K.dk * (1.2 - t)) }
    const c = (k, f, o) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(q * k).toFixed(1)}" fill="${f}"${o ? ` opacity="${o}"` : ""}/>`
    return (d ? form(d, farbe) : "") + (ring ? c(1 + 3.4 * K.dk / q, F.tinte) : "") + c(1, farbe) + c(0.55, kern)
}
// Flame in the image: foot at (X, Y), height h and width w in pixels, neig to the right
export function flamme(K, X, Y, h, w = h * 0.55, { neig = 0.12, farben = ["#D9531E", "#F29A2E", "#FCE28A"], rand = 4.4, saat = 1 } = {}) {
    const z = zufall(saat * 13 + 1), u = Array.from({ length: 12 }, () => (z() - 0.5) * 0.12)
    const zug = (k, hoch) => kurve([[-0.42, 0.02], [-0.6, 0.26 + u[0]], [-0.3 + u[1], 0.5], [-0.42 + u[2], 0.76 + u[3], 1], [-0.1, 0.62], [0.06 + u[4], 1 + u[5], 1], [0.2, 0.62], [0.46 + u[6], 0.8 + u[7], 1], [0.42, 0.46], [0.6, 0.2 + u[8]], [0.38, 0], [0, -0.06]].map(([a, b, e]) => [X + a * w * k + neig * h * b * b * hoch, Y - b * h * hoch, e]), true)
    return `<path d="${zug(1, 1)}" fill="${farben[0]}" stroke="${F.tinte}" stroke-width="${(rand * K.dk).toFixed(1)}" stroke-linejoin="round"/><path d="${zug(0.68, 0.72)}" fill="${farben[1]}"/><path d="${zug(0.36, 0.42)}" fill="${farben[2]}"/>`
}
// Smoke, dust: puffs [X, Y, r] in pixels, from back to front. Shared outline, arc strokes inside, light from the top left, hatching bottom right
export function qualm(K, ballen, { farben = ["#7E786F", "#A9A297", "#D6CFC0"], saat = 1, rand = 4.2 } = {}) {
    const z = zufall(saat * 29 + 11), w = rand * K.dk, form2 = ballen.map(([x, y, r]) => { const u = Array.from({ length: 11 }, () => 0.93 + z() * 0.13); return (k, dx = 0, dy = 0) => kurve(u.map((v, i) => { const a = i / 11 * 2 * PI; return [x + dx * r + cos(a) * r * v * k, y + dy * r + sin(a) * r * v * k * 0.94] }), true) })
    let aus = form2.map(f => `<path d="${f(1)}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${(w * 2).toFixed(1)}" stroke-linejoin="round"/>`).join("")
    ballen.forEach(([x, y, r], i) => {
        const f = form2[i], bg = (a, b, q, n = 9) => Array.from({ length: n }, (_, j) => { const t = a + (b - a) * j / (n - 1); return [x + cos(t) * r * q, y + sin(t) * r * q * 0.94] })
        aus += form(f(1), farben[0]) + form(f(0.86, -0.1, -0.1), farben[1]) + form(f(0.5, -0.24, -0.28), farben[2])
        const a0 = -0.5 + z() * 0.3; if (i < ballen.length) aus += K.feder(bg(a0, a0 + 2.5 + z() * 0.6, 0.98), rand * 0.8)
        if (r > 9 * K.dk) { aus += K.feder(bg(0.5 + z() * 0.3, 1.9, 0.6, 6), rand * 0.55); for (let h = 0; h < 3; h++) { const t = 0.25 + h * 0.36, c = cos(t), s = sin(t); aus += K.feder([[x + c * r * 0.7, y + s * r * 0.66], [x + c * r * 0.93, y + s * r * 0.88]], rand * 0.5) } }
    })
    return aus
}
// Kicked-up dust: a single flat cloud, cut off at the bottom by the ground (image row unten). Three tones and a few arcs inside, where puffs overlap
export function staub(K, ballen, unten, { farben = ["#B7A584", "#DACBAA", "#F2E8CF"], saat = 1, rand = 4 } = {}) {
    const z = zufall(saat * 31 + 7), w = rand * K.dk, W = K.W, f = ballen.map(([x, y, r]) => { const u = Array.from({ length: 9 }, () => 0.88 + z() * 0.24); return (k, dx = 0, dy = 0) => kurve(u.map((v, i) => { const a = i / 9 * 2 * PI + 0.2; return [x + dx * r + cos(a) * r * v * k * 1.1, y + dy * r + sin(a) * r * v * k * 0.9] }), true) })
    const boden = "M0 0H" + W + "V" + unten.toFixed(1) + Array.from({ length: 24 }, (_, i) => "L" + (W - (i + 1) * W / 24).toFixed(1) + " " + (unten + (z() - 0.5) * 7).toFixed(1)).join("") + "Z", alle = (farbe, k, dx, dy, wo = () => true) => form(f.filter((_, i) => wo(ballen[i])).map(g => g(k, dx, dy)).join(""), farbe)
    let aus = f.map(g => `<path d="${g(1)}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${(w * 2).toFixed(1)}" stroke-linejoin="round"/>`).join("") + alle(farben[0], 1) + alle(farben[1], 0.86, -0.05, -0.09) + alle(farben[2], 0.5, -0.2, -0.24, b => b[2] > 1.7 * K.s)
    ballen.forEach(([x, y, r], i) => {
        const p = t => [x + cos(t) * r * 1.06, y + sin(t) * r * 0.87], drin = ([a, b]) => ballen.some(([u, v, s], j) => j !== i && hypot(a - u, b - v) < s * 0.9), l = []
        for (let t = -3.0; t < 0.5; t += 0.16) { const e = p(t); if (drin(e)) l.push(e); else if (l.length) break }
        if (l.length > 4 && r > 1.2 * K.s) aus += K.feder(l, rand * 0.6)
        const c = z() * 0.6; aus += K.feder(Array.from({ length: 7 }, (_, j) => { const t = 0.2 + c + j * 0.2; return [x + cos(t) * r * 0.66, y + sin(t) * r * 0.56] }), rand * 0.55, { farbe: "#7F6F55" })
    })
    return K.klipp(boden, aus)
}
// faust is a right hand (thumb in the direction of the axis, knuckles on axis × wrist). Here the same one as a left hand
export const linkefaust = (p, achse, arm, o) => { const m = v => [-v[0], v[1], v[2]], f = faust(m(p), m(achse), m(arm), o); return (x, y, z) => f(-x, y, z) }
// Wide habit sleeve: cut straight at the end and hollow, so that wrist and hand stay free. The caller adds folds with beule
export function kuttenarm(S, i, { r = [2.7, 2.6, 3.5], bis = 0.72, wand = 0.55 } = {}) {
    const e = S.ellbogen[i], h = S.hand[i], u = eins(minus(h, e)), p = mitte(e, h, bis)
    return ohne(0.25, schnitt(0.3, armform(S, i, { r, bis: 1 }), halb(p, u)), stab(mitte(e, h, bis - 0.3), plus(p, u, 3), (r[2] - wand) * 0.55 * S.g, (r[2] - wand) * 1.04 * S.g))
}
// Toe strokes on a bare foot (fuss in gegner-asche.mjs): ankle p, vor and heben as there
export function zehen(K, name, p, vor = 0, heben = 0, g = 1) { const R = raum({ gier: vor, nick: heben, nach: p }), l = K.an(name, { spiel: 1.4 }); for (const [x, t] of [[-0.86, 5.5], [-0.05, 5.3], [0.66, 5.0]]) l.strich([[x * 1.02, -1.2, t], [x, -0.75, t - 0.9], [x * 0.94, -0.5, t - 1.8]].map(q => R.hin(q.map(v => v * g))), 3.4, { je: 3 }) }
// Irregular blot: points around (x, y)
export const klecks = (z, x, y, r, { flach = 0.8, n = 11, wild = 0.45 } = {}) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, q = r * (1 - wild / 2 + z() * wild); return [x + cos(a) * q, y + sin(a) * q * flach] })
// Foliage: clumps of small leaves on a part, light in the light, dark in the shadow
export function laub(K, name, zahl, { farben = ["#5F7236", "#7F9145", "#A9B45E", "#3E4D29"], gross = 1.1, saat = 3, rand = 0.35, wo = null, spitz = 0.42 } = {}) {
    const { b } = K, nr = b.nummern(t => [].concat(name).includes(t.name)), z = zufall(saat * 11 + 5), innen = [], aussen = [], aus = []
    for (let i = 0; i < b.id.length; i++) if (nr.has(b.id[i])) { innen.push(i); if (b.id[i - 2] !== b.id[i] || b.id[i + 2] !== b.id[i] || b.id[i - 2 * b.gw] !== b.id[i] || b.id[i + 2 * b.gw] !== b.id[i]) aussen.push(i) }
    for (let k = 0, v = 0; k < zahl && v < zahl * 10; v++) {
        const l = z() < rand ? aussen : innen; if (!l.length) break
        const i = l[floor(z() * l.length)]; if (wo && z() > wo(b.px[i], b.py[i], b.pz[i])) continue
        k++
        const [x, y] = b.xy(i), t = b.ton[i] + (z() - 0.5) * 0.3, f = t > 0.62 ? farben[2] : t > 0.4 ? farben[1] : t > 0.22 ? farben[0] : farben[3], a0 = z() * 2 * PI, m = 2 + floor(z() * 3); let d = ""
        for (let h = 0; h < m; h++) { const a = a0 + h * 1.1 + z() * 0.4, g = gross * b.s * (0.7 + z() * 0.6), ca = cos(a), sa = sin(a), q = g * spitz; d += `M${x.toFixed(1)} ${y.toFixed(1)}Q${(x + ca * g * 0.4 - sa * q).toFixed(1)} ${(y + sa * g * 0.4 + ca * q).toFixed(1)} ${(x + ca * g).toFixed(1)} ${(y + sa * g).toFixed(1)}Q${(x + ca * g * 0.45 + sa * q).toFixed(1)} ${(y + sa * g * 0.45 - ca * q).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}Z` }
        aus.push(`<path d="${d}" fill="${f}" stroke="${F.tinte}" stroke-width="${(1.5 * K.dk).toFixed(1)}" stroke-linejoin="round"/>`)
    }
    return aus.join("")
}
// Fur in tufts: two to five hairs from one root, dark in the shadow, light in the light. richtung(x, y, z) → [dx, dy] in the image (y up)
//   wo(x, y, z) → 0 to 1: density. rand: share of the tufts that sit on the outline and stick out beyond it
export function zotteln(K, name, zahl, richtung, { hell = "#E3D2AC", dunkel = F.tinte, lang = 1.6, w = 2.6, saat = 5, wo = null, rand = 0.45, dicht = 4, bogen: bg = 0.3 } = {}) {
    const { b } = K, nr = b.nummern(t => [].concat(name).includes(t.name)), z = zufall(saat * 7 + 3), innen = [], aussen = []
    for (let i = 0; i < b.id.length; i++) if (nr.has(b.id[i])) { innen.push(i); if (b.id[i - 2] < 0 || b.id[i + 2] < 0 || b.id[i - 2 * b.gw] < 0 || b.id[i + 2 * b.gw] < 0) aussen.push(i) }
    let dh = "", dd = ""
    for (let k = 0, v = 0; k < zahl && v < zahl * 12; v++) {
        const amRand = z() < rand, l = amRand ? aussen : innen; if (!l.length) continue
        const i = l[floor(z() * l.length)]; if (wo && z() > wo(b.px[i], b.py[i], b.pz[i])) continue
        k++
        const [x, y] = b.xy(i), r = richtung(b.px[i], b.py[i], b.pz[i]), q = hypot(...r) || 1, a0 = atan2(-r[1] / q, r[0] / q) + (z() - 0.5) * 0.35, L = lang * b.s * (0.65 + z() * 0.7), m = 2 + floor(z() * dicht), licht = b.ton[i] > 0.55
        for (let h = 0; h < m; h++) {
            const u = h - (m - 1) / 2, a = a0 + u * 0.2 + (z() - 0.5) * 0.12, g = L * (1 - abs(u) * 0.16), qx = x - u * 1.8 * K.dk * sin(a0), qy = y + u * 1.8 * K.dk * cos(a0), s = bg * g * (z() - 0.35), ca = cos(a), sa = sin(a)
            const d = band([[qx, qy], [qx + ca * g * 0.35 - sa * s * 0.4, qy + sa * g * 0.35 + ca * s * 0.4], [qx + ca * g * 0.7 - sa * s * 0.3, qy + sa * g * 0.7 + ca * s * 0.3], [qx + ca * g, qy + sa * g]], (j, t) => w * K.dk * (1.05 - t) + 0.4)
            if (!amRand && (licht ? h % 2 === 0 : h === 1)) dh += d; else dd += d
        }
    }
    return form(dd, dunkel) + form(dh, hell)
}
export { linie }
