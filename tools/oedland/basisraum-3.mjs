// Rooms of Post 9, third part: water treatment, greenhouse, trade station.
// n = 0 (empty) to 5. Every level shows what its sentence in rules/data/basis.mjs says. Level 0 must not change, it is part of grund.png.
import * as B0 from "./basisbau.mjs"
const { F, L, zufall, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, textur, klecks, glatt, zug, linienzug, reihe, mix, auf2, beschnitten, teil, schale, kegel, fleck, haengelampe, roehre, re, flasche, glas, dose, eimer, sack, uhr, manometer, handrad, kiste3, fass3, ware, leitung, strippe, dampf, bogen, mensch } = B0
export const STUFEN = 5
export const RAHMEN_DICHT = ["wasser"]                 // see basis.mjs. Greenhouse and trade are in the open and remain excluded

// ---- Odds and ends for all three rooms

const schraube = (B, x, y, r = 1.6) => B.kreis(x, y, r, F.stahlhell, { w: 0.9, tiefe: 0 }) + B.striche([[[x - r * 0.6, y - r * 0.5], [x + r * 0.6, y + r * 0.5]]], 0.7)
const doppelt = (d, w, farbe) => linie(d, w) + linie(d, w * 0.48, farbe)
// Beam from points in the room: dark outline, colour, light edge
const balken = (R, pts, w, farbe = "#A67A48") => { const p = pts.map(q => R.P(...q)), d = eckig(p, false); return linie(d, w) + linie(d, w - 3, farbe) + linie(eckig(p.map(q => [q[0] - w * 0.14, q[1] - w * 0.14]), false), Math.max(0.8, w * 0.16), heller(farbe, 0.35)) }
// Light falling from a lamp: width b0 at the top, b1 at the bottom (metres)
const lichtfall = (R, x, q, y0, b0, b1, y1 = 0, farbe = "#FFF9D8", o = 0.4) => beschnitten(R.rahmen, voll([R.P(x - b0 / 2, y0, q), R.P(x + b0 / 2, y0, q), R.P(x + b1 / 2, y1, q), R.P(x - b1 / 2, y1, q)], farbe, o))
// Flat pool of light on the floor, and the same as a glow on the back wall
const lache = (R, x, q, b, t, farbe = "#FFF6D4", o = 0.5) => { const p = R.P(x, 0, q), s = R.mass(q); return beschnitten(B0.bodenflaeche(R), form(kreisPfad(p[0], p[1], b * s, t * s * 0.24), farbe, o)) }
const schein = (R, x, y, r, farbe = "#FFE9A6", o = 0.4, ry = r * 0.86) => { const p = R.P(x, y, 0), s = R.mass(0); const f = (k, n, a) => glatt(reihe(n, i => { const g = i / n * 6.283 + a, d = k * (i % 2 ? 0.94 : 1.05); return [p[0] + Math.cos(g) * r * s * d, p[1] + Math.sin(g) * ry * s * d] }), true, 6); return beschnitten(B0.rueckwand(R), voll(f(1, 14, 0.2), farbe, o * 0.7) + voll(f(0.6, 10, 0.5), "#FFF6D4", o * 0.7)) }
// Sparkle on bare metal
const glanzstern = (B, x, y, r, farbe = "#FFFFFF") => B.eck([[x, y + r], [x + r * 0.16, y + r * 0.16], [x + r, y], [x + r * 0.16, y - r * 0.16], [x, y - r], [x - r * 0.16, y - r * 0.16], [x - r, y], [x - r * 0.16, y + r * 0.16]], farbe, { w: 0.9, tiefe: 0, korn: false, strich: 0, glanz: 0 })
// Heap of bulk material on the floor: art "sand" | "kies" | "erde"
function haufen(R, x, q, b, h, art, saat = 1) {
    const p = R.P(x, 0, q), s = R.mass(q), r = zufall(saat), w = b * s / 2, k = h * s, f = { sand: "#E2C27A", kies: "#A9ABA2", erde: "#7A5A3E" }[art]
    const m = glatt([[p[0] - w, p[1] + 1], [p[0] - w * 0.62, p[1] - k * 0.42], [p[0] - w * 0.2, p[1] - k * 0.94], [p[0] + w * 0.12, p[1] - k], [p[0] + w * 0.5, p[1] - k * 0.52], [p[0] + w, p[1] + 1], [p[0] + w * 0.4, p[1] + k * 0.13], [p[0] - w * 0.4, p[1] + k * 0.13]], true, 3)
    const o = [fleck(R, x, q, b * 0.56, b * 0.5), teil(R.M, m, f, { w: 1.9, tiefe: k * 0.22, licht: [-0.9, -0.5] })]
    return o.join("") + beschnitten(m, koerner(r, p[0], p[1] - k * 0.4, w, k * 0.7, art, Math.round(b * 60)))
}
// Grains in an ellipse: dots for sand, stones for gravel
function koerner(r, x, y, rx, ry, art, n) {
    let d = ""; const st = []
    for (let i = 0; i < n; i++) { const g = r() * 6.28, l = Math.sqrt(r()), a = x + Math.cos(g) * rx * l, b = y + Math.sin(g) * ry * l; if (art === "kies") { const q = klecks(r, a, b, r.von(2.6, 4.6), r.von(2, 3.2), 0.18, 7, 1); st.push(voll(q, r.aus(["#C9CBC0", "#8E938E", "#B5AE9C", "#9AA7A8"])), linie(eckig(q), 1)) } else d += kreisPfad(a, b, r.von(0.6, 1.1)) }
    return art === "kies" ? st.join("") : form(d, art === "sand" ? "#8E6A34" : "#4A3426", 0.75)
}
const spaten = (B, x, y, l = 110, neig = 10) => B.glied([[x, y + 8], [x + neig, y + l]], [3.8, 3.8], F.holz, { w: 1.5 }) + B.glied([[x + neig - 7, y + l], [x + neig + 7, y + l]], [4.4, 4.4], F.holz, { w: 1.4 }) + B.teil([[x - 10, y + 14, 1], [x - 9, y - 4], [x - 1, y - 14, 1], [x + 9, y - 3], [x + 10, y + 15, 1], [x + 2, y + 17]], F.stahlhell, { w: 1.7 }) + B.strich([[x, y + 14], [x - 0.6, y - 4]], 1)

// ---- People. Scale as in the room, looking right (k = -1: to the left)

