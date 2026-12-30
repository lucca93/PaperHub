// Surroundings of Post 9: sky and distance, hill with radio mast, earth layers, concrete shell, ladder shaft, gate chamber and the buried tram tunnel.
// umgebung(raum, ZIMMER) → SVG. raum(id) returns the drawing of a room.
import * as B0 from "./basisbau.mjs"
const { F, L, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, textur, klecks, zacken, zug, linienzug, reihe, klemme, mix, beschnitten, teil, blatt2, glatt, re, haengelampe, laterne } = B0

export const W = 1540, H = 1160
const M = B0.M0, MF = L.stimmung({ dunst: "#E2D7AE", licht: "#FFEDB8", schatten: "#58646A", himmel: "#D5DAC2" })
const HORIZONT = 380, OBEN = 282, UNTEN = 550          // Horizon, hilltop, forecourt (cut edges)

// Cut edge of the ground surface from left to right
const KANTE = [[-20, 236], [30, 258], [90, 274], [180, 283], [300, 280], [420, 285], [500, 283], [560, OBEN, 1], [1004, OBEN, 1], [1012, 276, 1]]
// Rear edge of the hilltop
const RUECKEN = [[-20, 116], [24, 146], [64, 184], [120, 224], [200, 243], [330, 238], [450, 246], [560, 241], [780, 240], [1000, 242], [1046, 262], [1080, 290]]

function himmel(r) {
    const o = [L.himmel(W, [[74, "#A9BFBD"], [148, "#BECDC0"], [222, "#D3D8BE"], [290, "#E7DDB2"], [340, "#F1DDA2"], [430, "#F5E2B0"]], { saat: 14, rau: 8, korn: 0.6 })]
    o.push(form(kreisPfad(1262, 196, 96), "#F6E4B0", 0.6), form(kreisPfad(1262, 196, 70), "#FBF0CC"))
    o.push(L.wolke(MF, 420, 112, 210, 34, { saat: 5, farbe: "#EEE9CF" }), L.wolke(MF, 1080, 84, 260, 38, { saat: 8, farbe: "#F1EACC" }), L.wolke(MF, 1440, 150, 220, 34, { saat: 12, farbe: "#F3E8C2" }), L.wolke(MF, 350, 212, 300, 26, { saat: 21, farbe: "#F4E7BE" }))
    o.push(L.schallringe(MF, 1412, 150, { radien: [46, 78, 118, 166], flach: 0.62, farbe: "#FBF1CE", dicke: 6, saat: 4 }))
    o.push(L.voegel(r, 7, 432, 162, 130, 60, 13), L.voegel(r, 4, 1150, 178, 90, 40, 10))
    return o.join("")
}
function ferne(r) {
    const o = [], K = L.kamera({ cx: 1308, horizont: HORIZONT, f: 690, auge: 2.3, sicht: 70 })
    o.push(L.berge(MF, [[960, 352], [1060, 318], [1140, 340], [1230, 306], [1330, 336], [1420, 316], [1580, 344]], 392, { saat: 6, farbe: "#A9AF9E", fern: 0.55, w: 1.4 }))
    const KS = L.kamera({ cx: 1300, horizont: HORIZONT + 2, f: 900, auge: 3, sicht: 210 })
    for (const [x, z, b, h, art, s] of [[-62, 190, 17, 30, "platte", 3], [-40, 210, 12, 42, "buero", 5], [-20, 200, 16, 26, "altbau", 7], [2, 220, 13, 36, "platte", 9], [18, 190, 15, 22, "altbau", 11], [46, 200, 18, 34, "buero", 13], [58, 170, 13, 24, "platte", 15]]) o.push(L.bau(KS, MF, { x, z, b, t: 10, h, dreh: r.um(20), art, saat: s, schaden: 0.6, farbe: "#B4AC98" }))
    o.push(L.pylon(MF, 1412, HORIZONT + 4, 250, { fern: 0.34, w: 1.7, saat: 3, seile: false }))
    // Plain up to the forecourt with road to the horizon
    const eb = [[960, HORIZONT], [1560, HORIZONT], [1560, 552], [960, 552]]
    o.push(voll(eb, "#D8C894"), textur(eb), textur(eb, "schmutz", 0.35))
    for (const [y, f] of [[398, "#C8BE8C"], [424, "#CDB880"], [462, "#C6AC74"]]) { const n = rauschen(y), p = [[960, 552]]; for (let x = 960; x <= 1560; x += 14) p.push([x, y + n(x / 60) * 7]); p.push([1560, 552]); o.push(voll(p, f, 0.75)) }
    // Bushes and rubble at the edge of town: houses and mast feet end in them and not on a straight edge
    { const n = zufall(41), p = [[956, HORIZONT + 5]]; for (let x = 956; x < 1566; x += n.von(7, 15)) p.push([x, HORIZONT + 1 - n.von(1, 8)]); p.push([1566, HORIZONT + 5]); const g = glatt(p.map((q, i) => [...q, i === 0 || i === p.length - 1 ? 1 : 0]), true, 3); o.push(voll(g, "#9C9A70"), linie(eckig(g.slice(1, -1), false), 1, "#6B6250", 0.75)) }
    const st = [[1322, HORIZONT + 1], [1330, HORIZONT + 1], [1372, 414], [1352, 446], [1470, 514], [1262, 514], [1290, 446], [1338, 412]]
    o.push(voll(glatt(st.map((p, i) => [...p, i === 4 || i === 5 ? 1 : 0]), true, 5), "#B3AB9A"), linie(eckig(glatt(st.map((p, i) => [...p, i === 4 || i === 5 ? 1 : 0]), true, 5)), 1.3, "#6B6250", 0.8), form(zug([1330, 404], [1355, 418], 0.8) + zug([1340, 428], [1324, 444], 1.4) + zug([1336, 458], [1358, 484], 2.2), F.papier))
    for (const [x, z, s] of [[-7, 26, 3], [6.4, 34, 8]]) o.push(L.auto(K, MF, { x, z, dreh: s * 13, art: s > 4 ? "kombi" : "limousine", farbe: s > 4 ? "#8A9A92" : "#B0683F", saat: s, rost: 0.7 }))
    for (const [x, z] of [[9.4, 40], [12, 62]]) { const m = L.mast(K, MF, { x, z, h: 7, neigung: 4, arme: 1 }); o.push(m.bild) }
    for (const [x, y, h, s] of [[1118, 478, 78, 3], [1500, 470, 90, 5], [1206, 444, 40, 8], [1444, 440, 38, 9]]) o.push(L.baum(MF, x, y, h, { saat: s, fern: 0.12, laub: s === 5 ? "#B9854A" : null, tiefe: 4 }))
    for (let i = 0; i < 26; i++) { const y = r.von(404, 508), x = r.von(1092, 1536); if (x > 1270 && x < 1470 && y > 440) continue; o.push(L.gras(MF, x, y, (y - HORIZONT) * 0.15, { saat: i, farben: ["#B7A966", "#9C9650", "#8A8446"], n: 8 })) }
    return o.join("")
}

