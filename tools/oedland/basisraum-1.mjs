// Rooms of Post 9, first part: weapons workshop, generator, forge. n = upgrade level 0 (empty) to 5
// Every level shows what its sentence in rules/data/basis.mjs says. Fine strokes (below 1) are meant for the large output; small, they vanish in the grain.
import * as B0 from "./basisbau.mjs"
const { F, L, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, klecks, linienzug, reihe, klemme, mix, beschnitten, schale, kegel, fleck, haengelampe, roehre, re, flasche, glas, dose, buecher, buchstapel, eimer, kanister, sack, zettel, uhr, manometer, handrad, katze, werkzeug, schraubstock, amboss, klotz, kiste3, fass3, regal, ware, leitung, strippe, geraet, armaturen, dampf, becher, laterne, bogen } = B0
export const STUFEN = 5

// ---- Fine details

// Slotted screw heads. pts [[x, y], …]
const bolzen = (B, pts, r = 1.6, farbe = F.stahlhell) => form(pts.map(p => kreisPfad(...B.P(p[0], p[1]), (r + 0.7) * B.s)).join(""), F.tinte) + form(pts.map(p => kreisPfad(...B.P(p[0] - r * 0.12, p[1] + r * 0.12), r * B.s * 0.86)).join(""), farbe) + B.striche(pts.map((p, i) => { const g = i * 1.1 + 0.4, c = Math.cos(g) * r * 0.6, d = Math.sin(g) * r * 0.6; return [[p[0] - c, p[1] - d], [p[0] + c, p[1] + d]] }), 0.5)
const kranz = (x, y, r, n, ry = r) => reihe(n, i => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * ry])
// Scratches and notches on metal or wood
const kratzer = (B, x, y, b, h, n, saat = 1, { farbe = F.tinte, o = 0.5, w = 0.6, l = 6 } = {}) => { const r = zufall(saat * 97 + 3); return B.striche(reihe(n, () => { const u = x + r() * b, v = y + r() * h, k = r.von(0.3, 1) * l; return [[u, v], [u + k * 0.5 + r.um(1), v - k]] }), w, farbe, o) }
// Crumbs on the floor
const kruemel = (R, x, q, b, t, n, farbe, saat = 1, [s0, s1] = [0.012, 0.03]) => { const r = zufall(saat * 31 + 5), p = reihe(n, () => { const a = R.P(x + r.um(b / 2), 0, q + r.um(t / 2)), g = r.von(s0, s1) * R.mass(q); return klecks(r, a[0], a[1] - g * 0.4, g * 1.3, g * 0.8, 0.25, 6, 1) }); return voll(p, farbe) + linie(p.map(k => eckig(k)).join(""), 0.7) }
// Turnings: small curls
const spaene = (R, x, q, b, t, n, saat = 1, farbe = "#D5DEDC") => { const r = zufall(saat * 17 + 9); let d = ""; for (let i = 0; i < n; i++) { const a = R.P(x + r.um(b / 2), 0, q + r.um(t / 2)), g = r.von(1.6, 3); d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}` + reihe(3, () => `q${(g * 0.4).toFixed(1)} ${(-g * 1.5).toFixed(1)} ${(g * 0.9).toFixed(1)} ${(-g * 0.5).toFixed(1)}t${(-g * 0.1).toFixed(1)} ${(g * 0.6).toFixed(1)}`).join("") } return linie(d, 2) + linie(d, 0.9, farbe) }
// Darken the room before the light falls on it
const dunkel = (R, o, farbe = "#2A2A2C") => voll(R.rahmen, farbe, o)
// Cable on the wall with clamps
const kabelweg = (R, pts, farbe = "#4A4640", w = 2, q = 0.03) => { const p = pts.map(v => [v[0], v[1], q]), k = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.4)), wa = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); for (let j = 0; j < n; j++) { const u = mix(a[0], b[0], (j + 0.5) / n), v = mix(a[1], b[1], (j + 0.5) / n); k.push(linienzug([R.P(u - (wa ? 0 : 0.035), v - (wa ? 0.035 : 0), q), R.P(u + (wa ? 0 : 0.035), v + (wa ? 0.035 : 0), q)])) } } return R.linie(p, w + 1.5) + R.linie(p, w * 0.8, farbe) + linie(k.join(""), 1.7) }
const schalter = (B, x, y, an = true) => re(B, x, y, 9, 13, "#D8D2BC", { w: 1.3 }) + re(B, x + 3, y + 3.4, 3, 6, "#8E8A7A", { w: 0.9, tiefe: 0 }) + B.strich([[x + 4.5, y + 6.4], [x + 4.5, y + (an ? 10 : 3)]], 1.8)
const feldp = (E, a0, b0, a1, b1) => [E(a0, b0), E(a1, b0), E(a1, b1), E(a0, b1)]
const feld = (E, a0, b0, a1, b1, farbe, w = 1.2, o) => { const p = feldp(E, a0, b0, a1, b1); return voll(p, farbe, o) + (w ? linie(eckig(p), w) : "") }
// Yellow-black warning ring on the floor
const warnring = (R, x, q, r, { innen = 0.84, n = 28 } = {}) => { const P = (g, k) => R.P(x + Math.cos(g) * r * k, 0, q + Math.sin(g) * r * k), gelb = [], schwarz = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; (i % 2 ? gelb : schwarz).push([P(a, 1), P(b, 1), P(b + 0.12, innen), P(a + 0.12, innen)]) } return voll(gelb, F.ocker) + voll(schwarz, "#3E3A34") + linie([1, innen].map(k => eckig(reihe(40, i => P(i / 40 * 6.2832, k)))).join(""), 1.1) }
// Back wall and floor as polygons so that a glow does not run over ceiling and side walls
export const RAHMEN_DICHT = true                      // see basis.mjs: nothing of the empty room seeps into the upgrade images
const wandfeld = (R, ab = 0) => [R.P(-R.B, ab, 0), R.P(R.B, ab, 0), R.P(R.B, R.H, 0), R.P(-R.B, R.H, 0)]
const bodenfeld = R => [R.P(-R.B, 0, 0), R.P(R.B, 0, 0), R.P(R.B, 0, R.tief), R.P(-R.B, 0, R.tief)]

// ---- Weapons workshop

// Rifle horizontal, muzzle to the right, x = butt end, y = barrel height (cm)
export const gewehr = (B, x, y, l = 90, holz = F.holz, art = 0) => B.glied([[x + l * 0.42, y], [x + l, y + 1]], [3, 2.6], F.stahldunkel, { w: 1.4 }) + B.teil([[x, y - 9, 1], [x, y + 1, 1], [x + l * 0.24, y + 2], [x + l * 0.34, y + 3, 1], [x + l * 0.7, y + 2, 1], [x + l * 0.7, y - 2, 1], [x + l * 0.4, y - 4], [x + l * 0.3, y - 4.4], [x + l * 0.2, y - 6]], holz, { w: 1.5 }) + re(B, x + l * 0.32, y - 1.4, l * 0.2, 5.4, F.stahl, { w: 1.4 }) + B.strich([[x + l * 0.36, y - 4], [x + l * 0.38, y - 8], [x + l * 0.43, y - 8], [x + l * 0.44, y - 4]], 1.4) + (art ? B.glied([[x + l * 0.34, y + 8], [x + l * 0.54, y + 8]], [4.4, 4.4], F.stahldunkel, { w: 1.4 }) + B.striche([[[x + l * 0.38, y + 6], [x + l * 0.38, y + 3]], [[x + l * 0.5, y + 6], [x + l * 0.5, y + 3]]], 1.6) : B.eck([[x + l * 0.46, y - 3], [x + l * 0.52, y - 3], [x + l * 0.54, y - 11], [x + l * 0.48, y - 11]], F.stahldunkel, { w: 1.3 }))
    + B.striche([[[x + l * 0.35, y + 2.6], [x + l * 0.35, y - 0.8]], [[x + l * 0.41, y + 1.4], [x + l * 0.48, y + 1.4]], [[x + 1.6, y - 8], [x + 1.6, y]], [[x + l * 0.54, y - 0.6], [x + l * 0.67, y - 0.4]]], 0.6)
// Scope and barrel: blanks lying side by side on the bench
const zielrohr = (B, x, y, l = 24, farbe = F.stahldunkel) => B.teil([[x, y - 3.4, 1], [x, y + 3.4, 1], [x + l * 0.2, y + 3.2], [x + l * 0.3, y + 1.9], [x + l * 0.64, y + 1.9], [x + l * 0.74, y + 4], [x + l, y + 4.4, 1], [x + l, y - 4.4, 1], [x + l * 0.74, y - 4], [x + l * 0.64, y - 1.9], [x + l * 0.3, y - 1.9], [x + l * 0.2, y - 3.2]], farbe, { w: 1.5, glanz: 0.9, tiefe: 1.4 }) + re(B, x + l * 0.42, y + 1.2, l * 0.13, 3.2, heller(farbe, 0.2), { w: 1.1 }) + B.kreis(x + l, y, 1.1, "#8FD6CC", { ry: 4.1, w: 1.1, tiefe: 0, korn: false }) + B.striche([[[x + l * 0.24, y + 2], [x + l * 0.24, y - 2]], [[x + l * 0.7, y + 2.4], [x + l * 0.7, y - 2.4]]], 0.6)

// Tool wall on the back wall: lower left corner (x, y), width b, height h in metres
function werkzeugwand(R, x, y, b, h, namen, { leer = [], farbe = "#C8A468" } = {}) {
    const B = R.C(x, y, 0.03), o = [re(B, 0, 0, b * 100, h * 100, farbe, { tiefe: 3 })]
    let loch = ""; for (let i = 1; i * 9 < b * 100 - 2; i++) for (let j = 1; j * 9 < h * 100 - 2; j++) loch += kreisPfad(...B.P(i * 9, j * 9), 0.7)
    o.push(form(loch, F.tinte, 0.5), bolzen(B, [[3, 3], [b * 100 - 3, 3], [3, h * 100 - 3], [b * 100 - 3, h * 100 - 3]], 1.5))
    const g = 1.75, D = R.C(x, y, 0.03, { gross: g, w: 1.4 })
    namen.forEach((n, i) => { const B = D, u = (i + 0.5) / namen.length * b * 100 / g, v = (h * 100 - 18) / g - (i % 2) * 2; if (leer.includes(i)) o.push(B.striche([[[u - 5, v], [u + 5, v], [u + 5, v - 5], [u + 2, v - 5], [u + 2, v - 26], [u - 2, v - 26], [u - 2, v - 5], [u - 5, v - 5], [u - 5, v]]], 1, "#8A6A3C")); else o.push(B.punkt(u, v + 5, 1), werkzeug(B, n, u, v)) })
    return o.join("")
}
// Jointed desk lamp, foot at (x, y) cm
export const gelenklampe = (B, x, y, { an = true, k = 1, farbe = "#A2482C" } = {}) => (an ? B.eck([[x + k * 13, y + 25], [x + k * 21, y + 29], [x + k * 44, y], [x + k * 8, y]], "#FFF0B4", { kontur: false, tiefe: 0, strich: 0, korn: false, o: 0.55, glanz: 0 }) : "") + B.teil([[x - 7, y, 1], [x - 6, y + 2.6], [x + 6, y + 2.6], [x + 7, y, 1]], farbe, { w: 1.4 }) + B.strich([[x, y + 2], [x - k * 8, y + 19, 1], [x + k * 11, y + 32]], 2.2) + B.teil([[x + k * 8, y + 34], [x + k * 14, y + 36], [x + k * 25, y + 29, 1], [x + k * 11, y + 23, 1]], farbe, { w: 1.6, glanz: 0.6 }) + B.punkt(x - k * 8, y + 19, 1.7) + B.punkt(x - k * 8, y + 19, 0.8, F.stahlhell)

// Large vice, from the side: base plate with screws, fixed jaw left, movable one right, spindle with handle. halt: what is clamped
function grossSchraubstock(B, x, y, farbe = "#4F7F92", halt = "") {
    const P = (l, f, m) => B.eck(l.map(p => [x + p[0], y + p[1]]), f, m)
    return P([[-19, 0], [15, 0], [15, 4], [-19, 4]], dunkler(farbe, 0.25)) + bolzen(B, [[x - 15, y + 5], [x + 11, y + 5]], 2) + P([[-11, 4], [8, 4], [5, 10], [-8, 10]], farbe) + P([[-18, 10], [20, 10], [20, 15], [-18, 15]], dunkler(farbe, 0.12))
        + halt + P([[-19, 14], [-2, 14], [-2, 27], [-7, 27], [-11, 22], [-19, 21]], farbe, { glanz: 0.7, tiefe: 2 }) + P([[7, 14], [20, 14], [19, 22], [13, 24], [11, 27], [7, 27]], heller(farbe, 0.08), { glanz: 0.7, tiefe: 2 }) + P([[-4, 21], [0, 21], [0, 28], [-4, 28]], F.stahlhell, { w: 1.2 }) + P([[5, 21], [9, 21], [9, 28], [5, 28]], F.stahlhell, { w: 1.2 })
        + B.glied([[x + 20, y + 18], [x + 29, y + 18]], [4, 4], F.stahlhell, { w: 1.5 }) + B.strich([[x + 29, y + 27], [x + 29, y + 7]], 3.2) + B.strich([[x + 29, y + 27], [x + 29, y + 7]], 1.2, F.stahlhell) + B.punkt(x + 29, y + 27, 2.4) + B.punkt(x + 29, y + 7, 2.4)
        + B.striche([[[x + 21, y + 20], [x + 22, y + 16]], [[x + 23.6, y + 20], [x + 24.6, y + 16]], [[x - 4, y + 23], [x, y + 23]], [[x - 4, y + 25], [x, y + 25]], [[x + 5, y + 23], [x + 9, y + 23]], [[x + 5, y + 25], [x + 9, y + 25]], [[x - 16, y + 17], [x - 6, y + 17]]], 0.6) + kratzer(B, x - 17, y + 14, 13, 6, 5, 4)
}

// Level 1: one door stands on its long edge, the other lies across the top
function bankTueren(R, x, q) {
    const o = [], y = 0.82, blau = "#7FA3A6", rot = "#B5683E"
    o.push(fass3(R, { x: x - 1.02, q: q + 0.1, r: 0.3, h: y, farbe: "#8A8A7A", rost: 0.5 }), kiste3(R, { x: x + 1.06, q: q + 0.14, b: 0.62, h: 0.42, t: 0.56, saat: 2 }), kiste3(R, { x: x + 1.04, q: q + 0.16, y: 0.42, b: 0.56, h: 0.4, t: 0.52, saat: 3, farbe: "#9C7647" }))
    // front door, lying on its side: glass panel, two panels, lock with latch handle, hinges at the bottom
    o.push(R.kiste({ x: x - 0.06, q: q + 0.72, b: 1.86, h: y, t: 0.06, farbe: blau, auf: (E, i, [l, h]) => {
        if (i) return ""; const s = [feld(E, 0.1, 0.09, 0.9, h - 0.09, dunkler(blau, 0.28)), feld(E, 0.15, 0.14, 0.85, h - 0.14, "#C6D8CC", 1.1), voll([E(0.24, 0.14), E(0.36, 0.14), E(0.66, h - 0.14), E(0.54, h - 0.14)], "#F1F5E8", 0.8), linie(linienzug([E(0.4, 0.14), E(0.5, 0.36), E(0.62, 0.42), E(0.7, 0.66)]) + linienzug([E(0.5, 0.36), E(0.32, 0.5), E(0.15, 0.52)]) + linienzug([E(0.62, 0.42), E(0.85, 0.36)]), 0.8)]
        for (const [b0, b1] of [[0.09, h / 2 - 0.035], [h / 2 + 0.035, h - 0.09]]) { s.push(feld(E, 1.2, b0, l - 0.09, b1, dunkler(blau, 0.12), 1.3), linie(eckig(feldp(E, 1.25, b0 + 0.05, l - 0.14, b1 - 0.05)), 0.8), linie([[1.2, b0, 1.25, b0 + 0.05], [l - 0.09, b0, l - 0.14, b0 + 0.05], [1.2, b1, 1.25, b1 - 0.05], [l - 0.09, b1, l - 0.14, b1 - 0.05]].map(k => linienzug([E(k[0], k[1]), E(k[2], k[3])])).join(""), 0.7)) }
        s.push(feld(E, 0.94, h - 0.17, 1.16, h - 0.1, "#D9B45C", 1.2), linie(linienzug([E(1.0, h - 0.135), E(1.0, h - 0.3)]), 4.6), linie(linienzug([E(1.0, h - 0.135), E(1.0, h - 0.3)]), 2.2, "#E4C67A"), form(kreisPfad(...E(1.1, h - 0.135), 1.5), F.tinte))
        s.push(...[0.34, 1.5].map(a => feld(E, a, 0, a + 0.12, 0.05, F.stahl, 1)))
        const r = zufall(8); for (let k = 0; k < 7; k++) { const p = E(r() * l, r() < 0.5 ? r() * 0.07 : h - r() * 0.07); s.push(voll(klecks(r, p[0], p[1], r.von(2, 5), r.von(1, 2.6), 0.3, 7, 1), "#C9A070")) }
        return s.join("")
    } }))
    // upper door
    o.push(R.kiste({ x, q, y, b: 2.62, h: 0.07, t: 0.86, w: 1.4, farbe: rot, deckel: heller(rot, 0.14), auf: (E, i, [l, h]) => i === 4 ? linie([[0.12, 0.13, 1.1, 0.4], [0.12, 0.5, 1.1, 0.74], [1.36, 0.13, l - 0.14, 0.4], [1.36, 0.5, l - 0.14, 0.74]].map(k => eckig(feldp(E, ...k))).join(""), 0.9, F.tinte, 0.75) : i ? "" : feld(E, 0.3, 0.005, 0.44, h - 0.005, F.stahlhell, 1) + feld(E, l - 0.5, 0.005, l - 0.36, h - 0.005, F.stahlhell, 1) + form([0.33, 0.37, 0.41, l - 0.47, l - 0.43, l - 0.39].map(a => kreisPfad(...E(a, h / 2), 0.7)).join(""), F.tinte) }))
    // its latch handle still points upwards
    const D = R.C(x + 1.12, y + 0.07, q + 0.72); o.push(re(D, -8, -1, 17, 2.4, "#D9B45C", { w: 1.1, tiefe: 0 }), D.strich([[0, 1], [0, 8], [-13, 9]], 4.4), D.strich([[0, 1], [0, 8], [-13, 9]], 2, "#E4C67A"))
    return o.join("")
}
// Level 2: workbench of planks with a shelf underneath
function bankHolz(R, x, q, b) {
    const f = "#A9763F", o = [], t = 0.8
    for (const k of [-1, 1]) o.push(R.kiste({ x: x + k * (b / 2 - 0.16), q: q + 0.06, b: 0.13, h: 0.8, t: 0.12, farbe: dunkler(f, 0.2) }))
    o.push(R.kiste({ x, q: q + 0.06, y: 0.2, b: b - 0.24, h: 0.05, t: t - 0.14, farbe: "#8E6A46" }), ware(R, zufall(21), x - 0.3, 0.25, q + 0.42, b * 0.6, 0.36, { arten: ["kiste", "karton", "dosen"], g: 1.3 }), kiste3(R, { x: x + 0.82, q: q + 0.2, y: 0.25, b: 0.5, h: 0.3, t: 0.4, art: "muni" }))
    for (const k of [-1, 1]) o.push(R.kiste({ x: x + k * (b / 2 - 0.16), q: q + t - 0.18, b: 0.14, h: 0.8, t: 0.13, farbe: f, auf: (E, i, [l, h]) => i ? "" : form([0.1, 0.24, h - 0.06, h - 0.16].map(v => kreisPfad(...E(l / 2, v), 1.5)).join(""), F.stahlhell) + linie([0.1, 0.24, h - 0.06, h - 0.16].map(v => kreisPfad(...E(l / 2, v), 1.5)).join(""), 0.8) + linie([0.3, 0.7].map(u => linienzug([E(l * u, 0.3), E(l * u + 0.01, h - 0.24)])).join(""), 0.6, F.tinte, 0.7) }))
    o.push(R.kiste({ x, q: q + t - 0.12, y: 0.64, b: b - 0.44, h: 0.16, t: 0.06, farbe: "#B58650", auf: (E, i, [l, h]) => { if (i) return ""; const g = feld(E, 0.5, 0.02, 1.2, h - 0.02, "#C99A60", 1.2), m = E(0.85, h * 0.45); return g + linie(`M${m[0] - 7} ${m[1]}h14`, 2.6) + linie([0.35, 0.7].map(v => linienzug([E(1.3, h * v), E(l - 0.05, h * v + 0.01)]) + linienzug([E(0.05, h * v), E(0.44, h * v)])).join(""), 0.6, F.tinte, 0.6) } }))
    o.push(R.kiste({ x, q, y: 0.8, b, h: 0.1, t, w: 1.5, farbe: "#BE8B50", deckel: "#D6AA6C", auf: (E, i, [l, h]) => i === 4 ? linie([0.28, 0.54].map(v => linienzug([E(0, v), E(l, v)])).join(""), 1) + linie(reihe(9, k => linienzug([E(l * (0.05 + k * 0.1), 0.1 + (k * 37 % 5) * 0.13), E(l * (0.13 + k * 0.1), 0.1 + (k * 37 % 5) * 0.13)])).join(""), 0.6, F.tinte, 0.6) : i ? "" : linie(linienzug([E(0, h * 0.5), E(l, h * 0.46)]), 0.6, F.tinte, 0.5) + form(reihe(7, k => kreisPfad(...E(0.16 + k * (l - 0.3) / 6, h * 0.5), 1.2)).join(""), F.tinte) }))
    return o.join("")
}
// From level 3: closed bench with drawers and doors
function bankKasten(R, { x, q, b, h = 0.84, t = 0.66, farbe, front, platte, blech = false }) {
    const sp = [[0.05, [0.36, 0.3]], [0.05, [0.7]], [0.05, [0.2, 0.2, 0.22]], [0.05, [0.7]]], n = Math.max(2, Math.round(b / 0.72)), w = b / n
    return R.kiste({ x, q: q + 0.05, b, h, t, farbe, auf: (E, i, [l, hh]) => {
        if (i) return ""; let s = voll(feldp(E, 0, 0, l, 0.05), F.tinte, 0.45); const f = R.M.ton(front, 0.5)
        for (let c = 0; c < n; c++) { let v = 0.08; for (const k of sp[c % 4][1]) { const a = c * w + 0.05, e = (c + 1) * w - 0.04, m = E((a + e) / 2, v + k * 0.6); s += feld(E, a, v, e, v + k, f, 1.4) + linie(linienzug([E(a + 0.02, v + k - 0.02), E(e - 0.02, v + k - 0.02)]), 0.9, heller(front, 0.6), 0.8) + (k > 0.5 ? form(kreisPfad(...E(e - 0.07, v + k * 0.55), 2.2), F.tinte) + form(kreisPfad(...E(e - 0.075, v + k * 0.56), 1.2), F.stahlhell) + linie(eckig(feldp(E, a + 0.06, v + 0.06, e - 0.06, v + k - 0.06)), 0.7, F.tinte, 0.6) : linie(`M${m[0] - 7} ${m[1]}h14`, 3.2) + linie(`M${m[0] - 6} ${m[1] - 0.6}h12`, 1.1, F.stahlhell)); v += k + 0.03 } }
        return s
    } }) + R.kiste({ x, q, y: h, b: b + 0.1, h: 0.07, t: t + 0.16, w: 1.4, farbe: platte, deckel: heller(platte, 0.22), rost: blech ? 0.1 : 0, auf: (E, i, [l]) => i === 4 && !blech ? linie(linienzug([E(0, 0.4), E(l, 0.4)]), 0.8, F.tinte, 0.7) : i ? "" : form(reihe(6, k => kreisPfad(...E(0.1 + k * (l - 0.2) / 5, 0.035), 0.9)).join(""), F.tinte) })
}

// Hand drill stand on a block: column, table, head with crank and flywheel
function bohrstaender(R, x, q, farbe = "#A5452E") {
    const B = R.C(x, 0, q), f = farbe
    return fleck(R, x, q, 0.5, 0.6) + klotz(B, 0, 0, 58, 44) + B.eck([[-26, 46], [26, 46], [22, 53], [-22, 53]], dunkler(f, 0.2)) + bolzen(B, [[-19, 49.5], [19, 49.5]], 2) + re(B, -14, 53, 8, 108, F.stahlhell, { glanz: 0.8, tiefe: 2 })
        + B.eck([[-17, 78], [24, 78], [24, 84], [-17, 84]], "#8FA0A0") + re(B, 4, 84, 14, 9, "#B9C4C2", { w: 1.5 }) + B.striche([[[4, 88], [18, 88]]], 0.7)
        + B.teil([[-18, 122, 1], [-18, 152, 1], [2, 156], [20, 150], [23, 140], [20, 128, 1], [6, 122, 1]], f, { glanz: 0.7 }) + re(B, 7, 112, 9, 12, F.stahl, { w: 1.5 }) + B.eck([[8, 112], [15, 112], [13.4, 105], [9.6, 105]], F.stahldunkel, { w: 1.4 }) + B.strich([[11.5, 105], [11.5, 93]], 2.6) + B.strich([[11.5, 105], [11.5, 93]], 0.9, F.stahlhell)
        + handrad(B, -8, 143, 17, "#C9A24A") + B.strich([[-8, 143], [-24, 150]], 1) + B.glied([[8, 160], [15, 172]], [3, 3], F.stahl, { w: 1.3 }) + re(B, 9, 155, 5, 8, F.stahlhell, { w: 1.3 }) + B.glied([[22, 140], [36, 132]], [2.8, 2.8], F.stahlhell, { w: 1.3 }) + B.kreis(38, 131, 3.4, F.holz, { w: 1.3 })
        + bolzen(B, [[14, 146], [14, 132], [2, 127]], 1.7) + kratzer(B, -14, 60, 6, 60, 7, 3)
}
// Rack with bar stock
function stangen(R, x, q) {
    const B = R.C(x, 0, q); return fleck(R, x, q, 0.5, 0.5) + re(B, -28, 0, 56, 10, "#8E6A46") + [[-21, 128, F.stahl, 5], [-12, 150, "#C2873C", 6], [-3, 116, F.stahlhell, 5], [6, 142, F.rost, 6], [15, 124, F.stahl, 7], [23, 104, "#B08A3C", 5]].map(([a, h, f, d]) => B.glied([[a, 8], [a + 1.4, h]], [d, d], f, { w: 1.5 }) + B.kreis(a + 1.4, h, d / 2, heller(f, 0.4), { ry: 1.4, w: 1, tiefe: 0 })).join("") + re(B, -30, 74, 60, 6, "#A67A48", { w: 1.6 }) + bolzen(B, [[-26, 77], [26, 77]], 1.7)
}

// Lathe from the freight yard: cast feet, bed, headstock, chuck, carriage, tailstock. b: length
function drehbank(R, x, q, { b = 2.4, balken = false, farbe = "#5F9480", saat = 1 } = {}) {
    const xl = x - b / 2, xr = x + b / 2, g = dunkler(farbe, 0.16), y0 = balken ? 0.12 : 0, Y = v => v + y0, o = [fleck(R, x, q + 0.45, b * 0.6, 0.9)]
    if (balken) for (const a of [xl + 0.24, xl + 0.6, xr - 0.44, xr - 0.16]) o.push(R.kiste({ x: a, q: q - 0.06, b: 0.2, h: 0.12, t: 0.84, farbe: "#7E5C3C", auf: (E, i, [l, h]) => i ? "" : linie(kreisPfad(...E(l / 2, h / 2), 2.6) + kreisPfad(...E(l / 2, h / 2), 1.2), 0.7) }))
    const fuss = (a, w, marke) => R.kiste({ x: a, q: q + 0.05, y: y0, b: w, h: 0.58, t: 0.42, farbe: g, auf: (E, i, [l, h]) => { if (i) return ""; let s = linie(eckig(feldp(E, 0.05, 0.06, l - 0.05, h - 0.05)), 1.1) + form([[0.075, 0.085], [l - 0.075, 0.085], [0.075, h - 0.075], [l - 0.075, h - 0.075]].map(p => kreisPfad(...E(...p), 1.4)).join(""), F.stahlhell) + linie([[0.075, 0.085], [l - 0.075, 0.085], [0.075, h - 0.075], [l - 0.075, h - 0.075]].map(p => kreisPfad(...E(...p), 1.4)).join(""), 0.7)
        if (marke) { const m = E(l / 2, h * 0.6), k = v => voll([[m[0] + v * 6, m[1] - 3], [m[0] + v * 20, m[1] - 7], [m[0] + v * 17, m[1] - 2.6], [m[0] + v * 18, m[1] - 1.4], [m[0] + v * 14, m[1] + 0.6], [m[0] + v * 14, m[1] + 1.8], [m[0] + v * 6, m[1] + 2.6]], F.ocker); s += k(-1) + k(1) + linie(kreisPfad(m[0], m[1], 5.4), 3) + linie(kreisPfad(m[0], m[1], 5.4), 1.6, F.ocker) + linie(reihe(3, j => linienzug([[m[0] - Math.cos(j * 1.05) * 5, m[1] - Math.sin(j * 1.05) * 5], [m[0] + Math.cos(j * 1.05) * 5, m[1] + Math.sin(j * 1.05) * 5]])).join(""), 0.9, F.ocker) + linie(reihe(4, j => linienzug([E(0.12, 0.13 + j * 0.03), E(l - 0.12, 0.13 + j * 0.03)])).join(""), 1) }
        return s } })
    o.push(R.kiste({ x: x + 0.1, q: q + 0.1, y: Y(0.46), b: b - 1.0, h: 0.06, t: 0.42, farbe: "#8C989A", rost: 0.2 }), fuss(xl + 0.4, 0.68, true), fuss(xr - 0.3, 0.46, false))
    o.push(R.kiste({ x, q, y: Y(0.58), b, h: 0.2, t: 0.52, farbe, deckel: "#D5DEDC", auf: (E, i, [l, h]) => i === 4 ? linie([0.12, 0.2, 0.34, 0.42].map(v => linienzug([E(0.8, v), E(l, v)])).join(""), 0.9) : i ? "" : linie(linienzug([E(0.04, h - 0.035), E(l - 0.04, h - 0.035)]), 1.8, "#C7D0CF") + linie(linienzug([E(0.8, h * 0.42), E(l - 0.12, h * 0.42)]), 3.4) + linie(linienzug([E(0.8, h * 0.42), E(l - 0.12, h * 0.42)]), 1.5, F.stahlhell) + linie(reihe(26, k => linienzug([E(0.84 + k * (l - 1) / 26, h * 0.5), E(0.86 + k * (l - 1) / 26, h * 0.34)])).join(""), 0.5) }))
    // Headstock with belt guard
    o.push(R.kiste({ x: xl + 0.42, q: q + 0.03, y: Y(0.78), b: 0.76, h: 0.56, t: 0.46, farbe, deckel: heller(farbe, 0.12), auf: (E, i, [l, h]) => {
        if (i) return ""; let s = feld(E, 0.04, 0.05, 0.2, h - 0.05, g, 1.1) + linie(reihe(6, k => linienzug([E(0.07, 0.12 + k * 0.06), E(0.17, 0.12 + k * 0.06)])).join(""), 1) + feld(E, 0.25, h * 0.52, l - 0.05, h - 0.05, heller(farbe, 0.16), 1.1)
        for (const [k, u] of [0.36, 0.53].entries()) { const p = E(u, h * 0.74), w = [-0.8, 0.5][k]; s += form(kreisPfad(p[0], p[1], 5.6), F.knochen) + linie(kreisPfad(p[0], p[1], 5.6), 1.5) + linie(reihe(7, j => { const a = -2 + j * 0.67; return linienzug([[p[0] + Math.sin(a) * 3.8, p[1] - Math.cos(a) * 3.8], [p[0] + Math.sin(a) * 4.8, p[1] - Math.cos(a) * 4.8]]) }).join(""), 0.6) + linie(linienzug([p, [p[0] + Math.sin(w) * 4.4, p[1] - Math.cos(w) * 4.4]]), 1.2, F.rot) }
        for (const [k, u] of [0.3, 0.42, 0.54].entries()) { const p = E(u, h * 0.3), a = [0.5, -0.4, 0.2][k]; s += form(kreisPfad(p[0], p[1], 2.8), F.stahldunkel) + linie(linienzug([p, [p[0] + Math.sin(a) * 9, p[1] - Math.cos(a) * 9]]), 3) + linie(linienzug([p, [p[0] + Math.sin(a) * 8, p[1] - Math.cos(a) * 8]]), 1.2, F.stahlhell) + form(kreisPfad(p[0] + Math.sin(a) * 9, p[1] - Math.cos(a) * 9, 2.3), F.tinte) }
        for (const [k, u] of [[F.rot, 0.64], ["#7FB25A", 0.7]]) { const p = E(u, h * 0.16); s += form(kreisPfad(p[0], p[1], 3), k) + linie(kreisPfad(p[0], p[1], 3), 1.1) }
        return s
    } }))
    // Chuck, workpiece, tailstock
    const ay = Y(1.08), aq = q + 0.27, st = xl + 1.36
    o.push(R.rohr([xl + 0.8, ay, aq], [xl + 0.95, ay, aq], 0.2, { farbe: "#9FB0B2", ringe: [[0.5, 0.2]] }), R.rohr([xl + 0.95, ay, aq], [xl + 1.02, ay, aq], 0.12, { farbe: F.stahldunkel }))
    o.push(R.kiste({ x: xr - 0.36, q: q + 0.05, y: Y(0.78), b: 0.44, h: 0.1, t: 0.42, farbe: g }), R.kiste({ x: xr - 0.34, q: q + 0.1, y: Y(0.88), b: 0.36, h: 0.31, t: 0.32, farbe, auf: (E, i, [l, h]) => i ? "" : form(kreisPfad(...E(l * 0.25, h * 0.75), 1.6) + kreisPfad(...E(l * 0.75, h * 0.75), 1.6), F.stahlhell) + linie(kreisPfad(...E(l * 0.25, h * 0.75), 1.6) + kreisPfad(...E(l * 0.75, h * 0.75), 1.6) + linienzug([E(0.03, h * 0.3), E(l - 0.03, h * 0.3)]), 0.8) }))
    o.push(R.rohr([xl + 1.02, ay, aq], [st - 0.02, ay, aq], 0.065, { farbe: "#DCE6E4", w: 1.6 }), R.rohr([st - 0.02, ay, aq], [xr - 0.7, ay, aq], 0.045, { farbe: F.stahlhell, w: 1.6 }), R.rohr([xr - 0.52, ay, aq], [xr - 0.62, ay, aq], 0.05, { farbe: "#8FA0A0", w: 1.5 }), R.rohr([xr - 0.62, ay, aq], [xr - 0.71, ay, aq], 0.045, { r1: 0.01, farbe: F.stahlhell, w: 1.3 }))
    const H = R.C(xr - 0.12, ay, aq, { w: 1.6 }); o.push(re(H, -4, -2, 8, 4, F.stahlhell, { w: 1.2 }), handrad(H, 5, 0, 4, "#B9C4C2", 14))
    // Carriage with tool post and apron
    o.push(R.kiste({ x: st, q: q - 0.02, y: Y(0.78), b: 0.42, h: 0.07, t: 0.58, farbe: "#9FB0B2" }), R.kiste({ x: st + 0.02, q: q + 0.24, y: Y(0.85), b: 0.2, h: 0.08, t: 0.32, farbe: "#B9C4C2" }), R.kiste({ x: st + 0.03, q: q + 0.34, y: Y(0.93), b: 0.15, h: 0.14, t: 0.14, farbe: F.stahl }))
    const S = R.C(st, 0, q + 0.5); o.push(S.glied([[-2, (Y(1.03)) * 100], [-14, (Y(1.05)) * 100]], [2.6, 1.2], "#E8D08A", { w: 1.2 }), S.strich([[4, Y(1.07) * 100], [4, Y(1.12) * 100], [13, Y(1.14) * 100]], 2.4), S.punkt(13, Y(1.14) * 100, 2))
    o.push(R.kiste({ x: st, q: q + 0.5, y: Y(0.5), b: 0.4, h: 0.3, t: 0.1, farbe, auf: (E, i, [l, h]) => i ? "" : form(kreisPfad(...E(l * 0.82, h * 0.3), 2.2), F.tinte) + linie(linienzug([E(l * 0.82, h * 0.3), E(l * 0.92, h * 0.06)]), 2) + form([0.1, 0.9].map(u => kreisPfad(...E(l * u, h * 0.88), 1.1)).join(""), F.stahlhell) }), handrad(R.C(st - 0.06, Y(0.63), q + 0.62, { w: 1.4 }), 0, 0, 11, "#C7D0CF"))
    // Turnings at the tool and in the tray, oil can on the headstock, lamp on a joint
    o.push(S.striche([[[-12, Y(1.02) * 100], [-18, Y(0.96) * 100], [-11, Y(0.92) * 100], [-17, Y(0.86) * 100], [-10, Y(0.83) * 100]], [[-10, Y(1.0) * 100], [-6, Y(0.94) * 100], [-12, Y(0.9) * 100]]], 2), S.striche([[[-12, Y(1.02) * 100], [-18, Y(0.96) * 100], [-11, Y(0.92) * 100], [-17, Y(0.86) * 100], [-10, Y(0.83) * 100]], [[-10, Y(1.0) * 100], [-6, Y(0.94) * 100], [-12, Y(0.9) * 100]]], 0.9, "#E3EAE6"))
    const K = R.C(xl + 0.26, Y(1.34), q + 0.3, { gross: 1.3, w: 1.5 }); o.push(K.teil([[-6, 0, 1], [-6, 7], [-2, 12], [2, 12], [6, 7], [6, 0, 1]], "#C2873C", { glanz: 0.8 }), K.strich([[2, 11], [9, 18], [13, 18]], 1.8), re(K, 14, 0, 12, 5, "#8E6A46", { w: 1.3 }), K.striche([[[17, 5], [17, 9]], [[21, 5], [21, 11]]], 2))
    void saat; return o.join("")
}

// Apothecary wall with labelled drawers. nb columns at the top, half as many at the bottom
function schubladen(R, { x, q = 0.02, b = 1.5, h = 2.2, t = 0.42, nb = 6, farbe = "#7A5638", saat = 4, offen = true } = {}) {
    const r = zufall(saat), hoehen = [0.3, 0.28, 0.24, 0.21, 0.2, 0.2, 0.2, 0.19, 0.19], o = []
    o.push(R.kiste({ x, q, b, h, t, farbe, deckel: heller(farbe, 0.1), auf: (E, i, [l, hh]) => {
        if (i) return ""; const f = { a: [], b: [], c: [], d: [], e: [] }, sch = [], kn = []; let ink = "", fein = "", v = 0.07
        for (const [j, k] of hoehen.entries()) { if (v + k > hh - 0.03) break; const n = j < 2 ? nb / 2 : nb, w = (l - 0.06) / n; for (let c = 0; c < n; c++) { const a = 0.03 + c * w + 0.012, e = 0.03 + (c + 1) * w - 0.012, p = feldp(E, a, v, e, v + k - 0.022), m = (a + e) / 2, z = Math.min(0.075, w * 0.34); f[r.aus(["a", "a", "b", "b", "c", "c", "d", "e"])].push(p); ink += eckig(p); const s = feldp(E, m - z, v + k * 0.5, m + z, v + k * 0.5 + 0.055); sch.push(s); fein += eckig(s) + linienzug([E(m - z * 0.7, v + k * 0.5 + 0.036), E(m + z * 0.6, v + k * 0.5 + 0.036)]) + linienzug([E(m - z * 0.7, v + k * 0.5 + 0.018), E(m + z * r.von(0, 0.5), v + k * 0.5 + 0.018)]); kn.push(E(m, v + k * 0.27)) } v += k }
        const F5 = { a: "#C39A62", b: "#B58850", c: "#D0AC76", d: "#7FA3A0", e: "#B8694A" }
        return Object.keys(f).map(k => f[k].length ? voll(f[k], R.M.ton(F5[k], 0.5)) : "").join("") + linie(ink, 1.2) + voll(sch, F.papier) + linie(fein, 0.55) + form(kn.map(p => kreisPfad(p[0], p[1], 2)).join(""), F.tinte) + form(kn.map(p => kreisPfad(p[0] - 0.3, p[1] - 0.3, 1.1)).join(""), "#E4C67A")
    } }))
    if (offen) { const w = (b - 0.06) / nb, a = x - b / 2 + 0.03 + w * 3.5, y = 0.07 + 0.3 + 0.28 + 0.24 + 0.21; o.push(R.kiste({ x: a, q: q + t, y, b: w - 0.02, h: 0.17, t: 0.24, farbe: "#D0AC76", deckel: "#5A4028", auf: (E, i, [l, h]) => i ? "" : feld(E, l * 0.2, h * 0.5, l * 0.8, h * 0.86, F.papier, 0.8) + form(kreisPfad(...E(l / 2, h * 0.26), 2.2), F.tinte) }), R.C(a, y + 0.17, q + t + 0.14).striche([[[-7, 0], [-5, 5]], [[-2, -1], [0, 6]], [[4, 0], [6, 4]]], 2.4, F.stahlhell)) }
    return o.join("")
}
function rollleiter(R, x, h, q) {
    const B = R.C(x, 0, q), o = []; for (const k of [-1, 1]) o.push(B.glied([[k * 17 + 5, 0], [k * 15 - 3, h * 100 + 10]], [4.4, 4], "#C99A58", { w: 1.6 }))
    o.push(...reihe(7, i => { const v = 20 + i * 28, m = 5 - v / (h * 100) * 8; return B.glied([[m - 16, v], [m + 16, v]], [3.6, 3.6], "#B07F42", { w: 1.4 }) })); return o.join("")
}
// Dial gauge: ring, scale, pointer, probe pointing down
const messuhr = (B, x, y, r, g = 40, farbe = "#C2A24A") => re(B, x - r * 0.12, y - r * 1.75, r * 0.24, r * 0.9, F.stahlhell, { w: 1.1 }) + B.punkt(x, y - r * 1.8, r * 0.16) + re(B, x - r * 0.18, y + r * 0.9, r * 0.36, r * 0.34, F.stahl, { w: 1.1 }) + B.kreis(x, y, r, farbe, { w: 1.6, glanz: 0.8 }) + B.kreis(x, y, r * 0.8, "#FBF8EA", { w: 1, tiefe: 0, korn: false }) + B.striche(reihe(20, i => { const a = i / 20 * 6.2832, k = i % 5 ? 0.66 : 0.56; return [[x + Math.sin(a) * r * k, y + Math.cos(a) * r * k], [x + Math.sin(a) * r * 0.74, y + Math.cos(a) * r * 0.74]] }), 0.7) + B.strich([[x - Math.sin(g * 0.01745) * r * 0.2, y - Math.cos(g * 0.01745) * r * 0.2], [x + Math.sin(g * 0.01745) * r * 0.62, y + Math.cos(g * 0.01745) * r * 0.62]], 1.4, F.rot) + B.punkt(x, y, r * 0.09)
// Measuring station: granite plate, column, arm, gauge on a workpiece
const messplatz = (B, x, y) => re(B, x - 26, y, 52, 8, "#5E6468", { glanz: 0.8 }) + B.striche([[[x - 22, y + 5], [x - 14, y + 5]], [[x - 4, y + 3], [x + 6, y + 3]], [[x + 12, y + 5.4], [x + 18, y + 5.4]]], 0.6, "#C9CED0") + re(B, x + 10, y + 8, 12, 5, F.stahldunkel, { w: 1.4 }) + re(B, x + 14, y + 13, 4, 34, F.stahlhell, { w: 1.4 }) + re(B, x + 11, y + 34, 10, 6, "#A2482C", { w: 1.3 }) + B.glied([[x + 13, y + 37], [x - 7, y + 37]], [2.6, 2.6], F.stahlhell, { w: 1.2 }) + re(B, x - 17, y + 8, 20, 6, F.stahl, { w: 1.4 }) + messuhr(B, x - 7, y + 31, 10, 35)
// Soldering station: station, iron in a spring holder, circuit board in the helping hands, solder reel, smoke
function loetplatz(B, x, y) {
    const o = [re(B, x - 34, y, 20, 13, "#3F6C78", { glanz: 0.6 }), B.kreis(x - 28, y + 7.4, 3.4, F.knochen, { w: 1.1, tiefe: 0 }), B.strich([[x - 28, y + 7.4], [x - 26.4, y + 9.6]], 1.1, F.rot), B.punkt(x - 19, y + 9, 1.4, "#7FD06A"), B.punkt(x - 19, y + 4, 1.6), B.striche([[[x - 14, y + 4], [x - 8, y + 1], [x - 5, y + 4]]], 1.6)]
    o.push(B.eck([[x - 8, y], [x + 4, y], [x + 2, y + 3], [x - 6, y + 3]], F.stahldunkel, { w: 1.3 }), B.striche([reihe(17, i => [x - 5 + i * 0.7 + Math.cos(i * 1.57) * 0.6, y + 4 + i * 0.5 + Math.sin(i * 1.57) * 3])], 1.3), B.glied([[x + 4, y + 11], [x + 15, y + 19]], [3.4, 4.2], "#C8452E", { w: 1.4 }), B.strich([[x + 15, y + 19], [x + 20, y + 15], [x + 14, y + 4], [x - 4, y + 1]], 1.2))
    o.push(re(B, x + 24, y, 16, 2.6, F.stahldunkel, { w: 1.3 }), B.strich([[x + 32, y + 2], [x + 32, y + 11]], 2), B.eck([[x + 20, y + 8], [x + 45, y + 11], [x + 44, y + 27], [x + 19, y + 24]], "#4E9A62", { w: 1.5, glanz: 0.7 }), B.striche([[[x + 23, y + 12], [x + 30, y + 13], [x + 33, y + 17], [x + 41, y + 18]], [[x + 23, y + 21], [x + 29, y + 21.6], [x + 32, y + 18]], [[x + 36, y + 24], [x + 36, y + 21], [x + 41, y + 21.6]]], 0.8, "#E8D88A"), re(B, x + 24, y + 15, 5, 4, "#26323A", { w: 0.8, tiefe: 0 }), re(B, x + 36, y + 13, 5, 3, "#26323A", { w: 0.8, tiefe: 0 }), B.punkt(x + 34, y + 22, 1.3, F.rot))
    o.push(B.kreis(x + 54, y + 5.4, 5.4, "#C2873C", { w: 1.4 }), B.kreis(x + 54, y + 5.4, 2, F.papier, { w: 0.9, tiefe: 0 }))
    return o.join("")
}
// Extraction pipe from the ceiling with funnel
function absaugung(R, x, q, y) {
    const a = R.P(x + 0.34, R.H, q), B = R.C(x, y, q), k = [[0, 18], [2, 34], [14, 50], [30, 60], [35, (R.H - y) * 100]], o = [B.glied(k, [12, 12, 12, 12, 12], "#C6CCC4", { rund0: false, rund1: false, w: 1.8 })]; void a
    const s = B.G(k, false, 3.2); o.push(linie(s.slice(1, -1).map((p, i) => { const q0 = s[i], q1 = s[i + 2], l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, nx = -(q1[1] - q0[1]) / l * 5.4 * B.s, ny = (q1[0] - q0[0]) / l * 5.4 * B.s; return linienzug([[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny]]) }).join(""), 0.8))
    o.push(B.eck([[-20, 0], [20, 0], [8, 18], [-8, 18]], "#8FA0A0", { glanz: 0.7 }), re(B, -21, -2.4, 42, 4, "#6E7A7C", { w: 1.4 })); return o.join("")
}
// Flat wall case with red felt: three dial gauges and a vernier caliper
function messkasten(R, x, y) {
    const B = R.C(x, y, 0.03); return re(B, 0, 0, 104, 50, "#7A5638") + re(B, 4, 4, 96, 42, "#A2432F", { tiefe: 2 }) + [18, 44, 70].map((a, i) => messuhr(B, a, 27, 10.5, [30, -70, 140][i])).join("") + re(B, 86, 9, 5, 32, F.stahlhell, { w: 1.3 }) + B.eck([[82, 34], [96, 34], [96, 38], [82, 38]], F.stahlhell, { w: 1.2 }) + B.eck([[82, 24], [95, 24], [95, 30], [82, 30]], F.stahl, { w: 1.2 }) + B.striche(reihe(7, i => [[86, 11 + i * 3], [88.4, 11 + i * 3]]), 0.6)
}

// Gripper arm from Eisenmund. Base at (x, q), reaches to the left and holds a rifle
function greifarm(R, x, q) {
    const g = "#E08A2C", d = dunkler(g, 0.22), o = [], B = R.C(x, 0, q, { w: 2.1 })
    const balken = (a, b, w0, w1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, P = (t, s) => [mix(a[0], b[0], t) + nx * mix(w0, w1, t) * s, mix(a[1], b[1], t) + ny * mix(w0, w1, t) * s]; return { P, aussen: [P(0, 1), P(1, 1), P(1, -1), P(0, -1)], innen: [P(0.24, 0.5), P(0.8, 0.5), P(0.8, -0.5), P(0.24, -0.5)] } }
    o.push(warnring(R, x, q, 0.72), fleck(R, x + 0.06, q + 0.02, 0.52, 0.62), R.rohr([x, 0, q], [x, 0.07, q], 0.42, { farbe: F.stahldunkel, n: 26 }), bolzen(B, kranz(0, 7, 37, 14, 7.4).filter(p => p[1] < 7.6), 1.7), R.rohr([x, 0.07, q], [x, 0.4, q], 0.29, { r1: 0.24, farbe: g, ringe: [[0.18, 0.12, "#4A4640"]], n: 24 }), R.rohr([x, 0.4, q], [x, 0.5, q], 0.27, { farbe: "#8C989A", n: 24 }))
    // Shoulder, upper arm with cylinder and hoses
    o.push(B.eck([[-16, 49], [18, 49], [16, 72], [-14, 72]], d), B.strich([[14, 58], [44, 74], [60, 120], [50, 162]], 4.6), B.strich([[14, 58], [44, 74], [60, 120], [50, 162]], 2.2, "#5E5A54"))
    const A = balken([0, 68], [36, 158], 15, 11.5), C = balken([36, 160], [-60, 176], 11.5, 8.4)
    o.push(B.eck(A.aussen, g, { tiefe: 5, glanz: 0.7 }), B.eck(A.innen, d, { w: 1.3, tiefe: 1.4 }), B.glied([[-15, 78], [4, 122]], [8, 8], "#8FA0A0", { w: 1.7 }), B.glied([[4, 122], [16, 150]], [3.6, 3.6], "#E3EAE6", { w: 1.4 }), B.kreis(-15, 77, 4, F.stahldunkel, { w: 1.3 }), B.kreis(16.6, 151, 3.6, F.stahldunkel, { w: 1.3 }))
    o.push(B.striche([[A.P(0.32, 0.3), A.P(0.72, 0.3)], [A.P(0.32, 0), A.P(0.72, 0)]], 0.7), bolzen(B, [A.P(0.18, 0.62), A.P(0.18, -0.62), A.P(0.86, 0.6), A.P(0.86, -0.6)], 1.6))
    // Forearm with warning stripes
    o.push(re(B, 40, 150, 24, 21, "#5E6C70", { glanz: 0.6 }), B.striche(reihe(5, i => [[45 + i * 4, 153], [45 + i * 4, 168]]), 0.9), B.eck(C.aussen, g, { tiefe: 4, glanz: 0.7 }))
    for (const t of [0.46, 0.56, 0.66]) o.push(B.eck([C.P(t, 0.94), C.P(t + 0.05, 0.94), C.P(t + 0.09, -0.94), C.P(t + 0.04, -0.94)], "#33302C", { w: 0.8, tiefe: 0, glanz: 0 }))
    o.push(bolzen(B, [C.P(0.2, 0.5), C.P(0.2, -0.5), C.P(0.36, 0.5), C.P(0.36, -0.5), C.P(0.84, 0.4), C.P(0.84, -0.4)], 1.5), B.strich([[40, 172], [10, 184], [-30, 188], [-58, 180]], 3.6), B.strich([[40, 172], [10, 184], [-30, 188], [-58, 180]], 1.6, "#A2482C"))
    for (const [a, b, k] of [[0, 68, 16], [36, 159, 14.5]]) o.push(B.kreis(a, b, k, "#8C989A", { glanz: 0.8 }), B.kreis(a, b, k * 0.66, "#B4C0C2", { w: 1.3, tiefe: 1.4 }), bolzen(B, kranz(a, b, k * 0.82, 9), 1.1, F.knochen), B.kreis(a, b, k * 0.26, F.stahldunkel, { w: 1.2 }))
    // Wrist and gripper
    o.push(B.kreis(-61, 176, 10.5, "#8C989A", { glanz: 0.8 }), B.kreis(-61, 176, 5, F.stahldunkel, { w: 1.3 }), B.eck([[-69, 168], [-53, 168], [-55, 156], [-67, 156]], "#5E6C70"), re(B, -80, 149, 38, 8, F.stahlhell, { glanz: 0.8 }), bolzen(B, [[-75, 153], [-47, 153], [-61, 153]], 1.5))
    o.push(gewehr(B, -116, 133, 112, "#9A5F38", 1))
    for (const k of [-1, 1]) o.push(B.eck([[-61 + k * 13, 150], [-61 + k * 19, 150], [-61 + k * 20, 138], [-61 + k * 15, 127], [-61 + k * 9, 127], [-61 + k * 13, 138]], F.stahl, { w: 1.7, glanz: 0.7 }), re(B, -61 + k * 12 - 3.4, 126, 6.8, 5, "#33302C", { w: 1, tiefe: 0 }))
    return o.join("")
}

function werkstattLeer(R) {
    const o = [schale(R, { wand: "#AFA795", boden: "#A0978A", alt: 0.95, hell: 0.3, saat: 1 })]
    o.push(R.linie([[-0.6, R.H, 1], [-0.62, 2.3, 1]], 1.6), strippe(R, [[1.2, 2.7, 0], [1.9, 2.1, 0], [2.3, 2.6, 0]], 1.4))
    const W = R.C(-1.5, 1.45, 0.02); o.push(voll([W.P(0, 0), W.P(120, 0), W.P(120, 72), W.P(0, 72)], heller("#AFA795", 0.35), 0.6), zettel(W, 128, 18, 20, 26, 0.06, 5))
    o.push(R.kiste({ x: -0.95, q: 0.2, y: 0.76, b: 1.9, h: 0.07, t: 0.7, farbe: "#8E6A46" }), ...[-1.78, -0.12].map(a => R.kiste({ x: a, q: 0.7, b: 0.1, h: 0.76, t: 0.1, farbe: "#7A5A3C" })), schraubstock(R.C(-0.4, 0.83, 0.6), 0, 0, "#8C7A66"), zettel(R.C(-1.4, 0.83, 0.6), 0, 0, 16, 5, 0, 1), fleck(R, 1.2, 1.3, 0.6, 0.8, "#6A5C48", 0.45, 5), re(R.C(1.5, 0, 0.5), -20, 0, 40, 22, "#A08258"))
    return o.join("")
}
// 1: workbench from two doors, three similar parts, flickering bulb
function werkstatt1(R) {
    const o = [schale(R, { wand: "#BCB096", boden: "#A89E8E", alt: 0.52, hell: 0.4, saat: 1 }), dunkel(R, 0.06)]
    o.push(kegel(R, -0.75, 2.2, 1.1, { weit: 1.25, o: 0.34, farbe: "#FFDF94" }))
    // Batten with four nails, above it the light patch of the old cupboard
    const W = R.C(-1.95, 1.4, 0.02), T = R.C(-1.95, 1.4, 0.03, { gross: 1.75, w: 1.4 }); o.push(re(T, 2, 40, 86, 4.4, "#A67A48", { w: 1.5 }), bolzen(T, [[7, 42], [83, 42]], 1), T.striche([[[14, 43], [40, 41.6]], [[48, 42.6], [76, 41.4]]], 0.6)); ["saege", "hammer", "zange", "dreher"].forEach((n, i) => o.push(T.punkt(14 + i * 20, 41.6, 1), werkzeug(T, n, 14 + i * 20, 36.6)))
    void W
    // Board with jars, note from the predecessor
    o.push(R.kiste({ x: 1.5, q: 0, y: 1.62, b: 1.4, h: 0.05, t: 0.3, farbe: "#8E6A46", w: 1.6 }), ...[0.95, 2.05].map(a => R.linie([[a, 1.62, 0.02], [a, 1.4, 0.02], [a, 1.62, 0.24]], 2)), ware(R, zufall(3), 1.5, 1.67, 0.16, 1.34, 0.34, { arten: ["glaeser", "dosen", "flaschen", "karton"], dicht: 0.75 }))
    o.push(zettel(R.C(0.5, 1.5, 0), 0, 0, 26, 34, 0.06, 7), zettel(R.C(0.86, 1.36, 0), 0, 0, 30, 24, -0.08, 5, "#DCCB9C"), zettel(R.C(0.52, 1.2, 0), 0, 0, 22, 22, -0.03, 4))
    // Bulb on the patched wire, next to it a dead one
    o.push(strippe(R, [[-R.B + 0.02, 2.5, 0.4], [-1.8, 2.86, 0.7], [-0.75, 2.9, 1.1]], 1.6), haengelampe(R, -0.75, 1.1, 2.24, { art: "birne", gross: 1.35 }), haengelampe(R, 1.35, 1.0, 2.44, { art: "birne", an: false }))
    const Z = R.C(-0.75, 2.24, 1.1, { gross: 1.35 }); o.push(Z.eck([[-3.4, 24], [3.4, 25], [3.6, 31], [-3.2, 30]], "#C8452E", { w: 1.1, tiefe: 0 }), Z.striche([[[12, 12], [18, 9], [16, 15], [23, 13]], [[-13, 13], [-19, 10], [-17, 16], [-24, 14]]], 1.5, "#C98A2A"))
    // Bench
    o.push(fleck(R, -0.95, 1, 1.75, 0.9), bankTueren(R, -0.95, 0.12))
    const y = 0.89, A = R.C(-1.08, y, 0.62, { gross: 1.7, w: 1.6 })
    o.push(laterne(R.M, ...R.P(-2.02, y, 0.5), 27, { farbe: "#8A8A7A" }), A.eck([[-43, 0], [38, 0], [34, 3], [-39, 3]], "#EFE6CE", { w: 1.3, tiefe: 1 }), A.striche([[[-36, 1], [-28, 2.4]], [[-6, 1], [2, 2.2]], [[20, 0.8], [27, 2.2]]], 0.6))
    for (const [i, f] of [[0, "#7F8E94"], [1, "#A9764E"], [2, "#7F8E94"]]) o.push(zielrohr(A, -39 + i * 26, 6.4, 21, f))
    // The vice sits crooked on a wedge, a clamp holds it
    const V = R.C(0.04, y, 0.7, { dreh: -10, gross: 1.3, w: 1.6 }), U = R.C(0.04, y, 0.7, { gross: 1.3, w: 1.5 }); o.push(U.eck([[-6, 0], [20, 0], [20, 5.4]], "#D9AC6C", { w: 1.3 }), grossSchraubstock(V, 0, 1.4, "#8FA3A4"), U.strich([[-13, 4], [-22, 4], [-22, -12], [-14, -12]], 4.4), U.strich([[-13, 4], [-22, 4], [-22, -12], [-14, -12]], 2.2, "#D0512F"), U.strich([[-14, -15], [-14, -7]], 2.2), U.punkt(-14, -15, 1.6))
    // Scrap crate with pipes, bucket, stool, toolbox
    o.push(fleck(R, 1.75, 1.1, 0.8, 1), kiste3(R, { x: 1.85, q: 0.35, b: 0.86, h: 0.55, t: 0.55, saat: 3 })); const K = R.C(1.85, 0.5, 0.6); o.push(K.glied([[-24, 0], [-38, 70]], [6, 6], F.rost, { w: 1.6 }), K.glied([[-8, 0], [-5, 88]], [7, 7], F.stahl, { w: 1.6 }), K.glied([[8, 0], [22, 62]], [5, 5], "#B08A3C", { w: 1.6 }), K.glied([[24, 0], [38, 48]], [6, 6], F.stahlhell, { w: 1.6 }), re(K, -43, -2, 86, 5, "#A67A48"))
    const S = R.C(0.98, 0, 1.75); o.push(fleck(R, 0.98, 1.75, 0.3, 0.6), S.striche([[[-12, 0], [-8, 42]], [[12, 0], [8, 42]], [[0, 4], [0, 42]], [[-10, 16], [10, 16]]], 3.4), S.teil([[-16, 42, 1], [-16, 47], [16, 47], [16, 42, 1], [0, 39]], "#A67A48"))
    const C = R.C(2.1, 0, 2.1); o.push(fleck(R, 2.1, 2.1, 0.5, 0.5), re(C, -26, 0, 52, 22, F.rot, { glanz: 0.6, rost: 0.3 }), re(C, -26, 16, 52, 7, dunkler(F.rot, 0.15)), C.strich([[-12, 23], [-10, 32], [10, 32], [12, 23]], 3), re(C, -5, 13, 10, 6, F.stahlhell, { w: 1.3 }), kratzer(C, -24, 3, 46, 9, 9, 2, { farbe: "#F0B49A" }))
    // Dirt: chunks, shavings, oil stain
    o.push(fleck(R, -1.7, 2.25, 0.5, 0.6, "#4A4038", 0.4, 4), kruemel(R, 0.1, 2.0, 3.6, 1.2, 26, "#8E8472", 3), kruemel(R, -1.0, 1.5, 1.8, 0.5, 14, "#B58A58", 5, [0.008, 0.02]))
    return o.join("")
}
// 2: steady light, the vice sits tight, modules are made from blanks
function werkstatt2(R) {
    const o = [schale(R, { wand: "#CFBE98", sockel: "#8E6D49", sockelArt: "bretter", sockelH: 0.95, boden: "#B5966C", bodenArt: "bretter", bodenQuer: true, alt: 0.4, saat: 1 })]
    o.push(kegel(R, -0.75, 2.36, 1.1, { weit: 1.75, o: 0.36 }))
    o.push(kabelweg(R, [[-R.B + 0.04, 2.7], [0.42, 2.7], [0.42, 1.3]]), schalter(R.C(0.38, 1.18, 0.03), 0, 0))
    o.push(werkzeugwand(R, -2.1, 1.42, 1.9, 0.98, ["saege", "hammer", "schluessel", "zange", "feile", "dreher", "winkel"]))
    // Technical drawing and a finished scope next to it
    const Z = R.C(0.86, 1.4, 0.02); o.push(re(Z, 0, 0, 84, 58, "#6F9DA8", { tiefe: 1.4 }), Z.striche([[[8, 34], [8, 44], [22, 43], [30, 40], [52, 40], [60, 45], [76, 46], [76, 32], [60, 33], [52, 38], [30, 38], [22, 35], [8, 34]], [[14, 26], [70, 26]], [[14, 28], [14, 24]], [[70, 28], [70, 24]], [[40, 40], [40, 47], [48, 47], [48, 40]]], 1.2, "#F2F4E6"), Z.striche([[[10, 17], [34, 17]], [[10, 13], [28, 13]], [[10, 9], [31, 9]], [[52, 8], [76, 8], [76, 19], [52, 19], [52, 8]], [[52, 13.5], [76, 13.5]]], 0.8, "#E4ECE0"), bolzen(Z, [[3, 55], [81, 55], [3, 3], [81, 3]], 1.4, F.rot))
    o.push(uhr(R.C(0.18, 2.3), 0, 0, 12), haengelampe(R, -0.75, 1.1, 2.36, { gross: 1.45, farbe: "#4F7F78" }))
    // Bench with the firmly bolted vice
    o.push(fleck(R, -0.9, 1, 1.5, 0.8), bankHolz(R, -0.95, 0.14, 2.6))
    const y = 0.9, A = R.C(-0.98, y, 0.58, { gross: 1.5, w: 1.6 })
    o.push(gelenklampe(R.C(-2.02, y, 0.4, { gross: 1.15 }), 0, 0), A.eck([[-40, 0], [4, 0], [1, 2.4], [-37, 2.4]], "#B8694A", { w: 1.2, tiefe: 0.8 }), re(A, -36, 2.4, 8, 5, F.stahlhell, { w: 1.3 }), zielrohr(A, -24, 7, 23, "#4A5A62"), A.glied([[4, 1.6], [16, 1.6]], [2.6, 2.6], F.stahl, { w: 1.2 }), A.glied([[16, 1.6], [22, 1.6]], [3, 3.4], F.holz, { w: 1.2 }))
    const V = R.C(-0.08, y, 0.72, { gross: 1.5, w: 1.7 }); o.push(grossSchraubstock(V, 0, 0, "#4F7F92", re(V, -1, 16, 7, 23, "#C7B26A", { w: 1.4 }) + V.striche([[[-1, 33], [6, 33]], [[2.4, 33], [2.4, 39]]], 0.8)), V.glied([[-8, 41], [12, 40]], [2.6, 2.4], F.stahl, { w: 1.3 }), V.glied([[12, 40], [22, 39]], [3.4, 4], F.holz, { w: 1.3 }))
    // Drill stand with crank, bars, broom with a pile of sweepings
    o.push(stangen(R, 2.2, 0.3), bohrstaender(R, 1.4, 1.0)); const Be = R.C(2.4, 0, 2.0); o.push(fleck(R, 2.3, 2.0, 0.4, 0.4), Be.glied([[-4, 14], [16, 138]], [3.4, 3.4], "#C99A58", { w: 1.4 }), Be.eck([[-15, 12], [6, 15], [9, 2], [-21, -1]], "#C9A24A", { w: 1.6 }), Be.striche(reihe(8, i => [[-13 + i * 2.6, 12], [-18 + i * 3.6, 0]]), 0.8), Be.strich([[-15, 9], [7, 11]], 1.4, "#A2482C"))
    o.push(kruemel(R, 1.86, 2.15, 0.34, 0.2, 14, "#B09470", 7, [0.012, 0.026]), kruemel(R, 1.42, 1.3, 0.4, 0.3, 9, F.stahlhell, 9, [0.008, 0.016]))
    return o.join("")
}
// 3: lathe from the freight yard on sleepers, thick red cable to the switch box
function werkstatt3(R) {
    const o = [schale(R, { wand: "#D3C79C", sockel: "#6F8458", sockelArt: "bretter", sockelH: 0.95, boden: "#A98458", bodenArt: "bretter", alt: 0.25, saat: 2 })]
    o.push(kegel(R, -1.55, 2.42, 1.1, { weit: 1.15, o: 0.28 }), kegel(R, 1.2, 2.42, 1.1, { weit: 1.75, o: 0.36 }))
    o.push(werkzeugwand(R, -2.55, 1.38, 1.9, 1.02, ["saege", "hammer", "schluessel", "bohrer", "zange", "feile", "axt"]))
    // Switch box of the machine
    const S = R.C(-0.42, 1.42, 0.04); o.push(R.linie([[-0.26, 1.9, 0.05], [-0.26, R.H, 0.05]], 4.6), R.linie([[-0.26, 1.9, 0.05], [-0.26, R.H, 0.05]], 2.2, "#C8452E"), re(S, 0, 0, 34, 50, "#8FA0A0", { glanz: 0.6 }), re(S, 5, 27, 24, 17, "#E4E0CC", { w: 1.2, tiefe: 0.8 }), S.eck([[8, 30], [26, 30], [17, 42]], F.ocker, { w: 1.2, tiefe: 0 }), S.strich([[18.6, 40], [15, 36], [19, 36], [16, 32]], 1.2), re(S, 12, 4, 10, 18, "#3E4A4A", { w: 1.2, tiefe: 0 }), S.strich([[17, 8], [17, 20]], 4.4), S.strich([[17, 8], [17, 20]], 2.2, F.rot), bolzen(S, [[3, 3], [31, 3], [3, 47], [31, 47]], 1.4))
    // Shelf board, above it clock and belts
    o.push(R.kiste({ x: 1.55, q: 0, y: 1.78, b: 1.7, h: 0.05, t: 0.3, farbe: "#8E6A46", w: 1.6 }), ...[0.9, 2.2].map(a => R.linie([[a, 1.78, 0.02], [a, 1.56, 0.02], [a, 1.78, 0.24]], 2)), ware(R, zufall(18), 1.55, 1.83, 0.16, 1.6, 0.36, { arten: ["dosen", "glaeser", "kiste", "radio", "buch"], dicht: 0.95 }), uhr(R.C(0.28, 2.3), 0, 0, 12), zettel(R.C(0.2, 1.5), 0, 0, 34, 42, 0.03, 0, "#6F9DA8"), R.C(0.2, 1.5).striche([[[8, 14], [26, 15], [30, 26], [10, 25], [8, 14]], [[8, 8], [24, 9]], [[14, 32], [24, 33]]], 0.9, "#F2F4E6"))
    o.push(haengelampe(R, -1.55, 1.1, 2.42, { farbe: "#4F7F78", gross: 1.2 }), haengelampe(R, 1.2, 1.1, 2.42, { farbe: "#4F7F78", gross: 1.45 }))
    // Bench on the left
    o.push(fleck(R, -1.7, 1, 1.2, 0.8), bankKasten(R, { x: -1.66, q: 0.12, b: 2.0, farbe: "#7E5C3C", front: "#B08552", platte: "#B98A55" }))
    const y = 0.91, V = R.C(-0.98, y, 0.7, { gross: 1.35, w: 1.6 }); o.push(gelenklampe(R.C(-2.45, y, 0.4), 0, 0), (() => { const G = R.C(-2.2, y, 0.55, { gross: 1.5, w: 1.5 }); return re(G, 12, 0, 6, 9, "#7A8A5A", { w: 1.4 }) + re(G, 40, 0, 6, 10, "#7A8A5A", { w: 1.4 }) + gewehr(G, 0, 14, 66, "#C08A4C", 1) })(), grossSchraubstock(V, 0, 0, "#4F7F92", re(V, -1, 17, 7, 16, F.stahl, { w: 1.4 })))
    // Sheet metal under the machine, cable across the floor, lathe
    const bl = [R.P(-0.02, 0, 0.7), R.P(2.78, 0, 0.7), R.P(2.78, 0, 2.05), R.P(-0.02, 0, 2.05)]; o.push(voll(bl, "#A9AFA8"), linie(eckig(bl), 1.5), linie(reihe(9, i => linienzug([R.P(0.1 + i * 0.3, 0, 0.75), R.P(0.02 + i * 0.32, 0, 2.0)])).join(""), 0.6, F.tinte, 0.35), strippe(R, [[-0.25, 1.42, 0.06], [-0.3, 0.03, 0.5], [0.3, 0.12, 1.3]], 4, "#C8452E", 0.05))
    o.push(drehbank(R, 1.4, 0.95, { b: 2.6, balken: true, farbe: "#5F9480" }))
    o.push(spaene(R, 1.35, 1.75, 1.2, 0.3, 11, 3), fleck(R, 2.35, 2.2, 0.36, 0.4), eimer(R.C(2.35, 0, 2.2, { gross: 1.2 }), 0, 0, 28, "#8C989A", "#AEB8B6"), spaene(R, 2.32, 2.16, 0.02, 0.02, 1, 5)); const Sp = R.C(2.35, 0.34, 2.2, { gross: 1.2 }); o.push(Sp.striche([[[-10, 0], [-13, 6], [-6, 5], [-8, 10]], [[0, 0], [4, 7], [-2, 9]], [[8, 0], [11, 5], [6, 8]]], 2.2), Sp.striche([[[-10, 0], [-13, 6], [-6, 5], [-8, 10]], [[0, 0], [4, 7], [-2, 9]], [[8, 0], [11, 5], [6, 8]]], 1, "#E3EAE6"))
    return o.join("")
}
// 4: dial gauges, soldering station, wall of labelled drawers, tube light
function werkstatt4(R) {
    const o = [schale(R, { wand: "#DADFCB", sockel: "#8FAFA6", sockelArt: "glatt", sockelH: 0.95, boden: "#D2CFBC", bodenArt: "kacheln", bodenZwei: "#93A29C", bodenS: 0.5, alt: 0.08, saat: 3 })]
    o.push(kegel(R, -0.5, 2.85, 1.1, { weit: 1.7, o: 0.26, farbe: "#FBFBE2" }), kegel(R, 1.75, 2.85, 1.1, { weit: 1.2, o: 0.24, farbe: "#FBFBE2" }))
    o.push(leitung(R, [[-1.2, 2.62], [R.B, 2.62]], { farbe: "#A9B4B4", d: 0.07 }), schubladen(R, { x: -2.03, b: 1.5, h: 2.16 }), kiste3(R, { x: -2.35, q: 0.05, y: 2.16, b: 0.56, h: 0.3, t: 0.34, art: "karton" }), kiste3(R, { x: -1.72, q: 0.05, y: 2.16, b: 0.5, h: 0.24, t: 0.34, art: "muni" }))
    o.push(messkasten(R, 0.2, 1.62), uhr(R.C(-0.86, 2.24), 0, 0, 12, "#4F7A78")); const W = R.C(-1.2, 1.92, 0.03, { gross: 1.6, w: 1.4 }); o.push(re(W, 0, 0, 40, 4, "#5E6C70", { w: 1.4 })); ["zange", "feile", "dreher"].forEach((n, i) => o.push(werkzeug(W, n, 7 + i * 13, -1)))
    const Z = R.C(1.5, 1.58, 0.02); o.push(re(Z, 0, 0, 104, 58, "#6F9DA8", { tiefe: 1.4 }), Z.striche([[[8, 26], [30, 30], [38, 33], [96, 32], [96, 29], [60, 28], [52, 26], [46, 16], [40, 16], [42, 25], [30, 22], [8, 14], [8, 26]], [[50, 36], [50, 42], [72, 42], [72, 36]], [[8, 46], [96, 46]], [[8, 48], [8, 44]], [[96, 48], [96, 44]]], 1.2, "#F2F4E6"), Z.striche([[[64, 18], [96, 18]], [[64, 14], [88, 14]], [[64, 10], [92, 10]]], 0.8, "#E4ECE0"), bolzen(Z, [[3, 55], [101, 55], [3, 3], [101, 3]], 1.4, F.rot))
    o.push(roehre(R, -0.5, 1.0, 1.7), roehre(R, 1.75, 1.0, 1.5), rollleiter(R, -2.42, 2.1, 0.62))
    // Lab table: soldering station and measuring station
    o.push(fleck(R, -0.4, 1, 1.0, 0.7), bankKasten(R, { x: -0.36, q: 0.12, b: 1.72, farbe: "#5F7F80", front: "#A9C2BA", platte: "#C2CDCB", blech: true }))
    const y = 0.91, A = R.C(-0.72, y, 0.56, { gross: 1.3, w: 1.6 }), G = R.C(0.2, y, 0.56, { gross: 1.4, w: 1.6 })
    o.push(A.eck([[-38, 0], [60, 0], [57, 1.6], [-35, 1.6]], "#7FB08A", { w: 1, tiefe: 0 }), absaugung(R, -0.42, 0.5, 1.4), loetplatz(A, 0, 1.4), dampf(...R.P(-0.5, 1.12, 0.6), 24, { w: 2.6, o: 0.9, n: 2 }), messplatz(G, 0, 0))
    // Lathe stays, clean and without sleepers
    o.push(drehbank(R, 1.76, 0.62, { b: 2.1, farbe: "#5F9480" }))
    const S = R.C(0.42, 0, 1.75); o.push(fleck(R, 0.42, 1.75, 0.34, 0.5), S.striche([[[-15, 0], [0, 8]], [[15, 0], [0, 8]], [[0, 0], [0, 8]]], 3.2), S.strich([[0, 8], [0, 40]], 4.4), S.strich([[0, 8], [0, 40]], 2, F.stahlhell), S.teil([[-17, 40, 1], [-18, 45], [-14, 48], [14, 48], [18, 45], [17, 40, 1], [0, 38]], "#B8553A", { glanz: 0.7 }))
    return o.join("")
}
// 5: the gripper arm from Eisenmund
function werkstatt5(R) {
    const o = [schale(R, { wand: "#EADBAC", sockel: "#2F7078", sockelArt: "glatt", sockelH: 0.95, leiste: "#E0A03A", boden: "#CDBB90", bodenArt: "kacheln", bodenZwei: "#A8A488", bodenS: 0.6, alt: 0, saat: 3 })]
    o.push(kegel(R, -0.35, 2.55, 1.2, { weit: 1.7, o: 0.42 }), kegel(R, 1.9, 2.5, 1.1, { weit: 1.1, o: 0.3 }), leitung(R, [[-1.2, 2.72], [R.B, 2.72]], { farbe: "#C2873C", d: 0.08 }))
    o.push(schubladen(R, { x: -2.03, b: 1.5, h: 2.16, offen: false }), kiste3(R, { x: -2.35, q: 0.05, y: 2.16, b: 0.56, h: 0.3, t: 0.34, art: "karton" }), kiste3(R, { x: -1.72, q: 0.05, y: 2.16, b: 0.5, h: 0.24, t: 0.34, art: "muni" }), rollleiter(R, -2.42, 2.1, 0.62), messkasten(R, -1.06, 1.62))
    // Display case: what has been made here
    const W = R.C(1.12, 1.42, 0.04); o.push(re(W, 0, 0, 152, 92, "#6E4E34"), re(W, 5, 5, 142, 82, "#A9BFB0", { tiefe: 2 }), W.striche([[[26, 10], [26, 82]], [[118, 10], [118, 82]]], 3, "#8E6A46")); const W2 = R.C(1.12, 1.42, 0.05, { gross: 1.6, w: 1.4 }); for (const [i, v] of [[0, 45], [1, 29], [2, 13]]) o.push(gewehr(W2, 8, v, 76, ["#C08A4C", "#9A5F38", "#6E7A5A"][i], (i + 1) % 2)); o.push(W.eck([[10, 8], [24, 8], [60, 84], [46, 84]], "#FFFFFF", { kontur: false, tiefe: 0, strich: 0, korn: false, o: 0.2, glanz: 0 }), bolzen(W, [[2.6, 2.6], [149, 2.6], [2.6, 89], [149, 89]], 1.4, "#E4C67A"))
    o.push(haengelampe(R, -0.35, 1.2, 2.55, { farbe: "#C8452E", gross: 1.55 }), haengelampe(R, 1.9, 1.1, 2.5, { farbe: "#C8452E", gross: 1.25 }))
    o.push(fleck(R, -0.55, 1, 1.0, 0.7), bankKasten(R, { x: -0.5, q: 0.12, b: 1.6, farbe: "#2F6066", front: "#7FAFAE", platte: "#D5DEDC", blech: true }))
    const y = 0.91, A = R.C(-0.86, y, 0.56, { gross: 1.2, w: 1.6 }); o.push(A.eck([[-34, 0], [58, 0], [55, 1.6], [-31, 1.6]], "#7FB08A", { w: 1, tiefe: 0 }), loetplatz(A, 0, 1.4))
    o.push(drehbank(R, 1.86, 0.5, { b: 1.9, farbe: "#4F8C96" }))
    o.push(greifarm(R, 0.62, 2.0))
    // Control box on a cable, the cat is only at the generator
    const K = R.C(1.78, 0, 2.2); o.push(strippe(R, [[0.98, 0.04, 2.1], [1.4, 0.02, 2.35], [1.66, 0.3, 2.2]], 2.6, "#5E5A54", 0.02), fleck(R, 1.78, 2.2, 0.34, 0.4), re(K, -4, 0, 8, 62, "#5E6C70"), re(K, -15, 0, 30, 5, F.stahldunkel), K.eck([[-22, 58], [22, 58], [26, 82], [-18, 82]], "#E0A03A", { glanz: 0.7 }), K.kreis(-6, 72, 5.4, F.rot, { w: 1.4, glanz: 0.8 }), re(K, 4, 66, 15, 11, "#1F6F6A", { w: 1.2, tiefe: 0 }), K.strich([[6, 70], [9, 74], [12, 69], [17, 73]], 0.9, "#CFFFE8"), ...[0, 1, 2].map(i => K.punkt(-12 + i * 6, 62, 1.5, [F.papier, "#7FB25A", F.papier][i])))
    return o.join("")
}
export function werkstatt(R, n) { return [werkstattLeer, werkstatt1, werkstatt2, werkstatt3, werkstatt4, werkstatt5][n](R) }

// ---- Generator

// Smoke puffs with a shared outline, x and y on the sheet
const qualm = (x, y, h, { n = 7, r0 = 2.6, r1 = 9, dx = 10, farbe = "#8E8A80", saat = 1 } = {}) => { const r = zufall(saat), k = reihe(n, i => { const t = i / (n - 1); return [x + dx * t * t + r.um(1.6 + t * 3), y - h * t, mix(r0, r1, t) * r.von(0.85, 1.12)] }); return form(k.map(c => kreisPfad(c[0], c[1], c[2] + 1.1)).join(""), F.tinte) + form(k.map(c => kreisPfad(c[0], c[1], c[2])).join(""), farbe) + form(k.map(c => kreisPfad(c[0] - c[2] * 0.22, c[1] - c[2] * 0.25, c[2] * 0.6)).join(""), heller(farbe, 0.32)) }

// Tractor engine from the side, centre (0, 0), in centimetres. y: height of the base. Exhaust stub ends at (56, 92)
function motor(R, x, q, { farbe = "#B5522A", laeuft = true, gross = 1, y = 0, rost = 0.3 } = {}) {
    const B = R.C(x, y, q, { w: 2, gross }), o = [], d = dunkler(farbe, 0.2)
    // Radiator with fins, hose and fan
    o.push(re(B, -62, 10, 21, 66, F.stahldunkel), re(B, -59.5, 14, 16, 54, "#9AA7A9", { tiefe: 2 }), B.striche(reihe(13, i => [[-59.5, 17 + i * 4], [-43.5, 17 + i * 4]]), 0.9), B.striche([[[-54, 14], [-54, 68]], [[-49, 14], [-49, 68]]], 0.7), re(B, -56, 76, 9, 5, "#C2A24A", { w: 1.3 }), B.strich([[-41, 16], [-36, 26], [-36, 54], [-41, 64]], 2.4), B.strich([[-38, 40], [-34, 40]], 5))
    // Oil pan, block, finned cylinders, spark plugs and leads
    o.push(re(B, -46, 0, 8, 12, F.stahldunkel), re(B, 34, 0, 8, 12, F.stahldunkel), B.eck([[-28, 8], [38, 8], [42, 25], [-32, 25]], F.stahldunkel), bolzen(B, [[-26, 22], [-12, 22], [2, 22], [16, 22], [30, 22]], 1.3), B.kreis(6, 13, 2.6, "#C2A24A", { w: 1.1 }), B.eck([[-34, 25], [44, 25], [44, 62], [-34, 62]], farbe, { rost, tiefe: 6 }))
    for (let i = 0; i < 4; i++) o.push(re(B, -30 + i * 18, 62, 14, 15, d, { tiefe: 2.4 }), B.striche([0, 1, 2, 3].map(j => [[-31 + i * 18, 65 + j * 3], [-15 + i * 18, 65 + j * 3]]), 0.9), B.glied([[-23 + i * 18, 77], [-23 + i * 18, 83]], [4, 3], "#F1EAD4", { w: 1.2 }))
    o.push(B.strich([[-23, 83], [-14, 93], [4, 92], [10, 88]], 2), B.striche([[[-5, 83], [4, 92]], [[13, 83], [12, 88]], [[31, 83], [22, 91], [12, 91]]], 2), re(B, 6, 84, 10, 7, "#33302C", { w: 1.3 }))
    o.push(bolzen(B, reihe(6, i => [-30 + i * 14.4, 59]), 1.2), bolzen(B, [[-31, 28], [41, 28]], 1.4), B.striche([[[-33, 55], [43, 55]], [[-33, 32], [43, 32]]], 0.7))
    for (let i = 0; i < 3; i++) o.push(B.kreis(-20 + i * 22, 43, 7, d, { w: 1.4 }), bolzen(B, [[-20 + i * 22, 43]], 1.8), B.striche([[[-24 + i * 22, 47], [-21 + i * 22, 48.6]]], 0.8, heller(farbe, 0.5)))
    // Oil filter, dipstick, type plate
    o.push(re(B, 30, 26, 10, 17, "#D8CDB0", { w: 1.4, glanz: 0.7 }), B.striche([[[30, 40], [40, 40]]], 0.8), B.strich([[-32, 34], [-37, 36], [-37, 66]], 1.2), B.kreis(-37, 68, 2, F.rot, { w: 1 }), re(B, -13, 50.4, 12, 3.6, F.knochen, { w: 0.8, tiefe: 0 }))
    // Exhaust manifold with clamps
    o.push(B.glied([[-24, 60], [36, 58], [53, 66], [56, 92]], [7.6, 7.6, 7.6, 7.6], "#B27E56", { w: 1.7, rost: 0.5 }), ...[-6, 14].map(a => re(B, a, 55, 4, 8.6, F.stahl, { w: 1.1 })), re(B, 50.4, 82, 11, 4.6, F.stahl, { w: 1.2 }))
    // Flywheel
    o.push(B.kreis(60, 38, 23, F.stahl, { glanz: 0.7 }), B.kreis(60, 38, 17, "#B9C4C2", { w: 1.3 }), B.striche(reihe(3, i => { const g = i * Math.PI / 3 + 0.3; return [[60 - Math.cos(g) * 17, 38 - Math.sin(g) * 17], [60 + Math.cos(g) * 17, 38 + Math.sin(g) * 17]] }), 3.4), B.striche(reihe(3, i => { const g = i * Math.PI / 3 + 0.3; return [[60 - Math.cos(g) * 16, 38 - Math.sin(g) * 16], [60 + Math.cos(g) * 16, 38 + Math.sin(g) * 16]] }), 1.4, F.stahl), B.kreis(60, 38, 5, F.stahldunkel, { w: 1.3 }), bolzen(B, kranz(60, 38, 20, 8), 1))
    if (laeuft) o.push(B.striche([[[87, 52], [91, 40], [88, 27]], [[94, 48], [96, 40], [94, 32]], [[-68, 60], [-71, 46], [-69, 32]], [[-75, 53], [-77, 46], [-75, 39]]], 1.6))
    o.push(kratzer(B, -30, 30, 60, 24, 9, 4, { farbe: heller(farbe, 0.6), o: 0.7 }))
    return o.join("")
}
function dynamo(R, x, q, { y = 0, farbe = "#4F7A78" } = {}) {
    const B = R.C(x, y, q); return re(B, -26, 0, 52, 9, "#9A7147") + B.teil([[-20, 12], [-24, 24], [-20, 38], [-8, 42], [12, 42], [22, 38], [24, 24], [20, 12]], farbe, { glanz: 0.6 }) + B.striche([[[-10, 41], [-10, 11]], [[-5, 42], [-5, 11]], [[0, 42], [0, 11]], [[5, 42], [5, 11]], [[10, 41], [10, 11]]], 1.1) + re(B, -14, 9, 30, 4, F.stahldunkel) + re(B, -6, 42, 14, 8, "#C2A24A", { w: 1.3 }) + bolzen(B, [[-3, 46], [5, 46], [-22, 4.5], [22, 4.5]], 1.2) + B.kreis(-27, 25, 9, F.stahlhell) + B.kreis(-27, 25, 3, F.stahldunkel, { w: 1 })
}
// Belt from the engine's flywheel to the dynamo
const riemen = (R, [mx, mq, my, mg], [dx, dq, dy]) => { const B = R.C(mx, my, mq, { gross: mg }), D = R.C(dx, dy, dq), d = linienzug([B.P(62, 61), D.P(-26, 34)]) + linienzug([B.P(60, 15), D.P(-27, 16)]); return linie(d, 4.6) + linie(d, 2, "#9A7450") }
// Garland: wire on the ceiling with lit bulbs
const girlande = (R, xs, y, q, gross = 1.2) => strippe(R, [[-R.B + 0.05, y + 0.42, q], ...xs.map(a => [a, y + 0.34, q]), [R.B - 0.05, y + 0.42, q]], 1.8, F.tinte, 0.06) + xs.map(a => haengelampe({ ...R, H: y + 0.36 }, a, q, y, { art: "birne", gross })).join("")
// Changeover switch: two knife blades on a board, red wire on the left, blue on the right
function umschalter(R, x, y) {
    const B = R.C(x, y, 0.03), o = [re(B, -34, 0, 68, 56, "#8E6A46"), bolzen(B, [[-30, 4], [30, 4], [-30, 52], [30, 52]], 1.4)]
    for (const [k, f] of [[-1, "#C8452E"], [1, "#3F7FA0"]]) o.push(B.glied([[k * 20, 28], [k * 20, 40]], [9, 7], "#F1EAD4", { w: 1.4 }), re(B, k * 20 - 5, 20, 10, 8, "#C2873C", { w: 1.3 }), B.strich([[k * 20, 20], [k * 20, -12], [k * 34, -26]], 3.6), B.strich([[k * 20, 20], [k * 20, -12], [k * 34, -26]], 1.8, f), re(B, k * 20 - 7, 43, 14, 7, f, { w: 1.1, tiefe: 0 }))
    o.push(B.kreis(0, 14, 5, "#C2873C", { w: 1.4 }), B.glied([[0, 14], [-17, 25]], [4, 4], F.stahlhell, { w: 1.4 }), B.glied([[-14, 26], [-20, 37]], [4.4, 5.4], F.rot, { w: 1.4 }), B.strich([[0, 9], [0, 0]], 2.4)); return o.join("")
}
// Switchboard. felder: "uhren" | "sicherungen" | "hebel", one door per panel
function schaltwand(R, x, q, { b = 2.3, h = 2.0, felder = ["uhren", "sicherungen", "hebel"], farbe = "#7F9A94", glut = null, y = 0.1 } = {}) {
    const n = felder.length, t = 0.38, o = [R.kiste({ x, q: q + 0.04, y: 0, b: b - 0.1, h: y, t: t - 0.06, farbe: "#4A4A46" })]
    o.push(R.kiste({ x, q, y, b, h, t, farbe, deckel: heller(farbe, 0.15), auf: (E, i, [l, hh]) => {
        if (i) return ""; let s = ""; const w = l / n, uhrE = (u, v, r, g) => { const p = E(u, v), z = 2.2; return form(kreisPfad(p[0], p[1], r), F.stahldunkel) + form(kreisPfad(p[0], p[1], r - 1), "#FBF6E2") + linie(kreisPfad(p[0], p[1], r), 1.4) + linie(reihe(9, k => { const a = -z + k * z / 4; return linienzug([[p[0] + Math.sin(a) * r * 0.62, p[1] - Math.cos(a) * r * 0.62], [p[0] + Math.sin(a) * r * 0.78, p[1] - Math.cos(a) * r * 0.78]]) }).join(""), 0.6) + linie(linienzug([[p[0], p[1] + r * 0.2], [p[0] + Math.sin(g) * r * 0.68, p[1] - Math.cos(g) * r * 0.68]]), 1.3, F.rot) }
        const lampe = (u, v, f) => { const p = E(u, v); return form(kreisPfad(p[0], p[1], 3.2), F.tinte) + form(kreisPfad(p[0], p[1], 2.3), f) + form(kreisPfad(p[0] - 0.7, p[1] - 0.7, 0.7), "#FFFFFF") }
        for (const [k, art] of felder.entries()) {
            const a = k * w + 0.04, e = (k + 1) * w - 0.04, m = (a + e) / 2, br = e - a, tuer = feldp(E, a, 0.05, e, hh - 0.05)
            s += voll(tuer, R.M.ton(heller(farbe, 0.14), 0.3)) + linie(eckig(tuer), 1.3) + form([[a + 0.03, 0.09], [e - 0.03, 0.09], [a + 0.03, hh - 0.09], [e - 0.03, hh - 0.09]].map(p => kreisPfad(...E(...p), 1.3)).join(""), F.tinte)
            if (art === "uhren") {
                s += uhrE(m - br * 0.23, hh * 0.84, 7.4, -0.8) + uhrE(m + br * 0.23, hh * 0.84, 7.4, 0.5) + uhrE(m, hh * 0.63, 9.4, 0.2)
                for (let j = 0; j < 4; j++) s += lampe(a + br * (0.2 + j * 0.2), hh * 0.47, glut || ["#7FD06A", "#7FD06A", "#F2C23A", F.rot][j])
                for (let j = 0; j < 6; j++) { const p = E(a + br * (0.22 + (j % 3) * 0.28), hh * (0.35 - Math.floor(j / 3) * 0.13)), g = [-0.6, 0.6, 0, 0.6, 0, -0.6][j]; s += form(kreisPfad(p[0], p[1], 3.8), F.stahldunkel) + linie(kreisPfad(p[0], p[1], 3.8), 1) + linie(linienzug([[p[0] - Math.sin(g) * 3, p[1] + Math.cos(g) * 3], [p[0] + Math.sin(g) * 3, p[1] - Math.cos(g) * 3]]), 1.4, F.papier) }
                s += linie(reihe(4, j => linienzug([E(a + 0.1, 0.12 + j * 0.03), E(e - 0.1, 0.12 + j * 0.03)])).join(""), 1)
            } else if (art === "sicherungen") {
                for (let z = 0; z < 4; z++) { const v = hh * (0.79 - z * 0.145); s += feld(E, a + 0.04, v - 0.02, e - 0.04, v + 0.19, "#51605E", 1.1); for (let j = 0; j < 6; j++) { const u = a + 0.065 + j * (br - 0.13) / 6, p = feldp(E, u, v + 0.015, u + (br - 0.13) / 6 - 0.025, v + 0.155), c = E(u + (br - 0.13) / 12 - 0.0125, v + 0.085); s += voll(p, "#F4EEDB") + linie(eckig(p), 0.8) + form(kreisPfad(c[0], c[1], 1.25), ["#C8452E", "#3F7FA0", "#D9A33C", "#4C8B34"][(j * 3 + z * 2 + (j > 3 ? 1 : 0)) % 4]) } }
                const d = [E(m - 0.13, hh * 0.09), E(m + 0.13, hh * 0.09), E(m, hh * 0.24)], c = E(m, hh * 0.155); s += voll(d, F.ocker) + linie(eckig(d), 1.4) + linie(linienzug([[c[0] + 1.6, c[1] - 5], [c[0] - 2, c[1] + 0.4], [c[0] + 1.8, c[1] + 0.2], [c[0] - 1, c[1] + 5]]), 1.4)
            } else {
                s += uhrE(m, hh * 0.86, 7.4, 0.7) + feld(E, m - 0.15, hh * 0.2, m + 0.15, hh * 0.7, "#3E4A4A", 1.4) + feld(E, m - 0.035, hh * 0.24, m + 0.035, hh * 0.66, F.tinte, 0) + linie([0.3, 0.38, 0.46, 0.54, 0.62].map(v => linienzug([E(m - 0.13, hh * v), E(m - 0.08, hh * v)]) + linienzug([E(m + 0.08, hh * v), E(m + 0.13, hh * v)])).join(""), 1, F.papier) + lampe(m - 0.1, hh * 0.12, "#7FD06A") + lampe(m + 0.1, hh * 0.12, F.rot)
            }
        }
        return s
    } }))
    const kh = felder.indexOf("hebel"); if (kh >= 0) { const B = R.C(x - b / 2 + (kh + 0.5) * b / n, y, q + t); o.push(B.glied([[0, h * 28], [0, h * 60]], [6, 5], F.stahlhell, { w: 1.7, glanz: 0.8 }), B.kreis(0, h * 28, 6.5, F.stahldunkel, { w: 1.5 }), B.glied([[-12, h * 62], [12, h * 62]], [9, 9], F.rot, { w: 1.8, glanz: 0.9 })) }
    return o.join("")
}
// Cable tray under the ceiling with cable bundle, drops downwards at ab [[x, y]]
function kabelbahn(R, x0, x1, y, ab = [], farben = ["#C8452E", "#D9A33C", "#3F7FA0", "#4A4640"]) {
    const o = [], q = 0.16; for (const [a, v, k] of ab) o.push(...reihe(k || 3, i => R.linie([[a + (i - 1) * 0.055, y + 0.05, q], [a + (i - 1) * 0.055, v, q]], 3) + R.linie([[a + (i - 1) * 0.055, y + 0.05, q], [a + (i - 1) * 0.055, v, q]], 1.5, farben[i % 4])))
    const r = zufall(6); for (let i = 0; i < 4; i++) { const p = reihe(13, k => R.P(mix(x0, x1, k / 12), y + 0.055 + i * 0.03 + r.um(0.012), q)); o.push(linie(eckig(p, false), 3.2), linie(eckig(p, false), 1.7, farben[i])) }
    o.push(R.kiste({ x: (x0 + x1) / 2, q: 0.04, y, b: x1 - x0, h: 0.05, t: 0.26, farbe: "#A9B4B4", w: 1.4 })); for (let a = x0 + 0.3; a < x1; a += 0.9) o.push(R.linie([[a, y, 0.3], [a, y + 0.2, 0.3], [a, R.H, 0.3]], 1.5)); return o.join("")
}
// Rubber mat with boot prints: the same person always stands here
const matte = (R, x, q, b, t) => { const p = [R.P(x - b / 2, 0, q - t / 2), R.P(x + b / 2, 0, q - t / 2), R.P(x + b / 2, 0, q + t / 2), R.P(x - b / 2, 0, q + t / 2)], o = [voll(p, "#59605E"), linie(eckig(p), 1.6), linie(reihe(9, i => linienzug([R.P(x - b / 2 + b * (i + 1) / 10, 0, q - t / 2 + 0.03), R.P(x - b / 2 + b * (i + 1) / 10, 0, q + t / 2 - 0.03)])).join(""), 0.6, "#8E9692", 0.8)]; for (const k of [-1, 1]) { const S = (u, v) => R.P(x + k * 0.13 + u, 0, q - v); o.push(voll([S(-0.05, -0.17), S(0.05, -0.17), S(0.055, -0.08), S(-0.055, -0.08)], "#B9B49E", 0.9), voll([S(-0.055, -0.04), S(0.055, -0.04), S(0.065 + k * 0.01, 0.1), S(0.03, 0.19), S(-0.03, 0.19), S(-0.065 + k * 0.01, 0.1)], "#B9B49E", 0.9)) } return o.join("") }
const handschuhe = (B, x, y) => B.strich([[x, y + 4], [x, y]], 1.6) + [[-5, -8], [5, 6]].map(([a, d]) => B.teil([[x + a - 4, y, 1], [x + a + 4, y, 1], [x + a + 4.6, y - 14], [x + a + 5, y - 24], [x + a + 1, y - 27], [x + a - 4, y - 24], [x + a - 5, y - 14]], "#D9702E", { w: 1.5 }) + B.striche([[[x + a - 4, y - 5], [x + a + 4, y - 5]], [[x + a - 1.4, y - 20], [x + a - 1.4, y - 25.4]], [[x + a + 1.6, y - 20], [x + a + 1.6, y - 25.4]]], 0.7) + (d ? "" : "")).join("")

// Turbine from the weir: spiral casing from the front, cover with guide vane levers, inlet to the right up to xr
function turbine(R, x, y, q, { gross = 1, xr = null, algen = true, farbe = "#4E8CA6" } = {}) {
    const B = R.C(x, y, q, { gross, w: 2.1 }), o = [], g2 = Math.PI / 180, rad = a => mix(60, 101, 1 - a / 360), auss = reihe(37, i => { const a = i * 10; return [Math.cos((90 + a) * g2) * rad(a), Math.sin((90 + a) * g2) * rad(a)] })
    if (xr !== null) { const k = 0.21 * gross, yy = y + 0.8 * gross, ring = (m, n) => reihe(n, i => R.P(xr, yy + Math.sin(i / n * 6.283) * k * m, q + Math.cos(i / n * 6.283) * k * m)), fl = ring(1.75, 26); o.push(voll(fl, "#8FA0A0"), linie(eckig(fl), 2), form(ring(1.45, 8).map(p => kreisPfad(p[0], p[1], 1.5)).join(""), F.tinte), R.rohr([x + 0.9 * gross, yy, q], [xr, yy, q], k, { farbe, ringe: [[0.55, 0.05]] }), R.rohr([x + 0.86 * gross, yy, q], [x + 0.95 * gross, yy, q], k * 1.32, { farbe: "#8FA0A0", ringe: [[0.5, 0.2]] })) }
    o.push(B.eck([[0, 101], [88, 101], [88, 59], [0, 59]], farbe, { glanz: 0.7 }), B.eck([...auss, [0, 59]], farbe, { tiefe: 9, glanz: 0.7 }))
    // Seams with rivets
    const naht = [], niet = []; for (const a of [28, 68, 110, 152, 196, 242, 290]) { const c = Math.cos((90 + a) * g2), s = Math.sin((90 + a) * g2), r = rad(a); naht.push([[c * 57, s * 57], [c * r, s * r]]); const m = Math.floor((r - 60) / 6); for (let i = 0; i < m; i++) for (const k of [-3, 3]) niet.push([c * (62 + i * 6) - s * k, s * (62 + i * 6) + c * k]) }
    for (const a of [30, 60]) { naht.push([[a, 59], [a, 101]]); for (let i = 0; i < 6; i++) niet.push([a - 3, 63 + i * 7], [a + 3, 63 + i * 7]) }
    o.push(B.striche(naht, 1.1), form(niet.map(p => kreisPfad(...B.P(p[0], p[1]), 1.05 * B.s)).join(""), F.tinte), form(niet.map(p => kreisPfad(...B.P(p[0] - 0.4, p[1] + 0.4), 0.6 * B.s)).join(""), heller(farbe, 0.55)))
    if (algen) { const r = zufall(12); for (const [a, b, l] of [[-70, -40, 26], [-52, -58, 20], [-20, -70, 13], [18, -60, 11], [-84, -4, 24], [46, -38, 16]]) for (const [d, m] of [[-5, 0.62], [0, 1], [4.6, 0.76]]) { const e = b - l * m * 1.15, f = [[a + d, b + 3], [a + d + r.um(1.6), b - l * m * 0.4], [a + d + r.um(1.6), b - l * m * 0.8], [a + d + r.um(1), e]]; o.push(B.strich(f, 3.4), B.strich(f, 1.9, "#7E9A4C"), B.punkt(f[3][0], e, 1.5, F.tinte), B.punkt(f[3][0], e, 0.9, "#7E9A4C")) } }
    // Stay ring with screws, cover, guide vane levers, hub
    o.push(B.kreis(0, 0, 57, "#9FB0B4", { glanz: 0.8, tiefe: 3 }), B.kreis(0, 0, 45, "#3F7088", { w: 1.6, tiefe: 3 }), bolzen(B, kranz(0, 0, 51, 20), 2.2, "#E3EAE6"))
    for (let i = 0; i < 12; i++) { const a = (i * 30 + 8) * g2, c = Math.cos(a), s = Math.sin(a); o.push(B.glied([[c * 40, s * 40], [c * 27 - s * 7, s * 27 + c * 7]], [4.6, 3.4], "#C2A24A", { w: 1.2 })) }
    o.push(bolzen(B, kranz(0, 0, 40, 12).map((p, i) => [Math.cos((i * 30 + 8) * g2) * 40, Math.sin((i * 30 + 8) * g2) * 40]), 1.5), B.kreis(0, 0, 28, "#B9C4C6", { w: 1.6, tiefe: 2 }), B.striche(kranz(0, 0, 26, 8).map(p => [[p[0] * 0.5, p[1] * 0.5], p]), 1), B.kreis(0, 0, 15, "#4A5A62", { w: 1.6, glanz: 0.8 }), bolzen(B, kranz(0, 0, 10.5, 6), 1.5), B.kreis(0, 0, 4.4, F.stahlhell, { w: 1.2 }))
    return o.join("")
}
// Alternator from the front: round housing with vent slits, copper winding, terminal box
function erzeuger(R, x, y, q, gross = 1) {
    const B = R.C(x, y, q, { gross, w: 2 }), g = "#C79A3E"; return B.eck([[-42, -52], [-22, -52], [-18, -34], [-36, -28]], dunkler(g, 0.25)) + B.eck([[42, -52], [22, -52], [18, -34], [36, -28]], dunkler(g, 0.25)) + B.kreis(0, 0, 48, g, { glanz: 0.7, tiefe: 6 }) + B.kreis(0, 0, 37, "#4A4640", { w: 1.6, tiefe: 0 }) + reihe(12, i => { const a = i * Math.PI / 6 + 0.26, c = Math.cos(a), s = Math.sin(a); return B.glied([[c * 32 - s * 5, s * 32 + c * 5], [c * 32 + s * 5, s * 32 - c * 5]], [7, 7], "#C8743A", { w: 1.1 }) }).join("") + B.kreis(0, 0, 25, heller(g, 0.12), { w: 1.5, tiefe: 3 }) + B.striche(reihe(8, i => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return [[c * 16, s * 16], [c * 23, s * 23]] }), 1.8) + bolzen(B, kranz(0, 0, 43, 10), 1.6) + re(B, -17, 46, 34, 17, "#7F9A94", { w: 1.6 }) + bolzen(B, [[-13, 50], [13, 50], [-13, 59], [13, 59]], 1.2) + B.kreis(0, 0, 12, F.stahlhell, { w: 1.5, glanz: 0.8 }) + B.kreis(0, 0, 4, F.stahldunkel, { w: 1.1 })
}
// Illuminated panel: Post 9 in miniature, a light burns in every room
function leuchttafel(R, x, y) {
    const B = R.C(x, y, 0.03), o = [re(B, 0, 0, 118, 74, "#5A4634"), re(B, 4, 4, 110, 66, "#3F5A68", { tiefe: 1.6 }), B.teil([[4, 48], [20, 52], [44, 54], [62, 50], [114, 46, 1], [114, 4, 1], [4, 4, 1]], "#8A6E4C", { w: 1, tiefe: 0 })], r = [[44, 52, 24, 11], [82, 40, 26, 10], [12, 32, 24, 10], [46, 32, 24, 10], [12, 19, 24, 10], [46, 19, 24, 10], [80, 19, 30, 10], [12, 6, 24, 10], [46, 6, 26, 10]]
    for (const [a, b, w, h] of r) o.push(re(B, a - 2, b - 2, w + 4, h + 4, "#FFE08A", { kontur: false, tiefe: 0, strich: 0, korn: false, glanz: 0, o: 0.5 }), re(B, a, b, w, h, "#FFF0A8", { w: 1.2, tiefe: 0, strich: 0, korn: false }))
    o.push(B.striche([[[41, 6], [41, 46]], [[18, 53], [24, 66]], [[30, 54], [24, 66]]], 1.3, F.papier), B.punkt(24, 67, 1.8, F.rot), bolzen(B, [[2, 2], [116, 2], [2, 72], [116, 72]], 1.3, "#E4C67A")); return o.join("")
}

function generatorLeer(R) {
    const o = [schale(R, { wand: "#A49C90", boden: "#978E80", alt: 1, hell: 0.3, saat: 5 })]
    o.push(haengelampe(R, 0.7, 1.2, 2.05, { an: false, art: "birne" }), strippe(R, [[-2.6, 2.7, 0], [-1.4, 2.3, 0], [-0.4, 2.6, 0], [0.7, 2.9, 0.4]], 1.4), fleck(R, 1.6, 1.4, 0.7, 1.1, "#4A4038", 0.5, 4))
    const B = R.C(-0.2, 0, 1.3); o.push(fleck(R, -0.2, 1.3, 0.7, 0.6), B.glied([[-34, 0], [-14, 74]], [7, 7], "#8E6A46"), B.glied([[34, 0], [14, 74]], [7, 7], "#8E6A46"), B.glied([[-25, 30], [25, 30]], [5, 5], "#7A5A3C"), re(B, -26, 72, 52, 8, "#9A7147"), B.teil([[-20, 80, 1], [-22, 94], [-14, 104], [8, 104], [16, 94], [14, 80, 1]], "#6E8A84", { rost: 0.4 }), B.striche([[[-10, 103], [-10, 81]], [[0, 104], [0, 81]]], 1.2), B.kreis(20, 91, 6, F.stahl), B.strich([[20, 91], [40, 91], [40, 72, 1]], 5.4), B.strich([[20, 91], [40, 91], [40, 72, 1]], 2.6, F.stahlhell), B.glied([[40, 76], [40, 60]], [6, 6], F.holz, { w: 1.6 }))
    o.push(R.linie([[-0.3, 0.86, 1.3], [-1.2, 0.02, 1.4], [-2.1, 0.02, 1.0]], 2), kanister(R.C(1.9, 0, 0.7), 0, 0, 40, "#8C7A5C"), re(R.C(2.35, 0, 0.6), -14, 0, 28, 18, "#8E6A46"))
    return o.join("")
}
// Exhaust pipe from an engine's manifold through the ceiling
const auspuff = (R, x, q, g, y) => leitung(R, [[x + 0.56 * g, y + 0.86 * g], [x + 0.56 * g, R.H]], { d: 0.13, farbe: "#95735A", q, schellen: 0.8 })

// 1: a tractor engine on wooden planks, it smokes and shakes
function generator1(R) {
    const o = [schale(R, { wand: "#B4AA94", boden: "#A09682", alt: 0.52, hell: 0.4, saat: 5 }), dunkel(R, 0.06), kegel(R, 1.62, 2.3, 1.1, { weit: 1.15, o: 0.34, farbe: "#FFDF94" })]
    // Board with three terminals, patched wire
    o.push(strippe(R, [[-1.9, 2.0, 0.03], [-1.5, 2.62, 0.05], [-0.2, 2.72, 0.1], [1.62, 2.78, 1.1]], 1.8), R.kiste({ x: -1.95, q: 0, y: 1.3, b: 0.74, h: 0.8, t: 0.12, farbe: "#9A7147", auf: (E, i, [l, h]) => i ? "" : [0, 1, 2].map(k => { const u = l * (0.2 + k * 0.3), p = E(u, h * 0.72), c = E(u, h * 0.3); return linie(linienzug([p, c]), 4) + linie(linienzug([p, c]), 2, [F.rot, F.ocker, "#4F7A78"][k]) + form(kreisPfad(p[0], p[1], 4.8), "#F4EEDB") + linie(kreisPfad(p[0], p[1], 4.8), 1.3) + form(kreisPfad(p[0], p[1], 1.4), F.tinte) + form(kreisPfad(c[0], c[1], 3), "#C2873C") + linie(kreisPfad(c[0], c[1], 3), 1.1) }).join("") }))
    o.push(haengelampe(R, 1.62, 1.1, 2.3, { art: "birne", gross: 1.35 }), haengelampe(R, -1.1, 1.0, 2.5, { art: "birne", an: false }))
    // Barrel with funnel, crate full of bottles: everything that burns
    const mx = 0.1, mq = 1.15, g = 1.3, my = 0.13
    o.push(fleck(R, -1.6, 0.6, 0.5, 0.6), fass3(R, { x: -1.62, q: 0.3, farbe: "#7F8E94" })); const T = R.C(-1.62, 0.86, 0.58); o.push(re(T, -3, 0, 6, 8, F.stahl, { w: 1.3 }), T.eck([[-15, 24], [15, 24], [4, 8], [-4, 8]], "#B9C4C2", { glanz: 0.8 }), T.kreis(0, 24, 15, "#5E6C70", { ry: 3, w: 1.4, tiefe: 0 }))
    o.push(auspuff(R, mx, mq, g, my))
    // Planks lengthwise and crosswise
    o.push(fleck(R, mx + 0.1, mq + 0.05, 1.5, 0.9), ...[-0.78, 0.0, 0.72].map(a => R.kiste({ x: mx + a, q: mq - 0.4, b: 0.24, h: 0.07, t: 0.9, farbe: "#7E5C3C" })), R.kiste({ x: mx, q: mq - 0.3, y: 0.07, b: 2.3, h: 0.07, t: 0.3, farbe: "#A67C4C" }), R.kiste({ x: mx + 0.04, q: mq + 0.04, y: 0.07, b: 2.36, h: 0.08, t: 0.32, farbe: "#B98A55", auf: (E, i, [l, h]) => i ? "" : linie(linienzug([E(0.02, h * 0.55), E(l - 0.02, h * 0.45)]), 0.7) + form([0.12, 0.5, l - 0.5, l - 0.12].map(u => kreisPfad(...E(u, h * 0.5), 1.3)).join(""), F.tinte) }))
    o.push(motor(R, mx, mq, { gross: g, y: my, rost: 0.5 }), fleck(R, 1.95, 1.4, 0.5, 0.5), dynamo(R, 1.95, 1.35), riemen(R, [mx, mq, my, g], [1.95, 1.35, 0]))
    // leaking clamp: black smoke
    const s = R.P(mx + 0.56 * g + 0.06, my + 0.98 * g, mq); o.push(qualm(s[0], s[1], 58, { dx: 26, r1: 10, farbe: "#7E7A72", saat: 3 }))
    o.push(kabelweg(R, [[2.6, 0.92], [2.6, R.H]], "#4A4640", 1.6), strippe(R, [[1.95, 0.5, 1.35], [2.6, 0.94, 0.03]], 1.6)); const K = R.C(-1.62, 0, 1.95, { gross: 1.25 }); o.push(fleck(R, -1.62, 2, 0.6, 0.5), ...[[-19, 24, "#8FA77E"], [-9, 28, "#C98A3C"], [1, 23, "#B9C9BE"], [10, 27, "#A9713C"], [19, 24, "#7FA7A0"]].map(([a, h, f]) => flasche(K, a, 4, h, f)), re(K, -25, 0, 50, 15, "#A67A48"), K.striche([[[-25, 7.5], [25, 7.5]]], 1.1), bolzen(K, [[-22, 3.6], [22, 3.6], [-22, 11.4], [22, 11.4]], 1.1))
    o.push(kanister(R.C(-0.92, 0, 2.2), 0, 0, 38), kanister(R.C(-2.3, 0, 1.3), 0, 0, 40, "#7C8C58"), fleck(R, 1.0, 2.25, 0.55, 0.6, "#3A332C", 0.55, 4), eimer(R.C(0.98, 0, 2.1), 0, 0, 18, "#8C989A", "#3A332C"), kruemel(R, 0.3, 2.2, 3.2, 0.7, 14, "#8E8472", 6))
    return o.join("")
}
// 2: two engines that take turns, four lamps on one wire
function generator2(R) {
    const o = [schale(R, { wand: "#C6BE9E", boden: "#ABA48E", alt: 0.45, hell: 0.5, saat: 5 })], g = 1.12, y = 0.14, L4 = [-2.1, -0.55, 0.8, 2.42]
    for (const a of L4) o.push(kegel(R, a, 2.3, 1.1, { weit: 0.75, o: 0.25 }))
    o.push(umschalter(R, 0.02, 1.36), uhr(R.C(-1.4, 1.95), 0, 0, 12), handschuhe(R.C(1.0, 1.9, 0.03), 0, 0), kabelweg(R, [[0.02, 1.92], [0.02, 2.62]], "#4A4640", 2.4))
    const M = [[-1.62, 1.0, "#B5522A", true], [1.32, 1.0, "#3F7F98", false]]
    o.push(fass3(R, { x: -0.1, q: 0.12, r: 0.24, h: 0.7, farbe: "#A7553A" }))
    for (const [x, q, f, an] of M) {
        o.push(auspuff(R, x, q, g, y), fleck(R, x + 0.2, q + 0.1, 1.3, 0.8), R.kiste({ x: x + 0.02, q: q - 0.36, b: 1.9, h: y, t: 0.7, farbe: "#B9B3A0", deckel: "#CFC9B6", auf: (E, i, [l]) => i ? "" : form([0.14, l - 0.14].map(u => kreisPfad(...E(u, 0.07), 1.6)).join(""), F.tinte) }), motor(R, x, q, { farbe: f, laeuft: an, gross: g, y, rost: an ? 0.3 : 0 }))
        const dx = x + 1.27; o.push(dynamo(R, dx, q + 0.5, { farbe: an ? "#7C8C58" : "#4F7A78" }), riemen(R, [x, q, y, g], [dx, q + 0.5, 0]))
    }
    // One is running and smokes from the pipe, the cat sleeps on the other
    o.push(R.linie([[-0.36, 0.5, 1.5], [-0.28, 1.0, 0.3], [-0.32, 1.12, 0.05]], 3.4), R.linie([[-0.36, 0.5, 1.5], [-0.28, 1.0, 0.3], [-0.32, 1.12, 0.05]], 1.7, "#C8452E"), R.linie([[2.6, 0.5, 1.5], [2.86, 0.7, 0.8], [2.86, 1.06, 0.05], [0.4, 1.06, 0.05]], 3.4), R.linie([[2.6, 0.5, 1.5], [2.86, 0.7, 0.8], [2.86, 1.06, 0.05], [0.4, 1.06, 0.05]], 1.7, "#3F7FA0"), katze(R.C(1.22, y + 0.78 * g, 1.0, { gross: 1.35, w: 1.6 }), "schlaf"))
    o.push(girlande(R, L4, 2.3, 1.1, 1.25)); for (const a of L4) { const Z = R.C(a, 2.3, 1.1); o.push(Z.striche([[[-22, 6], [-25, 0], [-22, -6]], [[22, 6], [25, 0], [22, -6]]], 1.1, "#C98A2A")) }
    o.push(kanister(R.C(-2.55, 0, 2.2), 0, 0, 38), kanister(R.C(-2.2, 0, 2.3), 0, 0, 38, "#7C8C58"), fleck(R, 0.7, 2.3, 0.3, 0.3, "#4A4038", 0.4, 4)); const S = R.C(0.42, 0, 2.2); o.push(re(S, -18, 0, 36, 16, F.rot, { glanz: 0.6 }), re(S, -18, 11, 36, 5, dunkler(F.rot, 0.15)), S.strich([[-8, 16], [-7, 23], [7, 23], [8, 16]], 2.4), re(S, -4, 9, 8, 4, F.stahlhell, { w: 1.1 }))
    return o.join("")
}
// 3: switchboard with fuses and the lever
function generator3(R) {
    const o = [schale(R, { wand: "#CBD0B6", sockel: "#CF9F40", sockelH: 0.55, boden: "#A9A896", alt: 0.2, saat: 6 })], g = 1.02, y = 0.14
    o.push(kegel(R, -1.25, 2.5, 1.1, { weit: 1.7, o: 0.36 }), kegel(R, 1.12, 2.5, 1.1, { weit: 1.2, o: 0.24 }), kabelbahn(R, -2.6, 2.9, 2.62, [[-2.15, 2.2, 3], [-1.35, 2.2, 4], [-0.6, 2.2, 3]]))
    o.push(fleck(R, -1.35, 0.5, 1.5, 0.6), schaltwand(R, -1.36, 0.05, { b: 2.5, h: 2.05 }), strippe(R, [[-0.1, 0.42, 0.3], [0.5, 0.2, 0.5]], 3.4, "#C8452E", 0.16), handschuhe(R.C(0.13, 1.72, 0.03), 0, 0), re(R.C(0.42, 1.36, 0.03), -14, 0, 28, 38, "#F1E7CE", { w: 1.3 }), R.C(0.42, 1.36, 0.03).striche([[[-10, 32], [10, 32]], [[-10, 27], [6, 27]], [[-10, 22], [9, 22]], [[-10, 17], [3, 17]], [[-10, 7], [-4, 7], [-4, 11], [4, 11], [4, 7], [10, 7]]], 0.8))
    for (const [x, q, f] of [[1.28, 0.42, "#3F7F98"], [1.9, 1.62, "#B5522A"]]) o.push(auspuff(R, x, q, g, y), fleck(R, x + 0.1, q + 0.1, 1.1, 0.7), R.kiste({ x: x + 0.02, q: q - 0.34, b: 1.76, h: y, t: 0.64, farbe: "#B9B3A0", deckel: "#CFC9B6" }), motor(R, x, q, { farbe: f, gross: g, y, rost: 0 }))
    o.push(haengelampe(R, -1.25, 1.2, 2.5, { farbe: "#C79A42", gross: 1.45 }), haengelampe(R, 1.12, 1.2, 2.5, { farbe: "#C79A42", gross: 1.25 }))
    // Mat in front of the lever, yellow line before it
    const li = [R.P(-2.72, 0, 1.68), R.P(0.36, 0, 1.68), R.P(0.36, 0, 1.94), R.P(-2.72, 0, 1.94)]; o.push(voll(li, F.ocker), linie(eckig(li), 1.1), matte(R, -0.53, 1.12, 0.76, 0.78), kanister(R.C(0.62, 0, 2.3), 0, 0, 36), katze(R.C(-2.25, 0, 2.3), "sitz"))
    return o.join("")
}
// 4: the turbine from the weir, everything brightly lit
function generator4(R) {
    const o = [schale(R, { wand: "#DCE3D2", sockel: "#6FA3B0", sockelH: 0.6, boden: "#BFC8BC", bodenArt: "kacheln", bodenS: 0.75, alt: 0.06, saat: 7 })]
    for (const a of [-2.0, -0.2, 1.5]) o.push(kegel(R, a, 2.62, 1.1, { weit: 1.15, o: 0.34, farbe: "#FFF0B0" }))
    o.push(kabelbahn(R, -2.8, 2.9, 2.74, [[-2.45, 2.2, 3], [-1.7, 2.2, 3]]), schaltwand(R, -2.1, 0.05, { b: 1.6, h: 2.0, felder: ["sicherungen", "hebel"], farbe: "#6E9490" }), leuchttafel(R, -1.16, 1.72))
    const x = 1.3, y = 1.2, q = 1.25
    // Foundation and supports, inlet through the right wall, turbine
    o.push(fleck(R, x - 0.2, q + 0.1, 2.0, 1.0), R.kiste({ x: x, q: q - 0.4, b: 2.1, h: 0.24, t: 0.8, farbe: "#C2BCA8", deckel: "#D8D2BE", auf: (E, i, [l, h]) => i ? "" : linie(linienzug([E(0.02, h * 0.5), E(l - 0.02, h * 0.5)]), 0.7, F.tinte, 0.6) + form([0.12, 0.5, l - 0.5, l - 0.12].map(u => kreisPfad(...E(u, h * 0.75), 1.6)).join(""), F.tinte) }))
    const S = R.C(x, 0.24, q); o.push(...[-1, 1].map(k => S.eck([[k * 66, 0], [k * 30, 0], [k * 36, 34], [k * 54, 48]], "#4A5A62")), bolzen(S, [[-58, 4], [-38, 4], [38, 4], [58, 4]], 2))
    o.push(R.kiste({ x: -0.62, q: q - 0.3, b: 1.2, h: 0.24, t: 0.7, farbe: "#C2BCA8", deckel: "#D8D2BE" }), erzeuger(R, -0.62, 0.77, q + 0.05, 1.0))
    o.push(turbine(R, x, y, q, { xr: R.B }))
    const T = R.C(x, y, q), G = R.C(-0.62, 0.77, q + 0.05), rm = (a, b) => linienzug([a, b]), d = rm(T.P(-2, 15), G.P(-1, 12)) + rm(T.P(-1, -15), G.P(1, -12)); o.push(linie(d, 5), linie(d, 2.4, "#9A7450"))
    // thick leads from the terminal box to the switchboard
    for (const [i, f] of ["#C8452E", "#D9A33C", "#3F7FA0"].entries()) { const p = [G.P(-9 + i * 9, 63), G.P(-12 + i * 9, 80 + i * 3), G.P(-46, 84 + i * 5), G.P(-60, 80 + i * 5)]; const s = B0.glatt(p, false, 3); o.push(linie(eckig(s, false), 3.6), linie(eckig(s, false), 1.9, f)) }
    o.push(handrad(R.C(2.62, 1.62, q + 0.35, { w: 1.6 }), 0, 0, 15, F.rot), R.linie([[2.62, 1.8, q + 0.3], [2.62, 1.66, q + 0.3]], 4), manometer(R.C(2.3, 2.42, q), 0, 0, 10, 60), R.linie([[2.3, 2.22, q], [2.3, 2.32, q]], 4))
    for (const a of [-2.0, -0.2, 1.5]) o.push(haengelampe(R, a, 1.1, 2.62, { farbe: "#E0A03A", gross: 1.35 }))
    // Dripping water into the channel, railing
    const w = klecks(zufall(4), ...R.P(0.75, 0, 2.3), 34, 5, 0.18, 14); o.push(voll(w, "#8FC2CC"), linie(eckig(w), 1.1), R.C(0.75, 0, 2.3).striche([[[-24, 0], [-6, 1]], [[4, -2], [22, -1]]], 1, "#EAF6F2"), T.striche([[[-38, -78], [-38, -86]], [[-38, -92], [-38, -97]]], 1.8, "#5FA6B8"))
    const Ge = (a, b) => R.linie([[a, 0.74, 2.45], [b, 0.74, 2.45]], 5.4) + R.linie([[a, 0.74, 2.45], [b, 0.74, 2.45]], 2.6, F.ockerhell) + [a, b].map(u => R.kiste({ x: u, q: 2.4, b: 0.07, h: 0.76, t: 0.07, farbe: F.ocker, w: 1.6 })).join(""); o.push(Ge(1.55, 2.6))
    return o.join("")
}
// 5: the resting core in its lead casing
function generator5(R) {
    const glut = "#7FE8DA", x = 0.05, q = 1.3, o = [schale(R, { wand: "#B9CBC6", sockel: "#3F5F66", sockelH: 0.6, boden: "#A9B7B0", bodenArt: "kacheln", bodenS: 0.6, alt: 0.04, saat: 7 })]
    o.push(beschnitten(wandfeld(R), [2.5, 1.85, 1.3].map((s, i) => form(kreisPfad(...R.P(x, 1.3, 0), s * 56, s * 50), glut, [0.15, 0.24, 0.34][i])).join("")) + beschnitten(bodenfeld(R), [1.7, 1.25].map((s, i) => form(kreisPfad(...R.P(x, 0, q + 0.4), s * 70, s * 15), glut, [0.3, 0.4][i])).join("")))
    o.push(kabelbahn(R, -2.9, 2.95, 2.74, [[-2.5, 2.2, 3], [-1.7, 2.2, 3]]), schaltwand(R, -2.12, 0.05, { b: 1.6, h: 2.0, felder: ["uhren", "hebel"], farbe: "#5F8488", glut: "#7FF0E0" }))
    // Turbine stands still in the background
    o.push(fleck(R, 2.05, 0.7, 1.0, 0.7), R.kiste({ x: 2.1, q: 0.3, b: 1.5, h: 0.2, t: 0.6, farbe: "#A9B0A6", deckel: "#C2C8BC" }), ...(S => [-1, 1].map(k => S.eck([[k * 66, 0], [k * 26, 0], [k * 32, 36], [k * 56, 54]], "#4A5A62")))(R.C(2.1, 0.2, 0.6, { gross: 0.76 })), turbine(R, 2.1, 0.92, 0.6, { gross: 0.76, xr: R.B, algen: false, farbe: "#5E94A6" }))
    for (const k of [-1, 1]) o.push(leitung(R, [[x + k * 0.44, 2.74], [x + k * 0.44, 2.06]], { d: 0.13, farbe: k < 0 ? "#C2873C" : "#A9B6B8", q: 1.1, schellen: 0.4 }))
    // Casing of lead rings, plinth, dome
    const P = (g, yy, r) => R.P(x + Math.cos(g) * r, yy, q + Math.sin(g) * r), blei = "#93A1A8"
    o.push(fleck(R, x, q + 0.05, 1.3, 1.15, "#1F6F6A", 0.4), R.rohr([x, 0, q], [x, 0.2, q], 1.02, { farbe: "#5E6C72", n: 30 }))
    for (const [a, b, r, f] of [[0.2, 0.62, 0.8, blei], [0.62, 1.62, 0.74, heller(blei, 0.08)], [1.62, 1.98, 0.8, blei]]) o.push(R.rohr([x, a, q], [x, b, q], r, { farbe: f, n: 30 }))
    o.push(R.rohr([x, 1.98, q], [x, 2.14, q], 0.62, { r1: 0.34, farbe: "#A9B6B8", n: 28 }), R.rohr([x, 2.14, q], [x, 2.24, q], 0.2, { farbe: "#5E6C72", n: 20 }))
    // Joints of the lead bricks, screws
    let fu = ""; const bz = []; for (let i = 0; i <= 12; i++) { const g = Math.PI * i / 12; if (i % 2 === 0) fu += linienzug([P(g, 0.41, 0.8), P(g, 0.6, 0.8)]) + linienzug([P(g, 1.8, 0.8), P(g, 1.96, 0.8)]); else fu += linienzug([P(g, 0.22, 0.8), P(g, 0.41, 0.8)]) + linienzug([P(g, 1.64, 0.8), P(g, 1.8, 0.8)]) } fu += [0.41, 1.8].map(v => linienzug(reihe(19, i => P(Math.PI * i / 18, v, 0.8)))).join(""); for (let i = 0; i < 13; i++) bz.push(P(Math.PI * (i + 0.5) / 13, 0.1, 1.02)); o.push(linie(fu, 0.9, F.tinte, 0.8), form(bz.map(p => kreisPfad(p[0], p[1], 2.3)).join(""), F.tinte), form(bz.map(p => kreisPfad(p[0] - 0.3, p[1] - 0.3, 1.4)).join(""), F.stahlhell))
    // Eye
    const B = R.C(x, 1.12, q + 0.75); o.push(form(kreisPfad(...B.P(0, 0), 46 * B.s), glut, 0.35), B.kreis(0, 0, 38, "#5A6C70", { w: 2.4, glanz: 0.7 }), bolzen(B, kranz(0, 0, 33, 14), 2, "#C9D6D4"), B.kreis(0, 0, 27.5, glut, { w: 2, tiefe: 0, korn: false }), B.kreis(0, 0, 19, "#C9FFF4", { kontur: false, tiefe: 0, korn: false }), B.kreis(0, 0, 9.5, "#FFFFFF", { kontur: false, tiefe: 0, korn: false }), linie([13, 22].map(r => kreisPfad(...B.P(0, 0), r * B.s, r * B.s * 0.42)).join(""), 1.2, "#2E9C9A"), B.striche([[[-27, 0], [27, 0]], [[0, -27], [0, 27]]], 3.2), B.striche([[[-27, 0], [27, 0]], [[0, -27], [0, 27]]], 1.2, "#8FA0A4"))
    for (const k of [-1, 1]) { const H = B.eck([[k * 47, -28], [k * 61, -26], [k * 61, 30], [k * 47, 30]], F.ocker, { w: 1.6 }); o.push(H, B.striche([0, 1, 2, 3].map(i => [[k * 47.6, -22 + i * 13], [k * 60.4, -12 + i * 13]]), 3.6)) }
    const Z = R.C(x, 1.78, q + 0.8); o.push(Z.eck([[-11, -8], [11, -8], [0, 10]], F.ocker, { w: 1.5, tiefe: 0 }), Z.punkt(0, -2.4, 1.5), form([90, 210, 330].map(a => { const c = Z.P(0, -2.4), g = a * Math.PI / 180, r = 5 * Z.s, u = g - 0.5, v = g + 0.5; return eckig([[c[0] + Math.cos(u) * 1.8, c[1] - Math.sin(u) * 1.8], [c[0] + Math.cos(u) * r, c[1] - Math.sin(u) * r], [c[0] + Math.cos(v) * r, c[1] - Math.sin(v) * r], [c[0] + Math.cos(v) * 1.8, c[1] - Math.sin(v) * 1.8]]) }).join(""), F.tinte))
    // Ear defenders that nobody needs any more; barrier and cat
    const O = R.C(-1.12, 1.86, 0.03); o.push(O.strich([[0, 8], [0, 2]], 2), O.strich([[-10, -14], [-10, -2], [0, 4], [10, -2], [10, -14]], 4), O.strich([[-10, -14], [-10, -2], [0, 4], [10, -2], [10, -14]], 1.6, F.ocker), O.kreis(-10, -17, 5.6, F.rot, { ry: 7, w: 1.5 }), O.kreis(10, -17, 5.6, F.rot, { ry: 7, w: 1.5 }))
    for (const a of [-1.25, 1.35]) o.push(R.kiste({ x: a, q: 2.36, b: 0.08, h: 0.66, t: 0.08, farbe: F.ocker, w: 1.6 }))
    for (const v of [0.34, 0.62]) o.push(R.linie([[-1.25, v, 2.42], [1.35, v, 2.42]], v > 0.5 ? 5.6 : 4), R.linie([[-1.25, v, 2.42], [1.35, v, 2.42]], v > 0.5 ? 2.8 : 1.7, F.ockerhell))
    o.push(katze(R.C(2.2, 0, 2.25, { gross: 1.1 }), "sitz"))
    return o.join("")
}
export function generator(R, n) { return [generatorLeer, generator1, generator2, generator3, generator4, generator5][n](R) }

// ---- Forge

// Fire of tongues in four layers, red outside, almost white inside. y = foot, b width, h height (cm)
const ROTGLUT = [["#CF4526", 1, 1], ["#EE8A34", 0.8, 0.8], ["#FAD06A", 0.58, 0.58], ["#FFF8DC", 0.34, 0.36]]
const WEISSGLUT = [["#EFA83E", 1, 1], ["#FCE08C", 0.88, 0.9], ["#FFF7D6", 0.72, 0.78], ["#FFFFFF", 0.5, 0.6]]
function lohe(B, x, y, b, h, { saat = 1, farben = ROTGLUT, n = 6, rand = "#7A2616" } = {}) {
    const r = zufall(saat * 71 + 3), zungen = reihe(n, i => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; return [u, r.von(0.82, 1.05) * (1 - Math.abs(u) ** 1.6 * 0.6) * (i % 2 ? 0.8 : 1), r.um(0.14), r.von(0.9, 1.15)] })
    return farben.map(([f, kb, kh], l) => {
        const d = zungen.map(([u, hh, nei, br]) => { const c = x + u * b * 0.37 * kb, w = b / n * 1.5 * br * kb, H1 = h * hh * kh, s = nei * h * 0.5 - u * b * 0.07; return eckig(B.G([[c - w * 0.5, y, 1], [c - w * 0.62, y + H1 * 0.26], [c - w * 0.14 + s * 0.3, y + H1 * 0.6], [c + s, y + H1, 1], [c + w * 0.26 + s * 0.5, y + H1 * 0.56], [c + w * 0.62, y + H1 * 0.24], [c + w * 0.5, y, 1]], true, 2.5)) }).join("")
        return (l ? "" : linie(d, 3.2, rand)) + form(d, f)
    }).join("")
}
// Flying sparks: yellow dots and short strokes
const funken = (B, x, y, b, h, n, saat = 1) => { const r = zufall(saat * 37 + 11), p = reihe(n, () => { const t = r(); return [x + r.um(b / 2) * (0.5 + t * 0.6), y + t * h, r.von(0.8, 1.6)] }); return form(p.map(k => kreisPfad(...B.P(k[0], k[1]), (k[2] + 0.7) * B.s)).join(""), "#B5421F") + form(p.map(k => kreisPfad(...B.P(k[0], k[1]), k[2] * B.s)).join(""), "#FFD56E") }
// Coal bed: individual lumps, hitze 0 (cold) to 1
function glutbett(B, x, y, b, h, { saat = 1, hitze = 0.7, n = 26, s = 5 } = {}) {
    const r = zufall(saat * 13 + 1); return reihe(n, i => { const u = ((i * 0.618) % 1) * 2 - 1 + r.um(0.08), v = r() * (1 - u * u) * h, t = r(), f = t < hitze * 0.34 ? "#FFD673" : t < hitze * 0.72 ? "#F0812F" : t < hitze ? "#C4401F" : r.aus(["#5E504A", "#4A403C", "#736259"]), p = klecks(r, ...B.P(x + u * b / 2, y + v), s * B.s * r.von(0.75, 1.15), s * B.s * r.von(0.55, 0.85), 0.2, 6, 1); return [v, voll(p, f) + linie(eckig(p), 1.1)] }).sort((a, c) => c[0] - a[0]).map(k => k[1]).join("")
}
// Glow of the fire: two flat tones with a calm edge on back wall and floor
const schein = (R, x, y, rx, ry, { farbe = "#FFB45A", hell = "#FFD07A", o = 0.26, boden = 1.3, ab = 0 } = {}) => { const g = R.P(x, y, 0), p = R.P(x, 0, 1.5), E = (k, m) => voll(klecks(zufall(9), g[0], g[1], rx * k * 56, ry * k * 56, 0.035, 30), m, o), D = (k, m) => voll(klecks(zufall(4), p[0], p[1], boden * k * 64, k * 21, 0.05, 26), m, o); return beschnitten(wandfeld(R, ab), E(1, farbe) + E(0.66, hell)) + beschnitten(bodenfeld(R), D(1, farbe) + D(0.62, hell)) }

// Forge hearth: brick hearth with hood. stufe 1 to 4: from the patched fireplace to the clean hearth. feuer: "glut" | "lohe" | "klein"
function esse(R, x, q, { stufe = 1, feuer = "glut" } = {}) {
    const zf = ["", "#94604C", "#A8573C", "#A8573C", "#B4674C"][stufe], o = [fleck(R, x + 0.05, q + 0.95, 0.95, 0.5)]
    o.push(R.kiste({ x, q, b: 1.5, h: 0.76, t: 0.9, farbe: zf, deckel: "#5E5650", auf: (E, i, [l, h]) => {
        if (i === 4) return ""; let s = B0.ziegel([E, l, h], zufall(5 + i), R.M.ton(zf, i === 0 ? 0.3 : 0), 0.3, { l: 0.24, h: 0.1 }); if (i) return s
        if (stufe === 1) for (const [a, b] of [[0.12, 0.5], [1.2, 0.2], [0.24, 0.1], [1.08, 0.6]]) s += voll([E(a, b), E(a + 0.2, b), E(a + 0.21, b + 0.09), E(a + 0.01, b + 0.1)], "#5A463C") + linie(linienzug([E(a, b + 0.1), E(a, b), E(a + 0.2, b)]), 1.2)
        // Ash pit with vault and grate
        const g = reihe(9, k => { const w = Math.PI * k / 8; return [0.75 - Math.cos(w) * 0.25, 0.26 + Math.sin(w) * 0.17] }), p = [E(0.5, 0), ...g.map(v => E(...v)), E(1, 0)], aussen = g.map(([a, b]) => E(0.75 + (a - 0.75) * 1.36, 0.26 + (b - 0.26) * 1.44))
        s += voll([E(0.41, 0), ...aussen, E(1.09, 0)], heller(R.M.ton(zf, 0.3), 0.12)) + linie(g.map((v, k) => linienzug([E(...v), aussen[k]])).join("") + eckig([E(0.41, 0), ...aussen, E(1.09, 0)], false), 1.1) + voll(p, "#42362F") + voll([E(0.53, 0), E(0.97, 0), E(0.94, 0.12), E(0.8, 0.2), E(0.66, 0.17), E(0.55, 0.09)], stufe === 1 ? "#C65A2A" : "#E8883A") + voll([E(0.6, 0), E(0.9, 0), E(0.84, 0.09), E(0.68, 0.1)], stufe === 1 ? "#EFA04A" : "#FFD98A")
        s += linie([0.58, 0.67, 0.75, 0.83, 0.92].map(a => linienzug([E(a, 0), E(a, 0.36 - Math.abs(a - 0.75) * 0.5)])).join(""), 1.7) + linie(eckig(p, false), 1.7)
        if (stufe > 1) for (const a of [0, l - 0.09]) s += feld(E, a, 0, a + 0.09, h, "#6E7A7C", 1.2) + form([0.08, 0.3, 0.52, h - 0.06].map(v => kreisPfad(...E(a + 0.045, v), 1.4)).join(""), F.tinte)
        return s
    } }))
    // Hearth plate: first loose stones, later an iron rim
    if (stufe > 1) o.push(R.kiste({ x, q: q - 0.02, y: 0.76, b: 1.6, h: 0.06, t: 0.98, farbe: "#7F8C8E", deckel: "#4E4A46", w: 1.6, auf: (E, i, [l, h]) => i ? "" : form(reihe(8, k => kreisPfad(...E(0.1 + k * (l - 0.2) / 7, h / 2), 1.1)).join(""), F.tinte) }))
    else o.push(...[[-0.6, 0.3, 0.26], [0.52, 0.24, 0.28], [0.6, 0.72, 0.24], [-0.64, 0.74, 0.22]].map(([a, t, b]) => R.kiste({ x: x + a, q: q + t, y: 0.76, b, h: 0.09, t: 0.14, farbe: "#A2624C", w: 1.4 })))
    const y = stufe > 1 ? 0.83 : 0.78, B = R.C(x, y, q + 0.5)
    // Hood: underside, then fire, then front
    const h0 = 1.72, k = (a, v, qq) => R.P(x + a, v, q + qq), hf = ["", "#8E867C", "#87918F", "#87918F", "#7FA3A2"][stufe], rost = [0, 0.7, 0.4, 0.25, 0][stufe]
    o.push(voll([k(-0.82, h0, 0.95), k(0.82, h0, 0.95), k(0.82, h0, 0), k(-0.82, h0, 0)], "#3E3833"))
    if (feuer === "glut") o.push(form(kreisPfad(...B.P(0, 10), 52 * B.s, 24 * B.s), "#FF9A4A", 0.4), lohe(B, 2, 9, 46, 26, { n: 4, saat: 8 }), glutbett(B, 0, 1, 96, 14, { hitze: 0.8, n: 40, saat: 3 }))
    else if (feuer === "lohe") o.push(form(kreisPfad(...B.P(0, 36), 62 * B.s, 54 * B.s), "#FFD98A", 0.42), lohe(B, 0, 6, 98, 96, { n: 8, saat: 5 }), funken(B, 4, 40, 100, 56, 15, 4), glutbett(B, 0, 0, 108, 12, { hitze: 0.95, n: 36, saat: 6 }))
    else o.push(form(kreisPfad(...B.P(0, 16), 46 * B.s, 30 * B.s), "#FFD98A", 0.4), lohe(B, 0, 6, 60, 46, { n: 5, saat: 12 }), glutbett(B, 0, 0, 84, 9, { hitze: 0.85, n: 26, saat: 6 }))
    // Iron in the fire
    o.push(B.glied([[30, 12], stufe === 4 ? [62, 20] : [80, 30]], [3.6, 3.6], F.stahl, { w: 1.5 }), B.glied([[12, 7], [32, 13]], [4.4, 3.8], feuer === "glut" ? "#F59A46" : "#FFF0B8", { w: 1.3, tiefe: 0, tinte: "#A8431F" }))
    const vorn = [k(-0.82, h0, 0.95), k(0.82, h0, 0.95), k(0.3, 2.5, 0.6), k(-0.3, 2.5, 0.6)], M = (u, v) => { const a = [mix(vorn[0][0], vorn[1][0], u), vorn[0][1]], b = [mix(vorn[3][0], vorn[2][0], u), vorn[3][1]]; return [mix(a[0], b[0], v), mix(a[1], b[1], v)] }
    o.push(B0.teil(R.M, vorn, hf, { w: 2.2, rost, tiefe: 6 }), R.kiste({ x, q: q + 0.05, y: 2.5, b: 0.6, h: R.H - 2.5, t: 0.55, farbe: dunkler(hf, 0.06), rost: rost * 0.8, auf: (E, i, [l, h]) => i ? "" : linie(linienzug([E(0, h * 0.2), E(l, h * 0.2)]), 1) + form([0.08, 0.3, l - 0.08].map(u => kreisPfad(...E(u, h * 0.1), 1.2)).join(""), F.tinte) }))
    const rand = [M(0, 0), M(1, 0), M(0.97, 0.13), M(0.03, 0.13)]
    if (stufe === 4) o.push(voll(rand, "#D9A33C"), linie(eckig(rand), 1.5)); else o.push(voll(rand, F.tinte, 0.22), linie(linienzug([M(0.03, 0.13), M(0.97, 0.13)]), 1.4))
    o.push(linie(linienzug([M(0.5, 0.13), M(0.5, 1)]), 0.9), form([0.07, 0.21, 0.35, 0.5, 0.65, 0.79, 0.93].map(u => kreisPfad(...M(u, 0.065), 1.2)).join("") + [0.3, 0.5, 0.7, 0.9].map(v => kreisPfad(...M(0.52, v), 0.9) + kreisPfad(...M(0.48, v), 0.9)).join(""), F.tinte))
    if (stufe > 1 && stufe < 4) { const p = [M(0.6, 0.28), M(0.84, 0.26), M(0.86, 0.62), M(0.6, 0.64)]; o.push(voll(p, "#A9B0A6"), linie(eckig(p), 1.4), form([[0.63, 0.32], [0.81, 0.3], [0.63, 0.59], [0.82, 0.57]].map(v => kreisPfad(...M(...v), 1.2)).join(""), F.tinte)) }
    // Hooks with fire irons at the edge of the hearth
    if (stufe > 2) { const S = R.C(x, 0.7, q + 0.98, { gross: 1.1, w: 1.4 }); o.push(re(S, -62, 0, 34, 2.4, F.stahldunkel, { w: 1.2 }), S.strich([[-56, 1], [-56, -34]], 2.4), S.strich([[-56, -34], [-52, -38]], 2.4), S.strich([[-46, 1], [-46, -26]], 2.2), S.eck([[-50, -25], [-42, -25], [-41, -38], [-51, -38]], F.stahl, { w: 1.3 }), S.strich([[-35, 1], [-35, -36]], 1.8), S.striche(reihe(5, i => [[-35, -30], [-39 + i * 2, -40]]), 1.2)) }
    return o.join("")
}

// Bellows made of truck tarpaulin: two boards, blue tarpaulin with eyelets, white stripe and warning stripes, lever with pull rope. Nozzle to the right
function planenbalg(R, x, q) {
    const B = R.C(x, 0, q, { w: 1.9, gross: 0.92 }), blau = "#4A8CB2", o = [fleck(R, x, q + 0.05, 0.75, 0.5)]
    // Post and lever behind it
    o.push(re(B, 22, 0, 8, 176, "#7E5C3C"))
    o.push(...[[-46, 40], [34, 52]].map(([a, h]) => re(B, a, 0, 8, h, "#8E6A46")), re(B, -46, 14, 88, 6, "#A67A48", { w: 1.5 }), B.strich([[-38, 19], [-14, 44]], 3.2))
    // Tarpaulin: folds run towards the nozzle
    const sp = [44, 60], li = [[-54, 40], [-66, 52], [-59, 64], [-70, 78], [-61, 92], [-70, 106], [-57, 121]]
    o.push(B.eck([[44, 54], ...li, [44, 66]], blau, { tiefe: 4 }))
    for (const i of [1, 3, 5]) o.push(voll([B.P(...sp), B.P(...li[i - 1]), B.P(...li[i])], dunkler(blau, 0.3)))
    // Warning stripes and white field of the old tarpaulin
    const S = (t, v) => { const a = li[0], b = li[6], p = [mix(a[0], b[0], v) - 5, mix(a[1], b[1], v)]; return B.P(mix(p[0], sp[0], t), mix(p[1], sp[1], t)) }
    o.push(voll([S(0.14, 0.02), S(0.14, 0.98), S(0.34, 0.98), S(0.34, 0.02)], "#E9E4D2")); for (let i = 0; i < 4; i++) o.push(voll([S(0.4, i * 0.25), S(0.4, i * 0.25 + 0.13), S(0.47, i * 0.25 + 0.13), S(0.47, i * 0.25)], F.rot), voll([S(0.4, i * 0.25 + 0.13), S(0.4, i * 0.25 + 0.25), S(0.47, i * 0.25 + 0.25), S(0.47, i * 0.25 + 0.13)], "#E9E4D2"))
    o.push(linie(li.slice(1, 6).map(p => linienzug([B.P(...p), B.P(...sp)])).join("") + eckig(li.map(p => B.P(...p)), false), 1.5), linie([[0.14, 0], [0.34, 0], [0.4, 0], [0.47, 0]].map(([t]) => linienzug([S(t, 0.02), S(t, 0.98)])).join(""), 0.9))
    // Boards with eyelets and lacing, stone as a weight
    o.push(B.eck([[-58, 35], [46, 52], [46, 57], [-58, 41]], "#A67A48"), B.eck([[-61, 118], [46, 62], [47, 67], [-58, 125]], "#BE8B50"))
    const oe = reihe(9, i => [mix(-53, 36, i / 8), mix(112, 65, i / 8)]); o.push(B.striche(oe.map((p, i) => [[p[0], p[1] - 1], [p[0] + 4, p[1] + 8 - i * 0.2]]), 1.2, F.papier), form(oe.map(p => kreisPfad(...B.P(p[0], p[1] - 1.4), 1.9 * B.s)).join(""), F.tinte), form(oe.map(p => kreisPfad(...B.P(p[0], p[1] - 1.4), 1 * B.s)).join(""), "#E4C67A"))
    // Nozzle, lever, rope with handle
    o.push(B.eck([[44, 52], [44, 68], [54, 64], [78, 62], [78, 58], [54, 56]], F.stahl, { glanz: 0.8 }), re(B, 50, 55, 4, 10, F.stahldunkel, { w: 1.3 }), B.glied([[-66, 150], [26, 164], [48, 167]], [5, 6.4, 5], "#C99A58", { w: 1.7 }), bolzen(B, [[26, 164]], 2.6), B.strich([[-34, 155], [-35, 112]], 2.8), B.strich([[-34, 155], [-35, 112]], 1.2, "#D9C08A"), B.strich([[-62, 150], [-63, 138]], 1.6), re(B, -69, 134, 12, 4.4, F.rot, { w: 1.3 }))
    return o.join("")
}

// Anvil on the block. heiss: "naht" (patched piece with glowing seam) | "gelb" | "weiss" | null
function ambossPlatz(R, x, q, { heiss = "gelb", farbe = "#75858C", band = false, s = 1.1 } = {}) {
    const K = R.C(x, 0, q, { w: 2 }), A = R.C(x, 0.46, q, { w: 1.9 }), y = 26 * s, o = [fleck(R, x, q + 0.05, 0.56, 0.6), klotz(K, 0, 0, 56, 46)]
    if (band) for (const v of [7, 33]) o.push(re(K, -29, v, 58, 5, "#6E7A7C", { w: 1.4 }), bolzen(K, [[-20, v + 2.5], [0, v + 2.5], [20, v + 2.5]], 1.2))
    else o.push(K.striche([[[-18, 40], [-16, 22], [-19, 10]], [[10, 40], [12, 26]]], 0.9))
    o.push(amboss(A, 0, 0, s, farbe), A.striche([[[-18 * s, 23.4 * s], [26 * s, 23.6 * s]], [[-9 * s, 8 * s], [9 * s, 8 * s]], [[-16 * s, 2 * s], [16 * s, 2 * s]]], 0.7), A.eck([[17 * s, 26 * s], [21 * s, 26 * s], [21 * s, 24 * s], [17 * s, 24 * s]], F.tinte, { w: 0.6, tiefe: 0 }), kratzer(A, -16 * s, 12 * s, 26 * s, 8 * s, 7, 3, { farbe: heller(farbe, 0.7), o: 0.8 }))
    if (heiss === "naht") o.push(A.glied([[-26, y + 2.4], [-4, y + 2.4]], [5, 5], F.stahl, { w: 1.5 }), A.glied([[4, y + 2.4], [30, y + 2.4]], [5, 4.4], F.stahl, { w: 1.5 }), A.kreis(0, y + 2.6, 6.4, "#F08A34", { ry: 4.4, w: 1.4, tiefe: 0, tinte: "#8E2F1A" }), A.kreis(0, y + 2.8, 3.2, "#FFE9A0", { ry: 2.2, kontur: false, tiefe: 0 }), A.striche([[[-3, y + 9], [-6, y + 15]], [[2, y + 9], [3, y + 17]], [[7, y + 8], [13, y + 13]]], 1.5, "#D9702E"))
    if (heiss === "gelb" || heiss === "weiss") { const f = heiss === "weiss" ? "#FFF3C0" : "#F9B14C"; o.push(A.eck([[-30, y], [12, y], [12, y + 5], [-30, y + 5]], f, { w: 1.5, tiefe: 0, tinte: "#9A3A1C" }), A.glied([[10, y + 2.6], [34, y + 13], [50, y + 18]], [3.4, 3.2, 3.6], F.stahldunkel, { w: 1.4 }), A.glied([[10, y + 2.6], [30, y + 7], [50, y + 9]], [3.2, 3, 3.4], F.stahldunkel, { w: 1.4 }), A.striche([[[-16, y + 9], [-20, y + 18]], [[-8, y + 9], [-8, y + 20]], [[0, y + 9], [5, y + 17]], [[-26, y + 8], [-36, y + 14]]], 1.6, heiss === "weiss" ? "#E8A93A" : "#D9702E")) }
    return o.join("")
}
// Hand hammer, lying at a slant: head at (x, y), handle to (x + dx, y + dy)
const handhammer = (B, x, y, dx = 30, dy = 16) => { const l = Math.hypot(dx, dy), c = dx / l, s = dy / l, D = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return B.glied([D(0, 0), D(l, 0)], [3, 3.8], F.holz, { w: 1.5 }) + B.eck([D(-4.4, -8), D(4.4, -8), D(4.4, 7), D(1, 10), D(-4.4, 7)], F.stahl, { w: 1.6, glanz: 0.7 }) }
// Tong rail: board with nails
function leiste(R, x, y, namen, { farbe = "#7A5A3C", schritt = 16, gross = 1.75 } = {}) { const W = R.C(x, y, 0.03, { gross, w: 1.4 }), b = namen.length * schritt + 4; return re(W, 0, 0, b, 4.2, farbe, { w: 1.5 }) + bolzen(W, [[3, 2.1], [b - 3, 2.1]], 1) + namen.map((n, i) => W.punkt(10 + i * schritt, 1.4, 0.9) + werkzeug(W, n, 10 + i * schritt, -3.4)).join("") }
// Cooking pot with a riveted patch: the first thing that became whole again here
const flicktopf = (B, x, y) => B.strich([[x - 17, y + 22], [x - 15, y + 35], [x + 15, y + 35], [x + 17, y + 22]], 1.8) + B.teil([[x - 19, y + 23, 1], [x - 18, y + 5], [x - 13, y, 1], [x + 13, y, 1], [x + 18, y + 5], [x + 19, y + 23, 1]], "#5E6C72", { glanz: 0.7 }) + B.kreis(x, y + 23, 19, "#3E4A50", { ry: 3.4, w: 1.6, tiefe: 0 }) + B.eck([[x - 6, y + 4], [x + 10, y + 5], [x + 9, y + 17], [x - 7, y + 16]], "#D98A4A", { w: 1.5, glanz: 0.8 }) + bolzen(B, [[x - 4, y + 6.6], [x + 7.6, y + 7.4], [x - 4.6, y + 13.6], [x + 6.8, y + 14.4]], 1.2)
// Cogwheel with bore, n teeth
const zahnrad = (B, x, y, r, n, farbe, mehr = {}) => B.eck(reihe(n * 4, i => { const a = (i + 0.5) / (n * 4) * 6.2832, k = i % 4 < 2 ? 1 : 0.78; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k] }), farbe, mehr) + B.kreis(x, y, r * 0.3, mehr.loch || "#5A5048", { w: 1.2, tiefe: 0 })

// Drop hammer: sleepers, anvil block, two guides, ram on a belt, pulley and motor on the crosshead. schlag: the ram is just striking
function fallhammer(R, x, q, { b = 1.3, schlag = true, farbe = "#55808C", baer = "#A5452E", ruhig = false } = {}) {
    const z = 0.16, yT = 2.4, o = [fleck(R, x, q + 0.6, b * 0.8, 0.8)], qv = q + 0.66
    o.push(R.kiste({ x, q, b: b + 0.3, h: z, t: 1.0, farbe: "#94774F", auf: (E, i, [l, h]) => i === 4 ? linie([0.3, 0.6, 0.85].map(v => linienzug([E(0, v), E(l, v)])).join(""), 0.8, F.tinte, 0.7) : i ? "" : linie(linienzug([E(0.02, h * 0.5), E(l - 0.02, h * 0.46)]), 0.8) + form([0.1, l * 0.36, l * 0.64, l - 0.1].map(u => kreisPfad(...E(u, h * 0.72), 1.8)).join(""), F.tinte) }))
    // Pulley and motor
    o.push(R.kiste({ x: x + b * 0.26, q: q + 0.3, y: yT + 0.26, b: 0.38, h: 0.24, t: 0.3, farbe: "#C2873C", auf: (E, i, [l, h]) => i ? "" : linie(reihe(5, k => linienzug([E(0.06 + k * (l - 0.12) / 4, 0.04), E(0.06 + k * (l - 0.12) / 4, h - 0.04)])).join(""), 1) }))
    // Guides
    for (const k of [-1, 1]) o.push(R.kiste({ x: x + k * (b / 2 - 0.1), q: q + 0.26, y: z, b: 0.21, h: yT - z, t: 0.36, farbe, rost: ruhig ? 0 : 0.15, auf: (E, i, [l, h]) => i ? "" : feld(E, 0.06, 0.18, l - 0.06, h - 0.14, dunkler(R.M.ton(farbe, 0.3), 0.16), 1) + form([0.07, 0.11].flatMap(v => [0.05, l - 0.05].map(u => kreisPfad(...E(u, v), 1.4))).join("") + reihe(6, j => kreisPfad(...E(k < 0 ? l - 0.03 : 0.03, 0.3 + j * 0.32), 1)).join(""), F.tinte) }))
    // Anvil block with bottom die
    o.push(R.kiste({ x, q: q + 0.2, y: z, b: Math.min(0.74, b - 0.44), h: 0.36, t: 0.56, farbe: "#67777E", auf: (E, i, [l, h]) => i ? "" : linie(linienzug([E(0.04, h * 0.7), E(l - 0.04, h * 0.7)]), 1) + form([0.08, l - 0.08].map(u => kreisPfad(...E(u, h * 0.3), 2)).join(""), F.tinte) }), R.kiste({ x, q: q + 0.28, y: z + 0.36, b: Math.min(0.46, b - 0.5), h: 0.14, t: 0.4, farbe: "#9DABB0" }))
    const yS = z + 0.5, yB = yS + (schlag ? 0.1 : 0.78), bb = Math.min(0.8, b - 0.3), G = R.C(x, yS, qv)
    o.push(G.eck([[-19, 0.5], [19, 0.5], [17, 9], [-17, 9]], "#FFC45C", { w: 1.5, tiefe: 0, tinte: "#9A3A1C" }), G.eck([[-11, 2.4], [11, 2.4], [10, 7], [-10, 7]], "#FFF3C0", { kontur: false, tiefe: 0 }))
    // Belt, ram
    const Z = R.C(x, 0, qv, { w: 1.9 }), t = (yB + 0.56) * 100; o.push(re(Z, -8, t, 16, yT * 100 - t + 6, "#8E6440", { w: 1.6 }), Z.striche([[[-4, t + 2], [-4, yT * 100]], [[4, t + 2], [4, yT * 100]]], 0.8))
    o.push(R.kiste({ x, q: q + 0.3, y: yB, b: bb * 0.62, h: 0.12, t: 0.34, farbe: "#9DABB0" }), R.kiste({ x, q: q + 0.24, y: yB + 0.12, b: bb, h: 0.46, t: 0.44, farbe: baer, rost: ruhig ? 0 : 0.15, auf: (E, i, [l, h]) => i ? "" : feld(E, 0.06, 0.07, l - 0.06, h - 0.07, heller(R.M.ton(baer, 0.4), 0.1), 1.1) + form([[0.1, 0.11], [l - 0.1, 0.11], [0.1, h - 0.11], [l - 0.1, h - 0.11]].map(p => kreisPfad(...E(...p), 2)).join(""), F.tinte) + form([[0.1, 0.11], [l - 0.1, 0.11], [0.1, h - 0.11], [l - 0.1, h - 0.11]].map(p => kreisPfad(...E(p[0] - 0.004, p[1] + 0.004), 1.2)).join(""), F.stahlhell) + linie([0.38, 0.5, 0.62].map(v => linienzug([E(l * 0.28, h * v), E(l * 0.72, h * v)])).join(""), 1.3) }))
    // Crosshead with type plate, pulley in front of it
    o.push(R.kiste({ x, q: q + 0.2, y: yT, b: b + 0.14, h: 0.26, t: 0.48, farbe: dunkler(farbe, 0.06), rost: ruhig ? 0 : 0.1, auf: (E, i, [l, h]) => i ? "" : feld(E, l * 0.62, h * 0.24, l * 0.88, h * 0.76, "#E4C67A", 1.2) + linie([0.42, 0.58].map(v => linienzug([E(l * 0.66, h * v), E(l * 0.84, h * v)])).join(""), 0.8) + form([0.07, l * 0.24, l - 0.06].flatMap(u => [0.2, 0.8].map(v => kreisPfad(...E(u, h * v), 1.5))).join(""), F.tinte) }))
    const S = R.C(x, yT + 0.16, q + 0.72, { w: 1.7 }); o.push(S.kreis(0, 0, 15, "#B4C0C2", { glanz: 0.7 }), S.kreis(0, 0, 9, "#8E6440", { w: 1.3, tiefe: 1 }), S.kreis(0, 0, 3, F.stahldunkel, { w: 1.1 }))
    // Foot lever
    const H = R.C(x, 0, q + 1.05); o.push(H.strich([[-b * 34, 16], [-b * 34, 7], [b * 34, 7], [b * 34, 16]], 4), H.strich([[-b * 34, 16], [-b * 34, 7], [b * 34, 7], [b * 34, 16]], 1.8, F.rot))
    if (schlag) {
        const w = b * 50; o.push(G.striche([[[-23, 7], [-44, 20]], [[-22, 4], [-52, 6]], [[-20, 1], [-46, -8]], [[23, 7], [44, 20]], [[22, 4], [52, 6]], [[20, 1], [46, -8]]], 2.4, "#C6521F"), G.striche([[[-24, 7.4], [-40, 17]], [[-23, 4.2], [-46, 5.6]], [[24, 7.4], [40, 17]], [[23, 4.2], [46, 5.6]]], 1.1, "#FFE08A"), funken(G, -40, -4, 34, 30, 7, 2), funken(G, 40, -4, 34, 30, 7, 3))
        // Motion above the ram, shock waves outwards
        o.push(Z.striche([-26, -18, 18, 26].map((a, i) => [[a, t + 6 + i % 2 * 5], [a, t + 40 + i % 2 * 12]]), 1.4), ...[-1, 1].flatMap(k => [0, 1, 2].map(i => G.strich(B0.bogen(k * (w + 2), 2, 13 + i * 9, 24 + i * 13, k > 0 ? -38 : 142, k > 0 ? 38 : 218, 8), 2.1 - i * 0.4))))
    }
    return o.join("")
}

// Oil bath: tub on feet, dark oil, on the hook a glowing wheel that hisses
function oelbad(R, x, q, { b = 1.0 } = {}) {
    const h = 0.66, o = [fleck(R, x, q + 0.5, b * 0.7, 0.6)]
    o.push(...[-1, 1].map(k => R.kiste({ x: x + k * (b / 2 - 0.1), q: q + 0.5, b: 0.12, h: 0.12, t: 0.12, farbe: "#4A4A46", w: 1.4 })))
    o.push(R.kiste({ x, q, y: 0.1, b, h: h - 0.1, t: 0.66, farbe: "#57777C", deckel: "#8FA0A0", auf: (E, i, [l, hh]) => i === 4 ? voll(feldp(E, 0.06, 0.06, l - 0.06, 0.6), "#5E3F1E") + linie(eckig(feldp(E, 0.06, 0.06, l - 0.06, 0.6)), 1.4) + voll(feldp(E, 0.14, 0.16, l * 0.4, 0.28), "#C48A3A") + voll(feldp(E, l * 0.62, 0.36, l - 0.14, 0.46), "#C48A3A") : i ? "" : feld(E, 0.05, hh - 0.1, l - 0.05, hh - 0.03, "#7F9A9C", 1.1) + form(reihe(7, k => kreisPfad(...E(0.09 + k * (l - 0.18) / 6, hh - 0.065), 1.2)).join(""), F.tinte) + linie([0.3, 0.7].map(u => linienzug([E(l * u, 0.03), E(l * u, hh - 0.11)])).join(""), 1) }))
    const V = R.C(x, 0.1, q + 0.68); o.push(manometer(V, -24, 27, 9, 70), V.strich([[26, 14], [36, 14], [36, 8]], 3.4), V.strich([[26, 14], [36, 14], [36, 8]], 1.6, "#C2873C"), handrad(V, 30, 20, 4.6, F.rot))
    // Wall arm with chain and wheel
    const K = R.C(x, 0, q + 0.33, { w: 1.7 }), yr = 88; o.push(R.linie([[x + b * 0.3, 2.3, 0.04], [x, 2.3, q + 0.33]], 5), R.linie([[x + b * 0.3, 2.3, 0.04], [x, 2.3, q + 0.33]], 2.2, F.stahl), form(reihe(17, i => kreisPfad(...K.P(0, yr + 22 + i * 7.4), (i % 2 ? 1.6 : 2.6) * K.s, 3.6 * K.s)).join(""), F.tinte), form(reihe(17, i => i % 2 ? "" : kreisPfad(...K.P(0, yr + 22 + i * 7.4), 1.2 * K.s, 2 * K.s)).join(""), "#C7D0CF"), K.strich([[0, yr + 20], [5, yr + 15], [0, yr + 11]], 2.6))
    o.push(beschnitten([K.P(-40, 64), K.P(40, 64), K.P(40, 140), K.P(-40, 140)], zahnrad(K, 0, yr - 6, 21, 10, "#F6A544", { w: 1.7, tiefe: 0, tinte: "#8E2F1A", loch: "#7A3A1E" }) + K.kreis(0, yr - 6, 13, "#FFE08A", { kontur: false, tiefe: 0 }) + K.kreis(0, yr - 6, 6, "#7A3A1E", { w: 1.3, tiefe: 0 })), lohe(K, 0, 64, 46, 13, { n: 5, saat: 4 }))
    const p = K.P(0, 84); o.push(dampf(p[0] - 17, p[1] - 6, 42, { w: 4, o: 0.85, n: 2, farbe: "#F4EEDC" }), dampf(p[0] + 19, p[1] - 4, 36, { w: 3.6, o: 0.85, n: 2, saat: 4, farbe: "#F4EEDC" }))
    return o.join("")
}
// Test bench: press with two columns, between them a barrel in clamps, on top the large gauge. Centre x, foot y (cm)
function pruefstand(B, x, y) {
    const r = "#B8482E", o = [re(B, x - 30, y, 60, 9, "#4F6C74", { glanz: 0.7 }), bolzen(B, [[x - 25, y + 4.5], [x + 25, y + 4.5]], 1.6), ...[-22, 17].map(a => re(B, x + a, y + 9, 5, 50, F.stahlhell, { w: 1.5, glanz: 0.8 })), re(B, x - 29, y + 57, 58, 12, "#4F6C74", { glanz: 0.7 }), bolzen(B, [[x - 24, y + 63], [x + 24, y + 63]], 1.6)]
    o.push(re(B, x - 9, y + 9, 18, 9, F.stahldunkel, { w: 1.4 }), re(B, x - 9, y + 48, 18, 9, F.stahldunkel, { w: 1.4 }), re(B, x - 3.4, y + 17, 6.8, 32, "#D5DEDC", { w: 1.5, glanz: 0.9 }), B.striche([[[x - 3.4, y + 26], [x + 3.4, y + 26]], [[x - 3.4, y + 40], [x + 3.4, y + 40]]], 0.9), B.strich([[x - 8, y + 33], [x - 14, y + 33]], 1.6, r), B.strich([[x + 8, y + 33], [x + 14, y + 33]], 1.6, r))
    o.push(re(B, x - 3, y + 68, 6, 7, F.stahl, { w: 1.3 }), messuhr(B, x, y + 88, 16, 48, r), handrad(B, x - 33, y + 28, 8.4, "#C9A24A"), B.strich([[x - 25, y + 28], [x - 22, y + 28]], 3)); return o.join("")
}
// Stripped weapon on a light cloth, in order along one axis
function zerlegt(B, x, y, b = 92) {
    const o = [B.eck([[x - b / 2, y], [x + b / 2, y], [x + b / 2 - 5, y + 38], [x - b / 2 + 5, y + 38]], "#F6F0DE", { w: 1.6, tiefe: 1.6, korn: false }), B.striche([[[x - b / 2 + 5, y + 3], [x - b / 2 + 9, y + 35.4], [x + b / 2 - 9, y + 35.4], [x + b / 2 - 5, y + 3]]], 0.8, "#8FA7B0")], a = y + 25
    o.push(B.striche(reihe(12, i => [[x - 40 + i * 7, a], [x - 37 + i * 7, a]]), 0.9, "#A2482C"))
    o.push(B.teil([[x - 40, a - 8, 1], [x - 40, a + 2, 1], [x - 26, a + 3], [x - 20, a + 3, 1], [x - 20, a - 3, 1], [x - 27, a - 4]], "#A9713C", { w: 1.5 }), re(B, x - 16, a - 3.4, 17, 7.6, F.stahl, { w: 1.5, glanz: 0.8 }), B.striche([[[x - 12, a + 1.6], [x - 4, a + 1.6]]], 1.2), B.strich(reihe(15, i => [x + 4 + i * 0.8, a + (i % 2 ? 3 : -3)]), 1.3), B.glied([[x + 19, a], [x + 40, a]], [4, 3.4], F.stahldunkel, { w: 1.4 }), re(B, x + 38, a - 1, 2.4, 4.4, F.stahldunkel, { w: 0.9 }))
    o.push(B.eck([[x - 34, y + 7], [x - 26, y + 7], [x - 24, y + 14], [x - 31, y + 14]], F.stahldunkel, { w: 1.3 }), zahnrad(B, x - 13, y + 10, 4.6, 8, "#C2A24A", { w: 1.2, tiefe: 0 }), B.strich([[x - 1, y + 12], [x + 1, y + 7], [x + 6, y + 8]], 1.8), re(B, x + 12, y + 7, 13, 4.6, F.stahl, { w: 1.2 }), bolzen(B, [[x + 31, y + 11], [x + 36, y + 8], [x + 30, y + 6.6]], 1.5)); return o.join("")
}
// Magnifier on a swivel arm. Wall plate at (0, 0), joint, lens at l: the glass shows the crack in the cogwheel enlarged
function schwenklupe(B, [gx, gy], [lx, ly], r = 17) {
    const o = [re(B, -5, -9, 10, 18, "#5E6C70", { w: 1.5 }), bolzen(B, [[0, 6], [0, -6]], 1.3)]
    for (const d of [-1.7, 1.7]) o.push(B.glied([[0, d], [gx, gy + d]], [2.4, 2.4], "#C79A3E", { w: 1.3 }), B.glied([[gx, gy + d], [lx, ly + r + 4 + d]], [2.4, 2.4], "#C79A3E", { w: 1.3 }))
    o.push(B.kreis(gx, gy, 4.4, F.stahlhell, { w: 1.4 }), B.punkt(gx, gy, 1.4), B.kreis(lx, ly + r + 3, 3.6, F.stahlhell, { w: 1.3 }), B.kreis(lx, ly, r, "#C79A3E", { w: 1.8, glanz: 0.9 }))
    const g = reihe(24, i => B.P(lx + Math.cos(i / 12 * Math.PI) * r * 0.84, ly + Math.sin(i / 12 * Math.PI) * r * 0.84)); o.push(voll(g, "#D3ECEA"), beschnitten(g, zahnrad(B, lx - r * 0.5, ly - r * 0.62, r * 1.15, 11, "#B08A3C", { w: 1.5, tiefe: 1.4, loch: "#8E6A2C" }) + B.strich([[lx - r * 0.2, ly - r * 0.1], [lx + r * 0.1, ly + r * 0.02], [lx + r * 0.06, ly + r * 0.24], [lx + r * 0.42, ly + r * 0.42]], 2, F.rot) + B.eck([[lx - r, ly + r * 0.3], [lx - r * 0.5, ly + r], [lx - r * 0.1, ly + r], [lx - r, ly - r * 0.2]], "#FFFFFF", { kontur: false, tiefe: 0, strich: 0, korn: false, glanz: 0, o: 0.75 })), linie(eckig(g), 1.6)); return o.join("")
}
// Breastplate, blades, helmet: goods that were made here
const brustpanzer = (B, x, y, k = 1, farbe = "#A9B6B8") => B.teil([[-20, 24], [-15, 31, 1], [-9, 22], [0, 20], [9, 22], [15, 31, 1], [20, 24], [21, 0], [16, -17], [0, -23], [-16, -17], [-21, 0]].map(p => [x + p[0] * k, y + p[1] * k, p[2]]), farbe, { glanz: 0.9, w: 1.7 }) + B.striche([[[0, 20], [0, -22]], [[-16, 2], [-3, -3]], [[16, 2], [3, -3]], [[-14, -10], [-3, -13]], [[14, -10], [3, -13]]].map(l => l.map(p => [x + p[0] * k, y + p[1] * k])), 1) + bolzen(B, [[-15, 22], [15, 22]].map(p => [x + p[0] * k, y + p[1] * k]), 1.4, "#E4C67A")
const klinge = (B, x, y, l, griff) => B.eck([[x - 2.8, y], [x + 2.8, y], [x + 2.4, y + l - 6], [x, y + l], [x - 2.4, y + l - 6]], F.stahlhell, { w: 1.4, glanz: 0.9 }) + B.striche([[[x, y + 2], [x, y + l - 7]]], 0.7) + B.glied([[x, y - 1], [x, y - 13]], [4, 4], griff, { w: 1.4 }) + B.strich([[x - 6, y - 0.4], [x + 6, y - 0.4]], 2.8) + B.punkt(x, y - 14, 1.8, "#C79A3E")
const helm = (B, x, y, farbe = "#8FA0A0") => B.teil([[x - 15, y, 1], [x - 15, y + 9], [x - 9, y + 18], [x, y + 21], [x + 9, y + 18], [x + 15, y + 9], [x + 15, y, 1]], farbe, { glanz: 0.9, w: 1.6 }) + re(B, x - 17, y - 2, 34, 4, "#C79A3E", { w: 1.3 }) + B.striche([[[x, y + 20], [x, y + 3]]], 1)

// Small blast furnace: throat open, almost white flame up into the hood, tapping to the front right
function hochofen(R, x, q) {
    const rot = "#B2583C", P = (g, y, r) => R.P(x + Math.cos(g) * r, y, q + Math.sin(g) * r), o = [], y1 = 0.98, y2 = 1.66, rr = y => y < y1 ? mix(0.84, 0.8, (y - 0.2) / (y1 - 0.2)) : mix(0.76, 0.52, (y - y1) / (y2 - y1))
    const ringe = (y0, ye, saat) => { const r = zufall(saat); let d = ""; const dun = [], hel = []; for (let y = y0, j = 0; y < ye - 0.02; y += 0.115, j++) { const v = Math.min(ye, y + 0.115), n = 9; d += linienzug(reihe(19, i => P(Math.PI * i / 18, v, rr(v)))); for (let i = 0; i <= n; i++) { const g = Math.PI * (i + (j % 2) * 0.5) / n, h = Math.PI * (i + 1 + (j % 2) * 0.5) / n; if (g > Math.PI) continue; d += linienzug([P(g, y, rr(y)), P(g, v, rr(v))]); if (h < Math.PI) { const t = r(); if (t < 0.16) dun.push([P(g, y, rr(y)), P(h, y, rr(y)), P(h, v, rr(v)), P(g, v, rr(v))]); else if (t < 0.32) hel.push([P(g, y, rr(y)), P(h, y, rr(y)), P(h, v, rr(v)), P(g, v, rr(v))]) } } } return voll(dun, dunkler(rot, 0.3), 0.6) + voll(hel, heller(rot, 0.3), 0.6) + linie(d, 0.9, F.tinte, 0.75) }
    o.push(fleck(R, x + 0.1, q + 0.1, 1.2, 0.95), R.rohr([x, 0, q], [x, 0.2, q], 0.98, { farbe: "#8F8A7E", n: 28 }))
        // Iron bands with screws, copper bustle pipe with tuyeres
    const band = (y, h, r, f) => { const u = reihe(21, i => P(Math.PI * i / 20, y, r)), v = reihe(21, i => P(Math.PI * i / 20, y + h, r)), p = [...u, ...v.slice().reverse()]; return voll(p, f) + voll([...u.slice(0, 8), ...v.slice(0, 8).reverse()], dunkler(f, 0.3), 0.8) + linie(eckig(p), 1.7) + form(reihe(9, i => kreisPfad(...P(Math.PI * (i + 0.5) / 9, y + h / 2, r), 1.5)).join(""), F.tinte) }
    o.push(R.rohr([x, 0.2, q], [x, y1, q], 0.84, { r1: 0.8, farbe: rot, n: 28 }), ringe(0.2, y1, 3), band(0.22, 0.09, 0.85, "#7F8C8E"), R.rohr([x, 0.93, q], [x, 1.05, q], 0.92, { farbe: "#C2873C", deckel: "#D9A85C", n: 28 }), R.rohr([x, 1.04, q], [x, y2, q], 0.76, { r1: 0.52, farbe: rot, n: 28 }), ringe(1.04, y2, 5), band(1.34, 0.08, rr(1.36) + 0.012, "#7F8C8E")); for (const g of [0.18, 0.36, 0.64, 0.82]) { const a = P(Math.PI * g, 0.95, 0.9), b = P(Math.PI * g, 0.72, 0.84); o.push(linie(linienzug([a, b]), 7), linie(linienzug([a, b]), 4, "#C2873C")) }
    // Throat: rim, embers, white flame
    const B = R.C(x, y2, q + 0.3); o.push(R.rohr([x, y2, q], [x, y2 + 0.1, q], 0.6, { farbe: "#7F8C8E", deckel: "#FFF3C0", n: 26 }), form(kreisPfad(...B.P(0, 44), 58 * B.s, 48 * B.s), "#FFF0B8", 0.55), lohe(B, 0, 12, 92, 82, { n: 7, saat: 3, farben: WEISSGLUT, rand: "#A8501E" }), funken(B, 0, 50, 112, 34, 10, 7))
    // Hood and chimney
    const v = [R.P(x - 0.82, 2.32, q + 0.75), R.P(x + 0.82, 2.32, q + 0.75), R.P(x + 0.32, 2.74, q + 0.4), R.P(x - 0.32, 2.74, q + 0.4)], M = (u, w) => { const a = mix(v[0][0], v[1][0], u), b = mix(v[3][0], v[2][0], u); return [mix(a, b, w), mix(v[0][1], v[3][1], w)] }, rand = [M(0, 0), M(1, 0), M(0.96, 0.24), M(0.04, 0.24)]
    o.push(B0.teil(R.M, v, "#7FA3A2", { w: 2.2, tiefe: 5 }), voll(rand, "#D9A33C"), linie(eckig(rand), 1.5), form(reihe(9, i => kreisPfad(...M(0.08 + i * 0.105, 0.12), 1.2)).join(""), F.tinte), R.kiste({ x, q: q - 0.2, y: 2.74, b: 0.64, h: R.H - 2.74, t: 0.6, farbe: "#7FA3A2" }))
    // Tap hole: vault with white embers
    const A = R.C(x + 0.08, 0.4, q + 0.82), tor = (k, y0) => [[-24 * k, y0, 1], [-25 * k, 14], [-17 * k, 13 + 16 * k], [0, 13 + 22 * k], [17 * k, 13 + 16 * k], [25 * k, 14], [24 * k, y0, 1]]
    o.push(form(kreisPfad(...A.P(0, 14), 44 * A.s, 36 * A.s), "#FFE9A6", 0.36), A.teil(tor(1.3, -2), "#6E7A7C", { w: 2 }), A.teil(tor(1, 0), "#F3A23C", { tiefe: 0, korn: false, w: 1.6 }), A.teil(tor(0.8, 0), "#FFE79A", { kontur: false, tiefe: 0, korn: false }), A.teil(tor(0.56, 0), "#FFFFFF", { kontur: false, tiefe: 0, korn: false }), bolzen(A, [[-28, 6], [28, 6], [-22, 32], [22, 32]], 1.6))
    return o.join("")
}
// Channel from the tap hole to the mould, with metal flowing in it
function rinne(R, [x0, y0, q0], [x1, y1, q1]) {
    const L4 = (d, y) => [R.P(x0 - d * 0.4, y0 + y, q0 + d), R.P(x0 + d * 0.4, y0 + y, q0 - d), R.P(x1 + d * 0.5, y1 + y, q1 - d), R.P(x1 - d * 0.5, y1 + y, q1 + d)], a = L4(0.17, 0), b = L4(0.1, 0.02), c = L4(0.05, 0.02)
    return linie(linienzug([R.P(mix(x0, x1, 0.6), 0, mix(q0, q1, 0.6)), R.P(mix(x0, x1, 0.6), mix(y0, y1, 0.6), mix(q0, q1, 0.6))]), 6) + voll(a.map(p => [p[0], p[1] + 5]), "#4A5458") + voll(a, "#7F8C8E") + umriss(a, 2) + voll(b, "#FFC85C") + voll(c, "#FFFBE6") + linie(linienzug([b[0], b[3]]) + linienzug([b[1], b[2]]), 1.3, "#9A3A1C")
}

function schmiedeLeer(R) {
    const o = [schale(R, { wand: "#A08C7E", art: "ziegel", decke: "#857A6E", boden: "#8F8577", alt: 1, hell: 0.3, saat: 21 })], x = -0.75, q = 0.05, zf = "#93705E"
    const mauer = (E, i, [l, h]) => i === 4 ? "" : B0.ziegel([E, l, h], zufall(5 + i), R.M.ton(zf, i === 0 ? 0.3 : 0), 0.3, { l: 0.24, h: 0.1 })
    o.push(fleck(R, x, q + 0.9, 0.9, 0.5), R.kiste({ x, q, b: 1.5, h: 0.78, t: 0.9, farbe: zf, deckel: "#5E5650", auf: (E, i, m) => mauer(E, i, m) + (i === 0 ? (() => { const p = [E(0.5, 0), E(1, 0), E(1, 0.3), E(0.88, 0.44), E(0.62, 0.44), E(0.5, 0.3)]; return voll(p, "#4A3E38") + linie(eckig(p), 1.6) })() : "") }))
    o.push(R.C(x, 0.78, q + 0.45).teil([[-58, 0, 1], [-46, 7], [-20, 12], [10, 13], [40, 8], [56, 0, 1]], "#5A534C"))
    const h0 = 1.72, k = (a, y, qq) => R.P(x + a, y, q + qq), vorn = [k(-0.82, h0, 0.95), k(0.82, h0, 0.95), k(0.3, 2.5, 0.6), k(-0.3, 2.5, 0.6)]
    o.push(voll([k(-0.82, h0, 0.95), k(0.82, h0, 0.95), k(0.82, h0, 0), k(-0.82, h0, 0)], "#3E3833"), B0.teil(R.M, vorn, "#8A8278", { w: 2.2, rost: 0.5, tiefe: 6 }), R.kiste({ x, q: q + 0.05, y: 2.5, b: 0.6, h: R.H - 2.5, t: 0.55, farbe: "#7A7F7C", rost: 0.4 }), linie(linienzug([k(-0.76, 1.84, 0.93), k(0.76, 1.84, 0.93)]), 1.5))
    o.push(strippe(R, [[0.6, 2.6, 0], [1.3, 2.35, 0], [2.0, 2.7, 0]], 1.3), fleck(R, 1.2, 1.2, 0.5, 0.8, "#5A4A3E", 0.4, 6), re(R.C(2.05, 0, 0.3), -22, 0, 44, 150, "#8A6A48"), R.C(2.05, 0, 0.3).striche([[[-8, 0], [-8, 150]], [[7, 0], [7, 150]], [[-22, 30], [22, 30]], [[-22, 118], [22, 118]]], 1.3), fleck(R, 1.7, 1.5, 0.5, 0.5), amboss(R.C(1.7, 0, 1.3), 0, 0, 0.95, "#8C8478"), eimer(R.C(0.5, 0, 0.7), 0, 0, 22, "#8A7A66"), (() => { const r = zufall(4), p = []; for (let i = 0; i < 9; i++) p.push(klecks(r, ...R.P(-1.9 + r() * 1.2, 0, 1.6 + r() * 0.7), r.von(3, 7), r.von(2, 4), 0.2, 6, 1)); return voll(p, "#7A5E4E") + linie(p.map(q => eckig(q)).join(""), 1.3) })())
    return o.join("")
}
// 1: embers, anvil, water bucket. No electricity, only the fire and a lantern
function schmiede1(R) {
    const o = [schale(R, { wand: "#AB8B78", art: "ziegel", decke: "#857A6E", boden: "#978B79", alt: 0.8, hell: 0.34, saat: 21 }), dunkel(R, 0.1, "#2E2622")]
    o.push(schein(R, -0.72, 1.05, 1.35, 1.05, { farbe: "#E08A54", hell: "#F2A862", o: 0.22, boden: 1.25 }))
    // Three nails with tools, lantern on a wall board
    const N = R.C(0.36, 2.02, 0.03, { gross: 1.8, w: 1.4 }); o.push(...["zange", "hammer", "zange"].map((n, i) => N.punkt(10 + i * 16, 4.6 + (i % 2), 1.2) + werkzeug(N, n, 10 + i * 16, i % 2)))
    const l = R.P(1.75, 1.86, 0.14); o.push(form(kreisPfad(l[0], l[1] - 8, 40, 36), "#FFD98A", 0.16), form(kreisPfad(l[0], l[1] - 8, 25, 23), "#FFD98A", 0.26), R.kiste({ x: 1.75, q: 0, y: 1.8, b: 0.5, h: 0.05, t: 0.26, farbe: "#8E6A46", w: 1.6 }), R.linie([[1.62, 1.8, 0.02], [1.62, 1.6, 0.02], [1.62, 1.8, 0.2]], 2), laterne(R.M, l[0], l[1], 25, { farbe: "#8A8A7A" }))
    o.push(esse(R, -0.75, 0.05, { stufe: 1, feuer: "glut" }))
    // Coal sack with a heap, shovel on the wall
    const S = R.C(-2.05, 0, 0.55); o.push(R.C(-1.72, 0, 0.12).glied([[0, 30], [-14, 138]], [3.6, 3.6], "#B98A50", { w: 1.5 }), R.C(-1.72, 0, 0.12).teil([[-9, 34, 1], [8, 36, 1], [10, 10], [2, 2], [-8, 8]], "#7F8C8E", { w: 1.6, rost: 0.3 }), fleck(R, -2.05, 0.7, 0.55, 0.6), sack(S, 0, 0, 56, 66, "#9C8A66"), S.teil([[-17, 62], [-13, 70], [0, 73], [13, 69], [16, 61]], "#4E4642", { w: 1.4 })); const H = R.C(-1.95, 0, 1.6); o.push(fleck(R, -1.95, 1.65, 0.5, 0.4), glutbett(H, 0, 2, 74, 20, { hitze: 0, n: 30, saat: 8, s: 6 }))
    // The first thing that is whole again: the patched pot on the barrel
    o.push(fass3(R, { x: 2.3, q: 0.12, r: 0.3, h: 0.86, farbe: "#8E6A46", rost: 0 }), flicktopf(R.C(2.3, 0.88, 0.45, { gross: 1.35, w: 1.7 }), 0, 0)); const G = R.C(2.3, 0.88, 0.45); o.push(G.striche([[[-38, 40], [-48, 47]], [[-30, 54], [-36, 64]], [[38, 40], [48, 47]], [[30, 54], [36, 64]], [[0, 60], [0, 70]]], 1.6, "#E8A93A"))
    // Crate of broken things
    o.push(fleck(R, 2.1, 1.7, 0.6, 0.6)); const K = R.C(2.12, 0.3, 1.6); o.push(K.glied([[-20, 0], [-30, 42], [-22, 54]], [5.6, 5.6, 5.6], F.rost, { w: 1.6 }), K.glied([[2, 0], [10, 40]], [4, 4], F.stahl, { w: 1.5 }), K.eck([[6, 38], [15, 36], [22, 56], [17, 52], [14, 58], [10, 52]], "#9A6A3C", { w: 1.5 }), zahnrad(K, 24, 20, 15, 9, "#8A7A66", { w: 1.6 }), kiste3(R, { x: 2.1, q: 1.4, b: 0.82, h: 0.4, t: 0.5, saat: 3 }))
    o.push(ambossPlatz(R, 0.62, 1.4, { heiss: "naht", farbe: "#838C8C" }), handhammer(R.C(0.62, 0.46, 1.4), -30, 32, 26, 20))
    // Water bucket, it hisses
    const E = R.C(1.36, 0, 2.05, { gross: 1.3 }); o.push(fleck(R, 1.36, 2.1, 0.44, 0.5), eimer(E, 0, 0, 34, "#9A7147", "#7FB4BC"), E.striche([[[-9, 30], [-7, 2]], [[0, 30], [0, 1]], [[9, 30], [7, 2]]], 1), E.striche([[[-10, 35], [-2, 34]], [[3, 33], [10, 34.4]]], 1, "#EAF6F2"), dampf(...R.P(1.36, 0.5, 2.05), 36, { w: 4, o: 0.85, farbe: "#F4EEDC" }))
    o.push(kruemel(R, -0.4, 1.8, 2.6, 0.9, 24, "#6A5C52", 3), kruemel(R, -0.6, 1.35, 1.2, 0.3, 9, "#EF8A3A", 5, [0.01, 0.02]))
    return o.join("")
}
// 2: the bellows of truck tarpaulin, the fire leaps up, the book lies open
function schmiede2(R) {
    const o = [schale(R, { wand: "#BE8A6C", art: "ziegel", decke: "#8F8272", boden: "#A6977E", alt: 0.45, hell: 0.5, saat: 21 })]
    o.push(schein(R, -0.72, 1.3, 1.9, 1.5, { o: 0.32, boden: 1.7 }), kegel(R, 1.7, 2.42, 1.1, { weit: 0.9, o: 0.3 }))
    o.push(leiste(R, 0.36, 2.2, ["zange", "hammer", "zange", "feile"], { schritt: 13.4 }))
    o.push(planenbalg(R, -2.14, 0.62), esse(R, -0.75, 0.05, { stufe: 2, feuer: "lohe" }))
    // Coal tub next to the hearth
    const K = R.C(0.42, 0, 0.6); o.push(fleck(R, 0.42, 0.65, 0.42, 0.4), glutbett(K, 0, 32, 48, 14, { hitze: 0, n: 22, saat: 8, s: 6 }), K.teil([[-30, 36, 1], [-24, 0, 1], [24, 0, 1], [30, 36, 1]], "#7F8C8E", { rost: 0.35 }), K.striche([[[-28, 28], [28, 28]]], 1.2))
    // Lectern of pipe with the book: the drawing on the left, the heat colours from dark red to white on the right
    o.push(haengelampe(R, 1.7, 1.1, 2.42, { farbe: "#7A5A3C", gross: 1.25 })); const P = R.C(1.78, 0, 0.95, { w: 1.8 }); o.push(fleck(R, 1.78, 1.0, 0.45, 0.5), P.striche([[[-20, 0], [0, 12], [20, 0]], [[0, 0], [0, 96]]], 5.4), P.striche([[[-20, 0], [0, 12], [20, 0]], [[0, 0], [0, 96]]], 2.4, F.stahl), P.eck([[-46, 92], [46, 92], [46, 97], [-46, 97]], "#8E6A46"), P.eck([[-44, 97], [44, 97], [40, 146], [-40, 146]], "#8A3A2A"))
    const seite = k => P.teil([[0, 101, 1], [k * 14, 104], [k * 40, 100, 1], [k * 37, 142, 1], [k * 13, 146], [0, 143, 1]], "#F6EFD8", { w: 1.5, tiefe: 1, strich: 0, korn: false }); o.push(seite(-1), seite(1))
    ;["#6E2A20", "#A8351F", "#D9602A", "#F09A3E", "#FAD16A", "#FFFBEA"].forEach((f, i) => o.push(re(P, 6.4, 106 + i * 6, 12, 5.4, f, { w: 1, tiefe: 0, strich: 0, korn: false }), P.striche([[[21, 109 + i * 6], [28 + (i * 5) % 7, 109 + i * 6]]], 1))); o.push(P.strich([[37, 145], [31, 139], [36, 139], [31, 139], [32, 144]], 1.6, F.rot))
    o.push(P.striche([[[-32, 118], [-24, 118], [-22, 122], [-10, 122]], [[-32, 118], [-32, 128], [-12, 126]], [[-34, 112], [-9, 112]], [[-34, 108], [-14, 108]], [[-33, 135], [-9, 136]]], 1.1), P.glied([[-29, 131], [-20, 137]], [1.6, 1.6], F.holz, { w: 0.9 }))
    // Finished things on the right wall: spade, axe
    const W = R.C(2.5, 2.3, 0.03, { gross: 1.5, w: 1.4 }); o.push(re(W, -15, 0, 32, 4, "#7A5A3C"), werkzeug(W, "axt", -5, -3), W.glied([[10, -2], [10, -34]], [2.6, 2.6], "#C99A58", { w: 1.3 }), W.teil([[4, -33, 1], [16, -33, 1], [16, -46], [10, -54, 1], [4, -46]], "#A9B6B8", { w: 1.5, glanz: 0.8 }))
    o.push(ambossPlatz(R, 0.62, 1.6, { heiss: "weiss", band: true }))
    const E = R.C(1.5, 0, 2.2, { gross: 1.15 }); o.push(fleck(R, 1.5, 2.25, 0.36, 0.4), eimer(E, 0, 0, 30, "#8C989A", "#7FB4BC"), E.striche([[[-8, 31], [0, 30]], [[3, 29], [9, 30]]], 0.9, "#EAF6F2"), dampf(...R.P(1.5, 0.42, 2.2), 22, { w: 3, o: 0.8, n: 2, farbe: "#F4EEDC" }))
    const F3 = R.C(2.4, 0, 1.9); o.push(fleck(R, 2.35, 1.95, 0.5, 0.5), kiste3(R, { x: 2.35, q: 1.65, b: 0.66, h: 0.3, t: 0.5, saat: 2 }), F3.striche([[[-26, 32], [18, 36]], [[-22, 36], [22, 33]], [[-24, 39], [12, 39]]], 4.4), F3.striche([[[-26, 32], [18, 36]], [[-22, 36], [22, 33]], [[-24, 39], [12, 39]]], 2, "#C2873C"), kruemel(R, -0.5, 1.7, 1.6, 0.5, 10, "#6A5C52", 3))
    return o.join("")
}
// 3: the drop hammer is up and striking, something hops all over the room
function schmiede3(R) {
    const o = [schale(R, { wand: "#CFA47E", art: "ziegel", sockel: "#8C8A80", sockelH: 0.72, decke: "#8F8272", boden: "#ADA58F", alt: 0.3, hell: 0.5, saat: 22 })]
    o.push(schein(R, -0.72, 1.15, 1.45, 1.15, { o: 0.28, boden: 1.3 }), schein(R, 1.66, 0.8, 1.1, 0.9, { farbe: "#FFD58A", hell: "#FFE9B0", o: 0.34, boden: 0.2 }))
    o.push(planenbalg(R, -2.14, 0.62), esse(R, -0.75, 0.05, { stufe: 3, feuer: "klein" }))
    // Board on which the jars dance, above it the lamp swinging
    o.push(R.kiste({ x: 0.5, q: 0, y: 1.52, b: 0.76, h: 0.05, t: 0.28, farbe: "#8E6A46", w: 1.6 }), ...[0.24, 0.76].map(a => R.linie([[a, 1.52, 0.02], [a, 1.34, 0.02], [a, 1.52, 0.22]], 2)))
    for (const [a, y, d, f] of [[0.24, 5, -12, "#C58A2E"], [0.44, 11, 9, "#A2482C"], [0.64, 6, -6, "#5E8C86"], [0.8, 12, 14, "#8C9A3C"]]) { const G = R.C(a, 1.57, 0.14, { gross: 1.35, dreh: d }); o.push(B0.glas(G, 0, y, 9, 13, f), R.C(a, 1.57, 0.14).striche([[[-5, 1], [-5, y * 0.9]], [[5, 1], [5, y * 0.9]]], 1.1)) }
    const Lp = R.P(0.34, R.H, 1.1), La = R.C(0.52, 2.44, 1.1, { gross: 1.25, dreh: -16 }), k0 = La.P(0, 17); o.push(linie(linienzug([Lp, k0]), 1.9), La.kreis(0, -1.5, 6.4, "#FFF3B0", { w: 1.4, tiefe: 0, korn: false }), La.teil([[-20, 0, 1], [-14, 8], [-6, 13], [-4, 18, 1], [4, 18, 1], [6, 13], [14, 8], [20, 0, 1], [0, -2]], "#4F7F78", { glanz: 0.6 }), La.striche([[[-27, 2], [-29, 8], [-27, 14]], [[-32, 4], [-34, 9], [-33, 13]]], 1.3))
    // Cracks in the floor start from the foundation
    o.push(R.linie([[1.0, 0, 1.3], [0.7, 0, 1.6], [0.5, 0, 1.62], [0.1, 0, 2.1], [-0.3, 0, 2.2]], 1.9), R.linie([[0.7, 0, 1.6], [0.62, 0, 1.95], [0.3, 0, 2.5]], 1.4), R.linie([[2.5, 0, 1.5], [2.66, 0, 1.9], [2.5, 0, 2.5]], 1.7), R.linie([[1.6, 0, 1.65], [1.5, 0, 2.1], [1.7, 0, 2.3], [1.62, 0, 2.7]], 1.7))
    o.push(fallhammer(R, 1.74, 0.42, { b: 1.4 }))
    // Dust trickles from the ceiling
    const st = R.C(1.74, R.H, 1.4); { const r = zufall(17), d = [], h = []; for (const [a, n] of [[-50, 20], [61, 14]]) for (let i = 0; i < n; i++) { const t = Math.sqrt(i / n), p = st.P(a + r.um(1.4 + t * 6), -3 - t * 52); (i % 4 === 3 ? d : h).push(kreisPfad(p[0], p[1], r.von(0.7, 1.35))) } o.push(form(h.join(""), "#F4EEDC"), form(d.join(""), "#7A6A58"), st.striche([[[-58, -1], [-50, -2.4], [-43, -1]], [[54, -1], [61, -2.4], [67, -1]]], 1.4)) }
    o.push(ambossPlatz(R, 0.2, 1.75, { heiss: "gelb", band: true, s: 1.05 }))
    // A basket of blanks, finished blades next to it; ear protection for anyone who finds it
    const K = R.C(-1.5, 0, 2.1); o.push(fleck(R, -1.5, 2.15, 0.55, 0.5), ...[-20, -10, 0, 11, 20].map((a, i) => re(K, a - 4, 18, 8, 24 + (i * 7) % 11, ["#9AA7A9", "#7F8E94", "#B08A6A", "#9AA7A9", "#7F8E94"][i], { w: 1.4 })), K.eck([[-30, 26], [30, 26], [26, 0], [-26, 0]], "#6E7A7C", { rost: 0.2 }), K.striche([[[-29, 18], [29, 18]], [[-28, 9], [28, 9]], ...[-18, -6, 6, 18].map(a => [[a, 25], [a * 0.94, 1]])], 1.1))
    o.push(kruemel(R, 0.9, 2.45, 1.4, 0.4, 12, "#8E8472", 7)); const Hp = R.C(1.0, 0, 2.4); o.push(Hp.striche([[[-20, 6], [-20, 12]], [[-4, 8], [-4, 15]], [[14, 6], [14, 13]]], 1.2), form([[-20, 4], [-4, 6], [14, 4]].map(p => kreisPfad(...Hp.P(...p), 2.2)).join(""), F.tinte), form([[-20, 4], [-4, 6], [14, 4]].map(p => kreisPfad(...Hp.P(...p), 1.2)).join(""), "#B9AF98"))
    return o.join("")
}
// 4: oil bath, test bench, magnifier on a swivel arm. Whitewashed wall, tiles, bright light
function schmiede4(R) {
    const o = [schale(R, { wand: "#E2D7BC", art: "ziegel", sockel: "#5E8C80", sockelH: 0.98, leiste: "#E4D9B6", decke: "#9A927F", boden: "#D0C8B2", bodenArt: "kacheln", bodenZwei: "#9FA79C", bodenS: 0.55, alt: 0.06, hell: 0.55, saat: 23 })]
    o.push(kegel(R, -2.05, 2.5, 1.1, { weit: 0.8, o: 0.24 }), kegel(R, 0.95, 2.5, 1.1, { weit: 1.3, o: 0.34 }), schein(R, -0.75, 1.05, 0.95, 0.75, { o: 0.26, boden: 0.9 }))
    o.push(oelbad(R, -2.12, 0.5, { b: 0.96 }), esse(R, -0.75, 0.05, { stufe: 4, feuer: "klein" }))
    o.push(fallhammer(R, 2.28, 0.3, { b: 0.92, schlag: false, ruhig: true, farbe: "#5E8C80" }))
    // Test table
    o.push(fleck(R, 0.95, 1, 0.95, 0.7), bankKasten(R, { x: 0.93, q: 0.1, b: 1.62, farbe: "#4F6C74", front: "#A9C2BA", platte: "#B9C4C2", blech: true }))
    const y = 0.91, T = R.C(0.93, y, 0.6, { gross: 1.3, w: 1.7 }), U = R.C(0.93, y, 0.4, { gross: 1.1, w: 1.6 })
    o.push(pruefstand(U, -40, 0), zerlegt(T, 22, 0.4, 80)); const S = R.C(1.72, 2.32, 0.05, { gross: 1.25, w: 1.6 }); o.push(schwenklupe(S, [-30, 10], [-46, -47], 20))
    o.push(haengelampe(R, 0.95, 1.1, 2.5, { farbe: "#3F6C70", gross: 1.35 }), haengelampe(R, -2.05, 1.1, 2.5, { farbe: "#3F6C70", gross: 1.1 }))
    o.push(ambossPlatz(R, 0.02, 1.95, { heiss: null, band: true, s: 1.05, farbe: "#8E9CA2" }), handhammer(R.C(0.02, 0.46, 1.95), -8, 32, 30, 8))
    return o.join("")
}
// 5: the small blast furnace burns almost white, the iron runs into the mould
function schmiede5(R) {
    const o = [schale(R, { wand: "#D2976C", art: "ziegel", sockel: "#35606C", sockelH: 0.98, leiste: "#E0A03A", decke: "#8F8272", boden: "#C9B08C", bodenArt: "kacheln", bodenZwei: "#A08E78", bodenS: 0.55, alt: 0, hell: 0.5, saat: 24 })], x = -1.12, q = 1.0
    o.push(schein(R, x, 1.6, 1.95, 1.7, { farbe: "#FFD07A", hell: "#FFEDB4", o: 0.36, boden: 1.8, ab: 1.06 }), kegel(R, 1.05, 2.5, 1.1, { weit: 1.0, o: 0.3 }))
    // Blower on the left with pipe to the bustle pipe
    const G = R.C(-2.42, 0.42, 0.45, { w: 1.8 }); o.push(fleck(R, -2.42, 0.6, 0.45, 0.5), R.kiste({ x: -2.42, q: 0.2, b: 0.56, h: 0.14, t: 0.5, farbe: "#8F8A7E" }), R.linie([[-2.42, 0.72, 0.45], [-2.1, 1.0, 0.6], [-1.9, 1.0, 0.8]], 11), R.linie([[-2.42, 0.72, 0.45], [-2.1, 1.0, 0.6], [-1.9, 1.0, 0.8]], 7.6, "#C2873C"), G.kreis(0, 0, 29, "#55808C", { glanz: 0.8 }), G.kreis(0, 0, 18, "#3E5A62", { w: 1.4, tiefe: 1.4 }), G.striche(reihe(6, i => { const a = i * Math.PI / 3; return [[Math.cos(a) * 5, Math.sin(a) * 5], [Math.cos(a + 0.5) * 16, Math.sin(a + 0.5) * 16]] }), 2.4, "#C7D0CF"), G.kreis(0, 0, 5, "#C79A3E", { w: 1.3 }), bolzen(G, kranz(0, 0, 23.4, 9), 1.5))
    // Display wall: breastplate, helmet, three blades
    const W = R.C(0.98, 1.36, 0.04, { w: 1.6 }); o.push(re(W, -76, 0, 152, 92, "#5E4230"), re(W, -70, 6, 140, 80, "#2F5A62", { tiefe: 2 }), bolzen(W, [[-73, 3], [73, 3], [-73, 89], [73, 89]], 1.7, "#E4C67A"), brustpanzer(W, -38, 47, 1.3), helm(W, 8, 48), re(W, -10, 30, 36, 5, "#8E6A46", { w: 1.2 }), re(W, -10, 41, 36, 5, "#8E6A46", { w: 1.2 }), klinge(W, 38, 29, 50, "#A2482C"), klinge(W, 50, 29, 44, "#C79A3E"), klinge(W, 62, 29, 48, "#6E8A5A"), re(W, -9, 14, 34, 10, "#E4C67A", { w: 1.3 }), W.striche([[[-5, 20.6], [21, 20.6]], [[-3, 17.4], [16, 17.4]]], 0.9))
    o.push(fallhammer(R, 2.3, 0.3, { b: 0.92, schlag: false, ruhig: true, farbe: "#35606C", baer: "#C8652E" }))
    // Work table under the display wall with test gauge
    o.push(fleck(R, 1.0, 0.9, 0.9, 0.6), bankKasten(R, { x: 0.98, q: 0.08, b: 1.5, t: 0.5, farbe: "#35606C", front: "#8FB4B0", platte: "#D5DEDC", blech: true })); const T = R.C(0.98, 0.91, 0.5, { gross: 1.2, w: 1.5 }); o.push(gewehr(T, -40, 12, 64, "#9A5F38", 1), re(T, -28, 0, 6, 7, "#7A8A5A", { w: 1.3 }), re(T, 4, 0, 6, 8, "#7A8A5A", { w: 1.3 }), messplatz(R.C(1.5, 0.91, 0.5, { gross: 0.95, w: 1.5 }), 0, 0))
    o.push(haengelampe(R, 1.05, 1.1, 2.5, { farbe: "#C8452E", gross: 1.35 }))
    o.push(hochofen(R, x, q))
    // Channel, mould, ingots
    const f0 = -0.02, qf = 2.12; o.push(fleck(R, f0 + 0.05, qf + 0.3, 0.6, 0.6), rinne(R, [x + 0.14, 0.52, 1.9], [f0 - 0.22, 0.4, qf + 0.24]), R.kiste({ x: f0 + 0.06, q: qf - 0.06, b: 0.76, h: 0.34, t: 0.56, farbe: "#8E6A50", deckel: "#A98464", auf: (E, i, [l, h]) => i === 4 ? voll(feldp(E, 0.1, 0.1, l - 0.1, 0.46), "#F3A23C") + voll(feldp(E, 0.15, 0.16, l - 0.15, 0.4), "#FFFBE6") + linie(eckig(feldp(E, 0.1, 0.1, l - 0.1, 0.46)), 1.4, "#7A2E1A") : i ? "" : linie(linienzug([E(0, h * 0.5), E(l, h * 0.5)]), 1.2) + feld(E, 0.08, 0, 0.15, h, "#6E7A7C", 1.1) + feld(E, l - 0.15, 0, l - 0.08, h, "#6E7A7C", 1.1) })); const D = R.C(f0 + 0.06, 0.34, qf + 0.2); o.push(D.striche([[[-30, 6], [-40, 15]], [[-14, 8], [-18, 20]], [[4, 8], [4, 22]], [[20, 8], [26, 19]], [[34, 5], [44, 12]]], 1.9, "#E8A93A"))
    o.push(ambossPlatz(R, 1.18, 1.95, { heiss: "weiss", band: true, s: 1.05, farbe: "#A3B0B4" }))
    return o.join("")
}
export function schmiede(R, n) { return [schmiedeLeer, schmiede1, schmiede2, schmiede3, schmiede4, schmiede5][n](R) }
