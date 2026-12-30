// Mission map of the Varland peninsula, 1560 × 1400, to art/campaign/map.png.
// Usage: node tools/eisenwall-art/kampagne-karte.mjs   (qml.exe must be on the search path)
//   kampagne-karte-land.mjs     coast, regions, routes, calm spots, paint ground
//   kampagne-karte-motive.mjs   mountains, trees, dunes, ruins
//   kampagne-karte-wall.mjs     Iron Wall, volcano, compass rose
//   kampagne-karte-bild.mjs     lay ink over paint ground, palette, PNG
//   kampagne-karte-szenen.mjs   scene images (separate call), building blocks in kampagne-karte-kulissen.mjs
// The mission locations come from rules/campaign/missions.mjs, the ground stays calm there.
import { teile, drin } from "../landmarken/plaettchen/grundlagen.mjs"
import { Pen } from "./landschaften-tusche.mjs"
import * as M from "./landschaften-motive.mjs"
import { print, S } from "./kampagne-karte-bild.mjs"
import { W, H, EDGE, REGIONS, COAST, LAKE, ISLES, RIVERS, ROADS, RAIL, WALL, free, room, regionAt, ground } from "./kampagne-karte-land.mjs"
import { INK, ink, area, fir, tree, peak, dune, rubble, crater, shellHouse, smoke, floe, berg, column, deadTree } from "./kampagne-karte-motive.mjs"
import { wall, volcano, compass, lava, PEAK, STREAMS } from "./kampagne-karte-wall.mjs"

const base = ground()
const p = new Pen(W, H, 90210)
p.coarse = 60
const things = []
const put = (y, f) => things.push({ y, f, n: things.length })
const motif = (fn, x, y, s, o = {}) => put(y, () => M.place(p, fn, x, y, s, Object.assign({ ink: INK, w: 1.7, s }, o)))

const ways = RIVERS.concat(ROADS, [RAIL]).map(l => teile(l, 9)).flat()
const open = (x, y, r) => ways.every(q => Math.hypot(q[0] - x, q[1] - y) > r)
const wallY = x => { for (let i = 1; i < WALL.length; i++) if (x <= WALL[i][0]) { const a = WALL[i - 1], b = WALL[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) } return 748 }
const offWall = (x, y, r) => y < wallY(x) - 34 - r || y > wallY(x) + 12 + r
const inside = (id, x, y, depth) => { if (x < 30 || y < 30 || x > W - 30 || y > H - 30 || !base.land(x, y) || base.depth(x, y) < 9) return false; const r = regionAt(x, y); return r.id === id && r.dist < -depth }
// Evenly scattered spots within a region
function scatter(id, sx, sy, depth, keep, way, fn, chance = 1) {
    const [bx, by, bw, bh] = REGIONS[id].box
    let odd = 0
    for (let y = by - 20; y < by + bh + 30; y += sy) { odd ^= 1; for (let x = bx - 20 + odd * sx / 2; x < bx + bw + 30; x += sx) {
        const X = x + p.n(sx * .3), Y = y + p.n(sy * .3), ok = p.rand() < chance
        if (ok && inside(id, X, Y, depth) && free(X, Y - 6, keep) && open(X, Y, way) && offWall(X, Y, 4)) fn(X, Y)
    } }
}
// Large motifs move from their desired spot to the nearest free one. w, h = dimensions, draw receives the location.
// sizes: reductions that are tried one after another if space is tight
const placed = [], hot = STREAMS.flatMap(s => teile(s, 9))
function mark(id, x, y, w0, h0, draw, sizes = [1]) {
    for (const s of sizes) { const w = w0 * s, h = h0 * s; for (let r = 0; r <= 110; r += 5) for (let k = 0; k < (r ? 20 : 1); k++) {
        const a = k / 20 * 2 * Math.PI + r, X = Math.round(x + Math.cos(a) * r), Y = Math.round(y + Math.sin(a) * r * .8), b = [X - w / 2, Y - h, X + w / 2, Y]
        if (![X - w * .3, X + w * .3].every(v => inside(id, v, Y, -14)) || !offWall(X, Y, 0) || room(b[0] + w * .12, b[1] + h * .1, b[2] - w * .12, b[3]) < 43) continue
        if (hot.some(q => q[0] > b[0] - 7 && q[0] < b[2] + 7 && q[1] > b[1] && q[1] < Y + 14)) continue
        if (placed.some(q => Math.min(b[2], q[2]) - Math.max(b[0], q[0]) > w * .28 && Math.abs(q[3] - Y) < Math.max(h, q[3] - q[1]) * .62)) continue
        placed.push(b); draw(X, Y, s); return
    } }
    console.log("No room for a motif in " + id)
}
const clear = (x, y, w, h) => placed.every(q => x + w / 2 < q[0] || x - w / 2 > q[2] || y < q[1] || y - h > q[3])