// Lattice mast with platform, dish, horns and lamp. Foot (x, y), height h
function funkmast(x, y, h) {
    const o = [], B = blatt2(M, x, y, 1, { w: 2 }), n = 9, br = t => mix(23, 6, t), g = "#8A6A58"
    for (const [a, b, z] of [[-128, 12, 0.66], [136, 16, 0.66], [-84, -4, 0.36], [92, 14, 0.36]]) o.push(linie(linienzug([B.P(0, h * z), B.P(a, -b * 0 + (a < 0 ? 16 : -2))]), 1.2), B.eck([[a - 6, (a < 0 ? 16 : -2) - 4], [a + 6, (a < 0 ? 16 : -2) - 4], [a + 4, (a < 0 ? 16 : -2) + 5], [a - 4, (a < 0 ? 16 : -2) + 5]], F.beton, { w: 1.3 }))
    for (const [f, dx] of [[dunkler(g, 0.35), 4], [g, 0]]) {
        for (let i = 0; i < n; i++) { const a = i / n * 0.86, b = (i + 1) / n * 0.86, p = [[-br(a) + dx, h * a], [br(b) + dx, h * b]], q = [[br(a) + dx, h * a], [-br(b) + dx, h * b]]; o.push(B.striche([p, q], 2.6), B.striche([p, q], 1.1, f), B.striche([[[-br(b) + dx, h * b], [br(b) + dx, h * b]]], 3), B.striche([[[-br(b) + dx, h * b], [br(b) + dx, h * b]]], 1.3, f)) }
        for (const k of [-1, 1]) o.push(B.strich([[k * br(0) + dx, 0], [k * br(0.86) + dx, h * 0.86]], 4.6), B.strich([[k * br(0) + dx, 0], [k * br(0.86) + dx, h * 0.86]], 2.2, heller(f, 0.15)))
    }
    for (const k of [-1, 1]) o.push(B.eck([[k * 23 - 9, -4], [k * 23 + 9, -4], [k * 23 + 7, 7], [k * 23 - 7, 7]], F.betonhell, { w: 1.6 }))
    // Ladder
    o.push(B.striche([[[-3, 4], [-2, h * 0.6]], [[3, 4], [3, h * 0.6]], ...reihe(22, i => [[-3, 8 + i * h * 0.026], [3, 8 + i * h * 0.026]])], 1.1))
    // Platform
    o.push(re(B, -26, h * 0.6, 52, 5, "#9A7147"), B.striche([[[-25, h * 0.6 + 5], [-25, h * 0.6 + 20]], [[25, h * 0.6 + 5], [25, h * 0.6 + 20]], [[-8, h * 0.6 + 5], [-8, h * 0.6 + 20]], [[9, h * 0.6 + 5], [9, h * 0.6 + 20]], [[-25, h * 0.6 + 19], [25, h * 0.6 + 19]], [[-25, h * 0.6 + 12], [25, h * 0.6 + 12]]], 1.6))
    // Dish, horns, whip antennas
    o.push(B.teil([[10, h * 0.76], [18, h * 0.86], [32, h * 0.87], [40, h * 0.79], [36, h * 0.71], [22, h * 0.7]], "#D8D2BC", { glanz: 0.5 }), B.teil([[14, h * 0.76], [20, h * 0.835], [31, h * 0.845], [36.4, h * 0.785], [33, h * 0.73], [23, h * 0.72]], "#B9BDAE", { w: 1.2 }), B.striche([[[18, h * 0.74], [44, h * 0.86], [28, h * 0.84]], [[33, h * 0.73], [44, h * 0.86]]], 1.4), B.punkt(44, h * 0.86, 2.8))
    for (const [a, k] of [[0.7, -1], [0.5, -1], [0.46, 1]]) o.push(B.teil([[k * 7, h * a - 3, 1], [k * 7, h * a + 3, 1], [k * 22, h * a + 6], [k * 33, h * a + 12, 1], [k * 35, h * a, 1], [k * 33, h * a - 12, 1], [k * 22, h * a - 6]], "#7F8E94", { w: 1.7, rost: 0.3 }))
    o.push(B.strich([[0, h * 0.86], [0, h]], 3.4), B.strich([[-10, h * 0.86], [-13, h * 0.985]], 1.6), B.strich([[8, h * 0.86], [10, h * 0.96]], 1.6), B.striche([[[-9, h * 0.94], [9, h * 0.94]], [[-6, h * 0.965], [6, h * 0.965]]], 1.5), B.kreis(0, h, 4.4, F.rot, { w: 1.6, glanz: 0.7 }))
    // Flag made from a rain jacket
    o.push(B.teil([[-12, h * 0.955, 1], [-30, h * 0.962], [-44, h * 0.945], [-60, h * 0.955, 1], [-54, h * 0.925], [-62, h * 0.9, 1], [-44, h * 0.885], [-28, h * 0.9], [-13, h * 0.89, 1]], F.ocker, { w: 1.6 }), B.falten([[[-24, h * 0.955], [-26, h * 0.905], 0.1], [[-42, h * 0.942], [-41, h * 0.89], -0.1]], 1.2))
    // Cables to the ground and into the mountain
    o.push(linie(`M${x + 3} ${y - h * 0.6}Q${x + 40} ${y - h * 0.3} ${x + 58} ${y + 2}V${y + 80}`, 2.4))
    return o.join("")
}

