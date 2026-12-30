// The nine buildings, 300 x 300 with transparent background. The lower right corner stays free for the crest.
// Usage: node bauten.mjs [names]   writes art/bauten/<name>.png
import { join } from "node:path"
import { ART, TINTE, TMP, aquarell, dunkler, eckig, federn, fleck, form, gruppe, heller, hof, kreis, kreisPfad, kurve, pngLesen, pngSchreiben, rastern, ring, schraffur, sichern, svg, umriss, vieleck, zufall } from "./figuren-stift.mjs"
import { FARBE, auf, balken, boden, busch, dachflaeche, fahne, flaeche, haus, kogge, laubbaum, mauer, mitte, raum, steine, tanne, tor, turm, wellen } from "./bauten-bausteine.mjs"

const GRUND = [[14, 214], [44, 186], [110, 166], [190, 164], [256, 180], [288, 206], [268, 232], [210, 246], [150, 270], [84, 268], [32, 246]]

function zaun(pts, w = 3) {
    const o = [], z = zufall(4)
    for (const h of [6, 13]) o.push(ring(kurve(pts.map(p => [p[0], p[1] - h])), TINTE, w + 1.4), ring(kurve(pts.map(p => [p[0], p[1] - h])), "#b98b58", w - 0.6))
    for (const p of pts) o.push(flaeche([[p[0] - 2, p[1]], [p[0] - 2, p[1] - 18 - z() * 2], [p[0] + 2.4, p[1] - 18], [p[0] + 2.4, p[1]]], "#b98b58", 1.7))
    return o
}
const fass = (x, y, k = 1) => [umriss([[x - 9 * k, y - 22 * k, 1], [x - 11.5 * k, y - 11 * k], [x - 9 * k, y, 1], [x, y + 3 * k], [x + 9 * k, y, 1], [x + 11.5 * k, y - 11 * k], [x + 9 * k, y - 22 * k, 1]], "#a5703f", 2.4), form(kreisPfad(x, y - 22 * k, 9 * k, 3.4 * k), "#d5aa6e"), ring(kreisPfad(x, y - 22 * k, 9 * k, 3.4 * k) + `M${x - 11 * k} ${y - 15 * k}Q${x} ${y - 10 * k} ${x + 11 * k} ${y - 15 * k}M${x - 11 * k} ${y - 6 * k}Q${x} ${y - 1 * k} ${x + 11 * k} ${y - 6 * k}`, TINTE, 1.8), fleck([[x + 3 * k, y - 18 * k], [x + 9 * k, y - 20 * k], [x + 10.5 * k, y - 11 * k], [x + 8 * k, y], [x + 3 * k, y + 2 * k]], "#3f2412", 0.4)]
const kiste = (x, y, w, h, farbe = "#c0915a") => { const p = raum(x, y), S = [p(w, 0), p(w, w * 0.8), p(w, w * 0.8, h), p(w, 0, h)]; return [flaeche([p(0, 0), p(w, 0), p(w, 0, h), p(0, 0, h)], farbe, 2.2), flaeche(S, dunkler(farbe, 0.35), 2.2), flaeche([p(0, 0, h), p(w, 0, h), p(w, w * 0.8, h), p(0, w * 0.8, h)], heller(farbe, 0.35), 2.2), federn([[p(0, 0, h * 0.5), p(w, 0, h * 0.5)], [p(w, 0, h * 0.5), p(w, w * 0.8, h * 0.5)]], 2)] }
// Trunk with cut face at the front left
function stamm(x, y, l, r, farbe = "#8f6238") {
    const dx = l * 0.72, dy = -l * 0.36
    return [umriss([[x, y - r, 1], [x + dx, y + dy - r, 1], [x + dx + r * 0.8, y + dy], [x + dx, y + dy + r, 1], [x, y + r, 1]], farbe, 2.4), vieleck([[x, y + r * 0.2], [x + dx + r * 0.7, y + dy + r * 0.1], [x + dx, y + dy + r], [x, y + r]], "#3f2412", 0.45), federn([[[x + r, y - r * 0.4], [x + dx * 0.8, y + dy * 0.8 - r * 0.5]], [[x + r * 1.4, y + r * 0.2], [x + dx * 0.6, y + dy * 0.6]]], 1.6), kreis(x, y, r + 1.2, TINTE), kreis(x, y, r - 1, "#ecc98e"), ring(kreisPfad(x, y, r * 0.55), "#9a6a35", 1.5), kreis(x, y, 1.6, "#9a6a35")]
}