// --- Fields of the Grenzmark ------------------------------------------------------------------
{
    const colors = ["#DCCB78", "#B7C070", "#E9DA96", "#C2C97C", "#D4B968", "#A9B765"], grid = (i, j) => [40 + i * 66 + j * 9 + Math.sin(i * 2.1 + j) * 7, 1052 + j * 50 - i * 5 + Math.cos(j * 1.7 + i) * 6]
    for (let j = 0; j < 7; j++) for (let i = -1; i < 9; i++) {
        const q = [grid(i, j), grid(i + 1, j), grid(i + 1, j + 1), grid(i, j + 1)], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2
        if (!q.every(v => inside("grenzmark", v[0], v[1], -6)) || p.rand() < .16) continue
        const f = p.wobble(q.map(v => [cx + (v[0] - cx) * .93, cy + (v[1] - cy) * .9]), 1, 16, true)
        area(p, f, p.pick(colors), { op: .85 })
        if (p.rand() < .62) p.hatch(f, p.pick([-6, 84, -6]), 7, "#8C8246", 1, { min: 14, max: 60, keep: .85, p: 1, anchored: true, inset: 4 })
        p.line(f, "#7D7440", 1.3, { p: 1, closed: true })
    }
}
// --- Streets of Altenstadt and courtyard of the Werkstadt --------------------------------------
{
    const lane = (a, b) => { const q = teile([a, b], 6).filter(v => inside("altenstadt", v[0], v[1], 14)); if (q.length > 3) { p.line(p.wobble([q[0], q[q.length - 1]], 1.5, 40), "#F0DDB8", 9, { p: 1 }) } }
    for (let i = 0; i < 8; i++) { lane([1100 + i * 62, 740], [1130 + i * 60, 1150]); lane([1100, 790 + i * 60], [1520, 766 + i * 60]) }
    for (const [x0, y0, x1, y1] of [[622, 800, 740, 792], [690, 902, 850, 892], [840, 740, 980, 730], [950, 916, 960, 1000], [830, 990, 860, 900]]) p.line(p.wobble([[x0, y0], [x1, y1]], 1, 40), "#E6DDC4", 12, { p: 1 })
}
// --- Shadows and tracks in the calm ground ----------------------------------------------------
{
    const [bx, by, bw, bh] = REGIONS.duenenmeer.box
    for (let i = 0; i < 90; i++) { const x = p.r(bx, bx + bw), y = p.r(by, by + bh), l = p.r(14, 34); if (inside("duenenmeer", x, y, 4) && inside("duenenmeer", x + l, y, 4)) p.line([[x, y], [x + l * .4, y - 4], [x + l, y - 1]], "#D3A150", 1.4, { p: 1, smooth: true }) }
    for (let i = 0; i < 70; i++) { const x = p.r(300, 920), y = p.r(50, 262), l = p.r(10, 30); if (inside("frostkap", x, y, 2) && base.depth(x, y) > 16) p.line([[x, y], [x + l * .5, y - 3], [x + l, y]], "#A8C7D0", 1.6, { p: 1, smooth: true }) }
    for (let i = 0; i < 80; i++) { const x = p.r(980, 1480), y = p.r(320, 715), l = p.r(8, 22); if (inside("kesselberg", x, y, 4)) p.line([[x, y], [x + l * .4, y + p.n(5)], [x + l, y + p.n(4)]], "#7F5A4B", 1.4, { p: 1 }) }
}
lava(p)