const G_STEHEN = { kopf: [1, 91], hals: [0, 82], s1: [2, 77], e1: [7, 62], h1: [15, 54], s2: [-1, 77], e2: [-3, 60], h2: [8, 52], hu: [0, 50], k1: [2, 27], f1: [3, 6], k2: [-1, 27], f2: [-3, 6] }
// leute sets the eye in the side view itself: kopf() in szenenbau.mjs outputs an invalid circle there
function leute(R, x, q, { y = 0, gross = 1, gel = {}, schattig = true, auge = true, ...mehr }) {
    const p = R.P(x, y, q), g = { ...G_STEHEN, ...gel }, ko = mehr.kopf || {}, kg = ko.gross || 1, davor = B => (auge && mehr.ansicht !== "hinten" && !ko.zu ? B.punkt(g.kopf[0] + 4 * kg, g.kopf[1] + 0.2, 0.95 * kg) : "") + (mehr.davor ? mehr.davor(B) : "")
    return (schattig && !y ? fleck(R, x, q, 0.35, 0.4) : "") + mensch(R.M, p[0], p[1], R.mass(q) * 0.0178 * gross, { w: 1.8, ...mehr, davor, gel: g }).replace(/<path d="MNaN[^>]*\/>/g, "")
}

// ---- Water treatment

const tropfen = (x, y, s, farbe = "#7FC4C8") => form(eckig(glatt([[x, y - s * 1.5, 1], [x + s * 0.7, y], [x, y + s * 0.7], [x - s * 0.7, y]], true, 1)), farbe) + linie(eckig(glatt([[x, y - s * 1.5, 1], [x + s * 0.7, y], [x, y + s * 0.7], [x - s * 0.7, y]], true, 1)), 1.1)
const pfuetze = (R, x, q, b, t, farbe = "#8FB7B4", saat = 1) => { const p = R.P(x, 0, q), s = R.mass(q), k = klecks(zufall(saat), p[0], p[1], b * s, t * s * 0.24, 0.16, 14); return voll(k, farbe) + linie(eckig(k), 1.5) + form(zug([p[0] - b * s * 0.5, p[1] - 1], [p[0] + b * s * 0.2, p[1] - 2], 1.4) + zug([p[0] - b * s * 0.1, p[1] + 3], [p[0] + b * s * 0.5, p[1] + 2], 1.2), "#F1F6EA") }
// Open masonry basin with water surface. trueb: streaks and suspended matter
function becken(R, x, q, b, t, h, { farbe = "#A8957A", wasser = "#7FB3AE", kachel = false, trueb = 0, saat = 4, glanz = "#F1FAF2" } = {}) {
    const o = [R.kiste({ x, q, b, h, t, farbe, deckel: heller(farbe, 0.2), auf: (E, i, [l, hh]) => {
        if (i === 4) {
            const d = 0.09, p = [E(d, d), E(l - d, d), E(l - d, hh - d), E(d, hh - d)], r = zufall(saat), tief = [E(d, hh - d), E(l - d, hh - d), E(l - d, hh - d - 0.1), E(d, hh - d - 0.1)]
            const z = (u, v, l2, w) => zug(E(l * u, hh * v), E(l * (u + l2), hh * v), w)
            return voll(p, wasser) + voll(tief, dunkler(wasser, 0.3), 0.7) + (trueb ? voll(reihe(4, () => klecks(r, ...E(l * r.von(0.25, 0.75), hh * r.von(0.3, 0.65)), l * 9, 1.8, 0.3, 9)), "#8C7A4E", 0.6) + form(reihe(16, () => kreisPfad(...E(l * r.von(0.14, 0.86), hh * r.von(0.2, 0.75)), r.von(0.6, 1.2))).join(""), "#5E4A2E") : "") + linie(eckig(p), 1.8) + form(z(0.2, 0.6, 0.22, 1.5) + z(0.5, 0.35, 0.3, 1.7) + z(0.3, 0.25, 0.14, 1.2) + z(0.62, 0.62, 0.16, 1.1), glanz)
        }
        if (i > 1) return ""
        return (kachel ? B0.kacheln([E, l, hh], zufall(4), R.M.ton(farbe, 0.4), { s: 0.16, o: 0.5 }) : B0.ziegel([E, l, hh], zufall(4), R.M.ton(farbe, 0.4), 0.4, { l: 0.26, h: 0.11 })) + voll([E(0, 0), E(l, 0), E(l, 0.05), E(0, 0.05)], F.tinte, 0.22)
    } })]
    return fleck(R, x, q + t, b * 0.56, 0.4) + o.join("")
}
// Water jet: arc from a to b (points in the room), splashes at the end
const strahl = (R, a, b, w = 4, farbe = "#A9D3D0", spritz = true) => { const p = R.P(...a), q = R.P(...b), d = `M${B0.n1(p[0])} ${B0.n1(p[1])}Q${B0.n1(mix(p[0], q[0], 0.8))} ${B0.n1(p[1])} ${B0.n1(q[0])} ${B0.n1(q[1])}`; return linie(d, w + 2.2) + linie(d, w, farbe) + linie(d, w * 0.3, "#FFFFFF", 0.9) + (spritz ? linie([[-7, -4, -4, -1], [7, -5, 4, -1], [-11, 0, -7, 1], [11, 0, 7, 1]].map(k => linienzug([[q[0] + k[0], q[1] + k[1]], [q[0] + k[2], q[1] + k[3]]])).join(""), 1.3) : "") }
// Filter barrel on legs, y height of the floor. Window in the belly and open lid show the contents: "sand" | "kies" | "tuch" | "kohle"
function filterfass(R, x, y, farbe, art, { q = 0.3, r = 0.36, h = 0.82, saat = 1, auslauf = 1 } = {}) {
    const o = [fleck(R, x, q + r * 1.6, 0.6, 0.6)], m = q + r, b = r + 0.12
    if (y > 0.5) { for (const k of [-1, 1]) o.push(balken(R, [[x + k * b, 0, q], [x + k * b, y, q]], 5.4, "#8E6A46")); o.push(balken(R, [[x - b, y * 0.22, q], [x + b, y * 0.78, q]], 4.4, "#8E6A46")) }
    if (y > 0.12) { for (const k of [-1, 1]) o.push(balken(R, [[x + k * b, 0, q + r * 2], [x + k * b, y, q + r * 2]], 6.6)); if (y > 0.5) o.push(balken(R, [[x - b, y * 0.8, q + r * 2], [x + b, y * 0.24, q + r * 2]], 5)); o.push(R.kiste({ x, q: q - 0.04, y: y - 0.07, b: b * 2 + 0.16, h: 0.08, t: r * 2 + 0.14, farbe: "#A67A48", auf: (E, i, [l, hh]) => i ? "" : form([0.06, l * 0.5, l - 0.06].map(u => kreisPfad(...E(u, hh / 2), 1.1)).join(""), F.tinte) })) }
    const v = y > 0.12 ? y + 0.01 : 0; o.push(fass3(R, { x, q, y: v, r, h, farbe, offen: true, rost: 0.35 }))
    const p = R.P(x, v + h, m), s = R.mass(m) * r, rr = zufall(saat + 40)
    if (art === "sand" || art === "kies" || art === "kohle") {
        const f = { sand: "#E2C27A", kies: "#A9ABA2", kohle: "#4A4640" }[art], k = glatt([[p[0] - s * 0.88, p[1], 1], [p[0] - s * 0.45, p[1] - s * 0.38], [p[0] + s * 0.06, p[1] - s * 0.54], [p[0] + s * 0.5, p[1] - s * 0.32], [p[0] + s * 0.88, p[1], 1], [p[0] + s * 0.4, p[1] + s * 0.16], [p[0] - s * 0.4, p[1] + s * 0.16]], true, 3)
        o.push(teil(R.M, k, f, { w: 1.8, tiefe: 4 }), beschnitten(k, koerner(rr, p[0], p[1] - s * 0.16, s * 0.84, s * 0.36, art === "kohle" ? "sand" : art, art === "kies" ? 34 : 44)))
        // Front barrel edge above the heap
        o.push(linie(eckig(bogen(p[0], p[1], s, s * 0.2, 180, 0), false), 2.4), linie(eckig(bogen(p[0], p[1] + 1, s, s * 0.2, 180, 0), false), 0.9, heller(farbe, 0.6)))
    } else {
        // Cloth over the rim, tied with string, wet and sagging in the middle
        const T = R.C(x, v + h, m + r * 0.5), w = r * 100 + 3
        o.push(T.teil([[-w, 3, 1], [-w * 0.5, 9], [0, 10], [w * 0.5, 9], [w, 3, 1], [w + 2, -10], [w + 5, -25, 1], [w * 0.62, -20], [w * 0.36, -29, 1], [0, -22], [-w * 0.32, -30, 1], [-w * 0.6, -21], [-w - 5, -27, 1], [-w - 1, -10]], "#F1EAD2", { w: 1.9, tiefe: 3 }), T.kreis(0, 4, w * 0.66, "#D3C39A", { ry: 3.4, w: 1.1, tiefe: 0 }), T.kreis(0, 3.6, w * 0.4, "#A98F5E", { ry: 2, w: 0.9, tiefe: 0 }))
        o.push(T.strich([[-w - 1, -8], [-w * 0.5, -13], [0, -14.6], [w * 0.5, -13], [w + 1, -8]], 3), T.strich([[-w - 1, -8], [-w * 0.5, -13], [0, -14.6], [w * 0.5, -13], [w + 1, -8]], 1.3, "#C39A46"), T.falten([[[-w * 0.7, 2], [-w * 0.78, -22], 0.05], [[-w * 0.3, -2], [-w * 0.32, -26], 0.05], [[w * 0.22, -2], [w * 0.3, -26], -0.05], [[w * 0.66, 2], [w * 0.76, -20], -0.05]], 1.3))
    }
    // Sight glass in the barrel belly
    const G = R.C(x - r * 0.18, v + h * 0.34, m + r), gw = 13, gh = h * 30, fe = [[-gw, 0], [gw, 0], [gw, gh], [-gw, gh]]
    if (art !== "tuch") { o.push(G.eck(fe.map(([a, c]) => [a * 1.22, c * 1.14 - gh * 0.07]), "#6E5A40", { w: 1.5 }), G.eck(fe, { sand: "#E2C27A", kies: "#8E938C", kohle: "#4A4640" }[art], { w: 1.4, tiefe: 0 })); const e = fe.map(k => G.P(...k)), c = G.P(0, gh / 2); o.push(beschnitten(e, koerner(rr, c[0], c[1], gw * G.s * 1.3, gh * G.s * 0.7, art === "kohle" ? "sand" : art, art === "kies" ? 26 : 26) + voll([auf2(e[0], e[3], 0.72), auf2(e[1], e[2], 0.8), e[2], e[3]], "#9FB09A", 0.6)), G.striche([[[-gw + 3, gh * 0.2], [-gw + 3, gh * 0.8]]], 1.4, "#FFFFFF")) }
    // Outlet pipe
    if (auslauf) { const A = R.C(x + r * 0.72, v + 0.1, m + r * 0.7, { k: auslauf }); o.push(A.eck([[-4, -3.4], [15, -3.4], [15, 3.4], [-4, 3.4]], "#B08A3C", { w: 1.6, glanz: 0.7 }), A.strich([[6, 3], [6, 9]], 2.4), A.strich([[1, 9], [11, 9]], 3.4), A.strich([[1, 9], [11, 9]], 1.4, F.rot)) }
    return o.join("")
}
// Upright tank with dome, hoops, rivets, sight glass or gauge. zeichen: "tropfen" | "seife"
// Moss on rock: a cushion with small offshoots, fine outline and short tufts, so that it does not look like a patch of paint
function moospolster(R, x, y, b, h, saat) {
    const q = R.P(x, y, 0), r = zufall(saat * 7 + 3), haupt = klecks(zufall(saat), q[0], q[1], b, h, 0.3, 22), p = [haupt]
    for (let i = 0; i < 9; i++) { const g = r() * 6.283, d = r.von(1.02, 1.4); p.push(klecks(r, q[0] + Math.cos(g) * b * d, q[1] + Math.sin(g) * h * d, r.von(1.4, 4), r.von(1.1, 3), 0.25, 8)) }
    const bue = reihe(Math.round(b * 0.9), () => { const g = r() * 6.283, d = Math.sqrt(r()) * 0.82, a = q[0] + Math.cos(g) * b * d, c = q[1] + Math.sin(g) * h * d; return `M${a - 2} ${c - 1.6}L${a - 0.6} ${c + 0.6}L${a + 0.6} ${c - 2.4}M${a + 0.6} ${c + 0.6}L${a + 2.2} ${c - 1.4}` }).join("")
    return voll(p, "#7F8F58") + form(p.map(k => eckig(k.map(v => [mix(v[0], q[0], 0.3) - 0.8, mix(v[1], q[1], 0.3) - 0.8]))).slice(0, 1).join(""), "#93A366") + linie(p.map(k => eckig(k)).join(""), 0.9, "#3E4A2C", 0.85) + linie(bue, 0.8, "#46542F", 0.9)
}
function tank(R, x, q, r, h, farbe, { fuss = 0.22, fenster = 0, stand = 0.66, wasser = "#7FD0CC", zeiger = true, zeichen = null, punkte = 0, nieten = true } = {}) {
    const o = [fleck(R, x, q + r, r * 1.3, 0.4)]; for (const k of [-1, 1]) o.push(R.linie([[x + k * r * 0.7, 0, q + r * 1.4], [x + k * r * 0.7, fuss + 0.05, q + r * 1.4]], 6), R.linie([[x + k * r * 0.7, 0, q + r * 1.4], [x + k * r * 0.7, fuss + 0.05, q + r * 1.4]], 3, F.stahl), re(R.C(x + k * r * 0.7, 0, q + r * 1.4), -6, -1, 12, 3, F.stahldunkel, { w: 1.2 }))
    o.push(R.rohr([x, fuss, q + r], [x, fuss + h, q + r], r, { farbe, ringe: [[0.1, 0.05], [0.5, 0.04], [0.9, 0.05]], n: 26 }))
    const p = R.P(x, fuss + h, q + r), s = R.mass(q + r) * r, k = [...bogen(p[0], p[1] + s * 0.02, s, -s * 0.44, 180, 0, 16)]; o.push(teil(R.M, k, farbe, { w: 2, tiefe: 6, glanz: 0.8 }), R.C(x, fuss + h + r * 0.4, q + r).eck([[-7, 0], [7, 0], [7, 8], [-7, 8]], F.stahldunkel, { w: 1.6 }))
    const B = R.C(x, fuss + h * 0.62, q + r * 2), w = r * 34, hh = h * 58
    if (nieten) { const N = R.C(x, fuss, q + r * 1.8); o.push(...[0.13, 0.93].flatMap(v => [-0.82, -0.5, -0.17, 0.17, 0.5, 0.82].map(u => N.punkt(u * r * 96, h * 100 * v - (1 - u * u) * r * 12, 1.2)))) }
    // Highlight strips
    { const G = R.C(x, fuss, q + r); o.push(G.striche([[[-r * 74, h * 18], [-r * 74, h * 44]], [[-r * 74, h * 56], [-r * 74, h * 80]]], 2.6, heller(farbe, 0.65), 0.8)) }
    if (fenster) { const y1 = -hh / 2 + hh * stand; o.push(B.eck([[-w / 2 - 3, -hh / 2 - 3], [w / 2 + 3, -hh / 2 - 3], [w / 2 + 3, hh / 2 + 3], [-w / 2 - 3, hh / 2 + 3]], dunkler(farbe, 0.35), { w: 1.6 }), B.eck([[-w / 2, -hh / 2], [w / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]], "#E6F0EA", { w: 1.5, tiefe: 0 }), B.eck([[-w / 2 + 1.6, -hh / 2 + 1.6], [w / 2 - 1.6, -hh / 2 + 1.6], [w / 2 - 1.6, y1], [-w / 2 + 1.6, y1]], wasser, { kontur: false, tiefe: 2 }), B.striche([[[-w / 2 + 2, y1], [w / 2 - 2, y1]]], 1.4), B.striche(reihe(5, i => [[w / 2 - 4, -hh / 2 + hh * (i + 1) / 6], [w / 2, -hh / 2 + hh * (i + 1) / 6]]), 1), ...[[-3, 0.2], [3, 0.4], [-1, 0.62], [2, 0.86]].map(([a, c]) => B.kreis(a, -hh / 2 + c * hh * stand, 1.6, "#F1FAF2", { w: 0.8, tiefe: 0 }))) }
    else if (zeiger) o.push(manometer(B, 0, 4, 9, r * 100 - 20))
    const Z = R.C(x, fuss + h * 0.24, q + r * 2)
    if (zeichen) { o.push(Z.kreis(0, 0, zeichen === "seife" ? 15 : 12, "#F6F0DC", { w: 1.5, tiefe: 0 })); if (zeichen === "tropfen") { const [a, c] = Z.P(0, -2); o.push(tropfen(a, c, 5.4 * Z.s, "#3F8FA0")) } else o.push(Z.strich([[0, 12], [0, 6]], 2.6), Z.teil([[-9, 0, 1], [-4, 6], [4, 6], [9, 0, 1]], "#D9788F", { w: 1.4, tiefe: 0 }), Z.striche([[[-6, -3], [-7.4, -9]], [[-2, -3], [-2.5, -11]], [[2, -3], [2.5, -11]], [[6, -3], [7.4, -9]]], 1.8, "#2F7F92")) }
    if (punkte) { const N = R.C(x, fuss + h * 0.965, q + r * 1.9); void N; const D = R.C(x, fuss + h + r * 0.17, q + r * 1.6); o.push(re(D, -10, -4, 20, 8, F.papier, { w: 1.2, tiefe: 0 }), ...reihe(punkte, i => D.punkt((i - (punkte - 1) / 2) * 4.4, 0, 1.3))) }
    return o.join("")
}
// Return pipe with round flanges: points in the room at any depth
function rohrzug(R, pts, d, farbe, { flansch = true } = {}) {
    const p = pts.map(v => R.P(...v)), s = R.mass(pts[0][2]), w = d * s, dd = eckig(p, false), o = [linie(dd, w + 3.2), linie(dd, w, farbe), linie(eckig(p.map(v => [v[0] - w * 0.2, v[1] - w * 0.2]), false), Math.max(0.9, w * 0.22), heller(farbe, 0.55), 0.9)]
    if (flansch) for (const [i, v] of p.entries()) if (i && i < p.length - 1) { const q = klecks(zufall(1), v[0], v[1], w * 0.66, w * 0.66, 0, 14); o.push(voll(q, farbe), linie(eckig(q), 1.5), form(kreisPfad(v[0] - w * 0.2, v[1] - w * 0.2, w * 0.2), heller(farbe, 0.6))) }
    return o.join("")
}
// Towel or cloth, hanging on the line. B sits at the suspension point
const leintuch = (B, x, b, h, farbe, fleckig = 0) => B.teil([[x - b / 2, 0, 1], [x - b * 0.2, -2.6], [x + b * 0.1, -2], [x + b / 2, 0, 1], [x + b / 2 + 1.6, -h * 0.5], [x + b * 0.46, -h, 1], [x + b * 0.12, -h * 0.95], [x - b * 0.2, -h * 1.03], [x - b / 2 + 1, -h * 0.96, 1], [x - b / 2 - 1.4, -h * 0.5]], farbe, { w: 1.7, tiefe: 4 }) + B.falten([[[x - b * 0.26, -4], [x - b * 0.28, -h * 0.9], 0.03], [[x + b * 0.04, -3], [x + b * 0.02, -h * 0.86], -0.03], [[x + b * 0.3, -3], [x + b * 0.32, -h * 0.9], -0.03]], 1.2) + (fleckig ? voll(klecks(zufall(5 + Math.round(x)), ...B.P(x, -h * 0.56), b * 0.3 * B.s, h * 0.17 * B.s, 0.22), "#B79A62", 0.75) + linie(eckig(klecks(zufall(5 + Math.round(x)), ...B.P(x, -h * 0.56), b * 0.3 * B.s, h * 0.17 * B.s, 0.22)), 0.8, "#8C7040", 0.8) : "") + [-b * 0.4, b * 0.4].map(a => re(B, x + a - 1.8, -5, 3.6, 10, "#A67A48", { w: 1.1 })).join("")
// Fire in an opening or on the floor
const feuer = (B, x, y, b, h) => { const z = (k, f, w) => B.teil([[x - b / 2 * k, y, 1], [x - b * 0.44 * k, y + h * 0.4 * k], [x - b * 0.3 * k, y + h * 0.74 * k, 1], [x - b * 0.14 * k, y + h * 0.44 * k], [x + b * 0.02 * k, y + h * k, 1], [x + b * 0.18 * k, y + h * 0.46 * k], [x + b * 0.34 * k, y + h * 0.7 * k, 1], [x + b * 0.45 * k, y + h * 0.36 * k], [x + b / 2 * k, y, 1]], f, { w, tiefe: 0, korn: false, strich: 0, glanz: 0, kontur: w > 0 }); return z(1, "#E8692A", 1.5) + z(0.7, "#F6A63A", 0) + z(0.4, "#FFE9A0", 0) }
// Large pump from the front: motor on the left, coupling guard, impeller casing on the right. Unit centimetre, 160 wide
function grosspumpe(B, farbe = "#A2482C") {
    const o = [], mot = "#4F8580"
    o.push(re(B, -84, 0, 172, 8, F.stahldunkel), ...[-74, -40, 10, 44, 78].map(a => schraube(B, a, 4, 1.8)), re(B, -76, 8, 12, 8, F.stahl, { w: 1.5 }), re(B, -34, 8, 12, 8, F.stahl, { w: 1.5 }))
    // Motor with cooling fins, terminal box, fan cowl
    o.push(B.teil([[-80, 16, 1], [-80, 62, 1], [-26, 62, 1], [-26, 16, 1]], mot, { glanz: 0.7, tiefe: 9 }), B.striche(reihe(8, i => [[-68 + i * 5.6, 18], [-68 + i * 5.6, 60]]), 1.5), B.striche(reihe(8, i => [[-66.4 + i * 5.6, 40], [-66.4 + i * 5.6, 59]]), 1, heller(mot, 0.55)), B.teil([[-94, 24, 1], [-92, 58], [-80, 62, 1], [-80, 16, 1], [-92, 19]], dunkler(mot, 0.12), { w: 1.9 }), B.striche(reihe(5, i => [[-90, 28 + i * 6], [-83, 28 + i * 6]]), 1.3))
    o.push(re(B, -62, 62, 26, 13, mot), re(B, -64, 74, 30, 4, dunkler(mot, 0.2), { w: 1.4 }), schraube(B, -58, 68), schraube(B, -40, 68), re(B, -54, 28, 18, 11, "#E3C27A", { w: 1.2, tiefe: 0 }), B.striche([[[-51, 35.6], [-39, 35.6]], [[-51, 32], [-43, 32]]], 0.9))
    // Coupling guard with warning stripes
    { const p = [[-26, 24], [-4, 24], [-4, 54], [-26, 54]]; o.push(B.eck(p, F.ocker, { w: 1.8 }), beschnitten(p.map(q => B.P(...q)), voll(reihe(3, i => [B.P(-32 + i * 12, 24), B.P(-26 + i * 12, 24), B.P(-14 + i * 12, 54), B.P(-20 + i * 12, 54)]), "#2E2A26")), umriss(p.map(q => B.P(...q)), 1.8)) }
    // Casing: volute with discharge nozzle upwards
    o.push(B.eck([[34, 60], [62, 60], [62, 96], [34, 96]], farbe, { glanz: 0.6 }), B.teil([[-4, 40], [-2, 60], [14, 76], [36, 80], [62, 74, 1], [70, 56], [70, 34], [58, 14], [34, 6], [10, 12]], farbe, { glanz: 0.7, tiefe: 9 }), re(B, 28, 92, 40, 7, dunkler(farbe, 0.12)), re(B, 28, 100, 40, 7, F.stahl), ...[32, 48, 64].map(a => B.strich([[a, 90], [a, 109]], 2.2)))
    o.push(B.teil([[16, 8, 1], [10, -0.5, 1], [54, -0.5, 1], [48, 10, 1]], farbe, { w: 1.7 }))
    o.push(B.kreis(33, 42, 27, heller(farbe, 0.16), { w: 1.8 }), ...reihe(10, i => schraube(B, 33 + Math.cos(i * 0.628 + 0.2) * 22.6, 42 + Math.sin(i * 0.628 + 0.2) * 22.6, 2.2)), B.kreis(33, 42, 16, F.stahl, { w: 1.7 }), B.kreis(33, 42, 11, F.stahldunkel, { w: 1.3 }), B.kreis(33, 42, 4.4, F.ockerhell, { w: 1.2, tiefe: 0 }), B.striche([[[24, 34], [28, 38]], [[42, 50], [38, 46]], [[25, 50], [28, 46]]], 1.4))
    return o.join("")
}
// Arrow in a circle: restarts by itself
const kreislauf = (B, x, y, r, farbe = "#FFFFFF", w = 2.6) => { const k = (a, b) => reihe(12, i => { const g = (a + (b - a) * i / 11) * Math.PI / 180; return [x + Math.cos(g) * r, y + Math.sin(g) * r] }), pf = a => { const g = a * Math.PI / 180, c = [x + Math.cos(g) * r, y + Math.sin(g) * r], t = [Math.sin(g), -Math.cos(g)]; return B.eck([[c[0] + t[0] * r * 0.95, c[1] + t[1] * r * 0.95], [c[0] + Math.cos(g) * r * 0.6, c[1] + Math.sin(g) * r * 0.6], [c[0] - Math.cos(g) * r * 0.6, c[1] - Math.sin(g) * r * 0.6]], farbe, { w: 0, kontur: false, tiefe: 0, korn: false, strich: 0, glanz: 0 }) }; return B.strich(k(150, 48), w, farbe) + B.strich(k(330, 228), w, farbe) + pf(44) + pf(224) }
// Clear drinking glass
const trinkglas = (B, x, y, h, { voll: v = 0.7, wasser = "#C9F1EC", stern = false } = {}) => { const b = h * 0.32; return B.teil([[x - b, y + h, 1], [x - b * 0.74, y, 1], [x + b * 0.74, y, 1], [x + b, y + h, 1]], "#F4FBF6", { w: 1.7, tiefe: 0, korn: false, strich: 0 }) + (v ? B.eck([[x - b * 0.8 - b * 0.1 * v, y + h * v], [x - b * 0.68, y + 1.6], [x + b * 0.68, y + 1.6], [x + b * 0.8 + b * 0.1 * v, y + h * v]], wasser, { kontur: false, tiefe: 0, korn: false, strich: 0, glanz: 0 }) + B.striche([[[x - b * 0.86, y + h * v], [x + b * 0.86, y + h * v]]], 1.2) : "") + B.striche([[[x - b * 0.56, y + h * 0.2], [x - b * 0.66, y + h * 0.84]]], 1.8, "#FFFFFF") + (stern ? glanzstern(B, x + b * 0.9, y + h * 0.98, h * 0.36) : "") }
// Crumpled handkerchief
const taschentuch = (B, x, y, b) => B.teil([[x - b * 0.52, y, 1], [x - b * 0.5, y + b * 0.22], [x - b * 0.26, y + b * 0.34], [x - b * 0.06, y + b * 0.62, 1], [x + b * 0.12, y + b * 0.4], [x + b * 0.4, y + b * 0.36], [x + b * 0.54, y + b * 0.1], [x + b * 0.36, y - 1, 1]], "#FFFFFF", { w: 1.5, tiefe: 0, strich: 0, korn: false }) + B.striche([[[x - b * 0.06, y + b * 0.52], [x - b * 0.02, y + b * 0.2]], [[x + b * 0.24, y + b * 0.28], [x + b * 0.1, y + b * 0.12]]], 0.9, "#7FA3AA")

const WASSER = [
    { wand: "#9C9A8E", art: "fels", decke: "#827E74", deckeArt: "fels", boden: "#8E897B", bodenArt: "fels", alt: 1, hell: 0.3, saat: 61 },
    { wand: "#ABA695", art: "fels", decke: "#827E74", deckeArt: "fels", boden: "#989080", bodenArt: "fels", alt: 0.6, hell: 0.35, saat: 61 },
    { wand: "#CBC3A8", art: "fels", decke: "#8E8674", deckeArt: "fels", boden: "#B3A88E", alt: 0.4, saat: 61 },
    { wand: "#CDD2BC", art: "glatt", sockel: "#7FA39A", sockelArt: "glatt", sockelH: 1.1, leiste: "#C2873C", boden: "#B4B2A0", alt: 0.22, saat: 66 },
    { wand: "#DCE3D0", art: "glatt", sockel: "#7FB3B4", sockelArt: "kacheln", sockelH: 1.42, leiste: "#F6EFD8", boden: "#C6C6B4", bodenArt: "kacheln", bodenS: 0.6, alt: 0.1, saat: 63 },
    { wand: "#E6EFE4", art: "kacheln", sockel: "#5FA09E", sockelArt: "kacheln", sockelH: 0.96, leiste: "#D9A33C", boden: "#DDE4D6", bodenArt: "kacheln", bodenZwei: "#86B9B2", alt: 0, hell: 0.6, saat: 64 }
]
export function wasser(R, n) {
    const o = []
    o.push(schale(R, WASSER[n]))
    if (n === 0) {
        o.push(leitung(R, [[-R.B + 0.02, 2.35], [-0.2, 2.35], [-0.2, 1.75]], { d: 0.16, farbe: "#8A6A50" })); const p = R.P(-0.2, 1.75, 0.04); o.push(R.kiste({ x: -0.2, q: 0, y: 1.66, b: 0.24, h: 0.12, t: 0.12, farbe: "#7A5A44" }), handrad(R.C(-1.2, 2.35, 0.12), 0, 0, 17, F.rost), handrad(R.C(-1.2, 2.35, 0.12), 0, 0, 17, F.rost))
        o.push(tropfen(p[0], p[1] + 18, 4), tropfen(p[0] + 0.5, p[1] + 50, 3.4), pfuetze(R, -0.1, 0.75, 1.0, 1.3, "#8FAFA6", 5), eimer(R.C(-0.18, 0, 0.45, { gross: 1.1 }), 0, 0, 32, "#9AA5A4", "#7FA89A"))
        // Meter with receiver and moss stains on the wall
        const G = R.C(1.5, 0, 1.2); o.push(fleck(R, 1.5, 1.2, 0.35, 0.4), re(G, -20, 0, 40, 22, F.ocker), G.strich([[-12, 22], [-12, 32], [10, 32], [10, 22]], 3), G.kreis(-6, 11, 8, F.knochen, { w: 1.4 }), G.strich([[-6, 11], [0, 17]], 1.7, F.rot), G.punkt(9, 14, 2.4, F.rot), G.strich([[20, 10], [34, 4], [44, 10], [52, 20]], 2.4), G.glied([[50, 14], [58, 34]], [6, 6], F.stahl, { w: 1.5 }))
        for (const [x, y, b, h, s] of [[-2.1, 0.5, 26, 16, 2], [1.4, 2.3, 34, 18, 4], [2.3, 0.9, 18, 26, 6]]) { o.push(moospolster(R, x, y, b * 0.8, h * 0.8, s)) }
        o.push(L.fels(R.M, ...R.P(2.2, 0, 0.5), 74, 40, { saat: 3, farbe: "#A19D90" }), L.fels(R.M, ...R.P(-2.2, 0, 1.2), 56, 26, { saat: 7, farbe: "#A19D90" }))
        return o.join("")
    }
    if (n === 1) {
        // Three barrels in steps: sand, gravel, cloth. In front on the floor the supplies. At the bottom a basin with murky water
        const trueb = "#B9B384"
        o.push(schein(R, 0.8, 2.12, 0.62, "#FFDF9A", 0.6), lache(R, 0.9, 1.5, 1.5, 1.4, "#FFE9A6", 0.36))
        o.push(leitung(R, [[-R.B + 0.02, 2.86], [-1.98, 2.86], [-1.98, 2.76]], { d: 0.15, farbe: "#8A6A50", q: 0.6 }), R.kiste({ x: -1.98, q: 0.55, y: 2.7, b: 0.22, h: 0.08, t: 0.12, farbe: "#7A5A44" }), handrad(R.C(-2.42, 2.86, 0.7), 0, 0, 14, F.rost))
        o.push(strahl(R, [-1.98, 2.72, 0.66], [-1.97, 2.6, 0.66], 4.4, trueb, false))
        o.push(filterfass(R, -1.98, 1.76, "#5E8A90", "sand", { saat: 3, h: 0.66 }), filterfass(R, -0.84, 1.0, "#A7553A", "kies", { saat: 5, h: 0.66 }), strahl(R, [-1.52, 1.83, 1.0], [-1.1, 1.7, 0.8], 4, trueb))
        o.push(filterfass(R, 0.3, 0.26, "#C79A42", "tuch", { saat: 7, h: 0.66 }), strahl(R, [-0.38, 1.07, 1.0], [0.1, 0.96, 0.8], 4, trueb))
        // Lantern on a hook and line with washed cloths
        { const a = R.P(0.8, R.H, 0.9), b = R.P(0.8, 2.36, 0.9); o.push(linie(linienzug([a, b]), 1.6), B0.laterne(R.M, ...R.P(0.8, 1.96, 0.9), 26)) }
        o.push(linie(`M${R.P(1.16, 2.5, 0.3).join(" ")}Q${R.P(2.0, 2.3, 0.3).join(" ")} ${R.P(R.B, 2.55, 0.3).join(" ")}`, 1.6)); const T = R.C(1.95, 2.4, 0.32); o.push(leintuch(T, -44, 46, 66, "#EFE6CC", 1), leintuch(T, 12, 48, 54, "#E3D7B4", 1))
        o.push(becken(R, 1.72, 0.62, 1.5, 0.95, 0.3, { farbe: "#A8957A", wasser: trueb, trueb: 1, glanz: "#F3EFCB" }), strahl(R, [0.76, 0.33, 1.0], [1.24, 0.27, 1.05], 4, trueb))
        // A glass of it on the rim
        o.push(glas(R.C(2.2, 0.3, 1.54, { gross: 1.4 }), 0, 0, 12, 17, "#C9BE7C"), haufen(R, -2.0, 1.95, 0.95, 0.36, "sand", 3), spaten(R.C(-1.95, 0.2, 2.0), 0, 0, 92, 14), haufen(R, -0.74, 2.05, 0.86, 0.28, "kies", 5))
        // Folded cloths in a crate
        o.push(fleck(R, 0.5, 2.25, 0.5, 0.5), R.kiste({ x: 0.5, q: 2.0, b: 0.78, h: 0.05, t: 0.46, farbe: "#A67A48" })); const K = R.C(0.5, 0.05, 2.3); o.push(K.teil([[-31, 0, 1], [-31, 7], [30, 7], [31, 0, 1]], "#EFE6CC", { w: 1.5 }), K.teil([[-29, 7, 1], [-29, 14], [28, 14], [29, 7, 1]], "#D9CBA0", { w: 1.5 }), K.teil([[-27, 14, 1], [-26, 20], [27, 20], [27, 14, 1]], "#F4EEDA", { w: 1.5 }))
        o.push(pfuetze(R, 1.75, 2.25, 0.5, 0.5, "#A9A884", 8))
        return o.join("")
    }
    if (n === 2) {
        // Two basins one behind the other, a copper kettle and next to it a pot on the same fire
        o.push(balken(R, [[-2.7, 0, 0.12], [-2.7, 2.72, 0.12]], 9, "#8E6A46"), balken(R, [[2.72, 0, 0.12], [2.72, 2.72, 0.12]], 9, "#8E6A46"), balken(R, [[-R.B, 2.76, 0.12], [R.B, 2.76, 0.12]], 11, "#9A7147"), balken(R, [[-2.7, 2.2, 0.12], [-2.2, 2.72, 0.12]], 6, "#8E6A46"), balken(R, [[2.72, 2.2, 0.12], [2.2, 2.72, 0.12]], 6, "#8E6A46"))
        o.push(schein(R, 1.6, 0.6, 1.62, "#FFC07E", 0.42, 1.45), lache(R, 1.5, 1.7, 1.3, 1.6, "#FFC080", 0.42), kegel(R, -0.75, 2.2, 1.1, { weit: 1.25, o: 0.26 }))
        o.push(leitung(R, [[-R.B + 0.02, 2.5], [-2.1, 2.5], [-2.1, 2.36]], { d: 0.14, farbe: "#8A6A50", q: 0.6 }), strahl(R, [-2.1, 2.34, 0.66], [-2.09, 2.12, 0.66], 3.6, "#B9B384", false), filterfass(R, -2.1, 1.2, "#5E8A90", "sand", { saat: 3, h: 0.78 }))
        // Basin one at the back, overflow, basin two in front
        o.push(strahl(R, [-1.7, 1.3, 1.0], [-1.2, 0.72, 0.9], 4, "#B9B384"), becken(R, -0.72, 0.4, 1.5, 0.85, 0.72, { farbe: "#A8806A", wasser: "#A9B88E", trueb: 1, saat: 6 }))
        { const U = R.C(-0.5, 0.6, 1.26); o.push(U.eck([[-11, -2], [11, -2], [13, 8], [-13, 8]], "#8E6A46", { w: 1.7 })); const a = R.P(-0.5, 0.62, 1.32), b = R.P(-0.5, 0.36, 1.75), w0 = 8, w1 = 11, s = [[a[0] - w0, a[1]], [a[0] + w0, a[1]], [b[0] + w1, b[1]], [b[0] - w1, b[1]]]
            const vorn = becken(R, -0.62, 1.32, 1.9, 0.92, 0.36, { farbe: "#A8806A", wasser: "#8CC8C4", saat: 9 }); o.push(vorn, voll(s, "#B9DCD4"), linie(linienzug([s[0], s[3]]) + linienzug([s[1], s[2]]), 1.7), linie([-4, 0, 4].map(k => linienzug([[a[0] + k, a[1] + 3], [b[0] + k * 1.3, b[1] - 2]])).join(""), 1.3, "#FFFFFF"), linie(`M${b[0] - 17} ${b[1] + 1}q6 4 17 4t17 -4`, 1.4)) }
        // Brick stove with two fire holes
        o.push(R.rohr([1.62, 0.7, 0.4], [1.62, R.H, 0.4], 0.09, { farbe: "#5E5A50" }), fleck(R, 1.6, 1.25, 1.05, 0.6))
        o.push(R.kiste({ x: 1.6, q: 0.3, b: 1.86, h: 0.7, t: 0.88, farbe: "#B06A4E", deckel: "#7F8A88", auf: (E, i, [l, h]) => { if (i > 1) return ""; let s = B0.ziegel([E, l, h], zufall(3 + i), i ? "#7E4A3A" : "#B06A4E", 0.3, { l: 0.24, h: 0.105 }); if (!i) for (const u of [0.46, 1.4]) { const bo = [E(u - 0.24, 0.08), E(u + 0.24, 0.08), E(u + 0.24, 0.36), ...reihe(7, k => E(u + Math.cos((k + 1) / 8 * Math.PI) * 0.24, 0.36 + Math.sin((k + 1) / 8 * Math.PI) * 0.12)), E(u - 0.24, 0.36)]; s += voll(bo, "#5A2A1C") + linie(eckig(bo), 5.4) + linie(eckig(bo), 2.6, "#C9A07C") } return s } }))
        for (const x of [1.13, 2.07]) { const H = R.C(x, 0.08, 1.2); o.push(H.glied([[-17, 3], [15, 5]], [5, 5], "#6E4A30", { w: 1.3 }), H.glied([[-13, 7], [17, 2]], [5, 5], "#8A5C38", { w: 1.3 }), feuer(H, 0, 5, 34, 31)) }
        // Kettle with still head, pipe across into the front basin
        o.push(R.rohr([1.12, 0.7, 0.74], [1.12, 1.4, 0.74], 0.4, { farbe: "#C2783C", ringe: [[0.1, 0.05], [0.88, 0.05]], n: 26 })); { const p = R.P(1.12, 1.4, 0.74), s = R.mass(0.74) * 0.4, K = R.C(1.12, 1.4, 1.1); o.push(teil(R.M, bogen(p[0], p[1], s, -s * 0.62, 180, 0), "#D28A48", { w: 2.1, glanz: 0.9, tiefe: 6 }), manometer(R.C(1.12, 1.04, 1.16), 0, 0, 10, 60), re(K, -7, 26, 14, 9, F.stahldunkel, { w: 1.5 }), K.striche([[[-30, -54], [-30, -12]]], 3, "#F3C48E"), ...[-24, -8, 8, 24].map(a => K.punkt(a, -9, 1.3))) }
        o.push(rohrzug(R, [[1.12, 1.76, 0.74], [1.12, 2.06, 0.74], [0.24, 2.06, 0.74], [0.24, 0.62, 1.5]], 0.09, "#C2783C"), ((a, b) => tropfen(a, b, 3, "#BFE8E2"))(...R.P(0.22, 0.48, 1.55)))
        // Pot with ladle, lid askew, steam
        const T = R.C(2.07, 0.7, 0.95); o.push(T.teil([[-27, 30, 1], [-25, 5], [-18, 0], [18, 0], [25, 5], [27, 30, 1]], "#4F5C5E", { glanz: 0.7 }), T.kreis(0, 30, 27, "#C9803A", { ry: 5, w: 1.8, tiefe: 0 }), T.striche([[[-32, 24], [-26, 24]], [[32, 24], [26, 24]]], 4), T.kreis(-9, 30.4, 4, "#E8B45A", { ry: 1.6, w: 1, tiefe: 0 }), T.kreis(7, 28.6, 5, "#A2482C", { ry: 1.7, w: 1, tiefe: 0 }), T.kreis(15, 31.4, 3, "#7F9A3E", { ry: 1.2, w: 0.9, tiefe: 0 }), T.strich([[-2, 30], [16, 58]], 4.2), T.strich([[-2, 30], [16, 58]], 1.9, F.stahlhell)); { const p = T.P(-4, 40); o.push(dampf(p[0], p[1], 36, { w: 4.4, n: 3, o: 0.9 })) }
        // Wood, stool with a bowl and a spoon. It is enough for one person
        { const H = R.C(2.3, 0, 1.75); o.push(fleck(R, 2.3, 1.75, 0.5, 0.5), ...[[-24, 6], [-8, 6], [8, 6], [24, 6], [-16, 19], [0, 19], [16, 19], [-7, 32], [9, 32]].map(([a, b], i) => H.kreis(a, b, 7.6, i % 3 ? "#A67A48" : "#8E6A46", { w: 1.5 }) + H.kreis(a, b, 4.6, "#D9B882", { w: 0.9, tiefe: 0 }) + H.kreis(a, b, 2, "#C49A66", { w: 0.7, tiefe: 0 }))) }
        const S = R.C(0.66, 0, 2.3); o.push(fleck(R, 0.66, 2.3, 0.36, 0.4), S.striche([[[-17, 0], [-13, 34]], [[17, 0], [13, 34]], [[-1, 2], [-1, 34]]], 4.8), S.striche([[[-17, 0], [-13, 34]], [[17, 0], [13, 34]], [[-1, 2], [-1, 34]]], 1.9, "#A67A48"), S.eck([[-22, 33], [22, 33], [20, 40], [-20, 40]], "#B98A58"), S.teil([[-14, 53, 1], [-11, 44], [-5, 40.6], [5, 40.6], [11, 44], [14, 53, 1]], "#F1E7CE", { w: 1.7 }), S.kreis(0, 53, 14, "#C9803A", { ry: 2.8, w: 1.5, tiefe: 0 }), S.strich([[3, 53], [19, 64]], 2.6), S.strich([[3, 53], [19, 64]], 1, F.stahlhell)); { const p = S.P(-2, 57); o.push(dampf(p[0], p[1], 17, { w: 2.4, n: 2, o: 0.9 })) }
        { const a = R.P(-0.75, R.H, 1.1), b = R.P(-0.75, 2.52, 1.1); o.push(linie(linienzug([a, b]), 1.6), B0.laterne(R.M, ...R.P(-0.75, 2.12, 1.1), 26)) }
        return o.join("")
    }
    if (n === 3) {
        // The pump stands in the middle on its plinth. On the right a board counts the iodine drops
        for (const [y, f] of [[2.78, "#4F8580"], [2.58, "#C2783C"]]) o.push(leitung(R, [[-R.B, y], [R.B, y]], { d: 0.1, farbe: f }))
        o.push(kegel(R, -0.35, 2.3, 1.1, { weit: 1.45, o: 0.36 }), kegel(R, 1.95, 2.3, 1.0, { weit: 0.95, o: 0.34 }))
        // Tank and kettle on the left
        o.push(leitung(R, [[-2.32, 2.0], [-2.32, 2.78]], { d: 0.1, farbe: "#4F8580", q: 0.4 }), tank(R, -2.32, 0.1, 0.44, 1.46, "#5E9298", { fenster: 1, stand: 0.72, zeichen: null }))
        o.push(R.kiste({ x: -1.42, q: 0.2, b: 0.8, h: 0.44, t: 0.72, farbe: "#B06A4E", auf: (E, i, [l, h]) => { if (i) return ""; const bo = [E(0.22, 0.05), E(0.58, 0.05), E(0.58, 0.28), E(0.22, 0.28)]; return B0.ziegel([E, l, h], zufall(3), "#B06A4E", 0.3, { l: 0.24, h: 0.105 }) + voll(bo, "#4A4640") + linie(eckig(bo), 1.8) + form(kreisPfad(...E(0.5, 0.16), 1.8), F.ockerhell) + voll([E(0.26, 0.08), E(0.54, 0.08), E(0.54, 0.12), E(0.26, 0.12)], "#F0923A") } }), leitung(R, [[-1.42, 1.38], [-1.42, 2.58]], { d: 0.09, farbe: "#C2783C", q: 0.5 }), R.rohr([-1.42, 0.44, 0.56], [-1.42, 1.18, 0.56], 0.35, { farbe: "#C2783C", ringe: [[0.12, 0.05], [0.88, 0.05]], n: 24 }))
        { const p = R.P(-1.42, 1.18, 0.56), s = R.mass(0.56) * 0.35; o.push(teil(R.M, bogen(p[0], p[1], s, -s * 0.56, 180, 0), "#D28A48", { w: 2, glanz: 0.9, tiefe: 5 }), manometer(R.C(-1.42, 0.84, 0.95), 0, 0, 9, 40)) }
        // Switch box: an arrow in a circle, green lamp
        o.push(R.kiste({ x: -0.55, q: 0, y: 1.42, b: 0.66, h: 0.78, t: 0.16, farbe: "#3F6C70", w: 2 })); const K = R.C(-0.55, 1.42, 0.17); o.push(...[[-28, 5], [28, 5], [-28, 73], [28, 73]].map(([a, b]) => schraube(K, a, b, 1.7)), K.eck([[-22, 24], [22, 24], [22, 68], [-22, 68]], "#F1E7CE", { w: 1.5, tiefe: 0 }), kreislauf(K, 0, 46, 13, "#2E7A4A", 4.4), K.kreis(-12, 13, 5, "#8FE08A", { w: 1.4, tiefe: 0 }), K.kreis(3, 13, 5, "#B8503C", { w: 1.4 }), re(K, 13, 7, 7, 12, F.stahlhell, { w: 1.3 }))
        o.push(strippe(R, [[-0.72, 1.42, 0.12], [-0.64, 1.0, 1.5]], 2.6, "#2E2A26", 0.05))
        // Plinth, pump, pressure pipe upwards, suction pipe to the left into the tank
        o.push(rohrzug(R, [[-2.32, 0.42, 1.05], [-1.2, 0.42, 1.05]], 0.13, "#5E9298"), R.kiste({ x: -0.12, q: 0.95, b: 2.1, h: 0.2, t: 0.85, farbe: "#B9B4A2", deckel: "#CFCAB8", auf: (E, i, [l, h]) => i ? "" : voll(reihe(9, k => [E(k * 0.24, 0), E(k * 0.24 + 0.1, 0), E(k * 0.24 + 0.2, h), E(k * 0.24 + 0.1, h)]).filter(p => p[2][0] < E(l, h)[0]), F.ocker, 0.9) }))
        o.push(rohrzug(R, [[0.37, 1.3, 1.2], [0.37, 2.42, 0.6]], 0.17, "#5E9298", { flansch: false }), re(R.C(0.37, 2.42, 0.5), -12, -2, 24, 8, F.stahl), leitung(R, [[0.37, 2.44], [0.37, 2.76]], { d: 0.12, farbe: "#5E9298" }))
        const P = R.C(-0.12, 0.2, 1.5, { w: 2, gross: 1.04 }); o.push(grosspumpe(P), manometer(P, 48, 128, 10, 80), P.strich([[48, 118], [48, 109]], 4))
        // It is running: shaking left and right, drops at the flange
        o.push(P.striche([[[-100, 26], [-104, 34], [-100, 42]], [[-107, 22], [-112, 34], [-107, 46]], [[78, 26], [82, 34], [78, 42]], [[85, 22], [90, 34], [85, 46]]], 2.2), P.striche([[[-58, 84], [-54, 89], [-50, 84], [-46, 89]]], 1.8))
        // Board with tally marks: five and five and five. Ilke's scarf on the hook
        const Tt = R.C(1.32, 1.36, 0.05); o.push(re(Tt, -2, -2, 124, 86, "#8E6A46"), re(Tt, 4, 4, 112, 74, "#33504C", { w: 1.5, tiefe: 0 })); { const [a, b] = Tt.P(20, 54); o.push(tropfen(a, b, 12 * Tt.s, "#D98A3A")) }
        for (let j = 0; j < 3; j++) for (let g = 0; g < (j === 2 ? 2 : j ? 3 : 2); g++) { const u = (j ? 12 : 42) + g * 34, v = 56 - j * 22; o.push(Tt.striche(reihe(4, i => [[u + i * 5.6, v], [u + i * 5.6 + 0.8, v + 14]]), 2, "#F4F0E0")); if (!(j === 2 && g === 1)) o.push(Tt.strich([[u - 4, v + 2], [u + 22, v + 13]], 2, "#F4F0E0")) }
        o.push(re(Tt, 90, -4, 22, 4, "#F4F0E0", { w: 1, tiefe: 0 }))
        // Table with dropper bottle in a stand, glasses getting browner and browner
        const X = 1.95; o.push(fleck(R, X, 1.1, 0.9, 0.6), ...[[-0.62, 0.45], [0.62, 0.45], [-0.62, 1.0], [0.62, 1.0]].map(([a, q]) => R.kiste({ x: X + a, q, b: 0.07, h: 0.76, t: 0.07, farbe: "#8E6A46", w: 1.5 })), R.kiste({ x: X, q: 0.42, y: 0.2, b: 1.3, h: 0.05, t: 0.62, farbe: "#A67A48", w: 1.5 }), kiste3(R, { x: X - 0.3, q: 0.5, y: 0.25, b: 0.5, h: 0.28, t: 0.4, saat: 2 }), R.kiste({ x: X, q: 0.38, y: 0.76, b: 1.46, h: 0.07, t: 0.72, farbe: "#C9A06A", deckel: "#E9E2CC" }))
        const J = R.C(X, 0.83, 0.75, { gross: 1.16 }); o.push(re(J, -56, 0, 30, 3, F.stahldunkel, { w: 1.4 }), J.strich([[-52, 2], [-52, 56], [-34, 56]], 3.4), J.teil([[-44, 66, 1], [-44, 46], [-36, 36], [-35, 28, 1], [-31, 28, 1], [-30, 36], [-22, 46], [-22, 66, 1]], "#A8602A", { w: 1.7, glanz: 0.8 }), re(J, -38, 65, 10, 5, "#3E3A34", { w: 1.2 }), re(J, -42, 46, 18, 11, F.papier, { w: 1, tiefe: 0 })); { const [a, b] = J.P(-33, 21); o.push(tropfen(a, b, 3.2, "#C9702A")) }
        ;["#D9803A", "#E3A25A", "#EDC48C", "#F4E2C2"].forEach((f, i) => o.push(trinkglas(J, -33 + i * 19 + (i ? 4 : 0), i ? 0 : 3, 15, { wasser: f, voll: 0.72 }))); o.push(flasche(J, 44, 0, 27, "#A9713C"), flasche(J, 53, 0, 21, "#A9713C"))
        o.push(haengelampe(R, -0.35, 1.2, 2.36, { farbe: "#3F7F78", gross: 1.1 }), haengelampe(R, 1.95, 1.1, 2.36, { farbe: "#3F7F78" }))
        { const S = R.C(1.15, 0, 1.85); o.push(fleck(R, 1.15, 1.85, 0.32, 0.4), S.striche([[[-15, 0], [-11, 42]], [[15, 0], [11, 42]], [[-13, 18], [13, 18]]], 4.4), S.striche([[[-15, 0], [-11, 42]], [[15, 0], [11, 42]], [[-13, 18], [13, 18]]], 1.7, "#B98A58"), S.kreis(0, 44, 18, "#A67A48", { ry: 4.6, w: 1.8, tiefe: 2 }), S.teil([[-13, 46, 1], [-8, 50], [6, 50], [13, 45, 1], [15, 26], [12, 10, 1], [6, 13], [4, 28], [2, 44], [-12, 43]], "#9A5FB0", { w: 1.7 }), S.striche([[[7, 12], [6.4, 7]], [[9.4, 12], [9.4, 6]], [[12, 11], [12.6, 6]]], 1.3, "#9A5FB0")) }
        return o.join("")
    }
    if (n === 4) {
        // Four tanks in a row. The fourth feeds only the shower
        const blau = "#4F8FA0", warm = "#D08A4A"
        o.push(lichtfall(R, -0.9, 1.1, R.H - 0.2, 2.1, 3.0, 0, "#FFF9D8", 0.3), leitung(R, [[-R.B, 2.8], [-0.2, 2.8]], { d: 0.1, farbe: blau }), roehre(R, -0.9, 1.3, 2.2))
        // Shower niche: white tiles to the top
        { const E = R.wand.hinten[0], a = R.B + 1.12, b = R.B + 2.62, p = [E(a, 0), E(b, 0), E(b, 2.5), E(a, 2.5)]; o.push(voll(p, "#F1F4EA"), B0.kacheln([(u, v) => E(a + u, v), b - a, 2.5], zufall(5), "#F1F4EA", { s: 0.2, o: 0.42, bunt: 0.1, fehlt: 0 }), voll([E(a, 1.5), E(b, 1.5), E(b, 1.62), E(a, 1.62)], "#D98A5A"), umriss(p, 1.8)) }
        ;[-2.36, -1.46, -0.56].forEach((x, i) => { o.push(leitung(R, [[x, 2.0], [x, 2.8]], { d: 0.1, farbe: blau, q: 0.4 }), tank(R, x, 0.08, 0.41, 1.52, [blau, "#5EA39A", blau][i], { fenster: 1, stand: [0.86, 0.7, 0.8][i], zeichen: "tropfen", punkte: i + 1 })) })
        o.push(tank(R, 0.42, 0.08, 0.41, 1.52, warm, { fenster: 1, stand: 0.6, wasser: "#BFE3E0", zeichen: "seife", punkte: 4 }))
        o.push(rohrzug(R, [[0.42, 2.02, 0.5], [0.42, 2.62, 0.5], [1.86, 2.62, 0.5], [1.86, 2.36, 0.6]], 0.1, warm))
        // Manifold of the three drinking tanks with tap
        o.push(rohrzug(R, [[-2.36, 0.34, 1.05], [0.0, 0.34, 1.05]], 0.1, "#C9D0CC", { flansch: false }), ...[-1.91, -1.01].map(x => handrad(R.C(x, 0.52, 1.1), 0, 0, 10, F.rot) + R.C(x, 0.34, 1.1).strich([[0, 0], [0, 12]], 2.4))); { const A = R.C(-0.02, 0.34, 1.1); o.push(A.strich([[0, 0], [12, 0], [12, -10]], 7), A.strich([[0, 0], [12, 0], [12, -10]], 3.8, "#C9D0CC"), eimer(R.C(0.12, 0, 1.35), 0, 0, 24, "#AEB9B8", "#9FE0DA")) }
        // Shower: tray, shower head, water, curtain on rings
        o.push(R.kiste({ x: 1.88, q: 0.2, b: 1.46, h: 0.2, t: 1.15, farbe: "#7FB3B4", deckel: "#EEF3EA", auf: (E, i, [l, h]) => i === 4 ? (p => voll(p, "#BFE3E0") + linie(eckig(p), 1.4) + form(kreisPfad(...E(l / 2, h * 0.5), 4.4, 1.8), F.stahl) + linie(kreisPfad(...E(l / 2, h * 0.5), 4.4, 1.8), 1))([E(0.1, 0.1), E(l - 0.1, 0.1), E(l - 0.1, h - 0.1), E(0.1, h - 0.1)]) : i ? "" : B0.kacheln([E, l, h], zufall(6), "#7FB3B4", { s: 0.1, o: 0.5 }) }))
        const D = R.C(1.86, 2.3, 0.62); o.push(D.eck([[-3, 0], [3, 0], [4, 10], [-4, 10]], F.stahl, { w: 1.5 }), D.teil([[-17, -7, 1], [-9, 1], [9, 1], [17, -7, 1], [0, -9]], F.stahlhell, { glanz: 0.8, w: 1.8 }))
        o.push(D.striche(reihe(9, i => { const u = -14 + i * 3.5; return [[u, -12], [u * 1.7, -200 + Math.abs(i - 4) * 3]] }), 1.7, "#6FB3BE"), D.striche(reihe(8, i => { const u = -12 + i * 3.5; return [[u * 1.1, -26 - i % 3 * 16], [u * 1.35, -88 - i % 2 * 20]] }), 1.3, "#FFFFFF"))
        { const a = R.P(1.9, 0.28, 0.9); o.push(dampf(a[0] - 26, a[1] - 40, 44, { w: 6, n: 2, o: 0.7, saat: 3 }), dampf(a[0] + 30, a[1] - 48, 40, { w: 5, n: 2, o: 0.7, saat: 6 })); for (const [u, v, s] of [[-22, 3, 7], [-10, 5, 5], [4, 4, 8], [17, 5, 5], [27, 3, 6], [-4, 9, 4], [12, 10, 4]]) o.push(form(kreisPfad(a[0] + u, a[1] - v, s), "#FFFFFF"), linie(kreisPfad(a[0] + u, a[1] - v, s), 1.1)) }
        // Rod and curtain
        o.push(R.linie([[1.12, 2.22, 0.2], [1.12, 2.22, 1.35], [2.64, 2.22, 1.35], [2.64, 2.22, 0.2]], 3.8), R.linie([[1.12, 2.22, 0.2], [1.12, 2.22, 1.35], [2.64, 2.22, 1.35], [2.64, 2.22, 0.2]], 1.7, F.stahlhell))
        const V = (x, b, k) => { const B = R.C(x, 2.2, 1.36, { k }), h = 196, w = b * 100, st = 5, p = [[0, 0, 1], [w, 0, 1], [w + 4, -h * 0.5], [w - 2, -h, 1], ...reihe(st, i => [w - 2 - (i + 0.5) * w / st, -h - (i % 2 ? 0 : 5)]), [-2, -h, 1], [1, -h * 0.5]]; const pf = B.G(p); return B.teil(p, "#F4EEDC", { w: 1.9, tiefe: 6 }) + beschnitten(pf, voll(reihe(3, i => [B.P((i + 0.2) * w / 3, 4), B.P((i + 0.62) * w / 3, 4), B.P((i + 0.66) * w / 3 + 2, -h - 8), B.P((i + 0.24) * w / 3 + 2, -h - 8)]), "#C9583C", 0.85)) + B.falten(reihe(4, i => [[(i + 0.8) * w / 4.6, -6], [(i + 0.8) * w / 4.6 + 1, -h + 6], 0.02]), 1.5) + umriss(pf, 1.9) + reihe(5, i => B.kreis(i * w / 4, 3, 2.6, F.stahlhell, { w: 1.1, tiefe: 0 })).join("") }
        o.push(V(1.14, 0.42, 1), V(2.64, 0.3, -1))
        // Duck on the rim
        { const B = R.C(1.98, 0.2, 1.33, { gross: 1.15 }); o.push(B.teil([[-9, 0], [-12, 6], [-15, 11, 1], [-6, 9], [2, 9], [8, 6], [7, 0]], "#F2C230", { w: 1.5 }), B.kreis(6, 13, 5.6, "#F2C230", { w: 1.5 }), B.eck([[10.6, 14], [16, 12], [10.6, 10.6]], "#D9702A", { w: 1.1, tiefe: 0 }), B.punkt(7.4, 14.6, 1)) }
        // Wash tub with the old coat, washboard; bench with clean things, the boots underneath
        { const Z = R.C(-2.02, 0, 1.95, { gross: 1.12 }); o.push(fleck(R, -2.02, 1.95, 0.6, 0.5), Z.eck([[16, 20], [34, 24], [26, 66], [8, 62]], "#A67A48", { w: 1.7 }), Z.eck([[17, 26], [30, 29], [25, 56], [12, 53]], F.stahlhell, { w: 1.2, tiefe: 0 }), Z.striche(reihe(6, i => [[16.4 - i * 0.7, 29 + i * 4.4], [29 - i * 0.8, 32 + i * 4.4]]), 1.1), Z.teil([[-46, 34, 1], [-38, 0, 1], [38, 0, 1], [46, 34, 1]], "#8FA0A2", { glanz: 0.7 }), Z.striche([[[-43, 22], [0, 18], [43, 22]], [[-40, 9], [0, 5], [40, 9]]], 1.3), Z.kreis(0, 34, 46, "#BFE3E0", { ry: 7, w: 1.9, tiefe: 0 }), Z.teil([[-50, 40], [-40, 46], [-18, 42], [-6, 36], [-10, 30], [-34, 30], [-44, 16], [-54, 10], [-58, 22]], "#7A6248", { w: 1.8, tiefe: 4 }), Z.falten([[[-44, 38], [-50, 18], 0.1], [[-30, 38], [-38, 28], 0.1]], 1.3)); for (const [a, b, c] of [[-2, 37, 7], [8, 40, 8], [19, 37, 6], [28, 35, 5], [12, 46, 5], [1, 44, 5]]) o.push(Z.kreis(a, b, c, "#FFFFFF", { w: 1.1, tiefe: 0, korn: false })) }
        { const B = R.C(-0.3, 0, 2.5, { gross: 0.94 }); o.push(fleck(R, -0.3, 2.5, 0.85, 0.4), B.striche([[[-52, 0], [-52, 36]], [[52, 0], [52, 36]]], 7), B.striche([[[-52, 0], [-52, 36]], [[52, 0], [52, 36]]], 3.6, "#8E6A46"), re(B, -62, 35, 124, 7, "#C49A62"), re(B, -46, 42, 40, 7, "#6E9A94", { w: 1.6 }), re(B, -45, 49, 38, 6, "#D9A33C", { w: 1.6 }), re(B, -43, 55, 36, 6, "#F4EEDC", { w: 1.6 }), B.glied([[14, 48], [40, 48]], [12, 12], "#F4EEDC", { w: 1.7 }), B.kreis(41, 48, 5.8, "#E9E2CC", { w: 1.2, tiefe: 0 }), B.kreis(41, 48, 2.6, "#F4EEDC", { w: 0.9, tiefe: 0 }), re(B, 50, 42, 10, 5, "#D98AA0", { w: 1.2 }))
            for (const [a, k] of [[-26, 1], [-6, 1]]) o.push(B.teil([[a - 7, 26, 1], [a + 5, 26, 1], [a + 6, 13], [a + 17, 9], [a + 18, 1, 1], [a - 7, 1, 1]], "#6A4A32", { w: 1.7 }), B.eck([[a - 8, -1], [a + 19, -1], [a + 19, 3], [a - 8, 3]], "#8E7A58", { w: 1.3 }), B.striche([[[a + 4, 20], [a + 9, 17]], [[a + 5, 16], [a + 10, 14]]], 1.2)), void k }
        return o.join("")
    }
    // The plant from the time before. Everything shiny, the type plate most of all
    const chrom = "#D3DEDA", glut = "#8FE6DC", messing = "#DDB24E", email = "#EDEFE2"
    o.push(leitung(R, [[-R.B, 2.88], [R.B, 2.88]], { d: 0.1, farbe: messing }), roehre(R, -1.3, 1.2, 2.2), roehre(R, 1.6, 1.2, 1.6), lichtfall(R, -0.95, 0.6, R.H - 0.2, 3.4, 3.8, 0, "#FFFFF0", 0.34), lichtfall(R, 1.75, 0.9, R.H - 0.2, 1.4, 2.0, 0, "#FFFFF0", 0.34))
    // Reflection on the shiny floor
    o.push(beschnitten(R.rahmen, voll([R.P(-2.5, 0, 1.15), R.P(0.55, 0, 1.15), R.P(0.75, 0, 2.2), R.P(-2.75, 0, 2.2)], "#C9F1EA", 0.6) + linie([-2.2, -1.5, -0.7, 0.1].map(x => linienzug([R.P(x, 0, 1.3), R.P(x * 1.06, 0, 1.9)])).join(""), 5, "#FFFFFF", 0.7)))
    // Base, head piece, columns
    o.push(fleck(R, -0.98, 1.05, 1.75, 0.5), R.kiste({ x: -0.98, q: 0.2, b: 3.2, h: 0.72, t: 0.8, farbe: email, deckel: "#F8F8EE", w: 2.2, schmutz: 0, auf: (E, i, [l, h]) => i ? "" : voll([E(0, 0), E(l, 0), E(l, 0.09), E(0, 0.09)], "#5FA09E") + linie(linienzug([E(0, 0.09), E(l, 0.09)]) + [0.78, 2.42].map(u => linienzug([E(u, 0.09), E(u, h)])).join(""), 1.4) + form([0.05, 0.73, 0.83, 2.37, 2.47, 3.15].flatMap(u => [0.15, h - 0.06].map(v => kreisPfad(...E(u, v), 1.3))).join(""), F.tinte) }))
    const xs = [-2.22, -1.4, -0.56, 0.26], sp = [0.94, 0.78, 0.88, 0.7]
    xs.forEach((x, i) => {
        const q = 0.6, r = 0.27, a = R.P(x, 0.8, q), b = R.P(x, 2.14, q), s = R.mass(q) * r, y1 = mix(a[1], b[1], sp[i]), p = [[a[0] - s, a[1]], [a[0] + s, a[1]], [b[0] + s, b[1]], [b[0] - s, b[1]]], rr = zufall(i * 5 + 3)
        o.push(voll(p, "#EAF7F2"), voll([[a[0] - s, a[1]], [a[0] + s, a[1]], [a[0] + s, y1], [a[0] - s, y1]], ["#7FDCD6", glut, "#A5EDE4", "#D6FAF4"][i]), voll([[a[0] + s * 0.52, a[1]], [a[0] + s, a[1]], [a[0] + s, y1], [a[0] + s * 0.52, y1]], "#3F9FA0", 0.32), form(kreisPfad(a[0], y1, s, s * 0.16), "#F1FFFB"), linie(kreisPfad(a[0], y1, s, s * 0.16), 1.2))
        // Packing: carbon and sand on the left, towards the right nothing but water
        if (i < 2) { const f = i ? "#E2C27A" : "#4A5250", y0 = mix(a[1], b[1], 0.3), k = [[a[0] - s + 1, a[1]], [a[0] + s - 1, a[1]], [a[0] + s - 1, y0], [a[0], y0 - 4], [a[0] - s + 1, y0]]; o.push(voll(k, f), linie(eckig(k.slice(2), false), 1.4), beschnitten(k, koerner(rr, a[0], (a[1] + y0) / 2, s, (a[1] - y0) * 0.6, i ? "sand" : "kies", i ? 40 : 26))) }
        for (let k = 0; k < 11 - i * 2; k++) { const c = [a[0] + rr.um(s * 0.62), mix(a[1], b[1], rr.von(i < 2 ? 0.36 : 0.06, sp[i] - 0.08))], g = rr.von(1.3, 3); o.push(form(kreisPfad(...c, g), "#FFFFFF"), linie(kreisPfad(...c, g), 0.8, "#2F7F80")) }
        o.push(voll([[a[0] - s * 0.72, a[1] - 5], [a[0] - s * 0.42, a[1] - 5], [b[0] - s * 0.42, b[1] + 6], [b[0] - s * 0.72, b[1] + 6]], "#FFFFFF", 0.75), linie(eckig(p), 2.2))
        o.push(R.rohr([x, 0.72, q], [x, 0.84, q], 0.33, { farbe: messing, n: 24 }), R.rohr([x, 2.1, q], [x, 2.24, q], 0.33, { farbe: messing, n: 24 }))
    })
    // Connecting pipes: each across the top
    o.push(R.kiste({ x: -0.98, q: 0.24, y: 2.22, b: 3.2, h: 0.36, t: 0.7, farbe: email, w: 2.2, schmutz: 0, auf: (E, i, [l, h]) => i ? "" : linie(linienzug([E(0, 0.07), E(l, 0.07)]), 1.1) + [0.38, 1.2, 2.04, 2.86].map((u, k) => form(kreisPfad(...E(u, 0.22), 5), ["#8FE08A", "#8FE08A", "#8FE08A", "#FFFFFF"][k]) + linie(kreisPfad(...E(u, 0.22), 5), 1.5) + form(kreisPfad(E(u, 0.22)[0] - 1.4, E(u, 0.22)[1] - 1.4, 1.4), "#FFFFFF")).join("") + form([0.05, l - 0.05].flatMap(u => [0.13, h - 0.05].map(v => kreisPfad(...E(u, v), 1.3))).join(""), F.tinte) }))
    // Type plate, a cleaning rag in front
    const U = R.C(-0.98, 0, 1.02); o.push(U.eck([[-66, 17], [66, 17], [66, 62], [-66, 62]], "#8C6426", { w: 2 }), U.eck([[-63, 20], [63, 20], [63, 59], [-63, 59]], "#F0C95E", { w: 1.3, tiefe: 3, glanz: 1 }), ...[[-58, 25], [58, 25], [-58, 54], [58, 54]].map(([a, b]) => schraube(U, a, b, 2.4)), U.eck([[-48, 26], [-22, 26], [-22, 53], [-48, 53]], "#B98A2E", { w: 1.2, tiefe: 0 }), U.striche([[[-14, 50], [44, 50]]], 3.4, "#6A4414"), U.striche([[[-14, 42], [30, 42]], [[-14, 35.6], [48, 35.6]], [[-14, 29], [20, 29]], [[28, 29], [40, 29]]], 1.7, "#6A4414"))
    { const [a, b] = U.P(-35, 38); o.push(tropfen(a, b, 9 * U.s, "#F9E7A8")) } o.push(U.eck([[-2, 20.6], [10, 20.6], [26, 58.6], [14, 58.6]], "#FFFFFF", { kontur: false, tiefe: 0, strich: 0, korn: false, o: 0.5 }), glanzstern(U, 57, 60, 17), glanzstern(U, -62, 22, 10))
    // Fittings on the doors left and right
    o.push(manometer(U, -118, 44, 14, 30, messing), manometer(U, -92, 44, 9, -40, messing), U.striche([[[-126, 22], [-100, 22]]], 5), U.striche([[[-126, 22], [-100, 22]]], 2.4, chrom), handrad(U, 112, 40, 17, messing), U.striche([[[88, 20], [88, 58]]], 5), U.striche([[[88, 20], [88, 58]]], 2.4, chrom))
    // Drinking fountain on the right: tiled column, brass tap, clear jet into the glass
    const xb = 1.72; o.push(rohrzug(R, [[0.62, 0.5, 0.9], [1.3, 0.5, 0.9]], 0.1, messing), fleck(R, xb, 1.4, 0.7, 0.5), R.kiste({ x: xb, q: 0.62, b: 0.94, h: 0.74, t: 0.74, farbe: "#7FC0BA", schmutz: 0, auf: (E, i, [l, h]) => i > 1 ? "" : B0.kacheln([E, l, h], zufall(4 + i), i ? "#4F8580" : "#8CC8C0", { s: 0.157, o: 0.5, fehlt: 0, bunt: 0.3 }) }), R.kiste({ x: xb, q: 0.56, y: 0.74, b: 1.1, h: 0.13, t: 0.86, farbe: "#F6F6EC", schmutz: 0, w: 2.1, auf: (E, i, [l, h]) => i === 4 ? (p => voll(p, "#C6F3EC") + linie(eckig(p), 1.6) + form(zug(E(l * 0.25, h * 0.4), E(l * 0.5, h * 0.4), 1.6) + zug(E(l * 0.55, h * 0.62), E(l * 0.75, h * 0.62), 1.4), "#FFFFFF"))([E(0.12, 0.12), E(l - 0.12, 0.12), E(l - 0.12, h - 0.12), E(0.12, h - 0.12)]) : "" }))
    const N = R.C(xb, 0.87, 0.74); o.push(N.strich([[-30, 0], [-30, 46], [-22, 56], [-6, 56], [0, 47], [0, 40]], 10), N.strich([[-30, 0], [-30, 46], [-22, 56], [-6, 56], [0, 47], [0, 40]], 6.4, messing), N.strich([[-32, 4], [-32, 44]], 1.8, "#FFF3C0"), re(N, -36, -1, 12, 5, messing, { w: 1.5 }), re(N, -5, 37, 10, 5, messing, { w: 1.5 }), N.striche([[[-30, 56], [-30, 64]], [[-38, 65], [-22, 65]]], 3.4), N.striche([[[-38, 65], [-22, 65]]], 1.6, "#FFF3C0"))
    { const G = R.C(xb + 0.02, 0.87, 1.02, { gross: 1.3 }); o.push(N.glied([[0, 37], [0, 6]], [4.4, 5.4], "#D6FAF4", { w: 1.4, tiefe: 0, korn: false }), trinkglas(G, 0, -4, 23, { voll: 0.8, wasser: "#D6FAF4", stern: true })) }
    // String with handkerchiefs
    o.push(linie(`M${R.P(0.98, 2.42, 0.1).join(" ")}Q${R.P(1.85, 2.18, 0.1).join(" ")} ${R.P(R.B, 2.4, 0.1).join(" ")}`, 1.5)); const Y = R.C(1.86, 2.3, 0.12); for (const [a, f, d] of [[-56, "#FFFFFF", 1], [-18, "#D9E8F0", 0], [20, "#FFFFFF", -1], [58, "#F6DCCB", 2]]) o.push(leintuch(R.C(1.86, 2.3 + (a * a) / 52000 * 1.6, 0.12), a, 28, 30, f), Y.striche([[[a - 9, -8], [a + 9, -8]], [[a - 9, -25], [a + 9, -25]]], 0.9, d ? "#4F8FA0" : "#C9583C"))
    // Round table: glasses for everyone, crumpled handkerchiefs
    const tx = 0.62, T = R.C(tx, 0, 2.15); o.push(fleck(R, tx, 2.15, 0.6, 0.4), T.strich([[0, 0], [0, 44]], 8), T.strich([[0, 0], [0, 44]], 4.4, "#8E6A46"), T.teil([[-20, 0, 1], [-6, 6], [6, 6], [20, 0, 1], [0, -3]], "#8E6A46"), T.teil([[-54, 47, 1], [54, 47, 1], [57, 26, 1], [40, 21], [20, 28], [0, 20], [-20, 28], [-40, 21], [-57, 27, 1]], "#FBF8EC", { w: 1.9 }), T.falten([[[-36, 45], [-40, 25], 0.05], [[-12, 45], [-18, 28], 0.05], [[12, 45], [18, 28], -0.05], [[36, 45], [40, 25], -0.05]], 1.3), T.kreis(0, 48, 54, "#FFFFFF", { ry: 8.6, w: 1.9, tiefe: 0 }))
    o.push(trinkglas(T, -30, 49, 19, { wasser: "#D6FAF4" }), trinkglas(T, -12, 50, 19, { wasser: "#D6FAF4" }), trinkglas(T, 40, 47, 19, { wasser: "#D6FAF4", voll: 0.5 }), taschentuch(T, 13, 44, 30), taschentuch(R.C(1.46, 0, 2.3), 0, 0, 26))
    // Cleaning things
    { const Q = R.C(-1.95, 0, 1.9); o.push(fleck(R, -1.95, 1.9, 0.45, 0.4), eimer(Q, -6, 0, 30, messing, "#E6F7F2"), Q.teil([[-22, 32, 1], [-10, 36], [-4, 30], [-6, 14], [-10, 8, 1], [-16, 12], [-19, 22]], "#D98A8A", { w: 1.7 }), Q.falten([[[-10, 32], [-10, 12], 0.05], [[-16, 30], [-15, 14], 0.05]], 1.2), dose(Q, 22, 0, 16, 13, "#C9583C"), Q.kreis(22, 13, 7, "#FBF1C8", { ry: 2, w: 1, tiefe: 0 })) }
    return o.join("")
}

// ---- Greenhouse. B: drawing place in centimetres

const GRUEN = ["#7F9A3E", "#94AE4E", "#64833A"]
const blattform = (B, x, y, l, b, g, farbe, mehr = {}) => { const c = Math.cos(g), s = Math.sin(g), D = (u, v, e) => [x + u * c - v * s, y + u * s + v * c, e]; return B.teil([D(0, 0, 1), D(l * 0.3, b * 0.5), D(l * 0.7, b * 0.36), D(l, 0, 1), D(l * 0.7, -b * 0.36), D(l * 0.3, -b * 0.5)], farbe, { w: 1.5, tiefe: b * 0.16, strich: 0.3, ...mehr }) + B.strich([D(l * 0.06, 0), D(l * 0.9, 0)], 0.9, dunkler(farbe, 0.45)) }
// Flax: thin stalks leaning to one side, narrow leaves, blue flowers. neig: fraction of the height by which the tip deflects
function flachs(B, x, y, h, neig, saat, { bluete = "#4F86C6" } = {}) {
    const r = zufall(saat), q = t => [x + h * neig * t * t, y + h * t * (1 - Math.abs(neig) * 0.2 * t)], o = [B.strich(reihe(6, i => q(i / 5)), 2.7, "#3F5A2A"), B.strich(reihe(6, i => q(i / 5)), 1.3, "#A3BC58")], blatt = []
    for (let k = 0; k < 7; k++) { const [a, b] = q(0.1 + k * 0.1), s = k % 2 ? 1 : -1; blatt.push([[a, b], [a + s * h * 0.05, b + h * 0.07], [a + s * h * 0.09, b + h * 0.13]]) }
    o.push(B.striche(blatt, 2.4, "#5E7E34"))
    const [a, b] = q(1), [c, d] = q(0.8), kopf = [[a, b], [c + (neig > 0 ? -1 : 1) * h * 0.1 + r.um(2), d + h * 0.12], ...(r() < 0.5 ? [[c + (neig > 0 ? 1 : -1) * h * 0.16, d + h * 0.02]] : [])]
    o.push(B.striche(kopf.slice(1).map(k => [[c, d - h * 0.06], k]), 1.6, "#3F5A2A"))
    kopf.forEach(([u, v], i) => { const g0 = r() * 1.2; if (i === 2) { o.push(B.kreis(u, v, 3.2, "#B9A05A", { w: 1.2, tiefe: 0 })); return } o.push(linie(reihe(5, k => kreisPfad(...B.P(u + Math.cos(g0 + k * 1.257) * 4.2, v + Math.sin(g0 + k * 1.257) * 4.2), 3.5 * B.s)).join(""), 2.4), form(reihe(5, k => kreisPfad(...B.P(u + Math.cos(g0 + k * 1.257) * 4.2, v + Math.sin(g0 + k * 1.257) * 4.2), 3.5 * B.s)).join(""), i ? heller(bluete, 0.2) : bluete), B.punkt(u, v, 2, "#FBE9A6")) })
    return o.join("")
}
// Tomato on a stake, with pinnate leaves and trusses
function tomate(B, x, y, h, saat, { rot = ["#C9442A", "#D9622E", "#E39A3A"] } = {}) {
    const r = zufall(saat), o = [B.strich([[x, y], [x, y + h * 1.06]], 3.2), B.strich([[x, y], [x, y + h * 1.06]], 1.5, "#C49A66"), B.strich(reihe(7, i => [x + Math.sin(i * 1.9 + saat) * 2.6, y + h * i / 6.4]), 2.4, "#5E7E34")], n = Math.max(4, Math.round(h / 13))
    for (let i = 0; i < n; i++) for (const k of i % 2 ? [1, -1] : [-1, 1]) { const v = y + h * (0.16 + i * 0.84 / n), l = h * 0.2 * (1.25 - i / n * 0.6) * r.von(0.85, 1.1), g = k > 0 ? r.von(0.1, 0.5) : Math.PI - r.von(0.1, 0.5), u = x + Math.cos(g) * l * 0.6, z = v + Math.sin(g) * l * 0.6; o.push(blattform(B, x + k * 2, v, l * 0.7, l * 0.42, g - k * 0.7, GRUEN[(i + 1) % 3], { w: 1.2 }), blattform(B, u, z, l * 0.75, l * 0.46, g, GRUEN[i % 3], { w: 1.2 })) }
    for (let i = 0; i < Math.round(n * 0.7); i++) { const k = i % 2 ? 1 : -1, v = y + h * (0.2 + i * 0.2), u = x + k * h * 0.09; o.push(...[[0, 0], [k * 5, -5.4], [-k * 1.6, -8.6]].map(([a, b], j) => B.kreis(u + a, v + b, 4.4, rot[(i + j) % 3], { w: 1.3, glanz: 0.7, tiefe: 1.2 }) + B.punkt(u + a - 1.4, v + b + 1.6, 0.9, "#FFF0DC"))) }
    return o.join("")
}
// Head of cabbage with outer leaves
function kohl(B, x, y, h, saat, farbe = "#B9CE7E") {
    const r = zufall(saat), o = [], g0 = ["#7F9E4A", "#8FB05A", "#6E8E44"]
    for (const g of [2.86, 0.28, 2.3, 0.84]) { const l = h * r.von(0.78, 0.92); o.push(B.teil([[x, y, 1], [x + Math.cos(g + 0.5) * l * 0.55, y + h * 0.1 + Math.sin(g + 0.5) * l * 0.5], [x + Math.cos(g + 0.16) * l, y + h * 0.12 + Math.sin(g + 0.16) * l * 0.8], [x + Math.cos(g - 0.2) * l * 0.94, y + h * 0.1 + Math.sin(g - 0.2) * l * 0.66], [x + Math.cos(g - 0.4) * l * 0.5, y + h * 0.04]], g0[Math.floor(r() * 3)], { w: 1.6, tiefe: 2 }), B.striche([[[x + Math.cos(g) * l * 0.2, y + h * 0.14 + Math.sin(g) * l * 0.12], [x + Math.cos(g) * l * 0.84, y + h * 0.12 + Math.sin(g) * l * 0.64]]], 1.1, "#E1EAC0")) }
    o.push(B.kreis(x, y + h * 0.42, h * 0.4, farbe, { w: 1.7, tiefe: h * 0.1 }), B.strich([[x - h * 0.28, y + h * 0.66], [x - h * 0.02, y + h * 0.5], [x + h * 0.1, y + h * 0.14]], 1.2, "#5E7A3A"), B.strich([[x + h * 0.3, y + h * 0.6], [x + h * 0.06, y + h * 0.52]], 1.1, "#5E7A3A"), B.strich([[x - h * 0.3, y + h * 0.3], [x - h * 0.1, y + h * 0.34]], 1, "#5E7A3A"))
    return o.join("")
}
// Lettuce rosette, small, for pipes and pots
const salat = (B, x, y, h, saat, f = ["#A3C05A", "#8FB04A", "#BFD67E"]) => { const r = zufall(saat); return [2.6, 0.54, 2.05, 1.1, 1.57].map((g, i) => blattform(B, x, y, h * r.von(0.85, 1.05), h * 0.5, g, f[i % 3], { w: 1.3 })).join("") }
const farn = (B, x, y, h, saat, farben = GRUEN) => { const o = [], r = zufall(saat); for (let i = 0; i < 7; i++) { const g = Math.PI * (0.1 + i / 6 * 0.8), l = h * r.von(0.85, 1.05), pts = reihe(8, k => { const t = k / 7; return [x + Math.cos(g) * l * t, y + Math.sin(g) * l * t - t * t * l * 0.36 * Math.abs(Math.cos(g))] }); let d = ""; for (let k = 1; k < 7; k++) for (const s of [-1, 1]) { const [a, b] = pts[k], c = l * 0.16 * (1.05 - k * 0.12); d += eckig([B.P(a, b), B.P(a + Math.cos(g + s * 1.05) * c, b + Math.sin(g + s * 1.05) * c), B.P(...auf2(pts[k], pts[k + 1], 0.72))]) } o.push(form(d, farben[i % 3]), linie(d, 0.9), B.strich(pts, 1.7, "#3F5A2A")) } return o.join("") }
// Large leaf with a curve and torn edge: banana, palm, poor man's water lily
function wedel(B, x, y, l, b, g, farbe, { haengt = 0.5, risse = 4, w = 1.7, tiefe = 3 } = {}) {
    const n = 12, m = reihe(n + 1, i => { const t = i / n; return [x + Math.cos(g) * l * t, y + Math.sin(g) * l * t - haengt * l * 0.5 * t * t] }), nor = i => { const a = m[Math.max(0, i - 1)], c = m[Math.min(n, i + 1)], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / d, (c[0] - a[0]) / d, (c[0] - a[0]) / d, (c[1] - a[1]) / d] }, breit = i => b / 2 * Math.pow(Math.sin(Math.PI * (0.06 + i / n * 0.94)), 0.7)
    const seite = s => reihe(n + 1, i => { const q = nor(i), k = breit(i); return [[m[i][0] + q[0] * k * s, m[i][1] + q[1] * k * s, i % risse === 2 ? 1 : 0], ...(i % risse === 2 && i < n - 1 ? [[m[i][0] + q[0] * k * s * 0.5 + q[2] * l * 0.012, m[i][1] + q[1] * k * s * 0.5 + q[3] * l * 0.012, 1], [m[i][0] + q[0] * breit(i + 0.4) * s + q[2] * l * 0.034, m[i][1] + q[1] * breit(i + 0.4) * s + q[3] * l * 0.034, 1]] : [])] }).flat()
    return B.teil([...seite(1), ...seite(-1).reverse()], farbe, { w, tiefe, strich: 0.35 }) + B.striche(reihe(n - 2, i => [1, -1].map(s => { const q = nor(i + 1), k = breit(i + 1.6) * 0.78; return [m[i + 1], [m[i + 1][0] + q[0] * k * s + q[2] * l * 0.05, m[i + 1][1] + q[1] * k * s + q[3] * l * 0.05]] })).flat(), 0.8, dunkler(farbe, 0.35), 0.7) + B.strich(m, 2.4, dunkler(farbe, 0.4)) + B.strich(m, 1.2, heller(farbe, 0.6))
}
// Lobed heart-shaped leaf. (x, y) base of the stalk, points in direction g
function lappenblatt(B, x, y, s, g, farbe, { w = 1.6 } = {}) {
    const p = []; for (let i = 0; i <= 14; i++) { const a = (-1 + i / 7) * 2.5, r0 = s * (0.46 + 0.54 * Math.pow(Math.cos(a / 2), 1.4)), kerbe = Math.abs(a) < 2.1 && i % 2 === 0 && i !== 7; p.push([x + Math.cos(g + a) * r0 * (kerbe ? 0.6 : 1), y + Math.sin(g + a) * r0 * (kerbe ? 0.6 : 1), kerbe ? 1 : 0]) }
    p.push([x, y, 1]); return B.teil(p, farbe, { w, tiefe: s * 0.09, strich: 0.35 }) + B.striche([-1.4, -0.7, 0.7, 1.4].map(a => [[x + Math.cos(g) * s * 0.12, y + Math.sin(g) * s * 0.12], [x + Math.cos(g + a) * s * 0.6, y + Math.sin(g + a) * s * 0.6]]), 1, heller(farbe, 0.5)) + B.strich([[x, y], [x + Math.cos(g) * s * 0.86, y + Math.sin(g) * s * 0.86]], 1.5, heller(farbe, 0.5))
}
const bluete = (B, x, y, r, farbe, n = 5, g0 = 0.3) => { const d = reihe(n, k => kreisPfad(...B.P(x + Math.cos(g0 + k * 6.283 / n) * r * 0.62, y + Math.sin(g0 + k * 6.283 / n) * r * 0.62), r * 0.5 * B.s)).join(""); return linie(d, 2.3) + form(d, farbe) + B.kreis(x, y, r * 0.3, "#FBE28A", { w: 0.9, tiefe: 0 }) }
const ranke = (B, x, y, l, saat, farben = GRUEN, bl = null) => { const p = reihe(8, k => [x + Math.sin(k * 1.2 + saat) * 6, y - l * k / 7]), o = [B.strich(p, 2.4, "#3F5A2A")]; p.slice(1).forEach((q, k) => o.push(blattform(B, q[0], q[1], 15, 10, k % 2 ? -0.5 : Math.PI + 0.5, farben[k % 3], { w: 1.3 }))); if (bl) o.push(bluete(B, p[7][0], p[7][1] - 4, 7, bl), bluete(B, p[4][0] + 5, p[4][1], 6, bl)); return o.join("") }
const falter = (R, x, y, q, farbe, k = 1) => { const Q = R.C(x, y, q, { k, gross: 1.15 }); return Q.teil([[0, 0], [-4, 10], [-13, 11], [-12, 3], [-5, -1]], farbe, { w: 1.3, tiefe: 0 }) + Q.teil([[0, 0], [5, 11], [13, 9], [11, 2], [5, -2]], farbe, { w: 1.3, tiefe: 0 }) + Q.punkt(-8, 7, 1.4, "#FFF6DC") + Q.punkt(8.6, 6, 1.4, "#FFF6DC") + Q.glied([[-1, -4], [1, 5]], [2.4, 2.4], "#3E3A34", { w: 1 }) }