function bauernhof() {
    const zz = zufall(2), o = [boden(GRUND, FARBE.gras, { zz })]
    // Field at the back right
    const f = [[176, 176], [226, 158], [284, 196], [232, 222]], q = auf(...f)
    o.push(vieleck(f, "#e0bb58"), federn(Array.from({ length: 9 }, (_, i) => [q((i + 0.5) / 9, 0.02), q((i + 0.5) / 9, 0.98)]), 2.6, { farbe: "#8c6420", an: 0.6, ab: 0.6 }), ring(eckig(f), TINTE, 2))
    o.push(laubbaum(34, 190, 92, { farbe: "#749a49" }))
    o.push(haus(38, 208, 100, 122, 34, 62, { dach: FARBE.stroh, dachart: "stroh", fach: 1, tuer: 0.5, tuerHoch: 0.2, fenster: [0.18, 0.82], seitenfenster: [0.22, 0.5, 0.78], traufe: 9, kamin: 0.66, zz }))
    // Sheaf and fence
    for (const [x, y, k] of [[226, 200, 1], [250, 190, 0.85]]) o.push(umriss([[x - 14 * k, y, 1], [x - 5 * k, y - 21 * k], [x - 15 * k, y - 42 * k, 1], [x, y - 47 * k], [x + 15 * k, y - 41 * k, 1], [x + 5 * k, y - 21 * k], [x + 14 * k, y, 1], [x, y + 4 * k]], "#efc64e", 2.4), federn([-9, -4, 2, 7].flatMap(d => [[[x + d * k, y], [x + d * 0.4 * k, y - 20 * k]], [[x + d * 0.4 * k, y - 24 * k], [x + d * 1.3 * k, y - 42 * k]]]), 1.9, { farbe: "#7f5514" }), ring(`M${x - 6 * k} ${y - 21 * k}L${x + 6 * k} ${y - 21 * k}`, "#8c3a24", 4 * k))
    o.push(zaun([[28, 240], [52, 253], [80, 261], [110, 264]]))
    return o
}

function saegewerk() {
    const zz = zufall(8), o = [boden(GRUND, "#cdb981", { zz })]
    o.push(tanne(40, 186, 96), tanne(68, 176, 118), tanne(262, 184, 88))
    // Open hall on posts
    const p = raum(84, 196), w = 78, d = 128, h = 52, r = 36
    o.push(vieleck([p(0, 0), p(w, 0), p(w, d), p(0, d)], "#8a6a45"), vieleck([p(0, d, h), p(w, d, h), p(w, d), p(0, d)], "#5a4330"), vieleck([p(0, 0, h), p(0, d, h), p(0, d), p(0, 0)], "#6b513a"))
    o.push(federn([[p(0, d * 0.3, h), p(0, d * 0.3)], [p(0, d * 0.6, h), p(0, d * 0.6)], [p(w * 0.33, d, h), p(w * 0.33, d)], [p(w * 0.66, d, h), p(w * 0.66, d)]], 2))
    // Trolley with saw blade
    o.push(stamm(118, 200, 106, 12, "#a87443"))
    const s = p(w * 0.62, d * 0.42)
    o.push(vieleck([[s[0] - 5, s[1] - 60], [s[0] + 5, s[1] - 62], [s[0] + 5, s[1] - 4], [s[0] - 5, s[1]]], "#dfe5e2"), ring(`M${s[0] - 5} ${s[1] - 60}L${s[0] - 5} ${s[1]}` + "l-4 -4l4 -4".repeat(6), TINTE, 1.6), ring(eckig([[s[0] - 5, s[1] - 60], [s[0] + 5, s[1] - 62], [s[0] + 5, s[1] - 4], [s[0] - 5, s[1]]]), TINTE, 2.2))
    const pfosten = [[p(0, 0), p(0, 0, h)], [p(w, 0), p(w, 0, h)], [p(w, d), p(w, d, h)], [p(w, d / 2), p(w, d / 2, h)], [p(w, 14, h), p(w, 0, h - 16)], [p(w, d / 2 - 14, h), p(w, d / 2, h - 16)], [p(w, d / 2 + 14, h), p(w, d / 2, h - 16)], [p(14, 0, h), p(0, 0, h - 16)], [p(w - 14, 0, h), p(w, 0, h - 16)], [p(0, 0, h), p(w, 0, h)]]
    o.push(balken(pfosten, 5.6))
    o.push(flaeche([p(0, 0, h), p(w, 0, h), p(w / 2, 0, h + r)], "#c79b62", 2.4), federn([0.2, 0.35, 0.5, 0.65, 0.8].map(t => [p(w * t, 0, h), p(w * t, 0, h + r * (1 - Math.abs(t - 0.5) * 2))]), 1.8, { an: 0.6, ab: 0.6 }))
    const e = 7, k = e * r / (w / 2)
    o.push(dachflaeche(p(w / 2, -e, h + r), p(w / 2, d + e, h + r), p(w + e, d + e, h - k), p(w + e, -e, h - k), "#a9794a", { zz, art: "bretter" }), ring(eckig([p(-e, -e, h - k), p(w / 2, -e, h + r), p(w + e, -e, h - k)], false), TINTE, 6.6), ring(eckig([p(-e, -e, h - k), p(w / 2, -e, h + r), p(w + e, -e, h - k)], false), "#dcb880", 3))
    // Logs at the front left
    for (const [x, y] of [[38, 240], [66, 252], [94, 264], [52, 220], [80, 232], [66, 200]]) o.push(stamm(x, y, 58, 14))
    return o
}

