// Scene images of the campaign to art/campaign/scene-*.png, 2160 wide.
// Usage: node tools/eisenwall-art/kampagne-karte-szenen.mjs [start garage werkstatt haendler sieg niederlage]
// Dimensions and calm areas: docs/IRON-WALL-CAMPAIGN.md section 15.
import { Pen } from "./landschaften-tusche.mjs"
import { print, S } from "./kampagne-karte-bild.mjs"
import { tank, barrel, wreck, COLORS } from "./panzer-fahrzeuge.mjs"
import { shell } from "./panzer-symbole.mjs"
import { sheet, STEEL } from "./panzer-tusche.mjs"
import { shade3, ink, flat, box, bigTower, bigWall, hill, ruinLine, plume, crate, drum, sprig, teeth, junipers, INK } from "./kampagne-karte-kulissen.mjs"

const W = 2160
const pen = (h, seed) => { const p = new Pen(W, h, seed); p.coarse = 40; return p }
const done = (name, p, base, colors) => print(name, W, p.h, base, p.svg().replace(`width="${W}" height="${p.h}"`, `width="${W * S}" height="${p.h * S}"`), colors)
const bands = (p, list) => { for (const [y, c, amp] of list) p.fill(p.curve([[-60, y], [420, y - amp], [980, y + amp * .7], [1500, y - amp * .5], [2220, y + amp * .4]], 90, 3).concat([[2260, p.h + 60], [-100, p.h + 60]]), c, { smooth: true }) }

// Tank of the duel in a different colour. x, y = centre of the bottom edge of the track
const OLIVE = { light: "#B3C26C", base: "#74863B", dark: "#465426" }
function vehicle(p, type, tone, x, y, k, o = {}) {
    const from = COLORS.gruen, swap = s => ["light", "base", "dark"].reduce((t, q) => t.split(from[q]).join(tone[q]), s)
    p.raw(`<g transform="translate(${x} ${y}) rotate(${o.tilt || 0}) scale(${o.flip ? -k : k} ${k}) translate(-144 -174)"><g transform="translate(144 64) rotate(${-(o.angle || 0)}) translate(0 -16)">${swap(barrel(type))}</g>${swap(tank(type, "gruen"))}</g>`)
}

