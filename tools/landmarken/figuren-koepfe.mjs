// The six figures as busts in an ornate medallion. Every figure is its own drawing,
// only the construction of the face and the frame are shared.
import { join } from "node:path"
import { HIER, TINTE, abtasten, dunkler, eckig, feder, federn, fleck, form, gruppe, heller, innen, kreis, kreisPfad, kurve, misch, ring, schraffur, sichern, strahl, svg, umriss, verlauf, vieleck, zufall } from "./figuren-stift.mjs"

const WEISS = "#f7f0df"

// Face in three-quarter profile, looking left. Origin: root of the nose. About 110 wide, 185 high.
function gesicht(f) {
    const { haut, breite = 0, kiefer = 0, kinn = 0, wange = 0, iris = "#4a3a28", braue = TINTE } = f
    const schatten = f.schatten || misch(haut, "#7a3c22", 0.34), rot = "#b8402c", o = []
    const kontur = [[-34, -72], [-49, -40], [-50, -16], [-46, 1], [-52 - wange, 24], [-48 - wange, 46], [-36 - kiefer, 74 + kinn * 0.4], [-20 - kiefer * 0.4, 94 + kinn], [-2, 100 + kinn], [18 + kiefer * 0.3, 94 + kinn], [44 + kiefer, 70 + kinn * 0.5], [59 + breite, 38], [64 + breite, 0], [60 + breite, -40], [38, -84], [0, -92]]
    // The neck belongs to the figure so that the clothing covers it
    o.push(umriss(kontur, haut, 3.6))
    // Shadow side
    const seite = [[60 + breite, -44], [62 + breite, 0], [57 + breite, 38], [43 + kiefer, 68 + kinn * 0.5], [17 + kiefer * 0.3, 92 + kinn], [2, 97 + kinn], [22, 80 + kinn * 0.7], [36, 56], [44, 30], [47, 6], [44, -20]]
    o.push(fleck(seite, schatten, 0.55))
    o.push(schraffur(seite, { rund: true, winkel: f.schraff || 118, abstand: 6.2, w: 1.7, farbe: dunkler(schatten, 0.45), o: 0.75, bogen: 2, zz: zufall(3) }))
    // Rosy cheeks
    const r1 = (f.wangen ?? 0.4) * 0.72
    o.push(`<g opacity="${r1}">${kreis(27, 42, 20, "url(#w1)")}${kreis(-41 - wange, 42, 13, "url(#w2)")}</g>`)
    // Eye sockets
    o.push(fleck([[-46, -8], [-30, -13], [-16, -8], [-15, 4], [-28, 0], [-44, 2]], schatten, 0.5))
    o.push(fleck([[2, -8], [20, -15], [40, -8], [44, 4], [24, -2], [6, 3]], schatten, 0.5))
    o.push(auge(-43, -19, 5, f, true), auge(6, 38, 5, f, false))
    // Brows
    const bh = f.braueHoch || 0, bz = f.braueZorn || 0, bw = f.braueDick || 7
    o.push(feder([[-15, -13 + bz], [-28, -20 - bh], [-47, -13 - bh * 0.6]], bw * 0.9, { farbe: braue, an: 0.5, ab: 0.1, mitte: 0.3 }))
    o.push(feder([[3, -13 + bz], [22, -22 - bh], [46, -12 - bh * 0.5]], bw, { farbe: braue, an: 0.55, ab: 0.08, mitte: 0.3 }))
    o.push(nase(f, schatten))
    if (!f.bart) o.push(mund(f, schatten, rot))
    // Chin
    if (!f.bart) o.push(feder([[-20, 84 + kinn * 0.8], [-9, 81 + kinn * 0.8], [3, 84 + kinn * 0.8]], 2, { o: 0.7 }))
    return o
}

function auge(x0, x1, y, f, fern) {
    const b = x1 - x0, m = (x0 + x1) / 2, auf = (f.auge ?? 1) * (fern ? 0.95 : 1), h = b * 0.29 * auf, o = []
    const innenX = fern ? x1 : x0, aussenX = fern ? x0 : x1, r = fern ? -1 : 1
    const oben = [[innenX, y + 2], [innenX + r * b * 0.28, y - h * 0.9], [innenX + r * b * 0.62, y - h], [aussenX, y + 1]]
    const unten = [[aussenX, y + 1], [innenX + r * b * 0.62, y + h * 0.62], [innenX + r * b * 0.28, y + h * 0.66]]
    o.push(fleck([...oben.map((p, i) => i === 0 || i === 3 ? [...p, 1] : p), ...unten.slice(1)], "#fbf5e6"))
    const ix = m + (f.blick ?? -2) * (fern ? 0.7 : 1), ir = Math.min(b * 0.215, 6.6)
    o.push(kreis(ix, y - h * 0.12, ir, TINTE), kreis(ix, y - h * 0.12, ir * 0.78, f.iris || "#4a3a28"), kreis(ix, y - h * 0.12, ir * 0.42, "#120d0c"), kreis(ix - ir * 0.35, y - h * 0.12 - ir * 0.4, ir * 0.27, "#ffffff"))
    // Upper lid, lid crease, lower lid
    o.push(feder([[innenX - r * 1.5, y + 3.2], ...oben.slice(1, 3), [aussenX + r * 2.5, y + (f.traurig ?? 1.5)]], fern ? 4.2 : 4.8, { an: 0.25, ab: 0.3, mitte: 0.62 }))
    o.push(feder([[innenX + r * 3, y - h * 1.25], [innenX + r * b * 0.5, y - h * 1.85], [aussenX + r * 1, y - h * 1.0]], 1.7, { o: 0.85 }))
    o.push(feder([[innenX + r * b * 0.3, y + h * 0.72], [innenX + r * b * 0.65, y + h * 0.7], [aussenX, y + 1.5]], 1.7, { o: 0.8 }))
    if (f.saecke) o.push(feder([[innenX + r * 2, y + h * 1.2], [innenX + r * b * 0.5, y + h * 1.75], [aussenX - r * 2, y + h * 1.3]], 1.7, { o: 0.65 }))
    if (f.faeltchen) o.push(federn([[[aussenX + r * 5, y - 2], [aussenX + r * 13, y - 6]], [[aussenX + r * 5, y + 2], [aussenX + r * 14, y + 2]], [[aussenX + r * 4, y + 6], [aussenX + r * 12, y + 10]]].slice(0, fern ? 0 : 3), 1.7, { o: 0.75 }))
    return o
}

function nase(f, schatten) {
    const g = f.nase || 1, l = f.nasenlaenge || 0, h = f.hoecker || 0, o = []
    o.push(fleck([[-11, -8], [-6, 10], [-8, 26 + l], [2, 34 + l], [0, 42 + l], [-14, 44 + l], [-12, 34 + l], [-16, 20]], schatten, 0.5))
    o.push(feder([[-14, -12], [-17 - h * 0.4, 4], [-20 - h, 14], [-25 * g - 2, 30 + l], [-27 * g - 1, 38 + l], [-22, 44 + l], [-15, 43 + l]], 3.4, { an: 0.15, ab: 0.35, mitte: 0.7 }))
    o.push(feder([[-15, 43 + l], [-9, 40.5 + l], [-4, 43 + l]], 3.6, { an: 0.3, ab: 0.2 }))
    o.push(feder([[-3, 27 + l], [4 * g, 33 + l], [2 * g, 41 + l], [-4, 43 + l]], 2.4, { an: 0.1, ab: 0.4 }))
    return o
}