function steinbruch() {
    const zz = zufall(6), o = [boden(GRUND, "#cfc09a", { zz, gras: 8 })], f = FARBE.fels
    // Quarry face in steps
    o.push(umriss([[24, 208, 1], [30, 150, 1], [52, 128, 1], [60, 86, 1], [92, 62, 1], [120, 66, 1], [140, 44, 1], [178, 52, 1], [196, 80, 1], [230, 88, 1], [246, 122, 1], [270, 140, 1], [282, 200, 1], [200, 216, 1], [110, 220, 1]], f, 3.2))
    o.push(vieleck([[140, 44], [178, 52], [196, 80], [230, 88], [246, 122], [270, 140], [282, 200], [214, 212], [206, 150], [178, 116], [166, 84]], "#7d7064", 0.8))
    o.push(vieleck([[60, 88], [92, 64], [120, 68], [140, 46], [164, 82], [134, 92], [104, 90], [70, 106]], "#efe7d2"), vieleck([[30, 152], [52, 130], [104, 136], [150, 126], [176, 118], [204, 150], [146, 158], [92, 164], [40, 166]], "#efe7d2"))
    o.push(federn([[[66, 106], [60, 128]], [[86, 100], [84, 132]], [[106, 92], [108, 134]], [[132, 94], [134, 128]], [[156, 86], [160, 122]], [[44, 168], [42, 206]], [[66, 168], [68, 214]], [[92, 166], [90, 218]], [[122, 162], [124, 218]], [[150, 160], [148, 216]], [[178, 156], [184, 214]]], 2.6))
    o.push(federn([[[104, 90], [70, 106]], [[164, 84], [134, 92], [104, 90]], [[204, 150], [146, 158], [92, 164], [40, 166]]], 2.8), schraffur([[190, 90], [232, 96], [262, 144], [272, 194], [220, 206], [210, 150]], { winkel: 70, abstand: 7, w: 2.1 }))
    o.push(federn([[[44, 186], [66, 184]], [[92, 192], [122, 190]], [[124, 176], [150, 176]], [[150, 196], [182, 192]], [[62, 116], [84, 116]], [[108, 112], [132, 112]]], 2))
    // Treadwheel crane
    o.push(balken([[[176, 212], [196, 92]], [[226, 210], [196, 92]], [[196, 92], [100, 52]], [[212, 150], [128, 64]]], 7))
    o.push(kreis(205, 182, 33, TINTE), kreis(205, 182, 30, "#c0915a"), kreis(205, 182, 23, TINTE), kreis(205, 182, 20.5, "#d9c39a"), ring(Array.from({ length: 4 }, (_, i) => { const a = i * Math.PI / 4 + 0.2, c = Math.cos(a) * 24, s = Math.sin(a) * 24; return `M${205 - c} ${182 - s}L${205 + c} ${182 + s}` }).join(""), TINTE, 5.4), ring(Array.from({ length: 4 }, (_, i) => { const a = i * Math.PI / 4 + 0.2, c = Math.cos(a) * 24, s = Math.sin(a) * 24; return `M${205 - c} ${182 - s}L${205 + c} ${182 + s}` }).join(""), FARBE.holz, 2.6), kreis(205, 182, 5, TINTE), kreis(205, 182, 2.8, FARBE.gold))
    o.push(ring("M100 52L100 158M100 52L196 92", TINTE, 2), kreis(100, 52, 6, TINTE), kreis(100, 52, 3.4, "#c0915a"))
    // Block on the rope and blocks on the ground
    o.push(ring("M100 156L84 170M100 156L118 170", TINTE, 2), kiste(80, 194, 26, 22, "#e6dcc4"))
    o.push(kiste(30, 244, 34, 26, "#e6dcc4"), kiste(78, 256, 40, 26, "#ded2b6"), kiste(54, 226, 30, 24, "#ece3cc"), kiste(134, 248, 26, 18, "#e6dcc4"))
    return o
}

