// Ornaments for map and title: wind rose, title cartouche, dividers, map border, victory image and parchment.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { ART, TINTE, TMP, WURZEL, eckig, feder, federn, form, gruppe, kreis, kreisPfad, kurve, pngLesen, pngSchreiben, rastern, rauschen, ring, schraffur, sichern, svg, umriss, vieleck, zufall } from "./figuren-stift.mjs"
import { kranzblatt } from "./figuren-ranken.mjs"
import { feinesPng } from "./plaettchen/png.mjs"

const GOLD = "#dca93a", ROT = "#a5322a", BLAU = "#2f5d7c", GRUEN = "#5f8748", PAPIER = "#f5ebd0"
const ziel = n => join(ART, "schmuck", n)
const e = l => l.map(p => [...p, 1])

// ---- Lettering as paths. Reads the outlines of the free EB Garamond (OFL) so that the tablet needs no font.

function schrift(datei) {
    const b = readFileSync(datei), tab = {}
    for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; tab[b.toString("latin1", o, o + 4)] = b.readUInt32BE(o + 8) }
    const lang = b.readInt16BE(tab.head + 50), mengen = b.readUInt16BE(tab.hhea + 34), em = b.readUInt16BE(tab.head + 18)
    let c4 = 0
    for (let i = 0; i < b.readUInt16BE(tab.cmap + 2); i++) { const o = tab.cmap + b.readUInt32BE(tab.cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) c4 = o }
    const glyphe = c => {
        const n = b.readUInt16BE(c4 + 6) / 2
        for (let i = 0; i < n; i++) {
            if (c > b.readUInt16BE(c4 + 14 + i * 2)) continue
            const start = b.readUInt16BE(c4 + 16 + n * 2 + i * 2), delta = b.readUInt16BE(c4 + 16 + n * 4 + i * 2), ro = c4 + 16 + n * 6 + i * 2, r = b.readUInt16BE(ro)
            if (c < start) return 0
            return r ? (b.readUInt16BE(ro + r + (c - start) * 2) + delta) & 65535 : (c + delta) & 65535
        }
        return 0
    }
    return (text, x, y, hoehe, sperr = 0) => {
        const k = hoehe / em
        let d = ""
        for (const z of text) {
            const g = glyphe(z.charCodeAt(0)), a = lang ? b.readUInt32BE(tab.loca + g * 4) : b.readUInt16BE(tab.loca + g * 2) * 2, o = tab.glyf + a, nk = b.readInt16BE(o)
            const enden = Array.from({ length: nk }, (_, i) => b.readUInt16BE(o + 10 + i * 2)), np = enden[nk - 1] + 1
            let q = o + 10 + nk * 2; q += 2 + b.readUInt16BE(q)
            const fl = []
            while (fl.length < np) { const f = b[q++]; fl.push(f); if (f & 8) for (let r = b[q++]; r > 0; r--) fl.push(f) }
            const lies = (kurz, gleich) => { let v = 0; return fl.map(f => { if (f & kurz) v += (f & gleich ? 1 : -1) * b[q++]; else if (!(f & gleich)) { v += b.readInt16BE(q); q += 2 } return v }) }
            const xs = lies(2, 16), ys = lies(4, 32)
            let s = 0
            for (const end of enden) {
                const p = []
                for (let i = s; i <= end; i++) p.push([x + xs[i] * k, y - ys[i] * k, fl[i] & 1])
                s = end + 1
                const voll = []
                p.forEach((u, i) => { voll.push(u); const v = p[(i + 1) % p.length]; if (!u[2] && !v[2]) voll.push([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 1]) })
                while (!voll[0][2]) voll.push(voll.shift())
                d += `M${voll[0][0].toFixed(1)} ${voll[0][1].toFixed(1)}`
                for (let i = 1; i <= voll.length; i++) { const u = voll[i % voll.length]; if (u[2]) d += `L${u[0].toFixed(1)} ${u[1].toFixed(1)}`; else { const v = voll[(i + 1) % voll.length]; d += `Q${u[0].toFixed(1)} ${u[1].toFixed(1)} ${v[0].toFixed(1)} ${v[1].toFixed(1)}`; i++ } }
                d += "Z"
            }
            x += b.readUInt16BE(tab.hmtx + Math.min(g, mengen - 1) * 4) * k + sperr
        }
        return { d, x: x - sperr }
    }
}
const setze = schrift(join(WURZEL, "tests", "fonts", "EBGaramond-VariableFont_wght.ttf"))

