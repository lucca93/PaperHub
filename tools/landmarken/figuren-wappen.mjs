// The six crests. Each division is different, and the fine hatching follows the old rule for colours without printing ink
// (red vertical, blue horizontal, gold dotted, black crossed, purple and green diagonal).
import { join } from "node:path"
import { ART, TINTE, abtasten, dunkler, eckig, feder, federPfad, federn, fleck, form, innen, kreis, kreisPfad, kurve, ring, schraffur, sichern, svg, umriss, verlauf, vieleck } from "./figuren-stift.mjs"

const HELL = "#f6eedb", GOLD = "#e3b03c"
const KONTUR = [[22, 18, 1], [86, 25], [150, 27], [214, 25], [278, 18, 1], [280, 90], [270, 158], [244, 214], [204, 256], [150, 290, 1], [96, 256], [56, 214], [30, 158], [20, 90]]
const RAND = abtasten(KONTUR), innenRand = d => RAND.map(([x, y]) => { const l = Math.hypot(x - 150, y - 135); return [x - (x - 150) / l * d, y - (y - 135) / l * d] })
const spiegel = p => [300 - p[0], ...p.slice(1)]
const paar = pts => [...pts, ...pts.slice().reverse().filter(p => p[0] !== 150).map(spiegel)]
// Intersect a surface with the shield: points outside move to the edge
const STRICHE = {
    rot: f => schraffur(innenRand(7), { winkel: 90, abstand: 9, w: 1.5, farbe: dunkler(f, 0.4), o: 0.75 }),
    blau: f => schraffur(innenRand(7), { winkel: 0, abstand: 9, w: 1.5, farbe: dunkler(f, 0.4), o: 0.75 }),
    purpur: f => schraffur(innenRand(7), { winkel: -45, abstand: 9, w: 1.5, farbe: dunkler(f, 0.4), o: 0.8 }),
    petrol: f => schraffur(innenRand(7), { winkel: 45, abstand: 9, w: 1.5, farbe: dunkler(f, 0.4), o: 0.8 }),
    schwarz: () => schraffur(innenRand(7), { winkel: 90, abstand: 11, w: 1.3, farbe: "#565b66", o: 0.8 }) + schraffur(innenRand(7), { winkel: 0, abstand: 11, w: 1.3, farbe: "#565b66", o: 0.8 }),
    gold: f => { const p = innenRand(10), d = []; for (let y = 30; y < 290; y += 13) for (let x = 24 + (y / 13 % 2) * 6.5; x < 280; x += 13) if (innen(p, x, y)) d.push(kreisPfad(x, y, 1.5)); return form(d.join(""), dunkler(f, 0.35), 0.7) }
}

function schild(farbe, striche, teilung, bild) {
    const defs = verlauf("s", [[0, "#fff6dc", 0.34], [0.42, "#fff6dc", 0], [0.6, "#140c10", 0], [1, "#140c10", 0.36]], [30, 20, 270, 260])
    return svg(300, 300, [form(kurve(KONTUR.map(p => [150 + (p[0] - 150) * 1.05, 140 + (p[1] - 140) * 1.045, p[2]]), true), TINTE), form(kurve(KONTUR.map(p => [150 + (p[0] - 150) * 1.012, 140 + (p[1] - 140) * 1.012, p[2]]), true), GOLD), form(kurve(KONTUR.map(p => [150 + (p[0] - 150) * 0.975, 140 + (p[1] - 140) * 0.977, p[2]]), true), TINTE),
        form(eckig(innenRand(6)), farbe), STRICHE[striche](farbe), teilung, form(eckig(innenRand(6)), "url(#s)"), bild], defs)
}