function muehle() {
    const zz = zufall(3), o = [boden(GRUND, FARBE.gras, { zz })]
    o.push(busch(42, 206, 17), laubbaum(258, 194, 74, { farbe: "#86a64c" }))
    o.push(haus(148, 224, 50, 74, 26, 34, { dach: FARBE.stroh, dachart: "stroh", fach: 1, fenster: [0.2, 0.8], seitenfenster: [0.3, 0.7], giebelfenster: 0, zz }))
    // conning tower
    o.push(umriss([[82, 228, 1], [96, 116, 1], [156, 116, 1], [172, 228, 1], [128, 244]], "#f3ead4", 3), vieleck([[132, 117], [155, 117], [170, 228], [132, 242]], "#a08a6c", 0.6))
    o.push(steine(auf([100, 124], [152, 124], [166, 226], [88, 226]), zz, 70, 104, 0.2))
    o.push(form("M112 232L112 208A13 13 0 0 1 138 208L138 236Q124 238 112 232Z", "#5b3a22"), ring("M112 232L112 208A13 13 0 0 1 138 208L138 236", TINTE, 2.4))
    for (const [x, y] of [[126, 172], [150, 196], [104, 192]]) o.push(vieleck([[x - 5, y - 7], [x + 5, y - 7], [x + 5, y + 7], [x - 5, y + 7]], "#37444c"), ring(eckig([[x - 5, y - 7], [x + 5, y - 7], [x + 5, y + 7], [x - 5, y + 7]]), TINTE, 1.8))
    // Cap
    o.push(umriss([[86, 122, 1], [94, 92], [126, 68, 1], [158, 92], [168, 122, 1], [128, 130]], "#a9493a", 3), vieleck([[126, 70], [156, 92], [166, 121], [136, 128]], "#4a1a16", 0.42))
    o.push(federn([[[92, 108], [126, 114], [162, 108]], [[100, 94], [126, 98], [154, 94]], [[112, 82], [126, 84], [140, 82]]], 1.9, { farbe: "#5d2018" }))
    // Sails
    const m = [122, 112]
    for (const g of [28, 118, 208, 298]) {
        const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), q = (l, b) => [m[0] + c * l - s * b, m[1] + s * l + c * b]
        o.push(flaeche([q(26, 3), q(106, 3), q(106, 27), q(26, 25)], "#f8eed2", 2.6))
        o.push(ring(Array.from({ length: 7 }, (_, i) => eckig([q(26 + i * 13.3, 3), q(26 + i * 13.3, 26)], false)).join("") + eckig([q(26, 14), q(106, 15)], false), "#7a5330", 2))
        o.push(ring(eckig([q(0, 0), q(110, 0)], false), TINTE, 7), ring(eckig([q(0, 0), q(109, 0)], false), FARBE.holzHell, 3.4))
    }
    o.push(kreis(...m, 9.5, TINTE), kreis(...m, 6.6, FARBE.gold))
    return o
}

