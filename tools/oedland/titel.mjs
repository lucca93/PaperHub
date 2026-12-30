// Title image and banners of WASTELAND: a figure at the end of the elevated road, before them the dead city, behind it the pylon.
// Drawn via orte.mjs:  node tools/oedland/orte.mjs titel preview
import * as L from "./landschaft.mjs"
import { wanderer } from "./wanderer.mjs"

const { F, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, linienzug, voll, umriss, strichlage, glatt, textur, klecks, zacken, zug, streifen, verlaufTon } = L
const n1 = v => Math.round(v * 10) / 10

// Bank of haze: light strips with dry edges, settles between the rows of houses
function dunst(r, x0, x1, y0, y1, farbe, { o = 0.9, n = 60, dicke = 9 } = {}) {
    let d = ""; for (let i = 0; i < n; i++) { const t = r(), y = y0 + (y1 - y0) * t, l = (x1 - x0) * r.von(0.08, 0.34), x = (x0 + x1) / 2 + r.um((x1 - x0) / 2) * (1 - 0.5 * Math.abs(t - 0.5)); d += zug([x - l / 2, y], [x + l / 2, y + r.um(3)], dicke * (0.3 + t) * r.von(0.5, 1.2), r.um(4)) }
    // Bank with tapering ends, billowing at the top, frayed at the bottom
    const n2 = rauschen(Math.round(x0 + y0)), oben = [], unten = [], m = (y0 + y1) / 2, hh = (y1 - y0) / 2; for (let x = x0; x <= x1; x += 14) { const e = Math.pow(Math.sin(Math.PI * (x - x0) / (x1 - x0)), 0.55); oben.push([x, m - hh * e * (0.34 + 0.3 * Math.abs(n2(x / 70)) + 0.1 * n2(x / 21, 3))]); unten.push([x, m + hh * e * (0.3 + 0.34 * Math.abs(n2(x / 160, 9)) + 0.05 * n2(x / 18, 5))]) }
    return form(eckig(oben.concat(unten.reverse())) + d, farbe, o)
}
// Trees that take back the streets: row of crowns on the ground
function hain(K, M, r, liste, farben) {
    const out = []; for (const [x, z, h] of liste.sort((a, b) => b[1] - a[1])) { const p = K.p(x, 0, z), f = K.fern(z), px = K.mass(z) * h, m = []; for (let i = 0; i < 7; i++) m.push([p[0] + r.um(px * 0.5), p[1] - px * r.von(0.3, 0.85), px * r.von(0.18, 0.34)]); m.sort((a, b) => b[1] - a[1]); out.push(linie(`M${n1(p[0])} ${n1(p[1])}V${n1(p[1] - px * 0.5)}`, Math.max(1.4, px * 0.07), M.tinte(f)), L.blattwerk(r, m, M, r.aus(farben), f, Math.max(0.9, px * 0.022))) } return out.join("")
}
// Road slab in the foreground with a broken edge. kante(x) returns the height of the edge on the sheet
function platte(M, r, W, H, kante, flucht, { farbe = "#C6B898", saat = 3, streifenX = [], eisen = 40, tief = 46, ruhe = 1 } = {}) {
    const out = [], n = rauschen(saat), oben = []; for (let x = -30; x <= W + 30; x += 13) oben.push([x, kante(x) + (r() < 0.16 ? r.um(20) : r.um(5)) + n(x / 60) * 9])
    // Broken face below the edge (thickness of the slab), visible as a dark hem with an extra margin
    const saum = oben.map(([x, y]) => [x + r.um(4), y - tief * (0.32 + 0.3 * Math.abs(n(x / 44, 7)))])
    let st = ""; for (let i = 0; i < eisen; i++) { const q = saum[Math.floor(r() * saum.length)], l = tief * r.von(0.4, 1.15), s = r.um(0.5); st += `M${n1(q[0])} ${n1(q[1] + 12)}q${n1(s * l * 0.4)} ${n1(-l * 0.7)} ${n1(s * l * 0.9)} ${n1(-l * (0.55 + 0.45 * r()))}` }
    out.push(linie(st, 4, F.tinte), linie(st, 1.4, F.rost))
    const bruch = saum.concat(oben.slice().reverse()); out.push(voll(bruch, M.ton(dunkler(farbe, 0.2), 0)), textur(bruch, "schmutz", 0.7), strichlage(bruch, { winkel: 78, abstand: 7, w: 1.6, o: 0.6, saat })); let ks = ""; for (let i = 0; i < W / 14; i++) { const k = Math.floor(r() * oben.length), y = saum[k][1] + (oben[k][1] - saum[k][1]) * r(); ks += eckig(klecks(r, oben[k][0] + r.um(6), y, r.von(2, 6), r.von(1.5, 4), 0.3, 6, 1)) } out.push(form(ks, M.ton(farbe, 0.6)), linie(ks, 1.1, F.tinte, 0.8), linie(linienzug(saum), 3.4, F.tinte))
    const p = [...oben, [W + 30, H + 30], [-30, H + 30]]; out.push(voll(p, M.ton(farbe, 0.6)), textur(p, "wash", 0.8), textur(p, "schmutz", 0.16))
    // Wheel tracks: strips to the vanishing point
    const auf = (u, y) => flucht[0] + (u - flucht[0]) * (y - flucht[1]) / (H - flucht[1])
    for (const [u, b, von, bis] of streifenX) { const yo = Math.max(kante(auf(u, von)) + 6, von), q = [...zacken(r, [auf(u, yo), yo], [auf(u + b, yo), yo], 5, 9), ...zacken(r, [auf(u + b, yo), yo], [auf(u + b, bis), bis], 2.4, 24), ...zacken(r, [auf(u + b, bis), bis], [auf(u, bis), bis], 4, 9), ...zacken(r, [auf(u, bis), bis], [auf(u, yo), yo], 2.4, 24)]; out.push(voll(q, M.ton("#EFE3C2", 0.5), 0.92), textur(q, "schmutz", 0.8)) }
    out.push(linie(linienzug(oben), 5.4, F.tinte))
    return { bild: out.join(""), oben, auf }
}
// Cracks running forward from the edge
function risse(r, liste, w = 2.6) { let d = "", e = ""; for (const [x, y, l, a] of liste) { let p = [x, y], g = a; const k = [p]; const n = Math.round(l / 22); for (let i = 0; i < n; i++) { g += r.um(0.5); p = [p[0] + Math.cos(g) * 22, p[1] + Math.sin(g) * 14]; k.push(p); if (r() < 0.22) { const q = [p]; let h = g + (r() < 0.5 ? 0.9 : -0.9), s = p; for (let j = 0; j < 4; j++) { h += r.um(0.4); s = [s[0] + Math.cos(h) * 15, s[1] + Math.sin(h) * 9]; q.push(s) } e += linienzug(q) } } d += linienzug(k.slice(0, Math.ceil(n * 0.6))); e += linienzug(k.slice(Math.ceil(n * 0.6) - 1)) } return linie(d, w, F.tinte, 0.85) + linie(e, w * 0.55, F.tinte, 0.75) }
// Crash barrier from a (back) to b (front), points [x, y] of the top edge; hoehe at the back and front
function leitplanke(M, pts, h0, h1, { saat = 1, pfosten = 6, farbe = "#A9AFA8" } = {}) {
    const r = zufall(saat), m = glatt(pts, false, 14), n = m.length, H = i => h0 + (h1 - h0) * Math.pow(i / (n - 1), 1.3), out = []
    for (let k = 0; k < pfosten; k++) { const i = Math.round((0.12 + 0.86 * Math.pow(k / Math.max(1, pfosten - 1), 1.25)) * (n - 1)), h = H(i), q = streifen([[m[i][0] + h * 0.1, m[i][1] - h * 0.2], [m[i][0] + h * 0.12 + r.um(h * 0.12), m[i][1] + h * 1.5]], h * 0.3); out.push(voll(q, M.ton("#7C8079", 0.1)), textur(q, "rost2"), umriss(q, Math.max(1.4, h * 0.05))) }
    const band = (a, b) => m.map((q, i) => [q[0], q[1] + H(i) * a]).concat(m.map((q, i) => [q[0], q[1] + H(i) * b]).reverse())
    const g = band(-0.5, 0.5); out.push(voll(g, M.ton(farbe, 0.5)), voll(band(-0.42, -0.22), M.ton(heller(farbe, 0.5), 0.6)), voll(band(-0.12, 0.08), M.ton(farbe, 0)), voll(band(0.32, 0.5), M.ton(farbe, 0)), textur(g), textur(g, "rost2", 0.95), linie(linienzug(m.map((q, i) => [q[0], q[1] - H(i) * 0.16])) + linienzug(m.map((q, i) => [q[0], q[1] + H(i) * 0.1])), Math.max(1, (h0 + h1) * 0.016), F.tinte, 0.8), umriss(g, Math.max(1.8, (h0 + h1) * 0.034)))
    let s = ""; for (let k = 0; k < pfosten; k++) { const i = Math.round((0.12 + 0.86 * Math.pow(k / Math.max(1, pfosten - 1), 1.25)) * (n - 1)); s += kreisPfad(m[i][0] + H(i) * 0.1, m[i][1], H(i) * 0.09) } out.push(form(s, F.tinte)); return out.join("")
}
// Cobra-head street lamp with crows
function lampe(M, x, y, h, k, { kraehen = [], neig = 0.05, saat = 1 } = {}) {
    const P = (a, b) => [x + (a * k + neig * b * k) * h, y - b * h], b = h * 0.019, m = glatt([P(0, 0), P(0, 0.5), P(0, 0.86), P(-0.03, 0.96), P(-0.12, 1), P(-0.26, 0.985)], false, 8), p = streifen(m, b * 2, b * 1.05), kopf = [P(-0.24, 1.0), P(-0.4, 0.975), P(-0.415, 0.945), P(-0.38, 0.935), P(-0.24, 0.963)], out = []
    out.push(voll(p, M.ton("#8D958E", 0.5)), voll(m.map((q, i) => [q[0] + b * 0.2, q[1] + (i > m.length * 0.6 ? b * 0.3 : 0)]).concat(streifen(m, b * 2, b * 1.05).slice(m.length)), M.ton("#8D958E", 0)), textur(p, "rost2"), umriss(p, Math.max(2, h * 0.0052)), voll(kopf, M.ton("#8D958E", 0.3)), textur(kopf, "rost1"), umriss(kopf, Math.max(2, h * 0.0052)))
    const kab = P(-0.33, 0.94); out.push(linie(`M${n1(kab[0])} ${n1(kab[1])}q${n1(h * 0.012)} ${n1(h * 0.06)} ${n1(-h * 0.008)} ${n1(h * 0.11)}t${n1(h * 0.01)} ${n1(h * 0.05)}`, 2.4, F.tinte)); const f = P(0, 0), s = [[f[0] - b * 2.4, f[1] + b * 0.6], [f[0] - b * 2, f[1] - b * 2.6], [f[0] + b * 2, f[1] - b * 2.6], [f[0] + b * 2.4, f[1] + b * 0.6]]; out.push(voll(s, M.ton("#7E857E", 0.2)), textur(s, "rost2"), umriss(s, Math.max(2, h * 0.0052)))
    const tuer = [P(-0.008, 0.1), P(0.009, 0.1), P(0.009, 0.16), P(-0.008, 0.16)]; out.push(linie(eckig(tuer), 1.8, F.tinte)); for (const [a, bb, s2, kk] of kraehen) { const q = P(a, bb); out.push(L.kraehe(q[0], q[1], h * s2, { k: kk, saat: Math.round(a * 100 + 7) })) } return out.join("")
}