// ---- Wind rose

function windrose() {
    const M = 200, o = [], p = (r, g) => [M + r * Math.sin(g * Math.PI / 180), M - r * Math.cos(g * Math.PI / 180)]
    o.push(kreis(M, M, 150, PAPIER, 0.9), ring(kreisPfad(M, M, 150), TINTE, 3.4), ring(kreisPfad(M, M, 136), TINTE, 1.8), ring(kreisPfad(M, M, 96), TINTE, 1.6), ring(kreisPfad(M, M, 90), TINTE, 1))
    // Degree graduation
    let dick = "", fein = ""
    for (let i = 0; i < 72; i++) { const a = p(136, i * 5), b = p(150, i * 5); fein += `M${a.map(v => v.toFixed(1)).join(" ")}L${b.map(v => v.toFixed(1)).join(" ")}`; if (i % 2) dick += eckig([p(136, i * 5), p(150, i * 5), p(150, i * 5 + 5), p(136, i * 5 + 5)]) }
    o.push(form(dick, TINTE), ring(fein, TINTE, 1.2))
    const zacke = (g, r, b, hell, dunkel, w = 2.6) => { const s = p(r, g), l = p(b, g - 45), q = p(b, g + 45); o.push(vieleck([s, l, [M, M]], hell), vieleck([s, q, [M, M]], dunkel), ring(eckig([s, l, [M, M]]) + eckig([s, q, [M, M]]), TINTE, w)) }
    for (let i = 0; i < 8; i++) zacke(22.5 + i * 45, 112, 26, PAPIER, "#b59a63", 2)
    for (const g of [45, 135, 225, 315]) zacke(g, 134, 34, "#e8c766", "#a9782a")
    for (const g of [90, 180, 270]) zacke(g, 172, 38, "#7ea4b8", BLAU, 3)
    zacke(0, 158, 38, "#cf6a55", ROT, 3)
    o.push(kreis(M, M, 20, TINTE), kreis(M, M, 16.5, GOLD), kreis(M, M, 9, TINTE), kreis(M, M, 6, "#f3dc97"))
    // Fleur-de-lis in the north
    o.push(gruppe([umriss([[0, -46, 1], [10, -30], [7, -14], [4, 0, 1], [-4, 0, 1], [-7, -14], [-10, -30]], GOLD, 3), umriss([[4, -8, 1], [12, -26], [26, -28], [28, -14], [20, -8], [21, -17], [14, -14], [9, 0, 1]], GOLD, 2.8), umriss([[-4, -8, 1], [-12, -26], [-26, -28], [-28, -14], [-20, -8], [-21, -17], [-14, -14], [-9, 0, 1]], GOLD, 2.8), umriss(e([[-14, -4], [14, -4], [14, 3], [-14, 3]]), ROT, 2.4)], `translate(200 49)`))
    return svg(400, 400, o)
}

// ---- Tendrils

// Spiral with leaves. Start point, direction in degrees, size
export function ranke(x, y, richtung, g, links, { farbe = GRUEN, blatt = 7, frucht = ROT, w = 5 } = {}) {
    const pts = [], n = 26, s = links ? -1 : 1
    let a = richtung * Math.PI / 180, px = x, py = y
    for (let i = 0; i <= n; i++) { pts.push([px, py]); const l = g * 0.17 * (1 - i / n * 0.62); px += Math.cos(a) * l; py += Math.sin(a) * l; a += s * (0.02 + i * 0.018) }
    const o = []
    for (let i = 0; i < blatt; i++) {
        const k = 3 + Math.floor(i * (n - 8) / blatt), q = pts[k], r = pts[k + 1], w0 = Math.atan2(r[1] - q[1], r[0] - q[0]) * 180 / Math.PI, seite = i % 2 ? 1 : -1, gr = g * 0.0105 * (1 - i / blatt * 0.45)
        o.push(gruppe(kranzblatt(i % 3 === 2 ? GOLD : farbe), `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)}) rotate(${(w0 + 90 + seite * 58).toFixed(0)}) scale(${gr.toFixed(2)})`))
    }
    const u = Math.max(1, w * 0.34)
    o.push(feder(pts, w + u * 2, { an: 0.9, ab: 0.35, mitte: 0.2 }), feder(pts, w, { an: 0.9, ab: 0.2, mitte: 0.2, farbe }))
    const z = pts[n]
    o.push(kreis(z[0], z[1], g * 0.058 + u, TINTE), kreis(z[0], z[1], g * 0.058, frucht), kreis(z[0] - g * 0.018, z[1] - g * 0.02, g * 0.018, "#fff3d8", 0.85))
    return o
}