// --- Waters and coast -------------------------------------------------------------------------
RIVERS.forEach((r, i) => { p.line(r, "#4F7F8B", i === 2 ? 11 : 8, { p: 1, smooth: true }); p.line(r, "#A7D2D8", i === 2 ? 7.5 : 5, { p: 1, smooth: true }) })
for (const l of [COAST, LAKE].concat(ISLES)) { ink(p, l, 2.3, { closed: true }) }
// Cliffs: short strokes inland where the rock drops to the south or east
COAST.forEach((a, i) => { const b = COAST[(i + 1) % COAST.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 5 || a[1] > 1370 || p.rand() < .3) return; for (const t of [.25, .7]) { const x = a[0] + dx * t, y = a[1] + dy * t, k = p.r(4, 9); ink(p, [[x, y], [x - dy / l * k, y + dx / l * k]], 1.2) } })
p.ripples(675, 865, 375, 590, 18, "#4F8C99", 1.5, { len: 12 })

// --- Map grid ---------------------------------------------------------------------------------
{
    const line = (a, b) => p.line([a, b], "#5D6B75", 1.2, { op: .38 })
    for (let x = 130; x < W; x += 130) line([x, EDGE], [x, H - EDGE])
    for (let y = 140; y < H; y += 140) line([EDGE, y], [W - EDGE, y])
}
// --- Routes -----------------------------------------------------------------------------------
for (const r of ROADS) { p.line(r, "#7A6440", 6.4, { p: 1, smooth: true }); p.line(r, "#F3E6BE", 3.6, { p: 1, smooth: true }) }
{
    p.line(RAIL, INK, 2, { p: 1, smooth: true })
    const q = teile(RAIL, 9)
    for (let i = 1; i < q.length - 1; i++) { const dx = q[i + 1][0] - q[i - 1][0], dy = q[i + 1][1] - q[i - 1][1], l = Math.hypot(dx, dy); ink(p, [[q[i][0] - dy / l * 4.6, q[i][1] + dx / l * 4.6], [q[i][0] + dy / l * 4.6, q[i][1] - dx / l * 4.6]], 1.8) }
}

// --- Hochalb ----------------------------------------------------------------------------------
const alp = { light: "#E2DDC8", dark: "#97A29F" }
for (const [x, y, w, h] of [[118, 470, 104, 96], [310, 392, 108, 100], [316, 530, 122, 108], [170, 545, 100, 92], [450, 372, 92, 82], [440, 474, 84, 74], [440, 640, 104, 78], [320, 640, 92, 68], [84, 610, 70, 60], [214, 340, 60, 42], [84, 400, 56, 46], [560, 440, 62, 50], [556, 560, 62, 50], [330, 300, 56, 34], [240, 520, 60, 50], [450, 420, 70, 60], [430, 510, 70, 60], [330, 470, 70, 62], [560, 520, 60, 50], [130, 540, 60, 50], [300, 590, 70, 50], [450, 330, 60, 44]]) mark("hochalb", x, y, w, h, (X, Y, s) => put(Y, () => peak(p, X, Y, w * s, h * s, alp)), [1, .78, .58, .42])
mark("hochalb", 160, 618, 44, 30, (x, y) => motif(M.chalet, x, y, .34, { roof: "#B5532A", wood: "#D9AE78", stone: "#C9CCC4" }))
mark("hochalb", 470, 545, 30, 36, (x, y) => motif(M.ibex, x, y, .5, { fur: "#A98560" }))
scatter("hochalb", 24, 17, -8, 52, 13, (x, y) => { if (p.rand() < .4) put(y, () => fir(p, x, y, p.r(15, 22), ["#7F9460", "#566B45"])) })