function kuppe(r) {
    const o = [], p = [...glatt(RUECKEN, false, 8), [1080, 330], [-20, 330]]
    o.push(voll(p, "#A8A562"), textur(p), textur(p, "schmutz", 0.35), strichlage(p, { winkel: 8, abstand: 7, w: 1, o: 0.3, saat: 3, luecke: 0.4 }), linie(eckig(glatt(RUECKEN, false, 8), false), 2.2))
    for (const [x, y, b, h, s] of [[34, 226, 60, 34, 3], [96, 252, 34, 18, 5]]) o.push(L.fels(M, x, y, b, h, { saat: s, farbe: "#A39E90", moos: 0.4 }))
    for (const [x, y, h, s] of [[14, 214, 128, 4], [62, 226, 92, 7], [-6, 246, 104, 9]]) o.push(L.tanne(M, x, y, h, { saat: s, farbe: "#5B7048" }))
    // Stump and bare tree
    o.push(L.baum(M, 356, 266, 118, { saat: 6, tiefe: 5 }))
    for (let i = 0; i < 46; i++) { const x = r.von(0, 556), y = r.von(248, 276); o.push(L.gras(M, x, Math.max(y, 232 + (x < 120 ? (120 - x) * 0 : 0)), r.von(9, 17), { saat: i + 60, farben: ["#C2B86C", "#9C9A4C", "#76803E"], n: 8 })) }
    return o.join("")
}
// Hatch with periscope above the shaft
function luke() {
    const B = blatt2(M, 522, 286, 1, { w: 2 })
    return B.eck([[-34, 0], [34, 0], [30, 14], [-30, 14]], F.betonhell) + B.teil([[-24, 14, 1], [-22, 26], [-10, 34], [10, 34], [22, 26], [24, 14, 1]], "#6F8E8A", { rost: 0.3, glanz: 0.6 }) + B.striche([[[-23, 20], [23, 20]]], 1.3) + handradKlein(B, 0, 27) + B.glied([[17, 26], [17, 58]], [6, 5], F.stahl, { w: 1.7 }) + B.eck([[11, 56], [30, 56], [30, 66], [11, 66]], F.stahldunkel) + B.eck([[27, 57.4], [30, 57.4], [30, 64.6], [27, 64.6]], "#BFE4DC", { w: 1.2, tiefe: 0 })
}
const handradKlein = (B, x, y) => linie(kreisPfad(...B.P(x, y), 8, 3.6), 3.4) + linie(kreisPfad(...B.P(x, y), 8, 3.6), 1.4, F.rot)

