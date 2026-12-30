// The eight backgrounds, 2160 × 1040. Main motifs lie between y 90 and 560, only calm area below.
// The darkest tone is the pale ink of the respective land, so that trajectories stay readable above it.
import { Pen, yAt } from "./landschaften-tusche.mjs"
import * as M from "./landschaften-motive.mjs"

const WW = 2160, HH = 1040

export function start(seed, base, bands) {
    const p = new Pen(WW, HH, seed)
    p.raw(`<rect width="${WW}" height="${HH}" fill="${base}"/>`)
    let before = base
    for (const [ctrl, color] of bands) {
        const c = p.curve([[-260, ctrl[0][1]]].concat(ctrl.slice(1, -1), [[WW + 260, ctrl[ctrl.length - 1][1]]]), 120, 4)
        p.strokes(c.map(q => [q[0], q[1] - 62]), 24, 48, color, 3, 90)
        p.fill(c.concat([[WW + 900, HH + 600], [-900, HH + 600]]), color, { smooth: true })
        p.strokes(c, 30, 60, before, 3, 90)
        before = color
    }
    return p
}
export function rays(p, x, y, r0, r1, n, color, w, from = 0, to = 2) {
    for (let i = 0; i < n; i++) {
        const a = Math.PI * (from + (to - from) * (i + 0.5) / n), k = i % 2 ? 0.72 : 1
        const c = Math.cos(a), s = Math.sin(a), R = r0 + (r1 - r0) * k * p.r(0.85, 1.1)
        p.line([[x + c * r0, y + s * r0], [x + c * R, y + s * R]], color, w)
    }
}
const sparkle = (p, x, y, r, color) => { const k = r * 0.2; p.fill([[x, y - r], [x + k, y - k], [x + r * 0.8, y], [x + k, y + k], [x, y + r], [x - k, y + k], [x - r * 0.8, y], [x - k, y - k]], color, { p: 1, merge: true }) }
export const row = (p, line, x0, x1, step, h0, h1) => { const l = []; for (let x = x0; x < x1; x += step * p.r(0.6, 1.4)) l.push([x, yAt(line, x) + 5, p.r(h0, h1)]); return l }

// ---------------------------------------------------------------- Alps
export function alpen() {
    const k = "#6f8ba3", soft = "#93abc0"
    const p = start(11, "#c9e4f3", [
        [[[-20, 120], [500, 90], [1200, 170], [1700, 110], [2180, 150]], "#dbeef6"],
        [[[-20, 270], [600, 230], [1300, 300], [2180, 250]], "#fdf1d0"]
    ])
    p.circle(505, 205, 128, "#ffeeb0"); p.circle(505, 205, 84, "#ffdd7d", `stroke="#d9a950" stroke-width="3"`)
    rays(p, 505, 205, 100, 168, 30, "#e0b45e", 3)
    p.cloud(1090, 118, 330, 84, { fill: "#fff", shade: "#dfeaf2", ink: soft })
    p.cloud(1980, 128, 260, 66, { fill: "#fff", shade: "#dfeaf2", ink: soft, lines: 4 })
    p.cloud(120, 130, 240, 56, { fill: "#fff", shade: "#dfeaf2", ink: soft, lines: 4 })
    // Distant range
    p.range([[-40, 420], [90, 300, 1], [200, 380], [330, 285, 1], [450, 400], [610, 318, 1], [730, 395], [860, 262, 1], [1000, 390], [1130, 300, 1], [1270, 400], [1400, 330], [1700, 380], [1830, 280, 1], [1950, 370], [2080, 300, 1], [2200, 400]],
        { base: 640, fill: "#c9d6ea", shade: "#a9bddb", shadeOp: 0.7, snow: { line: 352, depth: 34, color: "#fff", step: 18 }, ink: soft, w: 3.4, hatchGap: 13, hatchW: 1.6, spurs: 1, stride: 30, rough: 0.13 })
    // Main massif with the horn
    p.range([[640, 640], [800, 500], [905, 410, 1], [985, 452], [1120, 330, 1, 0.05], [1230, 392], [1330, 300], [1392, 190], [1448, 78, 1, 0.16], [1500, 150], [1560, 262], [1640, 335], [1730, 258, 1], [1820, 350], [1930, 292, 1], [2040, 390], [2140, 330, 1], [2230, 420]],
        { base: 760, fill: "#d3dbe4", shade: "#8fa8c4", shadeOp: 0.62, snow: { line: 372, depth: 78, color: "#ffffff", step: 30 }, ink: k, w: 5.6, hatchGap: 12, hatchW: 2, spurs: 3, rough: 0.12, keep: 0.75 })
    // Valley mist
    p.fill(p.curve([[560, 548], [800, 505], [1100, 540], [1400, 500], [1800, 545], [2200, 505]], 90, 5).concat([[2200, 720], [560, 720]]), "#f3f8fa", { smooth: true })
    for (let i = 0; i < 15; i++) { const x = p.r(900, 2100), y = p.r(530, 585), l = p.r(30, 110); p.line([[x - l, y], [x, y - 3], [x + l, y]], "#b4c6d4", 2.4, { smooth: true }) }
    p.forest([[880, 598, 46], [912, 606, 60], [948, 612, 42], [1086, 640, 40], [1120, 634, 54], [1156, 630, 44], [1330, 598, 38], [1362, 592, 50]], "#c5dccb", "#9dbcb0", 2)
    p.fill(p.curve([[800, 600], [960, 592], [1120, 618], [1280, 590], [1460, 606]], 60, 4).concat([[1460, 760], [800, 760]]), "#f3f8fa", { smooth: true })
    // Right wooded shoulder
    const right = p.curve([[1240, 680], [1480, 602], [1720, 560], [1900, 505], [2060, 470], [2200, 440]], 50, 4)
    p.forest(row(p, right, 1500, 2170, 27, 40, 66), "#b3d3b4", "#7da38f", 2.2, "#98bfa3")
    p.fill(right.concat([[2200, 1040], [900, 1040], [1000, 720]]), "#cfe6ab"); p.ribbon(right, "#86a983", 4)
    p.hatch(right.concat([[2200, 620], [1500, 760]]), -16, 25, "#a3c493", 2.4, { min: 10, max: 34, keep: 0.4 })
    // Left alpine pasture
    const alp = p.curve([[-20, 408], [130, 420], [300, 462], [470, 466], [640, 500], [790, 566], [960, 640], [1120, 700]], 34, 3)
    p.forest(row(p, alp, -10, 150, 24, 54, 84), "#a9cfa8", "#6f9a83", 2.4, "#8cb898")
    p.fill(alp.concat([[1500, 760], [1500, 1040], [-20, 1040]]), "#cfe6ab"); p.ribbon(alp, "#7fa470", 5)
    p.hatch(alp.concat([[1000, 760], [-20, 560]]), 20, 25, "#9cbf80", 2.4, { min: 10, max: 34, keep: 0.4 })
    for (let i = 0; i < 26; i++) { const x = p.r(20, 800), y = yAt(alp, x) + p.r(14, 80); p.circle(x, y, 4, p.pick(["#fff", "#f7b6b0", "#ffe07e"])) }
    p.fill([[352, 470], [372, 505], [330, 540], [352, 590], [292, 640], [330, 640], [386, 590], [362, 545], [402, 505], [374, 470]], "#f6ecd0", { smooth: true })
    M.place(p, M.chalet, 352, 480, 1.35, { ink: k, w: 3.2 })
    p.line([[393, 356], [400, 336], [388, 318], [402, 296], [396, 276]], "#aebfcd", 5, { smooth: true })
    p.forest([[214, 452, 78], [246, 462, 60], [476, 480, 66], [506, 484, 88], [536, 492, 58]], "#a9cfa8", "#6f9a83", 2.4, "#8cb898")
    // Cable car from the alpine floor to the fore-summit
    M.place(p, M.mast, 640, 512, 1.15, { ink: k, w: 3, h: 84 })
    M.place(p, M.mast, 906, 418, 0.7, { ink: k, w: 2.6, h: 84 })
    M.place(p, M.house, 1118, 340, 0.62, { ink: k, w: 2.6, wall: "#f6e3c2", roof: "#e6a58e" })
    p.line([[560, 470], [617, 415]], k, 2.4); p.line([[617, 415], [740, 407], [890, 360]], k, 2.4, { smooth: true }); p.line([[920, 360], [1010, 340], [1100, 318]], k, 2.4, { smooth: true })
    M.place(p, M.gondola, 752, 458, 0.95, { ink: k, w: 2.8 })
    M.place(p, M.gondola, 1012, 380, 0.6, { ink: k, w: 2.4, color: "#ffd57d" })
    M.place(p, M.ibex, 1766, 556, 1.25, { ink: k, w: 2.6, fur: "#dcc4a6" })
    p.birds([[1210, 210, 1.5], [1262, 178, 1.1], [1168, 172, 0.9], [760, 172, 1]], k, 3.2)
    return p
}