// --- Nebelwald --------------------------------------------------------------------------------
scatter("nebelwald", 19, 12.5, -13, 49, 9, (x, y) => put(y, () => fir(p, x, y, p.r(26, 40), p.pick([["#728D4B", "#4B6536"], ["#66824A", "#435C35"], ["#839A55", "#58713C"]]))))
// --- Grenzmark --------------------------------------------------------------------------------
mark("grenzmark", 170, 1206, 54, 66, (x, y) => motif(M.windmill, x, y, .42, { wall: "#F3E8CC", cap: "#B5532A", sail: "#FFF8E6", shade: "#D8C49A" }))
mark("grenzmark", 400, 1196, 60, 46, (x, y) => { motif(M.church, x - 6, y - 4, .36, { wall: "#F6ECD2", roof: "#B5532A", light: "#8FB3BC" }); motif(M.house, x - 32, y + 5, .42, { wall: "#E8C99A", roof: "#A9552F" }); motif(M.house, x + 32, y + 4, .42, { wall: "#F3E8CC", roof: "#A9552F" }) })
for (const [x, y, c, f] of [[260, 1180, "#E8C99A"], [80, 1230, "#F3E8CC"], [280, 1340, "#E8C99A", true], [424, 1340, "#F3E8CC"], [400, 1160, "#F3E8CC", true], [180, 1340, "#F3E8CC"], [270, 1060, "#E8C99A"]]) mark("grenzmark", x, y, 30, 24, (X, Y) => motif(M.house, X, Y, .42, { wall: c, roof: "#A9552F", flip: f }))
motif(M.balloon, 86, 1104, .4, { a: "#B5532A", b: "#F6EED6", c: "#6B7A3A" })
mark("grenzmark", 290, 1246, 40, 26, (x, y) => { motif(M.sheep, x - 8, y, .8); motif(M.sheep, x + 10, y - 8, .7, { flip: true }); motif(M.sheep, x - 4, y - 16, .7) })
scatter("grenzmark", 34, 25, -8, 56, 13, (x, y) => { if (clear(x, y, 14, 20)) put(y, () => tree(p, x, y, p.r(6, 9))) }, .5)

// --- Dünenmeer --------------------------------------------------------------------------------
mark("duenenmeer", 830, 1256, 90, 34, (x, y) => motif(M.ruin, x, y, .3, { stone: "#F7E6BC", dark: "#D3A768" }))
mark("duenenmeer", 706, 1106, 26, 48, (x, y) => motif(M.windPump, x, y, .42, { color: "#B5532A" }))
mark("duenenmeer", 950, 1254, 66, 20, (x, y) => { for (const dx of [-19, 1, 20]) motif(M.camel, x + dx, y + (dx === 1 ? 3 : 0), .42, { fur: "#B98A55", load: "#B5532A" }) })
for (const [x, y, w, h] of [[720, 1184, 126, 36], [880, 1100, 90, 26], [960, 1200, 122, 36], [716, 1336, 112, 32], [780, 1330, 92, 28], [970, 1340, 110, 34], [596, 1230, 82, 26], [1086, 1190, 84, 26], [570, 1340, 90, 28], [940, 1062, 86, 24], [722, 1270, 72, 22], [600, 1092, 74, 22], [1080, 1346, 66, 18], [560, 1160, 60, 18], [1070, 1066, 66, 20], [690, 1060, 70, 20]]) mark("duenenmeer", x, y, w, h, (X, Y, s) => put(Y, () => dune(p, X, Y, w * s, h * s)), [1, .7])

