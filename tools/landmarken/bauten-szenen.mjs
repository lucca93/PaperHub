// Landscape images from the same building blocks: five scenarios (480 x 300) and the title image (1500 x 900). All as palette PNG.
// Usage: node bauten-szenen.mjs [names]
import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { ART, TINTE, TMP, abtasten, aquarell, dunkler, eckig, feder, federn, fleck, form, gruppe, heller, innen, kreis, kurve, pngLesen, rastern, rauschen, ring, schraffur, sichern, svg, umriss, verlauf, vieleck, zufall } from "./figuren-stift.mjs"
import { FARBE, auf, berg, busch, haus, kogge, laubbaum, tanne, turm, wellen } from "./bauten-bausteine.mjs"
import { BAUTEN } from "./bauten.mjs"
import { feinesPng } from "./plaettchen/png.mjs"

const bau = (name, x, y, k, ohne = 1) => gruppe(BAUTEN[name]().slice(ohne).flat(9), `translate(${x} ${y}) scale(${k})`)

// Hills: crest line as points, filled down to the bottom
function huegel(kamm, unten, farbe, { w = 2.6, schraff = true, zz = zufall(kamm[0][1]) } = {}) {
    const linie = abtasten(kamm, false, 8), s = []
    const o = [form(kurve(kamm) + `L${kamm[kamm.length - 1][0]} ${unten}L${kamm[0][0]} ${unten}Z`, farbe), form(kurve(kamm.map(p => [p[0], p[1] + 2])) + `L${kamm[kamm.length - 1][0]} ${kamm[kamm.length - 1][1] + 22}` + kurve(kamm.map(p => [p[0], p[1] + 16]).reverse()).replace("M", "L") + "Z", heller(farbe, 0.4), 0.5)]
    if (schraff) for (let i = 2; i < linie.length - 2; i++) { const [a, b] = [linie[i - 1], linie[i + 1]]; if (b[1] - a[1] > 0.5 && zz() < 0.75) { const l = zz.von(12, 26), x = linie[i][0] + zz.um(3); s.push([[x, linie[i][1] + 3], [x + l * 0.16, linie[i][1] + l * 0.5], [x + l * 0.42, linie[i][1] + l]]) } }
    o.push(federn(s, 1.5, { an: 0.8, o: 0.7 }), feder(linie.filter((_, i) => i % 3 === 0 || i === linie.length - 1), w * 1.25, { an: 0.55, ab: 0.45 }))
    return o
}
const wiese = (poly, n, zz, farbe = "#66702f") => { const o = [], p = abtasten(poly), xs = p.map(q => q[0]), ys = p.map(q => q[1]); for (let i = 0; i < n; i++) { const x = zz.von(Math.min(...xs), Math.max(...xs)), y = zz.von(Math.min(...ys), Math.max(...ys)); if (innen(p, x, y)) o.push([[x, y], [x - 2, y - 6]], [[x + 2, y], [x + 3, y - 7]], [[x + 4, y], [x + 7, y - 5]]) } return federn(o, 1.5, { farbe, an: 0.8 }) }
function acker(a, b, c, d, farbe, n, art) {
    const q = auf(a, b, c, d), t = dunkler(farbe, 0.45), l = Array.from({ length: n }, (_, i) => [q((i + 0.5) / n, 0.03), q((i + 0.5) / n, 0.97)])
    const o = [vieleck([a, b, c, d], farbe), federn(l, art === "korn" ? 3 : 2.2, { farbe: t, an: 0.6, ab: 0.6, o: 0.85 })]
    return [...o, ring(eckig([a, b, c, d]), TINTE, 1.8)]
}
function wald(poly, n, von, bis, zz, nadel = 0.6) {
    const p = abtasten(poly), xs = p.map(q => q[0]), ys = p.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), b = []
    for (let v = 0; b.length < n && v < n * 40; v++) { const x = zz.von(Math.min(...xs), Math.max(...xs)), y = zz.von(y0, y1), h = von + (bis - von) * (y - y0) / (y1 - y0 || 1); if (innen(p, x, y) && b.every(t => Math.hypot(t[0] - x, (t[1] - y) * 2) > h * 0.3)) b.push([x, y, h * zz.von(0.85, 1.12), zz() < nadel]) }
    return b.sort((a, c) => a[1] - c[1]).map(([x, y, h, t]) => (t ? tanne : laubbaum)(x, y, h, { zz }))
}
// River or path: centre line [x, y, width]
function band(linie, farbe, rand = TINTE, w = 2.2) {
    const voll = [abtasten(linie.map(p => [p[0], p[1]]), false, 8), abtasten(linie.map(p => [p[2], 0]), false, 8)], li = [], re = []
    voll[0].forEach((p, i) => { const a = voll[0][Math.max(0, i - 1)], b = voll[0][Math.min(voll[0].length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = voll[1][i][0] / 2; li.push([p[0] - (b[1] - a[1]) / l * h, p[1] + (b[0] - a[0]) / l * h * 0.72]); re.push([p[0] + (b[1] - a[1]) / l * h, p[1] - (b[0] - a[0]) / l * h * 0.72]) })
    return [vieleck([...li, ...re.slice().reverse()], farbe), ring(eckig(li, false), rand, w), ring(eckig(re, false), rand, w)]
}
const fluss = linie => { const o = band(linie, "#86aebb"), p = abtasten(linie.map(q => [q[0], q[1]]), false, 3), z = zufall(4), s = []; p.forEach((q, i) => { if (i % 2) return; const b = linie[Math.min(linie.length - 1, Math.floor(i / 3))][2], x = q[0] + z.um(b * 0.22), l = Math.min(16, b * 0.3); s.push([[x - l, q[1]], [x - l * 0.4, q[1] - l * 0.2], [x + l * 0.2, q[1]], [x + l, q[1] - l * 0.12]]) }); return [...o, federn(s, 1.8, { farbe: "#2f6474", an: 0.3 }), federn(s.map(k => k.map(([x, y]) => [x + 5, y + 5])), 1.8, { farbe: "#e2eeea", an: 0.3 })] }
const weg = linie => band(linie, "#e6d3a6", "#6b5334", 1.8)
const wolke = (x, y, k) => gruppe([umriss([[0, 0, 1], [6, -14], [22, -14], [30, -28], [54, -28], [62, -14], [82, -14], [92, 0, 1]], "#fbf6e6", 2.6), federn([[[30, -6], [46, -10], [58, -5]], [[14, -5], [22, -9], [30, -6]]], 2, { an: 0.4, ab: 0.4, o: 0.7 })], `translate(${x} ${y}) scale(${k})`)
const vogel = (x, y, g) => federn([[[x - g, y - g * 0.3], [x - g * 0.45, y - g * 0.55], [x, y]], [[x, y], [x + g * 0.45, y - g * 0.55], [x + g, y - g * 0.35]]], g * 0.26, { an: 0.3, ab: 0.5 })
const sonne = (x, y, r) => { const s = []; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; s.push([[x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * (i % 2 ? 1.7 : 2.1), y + Math.sin(a) * r * (i % 2 ? 1.7 : 2.1)]]) } return [federn(s, r * 0.16, { farbe: "#b98222", an: 0.8 }), kreis(x, y, r + 1.4, TINTE), kreis(x, y, r - 0.8, "#efbe55"), fleck([[x + r * 0.2, y - r * 0.8], [x + r * 0.85, y - r * 0.2], [x + r * 0.7, y + r * 0.6], [x, y + r * 0.9], [x + r * 0.45, y]], "#c98a2a", 0.6)] }
const himmel = (w, h, unten) => [`<path d="M0 0L${w} 0L${w} ${h}L0 ${h}Z" fill="url(#h)"/>`, verlauf("h", [[0, "#cfdcd6"], [0.55, "#ece6cc"], [1, "#f3e6c2"]], [0, 0, 0, unten])]

// Arched bridge between two points
function bruecke(x, y, l, h, bogen = 3) {
    const o = [], st = "#dccfb2", r = l / bogen * 0.34
    let d = `M${x} ${y - h * 0.55}Q${x + l / 2} ${y - h * 1.35} ${x + l} ${y - h * 0.55}L${x + l} ${y}L${x} ${y}Z`, loch = ""
    for (let i = 0; i < bogen; i++) { const m = x + l * (i + 0.5) / bogen, rr = i === (bogen - 1) / 2 ? r * 1.12 : r; loch += `M${m - rr} ${y}A${rr} ${rr} 0 0 1 ${m + rr} ${y}Z` }
    o.push(`<path d="${d}${loch}" fill="${st}" fill-rule="evenodd"/>`, ring(d, TINTE, 2.6), ring(loch, TINTE, 2.2))
    o.push(ring(`M${x} ${y - h * 0.4}Q${x + l / 2} ${y - h * 1.18} ${x + l} ${y - h * 0.4}`, TINTE, 1.6))
    for (let i = 1; i < bogen; i++) o.push(vieleck([[x + l * i / bogen - 4, y + 3], [x + l * i / bogen - 4, y - h * 0.45], [x + l * i / bogen + 4, y - h * 0.45], [x + l * i / bogen + 4, y + 3]], "#b9a684"), ring(eckig([[x + l * i / bogen - 4, y + 3], [x + l * i / bogen - 4, y - h * 0.45], [x + l * i / bogen + 4, y - h * 0.45], [x + l * i / bogen + 4, y + 3]]), TINTE, 1.8))
    return o
}
const meer = (kamm, unten, w, zz, n = 40, farbe = "#7fabb9") => { const s = [], y0 = kamm[0][1]; for (let i = 0; i < n; i++) { const y = zz.von(y0 + 8, unten), x = zz.von(0, w), l = 6 + (y - y0) / (unten - y0) * 16; s.push([[x, y], [x + l * 0.3, y - l * 0.2], [x + l * 0.6, y], [x + l, y - l * 0.1]]) } return [form(kurve(kamm) + `L${w} ${unten}L0 ${unten}Z`, farbe), ring(kurve(kamm), TINTE, 2), federn(s, 2, { farbe: "#2f6474", an: 0.3 }), federn(s.filter((_, i) => i % 2).map(k => k.map(([x, y]) => [x + 3, y + 5])), 2, { farbe: "#e4efec", an: 0.3 })] }
function insel(x, y, b, h, farbe = "#b6c07c") { return [umriss([[x - b / 2, y, 1], [x - b * 0.42, y - h * 0.6], [x - b * 0.15, y - h], [x + b * 0.2, y - h * 0.9], [x + b * 0.44, y - h * 0.5], [x + b / 2, y + 2, 1], [x + b * 0.2, y + h * 0.35], [x - b * 0.25, y + h * 0.3]], "#dcc595", 2.6), fleck([[x - b * 0.42, y - h * 0.18], [x - b * 0.36, y - h * 0.62], [x - b * 0.13, y - h * 0.94], [x + b * 0.2, y - h * 0.84], [x + b * 0.4, y - h * 0.46], [x + b * 0.42, y - h * 0.1], [x, y + h * 0.06]], farbe)] }
const gruesse = (teile, w, h, extra) => { const [flaeche, defs] = himmel(w, h, h * 0.62); return svg(w, h, [flaeche, teile, extra || ""], defs) }

// ---- Scenarios

function koenigreich() {
    const zz = zufall(41)
    return [sonne(66, 48, 17), wolke(330, 56, 0.8), vogel(292, 40, 9), vogel(314, 52, 7),
        berg(360, 150, 150, 84), berg(446, 156, 130, 100), berg(28, 156, 120, 70), berg(110, 156, 110, 56),
        huegel([[-10, 150], [80, 132], [180, 146], [300, 128], [400, 142], [490, 130]], 300, "#aebf8a"), wald([[20, 146], [120, 138], [160, 150], [150, 172], [20, 172]], 22, 20, 30, zz),
        wald([[372, 142], [480, 136], [480, 178], [390, 180]], 24, 22, 34, zz),
        huegel([[-10, 196], [90, 176], [230, 168], [330, 176], [490, 200]], 300, "#c0c680"),
        bau("burg", 150, 14, 0.66, 0),
        acker([366, 196], [430, 190], [476, 222], [398, 232], "#dfba58", 9, "korn"), acker([10, 210], [70, 196], [104, 218], [34, 238], "#a9bd6b", 7),
        huegel([[-10, 262], [100, 236], [240, 234], [360, 244], [490, 240]], 300, "#b3bd74"), weg([[236, 188, 10], [226, 206, 13], [262, 232, 18], [240, 258, 24], [300, 304, 34]]),
        bau("dorf", 316, 168, 0.46), bau("hof", 24, 172, 0.44), laubbaum(196, 262, 40), laubbaum(168, 274, 46), busch(330, 292, 12), wiese([[0, 270], [480, 270], [480, 298], [0, 298]], 26, zz)]
}

function flussland() {
    const zz = zufall(42)
    return [sonne(398, 44, 16), wolke(90, 56, 0.85), vogel(190, 44, 9), vogel(212, 54, 7),
        huegel([[-10, 120], [90, 96], [200, 118], [310, 94], [420, 112], [490, 98]], 300, "#a9bd96"), huegel([[-10, 136], [120, 124], [260, 132], [380, 120], [490, 134]], 300, "#bcc787"),
        wald([[300, 122], [470, 124], [470, 146], [330, 146]], 26, 18, 26, zz, 0.3), wald([[4, 134], [120, 126], [140, 146], [4, 154]], 20, 18, 26, zz, 0.3),
        acker([150, 140], [214, 134], [236, 154], [160, 162], "#dfba58", 9, "korn"), acker([76, 156], [140, 148], [150, 172], [70, 184], "#a9bd6b", 8),
        fluss([[270, 124, 5], [280, 138, 9], [262, 154, 17], [284, 174, 30], [286, 200, 48], [244, 236, 70], [204, 274, 92], [196, 330, 110]]),
        bruecke(234, 208, 112, 30), weg([[356, 190, 14], [400, 190, 16], [440, 204, 18], [490, 206, 20]]), weg([[238, 190, 14], [190, 192, 15], [120, 206, 17], [-8, 214, 20]]),
        bau("muehle", 330, 92, 0.6), bau("hof", 6, 150, 0.4), laubbaum(26, 268, 62, { zz }), laubbaum(66, 282, 50, { zz }), laubbaum(316, 262, 40, { zz }), busch(104, 290, 13), busch(300, 292, 14),
        kogge(210, 270, 0.52, "#f3e7cb", FARBE.rot), wiese([[290, 262], [480, 246], [480, 298], [290, 298]], 22, zz)]
}

function alpen() {
    const zz = zufall(43)
    return [wolke(16, 52, 0.7), wolke(392, 44, 0.7), vogel(150, 40, 9), vogel(172, 50, 7),
        berg(60, 176, 190, 116, { schnee: 0.42 }), berg(420, 176, 200, 126, { schnee: 0.42 }), berg(150, 186, 180, 142, { schnee: 0.42 }), berg(330, 188, 190, 150, { schnee: 0.42 }), berg(240, 196, 210, 180, { schnee: 0.44, w: 3.4, neigung: -0.04 }),
        huegel([[-10, 190], [70, 172], [170, 188], [280, 176], [390, 184], [490, 168]], 300, "#a9ba84"), wald([[0, 186], [120, 180], [150, 204], [0, 214]], 26, 24, 36, zz, 1), wald([[330, 184], [480, 176], [480, 212], [350, 210]], 28, 24, 36, zz, 1),
        huegel([[-10, 236], [110, 214], [240, 222], [360, 206], [490, 226]], 300, "#bcc67f"), weg([[252, 184, 6], [282, 196, 8], [218, 212, 11], [270, 232, 15], [200, 256, 20], [236, 306, 30]]),
        haus(300, 228, 40, 48, 20, 22, { dach: FARBE.schindel, dachart: "bretter", wand: "#c79b62", bretter: true, traufe: 7, kamin: 0.6, rauch: 0.8, seitenfenster: [0.3, 0.7], giebelfenster: 0 }), haus(92, 240, 34, 40, 17, 18, { dach: FARBE.schindel, dachart: "bretter", wand: "#c79b62", bretter: true, traufe: 6, seitenfenster: [0.5], giebelfenster: 0 }),
        tanne(30, 284, 84, { zz }), tanne(66, 292, 66, { zz }), tanne(448, 290, 92, { zz }), tanne(412, 296, 68, { zz }), tanne(376, 262, 44, { zz }), wiese([[80, 250], [400, 250], [400, 298], [80, 298]], 26, zz)]
}

function kueste() {
    const zz = zufall(44)
    return [wolke(60, 50, 0.9), wolke(250, 40, 0.75), vogel(210, 74, 11), vogel(236, 88, 8), vogel(180, 92, 8),
        berg(40, 138, 130, 60, { schnee: 0.5 }), berg(120, 138, 120, 46, { schnee: 0.5 }), meer([[-4, 136], [160, 137], [320, 136], [484, 136]], 300, 480, zz, 70, "#6f9fae"),
        // Cliff
        umriss([[272, 304, 1], [284, 236, 1], [276, 206, 1], [300, 160, 1], [330, 134, 1], [394, 118, 1], [484, 112, 1], [484, 304, 1]], "#cfc3aa", 3.2), schraffur([[272, 300], [284, 236], [276, 206], [300, 160], [328, 150], [340, 300]], { winkel: 84, abstand: 11, w: 2.6, o: 0.85 }),
        federn([[[348, 160], [344, 210], [352, 250]], [[384, 150], [380, 190], [388, 230]], [[424, 170], [420, 214], [428, 260]], [[460, 160], [458, 210], [464, 250]]], 3), umriss([[298, 164, 1], [328, 134], [394, 118], [484, 110, 1], [484, 158, 1], [440, 152], [400, 166], [352, 158], [320, 172]], "#a9b87e", 2.8),
        turm(368, 140, 17, 74, { zinnen: 5, fahne: FARBE.rot, scharten: [[-0.2, 0.3], [0, 0.62]] }), haus(396, 142, 34, 44, 22, 26, { dach: FARBE.schiefer, stein: true, wand: "#e4d9bf", seitenfenster: [0.5], giebelfenster: 0, kamin: 0.6 }), tanne(456, 146, 42, { zz }), tanne(474, 154, 48, { zz }), tanne(326, 156, 30, { zz }),
        umriss([[250, 290, 1], [262, 270], [284, 262, 1], [306, 274], [316, 292, 1]], "#a99a80", 2.6), umriss([[330, 296, 1], [340, 276], [360, 272, 1], [380, 296, 1]], "#b9ab8c", 2.6), federn([[[232, 282], [258, 275], [286, 283], [318, 276]], [[306, 288], [338, 280], [380, 287]]], 5, { farbe: "#f2f6f2", an: 0.4 }),
        kogge(126, 232, 1.18, "#f3e7cb", FARBE.rot), wellen(60, 246, 6, 24, "#2f6474"), federn([[[54, 240], [80, 232], [110, 240], [140, 234], [176, 242], [204, 236]]], 5, { farbe: "#f2f6f2", an: 0.3 })]
}

function inselwelt() {
    const zz = zufall(45)
    const schlange = [[348, 268], [352, 244], [366, 232], [380, 240], [382, 264]]
    return [sonne(74, 42, 16), wolke(330, 48, 0.8), vogel(238, 44, 9), vogel(258, 54, 7),
        meer([[-4, 104], [160, 105], [320, 104], [484, 104]], 300, 480, zz, 90, "#7db0bb"),
        insel(410, 128, 110, 26), berg(420, 116, 60, 48, { schnee: 0.3 }), tanne(384, 118, 22, { zz }), tanne(450, 118, 24, { zz }),
        insel(200, 124, 74, 16), tanne(188, 118, 24, { zz }), tanne(204, 116, 28, { zz }), tanne(216, 120, 22, { zz }),
        insel(96, 182, 168, 46), wald([[34, 160], [78, 146], [90, 160], [40, 176]], 9, 30, 38, zz, 0.4), haus(84, 172, 34, 40, 20, 26, { dach: FARBE.ziegel, fach: 1, seitenfenster: [0.5], giebelfenster: 0, kamin: 0.6, rauch: 0.7 }), laubbaum(160, 176, 32, { zz }),
        insel(330, 214, 216, 56), turm(292, 190, 15, 58, { dach: FARBE.schiefer, spitz: 32, fahne: FARBE.rot }), haus(318, 198, 36, 46, 22, 28, { dach: FARBE.ziegel, fach: 1, seitenfenster: [0.5], giebelfenster: 0 }), haus(368, 202, 30, 36, 18, 24, { dach: FARBE.ziegelAlt, fach: 1, seitenfenster: [0.5], giebelfenster: 0 }), laubbaum(262, 200, 34, { zz }), laubbaum(418, 204, 34, { zz }), laubbaum(246, 208, 26, { zz }),
        kogge(206, 262, 0.86, "#f3e7cb", "#2f5d7c", FARBE.gold), wellen(150, 274, 5, 22), kogge(248, 146, 0.34, "#f3e7cb", FARBE.rot),
        // Sea serpent
        feder([[338, 288], [342, 262], [356, 256], [368, 270], [372, 288]], 17, { an: 0.9, ab: 0.9 }), feder([[338, 288], [342, 262], [356, 256], [368, 270], [372, 288]], 11, { an: 0.9, ab: 0.9, farbe: "#5f8f6a" }), feder([[392, 290], [396, 270], [408, 266], [418, 278], [420, 290]], 14, { an: 0.9, ab: 0.9 }), feder([[392, 290], [396, 270], [408, 266], [418, 278], [420, 290]], 8.6, { an: 0.9, ab: 0.9, farbe: "#5f8f6a" }),
        umriss([[318, 288, 1], [314, 262], [304, 254], [288, 258, 1], [286, 250, 1], [302, 238], [322, 242, 1], [330, 262], [332, 288, 1]], "#5f8f6a", 3), kreis(307, 247, 2.8, "#f6efd8"), kreis(306.6, 247, 1.4, TINTE), umriss([[436, 290, 1], [438, 272], [430, 260, 1], [446, 264], [456, 254, 1], [450, 276], [448, 290, 1]], "#5f8f6a", 3), federn([[[306, 292], [344, 286], [384, 292], [424, 286], [462, 292]]], 4.6, { farbe: "#eef4ee", an: 0.3 })]
}

// ---- Title image, 1500 x 900. The library shows the full height and x 107 to 1393. The drawing moves down by OBEN, y -50 to 850 is visible.

const OBEN = 50, GRUND = 870

function titelbild() {
    const zz = zufall(50), o = []
    o.push(sonne(300, 168, 40), wolke(520, 170, 1.4), wolke(60, 150, 1.5), wolke(1240, 130, 1.5), vogel(470, 236, 16), vogel(510, 254, 12), vogel(440, 262, 11), vogel(880, 150, 14))
    // mountains
    o.push(berg(90, 384, 320, 170), berg(260, 392, 280, 130), berg(1040, 388, 300, 180), berg(1420, 392, 330, 220), berg(1160, 400, 340, 256, { w: 3.6 }), berg(1310, 408, 320, 214, { w: 3.6 }))
    o.push(huegel([[-20, 372], [140, 340], [320, 366], [520, 334], [760, 356], [960, 372], [1180, 384], [1520, 372]], GRUND, "#a8ba8c"))
    o.push(wald([[0, 368], [200, 350], [330, 376], [320, 404], [0, 420]], 44, 34, 52, zz, 0.7), wald([[960, 386], [1500, 384], [1500, 446], [1010, 440]], 90, 40, 64, zz, 0.95))
    o.push(huegel([[-20, 430], [160, 400], [380, 404], [600, 372], [820, 398], [1000, 436], [1250, 440], [1520, 420]], GRUND, "#bcc682"))
    // Fields at the back
    o.push(acker([250, 420], [350, 410], [392, 446], [274, 462], "#dfba58", 12, "korn"), acker([360, 408], [446, 402], [500, 434], [404, 446], "#a9bd6b", 9), acker([140, 432], [240, 422], [262, 464], [150, 482], "#c9a674", 10))
    // River from the mountains into the foreground
    o.push(fluss([[1130, 398, 12], [1096, 424, 22], [1146, 452, 34], [1010, 484, 50], [1090, 528, 74], [930, 580, 104], [900, 660, 150], [975, 780, 206], [1030, 900, 250]]))
    o.push(huegel([[-20, 520], [150, 478], [330, 486], [470, 462], [620, 440], [760, 462], [860, 520], [838, 580], [790, 660], [820, 780], [868, 880]], GRUND, "#b4c077", { schraff: false }))
    o.push(wiese([[180, 560], [820, 540], [780, 740], [240, 700]], 70, zz), wiese([[200, 470], [520, 470], [500, 520], [220, 530]], 20, zz))
    // Castle on the hill in the middle of the picture
    o.push(wald([[470, 456], [560, 440], [580, 470], [480, 486]], 9, 44, 54, zz, 0.6), bau("burg", 531, 134, 1.265, 0))
    o.push(weg([[690, 482, 26], [676, 512, 30], [560, 540, 36], [470, 560, 40], [520, 610, 50], [640, 650, 62], [606, 770, 92], [640, 900, 130]]))
    // Village to the right of the river, mill, bridge
    o.push(wald([[1290, 470], [1500, 450], [1500, 560], [1360, 540]], 40, 58, 84, zz, 0.6))
    o.push(bruecke(952, 534, 176, 46), weg([[1112, 506, 20], [1180, 510, 24], [1260, 534, 28], [1330, 590, 34], [1520, 630, 44]]), weg([[964, 508, 20], [900, 512, 22], [820, 534, 26], [740, 580, 32], [650, 640, 40]]))
    o.push(bau("dorf", 1080, 338, 0.98), bau("muehle", 262, 300, 0.92))
    o.push(huegel([[1078, 880], [1062, 780], [1090, 690], [1180, 640], [1320, 630], [1520, 650]], GRUND, "#aebb70", { zz: zufall(780) }), acker([1190, 658], [1310, 646], [1370, 706], [1210, 726], "#dfba58", 11, "korn"))
    // Foreground
    o.push(kogge(918, 640, 1.18, "#f3e7cb", FARBE.rot), wellen(850, 658, 5, 26), bau("hof", 128, 424, 0.92))
    o.push(huegel([[-20, 700], [160, 668], [330, 690], [500, 724], [562, 774], [574, 880]], GRUND, "#a3b469"), laubbaum(54, 716, 138, { zz }), laubbaum(150, 744, 116, { zz }), tanne(-4, 748, 150, { zz }), laubbaum(418, 640, 74, { zz }), laubbaum(462, 654, 62, { zz }), tanne(780, 690, 78, { zz }), tanne(744, 712, 92, { zz }), tanne(1440, 752, 170, { zz }), tanne(1384, 764, 130, { zz }), laubbaum(1492, 760, 130, { zz }), tanne(1120, 690, 70, { zz }), tanne(1090, 706, 82, { zz }), busch(700, 726, 20), busch(520, 738, 22), busch(250, 716, 20))
    o.push(wiese([[1100, 650], [1480, 650], [1480, 750], [1120, 750]], 34, zz))
    // Bottom strip, with its own randomness: what is above stays the same
    const z2 = zufall(51)
    o.push(huegel([[1100, 880], [1190, 812], [1330, 786], [1520, 800]], GRUND, "#a3b469"), wellen(905, 796, 4, 26))
    o.push(wiese([[-10, 770], [540, 770], [540, 846], [-10, 846]], 46, z2), wiese([[690, 760], [830, 760], [850, 846], [710, 846]], 16, z2), wiese([[1200, 815], [1500, 806], [1500, 846], [1180, 846]], 18, z2))
    o.push(laubbaum(226, 842, 106, { zz: z2 }), tanne(300, 836, 84, { zz: z2 }), busch(448, 826, 24), busch(772, 806, 22), busch(1290, 836, 24))
    return gruppe(o.flat(9), `translate(0 ${OBEN})`)
}

export const SZENEN = { koenigreich, fluss: flussland, alpen, kueste, inseln: inselwelt }

// Irregular picture edge like bleeding watercolour
function randlos(bild, seed) {
    const r = rauschen(seed), { w, h, px } = bild
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = Math.min(x, y, w - 1 - x, h - 1 - y) - 9 - r(x / 24, y / 24) * 5 - r(x / 7 + 90, y / 7) * 2.4, t = (y * w + x) * 4, a = Math.max(0, Math.min(1, d / 3))
        const saum = Math.max(0, 1 - Math.max(0, d) / 7) * 0.22                  // Pigment collects at the edge
        for (let c = 0; c < 3; c++) px[t + c] *= 1 - saum
        px[t + 3] = Math.round(px[t + 3] * a)
    }
    return bild
}

const nur = process.argv.slice(2), will = n => !nur.length || nur.includes(n)
for (const [n, z] of Object.entries(SZENEN)) {
    if (!will(n)) continue
    const s = join(TMP, `szene-${n}.svg`), p = s.replace(".svg", ".png")
    sichern(s, gruesse(z(), 480, 300)); rastern([{ svg: s, png: p, w: 1440, h: 900 }])
    writeFileSync(join(ART, "schmuck", `szenario-${n}.png`), feinesPng(randlos(aquarell(pngLesen(p), 3, { seed: n.length, korn: 0.035, wolken: 0.03 }), n.length + 3)))
}
if (will("preview")) {
    const s = join(TMP, "szene-preview.svg"), p = s.replace(".svg", ".png")
    sichern(s, gruesse(titelbild(), 1500, 900)); rastern([{ svg: s, png: p, w: 3000, h: 1800 }])
    // Without grain: at 260 x 182 you cannot see it, and the file would be twice as large
    writeFileSync(join(ART, "preview.png"), feinesPng(aquarell(pngLesen(p), 2, { seed: 5, korn: 0, wolken: 0.018 }), 1))
}