// ---------------------------------------------------------------- Arctic
function curtain(p, ctrl, layers, ink, step = 34) {
    const b = p.curve(ctrl, step, 3), off = p.r(0, 99)
    const hs = b.map((q, i) => 0.62 + 0.5 * p.noise(off + i / 2.1) + p.n(0.06))
    const fade = b.map((q, i) => Math.min(1, 0.15 + Math.min(i, b.length - 1 - i) / 5))
    for (const [h, color] of layers) {
        const pts = b.slice()
        for (let i = b.length - 1; i >= 0; i--) pts.push([b[i][0] + 26, b[i][1] - h * hs[i] * fade[i]])
        p.fill(pts, color, { smooth: true })
    }
    for (let i = 1; i < b.length - 1; i++) for (let j = 0; j < 2; j++) {
        const x = b[i][0] + j * step / 2 + p.n(5), y = yAt(b, x), h = layers[1][0] * hs[i] * fade[i] * p.r(0.35, 0.95)
        p.line([[x, y - p.r(2, 14)], [x + 26 * h / layers[0][0], y - h]], ink, 2.2)
    }
    p.line(b, ink, 3.4, { smooth: true })
}
function berg(p, top, waterY, o) {
    const sil = p.fractal(top, 0.09, 26)
    p.fill(sil, o.fill)
    for (const f of o.faces) { p.fill(p.wobble(f, 3, 40, true), o.shade); p.hatch(f, o.deg || 70, 13, o.ink, 2, { min: 14, max: 60, keep: 0.62 }) }
    for (const l of o.cracks || []) p.line(p.wobble(l, 4, 26), o.ink, 2.4)
    p.ribbon(sil, o.ink, 5)
}
export function arktis() {
    const k = "#6590ab", soft = "#8fb3c7"
    const p = start(27, "#c8dff0", [[[[-20, 300], [700, 250], [1500, 320], [2180, 260]], "#dceaf4"], [[[-20, 420], [900, 390], [2180, 425]], "#fae6e6"]])
    curtain(p, [[-60, 250], [220, 330], [520, 210], [860, 300], [1160, 190], [1420, 230]], [[250, "#e8d0ea"], [180, "#c4ecd9"], [90, "#9fe0c4"]], "#74bfa6")
    curtain(p, [[1080, 330], [1330, 380], [1600, 270], [1880, 330], [2230, 210]], [[230, "#e8d0ea"], [165, "#c4ecd9"], [80, "#9fe0c4"]], "#74bfa6")
    p.raw(`<path fill="#fff8dc" stroke="${k}" stroke-width="3" d="M1452 40a52 52 0 1 0 46 78a42 42 0 1 1 -46 -78z"/>`)
    for (const [x, y, r] of [[60, 60, 15], [220, 44, 12], [290, 96, 9], [420, 34, 10], [1370, 60, 14], [1540, 50, 11], [1590, 120, 15], [1880, 34, 13], [1985, 70, 9], [2120, 60, 14], [1330, 210, 11], [1000, 330, 9], [700, 340, 8]]) sparkle(p, x, y, r, k)
    p.squeeze(300, 0.78)
    // Distant coast
    p.range([[-40, 470], [120, 410, 1], [240, 452], [380, 395, 1], [520, 460], [700, 425, 1], [860, 470], [1040, 440, 1], [1180, 478], [1420, 430, 1], [1560, 470], [1760, 402, 1], [1890, 450], [2030, 392, 1], [2200, 460]],
        { base: 520, fill: "#ffffff", shade: "#b9d2e6", shadeOp: 0.8, ink: soft, w: 3.2, hatchGap: 14, hatchW: 1.6, spurs: 1, stride: 20, rough: 0.12, min: 14 })
    const sea = p.curve([[-20, 498], [1000, 502], [2180, 497]], 200, 2)
    p.fill(sea.concat([[2180, 1040], [-20, 1040]]), "#b5dbe8"); p.line(sea, k, 3)
    p.ripples(0, 2160, 510, 680, 60, "#86b6ca", 2.6, { len: 34 })
    // Reflections and icebergs
    p.fill([[330, 545], [900, 545], [820, 575], [860, 590], [720, 612], [760, 632], [560, 655], [480, 620], [520, 600], [390, 580]], "#d5eef2")
    const O = { fill: "#fbffff", shade: "#a8d6e6", ink: k }
    berg(p, [[300, 548], [336, 452], [392, 408], [420, 312], [468, 232], [512, 262], [560, 226], [604, 300], [668, 330], [700, 404], [790, 432], [846, 498], [908, 548]], 548, Object.assign({
        faces: [[[560, 230], [604, 300], [668, 330], [700, 404], [790, 432], [846, 498], [900, 544], [700, 546], [642, 460], [590, 396], [600, 330]], [[420, 316], [468, 236], [488, 330], [462, 410], [486, 480], [440, 544], [372, 546], [404, 470], [396, 410]]],
        cracks: [[[512, 266], [530, 350], [510, 430], [552, 540]], [[392, 410], [350, 470]], [[700, 404], [742, 470], [730, 500]]]
    }, O))
    p.fill([[1390, 545], [1870, 545], [1800, 578], [1660, 566], [1560, 590], [1440, 574]], "#d5eef2")
    // Ice arch
    berg(p, [[1380, 548], [1402, 470], [1440, 400], [1486, 336], [1560, 300], [1650, 312], [1700, 276], [1762, 330], [1800, 420], [1842, 470], [1884, 548], [1742, 548], [1730, 480], [1690, 424], [1630, 402], [1570, 424], [1536, 484], [1526, 548]], 548, Object.assign({
        faces: [[[1700, 282], [1762, 330], [1800, 420], [1842, 470], [1880, 546], [1744, 546], [1732, 480], [1692, 424], [1640, 402], [1690, 360]], [[1526, 546], [1536, 484], [1570, 424], [1540, 420], [1500, 470], [1490, 546]]],
        cracks: [[[1486, 340], [1500, 390], [1470, 440]], [[1560, 304], [1580, 350], [1562, 380]], [[1420, 470], [1440, 520]]]
    }, O))
    berg(p, [[1090, 520], [1112, 470], [1150, 442], [1190, 462], [1222, 448], [1262, 520]], 520, Object.assign({ faces: [[[1190, 464], [1222, 450], [1260, 519], [1204, 519]]] }, O))
    berg(p, [[40, 530], [72, 478], [120, 462], [150, 492], [196, 530]], 530, Object.assign({ faces: [[[120, 464], [150, 492], [192, 529], [130, 529]]] }, O))
    // Floes, bear, fin
    for (const [x, y, w] of [[176, 600, 124], [1130, 600, 90], [960, 628, 60], [1330, 640, 80], [330, 660, 70], [90, 672, 50], [1500, 670, 54]]) {
        const f = [[x - w, y], [x - w * 0.6, y - w * 0.12], [x + w * 0.3, y - w * 0.14], [x + w, y - w * 0.02], [x + w * 0.7, y + w * 0.09], [x - w * 0.5, y + w * 0.11]]
        p.fill(f.map(q => [q[0], q[1] + 11]), "#93c6da"); p.fill(p.wobble(f, 2, 30, true), "#ffffff"); p.line(p.wobble(f, 2, 30, true), k, 3, { closed: true })
    }
    M.place(p, M.bear, 168, 594, 1.35, { ink: k, w: 3 })
    p.raw(`<path fill="#7fa9c2" stroke="${k}" stroke-width="3" d="M610 565q6 -34 -26 -52q34 0 42 22q12 -22 44 -18q-32 14 -34 48z"/>`)
    p.ripples(560, 700, 640, 652, 5, "#7fa9c2", 3, { len: 30 })
    // Research station on the ice shelf
    const shelf = p.curve([[1800, 640], [1850, 580], [1960, 556], [2100, 548], [2200, 540]], 40, 3)
    p.fill(shelf.concat([[2200, 1040], [1770, 1040]]), "#f8fcfd"); p.ribbon(shelf, k, 5)
    p.hatch([[1800, 645], [1850, 590], [1880, 600], [1850, 700], [1800, 760]], 80, 12, soft, 2, { min: 14, max: 50, keep: 0.7 })
    M.place(p, M.station, 2016, 556, 1.12, { ink: k, w: 3 })
    p.birds([[1300, 420, 1], [1340, 402, 0.8]], k, 2.8)
    return p
}