// ---- Earth in cross section

function erde(r) {
    const oben = [...glatt(KANTE, false, 8), [1088, 276], [1088, UNTEN], [W + 20, UNTEN]], p = [...oben, [W + 20, H + 20], [-20, H + 20]], o = []
    const n1 = rauschen(5), schicht = (y, farbe, amp = 12) => { const q = [[-20, H + 20]]; for (let x = -20; x <= W + 20; x += 16) q.push([x, y(x) + n1(x / 90, y(0) / 100) * amp + n1(x / 25, 3) * amp * 0.3]); q.push([W + 20, H + 20]); return voll(q, farbe) + linie(eckig(q.slice(1, -1), false), 1.5, F.tinte, 0.55) }
    const steine = (k, y0, y1, farben, s0, s1) => { const c = []; for (let i = 0; i < k; i++) { const x = r.von(-10, W + 10), y = r.von(y0, y1), s = r.von(s0, s1), q = klecks(r, x, y, s * 1.25, s * 0.8, 0.18, 7, 1); c.push(voll(q, r.aus(farben)), umriss(q, 1.5)) } return c.join("") }
    o.push(voll(p, "#9C774F"))
    const innen = [schicht(x => (x < 1088 ? 306 : UNTEN + 30) + 4, "#AF8759", 8), steine(60, 300, 600, ["#B7A78B", "#8E7F6C", "#C7B28C"], 3, 8), schicht(x => 640 + x * 0.02, "#BE9A64", 16), steine(46, 650, 850, ["#CDB98E", "#A58D68", "#B7A78B"], 3, 9), schicht(x => 846 - x * 0.01, "#A09A8C", 14)]
    // Rock: fissures and facets
    let ink = ""; const hel = [], dun = []
    for (let i = 0; i < 90; i++) { const x = r.von(-10, W), y = r.von(870, H + 10), s = r.von(14, 40), q = klecks(r, x, y, s, s * 0.55, 0.25, 5, 1); (r() < 0.5 ? hel : dun).push(q); ink += linienzug(q.slice(0, 3)) }
    innen.push(voll(hel, "#B7B1A1", 0.75), voll(dun, "#878073", 0.6), linie(ink, 1.3, F.tinte, 0.6))
    // Roots
    const wurzel = (x, y, l, s) => { const q = zufall(s), z = (a, b, g, k, w) => { let d = ""; const pts = [[a, b]]; for (let i = 0; i < 5; i++) { g += q.um(0.35); a += Math.cos(g) * k / 5; b += Math.sin(g) * k / 5; pts.push([a, b]); if (w > 1.6 && i > 0 && q() < 0.6) d += z(a, b, g + (q() < 0.5 ? 0.7 : -0.7), k * 0.5, w * 0.6) } return linie(eckig(glatt(pts, false, 4), false), w + 1.4) + linie(eckig(glatt(pts, false, 4), false), w, "#7A5A3C") + d }; return z(x, y, Math.PI / 2, l, 4) }
    innen.push(wurzel(26, 262, 120, 3), wurzel(52, 280, 60, 5), wurzel(12, 256, 200, 8))
    o.push(beschnitten(p, innen), beschnitten(p, textur(p) + textur(p, "schmutz", 0.4)))
    // Humus and turf
    const hu = [...oben, ...oben.slice().reverse().map(q => [q[0], q[1] + 13 + n1(q[0] / 20) * 3])]
    o.push(beschnitten(p, voll(oben.concat([[W + 20, UNTEN + 14]], glatt(KANTE, false, 8).reverse().map(q => [q[0], q[1] + 14 + n1(q[0] / 20) * 3])).filter(q => q[0] < 1010 || q[1] >= UNTEN), "#6E5638")))
    void hu
    o.push(linie(eckig(oben, false), 3))
    return o.join("")
}
// Finds in the ground
function funde() {
    const o = [], B = blatt2(M, 26, 700, 1, { w: 1.6 })
    // Bones of a large animal at the left edge
    o.push(B.teil([[-14, 0], [-16, 12], [-6, 20], [8, 18], [13, 8], [10, -4], [4, -6], [3, -12, 1], [-9, -12, 1], [-9, -5]], F.knochen), B.punkt(-6, 6, 3.4), B.punkt(5, 5.6, 3.2), B.striche([[[-6, -7], [-6, -11]], [[-2, -7], [-2, -12]], [[1.6, -7], [1.6, -11]]], 1))
    for (let i = 0; i < 5; i++) o.push(B.glied([[-12 + i * 5, -30 - i * 4], [2 + i * 3, -26 - i * 9], [12, -36 - i * 9]], [3, 3.4, 2], F.knochen, { w: 1.4 }))
    const C = blatt2(M, 24, 430, 1, { w: 1.6 }); o.push(C.teil([[-10, 0], [-10, 14], [-4, 20], [-4, 28, 1], [3, 28, 1], [3, 20], [9, 14], [9, 0]], "#8FB0A0", { glanz: 0.7 }), re(C, -5, 27, 9, 5, "#A2482C", { w: 1.2 }))
    const D = blatt2(M, 1518, 760, 1, { w: 1.6 }); for (let i = 0; i < 4; i++) o.push(D.kreis(0, 0, 17 - i * 4.4, i % 2 ? "#D8C79A" : "#C2A87A", { w: 1.4, tiefe: 2 }))
    o.push(D.striche(reihe(9, i => { const g = i * 0.7; return [[Math.cos(g) * 12.6, Math.sin(g) * 12.6], [Math.cos(g) * 17, Math.sin(g) * 17]] }), 1))
    const E = blatt2(M, 26, 1010, 1, { w: 1.6 }); for (const [x, y, s] of [[-8, 0, 20], [2, -4, 28], [11, 2, 17]]) o.push(E.eck([[x - 5, y], [x + 5, y], [x + 4, y + s * 0.7], [x, y + s], [x - 5, y + s * 0.66]], "#8FD0C4", { glanz: 0.8 }))
    return o.join("")
}