const SCENES = {
    start() {
        const p = pen(1620, 311)
        bands(p, [[210, "#38505B", 26], [440, "#587A7F", 30], [590, "#A9AE8C", 24], [690, "#E9BE68", 20], [790, "#F8D98A", 14]])
        // Sun behind the mountains
        for (const [r, c] of [[250, "#F2C46C"], [190, "#F9DB8C"], [132, "#FFF1C2"]]) p.circle(1180, 770, r, c)
        for (const [x, y, w, c] of [[1500, 250, 520, "#48626C"], [1840, 170, 440, "#48626C"], [980, 520, 380, "#7F9789"], [420, 560, 420, "#7F9789"], [1700, 560, 460, "#7F9789"]]) p.fill([[x - w / 2, y], [x - w * .2, y - 26], [x + w * .1, y - 20], [x + w * .3, y - 34], [x + w / 2, y - 4], [x + w * .2, y + 12], [x - w * .25, y + 10]], c, { smooth: true })
        p.birds([[1330, 420, 1.4], [1392, 392, 1.1], [1296, 372, .9], [1452, 436, 1]], "#2C3841", 4)
        // Distant range
        p.range([[-40, 830], [120, 650, 1], [250, 740], [400, 590, 1], [560, 730], [700, 640, 1], [860, 760], [1010, 690, 1], [1150, 800]], { base: 900, fill: "#B9B48F", shade: "#7F8C7E", shadeOp: .9, ink: "#4A544C", w: 4, spurs: 2, stride: 40, hatchGap: 13, hatchW: 2, snow: { line: 690, color: "#FFF6DC", depth: 34, step: 22 } })
        p.range([[1240, 830], [1400, 660, 1], [1540, 750], [1700, 570, 1], [1880, 720], [2020, 610, 1], [2240, 800]], { base: 900, fill: "#B9B48F", shade: "#7F8C7E", shadeOp: .9, ink: "#4A544C", w: 4, spurs: 2, stride: 40, hatchGap: 13, hatchW: 2, snow: { line: 680, color: "#FFF6DC", depth: 34, step: 22 } })
        hill(p, [[-60, 850], [500, 812], [1000, 850], [1500, 816], [2220, 846]], "#9BA163", "#7F8A4C")
        for (const [x, y, k] of [[840, 830, 1], [1520, 812, .8]]) plume(p, x, y, k)
        // The broken wall runs from left to right into the distance
        bigWall(p, 1080, 1330, 868, 850, 58); bigTower(p, 1350, 852, 40, 96, {}); bigWall(p, 1372, 1480, 850, 846, 48, true)
        bigTower(p, 1056, 878, 58, 142, { broken: true }); bigWall(p, 700, 800, 926, 916, 110, true); ruinLine(p, 818, 1010, 912, 40)
        bigTower(p, 640, 948, 92, 244, { flag: "#A3231B" }); bigWall(p, 250, 560, 1000, 960, 168); bigTower(p, 170, 1024, 128, 356, {}); bigWall(p, -60, 60, 1040, 1030, 200)
        teeth(p, 1290, 884, 700, 984, 22, 60, 13)
        junipers(p, [[1560, 838, 40], [1586, 842, 54], [1612, 840, 36], [2060, 846, 60], [2094, 850, 82], [2128, 848, 54]])
        // Foreground, stays calm at the bottom
        hill(p, [[-60, 1034], [380, 1016], [760, 962], [1200, 946], [1560, 986], [2220, 958]], "#75823F", "#5E6B33")
        hill(p, [[-60, 1080], [420, 1070], [900, 1036], [1500, 1062], [2220, 1022]], "#4C5A2C", "#3C4726")
        p.fill([[-400, 1230], [500, 1190], [1200, 1216], [1700, 1180], [2560, 1204], [2560, 2100], [-400, 2100]], "#3C4726", { smooth: true })
        // Track marks run from the front to the breach
        for (const [x0, x1] of [[200, 985], [470, 1010]]) for (const m of [0, 1]) { const t = [[x0 + m * 130, 1660], [x0 + 250 + m * 96, 1400], [x0 + (x1 - x0) * .66 + m * 54, 1190], [x1 + m * 16, 1050]]; p.fill(t.concat(t.slice().reverse().map((q, i) => [q[0] + [6, 20, 38, 56][i], q[1]])), "#313B1E", { smooth: true }) }
        p.strokes([[-40, 1216], [1100, 1196], [2200, 1190]], 46, 330, "#526132", 4, 90)
        p.strokes([[-40, 1046], [1100, 1020], [2200, 1010]], 34, 120, "#2F3A1D", 4, 60)
        junipers(p, [[60, 1082, 130], [120, 1092, 190], [186, 1090, 116], [440, 1066, 90], [482, 1070, 130]])
        // Juniper Company: one tank in front, two on the way to the breach
        vehicle(p, "luchs", OLIVE, 1010, 996, .62, { flip: true, angle: 18, tilt: 2 })
        vehicle(p, "keiler", OLIVE, 1236, 1020, .82, { flip: true, angle: 20, tilt: -1 })
        vehicle(p, "wisent", OLIVE, 1690, 1084, 2.35, { flip: true, angle: 24, tilt: 1 })
        for (const [x, y, r] of [[1330, 1090, 26], [1384, 1104, 18], [2080, 1086, 30], [2132, 1100, 20], [1290, 1108, 14]]) { const q = [[x - r, y + r * .5], [x - r * .7, y - r * .5], [x + r * .1, y - r * .8], [x + r * .9, y - r * .2], [x + r, y + r * .5]]; flat(p, q, "#8D989C"); flat(p, [q[2], q[3], q[4], [x + r * .1, y + r * .5], [x + r * .3, y - r * .1]], "#5D6B75"); ink(p, q, 5, { closed: true }) }
        done("scene-start.png", p, "#2C3841", 64)
    },

    garage() {
        const p = pen(1100, 77), H = 1100
        // Back wall of light sheet metal so that every paint job stands out in front of it
        flat(p, box(0, 0, W, 800), "#D8D5C3")
        for (let x = 0; x < W; x += 120) { p.line([[x, 150], [x, 790]], "#BFBDAA", 4); p.line([[x + 60, 330], [x + 60, 790]], "#CBC9B7", 3) }
        // Window
        for (const x of [330, 680, 1030, 1380, 1730]) {
            flat(p, box(x - 130, 190, 260, 170), "#F9F3DC"); flat(p, [[x - 130, 190], [x + 20, 190], [x - 90, 360], [x - 130, 360]], "#FFFFFF")
            for (let i = 1; i < 4; i++) p.line([[x - 130 + i * 65, 190], [x - 130 + i * 65, 360]], "#7D8A90", 5)
            p.line([[x - 130, 275], [x + 130, 275]], "#7D8A90", 5); ink(p, box(x - 130, 190, 260, 170), 6, { closed: true })
        }
        // Gate in the middle, very restrained
        flat(p, box(640, 420, 880, 380), "#CFCCB8"); p.line(box(640, 420, 880, 380), "#A9A896", 6, { closed: true })
        for (let y = 470; y < 800; y += 54) p.line([[646, y], [1514, y]], "#BFBDAA", 5)
        // Roof trusses and overhead crane
        flat(p, box(0, 0, W, 64), "#4B5A63"); let d = ""
        for (let x = 0; x < W; x += 90) d += `M${x} 64L${x + 45} 138L${x + 90} 64`
        p.raw(`<path d="${d}" fill="none" stroke="#5D6B75" stroke-width="12"/>`); flat(p, box(0, 132, W, 20), "#5D6B75"); ink(p, [[0, 152], [W, 152]], 6); ink(p, [[0, 64], [W, 64]], 6)
        flat(p, box(250, 152, 210, 46), "#F2B21B"); for (let i = 0; i < 4; i++) flat(p, [[262 + i * 52, 198], [286 + i * 52, 152], [310 + i * 52, 152], [286 + i * 52, 198]], "#2C3841"); ink(p, box(250, 152, 210, 46), 6, { closed: true })
        ink(p, [[340, 198], [340, 420]], 5); ink(p, [[370, 198], [370, 420]], 5); shade3(p, 322, 420, 66, 50, ["#E7C04A", "#F2B21B", "#B87A08"]); p.raw(`<path d="M355 470v26q26 6 20 34q-10 26 -38 14" fill="none" stroke="${INK}" stroke-width="13"/>`)
        // Lamps
        for (const x of [505, 855, 1205, 1555, 1905]) { ink(p, [[x, 152], [x, 176]], 6); flat(p, [[x - 20, 176], [x + 20, 176], [x + 52, 204], [x - 52, 204]], "#6B7A3A"); ink(p, [[x - 20, 176], [x + 20, 176], [x + 52, 204], [x - 52, 204]], 6, { closed: true }); flat(p, [[x - 30, 206], [x + 30, 206], [x + 18, 220], [x - 18, 220]], "#FFE9A0"); ink(p, [[x - 30, 206], [x + 30, 206], [x + 18, 220], [x - 18, 220]], 4, { closed: true }) }
        // Floor
        flat(p, box(0, 792, W, H - 792), "#A9A591"); flat(p, box(0, 792, W, 14), "#6F7A78"); ink(p, [[0, 792], [W, 792]], 6)
        for (const [a, b] of [[-500, -1500], [120, -300], [1960, 2460], [2600, 3700]]) p.line([[1080 + (a - 1080) * .8, 806], [b, H]], "#918E7C", 4)
        p.strokes([[-40, 990], [2200, 990]], 26, 90, "#98947F", 4, 70)
        // Platform with warning stripes: top edge y 900
        flat(p, [[440, 872], [1720, 872], [1800, 930], [360, 930]], "#C9C6B4"); ink(p, [[440, 872], [1720, 872], [1800, 930], [360, 930]], 6, { closed: true })
        flat(p, box(360, 930, 1440, 44), "#F2B21B"); for (let x = 360; x < 1800; x += 72) flat(p, [[x, 974], [x + 36, 930], [Math.min(1800, x + 72), 930], [Math.min(1800, x + 36), 974]], "#2C3841"); ink(p, box(360, 930, 1440, 44), 7, { closed: true })
        flat(p, [[372, 976], [1788, 976], [1830, 1000], [330, 1000]], "#86836F")
        // Left: workbench, tool wall. Right: shelf with shells, barrels, crates
        flat(p, box(36, 440, 262, 176), "#6B7A3A"); ink(p, box(36, 440, 262, 176), 6, { closed: true })
        for (const [x, l] of [[76, 88], [116, 110], [156, 74]]) { p.line([[x, 470], [x, 470 + l]], INK, 18); p.line([[x, 470], [x, 470 + l]], "#C5CDD0", 9); p.circle(x, 468, 13, "#C5CDD0", `stroke="${INK}" stroke-width="5"`); p.circle(x, 468, 4, INK) }
        p.line([[214, 476], [214, 580]], INK, 17); p.line([[214, 476], [214, 580]], "#C98F4B", 8); shade3(p, 184, 462, 62, 28, ["#8D9AA2", "#5D6B75", "#33424C"]); p.circle(268, 540, 17, "none", `stroke="${INK}" stroke-width="9"`)
        shade3(p, 20, 690, 330, 30, ["#D9AE78", "#B98A55", "#8A5F33"]); for (const x of [44, 300]) shade3(p, x, 720, 26, 124, ["#8D9AA2", "#5D6B75", "#33424C"])
        shade3(p, 70, 646, 74, 44, ["#D56B40", "#B5532A", "#7C3216"]); ink(p, [[90, 646], [90, 630], [124, 630], [124, 646]], 6); drum(p, 262, 690, 44, 58, ["#A7B56A", "#6B7A3A", "#3C4726"])
        crate(p, 78, 766, 100, 78, "#C99B5C"); crate(p, 188, 780, 92, 64, "#B98A55")
        for (const y of [470, 610, 750]) shade3(p, 1846, y, 296, 20, ["#8D9AA2", "#5D6B75", "#33424C"]); for (const x of [1838, 2124]) shade3(p, x, 430, 20, 420, ["#8D9AA2", "#5D6B75", "#33424C"])
        const row = (y, list) => list.forEach(([x, h, tip]) => { const s = sheet(8); shell(s, x, y - h / 2, h, h * .34, -90, tip); p.raw(s.done()) })
        const RED = { light: "#E88A58", base: "#BF5328", dark: "#7F3214" }
        row(468, [[1892, 78, RED], [1932, 78, RED], [1972, 78, STEEL], [2012, 78, STEEL]]); drum(p, 2074, 470, 52, 66, ["#E88A58", "#B5532A", "#7C3216"])
        crate(p, 1868, 540, 110, 70, "#8C9A54"); crate(p, 1990, 552, 104, 58, "#C99B5C"); drum(p, 1900, 750, 60, 82, ["#A7B56A", "#6B7A3A", "#3C4726"]); drum(p, 1972, 750, 60, 82, ["#E88A58", "#B5532A", "#7C3216"]); crate(p, 2018, 676, 96, 74, "#8C9A54")
        drum(p, 2052, 1010, 116, 160, ["#A7B56A", "#6B7A3A", "#3C4726"]); drum(p, 1928, 1040, 116, 160, ["#E88A58", "#B5532A", "#7C3216"]); crate(p, 40, 880, 190, 134, "#C99B5C"); crate(p, 150, 966, 170, 112, "#8C9A54")
        done("scene-garage.png", p, "#D8D5C3", 64)
    },

    werkstatt() {
        const p = pen(1100, 55), H = 1100, fine = "#335870", mid = "#3E667E", light = "#A9CBD8"
        const L = (pts, c, w, o) => p.line(pts, c, w, o)
        for (let x = 60; x < W - 40; x += 40) L([[x, 40], [x, H - 40]], (x - 60) % 200 ? fine : mid, (x - 60) % 200 ? 2 : 3)
        for (let y = 60; y < H - 40; y += 40) L([[40, y], [W - 40, y]], (y - 60) % 200 ? fine : mid, (y - 60) % 200 ? 2 : 3)
        // Frame with edge marks
        L(box(24, 24, W - 48, H - 48), light, 3, { closed: true }); L(box(48, 48, W - 96, H - 96), light, 6, { closed: true })
        for (let i = 1; i < 10; i++) { const x = 48 + (W - 96) * i / 10; L([[x, 24], [x, 48]], light, 3); L([[x, H - 48], [x, H - 24]], light, 3) }
        for (let i = 1; i < 5; i++) { const y = 48 + (H - 96) * i / 5; L([[24, y], [48, y]], light, 3); L([[W - 48, y], [W - 24, y]], light, 3) }
        for (const [x, y] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) p.circle(x, y, 9, "#2B4C61", `stroke="${light}" stroke-width="4"`)
        // Auxiliary drawings, barely lighter than the sheet: behind parts and text they stay unobtrusive
        const faint = "#46718A", ring = (x, y, r, w = 3) => p.circle(x, y, r, "none", `stroke="${faint}" stroke-width="${w}"`)
        const cross = (x, y, r) => { for (const [a, b] of [[1, 0], [0, 1]]) { const seg = (u, v) => L([[x + a * u, y + b * u], [x + a * v, y + b * v]], faint, 3); seg(-r, -r * .3); seg(-r * .16, r * .16); seg(r * .3, r) } }
        ring(230, 240, 118); ring(230, 240, 84); ring(230, 240, 30, 4); cross(230, 240, 150)
        for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a); L([[230 + c * 118, 240 + s * 118], [230 + c * 134, 240 + s * 134]], faint, 9) }
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; ring(230 + Math.cos(a) * 57, 240 + Math.sin(a) * 57, 10) }
        // Barrel in cross section
        // breech on the left, chamber, rifled barrel, muzzle brake on the right
        const cut = 45, wall = q => p.hatch(q, cut, 13, faint, 2.5, { min: 8, max: 60, keep: 1, anchored: true })
        L([[1640, 156], [1722, 156], [1722, 172], [1960, 184], [1960, 168], [2056, 168], [2056, 252], [1960, 252], [1960, 236], [1722, 248], [1722, 264], [1640, 264]], faint, 5, { closed: true })
        for (const m of [-1, 1]) { L([[1664, 210 + m * 26], [1752, 210 + m * 26], [1766, 210 + m * 14], [2056, 210 + m * 14]], faint, 4); wall([[1722, 210 + m * 38], [1960, 210 + m * 26], [1960, 210 + m * 14], [1766, 210 + m * 14], [1752, 210 + m * 26], [1722, 210 + m * 26]]); wall([[1664, 210 + m * 54], [1722, 210 + m * 54], [1722, 210 + m * 26], [1664, 210 + m * 26]]); for (const x of [1984, 2016]) L([[x, 210 + m * 42], [x, 210 + m * 14]], faint, 4) }
        L([[1664, 156], [1664, 264]], faint, 4)
        L([[1620, 210], [2090, 210]], faint, 2.5); L([[1700, 284], [1980, 284]], faint, 3); for (const [x, m] of [[1700, 1], [1980, -1]]) { L([[x, 262], [x, 300]], faint, 3); L([[x + 16 * m, 276], [x, 284], [x + 16 * m, 292]], faint, 3) }
        // Track link and protractor
        for (let i = 0; i < 3; i++) { const x = 130 + i * 92; L(p.wobble(box(x, 900, 78, 60), 0, 80, true), faint, 4, { closed: true }); ring(x + 14, 930, 9); ring(x + 64, 930, 9); L([[x + 28, 912], [x + 50, 912], [x + 50, 948], [x + 28, 948]], faint, 3, { closed: true }) }
        const px = 1880, py = 950; for (const r of [180, 150, 40]) p.raw(`<path d="M${px - r} ${py}A${r} ${r} 0 0 1 ${px + r} ${py}" fill="none" stroke="${faint}" stroke-width="3.5"/>`); L([[px - 180, py], [px + 180, py]], faint, 3.5)
        for (let a = 0; a <= 180; a += 10) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), k = a % 30 ? 164 : 152; L([[px + c * 180, py - s * 180], [px + c * k, py - s * k]], faint, 3) }
        done("scene-werkstatt.png", p, "#2B4C61", 32)
    },

    haendler() {
        const p = pen(420, 909), H = 420
        bands(p, [[70, "#F8E8BC", 12], [170, "#F3DCA4", 12]])
        // Tents and depot in the distance, very pale on the left
        for (const [x, w, h] of [[180, 210, 74], [420, 170, 58], [760, 230, 80], [1010, 160, 54]]) { const t = [[x - w / 2, 318], [x - w * .1, 318 - h], [x + w * .2, 318 - h * .96], [x + w / 2, 318]]; flat(p, t, "#F1DAA2"); flat(p, [t[1], t[2], t[3], [x + w * .06, 318]], "#DDBD7C"); p.line(t, "#B9985C", 4, { closed: true }); p.line([t[1], [x + w * .06, 318]], "#B9985C", 4); flat(p, [[x - w * .24, 318], [x - w * .15, 318 - h * .56], [x - w * .06, 318]], "#A9874C"); p.line([t[1], [x - w * .1, 318 - h - 22]], "#B9985C", 4); flat(p, [[x - w * .1, 318 - h - 22], [x - w * .1 + 24, 318 - h - 15], [x - w * .1, 318 - h - 8]], "#C98460"); for (const [a, b] of [[t[0], -26], [t[3], 26]]) p.line([[a[0] - b * .6, 318 - h * .4], [a[0] + b, 322]], "#B9985C", 2.5) }
        hill(p, [[-60, 322], [500, 312], [1100, 322], [2220, 310]], "#D9BC7E", "#C6A566"); p.strokes([[-40, 330], [2200, 326]], 40, 80, "#B08F54", 4, 60)
        // Truck with open tarpaulin
        const X = 1172
        flat(p, [[X - 150, 210], [X - 138, 118], [X - 100, 96], [X + 50, 96], [X + 84, 118], [X + 92, 210]], "#8C9A54"); flat(p, [[X + 26, 98], [X + 50, 96], [X + 84, 118], [X + 92, 210], [X + 40, 210]], "#5E6B33"); for (const x of [X - 92, X - 40, X + 12]) p.line([[x, 98], [x - 4, 208]], "#5E6B33", 6)
        ink(p, [[X - 150, 210], [X - 138, 118], [X - 100, 96], [X + 50, 96], [X + 84, 118], [X + 92, 210]], 7, { closed: true })
        shade3(p, X - 164, 210, 270, 44, ["#A7B56A", "#6B7A3A", "#3C4726"]); flat(p, [[X + 106, 254], [X + 106, 140], [X + 168, 140], [X + 196, 196], [X + 246, 206], [X + 250, 300], [X + 106, 300]], "#6B7A3A"); flat(p, [[X + 122, 156], [X + 160, 156], [X + 180, 196], [X + 122, 196]], "#CFE4E2"); ink(p, [[X + 122, 156], [X + 160, 156], [X + 180, 196], [X + 122, 196]], 5, { closed: true }); ink(p, [[X + 106, 300], [X + 106, 140], [X + 168, 140], [X + 196, 196], [X + 246, 206], [X + 250, 300]], 7, { closed: true })
        flat(p, box(X - 160, 254, 410, 40), "#33424C"); for (const x of [X - 96, X - 14, X + 186]) { p.circle(x, 306, 42, "#2C3841", `stroke="${INK}" stroke-width="7"`); p.circle(x, 306, 22, "#C5CDD0", `stroke="${INK}" stroke-width="5"`); p.circle(x, 306, 6, INK) }
        // Market stall: counter, shelf, striped awning
        flat(p, box(1580, 120, 460, 216), "#7A5A38"); for (const y of [186, 252]) shade3(p, 1580, y, 460, 12, ["#D9AE78", "#B98A55", "#8A5F33"])
        const RED = { light: "#E88A58", base: "#BF5328", dark: "#7F3214" }
        for (const [x, tip] of [[1610, RED], [1640, RED], [1670, STEEL], [1700, STEEL], [1730, STEEL]]) { const s = sheet(7); shell(s, x, 156, 54, 20, -90, tip); p.raw(s.done()) }
        crate(p, 1762, 138, 76, 48, "#8C9A54"); drum(p, 1880, 186, 38, 50, ["#E88A58", "#B5532A", "#7C3216"]); drum(p, 1926, 186, 38, 50, ["#A7B56A", "#6B7A3A", "#3C4726"]); crate(p, 1956, 146, 66, 40, "#C99B5C")
        p.circle(1622, 226, 22, "#A9B9C4", `stroke="${INK}" stroke-width="6"`); p.circle(1622, 226, 8, "#FFF6E3", `stroke="${INK}" stroke-width="5"`); p.circle(1674, 226, 22, "#A9B9C4", `stroke="${INK}" stroke-width="6"`); p.circle(1674, 226, 8, "#FFF6E3", `stroke="${INK}" stroke-width="5"`)
        crate(p, 1716, 206, 88, 46, "#C99B5C"); crate(p, 1816, 214, 70, 38, "#8C9A54"); crate(p, 1908, 204, 96, 48, "#C99B5C")
        for (const x of [1556, 2040]) shade3(p, x, 96, 22, 262, ["#D9AE78", "#B98A55", "#8A5F33"])
        shade3(p, 1536, 292, 540, 26, ["#E9C48C", "#C99B5C", "#8A5F33"]); flat(p, box(1556, 318, 500, 66), "#B98A55"); for (let x = 1606; x < 2050; x += 50) p.line([[x, 320], [x, 382]], "#8A5F33", 5); ink(p, box(1556, 318, 500, 66), 7, { closed: true })
        for (let i = 0; i < 9; i++) { const a = 1520 + i * 64, b = a + 64, t0 = 1556 + i * 56, t1 = t0 + 56, c = i % 2 ? "#F6EED6" : "#B5532A"; const q = [[t0, 28], [t1, 28], [b, 100], [b - 8, 122], [a + 32, 130], [a + 8, 122], [a, 100]]; flat(p, q, c); flat(p, [[a, 100], [b, 100], [b - 8, 122], [a + 32, 130], [a + 8, 122]], i % 2 ? "#D8C99E" : "#7C3216"); ink(p, q, 6, { closed: true }) }
        // Coin sign
        ink(p, [[1500, 384], [1500, 150]], 11); p.circle(1500, 128, 38, "#F2B21B", `stroke="${INK}" stroke-width="7"`); flat(p, [[1481, 144], [1476, 116], [1489, 126], [1500, 108], [1511, 126], [1524, 116], [1519, 144]], INK)
        crate(p, 2076, 316, 96, 72, "#8C9A54"); drum(p, 1450, 388, 64, 84, ["#E88A58", "#B5532A", "#7C3216"]); drum(p, 2110, 316, 54, 70, ["#A7B56A", "#6B7A3A", "#3C4726"])
        ink(p, [[0, 417], [W, 417]], 6)
        done("scene-haendler.png", p, "#FBF0CF", 48)
    },

    sieg() {
        const p = pen(620, 1212)
        // Morning light with rays behind the tower
        for (let i = 0; i < 17; i++) { const a = Math.PI * (1 + (i + .5) / 17), b = a + Math.PI / 34, r = 2300; p.fill([[1640, 520], [1640 + Math.cos(a) * r, 520 + Math.sin(a) * r], [1640 + Math.cos(b) * r, 520 + Math.sin(b) * r]], "#FAE3A0") }
        for (const [r, c] of [[300, "#F9D983"], [220, "#FCE7A8"], [150, "#FFF7DC"]]) p.circle(1640, 520, r, c)
        p.range([[960, 566], [1160, 400, 1], [1280, 470], [1420, 370, 1], [1560, 480], [1760, 390, 1], [1900, 470], [2040, 380, 1], [2240, 500]], { base: 560, fill: "#D2C48C", shade: "#A79F74", shadeOp: .9, ink: "#6F6A4A", w: 4, spurs: 1, stride: 32, hatchGap: 12, hatchW: 2, snow: { line: 440, color: "#FFFDF0", depth: 24, step: 18 } })
        hill(p, [[-60, 556], [420, 540], [900, 550], [1400, 508], [2220, 520]], "#B4B568", "#9AA050")
        bigWall(p, 2010, 2200, 530, 536, 118); bigWall(p, 1640, 1810, 520, 524, 118, true); ruinLine(p, 1470, 1640, 530, 34); bigTower(p, 1900, 536, 96, 300, { flag: "#6B7A3A", fold: "#4B5829", fw: 230, fh: 160 }); sprig(p, 1900 + 118, 118, .92)
        junipers(p, [[1080, 556, 62], [1112, 560, 88], [1146, 558, 54]])
        vehicle(p, "keiler", OLIVE, 1420, 566, 1.35, { angle: 22, tilt: -2 })
        hill(p, [[-60, 590], [500, 574], [1100, 566], [1600, 574], [2220, 560]], "#6B7A3A", "#56642F"); p.strokes([[-40, 580], [2200, 566]], 30, 40, "#46532A", 4, 50)
        for (const [x, y] of [[1096, 180], [1150, 156], [1204, 188]]) p.birds([[x, y, 1.3]], INK, 4)
        done("scene-sieg.png", p, "#F6D88A", 64)
    },

    niederlage() {
        const p = pen(620, 6161)
        bands(p, [[120, "#50616B", 18], [270, "#647680", 20], [400, "#7E8E94", 16], [480, "#A4A79B", 10]])
        for (const [x, y, w] of [[1180, 96, 520], [1700, 70, 640], [2060, 150, 420], [1440, 180, 460]]) { p.fill([[x - w / 2, y], [x - w * .3, y - 40], [x - w * .05, y - 30], [x + w * .18, y - 52], [x + w * .4, y - 26], [x + w / 2, y + 4], [x + w * .2, y + 26], [x - w * .24, y + 24]], "#37464F", { smooth: true }) }
        p.range([[940, 566], [1140, 420, 1], [1300, 490], [1480, 400, 1], [1640, 480], [1840, 410, 1], [2000, 480], [2240, 420, 1], [2300, 500]], { base: 560, fill: "#6F7D80", shade: "#4E5C62", shadeOp: .9, ink: "#2C3841", w: 4, spurs: 1, stride: 32, hatchGap: 12, hatchW: 2 })
        hill(p, [[-60, 552], [420, 540], [900, 546], [1400, 516], [2220, 524]], "#5C6350", "#4B5243")
        bigTower(p, 2020, 540, 104, 270, { broken: true }); bigWall(p, 1800, 1950, 536, 538, 108, true); ruinLine(p, 1200, 1330, 534, 30); bigWall(p, 1130, 1210, 532, 534, 84, true)
        plume(p, 1590, 400, 1.9, ["#3A474F", "#56656D"])
        p.raw(`<g transform="translate(1560 572) rotate(3) scale(1.55) translate(-144 -174)">${wreck()}</g>`)
        hill(p, [[-60, 592], [500, 578], [1100, 572], [1600, 580], [2220, 566]], "#3F463A", "#333A30"); p.strokes([[-40, 584], [2200, 570]], 30, 40, "#262C24", 4, 50)
        // Slanting rain, dense on the right, light on the left
        for (let i = 0; i < 150; i++) { const x = 1050 + Math.sqrt(p.rand()) * 1130, y = p.r(10, 520), l = p.r(26, 60); p.line([[x, y], [x - l * .32, y + l]], "#B9C7CC", 3.5) }
        done("scene-niederlage.png", p, "#3F4E58", 64)
    }
}

const want = process.argv.slice(2)
for (const id of Object.keys(SCENES)) if (!want.length || want.includes(id)) SCENES[id]()
