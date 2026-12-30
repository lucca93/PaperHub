// Selection images (480 × 300) with trees, barrels and other extras (96 × 128, foot centred at the bottom).
import { Pen, mix, yAt, polyD } from "./landschaften-tusche.mjs"
import * as M from "./landschaften-motive.mjs"
import { PALETTES, INK } from "../../modules/ch.paperhub.panzerschlacht/parts/palette.mjs"

// ================================================================ Extras
const p = (d, fill, extra = "") => `<path d="${d}"${fill ? ` fill="${fill}"` : ""}${extra ? " " + extra : ""}/>`
const flat = 'stroke="none"', thin = 'stroke-width="2.4"'

function fir(green, dark, snow) {
    let s = p("M42 128V108H54V128z", "#8a5a34") + p("M46 124v-8M50 126v-6", "", thin)
    const tiers = [[112, 80, 36], [90, 54, 29], [64, 28, 22], [40, 4, 14]]
    for (const [y, top, w] of tiers) {
        s += p(`M48 ${top}L${48 + w * 0.55} ${y - 13}L${48 + w * 0.42} ${y - 12}L${48 + w} ${y}L${48 + w * 0.5} ${y - 2}L${48 + w * 0.3} ${y + 4}L48 ${y - 1}L${48 - w * 0.34} ${y + 4}L${48 - w * 0.52} ${y - 2}L${48 - w} ${y + 1}L${48 - w * 0.44} ${y - 12}L${48 - w * 0.57} ${y - 13}z`, green)
        s += p(`M50 ${top + 8}L${48 + w * 0.42} ${y - 13}L${48 + w * 0.76} ${y - 3}L${48 + w * 0.3} ${y - 1}L52 ${y - 6}z`, dark, flat)
        if (snow) s += p(`M48 ${top + 1}L${48 + w * 0.5} ${y - 15}L${48 + w * 0.25} ${y - 18}L${48 + w * 0.1} ${y - 10}L${48 - w * 0.12} ${y - 17}L${48 - w * 0.36} ${y - 9}L${48 - w * 0.52} ${y - 15}z`, "#ffffff", thin)
        else s += p(`M${48 - w * 0.4} ${y - 7}l5 -4M${48 - w * 0.12} ${y - 9}l4 -6`, "", thin)
    }
    return s
}
const DECOR_BODY = {
    tanne: () => fir("#3f9a52", "#22694a"),
    "tanne-schnee": () => fir("#4f9a86", "#2b6a68", true),
    eisblock: () => p("M8 126L14 92L30 66L44 82L52 50L70 38L82 74L90 126z", "#bfe9f4") + p("M70 38L82 74L90 126H66L62 84z", "#5cb0cc", flat) + p("M30 66L44 82L40 126H24L22 96z", "#ffffff", flat) + p("M52 50L62 84L66 126M70 38L62 84M30 66L22 96L24 126M44 82L40 126M22 96L14 92") + p("M8 126L14 92L30 66L44 82L52 50L70 38L82 74L90 126z") + p("M74 92l4 14M71 104l4 14M54 96v16M33 96v12M17 104l-2 12", "", thin),
    kaktus: () => p("M40 128V28Q40 14 49 14Q58 14 58 28V74H66Q70 74 70 68V52Q70 43 78 43Q86 43 86 52V74Q86 91 69 91H58V128z", "#4fa85a") + p("M40 104H29Q11 104 11 87V68Q11 59 19 59Q27 59 27 68V82Q27 87 31 87H40", "#4fa85a") + p("M51 15Q58 17 58 28V128H51z", "#2f7a4c", flat) + p("M79 43.500Q86 44 86 52V74Q86 91 69 91H58V84H66Q79 83 79 72z", "#2f7a4c", flat).replace("43.500", "43.5") + p("M40 128V28Q40 14 49 14Q58 14 58 28V74H66Q70 74 70 68V52Q70 43 78 43Q86 43 86 52V74Q86 91 69 91H58V128M40 104H29Q11 104 11 87V68Q11 59 19 59Q27 59 27 68V82Q27 87 31 87H40") + p("M46 26v14M46 50v16M46 76v14M46 100v16M52 38v12M52 62v10M52 96v14M18 70v12M79 54v14M36 34l-5 -2M36 62l-5 -2M61 46l5 -3M61 106l5 -2", "", thin) + p("M42 14q-3 -9 4 -8q3 -6 7 0q7 -1 3 8q-7 4 -14 0z", "#f2607a", thin),
    laterne: () => p("M36 128V118H60V128z", "#5d6a74") + p("M44 118V34H52V118z", "#5d6a74") + p("M40 104H56V112H40zM42 62H54V68H42z", "#8a98a2") + p("M48 34V22Q48 10 62 10Q72 10 72 18") + p("M60 20H84L90 46H54z", "#ffd45e") + p("M56 20H88L82 10H62z", "#3f8f8c") + p("M72 20V46M54 46H90", "", thin) + p("M48 96v-20M48 58v-16", "", thin) + p("M60 56l-6 12M72 56v14M84 56l6 12", "", `stroke="#d99a1e" ${thin}`),
    fass: () => p("M20 52Q16 88 20 122Q48 132 76 122Q80 88 76 52z", "#d9583c") + p("M58 50Q62 90 58 128Q70 126 76 122Q80 88 76 52z", "#98331f", flat) + p("M18 76Q48 86 78 76V96Q48 106 18 96z", "#ffd45e") + `<ellipse cx="48" cy="52" rx="28" ry="9" fill="#ef8a68"/>` + p("M20 52Q16 88 20 122Q48 132 76 122Q80 88 76 52M19 66Q48 76 77 66M19 108Q48 118 77 108") + `<ellipse cx="58" cy="52" rx="5" ry="2.500" fill="${INK}" stroke="none"/>`.replace("2.500", "2.5") + p("M48 81l-9 15h18zM48 86v5", "#fff6dc", thin) + p("M26 116v5M34 118v5M26 58v5", "", thin),
    baum: () => p("M40 128Q44 106 41 86L28 72L34 68L44 78L46 60H53L54 80L66 66L71 71L56 90Q54 108 60 128z", "#96653c") + p("M24 78A17 17 0 0 1 12 52A18 18 0 0 1 24 26A20 20 0 0 1 54 12A20 20 0 0 1 80 30A17 17 0 0 1 86 58A17 17 0 0 1 70 80A15 15 0 0 1 48 78A15 15 0 0 1 24 78z", "#6cbb44") + p("M86 58A17 17 0 0 1 70 80A15 15 0 0 1 48 78A15 15 0 0 1 26 79Q44 66 60 66Q80 56 80 30A17 17 0 0 1 86 58z", "#3f8a3c", flat) + p("M24 78A17 17 0 0 1 12 52A18 18 0 0 1 24 26A20 20 0 0 1 54 12A20 20 0 0 1 80 30A17 17 0 0 1 86 58A17 17 0 0 1 70 80A15 15 0 0 1 48 78A15 15 0 0 1 24 78z") + p("M24 44a10 10 0 0 1 14 -8M44 26a10 10 0 0 1 15 -2M30 62a9 9 0 0 1 12 -6M56 46a10 10 0 0 1 14 -3M60 64a8 8 0 0 1 11 -4M48 122v-12M52 118v-10", "", thin),
    busch: () => `<g transform="translate(2.5 7.6) scale(.94)">` + p("M15 126A15 15 0 0 1 13 99A17 17 0 0 1 28 80A19 19 0 0 1 58 74A17 17 0 0 1 80 92A17 17 0 0 1 82 126z", "#7cc043") + p("M82 126A16 16 0 0 0 80 92Q78 112 60 114Q38 112 26 126z", "#4a9238", flat) + p("M15 126A15 15 0 0 1 13 99A17 17 0 0 1 28 80A19 19 0 0 1 58 74A17 17 0 0 1 80 92A17 17 0 0 1 82 126z") + p("M20 108a9 9 0 0 1 12 -8M40 94a9 9 0 0 1 13 -4M60 104a9 9 0 0 1 12 -5", "", thin) + [[24, 94], [46, 84], [68, 92], [38, 110], [56, 116]].map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="3.4" fill="#e8503c" stroke="none"/>`).join("") + "</g>",
    heuballen: () => p("M34 74H66Q88 76 88 100Q88 126 66 127H34z", "#e2ad3e") + p("M34 116H84Q78 126 66 127H34z", "#b57f26", flat) + `<ellipse cx="34" cy="100.500" rx="25" ry="26.500" fill="#fbd873"/>`.replace(/\.500/g, ".5") + p("M34 100q-5 -5 1 -8q10 -2 10 8q0 12 -12 12q-14 -1 -14 -13q1 -16 17 -16q18 2 18 19q-1 17 -18 19") + p("M66 74Q88 76 88 100Q88 126 66 127M34 74H66M34 127H66") + p("M62 82h14M60 92h20M64 104h18M60 114h16M12 126h-6M90 126h5M50 74l3 -5M66 74l5 -4", "", thin),
    aschebaum: () => p("M38 128Q44 104 41 80L24 60L10 58L12 53L26 54L22 36L27 35L33 54L43 66L42 40L34 22L39 20L46 36L52 14L57 16L51 44L52 62L64 48L62 32L67 31L70 44L84 32L87 36L72 52L55 76Q54 108 62 128z", "#6a5a66") + p("M51 70L55 76Q54 108 62 128H53Q48 100 51 70zM52 62L64 48L70 44L74 48L55 74z", "#3f3444", flat) + p("M38 128Q44 104 41 80L24 60L10 58L12 53L26 54L22 36L27 35L33 54L43 66L42 40L34 22L39 20L46 36L52 14L57 16L51 44L52 62L64 48L62 32L67 31L70 44L84 32L87 36L72 52L55 76Q54 108 62 128z") + p("M46 118v-14M47 96v-12M44 72l3 6M52 120l-2 -10", "", thin) + `<circle cx="47" cy="90" r="3.600" fill="#ff7a2e" stroke="none"/><circle cx="51" cy="112" r="3" fill="#ffb13e" stroke="none"/>`.replace("3.600", "3.6"),
    birke: () => p("M43 128L45 40H53L56 128z", "#fdfaf0") + p("M50 128L51 60H54L56 128z", "#c9c6bc", flat) + p("M43 128L45 40H53L56 128") + p("M44 116h6M55 106h-5M44 94h5M54 84h-5M45 74h5M53 64h-4", "", 'stroke-width="4"') + p("M30 74A14 14 0 0 1 22 50A15 15 0 0 1 30 26A17 17 0 0 1 52 8A17 17 0 0 1 72 28A15 15 0 0 1 76 54A14 14 0 0 1 64 72A12 12 0 0 1 48 66A12 12 0 0 1 30 74z", "#b6d84a") + p("M76 54A14 14 0 0 1 64 72A12 12 0 0 1 48 66Q66 58 72 28A15 15 0 0 1 76 54z", "#7fae32", flat) + p("M30 74A14 14 0 0 1 22 50A15 15 0 0 1 30 26A17 17 0 0 1 52 8A17 17 0 0 1 72 28A15 15 0 0 1 76 54A14 14 0 0 1 64 72A12 12 0 0 1 48 66A12 12 0 0 1 30 74z") + p("M34 40l5 4M46 24l5 4M58 38l5 4M36 58l5 4M54 54l5 4M64 26l3 4M46 42l4 4", "", thin),
    mondstein: () => p("M6 127Q4 106 18 92L36 78L58 80L78 92Q94 108 90 127z", "#b3b1c6") + p("M58 80L78 92Q94 108 90 127H56L66 108z", "#74728e", flat) + p("M18 92L36 78L58 80L46 94z", "#e6e4ee", flat) + p("M6 127Q4 106 18 92L36 78L58 80L78 92Q94 108 90 127zM18 92L46 94L58 80M46 94L66 108L56 127M66 108L82 98") + `<ellipse cx="29" cy="110" rx="8" ry="6" fill="#8d8ba6"/><ellipse cx="46" cy="118" rx="4" ry="3" fill="#8d8ba6"/>` + p("M72 114l5 8M78 108l5 9M14 116l2 6", "", thin),
    flagge: () => p("M28 128V12") + `<circle cx="28" cy="10" r="5" fill="#ffd45e"/>` + p("M30 18Q46 10 60 18T90 18L82 36L90 54Q74 62 60 54T30 56z", "#f08a3c") + p("M30 42Q46 34 60 42T86 44L90 54Q74 62 60 54T30 56z", "#b9561c", flat) + p("M30 18Q46 10 60 18T90 18L82 36L90 54Q74 62 60 54T30 56z") + p("M44 24v10M58 26v12M72 26v8", "", thin) + p("M12 128Q18 114 28 118Q38 112 46 128z", "#c9c6d6")
}
const inked = (body, w = 4) => `<g fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`

// ================================================================ Selection images
const W = 480, H = 300
export function open(seed, base, bands) {
    const a = new Pen(W, H, seed); a.coarse = 70
    a.raw(`<rect width="${W}" height="${H}" fill="${base}"/>`)
    for (const [ctrl, color] of bands) a.fill(a.curve(ctrl, 60, 1.5).concat([[W + 200, H + 200], [-200, H + 200]]), color, { smooth: true })
    return a
}
// Drawn small: finer outline, and below 45 pixels height the inner strokes are dropped
export const put = (a, kind, x, y, h) => {
    const s = h / 128, body = DECOR_BODY[kind]()
    const lean = h < 45 ? body.replace(/<path d="[^"]*" stroke-width="2.4"\/>/g, "") : body.replace(/stroke-width="2.4"/g, `stroke-width="${(1.3 / s).toFixed(1)}"`)
    a.raw(`<g transform="translate(${(x - 48 * s).toFixed(1)} ${(y - h).toFixed(1)}) scale(${s.toFixed(3)})">${inked(lean, (Math.min(2.6, 0.9 + h / 38) / s).toFixed(1))}</g>`)
}
// Section through the terrain: top layer, soil, rock, strong as in the game
export function ground(a, top, P, o = {}) {
    const deep = o.deep || 262, rock = a.curve([[-6, deep], [120, deep + 8], [260, deep - 8], [380, deep + 6], [486, deep - 2]], 26, 2)
    a.fill(top.concat([[W + 6, H + 6], [-6, H + 6]]), P.soil)
    const inner = top.map(q => [q[0], q[1] + (o.thick || 9)])
    const fringe = []; for (let x = W + 6; x > -6; x -= a.r(5, 11)) fringe.push([x, yAt(inner, x) + a.r(-3, 5)])
    a.hatch(inner.map(q => [q[0], q[1] + 8]).concat(rock.slice().reverse()), o.dir || 6, 11, P.soilDark, 2.2, { min: 5, max: 18, keep: 0.32 })
    for (let i = 0; i < 9; i++) { const x = a.r(10, 470), y0 = yAt(inner, x) + 12, y1 = yAt(rock, x) - 8; if (y1 > y0 + 4) { const y = a.r(y0, y1), r = a.r(3, 6); a.fill(a.wobble([[x - r, y + r * 0.5], [x - r * 0.5, y - r * 0.7], [x + r * 0.6, y - r * 0.6], [x + r, y + r * 0.5]], 0.3, 9), P.rock, { p: 1 }) } }
    a.fill(top.concat(fringe), P.soilTop, { p: 0 }); a.line(fringe, mix(P.soilTop, P.ink, 0.6), 2)
    const cols = 13, r0 = [], r1 = [], r2 = []
    for (let i = 0; i <= cols; i++) { const x = -8 + i * 496 / cols, e = i && i < cols ? 1 : 0; r0.push([x + e * a.n(8), yAt(rock, x)]); r1.push([x + e * a.n(13), yAt(rock, x) + (302 - deep) * 0.5 + a.n(5)]); r2.push([x + e * a.n(12), 306]) }
    mesh(a, [r0, r1, r2], P)
    a.line(r0, P.ink, 2.8)
    if (!o.bare) a.ribbon(top, P.ink, 5, { gap: 0, p: 1 })
}
// Fracture faces: mesh of triangles in three tones, same style as the rock in the game
function mesh(a, rows, P, w = 1.6) {
    const tone = [mix(P.rock, "#ffffff", 0.34), P.rock, P.rock, mix(P.rock, P.rockDark, 0.75)], bins = tone.map(() => ""), n = rows[0].length
    let edge = ""
    for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < n; c++) {
        const A = rows[r][c], B = rows[r][c + 1], C = rows[r + 1][c + 1], D = rows[r + 1][c], flip = a.rand() < 0.5
        const lean = c / (n - 1) > 0.6 && n < 8 ? 1 : 0
        for (const q of flip ? [[A, B, D], [B, C, D]] : [[A, B, C], [A, C, D]]) bins[Math.min(3, Math.floor(a.rand() * 4) + lean)] += polyD(q, true)
        edge += polyD(flip ? [B, D] : [A, C]); if (r) edge += polyD([A, B]); if (c) edge += polyD([A, D])
    }
    bins.forEach((d, i) => { if (d) a.raw(`<path fill="${tone[i]}" d="${d}"/>`) })
    a.raw(`<path fill="none" stroke="${mix(P.rockDark, P.ink, 0.4)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" d="${edge}"/>`)
}
// Rock from a left and right edge (same number of points, from top to bottom)
function rockShape(a, L, R, P, cols = 3) {
    const rows = L.map((l, i) => { const r = R[i], out = []; for (let c = 0; c <= cols; c++) { const u = c / cols, inner = c && c < cols; out.push([l[0] + (r[0] - l[0]) * u + (inner ? a.n(5) : 0), l[1] + (r[1] - l[1]) * u + (inner ? (i ? a.n(6) : -Math.abs(a.n(4))) : 0)]) } return out })
    mesh(a, rows, P)
    const rim = L.slice().reverse().concat(rows[0].slice(1, -1), R)
    a.line(rim, P.ink, 3.6)
    return rim
}
const at = (top, x) => yAt(top, x) + 3

function tAlpen() {
    const P = PALETTES.alpen, k = "#5f7d97", a = open(5, "#bfe1f3", [[[[-40, 60], [240, 40], [520, 66]], "#d9eef6"], [[[-40, 108], [240, 96], [520, 112]], "#fff0c8"]])
    a.circle(92, 62, 40, "#ffe9a0"); a.circle(92, 62, 27, "#ffd35c", `stroke="#d99f3a" stroke-width="2"`)
    a.cloud(196, 40, 92, 26, { fill: "#fff", ink: k, w: 2, lines: 2, puff: 22, lineGap: 4 })
    a.range([[-20, 190], [40, 130, 1], [90, 160], [150, 112, 1], [215, 140], [268, 84], [306, 22, 1, 0.16], [336, 70], [372, 118], [418, 88, 1], [500, 150]], { base: 235, fill: "#d3dde8", shade: "#8aa5c4", shadeOp: 0.7, snow: { line: 126, depth: 26, color: "#fff", step: 12 }, ink: k, w: 3.4, hatchGap: 7, hatchW: 1.5, hatchMax: 26, spurs: 1, stride: 17, rough: 0.1, min: 10 })
    const alp = a.curve([[-10, 168], [120, 176], [250, 206], [500, 196]], 20, 1.5)
    a.fill(alp.concat([[500, 300], [-10, 300]]), "#cbe59f"); a.line(alp, "#6f9a5c", 2.4)
    M.place(a, M.chalet, 98, 182, 0.72, { ink: k, w: 2, wood: "#e6b47e", roof: "#d98a66" })
    a.line([[150, 170], [230, 120], [306, 62]], k, 1.8, { smooth: true }); M.place(a, M.gondola, 214, 167, 0.55, { ink: k, w: 1.8, color: "#f0826a" })
    const top = a.curve([[-6, 222], [90, 236], [210, 232], [300, 236], [486, 206]], 16, 1.6)
    ground(a, top, P)
    rockShape(a, [[352, 140], [340, 164], [318, 184], [292, 200], [284, 214], [302, 224], [288, 264]], [[366, 134], [384, 158], [406, 178], [442, 194], [456, 202], [428, 214], [446, 264]], P, 4)
    a.fill([[330, 174], [340, 164], [352, 140], [359, 132], [366, 134], [384, 158], [406, 178], [392, 174], [384, 186], [374, 166], [362, 184], [352, 168], [342, 180]], "#ffffff"); a.line([[318, 184], [340, 164], [352, 140], [359, 132], [366, 134], [384, 158], [406, 178], [442, 194]], P.ink, 3.8)
    put(a, "tanne", 34, at(top, 34), 66); put(a, "tanne", 66, at(top, 66), 48); put(a, "tanne", 228, at(top, 228), 58); put(a, "tanne", 464, at(top, 464), 60)
    return a
}
function tArktis() {
    const P = PALETTES.arktis, k = "#5486a5", a = open(9, "#c1dbf0", [[[[-40, 116], [240, 104], [520, 118]], "#fbe3e6"]])
    const b = a.curve([[-20, 62], [90, 86], [200, 46], [320, 74], [500, 36]], 16, 1.5)
    for (const [h, c] of [[64, "#e6c8ea"], [46, "#bdecd4"], [24, "#8adcb8"]]) a.fill(b.concat(b.map((q, i) => [q[0] + 6, q[1] - h * (0.65 + 0.5 * a.noise(i / 2.2))]).reverse()), c, { smooth: true })
    for (const q of b) a.line([[q[0], q[1] - 5], [q[0] + 4, q[1] - a.r(18, 34)]], "#5fb799", 1.8); a.line(b, "#5fb799", 2.6, { smooth: true })
    a.fill([[-6, 142], [486, 140], [486, 300], [-6, 300]], "#a9d8e8"); a.line([[-6, 142], [486, 140]], k, 2)
    a.ripples(0, 480, 150, 210, 18, "#76b0c8", 2, { len: 14 })
    const ice = (t, f) => { a.fill(t, "#fbffff"); a.fill(f, "#9ad2e6"); a.hatch(f, 68, 7, k, 1.5, { min: 6, max: 22, keep: 0.6 }); a.line(t, k, 2.8, { closed: true }) }
    ice([[40, 164], [58, 120], [84, 100], [100, 62], [122, 72], [136, 58], [154, 90], [176, 104], [196, 134], [226, 164]], [[136, 58], [154, 90], [176, 104], [196, 134], [226, 164], [166, 164], [148, 120]])
    ice([[352, 160], [366, 112], [396, 84], [430, 82], [452, 100], [474, 160], [440, 160], [430, 128], [410, 118], [392, 132], [386, 160]], [[430, 82], [452, 100], [474, 160], [440, 160], [430, 128], [420, 110]])
    a.fill([[232, 186], [250, 178], [322, 177], [340, 184], [318, 193], [252, 194]], "#fff"); a.line([[232, 186], [250, 178], [322, 177], [340, 184], [318, 193], [252, 194]], k, 2.2, { closed: true })
    M.place(a, M.bear, 284, 184, 0.86, { ink: k, w: 2.2 })
    const top = a.curve([[-6, 216], [110, 224], [230, 216], [340, 232], [486, 204]], 16, 1.6), Q = Object.assign({}, P, { soil: P.ice, soilDark: P.iceDark })
    ground(a, top, Q, { thick: 13, deep: 270 })
    const col = [[52, 246], [58, 206], [50, 190], [66, 166], [80, 146], [94, 170], [90, 196], [102, 246]]
    a.fill(col, P.ice); a.fill([[80, 146], [94, 170], [90, 196], [102, 240], [82, 240], [78, 190]], P.iceDark); a.hatch(col, 70, 9, "#ffffff", 2.6, { min: 6, max: 18, keep: 0.5 }); a.line(a.wobble(col, 1.2, 14), P.ink, 3.4); a.fill([[62, 172], [80, 146], [92, 166], [84, 172], [76, 164], [70, 176]], "#fff"); a.line([[62, 172], [80, 146], [92, 166]], P.ink, 3.4)
    put(a, "tanne-schnee", 420, at(top, 420), 70); put(a, "tanne-schnee", 456, at(top, 456), 52); put(a, "eisblock", 366, at(top, 366), 40); put(a, "eisblock", 160, at(top, 160), 34)
    return a
}
function tWueste() {
    const P = PALETTES.wueste, k = "#a9684a", a = open(13, "#ffefbd", [[[[-40, 60], [240, 46], [520, 64]], "#ffe19a"], [[[-40, 112], [240, 104], [520, 116]], "#fdcf98"]])
    a.circle(236, 74, 50, "#ffdb7e"); a.circle(236, 74, 36, "#ffc04a", `stroke="#d9963a" stroke-width="2"`)
    for (const [x, y, l] of [[70, 28, 44], [396, 34, 50], [232, 66, 30], [252, 84, 26]]) a.line([[x - l, y], [x, y - 2], [x + l, y]], "#fff8e6", 5, { smooth: true })
    const mesa = (x0, x1, t, b, s) => {
        const w = x1 - x0, h = b - t, l = [[x0, t], [x0 - 3, t + h * 0.2], [x0 - 9, t + h * 0.22], [x0 - 11, t + h * 0.42], [x0 - 17, t + h * 0.45], [x0 - 19, t + h * 0.64], [x0 - s, b]], r = l.map(q => [x0 + x1 - q[0], q[1]])
        a.fill(l.concat(r.slice().reverse()), "#efa078")
        for (const [u, c] of [[0.12, "#fbd0a0"], [0.32, "#dd8763"], [0.5, "#fbd0a0"]]) a.fill([[x0 - 4 - u * 22, t + h * u], [x1 + 4 + u * 22, t + h * u], [x1 + 7 + u * 22, t + h * (u + 0.1)], [x0 - 7 - u * 22, t + h * (u + 0.1)]], c)
        const sh = r.concat([[x0 + w * 0.72, b], [x0 + w * 0.66, t]]); a.fill(sh, "#c06f52", { op: 0.6 }); a.hatch(sh, 86, 6, k, 1.4, { min: 7, max: 24, keep: 0.6 })
        a.line(a.wobble(l.slice().reverse().concat(r), 0.8, 20), k, 2.8)
    }
    mesa(52, 138, 54, 172, 44); mesa(384, 410, 70, 172, 34)
    const dune = a.curve([[-6, 170], [120, 178], [260, 166], [380, 180], [486, 168]], 20, 1)
    a.fill(dune.concat([[486, 300], [-6, 300]]), "#fde6ad"); a.line(dune, "#cf9f5e", 2.2)
    M.place(a, M.ruin, 254, 170, 0.56, { ink: k, w: 2, stone: "#fff0cc", dark: "#eec08e" })
    for (let i = 0; i < 3; i++) M.place(a, M.camel, 112 + i * 34, 196 + i * 2, 0.5, { ink: k, w: 1.7, fur: "#d6986a", load: ["#8fcfc8", "#f08a70", "#fff0c8"][i] })
    const top = a.curve([[-6, 214], [90, 232], [200, 224], [330, 240], [486, 212]], 16, 1.4)
    ground(a, top, P, { thick: 6 })
    rockShape(a, [[338, 146], [326, 162], [330, 178], [342, 192], [334, 212], [338, 236], [326, 270]], [[368, 142], [390, 156], [386, 176], [370, 190], [378, 212], [382, 238], [402, 270]], P, 3)
    rockShape(a, [[292, 206], [286, 222], [280, 244]], [[308, 208], [314, 224], [320, 246]], P, 2)
    put(a, "kaktus", 48, at(top, 48), 62); put(a, "kaktus", 86, at(top, 86), 40); put(a, "kaktus", 446, at(top, 446), 56)
    return a
}
function tStadt() {
    const P = PALETTES.stadt, k = "#6f767c", a = open(21, "#dfe6e2", [[[[-40, 58], [240, 44], [520, 62]], "#f3ebcf"], [[[-40, 112], [240, 102], [520, 116]], "#fbe09c"]])
    a.circle(222, 74, 32, "#fff4cc", `stroke="#d6bf82" stroke-width="2"`)
    for (const [x, y, l] of [[222, 66, 50], [236, 84, 40], [80, 26, 50], [396, 36, 44]]) a.line([[x - l, y], [x, y - 2], [x + l, y]], "#cdd6d5", 5, { smooth: true })
    M.place(a, M.coolingTower, 44, 206, 0.62, { ink: k, w: 2.2, a: "#e9ece6", b: "#b9cbce" })
    M.place(a, M.chimney, 108, 206, 0.62, { ink: k, w: 2.2, h: 270 }); M.place(a, M.chimney, 140, 206, 0.56, { ink: k, w: 2.2, h: 214 })
    M.place(a, M.sawHall, 146, 206, 0.56, { ink: k, w: 2, bays: 3, h: 58, wall: "#f3bfa0", roof: "#a9d0ce" })
    M.place(a, M.gasometer, 248, 206, 0.6, { ink: k, w: 1.9, color: "#bcdbd8" })
    M.place(a, M.towerCrane, 322, 208, 0.7, { ink: k, w: 2, h: 226, color: "#f6c75e", fill: "#fdebb4" })
    M.place(a, M.waterTower, 424, 206, 0.86, { ink: k, w: 2.2, color: "#97ccc7", dark: "#79b1ad", roof: "#eaa286" })
    const top = [[-6, 210], [70, 214], [196, 212], [204, 214], [208, 262], [352, 264], [356, 214], [364, 212], [486, 208]].flatMap((q, i, s) => i ? a.wobble([s[i - 1], q], 1, 26).slice(1) : [q])
    ground(a, top, P, { thick: 6, deep: 272 })
    const pit = [[204, 214], [208, 262], [352, 264], [356, 214]]; a.fill(pit, "#d9d3b4"); a.hatch(pit, 60, 11, "#a9a489", 2, { min: 8, max: 30, keep: 0.5 }); a.line([[204, 214], [208, 262], [352, 264], [356, 214]], P.ink, 3.4)
    // Brick houses in front and steel bridge
    const brick = (x, y, w, h, jag) => {
        const o = jag ? [[x, y], [x, y - h], [x + w * 0.3, y - h], [x + w * 0.4, y - h + 9], [x + w * 0.6, y - h + 6], [x + w * 0.7, y - h + 20], [x + w, y - h + 24], [x + w, y]] : [[x, y], [x, y - h], [x + w, y - h], [x + w, y]]
        a.fill(o, P.masonry); a.fill([[x + w * 0.78, y], [x + w * 0.78, y - h + (jag ? 23 : 2)], [x + w, y - h + (jag ? 24 : 2)], [x + w, y]], P.masonryDark)
        for (let yy = y - 6; yy > y - h + 8; yy -= 9) for (let i = 0; i < 2; i++) { const bx = x + a.r(3, w * 0.62); a.line([[bx, yy], [bx + a.r(4, 8), yy]], P.masonryDark, 1.8) }
        for (let r = 0; r < Math.floor(h / 24); r++) for (let c = 0; c < 3; c++) { const wx = x + w * (0.12 + c * 0.3), wy = y - h + 11 + r * 23; if (jag && r === 0 && c > 0) continue; a.fill([[wx, wy], [wx + 8, wy], [wx + 8, wy + 12], [wx, wy + 12]], a.rand() < 0.5 ? "#ffe9a8" : "#54616b"); a.line([[wx, wy], [wx + 8, wy], [wx + 8, wy + 12], [wx, wy + 12]], P.ink, 1.8, { closed: true }) }
        a.line(a.wobble(o, 0.7, 24, true), P.ink, 3.4, { closed: true })
    }
    brick(6, 214, 50, 82, true); brick(424, 212, 46, 62)
    a.fill([[190, 206], [370, 206], [370, 215], [190, 215]], P.steel)
    a.line([[190, 206], [214, 184], [346, 184], [370, 206]], P.ink, 7); a.line([[190, 206], [214, 184], [346, 184], [370, 206]], P.steel, 3)
    let z = []; for (let x = 214, i = 0; x <= 346; x += 22, i++) z.push([x, i % 2 ? 184 : 206]); a.line(z, P.ink, 6); a.line(z, P.steel, 2.6)
    a.line([[190, 206], [370, 206], [370, 215], [190, 215]], P.ink, 3, { closed: true })
    put(a, "laterne", 88, at(top, 88), 54); put(a, "fass", 176, at(top, 176), 32); put(a, "fass", 402, at(top, 402), 32)
    return a
}
function tHuegel() {
    const P = PALETTES.huegel, k = "#66866c", g = "#6f807c", a = open(31, "#b3dff4", [[[[-40, 64], [240, 50], [520, 68]], "#d0edf6"], [[[-40, 112], [240, 100], [520, 114]], "#eef7df"]])
    a.cloud(92, 50, 128, 40, { fill: "#fff", shade: "#d6e8f1", ink: "#7fa6bd", w: 2.2, lines: 2, puff: 26, lineGap: 5 }); a.cloud(436, 40, 96, 28, { fill: "#fff", shade: "#d6e8f1", ink: "#7fa6bd", w: 2.2, lines: 2, puff: 24, lineGap: 4 })
    const h0 = a.curve([[-6, 122], [120, 104], [260, 128], [486, 106]], 24, 1); a.fill(h0.concat([[486, 300], [-6, 300]]), "#b9dcdc"); a.line(h0, "#86adac", 2)
    const h1 = a.curve([[-6, 146], [130, 134], [270, 162], [360, 136], [486, 150]], 20, 1), cols = [["#d8edab", "#a6c878"], ["#fbe48f", "#d8b65c"], ["#b7de92", "#86b768"], ["#f3d294", "#cba35e"], ["#e6f2b8", "#b4cc80"]]
    a.fill(h1.concat([[486, 300], [-6, 300]]), "#c5e49c")
    let n = 0
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x0 = -6 + i * 74 - j * 6, x1 = x0 + 74, v = [0, 20, 46, 84], c = cols[(n++ * 2 + j * 3) % 5], f = (x, d) => [x + d * ((x - 200) / 500), yAt(h1, Math.max(-6, Math.min(486, x))) + d], q = [f(x0, v[j]), f((x0 + x1) / 2, v[j]), f(x1, v[j]), f(x1, v[j + 1]), f((x0 + x1) / 2, v[j + 1]), f(x0, v[j + 1])]; a.fill(q, c[0]); for (let s = 1; s < 5; s++) a.line([f(x0 + s * 14.8, v[j] + 3), f(x0 + s * 14.8, v[j + 1] - 2)], c[1], 1.8); a.line(q, k, 2, { closed: true }) }
    M.place(a, M.church, 118, 140, 0.62, { ink: g, w: 2, roof: "#ea8a6e" }); M.place(a, M.house, 66, 144, 0.58, { ink: g, w: 1.9, wall: "#fff6df", roof: "#ea8a6e" }); M.place(a, M.house, 184, 148, 0.56, { ink: g, w: 1.9, wall: "#fdeec8", roof: "#e0a070" })
    M.place(a, M.windmill, 366, 140, 0.92, { ink: g, w: 2.2, turn: 24, s: 0.92, cap: "#e2876a" })
    M.place(a, M.balloon, 248, 118, 0.66, { ink: "#74868e", w: 2.2, a: "#f08870", b: "#fff0bd", c: "#86c8d0" })
    const top = a.curve([[-6, 214], [90, 204], [220, 234], [340, 222], [486, 200]], 14, 1.4)
    ground(a, top, P, { thick: 11 })
    put(a, "baum", 54, at(top, 54), 66); put(a, "busch", 104, at(top, 104), 36); put(a, "heuballen", 296, at(top, 296), 38); put(a, "birke", 406, at(top, 406), 66); put(a, "baum", 450, at(top, 450), 60)
    return a
}
function tVulkan() {
    const P = PALETTES.vulkan, k = "#84637a", a = open(41, "#fce6cc", [[[[-40, 62], [240, 48], [520, 66]], "#fdd0b0"], [[[-40, 116], [240, 104], [520, 118]], "#fbb48c"]])
    const A = { fill: "#dcc6cc", shade: "#c2a8b3", ink: k, w: 2.4, curls: 2 }, B = { fill: "#f6ebe8", shade: "#dcc6cc", ink: k, w: 2.4, curls: 2 }
    for (const [x, y, rx, ry, o] of [[440, 20, 58, 24, A], [370, 18, 52, 26, B], [310, 26, 46, 26, A], [262, 20, 44, 26, B], [276, 46, 32, 18, A], [226, 42, 34, 22, B], [238, 64, 20, 13, A]]) a.puff(x, y, rx, ry, Object.assign({ n: 9 }, o))
    const v = a.fractal([[30, 214], [90, 170], [150, 122], [196, 70], [214, 76], [236, 72], [258, 68], [300, 120], [360, 168], [440, 214]], 0.04, 12)
    a.fill(v, "#cf9ea4"); const s = [[258, 68], [300, 120], [360, 168], [440, 214], [330, 214], [300, 160], [272, 120]]; a.fill(s, "#9f6d7c", { op: 0.6 }); a.hatch(s, 46, 7, k, 1.6, { min: 8, max: 34, keep: 0.7 })
    const lava = (c, w) => { const L = c.map((q, i) => [q[0] - w * (0.6 + i * 0.16), q[1]]), R = c.map((q, i) => [q[0] + w * (0.6 + i * 0.16), q[1]]).reverse(), l = c.map((q, i) => [q[0] - w * 0.26 * (0.8 + i * 0.16), q[1]]), r = c.map((q, i) => [q[0] + w * 0.26 * (0.8 + i * 0.16), q[1]]).reverse(); a.fill(L.concat(R), "#ff8445", { smooth: true }); a.fill(l.concat(r), "#ffd95e", { smooth: true }); a.line(L, "#b9532f", 2, { smooth: true }); a.line(R, "#b9532f", 2, { smooth: true }) }
    lava([[232, 74], [236, 98], [222, 124], [238, 152], [228, 180], [244, 216]], 9); lava([[208, 76], [198, 104], [204, 126], [176, 156], [172, 184], [148, 216]], 7)
    a.line(v.concat(), k, 3.6)
    a.raw(`<path fill="#fff09a" stroke="#c98a4a" stroke-width="2" stroke-linejoin="round" d="M334 46l-11 20 9 -2 -10 23 24 -29 -9 2 11 -14z"/>`)
    for (const [x, y, r] of [[176, 52, 4], [190, 34, 3], [164, 70, 3], [282, 82, 3]]) a.circle(x, y, r, "#ff8445", `stroke="#b9532f" stroke-width="1.6"`)
    const g = a.curve([[-6, 196], [140, 206], [300, 200], [486, 190]], 30, 1); a.fill(g.concat([[486, 300], [-6, 300]]), "#ecc4b8"); a.line(g, k, 2.4)
    const top = [[-6, 206], [60, 216], [128, 214], [146, 232], [156, 262], [280, 266], [296, 238], [308, 216], [390, 222], [486, 198]].flatMap((q, i, t) => i ? a.wobble([t[i - 1], q], 1.6, 16).slice(1) : [q])
    ground(a, top, Object.assign({}, P, { soil: mix(P.rock, P.soil, 0.4) }), { thick: 7, deep: 276 })
    const pool = [[147, 236], [298, 236], [280, 267], [156, 263]]; a.fill(pool, P.liquid); a.fill(a.wobble([[146, 234], [299, 234]], 1.4, 14).concat([[296, 242], [149, 242]]), P.liquidTop); a.line(a.wobble([[146, 234], [299, 234]], 1.4, 14), P.ink, 2.6)
    for (const [x, y] of [[180, 252], [216, 256], [250, 250]]) a.line([[x - 9, y], [x - 3, y - 3], [x + 3, y + 1], [x + 9, y - 2]], P.liquidTop, 2.6, { smooth: true })
    a.line([[128, 214], [146, 232], [156, 262], [280, 266], [296, 238], [308, 216]], P.ink, 3.4)
    rockShape(a, [[356, 156], [344, 180], [352, 200], [340, 236]], [[370, 150], [386, 176], [388, 202], [410, 236]], P, 3)
    put(a, "aschebaum", 40, at(top, 40), 62); put(a, "aschebaum", 446, at(top, 446), 66)
    return a
}
function tFjord() {
    const P = PALETTES.fjord, k = "#587989", a = open(53, "#cbe1ea", [[[[-40, 56], [240, 46], [520, 60]], "#e2eef0"], [[[-40, 92], [240, 84], [520, 94]], "#fdebd6"]])
    a.circle(222, 50, 19, "#fff0b4", `stroke="#d6b678" stroke-width="2"`)
    for (const [x, y, l] of [[222, 44, 40], [262, 60, 36], [190, 26, 40]]) a.line([[x - l, y], [x, y - 2], [x + l, y]], "#fff", 5, { smooth: true })
    a.range([[130, 160], [190, 112], [226, 84, 1], [256, 104], [288, 74, 1], [330, 112], [390, 160]], { base: 165, fill: "#dbe7ee", shade: "#a6c0d2", shadeOp: 0.75, snow: { line: 122, depth: 14, color: "#fff", step: 9 }, ink: "#86a5b4", w: 2.6, hatchGap: 7, hatchW: 1.4, hatchMax: 20, spurs: 1, stride: 12, rough: 0.1, min: 9 })
    a.fill([[-6, 158], [486, 158], [486, 300], [-6, 300]], "#a3d6df"); a.line([[130, 158], [380, 158]], k, 2)
    const wall = (c, f, m) => { const s = a.fractal(c, 0.06, 12); a.fill(s, "#9fb8c5"); a.fill(f, "#718f9f", { op: 0.65 }); a.hatch(f, 82, 9, k, 1.7, { min: 9, max: 34, keep: 0.6 }); a.fill(m, "#a9d08c"); a.line(s, k, 3.2) }
    wall([[-8, 22], [54, 28], [92, 40], [104, 78], [130, 92], [146, 132], [168, 164], [-8, 170]], [[92, 40], [104, 78], [130, 92], [146, 132], [168, 164], [120, 164], [110, 120], [88, 90]], [[-8, 22], [54, 28], [92, 40], [98, 54], [80, 50], [66, 58], [46, 44], [26, 54], [-8, 42]])
    wall([[332, 164], [350, 128], [372, 112], [382, 66], [412, 40], [446, 34], [488, 28], [488, 170]], [[332, 164], [350, 128], [372, 112], [382, 66], [398, 54], [396, 100], [378, 140], [372, 164]], [[398, 52], [412, 40], [446, 34], [488, 28], [488, 48], [462, 46], [446, 58], [428, 48], [412, 60]])
    const f = [[446, 42], [444, 80], [448, 120], [446, 164]]; a.fill(f.map(q => [q[0] - 6, q[1]]).concat(f.map(q => [q[0] + 6, q[1]]).reverse()), "#fff"); a.line(f.map(q => [q[0] - 6, q[1]]), k, 1.8); a.line(f.map(q => [q[0] + 6, q[1]]), k, 1.8)
    a.fill(a.curve([[-6, 164], [70, 164], [150, 178]], 20, 1).concat([[120, 190], [-6, 196]]), "#c3dfa2")
    const v = { ink: k, w: 1.9 }
    M.place(a, M.house, 38, 170, 0.6, Object.assign({ wall: "#f08870" }, v)); M.place(a, M.house, 78, 172, 0.6, Object.assign({ wall: "#ffd36e", flip: true }, v)); M.place(a, M.house, 118, 176, 0.58, Object.assign({ wall: "#f08870" }, v))
    M.place(a, M.steamer, 238, 194, 0.62, { ink: k, w: 2, hull: "#6f9fb6", red: "#f08870" })
    a.ripples(170, 340, 196, 212, 6, "#6fa6b6", 1.9, { len: 14 }); a.ripples(340, 480, 176, 206, 8, "#6fa6b6", 1.9, { len: 14 })
    const top = [[-6, 208], [70, 216], [142, 214], [156, 226], [166, 268], [312, 270], [324, 228], [336, 214], [410, 218], [486, 202]].flatMap((q, i, t) => i ? a.wobble([t[i - 1], q], 1.4, 16).slice(1) : [q])
    ground(a, top, P, { thick: 9, deep: 264 })
    const pool = [[158, 238], [322, 238], [312, 271], [166, 269]]; a.fill(pool, P.liquid); a.fill(a.wobble([[157, 236], [322, 236]], 1.2, 14).concat([[320, 242], [160, 242]]), P.liquidTop); a.line(a.wobble([[157, 236], [322, 236]], 1.2, 14), P.ink, 2.6)
    for (const [x, y] of [[190, 252], [230, 258], [268, 251], [294, 260]]) a.line([[x - 8, y], [x - 3, y - 3], [x + 3, y + 1], [x + 8, y - 2]], P.liquidTop, 2.4, { smooth: true })
    a.line([[142, 214], [156, 226], [166, 268], [312, 270], [324, 228], [336, 214]], P.ink, 3.4)
    // Arched bridge
    const arc = [], lo = []; for (let i = 0; i <= 10; i++) { const x = 128 + i * 22.2; arc.push([x, 213 - 34 * Math.sin(Math.PI * i / 10)]); lo.push([x, 214]) }
    for (let i = 1; i < 10; i++) { a.line([arc[i], lo[i]], P.ink, 4.4) } for (let i = 1; i < 10; i++) a.line([arc[i], lo[i]], P.steel, 1.8)
    a.line(arc, P.ink, 8, { smooth: true }); a.line(arc, P.steel, 3.6, { smooth: true }); a.line([[126, 214], [352, 214]], P.ink, 9); a.line([[126, 214], [352, 214]], P.steel, 4.4)
    put(a, "tanne", 28, at(top, 28), 60); put(a, "tanne", 62, at(top, 62), 46); put(a, "tanne", 408, at(top, 408), 50); put(a, "tanne", 442, at(top, 442), 68)
    return a
}
function tMond() {
    const P = PALETTES.mond, k = "#6a7199", a = open(67, "#c3cfec", [[[[-40, 70], [240, 54], [520, 74]], "#d4dcf1"], [[[-40, 122], [240, 112], [520, 124]], "#e6e4f4"]])
    for (const [x, y, r] of [[24, 30, 9], [226, 26, 10], [262, 78, 6], [306, 30, 7], [420, 24, 10], [458, 74, 8], [204, 92, 6], [352, 60, 5], [20, 104, 6]]) { const q = r * 0.2; a.fill([[x, y - r], [x + q, y - q], [x + r * 0.8, y], [x + q, y + q], [x, y + r], [x - q, y + q], [x - r * 0.8, y], [x - q, y - q]], k, { p: 1, merge: true }) }
    const ex = 118, ey = 84, R = 62
    a.circle(ex, ey, R + 8, "#eaf3f7"); a.circle(ex, ey, R, "#8fd4e6")
    const land = pts => { const s = a.fractal(pts.concat([pts[0]]).map(q => [ex + q[0] * R, ey + q[1] * R]), 0.1, 6); a.fill(s, "#b9dc88"); a.line(s, "#6b9f84", 1.8, { closed: true }) }
    land([[-0.28, -0.32], [-0.1, -0.38], [0.08, -0.36], [0.3, -0.31], [0.38, -0.18], [0.47, -0.02], [0.63, -0.02], [0.47, 0.2], [0.35, 0.5], [0.2, 0.68], [0.1, 0.67], [0.03, 0.46], [0.03, 0.26], [-0.05, 0.13], [-0.2, 0.11], [-0.36, 0.06], [-0.48, -0.09], [-0.42, -0.22]])
    land([[-0.3, -0.44], [-0.28, -0.54], [-0.1, -0.58], [0.06, -0.72], [0.18, -0.92], [0.34, -0.84], [0.3, -0.74], [0.6, -0.66], [0.78, -0.4], [0.62, -0.18], [0.5, -0.32], [0.36, -0.42], [0.14, -0.46], [0, -0.5]]); land([[-0.94, 0.12], [-0.7, 0.2], [-0.74, 0.42], [-0.88, 0.44]])
    for (const d of ["M60 66q18 -7 34 0t30 -3q-10 9 -26 7t-38 -4z", "M92 106q22 -6 38 1t42 -2q-18 10 -40 7t-40 -6z"]) a.raw(`<path fill="#fff" stroke="#7fa8c2" stroke-width="1.8" d="${d}"/>`)
    const night = []; for (let i = 0; i <= 14; i++) { const t = -Math.PI * 0.4 + Math.PI * 0.95 * i / 14; night.push([ex + Math.cos(t) * R, ey + Math.sin(t) * R]) } for (let i = 14; i >= 0; i--) { const t = -Math.PI * 0.4 + Math.PI * 0.95 * i / 14; night.push([ex - 13 + Math.cos(t) * R * 0.92, ey + 5 + Math.sin(t) * R * 0.93]) }
    a.fill(night, "#6f8fc0", { op: 0.55 }); a.hatch(night, 40, 6, k, 1.7, { min: 6, max: 20, keep: 0.7 }); a.circle(ex, ey, R, "none", `stroke="${k}" stroke-width="3.2"`)
    a.range([[-10, 150], [50, 122, 1, 0.3], [110, 142], [210, 146], [260, 118, 1, 0.3], [320, 142], [420, 146], [456, 116, 1, 0.3], [500, 140]], { base: 176, fill: "#efead4", shade: "#a9a6c2", shadeOp: 0.75, ink: "#8486a6", w: 2.8, hatchGap: 7, hatchW: 1.5, hatchMax: 20, spurs: 0, stride: 14, rough: 0.05, min: 12 })
    const g = a.curve([[-6, 158], [150, 152], [320, 160], [486, 152]], 24, 1); a.fill(g.concat([[486, 300], [-6, 300]]), "#fbf4d8"); a.line(g, "#7f82a4", 2.8)
    const crater = (x, y, rx, ry) => { a.raw(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffef2" stroke="#7f82a4" stroke-width="2.2"/>`); const q = []; for (let i = 0; i <= 10; i++) { const t = Math.PI * (0.95 + 1.1 * i / 10); q.push([x + Math.cos(t) * rx * 0.88, y + 1 + Math.sin(t) * ry * 0.8]) } for (let i = 10; i >= 0; i--) { const t = Math.PI * (0.95 + 1.1 * i / 10); q.push([x + 3 + Math.cos(t) * rx * 0.66, y + ry * 0.4 + Math.sin(t) * ry * 0.6]) } a.fill(q, "#aeabc8") }
    crater(70, 180, 42, 9); crater(206, 196, 34, 7); crater(438, 186, 34, 7)
    M.place(a, M.lander, 336, 190, 0.96, { ink: k, w: 2.4, gold: "#f7c552" })
    M.place(a, M.rover, 246, 178, 0.62, { ink: k, w: 1.9, gold: "#f7c552" })
    const top = a.curve([[-6, 216], [70, 226], [118, 210], [140, 212], [176, 238], [250, 240], [286, 212], [310, 212], [390, 228], [486, 206]], 12, 1.2)
    ground(a, top, P, { thick: 7 })
    rockShape(a, [[196, 178], [184, 194], [192, 210], [180, 246]], [[222, 172], [240, 190], [230, 210], [244, 246]], P, 3)
    put(a, "mondstein", 44, at(top, 44), 40); put(a, "flagge", 404, at(top, 404), 62); put(a, "mondstein", 450, at(top, 450), 46)
    return a
}
function tZufall() {
    // Four lands in slanted stripes, a die in front
    const a = new Pen(W, H, 77), cut = [[-60, -60], [92, 32], [212, 152], [332, 272], [560, 560]]
    const strip = (i, c) => a.fill([[cut[i][0], -4], [cut[i + 1][0] + 60, -4], [cut[i + 1][1], 304], [cut[i][1] - 60, 304]], c)
    const S = [["#bfe1f3", "#cbe59f", PALETTES.alpen], ["#ffe19a", "#fde6ad", PALETTES.wueste], ["#fdc8a4", "#ecc4b8", PALETTES.vulkan], ["#c3cfec", "#fbf4d8", PALETTES.mond]]
    const X = (i, y) => { const t = y / 300, l = i === 0 ? -10 : [0, 152, 272, 392][i] - 120 * t, r = i === 3 ? 490 : [152, 272, 392][i] - 120 * t; return [l, r] }
    S.forEach((s, i) => {
        const band = (y0, y1, c) => a.fill([[X(i, y0)[0], y0], [X(i, y0)[1], y0], [X(i, y1)[1], y1], [X(i, y1)[0], y1]], c)
        band(0, 300, s[0])
    })
    // Motifs per stripe, before the dividing lines
    const k = ["#5f7d97", "#a9684a", "#84637a", "#6a7199"]
    a.circle(52, 48, 22, "#ffd35c", `stroke="#d99f3a" stroke-width="2"`)
    const poly = (pts, c, ink, w = 2.6) => { a.fill(pts, c); a.line(pts, ink, w, { closed: true }) }
    poly([[-6, 176], [26, 118], [44, 132], [74, 86], [100, 128], [91, 154], [76, 190], [-6, 190]], "#d3dde8", k[0]); poly([[52, 119], [74, 86], [94, 119], [84, 114], [76, 126], [66, 114]], "#fff", k[0], 2); a.fill([[74, 90], [100, 128], [91, 154], [84, 172], [78, 140]], "#8aa5c4", { op: 0.7 })
    poly([[136, 190], [146, 150], [156, 144], [160, 92], [206, 90], [208, 142], [200, 178], [195, 190]], "#efa078", k[1]); a.fill([[160, 104], [206, 102], [207, 114], [159, 116]], "#fbd0a0"); a.fill([[158, 130], [207, 128], [206, 140], [157, 142]], "#dd8763"); a.circle(222, 46, 20, "#ffc04a", `stroke="#d9963a" stroke-width="2"`)
    poly([[246, 192], [274, 138], [292, 104], [300, 110], [312, 104], [330, 138], [316, 192]], "#cf9ea4", k[2]); a.fill([[298, 110], [304, 130], [292, 150], [302, 192], [284, 192], [280, 152], [292, 130]], "#ff8445"); a.puff(312, 74, 34, 22, { fill: "#f6ebe8", shade: "#dcc6cc", ink: k[2], w: 2.2, n: 8, curls: 2 }); a.puff(304, 95, 16, 10, { fill: "#dcc6cc", ink: k[2], w: 2.2, n: 7, curls: 0 })
    a.circle(436, 66, 34, "#8fd4e6", `stroke="${k[3]}" stroke-width="3"`); a.fill([[418, 50], [440, 44], [454, 58], [448, 84], [438, 90], [432, 70], [416, 64]], "#b9dc88"); for (const [x, y, r] of [[388, 26, 8], [476, 122, 7], [378, 104, 6], [474, 20, 7]]) { const q = r * 0.2; a.fill([[x, y - r], [x + q, y - q], [x + r * 0.8, y], [x + q, y + q], [x, y + r], [x - q, y + q], [x - r * 0.8, y], [x - q, y - q]], k[3], { p: 1 }) }
    // Ground in the colours of each land
    const top = a.curve([[-6, 196], [100, 204], [200, 192], [320, 204], [486, 190]], 16, 1.2)
    S.forEach((s, i) => {
        const P = s[2], l = X(i, 200)[0], r = X(i, 200)[1], pts = top.filter(q => q[0] > l && q[0] < r), L = [[l, yAt(top, Math.max(-6, l))]].concat(pts, [[r, yAt(top, Math.min(486, r))]])
        a.fill(L.concat([[X(i, 300)[1], 300], [X(i, 300)[0], 300]]), P.soil); a.fill(L.concat(L.slice().reverse().map((q, j) => [q[0] - 4, q[1] + 10 + (j % 2) * 5])), P.soilTop)
        a.fill([[X(i, 250)[0], 252], [X(i, 250)[1], 248], [X(i, 300)[1], 300], [X(i, 300)[0], 300]], P.rock)
        a.hatch([[X(i, 256)[0] + 4, 258], [X(i, 256)[1] - 4, 256], [X(i, 298)[1] - 4, 298], [X(i, 298)[0] + 4, 298]], 58, 10, P.rockDark, 2.2, { min: 6, max: 24, keep: 0.6 }); a.line([[X(i, 252)[0], 252], [X(i, 248)[1], 248]], INK, 2.4)
    })
    a.ribbon(top, INK, 5, { gap: 0, p: 1 })
    for (const x of [152, 272, 392]) { a.line([[x, -4], [x - 122, 304]], INK, 9); a.line([[x, -4], [x - 122, 304]], "#fff8e6", 4) }
    put(a, "tanne", 34, 200, 58); put(a, "kaktus", 150, 199, 44); put(a, "mondstein", 446, 196, 40)
    // Die
    a.raw(`<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" transform="translate(240 158) rotate(-8)"><path fill="${INK}" opacity=".28" stroke="none" d="M-66 62q66 26 146 -6l-20 24q-70 18 -120 0z"/><path fill="#fff8e6" d="M-58 -34L4 -4V74L-58 40z"/><path fill="#e8c56a" d="M4 -4L62 -38V38L4 74z"/><path fill="#ffffff" d="M-58 -34L0 -66L62 -38L4 -4z"/></g>`)
    a.raw(`<g fill="#d9482f" stroke="none" transform="translate(240 158) rotate(-8)"><ellipse cx="2" cy="-36" rx="11" ry="6"/></g><g fill="${INK}" stroke="none" transform="translate(240 158) rotate(-8)"><ellipse cx="-44" cy="-10" rx="6" ry="8"/><ellipse cx="-27" cy="19" rx="6" ry="8"/><ellipse cx="-10" cy="48" rx="6" ry="8"/><ellipse cx="18" cy="6" rx="5" ry="8"/><ellipse cx="49" cy="-14" rx="5" ry="8"/><ellipse cx="18" cy="50" rx="5" ry="8"/><ellipse cx="49" cy="30" rx="5" ry="8"/></g>`)
    return a
}
export const THUMBS = { alpen: tAlpen, arktis: tArktis, wueste: tWueste, stadt: tStadt, huegel: tHuegel, vulkan: tVulkan, fjord: tFjord, mond: tMond, zufall: tZufall }