// Bed: box with soil. pflanze(B, x, i) sets the row
function beet(R, x, q, b, h, n, setze, { farbe = "#9A7147", t = 0.55, saat = 1 } = {}) {
    const o = [fleck(R, x, q + t, b * 0.54, 0.4), R.kiste({ x, q, b, h, t, farbe, deckel: "#6E5238", auf: (E, i, [l, hh]) => i === 0 ? linie(linienzug([E(0, hh * 0.5), E(l, hh * 0.5)]), 1.2) + form([0.04, l * 0.5, l - 0.04].map(u => kreisPfad(...E(u, hh * 0.75), 1.2) + kreisPfad(...E(u, hh * 0.25), 1.2)).join(""), F.tinte) : i === 4 ? (() => { const r = zufall(saat + 9), p = [E(0.05, 0.05), E(l - 0.05, 0.05), E(l - 0.05, hh - 0.05), E(0.05, hh - 0.05)]; return voll(p, "#6E5238") + linie(eckig(p), 1.3) + form(reihe(22, () => kreisPfad(...E(r.von(0.1, l - 0.1), r.von(0.1, hh - 0.1)), r.von(0.7, 1.5))).join(""), "#A98A62") })() : "" })], B = R.C(x, h, q + t * 0.5)
    for (let i = 0; i < n; i++) o.push(setze(B, (-0.5 + (i + 0.5) / n) * b * 92, i))
    return o.join("")
}
const scheibe = (p, o = 0.5, farbe = "#A9D0C8") => voll(p, farbe, o) + (() => { const m = (u, v) => auf2(auf2(p[0], p[1], u), auf2(p[3], p[2], u), v); return voll([m(0.12, 0.06), m(0.28, 0.06), m(0.62, 0.94), m(0.46, 0.94)], "#FFFFFF", 0.45) })()
// Windscreen in a field: rubber seal, wiper, sticker, crack. p: bottom left, bottom right, top right, top left
function autoscheibe(p, { wischer = 0, plakette = 0, sprung = 0, spiegel = 0, farbe = "#9CC9C2", o = 0.62 } = {}) {
    const m = (u, v) => auf2(auf2(p[0], p[1], u), auf2(p[3], p[2], u), v), k = glatt([m(0.03, 0.02), m(0.5, -0.03), m(0.97, 0.02), m(0.99, 0.12), m(0.9, 0.93), m(0.84, 0.99), m(0.5, 1.03), m(0.16, 0.99), m(0.1, 0.93), m(0.01, 0.12)].map(q => [q[0], q[1], 0]), true, 3), s = [voll(k, farbe, o), voll([m(0.17, 0.08), m(0.3, 0.08), m(0.54, 0.94), m(0.42, 0.94)], "#FFFFFF", 0.55), voll([m(0.36, 0.08), m(0.4, 0.08), m(0.63, 0.94), m(0.6, 0.94)], "#FFFFFF", 0.5)]
    if (plakette) s.push(voll([m(0.72, 0.68), m(0.84, 0.68), m(0.82, 0.88), m(0.71, 0.88)], "#D98A3A"), linie(eckig([m(0.72, 0.68), m(0.84, 0.68), m(0.82, 0.88), m(0.71, 0.88)]), 1))
    if (sprung) { const c = m(0.7, 0.4); s.push(linie([[0.86, 0.6], [0.9, 0.3], [0.62, 0.12], [0.52, 0.56], [0.74, 0.78]].map(q => linienzug([c, auf2(auf2(c, m(...q), 0.5), m(q[0] + 0.03, q[1] + 0.03), 0.2), m(...q)])).join(""), 1.1), linie([0.35, 0.65].map(t => eckig([[0.86, 0.6], [0.9, 0.3], [0.62, 0.12], [0.52, 0.56], [0.74, 0.78]].map(q => auf2(c, m(...q), t)))).join(""), 0.8)) }
    s.push(linie(eckig(k), 4), linie(eckig(k), 1.8, "#55605E"))
    if (wischer) s.push(linie(linienzug([m(0.3, 0.02), m(0.62, 0.3)]) + linienzug([m(0.4, 0.24), m(0.78, 0.34)]), 2.6), linie(linienzug([m(0.3, 0.02), m(0.62, 0.3)]), 1, F.stahlhell))
    if (spiegel) { const a = m(0.5, 0.92), b = m(0.5, 0.76); s.push(linie(linienzug([a, b]), 2), form(eckig([[b[0] - 9, b[1] - 2], [b[0] + 9, b[1] - 2], [b[0] + 8, b[1] + 4], [b[0] - 8, b[1] + 4]]), "#D9E8E4"), linie(eckig([[b[0] - 9, b[1] - 2], [b[0] + 9, b[1] - 2], [b[0] + 8, b[1] + 4], [b[0] - 8, b[1] + 4]]), 1.8)) }
    return s.join("")
}
// Old muntin window in a field
const altfenster = (p, farbe = "#EDE6D0", o = 0.55) => { const m = (u, v) => auf2(auf2(p[0], p[1], u), auf2(p[3], p[2], u), v), r = [m(0.02, 0.03), m(0.98, 0.03), m(0.98, 0.97), m(0.02, 0.97)]; return voll(r, "#A9D0C8", o) + voll([m(0.1, 0.1), m(0.2, 0.1), m(0.44, 0.9), m(0.34, 0.9)], "#FFFFFF", 0.5) + voll([m(0.58, 0.1), m(0.66, 0.1), m(0.9, 0.9), m(0.82, 0.9)], "#FFFFFF", 0.5) + doppelt(eckig(r) + linienzug([m(0.5, 0.03), m(0.5, 0.97)]) + linienzug([m(0.02, 0.5), m(0.98, 0.5)]), 5, farbe) }
const giesskanne = (K, farbe = "#7FA39A") => K.strich([[-16, 6], [-28, 22], [-34, 26]], 6.4) + K.strich([[-16, 6], [-28, 22], [-34, 26]], 3.4, farbe) + K.teil([[-40, 24, 1], [-30, 32, 1], [-33, 21, 1]], farbe, { w: 1.4 }) + K.teil([[-16, 0, 1], [-14, 26, 1], [14, 26, 1], [16, 0, 1]], farbe, { glanz: 0.6 }) + K.striche([[[-15.4, 8], [15.4, 8]]], 1.1) + K.strich([[14, 24], [26, 22], [26, 8], [15, 5]], 3.4) + K.strich([[-10, 26], [-4, 36], [8, 36], [12, 26]], 3)
// Moss cushion on the wall: light on top, dark below, with fine stalks
function moos(R, felder, saat) {
    const r = zufall(saat), o = []
    for (const [x, y, b, h] of felder) { const p = R.P(x, y, 0.12), s = R.mass(0.12), n = 11, k = glatt(reihe(n, i => { const g = i / n * 6.283, d = 0.88 + (i % 2) * 0.16 + r.um(0.06); return [p[0] + Math.cos(g) * b * s / 2 * d, p[1] + Math.sin(g) * h * s / 2 * d] }), true, 5), z = kk => kk.map(q => [p[0] + (q[0] - p[0]) * 0.76 - b * 2, p[1] + (q[1] - p[1]) * 0.7 - h * 5]); o.push(voll(k, "#5E7E34"), umriss(k, 1.6), voll(z(k), "#8DB046"), beschnitten(k, form(reihe(Math.round(b * h * 70), () => kreisPfad(p[0] + r.um(b * s / 2), p[1] + r.um(h * s / 2), r.von(0.9, 1.7))).join(""), "#BFD86A") + form(reihe(Math.round(b * h * 40), () => kreisPfad(p[0] + r.um(b * s / 2), p[1] + r.um(h * s / 2), r.von(0.7, 1.3))).join(""), "#41582A"))); const st = reihe(Math.round(b * 11), () => { const a = r.um(0.3), u = p[0] + a * b * s, v = p[1] - h * s * 0.5 * Math.sqrt(1 - a * a * 3.4) * 0.9; return [u, v, r.von(3, 6)] }); o.push(linie(st.map(q => linienzug([[q[0], q[1]], [q[0] + 1, q[1] - q[2]]])).join(""), 1, "#41582A"), form(st.map(q => kreisPfad(q[0] + 1, q[1] - q[2], 1.3)).join(""), "#C98A3A")) }
    return o.join("")
}
// Roof edge with snow: points of the edge from left to right, dick in pixels
function schneekante(pts, dick, saat, zapfen = 0) {
    const r = zufall(saat), l = glatt(pts.map(p => [p[0], p[1], 1]), false, 5), n = l.length, oben = l.map((p, i) => { const t = i / (n - 1), k = Math.min(1, t * 9, (1 - t) * 9); return [p[0], p[1] - dick * (0.55 + 0.45 * k) * (0.85 + 0.15 * Math.sin(i * 0.5 + saat))] }), unten = l.map((p, i) => [p[0], p[1] + 1.6 + Math.max(0, Math.sin(i * 0.72 + saat)) * dick * 0.26]), po = [[l[0][0] - 4, l[0][1] + 2], ...oben, [l[n - 1][0] + 4, l[n - 1][1] + 2], ...unten.reverse()]
    const o = [voll(po, "#F6F8F4"), voll([...unten, ...l.map((p, i) => [p[0], p[1] - dick * 0.22 + Math.sin(i * 0.4) * 1.2])], "#B9CBD3", 0.9), umriss(po, 1.9)]
    if (zapfen) o.push(...reihe(zapfen, i => { const p = l[Math.floor((i + 0.4) / zapfen * n)], h = r.von(8, 20), k = [[p[0] - 2.3, p[1] + 2], [p[0] + 2.3, p[1] + 2], [p[0] + 0.2, p[1] + 2 + h]]; return voll(k, "#E1F0F4") + linie(eckig(k), 1.1) }))
    return o.join("")
}
// Patch of snow on the ground with shadow edge
const schneefeld = (p, saat) => voll(p, "#F2F5F0") + strichlage(p, { winkel: 6, abstand: 8, w: 1, o: 0.3, saat, luecke: 0.5, farbe: "#6E8794" }) + umriss(p, 1.5)
// Sign on a post: speech bubble crossed out, next to it an ear with a leaf
function schild(B, y) {
    const o = [B.glied([[0, -4], [0, y + 6]], [5, 5], "#A67A48", { w: 1.7 }), B.eck([[-46, y], [46, y + 2], [45, y + 50], [-47, y + 48]], "#C49A62", { w: 2.1 }), B.eck([[-41, y + 4], [41, y + 6], [40, y + 46], [-42, y + 44]], "#F6EFD8", { w: 1.3, tiefe: 0 }), schraube(B, 0, y + 8.5, 1.5), schraube(B, 0, y + 42, 1.5)]
    o.push(B.teil([[-36, y + 22], [-34, y + 36], [-20, y + 39], [-7, y + 35], [-6, y + 23], [-16, y + 17], [-22, y + 17, 1], [-29, y + 10, 1], [-28, y + 17, 1]], "#FFFFFF", { w: 1.7, tiefe: 0 }), ...[-29, -21, -13].map(a => B.punkt(a, y + 27.6, 2)), B.strich([[-37, y + 40], [-5, y + 13]], 4.6), B.strich([[-37, y + 40], [-5, y + 13]], 2.8, F.rot))
    o.push(B.strich([[20, y + 7], [20, y + 18]], 3.6), B.strich([[20, y + 7], [20, y + 18]], 2, "#6E9440"), blattform(B, 20, y + 9, 16, 9, 0.35, "#8FB04A", { w: 1.3 }), blattform(B, 20, y + 9, 16, 9, Math.PI - 0.35, "#8FB04A", { w: 1.3 }), B.teil([[17, y + 15], [14, y + 21], [11.6, y + 29], [12.6, y + 37], [18, y + 42.6], [25, y + 42], [30, y + 36.6], [30.4, y + 30], [27, y + 25.6], [24.6, y + 21], [23, y + 16]], F.haut, { w: 1.8, tiefe: 1.4 }), B.strich([[15.8, y + 30], [16.6, y + 35.4], [20.6, y + 38.8], [25, y + 37.6], [26.6, y + 33.6], [24.6, y + 30.4]], 1.6), B.strich([[21, y + 34], [19.4, y + 30.6], [21.4, y + 27.6], [20.6, y + 23.6]], 1.6))
    return o.join("")
}