// Concrete plinth under the four legs of the pylon, with rubble and bushes
function sockel(K, M, px, z, ph, saat = 4) {
    const m = v => v * z / K.f, x0 = m(px - K.cx), out = []; for (const [a, bb, h, zz] of [[-0.089, 0.052, 0.022, 1.06], [0.089, 0.052, 0.022, 1.06], [-0.166, 0.088, 0.034, 1], [0.166, 0.088, 0.034, 1]]) out.push(L.quader(K, M, { x: (x0 + m(a * ph)) * zz, z: z * zz, b: m(bb * ph) * zz, h: m(h * ph), t: m(bb * ph) * 0.8, farbe: "#B9AE98", fern: 0.08, schmutz: 0.6, w: 2.8 }))
    const y = K.p(0, 0, z)[1]; for (const [a, bb, h] of [[-0.232, 0.07, 0.022], [0.235, 0.08, 0.026], [-0.12, 0.05, 0.014]]) out.push(L.schutt(M, px + a * ph, y + ph * 0.012, bb * ph, h * ph, { saat: saat + Math.round(a * 100), farbe: "#B5A98C", fern: 0.1 })); return out.join("")
}

// Row of houses: [x, z, width, height, rotation, art, saat, colour, fern, damage, extra]
const haeuser = (K, M, liste, grob = 0) => liste.slice().sort((a, b) => b[1] - a[1]).map(([x, z, b, h, d, art, s, farbe, fern, schaden = 0.5, mehr = {}]) => L.bau(K, M, { x, z, b, t: b * 0.72, h, dreh: d, art, saat: s, farbe, fern, schaden, ...(grob ? { stock: grob, achse: grob * 0.95 } : {}), ...mehr })).join("")

