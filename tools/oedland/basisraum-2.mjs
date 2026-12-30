// Rooms of Post 9, second part: medical station, research station, storage room.
// n = 0 (empty) to 5. Every level shows what its sentence in rules/data/basis.mjs says. Level 0 must not change, it is part of grund.png.
import * as B0 from "./basisbau.mjs"
const { F, L, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad, voll, umriss, strichlage, klecks, linienzug, reihe, klemme, mix, beschnitten, schale, kegel, fleck, haengelampe, roehre, re, flasche, glas, dose, buecher, buchstapel, eimer, kanister, sack, zettel, uhr, manometer, handrad, katze, kiste3, fass3, regal, ware, leitung, strippe, geraet, armaturen, dampf, becher, bogen, topfpflanze, mensch } = B0
export const STUFEN = 5
export const RAHMEN_DICHT = true          // the inside of the room stays free of pixels from grund.png, see nahtlos in basis.mjs

// ---- Odds and ends for all three rooms

// Fallen plaster, bricks underneath. Only at the first levels
function putzloch(R, x, y, b, h, saat, farbe = "#A97258") {
    const s = R.mass(0), m = R.P(x, y), r = zufall(saat), p = klecks(r, m[0], m[1], b * s / 2, h * s / 2, 0.2, 13), aussen = p.map(q => [m[0] + (q[0] - m[0]) * 1.1, m[1] + (q[1] - m[1]) * 1.14])
    return voll(aussen, "#DDD6C2", 0.9) + linie(eckig(aussen), 0.9, F.tinte, 0.5) + voll(p, farbe) + beschnitten(p, B0.ziegel(R.wand.hinten, r, farbe, 0.4, { a0: Math.max(0, x + R.B - b * 0.7), a1: x + R.B + b * 0.7, b0: Math.max(0, y - h * 0.7), b1: y + h * 0.7, dichte: 1, o: 0.8 })) + umriss(p, 1.5)
}
// Repaired plaster: light patch with trowel strokes
function putzflick(R, x, y, b, h, saat, farbe) {
    const s = R.mass(0), m = R.P(x, y), p = klecks(zufall(saat), m[0], m[1], b * s / 2, h * s / 2, 0.16, 12)
    return voll(p, farbe, 0.9) + linie(eckig(p), 0.9, F.tinte, 0.35) + strichlage(p, { winkel: -24, abstand: 9, w: 0.8, o: 0.22, saat, luecke: 0.3 })
}
const schraube = (B, x, y, r = 1.6) => B.kreis(x, y, r, F.stahlhell, { w: 0.9, tiefe: 0 }) + B.striche([[[x - r * 0.6, y - r * 0.5], [x + r * 0.6, y + r * 0.5]]], 0.7)
const steckdose = (R, x, y) => { const B = R.C(x, y, 0.02); return re(B, -5.5, -5.5, 11, 11, F.knochen, { w: 1.3, tiefe: 1 }) + B.punkt(-2, 0, 1) + B.punkt(2, 0, 1) }
// Ventilation grille on the back wall
const gitter = (R, x, y, b, h, farbe = "#A9B4AE") => { const B = R.C(x, y, 0.02), w = b * 100, v = h * 100, k = Math.max(3, Math.round(v / 5)); return re(B, 0, 0, w, v, farbe, { w: 1.6 }) + B.striche(reihe(k, i => [[4, 4 + i * (v - 8) / (k - 1)], [w - 4, 4 + i * (v - 8) / (k - 1)]]), 1.5) + B.striche(reihe(k, i => [[4, 5.6 + i * (v - 8) / (k - 1)], [w - 4, 5.6 + i * (v - 8) / (k - 1)]]), 0.8, F.knochen) }
// Power cable with clamps running vertically on the back wall
const wandkabel = (R, pts, w = 1.6) => R.linie(pts.map(([a, b]) => [a, b, 0.02]), w) + form(pts.slice(1).map((p, i) => { const m = R.P(mix(pts[i][0], p[0], 0.5), mix(pts[i][1], p[1], 0.5), 0.02); return `M${B0.n1(m[0] - 2.4)} ${B0.n1(m[1] - 1.2)}h4.8v2.4h-4.8Z` }).join(""), "#6E695E")
// Light falling from a ceiling lamp: width b0 at the top, b1 at the bottom (metres)
const lichtfall = (R, x, q, y0, b0, b1, y1 = 0, farbe = "#FFF9D8", o = 0.4) => beschnitten(R.rahmen, voll([R.P(x - b0 / 2, y0, q), R.P(x + b0 / 2, y0, q), R.P(x + b1 / 2, y1, q), R.P(x - b1 / 2, y1, q)], farbe, o))
// Flat pool of light on the floor
const pfuetze = (R, x, q, b, t, farbe = "#FFF6D4", o = 0.5) => { const p = R.P(x, 0, q), s = R.mass(q); return beschnitten(R.rahmen, form(kreisPfad(p[0], p[1], b * s, t * s * 0.24), farbe, o)) }
// Sound waves: small arcs to the right (k = 1) or left
const toene = (B, x, y, k, radien, w = 1.7, farbe = F.tinte, o) => linie(radien.map(r => { const a = B.P(x, y), s = B.s * r, u = [a[0] + k * s * 0.78, a[1] - s * 0.62], v = [a[0] + k * s * 0.78, a[1] + s * 0.62]; return `M${B0.n1(u[0])} ${B0.n1(u[1])}A${B0.n1(s)} ${B0.n1(s)} 0 0 ${k > 0 ? 1 : 0} ${B0.n1(v[0])} ${B0.n1(v[1])}` }).join(""), w, farbe, o)
// Small number in paint, as put on every piece when dismantling
const marke = (B, x, y, k = 0) => re(B, x - 4.5, y - 4, 9, 8, F.ockerhell, { w: 1.1, tiefe: 0, strich: 0, korn: false }) + B.striche([[[x - 2.4, y + 1.4], [x - 2.4 + (k % 3) * 1.6 + 1.4, y + 1.4]], [[x - 2.4, y - 1.2], [x + 2.4 - (k % 2) * 1.4, y - 1.2]]], 0.9)

// ---- Medical station