// Market stall with striped roof. x, y: foot at the front left
function stand(x, y, w, d, h, farben, waren) {
    const p = raum(x, y), o = [], n = 6, tuch = 24
    o.push(balken([[p(0, d), p(0, d, h)], [p(w, d), p(w, d, h)]], 5))
    o.push(vieleck([p(0, 0), p(w, 0), p(w, d), p(0, d)], "#6d5338", 0.6))
    o.push(flaeche([p(0, 4), p(w, 4), p(w, 4, 19), p(0, 4, 19)], "#b98352", 2.4), flaeche([p(w, 4), p(w, d - 4), p(w, d - 4, 19), p(w, 4, 19)], "#7c5030", 2.4), flaeche([p(0, 4, 19), p(w, 4, 19), p(w, d - 4, 19), p(0, d - 4, 19)], "#d9ae74", 2.2))
    const zz = zufall(x)
    for (let i = 0; i < 9; i++) { const c = p(w * (0.1 + 0.1 * i), d * (0.3 + 0.35 * (i % 2)), 22); o.push(kreis(c[0], c[1], 5.6, TINTE), kreis(c[0] - 0.4, c[1] - 0.4, 4, zz.aus(waren))) }
    o.push(balken([[p(0, 0), p(0, 0, h)], [p(w, 0), p(w, 0, h)]], 5))
    const A = p(-6, d * 0.72, h + tuch), B = p(w + 6, d * 0.72, h + tuch), C = p(w + 8, -9, h - 2), D = p(-8, -9, h - 2), q = auf(A, B, C, D)
    for (let i = 0; i < n * 2; i++) { const s = i / (n * 2), e = (i + 1) / (n * 2), u = q(s, 1), v = q(e, 1); o.push(form(`M${q(s, 0).join(" ")}L${q(e, 0).join(" ")}L${v.join(" ")}Q${v[0]} ${v[1] + 13} ${(u[0] + v[0]) / 2} ${(u[1] + v[1]) / 2 + 12}Q${u[0]} ${u[1] + 11} ${u.join(" ")}Z`, i % 2 ? "#f8eed6" : farben), ring(`M${v.join(" ")}Q${v[0]} ${v[1] + 13} ${(u[0] + v[0]) / 2} ${(u[1] + v[1]) / 2 + 12}Q${u[0]} ${u[1] + 11} ${u.join(" ")}`, TINTE, 2)) }
    o.push(flaeche([B, p(w + 6, d + 8, h - 2), C], dunkler(farben, 0.45), 2.4), ring(eckig([A, B, C, D]), TINTE, 2.6), federn([[D, C]], 2, { an: 0.8, ab: 0.8 }))
    return o
}

function handelsposten() {
    const zz = zufall(12), o = [boden(GRUND, FARBE.erde, { zz, gras: 10 })]
    o.push(haus(120, 196, 66, 112, 52, 46, { dach: FARBE.schiefer, fach: 1, traufe: 6, kamin: 0.7, seitenfenster: [0.2, 0.5, 0.8], zz }))
    // Coin sign on the gable
    o.push(fahne(150, 100, 34, FARBE.gold, 34))
    o.push(stand(26, 214, 128, 56, 62, FARBE.rot, ["#d9812e", "#8fae4c", "#c1392b", "#e9c565"]))
    o.push(fass(30, 254), fass(54, 262), kiste(76, 266, 28, 20), kiste(196, 236, 24, 20), umriss([[222, 214, 1], [217, 196], [228, 184, 1], [224, 178, 1], [240, 178, 1], [236, 184, 1], [248, 196], [244, 214, 1]], "#d8c39a", 2.4), ring("M227 185L238 185", "#8c3a24", 3.4))
    return o
}