// ---------------------------------------------------------------- Desert
function mesa(p, o) {
    // Side edges as jagged lines, layers in between, scree slope below
    const { x0, x1, top, base, slope } = o, L = [], R = [], n = o.steps || 5, h = base - top
    let inset = 0
    const lefts = [], rights = []
    for (let i = 0; i <= n; i++) {
        const y = top + h * 0.62 * i / n
        lefts.push([x0 - inset + p.n(5), y]); rights.push([x1 + inset + p.n(5), y])
        if (i < n) { lefts.push([x0 - inset - p.r(1, 5), y + h * 0.62 / n - 4]); rights.push([x1 + inset + p.r(1, 5), y + h * 0.62 / n - 4]) }
        inset += p.r(2, 15)
    }
    const w = x1 - x0, crown = [[x0, top]]
    for (let x = x0 + 22; x < x1 - 14; x += p.r(18, 46)) crown.push([x, top + p.n(6)])
    crown.push([x1, top])
    const foot = [[rights[rights.length - 1][0], rights[rights.length - 1][1]], [x1 + slope * 0.45, base - h * 0.16], [x1 + slope, base]]
    const footL = [[x0 - slope, base], [x0 - slope * 0.45, base - h * 0.16], [lefts[lefts.length - 1][0], lefts[lefts.length - 1][1]]]
    const body = crown.concat(rights, foot, footL, lefts.slice().reverse())
    p.fill(body, o.fill)
    const lx = y => yAt2(lefts, y), rx = y => yAt2(rights, y)
    let y = top + h * 0.1
    for (const [t, c] of o.bands) { const ya = top + h * t, yb = ya + h * 0.09; p.fill(p.wobble([[lx(ya), ya], [rx(ya), ya]], 3, 40).concat(p.wobble([[rx(yb), yb], [lx(yb), yb]], 3, 40)), c) }
    const cut = x0 + w * 0.7, sh = [[x1, top]].concat(rights, foot.slice(1), [[cut + slope * 0.3, base], [cut + 14, base - h * 0.3], [cut - 8, base - h * 0.55], [cut + 6, top + 8]])
    p.fill(sh, o.shade, { op: 0.6 })
    p.hatch(sh, 86, 11, o.ink, 2, { min: 16, max: 70, keep: 0.62 })
    p.hatch([[x0 - slope, base], [x0 - slope * 0.45, base - h * 0.16], lefts[lefts.length - 1], [cut - 30, base - h * 0.36], [cut - 6, base]], 72, 24, o.ink, 2, { min: 8, max: 28, keep: 0.5 })
    for (let i = 0; i < w / 20; i++) { const x = p.r(x0 + 6, cut), ya = top + p.r(6, h * 0.45); p.line(p.wobble([[x, ya], [x + p.n(3), ya + p.r(20, h * 0.24)]], 2, 16), o.ink, 2) }
    for (const t of [0.13, 0.27, 0.43, 0.62]) { const ya = top + h * t; for (let x = lx(ya); x < rx(ya) - 20;) { const l = p.r(24, 90); if (p.rand() < 0.72) p.line([[x, ya + p.n(2)], [Math.min(rx(ya), x + l), ya + p.n(2)]], o.ink, 2.2); x += l + p.r(6, 26) } }
    p.ribbon(footL.concat(lefts.slice().reverse(), crown, rights, foot), o.ink, o.w || 5, { gap: 0.06 })
}
function yAt2(pts, y) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a[1] <= y && b[1] >= y) return a[0] + (b[0] - a[0]) * ((y - a[1]) / ((b[1] - a[1]) || 1)) } return pts[pts.length - 1][0] }

export function wueste() {
    const k = "#b27a5b", soft = "#cf9f7d"
    const p = start(35, "#fff0c4", [[[[-20, 190], [700, 150], [1400, 220], [2180, 170]], "#ffe5a6"], [[[-20, 350], [800, 320], [1600, 370], [2180, 330]], "#fdd6a4"]])
    p.circle(1230, 236, 176, "#ffdf8a"); p.circle(1230, 236, 122, "#ffc95e", `stroke="#dd9f45" stroke-width="3.500"`.replace("3.500", "3.5"))
    for (const [y, a, b] of [[196, -160, -20], [212, 20, 150], [262, -200, -60], [276, -30, 170], [306, -130, 60]]) p.line([[1230 + a, y], [1230 + (a + b) / 2, y - 3], [1230 + b, y]], "#fff0c4", 8, { smooth: true })
    for (const [x, y, w] of [[260, 110, 200], [420, 134, 130], [1780, 96, 220], [1930, 122, 120], [760, 84, 120]]) { p.line([[x - w, y], [x - w * 0.2, y - 7], [x + w, y + 2]], "#fffaf0", 13, { smooth: true }); p.line([[x - w * 0.8, y + 10], [x, y + 6], [x + w * 0.7, y + 11]], "#e2b98a", 2.6, { smooth: true }) }
    p.squeeze(420, 0.72)
    // Distant mesas in the haze
    const far = { fill: "#f3cdb0", shade: "#e3b196", ink: soft, w: 3, steps: 3, bands: [] }
    mesa(p, Object.assign({ x0: 800, x1: 880, top: 372, base: 520, slope: 60 }, far)); mesa(p, Object.assign({ x0: 1530, x1: 1640, top: 352, base: 520, slope: 60 }, far)); mesa(p, Object.assign({ x0: -60, x1: 70, top: 340, base: 520, slope: 70 }, far));
    const plain = p.curve([[-20, 508], [600, 500], [1300, 514], [2180, 500]], 120, 3)
    p.fill(plain.concat([[2180, 1040], [-20, 1040]]), "#fbdca0"); p.line(plain, soft, 3)
    // Large mesas
    const near = { fill: "#f0ab84", shade: "#cf8468", ink: k, w: 5.5 }
    mesa(p, Object.assign({ x0: 220, x1: 560, top: 182, base: 536, slope: 150, bands: [[0.16, "#fad0a4"], [0.33, "#e39474"], [0.5, "#fad0a4"]] }, near))
    mesa(p, Object.assign({ x0: 644, x1: 700, top: 262, base: 540, slope: 74, steps: 4, bands: [[0.2, "#fad0a4"], [0.42, "#e39474"]] }, near))
    mesa(p, Object.assign({ x0: 1700, x1: 1880, top: 214, base: 540, slope: 120, bands: [[0.18, "#fad0a4"], [0.36, "#e39474"], [0.52, "#fad0a4"]] }, near))
    mesa(p, Object.assign({ x0: 1975, x1: 2030, top: 170, base: 546, slope: 84, bands: [[0.14, "#fad0a4"], [0.3, "#e39474"], [0.48, "#fad0a4"]] }, near))
    // Ruined city on the plinth
    mesa(p, Object.assign({ x0: 985, x1: 1418, top: 376, base: 560, slope: 120, steps: 4, bands: [[0.2, "#fbdcb0"], [0.42, "#eba783"]] }, near, { fill: "#f4bd92", shade: "#dc9874" }))
    M.place(p, M.ruin, 1200, 378, 1.32, { ink: k, w: 3.2, stone: "#fdeac4", dark: "#eec59a" })
    // Dunes
    const d1 = p.curve([[-20, 560], [200, 580], [480, 548], [760, 592], [1050, 560], [1400, 604], [1750, 556], [2180, 588]], 60, 2)
    p.fill(d1.concat([[2180, 1040], [-20, 1040]]), "#fdeaba"); p.ribbon(d1, "#cfa368", 4.4)
    for (let i = 0; i < 6; i++) { const cx = [480, 1050, 1750, 200, 1400, 760][i]; for (let j = 0; j < 7; j++) { const y = yAt(d1, cx) + 14 + j * 10, l = 60 + j * 17; p.line([[cx - l * 0.4 + p.n(20), y + p.n(3)], [cx + l * 0.2, y - 5], [cx + l + p.n(24), y + 8]], "#dfb97c", 2.4, { smooth: true }) } }
    for (const x of [480, 1050]) { const up = [], low = []; for (let q = 0; q <= 8; q++) { const u = x + q * 42; up.push([u, yAt(d1, u) + 3]); low.unshift([u + 14 * Math.sin(Math.PI * q / 8), yAt(d1, u) + 4 + 44 * Math.pow(Math.sin(Math.PI * q / 8), 0.8)]) } p.fill(up.concat(low), "#f3cc86"); p.hatch(up.concat(low), 78, 15, "#dfb070", 2.2, { min: 8, max: 30, keep: 0.6 }) }
    for (let i = 0; i < 4; i++) { const x = 388 + i * 72; M.place(p, M.camel, x, yAt(d1, x) + 2, 0.86, { ink: k, w: 2.6, fur: "#dba57c", load: ["#a6d3cd", "#f49e86", "#fff0c8", "#a6d3cd"][i] }) }
    M.place(p, M.windPump, 1640, 566, 1.05, { ink: k, w: 2.8 })
    p.birds([[610, 130, 1.6], [668, 160, 1.2], [560, 172, 1], [1580, 170, 1.2]], k, 3.4)
    return p
}