// Bed along the back wall. art: "pritsche" | "bett". kopf: head end left (-1) or right (1). decke null: only the white sheet hanging down at the front
function bett(R, x, q, { art = "bett", l = 1.95, decke = "#6E9A94", laken = "#F4F0E2", gestell = "#8C989A", belegt = false, kopf = -1, rollen = false, falt = null, kurve = false } = {}) {
    const o = [fleck(R, x, q + 0.5, l * 0.56, 0.5)], beine = [[-1, 0.05], [1, 0.05], [-1, 0.78], [1, 0.78]]
    for (const [k, qq] of beine) o.push(R.kiste({ x: x + k * (l / 2 - 0.05), q: q + qq, b: 0.05, h: 0.36, t: 0.05, farbe: gestell, w: 1.5 }))
    if (rollen) for (const k of [-1, 1]) o.push(R.C(x + k * (l / 2 - 0.05), 0.05, q + 0.83).kreis(0, 0, 5, F.stahldunkel, { w: 1.4 }), R.C(x + k * (l / 2 - 0.05), 0.05, q + 0.83).punkt(0, 0, 1.4, F.stahlhell))
    const hoch = kopf < 0 ? [[-1, 1.0], [1, 0.72]] : [[-1, 0.72], [1, 1.0]]
    if (art === "bett") for (const [k, h] of hoch) {
        const b4 = [[x + k * l / 2, 0.3, q], [x + k * l / 2, h, q], [x + k * l / 2, h, q + 0.84], [x + k * l / 2, 0.3, q + 0.84]]
        o.push(R.linie(b4, 4.6), R.linie(b4, 2.2, heller(gestell, 0.3)), R.linie([[x + k * l / 2, h * 0.7, q], [x + k * l / 2, h * 0.7, q + 0.84]], 2))
        if (h > 0.9) o.push(...[0.2, 0.42, 0.64].map(t => R.linie([[x + k * l / 2, h * 0.7, q + t], [x + k * l / 2, h, q + t]], 1.4)))
    }
    o.push(R.kiste({ x, q, y: 0.34, b: l, h: 0.06, t: 0.84, farbe: gestell, rost: art === "bett" ? 0 : 0.5 }), R.kiste({ x, q: q + 0.02, y: 0.4, b: l - 0.06, h: 0.15, t: 0.8, farbe: art === "bett" ? laken : "#B9AE94", deckel: art === "bett" ? "#FBF8EC" : "#C6BCA2", schmutz: art === "bett" ? 0 : 0.8 }))
    if (art !== "bett") { o.push(voll(klecks(zufall(4), ...R.P(x + 0.25, 0.555, q + 0.45), 34, 7, 0.25, 14), "#8A6248", 0.75), linie(eckig(klecks(zufall(4), ...R.P(x + 0.25, 0.555, q + 0.45), 34, 7, 0.25, 14)), 1, "#5E4030", 0.6)); return o.join("") }
    const V = R.C(x, 0, q + 0.87), w = l * 50 - 3
    if (decke) {
        o.push(R.kiste({ x: x - kopf * l * 0.16, q: q - 0.01, y: 0.42, b: l * 0.66, h: 0.17, t: 0.88, farbe: decke, deckel: heller(decke, 0.14), auf: (E, i, [a, b]) => { const st = kopf < 0 ? [0, 0.14] : [0.86, 1], p = [E(a * st[0], 0), E(a * st[1], 0), E(a * st[1], b), E(a * st[0], b)]; return i === 0 ? linie([0.2, 0.42, 0.66, 0.86].map(t => linienzug([E(a * t, b * 0.95), E(a * (t + 0.02), b * 0.15)])).join(""), 1.1, F.tinte, 0.6) : i === 4 ? voll(p, "#FBF8EC") + linie(eckig(p), 1.2) : "" } }))
        // Overhang at the front with hem
        const u = -kopf * l * 16, a = u - l * 33, b = u + l * 33; o.push(V.teil([[a, 56, 1], [b, 56, 1], [b + 1, 38], [b - 6, 33], [b - 28, 36], [mix(a, b, 0.5), 32], [a + 24, 36], [a + 5, 33], [a - 1, 38]], decke, { tiefe: 5, w: 1.8 }), V.falten([[[a + 14, 54], [a + 12, 37], 0.06], [[a + 38, 54], [a + 42, 38], -0.06], [[mix(a, b, 0.58), 54], [mix(a, b, 0.56), 36], 0.06], [[b - 20, 54], [b - 16, 38], -0.06]], 1.3), V.strich([[a, 41], [a + 24, 40], [mix(a, b, 0.5), 37], [b - 28, 40], [b, 41]], 1.1, heller(decke, 0.5)))
    } else o.push(V.teil([[-w, 57, 1], [w, 57, 1], [w + 1, 30], [w - 10, 23], [w * 0.5, 28], [w * 0.16, 21], [-w * 0.2, 27], [-w * 0.55, 21], [-w + 8, 27], [-w - 1, 30]], laken, { tiefe: 5, w: 1.9 }), V.falten([-0.86, -0.6, -0.34, -0.04, 0.24, 0.52, 0.8].map((t, i) => [[w * t, 55], [w * t + (i % 2 ? 4 : -3), 26 + i % 3 * 3], i % 2 ? 0.06 : -0.06]), 1.3), V.strich([[-w * 0.4, 48], [-w * 0.1, 45], [w * 0.2, 49]], 0.9))
    if (falt) o.push(R.kiste({ x: x - kopf * l * 0.36, q: q + 0.12, y: 0.555, b: 0.44, h: 0.09, t: 0.56, farbe: falt, auf: (E, i, [a, b]) => i === 0 ? linie(linienzug([E(0, b * 0.5), E(a, b * 0.5)]), 1.1) : i === 4 ? voll([E(a * 0.1, 0), E(a * 0.2, 0), E(a * 0.2, b), E(a * 0.1, b)], heller(falt, 0.4)) : "" }))
    const K = R.C(x + kopf * l * 0.37, 0.55, q + 0.42, { k: kopf < 0 ? 1 : -1 }); o.push(K.teil([[-20, 0], [-22, 8], [-12, 14], [6, 13], [18, 8], [17, 0], [0, -3]], "#FFFDF2", { glanz: 0 }), K.falten([[[-12, 10], [-4, 4], 0.1], [[8, 9], [4, 4], 0.1]], 1.1))
    if (belegt) {
        const A = R.C(x + kopf * l * 0.32, 0.6, q + 0.4, { k: kopf < 0 ? 1 : -1, gross: 1.12 }), h0 = F.haut
        o.push(A.teil([[-10, 1], [-12, 8], [-7, 14], [1, 14.6], [4, 15], [6.2, 18.6], [8, 14.6], [10, 15], [12.4, 13], [14.6, 9], [14, 2], [4, -1], [-4, -1]], h0, { w: 1.7, tiefe: 2 }), A.teil([[-12, 1], [-13, 9], [-8, 15.4], [0, 16], [0.6, 11], [-2, 5], [-4, -1]], "#FBF8EC", { w: 1.6, tiefe: 1.6 }), A.striche([[[-11.6, 5], [-4, 14.8]], [[-9, 1], [-1, 12.6]]], 1), A.striche([[[2.6, 11.4], [5, 11]], [[8.6, 11], [11, 11.4]]], 1.2))
        o.push(A.teil([[13, -2, 1], [15, 9], [24, 17], [44, 18], [70, 14], [96, 14], [108, 22], [115, 24], [121, 17], [123, -2, 1]], decke, { tiefe: 4, w: 1.9 }), A.teil([[13, -1, 1], [15, 9], [22, 16.4], [30, 17.6], [29, 8], [27, -1, 1]], "#FBF8EC", { w: 1.4, tiefe: 2 }), A.falten([[[52, 16], [48, 2], 0.08], [[78, 13], [80, 1], -0.08], [[102, 17], [98, 3], 0.1], [[112, 21], [114, 4], -0.06]], 1.2))
        o.push(A.glied([[22, 11], [40, 13], [58, 10]], [8.6, 7.4, 6], h0, { w: 1.6 }), A.teil([[56, 13], [63, 13.6], [69, 11], [68, 8.4], [62, 7], [56, 7.4]], h0, { w: 1.5 }), A.eck([[43, 17], [50, 16], [49, 7.6], [42, 8.4]], "#FBF8EC", { w: 1.2, tiefe: 0 }))
    }
    if (kurve) { const T = R.C(x - kopf * (l / 2 + 0.01), 0.5, q + 0.9); o.push(re(T, -11, -4, 22, 29, "#A67A48", { w: 1.5 }), re(T, -8.6, -1.6, 17.2, 23, F.papier, { w: 1, tiefe: 0 }), T.strich([[-7, 6], [-3, 14], [0, 8], [3, 16], [7, 10]], 1.4, F.rot), T.striche([[[-6, 2], [5, 2]]], 0.9), re(T, -3.4, 22, 6.8, 5, F.stahlhell, { w: 1.1, tiefe: 0 })) }
    return o.join("")
}
const kreuzschild = (B, x, y, s) => re(B, x - s, y - s, s * 2, s * 2, "#3F8A62", { w: 1.8 }) + re(B, x - s * 0.22, y - s * 0.66, s * 0.44, s * 1.32, F.knochen, { kontur: false, tiefe: 0, strich: 0, korn: false }) + re(B, x - s * 0.66, y - s * 0.22, s * 1.32, s * 0.44, F.knochen, { kontur: false, tiefe: 0, strich: 0, korn: false })
// Cross painted on the wall with a brush, the paint has run
const kreuzgemalt = (B, s, f = "#4C8F68") => B.teil([[-s * 0.3, s, 1], [s * 0.26, s * 0.96, 1], [s * 0.3, s * 0.3, 1], [s, s * 0.28, 1], [s * 0.96, -s * 0.28, 1], [s * 0.28, -s * 0.3, 1], [s * 0.3, -s, 1], [-s * 0.26, -s * 0.94, 1], [-s * 0.3, -s * 0.28, 1], [-s, -s * 0.3, 1], [-s * 0.94, s * 0.26, 1], [-s * 0.28, s * 0.3, 1]], f, { kontur: false, tiefe: 0, glanz: 0 }) + B.striche([[[-s * 0.16, -s * 0.9], [-s * 0.15, -s * 1.5]], [[s * 0.14, -s * 0.9], [s * 0.13, -s * 1.22]], [[s * 0.7, -s * 0.24], [s * 0.7, -s * 0.62]]], 2.2, f)
// IV drip on wheels. zu: point in the room where the tube ends
function tropf(R, x, q, farbe = "#D9A24A", zu = null) {
    const B = R.C(x, 0, q), a = B.P(-14, 144), z = zu && R.P(...zu)
    return fleck(R, x, q, 0.24, 0.3) + B.striche([[[-15, 3], [0, 9], [15, 3]], [[-4, 1], [0, 9], [5, 1]]], 2.6) + B.glied([[0, 8], [0, 186]], [3.4, 2.6], F.stahlhell, { w: 1.4 }) + B.strich([[-15, 180], [-11, 187], [11, 187], [15, 180]], 2.4) + B.teil([[-23, 178, 1], [-6, 178, 1], [-5, 152], [-11, 144], [-18, 144], [-24, 152]], "#E6EEE4", { w: 1.6 }) + B.teil([[-22.4, 166, 1], [-6.4, 166, 1], [-6, 152], [-11, 146], [-18, 146], [-23, 152]], farbe, { kontur: false, tiefe: 2 })
        + (z ? linie(`M${B0.n1(a[0])} ${B0.n1(a[1])}C${B0.n1(a[0])} ${B0.n1(a[1] + 26)} ${B0.n1(mix(a[0], z[0], 0.4))} ${B0.n1(z[1] + 12)} ${B0.n1(z[0])} ${B0.n1(z[1])}`, 1.5) + re(B, -16.4, 128, 4.8, 9, "#DCE8E2", { w: 1.1, tiefe: 0 }) : B.strich([[-14, 144], [-13, 110], [-2, 84], [18, 74], [30, 62]], 1.5)) + [-15, 15, 0].map(a => B.punkt(a, 2, 2.4)).join("")
}
// Heart monitor on a trolley. piep: beeps next to it
function waechter(R, x, q, { gross = 1, piep = false } = {}) {
    const b = 0.56 * gross, h = 0.44 * gross; return fleck(R, x, q + 0.2, 0.4, 0.4) + [[-1, 0], [1, 0], [-1, 0.32], [1, 0.32]].map(([k, qq]) => R.kiste({ x: x + k * (b / 2 - 0.02), q: q + qq, y: 0.05, b: 0.035, h: 0.75, t: 0.035, farbe: F.stahlhell, w: 1.3 })).join("") + [-1, 1].map(k => R.C(x + k * (b / 2 - 0.02), 0.04, q + 0.34).kreis(0, 0, 4.4, F.stahldunkel, { w: 1.3 })).join("") + R.kiste({ x, q, y: 0.28, b, h: 0.03, t: 0.36, farbe: "#B9C4C2", w: 1.5 }) + dose(R.C(x - 0.08, 0.31, q + 0.2), 0, 0, 10, 12, "#A9C4BE") + zettel(R.C(x + 0.06, 0.31, q + 0.2), 0, 0, 14, 5, 0, 1) + R.kiste({ x, q, y: 0.8, b, h: 0.03, t: 0.36, farbe: "#B9C4C2", w: 1.5 })
        + R.kiste({ x, q: q + 0.02, y: 0.83, b: b - 0.04, h, t: 0.3, farbe: "#D8D2BC", auf: (E, i, [l, hh]) => {
            if (i) return ""; const p = [E(l * 0.07, hh * 0.26), E(l * 0.93, hh * 0.26), E(l * 0.93, hh * 0.92), E(l * 0.07, hh * 0.92)], z = [[0.07, 0.5], [0.24, 0.5], [0.29, 0.6], [0.34, 0.36], [0.41, 0.84], [0.48, 0.5], [0.62, 0.5], [0.67, 0.6], [0.72, 0.36], [0.79, 0.84], [0.85, 0.5], [0.93, 0.5]].map(([a, c]) => E(l * a, hh * c))
            return voll(p, "#1F5F58") + linie([0.42, 0.58, 0.74].map(v => linienzug([E(l * 0.07, hh * v), E(l * 0.93, hh * v)])).join("") + [0.28, 0.5, 0.72].map(u => linienzug([E(l * u, hh * 0.26), E(l * u, hh * 0.92)])).join(""), 0.6, "#4F9A8C") + linie(eckig(p), 1.6) + linie(eckig(z, false), 2.1, "#8CF0C8") + [0.14, 0.26, 0.38].map((u, k) => form(kreisPfad(...E(l * u, hh * 0.13), 2.3), [F.rot, "#E8B93A", "#6FBF5A"][k])).join("") + linie(reihe(4, k => linienzug([E(l * (0.62 + k * 0.08), hh * 0.08), E(l * (0.62 + k * 0.08), hh * 0.18)])).join(""), 1.1)
        } }) + (piep ? toene(R.C(x + b / 2, 0.83 + h * 0.7, q + 0.3), 2, 0, 1, [9, 17, 25], 2, "#2E7F74") : "")
}
// Medicine cabinet with glass doors. voll: how many shelves are filled. schluessel: in the lock, with a tag
function arzneischrank(R, x, q, n, { b = 1.0, h = 1.95, farbe = "#DAD8C4", tuer = "#C9C7B2", boeden = 3, schluessel = false, scheibe = "#8FB7B0", stuecknummer = false } = {}) {
    const g = b / 2 - 0.04, hh0 = h - 0.84, ys = reihe(3, k => 0.8 + k * (hh0 / 3 + 0.0))
    return fleck(R, x, q + 0.45, b * 0.6, 0.4) + R.kiste({ x, q, y: 0, b, h, t: 0.42, farbe, auf: (E, i, [l, hh]) => {
        if (i) return ""; let s = ""; const T = (u, v, w, k, f) => { const p = [E(u, v), E(u + w, v), E(u + w, v + k), E(u, v + k)]; return voll(p, f) + linie(eckig(p), 1.4) }
        s += T(0.05, 0.08, l / 2 - 0.07, 0.6, tuer) + T(l / 2 + 0.02, 0.08, l / 2 - 0.07, 0.6, tuer) + linie([0.11, l / 2 + 0.08].map(u => eckig([E(u, 0.15), E(u + l / 2 - 0.19, 0.15), E(u + l / 2 - 0.19, 0.6), E(u, 0.6)])).join(""), 0.8, F.tinte, 0.6) + form(kreisPfad(...E(l / 2 - 0.07, 0.4), 2) + kreisPfad(...E(l / 2 + 0.07, 0.4), 2), F.tinte)
        s += T(0.05, 0.76, l - 0.1, hh - 0.84, scheibe); return s
    } }) + ys.map((y, k) => R.linie([[x - g, y, q + 0.42], [x + g, y, q + 0.42]], 2.2) + (k < boeden ? ware(R, zufall(k + 20 + n), x, y + 0.01, q + 0.43, b - 0.14, 0.33, { arten: ["flaschen", "glaeser", "dosen", "flaschen"], g: 1.3 }) : "")).join("") + (() => {
        const B = R.C(x, 0.76, q + 0.43), v = (h - 0.84) * 100; return B.striche([[[0, 0], [0, v]]], 2.4) + voll([B.P(-38, 8), B.P(-28, 8), B.P(-10, v - 6), B.P(-22, v - 6)], "#FFFFFF", 0.32) + voll([B.P(12, 8), B.P(18, 8), B.P(38, v - 6), B.P(30, v - 6)], "#FFFFFF", 0.32) + B.punkt(-4, 50, 2) + (schluessel ? re(B, 2.5, 38, 12, 17, F.ocker, { w: 1.6 }) + B.strich([[8.5, 47], [8.5, 40]], 2.6) + linie(kreisPfad(...B.P(8.5, 33), 6.4 * B.s), 3.4) + linie(kreisPfad(...B.P(8.5, 33), 6.4 * B.s), 1.4, F.ockerhell) + B.strich([[8.5, 27], [12, 19], [10, 14]], 1.2) + B.eck([[3, 14], [17, 14], [17, -4], [10, -9], [3, -4]], F.rot, { w: 1.5, tiefe: 1.4 }) + B.punkt(10, 10, 1.4, F.knochen) : B.punkt(4, 50, 2)) + (stuecknummer ? marke(B, -38, -8, 1) : "")
    })()
}
const vorhang = (R, x0, x1, q, { h = 2.25, farbe = "#6FA39A", zu = 1, rechts = false } = {}) => { if (rechts) [x0, x1] = [x1, x0]; const a = R.P(x0, h, q), b = R.P(x1, h, q), u = R.P(x0, 0.16, q)[1], n = Math.max(4, Math.round(Math.abs(x1 - x0) * 7)), p = [[a[0], a[1], 1]], B = (i, t) => a[0] + (b[0] - a[0]) * zu * i / n + (t ? Math.sin(i * 1.9) * 3 : 0); for (let i = 1; i <= n; i++) p.push([B(i), a[1] + (i % 2 ? 2 : 0)]); p.push([B(n), a[1], 1], [B(n, 1), u, 1]); for (let i = n - 1; i > 0; i--) p.push([B(i, 1), u + (i % 2 ? 4 : -1)]); p.push([a[0], u, 1]); const g = B0.glatt(p, true, 4); return linie(linienzug([[a[0] - 6, a[1] - 2], [b[0] + 6, b[1] - 2]]), 3.4) + B0.teil(R.M, g, farbe, { w: 2, tiefe: 8 }) + form(reihe(n - 1, i => B0.zug([B(i + 1), a[1] + 6], [B(i + 1, 1), u - 5], 1.5, i % 2 ? 0.02 : -0.02)).join(""), F.tinte, 0.7) + reihe(n + 1, i => form(kreisPfad(B(i), a[1] - 1, 2), F.stahlhell) + linie(kreisPfad(B(i), a[1] - 1, 2), 1)).join("") }
// Stove with boiling pot
function herd(R, x, { klein = false } = {}) {
    const T = R.C(x - 0.03, 0.85, 0.45, { gross: klein ? 1.0 : 1.35 })
    return [leitung(R, [[x, 1.0], [x, R.H]], { d: 0.13, farbe: "#6A7274", q: 0.3 }), fleck(R, x, 0.8, 0.6, 0.5), R.kiste({ x, q: 0.12, y: 0.12, b: 0.95, h: 0.72, t: 0.6, farbe: "#6A7274", rost: 0.3, auf: (E, i, [l, h]) => {
        if (i) return ""; const p = [E(0.12, 0.14), E(l - 0.12, 0.14), E(l - 0.12, h - 0.18), E(0.12, h - 0.18)]
        return voll(p, "#4E5658") + voll([E(0.2, 0.22), E(l - 0.2, 0.22), E(l - 0.2, 0.42), E(0.2, 0.42)], "#F0923A") + voll([0.27, 0.41, 0.55, 0.69].map((u, k) => [E(u - 0.05, 0.22), E(u + 0.05, 0.22), E(u + (k % 2 ? 0.02 : -0.01), 0.36 + k % 2 * 0.03)]), "#FFE08A") + linie(eckig(p) + eckig([E(0.2, 0.22), E(l - 0.2, 0.22), E(l - 0.2, 0.42), E(0.2, 0.42)]) + [0.34, 0.48, 0.62].map(u => linienzug([E(u, 0.22), E(u, 0.42)])).join(""), 1.5) + linie(linienzug([E(l - 0.1, 0.3), E(l - 0.04, 0.3)]), 3.2) + linie(linienzug([E(0.04, h - 0.09), E(l - 0.04, h - 0.09)]), 0.9) + form([0.1, 0.3, 0.65, 0.85].map(u => kreisPfad(...E(u, h - 0.05), 1.1)).join(""), F.tinte) + linie(kreisPfad(...E(0.14, 0.08), 2.4) + kreisPfad(...E(l - 0.14, 0.08), 2.4), 1.2)
    } }), ...[-0.39, 0.39].map(a => R.kiste({ x: x + a, q: 0.6, b: 0.07, h: 0.13, t: 0.07, farbe: "#4E5658", w: 1.4 })), T.teil([[-21, 24, 1], [-21, 3], [-16, 0], [16, 0], [21, 3], [21, 24, 1]], "#B9C4C2", { glanz: 0.7 }), T.kreis(0, 24, 21, "#E9F6F2", { ry: 4.4, w: 1.6, tiefe: 0 }), T.striche([[[-21, 17], [-28, 17], [-28, 12], [-21, 12]], [[21, 17], [28, 17], [28, 12], [21, 12]]], 2.2), ...[[-11, 25, 2.4], [-3, 23.4, 3], [6, 25, 2.2], [12, 23.6, 2.6]].map(([a, b, r]) => T.kreis(a, b, r, "#FFFFFF", { w: 0.9, tiefe: 0 })), T.striche([[[-12, 6], [-12, 14]]], 1.6, "#FFFFFF"), dampf(...R.P(x - 0.03, klein ? 1.15 : 1.24, 0.45), klein ? 40 : 62, { w: klein ? 3.6 : 6, o: 0.85, saat: 4, n: klein ? 2 : 4 })].join("")
}
// Clothes line. tuecher: [centre, width, height, colour]
function leine(R, x0, x1, y, q, tuecher) {
    const o = [R.linie([[x0, y + 0.06, q], [mix(x0, x1, 0.5), y - 0.03, q], [x1, y + 0.06, q]], 1.7)]
    for (const [x, b, h, f] of tuecher) { const B = R.C(x, y - 0.01, q), u = b * 50, v = h * 100, k = Math.max(2, Math.round(b * 5)); o.push(B.teil([[-u, 1, 1], [-u * 0.4, -2], [u * 0.3, -1.6], [u, 1, 1], [u + 1.5, -v * 0.5], [u - 1, -v, 1], [u * 0.55, -v - 4], [u * 0.1, -v + 1], [-u * 0.4, -v - 4], [-u + 1, -v, 1], [-u - 1, -v * 0.5]], f, { tiefe: 6, w: 1.9 }), B.falten(reihe(k, i => { const a = -u + (i + 0.7) * 2 * u / (k + 0.4); return [[a, -3], [a + (i % 2 ? 3 : -3), -v * (0.6 + i % 3 * 0.14)], i % 2 ? 0.04 : -0.04] }), 1.4), ...[-u + 4, u - 4, ...(b > 0.8 ? [0] : [])].map(a => re(B, a - 1.6, -4, 3.2, 9, "#C49A62", { w: 1.1, tiefe: 0.6 }))) }
    return o.join("")
}
// White coat on a hook, stethoscope around the collar
function mantelhaken(R, x, y, { farbe = "#F1EEE0", gross = 1.15 } = {}) {
    const B = R.C(x, y, 0.08, { gross }); return re(B, -26, 4, 52, 6, "#A67A48", { w: 1.6 }) + B.striche([[[-18, 7], [-18, 1], [-15, 0]], [[0, 7], [0, 1]], [[18, 7], [18, 1], [21, 0]]], 2.6) + B.glied([[8, -13], [14, -34], [15, -60]], [8, 8.4, 8], farbe, { w: 1.7 }) + B.glied([[-8, -13], [-14, -34], [-15, -58]], [8, 8.4, 8], farbe, { w: 1.7 })
        + B.teil([[-2.4, 1, 1], [2.4, 1, 1], [8, -8], [11, -20], [12, -44], [15, -86, 1], [6, -88], [0, -85, 1], [-7, -88], [-15, -86, 1], [-12, -44], [-11, -20], [-8, -8]], farbe, { tiefe: 5, w: 1.9 }) + B.strich([[0, -14], [0, -83]], 1.3) + B.striche([[[-4, 1], [-8, -10], [0, -22]], [[4, 1], [8, -10], [0, -22]]], 1.3) + [-32, -44, -56].map(v => B.punkt(2.8, v, 1.1)).join("") + B.striche([[[5, -52], [12, -52], [12, -64], [5, -64], [5, -52]]], 1.1) + kreuzschild(B, -7.4, -30, 3.6)
        + B.strich([[-6, -1], [-9, -16], [-3, -32], [4, -30], [7, -14], [6, -1]], 3) + B.strich([[-6, -1], [-9, -16], [-3, -32], [4, -30], [7, -14], [6, -1]], 1.2, F.rosthell) + B.kreis(-3, -35, 3.4, F.stahlhell, { w: 1.4 })
}
// Kidney dish with instruments: scissors, clamp, scalpel, mirror
function besteckschale(B, x, y) {
    const D = (a, b) => [x + a, y + b], st = "#C6D2D2", ring = (a, b, r) => linie(kreisPfad(...B.P(...D(a, b)), r * B.s), 2.8) + linie(kreisPfad(...B.P(...D(a, b)), r * B.s), 1.1, st)
    return B.glied([D(-12, 4), D(-5, 22)], [2.4, 1.6], st, { w: 1.1 }) + B.glied([D(-5, 4), D(-13, 22)], [2.4, 1.6], st, { w: 1.1 }) + ring(-4, 25.4, 3.4) + ring(-14.4, 25.4, 3.4) + B.glied([D(3, 4), D(4, 20), D(5, 30)], [2.6, 3, 1.4], st, { w: 1.1 }) + B.glied([D(12, 4), D(17, 24)], [1.8, 1.8], st, { w: 1.1 }) + B.kreis(...D(18, 28), 4.6, "#DDEBE8", { w: 1.4, tiefe: 0 })
        + B.teil([D(-24, 13).concat(1), D(-20, 3), D(-12, 0), D(12, 0), D(20, 3), D(24, 13).concat(1)], "#F6F4EA", { glanz: 0.7, w: 1.8 }) + B.strich([D(-24, 13), D(-12, 11), D(12, 11), D(24, 13)], 2, "#2F5F86") + B.striche([[D(-24, 13), D(-12, 11), D(12, 11), D(24, 13)]], 0.9)
}
function waschbecken(R, x) {
    const B = R.C(x, 0, 0.1); return re(B, -19, 128, 38, 50, "#8E9A9A", { w: 1.7 }) + re(B, -16, 131, 32, 44, "#CFE3E2", { w: 1, tiefe: 0 }) + voll([B.P(-10, 131), B.P(-3, 131), B.P(12, 175), B.P(4, 175)], "#FFFFFF", 0.6) + re(B, -20, 119, 40, 4, F.knochen, { w: 1.3 }) + dose(B, -12, 123, 7, 8, "#6E9A94") + re(B, 4, 123, 10, 4, F.rosthell, { w: 1.1 })
        + B.strich([[0, 60], [0, 20], [14, 12], [14, 0]], 5) + B.strich([[0, 60], [0, 20], [14, 12], [14, 0]], 2.4, F.stahlhell) + B.teil([[-27, 92, 1], [-25, 78], [-15, 66], [15, 66], [25, 78], [27, 92, 1]], "#F6F4EA", { glanz: 0.6 }) + B.kreis(0, 92, 27, "#C9DEDC", { ry: 4.6, w: 1.6, tiefe: 0 }) + B.strich([[0, 94], [0, 106], [2, 110], [9, 110], [10, 104]], 4.4) + B.strich([[0, 94], [0, 106], [2, 110], [9, 110], [10, 104]], 2, F.stahlhell) + B.striche([[[-6, 106], [6, 106]]], 2.6) + B.striche([[[10, 101], [10, 95]]], 1.4, "#4F97A8")
}
// Examination table: metal top with rim, drain into the bucket, foam and sponge
function waschtisch(R, x, q, { l = 2.05 } = {}) {
    const o = [fleck(R, x, q + 0.5, l * 0.58, 0.7), voll(klecks(zufall(12), ...R.P(x + 0.72, 0, q + 1.02), 34, 6, 0.25, 14), "#B9DCDC", 0.85)]
    for (const [k, qq] of [[-1, 0.08], [1, 0.08], [-1, 0.76], [1, 0.76]]) o.push(R.kiste({ x: x + k * (l / 2 - 0.16), q: q + qq, y: 0.04, b: 0.07, h: 0.76, t: 0.07, farbe: "#EDEFE6", w: 1.6 }))
    o.push(R.kiste({ x, q: q + 0.12, y: 0.26, b: l - 0.3, h: 0.04, t: 0.66, farbe: "#C9D4D0", w: 1.6 }), R.kiste({ x: x - 0.46, q: q + 0.25, y: 0.3, b: 0.5, h: 0.17, t: 0.4, farbe: "#F6F2E4", w: 1.3, strich: 0.2, auf: (E, i, [a, b]) => i ? "" : linie([0.33, 0.66].map(v => linienzug([E(0.02, b * v), E(a - 0.02, b * v)])).join(""), 0.8) }), R.kiste({ x: x + 0.12, q: q + 0.25, y: 0.3, b: 0.42, h: 0.12, t: 0.4, farbe: "#8FCABC", w: 1.3, strich: 0.2, auf: (E, i, [a, b]) => i ? "" : linie(linienzug([E(0.02, b * 0.5), E(a - 0.02, b * 0.5)]), 0.8) }))
    o.push(R.kiste({ x, q, y: 0.78, b: l, h: 0.13, t: 0.95, farbe: "#DDE7E4", deckel: "#EAF4F1", glanz: 0.8, strich: 0.25, auf: (E, i, [a, b]) => {
        if (i === 0) return linie(linienzug([E(0.02, b * 0.7), E(a - 0.02, b * 0.7)]), 1) + [0.1, 0.3, 0.5, 0.7, 0.9].map(u => form(kreisPfad(...E(a * u, b * 0.34), 1.3), F.tinte)).join("")
        if (i !== 4) return ""
        const rd = [E(0.06, 0.08), E(a - 0.06, 0.08), E(a - 0.06, b - 0.08), E(0.06, b - 0.08)]
        return voll(rd, "#D6E8E6") + linie(eckig(rd), 1.3) + voll([[E(0.3, 0.16), E(0.42, 0.16), E(0.62, b - 0.16), E(0.5, b - 0.16)], [E(0.5, 0.16), E(0.54, 0.16), E(0.74, b - 0.16), E(0.7, b - 0.16)]], "#FFFFFF", 0.9) + form(kreisPfad(...E(a * 0.84, b * 0.4), 5.4, 2), "#5F7376") + linie(kreisPfad(...E(a * 0.84, b * 0.4), 5.4, 2), 1.1) + linie([[0.52, 0.3, 0.7], [0.58, 0.62, 0.78]].map(([v, u0, u1]) => linienzug([E(a * u0, b * v), E(a * u1, b * v)])).join(""), 1.4, "#8FC3C8")
    } }))
    // Head wedge of oilcloth
    const K = R.C(x - l / 2 + 0.36, 0.91, q + 0.45); o.push(K.teil([[-27, 0, 1], [-27, 11], [-22, 15], [-6, 14], [12, 9], [24, 5], [26, 0, 1]], "#3F7F78", { glanz: 0.7 }), K.striche([[[-24, 4], [0, 4], [23, 2]]], 1), K.striche([[[-18, 11.6], [-6, 11]]], 1.5, "#BFE3DA"))
    // Sponge, foam, brush
    const S = R.C(x + 0.3, 0.91, q + 0.62, { gross: 1.3 }); o.push(...[[-22, 2, 4], [-15, 3, 5.4], [-8, 2, 4], [18, 2, 4.4], [25, 1.6, 3.2]].map(([a, b, r]) => S.kreis(a, b, r, "#FFFFFF", { w: 1.1, tiefe: 0, ry: r * 0.8 })), S.teil([[-6, 0, 1], [-7, 8], [2, 10], [12, 9], [13, 1, 1]], "#E8B94A", { w: 1.6 }), S.punkt(-1, 5, 1), S.punkt(4, 7, 0.8), S.punkt(8, 4, 1))
    // Water runs into the bucket
    const W = R.C(x + 0.72, 0, q + 0.9); o.push(W.strich([[0, 82], [1, 60], [0, 38]], 3.4, "#7FBFC8"), W.strich([[0, 82], [1, 60], [0, 38]], 1.2, "#EAFBFA"), eimer(W, 0, 0, 30, "#8FA0A2", "#DFF2F0"), ...[[-6, 31, 3.4], [1, 32, 4], [8, 31, 3]].map(([a, b, r]) => W.kreis(a, b, r, "#FFFFFF", { w: 1, tiefe: 0 })))
    return o.join("")
}
// Eye chart with invented symbols
const sehtafel = (R, x, y) => { const W = R.C(x, y, 0.02); return re(W, 0, 0, 44, 92, F.knochen) + W.striche([[[14, 82], [30, 82], [22, 66], [14, 82]], [[8, 56], [18, 56], [18, 46]], [[28, 46], [28, 56], [37, 50], [28, 46]]], 2.6) + W.striche([[[7, 38], [13, 38]], [[10, 38], [10, 31]], [[18, 31], [24, 38]], [[30, 38], [36, 38], [36, 31]], [[8, 23], [11, 18]], [[16, 23], [16, 18], [20, 18]], [[25, 18], [28, 23], [31, 18]], [[36, 23], [36, 18]], [[8, 10], [36, 10]]], 1.5) + W.punkt(4, 88, 1.3) + W.punkt(40, 88, 1.3) }
// Reading lamp on the wall above a bed
const leselampe = (R, x, y) => { const B = R.C(x, y, 0.1); return voll([B.P(-9, -4), B.P(9, -4), B.P(50, -138), B.P(-50, -138)], "#FFF3BE", 0.55) + re(B, -4, 4, 8, 14, "#8E9A9A", { w: 1.4 }) + B.strich([[0, 10], [0, 2]], 2.6) + B.teil([[-12, -5, 1], [-7, 4], [7, 4], [12, -5, 1]], "#D9A33C", { w: 1.7 }) + B.kreis(0, -5, 6, "#FFF6CF", { ry: 2, w: 1.2, tiefe: 0 }) }
// Logs by the stove
const scheite = (R, x, q) => { const B = R.C(x, 0, q); return fleck(R, x, q, 0.4, 0.4) + [[-16, 6], [-2, 6.6], [12, 6], [-9, 17], [5, 17], [-2, 27]].map(([a, b], i) => B.kreis(a, b, 7, i % 2 ? "#C49A66" : "#B5885A", { w: 1.5 }) + B.striche([[[a - 3, b + 1], [a + 2, b + 3]], [[a - 1, b - 3], [a + 3, b - 1]]], 0.9)).join("") }