function mund(f, schatten, rot) {
    const s = f.laecheln ?? 1, y = 64 + (f.nasenlaenge || 0) * 0.7 + (f.mundTief || 0), b = f.mundBreit || 0, lippe = f.lippe || misch(f.haut, "#a8392c", 0.5), o = []
    const L = -33 - b * 0.6, R = 13 + b, my = y + 1.5 * s
    o.push(fleck([[L + 1, y - 1.5 * s, 1], [-23, y - 5], [-17, y - 3.6], [-10, y - 5.4], [R - 1, y - 2 * s, 1], [-8, my + 1], [-17, my + 1.4]], lippe))
    o.push(fleck([[L + 4, y - 0.5 * s, 1], [-17, my + 1], [R - 4, y - s, 1], [-3, my + 7], [-15, my + 9], [-25, my + 6.5]], heller(lippe, 0.12)))
    o.push(feder([[L - 1, y - 2.6 * s], [L + 4, y - 0.4 * s], [-17, my + 0.6], [-5, my + 0.6], [R - 3, y - 0.8 * s], [R + 2, y - 3.4 * s]], 3.2, { an: 0.35, ab: 0.4 }))
    o.push(feder([[-24, my + 10], [-14, my + 12], [-3, my + 10]], 2.2, { o: 0.75 }))
    if (f.falten) o.push(feder([[7, 38 + (f.nasenlaenge || 0)], [17, 50], [R + 6, y + 3]], 2.2, { o: 0.7 }), feder([[-34, 44], [-41, 54], [L - 3, y + 2]], 1.8, { o: 0.6 }))
    else o.push(feder([[R + 3, y - 6 * s], [R + 7, y - 1], [R + 4, y + 4]], 2, { o: 0.6 }))
    return o
}

// ---- Frame: ground with diamond pattern, golden ring with pearls and four ornaments

const M = 200, INNEN = 166, AUSSEN = 194
const rund = (r, grad) => [M + r * Math.cos(grad * Math.PI / 180), M + r * Math.sin(grad * Math.PI / 180)]

function grund(farbe, motiv, seed) {
    const o = [form(kreisPfad(M, M, INNEN + 6), "url(#g)")], hell = heller(farbe, 0.42), d = 38, linien = [], punkte = []
    for (let k = -8; k <= 8; k++) for (const s of [1, -1]) {
        // Diagonal x*s + y = c, clipped to the circle
        const c = k * d, q = INNEN * INNEN * 2 - c * c
        if (q <= 0) continue
        const w = Math.sqrt(q) / 2
        linien.push(`M${(M + s * (c / 2 - w)).toFixed(1)} ${(M + c / 2 + w).toFixed(1)}L${(M + s * (c / 2 + w)).toFixed(1)} ${(M + c / 2 - w).toFixed(1)}`)
    }
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
        const x = M + (i + j) * d / 2, y = M + (i - j) * d / 2 + d / 2
        if (Math.hypot(x - M, y - M) < INNEN - 8) punkte.push(motiv(x, y))
    }
    o.push(ring(linien.join(""), hell, 1.3, 0.75), form(punkte.join(""), hell, 0.85))
    return o
}
const kleeblatt = (x, y) => kreisPfad(x, y - 4, 3) + kreisPfad(x - 3.8, y + 2, 3) + kreisPfad(x + 3.8, y + 2, 3)
const stern = (x, y) => eckig(Array.from({ length: 8 }, (_, i) => [x + (i % 2 ? 2.2 : 7) * Math.cos(i * Math.PI / 4), y + (i % 2 ? 2.2 : 7) * Math.sin(i * Math.PI / 4)]))
const raute = (x, y) => eckig([[x, y - 6], [x + 4, y], [x, y + 6], [x - 4, y]])
const blatt = (x, y) => kurve([[x, y - 7, 1], [x + 4, y], [x, y + 6, 1], [x - 4, y]], true)
const muenze = (x, y) => kreisPfad(x, y, 4.2)
const aehre = (x, y) => [0, 1].map(i => eckig([[x, y + 5 - i * 6], [x + 5, y - 1 - i * 6], [x + 4, y - 5 - i * 6], [x, y - i * 6], [x - 4, y - 5 - i * 6], [x - 5, y - 1 - i * 6]])).join("") + eckig([[x, y - 8], [x + 2, y - 11], [x, y - 15], [x - 2, y - 11]])

function rahmen(farbe) {
    const o = [], r = (AUSSEN + INNEN) / 2, steine = [90, 200, 340]
    const band = (a, b, fill) => `<path d="${kreisPfad(M, M, a)}${kreisPfad(M, M, b)}" fill="${fill}" fill-rule="evenodd"/>`
    o.push(band(AUSSEN + 2.5, INNEN - 2.5, TINTE), band(AUSSEN, INNEN, "url(#r)"))
    o.push(ring(kreisPfad(M, M, AUSSEN - 5) + kreisPfad(M, M, INNEN + 5), dunkler("#a8781f", 0.35), 1.6))
    // Egg-and-dart: alternating pearl and chevron
    const perlen = [], glanz = [], schnitte = []
    for (let i = 0; i < 48; i++) {
        const g = i * 7.5
        if (Math.min(...steine.map(z => Math.abs(g - z))) < 9) continue
        if (i % 2) { const [x, y] = rund(r, g); perlen.push([x, y]); glanz.push(kreisPfad(x - 1.2, y - 1.3, 1.6)) }
        else schnitte.push([rund(r - 5, g - 1.6), rund(r, g + 0.6), rund(r + 5, g - 1.6)])
    }
    o.push(form(perlen.map(([x, y]) => kreisPfad(x, y, 5)).join(""), TINTE), form(perlen.map(([x, y]) => kreisPfad(x, y, 3.6)).join(""), farbe), form(glanz.join(""), WEISS, 0.8), federn(schnitte, 2.6, { farbe: dunkler("#8a5f16", 0.4), an: 0.4, ab: 0.4 }))
    for (const g of steine) {
        const [x, y] = rund(r, g), k = g === 90 ? 1.25 : 1, v = n => vieleck([[0, -n], [n * 1.12, 0], [0, n], [-n * 1.12, 0]], n % 2 ? TINTE : n > 12 ? "#e0b44c" : farbe)
        o.push(gruppe([v(19), v(16), v(11), v(8), kreis(-2, -2, 2, WEISS, 0.8)], `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g + 90}) scale(${k})`))
    }
    return o
}

// Points below the middle stay under the ring
const K = pts => pts.map(p => { const x = p[0] - M, y = p[1] - M, r = Math.hypot(x, y); return y > 0 && r > 183 ? [M + x * 183 / r, M + y * 183 / r, p[2]] : p })
const kleid = (pts, farbe, w = 4) => umriss(K(pts), farbe, w)
const schatten = (pts, mehr) => schraffur(K(pts), Object.assign({ rund: true, winkel: 68, abstand: 7.5, w: 2.1, o: 0.6 }, mehr))
const straehnen = (liste, w, farbe) => federn(liste, w, { farbe, an: 0.2, ab: 0.1 })

// dreh: the figure looks to the right. The frame stays lit the same way.
function medaillon(farbe, motiv, figur, ueber = [], dreh = false) {
    const rot = "#b8402c", defs = strahl("g", [[0, heller(farbe, 0.24)], [0.6, farbe], [1, dunkler(farbe, 0.28)]], [M, M - 30, 200])
        + verlauf("r", [[0, "#f0cf74"], [0.45, "#cf9c33"], [1, "#94651c"]], [70, 40, 330, 370])
        + strahl("w1", [[0, rot], [0.45, rot, 0.7], [1, rot, 0]], [27, 42, 20]) + strahl("w2", [[0, rot], [0.45, rot, 0.7], [1, rot, 0]], [-41, 42, 13])
    const s = teile => dreh ? gruppe(teile.flat(9), "matrix(-1 0 0 1 400 0)") : teile
    return svg(430, 430, gruppe([grund(farbe, motiv), s(figur), rahmen(farbe), s(ueber)].flat(9), "translate(15 10)"), defs)
}
const kopf = f => gruppe(gesicht(f), `translate(${200 + (f.dx || 0)} ${172 + (f.dy || 0)})`)
const hals = (haut, breit = 0) => umriss([[172 - breit, 226], [174 - breit, 306], [264 + breit, 306], [262 + breit, 214]], haut, 3.4) + fleck([[174 - breit, 244], [204, 280], [246, 262], [262 + breit, 226], [264 + breit, 306], [176 - breit, 306]], misch(haut, "#6e3218", 0.5), 0.75)