export function titel() {
    const W = 1620, H = 2160, M = L.stimmung({ dunst: "#EFDDB2", licht: "#FCE7B4", schatten: "#42505E", himmel: "#F6E4B6", sonne: [-0.6, 0.66, -0.4] }), r = zufall(909), t = F.tinte, b = []
    const HZ = 1300, K = L.kamera({ cx: 800, horizont: HZ, f: 1500, auge: 27, sicht: 520 }), PX = 1010, PY = 1500, PH = 964
    // Sky: calm at the top, warmer towards the horizon
    b.push(L.himmel(W, [[190, "#A9BAAF"], [370, "#BAC6B2"], [540, "#CBCEAF"], [700, "#DCD3A6"], [860, "#E8D09A"], [1010, "#EFC98A"], [1150, "#F2C98C"], [1420, "#F5DCA8"]], { saat: 17, rau: 12, pinsel: 0.8, dicke: 1.5, korn: 0.4 }))
    // Pale sun behind the fork, sound rings
    const kern = [PX, PY - PH * 0.8]
    b.push(form(kreisPfad(kern[0], kern[1], 292), "#F6E2AE", 0.75), form(kreisPfad(kern[0], kern[1], 246), "#FCF0CB"))
    b.push(L.schallringe(M, kern[0], kern[1], { radien: [380, 500, 640, 800, 980], flach: 0.4, farbe: "#FBEFCB", dicke: 15, saat: 21, luecken: 0.42, o: 0.85 }), L.schallringe(M, kern[0], kern[1] + 12, { radien: [440, 575, 730, 900], flach: 0.4, farbe: "#C9A878", dicke: 7, saat: 33, luecken: 0.6, o: 0.75 }))
    for (const [x, y, bb, h, s, f] of [[330, 1010, 620, 60, 3, "#F8E8BE"], [1360, 980, 560, 54, 5, "#F8E8BE"], [760, 1120, 760, 52, 7, "#F9EBC6"]]) b.push(L.wolke(M, x, y, bb, h, { saat: s, farbe: f, schatten: "#E3BD84", strich: 0.22 }))
    b.push(L.berge(M, [[-40, 1290], [120, 1216], [260, 1262], [420, 1190], [600, 1268], [760, 1236], [1180, 1262], [1330, 1196], [1480, 1250], [1660, 1204]], 1360, { saat: 5, farbe: "#A9A48C", fern: 0.66 }))
    // Ground of the city
    const bo = [[-30, HZ + 34], [W + 30, HZ + 34], [W + 30, 1760], [-30, 1760]]; b.push(voll(bo, M.ton("#B9A877", 0.5, 0.35)), textur(bo), strichlage(bo, { winkel: 2, abstand: 11, w: 1.3, farbe: "#8A7A56", o: 0.45, saat: 5, ton: (x, y) => 0.1 + 0.3 * Math.sin(x / 90 + y / 17) }))
    // Distant houses
    b.push(haeuser(K, M, [[-440, 1060, 90, 200, 18, "platte", 3, "#B8AE98", 0.72], [-330, 1000, 70, 210, -20, "buero", 4, "#A9AFA8", 0.7], [-240, 1080, 100, 170, 24, "altbau", 5, "#B8AE98", 0.74], [-150, 1010, 64, 232, -16, "platte", 6, "#B0A894", 0.7], [-62, 1060, 80, 190, 20, "buero", 7, "#A9AFA8", 0.72], [250, 1060, 84, 210, -22, "platte", 8, "#B8AE98", 0.72], [350, 1010, 66, 236, 18, "buero", 9, "#A9AFA8", 0.7], [440, 1080, 96, 180, -18, "altbau", 10, "#B8AE98", 0.74], [540, 1020, 70, 200, 22, "platte", 11, "#B0A894", 0.7]], 15))
    b.push(dunst(r, -40, W + 40, 1240, 1380, "#F4E2B4", { o: 0.8, n: 50 }))
    // Middle row
    b.push(haeuser(K, M, [[-52, 560, 34, 104, -20, "platte", 24, "#B5A98C", 0.6, 0.7], [-116, 580, 50, 84, 26, "altbau", 23, "#C2AF8A", 0.58], [-6, 650, 38, 46, 18, "altbau", 28, "#C2AF8A", 0.58], [150, 640, 40, 50, -18, "altbau", 29, "#B5A98C", 0.56]], 6.4))
    b.push(haeuser(K, M, [[-262, 540, 52, 112, 22, "platte", 21, "#B5A98C", 0.46], [186, 540, 42, 112, -24, "platte", 25, "#B5A98C", 0.46, 0.6], [306, 560, 54, 92, -20, "altbau", 27, "#C2AF8A", 0.46]], 6.4))
    // Two office towers, the left one leans across the road
    const lehne = K.p(-190, 0, 500); b.push(`<g transform="rotate(7 ${n1(lehne[0])} ${n1(lehne[1])})">${haeuser(K, M, [[-190, 500, 40, 150, -24, "buero", 22, "#98A29C", 0.4]], 6.4)}</g>`, haeuser(K, M, [[244, 500, 40, 152, 20, "buero", 26, "#98A29C", 0.4]], 6.4))
    b.push(L.schutt(M, lehne[0] + 20, lehne[1] + 6, 190, 34, { saat: 9, farbe: "#B5A98C", fern: 0.4 }), L.rauch(M, 1300, 1392, 250, { saat: 4, fern: 0.4, wind: 0.42, dick: 21, n: 26, farbe: "#B7AB90" }))
    b.push(dunst(r, 420, 1600, 1352, 1420, "#F5E3B6", { o: 0.84, n: 40, dicke: 7 }))
    // Boulevard leading through between the legs of the pylon, forest in the streets
    b.push(L.strasse(K, M, [[17, 112], [21, 150], [28.3, 204], [42, 290], [62, 400], [96, 600]], 15, { saat: 5, farbe: "#B5AA92", risse: 14, bewuchs: 20 }))
    // The pylon
    b.push(L.pylon(M, PX, PY, PH, { fern: 0.1, saat: 7, reich: 1, w: 4.4, farbe: "#7F9096", streifenfarbe: "#BE4B2A", glut: "#7FE6D6", bruch: 0 }))
    for (const [R, o] of [[46, 0.95], [76, 0.7], [112, 0.45]]) b.push(linie(kreisPfad(kern[0], kern[1], R, R * 0.94), 3.4, "#3FA79C", o))
    b.push(sockel(K, M, PX, 202, PH))
    const autos = [[14.5, 134, 74, "#4F8A8E", "limousine"], [24.5, 142, 108, "#B5522A", "kombi"], [20.5, 160, 84, "#D9A33C", "limousine"], [27.6, 176, 66, "#C9772E", "bus"], [23.5, 192, 96, "#4F8A8E", "kombi"]]; for (const [x, z, d, f, a] of autos.sort((p, q) => q[1] - p[1])) b.push(L.auto(K, M, { x, z, dreh: d, farbe: f, art: a, saat: z, s: 1.5 }))
    const w = []; for (let i = 0; i < 46; i++) { const z = 170 + 360 * r(), s = r() < 0.5 ? -1 : 1, m = 17 + Math.max(0, z - 112) * 0.13; if (z > 196 && z < 330) continue; w.push([m + s * r.von(s < 0 ? 20 : 17, 26 + z * 0.26), z, r.von(5, 10)]) } b.push(hain(K, M, r, w, ["#B9813E", "#8E8A48", "#A8602F", "#7C8148"]))
    b.push(dunst(r, 180, 860, 1376, 1470, "#F6E6BE", { o: 0.8, n: 30, dicke: 7 }))
    // Near houses: framing left and right
    b.push(haeuser(K, M, [[-128, 246, 34, 84, 26, "platte", 41, "#B7A98C", 0.2, 0.62], [-86, 262, 24, 46, -22, "altbau", 42, "#CDB78C", 0.22, 0.6, { efeu: 0.3 }], [146, 246, 28, 78, -26, "buero", 43, "#93A09E", 0.2, 0.6], [104, 280, 28, 42, 24, "altbau", 44, "#C9A982", 0.24, 0.6, { efeu: 0.3 }]]))
    b.push(haeuser(K, M, [[-78, 150, 20, 46, 28, "altbau", 51, "#C7B08A", 0.08, 0.62, { efeu: 0.4 }], [-47, 162, 15, 22, -24, "altbau", 52, "#B98F6A", 0.1, 0.7, { efeu: 0.4 }], [84, 150, 22, 40, -28, "platte", 53, "#B9B093", 0.08, 0.66], [54, 176, 16, 22, 26, "altbau", 54, "#CBB389", 0.12, 0.7, { efeu: 0.5 }]]))
    const w2 = []; for (let i = 0; i < 26; i++) { const z = 118 + 60 * r(), s = r() < 0.5 ? -1 : 1; w2.push([(s < 0 ? -26 : 34) + s * r.von(0, 42), z, r.von(5, 10)]) } b.push(hain(K, M, r, w2, ["#A8602F", "#8E8A48", "#B9813E", "#6F7A42"]))
    // White mist in the valley behind the figure
    b.push(dunst(r, 200, 860, 1490, 1610, "#F8EAC6", { o: 0.82, n: 30, dicke: 9 }))
    b.push(L.voegel(r, 11, 1290, 860, 260, 170, 34), L.voegel(r, 5, 640, 930, 180, 80, 22, M.tinte(0.3)))
    // End of the roadway
    const kante = x => 1648 - 34 * Math.sin((x - 100) / 1500 * Math.PI) + 26 * Math.sin(x / 210) + (x > 1080 ? (x - 1080) * 0.05 : 0) - (x < 260 ? (260 - x) * 0.1 : 0)
    const pl = platte(M, r, W, H, kante, [800, HZ], { saat: 11, tief: 58, eisen: 34, farbe: "#C8BA98", streifenX: [[1190, 74, 1600, 1772], [1190, 74, 1880, 2200], [150, 40, 1560, 2200]] })
    b.push(pl.bild, risse(r, [[300, 1640, 260, 1.2], [760, 1634, 200, 1.9], [1010, 1636, 330, 1.1], [1390, 1660, 240, 1.9], [1530, 1680, 160, 2.2], [80, 1700, 180, 0.7]]))
    // Rubble, grass and pebbles at the edge
    for (const [x, y, s, k] of [[60, 1660, 74, 3], [128, 1668, 56, 4], [420, 1642, 44, 5], [880, 1634, 40, 6], [1104, 1642, 58, 7], [1300, 1668, 70, 8], [1420, 1690, 60, 9], [1560, 1704, 84, 10], [1500, 1700, 48, 12], [240, 1652, 38, 13]]) b.push(L.gras(M, x, y, s, { saat: k, farben: ["#D6BC6C", "#A8964C", "#7C7A40"], n: 13, aehren: 0.3 }))
    b.push(L.schutt(M, 1290, 1692, 190, 46, { saat: 6, farbe: "#B8AB90", ziegel: 0.12, balken: 0.04 }))
    let st = ""; for (let i = 0; i < 70; i++) { const x = r() * W, y = kante(x) + 14 + Math.pow(r(), 2.2) * 260, s = r.von(2, 9) * (0.6 + (y - 1640) / 420); st += eckig(klecks(r, x, y, s, s * 0.6, 0.3, 6, 1)) } b.push(form(st, M.ton("#B8AB90", 0.6)), linie(st, 1.6, t))
    // Crash barrier on the left, tipping into the void; lamp with crows on the right
    b.push(leitplanke(M, [[250, 1590], [196, 1618], [120, 1650], [30, 1704], [-60, 1772]], 26, 74, { saat: 3, pfosten: 4 }))
    b.push(lampe(M, 1500, 1712, 690, 1, { neig: -0.02, kraehen: [[-0.2, 0.998, 0.055, -1], [-0.115, 1.008, 0.062, 1]] }))
    // The figure
    b.push(wanderer(M, 560, 1752, 548, { saat: 5 }))
    // Dust in the air
    let fl = ""; for (let i = 0; i < 90; i++) { const s = r.von(1.4, 4); fl += eckig(klecks(r, r() * W, 760 + r() * 900, s * 1.3, s * 0.8, 0.3, 5, 1)) } b.push(form(fl, "#FCF1D2", 0.85))
    return b
}