const KRANKEN = [
    { wand: "#AEB1A2", art: "glatt", sockel: "#8FA097", sockelArt: "kacheln", sockelH: 1.2, boden: "#9FA096", bodenArt: "kacheln", alt: 1, hell: 0.3, saat: 31 },
    { wand: "#BFC0A8", art: "glatt", sockel: "#92A99B", sockelArt: "kacheln", sockelH: 1.2, boden: "#A6A595", bodenArt: "kacheln", alt: 0.55, hell: 0.3, saat: 31 },
    { wand: "#CDD1BA", art: "glatt", sockel: "#8DB6A6", sockelArt: "kacheln", sockelH: 1.2, boden: "#B0B2A4", bodenArt: "kacheln", alt: 0.3, saat: 32 },
    { wand: "#CBD5C2", art: "glatt", sockel: "#86BDAE", sockelArt: "kacheln", sockelH: 1.35, boden: "#C3C8BA", bodenArt: "kacheln", bodenZwei: "#93AFA5", alt: 0.14, saat: 33 },
    { wand: "#E3E8D6", art: "glatt", sockel: "#79BDB0", sockelArt: "kacheln", sockelH: 1.75, leiste: "#3F8A7E", boden: "#CDD5CA", bodenArt: "kacheln", bodenZwei: "#86B3AB", alt: 0.1, saat: 33 },
    { wand: "#D9EAE0", art: "kacheln", sockel: "#7DBBB0", sockelArt: "kacheln", sockelH: 1.35, boden: "#D2DAD0", bodenArt: "kacheln", bodenZwei: "#8FB9B2", alt: 0.05, saat: 34 }
]
export function kranken(R, n) {
    const o = []
    o.push(schale(R, KRANKEN[n]))
    if (n === 0) {
        const W = R.C(0.9, 1.7, 0.02); o.push(voll([W.P(-22, -22), W.P(22, -22), W.P(22, 22), W.P(-22, 22)], "#C9CDBE", 0.8), voll([W.P(-5, -15), W.P(5, -15), W.P(5, 15), W.P(-5, 15)], "#9FA898", 0.8), voll([W.P(-15, -5), W.P(15, -5), W.P(15, 5), W.P(-15, 5)], "#9FA898", 0.8))
        o.push(strippe(R, [[-0.4, R.H, 0.6], [-0.5, 2.35, 0.6]], 1.4), bett(R, -0.6, 0.7, { art: "pritsche", l: 2.1, gestell: "#9A8A76" }), tropf(R, 1.05, 0.7, "#B9B59C"), eimer(R.C(1.9, 0, 0.7), 0, 0, 26, "#A9B0A8"))
        const S1 = R.C(2.15, 0, 1.9); o.push(fleck(R, 2.15, 1.9, 0.4, 0.4), S1.striche([[[-22, 0], [16, 24]], [[-22, 14], [10, 2]]], 3.4), S1.teil([[-20, 14, 1], [8, 34, 1], [12, 29, 1], [-15, 9, 1]], "#8E6A46"), S1.teil([[8, 34, 1], [28, 22, 1], [30, 26, 1], [12, 39, 1]], "#8E6A46"))
        return o.join("")
    }
    if (n === 1) {
        // Clean sheet on the bed, the second one dries on the line. The water boils next to it
        o.push(putzloch(R, 0.86, 2.2, 0.62, 0.5, 6), kegel(R, 0.15, 2.3, 0.9, { weit: 1.5, o: 0.26 }), kreuzgemalt(R.C(0.66, 1.58, 0.01), 21, "#3F8A62"))
        o.push(herd(R, 1.75), scheite(R, 2.38, 1.35))
        o.push(leine(R, -2.86, 0.25, 2.3, 0.35, [[-1.62, 1.5, 1.05, "#FBF8EC"], [-0.38, 0.4, 0.62, "#E9E2C8"], [-2.62, 0.3, 0.7, "#D9CFAF"]]))
        o.push(haengelampe(R, 0.15, 0.9, 2.3, { art: "birne", gross: 1.2 }), bett(R, -1.2, 0.8, { l: 2.1, decke: null, falt: "#9A8E78", gestell: "#8A8272" }))
        // Stool with bowl, water bucket
        const S1 = R.C(0.35, 0, 1.5, { gross: 1.1 }); o.push(fleck(R, 0.35, 1.5, 0.3, 0.5), S1.striche([[[-13, 0], [-9, 44]], [[13, 0], [9, 44]], [[-11, 18], [11, 18]]], 3.6), S1.teil([[-19, 44, 1], [-19, 49], [19, 49], [19, 44, 1], [0, 41]], "#A67A48"), S1.teil([[-17, 62, 1], [-11, 50], [11, 50], [17, 62, 1]], "#E9E6D6", { glanz: 0.7 }), S1.kreis(0, 62, 17, "#A9C9C6", { ry: 3.6, w: 1.6, tiefe: 0 }), S1.teil([[5, 63, 1], [16, 65], [26, 60], [24, 50, 1], [18, 52], [10, 58]], "#F4F0E2", { w: 1.4 }))
        o.push(fleck(R, 1.25, 1.9, 0.3, 0.4), eimer(R.C(1.25, 0, 1.9), 0, 0, 32, "#8C989A", "#BFE0E0"), R.C(1.25, 0, 1.9).striche([[[-8, 33], [2, 32]], [[0, 34.6], [9, 34]]], 1.1, "#FFFFFF"))
        return o.join("")
    }
    if (n === 2) {
        // Cabinet with key, dish for instruments. Ilke's coat already hangs there
        o.push(kegel(R, -0.25, 2.36, 1.1, { weit: 1.6, o: 0.4 }), kreuzschild(R.C(-1.12, 2.12, 0.02), 0, 0, 20), wandkabel(R, [[0.36, 0.5], [0.36, 1.3], [0.36, 2.4], [0.36, R.H]]), steckdose(R, 0.36, 0.45))
        o.push(herd(R, 2.05, { klein: true }), mantelhaken(R, 0.86, 1.86))
        o.push(arzneischrank(R, -2.15, 0.05, 1, { farbe: "#B98E58", tuer: "#A67A48", b: 1.15, h: 2.05, boeden: 2, schluessel: true }), haengelampe(R, -0.25, 1.1, 2.36, { farbe: "#3F8A62", gross: 1.35 }), bett(R, -0.4, 0.72, { l: 2.05, decke: "#5E8F7A" }))
        // Trolley with cloth and dish
        o.push(fleck(R, 1.2, 1.75, 0.5, 0.45), ...[[-1, 0], [1, 0], [-1, 0.4], [1, 0.4]].map(([k, qq]) => R.kiste({ x: 1.2 + k * 0.34, q: 1.45 + qq, y: 0, b: 0.05, h: 0.66, t: 0.05, farbe: "#A67A48", w: 1.4 })), R.kiste({ x: 1.2, q: 1.45, y: 0.24, b: 0.74, h: 0.03, t: 0.44, farbe: "#B98E58", w: 1.4 }), dose(R.C(1.08, 0.27, 1.7), 0, 0, 14, 14, "#E9E6D6"), dose(R.C(1.32, 0.27, 1.7), 0, 0, 12, 11, "#6E9A94"), R.kiste({ x: 1.2, q: 1.42, y: 0.66, b: 0.84, h: 0.05, t: 0.5, farbe: "#C49A62", deckel: "#F6F2E2" }))
        const T = R.C(1.2, 0.66, 1.93); o.push(T.teil([[-30, 5, 1], [30, 5, 1], [31, -12], [22, -16], [10, -11], [-4, -17], [-18, -12], [-31, -15]], "#F6F2E2", { w: 1.6, tiefe: 3 }), besteckschale(R.C(1.2, 0.71, 1.65, { gross: 1.25 }), 0, 0))
        const K = R.C(2.3, 0, 2.05, { gross: 1.05 }); o.push(fleck(R, 2.3, 2.05, 0.4, 0.4), re(K, -25, 0, 50, 32, F.knochen, { glanz: 0.5 }), K.striche([[[-25, 21], [25, 21]]], 1.2), K.strich([[-9, 32], [-8, 40], [8, 40], [9, 32]], 3), kreuzschild(K, 0, 11, 8), re(K, -18, 18, 6, 6, F.ocker, { w: 1 }), re(K, 12, 18, 6, 6, F.ocker, { w: 1 }))
        return o.join("")
    }
    if (n === 3) {
        // Light from above, wipeable table
        o.push(roehre(R, -0.1, 1.0, 2.6), roehre(R, -0.1, 1.55, 2.6), lichtfall(R, -0.2, 1.3, R.H - 0.2, 2.5, 3.5, 0, "#FFF6C8", 0.62), lichtfall(R, -0.2, 1.3, R.H - 0.2, 1.7, 2.3, 0.1, "#FFFDEE", 0.5))
        o.push(arzneischrank(R, -2.2, 0.05, 1, { schluessel: true }), waschbecken(R, -1.3), sehtafel(R, -0.86, 1.5), kreuzschild(R.C(0.16, 2.02, 0.02), 0, 0, 20), uhr(R.C(0.66, 2.16), 0, 0, 13, "#B9C4C2"), gitter(R, -1.5, 2.24, 0.4, 0.3))
        o.push(vorhang(R, 0.95, 2.82, 0.16, { farbe: "#7FB0A4", zu: 0.4 }), bett(R, 1.95, 0.35, { l: 1.72, decke: "#7F9AB0" }))
        o.push(waschtisch(R, -0.2, 1.2, { l: 2.15 }))
        // Wheeled stool, scrubbing brush in the corner
        const S1 = R.C(1.62, 0, 2.0); o.push(fleck(R, 1.62, 2.0, 0.32, 0.4), S1.striche([[[-15, 3], [0, 9], [15, 3]], [[0, 9], [0, 36]]], 3.6), S1.punkt(-15, 2.6, 2.6), S1.punkt(15, 2.6, 2.6), S1.punkt(0, 1.6, 2.6), S1.teil([[-18, 36, 1], [-19, 43], [0, 46], [19, 43], [18, 36, 1], [0, 34]], "#B0563C", { glanz: 0.7 }))
        return o.join("")
    }
    if (n === 4) {
        // Two beds, between them the device that beeps, and the drip
        o.push(roehre(R, -1.35, 1.0, 1.9), roehre(R, 1.45, 1.0, 1.9), lichtfall(R, -1.35, 1.1, R.H - 0.2, 1.8, 2.5, 0, "#FFF9D8", 0.3), lichtfall(R, 1.45, 1.1, R.H - 0.2, 1.8, 2.5, 0, "#FFF9D8", 0.3))
        o.push(leitung(R, [[-1.72, 2.62], [2.86, 2.62]], { d: 0.06, farbe: "#C9D4D0" }), leitung(R, [[0.95, 1.85], [0.95, 2.62]], { d: 0.06, farbe: "#C9D4D0" }), leitung(R, [[-0.95, 1.85], [-0.95, 2.62]], { d: 0.06, farbe: "#C9D4D0" }))
        o.push(arzneischrank(R, -2.26, 0.05, 2, { h: 2.1, farbe: "#E3E4D6", tuer: "#D3D8CC" }), leselampe(R, -0.95, 1.92), leselampe(R, 0.95, 1.92), uhr(R.C(0.12, 2.22), 0, 0, 16, "#3F8A7E"), kreuzschild(R.C(1.62, 2.18, 0.02), 0, 0, 20))
        o.push(vorhang(R, 2.1, 2.84, 0.16, { farbe: "#E3C27A", zu: 0.86, rechts: true, h: 2.4 }))
        o.push(bett(R, 1.68, 0.62, { l: 1.95, decke: "#D9A85A", gestell: "#A9B6B8", rollen: true, kurve: true }), tropf(R, -0.4, 0.55, "#D9723C", [-1.1, 0.78, 1.6]))
        o.push(waechter(R, 0.2, 0.72, { gross: 1.3, piep: true }))
        o.push(bett(R, -1.22, 1.2, { l: 2.0, decke: "#4F9A8C", gestell: "#A9B6B8", rollen: true, kopf: 1, belegt: true, kurve: true }), R.linie([[-0.16, 0.98, 1.05], [-0.24, 0.8, 1.2], [-0.36, 0.72, 1.4], [-0.5, 0.78, 1.6]], 1.7, "#2F5F66"), topfpflanze(R.C(2.5, 0, 2.2), 0, 0, 62, { saat: 5 }))
        return o.join("")
    }
    // Operating room from Halmen, every piece still carries its number from dismantling
    o.push(leitung(R, [[-R.B, 2.86], [R.B, 2.86]], { d: 0.07, farbe: "#B9C4C2" }), leitung(R, [[2.78, 0.6], [2.78, 2.86]], { d: 0.08, farbe: "#C2873C" }), leitung(R, [[-1.52, 1.5], [-1.52, 2.86]], { d: 0.06, farbe: "#5E9AB0" }), leitung(R, [[-1.38, 1.5], [-1.38, 2.86]], { d: 0.06, farbe: "#C2873C" }))
    o.push(arzneischrank(R, -2.28, 0.05, 2, { h: 2.15, farbe: "#E9ECE2", tuer: "#D3DCD6", scheibe: "#8FC0C4", stuecknummer: true }), kreuzschild(R.C(-1.05, 2.36, 0.02), 0, 0, 20), uhr(R.C(2.3, 2.42), 0, 0, 15, "#3F8A7E"))
    // Light box with an X-ray of a hand
    const X = R.C(0.98, 1.5, 0.03); o.push(re(X, 0, 0, 104, 78, "#8FA0A0"), re(X, 5, 5, 45, 68, "#CFEFEC", { w: 1.4, tiefe: 0 }), re(X, 54, 5, 45, 68, "#CFEFEC", { w: 1.4, tiefe: 0 }), X.striche([[[28, 12], [28, 32]], [[22, 12], [22, 30]], ...[[14, 48, 12, 34], [20, 60, 19, 36], [27, 64, 26, 37], [34, 60, 33, 36], [42, 48, 36, 30]].map(([a, b, c, d]) => [[c, d], [a, b]])], 4, "#4F8F92"), X.striche([[[76, 66], [77, 14]], ...reihe(6, i => [[62 + i * 0.6, 58 - i * 8], [76, 61 - i * 8], [91 - i * 0.6, 58 - i * 8]])], 3.2, "#4F8F92"), marke(X, 96, -7, 2))
    // Surgical lamp: arm and dish with spotlights
    const la = [-0.05, 2.3, 1.3], LP = R.P(...la), O = R.C(...la, { gross: 1.3 }); o.push(beschnitten(R.rahmen, voll([[LP[0] - 46, LP[1] + 4], [LP[0] + 46, LP[1] + 4], R.P(1.25, 0.9, 1.3), R.P(-1.35, 0.9, 1.3)], "#FFFBE4", 0.6)))
    o.push(R.kiste({ x: 0.6, q: 1.2, y: R.H - 0.1, b: 0.34, h: 0.1, t: 0.3, farbe: "#A9B6B8" }), O.glied([[50, 55], [53, 38], [30, 32], [4, 17]], [6, 6, 6, 6], "#C9D4D2", { w: 1.7 }), O.kreis(53, 38, 4.6, "#8FA0A2", { w: 1.4 }), O.kreis(4, 18, 4.6, "#8FA0A2", { w: 1.4 }), O.teil([[-54, 0, 1], [-47, 12], [-20, 18], [20, 18], [47, 12], [54, 0, 1], [0, -7]], "#DCE6E2", { glanz: 0.8 }), ...[-38, -19, 0, 19, 38].map(a => O.kreis(a, 0.6 - (1 - Math.abs(a) / 40) * 2.4, 8, "#FFF3AE", { ry: 4.6, w: 1.4, tiefe: 0 })), O.strich([[0, -5], [0, -13]], 3), marke(O, 28, 9.6, 0))
    // Anaesthesia machine: gas cylinders, bellows, screen
    const nx = -1.32; o.push(fleck(R, nx, 1.0, 0.55, 0.5), R.rohr([nx - 0.3, 0, 0.55], [nx - 0.3, 1.2, 0.55], 0.09, { farbe: "#5E9AB0" }), R.rohr([nx - 0.12, 0, 0.55], [nx - 0.12, 1.2, 0.55], 0.09, { farbe: "#C2873C" }), R.kiste({ x: nx, q: 0.68, y: 0.06, b: 0.76, h: 0.74, t: 0.42, farbe: "#C6D6D0", auf: (E, i, [l, h]) => i ? "" : [0.06, 0.28, 0.5].map(v => linie(eckig([E(0.06, v), E(l - 0.06, v), E(l - 0.06, v + 0.18), E(0.06, v + 0.18)]), 1.2) + linie(linienzug([E(l * 0.4, v + 0.12), E(l * 0.6, v + 0.12)]), 2.4)).join("") }), ...[-0.32, 0.32].map(k => R.C(nx + k, 0.04, 1.1).kreis(0, 0, 4.6, F.stahldunkel, { w: 1.3 })))
    o.push(R.kiste({ x: nx, q: 0.7, y: 0.8, b: 0.74, h: 0.5, t: 0.36, farbe: "#8FB0AC", auf: (E, i, [l, h]) => {
        if (i) return ""; const p = [E(l * 0.05, h * 0.3), E(l * 0.66, h * 0.3), E(l * 0.66, h * 0.93), E(l * 0.05, h * 0.93)], z = [[0.05, 0.6], [0.16, 0.6], [0.21, 0.68], [0.26, 0.42], [0.32, 0.86], [0.38, 0.6], [0.66, 0.6]].map(([a, c]) => E(l * a, h * c))
        return voll(p, "#1F5F58") + linie(eckig(p), 1.6) + linie(eckig(z, false), 2, "#8CF0C8") + linie(eckig(reihe(12, k => E(l * (0.07 + k * 0.052), h * (0.4 + 0.03 * Math.sin(k * 1.6)))), false), 1.4, "#FFD98A") + [[0.76, 0.76], [0.9, 0.76], [0.76, 0.48], [0.9, 0.48]].map(([u, v], k) => form(kreisPfad(...E(l * u, h * v), 3.8), F.knochen) + linie(kreisPfad(...E(l * u, h * v), 3.8), 1.2) + linie(linienzug([E(l * u, h * v), E(l * (u + 0.02 + k * 0.008), h * (v + 0.07))]), 1.1, F.rot)).join("") + [0.1, 0.2, 0.3, 0.4, 0.5].map((u, k) => form(kreisPfad(...E(l * u, h * 0.15), 2.1), ["#6FBF5A", "#6FBF5A", "#E8B93A", "#5FD0C4", F.rot][k])).join("")
    } }), marke(R.C(nx + 0.27, 0.9, 1.07), 0, 0, 1))
    // Glass cylinder with concertina bellows on top
    const Gb = R.C(nx - 0.1, 1.3, 0.85); o.push(re(Gb, -13, 0, 26, 30, "#DDEEEA", { w: 1.6 }), re(Gb, -9, 1, 18, 17, "#4E5C60", { w: 1.2 }), Gb.striche([5, 9, 13].map(v => [[-9, v], [9, v]]), 1.2, F.stahlhell), re(Gb, -15, 30, 30, 4, "#8FA0A2", { w: 1.3 }))
    // Table
    const x = 0.14, q = 1.05
    o.push(fleck(R, x, q + 0.45, 1.2, 0.6), R.kiste({ x, q: q + 0.2, b: 0.9, h: 0.1, t: 0.5, farbe: "#7F9094" }), R.kiste({ x, q: q + 0.3, y: 0.1, b: 0.34, h: 0.66, t: 0.3, farbe: "#A9B6B8", auf: (E, i, [l, h]) => i ? "" : linie([0.2, 0.32, 0.44].map(v => linienzug([E(0, v), E(l, v)])).join(""), 1.2) }), R.kiste({ x, q, y: 0.76, b: 2.1, h: 0.07, t: 0.8, farbe: "#8FA0A2" }), R.kiste({ x, q: q + 0.02, y: 0.83, b: 2.06, h: 0.1, t: 0.76, farbe: "#4F9A94", deckel: "#74B8AE" }), R.C(x - 0.8, 0.93, q + 0.4).teil([[-18, 0], [-20, 7], [-10, 11], [8, 11], [17, 6], [15, 0]], "#E9F2EA"), R.kiste({ x: x + 0.45, q: q - 0.01, y: 0.84, b: 0.9, h: 0.11, t: 0.8, farbe: "#A9D6CC", deckel: "#C9EAE0" }))
    const TT = R.C(x + 0.45, 0, q + 0.82); o.push(TT.teil([[-46, 95, 1], [46, 95, 1], [47, 66], [30, 61], [10, 66], [-14, 60], [-32, 66], [-47, 63]], "#A9D6CC", { w: 1.8, tiefe: 5 }), TT.falten([[[-26, 93], [-28, 66], 0.05], [[2, 93], [0, 65], -0.05], [[28, 93], [31, 66], 0.05]], 1.2), ...[-38, -9].map(a => R.C(x, 0.79, q + 0.82).kreis(a - 40, 0, 4, "#5F7376", { w: 1.3 })), marke(R.C(x - 0.98, 0.78, q + 0.82), 10, 1.4, 1))
    // Breathing tube and mask on the pillow
    const h0 = R.P(nx + 0.02, 1.44, 0.9), h1 = R.P(x - 0.72, 1.08, q + 0.4), sch = `M${B0.n1(h0[0])} ${B0.n1(h0[1])}C${B0.n1(h0[0] + 22)} ${B0.n1(h0[1] - 22)} ${B0.n1(h1[0] - 4)} ${B0.n1(h1[1] - 26)} ${B0.n1(h1[0])} ${B0.n1(h1[1])}`
    o.push(linie(sch, 6), linie(sch, 3.4, "#7F9A9A"), `<path d="${sch}" fill="none" stroke="${F.tinte}" stroke-width="3.6" stroke-dasharray="1 3"/>`, R.C(x - 0.72, 1.0, q + 0.4).teil([[-8, 0, 1], [-5, 9], [5, 9], [8, 0, 1]], "#3E4C50", { w: 1.5 }))
    // Instrument table at the front right
    o.push(tropf(R, 1.45, 0.9, "#C9583C", [0.95, 0.98, 1.4]))
    o.push(fleck(R, 1.6, 2.1, 0.55, 0.4), ...[[-1, 0], [1, 0], [-1, 0.36], [1, 0.36]].map(([k, qq]) => R.kiste({ x: 1.6 + k * 0.4, q: 1.85 + qq, y: 0, b: 0.035, h: 0.82, t: 0.035, farbe: F.stahlhell, w: 1.3 })), ...[-0.4, 0.4].map(k => R.C(1.6 + k, 0.03, 2.24).kreis(0, 0, 4, F.stahldunkel, { w: 1.2 })), R.kiste({ x: 1.6, q: 1.83, y: 0.82, b: 0.9, h: 0.04, t: 0.44, farbe: "#B9C9C6", deckel: "#DCE8E4" }), R.kiste({ x: 1.6, q: 1.83, y: 0.3, b: 0.86, h: 0.03, t: 0.42, farbe: "#B9C9C6" }), besteckschale(R.C(1.42, 0.86, 2.02, { gross: 0.95 }), 0, 0), flasche(R.C(1.78, 0.86, 2.0), 0, 0, 27, "#A9713C"), glas(R.C(1.95, 0.86, 2.0), 0, 0, 13, 16, "#7FBF9A"), dose(R.C(1.42, 0.33, 2.0), 0, 0, 18, 18, "#D8D2BC"), dose(R.C(1.68, 0.33, 2.0), 0, 0, 14, 12, "#74B8AE"))
    // Practice skeleton with cap
    const G = R.C(2.42, 0, 1.1, { gross: 1.02 }), kn = F.knochen
    o.push(fleck(R, 2.42, 1.1, 0.3, 0.4), G.strich([[-14, 2], [0, 6], [14, 2]], 3), G.strich([[0, 4], [0, 180]], 2.4), G.glied([[-6, 84], [-8, 48], [-7, 14]], [5, 4, 3.4], kn, { w: 1.4 }), G.glied([[6, 84], [8, 48], [7, 14]], [5, 4, 3.4], kn, { w: 1.4 }), G.teil([[-13, 98], [-14, 88], [-5, 82], [0, 87], [5, 82], [14, 88], [13, 98], [0, 93]], kn, { w: 1.5 }), G.glied([[0, 94], [0, 146]], [4, 4], kn, { w: 1.3 }), ...reihe(5, i => G.strich([[-13 + i * 0.6, 134 - i * 7], [0, 139 - i * 7], [13 - i * 0.6, 134 - i * 7]], 4.4) + G.strich([[-13 + i * 0.6, 134 - i * 7], [0, 139 - i * 7], [13 - i * 0.6, 134 - i * 7]], 2, kn)), G.glied([[-15, 144], [-20, 116], [-17, 88]], [4, 3.4, 3], kn, { w: 1.3 }), G.glied([[15, 144], [20, 116], [18, 88]], [4, 3.4, 3], kn, { w: 1.3 }), G.strich([[-15, 145], [15, 145]], 3.4), G.teil([[-10, 160], [-11, 171], [-5, 178], [5, 178], [11, 171], [10, 160], [6, 157], [5, 151, 1], [-5, 151, 1], [-6, 157]], kn, { w: 1.6 }), G.punkt(-4, 165, 2.6), G.punkt(4, 165, 2.6), G.teil([[-13, 170, 1], [-11, 181], [0, 187], [11, 181], [13, 170, 1], [0, 173]], F.rot, { w: 1.6 }), G.kreis(0, 188, 4, F.ockerhell, { w: 1.3 }))
    return o.join("")
}

// ---- Research station