// ---- Vreni, farmer: straw hat with ears of grain, braids, freckles, green bodice

function vreni() {
    const haut = "#efc199", haar = "#cf9340", haarD = "#7d4a18", stroh = "#e6c26a", strohD = "#8a621f", zz = zufall(21), o = [], v = []
    o.push(hals(haut, -4))
    o.push(kleid([[52, 350], [66, 312], [108, 290], [170, 276], [214, 306], [262, 272], [322, 292], [348, 320], [356, 360], [300, 384], [200, 396], [104, 384]], "#f3ead2"))
    o.push(schatten([[266, 280], [316, 296], [340, 320], [336, 350], [300, 376], [276, 330]]))
    o.push(straehnen([[[96, 304], [84, 330], [84, 352]], [[112, 300], [100, 326], [98, 350]]], 2, TINTE))
    o.push(kleid([[116, 384], [122, 336], [136, 294, 1], [158, 286, 1], [176, 322], [218, 338], [256, 316], [268, 282, 1], [292, 290, 1], [306, 336], [304, 384], [200, 398]], "#3f6a4c"))
    o.push(federn([[[202, 344], [230, 356]], [[230, 344], [202, 356]]], 3, { farbe: "#f0dfae", an: 0.6, ab: 0.6 }))
    o.push(schatten([[258, 326], [290, 300], [302, 340], [300, 380], [252, 386]], { winkel: 65 }), straehnen([[[130, 318], [168, 338], [214, 352]], [[262, 322], [240, 340], [220, 352]]], 2.6, "#f0dfae"))
    o.push(umriss([[140, 110], [132, 150], [138, 196], [172, 180], [240, 230], [268, 220], [284, 176], [278, 112], [200, 88]], haar, 3.4))
    o.push(kopf({ haut, wange: 4, kiefer: 3, kinn: -8, wangen: 0.6, iris: "#4f7350", braue: haarD, braueDick: 6, braueHoch: 2, auge: 1.08, laecheln: 2.4, mundBreit: 4, nase: 0.84, nasenlaenge: -3, blick: -1 }))
    const sprossen = []
    for (let i = 0; i < 18; i++) sprossen.push(kreisPfad(200 + zz.von(-46, 44), 172 + zz.von(20, 38), zz.von(0.9, 1.5)))
    o.push(form(sprossen.join(""), "#96481f", 0.75))
    o.push(umriss([[190, 100, 1], [172, 120], [154, 142], [147, 178], [136, 172], [136, 132], [152, 100]], haar, 3), umriss([[188, 98, 1], [216, 114], [244, 136], [256, 170], [262, 212], [276, 198], [283, 150], [270, 104]], haar, 3))
    o.push(straehnen([[[182, 106], [162, 122], [146, 156]], [[176, 100], [152, 118], [142, 150]], [[196, 104], [232, 124], [260, 170]], [[204, 100], [246, 122], [268, 176]], [[216, 98], [258, 122], [277, 160]]], 2.4, haarD))
    o.push(zopf([[270, 200], [284, 226], [288, 258], [283, 292], [276, 318]], 15, haar, haarD, "#a8352a"), zopf([[142, 188], [130, 218], [126, 252], [130, 284], [136, 306]], 13, haar, haarD, "#a8352a"))
    // Hat over the frame
    v.push(umriss([[44, 116], [84, 90], [140, 76], [204, 72], [272, 76], [326, 92], [358, 118], [330, 134], [270, 124], [200, 120], [130, 124], [74, 134]], heller(stroh, 0.1), 4.4))
    v.push(fleck([[76, 128], [132, 116], [200, 112], [268, 116], [328, 128], [270, 122], [200, 118], [130, 122]], strohD, 0.55))
    const krempe = []
    for (let i = 0; i < 22; i++) { const u = i / 21 * 2 - 1; if (Math.abs(u) < 0.05) continue; krempe.push([[202 + u * 146, 117 + Math.abs(u) ** 3 * 4 - (1 - Math.abs(u)) * 3 + zz.um(1.5)], [202 + u * 122, 103 + u * u * 5 + zz.um(2)]]) }
    v.push(straehnen(krempe, 1.8, strohD), ring(kurve([[62, 116], [120, 102], [202, 98], [284, 102], [342, 118]]), strohD, 1.3, 0.7))
    v.push(umriss([[126, 88], [133, 44], [160, 16], [208, 8], [252, 20], [276, 54], [282, 90], [204, 102]], stroh, 4.2))
    const halm = []
    for (let i = 0; i < 10; i++) { const u = i / 9; halm.push([[136 + u * 136, 70 + Math.sin(u * Math.PI) * 8], [146 + u * 116, 38 + Math.sin(u * Math.PI) * 4], [172 + u * 66, 18 - Math.sin(u * Math.PI) * 4]]) }
    v.push(straehnen(halm, 1.8, strohD), straehnen([[[136, 48], [204, 58], [272, 50]], [[148, 32], [206, 40], [260, 34]], [[132, 62], [204, 72], [276, 63]]], 1.7, strohD))
    v.push(schatten([[240, 22], [274, 56], [280, 84], [254, 92], [256, 54]], { winkel: 78, abstand: 6 }))
    v.push(umriss([[124, 92], [128, 72], [204, 84], [278, 72], [285, 92], [204, 106]], "#b23a2c", 3.4), straehnen([[[134, 80], [204, 91], [272, 80]]], 2, "#7d211a"))
    for (const [w, x, y] of [[-30, 262, 92], [-6, 268, 92], [20, 272, 90]]) v.push(gruppe(aehrenbild(), `translate(${x} ${y}) rotate(${w}) scale(0.95)`))
    v.push(kreis(267, 90, 8, TINTE), kreis(267, 90, 5.4, "#e0b44c"))
    return medaillon("#5f86a0", aehre, o, v)
}

function aehrenbild() {
    const o = [feder([[0, 0], [1, -24], [0, -54]], 3, { farbe: "#8a621f", an: 0.8 })]
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) o.push(umriss([[0, -20 - i * 9, 1], [s * 8, -29 - i * 9], [s * 5, -39 - i * 9, 1], [s * 0.5, -31 - i * 9]], "#efc04a", 1.8))
    o.push(umriss([[0, -64, 1], [4, -72], [0, -84, 1], [-4, -72]], "#efc04a", 1.8))
    return o
}