function trenner() {
    const halb = [ring("M34 0L250 0", TINTE, 3), ring("M60 7L200 7", TINTE, 1.4), kreis(262, 0, 5, TINTE), kreis(262, 0, 2.8, GOLD)]
    for (const [x, s] of [[70, 1], [104, 1.15], [142, 0.95]]) halb.push(gruppe(kranzblatt(GRUEN), `translate(${x} -1) rotate(62) scale(${s})`), gruppe(kranzblatt(GOLD), `translate(${x} 1) rotate(118) scale(${s})`))
    const mitte = [vieleck([[0, -19], [25, 0], [0, 19], [-25, 0]], TINTE), vieleck([[0, -14.5], [19, 0], [0, 14.5], [-19, 0]], GOLD), vieleck([[0, -9], [11.5, 0], [0, 9], [-11.5, 0]], TINTE), vieleck([[0, -6.4], [8.4, 0], [0, 6.4], [-8.4, 0]], ROT)]
    return svg(600, 48, [gruppe(halb.flat(9), "translate(300 24)"), gruppe(halb.flat(9), "translate(300 24) scale(-1 1)"), gruppe(mitte, "translate(300 24)")])
}

// ---- Cartouche: banner with rolled ends, 1000 x 260

function kartusche(text) {
    const o = [], halb = []
    // Folded ends at the back
    halb.push(umriss(e([[352, 92], [470, 74], [444, 128], [474, 184], [352, 206]]), "#c9ab70", 5), schraffur([[352, 96], [420, 84], [404, 196], [352, 202]], { winkel: 84, abstand: 8, w: 2.4, o: 0.8 }))
    halb.push(vieleck([[352, 206], [396, 198], [396, 176], [352, 178]], "#5d4320"), ring(eckig([[352, 206], [396, 198], [396, 178]]), TINTE, 3.6))
    halb.push(gruppe(ranke(0, 0, -22, 84, false, { blatt: 6, w: 5.5 }).flat(9), "translate(330 54)"), gruppe(ranke(0, 0, 22, 74, true, { blatt: 6, w: 5.5 }).flat(9), "translate(330 200)"))
    o.push(gruppe(halb.flat(9), "translate(500 0)"), gruppe(halb.flat(9), "translate(500 0) scale(-1 1)"))
    const band = [[96, 62, 1], [300, 42], [500, 36], [700, 42], [904, 62, 1], [904, 194, 1], [700, 174], [500, 168], [300, 174], [96, 194, 1]]
    o.push(umriss(band, "#f7edcf", 5.5), ring(kurve([[110, 74, 1], [300, 54], [500, 48], [700, 54], [890, 74, 1], [890, 180, 1], [700, 161], [500, 155], [300, 161], [110, 180, 1]], true), "#a5813c", 2.4))
    o.push(schraffur([[840, 74], [888, 78], [888, 178], [840, 172]], { winkel: 82, abstand: 9, w: 1.8, farbe: "#b39458" }), schraffur([[112, 78], [150, 74], [150, 170], [112, 178]], { winkel: 98, abstand: 9, w: 1.8, farbe: "#c9ae78" }))
    if (text) {
        const h = 91, probe = setze(text, 0, 0, h, 9), x0 = 500 - probe.x / 2
        // Letters follow the slight curve
        let x = x0
        for (let i = 0; i < text.length; i++) {
            const b = setze(text[i], 0, 0, i ? h : h * 1.22, 0), mitteX = x + b.x / 2, t = (mitteX - 500) / 404, y = 135 + 24 * t * t * 1.05
            const lage = `translate(${x.toFixed(1)} ${(y + (i ? 0 : 6)).toFixed(1)}) rotate(${(t * 6.4).toFixed(2)})`
            o.push(gruppe([`<path d="${b.d}" fill="${i ? TINTE : ROT}" stroke="${i ? TINTE : ROT}" stroke-width="3.2" stroke-linejoin="round"/>`], lage))
            x += b.x + 9 - (i ? 0 : 6)
        }
    }
    const siegel = [kreis(0, 0, 24, TINTE), kreis(0, 0, 20, GOLD), kreis(0, 0, 14, TINTE), kreis(0, 0, 11.5, ROT), vieleck([[0, -8], [6, 0], [0, 8], [-6, 0]], "#f6e3a8")]
    o.push(gruppe(siegel, "translate(500 40)"))
    return svg(1000, 260, o)
}