// Stag's head from the front above a trimount
function hirsch() {
    const rot = "#B4231B", grund = innenRand(6), geweih = [
        [[164, 122], [178, 104], [204, 96], [226, 78], [236, 50], [230, 34]], [[176, 106], [172, 88], [176, 70]], [[204, 97], [200, 76], [206, 54]], [[222, 82], [240, 80], [254, 66]], [[236, 58], [248, 50], [252, 38]]]
    const alle = [...geweih, ...geweih.map(z => z.map(spiegel))]
    const berg = []
    for (let x = 28; x <= 272; x += 4) { const y = Math.min(...[[88, 40], [150, 48], [212, 40]].map(([m, r]) => Math.abs(x - m) < r ? 264 - Math.sqrt(r * r - (x - m) ** 2) * 0.92 : 264)); berg.push([x, y]) }
    const unten = grund.filter(p => p[1] > 232).sort((a, b) => b[0] - a[0]), g = berg.filter(p => innen(grund, p[0], p[1]))
    const o = [vieleck([...g, ...unten], HELL), ring(eckig(g, false), TINTE, 4.5), schraffur([...g, ...unten], { winkel: 65, abstand: 8, w: 2, farbe: "#8d7a5a" })]
    const b = []
    for (const [w, f] of [[19, TINTE], [12, HELL]]) b.push(form(alle.map((z, i) => federPfad(z, i % 5 ? w * 0.9 : w * 1.12, { an: 0.8, ab: f === TINTE ? 0.55 : 0.35, mitte: 0.3 })).join(""), f))
    b.push(umriss([[170, 136, 1], [190, 120], [220, 116], [240, 124, 1], [222, 142], [194, 150], [174, 150, 1]], HELL, 4.4), umriss([[130, 136, 1], [110, 120], [80, 116], [60, 124, 1], [78, 142], [106, 150], [126, 150, 1]], HELL, 4.4))
    b.push(fleck([[186, 134], [206, 124], [228, 124], [212, 137], [192, 143]], "#c98b72"), fleck([[114, 134], [94, 124], [72, 124], [88, 137], [108, 143]], "#c98b72"))
    b.push(umriss(paar([[150, 112], [170, 116], [184, 136], [184, 160], [174, 182], [170, 206], [172, 222], [164, 236], [150, 240]]), HELL, 5))
    b.push(fleck([[164, 118], [181, 138], [181, 160], [171, 182], [167, 206], [169, 222], [156, 238], [160, 200], [164, 160]], "#c4ab80", 0.75))
    b.push(fleck(paar([[150, 210], [160, 210], [165, 218], [158, 227], [150, 229]]), TINTE), federn([[[150, 228], [150, 236]], [[158, 156], [168, 150], [178, 155]], [[142, 156], [132, 150], [122, 155]], [[160, 182], [162, 194], [160, 206]], [[140, 182], [138, 194], [140, 206]], [[142, 122], [146, 138], [144, 154]], [[158, 122], [154, 138], [156, 154]]], 3))
    b.push(fleck([[160, 161, 1], [169, 154], [179, 160, 1], [170, 167]], TINTE), fleck([[140, 161, 1], [131, 154], [121, 160, 1], [130, 167]], TINTE), kreis(168, 158.5, 1.9, HELL), kreis(129, 158.5, 1.9, HELL))
    return schild(rot, "rot", o, b)
}

// Fish above waves
function fisch() {
    const blau = "#1D4F91", grund = innenRand(6), welle = (y0, a = 9) => { const w = []; for (let x = 16; x <= 284; x += 4) w.push([x, y0 + Math.sin((x - 150) / 268 * Math.PI * 6) * a]); return w.filter(p => innen(grund, p[0], p[1])) }
    const o = [], band = (a, b, f) => { const u = welle(a), l = b ? welle(b) : grund.filter(p => p[1] > a + 8).sort((p, q) => p[0] - q[0]); const pfad = [...u, ...l.reverse()]; o.push(vieleck(pfad, f), ring(eckig(u, false), TINTE, 4)) }
    band(180, 0, HELL); band(204, 228, blau); band(252, 0, blau)
    const b = []
    b.push(umriss([[200, 108], [226, 92], [256, 72, 1], [248, 104], [258, 142, 1], [226, 126], [200, 116]], HELL, 5), federn([[[214, 106], [246, 84]], [[214, 111], [246, 110]], [[214, 116], [246, 130]]], 3))
    b.push(umriss([[112, 74], [138, 52], [170, 50], [186, 58, 1], [176, 72], [168, 84]], HELL, 4.6), federn([[[128, 72], [142, 58]], [[144, 74], [158, 56]], [[158, 78], [172, 60]]], 2.8), umriss([[128, 142], [134, 164], [154, 168, 1], [156, 144]], HELL, 4.4))
    const leib = [[36, 116, 1], [56, 90], [92, 72], [136, 72], [180, 88], [212, 108], [212, 116], [180, 134], [136, 148], [92, 148], [58, 136]]
    b.push(umriss(leib, HELL, 5.4), fleck([[70, 138], [110, 134], [160, 126], [206, 114], [178, 131], [136, 145], [92, 145]], "#a9b9c0", 0.95))
    const rand = abtasten(leib); let sch = ""
    for (let i = 0; i < 9; i++) for (let j = -3; j <= 3; j++) { const x = 104 + i * 12, y = 110 + j * 11.5 + (i % 2) * 5.7; if ([[x - 8, y - 7], [x + 6, y], [x - 8, y + 7], [x + 9, y - 7], [x + 9, y + 7]].every(p => innen(rand, p[0], p[1]))) sch += `M${x - 2} ${y - 6}Q${x + 7} ${y} ${x - 2} ${y + 6}` }
    b.push(ring(sch, TINTE, 2.5), feder([[88, 76], [98, 98], [96, 122], [84, 146]], 5, { an: 0.4, ab: 0.4 }), kreis(66, 104, 9, TINTE), kreis(66, 104, 6, GOLD), kreis(65, 104, 3.2, TINTE), feder([[38, 120], [52, 124], [64, 122]], 4), umriss([[104, 116, 1], [122, 110], [134, 120, 1], [118, 128]], "#cdd8da", 3.2))
    return schild(blau, "blau", o, b)
}