function zopf(bahn, w, farbe, dunkel, band) {
    const roh = abtasten(bahn, false, 10), p = [], o = [], schritt = w * 0.78
    let rest = 0
    roh.forEach((a, i) => { if (i) rest += Math.hypot(a[0] - roh[i - 1][0], a[1] - roh[i - 1][1]); if (!i || rest >= schritt) { p.push(a); rest = 0 } })
    p.forEach((a, i) => {
        const v = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - v[0], dy = b[1] - v[1], l = Math.hypot(dx, dy) || 1, s = i % 2 ? 1 : -1
        const q = (q, r) => [a[0] - dy / l * q * s * w + dx / l * r * w, a[1] + dx / l * q * s * w + dy / l * r * w]
        o.push(umriss([q(-0.5, 1.25), q(0.45, 1.05), q(1.0, 0.25), q(0.85, -0.5), q(0.1, -0.35), q(-0.35, 0.4)], farbe, 2.8))
        o.push(straehnen([[q(0.8, -0.2), q(0.5, 0.5), q(-0.2, 0.95)]], 1.8, dunkel))
    })
    const e = p[p.length - 1]
    o.push(umriss([[e[0] - 8, e[1] + 14], [e[0] - 11, e[1] + 32], [e[0], e[1] + 44, 1], [e[0] + 11, e[1] + 32], [e[0] + 8, e[1] + 14]], farbe, 2.6), umriss([[e[0] - 10, e[1] + 8, 1], [e[0] + 10, e[1] + 8, 1], [e[0] + 10, e[1] + 18, 1], [e[0] - 10, e[1] + 18, 1]], band, 2.8))
    return o
}

// ---- Kunigunde, knight: bascinet with plume, mail coif, cuirass, sword

// Mail as offset arcs
function kette(pts, a = 9) {
    const poly = abtasten(pts), xs = poly.map(p => p[0]), ys = poly.map(p => p[1])
    let d = ""
    for (let y = Math.min(...ys), j = 0; y < Math.max(...ys); y += a * 0.72, j++) for (let x = Math.min(...xs) + (j % 2) * a / 2; x < Math.max(...xs); x += a) if (innen(poly, x, y) && innen(poly, x + a * 0.8, y)) d += `M${x.toFixed(1)} ${y.toFixed(1)}a${a * 0.42} ${a * 0.42} 0 0 0 ${(a * 0.84).toFixed(1)} 0`
    return ring(d, "#39424a", 1.7, 0.9)
}

function kunigunde() {
    const haut = "#ecc09c", stahl = "#aab4b8", stahlH = "#dfe5e2", stahlD = "#5e6a72", rot = "#a32a22", haar = "#8a4522", o = [], v = []
    // Sword
    o.push(umriss([[82, 330, 1], [84, 60, 1], [94, 36, 1], [104, 60, 1], [106, 330, 1]], stahlH, 3.4), vieleck([[95, 44], [103, 62], [104, 326], [95, 326]], stahl), feder([[94, 70], [94, 320]], 2.6, { an: 0.6, ab: 0.6, farbe: stahlD }))
    // Surcoat and shoulder plates
    o.push(kleid([[36, 340], [60, 306], [110, 288], [200, 300], [292, 284], [344, 304], [366, 340], [300, 384], [200, 396], [100, 384]], rot))
    o.push(kleid([[250, 300], [282, 278], [322, 284], [350, 310], [360, 344], [334, 356], [300, 330]], stahl), kleid([[270, 312], [300, 300], [336, 318], [350, 346], [330, 364], [302, 344]], stahlH, 3.4))
    o.push(schatten([[312, 306], [336, 318], [350, 346], [330, 362], [318, 340]], { abstand: 6 }))
    o.push(kleid([[146, 298], [116, 282], [80, 290], [54, 314], [48, 344], [80, 354], [110, 330]], stahl), kleid([[134, 310], [104, 300], [74, 314], [60, 344], [84, 362], [108, 344]], stahlH, 3.4))
    o.push(form([[82, 330], [324, 330]].map(p => kreisPfad(p[0], p[1], 3.4)).join(""), TINTE))
    // Mail collar
    const kragen = [[136, 196], [128, 240], [116, 280], [130, 312], [168, 330], [206, 340], [248, 328], [286, 306], [298, 276], [284, 236], [280, 190], [200, 170]]
    o.push(kleid(kragen, "#8b979c"), kette(kragen), fleck([[244, 300], [280, 250], [282, 210], [292, 250], [296, 280], [284, 304], [248, 326]], "#28323a", 0.4))
    o.push(kopf({ haut, kiefer: 4, kinn: 0, wange: 1, wangen: 0.42, iris: "#52708a", braue: "#5a2c16", braueDick: 8, braueHoch: 0, braueZorn: 3, auge: 0.92, laecheln: 0.9, mundBreit: 0, nase: 0.92, blick: -2 }))
    // Strands of hair under the helmet
    o.push(umriss([[154, 118], [147, 140], [146, 172], [151, 196], [155, 170], [162, 142], [180, 122]], haar, 2.8), umriss([[222, 116], [246, 134], [257, 164], [258, 206], [266, 190], [270, 150], [262, 118]], haar, 2.8))
    o.push(straehnen([[[158, 126], [150, 150], [150, 180]], [[238, 122], [257, 144], [263, 184]]], 1.9, "#4a1f0e"))
    // Edge of the mail coif around the face
    const links = [[148, 116], [138, 150], [138, 190], [148, 232], [168, 264], [196, 282], [196, 274], [172, 252], [154, 226], [146, 188], [147, 150], [156, 118]], rechts = [[196, 282], [226, 278], [254, 254], [270, 218], [276, 170], [270, 116], [262, 118], [266, 170], [262, 212], [246, 244], [222, 268], [196, 274]]
    o.push(umriss(links, "#c9b06a", 2.6), umriss(rechts, "#c9b06a", 2.6))
    // Plume over the frame, helmet
    v.push(umriss([[204, 26], [214, 2], [246, 0], [288, 8], [330, 34], [354, 74], [360, 116], [346, 140], [344, 112], [330, 124], [328, 94], [308, 102], [300, 74], [276, 78], [260, 54], [232, 50], [214, 44]], "#b5322a", 4))
    v.push(straehnen([[[216, 28], [270, 24], [318, 54], [346, 108]], [[218, 36], [262, 38], [300, 66], [330, 108]], [[226, 14], [280, 16], [328, 48], [352, 94]]], 3, "#6e1512"), straehnen([[[226, 8], [276, 12], [318, 38]]], 3, "#e27a62"))
    v.push(umriss([[138, 122], [136, 88], [152, 50], [182, 26], [206, 18, 1], [234, 28], [266, 54], [284, 90], [284, 124], [244, 116], [200, 112], [164, 116]], stahl, 4.4))
    v.push(fleck([[150, 90], [162, 56], [186, 36], [198, 32], [186, 60], [180, 104], [152, 108]], stahlH, 0.95), fleck([[238, 36], [264, 58], [280, 92], [280, 116], [250, 110], [254, 72]], stahlD, 0.6))
    v.push(schatten([[240, 40], [266, 62], [279, 92], [278, 112], [252, 108], [256, 74]], { winkel: 76, abstand: 6 }), feder([[207, 20], [204, 60], [200, 110]], 4, { an: 0.4, ab: 0.5 }))
    v.push(umriss([[132, 124], [134, 106], [166, 98], [202, 94], [246, 98], [288, 108], [289, 128], [246, 116], [202, 112], [164, 116]], "#dcae45", 3.6))
    v.push(form([[146, 113], [172, 106], [230, 105], [256, 109], [278, 115]].map(p => kreisPfad(p[0], p[1], 3)).join(""), TINTE), umriss([[201, 94, 1], [211, 104, 1], [201, 116, 1], [191, 104, 1]], rot, 2.6))
    v.push(umriss([[198, 22], [200, 10], [207, 4], [214, 10], [214, 24]], "#dcae45", 3))
    // Crossguard and pommel over the frame
    v.push(umriss([[46, 306, 1], [58, 300], [94, 304], [130, 300], [142, 306, 1], [138, 316], [94, 316], [50, 316]], "#dcae45", 3.6), umriss([[88, 316, 1], [101, 316, 1], [102, 350, 1], [87, 350, 1]], "#6b3a22", 3.2), federn([[[88, 324], [101, 328]], [[88, 332], [101, 336]], [[88, 340], [101, 344]]], 2.4, { an: 0.6, ab: 0.6 }), kreis(95, 358, 12, TINTE), kreis(94.5, 357.5, 9, "#dcae45"), kreis(94.5, 357.5, 4, rot))
    return medaillon("#8c3a32", stern, o, v)
}