// ---------------------------------------------------------------- Industrial town
export function stadt() {
    const k = "#7d8287", soft = "#a7aeb0", rust = "#e9a98b"
    const p = start(44, "#e3e8e2", [[[[-20, 130], [600, 170], [1300, 110], [2180, 160]], "#f1ecd6"], [[[-20, 300], [900, 340], [1500, 290], [2180, 330]], "#fbe6b4"]])
    p.circle(980, 250, 104, "#fff6d8", `stroke="#d8c48e" stroke-width="3"`)
    for (const [x, y, w] of [[980, 232, 180], [1040, 262, 140], [910, 290, 150], [330, 96, 220], [1560, 92, 200], [1980, 160, 130], [120, 210, 100]]) { p.line([[x - w, y], [x, y - 5], [x + w, y + 3]], "#d5dbd8", 11, { smooth: true }); p.line([[x - w * 0.7, y + 9], [x + w * 0.6, y + 8]], soft, 2.2) }
    // Distant roofs
    let far = [[-20, 560]], x = -20
    while (x < 2180) { const w = p.r(34, 92), h = 560 - p.r(70, 175); if (p.rand() < 0.3) far.push([x, h], [x + w / 2, h - 24], [x + w, h]); else if (p.rand() < 0.2) far.push([x, h], [x + w * 0.4, h], [x + w * 0.4, h - 78], [x + w * 0.6, h - 78], [x + w * 0.6, h], [x + w, h]); else far.push([x, h], [x + w, h]); x += w }
    far.push([2180, 560])
    far = p.wobble(far, 1.6, 40)
    p.fill(far, "#cfdadb"); p.hatch(far, 90, 15, "#b3c1c4", 2, { min: 10, max: 50, keep: 0.42 }); p.line(far, soft, 2.6)
    // Power lines
    for (const [mx, my, h] of [[1130, 545, 175], [820, 545, 140]]) { M.place(p, M.mast, mx, my, h / 90, { ink: k, w: 2.4 }) }
    for (const dy of [0, 7]) { p.line([[838, 407 + dy], [960, 432 + dy], [1096, 372 + dy]], k, 2, { smooth: true }); p.line([[1168, 372 + dy], [1290, 412 + dy], [1420, 350 + dy]], k, 2, { smooth: true }) }
    // Left works
    M.place(p, M.coolingTower, 130, 556, 1.75, { ink: k, w: 3.4, a: "#e9ece6", b: "#c2d0d2" })
    M.place(p, M.coolingTower, 330, 560, 1.4, { ink: k, w: 3.4, a: "#e9ece6", b: "#c2d0d2" })
    M.place(p, M.chimney, 470, 560, 1.5, { ink: k, w: 3.2, h: 290 })
    M.place(p, M.chimney, 548, 560, 1.35, { ink: k, w: 3.2, h: 250 })
    M.place(p, M.chimney, 618, 560, 1.2, { ink: k, w: 3.2, h: 205 })
    // Stork's nest on the middle smokestack
    p.raw(`<g fill="#fffdf6" stroke="${k}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path fill="#e6cfa2" d="M522 214q26 14 52 0l-7 -13h-38z"/><path d="M547 200v-20M553 200v-20M530 176q10 -16 30 -9q4 -16 12 -22q8 -2 9 6l-6 8q-2 20 -20 22q-14 2 -25 -5z"/><path fill="#f3a38c" d="M581 150l21 6 -21 1z"/></g>`)
    M.place(p, M.sawHall, 590, 562, 1.32, { ink: k, w: 3.2, bays: 4, h: 58, wall: "#f3c5aa", roof: "#b5d2d1" })
    // Pipe bridge
    p.raw(`<g fill="none" stroke="${k}" stroke-width="3"><path fill="#a9cfcc" d="M735 470h210v13h-210z"/><path fill="#f3d58c" d="M735 487h210v9h-210z"/><path d="M770 496v66M762 562h16M850 496v66M842 562h16M930 496v66M770 530l80 -34M850 530l80 -34M790 470v13M870 470v13"/></g>`)
    // Middle: gasholder, water tower, ruin
    M.place(p, M.gasometer, 1020, 560, 1.2, { ink: k, w: 2.8, color: "#c5dcda" })
    M.place(p, M.waterTower, 1196, 560, 1.55, { ink: k, w: 3.2, color: "#a5d2cd", dark: "#8abcb8", roof: rust })
    M.place(p, M.brickBlock, 1330, 562, 1.3, { ink: k, w: 3.2, bw: 118, h: 150, nx: 5, ny: 5, jag: true, wall: "#f0b698" })
    p.fill([[1296, 382], [1308, 352], [1322, 372], [1340, 346], [1352, 384]], "#b9d6a0", { smooth: true })
    // Right: cranes and halls
    M.place(p, M.towerCrane, 1510, 562, 1.62, { ink: k, w: 2.9, h: 262, color: "#f6cd74", fill: "#fdedbf" })
    M.place(p, M.brickBlock, 1610, 562, 1.25, { ink: k, w: 3.2, bw: 74, h: 118, nx: 3, ny: 4, wall: "#e8c3a4" })
    M.place(p, M.chimney, 1690, 562, 1.4, { ink: k, w: 3.2, h: 236 })
    // Gantry crane
    p.raw(`<g fill="#f2a78e" stroke="${k}" stroke-width="3.200" stroke-linejoin="round" stroke-linecap="round"><path d="M1812 562L1842 318H1858L1838 562zM2042 562L2016 318H2000L2018 562z"/><path fill="none" d="M1828 440H2028M1835 380L2012 440M2020 380L1834 440"/><path d="M1760 318V298H2150V318z"/><path fill="none" d="M1760 318l20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20 20 20 20 -20M1880 298L1930 238 2130 298M1930 238V298M1930 238L1780 298"/><path fill="#fffaf0" d="M1902 318h50v34h-50z"/><path fill="none" d="M1914 352v54M1940 352v54"/><path fill="#a5d2cd" d="M1896 406h62v30h-62zM1896 416h62M1912 406v30M1928 406v30M1944 406v30"/></g>`.replace("3.200", "3.2"))
    M.place(p, M.sawHall, 2060, 566, 1.2, { ink: k, w: 3.2, bays: 3, h: 50, wall: "#f0cdb0", roof: "#b5d2d1" })
    // Railway embankment and wasteland
    const g = p.curve([[-20, 560], [700, 556], [1400, 566], [2180, 558]], 90, 2)
    p.fill(g.concat([[2180, 1040], [-20, 1040]]), "#e3e0c0"); p.ribbon(g, k, 4.5)
    for (let i = 0; i < 46; i++) { const gx = p.r(0, 2160), gy = yAt(g, gx) + p.r(-1, 60), s = p.r(8, 17); p.line([[gx - s * 0.5, gy - s], [gx, gy]], "#a7b088", 2.6); p.line([[gx, gy], [gx + 2, gy - s * 1.3]], "#a7b088", 2.6); p.line([[gx, gy], [gx + s * 0.6, gy - s * 0.8]], "#a7b088", 2.6) }
    p.line(p.wobble([[-20, 596], [2180, 600]], 1, 200), k, 3); p.line(p.wobble([[-20, 612], [2180, 616]], 1, 200), k, 3)
    for (let sx = 0; sx < 2160; sx += 34) p.line([[sx, 592], [sx - 7, 621]], soft, 5)
    p.birds([[760, 150, 1.3], [812, 128, 1], [720, 118, 0.9], [1240, 150, 1.1], [1290, 172, 0.9]], k, 3)
    return p
}

