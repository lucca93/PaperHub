// Backgrounds and selection images of the two lands that only exist in the campaign: forest and ruined city.
// Same style as landschaften-szenen.mjs: main motifs between y 90 and 560, only calm area below.
import { yAt, mix } from "./landschaften-tusche.mjs"
import * as M from "./landschaften-motive.mjs"
import { start, rays, row, bush } from "./landschaften-szenen.mjs"
import { open, put, ground } from "./landschaften-klein.mjs"
import { PALETTES } from "../../modules/ch.paperhub.panzerschlacht/parts/palette.mjs"

const { P, W, L, C, box, NO } = M
const n1 = v => String(Math.round(v * 10) / 10)

// ================================================================ Single motifs, origin at the bottom centre
// Fire lookout tower: cabin with gallery on a tall frame
function lookout(pen, o) {
    const wood = o.wood || "#ddb58c", roof = o.roof || "#c98f76", h = 190
    let s = L(pen, [[-34, 0], [-17, -h]]) + L(pen, [[34, 0], [17, -h]]) + L(pen, [[-10, 0], [-6, -h]]) + L(pen, [[10, 0], [6, -h]]), d = ""
    for (let k = 0; k < 4; k++) {
        const a = 34 - 17 * k / 4, b = 34 - 17 * (k + 1) / 4, y0 = -h * k / 4, y1 = -h * (k + 1) / 4
        d += `M${n1(-a)} ${n1(y0)}L${n1(b)} ${n1(y1)}M${n1(a)} ${n1(y0)}L${n1(-b)} ${n1(y1)}M${n1(-b)} ${n1(y1)}H${n1(b)}`
    }
    s += P(d) + W(pen, box(-30, -h - 6, 60, 8), wood, 0.4) + W(pen, box(-20, -h - 44, 40, 38), wood, 0.5)
    s += P(`M-15 ${-h - 36}h12v14h-12zM3 ${-h - 36}h12v14h-12z`, o.light || "#fff3cf") + P(`M-30 ${-h - 6}v-16M-24 ${-h - 6}v-16M24 ${-h - 6}v-16M30 ${-h - 6}v-16M-30 ${-h - 22}h10M20 ${-h - 22}h10`)
    s += W(pen, [[-30, -h - 42], [0, -h - 66], [30, -h - 42]], roof, 0.5) + P(`M0 ${-h - 66}v-22`) + P(`M0 ${-h - 88}l17 5 -17 6z`, o.flag || "#e8a07f", "")
    return s
}
// Old tree trunk as a frame at the image edge. Reaches from the bottom to beyond the top edge.
function trunk(p, x, y, half, top, o) {
    const left = [], right = []
    for (let yy = y; yy >= top; yy -= 46) {
        const flare = 1 + 1.1 * Math.pow(Math.max(0, 1 - (y - yy) / 130), 2), w = half * flare * (1 - 0.22 * (y - yy) / (y - top))
        left.push([x - w + p.n(4), yy]); right.push([x + w + p.n(4), yy])
    }
    p.fill(left.concat(right.slice().reverse()), o.fill)
    p.fill(right.concat(right.slice().reverse().map(q => [q[0] - half * 0.62 + p.n(7), q[1]])), o.shade)
    p.ribbon(left, o.ink, 5, { gap: 0.05 }); p.ribbon(right, o.ink, 5, { gap: 0.05 })
    for (let i = 0; i < 34; i++) { const yy = p.r(top + 20, y - 30), xx = x + p.n(half * 0.72), l = p.r(26, 74); p.line([[xx, yy], [xx + p.n(3), yy + l * 0.5], [xx + p.n(4), yy + l]], o.grain, 2.6, { smooth: true }) }
}
// Hanging conifer branch, reaching in from the image edge
function bough(p, x, y, length, side, o) {
    const steps = 9, up = [], low = []
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, bx = x + side * length * t, by = y + 26 * t + 44 * t * t, drop = (1 - t) * 62 + 16
        up.push([bx, by - 4])
        low.push([bx - side * length / steps * 0.55, by + drop * p.r(0.75, 1.1)], [bx, by + drop * 0.35])
    }
    p.fill(up.concat(low.reverse()), o.fill); p.line(up, o.ink, 3); p.line(low, o.ink, 2.6)
    p.hatch(up.concat(low), side > 0 ? 118 : 62, 15, o.shade, 2.6, { min: 10, max: 30, keep: 0.7 })
}
function stag(pen, o) {
    const f = o.fur || "#c8a583"
    return P("M-24 0L-22 -19C-28 -28 -24 -38 -13 -38L10 -38C16 -41 19 -50 21 -58L27 -63L37 -57L39 -53L30 -51C29 -42 26 -32 20 -25L23 0L18 0L15 -18L12 -16L13 0L8 0L7 -18L-9 -18L-13 0L-18 0L-16 -17L-19 0z", f) +
        P("M25 -62C18 -72 18 -84 23 -94M20 -78L10 -86M20 -84L15 -96M28 -62C32 -72 40 -80 42 -92M36 -78L46 -80M39 -84L50 -92M-24 -34l-5 5")
}
function cabin(pen, o) {
    const wood = o.wood || "#d9b088", roof = o.roof || "#a9bba4"
    let s = W(pen, box(-52, -40, 104, 40), wood, 0.6), d = ""
    for (let y = -32; y < 0; y += 8) d += `M-52 ${y}h104`
    s += P(d) + W(pen, [[-64, -38], [-44, -74], [44, -74], [64, -38]], roof, 0.8) + P("M-36 -68l-9 24M-18 -68l-5 24M0 -68v24M18 -68l5 24M36 -68l9 24")
    s += P("M-10 0v-30h20v30z", o.door || "#b98a68") + P("M-40 -30h18v15h-18zM-31 -30v15M24 -30h18v15h-18zM33 -30v15", o.light || "#ffe9ae")
    s += W(pen, box(24, -96, 13, 30), o.stone || "#dfe3dc", 0.4) + P("M21 -96h19") + P("M-52 0h-26M-78 0v-10M-70 0v-10M-62 0v-10M-54 0v-10M-78 -10h24")
    return s
}
// Church front with rose window, one tower intact, the other broken off
function cathedral(pen, o) {
    const a = o.wall || "#ecd9c0", b = o.dark || "#cfb59c", hole = o.hole || "#a7a3b2", roof = o.roof || "#a9b2bf"
    let s = W(pen, [[44, 0], [44, -118], [66, -106], [84, -124], [112, -94], [132, -100], [150, -62], [168, -58], [176, 0]], a)
    s += P("M66 -18v-42q10 -20 20 0v42zM104 -18v-40q10 -20 20 0v40zM142 -18v-22q8 -16 16 0v22z", hole)
    s += W(pen, [[-40, 0], [-40, -150], [0, -196], [40, -150], [40, 0]], a) + W(pen, [[-92, 0], [-92, -216], [-38, -216], [-38, 0]], a) + W(pen, [[-98, -214], [-65, -312], [-32, -214]], roof)
    s += W(pen, [[38, 0], [38, -132], [50, -148], [58, -138], [70, -176], [80, -168], [92, -190], [92, 0]], a)
    s += P("M-50 -216h12V0h-12zM82 -180l10 -10V0H82z", b, NO + ' opacity=".7"')
    s += C(0, -122, 23, hole) + C(0, -122, 8, a) + P("M0 -145v15M0 -114v15M-23 -122h15M8 -122h15M-16 -138l10 10M6 -116l10 10M16 -138l-10 10M-6 -116l-10 10")
    s += P("M-20 0v-46q20 -36 40 0v46zM-78 -140v-42q13 -24 26 0v42zM-78 -60v-40q13 -24 26 0v40zM56 -66v-40q10 -20 20 0v40z", hole)
    s += P("M-13 0v-42q13 -24 26 0v42M-92 -122h54M-92 -48h54M38 -52h54M-40 -78h80M-65 -200v60M-65 -118v58M-65 -312v-20M-73 -324h16M-32 -178l32 -34 32 34")
    s += P("M-88 -20h10M-84 -112h8M-50 -196h8M44 -30h10M74 -24h10M48 -120h8M-34 -64h12M20 -60h12M-32 -100h7M26 -98h8M96 -76h10M132 -70h8")
    return s
}
// Dome of which only the ribs still stand
function dome(pen, o) {
    const a = o.wall || "#e2d6c8", b = o.dark || "#c4b6ac", iron = o.iron || "#b98f7c"
    let s = W(pen, [[-110, 0], [-110, -70], [110, -70], [110, 0]], a) + P("M84 -69h25V-1H84z", b, NO), d = ""
    for (let x = -92; x < 100; x += 26) d += `M${x} -10v-34q7 -13 14 0v34z`
    s += P(d, o.hole || "#a7a3b2") + W(pen, box(-118, -78, 236, 10), a, 0.4) + W(pen, box(-74, -112, 148, 34), a, 0.6)
    d = ""
    for (let x = -60; x < 64; x += 20) d += `M${x} -84v-20h9v20z`
    s += P(d, o.hole || "#a7a3b2") + P("M-72 -112C-70 -176 -38 -206 -8 -212L2 -204L12 -210L18 -196C46 -188 70 -158 72 -112L60 -112C58 -144 44 -166 28 -178L22 -170L10 -182L-4 -178C-34 -170 -56 -150 -58 -112z", iron)
    s += P("M-72 -112C-70 -176 -38 -206 0 -212M72 -112C70 -158 46 -188 18 -196M-44 -112C-42 -160 -22 -196 0 -212M-15 -112C-14 -160 -8 -190 0 -212M15 -112C15 -140 14 -160 10 -178M44 -112C42 -138 34 -160 22 -174M-68 -140Q-20 -128 36 -138M-58 -168Q-24 -158 14 -164M-36 -194Q-14 -188 8 -192")
    s += P("M0 -212v-16M-7 -228h14M-104 -58h12M66 -60h12M-40 -56h10M20 -18h9M-70 -6h10")
    return s
}
// Torn-open apartment house: facade on the left, floors hanging into the open on the right
function openHouse(pen, o) {
    const w = o.hw || 130, floors = o.floors || 5, fh = 30, h = floors * fh, wall = o.wall || "#eccfae", room = o.room || ["#d6c3cf", "#e9d6b4", "#bfd0cf", "#e2bfae"]
    const cut = w * 0.08
    let s = ""
    for (let k = 0; k < floors; k++) {
        const out = w / 2 - pen.r(0, w * 0.2) - k * 4, y = -k * fh
        s += P(`M${n1(-cut)} ${y}H${n1(out)}V${y - fh + 4}H${n1(-cut)}z`, room[k % room.length], NO) + P(`M${n1(-cut)} ${y - fh}H${n1(out + 5)}l-4 5H${n1(-cut)}z`, wall)
        s += k % 2 ? P(`M${n1(out * 0.5)} ${y}v-15h14v15`) : P(`M${n1(out * 0.35)} ${y - 20}h13v11h-13z`, "#fff8e8")
    }
    s += W(pen, [[-w / 2, 0], [-w / 2, -h - 14], [-w * 0.34, -h - 14], [-w * 0.27, -h - 2], [-w * 0.16, -h - 8], [-w * 0.1, -h + 18], [cut * 0.4, -h + 26], [-cut * 0.6, -h * 0.6], [cut, -h * 0.4], [0, 0]], wall)
    let a = "", b = ""
    for (let k = 0; k < floors; k++) for (let i = 0; i < 2; i++) {
        const d = `M${n1(-w * 0.43 + i * w * 0.2)} ${-k * fh - 24}h11v15h-11z`
        if (pen.rand() < 0.5) a += d
        else b += d
    }
    s += P(a, o.hole || "#a7a3b2") + (b ? P(b, "#f8f0dc") : "") + P(`M${n1(-w / 2 + 5)} -5h12M${n1(-w * 0.2)} -4h10M${n1(-w / 2 + 6)} ${-h - 4}h9`)
    // Rubble at the foot
    return s + W(pen, [[-w * 0.12, 0], [w * 0.02, -13], [w * 0.14, -9], [w * 0.26, -20], [w * 0.4, -10], [w * 0.6, 0]], o.rubble || "#d3c6bb", 2)
}
// Monument: rider who still has the plinth and lacks half an arm
function monument(pen, o) {
    const stone = o.wall || "#dcd3cb", bronze = o.bronze || "#9fbcae"
    let s = W(pen, box(-34, -10, 68, 10), stone, 0.4) + W(pen, [[-24, -10], [-20, -62], [20, -62], [24, -10]], stone, 0.6) + W(pen, box(-26, -68, 52, 7), stone, 0.3) + P("M-11 -48h22v18h-22z")
    s += P("M-24 -68L-20 -88C-26 -96 -22 -104 -12 -104L8 -104C14 -106 18 -114 22 -122L30 -120L36 -108L30 -106L25 -109C24 -100 22 -92 18 -88L28 -78L26 -73L15 -82L10 -86L-6 -85L-12 -68L-17 -68L-14 -84L-19 -68z", bronze)
    return s + P("M-7 -104C-8 -116 -7 -126 -2 -128C5 -127 6 -114 5 -104z", bronze) + C(-1, -134, 6, bronze) + P("M3 -122L16 -114M-4 -104l-1 13M-26 -96q-7 5 -8 15")
}
// Column of smoke that widens upwards and tips in the wind
function smoke(p, x, y, h, drift, o) {
    const n = Math.round(h / 34)
    for (let i = n; i >= 0; i--) {
        const t = i / n, r = 13 + 44 * t
        p.puff(x + drift * t * t + p.n(8 * t), y - h * t, r * 1.25, r * 0.92, { fill: mix(o.a, o.b, t), shade: mix(o.shade, o.b, t * 0.6), ink: o.ink, w: 2.8, curls: 2, n: 8 })
    }
}