// ---- Jakob, merchant: chaperon sash, trimmed beard, fur collar, scales

function jakob() {
    const haut = "#e8b388", bart = "#4a2e20", bartH = "#7d5236", stoff = "#27557f", stoffD = "#12304c", pelz = "#a98258", o = [], v = [], zz = zufall(5)
    o.push(hals(haut, 8))
    o.push(kleid([[24, 330], [54, 306], [120, 286], [200, 316], [290, 280], [352, 306], [376, 330], [300, 384], [200, 396], [100, 384]], "#7a2430"))
    o.push(schatten([[300, 300], [350, 312], [368, 336], [330, 370], [290, 376]]))
    const kragen = [[140, 258], [112, 272], [92, 296], [100, 326], [140, 352], [204, 374], [272, 348], [312, 322], [320, 290], [300, 268], [272, 252], [262, 284], [210, 312], [160, 290]]
    o.push(kleid(kragen, pelz))
    const haare = [], kp = abtasten(kragen)
    for (let i = 0; i < 90; i++) { const x = zz.von(90, 322), y = zz.von(252, 374); if (innen(kp, x, y) && innen(kp, x + 3, y + 10)) haare.push([[x, y], [x + zz.um(3), y + 6], [x + zz.von(-2, 6), y + 13]]) }
    o.push(straehnen(haare, 2.4, "#53361f"))
    // Chain with medal
    o.push(ring(kurve(K([[124, 306], [150, 338], [204, 362], [258, 336], [288, 300]])), TINTE, 8), `<path d="${kurve(K([[124, 306], [150, 338], [204, 362], [258, 336], [288, 300]]))}" fill="none" stroke="#e9bd4d" stroke-width="4.4" stroke-dasharray="6 3.4"/>`)
    o.push(umriss([[136, 110], [132, 160], [140, 200], [172, 180], [250, 226], [276, 206], [284, 160], [274, 108]], bart, 3.2))
    o.push(kopf({ haut, breite: 6, kiefer: 10, kinn: 2, wange: 7, wangen: 0.65, iris: "#5a3c22", braue: bart, braueDick: 9, braueHoch: 5, auge: 0.98, faeltchen: true, nase: 1.12, nasenlaenge: 0, blick: -3, bart: true }))
    // Beard
    o.push(umriss([[266, 178], [272, 214], [262, 246], [238, 272], [212, 290], [188, 288], [166, 268], [152, 240], [146, 212], [156, 222], [168, 228], [184, 226], [200, 222], [222, 226], [240, 218], [254, 198], [258, 176]], bart, 3.4))
    const lippe = "#b5533f"
    o.push(fleck([[170, 239], [180, 235], [188, 237], [198, 235], [212, 238], [198, 249], [186, 251], [176, 247]], lippe), feder([[166, 236], [176, 241], [190, 242.5], [204, 241], [217, 234]], 3.2, { an: 0.3, ab: 0.3 }))
    o.push(umriss([[185, 222, 1], [172, 221], [160, 229], [147, 241, 1], [162, 243], [176, 236], [186, 231]], bart, 2.4), umriss([[185, 222, 1], [202, 220], [218, 228], [236, 238, 1], [218, 243], [200, 238], [187, 231]], bart, 2.4))
    o.push(straehnen([[[160, 246], [170, 266], [186, 282]], [[172, 256], [182, 270], [196, 284]], [[190, 258], [196, 272], [206, 284]], [[206, 256], [212, 268], [220, 280]], [[222, 250], [230, 260], [234, 270]], [[238, 240], [246, 246], [248, 256]], [[248, 222], [258, 228], [262, 238]], [[258, 196], [264, 208], [267, 220]], [[178, 226], [166, 232], [156, 239]], [[194, 226], [210, 230], [224, 237]]], 2.4, bartH))
    // Chaperon sash
    v.push(umriss([[272, 96], [304, 110], [324, 146], [330, 196], [322, 244], [334, 292], [318, 304], [296, 300], [290, 256], [296, 206], [288, 156], [262, 122]], stoff, 4.2), straehnen([[[290, 122], [308, 162], [312, 212], [306, 262], [312, 296]], [[280, 122], [296, 156], [302, 200], [298, 240]]], 3, stoffD), schatten([[312, 140], [326, 180], [326, 220], [318, 246], [312, 200]], { winkel: 80, abstand: 6 }))
    v.push(umriss([[116, 104], [106, 76], [118, 42], [152, 18], [196, 26], [238, 10], [278, 26], [296, 64], [286, 104], [240, 90], [160, 92]], stoff, 4.4))
    v.push(straehnen([[[128, 88], [128, 56], [154, 32]], [[150, 84], [156, 54], [190, 34]], [[176, 80], [194, 54], [232, 26]], [[204, 78], [232, 52], [266, 38]], [[240, 80], [266, 64], [284, 60]]], 4, stoffD), straehnen([[[140, 78], [142, 54], [164, 36]], [[196, 68], [214, 46], [240, 32]]], 3.4, "#7ea6c4"))
    v.push(umriss([[110, 116], [118, 94], [160, 80], [204, 76], [252, 80], [292, 96], [300, 118], [286, 132], [246, 122], [200, 116], [158, 120], [124, 132]], "#c99433", 4.2))
    v.push(straehnen([[[128, 126], [138, 104], [152, 86]], [[156, 118], [168, 98], [184, 80]], [[188, 114], [202, 94], [220, 80]], [[222, 116], [236, 98], [252, 84]], [[256, 122], [268, 104], [282, 94]]], 3.4, "#7c5210"), schatten([[262, 88], [292, 100], [296, 120], [284, 128], [256, 120]], { abstand: 6 }))
    v.push(kreis(186, 96, 11, TINTE), kreis(185.5, 95.5, 8.4, "#b23a2c"), kreis(183, 92.5, 2.6, WEISS, 0.85))
    // Scales
    const w = [kreis(66, 126, 11, TINTE), kreis(66, 126, 8, "#e0b44c"), kreis(66, 126, 4.6, TINTE), ring("M66 138L66 196M24 176L108 162", TINTE, 7), ring("M66 138L66 194M24 176L108 162", "#e0b44c", 3), umriss([[60, 194], [66, 190], [72, 194], [66, 210, 1]], "#e0b44c", 2.6), kreis(66, 169, 6.5, TINTE), kreis(66, 169, 4, "#b23a2c")]
    for (const [x, y] of [[26, 176], [106, 162]]) w.push(ring(`M${x} ${y}L${x - 17} ${y + 44}M${x} ${y}L${x + 17} ${y + 44}`, TINTE, 2), umriss([[x - 21, y + 44, 1], [x + 21, y + 44, 1], [x + 12, y + 57], [x - 12, y + 57]], "#e0b44c", 3.2))
    w.push(umriss([[96, 205], [100, 196], [112, 196], [116, 205]], "#efd27a", 2.4), umriss([[16, 219], [26, 209], [37, 219]], "#8b3a2e", 2.4))
    v.push(gruppe(w, "translate(8 50)"))
    return medaillon("#4f7f86", muenze, o, v, true)
}

// ---- Adelheid, abbess: veil, wimple, pectoral cross, crosier