// Sun with a face on gold
function sonne() {
    const gold = "#E0A100", rot = "#9b2a1a", o = [], m = [150, 134], p = (r, g) => [m[0] + r * Math.cos(g * Math.PI / 180), m[1] + r * Math.sin(g * Math.PI / 180)]
    const b = []
    for (let i = 0; i < 16; i++) {
        const g = i * 22.5 - 90
        if (i % 2) b.push(umriss([[...p(50, g - 9), 1], p(66, g - 11), p(80, g - 1), [...p(100, g + 2), 1], p(82, g + 8), p(68, g + 2), [...p(50, g + 9), 1]], "#d96b2b", 4))
    }
    for (let i = 0; i < 16; i += 2) { const g = i * 22.5 - 90, r = g === 90 ? 118 : 108; b.push(umriss([[...p(48, g - 11.5), 1], [...p(r, g), 1], [...p(48, g + 11.5), 1]], rot, 4.4), vieleck([p(52, g), p(r - 6, g), p(52, g + 9)], "#4e110c", 0.6)) }
    b.push(kreis(...m, 57, TINTE), kreis(...m, 52, "#f6cf55"), form(`M${p(52, -70).join(" ")}A52 52 0 0 1 ${p(52, 110).join(" ")}A70 70 0 0 0 ${p(52, -70).join(" ")}Z`, "#b36f12", 0.55))
    // Face
    b.push(federn([[[110, 118], [124, 108], [140, 116]], [[190, 118], [176, 108], [160, 116]]], 5.4, { an: 0.35, ab: 0.35 }), feder([[142, 114], [144, 132], [138, 145], [150, 150], [158, 146]], 4, { an: 0.3, ab: 0.3 }))
    for (const [x, s] of [[126, 1], [174, -1]]) b.push(fleck([[x - 11, 126, 1], [x, 119], [x + 11, 126, 1], [x, 131]], "#fff7e2"), kreis(x + s, 125, 5, TINTE), feder([[x - 13, 127], [x, 117.5], [x + 13, 127]], 4, { an: 0.4, ab: 0.4 }), feder([[x - 9, 130], [x, 133], [x + 9, 130]], 2.4))
    b.push(fleck([[130, 160], [142, 157], [150, 159], [158, 157], [170, 160], [150, 171]], rot), feder([[126, 159], [138, 162], [150, 162.5], [162, 162], [174, 159]], 4, { an: 0.4, ab: 0.4 }), kreis(116, 146, 8, "#d96b2b", 0.45), kreis(184, 146, 8, "#d96b2b", 0.45))
    return schild(gold, "gold", o, b)
}