// ---- Concrete shell and shaft

function huelle(Z) {
    const o = []
    const wanne = (x, y, w, h, farbe = "#BDB6A5") => { const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; o.push(voll(p, farbe), textur(p), textur(p, "schmutz", 0.35), strichlage(p, { winkel: 45, abstand: 7, w: 1.1, o: 0.38, saat: Math.round(x + y) }), umriss(p, 2.6)) }
    for (const id of ["forschung", "werkstatt", "kranken", "schmiede", "lager", "wasser", "generator"]) { const [x, y, w, h] = Z[id].box; wanne(x - 12, y - 12, w + 24, h + 12) }
    // Foundation of greenhouse and forecourt
    { const [x, , w] = Z.handel.box; wanne(x, UNTEN, w + 40, 16, "#C2BBAA") }
    // Reinforcement in the floor slabs
    let eisen = "", ri = ""
    for (const id of ["forschung", "werkstatt", "kranken", "schmiede", "lager", "wasser", "generator"]) { const [x, y, w, h] = Z[id].box; for (let a = x + 12; a < x + w - 6; a += 26) eisen += kreisPfad(a, y + h - 10, 2.2); ri += linienzug([[x, y + h - 17], [x + w, y + h - 17]]) }
    o.push(linie(ri, 1.1, F.tinte, 0.35), form(eisen, "#A0522E"), linie(eisen, 1))
    return o.join("")
}
function schacht() {
    const x0 = 494, x1 = 550, y0 = 300, y1 = 1126, p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o = [voll([[x0 - 10, y0], [x1 + 10, y0], [x1 + 10, y1 + 10], [x0 - 10, y1 + 10]], "#BDB6A5"), voll(p, "#9DA39C"), textur(p), textur(p, "schmutz", 0.45), voll([[x0, y0], [x0 + 13, y0], [x0 + 13, y1], [x0, y1]], "#7F877F"), strichlage([[x0, y0], [x0 + 13, y0], [x0 + 13, y1], [x0, y1]], { winkel: 60, abstand: 5, w: 1, o: 0.5 })]
    let ink = ""; for (let y = y0 + 30; y < y1; y += 44) ink += linienzug([[x0 + 13, y], [x1, y]]); o.push(linie(ink, 1, F.tinte, 0.35), umriss(p, 2.4))
    // Ladder
    let sp = ""; for (let y = y0 + 6; y < y1 - 4; y += 12) sp += linienzug([[x0 + 21, y], [x0 + 41, y]])
    o.push(linie(linienzug([[x0 - 10, y0], [x0 - 10, y1 + 10], [x1 + 10, y1 + 10], [x1 + 10, y0]]), 2.4))
    o.push(linie(sp, 3.4), linie(sp, 1.5, F.ocker), linie(linienzug([[x0 + 20, y0 - 8], [x0 + 20, y1]]) + linienzug([[x0 + 42, y0 - 8], [x0 + 42, y1]]), 4.8), linie(linienzug([[x0 + 20, y0 - 8], [x0 + 20, y1]]) + linienzug([[x0 + 42, y0 - 8], [x0 + 42, y1]]), 2.4, F.ockerhell))
    // Landings with grating and lamp per storey
    for (const y of [550, 822]) { const q = [[x0, y], [x0 + 17, y], [x0 + 17, y + 7], [x0, y + 7]], s = [[x0 + 46, y], [x1, y], [x1, y + 7], [x0 + 46, y + 7]]; for (const a of [q, s]) o.push(voll(a, F.stahl), umriss(a, 1.6)) }
    for (const y of [396, 668, 940]) o.push(form(kreisPfad(x1 - 9, y, 15), "#FFE9A6", 0.5), teil(M, [[x1 - 13, y - 5], [x1 - 1, y - 5], [x1 - 1, y + 7], [x1 - 13, y + 7]], "#FFF0B4", { w: 1.6, tiefe: 0 }), linie(linienzug([[x1 - 13, y + 1], [x1 - 1, y + 1]]), 1.2))
    // Cables and a bag on a hook
    o.push(linie(`M${x0 + 8} ${y0}V${y1 - 40}`, 3), linie(`M${x0 + 8} ${y0}V${y1 - 40}`, 1.3, "#A2482C"))
    const B = blatt2(M, 541, 560, 1, { w: 1.5 }); void B
    return o.join("")
}
function torkammer() {
    const x0 = 998, x1 = 1072, y0 = 330, y1 = UNTEN, o = [], a = [[986, 276], [1088, 276], [1088, UNTEN + 16], [986, UNTEN + 16]]
    o.push(voll(a, "#C4BDAC"), textur(a), textur(a, "schmutz", 0.45), strichlage(a, { winkel: 45, abstand: 7, w: 1.1, o: 0.35, saat: 9 }), umriss(a, 2.6))
    const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    o.push(voll(p, "#A6AFA6"), textur(p), textur(p, "schmutz", 0.35), voll([[x0, y1 - 74], [x1, y1 - 74], [x1, y1], [x0, y1]], "#5F7F78"), linie(linienzug([[x0, y1 - 74], [x1, y1 - 74]]), 1.4), voll([[x0, y1 - 14], [x1, y1 - 14], [x1, y1], [x0, y1]], "#B8AE98"), linie(linienzug([[x0, y1 - 14], [x1, y1 - 14]]), 1.4))
    o.push(voll([[1034, 372], [1062, 536], [1006, 536]], "#FFE9A6", 0.5))
    const B = blatt2(M, 1035, UNTEN, 1, { w: 1.7 })
    o.push(B.strich([[0, 220], [0, 184]], 1.6), B.kreis(0, 174, 5, "#FFF0B0", { w: 1.3, tiefe: 0 }), B.teil([[-15, 175, 1], [-9, 183], [9, 183], [15, 175, 1]], "#A2482C"))
    // Hooks with coat, mask and helmet; boots underneath
    o.push(re(B, -32, 142, 50, 5, "#8E6A46", { w: 1.4 }), B.teil([[-31, 142, 1], [-20, 144], [-14, 138], [-11, 84, 1], [-22, 80], [-35, 85, 1], [-33, 116]], "#7A6248"), B.falten([[[-24, 138], [-26, 88], 0.05], [[-18, 134], [-17, 90], -0.05]], 1.2))
    o.push(B.teil([[-5, 142, 1], [-7, 130], [-2, 119], [6, 119], [11, 130], [9, 142, 1]], "#6B7A5A"), B.kreis(-1.6, 131, 3.6, "#D6E4DA", { w: 1.2, tiefe: 0 }), B.kreis(5.8, 131, 3.6, "#D6E4DA", { w: 1.2, tiefe: 0 }), B.kreis(2, 121, 3.4, F.stahldunkel, { w: 1.2 }))
    for (const [x, f] of [[-26, "#5E4634"], [-13, "#5E4634"], [2, "#3F5550"], [12, "#3F5550"]]) o.push(B.teil([[x - 4, 20, 1], [x + 4, 20, 1], [x + 4, 9], [x + 10, 6], [x + 10, 1, 1], [x - 4, 1, 1]], f, { w: 1.4 }))
    // Gate leaf, raised, with chain and counterweight; outer portal
    o.push(linie(linienzug([[1080, 290], [1080, 352]]), 3), linie(linienzug([[1064, 300], [1064, 470]]), 2), re(B, 23, 78, 12, 26, F.stahldunkel), B.kreis(37, 250, 9, F.stahl))
    const T = [[1074, 344], [1092, 344], [1092, 398], [1074, 398]]
    o.push(voll([[1072, 398], [1090, 398], [1090, UNTEN], [1072, UNTEN]], "#B8C2B2"), voll([[1072, UNTEN - 14], [1090, UNTEN - 14], [1090, UNTEN], [1072, UNTEN]], "#B8AE98"), voll(T, "#5E7C86"), textur(T, "rost2"), umriss(T, 2.4), form(reihe(4, i => kreisPfad(1083, 352 + i * 13, 2)).join(""), F.tinte), voll([[1074, 390], [1092, 390], [1092, 398], [1074, 398]], F.ocker), linie(eckig([[1074, 390], [1092, 390], [1092, 398], [1074, 398]]), 1.4))
    o.push(umriss(p, 2.2), linie(linienzug([[1088, 276], [1088, 344]]), 2.6))
    // Passage to the workshop
    return o.join("")
}
// Buried tram tunnel at the bottom right
function tunnel(r) {
    const x0 = 1052, y0 = 884, y1 = 1118, o = [], p = [[x0 + 24, y1, 1], [x0 + 24, y0 + 62], [x0 + 74, y0 + 14], [x0 + 170, y0, 1], [W + 20, y0, 1], [W + 20, y1, 1]], g = glatt(p, true, 6), a = glatt([[x0, y1 + 14, 1], [x0, y0 + 50], [x0 + 60, y0 - 4], [x0 + 166, y0 - 20, 1], [W + 20, y0 - 20, 1], [W + 20, y1 + 14, 1]], true, 6)
    o.push(voll(a, "#A8705A"), textur(a), umriss(a, 2.6)); let fu = ""; for (let i = 0; i < 40; i++) fu += linienzug([[x0 + 150 + i * 20, y0 - 20], [x0 + 150 + i * 20, y0]]); for (let i = 0; i < 14; i++) { const t = i / 13; fu += linienzug([a[Math.round(t * (a.length * 0.32))], g[Math.round(t * (g.length * 0.32))]].map(q => q || [x0, y1])) } o.push(beschnitten(a, linie(fu, 1.3, F.tinte, 0.7)))
    o.push(voll(g, "#8D948C"), textur(g), textur(g, "schmutz", 0.6)); const W3 = [(u, v) => [x0 + 24 + u * 60, y1 - 26 - v * 60], 9, 3.6]
    const inn = [B0.ziegel(W3, r, "#8D948C", 0.3, { l: 0.5, h: 0.2, dichte: 0.45, o: 0.35 }), strichlage(g, { winkel: 62, abstand: 6, w: 1.1, o: 0.4, saat: 5 })]
    // Rails and ballast
    inn.push(voll([[x0, y1 - 26], [W + 20, y1 - 26], [W + 20, y1 + 4], [x0, y1 + 4]], "#A79C86"), linie(linienzug([[x0, y1 - 26], [W + 20, y1 - 26]]), 1.8)); for (let i = 0; i < 90; i++) { const q = klecks(r, r.von(x0, W), r.von(y1 - 20, y1), r.von(3, 6), r.von(2, 4), 0.2, 6, 1); inn.push(voll(q, r.aus(["#B9AE96", "#8E8472", "#A09682"])), linie(eckig(q), 1)) }
    // Tram car
    const B = blatt2(M, x0 + 108, y1 - 16, 1, { w: 2.2 }), gelb = "#D2A24A"
    inn.push(B.teil([[0, 18, 1], [-8, 40], [-10, 92], [0, 150], [22, 162], [420, 166, 1], [420, 18, 1]], gelb, { rost: 0.5, tiefe: 9 }), B.eck([[-9, 62], [420, 62], [420, 74], [-9.6, 74]], "#8E3F2A", { w: 1.5 }), B.teil([[2, 152], [22, 164, 1], [420, 170, 1], [420, 160, 1], [24, 154]], "#7F8E8A", { rost: 0.3 }))
    for (let i = 0; i < 6; i++) { const x = 26 + i * 62, bruch = i === 1 || i === 4; if (i === 3) { inn.push(B.eck([[x - 4, 22], [x + 46, 22], [x + 46, 142], [x - 4, 142]], "#C2913E"), B.eck([[x, 80], [x + 19, 80], [x + 19, 136], [x, 136]], "#6A8688", { w: 1.6 }), B.eck([[x + 23, 80], [x + 42, 80], [x + 42, 136], [x + 23, 136]], "#6A8688", { w: 1.6 }), B.strich([[x + 21, 22], [x + 21, 142]], 2)); continue }
        inn.push(B.eck([[x, 82], [x + 50, 82], [x + 50, 138], [x, 138]], bruch ? "#4C5F62" : "#7C9896", { w: 1.8, tiefe: 3 })); if (bruch) inn.push(B.eck([[x, 82], [x + 22, 82], [x + 12, 100], [x + 6, 98], [x, 114]], "#B9CEC6", { w: 1.1, tiefe: 0 }), B.eck([[x + 50, 138], [x + 28, 138], [x + 38, 122], [x + 44, 124], [x + 50, 108]], "#B9CEC6", { w: 1.1, tiefe: 0 })); else inn.push(B.eck([[x + 8, 86], [x + 16, 86], [x + 38, 134], [x + 28, 134]], "#C9DCD2", { kontur: false, tiefe: 0, strich: 0, korn: false }))
        if (i === 0 || i === 2 || i === 5) inn.push(B.teil([[x + 12, 82, 1], [x + 12, 96], [x + 19, 101], [x + 16, 108], [x + 21, 116], [x + 29, 115], [x + 32, 107], [x + 29, 101], [x + 37, 95], [x + 38, 82, 1]], "#3F5054", { w: 1.2, tiefe: 0 })) }
    inn.push(B.kreis(-3, 46, 8, "#F3E6BE", { w: 1.8 }), ...[60, 118, 300, 358].map(x => B.kreis(x, 13, 15, F.stahldunkel) + B.kreis(x, 13, 7, F.stahl, { w: 1.3 })), B.eck([[34, 22], [146, 22], [140, 36], [40, 36]], "#5E5A50", { w: 1.7 }), B.eck([[274, 22], [386, 22], [380, 36], [280, 36]], "#5E5A50", { w: 1.7 }))
    // Rubble at the end of the tunnel, roots growing in, mushrooms
    inn.push(L.schutt(M, x0 + 74, y1 - 8, 150, 92, { saat: 7, farbe: "#A79C86", ziegel: 0.5 }))
    for (const [x, l] of [[1200, 54], [1296, 34], [1420, 70], [1492, 40]]) inn.push(linie(`M${x} ${y0}q${-8} ${l * 0.4} ${2} ${l * 0.6}t${5} ${l * 0.4}`, 4.2), linie(`M${x} ${y0}q${-8} ${l * 0.4} ${2} ${l * 0.6}t${5} ${l * 0.4}`, 2, "#8A6A44"), linie(`M${x} ${y0 + l * 0.5}q10 8 12 ${l * 0.4}`, 2.4))
    for (const [x, y, s] of [[1118, 1052, 11], [1132, 1060, 8], [1098, 1066, 7]]) { const C = blatt2(M, x, y, s / 10, { w: 1.5 }); inn.push(C.glied([[0, 0], [0, 10]], [5, 4], "#E3E6D2", { w: 1.3 }), C.teil([[-10, 9, 1], [-7, 16], [0, 19], [7, 16], [10, 9, 1], [0, 7]], "#7FD3C6", { glanz: 0.7 })) }
    o.push(beschnitten(g, inn), umriss(g, 2.4))
    return o.join("")
}