function adelheid() {
    const haut = "#eccab0", leinen = "#f6efdf", leinenD = "#c9b996", tuch = "#2f2a38", tuchH = "#5d5570", gold = "#e0b44c", o = [], v = []
    o.push(kleid([[30, 340], [58, 306], [116, 276], [200, 270], [290, 272], [346, 306], [370, 340], [300, 384], [200, 396], [100, 384]], tuch))
    // Veil at the back
    o.push(kleid([[132, 110], [112, 160], [100, 220], [84, 290], [88, 344], [140, 330], [160, 260], [250, 260], [272, 336], [330, 348], [326, 286], [306, 220], [294, 156], [276, 104], [200, 66]], tuch))
    // Wimple
    o.push(kleid([[146, 200], [128, 260], [118, 300], [150, 334], [208, 350], [262, 332], [290, 298], [280, 258], [268, 196], [200, 180]], leinen))
    o.push(straehnen([[[142, 262], [148, 296], [176, 326]], [[160, 280], [174, 308], [206, 332]], [[262, 256], [262, 292], [236, 322]], [[246, 272], [238, 300], [214, 326]], [[276, 268], [280, 294], [266, 318]], [[180, 292], [196, 308], [216, 308]]], 3, "#8d7c5e"))
    o.push(schatten([[262, 214], [274, 256], [284, 296], [258, 326], [250, 290], [258, 250]], { abstand: 7, farbe: "#6b5a40" }))
    o.push(kopf({ haut, breite: -4, kiefer: -5, kinn: 2, wange: 0, wangen: 0.36, iris: "#5f7f86", braue: "#8d8378", braueDick: 5.5, braueHoch: 4, auge: 0.86, saecke: true, faeltchen: true, falten: true, laecheln: 1.7, mundBreit: -2, nase: 0.98, nasenlaenge: 3, blick: -2, lippe: "#c07a62" }))
    o.push(straehnen([[[172, 128], [196, 124], [222, 129]], [[176, 137], [198, 133], [216, 137]]], 1.7, "#a06a4a"))
    // Linen tight around the face
    o.push(umriss([[200, 100], [160, 110], [146, 140], [143, 180], [143, 214], [156, 246], [176, 272], [198, 286], [226, 278], [252, 254], [268, 220], [270, 170], [262, 126], [240, 106]].map(p => [p[0], p[1]]), leinen, 0.01).replace(/^.*$/s, "")
        + `<path d="${kurve([[200, 92], [152, 104], [136, 140], [134, 184], [136, 222], [152, 258], [176, 284], [200, 294], [232, 284], [260, 260], [276, 222], [280, 170], [270, 122], [244, 100]], true)}${kurve([[200, 118], [170, 120], [154, 136], [151, 172], [148, 198], [153, 226], [166, 250], [184, 267], [200, 271], [220, 264], [242, 242], [255, 212], [259, 172], [256, 140], [236, 122]], true)}" fill="${leinen}" fill-rule="evenodd" stroke="${TINTE}" stroke-width="3" stroke-linejoin="round"/>`)
    o.push(straehnen([[[144, 130], [142, 180], [146, 228], [166, 266]], [[264, 128], [270, 176], [264, 222], [240, 262]], [[272, 150], [274, 186], [270, 216]]], 2, leinenD))
    // Veil at the front
    v.push(umriss([[204, 40], [156, 50], [124, 84], [110, 134], [100, 196], [92, 236], [116, 232], [128, 190], [136, 146], [152, 116], [200, 102], [246, 114], [270, 144], [280, 190], [290, 236], [314, 240], [306, 190], [298, 130], [282, 82], [250, 50]], tuch, 4.6))
    v.push(straehnen([[[190, 48], [150, 66], [128, 104], [116, 170]], [[206, 62], [162, 78], [140, 112], [126, 170]], [[222, 50], [262, 72], [284, 116], [294, 180]], [[216, 70], [252, 86], [272, 118], [288, 180]], [[204, 78], [174, 88], [156, 104]]], 3.4, tuchH))
    v.push(umriss([[150, 122], [160, 100], [202, 88], [246, 100], [262, 126], [240, 112], [200, 106], [166, 112]], leinen, 3))
    // Pectoral cross
    const x = 206, y = 314
    o.push(ring(kurve([[152, 290], [174, 312], [206, 322], [238, 310], [256, 288]]), TINTE, 5.5), ring(kurve([[152, 290], [174, 312], [206, 322], [238, 310], [256, 288]]), gold, 2.6))
    v.push(umriss([[x - 5, y - 4, 1], [x + 5, y - 4, 1], [x + 5, y + 10, 1], [x + 18, y + 10, 1], [x + 18, y + 20, 1], [x + 5, y + 20, 1], [x + 5, y + 44, 1], [x - 5, y + 44, 1], [x - 5, y + 20, 1], [x - 18, y + 20, 1], [x - 18, y + 10, 1], [x - 5, y + 10, 1]], gold, 3.4), kreis(x, y + 15, 4, "#7a2430"))
    // Crosier
    const stab = [[62, 356], [62, 250], [61, 150], [61, 104], [52, 78], [34, 70], [18, 80], [15, 98], [27, 110], [40, 103], [38, 91]]
    v.push(ring(kurve(stab), TINTE, 13), ring(kurve(stab), gold, 7.4), straehnen([[[60, 340], [60, 250], [59, 150], [59, 108], [50, 82], [34, 73]]], 2.4, "#f8e6ac"))
    v.push(umriss([[50, 134], [74, 134], [78, 144], [74, 154], [50, 154], [46, 144]], "#7a2430", 3.2), umriss([[52, 126, 1], [72, 126, 1], [72, 134, 1], [52, 134, 1]], gold, 2.6), umriss([[52, 154, 1], [72, 154, 1], [72, 162, 1], [52, 162, 1]], gold, 2.6))
    for (const [bx, by, w] of [[59, 82, 62], [38, 68, 8], [18, 82, -50], [18, 108, -110]]) v.push(gruppe(umriss([[-4, 0, 1], [-6, -8], [0, -17, 1], [6, -8], [4, 0, 1]], gold, 2.6), `translate(${bx} ${by}) rotate(${w})`))
    return medaillon("#73568a", kleeblatt, o, v, true)
}

// ---- Konrad, master builder: leather cap, moustache, stubble, compasses and square