// Radio set: box with dial, knobs, loudspeaker. (x, y, q) bottom centre
const funkgeraet = (R, x, y, q, { an = true, b = 0.95, h = 0.55 } = {}) => R.kiste({ x, q, y, b, h, t: 0.36, farbe: an ? "#7C6A4E" : "#8A8270", auf: (E, i, [l, hh]) => {
    if (i) return ""; const a = [E(l * 0.06, hh * 0.12), E(l * 0.36, hh * 0.12), E(l * 0.36, hh * 0.88), E(l * 0.06, hh * 0.88)], s = [E(l * 0.42, hh * 0.56), E(l * 0.94, hh * 0.56), E(l * 0.94, hh * 0.86), E(l * 0.42, hh * 0.86)]; let t = ""
    for (let k = 1; k < 7; k++) t += linienzug([E(l * 0.08, hh * (0.12 + k * 0.108)), E(l * 0.34, hh * (0.12 + k * 0.108))]); let z = ""; for (let k = 0; k < 12; k++) z += linienzug([E(l * (0.45 + k * 0.042), hh * 0.8), E(l * (0.45 + k * 0.042), hh * (k % 3 ? 0.73 : 0.68))])
    return voll(a, "#C9B98C") + linie(eckig(a) + t, 1.4) + voll(s, an ? "#FFC96A" : "#A9AA98") + linie(eckig(s), 1.6) + linie(z, 1) + linie(linienzug([E(l * 0.74, hh * 0.58), E(l * 0.74, hh * 0.84)]), 1.7, F.rot) + [0.5, 0.66, 0.82].map((u, k) => form(kreisPfad(...E(l * u, hh * 0.3), k === 1 ? 6.4 : 4.6), "#3E3A34") + linie(linienzug([E(l * u, hh * 0.3), E(l * u + 0.03, hh * 0.4)]), 1.6, F.papier)).join("")
} })
const kopfhoerer = (B, x, y) => B.strich([[x - 11, y + 4], [x - 10, y + 18], [x, y + 23], [x + 10, y + 18], [x + 11, y + 4]], 3.6) + B.teil([[x - 15, y], [x - 15, y + 11], [x - 8, y + 11], [x - 8, y]], "#5E4634", { w: 1.5 }) + B.teil([[x + 15, y], [x + 15, y + 11], [x + 8, y + 11], [x + 8, y]], "#5E4634", { w: 1.5 })
// Blackboard: lower left corner in metres. n: 0 two lines "More tomorrow", 1 only questions, 2 sketch and waves, 3 plus the calculation
function tafel(R, x, y, b, h, n) {
    const B = R.C(x, y, 0.03), w = b * 100, v = h * 100, k = "#EDEBD8", o = [re(B, 0, 0, w, v, "#8E6A46"), re(B, 4, 4, w - 8, v - 8, n ? "#3F6257" : "#5A6A62", { tiefe: 3, w: 1.6 }), re(B, 4, -4, w - 8, 5, "#A67A48", { w: 1.4 })], z = (l, ww = 1.5, oo) => B.striche(l, ww, k, oo)
    if (n === 0) return o.join("") + z([[[14, v - 24], [22, v - 34], [26, v - 20], [31, v - 32], [38, v - 22], [44, v - 30], [52, v - 26]], [[60, v - 24], [66, v - 33], [74, v - 24], [80, v - 32], [88, v - 25], [96, v - 28]], [[16, v - 42], [92, v - 45]]], 1.8, 0.95) + voll(klecks(zufall(3), ...B.P(w * 0.62, v * 0.32), w * 0.17, v * 0.1, 0.2), "#7F8F86", 0.5)
    // Chalk, sponge and dust on the ledge
    o.push(voll([B.P(8, 8), B.P(w - 8, 8), B.P(w - 8, 13), B.P(8, 11)], "#A9B8AC", 0.45), re(B, w * 0.6, 0.6, 9, 3.4, "#FFFDF2", { w: 1.1, tiefe: 0 }), re(B, w * 0.6 + 12, 0.6, 6, 3.4, "#F0C96A", { w: 1.1, tiefe: 0 }), re(B, w * 0.6 + 21, 0.6, 7, 3.4, "#E8A08A", { w: 1.1, tiefe: 0 }), re(B, w * 0.18, 0.6, 17, 6.4, "#C9A24A", { w: 1.3 }), re(B, w * 0.18, 5, 17, 2.4, "#7C5A3C", { w: 1, tiefe: 0 }), ...[[7, 7], [w - 7, 7], [7, v - 7], [w - 7, v - 7]].map(([a, c]) => B.punkt(a, c - (c > 50 ? -5 : 5), 1)))
    // Pylon
    o.push(z([[[24, 14], [30, 40], [30, 58]], [[42, 14], [36, 40], [36, 58]], [[30, 58], [26, 64], [26, 82]], [[36, 58], [40, 64], [40, 82]], [[27, 26], [39, 26]], [[29, 40], [37, 40]]], 1.7))
    if (n === 1) {
        const frage = (a, c, g, ww) => z([[[a - 8 * g, c + 14 * g], [a - 5 * g, c + 22 * g], [a + 2 * g, c + 24 * g], [a + 8 * g, c + 18 * g], [a + 5 * g, c + 10 * g], [a, c + 5 * g], [a, c - 1 * g]]], ww) + B.punkt(a, c - 7.4 * g, 1.8 * g, k)
        o.push(frage(w * 0.52, v * 0.44, 1.7, 3), frage(w * 0.74, v * 0.6, 0.9, 2.2), frage(w * 0.88, v * 0.4, 1.15, 2.4), z([[[48, 64], [58, 62]], [[w * 0.44, 18], [w * 0.68, 19]], [[w * 0.72, 18], [w * 0.8, 19]]], 1.6)); return o.join("")
    }
    o.push(linie([10, 17, 24].map(q => { const p = B.P(33, 72); return `M${p[0] + q * B.s * 0.5} ${p[1] - q * B.s}A${q * B.s} ${q * B.s} 0 0 1 ${p[0] + q * B.s * 0.5} ${p[1] + q * B.s}` }).join(""), 1.4, F.ockerhell), z([reihe(26, i => [w * 0.44 + i * w * 0.018, v * 0.68 + Math.sin(i * 0.75) * 11])], 1.7), z([[[w * 0.42, v * 0.68], [w * 0.92, v * 0.68]]], 1.3))
    if (n === 2) { o.push(z([[[w * 0.44, v * 0.4], [w * 0.7, v * 0.41]], [[w * 0.44, v * 0.28], [w * 0.62, v * 0.28]]], 1.5), voll(klecks(zufall(3), ...B.P(w * 0.8, v * 0.3), w * 0.1, v * 0.09, 0.2), "#7F968A", 0.5)); return o.join("") }
    o.push(z([[[w * 0.44, v * 0.42], [w * 0.52, v * 0.42]], [[w * 0.48, v * 0.46], [w * 0.48, v * 0.38]], [[w * 0.56, v * 0.46], [w * 0.62, v * 0.38]], [[w * 0.62, v * 0.46], [w * 0.56, v * 0.38]], [[w * 0.67, v * 0.44], [w * 0.74, v * 0.44]], [[w * 0.67, v * 0.4], [w * 0.74, v * 0.4]], [[w * 0.44, v * 0.24], [w * 0.7, v * 0.25]], [[w * 0.44, v * 0.14], [w * 0.6, v * 0.14]]], 1.5), linie(kreisPfad(...B.P(w * 0.83, v * 0.42), 8 * B.s * 1.4), 1.7, "#E8A08A"))
    return o.join("")
}
function mikroskop(B, x, y, g = 1) {
    const D = l => l.map(p => [x + p[0] * g, y + p[1] * g, ...p.slice(2)]), ok = B.P(...D([[6.4, 55]])[0]), r = 4.6 * g * B.s
    return B.teil(D([[-17, 0, 1], [-17, 3], [-10, 5], [13, 5], [16, 3], [16, 0, 1]]), "#4E5C60", { glanz: 0.6 }) + B.glied(D([[9, 3], [15, 20], [6, 36]]), [6 * g, 6 * g, 6 * g], "#5E7074", { w: 1.6 }) + B.kreis(...D([[-5, 8.4]])[0], 3.4 * g, "#DDEBEA", { ry: 2.4 * g, w: 1.2, tiefe: 0 }) + re(B, x - 14 * g, y + 13 * g, 24 * g, 3 * g, "#3E4A4E", { w: 1.4 }) + re(B, x - 11 * g, y + 16 * g, 12 * g, 1.4 * g, "#CFE8E6", { w: 0.9, tiefe: 0 })
        + B.glied(D([[-4.4, 18], [-3, 25]]), [4.4 * g, 5.4 * g], "#B4C0C2", { w: 1.3 }) + B.glied(D([[-3, 25], [3.4, 46]]), [8 * g, 8.4 * g], "#C9A24A", { w: 1.7, glanz: 0.8 }) + B.striche([D([[-5.4, 30], [1.6, 27.6]]), D([[-1.6, 43], [5.8, 40.6]])], 1.1) + B.glied(D([[3.4, 46], [5.6, 52.6]]), [6 * g, 6 * g], "#4E5C60", { w: 1.5 }) + B.kreis(...D([[13, 20]])[0], 4.6 * g, F.stahlhell, { w: 1.3 }) + B.kreis(...D([[13, 20]])[0], 1.8 * g, "#7F9094", { w: 0.9, tiefe: 0 }) + B.kreis(...D([[8.6, 33]])[0], 3 * g, F.stahlhell, { w: 1.2 })
        // Lens with a crack
        + form(kreisPfad(ok[0], ok[1], r, r * 0.62), "#D6F0EE") + linie(kreisPfad(ok[0], ok[1], r, r * 0.62), 1.5) + linie(linienzug([[ok[0] - r * 0.7, ok[1] - r * 0.3], [ok[0] - r * 0.1, ok[1] - r * 0.02], [ok[0] + r * 0.1, ok[1] - r * 0.24], [ok[0] + r * 0.7, ok[1] + r * 0.3]]) + linienzug([[ok[0] - r * 0.1, ok[1]], [ok[0] - r * 0.2, ok[1] + r * 0.5]]), 1)
}
// Sheet with a drawing of the view through the microscope. The same crack runs across every picture
function praeparat(B, x, y, g, art) {
    const r = zufall(art * 7 + 3), m = [x + g / 2, y + g * 0.54], R0 = g * 0.38, c = B.P(...m), s = B.s, o = [re(B, x, y, g, g * 1.06, F.papier, { w: 1.4, tiefe: 1.2 }), form(kreisPfad(...c, R0 * s), ["#D3E6C6", "#F0D9B0", "#CFE3E6"][art % 3])], f = [["#7E9E4A", "#54743A"], ["#C2603C", "#8E3A26"], ["#5E93A6", "#33606E"]][art % 3]
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R0 * 0.78, u = c[0] + Math.cos(a) * d * s, v = c[1] + Math.sin(a) * d * s, q = R0 * s * r.von(0.12, 0.22); if (art % 3 === 1) o.push(linie(eckig([[u - q * 1.4, v + q * 0.5], [u, v - q * 0.5], [u + q * 1.4, v + q * 0.4]], false), 2.6, f[0])); else o.push(form(kreisPfad(u, v, q, q * (art % 3 ? 1 : 0.7)), f[0]), linie(kreisPfad(u, v, q, q * (art % 3 ? 1 : 0.7)), 0.8), form(kreisPfad(u, v, q * 0.34), f[1])) }
    const S = (a, b) => [c[0] + a * R0 * s, c[1] + b * R0 * s]
    o.push(linie(kreisPfad(...c, R0 * s), 1.8), linie(linienzug([S(0.42, -0.9), S(0.2, -0.46), S(0.44, -0.3), S(0.02, 0.06), S(0.2, 0.3), S(-0.12, 0.62)]) + linienzug([S(0.2, -0.46), S(-0.2, -0.36), S(-0.42, -0.52)]) + linienzug([S(0.44, -0.3), S(0.72, -0.1)]) + linienzug([S(0.02, 0.06), S(-0.4, 0.12)]) + linienzug([S(0.2, 0.3), S(0.5, 0.42)]), 1.8), B.striche([[[x + g * 0.16, y + g * 0.07], [x + g * 0.7, y + g * 0.07]]], 1), B.punkt(x + g / 2, y + g * 1.01, 1.6, F.rot))
    return o.join("")
}
const mikroschale = (R, x, y, q) => { const B = R.C(x, y, q); return B.kreis(0, 2, 9, "#D6E8E0", { ry: 3, w: 1.4, tiefe: 0 }) + B.kreis(0, 2, 5, "#8FB04A", { ry: 1.7, w: 0.9, tiefe: 0 }) + B.kreis(22, 2, 9, "#D6E8E0", { ry: 3, w: 1.4, tiefe: 0 }) + B.kreis(22, 2, 4, "#C9583C", { ry: 1.4, w: 0.9, tiefe: 0 }) }
// Book without a cover: yellow page edge, open spine with red binding threads
const nacktbuch = (B, x, y, b, h) => re(B, x - b / 2, y, b, h, "#EFE4C6", { w: 1.6, tiefe: 1.4, strich: 0.2 }) + B.striche(reihe(3, i => [[x - b / 2 + 7, y + h * (0.25 + i * 0.25)], [x + b / 2 - 1 - i % 2 * 4, y + h * (0.27 + i * 0.25)]]), 0.8, "#8A7C60") + re(B, x - b / 2 - 1, y, 6, h, "#CDB98C", { w: 1.4, tiefe: 1 }) + B.striche(reihe(3, i => [[x - b / 2 - 0.6, y + h * (0.24 + i * 0.26)], [x - b / 2 + 4.6, y + h * (0.24 + i * 0.26)]]), 1.7, F.rot)
// Open book on a tabletop
function aufgeschlagen(R, x, y, q, b = 0.56, t = 0.36) {
    const li = [R.P(x - b / 2, y + 0.02, q), R.P(x - b * 0.2, y + 0.07, q), R.P(x, y + 0.03, q), R.P(x, y + 0.03, q + t), R.P(x - b * 0.2, y + 0.07, q + t), R.P(x - b / 2, y + 0.02, q + t)], rr = [R.P(x + b / 2, y + 0.02, q), R.P(x + b * 0.2, y + 0.07, q), R.P(x, y + 0.03, q), R.P(x, y + 0.03, q + t), R.P(x + b * 0.2, y + 0.07, q + t), R.P(x + b / 2, y + 0.02, q + t)], kante = [li[5], li[4], li[3], rr[4], rr[5]], tief = kante.map(p => [p[0], p[1] + 5]).reverse()
    const z = (k, i) => linienzug([R.P(x + k * b * 0.08, y + 0.05, q + 0.06 + i * 0.075), R.P(x + k * b * (0.42 - i % 2 * 0.08), y + 0.04, q + 0.06 + i * 0.075)])
    return voll(kante.concat(tief), "#C9B98F") + linie(eckig(kante.concat(tief)), 1.4) + voll(li, "#F6EED6") + voll(rr, "#FFFAE6") + linie(eckig(li) + eckig(rr), 1.6) + linie(reihe(4, i => z(-1, i) + z(1, i)).join(""), 1, "#5A5248", 0.9)
}
// Desk lamp, foot at (x, y, q), head to the left (k = -1) or right
const tischlampe = (R, x, y, q, k = 1, farbe = "#3F7F78") => { const B = R.C(x, y, q, { k, gross: 1.15 }); return voll([B.P(20, 34), B.P(34, 34), B.P(52, 0), B.P(6, 0)], "#FFF1B8", 0.6) + B.teil([[-9, 0, 1], [-8, 4], [8, 4], [9, 0, 1]], farbe, { w: 1.5 }) + B.strich([[0, 4], [-7, 24], [12, 44]], 3.6) + B.strich([[0, 4], [-7, 24], [12, 44]], 1.4, F.stahlhell) + B.kreis(-7, 24, 2.4, F.ocker, { w: 1.1 }) + B.teil([[10, 47, 1], [20, 49], [38, 34, 1], [16, 32, 1]], farbe, { w: 1.7, glanz: 0.6 }) + B.kreis(27, 33, 5, "#FFF6CF", { ry: 2, w: 1.1, tiefe: 0 }) }
// Table with four legs
const tisch = (R, x, q, b, { t = 0.92, farbe = "#A67A48", deckel = "#BE9058", bein = "#8E6A46" } = {}) => fleck(R, x, q + t * 0.8, b * 0.56, 0.7) + [-1, 1].map(k => R.kiste({ x: x + k * (b / 2 - 0.1), q: q + 0.08, b: 0.08, h: 0.76, t: 0.08, farbe: dunkler(bein, 0.12) })).join("") + [-1, 1].map(k => R.kiste({ x: x + k * (b / 2 - 0.1), q: q + t - 0.12, b: 0.09, h: 0.76, t: 0.08, farbe: bein })).join("") + R.kiste({ x, q: q + t - 0.1, y: 0.64, b: b - 0.24, h: 0.11, t: 0.03, farbe: bein, w: 1.4 }) + R.kiste({ x, q, y: 0.76, b, h: 0.07, t, farbe, deckel, auf: (E, i, [l, h]) => i === 4 ? linie([0.26, 0.5, 0.74].map(v => linienzug([E(0.02, h * v), E(l - 0.02, h * v)])).join(""), 0.9, F.tinte, 0.55) + form([0.13, 0.37, 0.62, 0.87].flatMap(v => [0.06, l - 0.06].map(u => kreisPfad(...E(u, h * v), 1))).join(""), F.tinte, 0.7) : "" })
// Chair from behind, art: "holz" | "dreh". jacke: hangs over the backrest
function stuhl(R, x, q, { art = "holz", farbe = "#A2482C", jacke = null } = {}) {
    const S = R.C(x, 0, q, { gross: 1.05 }), o = [fleck(R, x, q, 0.35, 0.5)]
    if (art === "holz") o.push(S.striche([[[-18, 0], [-17, 46]], [[18, 0], [17, 46]], [[-17, 46], [-18, 96]], [[17, 46], [18, 96]], [[-17, 20], [17, 20]]], 4.4), S.striche([[[-18, 0], [-17, 46]], [[18, 0], [17, 46]], [[-17, 46], [-18, 96]], [[17, 46], [18, 96]], [[-17, 20], [17, 20]]], 1.6, "#B98A58"), S.eck([[-20, 44], [20, 44], [18, 50], [-18, 50]], "#A67A48"), S.eck([[-20, 82], [20, 82], [20, 96], [-20, 96]], "#8E6A46"), S.eck([[-18, 64], [18, 64], [18, 71], [-18, 71]], "#8E6A46", { w: 1.5 }))
    else o.push(S.striche([[[-16, 4], [0, 8], [16, 4]], [[0, 8], [0, 44]]], 4.4), S.kreis(-16, 3, 3, F.stahldunkel, { w: 1.2 }), S.kreis(16, 3, 3, F.stahldunkel, { w: 1.2 }), S.kreis(1, 1.6, 3, F.stahldunkel, { w: 1.2 }), S.teil([[-20, 44, 1], [-21, 51], [0, 54], [21, 51], [20, 44, 1]], farbe), S.strich([[0, 50], [2, 66]], 3.6), S.teil([[-18, 66, 1], [-20, 92], [0, 96], [20, 92], [18, 66, 1], [0, 63]], farbe, { glanz: 0.6 }), S.strich([[-14, 70], [-15.4, 90], [0, 93], [15.4, 90], [14, 70]], 0.9))
    if (jacke) o.push(S.teil([[-22, 98, 1], [22, 99, 1], [24, 80], [20, 60], [14, 66], [4, 58], [-8, 66], [-20, 60], [-24, 80]], jacke, { w: 1.8 }), S.falten([[[-10, 96], [-12, 66], 0.05], [[8, 97], [9, 63], -0.05]], 1.3))
    return o.join("")
}
// Crate with rolled maps
const rollenkiste = (R, x, q) => { const B = R.C(x, 0.5, q + 0.3); return kiste3(R, { x, q, b: 0.75, h: 0.5, t: 0.5, art: "karton" }) + B.glied([[-20, 0], [-24, 40]], [7, 7], F.papier, { w: 1.4 }) + B.glied([[-6, 0], [-4, 48]], [7, 7], "#DCCB9C", { w: 1.4 }) + B.glied([[10, 0], [16, 38]], [7, 7], "#A9C4C8", { w: 1.4 }) + B.striche([[[-26, 34], [-20, 34]], [[-7, 40], [-1, 40]], [[12, 32], [18, 31]]], 1.6, F.rot) + re(R.C(x, 0.44, q + 0.5), -36, 0, 72, 8, "#CDB488", { w: 1.6 }) }
// Round gauge: centre (x, y), radius r in centimetres, pointer in degrees (0 = top)
const messuhr = (B, x, y, r, g, { rand = "#46555D", blatt = F.knochen, lampe = null, lob = false } = {}) => B.kreis(x, y, r, rand, { w: 1.8, glanz: 0.6 }) + B.kreis(x, y, r * 0.82, lob ? "#FFF3B0" : blatt, { w: 1.1, tiefe: 0, strich: 0, korn: false }) + linie(eckig(reihe(13, i => { const a = (-120 + i * 20) * Math.PI / 180; return B.P(x + Math.sin(a) * r * 0.66, y + Math.cos(a) * r * 0.66) }), false), 0.9) + B.striche(reihe(9, i => { const a = (-120 + i * 30) * Math.PI / 180; return [[x + Math.sin(a) * r * 0.5, y + Math.cos(a) * r * 0.5], [x + Math.sin(a) * r * 0.66, y + Math.cos(a) * r * 0.66]] }), 1.1) + B.striche([[[x - Math.sin(g * Math.PI / 180) * r * 0.16, y - Math.cos(g * Math.PI / 180) * r * 0.16], [x + Math.sin(g * Math.PI / 180) * r * 0.62, y + Math.cos(g * Math.PI / 180) * r * 0.62]]], 2.6, F.rot) + B.punkt(x, y, r * 0.1) + B.striche([[[x - r * 0.22, y - r * 0.5], [x + r * 0.22, y - r * 0.5]]], 1) + (lampe ? B.kreis(x, y - r - 5.4, 3, lampe, { w: 1.2, tiefe: 0 }) : "")
// Tape recorder
const tonband = (R, x, y, q, b = 0.74, h = 0.5) => R.kiste({ x, q, y, b, h, t: 0.34, farbe: "#8FA39C", auf: (E, i, [l, hh]) => i ? "" : [0.27, 0.73].map(u => form(kreisPfad(...E(l * u, hh * 0.6), 11), "#5E4634") + linie(kreisPfad(...E(l * u, hh * 0.6), 11), 1.6) + form(kreisPfad(...E(l * u, hh * 0.6), 4.4), F.papier) + linie(kreisPfad(...E(l * u, hh * 0.6), 4.4) + [0, 2.1, 4.2].map(g => { const p = E(l * u, hh * 0.6); return linienzug([[p[0] + Math.cos(g) * 4.4, p[1] + Math.sin(g) * 4.4], [p[0] + Math.cos(g) * 11, p[1] + Math.sin(g) * 11]]) }).join(""), 1.1)).join("") + [0.3, 0.42, 0.54, 0.66].map((u, k) => voll([E(l * u, hh * 0.08), E(l * (u + 0.08), hh * 0.08), E(l * (u + 0.08), hh * 0.2), E(l * u, hh * 0.2)], k ? F.papier : F.rot)).join("") })
// Anechoic chamber: thick wall, wedges inside, glass at the front. In it only an armchair and a lamp
function kammer(R, kx, kb, { q = 0.15, t = 1.15, h = 2.38, farbe = "#6E7F82" } = {}) {
    const o = [], v = q + t, m = Math.round(kb * 4.1), k = 9
    o.push(fleck(R, kx, v + 0.12, kb * 0.6, 0.7), R.kiste({ x: kx, q, b: kb, h, t, farbe, auf: (E, i, [l, hh]) => {
        if (i) return ""; const a = 0.13, b = l - 0.13, c = 0.2, d = hh - 0.17, p = [E(a, c), E(b, c), E(b, d), E(a, d)]; let s = voll(p, "#D2AC68"), dun = [], ink = ""; const bw = (b - a) / m, bh = (d - c) / k
        for (let x = 0; x < m; x++) for (let y = 0; y < k; y++) { const u = a + x * bw, w = c + y * bh; if ((x + y) % 2) { dun.push([E(u, w), E(u + bw, w), E(u + bw / 2, w + bh / 2)], [E(u + bw, w), E(u + bw, w + bh), E(u + bw / 2, w + bh / 2)]); ink += linienzug([E(u, w), E(u + bw, w + bh)]) + linienzug([E(u, w + bh), E(u + bw, w)]) } else { dun.push([E(u, w), E(u + bw, w), E(u + bw, w + bh * 0.45), E(u, w + bh * 0.45)]); ink += linienzug([E(u, w + bh * 0.45), E(u + bw, w + bh * 0.45)]) } ink += eckig([E(u, w), E(u + bw, w), E(u + bw, w + bh), E(u, w + bh)]) }
        // Floor of the chamber, light cone of the lamp in it
        const bo = [E(a, c), E(b, c), E(b - 0.16, c + 0.14), E(a + 0.16, c + 0.14)]
        return s + voll(dun, "#A17C44") + linie(ink, 0.9, F.tinte, 0.6) + voll([E(l / 2 - 0.07, d - 0.24), E(l / 2 + 0.07, d - 0.24), E(l / 2 + 0.6, c), E(l / 2 - 0.6, c)], "#FFF0B4", 0.62) + voll(bo, "#8C6E46") + linie(eckig(bo), 1.3) + linie(eckig(p), 2.2) + linie(eckig([E(0.05, 0.08), E(l - 0.05, 0.08), E(l - 0.05, hh - 0.06), E(0.05, hh - 0.06)]), 1, F.tinte, 0.7) + form([0.12, 0.5, 0.88].flatMap(z => [0.035, l - 0.035].map(u => kreisPfad(...E(u, hh * z), 1.5))).concat([0.25, 0.5, 0.75].map(u => kreisPfad(...E(l * u, hh - 0.03), 1.5))).join(""), F.tinte)
    } }))
    const C = R.C(kx, 0.24, v + 0.01), S = R.C(kx, 0.27, v + 0.01, { gross: 1.02 })
    o.push(C.strich([[0, 197], [0, 183]], 1.8), C.teil([[-11, 172, 1], [-6, 180], [6, 180], [11, 172, 1]], "#3F7F78", { w: 1.6 }), C.kreis(0, 172, 4.6, "#FFF6CF", { ry: 2.4, w: 1.1, tiefe: 0 }))
    // Armchair from the front
    const f = "#B0503A"
    o.push(voll(klecks(zufall(5), ...S.P(0, 1), 42 * S.s, 6 * S.s, 0.1, 14), F.tinte, 0.3), S.glied([[-24, 7], [-25, 0]], [4, 3], "#5E4634", { w: 1.4 }), S.glied([[24, 7], [25, 0]], [4, 3], "#5E4634", { w: 1.4 }), S.teil([[-26, 30, 1], [-28, 66], [-22, 86], [0, 91], [22, 86], [28, 66], [26, 30, 1]], f, { glanz: 0.6 }), S.falten([[[-9, 84], [-10, 44], 0.03], [[9, 84], [10, 44], -0.03]], 1.4), ...[[-10, 72], [10, 72], [0, 60]].map(([a, b]) => S.punkt(a, b, 1.3)), S.teil([[-25, 24, 1], [-25, 36], [0, 40], [25, 36], [25, 24, 1]], heller(f, 0.12), { w: 1.8 }), S.eck([[-26, 6], [26, 6], [26, 25], [-26, 25]], f), S.teil([[-38, 6, 1], [-39, 40], [-33, 47], [-26, 44], [-25, 6, 1]], heller(f, 0.08)), S.teil([[38, 6, 1], [39, 40], [33, 47], [26, 44], [25, 6, 1]], dunkler(f, 0.06)), S.eck([[-9, 40], [8, 43], [10, 37], [-7, 34]], F.papier, { w: 1.3, tiefe: 0 }), S.strich([[10, 44], [18, 37]], 2, F.ocker))
    const gl = [R.P(kx - kb / 2 + 0.12, 0.2, v + 0.02), R.P(kx + kb / 2 - 0.12, 0.2, v + 0.02), R.P(kx + kb / 2 - 0.12, h - 0.17, v + 0.02), R.P(kx - kb / 2 + 0.12, h - 0.17, v + 0.02)], hin = (u, w) => B0.auf2(B0.auf2(gl[0], gl[1], u), B0.auf2(gl[3], gl[2], u), w)
    o.push(voll([hin(0.05, 0.02), hin(0.15, 0.02), hin(0.33, 0.98), hin(0.2, 0.98)], "#FFFFFF", 0.32), voll([hin(0.74, 0.02), hin(0.79, 0.02), hin(0.97, 0.98), hin(0.91, 0.98)], "#FFFFFF", 0.32), linie(eckig(gl), 2.4), linie(eckig([hin(0.02, 0.012), hin(0.98, 0.012), hin(0.98, 0.988), hin(0.02, 0.988)]), 1, "#E9F2EA", 0.8))
    // Latch and lamp above the door
    const V = R.C(kx - kb / 2 + 0.08, 1.16, v + 0.04); o.push(handrad(V, 0, 0, 11, F.ocker), R.C(kx, h - 0.075, v + 0.02).kreis(0, 0, 4.6, "#8FE08A", { w: 1.5, tiefe: 0 }))
    return o.join("")
}