// ---- Victory image: crown on a cushion, laurel, flags and rays, 640 x 440

function sieg() {
    const o = [], M = [320, 196], strahl = []
    for (let i = 0; i < 28; i++) { const g = i / 28 * Math.PI * 2, b = i % 2 ? 0.045 : 0.075, r = i % 2 ? 190 : 214; strahl.push(eckig([[M[0] + Math.cos(g - b) * 96, M[1] + Math.sin(g - b) * 96], [M[0] + Math.cos(g) * r * 1.12, M[1] + Math.sin(g) * r * 0.9], [M[0] + Math.cos(g + b) * 96, M[1] + Math.sin(g + b) * 96]])) }
    o.push(form(strahl.join(""), "#e9c65f", 0.8), ring(strahl.join(""), "#b98a2c", 1.6))
    // Flags
    const fahne = (f, z) => [ring("M0 400L-34 34", TINTE, 9), ring("M0 398L-34 36", "#a5703f", 4.6), kreis(-35, 26, 11, TINTE), kreis(-35, 26, 7.6, GOLD),
        umriss([[-32, 46, 1], [-80, 34], [-130, 54], [-176, 44, 1], [-160, 80, 1], [-178, 112, 1], [-168, 132, 1], [-130, 152], [-82, 132], [-24, 142, 1]], f, 4.6),
        schraffur([[-60, 40], [-34, 48], [-26, 138], [-58, 132], [-50, 90]], { winkel: 84, abstand: 7, w: 2.4, o: 0.7 }), federn([[[-84, 42], [-92, 84], [-84, 128]], [[-128, 58], [-136, 100], [-128, 146]]], 3.4), z]
    const lilie = [umriss([[0, -34, 1], [9, -16], [5, 4], [5, 24, 1], [-5, 24, 1], [-5, 4], [-9, -16]], "#f3dc97", 3), umriss([[5, 2, 1], [12, -16], [26, -16], [26, 0], [19, 4], [18, -5], [11, 8, 1]], "#f3dc97", 2.8), umriss([[-5, 2, 1], [-12, -16], [-26, -16], [-26, 0], [-19, 4], [-18, -5], [-11, 8, 1]], "#f3dc97", 2.8)]
    const stern = eckig(Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 11 : 30, a = i * Math.PI / 8; return [Math.cos(a) * r, Math.sin(a) * r] }))
    o.push(gruppe(fahne(ROT, gruppe(lilie, "translate(-106 92)")).flat(9), "translate(196 24)"), gruppe(fahne(BLAU, gruppe([form(stern, TINTE), gruppe(form(stern, "#f3dc97"), "scale(0.86)")], "translate(-106 92)")).flat(9), "translate(444 24) scale(-1 1)"))
    // Laurel
    const halb = []
    for (let i = 0; i < 9; i++) { const g = (96 + i * 17.5) * Math.PI / 180, r = 138, x = Math.cos(g) * r, y = Math.sin(g) * r; for (const q of [-1, 1]) halb.push(gruppe(kranzblatt(q > 0 ? "#6f9a4c" : "#4f7a3e"), `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(g * 180 / Math.PI + 90 + q * 36).toFixed(0)}) scale(2.05)`)); if (i % 2) halb.push(kreis(x * 0.93, y * 0.93, 7.5, TINTE), kreis(x * 0.93, y * 0.93, 5, ROT)) }
    o.push(gruppe(halb.flat(9), "translate(320 206)"), gruppe(halb.flat(9), "translate(320 206) scale(-1 1)"))
    o.push(umriss([[320, 344, 1], [280, 320], [262, 340], [276, 362], [320, 352, 1]], ROT, 4), umriss([[320, 344, 1], [360, 320], [378, 340], [364, 362], [320, 352, 1]], ROT, 4), umriss([[312, 354, 1], [280, 384], [250, 410, 1], [274, 412, 1], [284, 428, 1], [308, 396], [322, 360, 1]], ROT, 4), umriss([[328, 354, 1], [360, 384], [390, 410, 1], [366, 412, 1], [356, 428, 1], [332, 396], [318, 360, 1]], ROT, 4), kreis(320, 348, 14, TINTE), kreis(320, 348, 10, "#c8503f"))
    // Cushion
    o.push(umriss([[224, 250, 1], [250, 238], [320, 232], [390, 238], [416, 250, 1], [406, 274], [418, 298, 1], [380, 304], [320, 308], [260, 304], [222, 298, 1], [234, 274]], "#7a2f4f", 5), schraffur([[360, 240], [410, 252], [402, 274], [412, 296], [350, 304], [372, 272]], { winkel: 70, abstand: 7, w: 2.4, o: 0.7 }), feder([[226, 252], [320, 262], [414, 252]], 4), federn([[[250, 246], [262, 268], [256, 294]], [[300, 240], [306, 262], [302, 296]]], 3, { farbe: "#c27a94" }))
    for (const [x, y, s] of [[222, 250, -1], [418, 250, 1], [220, 298, -1], [420, 298, 1]]) o.push(kreis(x + s * 4, y, 8.5, TINTE), kreis(x + s * 4, y, 5.4, GOLD))
    // Crown
    const zacken = e([[250, 236], [236, 142], [276, 186], [288, 122], [320, 176], [352, 122], [364, 186], [404, 142], [390, 236]])
    o.push(umriss([[256, 158], [286, 136], [320, 130], [354, 136], [384, 158], [380, 230], [260, 230]], "#8c2c33", 3))
    o.push(umriss(zacken, "#eebf46", 5.5), vieleck([[340, 236], [338, 150], [351, 128], [363, 190], [401, 149], [388, 236]], "#a26d14", 0.5), vieleck([[256, 226], [243, 156], [262, 178], [268, 226]], "#fff0be", 0.8))
    for (const [x, y, f] of [[236, 138, ROT], [288, 118, BLAU], [352, 118, BLAU], [404, 138, ROT]]) o.push(kreis(x, y, 11, TINTE), kreis(x, y, 7.8, f), kreis(x - 2.4, y - 2.6, 2.6, "#fff6e0", 0.9))
    o.push(umriss([[244, 214, 1], [320, 224], [396, 214, 1], [392, 246, 1], [320, 256], [248, 246, 1]], "#f2ca5a", 5), schraffur([[350, 222], [394, 216], [390, 244], [350, 252]], { winkel: 76, abstand: 6.5, w: 2.2, farbe: "#7c5210" }))
    for (const [x, y, f] of [[268, 233, "#5f8748"], [294, 237, ROT], [320, 239, BLAU], [346, 237, ROT], [372, 233, "#5f8748"]]) o.push(vieleck([[x, y - 10], [x + 9, y], [x, y + 10], [x - 9, y]], TINTE), vieleck([[x, y - 6.6], [x + 6, y], [x, y + 6.6], [x - 6, y]], f))
    // Fleur-de-lis in the middle
    o.push(gruppe(lilie, "translate(320 160) scale(1.05)"))
    return svg(640, 440, o)
}

