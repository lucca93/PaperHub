// The seven bosses of the campaign. Fixed equipment, hence no armor and places. The grid follows stats.size in
// rules/campaign/foes.mjs, every weak spot from boss.rules can be recognised in the drawing.
import { fill, line, both, seg, lines, box, dot, dots, clip, poly, at, n, rnd, INK, CREAM, GLASS, GLOW, RED, WARN, EMBER, PAINT as p, STEEL, BRASS, CANVAS } from './kampagne-panzer-tusche.mjs'
import { trunnion } from './kampagne-panzer-fahrzeuge.mjs'
import { tube } from './kampagne-panzer-teile.mjs'

const frame = k => ({ raster: [Math.round(288 * k), Math.round(176 * k)], pivot: [Math.round(144 * k), Math.round(64 * k)] })
const CERAMIC = { light: CREAM, base: 'ceramic', dark: 'ceramicD' }

// Crenellations from x0 to x1: base y1, embrasures y, merlons y0
function merlons(x0, x1, y0, y, y1, count) {
    const w = (x1 - x0) / (2 * count - 1), pts = [[x0, y1]]
    for (let i = 0; i < count; ++i) {
        const a = x0 + 2 * i * w
        pts.push([a, y0], [a + w, y0])
        if (i < count - 1) pts.push([a + w, y], [a + 2 * w, y])
    }
    return pts.concat([[x1, y1]])
}
// Pole or pipe with a full outer outline
const rod = (s, d, w, role, gloss) => s.add(line(d, w + 9)).pipe(d, w, role, gloss)

// Foliage with a scalloped edge
function bush(s, x, y, rx, ry, k = 9, role = p.base) {
    const turn = rnd() * 6, pts = Array.from({ length: k }, (_, i) => { const a = turn + i / k * 2 * Math.PI, f = .92 + rnd() * .16; return [x + rx * f * Math.cos(a), y + ry * f * Math.sin(a)] })
    let d = 'M' + at(...pts[0])
    pts.forEach((q, i) => { const b = pts[(i + 1) % k], r = n(Math.hypot(b[0] - q[0], b[1] - q[1]) * .56); d += `A${r} ${r} 0 0 1 ${at(...b)}` })
    d += 'Z'
    const core = Array.from({ length: 24 }, (_, i) => [x + rx * 1.02 * Math.cos(i / 12 * Math.PI), y + ry * 1.02 * Math.sin(i / 12 * Math.PI)])
    const inside = [[poly(clip(core, box(x - 99, y + ry * .35, x + 99, y + 99))), p.dark, 0], [poly(clip(core, [[x - 99, y - 99], [x + 99, y - 99], [x + 99, y - ry * .55], [x - 99, y - ry * .05]])), p.light, 0]]
    let leaves = ''
    for (let i = 0; i < Math.round(rx * ry / 130); ++i) { const a = rnd() * 6.28, f = Math.sqrt(rnd()) * .7, u = x + rx * f * Math.cos(a), v = y + ry * f * Math.sin(a); leaves += 'M' + at(u - 5, v + 2) + 'Q' + at(u - 1, v - 5) + ' ' + at(u + 5, v) }
    s.under(d)
    s.add([d, role, INK, 5, '', inside], line(leaves, 2.8))
}
// Lying trunk with bark, cut face at the front
function log(s, x0, x1, y, h) {
    s.plate([[x0, y - h, 6], [x1, y - h, 2], [x1, y + h, 2], [x0, y + h, 6]], CANVAS.base, { w: 5, amp: 1.2, facets: [[CANVAS.light, box(x0 - 5, y - h - 5, x1 + 5, y - h * .3)], [CANVAS.dark, box(x0 - 5, y + h * .35, x1 + 5, y + h + 5)]] })
    let bark = ''
    for (let x = x0 + 14 + rnd() * 12; x < x1 - 30; x += 26 + rnd() * 26) { const v = y + (rnd() - .5) * h; bark += 'M' + at(x, v) + 'Q' + at(x + 9, v - 2.5) + ' ' + at(x + 17 + rnd() * 8, v + 1) }
    s.add(line(bark, 3.2))
    s.disc(x1 + 1, y, h, CANVAS.light, 5)
    s.add(line(dot(x1 + 1, y, h * .55), 2.6), fill(dot(x1 + 1, y, 2.2), INK))
}
// Jagged flame
const flame = (s, pts, inner) => s.plate(pts, EMBER, { w: 5, amp: .4 }).plate(inner, WARN, { w: 0.01, amp: .4, inner: true })