// ---------------------------------------------------------------- Hill country
function fields(p, top, x0, x1, depth, cols, rows, colors, ink, lean) {
    // Fields as cells between fan lines and contour lines
    const xs = [x0]; for (let i = 1; i < cols; i++) xs.push(x0 + (x1 - x0) * i / cols + p.n((x1 - x0) / cols * 0.24)); xs.push(x1)
    const ys = [0]; for (let j = 1; j <= rows; j++) ys.push(depth * Math.pow(j / rows, 1.35))
    const at = (u, v) => { const i = Math.min(cols - 1, Math.floor(u)), f = u - i, x = xs[i] + (xs[i + 1] - xs[i]) * f; return [x + lean * v * ((x - x0) / (x1 - x0) - 0.4), yAt(top, x) + v + 2] }
    let last = -1
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v0 = ys[j] + (j ? (p.table[i + j * 7] - 0.5) * 10 : 0), v1 = ys[j + 1], poly = []
        for (let q = 0; q <= 4; q++) poly.push(at(i + q / 4, v0))
        for (let q = 4; q >= 0; q--) poly.push(at(i + q / 4, v1))
        let c = Math.floor(p.r(0, colors.length)); if (c === last) c = (c + 1) % colors.length; last = c
        p.fill(poly, colors[c][0])
        const n = Math.round((xs[i + 1] - xs[i]) / 21), kind = p.rand()
        if (kind < 0.55) for (let q = 1; q < n; q++) p.line([at(i + q / n, v0 + 4), at(i + q / n, v1 - 3)], colors[c][1], 2.4, { smooth: true })
        else if (kind < 0.85) for (let v = v0 + 9; v < v1 - 3; v += 12) p.line([at(i + 0.04, v), at(i + 0.5, v + p.n(2)), at(i + 0.96, v)], colors[c][1], 2.4, { smooth: true })
        else for (let q = 0; q < n; q++) { const s = at(i + p.r(0.08, 0.92), p.r(v0 + 6, v1 - 4)); p.line([s, [s[0] + 5, s[1] - 5]], colors[c][1], 3) }
        p.line(poly, ink, 2.6, { closed: true })
    }
}
export const bush = (p, x, y, r, fill, ink, dark) => {
    const n = 7, pts = []
    for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n - 0.4; pts.push([x + Math.cos(a) * r * p.r(0.85, 1.12), y - r * 0.8 + Math.sin(a) * r * p.r(0.75, 1)]) }
    p.line([[x, y + 3], [x, y - r * 0.5]], ink, 3.4)
    let d = "", a = pts[0]; for (let i = 1; i <= n; i++) { const b = pts[i % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.6; d += `a${l.toFixed(1)} ${l.toFixed(1)} 0 0 1 ${(b[0] - a[0]).toFixed(1)} ${(b[1] - a[1]).toFixed(1)}`; a = b }
    const D = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}${d}z`
    p.raw(`<path fill="${fill}" stroke="${ink}" stroke-width="2.6" d="${D}"/>`)
    if (dark && r > 9) p.hatch([[x + r * 0.05, y - r * 1.3], [x + r * 0.75, y - r], [x + r * 0.6, y - r * 0.2], [x, y - r * 0.1]], 60, 6, dark, 2.2, { min: 4, max: 13, keep: 0.8, inset: 1 })
}
const poplar = (p, x, y, h, fill, ink) => p.raw(`<path fill="${fill}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" d="M${x.toFixed(0)} ${y.toFixed(0)}v${(-h * 0.15).toFixed(0)}q${(-h * 0.2).toFixed(0)} ${(-h * 0.2).toFixed(0)} ${(-h * 0.1).toFixed(0)} ${(-h * 0.5).toFixed(0)}q${(h * 0.03).toFixed(0)} ${(-h * 0.28).toFixed(0)} ${(h * 0.1).toFixed(0)} ${(-h * 0.35).toFixed(0)}q${(h * 0.09).toFixed(0)} ${(h * 0.1).toFixed(0)} ${(h * 0.11).toFixed(0)} ${(h * 0.38).toFixed(0)}q${(h * 0.07).toFixed(0)} ${(h * 0.3).toFixed(0)} ${(-h * 0.11).toFixed(0)} ${(h * 0.47).toFixed(0)}M${x.toFixed(0)} ${(y - h * 0.2).toFixed(0)}v${(-h * 0.4).toFixed(0)}"/>`)

export function huegel() {
    const k = "#6f8f78", soft = "#92b0b2", brown = "#8d8468"
    const p = start(58, "#bfe4f4", [[[[-20, 200], [600, 160], [1300, 230], [2180, 170]], "#d6eff6"], [[[-20, 340], [900, 300], [1500, 350], [2180, 310]], "#f0f7e4"]])
    p.cloud(330, 172, 460, 124, { fill: "#fff", shade: "#dcebf2", ink: "#8fb0c4", w: 3.4, lines: 7 })
    p.cloud(1400, 128, 380, 96, { fill: "#fff", shade: "#dcebf2", ink: "#8fb0c4", w: 3.4, lines: 6 })
    p.cloud(2010, 190, 320, 84, { fill: "#fff", shade: "#dcebf2", ink: "#8fb0c4", w: 3.2, lines: 5 })
    p.cloud(790, 96, 190, 44, { fill: "#fff", shade: "#dcebf2", ink: "#8fb0c4", w: 3, lines: 3, puff: 40 })
    // Blue distant hills
    const h0 = p.curve([[-20, 380], [240, 336], [520, 392], [840, 340], [1160, 398], [1500, 350], [1800, 388], [2180, 336]], 60, 2)
    p.fill(h0.concat([[2180, 700], [-20, 700]]), "#c3dfe0"); p.line(h0, soft, 3, { smooth: true })
    p.hatch(h0.concat([[2180, 460], [-20, 460]]), 64, 27, "#a9cccd", 2.2, { min: 10, max: 36, keep: 0.4 })
    for (let i = 0; i < 42; i++) { const x = p.r(0, 2160), y = yAt(h0, x); p.circle(x, y - 3, p.r(5, 9), "#aacfca") }
    // Middle hill on the left with village
    const palette = [["#dbedb4", "#b0cd86"], ["#fbe8a4", "#dcc06f"], ["#c3e2a4", "#98c07c"], ["#f3dca6", "#d2b173"], ["#e9f2c4", "#bdd192"], ["#d3e8ae", "#a6c785"]]
    const h1 = p.curve([[-20, 440], [260, 452], [560, 420], [900, 470], [1240, 512], [1560, 560]], 40, 2)
    p.fill(h1.concat([[1560, 1040], [-20, 1040]]), "#cbe6a6")
    fields(p, h1, -20, 1240, 190, 9, 3, palette, k, 0.5)
    p.ribbon(h1, k, 4.4)
    // Right mill hill
    const h2 = p.curve([[880, 660], [1080, 560], [1300, 462], [1530, 398], [1700, 392], [1900, 430], [2180, 470]], 40, 2)
    for (let i = 0; i < 9; i++) { const x = 1985 + i * 24; poplar(p, x, yAt(h2, x) + 5, p.r(76, 104), "#b5d8a4", k) }
    p.fill(h2.concat([[2180, 1040], [-20, 1040], [-20, 720], [700, 720]]), "#cbe6a6")
    fields(p, h2, 940, 2200, 230, 9, 3, palette, k, 0.4)
    p.ribbon(h2, k, 5)
    const way = [[1596, 398], [1570, 430], [1610, 462], [1540, 510], [1590, 560], [1490, 640]], way2 = [[1530, 640], [1632, 560], [1574, 510], [1640, 462], [1590, 430], [1606, 398]]
    p.fill(way.concat(way2), "#fff6dd", { smooth: true }); p.line(way, brown, 2.6, { smooth: true }); p.line(way2, brown, 2.6, { smooth: true })
    M.place(p, M.windmill, 1606, 402, 1.5, { ink: "#7c8a86", w: 3.2, turn: 24, s: 1.5 })
    M.place(p, M.windmill, 1862, 426, 0.86, { ink: "#7c8a86", w: 2.8, turn: 40, s: 0.86, cap: "#eec07e" })
    M.place(p, M.house, 1716, 398, 1, { ink: "#7c8a86", w: 2.8, wall: "#fff6df", roof: "#eea58d" })
    // Village
    const v = { ink: "#7c8a86", w: 2.8 }
    M.place(p, M.house, 430, 436, 0.95, Object.assign({ wall: "#fff6df", roof: "#eea58d" }, v))
    M.place(p, M.church, 548, 428, 1.12, Object.assign({ roof: "#ec9f86" }, v))
    M.place(p, M.house, 668, 440, 0.9, Object.assign({ wall: "#fdeec8", roof: "#e8b48c", flip: true }, v))
    M.place(p, M.house, 740, 452, 0.84, Object.assign({ wall: "#fff6df", roof: "#eea58d" }, v))
    M.place(p, M.house, 500, 452, 0.86, Object.assign({ wall: "#fbe3bd", roof: "#a9c4c6" }, v))
    for (const [x, y, r] of [[362, 448, 21], [392, 456, 15], [600, 446, 14], [706, 460, 13], [790, 462, 22], [824, 470, 15], [130, 456, 24], [168, 460, 17], [94, 458, 16]]) bush(p, x, y, r, "#b2d79a", k, "#8fbb80")
    for (let i = 0; i < 7; i++) { const x = 226 + i * 22; poplar(p, x, yAt(h1, x) + 4, p.r(50, 68), "#b5d8a4", k) }
    for (const [x, y, r] of [[1180, 545, 20], [1212, 528, 15], [1440, 432, 16], [1412, 440, 21], [1770, 420, 17], [1788, 560, 19], [2010, 560, 22], [330, 560, 20], [640, 560, 18]]) bush(p, x, y, r, "#b2d79a", k, "#8fbb80")
    const h3 = p.curve([[-20, 634], [420, 600], [900, 648], [1240, 622], [1500, 596], [1800, 634], [2180, 606]], 60, 2)
    p.fill(h3.concat([[2180, 1040], [-20, 1040]]), "#d3eab0"); p.ribbon(h3, k, 4.6)
    p.hatch(h3.concat([[2180, 680], [-20, 690]]), 14, 24, "#a9cc86", 2.6, { min: 8, max: 30, keep: 0.42 })
    for (const [x, y] of [[1290, 500], [1322, 508], [1268, 516], [1346, 492], [1360, 520]]) M.place(p, M.sheep, x, y, 1.25, { ink: "#7c8a86", w: 2.4 })
    M.place(p, M.balloon, 1082, 330, 1.34, { ink: "#83929a", w: 3.2 })
    M.place(p, M.balloon, 1790, 190, 0.5, { ink: "#83929a", w: 2.6, a: "#f7d27c", b: "#fffaf0", c: "#f3a48e" })
    p.birds([[900, 230, 1.1], [936, 212, 0.9], [866, 206, 0.8]], "#7f9aa8", 3)
    return p
}

// ---------------------------------------------------------------- Volcano
export function vulkan() {
    const k = "#97798a", soft = "#bd9fa8"
    const p = start(63, "#fbe9d6", [[[[-20, 170], [600, 210], [1300, 150], [2180, 200]], "#fcdcc4"], [[[-20, 350], [800, 310], [1500, 370], [2180, 320]], "#fbc9ac"]])
    p.circle(1790, 210, 78, "#fff0b8", `stroke="#dba06c" stroke-width="3"`); rays(p, 1790, 210, 92, 134, 22, "#e3ab7b", 3)
    // Ash column: darker at the back, light at the front, drifts to the upper right
    const A = { fill: "#e6d3d6", shade: "#d0b8c1", ink: k }, B = { fill: "#f0e2e1", shade: "#dac5cb", ink: k }, D = { fill: "#f8efec", shade: "#e2cfd3", ink: k }
    for (const [x, y, rx, ry, o] of [[1560, 40, 120, 34, A], [1420, 52, 130, 46, B], [1270, 40, 130, 54, A], [1330, 84, 96, 38, D], [1140, 74, 128, 60, B], [980, 58, 130, 64, A], [1050, 112, 92, 46, D], [860, 82, 112, 62, B], [930, 130, 84, 44, A], [780, 120, 78, 50, D], [850, 156, 66, 38, B], [772, 176, 52, 34, A], [800, 206, 46, 32, D]]) p.puff(x, y, rx, ry, o)
    p.raw(`<path fill="#fff2a8" stroke="#cf9a62" stroke-width="3" stroke-linejoin="round" d="M1100 134l-24 44 18 -4 -22 50 52 -64 -20 4 24 -32z"/><path fill="#fff2a8" stroke="#cf9a62" stroke-width="3" stroke-linejoin="round" d="M1392 112l-18 36 15 -3 -16 42 42 -54 -17 3 18 -24z"/>`)
    // Distant range
    p.range([[-40, 440], [100, 372, 1], [230, 430], [360, 400, 1], [500, 470], [1200, 460], [1330, 392, 1], [1450, 440], [1560, 400, 1], [1700, 450], [2010, 420], [2110, 372, 1], [2200, 430]],
        { base: 620, fill: "#eccabd", shade: "#d5a9a4", shadeOp: 0.7, ink: soft, w: 3.2, hatchGap: 14, hatchW: 1.7, spurs: 1, stride: 26, rough: 0.12 })
    // Right side cone with smoke plume
    p.line([[1902, 296], [1912, 262], [1890, 230], [1920, 190], [1960, 150], [2040, 122], [2150, 104]], "#ead9da", 34, { smooth: true })
    p.line([[1886, 296], [1896, 262], [1874, 228], [1904, 180], [1950, 134], [2036, 106], [2150, 88]], k, 2.6, { smooth: true }); p.line([[1918, 296], [1930, 264], [1908, 236], [1936, 200], [1974, 164], [2046, 138], [2150, 122]], k, 2.6, { smooth: true })
    const cone = p.fractal([[1610, 600], [1700, 510], [1790, 404], [1870, 298], [1892, 306], [1916, 302], [1934, 296], [2000, 390], [2090, 490], [2200, 566]], 0.05, 20)
    p.fill(cone.concat([[2200, 700], [1610, 700]]), "#dfb9b4")
    const cs = [[1934, 296], [2000, 390], [2090, 490], [2200, 566], [2200, 640], [2020, 640], [1980, 520], [1950, 450], [1960, 400], [1930, 350]]
    p.fill(cs, "#bf949c", { op: 0.6 }); p.hatch(cs, 52, 13, k, 2, { min: 16, max: 70, keep: 0.7 })
    p.line(p.wobble([[1850, 340], [1800, 440], [1770, 530]], 6, 30), k, 2.4); p.line(p.wobble([[1880, 350], [1862, 450], [1870, 540]], 6, 30), k, 2.4)
    p.ribbon(cone, k, 5)
    // Main volcano
    const v = p.fractal([[160, 660], [290, 560], [420, 474], [540, 372], [640, 262], [688, 212], [722, 226], [760, 218], [800, 232], [838, 214], [880, 206], [936, 282], [1020, 380], [1130, 470], [1270, 550], [1430, 640]], 0.045, 20)
    p.fill(v.concat([[1430, 760], [160, 760]]), "#d9aeb0")
    const vs = [[880, 206], [936, 282], [1020, 380], [1130, 470], [1270, 550], [1430, 640], [1430, 700], [1140, 700], [1080, 600], [1010, 540], [980, 450], [920, 400], [904, 320], [870, 270]]
    p.fill(vs, "#b1848f", { op: 0.5 }); p.hatch(vs, 48, 12, k, 2.2, { min: 18, max: 86, keep: 0.72 })
    for (const s of [[[650, 270], [600, 350], [612, 420], [540, 520]], [[560, 372], [480, 460], [470, 540]], [[690, 300], [660, 380], [676, 450]], [[430, 480], [360, 560]]]) {
        const w = p.wobble(s, 7, 26); p.fill(w.concat(s.slice().reverse().map((q, i) => [q[0] + (i && i < s.length - 1 ? 34 : 4), q[1] + 6])), "#b1848f", { op: 0.45 }); p.line(w, k, 2.8)
    }
    // Lava flows: bright core, strong rim, offset glowing veins
    const lava = (pts, w0, w1) => {
        const A = [], B = [], C = [], D = []
        pts.forEach((q, i) => { const t = i / (pts.length - 1), w = (w0 + (w1 - w0) * t) * p.r(0.75, 1.25); A.push([q[0] - w, q[1]]); B.unshift([q[0] + w, q[1]]); C.push([q[0] - w * 0.38, q[1]]); D.unshift([q[0] + w * 0.34, q[1]]) })
        p.fill(A.concat(B), "#ff9a62", { smooth: true }); p.fill(C.concat(D), "#ffdf7e", { smooth: true }); p.line(A, "#cf6f4c", 3, { smooth: true }); p.line(B, "#cf6f4c", 3, { smooth: true })
    }
    lava([[770, 226], [782, 270], [752, 320], [792, 372], [770, 430], [820, 486], [800, 545], [850, 610], [840, 680]], 15, 34)
    lava([[792, 372], [850, 420], [866, 470], [930, 520], [950, 580], [1010, 640]], 11, 22)
    lava([[728, 230], [706, 280], [716, 330], [668, 390], [650, 450], [590, 505], [580, 570], [520, 640]], 10, 24)
    p.fill([[684, 216], [722, 230], [760, 222], [800, 236], [842, 218], [882, 210], [846, 244], [790, 254], [728, 246]], "#ffb35e", { smooth: true })
    p.ribbon(v, k, 6, { gap: 0.04 })
    // Glowing chunks above the crater
    for (const [x, y, r] of [[700, 176, 7], [662, 140, 5], [716, 118, 6], [648, 190, 5], [940, 184, 6], [968, 214, 5], [622, 160, 4]]) p.circle(x, y, r, "#ff9a62", `stroke="#cf6f4c" stroke-width="2.4"`)
    // Basalt columns left and right
    const basalt = (x0, x1, y0, y1) => {
        let i = 0
        for (let x = x0; x < x1; i++) {
            const w = p.r(24, 34), t = (x - x0) / (x1 - x0), y = y0 + (y1 - y0) * t + p.n(20)
            p.raw(`<path fill="${i % 2 ? "#cfaab3" : "#dfc0c4"}" stroke="${k}" stroke-width="3" stroke-linejoin="round" d="M${x.toFixed(0)} 720V${y.toFixed(0)}l${(w * 0.3).toFixed(0)} -9h${(w * 0.45).toFixed(0)}l${(w * 0.25).toFixed(0)} 9V720zM${x.toFixed(0)} ${y.toFixed(0)}l${(w * 0.35).toFixed(0)} 8h${(w * 0.4).toFixed(0)}l${(w * 0.25).toFixed(0)} -8M${(x + w * 0.35).toFixed(0)} ${(y + 8).toFixed(0)}V720M${x.toFixed(0)} ${(y + p.r(50, 80)).toFixed(0)}l${(w * 0.35).toFixed(0)} 6M${(x + w * 0.35).toFixed(0)} ${(y + p.r(70, 130)).toFixed(0)}h${(w * 0.6).toFixed(0)}"/>`)
            x += w
        }
    }
    basalt(-14, 250, 400, 590); basalt(1470, 1650, 600, 545)
    // Foreground with lake of embers
    const g = p.curve([[-20, 610], [400, 640], [900, 606], [1400, 636], [2180, 600]], 80, 3)
    p.fill(g.concat([[2180, 1040], [-20, 1040]]), "#e6c8c3"); p.ribbon(g, k, 4.6)
    p.hatch(g.concat([[2180, 690], [-20, 690]]), 8, 22, "#c9a3a6", 2.4, { min: 14, max: 60, keep: 0.4 })
    // Charred trees
    for (const [x, y, h, f] of [[1330, 632, 116, 1], [1392, 636, 84, -1], [330, 636, 104, 1]]) p.raw(`<path fill="none" stroke="${k}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M${x} ${y}q${4 * f} ${-h * 0.4} ${-3 * f} ${-h * 0.6}l${7 * f} ${-h * 0.4}"/><path fill="none" stroke="${k}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M${x} ${y - h * 0.45}l${-24 * f} -20 -4 -20M${x - 24 * f} ${y - h * 0.45 - 20}l-15 -3M${x} ${y - h * 0.6}l${26 * f} -22 ${2 * f} -19M${x + 26 * f} ${y - h * 0.6 - 22}l14 -4M${x} ${y - h * 0.78}l${-13 * f} -17"/>`)
    p.birds([[1560, 250, 1.3], [1610, 226, 1], [1524, 220, 0.8]], k, 3.2)
    return p
}