// --- Werkstadt --------------------------------------------------------------------------------
const mill = { brick: "#C0694A", band: "#F0E3C4", dark: "#8E4A32", wall: "#C97B56", roof: "#8D9A9C", light: "#F6E3A2", hole: "#5D6B75" }
const stack = (x, y, h, k = .42) => { motif(M.chimney, x, y, k, Object.assign({}, mill, { h })); put(y + .1, () => smoke(p, x + 2, y - h * k - 5, .72)) }
const hall = (x, y, s, bays) => motif(M.sawHall, x, y, s, Object.assign({}, mill, { bays }))
mark("werkstadt", 620, 800, 104, 60, (x, y) => { motif(M.coolingTower, x - 25, y, .42, { a: "#DDD8C6", b: "#A7ADA6" }); motif(M.coolingTower, x + 27, y - 6, .36, { a: "#DDD8C6", b: "#A7ADA6" }) })
mark("werkstadt", 700, 890, 62, 84, (x, y) => { stack(x + 12, y - 20, 150); stack(x + 28, y - 16, 118); hall(x, y, .32, 3) })
mark("werkstadt", 910, 800, 84, 70, (x, y) => { stack(x - 28, y - 12, 140); hall(x, y, .34, 4) })
mark("werkstadt", 850, 890, 60, 66, (x, y) => { motif(M.brickBlock, x - 20, y - 24, .3, Object.assign({}, mill, { jag: true })); motif(M.towerCrane, x - 6, y, .3, { color: "#E0A82E", fill: "#F3DC9C", weight: "#8D9A9C", h: 210 }) })
mark("werkstadt", 960, 926, 56, 60, (x, y) => { stack(x - 20, y - 14, 130); hall(x, y, .3, 3) })
mark("werkstadt", 720, 1000, 54, 26, (x, y) => hall(x, y, .3, 3))
mark("werkstadt", 860, 1016, 50, 60, (x, y) => { motif(M.brickBlock, x - 8, y, .3, mill); stack(x + 12, y + 1, 140, .38) })
mark("werkstadt", 600, 890, 50, 60, (x, y) => { motif(M.brickBlock, x - 8, y, .32, mill); stack(x + 10, y - 8, 130, .38) })
for (const [x, y, k] of [[940, 780, .36], [1070, 900, .34], [590, 990, .3]]) mark("werkstadt", x, y, 28, 54 * k / .36, (X, Y) => motif(M.waterTower, X, Y, k, { color: "#7FA3A0", dark: "#5C7F7E", roof: "#B5532A" }))
for (const [x, y] of [[1066, 800], [840, 840]]) mark("werkstadt", x, y, 30, 34, (X, Y) => motif(M.brickBlock, X, Y, .28, Object.assign({}, mill, { jag: true })))
scatter("werkstadt", 38, 27, -8, 58, 14, (x, y) => {
    if (!clear(x, y, 36, 20)) return
    const k = p.rand()
    if (k < .34) motif(M.house, x, y, .4, { wall: p.pick(["#C97B56", "#D9C7A2"]), roof: "#77868B" })
    else if (k < .68) put(y, () => { for (const dx of [-9, 7]) { const c = [[x + dx - 7, y], [x + dx - 7, y - 11], [x + dx, y - 14], [x + dx + 7, y - 11], [x + dx + 7, y]]; area(p, c, "#C9CDC4"); area(p, [[x + dx + 2, y], [x + dx + 2, y - 12], [x + dx + 7, y - 11], [x + dx + 7, y]], "#8D989C"); ink(p, c, 1.7, { closed: true }) } })
    else put(y, () => { const c = [[x - 17, y], [x - 7, y - 11], [x + 2, y - 8], [x + 8, y - 13], [x + 18, y]]; area(p, c, "#8C7F70"); area(p, [[x + 8, y - 13], [x + 18, y], [x + 2, y], [x + 5, y - 6]], "#655A4E"); ink(p, c, 1.7, { closed: true }) })
})

// --- Altenstadt -------------------------------------------------------------------------------
mark("altenstadt", 1230, 950, 52, 72, (x, y) => motif(M.church, x - 6, y, .5, { wall: "#EAD6AE", roof: "#8D7A66", light: "#5A4636" }))
for (const [x, y] of [[1330, 1070], [1330, 960], [1400, 850], [1240, 800], [1480, 990], [1250, 1100]]) mark("altenstadt", x, y, 46, 18, (X, Y) => put(Y, () => { crater(p, X - 8, Y - 6, 10); rubble(p, X + 12, Y, 20) }))
scatter("altenstadt", 33, 25, -8, 55, 10, (x, y) => { if (clear(x, y, 30, 26)) put(y, () => shellHouse(p, x, y, p.r(20, 30), p.r(20, 38))) }, .92)