export function gewaechs(R, n) {
    const o = [], P = R.P
    // Ground: lawn and beaten path, glass buildings stand on it
    const bo = [P(-R.B, 0, 3), P(R.B, 0, 3), P(R.B, 0, 0), P(-R.B, 0, 0)]
    o.push(voll(bo, n > 1 ? "#A98C5E" : "#A3A260"), textur(bo), textur(bo, "schmutz", 0.4), n ? "" : voll(klecks(zufall(5), ...P(0.3, 0, 1.5), 130, 13, 0.15), "#A98C5E"))
    if (n > 1) { const k = [P(-0.35, 0, 0.1), P(0.35, 0, 0.1), P(0.5, 0, 3), P(-0.5, 0, 3)]; o.push(voll(k, "#C2B79C"), linie(eckig(k), 1.4), linie(reihe(5, i => linienzug([P(-0.4, 0, 0.4 + i * 0.55), P(0.42, 0, 0.4 + i * 0.55)])).join(""), 1.2, F.tinte, 0.7)) }
    o.push(linie(linienzug([P(-R.B, 0, 0), P(R.B, 0, 0)]), 1.8))
    if (n === 0) {
        // Skeleton of a greenhouse
        const g = "#8E9A8A", st = (a, b, w = 5.4) => doppelt(linienzug([P(...a), P(...b)]), w, g)
        for (const x of [-1.9, -0.7, 0.5, 1.7]) o.push(st([x, 0, 0.2], [x, 1.5, 0.2]), x < 1.6 ? st([x, 1.5, 0.2], [x, 2.1, 1.0]) : "")
        o.push(st([-1.9, 1.5, 0.2], [1.7, 1.5, 0.2]), st([-1.9, 0.75, 0.2], [1.7, 0.72, 0.2], 3.8), st([-1.9, 2.1, 1.0], [0.5, 2.1, 1.0]), scheibe([P(-1.9, 0.78, 0.2), P(-0.7, 0.78, 0.2), P(-0.7, 1.46, 0.2), P(-1.2, 1.3, 0.2)], 0.6), linie(eckig([P(-1.9, 0.78, 0.2), P(-0.7, 0.78, 0.2), P(-0.7, 1.46, 0.2), P(-1.2, 1.3, 0.2)]), 1.4), scheibe([P(0.5, 0.06, 0.2), P(1.7, 0.06, 0.2), P(1.3, 0.4, 0.2), P(0.9, 0.3, 0.2)], 0.6), linie(eckig([P(0.5, 0.06, 0.2), P(1.7, 0.06, 0.2), P(1.3, 0.4, 0.2), P(0.9, 0.3, 0.2)]), 1.4))
        for (const x of [-1.9, -0.7]) o.push(st([x, 0, 1.8], [x, x < -1 ? 1.5 : 0.8, 1.8])); o.push(st([-1.9, 1.5, 1.8], [-1.9, 2.1, 1.0]), st([1.7, 1.5, 0.2], [2.35, 0.03, 0.7]))
        const r = zufall(9); for (let i = 0; i < 18; i++) { const p = P(r.von(-1.8, 2.3), 0, r.von(0.5, 2.7)), s = r.von(4, 11), q = [[p[0], p[1] - s], [p[0] + s * 0.8, p[1] + s * 0.2], [p[0] - s * 0.5, p[1] + s * 0.4]]; o.push(voll(q, "#C6E0D6"), linie(eckig(q), 1.2)) }
        const T = R.C(0.75, 0, 1.7, { gross: 1.35 }); o.push(fleck(R, 0.75, 1.7, 0.35, 0.4), T.teil([[-16, 26, 1], [-12, 0, 1], [12, 0, 1], [16, 26, 1]], "#B0623C"), re(T, -18, 24, 36, 7, "#C27448"), T.kreis(0, 31, 16, "#5E4634", { ry: 3, w: 1.4, tiefe: 0 }), T.strich([[0, 31], [1, 44], [0, 52]], 2.2, "#5E7A34"), blattform(T, 0, 50, 15, 9, 0.5, "#94AE4E"), blattform(T, 0, 47, 14, 9, Math.PI - 0.5, "#7F9A3E"))
        const T2 = R.C(-1.2, 0, 2.2); o.push(fleck(R, -1.2, 2.2, 0.4, 0.4), T2.teil([[-22, 4], [-20, 20], [6, 25, 1], [12, 0, 1], [-16, 0]], "#A8583A"), T2.kreis(9, 12.5, 12.6, "#6E5238", { w: 1.6 }))
        for (const [x, q, s] of [[-2.5, 0.6, 3], [2.4, 1.4, 6], [-0.2, 0.6, 8], [1.6, 2.5, 11], [2.7, 0.4, 14]]) o.push(L.gras(R.M, ...P(x, 0, q), 22, { saat: s, farben: ["#C2B86C", "#9C9A4C", "#76803E"] }))
        return o.join("")
    }
    const holz = "#A67A48", feld = (a, b, y0, q0, y1, q1, r = 0.06) => [P(a + r, y0, q0), P(b - r, y0, q0), P(b - r, y1, q1), P(a + r, y1, q1)]
    if (n === 1) {
        // Three bays of car windows on battens. One bed, the flax leans to the right
        const x0 = -1.95, x1 = 1.6, h0 = 1.12, h1 = 1.95, xs = reihe(4, i => mix(x0, x1, i / 3)), er = klecks(zufall(5), ...P(-0.1, 0, 1.4), 158, 17, 0.1, 18)
        o.push(voll(er, "#A98C5E"), textur(er), linie(eckig(er), 1, F.tinte, 0.4))
        for (let i = 0; i < 3; i++) o.push(autoscheibe(feld(xs[i], xs[i + 1], 0.42, 0.15, 1.08, 0.15), { plakette: i === 0, sprung: i === 2, wischer: i === 1 }))
        o.push(R.kiste({ x: (x0 + x1) / 2, q: 0.1, b: x1 - x0, h: 0.38, t: 0.08, farbe: "#8E6A46", auf: (E, i, m) => i ? "" : linie(linienzug([E(0, 0.19), E(m[0], 0.19)]) + [0.9, 2.1].map(u => linienzug([E(u, 0), E(u, 0.19)])).join(""), 1.2) }))
        for (const x of xs) o.push(balken(R, [[x, 0, 0.15], [x, h0, 0.15]], 6.4)); o.push(balken(R, [[x0 - 0.06, h0, 0.15], [x1 + 0.06, h0 - 0.03, 0.15]], 6.4))
        o.push(beet(R, -0.3, 0.55, 2.7, 0.3, 11, (B, x, i) => flachs(B, x - 8, 0, 60 + (i * 37 % 5) * 5, 0.5 + (i * 13 % 4) * 0.07, i * 7 + 3), { t: 0.66 }))
        // Roof: the same panes, higher at the front
        for (let i = 0; i < 3; i++) o.push(autoscheibe(feld(xs[i], xs[i + 1], h0 + 0.04, 0.2, h1 - 0.05, 1.42, 0.05), { spiegel: i === 1, wischer: i === 0, sprung: 0, plakette: i === 2 }))
        for (const x of xs) o.push(balken(R, [[x, h0, 0.15], [x, h1, 1.5]], 5.6)); for (const [x, s] of [[x0, 1], [x1, -1]]) o.push(balken(R, [[x, 0, 1.5], [x, h1, 1.5]], 8), balken(R, [[x, h1 - 0.5, 1.5], [x + s * 0.45, h1, 1.5]], 5)); o.push(balken(R, [[x0 - 0.16, h1 + 0.02, 1.5], [x1 + 0.16, h1 - 0.03, 1.5]], 8.6))
        { const N = R.C(0, h1, 1.52); o.push(...xs.map(x => N.punkt(x * 100, 0, 1.6))) }
        // String holds the stalks, does not help much
        o.push(R.linie([[-1.7, 0.62, 1.22], [-1.7, 0, 1.22]], 4), R.linie([[-1.7, 0.62, 1.22], [-1.7, 0, 1.22]], 1.8, holz), R.linie([[1.06, 0.62, 1.22], [1.06, 0, 1.22]], 4), R.linie([[1.06, 0.62, 1.22], [1.06, 0, 1.22]], 1.8, holz), strippe(R, [[-1.7, 0.56, 1.22], [1.06, 0.56, 1.22]], 1.2, "#D9C28A", 0.05))
        // One pane left over, leaning against the post
        { const a = P(1.78, 0.02, 1.35), b = P(2.72, 0.02, 1.5), c = P(2.5, 0.78, 0.95), d = P(1.7, 0.78, 0.8); o.push(fleck(R, 2.25, 1.45, 0.6, 0.4), autoscheibe([a, b, c, d], { wischer: 1, sprung: 1 })) }
        o.push(fleck(R, -1.1, 2.15, 0.4, 0.4), giesskanne(R.C(-1.1, 0, 2.15, { gross: 1.2 })), spaten(R.C(-2.5, 0, 1.55), 0, 0, 104, 12))
        // Bucket with the shards from earlier, the pot with the first green
        { const E = R.C(0.35, 0, 2.2); o.push(fleck(R, 0.35, 2.2, 0.35, 0.4), eimer(E, 0, 0, 26, "#9AA5A4", "#7FA89A"), ...[[-6, 24, 9], [3, 26, 12], [9, 23, 8]].map(([a, b, s]) => E.eck([[a - 4, b], [a + 4, b], [a + 1, b + s]], "#D6EEE6", { w: 1.3, tiefe: 0 })))
            const T = R.C(1.12, 0, 2.05, { gross: 1.2 }); o.push(fleck(R, 1.12, 2.05, 0.35, 0.4), T.teil([[-16, 26, 1], [-12, 0, 1], [12, 0, 1], [16, 26, 1]], "#B0623C"), re(T, -18, 24, 36, 7, "#C27448"), T.kreis(0, 31, 16, "#5E4634", { ry: 3, w: 1.4, tiefe: 0 }), T.strich([[0, 31], [2, 46], [0, 62]], 2.4, "#5E7A34"), blattform(T, 0, 60, 18, 11, 0.5, "#94AE4E"), blattform(T, 0, 57, 17, 11, Math.PI - 0.5, "#7F9A3E"), blattform(T, 1, 46, 15, 9, 0.2, "#7F9A3E"), blattform(T, 1, 48, 14, 9, Math.PI - 0.2, "#94AE4E")) }
        for (const [x, q, s] of [[-2.75, 0.6, 3], [2.8, 0.5, 6], [2.5, 2.5, 11], [-2.4, 2.6, 14]]) o.push(L.gras(R.M, ...P(x, 0, q), 22, { saat: s, farben: ["#C2B86C", "#9C9A4C", "#76803E"] }))
        return o.join("")
    }
    if (n === 2) {
        // A north wall of rubble stone full of moss, a second bed, a barrel under the gutter
        const x0 = -2.75, x1 = 1.95, h0 = 1.42, h1 = 2.12, xs = reihe(5, i => mix(x0, x1, i / 4)), mauer = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, h0, 0.1), P(x0, h0, 0.1)], W3 = [(u, v) => P(x0 + u, v, 0.1), x1 - x0, h0]
        o.push(voll(mauer, "#B5AC98"), textur(mauer), B0.ziegel(W3, zufall(8), "#B5AC98", 0.4, { l: 0.52, h: 0.2, bunt: 0.6, dichte: 0.95, o: 0.75 }), strichlage(mauer, { winkel: 62, abstand: 9, w: 1, o: 0.25, saat: 4, luecke: 0.3 }), umriss(mauer, 2.2))
        o.push(moos(R, [[-2.2, 1.12, 0.9, 0.5], [-1.45, 0.88, 0.8, 0.62], [-0.62, 1.16, 0.95, 0.42], [0.16, 0.92, 0.8, 0.56], [0.92, 1.14, 0.86, 0.46], [1.62, 0.8, 0.56, 0.7], [-2.5, 0.62, 0.4, 0.4], [-0.6, 0.62, 0.62, 0.34]], 14))
        // Basket and knife: the moss is harvested
        // Gutter on the wall crown with downpipe into the barrel
        for (const x of xs) o.push(balken(R, [[x, 0, 0.18], [x, h0, 0.18]], 5.4))
        o.push(beet(R, -1.55, 0.5, 2.0, 0.34, 8, (B, x, i) => flachs(B, x, 0, 66 + (i * 37 % 5) * 5, 0.14 + (i * 13 % 4) * 0.04, i * 7 + 5), { t: 0.6 }), beet(R, 1.05, 0.5, 1.6, 0.34, 3, (B, x, i) => kohl(B, x, 0, 46, i * 5 + 3), { t: 0.6 }))
        for (let i = 0; i < 4; i++) o.push(i % 2 ? altfenster(feld(xs[i], xs[i + 1], h0 + 0.03, 0.2, h1 - 0.05, 1.5, 0.05)) : autoscheibe(feld(xs[i], xs[i + 1], h0 + 0.03, 0.2, h1 - 0.05, 1.5, 0.05), { spiegel: i === 2, plakette: i === 0, wischer: i === 0 }))
        for (const x of xs) o.push(balken(R, [[x, h0, 0.15], [x, h1, 1.6]], 5.8)); for (const [x, s] of [[x0, 1], [mix(x0, x1, 0.5), 0], [x1, -1]]) if (s) o.push(balken(R, [[x, 0, 1.6], [x, h1, 1.6]], 8), balken(R, [[x, h1 - 0.5, 1.6], [x + s * 0.45, h1, 1.6]], 5)); o.push(balken(R, [[x0 - 0.14, h1, 1.6], [x1 + 0.14, h1, 1.6]], 9)); { const N = R.C(0, h1, 1.62); o.push(...xs.map(x => N.punkt(x * 100, 0, 1.6))) }
        { const r = [[x0 - 0.02, h0 + 0.03, 0.3], [2.42, h0 - 0.05, 0.3], [2.42, 1.1, 0.55]]; o.push(R.linie(r, 8), R.linie(r, 4.8, "#A9B7B8"), R.linie(r.map(q => [q[0], q[1] + 0.02, q[2]]), 1.4, "#E3EBE8")) }
        o.push(fass3(R, { x: 2.42, q: 0.35, r: 0.38, h: 0.92, farbe: "#4F8FA0", offen: true, rost: 0.35 })); { const p = P(2.42, 0.9, 0.73); o.push(form(kreisPfad(p[0], p[1], 21, 4.6), "#A6DAD8"), linie(kreisPfad(p[0], p[1], 21, 4.6) + kreisPfad(p[0], p[1], 9, 2), 1.2), linie(linienzug([[p[0], p[1] - 14], [p[0], p[1] - 1]]), 5), linie(linienzug([[p[0], p[1] - 14], [p[0], p[1] - 1]]), 2.8, "#BFE8E6"), linie(eckig(bogen(p[0], p[1], 22, 5, 0, 180), false), 2.4)); const Z = R.C(2.42, 0.42, 1.12); o.push(tropfen(...Z.P(0, 0), 9 * Z.s, "#CFF0EE"), re(R.C(2.24, 0.14, 1.12), -3, 0, 12, 5, "#B08A3C", { w: 1.4 })) }
        // Front: low bed with cabbage, moss in the basket, watering can
        o.push(beet(R, -1.75, 1.75, 1.7, 0.26, 4, (B, x, i) => kohl(B, x, 0, 34, i * 3 + 21), { t: 0.6 }))
        { const K = R.C(0.42, 0, 2.05, { gross: 1.15 }); o.push(fleck(R, 0.42, 2.05, 0.42, 0.4), K.strich([[-24, 20], [-16, 44], [16, 44], [24, 20]], 3.6), K.strich([[-24, 20], [-16, 44], [16, 44], [24, 20]], 1.6, "#C49A66")); const m = K.G([[-26, 20], [-20, 31], [-6, 35], [10, 34], [22, 29], [27, 20], [0, 16]]); o.push(voll(m, "#7FA040"), umriss(m, 1.7), form(reihe(26, i => { const r = zufall(i + 4); r(); return kreisPfad(...K.P(-20 + r() * 40, 20 + r() * 11), 1.5) }).join(""), "#C6DE74"), K.teil([[-26, 22, 1], [-20, 0, 1], [20, 0, 1], [26, 22, 1]], "#C49A66"), K.striche([[[-24, 15], [24, 15]], [[-22, 8], [22, 8]], [[-14, 0], [-17, 22]], [[-5, 0], [-6, 22]], [[5, 0], [6, 22]], [[14, 0], [17, 22]]], 1.3), K.glied([[34, 1], [44, 3]], [4, 4], "#6E4A30", { w: 1.3 }), K.eck([[44, 1], [62, 2], [64, 5], [44, 6]], F.stahlhell, { w: 1.3 })) }
        o.push(fleck(R, 1.62, 2.1, 0.4, 0.4), giesskanne(R.C(1.72, 0, 2.1, { gross: 1.2 })))
        for (const [x, q, s] of [[2.85, 2.2, 11], [-2.85, 2.5, 14]]) o.push(L.gras(R.M, ...P(x, 0, q), 22, { saat: s, farben: ["#C2B86C", "#9C9A4C", "#76803E"] }))
        return o.join("")
    }
    // Large houses. Cross section as a polyline from left to right: 3 gable roof of white wood, 4 bent steel roof, 5 domed hall
    const G = { 3: { x1: 2.3, xs: [-2.3, -1.15, 0, 1.15, 2.3], q0: 0.12, q1: 2.3, hw: 1.5, y: x => 1.5 + 1.12 * (1 - Math.abs(x) / 2.3), metall: "#F1EBD8", dick: 5 }, 4: { x1: 2.7, xs: [-2.7, -1.8, -0.62, 0.62, 1.8, 2.7], q0: 0.12, q1: 2.45, hw: 1.5, y: x => { const a = Math.abs(x); return a > 1.8 ? 1.5 + (2.7 - a) / 0.9 * 0.84 : 2.34 + (1.8 - a) / 1.8 * 0.4 }, metall: "#8FB0AE", dick: 4.6 }, 5: { x1: 2.72, xs: [-2.72, -2.36, -1.75, -0.95, 0, 0.95, 1.75, 2.36, 2.72], q0: 0.12, q1: 2.45, hw: 1.7, y: x => 1.7 + 1.16 * Math.sqrt(Math.max(0, 1 - (x / 2.72) * (x / 2.72))), metall: "#4F8580", dick: 4.4 } }[n]
    const { x1, xs, q0, q1, hw, metall, dick } = G, x0 = -x1, stuetz = n === 5 ? reihe(29, i => mix(x0, x1, i / 28)) : n === 4 ? xs.slice(0, 3).concat(0, xs.slice(3)) : xs, giebel = q => [P(x0, 0, q), ...stuetz.map(x => P(x, G.y(x), q)), P(x1, 0, q)], rueck = giebel(q0)
    if (n === 3) {
        // Winter outside: snow up to the wall, warm inside
        const l = [[566, 281], [571, 268], [584, 258], [604, 250], [612, 243], [640, 240], [660, 243], [662, 282]], rr = [[996, 281], [990, 266], [977, 257], [957, 250], [948, 243], [922, 240], [896, 243], [896, 282]]; o.push(schneefeld(glatt(l.map(q => [q[0], q[1]]), true, 5), 3), schneefeld(glatt(rr.map(q => [q[0], q[1]]), true, 5), 6))
        const sb = [P(x0 - 0.1, 0, q1), P(x1 + 0.1, 0, q1), P(x1 + 0.3, 0, 3), P(x0 - 0.3, 0, 3)], weg = [P(-0.42, 0, q1), P(0.46, 0, q1), P(0.52, 0, 3), P(-0.5, 0, 3)]; o.push(voll(sb, "#F2F5F0"), strichlage(sb, { winkel: 4, abstand: 6, w: 1, o: 0.3, saat: 8, luecke: 0.5, farbe: "#6E8794" }), voll(weg, "#C9BC9C"), linie(linienzug([weg[0], weg[3]]) + linienzug([weg[1], weg[2]]), 1.3))
        const in3 = [P(x0, 0, q0), P(x1, 0, q0), P(x1, 0, q1), P(x0, 0, q1)]; o.push(voll(in3, "#A98C5E"), textur(in3)); const k = [P(-0.36, 0, 0.1), P(0.36, 0, 0.1), P(0.44, 0, q1), P(-0.42, 0, q1)]; o.push(voll(k, "#D3C29A"), linie(eckig(k), 1.4), linie(reihe(4, i => linienzug([P(-0.4, 0, 0.4 + i * 0.5), P(0.42, 0, 0.4 + i * 0.5)])).join(""), 1.2, F.tinte, 0.7))
        o.push(voll(rueck, "#B9D3DC", 0.9)); for (let i = 0; i < 4; i++) o.push(voll([P(mix(xs[i], xs[i + 1], 0.16), 0.5, q0), P(mix(xs[i], xs[i + 1], 0.32), 0.5, q0), P(mix(xs[i], xs[i + 1], 0.72), 1.45, q0), P(mix(xs[i], xs[i + 1], 0.56), 1.45, q0)], "#FFFFFF", 0.6))
        // Snow lies against the panes at the back
        { const s = [P(x0, 0.34, q0), ...reihe(13, i => P(mix(x0, x1, i / 12), 0.6 + Math.sin(i * 1.7) * 0.07, q0)), P(x1, 0.34, q0)]; o.push(voll(s, "#F4F7F4"), linie(eckig(s.slice(1, -1), false), 1.2, "#7F97A2")) }
        let rippe = ""; for (const x of xs) rippe += linienzug([P(x, 0, q0), P(x, G.y(x), q0)]); o.push(doppelt(rippe + linienzug([P(x0, hw, q0), P(x1, hw, q0)]) + eckig(rueck), 4.6, metall), R.kiste({ x: 0, q: q0, b: x1 * 2, h: 0.34, t: 0.1, farbe: "#A8705A", auf: (E, i, [a, h]) => i ? "" : B0.ziegel([E, a, h], zufall(3), "#A8705A", 0.3, { l: 0.24, h: 0.11 }) }))
        // Lamps above the rows: two at the back, two at the front, each with its cone
        const licht = (x, y, q, b, o) => { const B = R.C(x, y, q); return voll([B.P(-20, -2), B.P(20, -2), B.P(b * 50, -y * 100 + 40), B.P(-b * 50, -y * 100 + 40)], "#FFD27A", o) + voll([B.P(-12, -2), B.P(12, -2), B.P(b * 27, -y * 100 + 40), B.P(-b * 27, -y * 100 + 40)], "#FFF0B4", o) }, lampe = (x, y, q) => { const B = R.C(x, y, q, { gross: 1.12 }); return R.linie([[x, G.y(x), q], [x, y + 0.2, q]], 1.7) + B.kreis(0, -2, 15, "#FFFBE0", { ry: 7, w: 1.4, tiefe: 0, korn: false }) + B.teil([[-26, -1, 1], [-19, 10], [-8, 15], [-6, 22, 1], [6, 22, 1], [8, 15], [19, 10], [26, -1, 1], [0, -4]], "#3F7F78", { w: 1.8, glanz: 0.7 }) }
        const LA = [[-1.78, 1.58], [-0.86, 1.58], [0.86, 1.58], [1.78, 1.58]]; o.push(...LA.map(([x, y]) => licht(x, y, 0.7, 1.0, 0.85)))
        o.push(beet(R, -1.32, 0.42, 1.7, 0.46, 4, (B, x, i) => tomate(B, x, 0, 84, i * 5 + 31), { farbe: "#8E9A9A", t: 0.6 }), beet(R, 1.32, 0.42, 1.7, 0.46, 8, (B, x, i) => flachs(B, x, 0, 76 + (i * 37 % 4) * 4, 0.05 - (i % 3) * 0.05, i * 7 + 9), { farbe: "#8E9A9A", t: 0.6 }))
        o.push(beet(R, -1.4, 1.5, 1.62, 0.3, 4, (B, x, i) => kohl(B, x, 0, 34, i * 3 + 41), { t: 0.6 }), beet(R, 1.4, 1.5, 1.62, 0.3, 5, (B, x, i) => salat(B, x, 0, 30, i * 3 + 51), { t: 0.6 }))
        o.push(...LA.map(([x, y]) => licht(x, y, 0.75, 1.0, 0.07)), ...LA.map(([x, y]) => lampe(x, y, 0.7)))
        // Thermometer on a post
        { const T = R.C(0, 0.98, 0.2); o.push(re(T, -7, -16, 14, 38, F.papier, { w: 1.6, tiefe: 0 }), T.kreis(0, -10, 3.6, F.rot, { w: 1.1, tiefe: 0 }), T.strich([[0, -8], [0, 12]], 2.6, F.rot), T.striche(reihe(5, i => [[2.6, -4 + i * 5], [5.4, -4 + i * 5]]), 0.9)) }
        for (const k2 of [-1, 1]) { const xa = k2 * x1, p = [P(xa, 0, q0), P(xa, 0, q1), P(xa, hw, q1), P(xa, hw, q0)]; o.push(voll(p, "#C9DDE2", 0.4), doppelt(eckig(p) + linienzug([P(xa, 0, (q0 + q1) / 2), P(xa, hw, (q0 + q1) / 2)]), 4, metall)) }
        // Roof: snow on the glass, melted above the lamps
        for (let i = 0; i < 4; i++) { const a = xs[i], b = xs[i + 1], p = [P(a, G.y(a), q0), P(b, G.y(b), q0), P(b, G.y(b), q1), P(a, G.y(a), q1)], m = (u, v) => auf2(auf2(p[0], p[1], u), auf2(p[3], p[2], u), v); o.push(scheibe(p, 0.42, "#C9DDE2"), voll(glatt([m(0, 0.38), m(0.3, 0.46), m(0.6, 0.4), m(1, 0.5), m(1, 1), m(0, 1)].map((q, j) => [...q, j > 3 ? 1 : 0]), true, 4), "#F4F7F4", 0.92)) }
        rippe = ""; for (const x of xs) rippe += linienzug([P(x, G.y(x), q0), P(x, G.y(x), q1)]); o.push(doppelt(rippe, 4.4, metall))
        const v = giebel(q1); o.push(doppelt(linienzug([P(x0, hw, q1), P(x1, hw, q1)]), 5, metall), doppelt(linienzug([P(0, hw, q1), P(0, G.y(0), q1)]), 5, metall), doppelt(eckig(v, false), 8, metall))
        const li = v[1], sp = v[3], re2 = v[5], aus = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; o.push(schneekante([aus(li, sp, -0.05), [sp[0], sp[1] - 3], aus(re2, sp, -0.05)], 19, 3, 15))
        for (const [k2, q] of [[-1, 2.5], [1, 2.5]]) { const p = P(k2 * (x1 + 0.12), 0, q), s = k2, w = glatt([[p[0] - s * 30, p[1] + 5, 1], [p[0] - s * 22, p[1] - 5], [p[0] - s * 4, p[1] - 17], [p[0] + s * 12, p[1] - 15], [p[0] + s * 30, p[1] - 2], [p[0] + s * 34, p[1] + 5, 1]], true, 4); o.push(voll(w, "#F6F8F6"), beschnitten(w, voll(glatt([[p[0] - 40, p[1] + 1], [p[0] - 14, p[1] - 3], [p[0] + 10, p[1] - 4], [p[0] + 40, p[1] - 6], [p[0] + 42, p[1] + 8], [p[0] - 42, p[1] + 8]], true, 4), "#B9CBD3")), umriss(w, 1.9)) }
        // Snow shovel stuck in the heap on the right
        { const S = R.C(2.56, 0.12, 2.5); o.push(S.glied([[0, 14], [-9, 108]], [4, 4], F.holz, { w: 1.6 }), S.glied([[-15, 108], [-3, 110]], [4.6, 4.6], F.holz, { w: 1.5 }), S.teil([[-15, 26, 1], [15, 30, 1], [17, 2], [1, -5], [-13, -2]], "#C9583C", { w: 1.8 }), S.striche([[[-6, 24], [-5, 0]], [[6, 26], [8, 1]]], 1.1)) }
        return o.join("")
    }
    if (n === 4) {
        // Floor of slabs
        const pl = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 0, 3), P(x0, 0, 3)], EB = [(a, b) => P(x0 + a, 0, 0.1 + b), x1 * 2, 2.9]; o.push(voll(pl, "#CFCBB8"), textur(pl), B0.kacheln(EB, zufall(6), "#CFCBB8", { s: 0.6, fehlt: 0, bunt: 0.3, o: 0.5 }), umriss(pl, 1.4))
        o.push(voll(rueck, "#CFE6DE", 0.75)); for (let i = 0; i < 5; i += 2) o.push(voll([P(mix(xs[i], xs[i + 1], 0.2), 0.4, q0), P(mix(xs[i], xs[i + 1], 0.36), 0.4, q0), P(mix(xs[i], xs[i + 1], 0.8), 2.0, q0), P(mix(xs[i], xs[i + 1], 0.64), 2.0, q0)], "#FFFFFF", 0.6))
        let rippe = ""; for (const x of xs) rippe += linienzug([P(x, 0, q0), P(x, G.y(x), q0)]); o.push(doppelt(rippe + linienzug([P(x0, hw, q0), P(x1, hw, q0)]) + eckig(rueck), 4, metall), R.kiste({ x: 0, q: q0, b: x1 * 2, h: 0.26, t: 0.1, farbe: "#B9B4A2" }))
        // Three pipes one above the other, joined at the ends, a plant in every hole
        const roh = "#F4F4EA", hoch = [0.5, 1.02, 1.56], qr = 0.55
        for (const x of [-2.05, -0.85, 0.35]) o.push(balken(R, [[x, 0, qr - 0.1], [x, 2.02, qr - 0.1]], 4.6, "#7F9094"))
        const setz = [(B, x, i) => salat(B, x, 0, 25, i + 3), (B, x, i) => i % 2 ? salat(B, x, 0, 24, i + 8, ["#B0506A", "#8FB04A", "#C97A8A"]) : farn(B, x, 0, 29, i + 4), (B, x, i) => i % 3 === 1 ? tomate(B, x, 0, 40, i * 3 + 2) : flachs(B, x, 0, 38, 0.08, i * 5 + 2)]
        hoch.forEach((y, j) => { const a = -2.4, b = 0.72; o.push(R.rohr([a, y, qr], [b, y, qr], 0.085, { farbe: roh, n: 16 })); const B = R.C(0, y + 0.075, qr); for (let i = 0; i < 8; i++) { const x = -218 + i * 40; o.push(B.kreis(x, 0.6, 7, "#4A4640", { ry: 2, w: 1.1, tiefe: 0 }), setz[j](B, x, i)) } o.push(B.striche([[[-228, -13], [58, -13]]], 1, "#8FA3A3")) })
        o.push(...[[0.8, 0], [-2.48, 1]].map(([x, j]) => rohrzug(R, [[mix(x, 0, 0.03), hoch[j], qr], [x, hoch[j], qr], [x, hoch[j + 1], qr], [mix(x, 0, 0.03), hoch[j + 1], qr]], 0.12, roh)))
        // Light strips above them
        for (const x of [-1.6, 0.1]) o.push(R.linie([[x - 0.5, G.y(x), 0.7], [x - 0.5, 2.16, 0.7]], 1.4), R.linie([[x + 0.5, G.y(x), 0.7], [x + 0.5, 2.16, 0.7]], 1.4), R.kiste({ x, q: 0.62, y: 2.1, b: 1.4, h: 0.08, t: 0.22, farbe: "#7F9094", w: 1.7 }), voll([P(x - 0.66, 2.1, 0.84), P(x + 0.66, 2.1, 0.84), P(x + 0.62, 2.04, 0.8), P(x - 0.62, 2.04, 0.8)], "#FFF3B8"), linie(eckig([P(x - 0.66, 2.1, 0.84), P(x + 0.66, 2.1, 0.84), P(x + 0.62, 2.04, 0.8), P(x - 0.62, 2.04, 0.8)]), 1.2))
        // Nutrient solution: transparent container in a grid, pump, riser pipe
        const loes = "#C26AA8", tx = 1.82; o.push(rohrzug(R, [[1.3, 1.22, 1.0], [0.98, 1.22, 1.0], [0.98, 1.62, 0.6], [0.66, 1.62, 0.6]], 0.09, roh), fleck(R, tx, 1.65, 0.8, 0.5), R.kiste({ x: tx, q: 0.55, b: 1.32, h: 0.14, t: 0.95, farbe: "#8E6A46" }), R.kiste({ x: tx, q: 0.6, y: 0.14, b: 1.24, h: 1.02, t: 0.84, farbe: "#E3EEE8", deckel: "#EFF5F0", schmutz: 0, auf: (E, i, [l, h]) => { if (i === 4) return ""; const y = h * 0.74; let s = voll([E(0.03, 0.03), E(l - 0.03, 0.03), E(l - 0.03, y), E(0.03, y)], i ? dunkler(loes, 0.2) : loes) + (i ? "" : voll([E(0.03, y), E(l - 0.03, y), E(l - 0.03, y - 0.06), E(0.03, y - 0.06)], "#E3A3CF") + form(reihe(9, k => kreisPfad(...E(0.16 + k * 0.115, 0.14 + (k * 37 % 10) * 0.05), 1.5 + k % 3 * 0.5)).join(""), "#F4CDE6") + voll([E(0.1, 0.08), E(0.18, 0.08), E(0.18, h - 0.08), E(0.1, h - 0.08)], "#FFFFFF", 0.5)); return s + linie(linienzug([E(0, y), E(l, y)]), 1.3) + doppelt(reihe(Math.round(l / 0.25) + 1, k => linienzug([E(k * l / Math.round(l / 0.25), 0), E(k * l / Math.round(l / 0.25), h)])).join("") + [0.26, 0.52, 0.8].map(v => linienzug([E(0, h * v), E(l, h * v)])).join(""), 2.7, "#C9D3D2") } }))
        { const D = R.C(tx - 0.1, 1.16, 1.0); o.push(D.kreis(0, 1, 15, F.stahldunkel, { ry: 4, w: 1.6 }), re(D, -8, 2, 16, 6, F.stahldunkel, { w: 1.5 })); const Q = R.C(1.28, 0, 1.75, { gross: 1.1 }); o.push(fleck(R, 1.28, 1.75, 0.4, 0.4), strippe(R, [[1.6, 0.22, 1.5], [1.36, 0.2, 1.75]], 4, "#4F8580", 0.02), re(Q, -22, 0, 40, 5, F.stahldunkel), Q.teil([[-20, 5, 1], [-20, 25], [-2, 25], [-2, 5, 1]], "#4F8580", { glanz: 0.7 }), Q.striche([[[-15, 8], [-15, 23]], [[-10, 8], [-10, 23]], [[-6, 8], [-6, 23]]], 1.2), Q.kreis(8, 16, 12, "#A2482C", { glanz: 0.7 }), Q.kreis(8, 16, 4.6, F.stahlhell, { w: 1.3 }), Q.strich([[8, 27], [8, 40], [-12, 47], [-20, 70]], 5.4), Q.strich([[8, 27], [8, 40], [-12, 47], [-20, 70]], 3, roh)) }
        // Canisters with the three ingredients
        { const C = R.C(2.12, 0, 2.2); o.push(fleck(R, 2.12, 2.2, 0.55, 0.4), ...[[-30, "#4F86C6"], [-2, "#D9A33C"], [26, "#C9583C"]].map(([a, f]) => C.teil([[a - 12, 0, 1], [a - 12, 26], [a - 6, 31, 1], [a + 12, 31, 1], [a + 12, 0, 1]], "#EFEBDC", { w: 1.7 }) + re(C, a - 9, 5, 18, 13, f, { w: 1.2, tiefe: 0 }) + C.strich([[a - 2, 31], [a, 37], [a + 9, 37], [a + 10, 31]], 2.2) + re(C, a - 9, 30, 6, 5, f, { w: 1.2, tiefe: 0 }))) }
        // At the front left a metal bed with flax
        o.push(beet(R, -1.78, 1.55, 1.6, 0.4, 8, (B, x, i) => flachs(B, x, 0, 52 + (i * 37 % 4) * 4, 0.05, i * 7 + 15), { farbe: "#A9B7B4", t: 0.62 }))
        o.push(fleck(R, 0.02, 2.3, 0.3, 0.3), schild(R.C(0.02, 0, 2.3, { gross: 1.12 }), 36))
        const glasteil = (farbe, deck) => { for (let i = 0; i + 1 < stuetz.length; i++) { const a = stuetz[i], b = stuetz[i + 1]; o.push(scheibe([P(a, G.y(a), q0), P(b, G.y(b), q0), P(b, G.y(b), q1), P(a, G.y(a), q1)], deck, farbe)) } }
        for (const k2 of [-1, 1]) { const xa = k2 * x1, p = [P(xa, 0, q0), P(xa, 0, q1), P(xa, hw, q1), P(xa, hw, q0)]; o.push(voll(p, "#BFE0D6", 0.32), doppelt(eckig(p) + linienzug([P(xa, 0, (q0 + q1) / 2), P(xa, hw, (q0 + q1) / 2)]), 3.8, metall)) }
        glasteil("#BFDDD6", 0.4); rippe = ""; for (const x of xs) rippe += linienzug([P(x, G.y(x), q0), P(x, G.y(x), q1)]); rippe += linienzug([P(x0, hw, q0), P(x0, hw, q1)]); o.push(doppelt(rippe, 4, metall))
        // Open vent flap on the ridge
        { const a = P(-0.5, 2.74, 1.9), b = P(0.5, 2.74, 1.9), c = P(0.62, 2.95, 2.3), d = P(-0.62, 2.95, 2.3); o.push(voll([a, b, c, d], "#D6EEE6", 0.8), doppelt(eckig([a, b, c, d]), 4.4, metall)) }
        const v = giebel(q1); o.push(doppelt(linienzug([P(x0, hw, q1), P(-1.8, hw, q1)]) + linienzug([P(1.8, hw, q1), P(x1, hw, q1)]), 4.6, metall), doppelt(eckig(v, false), 8, metall), form(v.slice(1, -1).map(p => kreisPfad(p[0], p[1], 2)).join(""), F.tinte))
        for (const [x, q, s] of [[2.88, 2.7, 11], [-2.9, 2.4, 14]]) o.push(L.gras(R.M, ...P(x, 0, q), 20, { saat: s, farben: ["#C2B86C", "#9C9A4C", "#76803E"] }))
        return o.join("")
    }
    // Jungle. Distant leaves pale, near ones rich
    { const pl = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 0, 3), P(x0, 0, 3)], weg = [P(-0.62, 0, 0.9), P(0.66, 0, 0.9), P(1.0, 0, 3), P(-0.96, 0, 3)]; o.push(voll(pl, "#7E8A4A"), textur(pl), umriss(pl, 1.4), voll(weg, "#D3C7A6"), beschnitten(weg, linie([1.3, 1.75, 2.3, 2.8].map((q, j) => linienzug([P(-1.2, 0, q), P(1.2, 0, q)]) + [-0.6, -0.1, 0.4, 0.9].map(x => linienzug([P(x + (j % 2) * 0.25, 0, q), P(x + (j % 2) * 0.25, 0, q + 0.5)])).join("")).join(""), 1.2, F.tinte, 0.55)), umriss(weg, 1.4)) }
    o.push(voll(rueck, "#CDE8D8", 0.85))
    { const w = [P(x0, 0, q0), ...reihe(17, i => P(mix(x0, x1, i / 16), 1.62 + Math.sin(i * 2.3) * 0.16 + 0.62 * Math.sqrt(Math.max(0, 1 - Math.pow(i / 8 - 1, 2))), q0)), P(x1, 0, q0)]; o.push(beschnitten(rueck, voll(glatt(w.map((p, i) => [...p, i && i < 18 ? 0 : 1]), true, 4), "#B4D09C"))) }
    const fern = ["#A9C48A", "#B9D09A", "#98B87E"], hinten = R.C(0, 0, 0.25, { w: 1.2 })
    o.push(beschnitten(rueck, [[-230, 40, 190, 62, 1.25, 0.2], [-120, 30, 200, 56, 1.75, 0.3], [-30, 60, 190, 60, 1.35, 0.25], [70, 40, 200, 58, 1.7, 0.2], [150, 30, 205, 60, 1.3, 0.3], [235, 50, 180, 58, 1.85, 0.2], [-180, 90, 150, 50, 0.75, 0.5], [190, 90, 150, 50, 2.4, 0.5], [-60, 110, 140, 46, 2.3, 0.5], [40, 110, 140, 46, 0.8, 0.5]].map(([x, y, l, b, g, h], i) => wedel(hinten, x, y, l, b, g, fern[i % 3], { haengt: h, w: 1.1, tiefe: 2 })).join("")))
    o.push(beschnitten(rueck, [[-215, 0, 150, 52, 1.5, 0.3], [-150, 0, 175, 54, 1.9, 0.4], [-96, 10, 170, 54, 1.2, 0.4], [-44, 0, 160, 52, 1.8, 0.4], [10, 10, 165, 54, 1.35, 0.3], [62, 0, 160, 52, 1.85, 0.4], [112, 0, 175, 54, 1.3, 0.4], [170, 10, 160, 52, 1.8, 0.3], [222, 0, 150, 52, 1.4, 0.3], [-60, 60, 150, 44, 2.7, 0.3], [70, 60, 150, 44, 0.5, 0.3], [0, 40, 130, 44, 1.6, 0.2]].map(([x, y, l, b, g, h], i) => wedel(hinten, x, y, l, b, g, (Math.abs(x) < 50 ? ["#B4D094", "#C2DAA4", "#BAD49A"] : ["#7FA858", "#90B668", "#6F9A4E"])[i % 3], { haengt: h, w: 1.3, tiefe: 2 })).join("")))
    let rippe = ""; for (const x of xs) rippe += linienzug([P(x, 0, q0), P(x, G.y(x), q0)]); o.push(doppelt(rippe + linienzug([P(x0, hw, q0), P(x1, hw, q0)]) + eckig(rueck), 3.8, metall), R.kiste({ x: 0, q: q0, b: x1 * 2, h: 0.3, t: 0.1, farbe: "#A8705A", auf: (E, i, [l, h]) => i ? "" : B0.ziegel([E, l, h], zufall(3), "#A8705A", 0.3, { l: 0.24, h: 0.11 }) }))
    // Middle layer: bananas left and right, lobed leaves, ferns, flowers
    const satt = ["#5F8A3A", "#7CA644", "#4E7836"]
    { const A = R.C(-1.62, 0, 0.8), C = R.C(1.72, 0, 0.8); o.push(A.glied([[0, 0], [-3, 66], [0, 120]], [17, 14, 9], "#8E7A48", { w: 1.8 }), A.striche([[[-7, 22], [6, 27]], [[-8, 48], [4, 54]], [[-6, 76], [4, 82]]], 1.2), ...[[2.6, 118, 34, 0.55], [2.05, 120, 34, 0.3], [0.5, 112, 34, 0.6], [1.1, 124, 34, 0.35], [1.6, 118, 30, 0.1]].map(([g, l, b, h], i) => wedel(A, 0, 118, l, b, g, satt[i % 3], { haengt: h })))
        o.push(A.kreis(10, 104, 5, "#E3B23A", { w: 1.3 }), A.kreis(4, 99, 5, "#E3B23A", { w: 1.3 }), A.kreis(13, 95, 5, "#D9A02E", { w: 1.3 }))
        o.push(C.glied([[0, 0], [4, 60], [0, 108]], [16, 13, 9], "#8E7A48", { w: 1.8 }), C.striche([[[-6, 20], [8, 25]], [[-4, 46], [8, 52]], [[-3, 74], [6, 79]]], 1.2), ...[[0.5, 112, 34, 0.6], [1.05, 118, 34, 0.32], [2.65, 116, 34, 0.6], [2.0, 122, 34, 0.32], [1.52, 116, 30, 0.1]].map(([g, l, b, h], i) => wedel(C, 0, 106, l, b, g, satt[(i + 1) % 3], { haengt: h }))) }
    { const A = R.C(-0.86, 0, 0.9), C = R.C(0.82, 0, 0.9); for (const [B, k] of [[A, 1], [C, -1]]) for (const [x, y, s, g] of [[-10, 84, 30, 2.0], [22, 70, 28, 0.9], [-26, 54, 28, 2.7], [16, 40, 27, 0.4], [0, 22, 26, 1.5]]) o.push(B.strich([[0, 0], [x * k * 0.5, y * 0.6], [x * k, y]], 2.6, "#3F5A2A"), lappenblatt(B, x * k, y, s, k > 0 ? g : Math.PI - g, satt[Math.abs(x) % 3])) }
    o.push(...[[-2.35, 1.0, "#D98A9A"], [2.38, 1.05, "#E3963A"]].map(([x, q, f]) => { const B = R.C(x, 0, q); return farn(B, 0, 0, 62, 5, satt) + bluete(B, -10, 60, 9, f) + bluete(B, 12, 48, 8, f) + bluete(B, 2, 76, 8, heller(f, 0.25)) }))
    // Vines from the ribs
    o.push(...[[-2.0, 1.3, 62, 3, null], [-1.05, 1.0, 86, 5, "#E08AA8"], [-0.42, 1.2, 50, 8, null], [0.5, 1.1, 74, 11, "#E9A53A"], [1.12, 1.2, 60, 14, null], [2.02, 1.3, 66, 17, "#E08AA8"]].map(([x, q, l, s, b]) => ranke(R.C(x, G.y(x) - 0.03, q), 0, 0, l, s, satt, b)))
    // Hedwig stands on the path and looks in
    o.push(...[[-0.7, 1.3, 1, 7], [0.78, 1.3, -1, 9]].map(([x, q, k, f]) => { const B = R.C(x, 0, q); return farn(B, k * -14, 0, 56, f, satt) + [[-6, 62, 27, 1.9], [20, 46, 25, 0.8], [-22, 34, 24, 2.8]].map(([a, b, s, g]) => B.strich([[0, 0], [a * k * 0.4, b * 0.6], [a * k, b]], 2.6, "#3F5A2A") + lappenblatt(B, a * k, b, s, k > 0 ? g : Math.PI - g, satt[Math.abs(a) % 3])).join("") }))
    const blau = "#4F7CA0", zopf = "#DDBB62"
    o.push(leute(R, -0.2, 1.95, { jacke: "#DE7650", hose: blau, schuh: "#5E4634", kopf: { art: "kurz", haar: "#E3BF6A", dreh: -7, w: 1.25, kragen: "#EE9A72" }, gel: { e1: [-4, 61], h1: [-7, 49], a1: -80, e2: [-5, 61], h2: [2, 50], a2: -50, k1: [1, 27], f1: [4, 6], k2: [-1, 27], f2: [-3, 6] },
        zwischen: B => B.teil([[-8.4, 48, 1], [8.6, 48, 1], [9.4, 58], [8.8, 68, 1], [2.6, 69, 1], [-2, 60], [-8.8, 57, 1]], blau, { w: 1.7, tiefe: 3 }) + B.strich([[5, 68], [1.6, 76], [-3.4, 80]], 4.4) + B.strich([[5, 68], [1.6, 76], [-3.4, 80]], 2.4, blau) + B.punkt(5.6, 66.4, 1.3, "#F0D88C") + B.striche([[[4, 58], [8.6, 58]]], 1.1),
        // Crown braid as one band with plait strokes: individual links turn solid black at this size
        davor: B => { const k = reihe(13, i => { const g = Math.PI * (0.16 + i / 12 * 0.9); return [-0.4 + Math.cos(g) * 6.4, 92 + Math.sin(g) * 6] }); return B.strich(k, 5.6) + B.strich(k, 3.7, "#EBCB78") + B.striche(k.slice(1, -1).filter((_, i) => i % 2 === 0).map((p, i) => { const g = Math.PI * (0.16 + (i * 2 + 1) / 12 * 0.9); return [[p[0] + Math.cos(g - 0.35) * 1.7, p[1] + Math.sin(g - 0.35) * 1.7], [p[0] - Math.cos(g + 0.35) * 1.7, p[1] - Math.sin(g + 0.35) * 1.7]] }), 0.9, "#8A6A2C") } }))
    // Front: tubs with fern and tomatoes, butterflies
    o.push(beet(R, -1.72, 1.7, 1.5, 0.32, 3, (B, x, i) => i % 2 ? tomate(B, x, 0, 74, i + 81) : farn(B, x, 0, 50, i + 83), { t: 0.6 }), beet(R, 1.82, 1.7, 1.4, 0.32, 3, (B, x, i) => i % 2 ? farn(B, x, 0, 54, i + 91) : tomate(B, x, 0, 78, i + 87), { t: 0.6 }))
    o.push(falter(R, -0.62, 1.78, 1.6, "#E3A83A"), falter(R, 0.42, 1.95, 1.6, "#D9603C", -1), falter(R, 0.95, 1.5, 1.8, "#F1ECD8"))
    for (const k of [-1, 1]) { const xa = k * x1, p = [P(xa, 0, q0), P(xa, 0, q1), P(xa, hw, q1), P(xa, hw, q0)]; o.push(voll(p, "#BFE0D6", 0.3), doppelt(eckig(p) + linienzug([P(xa, 0, (q0 + q1) / 2), P(xa, hw, (q0 + q1) / 2)]), 3.8, metall)) }
    for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1]; o.push(scheibe([P(a, G.y(a), q0), P(b, G.y(b), q0), P(b, G.y(b), q1), P(a, G.y(a), q1)], 0.36, "#A9D8C6")) }
    rippe = ""; for (const x of xs) rippe += linienzug([P(x, G.y(x), q0), P(x, G.y(x), q1)]); o.push(doppelt(rippe, 4, metall))
    const v = giebel(q1); o.push(doppelt(eckig(v, false), 8, metall), doppelt(linienzug(v.slice(1, -1).map(p => [p[0], p[1] + 9])), 4.2, "#DDB24E"), R.C(0, G.y(0), q1).kreis(0, 3, 6.6, "#DDB24E", { w: 1.8, glanz: 0.9 }))
    return o.join("")
}