// ---------------------------------------------------------------- Fjord
export function fjord() {
    const k = "#678695", soft = "#9ab3bd", moss = "#7ea38c"
    const p = start(77, "#d5e6ec", [[[[-20, 150], [700, 190], [1400, 130], [2180, 180]], "#e6eff0"], [[[-20, 330], [900, 290], [2180, 330]], "#fbeedd"]])
    p.circle(990, 186, 60, "#fff3c6", `stroke="#d9bf8c" stroke-width="3"`)
    for (const [x, y, w] of [[900, 100, 190], [1200, 134, 210], [1060, 200, 130], [940, 156, 90]]) { p.line([[x - w, y], [x, y - 6], [x + w, y + 3]], "#ffffff", 13, { smooth: true }); p.line([[x - w * 0.7, y + 10], [x + w * 0.6, y + 9]], soft, 2.4) }
    // Back: glacier mountain
    p.range([[560, 470], [760, 360], [880, 296, 1], [980, 352], [1092, 236, 1, 0.1], [1190, 326], [1290, 292, 1], [1430, 390], [1600, 470]],
        { base: 470, fill: "#dfe9ef", shade: "#b3c9d8", shadeOp: 0.75, snow: { line: 382, depth: 40, color: "#fff", step: 22 }, ink: soft, w: 3.4, hatchGap: 13, hatchW: 1.7, spurs: 2, stride: 28, rough: 0.12 })
    p.squeeze(300, 0.7)
    // Rock face: vertical edge to the water, terraces, moss roof
    const wall = (ctrl, o) => {
        const s = p.fractal(ctrl, 0.07, 22), poly = s.concat(o.close)
        p.fill(poly, o.fill)
        for (const f of o.faces) { p.fill(p.wobble(f, 5, 46, true), o.shade, { op: 0.6 }); p.hatch(f, o.deg, 13, o.ink, 2, { min: 18, max: 90, keep: 0.62 }) }
        if (o.moss) { const w = o.moss.map((q, i) => q); p.fill(w, o.green, { smooth: false }) }
        for (const l of o.ledges || []) p.line(p.wobble(l, 5, 30), o.ink, 2.6)
        p.ribbon(s, o.ink, o.w)
        return s
    }
    const mid = { fill: "#c2d3dc", shade: "#9cb6c4", ink: "#86a2b0", w: 4, deg: 80 }
    wall([[420, 250], [560, 262], [650, 300], [700, 372], [780, 402], [818, 470], [850, 520]], Object.assign({ close: [[420, 520]], faces: [[[650, 302], [700, 372], [780, 402], [818, 470], [846, 518], [740, 518], [700, 440], [640, 380]]], ledges: [[[480, 320], [600, 350]], [[500, 400], [640, 430]]] }, mid))
    wall([[1330, 520], [1364, 440], [1440, 402], [1476, 316], [1560, 262], [1680, 250], [1760, 230]], Object.assign({ close: [[1760, 520]], faces: [[[1364, 442], [1440, 404], [1476, 318], [1530, 290], [1520, 400], [1460, 470], [1450, 518], [1336, 518]]], ledges: [[[1560, 330], [1680, 350]], [[1540, 420], [1660, 440]]] }, mid))
    // Water
    const sea = p.curve([[-20, 520], [1080, 518], [2180, 520]], 200, 1)
    p.fill(sea.concat([[2180, 1040], [-20, 1040]]), "#b3dbe2"); p.line([[700, 519], [1480, 519]], k, 3)
    for (let i = 0; i < 9; i++) { const l = 150 - i * 12; p.line([[1090 - l + p.n(20), 530 + i * 13], [1090 + l + p.n(20), 530 + i * 13]], "#dff1f1", 5) }
    // Front walls
    const front = { fill: "#a9bfca", shade: "#7f9dac", ink: k, w: 6, deg: 82, green: "#bcd8ac" }
    const L = wall([[-20, 74], [110, 92], [230, 80], [330, 124], [372, 210], [420, 232], [448, 330], [520, 360], [548, 440], [600, 474], [640, 556]], Object.assign({
        close: [[640, 604], [-20, 620]],
        faces: [[[330, 126], [372, 210], [420, 232], [448, 330], [520, 360], [548, 440], [600, 474], [634, 556], [480, 560], [470, 470], [400, 410], [390, 320], [330, 270], [340, 200]], [[60, 170], [130, 200], [120, 330], [170, 420], [110, 540], [30, 520], [60, 400], [20, 280]]],
        ledges: [[[150, 220], [250, 240], [300, 232]], [[180, 330], [290, 350], [370, 340]], [[210, 440], [330, 452], [440, 446]], [[10, 220], [60, 226]], [[200, 160], [280, 178]]],
        moss: [[-20, 74], [110, 92], [230, 80], [330, 124], [352, 166], [318, 160], [300, 178], [262, 142], [220, 158], [180, 124], [130, 146], [90, 120], [40, 142], [-20, 112]]
    }, front))
    const R = wall([[1520, 560], [1548, 470], [1600, 440], [1622, 340], [1700, 306], [1722, 206], [1790, 150], [1880, 108], [1990, 124], [2090, 84], [2190, 96]], Object.assign({
        close: [[2190, 584], [1900, 580], [1700, 572], [1512, 566]],
        faces: [[[1524, 558], [1548, 470], [1600, 440], [1622, 340], [1700, 306], [1722, 206], [1770, 172], [1772, 280], [1716, 370], [1690, 470], [1640, 520], [1630, 558]], [[2010, 160], [2070, 190], [2060, 300], [2110, 400], [2080, 540], [1980, 550], [2010, 420], [1970, 300]]],
        ledges: [[[1800, 230], [1880, 246], [1950, 236]], [[1790, 340], [1870, 356]], [[1760, 440], [1840, 456], [1930, 446]], [[2090, 240], [2160, 250]], [[2110, 340], [2170, 346]]],
        moss: [[1760, 174], [1790, 150], [1880, 108], [1990, 124], [2090, 84], [2190, 96], [2190, 134], [2130, 128], [2084, 150], [2030, 146], [1990, 172], [1940, 148], [1890, 164], [1850, 146], [1810, 180]]
    }, front))
    // Waterfalls
    const fall = (pts, w) => { const a = pts.map((q, i) => [q[0] - w * (0.6 + i * 0.12), q[1]]), b = pts.map((q, i) => [q[0] + w * (0.6 + i * 0.12), q[1]]).reverse(); p.fill(a.concat(b), "#ffffff"); p.line(a, k, 2.6, { smooth: true }); p.line(b, k, 2.6, { smooth: true }); for (let i = 0; i < 6; i++) { const t = p.r(-0.4, 0.4) * w, j = Math.floor(p.r(0, pts.length - 1)), q = pts[j], e = pts[j + 1]; p.line([[q[0] + t, q[1] + 8], [(q[0] + e[0]) / 2 + t, (q[1] + e[1]) / 2 + 8]], "#a9cdda", 2.4) } }
    p.ribbon(p.wobble([[1504, 566], [1700, 573], [1900, 581], [2180, 585]], 2, 40), k, 5)
    fall([[1866, 118], [1862, 180], [1872, 260], [1864, 330], [1876, 410], [1866, 480], [1870, 552]], 15)
    fall([[262, 118], [266, 190], [256, 250], [266, 320], [256, 420], [264, 500], [260, 548]], 10)
    p.fill([[226, 556], [240, 534], [260, 526], [280, 536], [296, 556]], "#ffffff", { smooth: true }); p.line([[228, 552], [242, 535], [260, 528], [280, 537], [294, 552]], k, 2.6, { smooth: true })
    p.fill([[1816, 562], [1830, 536], [1852, 544], [1868, 526], [1888, 544], [1908, 536], [1924, 562]], "#ffffff", { smooth: true }); p.line([[1816, 560], [1830, 538], [1852, 545], [1868, 528], [1888, 545], [1908, 538], [1924, 560]], k, 2.6, { smooth: true })
    // Firs on the edges
    p.forest(row(p, L, 10, 320, 26, 34, 60), "#a7cba9", moss, 2.2, "#8db79a"); p.forest(row(p, R, 1900, 2160, 27, 34, 58), "#a7cba9", moss, 2.2, "#8db79a")
    p.forest([[452, 368, 40], [480, 372, 52], [506, 376, 38], [1640, 338, 42], [1668, 330, 54], [560, 470, 40], [1566, 470, 42]], "#a7cba9", moss, 2.2, "#8db79a")
    // Shore with village
    const shore = p.curve([[-20, 548], [240, 540], [480, 548], [760, 566], [900, 588]], 50, 2)
    p.fill(shore.concat([[840, 604], [500, 640], [-20, 660]]), "#cbe0b0"); p.ribbon(shore, moss, 4)
    const red = "#f29d88", vv = { ink: k, w: 2.8 }
    p.forest([[40, 550, 64], [74, 548, 80], [108, 550, 58], [300, 546, 60], [330, 548, 74]], "#a7cba9", moss, 2.2, "#8db79a")
    // Stave church
    p.raw(`<g transform="translate(208 477) scale(1.25)" fill="#dcb893" stroke="${k}" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round"><path d="M-38 0V-22H38V0z"/><path fill="#b99c8c" d="M-46 -19L-27 -44H27L46 -19z"/><path d="M-22 -44V-58H22V-44z"/><path fill="#b99c8c" d="M-31 -55L-3 -98H3L31 -55z"/><path d="M-8 -90V-108H8V-90z"/><path fill="#b99c8c" d="M-12 -106L0 -152L12 -106z"/><path fill="none" d="M0 -152V-166M-5 -161H5M-31 -55q-8 0 -10 -9M31 -55q8 0 10 -9M-46 -19q-8 0 -10 -8M46 -19q8 0 10 -8M-3 -98q-9 1 -11 -7M3 -98q9 1 11 -7M-25 -22V0M-13 -22V0M13 -22V0M25 -22V0M-22 -66H22M-15 -77H15M-9 -87H9M-31 -36H31M-39 -28H39M-7 -120H7M-14 -52h5M9 -52h5"/><path fill="#8f7a70" d="M-6 0V-12q6 -9 12 0V0z"/></g>`.replace("2.300", "2.3"))
    M.place(p, M.house, 404, 556, 1.02, Object.assign({ wall: red }, vv)); M.place(p, M.house, 486, 562, 1.1, Object.assign({ wall: "#ffdc8f", flip: true }, vv)); M.place(p, M.house, 574, 568, 1.06, Object.assign({ wall: red }, vv)); M.place(p, M.house, 656, 576, 0.98, Object.assign({ wall: "#fffaf0" }, vv)); M.place(p, M.house, 736, 584, 1.04, Object.assign({ wall: red, flip: true }, vv))
    p.raw(`<g fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round"><path fill="#e3cda6" d="M770 499h110v7h-110z"/><path d="M784 506v22M812 506v24M840 506v24M868 506v22"/></g>`)
    p.raw(`<path fill="#fff6dd" stroke="${k}" stroke-width="2.8" stroke-linejoin="round" d="M896 540q28 12 62 -4l-8 20h-46zM926 536v-56l24 42h-24"/>`)
    // Ship
    M.place(p, M.steamer, 1190, 606, 1.3, { ink: k, w: 3.2, hull: "#7fa8ba" })
    p.fill([[1066, 611], [1330, 611], [1300, 629], [1240, 624], [1200, 640], [1110, 629]], "#8fbccb"); p.ripples(1040, 1360, 616, 650, 12, "#6f9eb0", 2.8, { len: 40 })
    p.cloud(1230, 366, 150, 34, { fill: "#fff", ink: soft, w: 2.8, lines: 2, puff: 34 }); p.cloud(1326, 336, 120, 28, { fill: "#fff", ink: soft, w: 2.8, lines: 2, puff: 30 })
    p.ripples(920, 1020, 528, 640, 12, "#86b7c4", 2.6, { len: 26 }); p.ripples(1390, 1480, 528, 640, 14, "#86b7c4", 2.6, { len: 26 }); p.ripples(700, 2160, 640, 720, 34, "#86b7c4", 2.6, { len: 36 }); p.ripples(1540, 2160, 598, 650, 22, "#86b7c4", 2.6, { len: 34 })
    p.birds([[900, 372, 1.3], [950, 348, 1.1], [1400, 236, 1.2], [1446, 214, 0.9], [860, 420, 0.9]], k, 3)
    return p
}