// --- Kesselberg -------------------------------------------------------------------------------
put(PEAK[1], () => volcano(p))
placed.push([PEAK[0] - 120, PEAK[1] - 180, PEAK[0] + 120, PEAK[1]])
for (const [x, y, w, h] of [[1010, 470, 64, 48], [1450, 486, 62, 48], [1490, 420, 50, 40], [1040, 590, 66, 46], [1470, 620, 66, 48], [1000, 660, 50, 36], [1110, 450, 60, 44], [1070, 380, 62, 44], [1120, 338, 56, 34], [1480, 700, 60, 40], [1300, 630, 50, 32], [1150, 720, 46, 28]]) mark("kesselberg", x, y, w, h, (X, Y, s) => put(Y, () => peak(p, X, Y, w * s, h * s, { light: "#AF8573", dark: "#6E5049", snow: 0, ribs: 1, w: 2.1 })), [1, .7])
for (const [x, y, n] of [[1030, 700, 4], [1340, 700, 5], [1460, 560, 5], [1000, 400, 3]]) mark("kesselberg", x, y, n * 7, 30, (X, Y) => put(Y, () => column(p, X, Y, n)))
for (const [x, y] of [[1140, 500], [1440, 690], [1020, 520], [1470, 540], [1210, 660], [1000, 600]]) mark("kesselberg", x, y, 14, 22, (X, Y) => put(Y, () => deadTree(p, X, Y, p.r(16, 24))))

// --- Frostkap ---------------------------------------------------------------------------------
const ice = { light: "#F4F7F5", dark: "#A9C5CF", snow: .6, ribs: 1, w: 2.1 }
mark("frostkap", 780, 236, 58, 34, (x, y) => motif(M.station, x, y, .34, { a: "#C4552F", b: "#F6EED6", flag: "#F2B21B" }))
for (const [x, y, w, h] of [[340, 160, 70, 60], [640, 128, 70, 62], [500, 190, 78, 62], [340, 250, 76, 48], [640, 262, 78, 50], [780, 160, 72, 56], [850, 220, 70, 50], [780, 90, 56, 36], [330, 90, 50, 34], [500, 262, 70, 36], [880, 180, 54, 40], [900, 262, 60, 34], [620, 200, 44, 34], [560, 150, 44, 30]]) mark("frostkap", x, y, w, h, (X, Y) => put(Y, () => peak(p, X, Y, w, h, ice)))
scatter("frostkap", 26, 17, -8, 54, 12, (x, y) => { if (p.rand() < .36) put(y, () => fir(p, x, y, p.r(15, 21), ["#8FA79A", "#647F76"], true)) })
put(199, () => floe(p, 178, 214, 62))
motif(M.bear, 180, 214, .5, { fur: "#FFFDF4" })