function konrad() {
    const haut = "#dba67c", haar = "#8b8680", haarD = "#4c4844", leder = "#8a5630", lederD = "#4c2a14", o = [], v = [], zz = zufall(11)
    o.push(hals(haut, 12))
    o.push(kleid([[22, 336], [50, 306], [116, 282], [160, 278], [212, 330], [272, 274], [300, 280], [354, 306], [378, 336], [300, 384], [200, 396], [100, 384]], "#c9b48a"))
    o.push(schatten([[300, 290], [348, 310], [366, 336], [320, 374], [296, 340]]), straehnen([[[88, 302], [72, 330], [74, 350]], [[106, 296], [94, 324], [92, 350]]], 2.4, TINTE))
    o.push(umriss([[158, 270], [146, 284], [168, 312], [208, 346, 1], [216, 334, 1], [184, 306]], "#e2d2a8", 3.2), umriss([[270, 264], [284, 278], [262, 312], [220, 346, 1], [214, 332, 1], [248, 304]], "#e2d2a8", 3.2))
    o.push(kleid([[96, 384], [110, 340], [126, 288, 1], [148, 284, 1], [152, 330], [212, 352], [280, 326], [280, 282, 1], [302, 286, 1], [320, 340], [322, 384], [200, 398]], leder))
    o.push(schatten([[284, 300], [304, 304], [316, 344], [310, 380], [262, 390], [280, 340]]), form([[137, 302], [291, 302]].map(p => kreisPfad(p[0], p[1], 5)).join(""), TINTE), form([[137, 302], [291, 302]].map(p => kreisPfad(p[0] - 0.5, p[1] - 0.5, 3)).join(""), "#e0b44c"))
    o.push(umriss([[138, 110], [134, 156], [142, 196], [172, 176], [252, 216], [274, 206], [283, 160], [272, 106]], haar, 3.2))
    o.push(kopf({ haut, breite: 5, kiefer: 13, kinn: 5, wange: 3, wangen: 0.45, iris: "#46606c", braue: haarD, braueDick: 10, braueHoch: -1, braueZorn: 2, auge: 0.82, saecke: true, faeltchen: true, nase: 1.12, nasenlaenge: 2, hoecker: 5, blick: -3, bart: true }))
    // Forehead wrinkles, stubble
    o.push(straehnen([[[166, 134], [194, 129], [224, 134]], [[172, 143], [196, 139], [216, 142]]], 2, "#8a4f30"))
    const stoppel = [], wange = abtasten([[150, 218], [166, 232], [188, 240], [216, 240], [240, 224], [256, 196], [262, 200], [254, 240], [232, 266], [204, 276], [178, 270], [160, 248]])
    for (let i = 0; i < 230; i++) { const x = zz.von(148, 264), y = zz.von(196, 278); if (innen(wange, x, y)) stoppel.push(`M${x.toFixed(1)} ${y.toFixed(1)}l${zz.um(1.2).toFixed(1)} 3.4`) }
    o.push(fleck([[150, 220], [168, 234], [216, 240], [240, 224], [257, 196], [261, 204], [252, 242], [232, 265], [204, 275], [178, 268], [160, 248]], "#6d6058", 0.3), ring(stoppel.join(""), haarD, 1.6, 0.8))
    // Mouth and moustache
    o.push(fleck([[172, 243], [188, 241], [212, 243], [200, 252], [184, 253]], "#b8604a"), feder([[170, 242], [188, 245], [216, 241]], 3, { an: 0.4, ab: 0.4 }), feder([[178, 258], [190, 260], [204, 257]], 2.2, { o: 0.7 }))
    o.push(umriss([[184, 221, 1], [168, 220], [152, 230], [142, 250], [140, 262, 1], [154, 254], [170, 247], [186, 240]], haar, 3), umriss([[184, 221, 1], [204, 219], [224, 228], [238, 248], [244, 264, 1], [226, 254], [208, 247], [186, 240]], haar, 3))
    o.push(straehnen([[[178, 226], [160, 234], [148, 252]], [[180, 232], [166, 240], [154, 250]], [[192, 225], [214, 232], [232, 252]], [[190, 232], [208, 240], [222, 249]]], 2.2, haarD), straehnen([[[174, 223], [160, 230], [150, 242]], [[198, 223], [214, 228], [226, 240]]], 2, "#d8d4cb"))
    // Temple hair
    o.push(umriss([[254, 124], [264, 150], [266, 186], [276, 192], [284, 160], [276, 122]], haar, 2.8), straehnen([[[264, 130], [272, 156], [272, 184]], [[272, 130], [279, 154], [277, 178]]], 2, haarD), umriss([[150, 122], [144, 146], [146, 172], [138, 164], [137, 132]], haar, 2.6))
    // Cap
    v.push(umriss([[128, 116], [122, 78], [142, 44], [186, 24], [234, 26], [276, 50], [294, 88], [290, 120], [240, 106], [170, 106]], leder, 4.4))
    v.push(fleck([[140, 84], [156, 52], [190, 36], [210, 36], [180, 58], [164, 94], [142, 98]], "#b57c4b", 0.75), straehnen([[[212, 28], [206, 62], [202, 100]], [[160, 44], [152, 70], [152, 102]], [[262, 44], [262, 74], [256, 104]]], 3, lederD), schatten([[262, 50], [288, 88], [286, 112], [260, 104], [268, 78]], { winkel: 78, abstand: 6 }))
    v.push(`<path d="M206 34L200 96M156 50L147 98M258 48L252 98" fill="none" stroke="#e2c592" stroke-width="1.8" stroke-dasharray="5 4"/>`)
    v.push(umriss([[120, 128], [122, 104], [166, 92], [208, 90], [256, 94], [298, 108], [298, 132], [254, 116], [206, 112], [164, 116]], "#6b3f22", 4), straehnen([[[130, 116], [168, 104], [208, 101], [254, 105], [290, 119]]], 2.4, "#c08a58"))
    // Compasses over the frame
    const eisen = "#c3cacb"
    v.push(gruppe([umriss([[-5, 8, 1], [5, 8, 1], [30, 150, 1], [26, 178, 1], [20, 150, 1]], eisen, 3.2), umriss([[5, 8, 1], [-5, 8, 1], [-30, 150, 1], [-26, 178, 1], [-20, 150, 1]], eisen, 3.2), ring("M-17 84C-6 76 6 76 17 84", TINTE, 6.5), ring("M-17 84C-6 76 6 76 17 84", "#e0b44c", 3), kreis(0, 4, 15, TINTE), kreis(-0.4, 3.6, 11.6, "#e0b44c"), kreis(0, 4, 4.4, TINTE), umriss([[-4, -12, 1], [-6, -26], [0, -32], [6, -26], [4, -12, 1]], "#e0b44c", 2.8)], "translate(70 196) rotate(8) scale(0.98)"))
    return medaillon("#b98a4e", raute, o, v, true)
}

// ---- Wendel, forester: green hood with feather, long white beard, horn and axe