// ---- Map border as a nine-part image: 384 x 384, border 64. The sides can be repeated (BorderImage, Round).

function kartenrand() {
    const o = [], N = 384, R = 64, t = 32, band = (a, b, f) => `<path d="M${a} ${a}L${N - a} ${a}L${N - a} ${N - a}L${a} ${N - a}ZM${b} ${b}L${b} ${N - b}L${N - b} ${N - b}L${N - b} ${b}Z" fill="${f}"/>`
    o.push(band(0, 60, "#ecdcb4"), band(0, 3, TINTE), band(7, 9, TINTE), band(26, 28.5, TINTE), band(44, 46.5, TINTE), band(56, 60, TINTE))
    let schwarz = ""
    const kasten = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`
    for (let i = R; i < N - R; i += t * 2) { schwarz += kasten(i, 28, t, 17) + kasten(i + t, N - 45, t, 17) + kasten(28, i + t, 17, t) + kasten(N - 45, i, 17, t) }
    o.push(form(schwarz, "#3a3f44"))
    // Wavy band outside
    const z = []
    for (let i = R; i < N - R; i += 16) for (const m of [q => q, ([x, y]) => [x, N - y], ([x, y]) => [y, x], ([x, y]) => [N - y, x]]) z.push([[i + 1, 21], [i + 5, 14], [i + 10, 14], [i + 15, 21]].map(m))
    o.push(federn(z, 3, { farbe: "#7a5a2a", an: 0.5, ab: 0.3 }))
    for (const [x, y] of [[32, 32], [N - 32, 32], [32, N - 32], [N - 32, N - 32]]) {
        o.push(form(kasten(x - 32, y - 32, 64, 64), TINTE), form(kasten(x - 28, y - 28, 56, 56), GOLD), form(kasten(x - 23, y - 23, 46, 46), TINTE), form(kasten(x - 20, y - 20, 40, 40), BLAU))
        o.push(...[0, 90, 180, 270].map(g => gruppe(umriss([[0, 0, 1], [7, -8], [0, -19, 1], [-7, -8]], "#f3dc97", 2.2), `translate(${x} ${y}) rotate(${g})`)), ...[45, 135, 225, 315].map(g => gruppe(umriss([[0, 0, 1], [4, -8], [0, -17, 1], [-4, -8]], "#cf6a55", 1.8), `translate(${x} ${y}) rotate(${g})`)), kreis(x, y, 6, TINTE), kreis(x, y, 3.8, GOLD))
    }
    return svg(N, N, o)
}

// ---- Parchment, 512 x 512, seamless

function pergament() {
    const N = 512, px = new Uint8Array(N * N * 4), lagen = [[4, 5, 0.5], [8, 6, 0.3], [32, 7, 0.16], [128, 8, 0.12]].map(([p, s, a]) => [rauschen(s, p), p / N, a]), faser = rauschen(31, 16), faserFein = rauschen(32, 128), korn = rauschen(33, 512)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        let v = 0
        for (const [r, k, a] of lagen) v += r(x * k, y * k) * a
        const f = faser(x / 32 , y / 32) * 0.5 + faserFein(x / 4, y / 4) * 0.25, g = korn(x, y), h = v * 7 + f * 2.4 + g * 1.7, t = (y * N + x) * 4
        px[t] = 246 + h * 0.8; px[t + 1] = 237 + h; px[t + 2] = 214 + h * 1.45; px[t + 3] = 255
    }
    // Scattered fibres and pores
    const z = zufall(77), tupf = (x, y, d) => { const t = (((y + N) % N) * N + (x + N) % N) * 4; px[t] -= d; px[t + 1] -= d * 1.1; px[t + 2] -= d * 1.3 }
    for (let i = 0; i < 150; i++) { let x = z() * N, y = z() * N, a = z() * 6.3; const l = z.von(6, 26), d = z.von(5, 13); for (let k = 0; k < l; k++) { tupf(Math.floor(x), Math.floor(y), d * Math.sin(k / l * Math.PI)); x += Math.cos(a); y += Math.sin(a); a += z.um(0.22) } }
    for (let i = 0; i < 220; i++) tupf(Math.floor(z() * N), Math.floor(z() * N), z.von(8, 20))
    writeFileSync(ziel("pergament.png"), feinesPng({ w: N, h: N, px }, 1))
}

sichern(ziel("windrose.svg"), windrose())
sichern(ziel("trenner.svg"), trenner())
sichern(ziel("kartusche.svg"), kartusche(""))
sichern(ziel("titel.svg"), kartusche("LANDMARKEN"))
sichern(ziel("sieg.svg"), sieg())
sichern(join(TMP, "kartenrand.svg"), kartenrand())
rastern([{ svg: join(TMP, "kartenrand.svg"), png: join(TMP, "kartenrand.png"), w: 384, h: 384 }])
pngSchreiben(ziel("kartenrand.png"), pngLesen(join(TMP, "kartenrand.png")))
pergament()