// Banner: the same world in landscape format, figure on the left, pylon on the right, everything important between x = 110 and x = 1390
export function preview() {
    const W = 1500, H = 900, M = L.stimmung({ dunst: "#EFDDB2", licht: "#FCE7B4", schatten: "#42505E", himmel: "#F6E4B6", sonne: [-0.6, 0.66, -0.4] }), r = zufall(515), t = F.tinte, b = [], HZ = 548, K = L.kamera({ cx: 760, horizont: HZ, f: 1150, auge: 23, sicht: 460 }), PX = 1000, PZ = 176, PY = K.p(0, 0, PZ)[1], PH = 648, kern = [PX, PY - PH * 0.8]
    b.push(L.himmel(W, [[90, "#A3B7AF"], [180, "#BAC7B0"], [270, "#D3D0A8"], [360, "#E6CF98"], [450, "#F0C688"], [640, "#F4D49A"]], { saat: 29, rau: 9, pinsel: 0.8, dicke: 1.3, korn: 0.4 }))
    b.push(form(kreisPfad(...kern, 232), "#F7E3AE", 0.8), form(kreisPfad(...kern, 194), "#FDF2CE"))
    b.push(L.schallringe(M, ...kern, { radien: [300, 400, 520, 660, 820], flach: 0.42, farbe: "#FCF1D0", dicke: 14, saat: 24, luecken: 0.4, o: 0.9 }), L.schallringe(M, kern[0], kern[1] + 8, { radien: [350, 460, 590, 740], flach: 0.42, farbe: "#C9A272", dicke: 6, saat: 35, luecken: 0.6, o: 0.75 }))
    for (const [x, y, bb, h, s] of [[260, 420, 560, 50, 3], [1330, 440, 460, 44, 5]]) b.push(L.wolke(M, x, y, bb, h, { saat: s, farbe: "#FAEDC8", schatten: "#E5BC80", strich: 0.22 }))
    b.push(L.berge(M, [[-40, 540], [90, 486], [240, 522], [380, 470], [560, 524], [720, 500], [1160, 520], [1300, 470], [1420, 508], [1540, 478]], 590, { saat: 6, farbe: "#A9A48C", fern: 0.64 }))
    const bo = [[-30, HZ + 20], [W + 30, HZ + 20], [W + 30, H], [-30, H]]; b.push(voll(bo, M.ton("#BDAA78", 0.5, 0.3)), textur(bo), strichlage(bo, { winkel: 2, abstand: 10, w: 1.3, farbe: "#8A7A56", o: 0.45, saat: 5, ton: (x, y) => 0.1 + 0.3 * Math.sin(x / 90 + y / 17) }))
    b.push(haeuser(K, M, [[-470, 900, 80, 150, 20, "platte", 3, "#B8AE98", 0.7], [-370, 880, 60, 190, -20, "buero", 4, "#A9AFA8", 0.68], [-270, 900, 84, 128, 24, "altbau", 5, "#B8AE98", 0.7], [-180, 880, 56, 182, -18, "platte", 6, "#B0A894", 0.68], [-92, 900, 60, 132, 20, "buero", 7, "#A9AFA8", 0.7], [330, 900, 70, 150, -20, "platte", 8, "#B8AE98", 0.7], [420, 880, 54, 196, 20, "buero", 9, "#A9AFA8", 0.66], [510, 900, 80, 130, -18, "altbau", 10, "#B8AE98", 0.7]], 13))
    b.push(dunst(r, 40, W + 60, 566, 622, "#F6E5BA", { o: 0.86, n: 40, dicke: 6 }))
    b.push(haeuser(K, M, [[-16, 480, 26, 48, 22, "altbau", 28, "#C2AF8A", 0.56], [196, 480, 30, 60, -22, "platte", 25, "#B5A98C", 0.5, 0.6], [262, 470, 34, 88, 22, "altbau", 27, "#C2AF8A", 0.46]], 5.4))
    const lehne = K.p(-190, 0, 430); b.push(`<g transform="rotate(7 ${n1(lehne[0])} ${n1(lehne[1])})">${haeuser(K, M, [[-190, 430, 36, 118, -24, "buero", 22, "#98A29C", 0.36]], 5.4)}</g>`, L.schutt(M, lehne[0] + 14, lehne[1] + 5, 130, 24, { saat: 9, farbe: "#B5A98C", fern: 0.35 }))
    b.push(dunst(r, 300, 1500, 590, 650, "#F6E6BC", { o: 0.86, n: 34, dicke: 6 }))
    const RX = (PX - K.cx) * PZ / K.f; b.push(L.strasse(K, M, [[RX - 12, 84], [RX - 7, 118], [RX, PZ], [RX + 14, 270], [RX + 36, 420]], 13, { saat: 5, farbe: "#B5AA92", risse: 14, bewuchs: 14 }))
    b.push(L.pylon(M, PX, PY, PH, { fern: 0.06, saat: 7, reich: 1, w: 4.4, farbe: "#7A8D95", streifenfarbe: "#BE4B2A", glut: "#7FE6D6" }), sockel(K, M, PX, PZ, PH)); for (const [R, o] of [[34, 0.95], [56, 0.75], [82, 0.5]]) b.push(linie(kreisPfad(...kern, R, R * 0.94), 3.4, "#2F9A90", o))
    for (const [x, z, d, f, a] of [[RX - 3.4, 150, 96, "#4F8A8E", "kombi"], [RX + 1.6, 140, 66, "#C9772E", "bus"], [RX - 8, 122, 84, "#D9A33C", "limousine"], [RX - 3.6, 108, 108, "#B5522A", "kombi"]]) b.push(L.auto(K, M, { x, z, dreh: d, farbe: f, art: a, saat: z, s: 1.4 }))
    b.push(haeuser(K, M, [[-104, 176, 26, 62, 26, "platte", 41, "#B7A98C", 0.14, 0.62], [104, 168, 24, 56, -26, "buero", 43, "#93A09E", 0.14, 0.6], [-70, 150, 14, 24, -22, "altbau", 42, "#CDB78C", 0.12, 0.6, { efeu: 0.3 }], [72, 160, 15, 22, 26, "altbau", 54, "#CBB389", 0.12, 0.7, { efeu: 0.5 }]]))
    const w = []; for (let i = 0; i < 20; i++) { const s = r() < 0.5 ? -1 : 1; w.push([(s < 0 ? -30 : 46) + s * r.von(0, 40), r.von(92, 150), r.von(5, 9)]) } b.push(hain(K, M, r, w, ["#A8602F", "#8E8A48", "#B9813E", "#6F7A42"]))
    b.push(dunst(r, 60, 800, 640, 760, "#F9ECCA", { o: 0.86, n: 34, dicke: 9 }), L.voegel(r, 9, 1250, 300, 190, 130, 30))
    const kante = x => 806 - 14 * Math.sin((x - 100) / 1300 * Math.PI) + 12 * Math.sin(x / 170) - (x < 200 ? (200 - x) * 0.06 : 0), pl = platte(M, r, W, H, kante, [760, HZ], { saat: 12, tief: 46, eisen: 26, farbe: "#C8BA98", streifenX: [[1120, 60, 780, 940]] }); b.push(pl.bild, risse(r, [[760, 800, 150, 1.3], [1000, 802, 130, 1.9], [1340, 810, 120, 1.2], [180, 812, 120, 1.7]]))
    for (const [x, y, s, k] of [[120, 806, 60, 3], [208, 812, 42, 4], [800, 806, 36, 6], [1180, 812, 54, 8], [1300, 816, 48, 9], [1420, 820, 74, 10]]) b.push(L.gras(M, x, y, s, { saat: k, farben: ["#D6BC6C", "#A8964C", "#7C7A40"], n: 12, aehren: 0.3 }))
    let st = ""; for (let i = 0; i < 34; i++) { const x = r() * W, s = r.von(2, 7); st += eckig(klecks(r, x, kante(x) + 14 + r() * 70, s, s * 0.6, 0.3, 6, 1)) } b.push(form(st, M.ton("#B8AB90", 0.6)), linie(st, 1.6, t))
    b.push(leitplanke(M, [[170, 760], [110, 786], [30, 822], [-60, 868]], 22, 54, { saat: 3, pfosten: 3 }), wanderer(M, 478, 872, 588, { saat: 5 }))
    let fl = ""; for (let i = 0; i < 50; i++) { const s = r.von(1.4, 4); fl += eckig(klecks(r, r() * W, 260 + r() * 560, s * 1.3, s * 0.8, 0.3, 5, 1)) } b.push(form(fl, "#FCF1D2", 0.85))
    return b
}
export const TITELBILDER = { titel: { malen: titel, w: 1620, h: 2160, pfad: "titel.png", bahnen: 4 }, preview: { malen: preview, w: 1500, h: 900, pfad: "preview.png", bahnen: 2 } }