// ---- Trade station

// Awning over a stall
function markise(R, x, q, b, y, farbe, { tief = 0.9, hell = F.papier, m = 7 } = {}) {
    const o = [], P = R.P; for (let i = 0; i < m; i++) { const a = x - b / 2 + b * i / m, c = a + b / m, f = i % 2 ? hell : farbe, p = [P(a, y + 0.34, q), P(c, y + 0.34, q), P(c, y, q + tief), P(a, y, q + tief)], s = P(a, y, q + tief), e = P(c, y, q + tief), k = [s, e, [e[0], e[1] + 6], [(s[0] + e[0]) / 2, e[1] + 11], [s[0], s[1] + 6]]; o.push(voll(p, f), linie(eckig(p), 1.4), voll(k, dunkler(f, 0.1)), linie(eckig(k), 1.4)) }
    const g = [P(x - b / 2, y + 0.34, q), P(x + b / 2, y + 0.34, q), P(x + b / 2, y, q + tief), P(x - b / 2, y, q + tief)]; return o.join("") + textur(g) + umriss(g, 2)
}
// Scales on a hook: dial, pan with turnips in it. (x, y) tip of the hook
function waage(R, x, y, q, gross = 1.3) {
    const B = R.C(x, y, q, { gross })
    return B.strich([[0, 18], [0, 8], [5, 3], [1, -2], [-4, 1]], 3.4) + B.strich([[0, 18], [0, 8], [5, 3], [1, -2], [-4, 1]], 1.4, F.stahlhell) + B.kreis(0, -12, 10, F.knochen, { w: 1.8 }) + B.striche(reihe(7, i => { const g = Math.PI * (1.1 - i * 0.2); return [[Math.cos(g) * 6.4, -12 + Math.sin(g) * 6.4], [Math.cos(g) * 8.2, -12 + Math.sin(g) * 8.2]] }), 0.9) + B.strich([[0, -12], [4.6, -7]], 1.8, F.rot)
        + B.striche([[[0, -22], [0, -27]], [[0, -27], [-17, -46]], [[0, -27], [17, -46]]], 1.5) + B.kreis(-6, -44, 5.4, "#B9803F", { w: 1.3 }) + B.kreis(4, -43, 6, "#C98A4A", { w: 1.3 }) + B.teil([[-20, -46, 1], [-13, -54], [13, -54], [20, -46, 1]], "#C2873C", { w: 1.7, glanz: 0.7 })
}
function karren(R, x, q, { plane: pl = "#C79A42", k = 1, ladung = 1, y = 0, gross = 1, w = 2 } = {}) {
    const B = R.C(x, y, q, { k, w, gross }), d = w / 2, rad = (a, r) => B.kreis(a, r, r, "#5E4634", { w }) + B.kreis(a, r, r * 0.74, "#C2A875", { w: 1.3 * d, tiefe: 0 }) + B.striche(reihe(4, i => { const g = i * Math.PI / 4 + 0.2; return [[a - Math.cos(g) * r * 0.74, r - Math.sin(g) * r * 0.74], [a + Math.cos(g) * r * 0.74, r + Math.sin(g) * r * 0.74]] }), 2.6 * d, "#7A5A3C") + B.kreis(a, r, r * 0.2, F.stahldunkel, { w: 1.3 * d })
    return (y ? "" : fleck(R, x, q, 1, 0.4)) + B.strich([[56, 38], [98, 46]], 5.4 * d) + B.strich([[56, 38], [98, 46]], 2.4 * d, "#A67A48") + re(B, -62, 34, 122, 24, "#9A7147", { w }) + B.striche([[[-62, 46], [60, 46]], [[-30, 34], [-30, 58]], [[10, 34], [10, 58]]], 1.3 * d) + (ladung ? B.teil([[-62, 58, 1], [-60, 92], [-42, 116], [0, 124], [40, 116], [58, 92], [60, 58, 1]], pl, { tiefe: 8, w }) + B.falten([[[-42, 112], [-46, 62], 0.03], [[0, 122], [-2, 62], 0.02], [[40, 112], [44, 62], -0.03]], 2 * d) + B.striche([[[-61, 66], [60, 66]]], 1.6 * d) : sack(B, -36, 56, 40, 40) + sack(B, 2, 56, 40, 36, "#A39478") + re(B, 24, 58, 32, 26, "#6F7A48", { w })) + rad(-34, 24) + rad(38, 20)
}
const lichterkette = (R, pts, saat = 1, gross = 1) => { const o = [], r = zufall(saat); for (let i = 0; i + 1 < pts.length; i++) { const a = R.P(...pts[i]), b = R.P(...pts[i + 1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 22]; o.push(linie(`M${a[0]} ${a[1]}Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`, 1.5)); const m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 19); for (let k = 1; k < m; k++) { const t = k / m, x = (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], y = (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]; o.push(form(kreisPfad(x, y + 4, 3.4 * gross), r.aus(["#FFD97A", "#FFD97A", "#F0A05A", "#A9DCD0"])), linie(kreisPfad(x, y + 4, 3.4 * gross), 1.1)) } } return o.join("") }
const mauerwerk = (saat, farbe = "#B06A4E", hell = 0.3) => (E, i, [l, h]) => i > 1 ? "" : B0.ziegel([E, l, h], zufall(saat), i ? dunkler(farbe, 0.28) : farbe, hell, { l: 0.3, h: 0.12 })
// Sales stall: counter, goods, awning. wer: person behind the counter, then without shelf
function stand(R, x, q, b, farbe, saat, arten, { tresen = "#9A7147", wer = "", stein = false, dicht = 0.8, hoch = wer ? 2.06 : 1.86 } = {}) {
    const o = [fleck(R, x, q + 0.8, b * 0.56, 0.5)], pf = (a, qq, h) => R.linie([[a, 0, qq], [a, h, qq]], 5.4) + R.linie([[a, 0, qq], [a, h, qq]], 2.6, "#A67A48")
    for (const k of [-1, 1]) o.push(pf(x + k * (b / 2 - 0.04), q + 0.02, hoch + 0.34)); if (wer) o.push(wer); else o.push(R.kiste({ x, q, y: 1.2, b: b - 0.12, h: 0.05, t: 0.26, farbe: "#8E6A46" }), ware(R, zufall(saat), x, 1.25, q + 0.16, b - 0.24, 0.5, { arten, g: 1.6 }))
    o.push(R.kiste({ x, q: q + 0.4, b, h: 0.76, t: 0.42, farbe: stein ? "#B06A4E" : tresen, deckel: stein ? "#C49A62" : heller(tresen, 0.2), auf: stein ? mauerwerk(saat) : (E, i, [l, h]) => i ? "" : linie(reihe(6, k => linienzug([E(l * (k + 0.5) / 6, 0), E(l * (k + 0.5) / 6, h - 0.06)])).join("") + linienzug([E(0, h - 0.06), E(l, h - 0.06)]), 1.3) }), stein ? R.kiste({ x, q: q + 0.34, y: 0.72, b: b + 0.1, h: 0.06, t: 0.54, farbe: "#A67A48", deckel: "#C49A62" }) : "", ware(R, zufall(saat + 7), x, 0.78, q + 0.62, b - 0.2, 0.36, { arten, g: 1.6, dicht }))
    for (const k of [-1, 1]) o.push(pf(x + k * (b / 2 - 0.02), q + 0.86, hoch)); o.push(markise(R, x, q, b + 0.2, hoch, farbe, { tief: 0.95 }))
    return o.join("")
}
// Corrugated iron roof, higher at the back than at the front
function blechdach(R, a, b, hh, hv, q0, q1, rost = 0.6) {
    const P = R.P, n = Math.round((b - a) / 0.19), d = [P(a, hh, q0), P(b, hh, q0), P(b + 0.1, hv, q1), P(a - 0.1, hv, q1)]
    return teil(R.M, d, "#8FA0A0", { rost, w: 2.2, tiefe: 5 }) + beschnitten(d, linie(reihe(n + 1, i => linienzug([P(mix(a, b, i / n), hh, q0), P(mix(a - 0.1, b + 0.1, i / n), hv, q1)])).join(""), 1.4)) + linie(`M${P(a - 0.1, hv, q1).join(" ")}` + reihe(n, i => { const u = P(mix(a - 0.1, b + 0.1, (i + 0.5) / n), hv, q1), v = P(mix(a - 0.1, b + 0.1, (i + 1) / n), hv, q1); return `Q${u[0]} ${u[1] + 6} ${v[0]} ${v[1]}` }).join(""), 2.2)
}
// Trowel with wooden handle, tip to the left
const kelle = (B, x, y) => B.eck([[x - 22, y + 1], [x - 4, y + 7], [x - 2, y + 1], [x - 6, y - 3]], F.stahlhell, { w: 1.5 }) + B.strich([[x - 3, y + 3], [x + 4, y + 7]], 2.4) + B.glied([[x + 4, y + 7], [x + 16, y + 9]], [4.6, 5.4], "#A67A48", { w: 1.5 })
// Iron hook with rope: (x, y) tip
const lasthaken = (B, x, y) => B.kreis(x, y + 13, 4.6, F.ocker, { w: 1.5 }) + B.strich([[x, y + 8], [x, y + 3], [x + 4, y - 1], [x, y - 5], [x - 4, y - 2]], 4) + B.strich([[x, y + 8], [x, y + 3], [x + 4, y - 1], [x, y - 5], [x - 4, y - 2]], 1.8, F.stahlhell)
// Ledger, open on a surface m(u, v): columns, rows of figures, green ticks
function buchseiten(m, zeilen = 5) {
    const o = [], s = [m(-0.02, -0.03), m(1.02, -0.03), m(1.02, 1.02), m(-0.02, 1.02)], blatt = (a, b) => { const c = [m(a, 0.03), m(b, 0.03), m(b, 0.98), m(a, 0.98)]; return voll(c, "#FBF6E4") + linie(eckig(c), 1.2) }
    o.push(voll(s, "#7E3A2C"), linie(eckig(s), 2.2), blatt(0.02, 0.495), blatt(0.505, 0.98))
    for (const a of [0.02, 0.505]) { let z = "", h = ""; for (let i = 0; i < zeilen; i++) { const v = 0.86 - i * 0.78 / zeilen; z += linienzug([m(a + 0.04, v), m(a + 0.2 + (i * 37 % 7) * 0.01, v)]) + linienzug([m(a + 0.27, v), m(a + 0.33, v)]); h += linienzug([m(a + 0.37, v + 0.02), m(a + 0.395, v - 0.05), m(a + 0.45, v + 0.08)]) } o.push(linie(z, 1.3, "#5E5A52"), linie(linienzug([m(a + 0.245, 0.06), m(a + 0.245, 0.95)]) + linienzug([m(a + 0.352, 0.06), m(a + 0.352, 0.95)]), 0.9, "#C9583C"), linie(h, 2.2, "#4E8A3E")) }
    return o.join("") + linie(linienzug([m(0.5, 0), m(0.5, 1)]), 2)
}
// Row of identical book spines with little labels
const ruecken = (B, x, y, breite, h, farbe, n) => reihe(n, i => { const b = breite / n, a = x + i * b; return re(B, a, y, b, h - (i % 5 === 3 ? 1.6 : 0), i % 4 === 2 ? heller(farbe, 0.14) : farbe, { w: 1.2, tiefe: 0, glanz: 0, korn: false }) }).join("") + B.striche([[[x + 1, y + h * 0.2], [x + breite - 1, y + h * 0.2]], [[x + 1, y + h * 0.72], [x + breite - 1, y + h * 0.72]]], 1.3, "#F3DC98")
// Balance scales as a picture on the sign
const waagebild = (B, x, y, s) => B.strich([[x, y - s * 0.7], [x, y + s * 0.7]], 2.6) + B.strich([[x - s * 0.36, y - s * 0.72], [x + s * 0.36, y - s * 0.72]], 3) + B.strich([[x - s, y + s * 0.5], [x + s, y + s * 0.5]], 2.6) + B.kreis(x, y + s * 0.72, s * 0.14, "#DDB24E", { w: 1.3, tiefe: 0 }) + [-1, 1].map(k => B.striche([[[x + k * s, y + s * 0.5], [x + k * s - s * 0.34, y - s * 0.24]], [[x + k * s, y + s * 0.5], [x + k * s + s * 0.34, y - s * 0.24]]], 1.1) + B.teil([[x + k * s - s * 0.42, y - s * 0.24, 1], [x + k * s - s * 0.2, y - s * 0.5], [x + k * s + s * 0.2, y - s * 0.5], [x + k * s + s * 0.42, y - s * 0.24, 1]], "#DDB24E", { w: 1.4, tiefe: 0 })).join("")
// Rifle lying, barrel to the right, length 100
const gewehr = (B, x, y, farbe = "#9A6A3E") => B.strich([[x + 36, y + 3], [x + 100, y + 3.4]], 4.4) + B.strich([[x + 36, y + 3], [x + 99, y + 3.4]], 2, "#8E9AA0") + B.teil([[x, y + 3, 1], [x + 1, y - 10, 1], [x + 8, y - 10], [x + 26, y - 2], [x + 34, y - 2], [x + 62, y - 0.6, 1], [x + 62, y + 3, 1], [x + 30, y + 5], [x + 14, y + 3]], farbe, { w: 1.6, tiefe: 2 }) + re(B, x + 30, y + 1, 18, 5, "#6E7C80", { w: 1.3 }) + B.strich([[x + 30, y - 2], [x + 33, y - 6], [x + 38, y - 5], [x + 39, y - 1]], 1.5) + B.strich([[x + 44, y + 6], [x + 47, y + 10]], 2) + B.strich([[x + 95, y + 5], [x + 95, y + 8]], 1.6)