// Pointed church tower with nave. x, y: foot of the tower on the left
function kirche(x, y, k = 1, dach = FARBE.schiefer) {
    const o = [], w = 30 * k, p = raum(x, y), h = 78 * k, s = 58 * k
    o.push(haus(x + 10 * k, y + 2 * k, 38 * k, 78 * k, 34 * k, 34 * k, { dach: FARBE.ziegelAlt, tuer: 0, fenster: [], giebelfenster: 0, seitenfenster: [0.35, 0.6, 0.85] }))
    o.push(flaeche([p(0, 0), p(w, 0), p(w, 0, h), p(0, 0, h)], FARBE.wand, 2.6), flaeche([p(w, 0), p(w, w), p(w, w, h), p(w, 0, h)], "#b09876", 2.6))
    const sp = p(w / 2, w / 2, h + s), e = 3 * k
    o.push(flaeche([p(-e, -e, h), p(w + e, -e, h), sp], dach, 2.6), flaeche([p(w + e, -e, h), p(w + e, w + e, h), sp], dunkler(dach, 0.4), 2.6))
    o.push(federn([0.3, 0.55, 0.8].map(t => [mitte(p(-e, -e, h), sp, 1 - t), mitte(p(w + e, -e, h), sp, 1 - t)]), 1.6, { farbe: dunkler(dach, 0.5), an: 0.6, ab: 0.6 }))
    const f = p(w * 0.5, 0, h - 20 * k), g = p(w, w * 0.5, h - 20 * k)
    for (const [a, b] of [f, g]) o.push(form(`M${a - 4 * k} ${b + 7 * k}L${a - 4 * k} ${b - 4 * k}A${4 * k} ${5 * k} 0 0 1 ${a + 4 * k} ${b - 4 * k}L${a + 4 * k} ${b + 7 * k}Z`, "#37302c"))
    const t = p(w * 0.5, 0, 0); o.push(tor(t[0], t[1], 6 * k, 22 * k))
    o.push(ring(`M${sp[0]} ${sp[1]}l0 ${-14 * k}m${-5 * k} ${5 * k}l${10 * k} 0`, TINTE, 5 * k), ring(`M${sp[0]} ${sp[1]}l0 ${-13.4 * k}m${-4.6 * k} ${5 * k}l${9.2 * k} 0`, FARBE.gold, 2 * k))
    return o
}

function dorf() {
    const zz = zufall(14), o = [boden(GRUND, FARBE.gras, { zz })]
    o.push(fleck([[96, 266], [118, 240], [150, 218], [196, 208], [262, 222], [240, 236], [190, 230], [158, 244], [140, 270]], "#e6d2a4"))
    o.push(laubbaum(36, 186, 84, { farbe: "#668f4c" }), laubbaum(252, 186, 76, { farbe: "#86a64c" }))
    o.push(kirche(122, 172, 0.92))
    o.push(haus(196, 202, 40, 50, 25, 32, { dach: FARBE.ziegelAlt, fach: 1, seitenfenster: [0.5], fenster: [0.2, 0.8], giebelfenster: 0, zz }))
    o.push(haus(24, 208, 60, 66, 32, 44, { dach: FARBE.ziegel, fach: 1, kamin: 0.6, rauch: 0.9, zz }))
    o.push(haus(110, 238, 52, 54, 28, 38, { dach: "#c9714a", fach: 1, seitenfenster: [0.5], kamin: 0.55, zz }))
    o.push(busch(34, 238, 13), busch(56, 250, 10, "#9ab158"))
    return o
}

function stadt() {
    const zz = zufall(17), o = [boden([[8, 206], [40, 172], [120, 156], [200, 156], [268, 176], [294, 206], [270, 230], [206, 244], [148, 276], [80, 266], [26, 240]], FARBE.gras, { zz, gras: 10 })]
    // Rear wall and towers
    o.push(mauer([34, 186], [92, 162], 30, { schatten: true }), mauer([196, 156], [268, 180], 30))
    const k = (x, y, w, d, h, r, m) => haus(x, y, w, d, h, r, Object.assign({ fach: 1, giebelfenster: 0, fenster: [0.22, 0.78], seitenfenster: [0.35, 0.75], zz, tuer: 0, reihe: 6 }, m))
    o.push(turm(94, 162, 14, 62, { dach: FARBE.schiefer, spitz: 34 }))
    o.push(k(178, 168, 34, 40, 34, 28, { dach: FARBE.ziegelAlt }))
    o.push(kirche(118, 170, 1.22))
    o.push(k(48, 192, 36, 44, 38, 30, { dach: FARBE.ziegel }), k(212, 192, 34, 34, 34, 28, { dach: "#c9714a", kamin: true }))
    o.push(k(92, 202, 36, 42, 36, 30, { dach: "#c9714a", kamin: true }), k(152, 206, 38, 44, 34, 30, { dach: FARBE.ziegel, kamin: 0.4 }))
    // Front wall
    o.push(turm(272, 192, 17, 66, { dach: FARBE.schiefer, spitz: 40, fahne: FARBE.rot }))
    o.push(mauer([30, 214], [92, 248], 34), mauer([160, 252], [262, 206], 34, { schatten: true }))
    o.push(turm(26, 212, 18, 70, { dach: FARBE.schiefer, spitz: 42, fahne: FARBE.rot }))
    // Gate tower
    o.push(turm(102, 254, 17, 58, { zinnen: 5 }), turm(152, 258, 17, 58, { zinnen: 5 }))
    o.push(flaeche([[112, 258], [112, 200], [142, 203], [142, 262]], FARBE.stein, 2.4), steine(auf([112, 200], [142, 203], [142, 262], [112, 258]), zz, 30, 58, 0.25), tor(127, 262, 10, 36))
    o.push(umriss([[119, 204, 1], [135, 205.5, 1], [135, 216], [127, 226, 1], [119, 214]], FARBE.rot, 2.4))
    return o
}