const FORSCHUNG = [
    { wand: "#A6A898", sockel: "#7C7462", sockelArt: "bretter", sockelH: 0.9, boden: "#8F826C", bodenArt: "bretter", alt: 1, hell: 0.3, saat: 41 },
    { wand: "#B3B69E", sockel: "#83694C", sockelArt: "bretter", sockelH: 0.9, boden: "#9A7B57", bodenArt: "bretter", alt: 0.55, hell: 0.3, saat: 42 },
    { wand: "#BEC6A8", sockel: "#8A6A48", sockelArt: "bretter", sockelH: 0.9, boden: "#A6825A", bodenArt: "bretter", alt: 0.3, saat: 42 },
    { wand: "#AECABA", sockel: "#7E6146", sockelArt: "bretter", sockelH: 0.9, boden: "#AD875C", bodenArt: "bretter", alt: 0.18, saat: 43 },
    { wand: "#C3D8C6", sockel: "#5C8F86", sockelArt: "glatt", sockelH: 0.9, leiste: "#C2873C", boden: "#B9955F", bodenArt: "bretter", alt: 0.1, saat: 43 },
    { wand: "#A6CCC4", sockel: "#3F6C70", sockelArt: "glatt", sockelH: 0.9, leiste: "#C2873C", boden: "#B5AFA0", bodenArt: "kacheln", bodenZwei: "#8FA6A0", alt: 0.06, saat: 44 }
]
export function forschung(R, n) {
    const o = []
    o.push(schale(R, FORSCHUNG[n]))
    // The cable from the radio mast comes out of the ceiling here
    const xK = -0.2
    if (n === 0) {
        o.push(tafel(R, -2.2, 1.35, 1.5, 0.95, 0), strippe(R, [[xK, R.H, 0.3], [0.5, 1.3, 0.5]], 2.2, F.tinte, 0.02))
        o.push(fleck(R, 0.7, 0.9, 0.7, 0.6), kiste3(R, { x: 0.7, q: 0.3, b: 0.9, h: 0.62, t: 0.55, saat: 3, farbe: "#9C8562" }), funkgeraet(R, 0.7, 0.62, 0.38, { an: false }), voll(klecks(zufall(8), ...R.P(0.72, 1.2, 0.6), 26, 4, 0.2), "#D8D4C2", 0.7))
        // Cobwebs, fallen chair, paper
        o.push(linie([[0, 26], [16, 22], [30, 8]].map(([a, b]) => { const p = R.P(R.B, R.H, 0); return linienzug([p, [p[0] - a - 4, p[1] + b + 8]]) }).join("") + [12, 22].map(s => { const p = R.P(R.B, R.H, 0); return `M${p[0] - 4} ${p[1] + s + 4}Q${p[0] - s * 0.5} ${p[1] + s * 0.6} ${p[0] - s - 6} ${p[1] + 6}` }).join(""), 1.1, "#F1EFE2"))
        const S1 = R.C(-0.9, 0, 1.7); o.push(fleck(R, -0.8, 1.7, 0.6, 0.5), S1.striche([[[-30, 2], [12, 10]], [[-30, 24], [12, 30]], [[12, 6], [10, 34]]], 4), S1.teil([[8, 2, 1], [16, 3, 1], [18, 40, 1], [10, 40, 1]], "#9A7147"), S1.striche([[[17, 36], [48, 40]], [[17, 6], [46, 4]], [[30, 5], [32, 38]], [[40, 4], [42, 39]]], 3.4))
        for (const [x, q, d] of [[0.1, 1.7, 0.1], [1.5, 1.6, -0.3], [2.0, 2.2, 0.3]]) { const p = R.P(x, 0, q); o.push(voll([[p[0] - 13, p[1] + 3 + d * 6], [p[0] + 9, p[1] - 4], [p[0] + 15, p[1] + 2], [p[0] - 7, p[1] + 9 + d * 6]], F.papier), linie(eckig([[p[0] - 13, p[1] + 3 + d * 6], [p[0] + 9, p[1] - 4], [p[0] + 15, p[1] + 2], [p[0] - 7, p[1] + 9 + d * 6]]), 1.2)) }
        return o.join("")
    }
    if (n === 1) {
        // Blackboard, chalk, three books without covers and a table. Nothing more
        o.push(putzloch(R, 1.35, 2.2, 0.7, 0.46, 14), putzloch(R, 2.6, 1.3, 0.36, 0.42, 16), tafel(R, -2.45, 1.3, 1.75, 1.15, 1))
        o.push(beschnitten(R.rahmen, form(kreisPfad(...R.P(0.98, 1.08, 0), 78, 50), "#FFE9A6", 0.34) + form(kreisPfad(...R.P(0.98, 1.08, 0), 44, 32), "#FFF3C8", 0.5)), pfuetze(R, 0.4, 1.5, 1.7, 1.5, "#FFE9A6", 0.34), strippe(R, [[xK, R.H, 0.2], [0.9, 2.5, 0.2], [2.05, 1.16, 0.4]], 2.4, "#A2482C", 0.05), fleck(R, 2.1, 0.8, 0.6, 0.6), kiste3(R, { x: 2.1, q: 0.3, b: 0.85, h: 0.6, t: 0.55, saat: 3, farbe: "#A98A5C" }), funkgeraet(R, 2.1, 0.6, 0.38, { b: 0.86, h: 0.5 }), kopfhoerer(R.C(2.05, 1.1, 0.6), 0, 0))
        o.push(tisch(R, 0.15, 0.35, 2.1, { farbe: "#A67A48", deckel: "#C39A60" }))
        const T = R.C(-0.6, 0.83, 0.72, { gross: 1.35 }); o.push(nacktbuch(T, 0, 0, 34, 9), nacktbuch(T, 2, 9, 30, 8), aufgeschlagen(R, 0.44, 0.84, 0.55, 0.7, 0.5), B0.laterne(R.M, ...R.P(1.0, 0.83, 0.75), 40), re(R.C(-0.2, 0.83, 1.15), 0, 0, 12, 3, "#FFFDF2", { w: 1.1, tiefe: 0 }))
        o.push(stuhl(R, -0.2, 1.95))
        for (const [x, q, d] of [[-1.7, 1.7, 0.1], [1.5, 1.9, -0.3]]) { const p = R.P(x, 0, q), z = [[p[0] - 13, p[1] + 3 + d * 6], [p[0] + 9, p[1] - 4], [p[0] + 15, p[1] + 2], [p[0] - 7, p[1] + 9 + d * 6]]; o.push(voll(z, F.papier), linie(eckig(z), 1.2)) }
        return o.join("")
    }
    if (n === 2) {
        // Microscope with a crack. The drawings hang on the wall, each with the same crack
        o.push(putzflick(R, 2.6, 1.3, 0.42, 0.5, 16, "#D3D8BE"), tafel(R, -2.55, 1.3, 1.65, 1.15, 2), strippe(R, [[xK, R.H, 0.2], [-0.5, 1.5, 0.3]], 2.4, "#A2482C", 0.03), kegel(R, 0.6, 2.42, 1.0, { weit: 1.5, o: 0.4 }))
        const W = R.C(0, 1.76, 0.02); o.push(praeparat(W, 14, 0, 52, 0), praeparat(W, 74, -4, 52, 1), praeparat(W, 134, 1, 52, 2), praeparat(W, 194, -3, 52, 3))
        o.push(haengelampe(R, 0.6, 1.0, 2.42, { farbe: "#3F8A62", gross: 1.15 }))
        // Shelf with jars
        o.push(R.kiste({ x: 2.2, q: 0, y: 1.2, b: 1.1, h: 0.05, t: 0.3, farbe: "#A67A48", w: 1.6 }), ware(R, zufall(27), 2.2, 1.25, 0.18, 1.04, 0.36, { arten: ["glaeser", "flaschen", "glaeser", "buch"], g: 1.35 }))
        o.push(rollenkiste(R, 2.3, 0.6), tisch(R, 0.2, 0.25, 2.7), funkgeraet(R, -0.62, 0.83, 0.35, { b: 0.92, h: 0.52 }), kopfhoerer(R.C(-0.6, 1.35, 0.5, { gross: 1.15 }), 0, 0))
        o.push(tischlampe(R, 0.08, 0.83, 0.55, 1), mikroskop(R.C(0.62, 0.83, 0.72, { gross: 1.62 }), 0, 0, 1), mikroschale(R, 1.02, 0.83, 0.95), nacktbuch(R.C(1.25, 0.83, 0.5, { gross: 1.2 }), 0, 0, 28, 7), nacktbuch(R.C(1.25, 0.83, 0.5, { gross: 1.2 }), 1, 7, 26, 6), nacktbuch(R.C(1.25, 0.83, 0.5, { gross: 1.2 }), -1, 13, 28, 7), zettel(R.C(0.1, 0.83, 1.05), 0, 0, 34, 7, 0.02, 1))
        o.push(stuhl(R, 0.25, 1.95, { jacke: "#6B7A5A" }))
        return o.join("")
    }
    if (n === 3) {
        // Gauge wall: many pointers, two of them show the same and are circled in chalk
        o.push(tafel(R, -2.6, 1.3, 1.6, 1.15, 3), roehre(R, 1.2, 0.8, 2.4), lichtfall(R, 1.2, 0.7, R.H - 0.2, 2.3, 3.0, 0.9, "#FFF9D8", 0.36), strippe(R, [[xK, R.H, 0.2], [-0.45, 1.5, 0.3]], 2.4, "#A2482C", 0.02))
        o.push(R.kiste({ x: 1.32, q: 0, y: 1.22, b: 2.86, h: 1.42, t: 0.12, farbe: "#55787A", w: 2.2 }))
        const W = R.C(1.32, 1.22, 0.13), r0 = 17.5; for (const [a, b] of [[-138, 5], [138, 5], [-138, 136], [138, 136], [0, 136], [0, 5]]) o.push(schraube(W, a, b, 2))
        o.push(messuhr(W, -113, 108, r0, -70, { lampe: F.rot }), messuhr(W, -68, 108, r0, 20, { lampe: F.rot, rand: "#8C6A3C" }), messuhr(W, -8, 108, r0, 62, { lampe: "#8FE08A", lob: true }), messuhr(W, 38, 108, r0, 62, { lampe: "#8FE08A", lob: true, rand: "#8C6A3C" }), messuhr(W, 101, 108, r0 * 1.15, -100, { lampe: F.rot }))
        // Chalk ring around the two that agree
        o.push(W.strich([[-32, 104], [-29, 126], [-4, 133], [34, 133], [60, 126], [64, 104], [58, 84], [30, 78], [-6, 79], [-30, 86], [-33, 108], [-26, 128]], 2.6, "#FFFDF2"), W.striche([[[11, 111], [19, 111]], [[11, 105], [19, 105]]], 2.4, "#FFFDF2"))
        // Lower row: screen, chart recorder, three small gauges
        const sc = [[-132, 18], [-78, 18], [-78, 66], [-132, 66]]; o.push(W.eck(sc, "#1F6F6A", { w: 2, tiefe: 0 }), W.striche([[[-132, 42], [-78, 42]], [[-114, 18], [-114, 66]], [[-96, 18], [-96, 66]], [[-132, 30], [-78, 30]], [[-132, 54], [-78, 54]]], 0.7, "#5FA89E"), W.strich(reihe(19, i => [-130 + i * 2.8, 42 + Math.sin(i * 1.05) * 13 * Math.sin(i * 0.17)]), 2, "#D6FFF0"))
        o.push(re(W, -66, 16, 62, 52, "#D8D2BC", { w: 1.8 }), re(W, -60, 24, 50, 32, F.papier, { w: 1.2, tiefe: 0 }), W.strich(reihe(15, i => [-58 + i * 3.2, 40 + Math.sin(i * 0.9 + 1) * (4 + i % 4 * 2)]), 1.5, F.rot), W.striche([[[-10, 40], [-24, 50]]], 1.8), re(W, -58, 58, 46, 5, "#8C6A3C", { w: 1.2 }), W.teil([[-60, 24, 1], [-10, 24, 1], [-9, 8], [-22, 4], [-40, 8], [-60, 3]], F.papier, { w: 1.4 }))
        o.push(messuhr(W, 18, 44, 14, 100), messuhr(W, 52, 44, 14, -30, { rand: "#8C6A3C" }), re(W, 76, 20, 58, 48, "#8C6A3C", { w: 1.8 }), ...reihe(3, i => W.kreis(86 + i * 18, 55, 4.6, ["#E8B93A", F.rot, "#8FE08A"][i], { w: 1.2, tiefe: 0 })), ...reihe(4, i => re(W, 81 + i * 12.6, 26, 8, 17, F.knochen, { w: 1.1, tiefe: 0 }) + W.striche([[[85 + i * 12.6, 34], [85 + i * 12.6, i % 2 ? 41 : 28]]], 2.6)))
        o.push(wandkabel(R, [[2.3, 1.22], [2.3, 0.3]], 2))
        o.push(regal(R, { x: 2.25, q: 0.02, b: 1.05, t: 0.4, h: 1.06, boeden: [0.1, 0.58], farbe: "#A67A48", pfosten: "#8E6A46", fuell: (x, y, q, b, h, i) => ware(R, zufall(30 + i), x, y, q, b, h, { arten: ["buch", "buch", "karton"], g: 1.4 }) }))
        o.push(fleck(R, -0.35, 1.0, 1.7, 0.7), R.kiste({ x: -1.35, q: 0.18, b: 0.7, h: 0.76, t: 0.7, farbe: "#8E6A46", auf: (E, i, [l, h]) => i ? "" : [0.08, 0.31, 0.54].map(v => linie(eckig([E(0.06, v), E(l - 0.06, v), E(l - 0.06, v + 0.19), E(0.06, v + 0.19)]), 1.3) + form(kreisPfad(...E(l / 2, v + 0.1), 2.6), F.ockerhell) + linie(kreisPfad(...E(l / 2, v + 0.1), 2.6), 1)).join("") }), R.kiste({ x: 0.92, q: 0.2, b: 0.08, h: 0.76, t: 0.08, farbe: "#7A5A3C" }), R.kiste({ x: 0.92, q: 0.9, b: 0.08, h: 0.76, t: 0.08, farbe: "#8E6A46" }), R.kiste({ x: -0.35, q: 0.12, y: 0.76, b: 2.75, h: 0.07, t: 0.92, farbe: "#A67A48", deckel: "#C49A62" }))
        o.push(funkgeraet(R, -0.5, 0.83, 0.2, { b: 0.95, h: 0.5 }), kopfhoerer(R.C(-0.48, 1.33, 0.38, { gross: 1.1 }), 0, 0), mikroskop(R.C(-1.32, 0.83, 0.6, { gross: 1.3 }), 0, 0, 1), buchstapel(R.C(0.7, 0.83, 0.45, { gross: 1.3 }), 0, 0, 3, 7), mikroschale(R, -1.02, 0.83, 0.85), zettel(R.C(0.02, 0.83, 0.9), 0, 0, 34, 7, 0.02, 1), becher(R.M, ...R.P(0.28, 0.83, 0.6), 12, { farbe: "#E3C27A" }))
        o.push(stuhl(R, 0.05, 1.8, { art: "dreh" }), fleck(R, 1.55, 1.95, 0.5, 0.5), kiste3(R, { x: 1.55, q: 1.6, b: 0.8, h: 0.4, t: 0.5, saat: 2 }), tonband(R, 1.55, 0.4, 1.65))
        return o.join("")
    }
    if (n === 4) {
        // Chamber without sound. The loudspeaker next to it does not go in
        o.push(roehre(R, -1.3, 0.9, 2.2), lichtfall(R, -1.3, 0.8, R.H - 0.2, 2.1, 2.8, 0, "#FFF9D8", 0.34), strippe(R, [[xK, R.H, 0.2], [-0.62, 1.52, 0.3]], 2.4, "#A2482C", 0.02))
        o.push(tafel(R, -2.72, 1.42, 1.36, 1.08, 3), R.kiste({ x: -0.42, q: 0, y: 1.42, b: 1.62, h: 1.08, t: 0.12, farbe: "#55787A" }))
        const W = R.C(-0.42, 1.42, 0.13); for (const [a, b] of [[-76, 5], [76, 5], [-76, 102], [76, 102]]) o.push(schraube(W, a, b, 2)); o.push(messuhr(W, -53, 76, 17, 62, { lampe: "#8FE08A", lob: true }), messuhr(W, -8, 76, 17, 62, { lampe: "#8FE08A", lob: true, rand: "#8C6A3C" }), messuhr(W, 44, 74, 21, 0, { lampe: "#8FE08A" }))
        const sc = [[-72, 10], [6, 10], [6, 44], [-72, 44]]; o.push(W.eck(sc, "#1F6F6A", { w: 2, tiefe: 0 }), W.striche([[[-72, 27], [6, 27]], [[-46, 10], [-46, 44]], [[-20, 10], [-20, 44]]], 0.7, "#5FA89E"), W.strich([[-70, 27], [-56, 27], [-52, 32], [-48, 17], [-43, 40], [-39, 27], [-24, 27], [-20, 32], [-16, 17], [-11, 40], [-7, 27], [5, 27]], 2, "#FFD0C0"), ...reihe(3, i => W.kreis(18 + i * 15, 36, 4, ["#8FE08A", "#E8B93A", "#8FE08A"][i], { w: 1.2, tiefe: 0 })), ...reihe(4, i => re(W, 14 + i * 14, 12, 8, 15, F.knochen, { w: 1.1, tiefe: 0 }) + W.striche([[[18 + i * 14, 19], [18 + i * 14, i % 2 ? 25 : 14]]], 2.6)))
        o.push(kammer(R, 1.78, 1.86))
        // Work table with drawers
        o.push(fleck(R, -1.2, 1.0, 1.6, 0.7), ...[-2.2, -0.35].map(a => R.kiste({ x: a, q: 0.2, b: 0.62, h: 0.76, t: 0.7, farbe: "#8E6A46", auf: (E, i, [l, h]) => i ? "" : [0.08, 0.31, 0.54].map(v => linie(eckig([E(0.05, v), E(l - 0.05, v), E(l - 0.05, v + 0.19), E(0.05, v + 0.19)]), 1.3) + form(kreisPfad(...E(l / 2, v + 0.1), 2.6), F.ockerhell) + linie(kreisPfad(...E(l / 2, v + 0.1), 2.6), 1)).join("") })), R.kiste({ x: -1.27, q: 0.12, y: 0.76, b: 2.65, h: 0.07, t: 0.92, farbe: "#B5854E", deckel: "#D0A66C" }))
        o.push(mikroskop(R.C(-2.2, 0.83, 0.6, { gross: 1.3 }), 0, 0, 1), funkgeraet(R, -1.32, 0.83, 0.22, { b: 0.92, h: 0.48 }), buchstapel(R.C(-1.78, 0.83, 0.75, { gross: 1.2 }), 0, 0, 2, 7), aufgeschlagen(R, -0.86, 0.84, 0.6, 0.52, 0.36), tonband(R, -0.28, 0.83, 0.3, 0.62, 0.42))
        // Horn loudspeaker on the tape recorder, the sound waves end at the wall of the chamber
        const T = R.C(-0.2, 1.25, 0.5); o.push(T.glied([[-14, 2], [-8, 12], [2, 14]], [4, 4, 6], F.stahldunkel, { w: 1.4 }), T.teil([[0, 18, 1], [14, 25], [22, 30, 1], [24, 14], [22, -2, 1], [14, 3], [0, 10, 1]], "#C9A24A", { glanz: 0.7 }), T.teil([[22, 30], [26, 22], [26, 6], [22, -2], [19, 6], [19, 22]], "#8C6A3C", { w: 1.5 }), toene(T, 24, 14, 1, [10, 19, 28], 2.4, "#A2482C"))
        // Carpet and swivel chair
        const te = [R.P(-2.2, 0, 1.5), R.P(0.1, 0, 1.5), R.P(0.1, 0, 2.5), R.P(-2.2, 0, 2.5)], TE = (u, v) => B0.auf2(B0.auf2(te[0], te[1], u), B0.auf2(te[3], te[2], u), v); o.push(voll(te, "#A9563F"), B0.textur(te), voll([TE(0.05, 0.14), TE(0.95, 0.14), TE(0.95, 0.86), TE(0.05, 0.86)], "#D9B27A"), voll([TE(0.08, 0.24), TE(0.92, 0.24), TE(0.92, 0.76), TE(0.08, 0.76)], "#8C4636"), voll(reihe(5, i => { const u = 0.16 + i * 0.17; return [TE(u - 0.05, 0.5), TE(u, 0.3), TE(u + 0.05, 0.5), TE(u, 0.7)] }), "#D9B27A"), linie(eckig(te), 1.8), linie(reihe(12, i => linienzug([TE(0, i / 11), [TE(0, i / 11)[0] - 5, TE(0, i / 11)[1] + 1]]) + linienzug([TE(1, i / 11), [TE(1, i / 11)[0] + 5, TE(1, i / 11)[1] + 1]])).join(""), 1.1))
        o.push(stuhl(R, -1.1, 1.9, { art: "dreh", farbe: "#3F7F78" }))
        return o.join("")
    }
    // Terminal from the institute. It greets someone: a head, a name line, a waiting progress bar
    const glut = "#7FE8DA"
    o.push(leitung(R, [[-R.B, 2.84], [R.B, 2.84]], { d: 0.09, farbe: "#C2873C" }), roehre(R, 1.7, 0.9, 1.8))
    o.push(beschnitten(R.rahmen, voll([R.P(-2.6, 0, 1.1), R.P(0.4, 0, 1.1), R.P(0.75, 0, 2.4), R.P(-2.95, 0, 2.4)], glut, 0.32)))
    const schirm = (x, y, b, h, art) => R.kiste({ x, q: 0.05, y, b, h, t: 0.18, farbe: "#5E7F80", auf: (E, i, [l, hh]) => {
        if (i) return ""; const p = [E(0.05, 0.05), E(l - 0.05, 0.05), E(l - 0.05, hh - 0.05), E(0.05, hh - 0.05)], L2 = pts => linienzug(pts.map(([a, c]) => E(l * a, hh * c))); let s = voll(p, "#1E6F70")
        s += linie(reihe(Math.round(hh * 14), k => linienzug([E(0.05, 0.08 + k * (hh - 0.12) / Math.round(hh * 14)), E(l - 0.05, 0.08 + k * (hh - 0.12) / Math.round(hh * 14))])).join(""), 0.6, "#3F918E", 0.8) + linie(eckig(p), 1.8) + form([[0.025, 0.025], [l - 0.025, 0.025], [0.025, hh - 0.025], [l - 0.025, hh - 0.025]].map(q => kreisPfad(...E(...q), 1.1)).join(""), F.tinte)
        if (art === "gruss") {
            const K = (a, c) => E(l * 0.5 + a, hh * 0.64 + c), kopf = B0.glatt([[-0.13, 0.02], [-0.14, 0.14], [-0.08, 0.27], [0.03, 0.29], [0.12, 0.22], [0.14, 0.09], [0.11, -0.04], [0.05, -0.12], [-0.05, -0.12], [-0.1, -0.06]].map(q => K(...q)), true, 4), leib = B0.glatt([[-0.36, -0.36, 1], [-0.33, -0.23], [-0.16, -0.16], [-0.06, -0.09], [0.06, -0.09], [0.16, -0.16], [0.33, -0.23], [0.36, -0.36, 1]].map(q => [...K(q[0], q[1]), q[2]]), true, 4)
            s += voll(leib, "#9FF3E4") + linie(eckig(leib), 1.4) + voll(kopf, "#D6FFF6") + linie(eckig(kopf), 1.4) + linie(eckig([K(-0.44, 0.33), K(0.44, 0.33), K(0.44, -0.4), K(-0.44, -0.4)]), 1.6, glut)
            const zeile = (v, teile, f) => teile.map(([u0, u1]) => voll([E(l * u0, v), E(l * u1, v), E(l * u1, v + 0.055), E(l * u0, v + 0.055)], f)).join("")
            s += zeile(0.21, [[0.2, 0.33], [0.36, 0.5], [0.53, 0.74]], "#FFE08A") + zeile(0.115, [[0.2, 0.42], [0.45, 0.56]], "#B9FFF0") + voll([E(l * 0.6, 0.1), E(l * 0.65, 0.1), E(l * 0.65, 0.185), E(l * 0.6, 0.185)], "#FFFFFF")
        }
        if (art === "pylon") s += linie(L2([[0.38, 0.08], [0.45, 0.4], [0.43, 0.54], [0.4, 0.64], [0.4, 0.9]]) + L2([[0.62, 0.08], [0.55, 0.4], [0.57, 0.54], [0.6, 0.64], [0.6, 0.9]]) + L2([[0.42, 0.26], [0.58, 0.26]]), 1.8, "#B9FFF0") + linie([7, 13].map(k => kreisPfad(...E(l * 0.5, hh * 0.74), k)).join(""), 1.3, glut) + form(kreisPfad(...E(l * 0.5, hh * 0.74), 3), "#FFFFFF")
        if (art === "welle") s += linie(L2(reihe(30, k => [0.06 + k * 0.0303, 0.62 + Math.sin(k * 0.9) * 0.2 * Math.sin(k * 0.108)])), 1.9, "#FFE08A") + linie(L2([[0.06, 0.3], [0.94, 0.3]]) + [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((u, k) => L2([[u + 0.03, 0.1], [u + 0.03, 0.12 + (k * 7 % 5) * 0.035]])).join(""), 2.4, glut)
        if (art === "text") s += linie(reihe(6, k => L2([[0.1, 0.84 - k * 0.13], [0.36 + (k * 5 % 7) * 0.08, 0.84 - k * 0.13]])).join(""), 2, "#B9FFF0")
        return s + voll([E(0.08, hh - 0.08), E(l * 0.3, hh - 0.08), E(l * 0.16, hh - 0.3), E(0.08, hh - 0.3)], "#FFFFFF", 0.16)
    } })
    o.push(schirm(-1.1, 1.24, 1.32, 1.42, "gruss"), schirm(-2.28, 1.24, 0.94, 0.74, "text"), schirm(-2.28, 2.02, 0.94, 0.64, "welle"), schirm(0.08, 1.24, 0.94, 0.74, "pylon"), geraet(R, { x: 0.08, q: 0.05, y: 2.02, b: 0.94, h: 0.64, t: 0.18, farbe: "#8FA8A0", saat: 5, zeiger: 3, lampen: 4 }), strippe(R, [[xK, R.H, 0.2], [-0.02, 2.66, 0.2]], 2.4, "#A2482C", 0.01))
    // Console desk
    o.push(fleck(R, -1.1, 1.1, 1.6, 0.6), R.kiste({ x: -1.1, q: 0.35, b: 3.0, h: 0.72, t: 0.55, farbe: "#3F6C70", auf: (E, i, [l, h]) => i ? "" : [0.1, 0.8, 1.5, 2.2].map((u, k) => linie(eckig([E(u, 0.08), E(u + 0.62, 0.08), E(u + 0.62, h - 0.1), E(u, h - 0.1)]), 1.3) + form([[0.04, 0.12], [0.58, 0.12], [0.04, h - 0.14], [0.58, h - 0.14]].map(q => kreisPfad(...E(u + q[0], q[1]), 1.1)).join(""), F.tinte) + (k === 3 ? linie(reihe(6, z => linienzug([E(u + 0.12, 0.2 + z * 0.055), E(u + 0.5, 0.2 + z * 0.055)])).join(""), 1.3) : k === 1 ? linie(linienzug([E(u + 0.24, 0.42), E(u + 0.38, 0.42)]), 2.6) : "")).join("") + form(reihe(5, k => kreisPfad(...E(0.2 + k * 0.1, h - 0.2), 2.2)).join(""), glut) }))
    const pa = [R.P(-2.6, 0.72, 1.0), R.P(0.4, 0.72, 1.0), R.P(0.4, 0.98, 0.4), R.P(-2.6, 0.98, 0.4)]; o.push(voll(pa, "#8FAAA6"), umriss(pa, 2)); const PQ = (u, v) => B0.auf2(B0.auf2(pa[0], pa[1], u), B0.auf2(pa[3], pa[2], u), v)
    for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { if ((i * 5 + j * 3) % 9 === 0) continue; const p = [PQ(0.03 + i * 0.037, 0.12 + j * 0.27), PQ(0.055 + i * 0.037, 0.12 + j * 0.27), PQ(0.055 + i * 0.037, 0.29 + j * 0.27), PQ(0.03 + i * 0.037, 0.29 + j * 0.27)]; o.push(voll(p, (i * 7 + j * 5) % 11 === 0 ? F.rot : (i + j * 2) % 7 === 0 ? glut : (i * 3 + j) % 5 === 0 ? F.ockerhell : F.papier), linie(eckig(p), 0.8)) }
    o.push(kammer(R, 1.86, 1.62, { farbe: "#5E7A7E" }))
    // Model with glowing ring at the front, chair in front of the console
    const Y = R.C(0.66, 0, 2.05); o.push(fleck(R, 0.66, 2.05, 0.4, 0.5), Y.teil([[-22, 0, 1], [-18, 44, 1], [18, 44, 1], [22, 0, 1]], "#7F9094"), re(Y, -9, 14, 18, 9, F.ocker, { w: 1.3 }), Y.kreis(0, 44, 18, "#A9BDBA", { ry: 4.6, w: 1.7, tiefe: 0 }), Y.teil([[-11, 46, 1], [-5, 78], [-7, 88], [-9, 116, 1], [-5, 116, 1], [-2, 92], [2, 92], [5, 116, 1], [9, 116, 1], [7, 88], [5, 78], [11, 46, 1]], "#8E989A", { w: 1.7 }), Y.striche([[[-8, 58], [8, 58]], [[-6, 70], [6, 70]]], 1.1), Y.kreis(0, 101, 3.4, "#E6FFF8", { w: 1.3, tiefe: 0 }), linie([12, 19].map(k => kreisPfad(...Y.P(0, 101), k * Y.s * 1.1, k * Y.s * 0.4)).join(""), 1.8, "#2F9A90"))
    const S1 = R.C(-1.0, 0, 1.85, { gross: 1.05 }); o.push(fleck(R, -1.0, 1.85, 0.35, 0.5), S1.striche([[[-16, 4], [0, 8], [16, 4]], [[0, 8], [0, 44]]], 4.4), S1.kreis(-16, 3, 3, F.stahldunkel, { w: 1.2 }), S1.kreis(16, 3, 3, F.stahldunkel, { w: 1.2 }), S1.teil([[-21, 44, 1], [-22, 52], [0, 55], [22, 52], [21, 44, 1]], "#E3E0D0"), S1.strich([[0, 50], [2, 62]], 3.6), S1.teil([[-20, 62, 1], [-22, 92], [0, 97], [22, 92], [20, 62, 1], [0, 58]], "#E3E0D0", { glanz: 0.6 }), S1.strich([[-15, 66], [-17, 88], [0, 92], [17, 88], [15, 66]], 0.9))
    return o.join("")
}

// ---- Storage room

// Motorway guard rail as a shelf board: double-corrugated sheet, sagging under the load. durch: sag in metres. ueber: overhang left, right
function schutzplanke(R, x0, x1, y, q, { t = 0.5, durch = 0.02, saat = 1, ueber = [0, 0], rost = "rost1" } = {}) {
    const n = 16, l = x1 - x0, a0 = -ueber[0] / l, a1 = 1 + ueber[1] / l, D = u => -durch * Math.sin(Math.PI * klemme(u, 0, 1)) + (u > 1 ? (u - 1) * 0.12 : 0), V = (u, w, qq = q + t) => R.P(mix(x0, x1, u), y + w + D(u), qq), kante = (w, qq) => reihe(n + 1, i => V(mix(a0, a1, i / n), w, qq)), band = (a, b) => kante(a).concat(kante(b).reverse()), lin = w => linienzug(kante(w)), r = zufall(saat)
    const platte = kante(0, q).concat(kante(0).reverse()), ganz = band(0.05, -0.23), vorn = [voll(ganz, "#BFC9C4")]
    for (const [a, b, f] of [[0.05, 0.01, "#F4F5ED"], [-0.03, -0.065, "#8F9D9D"], [-0.065, -0.118, "#5F6F75"], [-0.118, -0.155, "#F1F3EB"], [-0.2, -0.23, "#7F8D8E"]]) vorn.push(voll(band(a, b), f))
    vorn.push(B0.textur(ganz), B0.textur(ganz, rost), linie(lin(-0.065) + lin(-0.118), 1.1, F.tinte, 0.8))
    const k = Math.max(2, Math.round(l / 0.8)); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k, w = 0.075 / l, p = [V(u - w, -0.058), V(u + w, -0.058), V(u + w, -0.126), V(u - w, -0.126)]; vorn.push(voll(p, i % 2 ? "#FFF3C8" : F.rot), linie(eckig(p), 1.2)) }
    // Dents
    vorn.push(linie(reihe(3, () => { const u = r.von(0.08, 0.92), w = r() < 0.5 ? -0.01 : -0.175; return linienzug([V(u - 0.012, w + 0.016), V(u, w - 0.012), V(u + 0.02, w + 0.008)]) }).join(""), 1, F.tinte, 0.7), umriss(ganz, 1.9))
    return [voll(platte, "#A3AFAC") + umriss(platte, 1.5), vorn.join("")]
}
// Shelving of guard rails. pfosten: positions in metres, boeden: heights, fuell(i, y) → goods on board i
function plankenregal(R, pfosten, boeden, { q = 0.08, t = 0.5, h = 2.35, durch = [], ueber = [0, 0], saat = 1, fuell }) {
    const o = [], a = pfosten[0], b = pfosten[pfosten.length - 1]; o.push(fleck(R, (a + b) / 2, q + t + 0.05, (b - a) * 0.54, 0.5))
    for (const x of pfosten) o.push(R.kiste({ x, q, b: 0.09, h, t: 0.06, farbe: "#6E7F82", w: 1.5 }))
    boeden.forEach((y, i) => { const felder = pfosten.slice(1).map((x, k) => schutzplanke(R, pfosten[k], x, y, q, { t, durch: (durch[i] || [])[k] || 0.012, saat: saat + i * 7 + k, ueber: [k === 0 ? ueber[0] : 0, k === pfosten.length - 2 ? ueber[1] : 0], rost: (i + k) % 3 === 1 ? "rost2" : "rost1" })); o.push(felder.map(f => f[0]).join(""), fuell(i, y + 0.01), felder.map(f => f[1]).join("")) })
    for (const x of pfosten) o.push(R.kiste({ x, q: q + t - 0.02, b: 0.11, h, t: 0.08, farbe: "#849698", w: 1.8, rost: 0.2, auf: (E, i, [l, hh]) => i ? "" : form(reihe(Math.floor(hh / 0.16), k => { const p = E(l / 2, 0.1 + k * 0.16); return `M${B0.n1(p[0] - 1)} ${B0.n1(p[1] - 2)}h2v4h-2Z` }).join(""), F.tinte, 0.75) }))
    // Bolting at every joint
    for (const x of pfosten) for (const y of boeden) { const B = R.C(x, y - 0.09, q + t + 0.065); o.push(schraube(B, -2.4, 7, 1.7), schraube(B, 2.4, -7, 1.7)) }
    return o.join("")
}
// Heavy things
const motorblock = (B, x, y, f = "#7F918C") => { const D = l => l.map(p => [x + p[0], y + p[1], ...p.slice(2)]); return B.teil(D([[-22, 3, 1], [-24, 24, 1], [-20, 28, 1], [19, 28, 1], [23, 24, 1], [22, 3, 1], [14, 0, 1], [-15, 0, 1]]), f, { tiefe: 5 }) + re(B, x - 21, y + 28, 41, 7, heller(f, 0.2), { w: 1.6 }) + B.teil(D([[-18, 35, 1], [-17, 41], [-12, 43], [12, 43], [17, 41], [18, 35, 1]]), F.rost, { w: 1.7, glanz: 0.6 }) + B.striche(reihe(5, i => D([[-11 + i * 5.6, 36.4], [-11 + i * 5.6, 41.6]])), 1) + B.striche(reihe(4, i => D([[-14 + i * 9.4, 31], [-10 + i * 9.4, 31]])), 1.4) + B.kreis(x - 15, y + 13, 10, "#5F6C6E", { w: 1.7 }) + B.kreis(x - 15, y + 13, 6.4, "#9DAAA8", { w: 1, tiefe: 0 }) + B.kreis(x - 15, y + 13, 2.4, F.tinte, { w: 0.8, tiefe: 0 }) + B.kreis(x + 1, y + 20, 5, F.ocker, { w: 1.4 }) + B.strich(D([[-22, 20], [-6, 26], [6, 23]]), 1.4) + B.strich(D([[-22, 6], [-6, 6], [5, 16]]), 1.4) + B.strich(D([[10, 24], [16, 20], [16, 8], [21, 6]]), 3.6) + B.strich(D([[10, 24], [16, 20], [16, 8], [21, 6]]), 1.6, "#C9883C") + reihe(3, i => B.punkt(x + 2 + i * 6, y + 5, 1.1)).join("") }
const reifen = (B, x, y, b, n) => { const o = []; for (let i = 0; i < n; i++) { const v = y + i * 11, dx = [0, 1.6, -1.2, 0.8][i % 4]; o.push(B.teil([[x - b / 2 + 2 + dx, v], [x - b / 2 + dx, v + 5.5], [x - b / 2 + 2 + dx, v + 11], [x + b / 2 - 2 + dx, v + 11], [x + b / 2 + dx, v + 5.5], [x + b / 2 - 2 + dx, v]], "#6B706C", { w: 1.7, tiefe: 3 }), B.striche(reihe(Math.round(b / 4.6), k => [[x - b / 2 + 4 + k * 4.6 + dx, v + 2], [x - b / 2 + 5.6 + k * 4.6 + dx, v + 5.4], [x - b / 2 + 4 + k * 4.6 + dx, v + 9]]), 1.1)) } const v = y + n * 11; return o.join("") + B.kreis(x, v, b / 2 - 1.6, "#838882", { ry: b * 0.11, w: 1.6, tiefe: 0 }) + B.kreis(x, v, b * 0.27, "#4A4D49", { ry: b * 0.055, w: 1.4, tiefe: 0 }) }
const tresor = (B, x, y, b, h, f = "#5F8A80") => re(B, x - b / 2 + 2, y, 6, 3, F.stahldunkel, { w: 1.2 }) + re(B, x + b / 2 - 8, y, 6, 3, F.stahldunkel, { w: 1.2 }) + re(B, x - b / 2, y + 2, b, h, f, { glanz: 0.7 }) + B.striche([[[x - b / 2 + 4, y + 6], [x + b / 2 - 4, y + 6], [x + b / 2 - 4, y + h - 2], [x - b / 2 + 4, y + h - 2], [x - b / 2 + 4, y + 6]]], 1.2) + re(B, x - b / 2 + 1, y + h * 0.24, 3, 6, F.stahlhell, { w: 1, tiefe: 0 }) + re(B, x - b / 2 + 1, y + h * 0.72, 3, 6, F.stahlhell, { w: 1, tiefe: 0 }) + handrad(B, x + b * 0.14, y + h * 0.42, b * 0.13, F.ocker) + B.kreis(x + b * 0.14, y + h * 0.76, b * 0.075, F.knochen, { w: 1.3, tiefe: 0 }) + B.striche([[[x + b * 0.14, y + h * 0.76], [x + b * 0.17, y + h * 0.81]]], 1)
const stiel = (B, a, b, f = "#B5854E", w = 5) => B.strich([a, b], w) + B.strich([a, b], w * 0.52, f)
const leiter = (R, x, q, h, lehn = 0.3, farbe = "#B5854E") => { const B = R.C(x, 0, q), v = h * 100, k = lehn * 100, n = Math.round(h / 0.27), s = t => k * t; return fleck(R, x, q, 0.32, 0.3) + B.striche(reihe(n, i => { const t = (i + 0.7) / (n + 0.2); return [[-15 + 3 * t + s(t), v * t], [15 - 3 * t + s(t), v * t]] }), 4.4) + B.striche(reihe(n, i => { const t = (i + 0.7) / (n + 0.2); return [[-15 + 3 * t + s(t), v * t], [15 - 3 * t + s(t), v * t]] }), 2, heller(farbe, 0.2)) + [-1, 1].map(z => stiel(B, [z * 16, 0], [z * 13 + k, v], farbe, 5.4)).join("") }
const brecheisen = (B, pts, f = F.rot) => B.strich(pts, 4.6) + B.strich(pts, 2.2, f)
// Enamel hand-painted sign with pictogram instead of writing
function emaille(B, x, y, b, h, art, f = F.ocker) {
    const t = "#2B2723", o = [re(B, x - b / 2, y - h / 2, b, h, f, { w: 1.9, glanz: 0.7 }), B.striche([[[x - b / 2 + 2, y - h / 2 + 2], [x + b / 2 - 2, y - h / 2 + 2], [x + b / 2 - 2, y + h / 2 - 2], [x - b / 2 + 2, y + h / 2 - 2], [x - b / 2 + 2, y - h / 2 + 2]]], 0.9), ...[-1, 1].map(k => B.punkt(x + k * (b / 2 - 4), y + h / 2 - 4, 1.1))], T = p => B.teil(p.map(q => [x + q[0], y + q[1], q[2]]), t, { kontur: false, tiefe: 0, glanz: 0, korn: false, strich: 0 })
    if (art === "patrone") for (const d of [-9, 0, 9]) o.push(T([[d - 2.7, -8, 1], [d - 2.7, 2, 1], [d - 1.6, 6], [d, 9], [d + 1.6, 6], [d + 2.7, 2, 1], [d + 2.7, -8, 1]]), B.striche([[[x + d - 2.7, y - 5.6], [x + d + 2.7, y - 5.6]], [[x + d - 2.7, y + 1.6], [x + d + 2.7, y + 1.6]]], 1.1, f))
    if (art === "tropfen") o.push(T([[0, 10, 1], [4, 3], [6.4, -3], [3.6, -8.4], [0, -9.4], [-3.6, -8.4], [-6.4, -3], [-4, 3]]), B.strich([[x - 3, y - 3], [x - 2, y - 6]], 1.4, f))
    if (art === "zahnrad") o.push(form(reihe(8, i => { const g = i * Math.PI / 4, p = B.P(x + Math.cos(g) * 8, y + Math.sin(g) * 8), s = 2.5 * B.s; return `M${B0.n1(p[0] - s)} ${B0.n1(p[1] - s)}h${B0.n1(2 * s)}v${B0.n1(2 * s)}h${B0.n1(-2 * s)}Z` }).join("") + kreisPfad(...B.P(x, y), 7.4 * B.s), t), B.punkt(x, y, 3, f))
    return o.join("")
}
// Wire mesh cage with sign and padlock
function kaefig(R, x, q, b, h, t, saat, { schild = "patrone", farbe = F.ocker, arten = [["kiste", "kanister", "kiste"], ["dosen", "helm", "kiste"]], schildY = 0.8 } = {}) {
    const o = [fleck(R, x, q + t, b * 0.56, 0.5)], E = (u, v) => R.P(x - b / 2 + u, v, q + t); let ink = ""
    o.push(R.kiste({ x, q, y: 0, b, h: 0.07, t, farbe: "#7F9094" }), ware(R, zufall(saat), x, 0.07, q + t * 0.55, b - 0.12, 0.62, { arten: arten[0], g: 1.75 }), R.kiste({ x, q: q + 0.04, y: h * 0.44, b, h: 0.05, t: t - 0.1, farbe: "#9AA6A2", w: 1.5 }), ware(R, zufall(saat + 3), x, h * 0.44 + 0.05, q + t * 0.55, b - 0.12, 0.5, { arten: arten[1], g: 1.6 }))
    const m = 0.14; for (let k = -Math.ceil(h / m); k < b / m; k++) { const a = Math.max(0, k * m), c = Math.min(b, k * m + h); if (c > a) ink += linienzug([E(a, a - k * m), E(c, c - k * m)]) + linienzug([E(b - a, a - k * m), E(b - c, c - k * m)]) }
    const rah = eckig([E(0, 0), E(b, 0), E(b, h), E(0, h)]); o.push(R.kiste({ x, q, y: h - 0.03, b, h: 0.06, t, farbe: "#8496A0", w: 1.6 }), linie(ink, 0.9, "#3E4648", 0.62), linie(rah, 5.4), linie(rah, 2.8, "#A9B6B2"))
    // Door frame, hinges, lock
    const tu = eckig([E(0.09, 0.1), E(b - 0.09, 0.1), E(b - 0.09, h - 0.1), E(0.09, h - 0.1)]); o.push(linie(tu, 3.6), linie(tu, 1.6, "#C9D2CC")); const S = R.C(x - b / 2 + 0.09, 0, q + t); o.push(...[0.3, h - 0.4].map(y => re(S, -5, y * 100, 7, 12, "#7F9094", { w: 1.3, tiefe: 0 })))
    const B = R.C(x + b / 2 - 0.12, h * 0.46, q + t + 0.02); o.push(B.strich([[-4, 6], [-4, 13], [0, 16], [4, 13], [4, 6]], 3.6), B.strich([[-4, 6], [-4, 13], [0, 16], [4, 13], [4, 6]], 1.4, F.stahlhell), re(B, -7, -7, 14, 14, F.ocker, { w: 1.7 }), B.punkt(0, 0.6, 1.9), B.striche([[[0, 0], [0, -3.4]]], 1.6))
    o.push(emaille(R.C(x, h * schildY, q + t + 0.03), 0, 0, 52, 34, schild, farbe)); return o.join("")
}
// Crane rail across under the ceiling with trolley. last(x, y): load on the hook. leer: hook raised. stumm: without squeaking
function laufkatze(R, x, q, y, last, { stumm = false, steuer = true } = {}) {
    const f = "#DDA83C", o = [], y0 = R.H - 0.27
    // Rail as an I-beam: top edge, web, lower flange. Both ends with buffers
    o.push(...[-2.6, -0.9, 0.9, 2.6].map(a => R.kiste({ x: a, q: q - 0.05, y: R.H - 0.12, b: 0.16, h: 0.12, t: 0.12, farbe: "#7F9094", w: 1.4 })))
    o.push(R.kiste({ x: 0, q: q - 0.08, y: y0, b: 2 * R.B - 0.02, h: 0.18, t: 0.16, farbe: f, rost: 0.1, auf: (E, i, [l, h]) => i ? "" : voll([E(0, h * 0.24), E(l, h * 0.24), E(l, h * 0.76), E(0, h * 0.76)], "#C48E2C") + linie(linienzug([E(0, h * 0.24), E(l, h * 0.24)]) + linienzug([E(0, h * 0.76), E(l, h * 0.76)]), 1.1) + form(reihe(22, k => kreisPfad(...E(0.16 + k * (l - 0.32) / 21, h * 0.5), 1.2)).join(""), F.tinte) + [0, l - 0.34].map(u => reihe(3, k => voll([E(u + k * 0.12, 0), E(u + 0.06 + k * 0.12, 0), E(u + 0.12 + k * 0.12, h), E(u + 0.06 + k * 0.12, h)], F.tinte, 0.85)).join("")).join("") }))
    // Trolley: two wheels on the flange, motor, chain bag
    const K = R.C(x, y0, q + 0.14), B = R.C(x, y, q)
    o.push(R.kiste({ x, q: q - 0.12, y: y0 - 0.3, b: 0.58, h: 0.26, t: 0.32, farbe: "#4F7F86", auf: (E, i, [l, h]) => i ? "" : linie(reihe(5, k => linienzug([E(0.06 + k * 0.045, h * 0.2), E(0.06 + k * 0.045, h * 0.8)])).join(""), 1.2) + voll([E(l * 0.56, h * 0.25), E(l * 0.9, h * 0.25), E(l * 0.9, h * 0.75), E(l * 0.56, h * 0.75)], F.ockerhell) + linie(eckig([E(l * 0.56, h * 0.25), E(l * 0.9, h * 0.25), E(l * 0.9, h * 0.75), E(l * 0.56, h * 0.75)]) + linienzug([E(l * 0.62, h * 0.42), E(l * 0.84, h * 0.42)]) + linienzug([E(l * 0.62, h * 0.58), E(l * 0.76, h * 0.58)]), 1) }))
    o.push(...[-19, 19].map(a => re(K, a - 4, -8, 8, 22, "#6E7F82", { w: 1.5 }) + K.kreis(a, 7, 7.4, "#B4C0C2", { w: 1.7 }) + K.punkt(a, 7, 2)))
    const kette = (a, b) => { const p = R.P(...a), z = R.P(...b); return linie(linienzug([p, z]), 3) + `<path d="${linienzug([p, z])}" fill="none" stroke="#C9D2CC" stroke-width="1.5" stroke-dasharray="3.4 2.2"/>` }
    o.push(kette([x - 0.07, y0 - 0.3, q], [x - 0.07, y + 0.42, q]), kette([x + 0.07, y0 - 0.3, q], [x + 0.07, y + 0.42, q]), re(B, -13, 28, 26, 17, F.ocker, { w: 1.8 }), ...[0, 9, 18].map(a => B.eck([[-13 + a, 28], [-9 + a, 28], [-5 + a, 34], [-9 + a, 34]], F.tinte, { kontur: false, tiefe: 0, glanz: 0, strich: 0, korn: false })), B.strich([[0, 28], [0, 22], [7, 17], [3, 9], [-6, 12]], 5.4), B.strich([[0, 28], [0, 22], [7, 17], [3, 9], [-6, 12]], 2.4, F.stahlhell))
    if (last) o.push(last(x, y))
    // Pendant control on a cable
    if (steuer) { const a = R.P(x + 0.26, y0 - 0.24, q), S = R.C(x + 1.02, 1.42, q + 0.1), b = S.P(0, 26); o.push(linie(`M${B0.n1(a[0])} ${B0.n1(a[1])}C${B0.n1(a[0] + 26)} ${B0.n1(a[1] + 34)} ${B0.n1(b[0])} ${B0.n1(b[1] - 56)} ${B0.n1(b[0])} ${B0.n1(b[1])}`, 2), re(S, -6.4, -2, 12.8, 29, F.ocker, { w: 1.7, glanz: 0.6 }), S.kreis(0, 20, 3.6, "#5FAF5A", { w: 1.2, tiefe: 0 }), S.kreis(0, 11, 3.6, F.rot, { w: 1.2, tiefe: 0 }), S.striche([[[-3, 3.4], [3, 3.4]]], 1.6)) }
    if (!stumm) o.push(toene(K, 36, -15, 1, [9, 18, 27], 2.6, "#A2482C"))
    return o.join("")
}
// Ropes around a crate load, above it the hook. Returns the suspension
const gehaenge = (R, x, y, q, b) => R.linie([[x, y + 0.13, q], [x - b * 0.44, y - 0.26, q]], 4) + R.linie([[x, y + 0.13, q], [x + b * 0.44, y - 0.26, q]], 4) + R.linie([[x, y + 0.13, q], [x - b * 0.44, y - 0.26, q]], 1.8, "#D9C59A") + R.linie([[x, y + 0.13, q], [x + b * 0.44, y - 0.26, q]], 1.8, "#D9C59A")
// Painted symbols on a large crate: arrows pointing up and a glass
const kistenzeichen = (B, f = "#4A3426") => B.striche([[[-40, 9], [-40, 27]], [[-45, 20], [-40, 27.4], [-35, 20]], [[-22, 9], [-22, 27]], [[-27, 20], [-22, 27.4], [-17, 20]], [[-46, 5], [-16, 5]]], 2.6, f, 0.9) + B.teil([[18, 28, 1], [20, 19], [25, 15.4, 1], [25, 8, 1], [20, 5, 1], [34, 5, 1], [29, 8, 1], [29, 15.4, 1], [34, 19], [36, 28, 1]], f, { kontur: false, tiefe: 0, glanz: 0, strich: 0, korn: false }) + B.strich([[24, 27], [27, 23], [25.6, 20]], 1.4, "#C39A60")
// Yellow-black area on the floor
const sperrflaeche = (R, x0, x1, q0, q1) => { const p = eckig([R.P(x0, 0, q0), R.P(x1, 0, q0), R.P(x1, 0, q1), R.P(x0, 0, q1)]); return linie(p, 6.4, F.tinte, 0.55) + linie(p, 5, "#E8B93A") + `<path d="${p}" fill="none" stroke="${F.tinte}" stroke-width="5" stroke-dasharray="6 9" opacity="0.8"/>` }
const palette = (R, x, q, b, t = 0.7) => fleck(R, x, q + t, b * 0.56, 0.5) + [-1, 0, 1].map(k => R.kiste({ x: x + k * (b / 2 - 0.07), q: q + 0.02, b: 0.12, h: 0.1, t: t - 0.04, farbe: "#8E6A46", w: 1.4 })).join("") + R.kiste({ x, q, y: 0.1, b, h: 0.045, t, farbe: "#C49A62", w: 1.6 })
// Wall of compartments: drawers with little labels, open compartments with odds and ends in between
function faecherwand(R, x, b, h, nx, ny, saat, { q = 0.0, t = 0.36, farben = ["#C39A46", "#5F8A84", "#B0603C", "#7D8A4C", "#6C7F9A"], holz = "#8E6A46", offen = 0.26 } = {}) {
    return fleck(R, x, q + t + 0.02, b * 0.56, 0.5) + R.kiste({ x, q, b, h, t, farbe: holz, deckel: heller(holz, 0.15), auf: (E, i, [l, hh]) => {
        if (i) return ""; const r = zufall(saat), cw = (l - 0.08) / nx, ch = (hh - 0.16) / ny, o = [], N = [], H = []; let ink = "", fein = "", knopf = ""
        for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
            const u = 0.04 + k * cw + 0.018, v = 0.1 + j * ch + 0.018, w = cw - 0.036, z = ch - 0.036, p = [E(u, v), E(u + w, v), E(u + w, v + z), E(u, v + z)], F2 = (a, c) => E(u + w * a, v + z * c)
            if (r() < offen) {
                o.push(voll(p, "#5E4C3A"), voll([F2(0, 0), F2(1, 0), F2(0.94, 0.12), F2(0.06, 0.12)], "#A98458")); const a = r.aus(["glas", "schachtel", "rolle", "buch", "schachtel"])
                if (a === "glas") for (const c of [0.26, 0.62]) { const g = [F2(c - 0.13, 0.08), F2(c + 0.13, 0.08), F2(c + 0.13, 0.7), F2(c - 0.13, 0.7)]; o.push(voll(g, "#CFE0D6"), voll([F2(c - 0.13, 0.08), F2(c + 0.13, 0.08), F2(c + 0.13, 0.45), F2(c - 0.13, 0.45)], r.aus(["#C9783C", "#8FA04A", "#5E93A6"])), linie(eckig(g), 1.1)) }
                else if (a === "schachtel") { const g = [F2(0.12, 0.08), F2(0.74, 0.08), F2(0.74, 0.62), F2(0.12, 0.62)]; o.push(voll(g, r.aus(["#D9BC86", "#C9D0C2", "#C2703F"])), linie(eckig(g) + linienzug([F2(0.12, 0.42), F2(0.74, 0.42)]), 1.1)) }
                else if (a === "rolle") for (const c of [[0.26, 0.28], [0.64, 0.28], [0.45, 0.62]]) { const m = F2(...c), s = Math.min(cw, ch) * R.mass(q + t) * 0.17; o.push(form(kreisPfad(...m, s), "#EADFC0"), linie(kreisPfad(...m, s) + kreisPfad(...m, s * 0.4), 1)) }
                else for (let c = 0; c < 5; c++) { const g = [F2(0.1 + c * 0.15, 0.08), F2(0.23 + c * 0.15, 0.08), F2(0.23 + c * 0.15, 0.66 + c % 2 * 0.12), F2(0.1 + c * 0.15, 0.66 + c % 2 * 0.12)]; o.push(voll(g, ["#A2482C", "#4E6E68", "#C39A46", "#5C5A74", "#D9CDA8"][c]), linie(eckig(g), 0.9)) }
                N.push(p)
            } else {
                const f = farben[(k + Math.floor(j / 2) * 2 + (r() < 0.18 ? 1 : 0)) % farben.length], q0 = r(); o.push(voll(p, q0 < 0.3 ? heller(f, 0.16) : q0 < 0.5 ? dunkler(f, 0.1) : f)); const s = [F2(0.24, 0.5), F2(0.76, 0.5), F2(0.76, 0.84), F2(0.24, 0.84)]; H.push(s); ink += eckig(s); fein += linienzug([F2(0.32, 0.67), F2(0.4 + r() * 0.26, 0.67)]); knopf += kreisPfad(...F2(0.5, 0.25), 2.1)
                fein += linienzug([F2(0.05, 0.06), F2(0.95, 0.06)])
            }
            ink += eckig(p)
        }
        return o.join("") + voll(H, F.papier) + linie(ink, 1.2) + linie(fein, 0.9, F.tinte, 0.7) + form(knopf, F.ockerhell) + linie(knopf, 0.9) + linie(linienzug([E(0, 0.08), E(l, 0.08)]), 1.2)
    } })
}