function wendel() {
    const haut = "#d9a67e", bart = "#e9e4d6", bartD = "#8f8a7e", tuch = "#46683f", tuchD = "#1e3520", tuchH = "#86a371", o = [], v = []
    // Axe
    o.push(umriss([[310, 340, 1], [299, 348, 1], [316, 96, 1], [328, 96, 1]], "#9a683a", 3.4), straehnen([[[320, 110], [312, 240], [306, 340]]], 2.2, "#5c3717"))
    o.push(kleid([[28, 344], [54, 306], [112, 276], [200, 262], [292, 272], [348, 306], [372, 344], [300, 384], [200, 396], [100, 384]], tuch))
    o.push(schatten([[284, 284], [342, 308], [362, 340], [310, 378], [286, 340]]), straehnen([[[92, 296], [78, 324], [82, 356]], [[114, 290], [104, 330], [108, 366]], [[128, 286], [126, 330], [132, 370]]], 3, tuchD))
    o.push(umriss([[140, 104], [130, 156], [132, 214], [150, 250], [250, 256], [280, 214], [286, 156], [272, 100]], tuchD, 3.2))
    o.push(kopf({ haut, breite: 0, kiefer: 0, kinn: 0, wange: 4, wangen: 0.62, iris: "#4e6b45", braue: bart, braueDick: 0.1, auge: 0.8, saecke: true, faeltchen: true, nase: 1.2, nasenlaenge: 5, blick: -2, bart: true }))
    o.push(straehnen([[[166, 128], [196, 123], [228, 129]], [[170, 137], [196, 133], [220, 138]]], 2, "#8a4f30"))
    // Bushy brows
    o.push(umriss([[188, 160, 1], [180, 148], [164, 143], [150, 150], [144, 164, 1], [158, 158], [174, 160]], bart, 2.6), umriss([[202, 160, 1], [210, 147], [228, 141], [246, 149], [256, 166, 1], [240, 158], [220, 158]], bart, 2.6))
    o.push(straehnen([[[184, 156], [170, 150], [156, 154]], [[206, 155], [224, 148], [242, 154]]], 1.8, bartD))
    // Beard
    o.push(umriss([[148, 200], [142, 236], [142, 280], [156, 326], [178, 356], [196, 376, 1], [220, 352], [246, 320], [262, 276], [268, 232], [262, 184], [254, 206], [238, 224], [214, 230], [184, 230], [160, 220]], bart, 3.8))
    o.push(fleck([[250, 214], [264, 200], [264, 240], [256, 280], [240, 318], [216, 350], [200, 366], [222, 320], [238, 270]], "#a9a596", 0.6))
    o.push(straehnen([[[154, 226], [152, 268], [164, 316]], [[166, 252], [168, 294], [182, 340]], [[182, 262], [184, 306], [194, 352]], [[198, 264], [202, 304], [200, 348]], [[214, 260], [220, 296], [212, 336]], [[230, 250], [238, 284], [228, 318]], [[246, 236], [252, 262], [246, 292]], [[258, 210], [263, 232], [260, 256]], [[176, 296], [180, 326], [190, 348]], [[208, 306], [210, 328], [204, 346]]], 2.8, bartD))
    o.push(fleck([[172, 249], [186, 246], [208, 249], [198, 256], [182, 257]], "#a85440"), feder([[170, 248], [186, 250], [210, 247]], 3, { an: 0.4, ab: 0.4 }))
    o.push(umriss([[184, 224, 1], [166, 222], [148, 236], [134, 256], [130, 270, 1], [150, 264], [170, 253], [186, 244]], bart, 3), umriss([[184, 224, 1], [206, 222], [230, 236], [248, 258], [254, 274, 1], [230, 264], [208, 253], [186, 244]], bart, 3))
    o.push(straehnen([[[178, 230], [158, 240], [142, 260]], [[180, 237], [164, 248], [150, 259]], [[192, 230], [218, 240], [240, 262]], [[190, 237], [212, 248], [230, 259]]], 2.2, bartD))
    // Hood
    v.push(umriss([[206, 36], [244, 34], [280, 56], [304, 100], [310, 160], [306, 220], [288, 270], [262, 296], [270, 252], [280, 206], [278, 156], [258, 124], [212, 112], [168, 120], [148, 142], [142, 186], [146, 236], [136, 268], [114, 240], [108, 188], [114, 120], [140, 68], [176, 40]], tuch, 4.6))
    v.push(straehnen([[[204, 46], [158, 66], [128, 118], [120, 190], [128, 246]], [[212, 60], [168, 78], [142, 116], [132, 170], [136, 226]], [[222, 44], [268, 66], [294, 116], [298, 180], [288, 246]], [[222, 62], [262, 84], [284, 124], [290, 180], [282, 236]], [[212, 84], [244, 92], [266, 112]], [[202, 84], [176, 92], [156, 110]]], 3.4, tuchD), straehnen([[[190, 52], [152, 80], [130, 128]], [[236, 50], [272, 78], [290, 118]]], 3, tuchH))
    v.push(schatten([[286, 84], [302, 120], [304, 180], [298, 230], [290, 180], [290, 130]], { winkel: 80, abstand: 6.5 }))
    // Axe blade and feather over the frame
    v.push(umriss([[330, 112, 1], [330, 88, 1], [350, 78], [384, 62], [392, 96], [386, 140], [352, 124]], "#b9c2c4", 3.8), fleck([[366, 72], [383, 66], [389, 96], [384, 134], [368, 128], [374, 98]], "#eef0ea"), umriss([[308, 80, 1], [334, 80, 1], [334, 118, 1], [306, 118, 1]], "#8c979b", 3.6), umriss([[314, 66, 1], [328, 66, 1], [329, 82, 1], [313, 82, 1]], "#9a683a", 3))
    v.push(gruppe([umriss([[0, 0, 1], [-15, -26], [-17, -62], [2, -104, 1], [15, -66], [14, -26]], "#b8603a", 3.4), feder([[0, 14], [0, -40], [2, -96]], 3.2, { an: 0.8 }), federn([[[0, -20], [-12, -34]], [[0, -36], [-13, -52]], [[0, -52], [-11, -70]], [[0, -20], [11, -34]], [[0, -36], [13, -52]], [[1, -52], [11, -70]], [[1, -68], [-7, -84]], [[1, -68], [8, -82]]], 2, { farbe: "#5b2412" })], "translate(150 78) rotate(-34)"))
    v.push(kreis(151, 80, 10, TINTE), kreis(150.5, 79.5, 7.2, "#e0b44c"))
    // Horn on a strap
    v.push(umriss([[62, 286], [74, 280], [100, 304], [132, 320], [164, 322, 1], [168, 344, 1], [128, 346], [86, 328], [62, 300]], "#d8b98a", 3.8), straehnen([[[76, 294], [100, 316], [132, 334], [160, 336]]], 2.4, "#7a552c"), umriss([[160, 318, 1], [172, 316], [176, 332], [172, 348], [162, 348, 1]], "#e0b44c", 3), umriss([[56, 284], [66, 274], [76, 282], [66, 294]], "#e0b44c", 3), umriss([[106, 306, 1], [116, 312, 1], [108, 342, 1], [98, 338, 1]], "#e0b44c", 2.8))
    return medaillon("#7b8b52", blatt, o, v, true)
}

// ---- Neutral symbol for people at the table

function mensch() {
    const o = [], v = [], papier = "#ece0c0"
    o.push(kreis(M, M, INNEN + 2, papier), ring(kreisPfad(M, M, INNEN - 8), "#a98a52", 1.6), ring(kreisPfad(M, M, INNEN - 13), "#a98a52", 1))
    // Silhouette in profile
    const kopf = [[150, 122], [138, 134], [136, 150], [128, 162], [116, 184], [114, 192, 1], [124, 197], [128, 201, 1], [120, 208], [119, 214], [125, 218, 1], [120, 224], [124, 232], [122, 246], [132, 260], [156, 262], [172, 268], [176, 292], [150, 310], [98, 330], [70, 352], [120, 380], [200, 392], [290, 380], [334, 344], [316, 322], [264, 302], [248, 282], [254, 256], [278, 226], [284, 180], [268, 130], [210, 100]]
    o.push(fleck(K(kopf), "#22384a"), straehnen([[[262, 150], [270, 190], [258, 230]], [[250, 146], [256, 188], [246, 236]], [[236, 144], [240, 176], [232, 208]]], 3, papier), straehnen([[[176, 300], [214, 322], [254, 304]], [[168, 308], [212, 334], [266, 310]], [[122, 334], [112, 350], [112, 366]], [[292, 326], [300, 346], [296, 366]]], 3.4, papier))
    v.push(fleck([[130, 132], [132, 116], [146, 76], [188, 52], [236, 56], [272, 86], [286, 128], [280, 138], [236, 124], [190, 122], [152, 130], [110, 144], [96, 138], [110, 130]], "#22384a"), straehnen([[[140, 118], [200, 106], [272, 122]], [[144, 110], [200, 98], [268, 112]]], 3.2, papier))
    v.push(gruppe([fleck([[0, 0, 1], [-15, -26], [-17, -62], [2, -104, 1], [15, -66], [14, -26]], "#22384a"), federn([[[0, 4], [0, -40], [2, -92]], [[0, -20], [-12, -34]], [[0, -36], [-13, -52]], [[0, -52], [-11, -70]], [[0, -20], [11, -34]], [[0, -36], [13, -52]], [[1, -52], [11, -70]]], 2.6, { farbe: papier })], "translate(238 112) rotate(48)"))
    return medaillon("#6d8088", () => "", o, v)
}

export const KOEPFE = { kunigunde, jakob, adelheid, konrad, vreni, wendel, mensch }

// The game shows images made from these: afterwards node tools/landmarken/klein.mjs figuren
const nur = process.argv.slice(2)
for (const [name, zeichne] of Object.entries(KOEPFE)) if (!nur.length || nur.includes(name)) sichern(join(HIER, "vorlagen", name + ".svg"), zeichne())
