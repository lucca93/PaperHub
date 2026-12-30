// Small symbols, 96 x 96, readable from 44 pixels.
// Buttons in a single ink colour, plus a "-hell" version of each for dark buttons. Resources and events in colour.
import { join } from "node:path"
import { ART, TINTE, eckig, feder, federPfad, federn, fleck, form, gruppe, kreis, kreisPfad, kurve, ring, sichern, svg, umriss, vieleck } from "./figuren-stift.mjs"

const T = "#0B2436", HELL = "#FBF6E9", W = 7.5
const s = (d, w = W) => ring(d, T, w), f = d => form(d, T)
const pfeil = (x, y, g, r = 13) => { const a = g * Math.PI / 180, p = (l, w) => [x + Math.cos(a) * l - Math.sin(a) * w, y + Math.sin(a) * l + Math.cos(a) * w]; return f(eckig([p(r, 0), p(-r * 0.75, -r), p(-r * 0.75, r)])) }
const spiegeln = i => gruppe(i, "matrix(-1 0 0 1 96 0)")
const loch = (aussen, innenD) => `<path d="${aussen}${innenD}" fill="${T}" fill-rule="evenodd"/>`
const kasten = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`

const lupe = plus => [s(kreisPfad(41, 41, 27)), s("M61 61L84 84", 12), s(plus ? "M29 41L53 41M41 29L41 53" : "M29 41L53 41")]
const drehen = [loch(kasten(30, 42, 42, 42), kasten(37.5, 49.5, 27, 27)), s("M20 60C12 34 30 14 52 14C66 14 78 21 84 32"), pfeil(18.5, 63, 97)]

const TASTEN = {
    "drehen-links": drehen,
    "drehen-rechts": [spiegeln(drehen)],
    "lupe-plus": lupe(true),
    "lupe-minus": lupe(false),
    "ganze-karte": [s("M12 32L12 12L32 12M64 12L84 12L84 32M84 64L84 84L64 84M32 84L12 84L12 64"), loch(kasten(27, 27, 42, 42), kasten(34, 34, 28, 28)), s("M34 52L44 44L52 52L62 42", 5)],
    menue: [s("M14 24L82 24M14 48L82 48M14 72L82 72", 9)],
    zurueck: [s("M32 32L58 32C78 32 84 44 84 56C84 70 74 80 58 80L30 80"), pfeil(24, 32, 180, 16)],
    weiter: [s("M14 48L66 48", 9), pfeil(68, 48, 0, 20)],
    schliessen: [s("M22 22L74 74M74 22L22 74", 9.5)],
    merken: [f(eckig([[52, 6], [86, 6], [86, 62], [69, 48], [52, 62]])), s("M43 30L14 30L14 84L70 84L70 63"), s("M25 72L36 57L46 70L52 74", 5)],
    tauschen: [s("M12 32L62 32M84 64L34 64", 9), pfeil(66, 32, 0, 17), pfeil(30, 64, 180, 17)],
    bauen: [gruppe([f(kurve([[20, 12, 1], [62, 12, 1], [76, 20], [84, 36, 1], [66, 32], [62, 38, 1], [20, 38, 1]], true)), f(kasten(34, 42, 15, 48))], "rotate(38 48 48) translate(-2 0)")],
    regeln: [s("M48 24C38 14 24 13 10 15L10 76C24 74 38 75 48 84C58 75 72 74 86 76L86 15C72 13 58 14 48 24ZM48 24L48 82", 6.5), s("M20 32C27 31 33 32 38 35M20 46C27 45 33 46 38 49M20 60C27 59 33 60 38 63M76 32C69 31 63 32 58 35M76 46C69 45 63 46 58 49M76 60C69 59 63 60 58 63", 4.6)],
    statistik: [f(kasten(16, 50, 16, 28)), f(kasten(40, 30, 16, 48)), f(kasten(64, 12, 16, 66)), s("M8 85L88 85", 6)],
    haken: [form(federPfad([[14, 50], [38, 76], [84, 18]].map((p, i) => i === 1 ? [...p, 1] : p), 13, { an: 0.85, ab: 0.7, mitte: 0.35 }), T)],
    schloss: [f(kurve([[16, 44, 1], [80, 44, 1], [80, 86, 1], [16, 86, 1]], true)), s("M28 44L28 30A20 20 0 0 1 68 30L68 44", 9), kreis(48, 61, 6.5, HELL), ring("M48 62L48 74", HELL, 6)],
    auftrag: [s("M26 14L78 14L78 66M26 14C34 14 34 26 26 26L14 26C14 20 18 14 26 14M26 26L26 72C26 80 32 84 38 84L74 84C82 84 86 76 84 68L40 68C42 76 38 84 32 82", 6.5), s("M40 32L66 32M40 44L66 44M40 56L58 56", 5)],
    runde: [s("M20 12L76 12M20 84L76 84", 9), s("M28 14C28 34 44 40 44 48C44 56 28 62 28 82M68 14C68 34 52 40 52 48C52 56 68 62 68 82", 6.5), f("M35 28L61 28C58 36 50 40 48 46C46 40 38 36 35 28Z"), f("M32 79C34 68 44 66 48 58C52 66 62 68 64 79Z")],
    stapel: [f(eckig([[48, 8], [88, 28], [48, 48], [8, 28]])), s("M10 46L48 65L86 46", 7.5), s("M10 64L48 83L86 64", 7.5)],
    strasse: [f("M42 8L54 8L54 88L42 88Z"), f(eckig([[16, 18], [72, 18], [88, 31], [72, 44], [16, 44]])), f(eckig([[80, 50], [26, 50], [10, 63], [26, 76], [80, 76]])), s("M28 90L68 90", 7), ring("M26 31L66 31M32 63L70 63", HELL, 4.6)],
    wasser: [s("M8 30C18 18 28 18 38 30C48 42 58 42 68 30C76 20 84 20 90 26", 8.5), s("M8 52C18 40 28 40 38 52C48 64 58 64 68 52C76 42 84 42 90 48", 8.5), s("M8 74C18 62 28 62 38 74C48 86 58 86 68 74C76 64 84 64 90 70", 8.5)],
    "gebiet-wald": [f(eckig([[32, 8], [50, 34], [42, 34], [56, 58], [46, 58], [60, 80], [37, 80], [37, 90], [27, 90], [27, 80], [4, 80], [18, 58], [8, 58], [22, 34], [14, 34]])), f(eckig([[70, 30], [82, 50], [77, 50], [92, 80], [74, 80], [74, 90], [66, 90], [66, 80], [64, 80], [54, 62], [60, 62], [56, 52]]))],
    "gebiet-gebirge": [loch(eckig([[38, 10], [73, 86], [3, 86]]), eckig([[38, 26], [49, 50], [42, 45], [37, 54], [31, 46], [27, 50]])), f(eckig([[68, 36], [93, 86], [82, 86], [61, 49]]))]
}

// ---- Coloured symbols

const I = 5.4                                   // Outline
const um = (pts, farbe, w = I) => umriss(pts, farbe, w)
const e = l => l.map(p => [...p, 1])
const stern = (x, y, R, r, n = 5) => e(Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, a = i * Math.PI / n - Math.PI / 2; return [x + q * Math.cos(a), y + q * Math.sin(a)] }))
const stammende = (x, y, r) => [kreis(x, y, r + 2.4, TINTE), kreis(x, y, r - 1.6, "#ecc583"), ring(kreisPfad(x, y, r * 0.5), "#8f5d2a", 3)]
const stammlang = (x, y, l, r) => [um(e([[x, y - r], [x + l, y - r - l * 0.42], [x + l + r * 0.7, y - l * 0.42 + r * 0.2], [x + l, y + r - l * 0.42], [x, y + r]]), "#96622f", 4.6), ...stammende(x, y, r)]
const muenze = (x, y, r = 25) => [form(kreisPfad(x, y + 5, r + 2.5, r * 0.52 + 2.5) + kreisPfad(x, y, r + 2.5, r * 0.52 + 2.5) + kasten(x - r - 2.5, y, 2 * r + 5, 5), TINTE), form(kreisPfad(x, y + 4.5, r - 1, r * 0.52 - 1), "#a8720f"), form(kreisPfad(x, y - 0.5, r - 1, r * 0.52 - 1), "#efbd3e"), ring(kreisPfad(x, y - 0.5, r * 0.62, r * 0.3), "#94640c", 3)]
function aehre(x, y, k, dreh, farbe = "#ecba3c") {
    const o = [ring("M0 0L0 -30", TINTE, 6), ring("M0 0L0 -30", "#a8741c", 2.6)]
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) o.push(um([[0, -20 - i * 13, 1], [q * 11, -30 - i * 13], [q * 8, -45 - i * 13, 1], [q * 0.5, -34 - i * 13]], farbe, 3.6))
    o.push(um([[0, -56, 1], [6, -66], [0, -80, 1], [-6, -66]], farbe, 3.6))
    return gruppe(o, `translate(${x} ${y}) rotate(${dreh}) scale(${k})`)
}
const flocke = (x, y, r, farbe, w) => ring([0, 60, 120].map(g => { const a = g * Math.PI / 180 + Math.PI / 6, c = Math.cos(a), i = Math.sin(a), p = (l, q) => `${(x + c * l - i * q).toFixed(1)} ${(y + i * l + c * q).toFixed(1)}`; return [1, -1].map(v => `M${x} ${y}L${p(v * r, 0)}M${p(v * r * 0.9, r * 0.32)}L${p(v * r * 0.55, 0)}L${p(v * r * 0.9, -r * 0.32)}`).join("") }).join(""), farbe, w)
const blase = (x, y, r, farbe) => um(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return [x + (i % 2 ? r * 0.42 : r) * Math.cos(a), y + (i % 2 ? r * 0.42 : r) * Math.sin(a)] }), farbe, 3.6)

const kranz = () => {
    const o = [], blatt = []
    for (let i = 0; i < 6; i++) { const g = 108 + i * 26, a = g * Math.PI / 180, x = 48 + Math.cos(a) * 34, y = 48 + Math.sin(a) * 34; for (const q of [-1, 1]) blatt.push([x, y, g + 90 + q * 34, q]) }
    for (const [x, y, g, q] of blatt) { const b = gruppe(um([[0, 2, 1], [6.4, -7], [0, -20, 1], [-6.4, -7]], q > 0 ? "#6f9a4c" : "#527a3f", 3.2), `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.toFixed(0)})`); o.push(b, spiegeln(b)) }
    return [gruppe(o, "translate(5.5 5.5) scale(0.885)"), um(stern(48, 47, 23, 10), "#efb82e", 4.6)]
}

const FARBIG = {
    holz: [stammlang(28, 40, 44, 13), stammlang(20, 70, 44, 14), stammlang(48, 76, 32, 14)],
    stein: [um(e([[30, 12], [66, 10], [78, 22], [78, 44], [42, 48], [30, 36]]), "#e3dac4"), vieleck([[43, 25], [77, 22], [77, 43], [43, 46]], "#8c8071"), ring("M31 13L43 25L78 22M43 25L42 47", TINTE, 3.6),
        um(e([[8, 48], [38, 46], [50, 58], [50, 84], [20, 86], [8, 74]]), "#e3dac4"), vieleck([[21, 60], [49, 58], [49, 83], [21, 85]], "#a39785"), ring("M9 49L21 60L50 58M21 60L20 85", TINTE, 3.6),
        um(e([[54, 52], [80, 50], [91, 61], [91, 83], [66, 86], [54, 75]]), "#e3dac4"), vieleck([[66, 63], [90, 61], [90, 82], [66, 85]], "#8c8071"), ring("M55 53L66 63L91 61M66 63L66 85", TINTE, 3.6)],
    nahrung: [aehre(56, 74, 0.86, -24), aehre(62, 74, 0.86, 22), um([[8, 72], [14, 54], [34, 46], [60, 48], [80, 58], [84, 76], [74, 88, 1], [18, 88, 1]], "#c98341"), fleck([[16, 82], [44, 84], [78, 74], [80, 78], [72, 85], [20, 85]], "#7a4318", 0.7), federn([[[26, 52], [32, 60], [30, 70]], [[42, 49], [48, 58], [46, 69]], [[58, 50], [64, 59], [62, 70]]], 7, { an: 0.4, ab: 0.4, farbe: "#f7dfae" }), federn([[[25, 53], [30, 61], [28, 71]], [[41, 50], [46, 59], [44, 70]], [[57, 51], [62, 60], [60, 71]]], 2.6)],
    gold: [muenze(32, 74), muenze(32, 63), muenze(32, 52), muenze(64, 78), muenze(64, 67), kreis(62, 30, 25.5, TINTE), kreis(62, 30, 20.5, "#f2c448"), ring(kreisPfad(62, 30, 14.5), "#94640c", 3), form(eckig([[62, 18], [70, 30], [62, 42], [54, 30]]), "#94640c")],
    punkte: kranz(),

    duerre: [kreis(48, 34, 19.5, TINTE), kreis(48, 34, 14.8, "#f0a92c"), ring("M48 4L48 8M20 12L24 16M76 12L72 16M10 34L18 34M78 34L86 34M22 54L26 50M74 54L70 50", TINTE, 7), um(e([[4, 66], [92, 66], [92, 90], [4, 90]]), "#d59a5c"), ring("M20 67L28 76L20 89M28 76L46 74L52 88M46 74L50 67M70 67L66 77L74 89M66 77L52 80", TINTE, 4)],
    ernte: [aehre(34, 92, 1, -22), aehre(62, 92, 1, 22), aehre(48, 92, 1.12, 0), ring("M30 68L66 68", TINTE, 12), ring("M31 68L65 68", "#b4322a", 6)],
    flut: [um(e([[24, 40], [48, 16], [72, 40], [72, 66], [24, 66]]), "#f3e7cb"), um(e([[14, 42], [48, 8], [82, 42], [74, 47], [48, 22], [22, 47]]), "#bf5a3d", 4.6), form(kasten(42, 42, 13, 16), TINTE),
        um([[4, 62, 1], [16, 54], [28, 62], [40, 68], [52, 60], [64, 54], [78, 62], [92, 60, 1], [92, 92, 1], [4, 92, 1]], "#4d86a8"), ring("M10 76C18 68 26 68 34 76C42 84 50 84 58 76C66 68 76 70 86 76", "#eaf2ee", 5)],
    handel: [um([[8, 50, 1], [12, 28], [36, 12], [62, 14], [80, 30], [82, 50, 1]], "#f3e7cb"), ring("M34 14C28 24 28 38 30 48M58 14C62 24 62 38 60 48", TINTE, 4), um(e([[4, 48], [86, 48], [80, 68], [12, 68]]), "#a5703f"), ring("M86 52L94 46", TINTE, 6), kreis(26, 74, 15.5, TINTE), kreis(26, 74, 10.8, "#d9b27a"), kreis(66, 74, 15.5, TINTE), kreis(66, 74, 10.8, "#d9b27a"), ring("M26 63L26 85M15 74L37 74M66 63L66 85M55 74L77 74", TINTE, 3.6), kreis(26, 74, 4, TINTE), kreis(66, 74, 4, TINTE)],
    fund: [um(e([[14, 88], [22, 56], [40, 46], [66, 50], [84, 66], [90, 88]]), "#8c8071"), um(e([[36, 56], [30, 26], [42, 6], [54, 26], [50, 58]]), "#7fb0bd"), ring("M42 8L42 54M31 27L42 32L53 27", TINTE, 3.4), um(e([[56, 58], [58, 34], [72, 20], [82, 36], [72, 62]]), "#efbd3e"), ring("M72 22L66 58M59 36L69 40L81 37", TINTE, 3.4), um(e([[14, 70], [10, 50], [20, 38], [30, 50], [30, 70]]), "#b98ac4", 4.6), ring("M20 40L21 68", TINTE, 3), ring("M36 76L52 72M58 80L76 76", TINTE, 4)],
    markt: [form(kasten(12, 44, 7, 46) + kasten(77, 44, 7, 46), TINTE), um(e([[8, 62], [88, 62], [88, 80], [8, 80]]), "#b98352"), kreis(28, 56, 9, TINTE), kreis(28, 56, 5.4, "#c1392b"), kreis(48, 56, 9, TINTE), kreis(48, 56, 5.4, "#e9b93a"), kreis(68, 56, 9, TINTE), kreis(68, 56, 5.4, "#86a64c"),
        ...[0, 1, 2, 3, 4].map(i => form(`M${16 + i * 12.8} 10L${28.8 + i * 12.8} 10L${22.4 + i * 17} 34A8.5 9 0 0 1 ${5.4 + i * 17} 34Z`, i % 2 ? "#f8eed6" : "#b4322a")), ring("M16 10L80 10L90.4 34A8.5 9 0 0 1 73.4 34A8.5 9 0 0 1 56.4 34A8.5 9 0 0 1 39.4 34A8.5 9 0 0 1 22.4 34A8.5 9 0 0 1 5.4 34ZM28.8 10L22.4 34M41.6 10L39.4 34M54.4 10L56.4 34M67.2 10L73.4 34", TINTE, 4)],
    fruehling: [feder([[48, 92], [46, 70], [48, 44]], 9, { an: 0.8, ab: 0.8 }), um([[46, 84, 1], [24, 80], [12, 60, 1], [34, 60], [46, 76]], "#7fa64c", 4.6), um([[50, 80, 1], [72, 74], [84, 54, 1], [62, 56], [50, 70]], "#7fa64c", 4.6), ...[0, 72, 144, 216, 288].map(g => gruppe(um([[0, -6, 1], [12, -18], [8, -33], [-8, -33], [-12, -18]], "#e59bab", 4.4), `translate(48 38) rotate(${g})`)), kreis(48, 38, 10.5, TINTE), kreis(48, 38, 7, "#f2c448")],
    winter: [flocke(48, 48, 41, TINTE, 13), flocke(48, 48, 41, "#a9cfe0", 5.4), kreis(48, 48, 5, "#f4fafa")]
}

for (const [n, z] of Object.entries(TASTEN)) {
    const text = svg(96, 96, z)
    sichern(join(ART, "zeichen", n + ".svg"), text)
    sichern(join(ART, "zeichen", n + "-hell.svg"), text.split(HELL).join("#TMP").split(T).join(HELL).split("#TMP").join(T))
}
for (const [n, z] of Object.entries(FARBIG)) sichern(join(ART, "zeichen", n + ".svg"), svg(96, 96, gruppe(z.flat(9), "translate(3.4 2.6) scale(0.93)")))
export const ZEICHEN = [Object.keys(TASTEN), Object.keys(FARBIG)]