const LAGER = [
    { wand: "#A9A598", boden: "#9B9588", alt: 1, hell: 0.3, saat: 51 },
    { wand: "#B2AC9A", boden: "#A09885", alt: 0.5, hell: 0.35, saat: 51 },
    { wand: "#C4BDA4", boden: "#A9A089", alt: 0.3, saat: 51 },
    { wand: "#CDC7AC", sockel: "#8FA294", sockelH: 0.8, boden: "#B4AD96", alt: 0.24, saat: 52 },
    { wand: "#D6D1B6", sockel: "#7FA398", sockelH: 0.8, leiste: "#D9A33C", boden: "#BFB9A2", alt: 0.13, saat: 53 },
    { wand: "#DDD9C0", sockel: "#5F958C", sockelH: 0.8, leiste: "#D9A33C", boden: "#C6C1AC", alt: 0.05, saat: 53 }
]
export function lager(R, n) {
    const o = [], K = (x, q, y, b, h, art, saat, farbe, t = 0.55) => kiste3(R, { x, q, y, b, h, t, art, saat, farbe }), zettelbrett = (x, y) => re(R.C(x, y, 0.03), 0, 0, 38, 52, "#8E6A46") + zettel(R.C(x, y, 0.04), 3, 3, 32, 44, 0, 8)
    o.push(schale(R, LAGER[n]))
    if (n === 0) {
        const W = R.C(-2.9, 0, 0.01); o.push(...[[30, 0, 110, 150], [210, 0, 90, 190], [360, 0, 130, 120]].map(([x, y, b, h]) => voll([W.P(x, y), W.P(x + b, y), W.P(x + b, y + h), W.P(x, y + h)], heller("#A9A598", 0.45), 0.55)))
        o.push(re(R.C(0.05, 1.5, 0.03), 0, 0, 36, 50, "#8E6A46"), zettel(R.C(0.05, 1.5, 0.04), 3, 3, 30, 42, 0, 8), strippe(R, [[1.4, R.H, 0.9], [1.42, 1.9, 0.9]], 1.6), R.C(1.42, 1.9, 0.9).strich([[0, 0], [5, -5], [2, -12], [-5, -9]], 3.4))
        o.push(fleck(R, -1.3, 1.6, 0.6, 0.8, "#6A5C48", 0.4, 6), R.C(2.2, 0, 0.9).glied([[0, 0], [-30, 148]], [4, 4], F.holz, { w: 1.6 }), R.C(2.2, 0, 0.9).teil([[-12, 0, 1], [-7, 16], [7, 16], [14, 0, 1]], "#B99E62", { w: 1.6 }))
        const E = R.C(0.9, 0, 1.6); o.push(fleck(R, 0.9, 1.6, 0.35, 0.4), re(E, -24, 0, 48, 24, "#A08258"), E.striche([[[-24, 8], [24, 8]], [[-24, 16], [24, 16]]], 1.2), E.teil([[-2, 26], [6, 33], [18, 31], [24, 26], [18, 24]], "#8C8478", { w: 1.5 }), E.strich([[-2, 27], [-12, 25], [-20, 29]], 1.6), E.punkt(20, 28, 1))
        return o.join("")
    }
    if (n === 1) {
        // Crates stacked by size. Someone has already tried to pull something out of the bottom one
        o.push(kegel(R, 1.5, 2.3, 1.0, { weit: 1.5, o: 0.34 }), zettelbrett(1.02, 1.42), stiel(R.C(2.72, 0, 0.5), [0, 0], [-24, 148]), R.C(2.72, 0, 0.5).teil([[-13, 0, 1], [-7, 16], [7, 16], [13, 0, 1]], "#B99E62", { w: 1.6 }))
        o.push(fleck(R, -1.1, 1.0, 2.2, 0.9))
        o.push(K(-2.36, 0.12, 0, 1.22, 0.8, "holz", 2, "#A8804E", 0.8), K(-1.06, 0.12, 0, 1.22, 0.8, "holz", 3, "#B58B55", 0.8), K(0.24, 0.12, 0, 1.22, 0.8, "holz", 1, "#9E7748", 0.8))
        o.push(K(-1.98, 0.18, 0.8, 0.92, 0.56, "muni", 4, undefined, 0.66), K(-1.0, 0.18, 0.8, 0.92, 0.56, "holz", 1, "#C09A62", 0.66), K(-0.02, 0.18, 0.8, 0.92, 0.56, "blech", 4, undefined, 0.66))
        o.push(K(-1.68, 0.24, 1.36, 0.64, 0.4, "karton", 1, undefined, 0.52), K(-1.0, 0.24, 1.36, 0.64, 0.4, "holz", 6, "#A47C4C", 0.52), K(-0.32, 0.24, 1.36, 0.64, 0.4, "karton", 2, "#CDB488", 0.52))
        o.push(K(-1.32, 0.3, 1.76, 0.44, 0.28, "blech", 2, "#A7553A", 0.4), K(-0.72, 0.3, 1.76, 0.44, 0.28, "holz", 2, "#C39A46", 0.4), K(-1.02, 0.34, 2.04, 0.3, 0.2, "muni", 2, "#5E8A90", 0.3))
        // Scarf stuck under the lid, crowbar wedged in, the rope on the handle has snapped
        const V = R.C(-1.06, 0, 0.94); o.push(V.teil([[14, 79, 1], [34, 79, 1], [36, 62], [31, 44], [27, 47], [23, 42], [19, 47], [13, 43], [15, 62]], F.rot, { w: 1.7, tiefe: 3 }), V.falten([[[20, 77], [19, 50], 0.05], [[28, 77], [28, 50], -0.05]], 1.2), V.striche([[[14, 56], [35, 57]], [[13.6, 51], [33.4, 52]]], 1.6, F.papier))
        o.push(brecheisen(V, [[-44, 76], [-52, 71], [-66, 50], [-84, 22], [-86, 17]], "#4F7F9A"))
        const S = R.C(-1.06, 0, 1.0); o.push(S.strich([[-10, 33], [-10, 24], [10, 24], [10, 33]], 5), S.strich([[-10, 33], [-10, 24], [10, 24], [10, 33]], 2.4, "#D9C59A"), S.strich([[2, 24], [6, 8], [18, -10], [44, -20], [64, -17]], 4.2), S.strich([[2, 24], [6, 8], [18, -10], [44, -20], [64, -17]], 2, "#D9C59A"), S.striche([[[64, -17], [71, -13]], [[64, -17], [72, -18]], [[64, -17], [70, -22]]], 1.6))
        o.push(katze(R.C(0.02, 1.36, 0.6, { gross: 1.2 }), "schlaf", "#6E6A62"))
        o.push(haengelampe(R, 1.5, 1.0, 2.3, { art: "birne", gross: 1.25 }))
        // Sacks, also by size
        o.push(fleck(R, 2.0, 1.5, 1.1, 0.5), sack(R.C(1.42, 0, 1.4), 0, 0, 62, 62), sack(R.C(2.03, 0, 1.45), 0, 0, 48, 46, "#A39478"), sack(R.C(2.52, 0, 1.5), 0, 0, 34, 32, "#C2B28A"))
        return o.join("")
    }
    if (n === 2) {
        // Shelves of guard rails, engine and safe at the bottom. The board bends but holds
        o.push(kegel(R, -1.75, 2.42, 1.1, { weit: 1.5, o: 0.36 }), kegel(R, 1.6, 2.42, 1.1, { weit: 1.4, o: 0.36 }), zettelbrett(1.72, 1.42))
        o.push(plankenregal(R, [-3.0, -0.92, 1.16], [0.3, 1.0, 1.7], { ueber: [0, 0.26], saat: 5, durch: [[0.05, 0.02], [0.02, 0.035], [0.015, 0.02]], fuell: (i, y) => {
            const L1 = R.C(-1.96, y - 0.03, 0.38), L2 = R.C(0.12, y, 0.38)
            if (i === 0) return tresor(R.C(-2.44, y - 0.03, 0.38), 0, 0, 52, 42) + motorblock(R.C(-1.5, y - 0.035, 0.38, { gross: 1.12 }), 0, 0) + K(-0.42, 0.14, y, 0.72, 0.4, "muni", 1, undefined, 0.4) + K(0.42, 0.14, y, 0.7, 0.44, "holz", 3, undefined, 0.4) + kanister(L2, 82, 0, 40)
            if (i === 1) return ware(R, zufall(71), -2.36, y, 0.38, 1.1, 0.44, { arten: ["karton", "kanister", "kiste"], g: 1.7 }) + sack(L1, 44, -1, 44, 40) + sack(L1, 82, -1, 36, 34, "#A39478") + reifen(L2, -58, -1, 58, 3) + B0.amboss(L2, 10, 0, 0.92) + ware(R, zufall(79), 0.82, y, 0.38, 0.56, 0.44, { arten: ["kiste", "radio"], g: 1.7 })
            return K(-2.5, 0.12, y, 0.66, 0.42, "karton", 1, undefined, 0.42) + ware(R, zufall(74), -1.5, y, 0.38, 1.1, 0.46, { arten: ["dosen", "helm", "karton"], g: 1.7 }) + ware(R, zufall(83), -0.32, y, 0.38, 0.95, 0.46, { arten: ["kiste", "glaeser", "karton"], g: 1.7 }) + K(0.62, 0.12, y, 0.8, 0.4, "blech", 1, undefined, 0.42)
        } }))
        // Leftover rails lean against the wall, barrels next to them
        for (const [a, d, h] of [[1.98, 0.1, 2.02], [2.26, 0.16, 1.86]]) { const V = (u, w) => R.P(a + d * w / h + u, w, 0.1 + 0.3 * (1 - w / h)), st = (u0, u1, f) => voll([V(u0, 0), V(u1, 0), V(u1, h), V(u0, h)], f), p = [V(0, 0), V(0.24, 0), V(0.24, h), V(0, h)]; o.push(st(0, 0.24, "#BFC8C3"), st(0.02, 0.05, "#F0F2EA"), st(0.09, 0.15, "#758488"), st(0.15, 0.18, "#EEF1E9"), B0.textur(p, "rost2"), linie(linienzug([V(0.09, 0), V(0.09, h)]) + linienzug([V(0.15, 0), V(0.15, h)]), 1), ...[0.4, 1.1, 1.75].filter(w => w < h - 0.1).map((w, i) => voll([V(0.095, w), V(0.145, w), V(0.145, w + 0.1), V(0.095, w + 0.1)], i % 2 ? "#FFF3C8" : F.rot)), umriss(p, 1.9)) }
        o.push(haengelampe(R, -1.75, 1.1, 2.42, { farbe: "#6F7A48", gross: 1.15 }), haengelampe(R, 1.6, 1.1, 2.42, { farbe: "#6F7A48", gross: 1.15 }))
        o.push(fass3(R, { x: 2.86, q: 0.5, r: 0.3, h: 0.92, farbe: "#5E8A90" }), katze(R.C(2.86, 0.92, 0.8, { gross: 1.15 }), "sitz", "#6E6A62"), fass3(R, { x: 2.3, q: 0.85, r: 0.3, h: 0.92, farbe: "#A7553A" }))
        // Wrench and box of screws from the assembly
        o.push(fleck(R, 0.5, 1.75, 0.5, 0.4), K(0.42, 1.45, 0, 0.62, 0.26, "holz", 1, "#A67A48", 0.45), ...[[-14, 27], [-6, 29], [3, 27], [11, 28.6], [18, 27]].map(([a, b], i) => R.C(0.42, 0, 1.7).kreis(a, b, 3.4, i % 2 ? F.stahlhell : "#A9883C", { w: 1.2 })), R.C(1.12, 0, 1.85, { dreh: 74 }).glied([[0, -20], [0, 22]], [4, 4], F.stahlhell, { w: 1.6 }), R.C(1.12, 0, 1.85, { dreh: 74 }).teil([[-7, 20], [-8, 30], [-3, 34, 1], [-3, 26, 1], [3, 26, 1], [3, 34, 1], [8, 30], [7, 20]], F.stahlhell, { w: 1.6 }))
        return o.join("")
    }
    if (n === 3) {
        // Trolley with a heavy crate, it squeaks on the way back
        o.push(roehre(R, -1.75, 0.55, 2.3), roehre(R, 1.75, 0.55, 2.3), lichtfall(R, 0, 0.6, R.H - 0.2, 5.7, 6.4, 0, "#FFF6CC", 0.4), zettelbrett(-0.72, 1.42))
        o.push(plankenregal(R, [-3.02, -1.06], [0.3, 0.98, 1.66], { saat: 9, ueber: [0, 0.24], h: 2.25, durch: [[0.03], [0.02], [0.012]], fuell: (i, y) => i === 0 ? motorblock(R.C(-2.52, y - 0.02, 0.38, { gross: 1.1 }), 0, 0) + tresor(R.C(-1.62, y - 0.02, 0.38), 0, 0, 54, 42) : i === 1 ? K(-2.55, 0.14, y, 0.74, 0.4, "muni", 1, undefined, 0.4) + K(-1.6, 0.14, y, 0.74, 0.4, "muni", 2, "#6E7C5A", 0.4) : K(-2.6, 0.14, y, 0.6, 0.38, "karton", 1, undefined, 0.4) + K(-1.98, 0.14, y, 0.56, 0.38, "karton", 2, "#CDB488", 0.4) + ware(R, zufall(75), -1.42, y, 0.38, 0.5, 0.4, { arten: ["dosen"], g: 1.7 }) }))
        // Heavy crates on the right
        o.push(palette(R, 2.42, 0.12, 1.6, 0.95), K(2.42, 0.16, 0.145, 1.44, 0.78, "holz", 3, "#A8804E", 0.86), K(2.42, 0.2, 0.925, 1.3, 0.72, "holz", 2, "#C09A62", 0.8), kistenzeichen(R.C(2.42, 1.09, 1.0, { gross: 1.25 })))
        // Keep-clear area with pallet, the load above it
        o.push(sperrflaeche(R, -0.55, 1.45, 1.15, 2.6), fleck(R, 0.42, 1.85, 0.85, 1.1, F.tinte, 0.34), palette(R, 0.42, 1.5, 1.45, 0.75))
        o.push(laufkatze(R, 0.42, 1.55, 1.98, (x, y) => kiste3(R, { x, q: 1.2, y: y - 1.0, b: 1.42, h: 0.74, t: 0.75, saat: 3, farbe: "#C29A5E" }) + kistenzeichen(R.C(x, y - 0.8, 1.96, { gross: 1.35 })) + gehaenge(R, x, y, 1.55, 1.42) + [-0.6, 0.6].map(k => R.linie([[x + k, y - 0.26, 1.55], [x + k, y - 0.26, 1.96], [x + k, y - 1.0, 1.96]], 4.2) + R.linie([[x + k, y - 0.26, 1.55], [x + k, y - 0.26, 1.96], [x + k, y - 1.0, 1.96]], 2, "#D9C59A")).join("") + katze(R.C(x - 0.36, y - 0.26, 1.72, { gross: 1.1 }), "schlaf", "#6E6A62")))
        // Pallet truck
        const Hx = -2.0; o.push(fleck(R, Hx, 2.15, 0.7, 0.4), R.kiste({ x: Hx, q: 1.85, y: 0.12, b: 1.15, h: 0.06, t: 0.55, farbe: "#D9A33C" }), ...[-0.45, 0.45].map(k => R.C(Hx + k, 0.07, 2.36).kreis(0, 0, 7.4, F.stahldunkel, { w: 1.6 }) + R.C(Hx + k, 0.07, 2.36).punkt(0, 0, 2.2, F.stahlhell)), K(Hx + 0.12, 1.9, 0.18, 0.62, 0.36, "karton", 1, undefined, 0.44), brecheisen(R.C(Hx - 0.54, 0.16, 2.15), [[0, 0], [-16, 66], [-26, 70]], F.rot))
        return o.join("")
    }
    if (n === 4) {
        // Breakthrough: the walled-up room behind is empty and is only now being lit
        const tu = [-1.42, 0.78, 2.42], H2 = 2.62, tief = -7, xl = -1.52, xr = 0.86, loch = [[-1.24, 0], [-1.24, 0.5], [-1.08, 0.5], [-1.08, 0.87], [-1.22, 0.87], [-1.22, 1.5], [-1.06, 1.5], [-1.06, 1.87], [-0.88, 1.87], [-0.88, 2.12], [-0.5, 2.12], [-0.5, 2.25], [0.12, 2.25], [0.12, 2.0], [0.38, 2.0], [0.38, 1.62], [0.55, 1.62], [0.55, 1.12], [0.42, 1.12], [0.42, 0.75], [0.58, 0.75], [0.58, 0.25], [0.66, 0.25], [0.66, 0]].map(p => R.P(p[0], p[1], 0))
        o.push(roehre(R, -2.3, 0.55, 1.5), roehre(R, 2.05, 0.55, 2.2), lichtfall(R, -2.3, 0.6, R.H - 0.2, 1.4, 1.9, 0, "#FFF9DC", 0.4), lichtfall(R, 2.05, 0.6, R.H - 0.2, 2.1, 2.7, 0, "#FFF9DC", 0.4))
        // Lintel and remains of the brickwork
        const feld = [R.P(tu[0], 0, 0), R.P(tu[1], 0, 0), R.P(tu[1], tu[2], 0), R.P(tu[0], tu[2], 0)]; o.push(voll(feld, "#B9785A"), B0.textur(feld), beschnitten(feld, B0.ziegel(R.wand.hinten, zufall(8), "#B9785A", 0.4, { a0: tu[0] + R.B, a1: tu[1] + R.B, b0: 0, b1: tu[2], dichte: 1, bunt: 0.5, o: 0.8 })), umriss(feld, 2), R.kiste({ x: (tu[0] + tu[1]) / 2, q: 0, y: tu[2], b: 2.5, h: 0.17, t: 0.05, farbe: "#849698", w: 1.9, auf: (E, i, [l, h]) => i ? "" : form(reihe(7, k => kreisPfad(...E(0.14 + k * (l - 0.28) / 6, h / 2), 1.7)).join(""), F.tinte) }))
        const P2 = (x, y, q) => R.P(x, y, q), hw = [P2(xl, 0, tief), P2(xr, 0, tief), P2(xr, H2, tief), P2(xl, H2, tief)], bod = [P2(xl, 0, 0), P2(xr, 0, 0), P2(xr, 0, tief), P2(xl, 0, tief)], inn = []
        inn.push(voll(hw, "#EBD9A4"), voll(bod, "#C9B488"), voll([P2(xl, 0, 0), P2(xl, 0, tief), P2(xl, H2, tief), P2(xl, H2, 0)], "#B5A27E"), voll([P2(xr, 0, 0), P2(xr, 0, tief), P2(xr, H2, tief), P2(xr, H2, 0)], "#D3BE8E"), voll([P2(xl, H2, 0), P2(xr, H2, 0), P2(xr, H2, tief), P2(xl, H2, tief)], "#9C8E72"), B0.textur(hw))
        const lx = -0.32, lp = P2(lx, 1.9, -2.6); inn.push(voll([[lp[0] - 4, lp[1]], [lp[0] + 4, lp[1]], P2(lx + 0.95, 0, tief), P2(lx - 0.95, 0, tief)], "#FFF6D4", 0.6), form(kreisPfad(...P2(lx, 0, -3), 34, 8), "#FFF6D4", 0.7))
        inn.push(linie(eckig(hw) + [[xl, 0], [xr, 0], [xr, H2], [xl, H2]].map(([a, b]) => linienzug([P2(a, b, 0), P2(a, b, tief)])).join(""), 1.8), linie([-1, 0.35].map(a => linienzug([P2(a, 0, tief), P2(a, H2, tief)])).join("") + linienzug([P2(xl, 1.3, tief), P2(xr, 1.3, tief)]) + [-1.6, -4].map(q => linienzug([P2(xl, 0, q), P2(xr, 0, q)])).join("") + [-1, 0.35].map(a => linienzug([P2(a, 0, 0), P2(a, 0, tief)])).join(""), 1, F.tinte, 0.45))
        // Footprints in the dust leading in, light bulb on the wire
        inn.push(form(reihe(8, i => { const p = P2(-0.2 + (i % 2) * 0.22 - i * 0.02, 0, -0.3 - i * 0.62), s = R.mass(-0.3 - i * 0.62) / 56; return kreisPfad(p[0], p[1], 2.6 * s, 3.6 * s * 0.6) + kreisPfad(p[0], p[1] + 3 * s, 1.8 * s, 1.1 * s) }).join(""), "#8A7650", 0.9))
        inn.push(linie(linienzug([P2(lx, H2, -2.6), [lp[0], lp[1] - 9]]), 1.6), form(kreisPfad(lp[0], lp[1], 14), "#FFF0B0", 0.75), voll([[lp[0] - 2.4, lp[1] - 9], [lp[0] + 2.4, lp[1] - 9], [lp[0] + 2.4, lp[1] - 4], [lp[0] - 2.4, lp[1] - 4]], "#3E3A34"), form(kreisPfad(...lp, 4.6, 5.2), "#FFFDEB"), linie(kreisPfad(...lp, 4.6, 5.2), 1.3))
        // Reveal: thickness of the wall left and top
        const ri = loch.map(p => [p[0], p[1]]), dx = 5; inn.push(voll(ri.slice(0, 13).concat(ri.slice(0, 13).reverse().map(p => [p[0] + dx, p[1] + 2])), "#8E5640"), linie(eckig(ri.slice(0, 13).map(p => [p[0] + dx, p[1] + 2]), false), 1.2))
        o.push(beschnitten(loch, inn), umriss(loch, 2.4))
        // Broken-out bricks neatly stacked, sledgehammer next to them
        o.push(fleck(R, 1.0, 0.75, 0.5, 0.5)); for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - (j > 2 ? 1 : 0); i++) o.push(R.kiste({ x: 0.74 + i * 0.24 + (j % 2) * 0.05, q: 0.42, y: j * 0.115, b: 0.225, h: 0.11, t: 0.3, farbe: ["#B9785A", "#A9674A", "#C68A68"][(i + j) % 3], w: 1.4, strich: 0.2 }))
        const V = R.C(-1.42, 0, 0.55); o.push(stiel(V, [-6, 4], [8, 92]), V.eck([[-20, -1], [6, -1], [6, 12], [-20, 12]], "#75858C", { w: 1.8, glanz: 0.6 }))
        // Cages with signs
        o.push(kaefig(R, -2.42, 0.1, 1.5, 2.1, 0.72, 85, { schild: "patrone", farbe: "#E0A93C", arten: [["kiste", "kiste", "kanister"], ["kiste", "dosen", "helm"]] }))
        o.push(kaefig(R, 1.92, 0.1, 1.2, 2.1, 0.72, 91, { schild: "tropfen", farbe: "#6FB0B4", arten: [["kanister", "kanister", "kanister"], ["flaschen", "glaeser"]] }), kaefig(R, 2.96, 0.1, 0.74, 2.1, 0.72, 98, { schild: "zahnrad", farbe: "#D9785A", arten: [["kiste"], ["dosen", "radio"]] }))
        // Gangway, crane parked, pallet truck with the first crates for the new room
        o.push(...[-0.95, 0.35].map(a => R.linie([[a, 0, 0.1], [a, 0, 3]], 4.6, "#E8B93A")), laufkatze(R, 1.3, 1.55, 2.12, null, { stumm: true, steuer: false }), katze(R.C(-0.62, 0, 0.5, { gross: 1.15 }), "sitz", "#6E6A62"))
        o.push(palette(R, 1.79, 1.8, 1.5, 0.7), K(1.42, 1.85, 0.145, 0.66, 0.36, "blech", 1, undefined, 0.58), K(2.16, 1.85, 0.145, 0.66, 0.36, "blech", 1, "#8A9C7A", 0.58))
        return o.join("")
    }
    // The old tunnel, dry and full of compartments. The wall in front of it also consists only of compartments now
    const tx = 0, tb = 1.42, th = 2.66, ka = 1.3, Q = [0, -1, -2.2, -3.6, -5.3, -7.4, -10.1, -13.7, -18.5, -25.6, -37], bo = (q, k = 1) => { const p = [[tx - tb * k, 0]]; for (let i = 0; i <= 16; i++) { const g = Math.PI - i / 16 * Math.PI; p.push([tx + Math.cos(g) * tb * k, ka + Math.sin(g) * ((th - ka) + tb * (k - 1))]) } p.push([tx + tb * k, 0]); return p.map(v => R.P(v[0], v[1], q)) }
    const mund = bo(0), inn = []
    for (let i = 0; i < Q.length - 1; i++) { const a = bo(Q[i]), b = bo(Q[i + 1]), dk = i / 10; for (let k = 0; k + 1 < a.length; k++) { const s = k < 6 ? 0 : k < 11 ? 0.34 : 0.16, f = misch("#D2C5A2", "#8E8875", s); inn.push(voll([a[k], a[k + 1], b[k + 1], b[k]], misch(f, i % 2 ? "#F3DDA0" : "#B9AB88", 0.22 + dk * 0.25))) } inn.push(voll([R.P(tx - tb, 0, Q[i]), R.P(tx + tb, 0, Q[i]), R.P(tx + tb, 0, Q[i + 1]), R.P(tx - tb, 0, Q[i + 1])], i % 2 ? "#D9C595" : "#C4B58E"), linie(eckig(b, false), Math.max(0.8, 1.5 - i * 0.12), F.tinte, 0.7)) }
    const ende = bo(Q[Q.length - 1]); inn.push(voll(ende, "#FFF2BE"), linie(eckig(ende), 1.3))
    let fu = ""; for (let k = 1; k < 18; k += 2) fu += linienzug([bo(0)[k], bo(-37)[k]]); inn.push(linie(fu, 0.9, F.tinte, 0.3))
    for (let i = 0; i < 26; i++) { const q = 0.2 - i * 0.55 - i * i * 0.02; inn.push(R.linie([[tx - 0.42, 0, q], [tx + 0.42, 0, q]], Math.max(0.8, 3.2 - i * 0.12), "#7A6040", 0.85)) } for (const k of [-0.28, 0.28]) inn.push(R.linie([[tx + k, 0, 3], [tx + k, 0, -37]], 3), R.linie([[tx + k, 0, 3], [tx + k, 0, -37]], 1.2, F.stahlhell))
    // Compartments on both tunnel walls into the depth, one column and one colour per section. The front face and the end also consist of compartments
    const FT = ["#C9A048", "#5F958C", "#BC6A42", "#8A9A54", "#7489A6"], ho = 1.8, zeilen = 5, fach = (E, u0, u1, v0, v1, f, w, zeichen) => { const p = [E(u0, v0), E(u1, v0), E(u1, v1), E(u0, v1)], s = [[0.2, 0.52], [0.8, 0.52], [0.8, 0.84], [0.2, 0.84]].map(([a, b]) => E(mix(u0, u1, a), mix(v0, v1, b))); return voll(p, f) + (zeichen ? voll(s, F.papier) + (zeichen > 1 ? linie(eckig(s) + linienzug([E(mix(u0, u1, 0.3), mix(v0, v1, 0.68)), E(mix(u0, u1, 0.62), mix(v0, v1, 0.68))]), 1) : "") + form(kreisPfad(...E((u0 + u1) / 2, mix(v0, v1, 0.26)), zeichen > 1 ? 2 : 1.1), zeichen > 1 ? F.ockerhell : F.tinte) + (zeichen > 1 ? linie(kreisPfad(...E((u0 + u1) / 2, mix(v0, v1, 0.26)), 2), 0.9) : "") : "") + linie(eckig(p), w, F.tinte, 0.85) }
    const EN = (u, v) => R.P(tx - 1.02 + u * 2.04, v, -37); inn.push(voll([EN(0, 0), EN(1, 0), EN(1, ho), EN(0, ho)], "#A07A52")); for (let a = 0; a < 5; a++) for (let v = 0; v < 4; v++) inn.push(fach(EN, (a + 0.08) / 5, (a + 0.92) / 5, 0.06 + v * 0.43, 0.44 + v * 0.43, heller(FT[(a + v * 2) % 5], 0.2), 0.7, 0))
    for (let i = Q.length - 2; i >= 0; i--) for (const k of [-1, 1]) {
        const q0 = i ? Q[i] : -0.14, q1 = Q[i + 1], xi = tx + k * (tb - 0.4), xa = tx + k * (tb + 0.1), E = (u, v) => R.P(xi, v, mix(q0, q1, u)), r = zufall(i * 13 + (k > 0 ? 5 : 2)), W = [E(0, 0), E(1, 0), E(1, ho), E(0, ho)]
        inn.push(voll([R.P(xi, ho, q0), R.P(xa, ho, q0), R.P(xa, ho, q1), R.P(xi, ho, q1)], "#C09A68"), linie(linienzug([R.P(xi, ho, q0), R.P(xi, ho, q1)]), 1.4), voll(W, k < 0 ? "#8A6846" : "#A98258"))
        for (let v = 0; v < zeilen; v++) { const g = r(), f = g < 0.16 ? "#6A5540" : FT[(i + (g > 0.86 ? 2 : 0) + (k > 0 ? 1 : 0)) % 5], v0 = 0.08 + v * 0.34; inn.push(fach(E, 0.1, 0.9, v0, v0 + 0.3, g < 0.16 ? f : k < 0 ? dunkler(f, 0.08) : heller(f, g > 0.6 ? 0.22 : 0.08), i < 6 ? 1 : 0.7, g > 0.16 && i < 6 ? 1 : 0)) }
        inn.push(linie(eckig(W), i > 5 ? 0.9 : 1.3))
        if (!i) { const S = (u, v) => R.P(mix(Math.min(xi, xa), Math.max(xi, xa), u), v, q0), hin = k < 0 ? [0.24, 0.94] : [0.06, 0.76]; inn.push(voll([S(0, 0), S(1, 0), S(1, ho), S(0, ho)], "#8E6A46")); for (let v = 0; v < zeilen; v++) inn.push(fach(S, hin[0], hin[1], 0.08 + v * 0.34, 0.38 + v * 0.34, FT[(v * 2 + (k > 0 ? 1 : 3)) % 5], 1.3, 2)); inn.push(linie(eckig([S(0, 0), S(1, 0), S(1, ho), S(0, ho)]), 1.9)) }
    }
    // Lamps on both sides above the compartments, one in front at the crown
    for (let i = 7; i >= 0; i--) for (const k of [-1, 1]) { const q = mix(Q[i], Q[i + 1], 0.55), p = R.P(tx + k * 1.0, 2.08, q), s = R.mass(q); inn.push(form(kreisPfad(p[0], p[1], s * 0.17), "#FFF0B0", 0.6), form(kreisPfad(p[0], p[1], s * 0.062), "#FFFDEB"), linie(kreisPfad(p[0], p[1], s * 0.062), Math.max(0.8, 1.5 - i * 0.1))) }
    { const p = R.P(tx, 2.34, -0.4), s = R.mass(-0.4), h = [[p[0] - s * 0.2, p[1]], [p[0] - s * 0.07, p[1] - s * 0.13], [p[0] + s * 0.07, p[1] - s * 0.13], [p[0] + s * 0.2, p[1]]]; inn.push(linie(linienzug([R.P(tx, th, -0.4), p]), 1.7), voll(h, "#3F7F78"), linie(eckig(h), 1.7), form(kreisPfad(p[0], p[1] + s * 0.02, s * 0.09, s * 0.05), "#FFFDEB"), linie(kreisPfad(p[0], p[1] + s * 0.02, s * 0.09, s * 0.05), 1)) }
    o.push(beschnitten(mund, inn))
    // Brick arch with keystone
    const aussen = bo(0, 1.12), ring = aussen.concat(mund.slice().reverse()); o.push(voll(ring, "#BC7C5C"), B0.textur(ring), voll([mund[8], mund[10], aussen[10], aussen[8]], "#D8C9A0"), linie(aussen.map((p, i) => linienzug([p, mund[i]])).join("") + [0.33, 0.66].flatMap(t => [linienzug([R.P(tx - tb * 1.12, ka * t, 0), R.P(tx - tb, ka * t, 0)]), linienzug([R.P(tx + tb, ka * t, 0), R.P(tx + tb * 1.12, ka * t, 0)])]).join(""), 1.3), umriss(ring, 2.3), umriss([mund[8], mund[10], aussen[10], aussen[8]], 1.8))
    // Cabinet walls of compartments, ladder on rollers on the brass rail
    for (const [k, sa] of [[-1, 21], [1, 34]]) { const x = k * 2.5; o.push(faecherwand(R, x, 1.68, 2.5, 5, 8, sa)); o.push(R.linie([[x - 0.84, 2.36, 0.42], [x + 0.84, 2.36, 0.42]], 4.2), R.linie([[x - 0.84, 2.36, 0.42], [x + 0.84, 2.36, 0.42]], 2, F.ockerhell)) }
    o.push(leiter(R, 2.5, 0.95, 2.36, 0.24), ...[-16, 16].map(a => R.C(2.5, 0.03, 0.97).kreis(a, 0, 4.4, F.stahldunkel, { w: 1.4 })))
    o.push(laufkatze(R, -2.92, 1.55, 2.3, null, { stumm: true, steuer: false }))
    // Mine cart on the rails, the cat sits on top
    for (let i = 0; i < 7; i++) { const q = 0.32 + i * 0.42; o.push(R.linie([[tx - 0.46, 0, q], [tx + 0.46, 0, q]], 5), R.linie([[tx - 0.45, 0, q], [tx + 0.45, 0, q]], 2.8, "#9A7B52")) }
    for (const k of [-0.28, 0.28]) o.push(R.linie([[tx + k, 0, 0], [tx + k, 0, 3]], 4), R.linie([[tx + k, 0, 0], [tx + k, 0, 3]], 1.8, F.stahlhell))
    o.push(fleck(R, tx, 1.9, 0.85, 0.7), R.kiste({ x: tx, q: 1.4, y: 0.17, b: 1.06, h: 0.1, t: 0.85, farbe: "#5F7378" }), ...[-0.32, 0.32].map(k => R.C(tx + k, 0.12, 2.27).kreis(0, 0, 12, F.stahl, { w: 1.8, glanz: 0.7 }) + R.C(tx + k, 0.12, 2.27).kreis(0, 0, 4, F.ocker, { w: 1.2 })), K(tx - 0.25, 1.45, 0.27, 0.5, 0.42, "muni", 1, undefined, 0.66), K(tx + 0.27, 1.45, 0.27, 0.48, 0.34, "holz", 3, undefined, 0.66), katze(R.C(tx + 0.26, 0.61, 1.85, { gross: 1.1 }), "sitz", "#6E6A62"))
    // Open drawer on the floor with odds and ends, card index box
    o.push(fleck(R, -2.15, 1.75, 0.5, 0.4), R.kiste({ x: -2.15, q: 1.5, b: 0.8, h: 0.3, t: 0.45, farbe: "#C39A46", auf: (E, i, [l, h]) => i ? "" : voll([E(l * 0.3, h * 0.5), E(l * 0.7, h * 0.5), E(l * 0.7, h * 0.86), E(l * 0.3, h * 0.86)], F.papier) + linie(eckig([E(l * 0.3, h * 0.5), E(l * 0.7, h * 0.5), E(l * 0.7, h * 0.86), E(l * 0.3, h * 0.86)]) + linienzug([E(l * 0.38, h * 0.68), E(l * 0.58, h * 0.68)]), 1.2) + form(kreisPfad(...E(l / 2, h * 0.24), 3), F.ockerhell) + linie(kreisPfad(...E(l / 2, h * 0.24), 3), 1.1) }), ...reihe(9, i => re(R.C(-2.15, 0.3, 1.72), -34 + i * 7.4, 0, 6, 9 + (i * 5 % 4) * 1.6, [F.papier, "#E9C98A", "#BCD3CC"][i % 3], { w: 1.1, tiefe: 0 })))
    return o.join("")
}