function burg() {
    const zz = zufall(19), o = [], st = "#e4d9bf"
    // Rock
    o.push(umriss([[10, 232, 1], [26, 208, 1], [34, 186, 1], [62, 172, 1], [120, 160, 1], [196, 160, 1], [246, 172, 1], [262, 194, 1], [286, 212, 1], [276, 232, 1], [214, 242, 1], [176, 262, 1], [138, 282, 1], [84, 278, 1], [34, 258, 1]], "#b9ab8c", 3))
    o.push(vieleck([[196, 200], [246, 174], [262, 194], [286, 212], [274, 231], [214, 241], [176, 261], [140, 280], [150, 244]], "#6d6052", 0.75))
    o.push(federn([[[36, 206], [30, 236], [40, 254]], [[60, 214], [54, 244], [62, 264]], [[84, 230], [80, 256], [86, 274]], [[114, 250], [112, 266], [118, 280]], [[176, 236], [170, 250], [174, 260]], [[204, 222], [200, 234], [208, 240]], [[232, 210], [230, 224], [238, 234]], [[258, 200], [256, 214], [264, 228]]], 3.2), schraffur([[190, 214], [250, 186], [276, 214], [268, 230], [214, 240], [170, 258]], { winkel: 72, abstand: 7, w: 2 }))
    o.push(busch(40, 250, 12, "#668f4c"), busch(66, 268, 13, "#749a49"), tanne(262, 226, 44))
    // Rear towers, great hall
    o.push(turm(76, 172, 18, 104, { dach: FARBE.schiefer, spitz: 50, wand: st, scharten: [[-0.2, 0.3], [0, 0.62]], fahne: FARBE.rot }))
    o.push(turm(222, 176, 19, 90, { dach: FARBE.schiefer, spitz: 48, wand: st, scharten: [[-0.2, 0.35]], fahne: FARBE.gold }))
    o.push(haus(158, 180, 44, 56, 62, 34, { stein: true, wand: st, dach: FARBE.ziegelAlt, tuer: 0, seitenfenster: [0.3, 0.7], giebelfenster: 0 }))
    // Keep
    o.push(turm(136, 186, 33, 134, { wand: st, zinnen: 6, kopf: 14, scharten: [[-0.3, 0.22], [0.1, 0.42], [-0.3, 0.62]], fahne: FARBE.rot, mast: 34, fahnelang: 34 }))
    // Curtain wall
    o.push(mauer([44, 212], [104, 236], 46, { wand: st }), mauer([152, 240], [246, 200], 44, { wand: st, schatten: true }))
    o.push(turm(42, 214, 20, 68, { wand: st, scharten: [[-0.2, 0.45]] }), turm(248, 208, 19, 62, { wand: st, scharten: [[-0.3, 0.45]] }))
    // Gate
    o.push(turm(98, 246, 18, 70, { wand: st, scharten: [[-0.2, 0.4]] }), turm(154, 250, 18, 70, { wand: st, scharten: [[-0.2, 0.4]] }))
    o.push(flaeche([[110, 250], [110, 184], [142, 187], [142, 254]], st, 2.4), steine(auf([110, 184], [142, 187], [142, 254], [110, 250]), zz, 32, 60, 0.25), tor(126, 254, 11, 40), ring("M119 252L119 226M126 254L126 218M133 254L133 226M116 236L136 236M116 246L136 246", "#b7a27c", 1.7))
    o.push(vieleck([[114, 252], [139, 255], [128, 284], [98, 278]], "#a5703f"), ring(eckig([[114, 252], [139, 255], [128, 284], [98, 278]]), TINTE, 2.4), federn([[[111, 259], [136, 262]], [[107, 266], [133, 270]], [[103, 272], [130, 277]]], 2))
    o.push(umriss([[117, 188, 1], [135, 189.6, 1], [135, 200], [126, 211, 1], [117, 199]], FARBE.rot, 2.4), kreis(126, 197, 3.4, FARBE.gold))
    return o
}