export const BOSSE = {
    // Grenzmark. Fortress gate on tracks: front gate plate as thick as a house, only a rotten plank roof between the towers.
    torwart: Object.assign(frame(1.3), {
        wheels: [[42, 195, 18], [80, 203, 15], [116, 203, 15], [152, 203, 15], [188, 203, 15], [224, 203, 15], [260, 203, 15], [296, 195, 18]], road: [1, 2, 3, 4, 5, 6], top: 180,
        track: { t: 8, step: 12 },
        hull(s) {
            s.plate([[10, 184], [10, 142, 4], [30, 127], [308, 127], [308, 184]], p.base, {
                r: 2, facets: [[p.light, box(0, 120, 320, 140)], [p.dark, box(0, 170, 320, 190)], [p.dark, box(0, 126, 24, 190)]],
                hatch: [[box(10, 142, 50, 184), 118, 9, 3]] })
            // Embrasures between buttresses
            for (const x of [70, 116, 162, 208, 254]) {
                s.add(line(seg([x, 146], [x, 166]), 8), line(seg([x - 6, 154], [x + 6, 154]), 5))
                s.plate([[x + 17, 128], [x + 29, 128], [x + 32, 184], [x + 14, 184]], p.light, { r: 1, w: 4.5, facets: [[p.dark, box(x + 10, 168, x + 36, 190)], [p.base, box(x + 24, 120, x + 36, 170)]] })
                s.add(fill(dots([[x + 23, 142], [x + 23, 160]], 2.8), INK))
            }
            s.fine(line('M30 134L300 134M54 176L84 176M100 176L130 176M146 176L176 176M192 176L222 176', 1.4), fill(dots([[56, 142], [84, 142], [102, 142], [130, 142], [148, 142], [176, 142], [194, 142], [222, 142]], 1.7), INK))
            // Gate plate in three layers
            s.plate([[288, 214, 3], [288, 118, 3], [302, 106, 3], [322, 106], [322, 214]], STEEL.dark, { w: 5, facets: [[STEEL.base, box(280, 100, 300, 220)]] })
            s.plate([[306, 218, 3], [306, 110, 3], [318, 98, 3], [340, 98], [340, 218]], p.dark, { w: 5, facets: [[p.base, box(300, 92, 317, 220)]] })
            s.plate([[324, 221, 3], [324, 122, 8], [333, 102, 12], [350, 94, 10], [366, 102, 12], [374, 122, 8], [374, 221, 3]], p.base, {
                facets: [[p.light, [[318, 88], [380, 88], [380, 116], [350, 106], [336, 122], [336, 224], [318, 224]]], [p.dark, box(318, 200, 380, 226)]] })
            s.add(line('M349 108L349 218', 4))
            for (const y of [130, 164, 196]) {
                s.plate(box(322, y - 7, 376, y + 7), STEEL.base, { r: 2, w: 4.5, amp: .3, facets: [[STEEL.light, box(318, y - 9, 380, y - 1.5)]] })
                s.add(fill(dots([[331, y], [343, y], [355, y], [367, y]], 2.8), INK))
            }
            s.add(line(dot(349, 181, 8), 7), line(dot(349, 181, 8), 2.6, BRASS.base))
            s.add(line('M364 100L356 112L366 120M322 146L332 150L328 156', 4.5))      // first cracks
            s.fine(line('M330 142L330 154M368 142L368 154M330 175L330 187M368 175L368 187M312 116L312 210', 1.4))
        },
        turret(s) {
            // Plank roof with a hole: the weak spot
            s.plate([[142, 46], [152, 8, 1], [226, 12, 1], [234, 46]], CANVAS.base, { w: 5, amp: 1.2, facets: [[CANVAS.light, [[136, 0], [240, 0], [240, 22], [136, 20]]], [CANVAS.dark, box(136, 38, 240, 50)]] })
            s.add(line('M168 10L163 44M184 10L182 44M200 11L202 44M215 12L219 44M148 24L230 27', 3.6))
            s.plate([[180, 16, 1], [192, 12, 1], [205, 18, 1], [202, 28, 1], [209, 36, 1], [191, 34, 1], [177, 36, 1], [183, 26, 1]], INK, { w: 3, inner: true })
            s.add(line('M173 12L212 34', 6.5), line('M174 12.500L211 33.500', 2.6, WARN))
            // Gate wall with portcullis
            s.plate(box(146, 44, 228, 129), p.base, { r: 1, facets: [[p.light, box(140, 40, 234, 56)], [p.dark, box(140, 116, 234, 134)]] })
            s.plate([[158, 129, 1], [158, 84, 12], [170, 60, 14], [204, 60, 14], [216, 84, 12], [216, 129, 1]], INK, { w: 4, inner: true, amp: .3 })
            s.add(line('M168 70L168 122M180 66L180 122M194 66L194 122M206 70L206 122M160 104L214 104M160 116L214 116', 4.2, STEEL.base), fill('M164 121L168 128L172 121ZM176 121L180 128L184 121ZM190 121L194 128L198 121ZM202 121L206 128L210 121Z', STEEL.light))
            // Towers
            for (const [x0, x1, y] of [[96, 152, -4], [222, 274, 16]]) {
                s.plate([[x0, 129], [x0 + 5, y + 14], [x1 - 5, y + 14], [x1, 129]], p.base, { r: 1, facets: [[p.light, box(x0, y, x0 + 18, 134)], [p.dark, box(x1 - 15, y, x1 + 5, 134)], [p.dark, box(x0 - 5, 116, x1 + 5, 134)]] })
                s.plate(merlons(x0 - 6, x1 + 6, y - 22, y - 8, y + 14, 3), p.light, { r: 1, amp: .4, facets: [[p.base, box(x0 - 10, y + 2, x1 + 10, y + 20)]] })
                const m = (x0 + x1) / 2
                s.add(line(seg([m, y + 27], [m, y + 41]), 8), line(seg([x0 + 5, y + 54], [x0 + 15, y + 54]) + seg([x1 - 16, y + 70], [x1 - 6, y + 70]) + seg([x0 + 4, y + 84], [x0 + 13, y + 84]), 4))
                s.fine(line(seg([x0 + 8, y + 22], [x1 - 8, y + 22]) + seg([x0 + 6, 112], [x1 - 6, 112]), 1.4), fill(dots([[x0, y + 8], [m, y + 8], [x1, y + 8]], 1.8), INK))
            }
            s.fine(line('M156 52L220 52M150 92L156 92M218 98L226 98M150 74L158 74', 1.4))
            trunnion(s, 21, 187, 83)
        },
        badge: [124, 88, 13],
        barrel: { scale: 1.3, draw(s) {
            tube(s, 0, 116, 10); tube(s, 0, 74, 14, { tone: p }); tube(s, 82, 92, 13.5, { r: 2 }); tube(s, 104, 132, 14.5, { r: 2, tone: { light: STEEL.base, base: STEEL.dark, dark: STEEL.dark } })
            s.add(line('M114 3L114 29M123 3L123 29', 4), fill(dots([[66, 8], [66, 24]], 2.4), INK))
            s.fine(line('M94 10L102 10M8 7L60 7', 1.4))
        } }
    }),

    // Dünenmeer. Long-legged on two running gears, curved bow, state tent over the turret, ballast sacks in the void under the hull.
    duenenfuerst: Object.assign(frame(1.25), {
        wheels: [[84, 170, 12], [46, 196, 13], [84, 200, 9], [122, 196, 13], [276, 170, 12], [238, 196, 13], [276, 200, 9], [314, 196, 13]],
        track: { t: 8, step: 11, groups: [[0, 1, 2, 3], [4, 5, 6, 7]] }, roll: 'speiche', bolts: 6,
        extra(s) {
            // Stilts with open joints: that is how it falls
            for (const x of [84, 276]) {
                for (const d of [-1, 1]) {
                    s.plate([[x + d * 44, 108], [x + d * 31, 108], [x + d * 3, 168], [x + d * 14, 174]], p.base, { r: 1, w: 5, amp: .4, facets: [[d < 0 ? p.light : p.dark, [[x + d * 50, 104], [x + d * 38, 104], [x + d * 9, 172], [x + d * 20, 178]]]] })
                    s.add(fill(dots([[x + d * 31, 124], [x + d * 18, 152]], 2.8), INK))
                }
                rod(s, seg([x - 22, 142], [x + 22, 142]), 5, STEEL.base, STEEL.light)
                s.disc(x, 170, 13, STEEL.base, 5).disc(x, 170, 7, RED, 4, true)
            }
        },
        hull(s) {
            // Ballast sacks
            for (const [x, y] of [[138, 124], [164, 128], [190, 125], [216, 129]]) {
                s.add(line(seg([x, 108], [x, y]), 5))
                s.plate([[x - 5, y - 2, 2], [x + 5, y - 2, 2], [x + 12, y + 12, 7], [x + 10, y + 25, 6], [x - 10, y + 25, 6], [x - 12, y + 12, 7]], CANVAS.base, { w: 4.5, facets: [[CANVAS.light, box(x - 15, y - 5, x - 2, y + 20)], [CANVAS.dark, box(x - 15, y + 18, x + 15, y + 30)]] })
                s.add(line(seg([x - 6, y + 3], [x + 6, y + 3]), 4))
            }
            // Pennant at the rear
            rod(s, seg([26, 92], [22, -12]), 4, STEEL.base, STEEL.light)
            s.plate([[22, -8, 1], [-20, -2, 1], [-8, 9, 1], [-22, 20, 1], [23, 20, 1]], WARN, { w: 5, amp: 1.2, facets: [[BRASS.dark, box(-30, 13, 30, 24)]] })
            s.add(fill('M2 7L9 0L16 6L9 13Z', INK))
            // Hull like a desert ship
            s.plate([[4, 104, 8], [14, 90, 8], [80, 84], [262, 84, 14], [314, 82, 18], [334, 62, 12], [348, 52, 5], [358, 57, 5], [356, 78, 16], [338, 108, 20], [298, 121, 12], [44, 121, 12]], p.base, {
                r: 2, facets: [[p.light, [[0, 86], [80, 78], [264, 78], [308, 76], [330, 54], [350, 44], [344, 74], [318, 95], [264, 97], [0, 98]]], [p.dark, [[0, 109], [300, 109], [342, 92], [364, 60], [364, 126], [0, 126]]]],
                hatch: [[[[8, 98], [44, 96], [48, 121], [20, 121]], 118, 8, 3]] })
            s.add(line('M64 87L66 118M256 86L262 118M336 66L350 75M326 77L340 90', 4), fill(dots([[82, 104], [104, 104], [280, 103], [300, 98]], 2.9), INK))
            s.fine(line('M74 95L126 94M270 94L310 88M72 114L120 114M268 114L300 113', 1.4), fill(dots([[346, 60], [22, 100], [32, 99]], 1.8), INK))
            // State blanket with fringes
            s.plate([[126, 86], [236, 86], [232, 112], [130, 112]], RED, { r: 1, w: 5, amp: 1, facets: [[WARN, box(120, 103, 240, 116)]] })
            s.add(line(lines(Array.from({ length: 9 }, (_, i) => [[136 + i * 11, 112], [136 + i * 11, 119]])), 4), fill('M150 94L157 88L164 94L157 100ZM174 94L181 88L188 94L181 100ZM198 94L205 88L212 94L205 100Z', WARN))
            s.disc(318, 98, 8, STEEL.base, 4.5, true).disc(318, 98, 4, 'lamp', 0, true)
        },
        turret(s) {
            // Tent poles
            for (const x of [134, 226]) rod(s, seg([x, 54], [x, 14]), 4.5, BRASS.base, BRASS.light)
            s.plate([[120, 92, 3], [112, 66, 8], [128, 48, 8], [222, 44, 8], [250, 68, 6], [244, 92, 3]], p.base, {
                facets: [[p.light, [[104, 38], [226, 36], [256, 64], [240, 68], [218, 55], [130, 58], [104, 74]]], [p.dark, box(104, 81, 256, 96)], [p.dark, [[104, 60], [122, 58], [128, 96], [104, 96]]]],
                hatch: [[[[112, 64], [134, 58], [138, 92], [116, 92]], 114, 8, 3]] })
            s.add(line('M224 54L230 88', 4), fill(dots([[236, 66], [238, 80], [206, 58]], 2.8), INK))
            s.fine(line('M132 86L218 85M140 54L200 52', 1.4), fill(dots([[140, 80], [214, 78]], 1.7), INK))
            // Awning: stretched strips, red hem, fringes
            s.plate([[106, 20, 3], [118, 2, 12], [150, -10, 6], [160, -30, 8], [180, -44, 2], [200, -30, 8], [210, -10, 6], [242, 2, 12], [254, 20, 3]], CANVAS.base, {
                w: 5, facets: [[CANVAS.light, [[96, 30], [96, -10], [150, -20], [178, -60], [182, -60], [150, 30]]], [CANVAS.dark, [[182, -60], [270, -60], [270, 30], [226, 30], [202, -8]]]] })
            s.add(line('M150 -10Q180 -2 210 -10', 4.5), line('M158 -6Q144 4 138 18M180 -4L180 18M202 -6Q216 4 222 18', 3.6))
            s.fine(line('M170 -30Q166 -20 164 -12M190 -30Q194 -20 196 -12', 1.5))
            s.plate(box(104, 11, 256, 23), RED, { r: 2, w: 4.5, amp: .4 })
            s.add(fill('M118 17L124 13L130 17L124 21ZM146 17L152 13L158 17L152 21ZM174 17L180 13L186 17L180 21ZM202 17L208 13L214 17L208 21ZM230 17L236 13L242 17L236 21Z', WARN), line(lines(Array.from({ length: 13 }, (_, i) => [[110 + i * 11.7, 26], [110 + i * 11.7, 31]])), 4))
            s.disc(180, -46, 5, BRASS.base, 4.5)
            trunnion(s, 17, 180, 80)
        },
        badge: [148, 72, 10.5],
        barrel: { scale: 1.25, draw(s) {
            tube(s, 0, 128, 8, { taper: .5 }); tube(s, 0, 60, 12.5, { tone: p })
            for (const x of [66, 80, 94]) tube(s, x, x + 7, 11.5, { r: 2, tone: BRASS })
            s.plate([[110, 6, 2], [132, 1, 2], [135, 16, 2], [132, 31, 2], [110, 26, 2]], BRASS.base, { w: 5, amp: .2, facets: [[BRASS.light, box(106, -2, 140, 12)], [BRASS.dark, box(106, 22, 140, 34)]] })
            s.fine(line('M8 10L54 10M118 9L118 23M124 7L124 25', 1.4), fill(dots([[52, 10], [52, 22]], 1.7), INK))
        } }
    }),

    // Nebelwald. Tree stump on a raft of logs, antlers of branches, beard of moss. The dry wood is the weak spot.
    waldschrat: Object.assign(frame(1.3), {
        wheels: [[42, 194, 18], [80, 203, 15], [116, 203, 15], [152, 203, 15], [188, 203, 15], [224, 203, 15], [260, 203, 15], [296, 194, 18]], road: [1, 2, 3, 4, 5, 6], top: 184,
        track: { t: 8, step: 12 }, roll: 'speiche', bolts: 6,
        hull(s) {
            bush(s, 60, 112, 46, 30, 10); bush(s, 302, 118, 38, 24, 9)
            // Sharpened stakes at the bow
            for (const [x, y, k] of [[306, 132, 0], [304, 154, 1], [300, 174, 2]]) {
                const tip = [x + 68 - k * 3, y - 34 + k * 9]
                s.plate([[x, y - 9], [tip[0] - 16, tip[1] - 2, 1], [tip[0], tip[1], 1], [tip[0] - 7, tip[1] + 14, 1], [x + 4, y + 9]], CANVAS.base, { w: 5, amp: .8, facets: [[CANVAS.light, [[x - 5, y - 16], [tip[0] + 5, tip[1] - 12], [tip[0] + 5, tip[1] + 2], [x - 5, y]]], [CREAM, [[tip[0] - 20, tip[1] - 9], [tip[0] + 9, tip[1] - 9], [tip[0] + 9, tip[1] + 24], [tip[0] - 7, tip[1] + 20]]]] })
            }
            log(s, 14, 312, 176, 11); log(s, 8, 322, 155, 11); log(s, 20, 316, 134, 11)
            // Iron bands and rope
            for (const x of [74, 256]) {
                s.plate(box(x - 7, 121, x + 7, 189), STEEL.dark, { r: 2, w: 4.5, amp: .4, facets: [[STEEL.base, box(x - 10, 116, x - 1, 192)]] })
                s.add(fill(dots([[x, 134], [x, 155], [x, 176]], 3), INK))
            }
            s.add(line('M120 124L132 188M134 124L146 188', 7), line('M120 125L132 187M134 125L146 187', 3, CANVAS.light))
            // Moss spills over the upper trunk
            bush(s, 28, 128, 22, 13, 7); bush(s, 100, 124, 26, 12, 8); bush(s, 288, 126, 24, 12, 8)
            // Fog pots
            for (const x of [276, 294, 312]) s.plate([[x - 7, 116], [x - 5, 94, 2], [x + 7, 94, 2], [x + 7, 116]], STEEL.base, { r: 1, w: 4.5, amp: .3, facets: [[STEEL.light, box(x - 9, 90, x, 120)], [INK, box(x - 9, 90, x + 9, 99)]] })
        },
        turret(s) {
            // Antlers of branches
            for (const d of ['M126 36Q120 6 88 -8M112 6Q102 -14 108 -34M100 -2Q84 0 66 -16', 'M242 34Q254 2 284 -8M256 4Q262 -16 254 -34M270 -4Q286 -2 302 -18']) s.add(line(d, 17), line(d, 8.5, CANVAS.dark), line(d, 2.8, CANVAS.base))
            bush(s, 64, -19, 14, 11, 6); bush(s, 108, -35, 13, 11, 6); bush(s, 255, -36, 13, 11, 6); bush(s, 304, -22, 14, 11, 6)
            // Stump
            s.plate([[104, 128, 8], [100, 100, 10], [118, 56, 12], [112, 14, 2], [130, 28, 2], [144, 2, 2], [160, 24, 2], [182, -4, 2], [198, 22, 2], [220, 0, 2], [230, 24, 2], [254, 10, 2], [250, 54, 12], [270, 100, 10], [268, 128, 8]], CANVAS.dark, {
                facets: [[CANVAS.base, [[108, -10], [214, -10], [206, 60], [214, 132], [96, 132], [96, 96], [112, 56]]], [CANVAS.light, [[108, -10], [146, -10], [138, 56], [128, 132], [106, 132], [114, 96], [124, 56]]]] })
            s.add(line('M134 44Q138 76 126 112M152 34Q154 48 150 58M166 34L168 48M212 32Q208 48 212 58M236 34Q234 62 244 92M256 72Q258 92 254 110', 4.5))
            s.fine(line('M128 48Q130 76 120 104M144 34L146 46M176 20L178 40M190 26L190 40M224 30Q222 44 224 54M248 70Q248 90 246 104', 1.6))
            // Eye sockets
            s.plate([[208, 64, 4], [214, 48, 7], [228, 50, 5], [228, 68, 6]], INK, { w: 3.6, inner: true }).plate([[236, 68, 5], [238, 52, 5], [250, 50, 6], [252, 66, 5]], INK, { w: 3.6, inner: true })
            s.add(fill('M213 60L226 56L225 64L216 65ZM239 57L250 60L247 65L240 64Z', WARN))
            // Beard of moss
            s.plate([[108, 104, 6], [150, 110, 4], [190, 108, 4], [266, 104, 6], [270, 126, 2], [256, 118, 2], [244, 142, 2], [230, 122, 2], [214, 150, 2], [200, 124, 2], [184, 154, 2], [168, 124, 2], [154, 146, 2], [140, 122, 2], [126, 140, 2], [116, 120, 2], [102, 128, 2]], p.base, {
                w: 5, facets: [[p.light, box(96, 98, 280, 115)], [p.dark, box(96, 132, 280, 160)]] })
            s.add(line('M126 118L126 128M154 122L154 134M184 122L184 140M214 122L214 138M244 120L244 130', 3.4))
            // Bracket fungi
            for (const [x, y, r] of [[108, 84, 14], [118, 62, 10]]) {
                const cap = `M${n(x - r)} ${y}A${r} ${r} 0 0 1 ${n(x + r)} ${y}Z`
                s.under(cap)
                s.add(both(cap, RED, 4.5), fill(dots([[x - r * .4, y - r * .35], [x + r * .35, y - r * .5]], r * .18), CREAM))
            }
            trunnion(s, 20, 187, 83)
        },
        badge: [152, 80, 11.5],
        barrel: { scale: 1.3, draw(s) {
            tube(s, 0, 116, 10.5, { tone: CANVAS }); tube(s, 104, 132, 13, { r: 3 })
            s.plate([[84, 7], [96, -7, 1], [101, -5, 1], [97, 7]], CANVAS.dark, { w: 4.5, amp: .3 })
            for (const x of [58, 66, 90]) tube(s, x, x + 5, 12.5, { r: 2, w: 4 })
            s.add(line('M112 5L112 27', 4), line('M72 14Q78 11 84 15M42 18Q48 15 54 19', 3))
        } }
    }),

    // Werkstadt. Mobile smelting furnace: glowing flaps in the hull, chimneys, throat flame, tapping into the ladle.
    hochofen: Object.assign(frame(1.3), {
        wheels: [[40, 197, 18], [76, 204, 14], [109, 204, 14], [142, 204, 14], [175, 204, 14], [208, 204, 14], [241, 204, 14], [274, 204, 14], [306, 197, 16]], road: [1, 2, 3, 4, 5, 6, 7], top: 186,
        track: { t: 8, step: 12 },
        hull(s) {
            // Two chimneys
            for (const [x, y] of [[34, -28], [68, -8]]) {
                s.plate([[x - 14, 130], [x - 10, y], [x + 10, y], [x + 14, 130]], STEEL.base, { w: 5, amp: .4, facets: [[STEEL.light, box(x - 20, y - 5, x - 4, 134)], [STEEL.dark, box(x + 5, y - 5, x + 20, 134)]] })
                s.plate(box(x - 14, y - 10, x + 14, y + 4), STEEL.dark, { r: 2, w: 5, amp: .3 })
                s.plate(box(x - 12, y + 14, x + 12, y + 28), RED, { r: 1, w: 4, amp: .2, facets: [[EMBER, box(x - 15, y + 10, x - 4, y + 32)]] })
                s.add(line(seg([x - 12, y + 60], [x + 12, y + 60]) + seg([x - 13, y + 92], [x + 13, y + 92]), 4))
            }
            // Hull
            s.plate([[8, 188], [10, 138, 4], [26, 126], [322, 126, 4], [342, 146, 4], [340, 188, 3]], p.base, {
                r: 2, facets: [[p.light, box(0, 120, 350, 137)], [p.dark, box(0, 178, 350, 194)], [p.dark, box(0, 126, 20, 194)]],
                hatch: [[box(8, 142, 34, 188), 118, 9, 3]] })
            // Glowing flaps: while open, every hit counts for more
            for (const x of [44, 92, 140, 206, 254]) {
                s.plate(box(x, 148, x + 36, 176), EMBER, { r: 2, w: 5, amp: .3, inner: true, facets: [[WARN, [[x, 180], [x + 2, 166], [x + 9, 158], [x + 14, 167], [x + 20, 154], [x + 26, 166], [x + 31, 160], [x + 36, 180]]]] })
                s.add(line(lines([[[x + 12, 149], [x + 12, 175]], [[x + 24, 149], [x + 24, 175]]]), 4))
                s.plate([[x - 3, 149], [x + 39, 149], [x + 33, 132], [x - 9, 132]], p.light, { r: 1, w: 5, amp: .4, inner: true, facets: [[p.base, box(x - 12, 141, x + 42, 152)]] })
                s.add(fill(dots([[x + 1, 139], [x + 28, 139]], 2.6), INK))
            }
            s.fine(line('M30 182L330 182M306 140L306 176', 1.4), fill(dots([[316, 150], [330, 156], [316, 172], [330, 172], [190, 150], [190, 172]], 1.8), INK))
            // Tapping channel and ladle
            s.add(line('M358 160L358 192', 11), line('M358 158L358 194', 5.5, WARN))
            s.plate([[332, 142, 2], [366, 152, 2], [366, 164, 2], [332, 160, 2]], STEEL.dark, { w: 5, amp: .3, facets: [[EMBER, [[336, 138], [370, 148], [370, 157], [336, 150]]]] })
            s.add(line('M340 180L340 196L374 196', 5))
            s.plate([[336, 192, 2], [380, 192, 2], [374, 220, 8], [342, 220, 8]], STEEL.base, { w: 5, amp: .4, facets: [[EMBER, box(330, 186, 386, 199)], [STEEL.dark, box(330, 211, 386, 226)]] })
            s.add(line('M338 205L378 205', 4))
        },
        turret(s) {
            // Throat flame
            flame(s, [[146, -14], [138, -31, 2], [153, -27, 3], [158, -45, 2], [174, -31, 4], [188, -50, 2], [200, -32, 4], [215, -45, 2], [220, -28, 3], [237, -34, 2], [230, -14]], [[158, -14], [158, -26, 2], [168, -34, 2], [178, -22, 2], [190, -40, 2], [200, -24, 2], [212, -34, 2], [218, -14]])
            // Hot gas pipe to the chimneys
            rod(s, 'M142 6Q112 -18 100 12L98 112', 13, STEEL.base, STEEL.light)
            s.add(line('M90 44L108 44M90 82L108 82', 4))
            // Shaft
            s.plate([[118, 128, 3], [106, 96, 10], [120, 62, 8], [138, -4], [238, -4], [254, 62, 8], [268, 96, 10], [256, 128, 3]], p.base, {
                facets: [[p.light, [[100, 96], [130, -10], [168, -10], [150, 64], [140, 96], [148, 134], [110, 134]]], [p.dark, [[220, -10], [244, -10], [276, 96], [262, 134], [232, 134], [244, 96], [234, 62]]]],
                hatch: [[[[228, 40], [250, 46], [266, 96], [254, 126], [236, 126], [244, 96]], 114, 9, 3]] })
            // Bands
            s.plate([[132, -14, 2], [244, -14, 2], [241, 4, 2], [135, 4, 2]], STEEL.dark, { w: 5, amp: .3, facets: [[STEEL.base, box(128, -18, 248, -6)]] })
            s.plate([[128, 28], [246, 28], [249, 40], [125, 40]], STEEL.base, { r: 1, w: 4.5, amp: .3, facets: [[STEEL.light, box(120, 24, 254, 33)]] })
            s.add(fill(dots([[138, 34], [158, 34], [178, 34], [198, 34], [218, 34], [237, 34]], 2.6), INK))
            // Ring main with tuyeres
            rod(s, 'M112 108L262 108', 10, STEEL.base, STEEL.light)
            for (const x of [126, 152, 222, 248]) { s.plate([[x - 6, 112], [x + 6, 112], [x + 4, 128], [x - 4, 128]], BRASS.base, { r: 1, w: 4, amp: .2 }); s.disc(x, 128, 5, EMBER, 4) }
            s.add(line('M160 12L160 20M176 12L176 20M192 12L192 20M208 12L208 20', 5))
            s.fine(line('M136 48L238 48M130 58L142 58M232 58L246 58', 1.5), fill(dots([[148, 14], [222, 14], [146, 92], [232, 92]], 1.8), INK))
            trunnion(s, 20, 187, 78)
        },
        badge: [146, 76, 11.5],
        barrel: { scale: 1.3, draw(s) {
            tube(s, 0, 100, 11.5); tube(s, 0, 70, 14.5, { tone: p })
            s.plate([[92, 6, 2], [130, -1, 2], [130, 33, 2], [92, 26, 2]], STEEL.dark, { w: 5, amp: .3, facets: [[STEEL.base, box(88, -5, 134, 12)]] })
            s.plate(box(125, -2, 134, 34), EMBER, { r: 3, w: 5, amp: .2, facets: [[WARN, box(120, 8, 140, 24)]] })
            s.add(line('M104 5L104 27M115 3L115 29', 4), fill(dots([[62, 8], [62, 24]], 2.4), INK))
        } }
    }),

    // Altenstadt. Three welded wrecks, crown of girders, shield spheres on cables leading to the generators.
    ruinenkoenig: Object.assign(frame(1.3), {
        wheels: [[42, 194, 24], [100, 194, 24], [152, 199, 19], [206, 201, 17], [240, 206, 12], [268, 206, 12], [296, 206, 12], [326, 194, 17]], road: [[], [4, 5, 6]], top: 190,
        track: { t: 8, step: 12, groups: [[0, 1, 2], [3, 4, 5, 6, 7]] }, roll: 'speiche', bolts: 6,
        hull(s) {
            // Cables to the generators
            const lead = 'M50 116Q8 106 4 146Q0 196 -30 222'
            s.add(line(lead, 13), line(lead, 5, WARN))
            s.plate([[-4, 150, 2], [12, 152, 2], [9, 174, 2], [-8, 172, 2]], STEEL.base, { w: 4.5, amp: .3, facets: [[STEEL.light, box(-10, 146, 14, 160)]] })
            // Bent girders at the rear
            s.plate([[18, 124], [-8, 96, 2], [0, 88, 2], [36, 118]], STEEL.dark, { w: 4.5, amp: .5 })
            // Rear: first wreck
            s.plate([[8, 182, 4], [6, 146, 5], [28, 126], [132, 122], [138, 186], [120, 178], [30, 180]], p.base, {
                r: 2, facets: [[p.light, box(0, 116, 142, 138)], [p.dark, box(0, 166, 142, 190)], [p.dark, box(0, 120, 20, 190)]], hatch: [[box(8, 142, 44, 180), 118, 9, 3]] })
            s.add(line('M60 126L62 176', 4), fill(dots([[76, 150], [98, 149], [118, 148]], 3), INK))
            s.plate([[76, 156, 1], [92, 158, 1], [88, 168, 1], [98, 174, 1], [74, 172, 1]], INK, { w: 3, inner: true })       // Bullet hole
            // Middle: remnant of a wall in a frame
            s.plate([[124, 188], [126, 124], [218, 126], [222, 192]], 'ceramic', { r: 1, w: 5, facets: [['ceramicD', box(120, 172, 226, 196)], [CREAM, box(120, 120, 226, 136)]] })
            let joints = ''
            for (let y = 137, row = 0; y < 190; y += 13, ++row) { joints += seg([127, y], [219, y]); for (let x = 140 + (row % 2) * 12; x < 218; x += 24) joints += seg([x, y], [x, y + 12]) }
            s.add(line(joints, 3.4))
            // Bow: third wreck, attached at an angle
            s.plate([[208, 194], [204, 134], [298, 122, 4], [356, 158, 5], [352, 176, 4], [318, 192, 4]], p.light, {
                r: 2, facets: [[p.base, [[200, 148], [300, 138], [362, 168], [362, 200], [200, 200]]], [p.dark, [[200, 180], [362, 172], [362, 200], [200, 200]]]] })
            s.add(line('M296 124L306 190', 4), line('M318 142L344 158', 5), fill(dots([[228, 158], [252, 156], [276, 154], [324, 166], [340, 168]], 3), INK))
            s.plate([[232, 166, 1], [270, 162, 1], [274, 182, 1], [236, 186, 1]], CANVAS.base, { w: 4.5, amp: .6, inner: true, facets: [[CANVAS.light, box(228, 158, 278, 171)]] })       // Patches
            s.fine(fill(dots([[238, 171], [266, 168], [268, 178], [241, 181]], 1.8), INK), line('M214 142L292 132M68 134L124 132M30 172L118 170', 1.4))
            // Weld seams as clamps
            for (const [x, y] of [[131, 134], [132, 150], [133, 166], [134, 180], [212, 142], [213, 158], [214, 174]]) s.add(line(seg([x - 9, y], [x + 9, y - 2]), 8), line(seg([x - 8, y], [x + 8, y - 2]), 3, STEEL.light))
            // Shield spheres
            for (const [x, y, foot] of [[52, 68, 126], [326, 108, 158]]) {
                rod(s, seg([x, y], [x, foot]), 6, STEEL.base, STEEL.light)
                s.plate(box(x - 11, foot - 22, x + 11, foot - 14), BRASS.base, { r: 3, w: 4.5, amp: .2 }).plate(box(x - 9, foot - 36, x + 9, foot - 28), BRASS.base, { r: 3, w: 4.5, amp: .2 })
                s.disc(x, y, 14, GLOW, 5)
                s.add(line(dot(x, y, 8), 3), fill(dot(x - 4, y - 5, 3.6), CREAM))
            }
        },
        turret(s) {
            // Crown: bent girders on a brass ring
            for (const [x, y, lean, tone] of [[116, 6, -14, STEEL], [140, -14, -9, STEEL], [166, -44, -3, STEEL], [192, -26, 3, STEEL], [217, -38, 9, STEEL], [240, -4, 14, STEEL]]) {
                const top = y + 12
                s.plate([[x - 8, 44], [x - 8 + lean * .5, (44 + top) / 2, 6], [x - 9 + lean, top - 2], [x + 9 + lean, y - 2], [x + 8 + lean * .5, (44 + top) / 2, 6], [x + 8, 44]], tone.base, {
                    w: 5, amp: .5, facets: [[tone.light, [[x - 12, 48], [x - 12 + lean, y - 6], [x - 3 + lean, y - 6], [x - 3 + lean * .5, (44 + top) / 2], [x - 3, 48]]], [tone.dark, [[x + 4, 48], [x + 4 + lean * .5, (44 + top) / 2], [x + 4 + lean, y - 6], [x + 14 + lean, y - 6], [x + 14, 48]]]] })
                s.add(fill(dots([[x + lean * .3, 22]].concat(y < 0 ? [[x + lean * .75, 0]] : []), 2.6), INK))
            }
            s.plate([[98, 54], [100, 32, 2], [252, 22, 2], [254, 46]], BRASS.base, { w: 5, facets: [[BRASS.light, [[90, 26], [260, 14], [260, 31], [90, 42]]], [BRASS.dark, [[90, 50], [260, 42], [260, 60], [90, 60]]]] })
            s.add(fill(dots([[116, 41], [142, 40], [168, 38], [194, 36], [220, 35], [242, 33]], 3.2), INK))
            // Round turret at the back, angular one in front
            s.plate([[92, 128, 3], [82, 92, 12], [102, 50, 14], [160, 42, 8], [172, 128, 3]], p.dark, { facets: [[p.base, [[76, 40], [170, 34], [170, 66], [112, 66], [100, 100], [104, 134], [76, 134]]]], hatch: [[[[84, 78], [104, 62], [112, 124], [90, 124]], 114, 9, 3]] })
            s.plate([[142, 129, 3], [138, 46, 5], [238, 34, 5], [272, 74, 6], [262, 127, 3]], p.base, {
                facets: [[p.light, [[130, 40], [244, 26], [280, 74], [256, 76], [232, 50], [130, 62]]], [p.dark, box(130, 112, 280, 134)]] })
            for (const y of [58, 76, 94, 112]) s.add(line(seg([130, y], [150, y - 1]), 8), line(seg([131, y], [149, y - 1]), 3, STEEL.light))
            s.add(line('M234 48L240 116', 4), fill(dots([[252, 72], [254, 104], [218, 56], [222, 104]], 3), INK), line('M246 52L256 62L250 70L262 82', 4))
            s.fine(line('M156 60L226 52M154 118L232 116', 1.5), fill(dots([[160, 110], [204, 112], [202, 60]], 1.8), INK))
            s.add(line('M58 80Q80 60 96 78', 9), line('M58 80Q80 60 96 78', 3.4, WARN))
            trunnion(s, 20, 187, 83)
        },
        badge: [112, 92, 11.5],
        barrel: { scale: 1.3, draw(s) {
            tube(s, 0, 128, 8); tube(s, 0, 54, 13.5, { tone: p }); tube(s, 48, 74, 11, { tone: CANVAS }); tube(s, 92, 100, 12, { r: 2, tone: BRASS })
            s.plate([[112, 4, 1], [120, 7, 1], [126, 1, 1], [134, 5, 1], [134, 27, 1], [124, 31, 1], [112, 28, 1]], STEEL.base, { w: 5, amp: .5, facets: [[STEEL.light, box(108, -2, 138, 12)], [STEEL.dark, box(108, 23, 138, 36)]] })
            s.add(line('M56 6L54 26M66 6L68 26', 4), fill(dots([[122, 13], [122, 21]], 2.4), INK))
        } }
    }),

    // Frostkap. Icebreaker on tracks, thickly iced over. The boiler glows through the crack in the crust.
    eiskoloss: Object.assign(frame(1.4), {
        wheels: [[54, 206, 20], [98, 219, 16], [138, 219, 16], [178, 219, 16], [218, 219, 16], [258, 219, 16], [298, 219, 16], [336, 208, 18]], road: [1, 2, 3, 4, 5, 6], top: 196,
        track: { t: 8, step: 12 }, roll: 'scheibe',
        hull(s) {
            const shard = pts => s.plate(pts, GLASS, { w: 5, amp: .4, facets: [[CREAM, [pts[0], pts[1], [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2], [(pts[0][0] * 1.3 + pts[pts.length - 1][0] * .7) / 2, pts[0][1]]]], [STEEL.base, [[pts[2][0] - 3, pts[2][1]], [pts[2][0] + 14, pts[2][1] - 4], [pts[pts.length - 1][0] + 6, pts[pts.length - 1][1]], [pts[pts.length - 1][0] - 9, pts[pts.length - 1][1]]]]] })
            shard([[20, 132], [-6, 66, 1], [8, 54, 1], [46, 132]]); shard([[44, 132], [36, 14, 1], [52, -4, 1], [74, 132]])
            shard([[290, 126], [306, 84, 1], [320, 78, 1], [326, 126]]); shard([[320, 126], [342, 92, 1], [354, 90, 1], [354, 122]])
            // Ship's hull
            s.plate([[8, 156, 6], [12, 132, 4], [300, 126, 8], [352, 114, 10], [404, 86, 3], [398, 130, 20], [372, 178, 18], [344, 200, 6], [30, 200, 8]], p.base, {
                r: 2, facets: [[p.light, [[0, 124], [300, 118], [350, 106], [410, 76], [404, 98], [354, 128], [300, 140], [0, 146]]], [RED, [[0, 178], [340, 178], [380, 158], [412, 90], [412, 206], [0, 206]]], ['ember', [[0, 178], [340, 178], [376, 160], [376, 166], [342, 185], [0, 185]]]] })
            // Ram bow
            s.plate([[384, 110, 3], [412, 82, 2], [406, 128, 18], [382, 180, 16], [352, 203, 3], [342, 198, 3], [368, 164, 18]], STEEL.base, { w: 5, facets: [[STEEL.light, [[376, 108], [410, 76], [400, 122], [374, 168], [346, 204], [338, 198], [362, 164]]]] })
            s.add(fill(dots([[388, 122], [380, 146], [366, 172]], 3), INK), line('M338 128L336 146M328 138Q337 152 347 137', 5))
            s.disc(338, 126, 4, STEEL.light, 3.6, true)
            for (const x of [284, 308]) s.disc(x, 160, 7.5, STEEL.base, 4, true).disc(x, 160, 4, GLASS, 0, true)
            s.fine(line('M30 171L336 171M306 134L350 124M40 192L340 192', 1.4))
            // Glowing crack under the crust
            s.plate([[98, 174, 1], [112, 156, 1], [106, 146, 1], [124, 140, 1], [138, 150, 1], [160, 142, 1], [154, 158, 1], [170, 170, 1], [148, 178, 1], [134, 170, 1], [118, 182, 1]], EMBER, { w: 5, amp: .3, inner: true, facets: [[WARN, [[112, 170], [118, 150], [136, 154], [152, 152], [150, 168], [134, 164]]]] })
            // Ice crust with icicles
            s.plate([[2, 146, 6], [6, 124, 6], [60, 116, 4], [130, 122, 4], [200, 116, 4], [270, 122, 4], [318, 116, 6], [326, 128, 4], [316, 146, 1], [308, 136, 2], [294, 148, 1], [284, 138, 2], [262, 164, 1], [250, 142, 2], [234, 176, 1], [222, 144, 2], [204, 158, 1], [190, 142, 2], [178, 160, 1], [168, 138, 2], [150, 146, 1], [128, 136, 2], [110, 148, 1], [96, 142, 2], [84, 182, 1], [70, 146, 2], [54, 168, 1], [44, 146, 2], [26, 192, 1], [16, 150, 2]], GLASS, {
                w: 5, amp: .5, facets: [[CREAM, [[0, 112], [330, 110], [330, 128], [240, 128], [180, 134], [90, 126], [0, 138]]]] })
            s.add(line('M36 128L48 138M96 124L88 136M206 124L218 134M282 128L274 134', 3.6))
        },
        turret(s) {
            // Funnel with a red band
            s.plate([[84, 124], [90, 20, 3], [124, 18, 3], [128, 124]], p.base, { w: 5, facets: [[p.light, box(80, 10, 101, 130)], [p.dark, box(116, 10, 134, 130)], [RED, box(80, 42, 134, 66)], [INK, box(80, 10, 134, 30)]] })
            s.add(line('M88 42L126 42M87 66L127 66', 4))
            // Mast with searchlight
            rod(s, 'M196 12L196 -40', 5, STEEL.base, STEEL.light)
            s.add(line('M182 -18L212 -18', 6))
            s.plate([[200, -44, 2], [222, -50, 2], [222, -26, 2], [200, -30, 2]], STEEL.dark, { w: 4.5, amp: .3, facets: [['lamp', box(214, -54, 226, -20)]] })
            // bridge
            s.plate([[150, 42], [156, 12, 4], [240, 8, 4], [256, 38]], p.base, { r: 1, facets: [[p.light, box(140, 0, 262, 18)], [p.dark, box(140, 32, 262, 46)]] })
            s.plate([[164, 18], [240, 16], [248, 30], [161, 32]], GLASS, { r: 1, w: 4.5, amp: .3, inner: true })
            s.add(line('M184 18L183 31M204 17L205 31M222 17L226 30', 4))
            s.plate([[132, 130, 3], [126, 86, 8], [140, 40, 6], [264, 34, 6], [292, 82, 6], [286, 128, 3]], p.base, {
                facets: [[p.light, [[118, 30], [270, 24], [300, 82], [276, 84], [254, 48], [118, 56]]], [p.dark, box(118, 112, 300, 134)], [p.dark, [[118, 60], [140, 56], [146, 134], [118, 134]]]],
                hatch: [[[[126, 74], [150, 64], [156, 126], [134, 126]], 114, 9, 3]] })
            s.add(line('M254 48L262 118', 4), fill(dots([[272, 76], [276, 106], [240, 56]], 3), INK))
            for (const x of [228, 244]) s.add(line(seg([x, 78], [x + 1, 94]), 6))
            s.fine(line('M156 56L236 51M150 120L250 118', 1.5), fill(dots([[166, 112], [226, 112], [240, 110]], 1.8), INK))
            // Ice on roof and front
            s.plate([[132, 46, 4], [142, 32, 5], [190, 36, 4], [262, 28, 6], [276, 44, 5], [268, 64, 1], [258, 50, 2], [242, 72, 1], [232, 48, 2], [212, 58, 1], [198, 48, 2], [176, 60, 1], [166, 48, 2], [152, 72, 1], [142, 52, 2], [134, 62, 1]], GLASS, { w: 5, amp: .4, facets: [[CREAM, [[126, 24], [280, 20], [280, 38], [200, 44], [126, 44]]]] })
            s.plate([[84, 24, 2], [92, 12, 4], [122, 10, 4], [132, 22, 2], [124, 38, 1], [116, 26, 2], [104, 44, 1], [94, 28, 2]], GLASS, { w: 4.5, amp: .3, facets: [[CREAM, box(80, 4, 136, 19)]] })
            trunnion(s, 21, 202, 90)
        },
        badge: [168, 92, 12],
        barrel: { scale: 1.4, draw(s) {
            tube(s, 0, 118, 9.5); tube(s, 0, 62, 13.5, { tone: p }); tube(s, 104, 132, 14, { r: 3 })
            s.add(line('M113 4L113 28M123 4L123 28', 4))
            s.plate([[64, 4, 2], [100, 3, 2], [102, 12, 1], [94, 22, 1], [90, 12, 1], [82, 30, 1], [76, 13, 1], [70, 20, 1]], GLASS, { w: 4.5, amp: .3, facets: [[CREAM, box(60, 0, 106, 8)]] })
        } }
    }),

    // Kesselberg. Last section of the Iron Wall: wall with merlons on three running gears, golden wreath, shield coils, dragon's teeth at the bow.
    korvin: Object.assign(frame(1.4), {
        wheels: [[36, 216, 19], [72, 221, 14], [108, 216, 19], [160, 216, 19], [196, 221, 14], [232, 216, 19], [284, 216, 19], [320, 221, 14], [354, 216, 17]],
        track: { t: 8, step: 12, groups: [[0, 1, 2], [3, 4, 5], [6, 7, 8]] }, bolts: 6,
        hull(s) {
            // Merlons of the wall
            s.plate(merlons(10, 118, 98, 112, 134, 4), p.base, { r: 1, amp: .4, facets: [[p.light, box(0, 90, 130, 105)], [p.dark, box(0, 122, 130, 140)]] })
            s.plate(merlons(290, 346, 104, 116, 136, 2), p.base, { r: 1, amp: .4, facets: [[p.light, box(280, 96, 350, 111)], [p.dark, box(280, 124, 350, 140)]] })
            // Wall
            s.plate([[4, 202], [6, 134, 3], [20, 126], [340, 126, 4], [392, 180, 5], [388, 202, 4]], p.base, {
                r: 2, facets: [[p.light, [[0, 118], [344, 118], [402, 178], [390, 184], [334, 136], [0, 136]]], [p.dark, box(0, 188, 400, 208)], [p.dark, box(0, 130, 16, 208)]],
                hatch: [[box(6, 142, 34, 202), 118, 9, 3]] })
            // Pillars with gold caps
            for (const x of [46, 100, 154, 236, 290]) {
                s.plate([[x - 9, 128], [x + 9, 128], [x + 13, 202], [x - 13, 202]], p.dark, { r: 1, w: 4.5, facets: [[p.base, box(x - 16, 124, x - 1, 208)]] })
                s.plate([[x - 12, 128], [x - 10, 118, 2], [x + 10, 118, 2], [x + 12, 128], [x + 9, 138], [x - 9, 138]], BRASS.base, { r: 1, w: 4.5, amp: .3, facets: [[BRASS.light, box(x - 15, 114, x + 15, 127)]] })
                s.add(fill(dots([[x, 152], [x, 186]], 3.2), BRASS.base))
            }
            // Banner
            for (const x of [73, 195, 263]) {
                const w = x === 195 ? 23 : 12, end = x === 195 ? 196 : 186
                s.plate([[x - w, 144], [x + w, 144], [x + w, end, 1], [x, end - 11, 1], [x - w, end, 1]], RED, { w: 4.5, amp: .8, inner: true })
                const mark = y => at(x - w * .62, y) + 'L' + at(x, y + w * .5) + 'L' + at(x + w * .62, y)
                s.add(line('M' + mark(155) + (w > 20 ? 'M' + mark(167) : ''), w > 20 ? 6 : 4.5, BRASS.base))
                s.add(line(seg([x - w - 3, 144], [x + w + 3, 144]), 7), line(seg([x - w - 2, 144], [x + w + 2, 144]), 2.8, BRASS.base))
            }
            s.add(line('M322 140L364 182M318 154L318 196', 4), fill(dots([[330, 166], [330, 188], [350, 188]], 3.2), BRASS.base))
            s.fine(line('M24 131L336 131M60 194L88 194M114 194L142 194M250 194L278 194', 1.4))
            // Dragon's teeth
            for (const [x, y, w] of [[350, 164, 15], [374, 172, 14], [396, 182, 13]]) s.plate([[x - w, y + 40], [x - w * .4, y, 2], [x + w * .4, y, 2], [x + w, y + 40]], 'ceramic', { r: 1, w: 5, facets: [[CREAM, [[x - w - 3, y - 5], [x, y - 5], [x - 1, y + 44], [x - w - 3, y + 44]]], ['ceramicD', [[x + w * .35, y - 5], [x + w + 4, y - 5], [x + w + 4, y + 44], [x + w * .5, y + 44]]]] })
            // Shield coils
            for (const [x, y, foot] of [[78, 24, 118], [32, 54, 118]]) {
                s.plate([[x - 8, foot], [x - 5, y], [x + 5, y], [x + 8, foot]], STEEL.base, { w: 5, amp: .3, facets: [[STEEL.light, box(x - 12, y, x - 1, foot + 5)]] })
                for (let q = y + 26; q < foot - 6; q += 14) s.plate(box(x - 13, q, x + 13, q + 7), BRASS.base, { r: 3, w: 4.5, amp: .2, facets: [[BRASS.light, box(x - 16, q - 3, x - 2, q + 10)]] })
                s.disc(x, y, 18, GLOW, 5).disc(x, y, 9, INK, 0, true)
                s.add(line(`M${x - 12.5} ${y}A12.5 12.5 0 0 1 ${x} ${y - 12.5}`, 3.6, CREAM), fill(dot(x, y, 5), CREAM))
            }
        },
        turret(s) {
            // Golden wreath above the command post
            s.plate(merlons(150, 252, -34, -16, 8, 5), BRASS.base, { r: 1, amp: .4, facets: [[BRASS.light, box(140, -40, 262, -22)], [BRASS.dark, box(140, -2, 262, 12)]] })
            for (const x of [161, 201, 241]) s.disc(x, -5, 6, RED, 4, true)
            s.plate([[142, 46], [150, 4, 3], [252, 4, 3], [264, 42]], p.base, { r: 1, facets: [[p.light, box(134, -2, 270, 12)], [p.dark, box(134, 34, 270, 50)]] })
            s.plate(box(164, 17, 244, 30), GLOW, { r: 2, w: 4.5, amp: .3, inner: true, facets: [[CREAM, box(160, 14, 248, 21)]] })
            s.add(line('M184 18L184 29M204 18L204 29M224 18L224 29', 5))
            // Main turret
            s.plate([[108, 128, 3], [102, 86, 8], [126, 44, 8], [272, 38, 8], [308, 86, 8], [300, 128, 3]], p.base, {
                facets: [[p.light, [[96, 34], [276, 28], [316, 84], [298, 86], [266, 50], [132, 55], [112, 88], [96, 88]]], [p.dark, box(96, 113, 316, 132)]],
                hatch: [[[[106, 88], [130, 66], [136, 124], [112, 124]], 114, 9, 3]] })
            s.plate([[256, 40, 3], [274, 38, 6], [308, 86, 8], [300, 127, 3], [262, 127, 3]], p.dark, { w: 5, facets: [[p.light, [[250, 30], [280, 30], [316, 84], [296, 84], [264, 48], [250, 50]]]] })
            s.add(fill(dots([[270, 60], [292, 86], [288, 114], [270, 114]], 3.4), BRASS.base), fill(dots([[140, 62], [236, 58], [236, 108], [150, 112]], 3.2), INK))
            s.add(line('M120 104L160 104M226 90L250 90M226 80L250 80', 4.5))
            s.fine(line('M146 58L244 54M142 118L252 118M270 70L280 82', 1.5, BRASS.base))
            s.disc(202, 90, 28, BRASS.base, 5, true)
            trunnion(s, 22, 202, 90)
        },
        badge: [152, 86, 13],
        barrel: { scale: 1.4, draw(s) {
            tube(s, 0, 122, 10); tube(s, 0, 64, 14.5, { tone: p })
            for (const x of [70, 86]) tube(s, x, x + 8, 13.5, { r: 2, tone: BRASS })
            tube(s, 104, 134, 15.5, { r: 2, tone: { light: STEEL.light, base: STEEL.base, dark: STEEL.dark } }); tube(s, 114, 121, 16.5, { r: 2, tone: BRASS })
            s.add(line('M128 4L128 28', 4), fill(dots([[56, 8], [56, 24], [44, 8], [44, 24]], 2.2), BRASS.base))
        } }
    })
}