// Black tower on a light pale
function turm() {
    const schwarz = "#1E1E22", grund = innenRand(6), L = 80, R = 220, pfahl = [...grund.filter(p => p[0] >= L && p[0] <= R && p[1] < 100).sort((a, b) => a[0] - b[0]), ...grund.filter(p => p[0] >= L && p[0] <= R && p[1] > 150).sort((a, b) => b[0] - a[0])]
    pfahl.unshift([L, 28]); const rechts = pfahl.findIndex(p => p[1] > 150); pfahl.splice(rechts, 0, [R, 28], [R, 232]); pfahl.push([L, 232])
    const o = [vieleck(pfahl, HELL), ring(eckig(pfahl), TINTE, 3), schraffur([[196, 32], [218, 32], [218, 232], [196, 248]], { winkel: 90, abstand: 7, w: 1.8, farbe: "#9b8b6c" })]
    const st = (x, y) => eckig(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 7 : 17, a = i * Math.PI / 5 - Math.PI / 2; return [x + r * Math.cos(a), y + r * Math.sin(a)] }))
    o.push(form(st(50, 74) + st(250, 74), GOLD), form(st(54, 146) + st(246, 146), GOLD))
    const b = [], s = "#26262c"
    b.push(umriss([[104, 236, 1], [112, 122, 1], [98, 112, 1], [98, 66, 1], [114, 66, 1], [114, 82, 1], [126, 82, 1], [126, 66, 1], [142, 66, 1], [142, 82, 1], [158, 82, 1], [158, 66, 1], [174, 66, 1], [174, 82, 1], [186, 82, 1], [186, 66, 1], [202, 66, 1], [202, 112, 1], [188, 122, 1], [196, 236, 1]], s, 3))
    b.push(ring("M100 100L200 100M112 122L188 122", HELL, 3.4), ring("M118 140l18 0m12 0l22 0M116 158l12 0m40 0l14 0M114 178l14 0m44 0l12 0M112 200l14 0m48 0l14 0M111 220l12 0m56 0l12 0M126 140l0 18M172 158l0 20M122 178l0 22M180 200l0 20", "#8f8b88", 2.6))
    b.push(form("M130 238L130 208A20 20 0 0 1 170 208L170 238Z", HELL), ring("M140 238L140 200M150 238L150 192M160 238L160 200M132 214L168 214", TINTE, 3.4), form("M143 168L143 152A7 8 0 0 1 157 152L157 168Z", GOLD), umriss([[149, 68, 1], [149, 38, 1], [166, 38], [184, 45, 1], [166, 53], [152, 53, 1]], "#b4322a", 3))
    return schild(schwarz, "schwarz", o, b)
}

// Thistle with golden bordure
function distel() {
    const lila = "#6B3A83", hell = "#e9d6ee", gruen = "#a9bd7a", b = [], a = innenRand(6), i = innenRand(25)
    const o = [`<path d="${eckig(a)}${eckig(i)}" fill="${HELL}" fill-rule="evenodd"/>`, ring(eckig(i), TINTE, 3.4)], perlen = []
    for (let k = 0, m = innenRand(15.5), l = 0; k < m.length; k++) { const q = m[(k + 1) % m.length]; l += Math.hypot(q[0] - m[k][0], q[1] - m[k][1]); if (l > 25) { perlen.push(kreisPfad(q[0], q[1], 3.6)); l = 0 } }
    o.push(form(perlen.join(""), lila))
    // Stem and leaves
    b.push(feder([[150, 150], [153, 200], [146, 258]], 17, { an: 0.8, ab: 0.6 }), feder([[150, 150], [153, 200], [146, 256]], 9.5, { an: 0.8, ab: 0.6, farbe: gruen }))
    const blatt = [[152, 226, 1], [170, 206], [176, 188, 1], [184, 196, 1], [198, 172, 1], [204, 184, 1], [226, 160, 1], [222, 182, 1], [238, 184, 1], [220, 198, 1], [226, 208, 1], [206, 212, 1], [204, 222, 1], [184, 222, 1], [172, 232]]
    b.push(umriss(blatt, gruen, 4.2), umriss(blatt.map(p => [299 - p[0], p[1] + 4, p[2]]), gruen, 4.2), federn([[[158, 224], [190, 206], [218, 178]], [[186, 208], [196, 190]], [[200, 198], [222, 192]], [[141, 228], [109, 210], [81, 182]], [[113, 212], [103, 194]], [[99, 202], [77, 196]]], 3))
    // Flower
    const strahlen = []
    for (let k = -5; k <= 5; k++) strahlen.push([[150 + k * 4.6, 112], [150 + k * 8, 78], [150 + k * 13.4, 46 + Math.abs(k) * 2.6]])
    b.push(form(strahlen.map(z => federPfad(z, 19, { an: 0.7, ab: 0.35, mitte: 0.6 })).join(""), TINTE), form(strahlen.map(z => federPfad(z, 11.5, { an: 0.7, ab: 0.2, mitte: 0.6 })).join(""), hell), federn(strahlen.filter((_, k) => k % 2), 3.2, { farbe: "#8c4fa5" }))
    // Calyx
    b.push(umriss([[116, 104, 1], [150, 98], [184, 104, 1], [190, 126], [178, 150], [150, 160], [122, 150], [110, 126]], gruen, 5), fleck([[166, 104], [182, 107], [187, 126], [176, 148], [152, 157], [168, 136]], "#4c6a3c", 0.6))
    let sch = ""
    for (const [y, n, w] of [[112, 5, 60], [124, 6, 66], [136, 5, 58], [147, 4, 40]]) for (let k = 0; k < n; k++) { const x = 150 - w / 2 + (k + 0.5) * w / n, q = w / n / 2; sch += `M${x - q} ${y - 4}L${x} ${y + 6}L${x + q} ${y - 4}` }
    b.push(ring(sch, TINTE, 2.6))
    return schild(lila, "purpur", o, b)
}