// The people of Post 9, as in their portraits
const jarek = (R, x, q, mehr = {}) => leute(R, x, q, { jacke: "#8E6E4A", hose: "#5F6256", kopf: { art: "muetze", farbe: "#9AA09C", bart: "#8A7A66", kragen: "#C2482E" }, ...mehr, davor: B => B.strich([[-3, 91], [5, 95]], 2.8) + B.strich([[-3, 91], [5, 95]], 1.3, "#E3B23A") + (mehr.davor ? mehr.davor(B) : "") })
const oda = (R, x, q, mehr = {}) => leute(R, x, q, { jacke: "#7E8450", hose: "#6E5A48", mantel: 20, auge: false, kopf: { art: "tuch", farbe: "#DE7A34", kragen: "#6A7040" }, ...mehr, davor: B => B.strich([[-6, 94], [7, 90]], 1.5) + B.kreis(5, 91, 2.4, "#3E3A34", { w: 1, tiefe: 0 }) + B.strich([[-3, 81], [1, 74], [6, 79]], 3) + B.strich([[-3, 81], [1, 74], [6, 79]], 1.5, "#EBC24E") + (mehr.davor ? mehr.davor(B) : "") })
const ilke = (R, x, q, mehr = {}) => leute(R, x, q, { jacke: "#F4F0E4", hose: "#7A7F86", mantel: 26, kopf: { art: "haar", haar: "#C3C4BE", kragen: "#8E6BA8" }, ...mehr, davor: B => B.kreis(-6.4, 96.4, 3.9, "#C3C4BE", { w: 1.6, tiefe: 1.4 }) + linie(kreisPfad(...B.P(5, 91.4), 2.5 * B.s), 1.5) + B.strich([[2.6, 91.6], [-1.6, 92]], 1.3) + B.strich([[-3, 80], [2, 66], [7, 70], [6, 78]], 1.7, "#4A5A60") + B.kreis(2, 65, 2.3, F.stahlhell, { w: 1.1, tiefe: 0 }) + (mehr.davor ? mehr.davor(B) : "") })
const brack = (R, x, q, mehr = {}) => leute(R, x, q, { jacke: "#93A9B6", hose: "#5F6256", mantel: 24, kopf: { art: "glatze", kragen: "#7890A0" }, ...mehr, davor: B => B.strich([[2.2, 94.6], [3.4, 88]], 1.4, "#A2482C") + B.strich([[-4.6, 90.6], [-3.6, 89], [-4.4, 87.6]], 1.2) + (mehr.davor ? mehr.davor(B) : "") })
const fenna = (R, x, q, mehr = {}) => leute(R, x, q, { jacke: "#4F9A92", hose: "#6A6E78", kopf: { art: "kurz", haar: "#4A5870", kragen: "#E3B23A" }, ...mehr })