// ================================================================ Backgrounds
export function wald() {
    const k = "#6b8f7f", soft = "#9bbcae"
    const p = start(91, "#cfe5dc", [[[[-20, 130], [600, 90], [1300, 150], [2180, 110]], "#e2efdc"], [[[-20, 290], [800, 240], [1500, 300], [2180, 250]], "#f8f1cf"]])
    // Low sun, light falls at a slant between the trunks
    p.circle(1290, 232, 112, "#fff3c4"); p.circle(1290, 232, 74, "#ffe39a", `stroke="#d9bd76" stroke-width="3"`)
    rays(p, 1290, 232, 92, 156, 28, "#e0c98a", 3)
    for (const [x, y, w] of [[1290, 262, 210], [1210, 286, 150], [420, 150, 230], [1810, 128, 210]]) { p.line([[x - w, y], [x, y - 5], [x + w, y + 3]], "#dbe8d6", 11, { smooth: true }); p.line([[x - w * 0.7, y + 9], [x + w * 0.6, y + 8]], soft, 2.2) }
    // Forest ridges, stronger from back to front. Mist lies between them.
    const veil = (y, amp, color, line) => {
        const c = p.curve([[-20, y], [360, y - amp], [820, y + amp * 0.6], [1240, y - amp * 0.4], [1700, y + amp], [2180, y - amp * 0.3]], 90, 4)
        p.fill(c.concat([[2180, 1040], [-20, 1040]]), color, { smooth: true })
        for (let i = 0; i < 17; i++) { const x = p.r(20, 2140), yy = yAt(c, x) + p.r(8, 46), l = p.r(36, 120); p.line([[x - l, yy], [x, yy - 3], [x + l, yy]], line, 2.4, { smooth: true }) }
    }
    const h0 = p.curve([[-20, 352], [260, 296], [560, 348], [860, 286], [1130, 362], [1480, 366], [1760, 292], [2010, 330], [2180, 288]], 50, 3)
    p.forest(row(p, h0, -10, 2170, 22, 30, 48), "#cfe0d6", soft, 1.8)
    p.fill(h0.concat([[2180, 1040], [-20, 1040]]), "#cfe0d6"); veil(404, 16, "#eef4e4", "#bcd2c4")
    const h1 = p.curve([[-20, 420], [300, 448], [620, 392], [960, 452], [1330, 470], [1640, 408], [1920, 440], [2180, 392]], 50, 3)
    p.forest(row(p, h1, -10, 2170, 30, 54, 84), "#b9d6c5", "#8db5a2", 2, "#a5c8b5")
    p.fill(h1.concat([[2180, 1040], [-20, 1040]]), "#b9d6c5"); veil(486, 13, "#e9f2df", "#b3ccbb")
    // Watchtower on the left ridge, hut in the clearing
    M.place(p, lookout, 640, 470, 1.36, { ink: k, w: 3 })
    const h2 = p.curve([[-20, 498], [240, 474], [540, 506], [800, 548], [1100, 566], [1420, 560], [1660, 520], [1900, 486], [2180, 500]], 44, 3)
    const near = row(p, h2, -10, 2170, 34, 74, 122).filter(t => t[0] < 560 || (t[0] > 716 && t[0] < 880) || t[0] > 1530)
    p.forest(near, "#a3cbb0", "#6f9d87", 2.4, "#8ab79c")
    p.fill(h2.concat([[2180, 1040], [-20, 1040]]), "#cde2ae"); p.ribbon(h2, "#83a983", 4)
    p.hatch(h2.concat([[2180, 640], [-20, 640]]), 4, 27, "#a8c791", 2.4, { min: 10, max: 34, keep: 0.4 })
    M.place(p, cabin, 1010, 566, 1.3, { ink: k, w: 3.2 })
    p.line([[1050, 440], [1060, 412], [1046, 390], [1064, 362], [1056, 338]], "#b7c8bf", 6, { smooth: true })
    // Clear-cut with log pile, stumps and a deer
    let logs = ""
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) logs += C(-65 + 13 * r + 26 * i, -13 - 22.5 * r, 13, i % 2 ? "#e9cda0" : "#e2c08f") + C(-65 + 13 * r + 26 * i, -13 - 22.5 * r, 6)
    p.raw(`<g transform="translate(1246 572)" fill="none" stroke="${k}" stroke-width="3">${logs}</g>`)
    for (const [x, y] of [[880, 580], [1130, 584], [1350, 582], [1480, 578]]) p.raw(`<g fill="#d9b994" stroke="${k}" stroke-width="2.8" stroke-linejoin="round"><path d="M${x - 18} ${y}q6 -8 5 -24h26q-1 16 6 24z"/><ellipse cx="${x}" cy="${y - 24}" rx="13" ry="5" fill="#f0dcb6"/></g>`)
    M.place(p, stag, 1420, 576, 1.12, { ink: k, w: 2.8, fur: "#d5b595" })
    for (let i = 0; i < 9; i++) { const x = p.pick([p.r(760, 960), p.r(1090, 1180), p.r(1480, 1640)]); bush(p, x, yAt(h2, x) + p.r(8, 30), p.r(9, 16), "#b5d596", "#83a983", "#8fb87c") }
    // Old trees frame the picture
    const bark = { fill: "#cdb79f", shade: "#b39d8a", grain: "#95816f", ink: "#7c8577" }, needle = { fill: "#a9cfae", shade: "#7faf8f", ink: "#6f9d87" }
    trunk(p, 1950, 640, 46, -80, bark); trunk(p, 2112, 690, 58, -80, bark); trunk(p, 60, 700, 60, -80, bark); trunk(p, 236, 630, 38, -80, bark)
    bough(p, 270, 96, 220, 1, needle); bough(p, 200, 168, 150, -1, needle); bough(p, 1912, 110, 230, -1, needle); bough(p, 1990, 190, 130, 1, needle); bough(p, 110, 44, 190, 1, needle); bough(p, 2060, 36, 180, -1, needle)
    const g = p.curve([[-20, 640], [280, 612], [700, 626], [1200, 634], [1700, 620], [2180, 646]], 80, 3)
    p.fill(g.concat([[2180, 1040], [-20, 1040]]), "#c3dba6"); p.ribbon(g, "#83a983", 4)
    p.birds([[800, 176, 1.2], [852, 154, 0.9], [1560, 214, 1.1], [1606, 238, 0.9]], k, 3)
    return p
}