function hafen() {
    const zz = zufall(23), o = [boden([[10, 220], [34, 186], [104, 164], [196, 160], [262, 176], [292, 208], [268, 236], [206, 248], [150, 276], [80, 274], [28, 252]], FARBE.wasser, { zz, gras: 0 })]
    o.push(umriss([[96, 172, 1], [122, 158], [196, 154], [262, 172], [290, 202, 1], [262, 216, 1], [206, 200, 1], [150, 188, 1]], FARBE.gras, 2.6), wellen(40, 212, 2, 20), wellen(150, 262, 1, 22), wellen(28, 236, 2, 20), wellen(186, 236, 2, 18), wellen(120, 278, 1, 18))
    // Warehouse with crane hood
    o.push(haus(160, 188, 54, 70, 60, 46, { dach: FARBE.ziegel, fach: 1, tuer: 0.5, tuerHoch: 0.55, fenster: [0.18, 0.82], seitenfenster: [0.3, 0.7], zz }))
    // Jetty
    const p = raum(112, 222), l = 126
    for (const [u, v] of [[0, 0], [44, 0], [88, 0], [l, 0], [l, 26]]) { const a = p(u, v, -22), b = p(u, v, 6); o.push(ring(eckig([a, b], false), TINTE, 7), ring(eckig([a, b], false), "#8a5a35", 3.6)) }
    o.push(flaeche([p(-2, 0, 6), p(l + 4, 0, 6), p(l + 4, 28, 6), p(-2, 28, 6)], "#d2a56c", 2.6), federn(Array.from({ length: 13 }, (_, i) => [p(6 + i * 9.4, 0, 6), p(6 + i * 9.4, 28, 6)]), 1.8, { an: 0.7, ab: 0.7 }), flaeche([p(-2, 0, 6), p(l + 4, 0, 6), p(l + 4, 0, 0), p(-2, 0, 0)], "#7c5030", 2))
    o.push(fass(...p(66, 16, 6), 0.8), fass(...p(84, 20, 6), 0.8), kiste(...p(98, 6, 6), 17, 14))
    o.push(kogge(82, 246, 1.3))
    o.push(wellen(20, 262, 4, 26))
    return o
}

// Shrinking relative to the foot so that flags and masts have room
const PASS = { stadt: [0.92, 13, 24], burg: [0.93, 11, 20], hafen: [0.95, 14, 8], hof: [0.95, 14, -4], saegewerk: [0.97, 5, -4], steinbruch: [0.97, 5, -4], muehle: [0.97, 5, 8], handelsposten: [0.97, 5, -2], dorf: [0.95, 9, 10] }

export const BAUTEN = { hof: bauernhof, saegewerk, steinbruch, muehle, handelsposten, dorf, stadt, burg, hafen }

if (process.argv[1].endsWith("bauten.mjs")) {
    const nur = process.argv.slice(2), namen = Object.keys(BAUTEN).filter(n => !nur.length || nur.includes(n)), N = 3
    for (const n of namen) sichern(join(TMP, `bau-${n}.svg`), svg(300, 300, gruppe(BAUTEN[n]().flat(9), PASS[n] ? `translate(${PASS[n][1]} ${PASS[n][2]}) scale(${PASS[n][0]})` : "scale(1)")))
    rastern(namen.map(n => ({ svg: join(TMP, `bau-${n}.svg`), png: join(TMP, `bau-${n}.png`), w: 300 * N, h: 300 * N })))
    for (const n of namen) pngSchreiben(join(ART, "bauten", n + ".png"), hof(aquarell(pngLesen(join(TMP, `bau-${n}.png`)), N, { seed: n.length * 7 })))
}