export function handel(R, n) {
    const o = [], P = R.P, bo = [P(-R.B, 0, 3), P(R.B, 0, 3), P(R.B, 0, 0), P(-R.B, 0, 0)], pflaster = n > 1
    o.push(voll(bo, ["#C6B07C", "#C6B07C", "#BDB5A2", "#A9A898", "#C9C2AE", "#D3CBB4"][n]), textur(bo), textur(bo, "schmutz", n > 2 ? 0.15 : 0.5))
    if (pflaster) { let ink = ""; for (let j = 0; j <= 6; j++) { ink += linienzug([P(-R.B, 0, j * 0.5), P(R.B, 0, j * 0.5)]); for (let i = 0; i < 11; i++) ink += linienzug([P(-R.B + (i + (j % 2) * 0.5) * 0.55, 0, j * 0.5), P(-R.B + (i + (j % 2) * 0.5) * 0.55, 0, Math.min(3, j * 0.5 + 0.5))]) } o.push(beschnitten(bo, linie(ink, 1.2, F.tinte, 0.5))) }
    o.push(linie(linienzug([P(-R.B, 0, 0), P(R.B, 0, 0)]), n > 1 ? 1.8 : 1.2, F.tinte, n > 1 ? 1 : 0.5), linie(linienzug([P(-R.B, 0, 3), P(R.B, 0, 3)]), 2.6))
    if (n === 0) {
        // Oda's folding table, closed umbrella, puddle
        o.push(pfuetze(R, 1.35, 1.9, 0.85, 1.1, "#9FBDB8", 3), pfuetze(R, -1.9, 2.4, 0.4, 0.5, "#9FBDB8", 6)); const B = R.C(-0.35, 0, 1.4, { gross: 1.15 })
        o.push(fleck(R, -0.35, 1.4, 0.95, 0.5), B.striche([[[-42, 0], [-12, 58]], [[-14, 0], [-44, 58]], [[42, 0], [12, 58]], [[14, 0], [44, 58]]], 4.4), B.striche([[[-42, 0], [-12, 58]], [[-14, 0], [-44, 58]], [[42, 0], [12, 58]], [[14, 0], [44, 58]]], 1.8, "#9FAAA6"), B.eck([[-58, 58], [58, 58], [50, 64], [-50, 64]], "#C9A06A"), re(B, -58, 54, 116, 5, "#A67A48"), re(B, -34, 63, 20, 13, "#6F7A48"), dose(B, 2, 64, 10, 12, "#B8553A"), dose(B, 14, 64, 10, 10, F.ocker), flasche(B, 30, 63, 25, "#8FA77E"))
        o.push(R.C(1.35, 0, 0.9).glied([[0, 0], [8, 150]], [4, 4], F.stahlhell, { w: 1.5 }), R.C(1.35, 0, 0.9).teil([[1, 62], [-5, 84], [2, 140], [8, 152, 1], [13, 138], [12, 84], [8, 62]], F.rot, { tiefe: 4 }), R.C(1.35, 0, 0.9).falten([[[2, 66], [7, 142], 0.05], [[8, 66], [10, 140], -0.03]], 1.6))
        const S1 = R.C(-1.55, 0, 1.75); o.push(fleck(R, -1.55, 1.75, 0.3, 0.4), S1.striche([[[-16, 0], [12, 40]], [[14, 0], [-14, 40]]], 3.6), S1.teil([[-18, 40, 1], [-10, 36], [10, 36], [18, 40, 1], [14, 44, 1], [-14, 44, 1]], "#6B7A5A"), B0.schraubstock ? "" : "")
        for (const [x, q, s] of [[-2.6, 0.4, 3], [2.5, 0.5, 6], [2.7, 2.2, 9], [-2.7, 2.0, 12]]) o.push(L.gras(R.M, ...P(x, 0, q), 24, { saat: s, farben: ["#C2B86C", "#A69C50", "#7E8240"] }))
        return o.join("")
    }
    const pfosten = (x, q, h, w = 7, f) => balken(R, [[x, 0, q], [x, h, q]], w, f), stein = (x, y, q, f = "#B06A4E", b = 0.27, t = 0.13) => R.kiste({ x, y, q, b, h: 0.12, t, farbe: f, deckel: heller(f, 0.2), w: 1.5 })
    if (n === 1) {
        // Four posts, a sheet metal roof, a brick counter. The rest is still lying there
        o.push(pfuetze(R, -2.3, 2.5, 0.42, 0.5, "#9FBDB8", 6))
        for (const x of [-1.95, 1.25]) o.push(pfosten(x, 0.4, 2.45))
        o.push(jarek(R, -0.95, 0.85, { gel: { e2: [7, 63], h2: [20, 61], a2: 8, e1: [9, 64], h1: [19, 59] } }))
        o.push(fleck(R, -0.35, 1.85, 1.55, 0.5), R.kiste({ x: -0.35, q: 1.2, b: 2.75, h: 0.88, t: 0.5, farbe: "#B06A4E", auf: mauerwerk(6) }), R.kiste({ x: -0.35, q: 1.13, y: 0.88, b: 2.95, h: 0.08, t: 0.66, farbe: "#A67A48", deckel: "#C49A62" }))
        // On the board: trowel, spirit level, two glasses and a tin
        { const T = R.C(-0.35, 0.96, 1.5); o.push(kelle(T, -28, 2), T.eck([[-102, 0], [-62, 0], [-62, 6], [-102, 6]], "#E3B23A", { w: 1.5 }), re(T, -87, 1.4, 10, 3.4, "#CFE88E", { w: 1.1, tiefe: 0 }), glas(T, 30, 0, 14, 19, "#C98A3A"), glas(T, 47, 0, 14, 19, "#8FA05E"), dose(T, 65, 0, 15, 17, "#B8553A")) }
        for (const x of [-1.95, 1.25]) o.push(pfosten(x, 1.95, 2.08))
        o.push(blechdach(R, -2.25, 1.6, 2.46, 2.1, 0.2, 2.2, 0.8), waage(R, 0.62, 1.94, 1.95, 1.35))
        // Bricks, mortar tubs, Oda's folding table leaning against the post
        o.push(fleck(R, 1.98, 1.35, 0.55, 0.4)); for (let j = 0; j < 4; j++) for (let i = 0; i < (j === 3 ? 2 : 3); i++) o.push(stein(1.72 + i * 0.29 + (j % 2) * 0.05, j * 0.125, 1.0, ["#B06A4E", "#C07A58", "#A45E44"][(i + j * 2) % 3], 0.28, 0.4))
        o.push(stein(2.62, 0, 1.9, "#C07A58"), stein(1.5, 0, 2.5, "#B06A4E"))
        { const K = R.C(2.2, 0, 2.2, { gross: 1.1 }); o.push(fleck(R, 2.2, 2.2, 0.42, 0.4), K.teil([[-30, 22, 1], [-24, 0, 1], [24, 0, 1], [30, 22, 1]], "#5E7074", { w: 1.8 }), K.kreis(0, 22, 30, "#C9C6B8", { ry: 6, w: 1.6, tiefe: 0 }), K.teil([[-16, 22], [-6, 30], [6, 31], [15, 22], [0, 18]], "#DAD7CA", { w: 1.3 }), K.glied([[8, 28], [26, 62]], [3.6, 3.6], F.holz, { w: 1.5 })) }
        { const a = R.C(-2.32, 0, 1.75); o.push(fleck(R, -2.32, 1.75, 0.32, 0.4), a.eck([[-15, 3], [10, 0], [22, 96], [-3, 99]], "#C9A06A", { w: 1.9 }), a.eck([[-10, 9], [7, 7], [17, 90], [0, 92]], "#B98A58", { w: 1.2, tiefe: 0 }), a.strich([[-8, 14], [15, 84]], 3.2), a.strich([[8, 12], [0, 86]], 3.2)) }
        for (const [x, q, s] of [[-2.7, 0.5, 3], [2.6, 0.4, 6], [2.8, 2.5, 9]]) o.push(L.gras(R.M, ...P(x, 0, q), 24, { saat: s, farben: ["#C2B86C", "#A69C50", "#7E8240"] }))
        return o.join("")
    }
    if (n === 2) {
        o.push(stand(R, -2.02, 0.45, 1.5, "#D08A34", 21, ["kanister", "karton", "dosen", "radio"], { stein: true, dicht: 0.55, wer: jarek(R, -2.15, 0.62, { gel: { e2: [7, 63], h2: [17, 57] } }) }), stand(R, -0.22, 0.45, 1.5, "#4F8F86", 28, ["glaeser", "flaschen", "buch", "flaschen"], { tresen: "#8FB0A6" }))
        // Ilke's corner, the symbol in the colour of the curtain (green gets lost in the palette) and next to the tower, otherwise its lines seep into the sign on storing: wall, cot, shelf with bottles, in front the half-drawn curtain
        const ex = 1.92, a = 1.08, b = 2.76, vio = "#9A78B4"
        o.push(R.kiste({ x: ex, q: 0.3, b: b - a, h: 2.1, t: 0.06, farbe: "#EDE6D2", auf: (E, i, [l, h]) => i ? "" : linie(reihe(6, k => linienzug([E(l * (k + 1) / 7, 0), E(l * (k + 1) / 7, h)])).join(""), 1.1, F.tinte, 0.5) }))
        { const W = R.C(ex, 1.32, 0.42); o.push(re(W, -74, -5, 74, 5, "#A67A48", { w: 1.6 }), flasche(W, -65, 0, 27, "#A9713C"), flasche(W, -52, 0, 22, "#7FA89A"), glas(W, -36, 0, 13, 17, "#E9E2CC"), flasche(W, -20, 0, 25, "#8FA05E"), glas(W, -7, 0, 11, 15, "#B8553A")) }
        o.push(R.kiste({ x: ex + 0.06, q: 0.6, y: 0.3, b: 1.42, h: 0.2, t: 0.6, farbe: "#F6F1E4", deckel: "#FFFDF4" }), R.linie([[1.34, 0, 1.14], [1.34, 0.3, 1.14]], 4), R.kiste({ x: 1.45, q: 0.68, y: 0.5, b: 0.36, h: 0.1, t: 0.42, farbe: "#E3DBF0", deckel: "#EFE9F6" }))
        for (const x of [a, b]) o.push(pfosten(x, 1.35, 2.12, 6.4))
        { const falt = (u, v, m, saat) => { const r = zufall(saat), t = [], k = reihe(m * 2 + 1, i => P(mix(u, v, i / m / 2), 0.09 + (i % 2) * 0.022 + r.um(0.006), 1.36)), oben = reihe(m * 2 + 1, i => P(mix(u, v, i / m / 2), 2.02, 1.36)), p = [...oben, ...k.slice().reverse()]; t.push(voll(p, vio)); for (let i = 0; i < m * 2; i += 2) t.push(voll([oben[i], oben[i + 1], k[i + 1], k[i]], i % 4 ? "#F1EAF6" : heller(vio, 0.25))); t.push(textur(p), linie(reihe(m * 2 - 1, i => linienzug([auf2(oben[i + 1], k[i + 1], 0.02), auf2(oben[i + 1], k[i + 1], 0.96)])).join(""), 1.2), umriss(p, 2)); return t.join("") }
            o.push(falt(1.95, 2.7, 6, 5), falt(1.12, 1.28, 2, 8), balken(R, [[a - 0.08, 2.08, 1.36], [b + 0.08, 2.08, 1.36]], 5, "#C49A62")); const N = R.C(0, 2.03, 1.38); o.push(...[1.14, 1.26, 1.98, 2.12, 2.27, 2.42, 2.56, 2.68].map(x => N.kreis(x * 100, 1, 2.6, F.ocker, { w: 1.1, tiefe: 0 }))) }
        { const S = R.C(2.46, 2.17, 1.36); o.push(re(S, -24, 0, 48, 36, "#FBF7E8", { w: 2 }), S.teil([[-5, 4, 1], [5, 4, 1], [5, 13, 1], [14, 13, 1], [14, 23, 1], [5, 23, 1], [5, 32, 1], [-5, 32, 1], [-5, 23, 1], [-14, 23, 1], [-14, 13, 1], [-5, 13, 1]], vio, { w: 1.6, tiefe: 0 })) }
        o.push(ilke(R, 1.22, 1.95, { k: -1, gel: { e2: [6, 62], h2: [17, 66], a2: 40, e1: [9, 63], h1: [19, 57], a1: 10 }, davor: B => flasche(B, 21, 64, 19, "#A9713C", { w: 1.3 }) }))
        // The bench, on it a basket and a cap
        { const B = R.C(-1.0, 0, 2.3, { gross: 1.05 }); o.push(fleck(R, -1.0, 2.3, 0.95, 0.35), ...[-58, 50].map(x => B.eck([[x, 0], [x + 8, 0], [x + 7, 36], [x + 1, 36]], "#8E6A46", { w: 1.7 })), B.striche([[[-52, 12], [54, 12]]], 5), B.striche([[[-52, 12], [54, 12]]], 2.4, "#A67A48"), re(B, -72, 35, 144, 8, "#C49A62", { w: 2.1 }), B.striche([[[-66, 39], [66, 38.4]]], 1), ...[-54, 54].map(x => B.punkt(x, 40.6, 1.6)))
            o.push(B.strich([[20, 58], [28, 78], [46, 78], [54, 58]], 3.4), B.strich([[20, 58], [28, 78], [46, 78], [54, 58]], 1.5, "#C49A66"), B.kreis(30, 62, 6.4, "#C9442A", { w: 1.4 }), B.kreis(43, 62, 6.4, "#D9A33C", { w: 1.4 }), B.teil([[17, 60, 1], [21, 43, 1], [53, 43, 1], [57, 60, 1]], "#C49A66", { w: 1.8 }), B.striche([[[18, 55], [56, 55]], [[20, 49], [54, 49]], [[30, 43], [29, 60]], [[44, 43], [45, 60]]], 1.2)) }
        for (const [x, q, s] of [[2.85, 2.6, 9]]) o.push(L.gras(R.M, ...P(x, 0, q), 20, { saat: s, farben: ["#C2B86C", "#A69C50", "#7E8240"] }))
        return o.join("")
    }
    if (n === 3) {
        // Loading shed in the evening: blue plank wall, the light glows in front of it
        const x0 = -2.84, x1 = 2.84, W = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 2.74, 0.1), P(x0, 2.74, 0.1)], blau = "#5F809C", dach = [P(x0, 2.74, 0.1), P(x1, 2.74, 0.1), P(x1, 2.86, 2.2), P(x0, 2.86, 2.2)]
        const bi = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 0, 2.6), P(x0, 0, 2.6)]; o.push(voll(bi, "#5F7A90", 0.35))
        o.push(voll(W, blau), textur(W), linie(reihe(17, i => linienzug([P(mix(x0, x1, (i + 1) / 18), 0, 0.1), P(mix(x0, x1, (i + 1) / 18), 2.74, 0.1)])).join(""), 1.3), linie([0.55, 1.65].map(y => linienzug([P(x0, y, 0.1), P(x1, y, 0.1)])).join(""), 1, F.tinte, 0.5), form(reihe(17, i => [0.62, 1.72].map(y => kreisPfad(...P(mix(x0, x1, (i + 0.5) / 18), y, 0.1), 1)).join("")).join(""), F.tinte))
        // Window: evening outside, the sun stands just above the hills
        { const f = [P(-0.72, 1.42, 0.1), P(0.12, 1.42, 0.1), P(0.12, 2.24, 0.1), P(-0.72, 2.24, 0.1)], c = P(-0.1, 1.7, 0.1), band = (a, b) => [P(-0.72, a, 0.1), P(0.12, a, 0.1), P(0.12, b, 0.1), P(-0.72, b, 0.1)]; o.push(voll(f, "#F0B46A"), voll(band(2.06, 2.24), "#C98A76"), voll(band(1.9, 2.06), "#E09A66"), beschnitten(f, form(kreisPfad(c[0], c[1], 8.4), "#FFF0B0") + voll(glatt([P(-0.8, 1.6, 0.1), P(-0.5, 1.7, 0.1), P(-0.2, 1.6, 0.1), P(0.2, 1.66, 0.1), P(0.2, 1.3, 0.1), P(-0.8, 1.3, 0.1)], true, 3), "#7A6A5E")), doppelt(eckig(f) + linienzug([auf2(f[0], f[1], 0.5), auf2(f[3], f[2], 0.5)]) + linienzug([auf2(f[0], f[3], 0.5), auf2(f[1], f[2], 0.5)]), 5, "#C49A62")) }
        for (const k of [-1, 1]) { const x = k * 2.84, p = [P(x, 0, 0.1), P(x, 0, 2.2), P(x, 2.86, 2.2), P(x, 2.74, 0.1)]; o.push(voll(p, dunkler(blau, 0.12)), linie(eckig(p), 1.6)) }
        o.push(voll(dach, dunkler(blau, 0.22)), linie(eckig(dach), 1.6), linie(reihe(9, i => linienzug([P(mix(x0, x1, (i + 1) / 10), 2.74, 0.1), P(mix(x0, x1, (i + 1) / 10), 2.86, 2.2)])).join(""), 1.3))
        // Light cone on wall and floor
        const LA = [[-1.98, 0.9], [1.06, 0.9]]; o.push(...LA.map(([x], i) => voll([P(x - 0.16, 2.36, 0.12), P(x + 0.16, 2.36, 0.12), P(x + 0.8, 0.02, 0.12), P(x - 0.8, 0.02, 0.12)], "#FFD98A", 0.55) + voll([P(x - 0.1, 2.36, 0.12), P(x + 0.1, 2.36, 0.12), P(x + 0.42, 0.02, 0.12), P(x - 0.42, 0.02, 0.12)], "#FFF0BC", 0.5) + (i === 2 ? "" : lache(R, x, 1.9, 0.95, 1.5, "#FFE6A8", 0.6))))
        o.push(stand(R, -2.02, 0.35, 1.4, "#D08A34", 33, ["dosen", "flaschen", "glaeser", "radio"], { stein: true }))
        // Ramp and platform
        const hb = 0.52, ra = -1.12, rb = 0.1, bret = "#C49A62", q0 = 0.5, q1 = 1.55
        o.push(fleck(R, 1.4, q1 + 0.05, 1.5, 0.3), R.kiste({ x: (rb + 2.76) / 2, q: q0, b: 2.76 - rb, h: hb, t: q1 - q0, farbe: "#8E6A46", deckel: bret, auf: (E, i, [l, h]) => i === 4 ? linie(reihe(9, k => linienzug([E(l * (k + 1) / 10, 0), E(l * (k + 1) / 10, h)])).join(""), 1.1, F.tinte, 0.6) : i ? "" : linie(linienzug([E(0, h - 0.13), E(l, h - 0.13)]) + reihe(5, k => linienzug([E(l * (k + 0.5) / 5, 0), E(l * (k + 0.5) / 5, h - 0.13)])).join(""), 1.4) }))
        { const p = [P(rb, hb, q1), P(2.76, hb, q1), P(2.76, hb - 0.12, q1), P(rb, hb - 0.12, q1)]; o.push(voll(p, "#EBC04E"), beschnitten(p, form(reihe(14, i => eckig([P(rb + i * 0.2, hb, q1), P(rb + i * 0.2 + 0.1, hb, q1), P(rb + i * 0.2 + 0.02, hb - 0.12, q1), P(rb + i * 0.2 - 0.08, hb - 0.12, q1)])).join(""), "#4A4640")), umriss(p, 1.7)) }
        { const t = [P(ra, 0, q0), P(rb, hb, q0), P(rb, hb, q1), P(ra, 0, q1)], s = [P(ra, 0, q1), P(rb, hb, q1), P(rb, 0, q1)]; o.push(voll(s, "#8E6A46"), textur(s), linie([0.4, 0.7].map(u => linienzug([P(mix(ra, rb, u), 0, q1), P(mix(ra, rb, u), hb * u, q1)])).join(""), 1.4), umriss(s, 2.1), voll(t, bret), textur(t), linie(reihe(7, i => linienzug([auf2(t[0], t[1], (i + 1) / 8), auf2(t[3], t[2], (i + 1) / 8)])).join(""), 2.6), umriss(t, 2.1)) }
        // Brack's crates: green, with carrying handles
        o.push(kiste3(R, { x: 1.1, q: 0.62, y: hb, b: 0.66, h: 0.36, t: 0.45, art: "muni" }), kiste3(R, { x: 1.13, q: 0.64, y: hb + 0.36, b: 0.6, h: 0.34, t: 0.42, art: "muni", saat: 3 }))
        // Derrick with winch: mast, jib, strut, pulleys, rope, load
        const mx = 2.42, mq = 1.2, ay = 2.62, lx = 0.3, gelb = "#E3A93A"
        o.push(balken(R, [[mx, 1.95, mq], [mx - 0.62, ay - 0.04, mq]], 6.4, gelb), balken(R, [[mx + 0.14, ay, mq], [lx - 0.14, ay, mq]], 8.6, gelb), balken(R, [[mx, hb, mq], [mx, ay + 0.06, mq]], 10, gelb), R.kiste({ x: mx, q: mq - 0.18, y: hb, b: 0.46, h: 0.07, t: 0.4, farbe: "#6E7C80" }))
        { const seil = (a, w = 2.6) => R.linie(a, w) + R.linie(a, w * 0.4, "#E3D6AE"); const K = R.C(lx, 1.16, mq), T = R.C(mx, 1.46, mq + 0.05), Rr = R.C(lx, ay, mq + 0.03), Ro = R.C(mx, ay, mq + 0.03)
            o.push(seil([[lx, ay - 0.07, mq], [lx, 2.0, mq]]), seil([[mx - 0.08, ay + 0.06, mq + 0.04], [lx + 0.05, ay + 0.06, mq + 0.04]]), seil([[mx - 0.07, ay, mq + 0.05], [mx - 0.1, 1.56, mq + 0.05]]), Rr.kreis(3, 0, 8, F.stahlhell, { w: 1.7 }), Rr.kreis(3, 0, 2.4, F.stahldunkel, { w: 1.1, tiefe: 0 }), Ro.kreis(-2, 0, 8, F.stahlhell, { w: 1.7 }), Ro.kreis(-2, 0, 2.4, F.stahldunkel, { w: 1.1, tiefe: 0 }))
            o.push(lasthaken(K, 0, 70), K.striche([[[0, 65], [-26, 42]], [[0, 65], [26, 42]]], 2.6), K.striche([[[0, 65], [-26, 42]], [[0, 65], [26, 42]]], 1, "#E3D6AE"), kiste3(R, { x: lx, q: mq - 0.22, y: 1.14, b: 0.72, h: 0.42, t: 0.45, art: "muni", saat: 5 }))
            o.push(T.kreis(0, 0, 17, "#8E9AA0", { w: 2, glanz: 0.7 }), linie(reihe(12, i => { const g = i * 0.5236; return linienzug([T.P(Math.cos(g) * 16.6, Math.sin(g) * 16.6), T.P(Math.cos(g) * 20, Math.sin(g) * 20)]) }).join(""), 3.4), T.kreis(0, 0, 11, "#D9C28A", { w: 1.5 }), T.striche([[[-8, 6], [8, 6]], [[-10, 2], [10, 2]], [[-10, -2], [10, -2]], [[-8, -6], [8, -6]]], 1), T.kreis(0, 0, 3.6, F.stahldunkel, { w: 1.3 }), T.strich([[0, 0], [-27, -3]], 6), T.strich([[0, 0], [-27, -3]], 3, "#C2482E"), T.kreis(-27, -3, 3.4, "#A67A48", { w: 1.5 })) }
        o.push(brack(R, 1.72, 1.32, { y: hb, gel: { e2: [10, 60], h2: [23, 52], a2: 10, e1: [13, 62], h1: [24, 55], a1: 5, k2: [-3, 27], f2: [-7, 6], k1: [5, 28], f1: [6, 6] } }))
        // Front: two more crates, sack truck in front of the ramp
        o.push(kiste3(R, { x: 2.3, q: 1.95, b: 0.74, h: 0.36, t: 0.45, art: "muni", saat: 7 }))
        { const K = R.C(-0.72, 0, 2.15); o.push(fleck(R, -0.62, 2.15, 0.45, 0.35), K.strich([[-14, 10], [-30, 104], [-38, 108]], 5), K.strich([[-14, 10], [-30, 104], [-38, 108]], 2.4, "#C2482E"), K.strich([[-14, 4], [26, 4]], 4.4), K.strich([[-14, 4], [26, 4]], 1.8, F.stahlhell), sack(K, 8, 6, 36, 42), K.kreis(-15, 9, 9, "#4A4640", { w: 1.7 }), K.kreis(-15, 9, 3.4, F.stahlhell, { w: 1.1, tiefe: 0 })) }
        // Lamps, roof edge, string of lights
        o.push(...LA.map(([x, q]) => { const B = R.C(x, 2.3, q); return R.linie([[x, 2.8, q], [x, 2.5, q]], 1.8) + B.kreis(0, 0, 13, "#FFFBE0", { ry: 7, w: 1.4, tiefe: 0, korn: false }) + B.teil([[-23, 1, 1], [-16, 11], [-6, 15], [-5, 21, 1], [5, 21, 1], [6, 15], [16, 11], [23, 1, 1], [0, -2]], "#E9E2CC", { w: 1.8, glanz: 0.7 }) }))
        for (const x of [x0, x1]) o.push(pfosten(x, 2.2, 2.86, 8.6, "#8E6A46")); o.push(balken(R, [[x0 - 0.1, 2.88, 2.2], [x1 + 0.1, 2.88, 2.2]], 11, "#8E6A46"), lichterkette(R, [[x0, 2.82, 2.24], [-0.95, 2.86, 2.24], [0.95, 2.86, 2.24], [x1, 2.82, 2.24]], 5, 1.12))
        return o.join("")
    }
    if (n === 4) {
        // The counting house: drawn open at the front. On the left Fenna's table by the window, on the right the books
        const x0 = -2.86, x1 = 0.98, W = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 2.86, 0.1), P(x0, 2.86, 0.1)], sockel = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 0.86, 0.1), P(x0, 0.86, 0.1)], fb = [P(x0, 0, 0.1), P(x1, 0, 0.1), P(x1, 0, 2.3), P(x0, 0, 2.3)]
        o.push(voll(fb, "#C49A66"), textur(fb), linie(reihe(9, i => linienzug([P(mix(x0, x1, (i + 1) / 10), 0, 0.1), P(mix(x0, x1, (i + 1) / 10), 0, 2.3)])).join("") + [0.7, 1.5].map(q => linienzug([P(x0, 0, q), P(x1, 0, q)])).join(""), 1.1, F.tinte, 0.55), umriss(fb, 1.8))
        o.push(voll(W, "#F2E8CC"), textur(W), voll(sockel, "#7FA092"), linie(reihe(12, i => linienzug([P(mix(x0, x1, (i + 1) / 13), 0.06, 0.1), P(mix(x0, x1, (i + 1) / 13), 0.8, 0.1)])).join(""), 1, F.tinte, 0.6), linie(linienzug([P(x0, 0.86, 0.1), P(x1, 0.86, 0.1)]), 2), umriss(W, 1.8))
        // Large window: bright day, the road outside
        const fx = -1.86, fb2 = 1.5, fy = 1.02, fo = 2.2, f = [P(fx - fb2 / 2, fy, 0.1), P(fx + fb2 / 2, fy, 0.1), P(fx + fb2 / 2, fo, 0.1), P(fx - fb2 / 2, fo, 0.1)], m = (u, v) => auf2(auf2(f[0], f[1], u), auf2(f[3], f[2], u), v)
        o.push(voll(f, "#D3ECEC"), beschnitten(f, voll(glatt([m(-0.1, 0.3), m(0.2, 0.42), m(0.5, 0.34), m(0.8, 0.46), m(1.1, 0.36), m(1.1, -0.1), m(-0.1, -0.1)], true, 4), "#E0CC94") + voll(glatt([m(0.56, -0.05), m(0.6, 0.2), m(0.7, 0.36), m(0.74, 0.36), m(0.76, 0.2), m(0.86, -0.05)], true, 4), "#B9B2A0") + form(kreisPfad(...m(0.24, 0.8), 6.4), "#FFE08A") + voll([m(0.12, 0), m(0.22, 0), m(0.5, 1), m(0.4, 1)], "#FFFFFF", 0.5)), doppelt(eckig(f) + linienzug([m(0.5, 0), m(0.5, 1)]) + linienzug([m(0, 0.62), m(1, 0.62)]), 6.4, "#F7F2E2"), (p => voll(p, "#F7F2E2") + linie(eckig(p), 1.6))([P(fx - fb2 / 2 - 0.1, fy - 0.08, 0.24), P(fx + fb2 / 2 + 0.1, fy - 0.08, 0.24), P(fx + fb2 / 2 + 0.1, fy - 0.01, 0.24), P(fx - fb2 / 2 - 0.1, fy - 0.01, 0.24)]))
        { const F2 = R.C(fx + 0.52, fy, 0.2); o.push(...[[0.4, 19], [1.1, 22], [1.75, 23], [2.6, 20]].map(([g, l], i) => blattform(F2, 0, 11, l, 9, g, GRUEN[i % 3], { w: 1.3 })), F2.eck([[-9, 13], [9, 13], [6, 0], [-6, 0]], "#C9583C", { w: 1.6 })) }
        o.push(beschnitten(R.rahmen, voll([P(fx - 0.7, fy, 0.14), P(fx + 0.7, fy, 0.14), P(fx + 1.15, 0, 2.2), P(fx - 0.55, 0, 2.2)], "#FFF8D8", 0.42)))
        // Wall of books: one colour per compartment, all spines straight
        const rx = 0.26, rb = 1.34; o.push(R.kiste({ x: rx, q: 0.12, b: rb, h: 2.42, t: 0.3, farbe: "#A67A48", deckel: "#C49A62" })); { const B = R.C(rx, 0, 0.43); o.push(re(B, -61, 8, 122, 226, "#7A5638", { w: 1.8, tiefe: 0 })); [[16, "#A2482C"], [60, "#4E7A72"], [104, "#C39A46"], [148, "#5F6A92"], [192, "#7E8A44"]].forEach(([y, c], i) => o.push(ruecken(B, -58, y, i === 3 ? 82 : 116, 33, c, i === 3 ? 7 : 10), re(B, -61, y - 5.4, 122, 5.4, "#C49A62", { w: 1.5 }))); o.push(B0.buchstapel(B, 44, 148, 4, 6)) }
        // Fenna's table: plan, compasses, small wheels, lamp
        const tx = -2.02; o.push(fleck(R, tx, 1.35, 0.85, 0.4), ...[[-0.62, 0.6], [0.62, 0.6], [-0.62, 1.25], [0.62, 1.25]].map(([a, q]) => pfosten(tx + a, q, 0.74, 5.6, "#8E6A46")), R.kiste({ x: tx, q: 0.55, y: 0.72, b: 1.46, h: 0.07, t: 0.78, farbe: "#A67A48", deckel: "#D3AC74" }), R.kiste({ x: tx - 0.38, q: 0.7, y: 0.46, b: 0.5, h: 0.24, t: 0.55, farbe: "#B98A58", auf: (E, i, [l, h]) => i ? "" : form(kreisPfad(...E(l / 2, h / 2), 2.4), "#E3B23A") + linie(kreisPfad(...E(l / 2, h / 2), 2.4), 1.1) }))
        { const pl = [P(tx - 0.42, 0.795, 1.26), P(tx + 0.46, 0.795, 1.26), P(tx + 0.4, 0.795, 0.72), P(tx - 0.36, 0.795, 0.72)], q = (u, v) => auf2(auf2(pl[0], pl[1], u), auf2(pl[3], pl[2], u), v), T = R.C(tx, 0.795, 0.85); o.push(voll(pl, "#F4F8F4"), linie(linienzug([q(0.1, 0.2), q(0.3, 0.7), q(0.55, 0.4), q(0.86, 0.8)]) + eckig([q(0.62, 0.2), q(0.84, 0.2), q(0.82, 0.5), q(0.62, 0.5)]), 1.2, "#3F6E9A"), umriss(pl, 1.4)); const G = R.C(tx - 0.52, 0.79, 0.95); o.push(re(G, -9, 0, 18, 4, "#3F7F78", { w: 1.5 }), G.strich([[0, 4], [-7, 24], [6, 42]], 4), G.strich([[0, 4], [-7, 24], [6, 42]], 1.8, F.stahlhell), G.teil([[2, 48, 1], [12, 47], [24, 32, 1], [6, 34, 1]], "#3F7F78", { w: 1.7 }), T.kreis(20, 7, 7, "#D9A33C", { w: 1.5 }), T.kreis(20, 7, 2.2, F.stahldunkel, { w: 1, tiefe: 0 })) }
        // Fenna sits on the stool, pen in hand
        { const H = R.C(-0.98, 0, 1.15); o.push(fleck(R, -0.98, 1.2, 0.36, 0.4), H.striche([[[-13, 0], [-9, 40]], [[13, 0], [9, 40]], [[-12, 14], [12, 14]]], 3.8), re(H, -16, 39, 32, 6, "#C9583C", { w: 1.7 })) }
        o.push(fenna(R, -0.98, 1.2, { k: -1, schattig: false, gel: { kopf: [3, 82], hals: [0, 73], s1: [2, 68], e1: [10, 55], h1: [22, 50], s2: [0, 68], e2: [7, 53], h2: [20, 49], a2: -10, hu: [-2, 32], k1: [15, 33], f1: [17, 6], k2: [14, 32], f2: [12, 6] }, davor: B => B.strich([[-4, 86.6], [8.6, 87.4]], 3) + B.kreis(7.4, 87.6, 3, "#A9DCD8", { w: 1.5, tiefe: 0 }) + B.kreis(2.2, 87.2, 3, "#A9DCD8", { w: 1.5, tiefe: 0 }) + B.strich([[21, 47], [29, 57]], 2.6) + B.strich([[21, 47], [29, 57]], 1.2, "#E3B23A") }))
        // Standing desk with the open book: every line has its tick
        const px = 0.2, pq = 1.6; o.push(fleck(R, px, pq + 0.5, 0.7, 0.4), R.kiste({ x: px, q: pq, b: 0.9, h: 0.84, t: 0.44, farbe: "#8E6A46", auf: (E, i, [l, h]) => i ? "" : linie(eckig([E(0.08, 0.08), E(l - 0.08, 0.08), E(l - 0.08, h - 0.12), E(0.08, h - 0.12)]), 1.4) }))
        { const p = [P(px - 0.6, 0.84, pq + 0.52), P(px + 0.6, 0.84, pq + 0.52), P(px + 0.56, 1.3, pq + 0.06), P(px - 0.56, 1.3, pq + 0.06)], k = (u, v) => auf2(auf2(p[0], p[1], u), auf2(p[3], p[2], u), v); o.push(voll(p, "#B98A58"), textur(p), umriss(p, 2.2), buchseiten((u, v) => k(0.07 + u * 0.86, 0.1 + v * 0.84), 5)); const N = R.C(px, 0.8, pq + 0.54); o.push(re(N, -61, 0, 122, 5, "#A67A48", { w: 1.7 })) }
        // Partition, tiled roof, sign with scales, lantern
        { const p = [P(x1, 0, 0.1), P(x1, 0, 2.3), P(x1, 2.7, 2.3), P(x1, 2.86, 0.1)]; o.push(voll(p, "#D9CDAE"), umriss(p, 1.8)) }
        for (const x of [x0, x1 + 0.03]) o.push(R.kiste({ x, q: 2.2, b: 0.16, h: 2.62, t: 0.14, farbe: "#B06A4E", auf: mauerwerk(4) }))
        o.push(stand(R, 2.02, 0.5, 1.46, "#A2482C", 63, ["sack", "dosen", "helm", "kiste"], { stein: true }), waage(R, 1.58, 1.72, 1.52, 1.0))
        { const a = x0 - 0.1, b = x1 + 0.14, d = [P(a + 0.06, 2.98, 0.9), P(b - 0.06, 2.98, 0.9), P(b, 2.6, 2.5), P(a - 0.02, 2.6, 2.5)], q = (u, v) => auf2(auf2(d[3], d[2], u), auf2(d[0], d[1], u), v), z = 20; o.push(voll(d, "#C2684A"), textur(d)); let s = ""; for (let j = 0; j < 4; j++) for (let i = 0; i < z; i++) { const u = (i + (j % 2) * 0.5) / z, A = q(Math.min(1, u), (j + 0.96) / 4), B = q(Math.min(1, u), j / 4 + 0.05), C = q(Math.min(1, u + 1 / z), j / 4 + 0.05), D = q(Math.min(1, u + 0.5 / z), j / 4 - 0.02); s += linienzug([A, B]) + `M${B[0]} ${B[1]}Q${D[0]} ${D[1] + 3} ${C[0]} ${C[1]}`; if ((i * 7 + j * 3) % 5 === 0) o.push(voll([A, q(Math.min(1, u + 1 / z), (j + 0.96) / 4), C, B], "#D98A68", 0.7)) } o.push(beschnitten(d, linie(s, 1.2)), umriss(d, 2.2), balken(R, [[a - 0.04, 2.57, 2.5], [b + 0.02, 2.57, 2.5]], 8, "#F2E8CC")) }
        { const S = R.C(-0.94, 2.52, 2.56); o.push(re(S, -34, 0, 68, 44, "#3F7F78", { w: 2.2 }), re(S, -30, 4, 60, 36, "#F6EFD8", { w: 1.3, tiefe: 0 }), waagebild(S, 0, 21, 17), ...[-31.6, 31.6].map(x => S.punkt(x, 41, 1.2))) }
        return o.join("")
    }
    // The market under glass. Open at the back: the carts stand all the way to the road
    const x0 = -2.84, x1 = 2.84, hw = 1.9, hf = 2.98, me = "#4F8F86", yb = x => hw + (hf - hw) * Math.sqrt(Math.max(0, 1 - Math.pow(x / x1, 2))), gi = q => [P(x0, hw, q), ...reihe(29, i => { const x = mix(x0, x1, i / 28); return P(x, yb(x), q) }), P(x1, hw, q)], dop = (d, w, f = me) => linie(d, w) + linie(d, w * 0.48, f)
    for (const [x, y, g, f, k] of [[0.44, 2.07, 0.17, "#C9583C", 1], [0.7, 1.8, 0.25, "#8FA05E", -1], [0.74, 1.42, 0.35, "#D9A33C", 1], [0.4, 0.96, 0.5, "#5F8AA6", 1], [0.78, 0.36, 0.72, "#C9583C", 1]]) o.push(karren(R, x, 0, { y, gross: g, plane: f, k, w: Math.max(1.1, 2 * Math.sqrt(g)) }))
    o.push(voll(gi(0.1), "#D6ECDF", 0.55)); let s = ""; for (const a of [150, 120, 90, 60, 30]) { const x = Math.cos(a * Math.PI / 180) * x1; s += linienzug([P(0, hw, 0.1), P(x, yb(x), 0.1)]) } o.push(dop(eckig(gi(0.1)) + s, 3.6), uhr(R.C(0, 2.34, 0.14), 0, 0, 18, "#DDB24E"))
    for (const x of [x0, -1.05, 1.22, x1]) o.push(R.linie([[x, 0, 0.1], [x, hw, 0.1]], 7), R.linie([[x, 0, 0.1], [x, hw, 0.1]], 3.6, me))
    o.push(stand(R, -1.98, 0.35, 1.56, "#D08A34", 41, ["glaeser", "dosen", "radio"], { stein: true, dicht: 0.6, wer: oda(R, -2.1, 0.52, { gel: { e2: [8, 63], h2: [19, 60], a2: 20 } }) }), stand(R, 2.02, 0.35, 1.5, "#C2482E", 52, ["sack", "dosen", "helm", "kiste"], { tresen: "#C08A5A", dicht: 0.6, wer: jarek(R, 2.2, 0.52, { k: -1, gel: { e2: [8, 63], h2: [19, 60], a2: 10 } }) }))
    // Handshake, next to it a child with an apple. All hands are empty or full of goods
    o.push(leute(R, -0.94, 2.05, { k: 1, jacke: "#4F7FA0", hose: "#6E5A48", kopf: { art: "hut", farbe: "#A67A48", haar: "#6E4A30", bart: "#8E6A48", kragen: "#E3D6AE" }, rucksack: "#8FA05E", gel: { e2: [9, 63], h2: [21, 60], a2: 5, e1: [-6, 62], h1: [-8, 50] } }), leute(R, -0.18, 2.05, { k: -1, jacke: "#D98A8A", hose: "#5F6A7A", mantel: 20, kopf: { art: "zopf", haar: "#8A4E2E", kragen: "#F1ECD8" }, gel: { e2: [9, 64], h2: [21, 60], a2: 5, e1: [-5, 62], h1: [-6, 49] } }))
    o.push(leute(R, 0.78, 2.25, { k: 1, gross: 0.7, jacke: "#EBC04E", hose: "#5E7A9A", kopf: { art: "kurz", haar: "#5A4230", gross: 1.3, kragen: "#C2482E" }, gel: { kopf: [1, 93], e2: [7, 66], h2: [14, 76], a2: 80, e1: [7, 63], h1: [13, 56] }, davor: B => B.kreis(17, 83, 5.4, "#C9442A", { w: 1.5 }) + B.strich([[17, 88], [18, 91]], 1.4) }))
    // At the front right the weapons stay: rack, tags, sign
    { const G = R.C(2.12, 0, 2.3); o.push(fleck(R, 2.12, 2.3, 0.8, 0.35), ...[-56, 56].map(x => G.eck([[x - 4, 0], [x + 4, 0], [x + 4, 86], [x - 4, 86]], "#8E6A46", { w: 1.8 })), G.strich([[-66, 1], [-46, 1]], 6), G.strich([[46, 1], [66, 1]], 6), re(G, -60, 80, 120, 7, "#A67A48", { w: 1.8 }), re(G, -56, 8, 112, 6, "#A67A48", { w: 1.6 }), ...[[60, "#9A6A3E"], [40, "#7A5A3C"], [21, "#A9713C"]].map(([y, f], i) => gewehr(G, -50, y, f) + G.strich([[-20 + i * 12, y - 1], [-20 + i * 12, y - 7]], 1.2) + G.eck([[-24.6 + i * 12, y - 16], [-15.4 + i * 12, y - 16], [-15.4 + i * 12, y - 8], [-20 + i * 12, y - 5.6], [-24.6 + i * 12, y - 8]], ["#F6EFD8", "#F3D98A", "#F6EFD8"][i], { w: 1.2, tiefe: 0 }))) }
    o.push(sack(R.C(-2.38, 0, 2.3), 0, 0, 46, 44), kiste3(R, { x: -1.72, q: 2.1, b: 0.6, h: 0.36, t: 0.42, saat: 3 }), ...reihe(5, i => R.C(-1.72, 0.36, 2.32).kreis(-20 + i * 10, 4, 5.6, i % 2 ? "#D9A33C" : "#C9442A", { w: 1.4 })))
    // Glass roof to the front, lights
    const pr = [180, 155, 130, 105, 75, 50, 25, 0].map(a => Math.cos(a * Math.PI / 180) * x1); for (let i = 0; i + 1 < pr.length; i++) { const a = pr[i], b = pr[i + 1]; o.push(scheibe([P(a, yb(a), 0.1), P(b, yb(b), 0.1), P(b, yb(b), 2.3), P(a, yb(a), 2.3)], 0.36, "#BFE3D6")) } o.push(dop(pr.map(x => linienzug([P(x, yb(x), 0.1), P(x, yb(x), 2.3)])).join(""), 3.8), dop(linienzug(gi(2.3)), 7.4), dop(linienzug(gi(2.3).slice(1, -1).map(p => [p[0], p[1] + 9])), 4.2, "#DDB24E"))
    for (const x of [x0, x1]) o.push(R.linie([[x, 0, 2.3], [x, hw, 2.3]], 9), R.linie([[x, 0, 2.3], [x, hw, 2.3]], 5, me)); o.push(lichterkette(R, [[x0, hw, 2.3], [-1.0, 2.3, 1.6], [1.0, 2.3, 1.6], [x1, hw, 2.3]], 7, 1.1), R.C(0, hf, 2.3).kreis(0, 6, 7, "#DDB24E", { w: 1.8, glanz: 0.9 }))
    return o.join("")
}