export function ruinen() {
    const k = "#7f7c8d", soft = "#aeabb8", stone = "#eadbc6", hole = "#aaa6b6"
    const p = start(92, "#e3dfe8", [[[[-20, 140], [600, 180], [1300, 120], [2180, 170]], "#f0e4e2"], [[[-20, 310], [900, 350], [1500, 300], [2180, 340]], "#f9dcc8"]])
    p.circle(1330, 214, 92, "#fbeee0", `stroke="#d9b9a4" stroke-width="3"`)
    for (const [x, y, w] of [[1330, 196, 190], [1390, 228, 150], [1270, 252, 170], [420, 104, 240], [1900, 96, 210], [860, 140, 150]]) { p.line([[x - w, y], [x, y - 5], [x + w, y + 3]], "#d9d2da", 12, { smooth: true }); p.line([[x - w * 0.7, y + 10], [x + w * 0.6, y + 9]], soft, 2.2) }
    // Smoke above the distant city
    const grey = { a: "#cfc8cf", b: "#e6dfe3", shade: "#b9b1bc", ink: soft }
    smoke(p, 604, 520, 370, -150, grey); smoke(p, 1650, 520, 400, 170, grey)
    // Distant roofs, broken everywhere
    let far = [[-20, 560]], x = -20
    while (x < 2180) {
        const w = p.r(38, 96), h = 560 - p.r(50, 168), kind = p.rand()
        if (kind < 0.42) far.push([x, h], [x + w * 0.3, h + 4], [x + w * 0.42, h + 26], [x + w * 0.6, h + 20], [x + w * 0.74, h + 58], [x + w, h + 70])
        else if (kind < 0.62) far.push([x, h], [x + w / 2, h - 26], [x + w, h])
        else if (kind < 0.76) far.push([x, h + 40], [x + w * 0.42, h + 40], [x + w * 0.45, h - 56], [x + w * 0.62, h - 44], [x + w * 0.65, h + 40], [x + w, h + 40])
        else far.push([x, h + 50], [x + w * 0.4, h + 62], [x + w * 0.5, h], [x + w, h])
        x += w
    }
    far.push([2180, 560])
    far = p.wobble(far, 1.6, 40)
    p.fill(far, "#d5d2dc"); p.hatch(far, 90, 15, "#bfbbc9", 2, { min: 10, max: 50, keep: 0.42 }); p.line(far, soft, 2.6)
    // Left: torn-open tenement buildings
    M.place(p, openHouse, 110, 564, 1.5, { ink: k, w: 3.2, floors: 6, wall: "#eacbb0", hole })
    M.place(p, M.brickBlock, 316, 564, 1.32, { ink: k, w: 3.2, bw: 112, h: 158, nx: 5, ny: 5, jag: true, wall: "#dcc7cc", light: "#f6eadb", hole, dark: "#c3aab4" })
    M.place(p, openHouse, 492, 566, 1.22, { ink: k, w: 3.2, floors: 4, wall: "#ecd8b4", hole, flip: true })
    // Cathedral
    M.place(p, cathedral, 780, 566, 1.34, { ink: k, w: 3.2, wall: stone, dark: "#cdb7a4", hole, roof: "#b3b9c6" })
    // Dome ruin above the vanishing point
    M.place(p, dome, 1180, 566, 1.36, { ink: k, w: 3.2, wall: "#e4dad2", dark: "#c8bcb6", hole, iron: "#cba695" })
    M.place(p, monument, 1416, 572, 1.18, { ink: k, w: 3, bronze: "#adc8ba" })
    // Right: cracked viaduct with a fallen wagon
    p.raw(`<g fill="#e2d2c2" stroke="${k}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M1500 420h196l-8 12 10 10 -14 14h-16v108h-36v-70q-32 -46 -64 0v70h-36v-110h-32z"/><path d="M1884 420h296v34h-20v112h-38v-70q-34 -46 -68 0v70h-38v-70q-34 -46 -68 0v70h-32v-108l-20 -12 8 -14 -14 -4z"/><path fill="none" d="M1510 446h166M1896 448h284M1520 420v-18M1552 420v-18M1584 420v-18M1616 420v-18M1514 402h110l30 14M1930 420v-18M1962 420v-18M1994 420v-18M2026 420v-18M2058 420v-18M2090 420v-18M2122 420v-18M2154 420v-18M1930 402h250M1540 470h12M1640 480h14M2000 478h12M2126 520h14M1912 500h12M1644 530h12"/><path fill="none" d="M1690 426q34 16 46 54M1692 436q26 14 34 40M1880 424q-22 10 -30 40"/></g>`)
    p.raw(`<g transform="translate(1786 516) rotate(38)" fill="#b9cfd3" stroke="${k}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M-86 -34q0 -10 10 -10h152q10 0 10 10v56h-172z"/><path fill="#f3e3c4" d="M-86 0h172v22h-172z"/><path fill="#f7f3ec" d="M-74 -32h24v22h-24zM-42 -32h24v22h-24zM-10 -32h24v22h-24zM54 -32h24v22h-24z"/><path fill="#8f8c9d" d="M22 -32h24v22h-24z"/><circle cx="-54" cy="26" r="9" fill="#c5c0ca"/><circle cx="-28" cy="26" r="9" fill="#c5c0ca"/><circle cx="32" cy="26" r="9" fill="#c5c0ca"/><circle cx="58" cy="26" r="9" fill="#c5c0ca"/></g>`)
    M.place(p, M.brickBlock, 2084, 420, 0.9, { ink: k, w: 3, bw: 96, h: 150, nx: 4, ny: 5, jag: true, wall: "#e2cbb8", light: "#f6eadb", hole, dark: "#c9ae9c" })
    // Field of rubble in front
    const heap = p.fractal([[-20, 566], [170, 548], [250, 570], [420, 552], [560, 572], [760, 562], [960, 574], [1060, 556], [1220, 570], [1420, 572], [1560, 560], [1740, 548], [1800, 540], [1900, 562], [2060, 552], [2180, 566]], 0.07, 22)
    p.fill(heap.concat([[2180, 1040], [-20, 1040]]), "#dcd5d6"); p.ribbon(heap, k, 4.5)
    for (let i = 0; i < 54; i++) { const bx = p.r(0, 2160), by = yAt(heap, bx) + p.r(3, 46), s = p.r(6, 15); p.fill(p.wobble([[bx - s, by + s * 0.5], [bx - s * 0.7, by - s * 0.5], [bx + s * 0.5, by - s * 0.7], [bx + s, by + s * 0.5]], 1, 20, true), p.pick(["#cbbfc0", "#e8d5c2", "#c3c0cc"])); p.line([[bx - s, by + s * 0.5], [bx - s * 0.7, by - s * 0.5], [bx + s * 0.5, by - s * 0.7], [bx + s, by + s * 0.5]], soft, 2.4) }
    for (const [bx, by, a, b] of [[236, 560, -30, -62], [246, 562, 14, -54], [986, 566, 42, -46], [994, 568, -8, -60], [1868, 556, -26, -58]]) p.line([[bx, by], [bx + a * 0.6, by + b * 0.7], [bx + a, by + b]], "#b58e7c", 5, { smooth: true })
    p.birds([[960, 196, 1.3], [1010, 172, 1], [918, 164, 0.9], [560, 210, 1], [1500, 150, 1.1], [1548, 176, 0.9]], k, 3.4)
    return p
}