// ---------------------------------------------------------------- Moon
export function mond() {
    const k = "#7c83a8", soft = "#a5abc8"
    const p = start(86, "#ccd6ec", [[[[-20, 170], [700, 230], [1400, 150], [2180, 210]], "#d9e0f1"], [[[-20, 340], [900, 380], [1500, 330], [2180, 370]], "#e7e6f3"]])
    // Milky Way of ink dots and ink stars
    for (let i = 0; i < 150; i++) { const x = p.r(700, 2200), y = 330 - (x - 700) * 0.2 + p.n(70) * p.rand(); p.circle(x, y, p.r(1.6, 3.6), soft) }
    for (const [x, y, r] of [[80, 80, 20], [240, 190, 12], [330, 60, 14], [160, 330, 13], [980, 90, 22], [1110, 210, 12], [1240, 70, 14], [1080, 330, 16], [1600, 110, 24], [1720, 60, 13], [1850, 220, 17], [1990, 90, 21], [2100, 270, 14], [2090, 50, 10], [900, 330, 13], [1200, 370, 10], [1420, 380, 12], [60, 210, 9]]) sparkle(p, x, y, r, k)
    // Earth, half behind the horizon
    const ex = 560, ey = 330, R = 238
    p.circle(ex, ey, R + 24, "#eaf3f7"); p.circle(ex, ey, R, "#a6dcea")
    const land = (pts, f = "#c5e2a2") => { const s = p.fractal(pts.concat([pts[0]]).map(q => [ex + q[0] * R, ey + q[1] * R]), 0.13, 11); p.fill(s, f); p.line(s, "#7fae9a", 3, { closed: true }) }
    land([[-0.28, -0.32], [-0.1, -0.38], [0.08, -0.36], [0.12, -0.3], [0.3, -0.31], [0.38, -0.18], [0.47, -0.02], [0.63, -0.02], [0.47, 0.2], [0.44, 0.34], [0.35, 0.5], [0.2, 0.68], [0.1, 0.67], [0.03, 0.46], [0.03, 0.26], [-0.05, 0.13], [-0.2, 0.11], [-0.36, 0.06], [-0.48, -0.09], [-0.42, -0.22]])
    land([[0.37, -0.31], [0.52, -0.33], [0.7, -0.17], [0.57, -0.06], [0.48, -0.09]])
    land([[-0.3, -0.44], [-0.28, -0.53], [-0.12, -0.56], [-0.06, -0.66], [0.08, -0.7], [0.02, -0.82], [0.18, -0.92], [0.33, -0.86], [0.3, -0.74], [0.52, -0.7], [0.7, -0.56], [0.8, -0.36], [0.68, -0.33], [0.54, -0.42], [0.36, -0.42], [0.22, -0.47], [0.18, -0.4], [0.12, -0.5], [0.06, -0.42], [0, -0.51], [-0.14, -0.44]])
    land([[-0.24, -0.62], [-0.18, -0.74], [-0.13, -0.62]]); land([[0.55, 0.28], [0.6, 0.38], [0.54, 0.5], [0.5, 0.42]])
    land([[-0.95, 0.12], [-0.8, 0.12], [-0.68, 0.24], [-0.72, 0.4], [-0.84, 0.48], [-0.88, 0.4]])
    p.hatch([[ex + 20, ey - 40], [ex + 100, ey - 30], [ex + 90, ey + 90], [ex + 40, ey + 140], [ex + 20, ey + 40]], 62, 12, "#9cc48a", 2.4, { min: 8, max: 34, keep: 0.6 })
    for (const d of ["M356 262q60 -22 110 0t100 -8q-30 26 -80 20t-130 -12z", "M560 214q50 -20 100 -4t104 26q-50 10 -100 -6t-104 -16z", "M400 402q70 -16 120 6t140 -4q-60 30 -130 20t-130 -22z", "M640 392q60 -20 120 -26q-40 34 -120 26z"]) p.raw(`<path fill="#ffffff" stroke="#8fb6cc" stroke-width="2.6" d="${d}"/>`)
    const night = []
    for (let i = 0; i <= 20; i++) { const a = -Math.PI * 0.42 + Math.PI * 0.95 * i / 20; night.push([ex + Math.cos(a) * R, ey + Math.sin(a) * R]) }
    for (let i = 20; i >= 0; i--) { const a = -Math.PI * 0.42 + Math.PI * 0.95 * i / 20; night.push([ex - 46 + Math.cos(a) * R * 0.92, ey + 18 + Math.sin(a) * R * 0.93]) }
    p.fill(night, "#7f9cc6", { op: 0.5 }); p.hatch(night, 40, 11, k, 2.4, { min: 14, max: 60, keep: 0.75 })
    p.circle(ex, ey, R, "none", `stroke="${k}" stroke-width="5"`)
    // Comet
    p.raw(`<path fill="#fff6d2" stroke="${k}" stroke-width="2.8" stroke-linejoin="round" d="M1262 236q-15 6 -21 -8q-3 -15 12 -19l176 -78 -132 76 150 -34z"/>`)
    // Horizon: gentle mountains and ring walls
    p.range([[-40, 520], [100, 446, 1, 0.3], [260, 500], [420, 520], [760, 520], [900, 452, 1, 0.3], [1040, 492], [1190, 430, 1, 0.3], [1340, 496], [1640, 520], [1800, 440, 1, 0.3], [1930, 480], [2060, 424, 1, 0.3], [2200, 490]],
        { base: 640, fill: "#eeead9", shade: "#b9b6c9", shadeOp: 0.7, ink: "#9a9cb4", w: 4, hatchGap: 13, hatchW: 1.8, spurs: 1, stride: 32, rough: 0.07, min: 26 })
    const g = p.curve([[-20, 532], [300, 520], [640, 536], [1000, 512], [1400, 530], [1800, 508], [2180, 528]], 70, 2)
    p.fill(g.concat([[2180, 1040], [-20, 1040]]), "#f6f2de"); p.ribbon(g, "#8f91ad", 5)
    const crater = (x, y, rx, ry) => {
        p.raw(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffdf0" stroke="#8f91ad" stroke-width="3.4"/>`)
        const inn = [], n = 14
        for (let i = 0; i <= n; i++) { const a = Math.PI * (0.95 + 1.1 * i / n); inn.push([x + Math.cos(a) * rx * 0.9, y + 1 + Math.sin(a) * ry * 0.84]) }
        for (let i = n; i >= 0; i--) { const a = Math.PI * (0.95 + 1.1 * i / n); inn.push([x + 8 + Math.cos(a) * rx * 0.7, y + ry * 0.32 + Math.sin(a) * ry * 0.62]) }
        p.fill(inn, "#bfbccf"); p.hatch(inn, 90, 10, "#8f91ad", 2, { min: 5, max: 26, keep: 0.8, inset: 1 })
        for (let i = 0; i < 6; i++) { const a = p.r(0, Math.PI), q = p.r(1.08, 1.25); p.line([[x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q], [x + Math.cos(a) * rx * (q + 0.16), y + Math.sin(a) * ry * (q + 0.3)]], "#a9a9bd", 2.4) }
    }
    crater(250, 566, 120, 24); crater(880, 574, 92, 19); crater(1210, 552, 60, 11); crater(2010, 566, 104, 21); crater(560, 610, 80, 17); crater(1700, 622, 130, 26); crater(1100, 640, 110, 22)
    // Lander, rover, flag
    M.place(p, M.lander, 1560, 556, 2.1, { ink: k, w: 3.6 })
    M.place(p, M.rover, 1318, 566, 1.12, { ink: k, w: 3 })
    p.line([[1392, 580], [1410, 584], [1440, 580]], soft, 3, { smooth: true })
    for (let i = 0; i < 14; i++) { const x = 1376 + i * 9; p.line([[x, 566 + (i % 2) * 7], [x + 4, 566 + (i % 2) * 7]], soft, 3.4) }
    p.raw(`<g stroke="${k}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path fill="none" d="M1762 552V430h62"/><path fill="#ffb79a" d="M1764 434h58l-4 18 5 20h-59z"/></g>`)
    // Astronaut
    p.raw(`<g transform="translate(1700 560) scale(1.15)" fill="#fffef8" stroke="${k}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"><path fill="#ffd98a" d="M-19 -50h10v24h-10z"/><path d="M-9 0h-8l2 -26v-22q9 -7 20 0l1 22 3 26h-9l-3 -22z"/><path d="M4 -46l16 -12 5 6 -17 17zM-12 -44l-6 20 7 3 6 -16z"/><circle cx="-3" cy="-59" r="12"/><path fill="#9ec7dc" d="M-3 -66q12 0 11 8q-2 6 -11 5q-5 -6 0 -13z"/></g>`)
    for (let i = 0; i < 40; i++) { const x = p.r(0, 2160), y = p.r(560, 720), l = p.r(6, 22); p.line([[x, y], [x + l, y + p.n(2)]], "#c3c0cf", 3) }
    return p
}

export const SCENES = { alpen, arktis, wueste, stadt, huegel, vulkan, fjord, mond }