// Owl under a chief with three lozenges
function eule() {
    const petrol = "#00706B", grund = innenRand(6), o = [], b = [], braun = "#b98a52"
    const kopf = [...grund.filter(p => p[1] < 74).sort((a, c) => a[0] - c[0])]
    const vorn = [[kopf[0][0], 72], ...kopf, [kopf[kopf.length - 1][0], 72]]
    o.push(vieleck(vorn, HELL), ring(eckig([[24, 72], [276, 72]], false), TINTE, 4.4))
    for (const x of [72, 150, 228]) o.push(vieleck([[x, 31], [x + 14, 49], [x, 67], [x - 14, 49]], TINTE), vieleck([[x, 36], [x + 10, 49], [x, 62], [x - 10, 49]], petrol))
    // Branch
    b.push(feder([[70, 244], [112, 239], [170, 242], [228, 233]], 17, { an: 0.5, ab: 0.4 }), feder([[72, 243], [112, 238], [170, 241], [226, 232]], 9.6, { an: 0.5, ab: 0.4, farbe: "#a5703f" }))
    b.push(umriss([[134, 226, 1], [150, 230], [166, 226, 1], [162, 272, 1], [150, 262, 1], [138, 272, 1]], braun, 4))
    // Body, wings
    b.push(umriss(paar([[150, 118], [182, 124], [202, 156], [204, 196], [186, 228], [150, 240]]), HELL, 5))
    let f = ""
    for (let r = 0; r < 5; r++) for (let k = 0; k < 5 - (r > 3 ? 1 : 0); k++) { const x = 150 + (k - (r > 3 ? 1.5 : 2)) * 14 + (r % 2 ? 0 : 0), y = 166 + r * 13; f += `M${x - 6} ${y - 4}Q${x} ${y + 7} ${x + 6} ${y - 4}` }
    b.push(ring(f, "#7a5a34", 3))
    const fl = [[186, 126], [210, 142], [220, 176], [212, 214], [194, 238, 1], [186, 206], [182, 170]]
    b.push(umriss(fl, braun, 4.6), umriss(fl.map(spiegel), braun, 4.6), federn([[[196, 146], [204, 178], [200, 218]], [[206, 156], [212, 180], [206, 208]], [[188, 156], [194, 184], [194, 210]], [[104, 146], [96, 178], [100, 218]], [[94, 156], [88, 180], [94, 208]], [[112, 156], [106, 184], [106, 210]]], 3.4, { farbe: "#4c2f16" }))
    // Head with ear tufts
    b.push(umriss(paar([[150, 98], [170, 96], [200, 80, 1], [202, 106], [204, 130], [188, 154], [166, 160], [150, 156]]), braun, 5))
    b.push(fleck([[176, 97], [196, 86], [198, 108], [200, 130], [186, 151], [168, 157], [190, 130]], "#5a3719", 0.55))
    for (const x of [126, 174]) b.push(kreis(x, 126, 25, TINTE), kreis(x, 126, 21.5, HELL), kreis(x, 126, 14.5, TINTE), kreis(x, 126, 12, "#f0b62e"), kreis(x, 126, 7, "#120d0c"), kreis(x - 3, 123, 2.6, "#ffffff"))
    let st = ""
    for (const x of [126, 174]) for (let k = 0; k < 14; k++) { const g = k * Math.PI / 7; st += `M${(x + Math.cos(g) * 16.5).toFixed(1)} ${(126 + Math.sin(g) * 16.5).toFixed(1)}L${(x + Math.cos(g) * 20).toFixed(1)} ${(126 + Math.sin(g) * 20).toFixed(1)}` }
    b.push(ring(st, "#8a6a3e", 1.6), umriss([[150, 128, 1], [158, 138], [150, 156, 1], [142, 138]], GOLD, 3.6), federn([[[136, 102], [150, 116], [164, 102]]], 4, { an: 0.4, ab: 0.4 }))
    for (const x of [134, 166]) b.push(umriss([[x - 10, 236, 1], [x - 6, 228], [x + 6, 228], [x + 10, 236, 1], [x + 7, 248, 1], [x + 3, 240, 1], [x, 250, 1], [x - 3, 240, 1], [x - 7, 248, 1]], GOLD, 3))
    return schild(petrol, "petrol", o, b)
}

export const WAPPEN = { hirsch, fisch, sonne, turm, distel, eule }
for (const [n, z] of Object.entries(WAPPEN)) sichern(join(ART, "wappen", n + ".svg"), z())