// ================================================================ Selection images
const at = (top, x) => yAt(top, x) + 3
function tWald() {
    const pal = PALETTES.wald, k = "#5f8574", a = open(61, "#c3e0d4", [[[[-40, 60], [240, 44], [520, 66]], "#e0eed6"], [[[-40, 104], [240, 92], [520, 108]], "#fbf0c0"]])
    a.circle(246, 66, 34, "#fff0b8"); a.circle(246, 66, 23, "#ffdf86", `stroke="#d9b55c" stroke-width="2"`)
    const line = (y, d) => a.curve([[-6, y], [120, y - d], [250, y + d], [370, y - d * 0.4], [486, y]], 22, 1)
    const trees = (l, step, h0, h1) => { const out = []; for (let x = -4; x < 484; x += step * a.r(0.7, 1.3)) out.push([x, yAt(l, x) + 4, a.r(h0, h1)]); return out }
    const h0 = line(128, 10); a.forest(trees(h0, 19, 24, 38), "#c4dccc", "#8fb5a2", 1.5); a.fill(h0.concat([[486, 300], [-6, 300]]), "#c4dccc")
    const mist = line(146, 5); a.fill(mist.concat([[486, 300], [-6, 300]]), "#eef4e0", { smooth: true })
    const h1 = line(176, 7); a.forest(trees(h1, 28, 50, 72), "#97c6a5", "#5f957c", 1.8, "#79ae8c"); a.fill(h1.concat([[486, 300], [-6, 300]]), "#bfdc9c"); a.line(h1, "#7ba678", 2)
    M.place(a, lookout, 368, 188, 0.56, { ink: k, w: 2, wood: "#dda977", roof: "#c97f5f" })
    M.place(a, cabin, 226, 192, 0.52, { ink: k, w: 2, wood: "#dca873", roof: "#9fb795" })
    const top = a.curve([[-6, 218], [96, 228], [220, 224], [330, 236], [486, 208]], 16, 1.5)
    ground(a, top, pal, { thick: 11 })
    // Log pile and old tree in the foreground, strong as in the game
    let logs = ""
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const x = 148 + 10 * r + 20 * i, y = at(top, 178) - 10 - 17.4 * r; logs += `<circle cx="${n1(x)}" cy="${n1(y)}" r="10" fill="${(i + r) % 2 ? pal.masonry : "#f0c78c"}"/><circle cx="${n1(x)}" cy="${n1(y)}" r="4.600" fill="none" stroke="${pal.masonryDark}" stroke-width="1.6"/>`.replace("4.600", "4.6") }
    a.raw(`<g stroke="${pal.ink}" stroke-width="3">${logs}</g>`)
    const y = at(top, 72)
    a.raw(`<g stroke="${pal.ink}" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"><path fill="${pal.steel}" d="M48 ${n1(y + 3)}q10 -14 10 -40l2 -92h22l3 92q0 26 12 40z"/><path fill="none" stroke="#6b452b" stroke-width="2.6" d="M66 ${n1(y - 14)}v-22M76 ${n1(y - 30)}v-24M67 ${n1(y - 56)}v-20M75 ${n1(y - 76)}v-22M80 ${n1(y - 8)}l4 8"/><path fill="none" d="M84 ${n1(y - 62)}l17 -14M59 ${n1(y - 48)}l-14 -10"/></g>`.replace("3.400", "3.4"))
    const pad = (x, yy, w) => a.raw(`<path fill="#2f7f4c" stroke="${pal.ink}" stroke-width="3" stroke-linejoin="round" d="M${n1(x - w)} ${n1(yy)}a${n1(w * 0.36)} ${n1(w * 0.36)} 0 0 1 ${n1(w * 0.42)} ${n1(-w * 0.34)}a${n1(w * 0.48)} ${n1(w * 0.48)} 0 0 1 ${n1(w * 0.9)} ${n1(-w * 0.04)}a${n1(w * 0.36)} ${n1(w * 0.36)} 0 0 1 ${n1(w * 0.62)} ${n1(w * 0.4)}q${n1(-w * 0.9)} ${n1(w * 0.34)} ${n1(-w * 1.94)} 0z"/><path fill="none" stroke="#79c06a" stroke-width="2.4" stroke-linecap="round" d="M${n1(x - w * 0.5)} ${n1(yy - w * 0.22)}l${n1(w * 0.24)} ${n1(-w * 0.12)}M${n1(x)} ${n1(yy - w * 0.36)}l${n1(w * 0.24)} ${n1(-w * 0.05)}"/>`)
    pad(42, y - 108, 32); pad(102, y - 118, 34); pad(56, y - 138, 34); pad(92, y - 156, 28)
    put(a, "tanne", 308, at(top, 308), 70); put(a, "tanne", 424, at(top, 424), 78); put(a, "tanne", 460, at(top, 460), 58)
    // Fly agarics at the forest edge
    for (const [x, s] of [[252, 1], [268, 0.7]]) { const yy = at(top, x); a.raw(`<g transform="translate(${x} ${n1(yy)}) scale(${s})" stroke="${pal.ink}" stroke-width="2.6" stroke-linejoin="round"><path fill="#fff1d2" d="M-4 1l1 -14h6l2 14z"/><path fill="#d8432e" d="M-13 -11q2 -15 13 -15t13 15z"/><path fill="none" stroke="#fff6e4" stroke-linecap="round" d="M-5 -16h1M2 -20h1M6 -15h1"/></g>`) }
    return a
}
function tRuinen() {
    const pal = PALETTES.ruinen, k = "#737084", hole = "#a09cae", a = open(67, "#dcd8e4", [[[[-40, 62], [240, 46], [520, 66]], "#efe1e0"], [[[-40, 110], [240, 98], [520, 114]], "#fbd3b8"]])
    a.circle(352, 66, 28, "#fff0dc", `stroke="#d7ab90" stroke-width="2"`)
    for (const [x, y, l] of [[352, 58, 52], [366, 76, 40], [90, 28, 56]]) a.line([[x - l, y], [x, y - 2], [x + l, y]], "#d3cbd6", 5, { smooth: true })
    for (const [x, y, rx, ry] of [[250, 28, 46, 20], [224, 54, 32, 18], [206, 82, 24, 16], [194, 110, 18, 14], [188, 134, 13, 11]]) a.puff(x, y, rx, ry, { fill: "#d2cad3", shade: "#b5acba", ink: "#a39fb0", w: 2, curls: 2, n: 8 })
    M.place(a, openHouse, 42, 206, 0.68, { ink: k, w: 2.1, floors: 5, wall: "#ecc3a0", hole })
    M.place(a, cathedral, 158, 208, 0.56, { ink: k, w: 2, wall: "#f0dcbc", dark: "#cdb193", hole, roof: "#a5aec0" })
    M.place(a, dome, 326, 208, 0.56, { ink: k, w: 2, wall: "#e6dad2", dark: "#c2b4b0", hole, iron: "#d09a80" })
    const top = [[-6, 214], [120, 218], [200, 214], [206, 214], [210, 258], [300, 226], [316, 216], [400, 218], [486, 208]].flatMap((q, i, s) => i ? a.wobble([s[i - 1], q], 1.2, 24).slice(1) : [q])
    ground(a, top, pal, { thick: 6, deep: 274 })
    // Cellar hole: brick wall, the rubble ramp in front
    a.fill([[198, 214], [208, 214], [210, 262], [300, 262], [300, 269], [200, 269]], pal.masonry); a.line([[198, 214], [208, 214], [210, 260], [298, 228]], pal.ink, 3.2); a.line([[198, 214], [200, 269], [300, 269], [300, 230]], pal.ink, 2.4)
    // Remains of walls in front, strong as in the game
    const wall = (x, y, w, h, flip) => {
        const f = t => flip ? x + w * (1 - t) : x + w * t, o = [[f(0), y], [f(0), y - h], [f(0.22), y - h + 5], [f(0.34), y - h - 4], [f(0.42), y - h * 0.72], [f(0.6), y - h * 0.68], [f(0.7), y - h * 0.4], [f(0.88), y - h * 0.34], [f(1), y]]
        a.fill(o, pal.masonry)
        a.fill([[f(0.05), y - h * 0.86], [f(0.3), y - h * 0.92], [f(0.34), y - h * 0.66], [f(0.12), y - h * 0.6]], "#f2dfc0"); a.fill([[f(0.36), y - h * 0.3], [f(0.7), y - h * 0.32], [f(0.8), y - h * 0.08], [f(0.42), y - h * 0.05]], "#f2dfc0")
        for (let yy = y - 6; yy > y - h + 8; yy -= 9) { const t = a.r(0.04, 0.3); a.line([[f(t), yy], [f(t + 0.12), yy]], pal.masonryDark, 1.8) }
        for (const [t, v] of [[0.13, 0.78], [0.13, 0.42], [0.46, 0.42]]) { const q = [[f(t), y - h * v], [f(t + 0.18), y - h * v], [f(t + 0.18), y - h * (v - 0.22)], [f(t), y - h * (v - 0.22)]]; a.fill(q, "#e9e3ea"); a.line(q, pal.ink, 2.4, { closed: true }) }
        a.line(a.wobble(o, 0.8, 18, true), pal.ink, 3.4, { closed: true })
    }
    wall(92, 219, 84, 96); wall(392, 219, 74, 88, true)
    const stones = (x, s) => { const y = at(top, x); a.raw(`<g transform="translate(${x} ${n1(y)}) scale(${s})" stroke="${pal.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path fill="none" stroke-width="6" d="M4 -20l8 -20M-4 -18l-7 -16"/><path fill="none" stroke="${pal.steel}" stroke-width="2.4" d="M4 -20l8 -20M-4 -18l-7 -16"/><path fill="${pal.rock}" d="M-32 2l4 -14 13 -5 10 9 2 10z"/><path fill="${pal.masonry}" d="M-12 2l3 -20 16 -8 11 13 -2 15z"/><path fill="#ecc787" d="M14 2l3 -12 12 -3 6 15z"/></g>`) }
    stones(348, 1); stones(30, 0.9)
    return a
}
export const SCENES = { wald, ruinen }
export const THUMBS = { wald: tWald, ruinen: tRuinen }