export function umgebung(raum, Z) {
    const r = zufall(77), o = [himmel(r), ferne(zufall(31)), kuppe(zufall(8)), funkmast(196, 268, 246)]
    o.push(raum("gewaechs"), raum("handel"), erde(zufall(19)), funde(), huelle(Z), tunnel(zufall(23)))
    for (const id of ["forschung", "werkstatt", "kranken", "schmiede", "lager", "wasser", "generator"]) { o.push(beschnitten([[Z[id].box[0], Z[id].box[1]], [Z[id].box[0] + Z[id].box[2], Z[id].box[1]], [Z[id].box[0] + Z[id].box[2], Z[id].vorn], [Z[id].box[0], Z[id].vorn]], raum(id)), umriss(Z[id].rahmen, 3)) }
    o.push(schacht(), torkammer(), luke())
    // Turf on the cut edge
    const g = zufall(5); for (let x = -6; x < 1000; x += g.von(9, 20)) { if (x > 484 && x < 562) continue; const k = glatt(KANTE, false, 8); let y = 283; for (let i = 0; i + 1 < k.length; i++) if (k[i][0] <= x && k[i + 1][0] > x) y = mix(k[i][1], k[i + 1][1], (x - k[i][0]) / (k[i + 1][0] - k[i][0])); if (x > 560 && g() < 0.55) continue; o.push(L.gras(M, x, y + 2, g.von(7, 14), { saat: Math.round(x), farben: ["#B9B562", "#8E9244", "#66753A"], n: 7 })) }
    void klemme; void heller; void misch; void dunkler; void zacken; void rauschen; void laterne; void haengelampe
    return o.join("")
}