// --- Land between the regions -----------------------------------------------------------------
for (let y = 300; y < 1380; y += 22) for (let x = 60; x < 1520; x += 27) {
    const X = x + p.n(10), Y = y + p.n(8), r = p.rand()
    if (r > .34 || !base.land(X, Y) || base.depth(X, Y) < 14 || drin([X, Y], LAKE) || !free(X, Y - 6, 56) || !open(X, Y, 13) || !offWall(X, Y, 8)) continue
    const reg = regionAt(X, Y)
    if (reg.dist < -2 || (reg.id === "kesselberg" && Y < 700) || reg.id === "duenenmeer") continue
    put(Y, () => r < .17 ? fir(p, X, Y, p.r(17, 25), ["#8A9C5A", "#5F7440"]) : tree(p, X, Y, p.r(6, 9)))
}
// --- Spiegelsee, sea --------------------------------------------------------------------------
put(486, () => { const isle = [[728, 486], [744, 470], [790, 462], [828, 472], [838, 488], [800, 500], [752, 500]]; area(p, isle, "#B9C07C", { smooth: true }); ink(p, isle, 2, { closed: true, smooth: true }); fir(p, 748, 488, 22); fir(p, 822, 490, 20) })
motif(M.church, 780, 490, .4, { wall: "#F3E8CC", roof: "#6B7A3A", light: "#5A4636" })
for (const [x, y, k, f] of [[700, 420, 1, false], [864, 540, .9, true]]) put(y, () => { const m = f ? -1 : 1, q = (a, b) => [x + a * k * m, y + b * k]; area(p, [q(2, -26), q(2, -5), q(17, -5)], "#F8F1DC"); ink(p, [q(2, -26), q(2, -5), q(17, -5)], 1.5, { closed: true }); area(p, [q(-14, -4), q(16, -4), q(10, 4), q(-9, 4)], "#B5532A"); ink(p, [q(-14, -4), q(16, -4), q(10, 4), q(-9, 4)], 1.6, { closed: true }) })
for (const [x, y, w] of [[132, 168, 26], [120, 258, 26], [108, 210, 22], [230, 74, 32], [76, 168, 24], [986, 74, 36], [1030, 170, 30], [984, 214, 24], [1072, 226, 26]]) put(y, () => floe(p, x, y, w))
for (const [x, y, w, h] of [[188, 122, 58, 46], [1070, 92, 62, 50], [90, 84, 40, 32]]) put(y + 40, () => berg(p, x, y, w, h))
motif(M.steamer, 1366, 128, .44, { hull: "#4E6470", red: "#B5532A", white: "#F6EED6" })
put(141, () => { for (const [dx, l] of [[-66, 22], [-80, 34], [-60, 48]]) p.line([[1366 + dx - l, 132 + (l - 22) / 3], [1366 + dx, 130 + (l - 22) / 3]], "#E9F4F0", 2, { p: 1 }) })
for (const [x, y] of [[1150, 146], [1168, 152], [1226, 150], [1214, 132]]) put(y, () => fir(p, x, y, 22))
put(147, () => { const t = [[1186, 146], [1189, 100], [1203, 100], [1206, 146]]; area(p, t, "#F6EED6"); area(p, [[1187.5, 124], [1188.5, 112], [1203.500, 112], [1204.500, 124]], "#B5532A"); ink(p, t, 1.8, { closed: true }); const c = [[1186, 100], [1190, 88], [1202, 88], [1206, 100]]; area(p, c, "#F2B21B"); ink(p, c, 1.8, { closed: true }); area(p, [[1187, 88], [1196, 79], [1205, 88]], "#5D6B75"); ink(p, [[1187, 88], [1196, 79], [1205, 88]], 1.8, { closed: true }) })
put(1296, () => { tree(p, 1236, 1290, 8); tree(p, 1256, 1284, 7) })
for (const [x, y] of [[1000, 130], [1440, 80], [1470, 240], [1296, 214], [1180, 1236], [1330, 1366], [1150, 1290], [48, 210], [250, 150]]) p.birds([[x, y, .5]], INK, 1.5)

for (const seg of wall(p, WALL, x => RIVERS[2].concat(ROADS.flat()).some(q => Math.abs(q[0] - x) < 15 && Math.abs(q[1] - wallY(x)) < 14))) put(seg.y, seg.f)
for (const t of things.sort((a, b) => a.y - b.y || a.n - b.n)) t.f()

compass(p, 1404, 1274, 74)
// --- Frame with graduated border --------------------------------------------------------------
{
    const e = EDGE, frame = (a, b, c) => p.raw(`<path fill="${c}" fill-rule="evenodd" d="M${a} ${a}H${W - a}V${H - a}H${a}zM${b} ${b}V${H - b}H${W - b}V${b}z"/>`)
    frame(0, e, "#EBDDB0"); frame(e - 9, e - 2, "#F8F1DA")
    for (let i = 0; i < 24; i += 2) { const x = i * 65; p.raw(`<path fill="${INK}" d="M${Math.max(x, e)} ${e - 9}H${Math.min(x + 65, W - e)}V${e - 2}H${Math.max(x, e)}zM${Math.max(x, e)} ${H - e + 2}H${Math.min(x + 65, W - e)}V${H - e + 9}H${Math.max(x, e)}z"/>`) }
    for (let i = 0; i < 20; i += 2) { const y = i * 70; p.raw(`<path fill="${INK}" d="M${e - 9} ${Math.max(y, e)}V${Math.min(y + 70, H - e)}H${e - 2}V${Math.max(y, e)}zM${W - e + 2} ${Math.max(y, e)}V${Math.min(y + 70, H - e)}H${W - e + 9}V${Math.max(y, e)}z"/>`) }
    const rect = (a, w) => p.raw(`<rect x="${a}" y="${a}" width="${W - 2 * a}" height="${H - 2 * a}" fill="none" stroke="${INK}" stroke-width="${w}"/>`)
    rect(2, 4); rect(e - 9, 1.6); rect(e - 1, 2.4)
}
print("map.png", W, H, base.rgb, p.svg().replace(`width="${W}" height="${H}"`, `width="${W * S}" height="${H * S}"`), 96)
