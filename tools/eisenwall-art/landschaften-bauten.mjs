// Buildings of the campaign: each building intact, three damage levels to overlay, and destroyed.
// Dimensions from rules/campaign/buildings.mjs, 1 world unit = 4 drawing units (2 pixels on screen).
// Origin is the centre of the bottom edge, y upwards negative. Margin see FRAME, BuildView.qml calculates the same way.
import { INK, CREAM, STEEL, BRASS, reseed, rnd, sheet, box, line, fill, both, dot, dots, poly, hatch, at, svg, n } from './panzer-tusche.mjs'
import { BUILDINGS } from '../../modules/ch.paperhub.panzerschlacht/rules/campaign/buildings.mjs'

export const FRAME = { side: 40, above: 100, below: 28, unit: 4 }

const CONCRETE = { light: '#EDE8DA', base: '#C9C4B4', dark: '#8F8D84' }
const OLIVE = { light: '#AEBB68', base: '#7D8E42', dark: '#4B5A28' }
const SAND = { light: '#FBEFC9', base: '#E4CB90', dark: '#B08E52' }
const RUST = { light: '#EE9A66', base: '#C5592D', dark: '#7F3214' }
const NIGHT = { light: '#6C8796', base: '#3A5564', dark: '#1D3644' }
const WOOD = { light: '#E8BE7E', base: '#C28C4A', dark: '#85582A' }
const GLASS = '#FFE9A6', HOLE = '#27333C', SOOT = '#4A4E52'
const THIN = 4.5

// Cover plate in the ground so that no gap appears on a slope
const footing = (s, half) => s.plate([[-half, -8], [half, -8], [half - 8, 20], [8 - half, 20]], CONCRETE.dark, { r: 3, amp: .4, w: 7, facets: [[CONCRETE.base, box(-half, -9, half, 1)]] })

function sandbags(s, x0, x1, y, rows) {
    for (let r = 0; r < rows; ++r) for (let x = x0 + r * 15; x < x1 - 14 - r * 15; x += 32) {
        s.plate([[x, y - r * 19], [x, y - 20 - r * 19], [x + 32, y - 20 - r * 19], [x + 32, y - r * 19]], SAND.base, { r: 9, amp: .3, w: 5, facets: [[SAND.light, box(x, y - 21 - r * 19, x + 32, y - 13 - r * 19)]] })
    }
}
function barrel(s, x, y, tone) {
    s.plate([[x - 17, y], [x - 17, y - 48], [x + 17, y - 48], [x + 17, y]], tone.base, { r: 4, amp: .2, w: 5.5, facets: [[tone.light, box(x - 18, y - 50, x - 7, y + 2)], [tone.dark, box(x + 9, y - 50, x + 18, y + 2)]] })
    s.add(line(`M${at(x - 16, y - 33)}H${n(x + 16)}M${at(x - 16, y - 16)}H${n(x + 16)}`, 4))
}
function crate(s, x, y, w, h, tone = WOOD) {
    s.plate(box(x, y - h, x + w, y), tone.base, { r: 2, amp: .3, w: 5.5, facets: [[tone.light, box(x, y - h, x + w, y - h + 9)]] })
    s.add(line(`M${at(x + 5, y - h + 12)}L${at(x + w - 5, y - 5)}M${at(x + 2, y - h + 12)}H${n(x + w - 2)}`, 4))
}
// Warning stripes in a rectangle
function stripes(s, x0, y0, x1, y1) {
    s.plate(box(x0, y0, x1, y1), BRASS.base, { r: 1, amp: .1, w: 5, inner: true, facets: Array.from({ length: Math.ceil((x1 - x0) / 26) }, (_, i) => [INK, [[x0 + 26 * i + 8, y0], [x0 + 26 * i + 20, y0], [x0 + 26 * i + 8, y1], [x0 + 26 * i - 4, y1]]]) })
}
const window_ = (s, x, y, w, h) => s.add(both(poly(box(x, y, x + w, y + h)), GLASS, 5), line(`M${at(x + w / 2, y)}V${n(y + h)}`, 4))
const rivets = (s, x0, x1, y, step = 24) => { const l = []; for (let x = x0; x <= x1; x += step) l.push([x, y]); s.add(fill(dots(l, 3.2), INK)) }

// Lattice legs between two heights, half width a at the bottom and b at the top
function lattice(s, a, b, y0, y1, steps, tone) {
    let d = `M${at(-a, y0)}L${at(-b, y1)}M${at(a, y0)}L${at(b, y1)}`, x = ''
    for (let k = 0; k < steps; ++k) {
        const t = k / steps, u = (k + 1) / steps, p = a + (b - a) * t, q = a + (b - a) * u, ya = y0 + (y1 - y0) * t, yb = y0 + (y1 - y0) * u
        x += `M${at(-p, ya)}L${at(q, yb)}M${at(p, ya)}L${at(-q, yb)}M${at(-q, yb)}H${n(q)}`
    }
    s.add(line(x, 9), line(x, 3.6, tone.light), line(d, 14), line(d, 7, tone.base))
}
function dish(s, x, y, r, side) {
    s.plate([[x, y - r], [x + side * r * .55, y - r * .5], [x + side * r * .68, y], [x + side * r * .55, y + r * .5], [x, y + r]], STEEL.base, { r: 6, amp: .1, w: 5.5 })
    s.add(both(`M${at(x, y - r)}Q${at(x + side * r * .3, y)} ${at(x, y + r)}Q${at(x - side * r * .3, y)} ${at(x, y - r)}Z`, STEEL.light, 5), line(`M${at(x + side * 4, y)}L${at(x - side * r * .75, y)}`, 5), fill(dot(x - side * r * .75, y, 5.5), INK))
}

const WHOLE = {
    basis(s) {
        footing(s, 192)
        // Superstructure with window band, behind it a radar dish on the roof
        s.add(line('M126 -108L126 -146', 14), line('M126 -108L126 -146', 6, STEEL.base))
        s.plate([[84, -196, 6], [104, -168, 12], [134, -148, 12], [172, -142, 6]], STEEL.light, { amp: .2, w: 7, facets: [[STEEL.base, [[90, -170], [180, -170], [180, -130], [110, -130]]]] })
        s.add(line('M128 -169L150 -196', 6), fill(dot(151, -197, 7), RUST.base), line(dot(151, -197, 7), 4))
        s.plate([[-148, -100], [-140, -168, 5], [52, -168, 5], [60, -100]], OLIVE.base, { r: 2, w: 7, facets: [[OLIVE.light, box(-160, -170, 70, -156)], [OLIVE.dark, box(38, -170, 70, -90)]] })
        for (let x = -126; x < 20; x += 38) window_(s, x, -146, 28, 24)
        rivets(s, -134, 30, -110, 27)
        // Observation dome
        s.plate([[-108, -168], [-100, -206, 10], [-32, -206, 10], [-24, -168]], STEEL.base, { r: 2, w: 7, facets: [[STEEL.light, box(-120, -210, -10, -196)], [STEEL.dark, box(-44, -210, -10, -160)]] })
        s.add(both(poly(box(-92, -192, -40, -180)), GLASS, 5), line('M-74 -192V-180M-57 -192V-180', 4))
        // Concrete base with armoured gate
        s.plate([[-188, 0], [-178, -104, 4], [178, -104, 4], [188, 0]], CONCRETE.base, { w: 8, facets: [[CONCRETE.light, box(-200, -106, 200, -90)], [CONCRETE.dark, [[150, -110], [200, -110], [200, 4], [160, 4]]]] })
        s.add(line('M-181 -66H-72M72 -66H181M-150 -66V-36M112 -66V-36', 3.6))
        s.plate([[-58, 0], [-58, -76, 6], [58, -76, 6], [58, 0]], NIGHT.base, { w: 7, inner: true, facets: [[NIGHT.light, box(-60, -80, -44, 4)], [NIGHT.dark, box(36, -80, 60, 4)]] })
        s.add(line('M0 -74V-2M-56 -26H56M-56 -50H56', 5)); rivets(s, -46, 46, -64, 23)
        stripes(s, -66, -92, 66, -77)
        for (const x of [-164, -114, 88]) s.add(both(poly(box(x, -56, x + 34, -44)), HOLE, 5))
        sandbags(s, -190, -92, 2, 2); sandbags(s, 96, 194, 2, 2)
    },
    bunker(s) {
        footing(s, 160)
        s.plate([[-158, 0], [-150, -48, 8], [-104, -98, 18], [-52, -119, 16], [52, -119, 16], [104, -98, 18], [150, -48, 8], [158, 0]], CONCRETE.base, { w: 8,
            facets: [[CONCRETE.light, [[-170, -130], [170, -130], [120, -92], [-120, -92], [-160, -40]]], [CONCRETE.dark, [[170, -120], [170, 6], [120, 6], [96, -60], [90, -100]]]], hatch: [[[[96, -96], [160, -96], [160, 4], [120, 4]], 62, 11]], hw: 3 })
        // Embrasure, stepped inwards
        s.plate([[-104, -78, 3], [96, -78, 3], [84, -46, 3], [-92, -46, 3]], CONCRETE.dark, { w: 6, inner: true, amp: .2 })
        s.plate([[-88, -71], [80, -71], [74, -55], [-82, -55]], HOLE, { w: 5, inner: true, amp: .1 })
        s.add(line('M-20 -63H46', 9), line('M-20 -63H44', 4, STEEL.base))
        s.add(line('M-140 -30H-70M-60 -20H-20M96 -26H140M-128 -14H-96M30 -24H80', 3.6))
        // Camouflage net and grass on the mound
        s.plate([[-98, -101], [-84, -116, 6], [-50, -124, 8], [10, -123, 8], [46, -121, 6], [58, -104], [44, -96], [30, -106], [10, -94], [-12, -106], [-36, -94], [-58, -104], [-78, -92]], OLIVE.base, { r: 3, w: 5.5, amp: .4, facets: [[OLIVE.light, box(-110, -130, 70, -113)]] })
        s.add(line('M-76 -108l12 8M-44 -116l14 10M-10 -116l12 10M22 -114l12 8', 3.4))
        sandbags(s, -164, -64, 4, 2); sandbags(s, 84, 162, 4, 1)
    },
    depot(s) {
        footing(s, 176)
        // Hall with arched gate and corrugated iron roof
        s.plate([[-172, 0], [-172, -102], [72, -102], [72, 0]], SAND.base, { w: 7.5, facets: [[SAND.light, box(-174, -104, -156, 4)], [SAND.dark, box(50, -104, 76, 4)]] })
        s.plate([[-184, -98, 3], [-158, -134, 5], [-50, -158, 6], [58, -134, 5], [84, -98, 3]], RUST.base, { w: 7.5, facets: [[RUST.light, [[-190, -96], [-160, -140], [-50, -164], [-50, -146], [-150, -122], [-172, -96]]], [RUST.dark, [[20, -150], [90, -150], [90, -94], [44, -94]]]] })
        s.add(line('M-146 -132L-158 -102M-114 -139L-122 -102M-82 -147L-86 -102M-50 -152V-102M-18 -147L-14 -102M14 -139L22 -102M46 -132L58 -102', 4))
        s.plate([[-118, 0], [-118, -76, 4], [18, -76, 4], [18, 0]], NIGHT.base, { w: 6.5, inner: true, facets: [[NIGHT.light, box(-120, -78, -50, 4)]] })
        s.add(line('M-50 -76V0M-84 -74V-2M-16 -74V-2', 5), line('M-61 -34v12M-39 -34v12', 5.5))
        stripes(s, -124, -90, 24, -77)
        window_(s, 34, -72, 24, 22); s.add(line('M-160 -60h22M-164 -28h20M34 -24h24', 3.6))
        // Barrels and crates
        crate(s, 82, 2, 50, 44); crate(s, 86, -42, 40, 34, OLIVE)
        barrel(s, 150, 4, RUST); barrel(s, 154, -44, BRASS); barrel(s, 116, 10, BRASS)
        crate(s, -176, 8, 40, 32)
    },
    funkmast(s) {
        footing(s, 58)
        lattice(s, 42, 13, -50, -300, 6, RUST)
        s.add(line('M0 -300V-404', 10), line('M0 -300V-402', 4, STEEL.light), line('M-22 -338H22M-16 -358H16M-11 -376H11', 5.5))
        // Platforms, dishes, warning lamp
        s.plate(box(-32, -196, 32, -184), STEEL.base, { r: 2, amp: .1, w: 6 }); s.plate(box(-27, -308, 27, -296), STEEL.base, { r: 2, amp: .1, w: 6 })
        dish(s, -24, -228, 29, -1); dish(s, 22, -262, 25, 1); dish(s, 20, -150, 21, 1)
        s.disc(0, -326, 11, '#E8371F', 6); s.add(fill(dot(-3, -329, 3.4), CREAM))
        // Equipment shed
        s.plate([[-54, 0], [-54, -60, 3], [54, -60, 3], [54, 0]], CONCRETE.base, { w: 7, facets: [[CONCRETE.light, box(-56, -62, -40, 4)], [CONCRETE.dark, box(34, -62, 56, 4)]] })
        s.plate([[-60, -58], [-52, -74, 3], [52, -74, 3], [60, -58]], OLIVE.base, { w: 6, facets: [[OLIVE.light, box(-62, -76, 62, -67)]] })
        s.plate(box(-38, -44, -10, 0), NIGHT.base, { r: 2, w: 5.5, inner: true }); window_(s, 6, -44, 28, 20)
        s.add(fill(dot(-17, -20, 3.4), CREAM), line('M8 -14h24M8 -7h24', 3.6))
    },
    generator(s) {
        footing(s, 124)
        const tower = (x, w, h) => {
            s.plate([[x - w, -20], [x - w * .74, -h * .55, 24], [x - w * .8, -h, 2], [x + w * .8, -h, 2], [x + w * .74, -h * .55, 24], [x + w, -20]], CONCRETE.light, { w: 7.5, amp: .2, facets: [[CONCRETE.base, box(x + w * .1, -h - 4, x + w + 4, 0)], [CONCRETE.dark, box(x + w * .5, -h - 4, x + w + 4, 0)]] })
            s.add(`<ellipse cx="${n(x)}" cy="${n(-h)}" rx="${n(w * .8)}" ry="9" fill="${HOLE}" stroke="${INK}" stroke-width="6"/>`)
            s.add(line(`M${at(x - w * .77, -h + 24)}Q${at(x, -h + 36)} ${at(x + w * .77, -h + 24)}`, 9), line(`M${at(x - w * .77, -h + 24)}Q${at(x, -h + 36)} ${at(x + w * .77, -h + 24)}`, 4, RUST.base))
        }
        tower(-70, 48, 158); tower(34, 44, 140)
        // Machine house with fans, transformer and insulators
        s.plate([[-120, 0], [-120, -56, 4], [58, -56, 4], [58, 0]], OLIVE.base, { w: 7.5, facets: [[OLIVE.light, box(-122, -58, 60, -46)], [OLIVE.dark, box(38, -60, 60, 4)]] })
        for (const x of [-94, -50]) { s.disc(x, -23, 17, HOLE, 6, true); s.add(line(`M${at(x - 11, -34)}L${at(x + 11, -12)}M${at(x + 11, -34)}L${at(x - 11, -12)}`, 5, STEEL.base), fill(dot(x, -23, 5), INK)) }
        s.plate([[-18, -4], [6, -44], [30, -4]], BRASS.base, { r: 4, w: 5.5, inner: true, amp: .1 })
        s.add(fill('M9 -34L-1 -19H6L2 -8L15 -23H8L12 -34Z', INK))
        s.plate(box(66, -70, 118, 2), STEEL.base, { r: 4, w: 7, facets: [[STEEL.light, box(64, -72, 80, 4)], [STEEL.dark, box(104, -72, 120, 4)]] })
        s.add(line('M78 -58V-10M92 -58V-10M106 -58V-10', 4.5))
        for (const x of [78, 106]) s.add(line(`M${x} -70V-104`, 13), line(`M${x} -72V-102`, 6, BRASS.light), line(`M${x - 8} -80h16M${x - 8} -92h16`, 4.5), fill(dot(x, -106, 6.5), INK))
        s.add(line('M78 -106Q70 -92 58 -80M106 -106Q92 -86 78 -106', 4.5))
    },
    geschuetzturm(s) {
        footing(s, 96)
        // Rotating dome, its centre is the pivot of the barrel
        s.plate([[-54, -128], [-58, -172, 14], [-40, -212, 20], [-14, -222, 10], [14, -222, 10], [40, -212, 20], [58, -172, 14], [54, -128]], STEEL.base, { w: 7.5, amp: .2, facets: [[STEEL.light, [[-70, -230], [70, -230], [40, -198], [-30, -198], [-44, -120], [-70, -120]]], [STEEL.dark, [[32, -200], [70, -230], [70, -110], [36, -110]]]] })
        s.disc(0, -176, 25, NIGHT.base, 7, true); s.disc(0, -176, 11, STEEL.light, 5, true)
        s.add(fill(dots([[-38, -146], [38, -146], [-42, -184], [42, -184], [0, -209]], 3.6), INK))
        s.plate(box(-66, -134, 66, -114), NIGHT.base, { r: 4, w: 6.5, facets: [[NIGHT.light, box(-68, -136, 68, -127)]] })
        // Concrete base
        s.plate([[-92, 0], [-66, -116, 4], [66, -116, 4], [92, 0]], CONCRETE.base, { w: 8, facets: [[CONCRETE.light, [[-100, 4], [-76, -120], [-50, -120], [-66, 4]]], [CONCRETE.dark, [[40, -120], [80, -120], [100, 4], [56, 4]]]] })
        s.plate([[-24, 0], [-24, -58, 8], [24, -58, 8], [24, 0]], NIGHT.base, { w: 6, inner: true, facets: [[NIGHT.light, box(-26, -60, -12, 4)]] })
        s.add(fill(dot(12, -28, 4), CREAM)); stripes(s, -58, -104, 58, -88)
        s.add(line('M-76 -36H-40M-66 -74H-36M40 -70H68M46 -30H78', 3.6))
        sandbags(s, -98, -30, 4, 1); sandbags(s, 34, 100, 4, 1)
    }
}

// Rubble: irregular chunks along a heap line
function heap(s, half, top, tones) {
    const coarse = half > 165 ? 1.32 : 1, count = Math.round(half / 19 / coarse)   // wide heap of larger chunks
    for (let row = 0; row < 2; ++row) for (let k = 0; k < count - row * 2; ++k) {
        const t = (k + .5) / (count - row * 2) * 2 - 1, x = t * half * (1 - row * .28), y = 12 - row * top * .5 * (1 - t * t) - rnd() * 5, r = (17 + 11 * rnd()) * coarse, tone = tones[Math.floor(rnd() * tones.length)]
        s.plate([[x - r, y], [x - r * .9, y - r * (.6 + .5 * rnd())], [x - r * .1, y - r * (1.1 + .5 * rnd())], [x + r * .8, y - r * (.7 + .4 * rnd())], [x + r * 1.05, y]], tone.base, { r: 2, amp: .3, w: 5.5, facets: [[tone.light, [[x - 30, y - 50], [x + 30, y - 50], [x + r * .2, y - r * .8], [x - 30, y - r * .3]]]] })
    }
}
const rods = (s, list) => { const d = list.map(q => `M${at(q[0], q[1])}Q${at(q[2], q[3])} ${at(q[4], q[5])}`).join(''); s.add(line(d, 9), line(d, 3.6, RUST.base)) }
function smoke(s, x, y, k) {
    for (const [dx, dy, r] of [[14, -74, 25], [-6, -50, 21], [8, -27, 16], [0, -8, 11]]) s.plate(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.283, q = r * k * (.9 + .25 * rnd()); return [x + dx * k + q * Math.cos(a), y + dy * k + q * .85 * Math.sin(a)] }), '#8D949A', { r: 14 * k, amp: 0, w: 5.5, facets: [['#B9BFC3', box(x - 90, y - 160, x + dx * k, y + (dy - r * .1) * k)]] })
}
function flame(s, x, y, k) {
    const f = (a, w, color) => both(`M${at(x - 13 * a * k, y)}C${at(x - 24 * a * k, y - 20 * a * k)} ${at(x - 5 * a * k, y - 27 * a * k)} ${at(x - 6 * a * k, y - 50 * a * k)}C${at(x + 7 * a * k, y - 38 * a * k)} ${at(x + 6 * a * k, y - 28 * a * k)} ${at(x + 11 * a * k, y - 33 * a * k)}C${at(x + 25 * a * k, y - 18 * a * k)} ${at(x + 17 * a * k, y - 4 * a * k)} ${at(x + 12 * a * k, y)}Z`, color, w)
    s.add(f(1, 5.5, '#F4732A'), f(.52, 0, '#FFE169'))
}

const RUIN = {
    basis(s) {
        footing(s, 192)
        smoke(s, 62, -96, 1)
        s.plate([[-188, 0], [-180, -92], [-150, -104], [-136, -78], [-112, -88], [-96, -52], [-70, -58], [-52, -26], [60, -20], [84, -56], [104, -48], [124, -84], [146, -72], [178, -62], [188, 0]], CONCRETE.base, { r: 2, w: 8, facets: [[CONCRETE.light, [[-200, -110], [-130, -110], [-150, -40], [-200, -20]]], [CONCRETE.dark, [[120, -100], [200, -100], [200, 4], [100, 4]]], [SOOT, [[-96, -60], [90, -60], [70, 4], [-80, 4]]]] })
        s.add(both(poly(box(-164, -56, -130, -44)), HOLE, 5), line('M-156 -88l10 20 -8 14M140 -64l-8 20 12 16', 4))
        // Dome lies tilted in the rubble, superstructure sunk in
        s.plate([[-62, -14], [-84, -70, 4], [22, -100, 4], [52, -40]], OLIVE.base, { r: 2, w: 7, facets: [[OLIVE.light, [[-90, -72], [30, -106], [34, -88], [-80, -58]]], [SOOT, [[0, -60], [70, -70], [60, 0], [-10, 0]]]] })
        s.add(both('M-56 -58L-32 -65L-25 -43L-49 -36Z', HOLE, 5), both('M-18 -69L6 -76L13 -54L-11 -47Z', HOLE, 5))
        s.plate([[88, -10], [78, -44, 8], [130, -66, 10], [150, -24]], STEEL.base, { r: 3, w: 7, facets: [[STEEL.light, [[70, -46], [134, -72], [138, -58], [80, -34]]]] })
        rods(s, [[-120, -84, -118, -112, -98, -122], [-104, -70, -92, -96, -96, -112], [110, -80, 124, -104, 116, -120]])
        heap(s, 186, 26, [CONCRETE, OLIVE, CONCRETE, STEEL])
    },
    bunker(s) {
        footing(s, 160)
        smoke(s, 8, -58, .9)
        s.plate([[-158, 0], [-150, -48, 6], [-112, -90, 8], [-84, -98], [-66, -72], [-40, -66], [-26, -36], [22, -32], [34, -58], [58, -54], [70, -84], [104, -82], [138, -46, 6], [158, 0]], CONCRETE.base, { r: 2, w: 8, facets: [[CONCRETE.light, [[-170, -20], [-110, -104], [-70, -104], [-100, -60], [-150, -10]]], [CONCRETE.dark, [[90, -90], [170, -90], [170, 6], [110, 6]]], [SOOT, [[-58, -76], [62, -76], [50, 6], [-46, 6]]]] })
        s.plate([[-124, -64], [-82, -64], [-64, -44], [-112, -44]], HOLE, { r: 2, w: 5, inner: true })
        s.add(line('M-134 -28l22 8 -4 14M116 -60l-12 22 14 18', 4))
        // Blown-off ceiling slab
        s.plate([[-20, -6], [44, -58, 4], [66, -42, 4], [8, 6]], CONCRETE.light, { r: 2, w: 7, facets: [[CONCRETE.base, [[20, -20], [66, -50], [70, -34], [10, 10]]]] })
        rods(s, [[-70, -78, -56, -104, -36, -104], [-52, -68, -38, -88, -44, -106], [66, -74, 48, -92, 46, -108]])
        heap(s, 152, 18, [CONCRETE, CONCRETE, OLIVE])
    },
    depot(s) {
        footing(s, 176)
        smoke(s, -30, -84, 1.05)
        s.plate([[-172, 0], [-172, -100], [-150, -102], [-140, -66], [-118, -72], [-106, -30], [28, -24], [44, -62], [56, -54], [72, -84], [72, 0]], SAND.base, { r: 1, w: 7.5, facets: [[SAND.light, box(-174, -106, -154, 4)], [SAND.dark, box(50, -104, 76, 4)], [SOOT, box(-124, -80, 40, 4)]] })
        // Roof trusses and buckled sheet metal
        s.plate([[-146, -20], [-110, -94, 3], [-60, -74, 3], [-24, -8]], RUST.base, { r: 2, w: 7, facets: [[RUST.light, [[-150, -30], [-112, -100], [-60, -80], [-64, -66], [-108, -80], [-136, -10]]]] })
        s.add(line('M-128 -30L-100 -86M-102 -22L-80 -78M-74 -14L-62 -66', 4))
        s.plate([[-20, -6], [8, -66, 3], [48, -44, 3], [62, -4]], RUST.dark, { r: 2, w: 7 }); s.add(line('M2 -14L20 -54M26 -10L38 -46', 4))
        rods(s, [[-160, -98, -156, -126, -136, -132], [64, -78, 60, -102, 44, -110]])
        // Barrels toppled, crates burst
        s.plate([[92, -2], [86, -34, 5], [134, -44, 5], [140, -12]], RUST.base, { r: 3, w: 6, facets: [[RUST.light, [[80, -36], [134, -48], [136, -36], [84, -26]]]] }); s.add(line('M103 -36L108 -6M120 -40L125 -10', 4))
        s.plate([[140, 4], [140, -36], [150, -44], [156, -34], [174, -40], [174, 4]], BRASS.dark, { r: 2, w: 6 })
        flame(s, 112, -40, .9); flame(s, -46, -66, 1.1)
        heap(s, 172, 20, [SAND, RUST, WOOD, CONCRETE])
    },
    funkmast(s) {
        footing(s, 58)
        // Stump, the upper part hangs down bent
        const stump = 'M-42 -46L-30 -136M42 -46L28 -150', x = 'M-42 -50L36 -92M42 -50L-37 -92M-37 -92H36M-37 -92L28 -146M36 -92L-31 -134'
        s.add(line(x, 9), line(x, 3.6, RUST.light), line(stump, 14), line(stump, 7, RUST.base))
        const top = 'M28 -150L58 -118L60 -26M4 -140L38 -98L40 -22', y = 'M28 -150L4 -140M58 -118L38 -98M38 -98L60 -74M59 -96L39 -66M39 -66L60 -42M60 -66L40 -36'
        s.add(line(y, 9), line(y, 3.6, RUST.light), line(top, 13), line(top, 6, RUST.base))
        s.add(line('M-30 -136L-38 -158L-26 -172', 9), line('M-30 -136L-38 -158L-26 -172', 3.6, RUST.base))
        dish(s, -40, -20, 25, -1)
        s.plate([[-54, 0], [-54, -58], [-34, -62], [-24, -38], [2, -44], [12, -22], [32, -30], [54, -22], [54, 0]], CONCRETE.base, { r: 1, w: 7, facets: [[CONCRETE.light, box(-56, -64, -40, 4)], [SOOT, box(-20, -60, 40, 4)]] })
        s.disc(20, 2, 11, '#A31A10', 5.5)
        heap(s, 56, 16, [CONCRETE, RUST, CONCRETE])
    },
    generator(s) {
        footing(s, 124)
        smoke(s, 36, -72, .95)
        s.plate([[-118, -10], [-106, -72], [-110, -112], [-96, -104], [-84, -122], [-72, -92], [-58, -98], [-48, -62], [-34, -58], [-22, -10]], CONCRETE.light, { r: 2, w: 7.5, facets: [[CONCRETE.base, box(-70, -130, -10, 4)], [CONCRETE.dark, box(-48, -130, -10, 4)]] })
        s.plate([[-8, -8], [2, -50], [14, -44], [22, -66], [38, -46], [54, -52], [74, -8]], CONCRETE.base, { r: 2, w: 7.5, facets: [[SOOT, box(20, -90, 80, 4)]] })
        s.add(line('M-92 -96l6 24 -10 18 8 20M-62 -88l-6 22', 4))
        s.plate([[-120, 0], [-120, -48, 3], [-92, -54], [-78, -30], [-40, -36], [-26, -18], [18, -26], [40, -8], [58, 0]], OLIVE.base, { r: 2, w: 7.5, facets: [[OLIVE.light, box(-122, -60, -60, -44)], [SOOT, box(-46, -60, 60, 4)]] })
        s.disc(-98, -20, 15, HOLE, 6, true)
        s.plate([[70, 2], [62, -52, 4], [108, -62, 4], [120, -4]], STEEL.base, { r: 3, w: 7, facets: [[STEEL.light, [[56, -56], [110, -68], [112, -54], [62, -42]]], [SOOT, [[90, -40], [126, -50], [126, 6], [92, 6]]]] })
        s.add(line('M78 -44L84 -6M94 -48L100 -8', 4.5)); rods(s, [[104, -60, 116, -86, 100, -94], [-26, -50, -14, -76, -26, -90]])
        flame(s, 88, -54, 1); s.add(both('M52 -96L38 -74H50L42 -52L66 -80H54L64 -96Z', '#FFE169', 5))
        heap(s, 120, 18, [CONCRETE, OLIVE, CONCRETE])
    },
    geschuetzturm(s) {
        footing(s, 96)
        smoke(s, -8, -96, .95)
        s.plate([[-92, 0], [-72, -92], [-54, -106], [-42, -76], [-18, -84], [-4, -52], [22, -58], [38, -92], [58, -84], [70, -96], [92, 0]], CONCRETE.base, { r: 2, w: 8, facets: [[CONCRETE.light, [[-100, 4], [-76, -112], [-52, -112], [-68, 4]]], [CONCRETE.dark, [[44, -110], [90, -110], [100, 4], [58, 4]]], [SOOT, [[-34, -90], [36, -90], [28, 4], [-26, 4]]]] })
        s.add(line('M-68 -70l16 14 -8 22M66 -72l-14 20 12 20', 4))
        // Dome together with barrel fallen off
        s.add(line('M30 -34L98 4', 22), line('M32 -33L96 3', 11, STEEL.base))
        s.plate([[-34, -2], [-46, -40, 14], [-18, -72, 16], [24, -72, 16], [48, -38, 12], [40, -2]], STEEL.base, { r: 3, w: 7.5, amp: .2, facets: [[STEEL.light, [[-60, -80], [40, -80], [20, -56], [-24, -52], [-36, -10], [-60, -10]]], [SOOT, [[14, -60], [60, -60], [60, 4], [6, 4]]]] })
        s.disc(2, -38, 15, HOLE, 6, true); rods(s, [[-58, -100, -62, -122, -48, -134], [54, -84, 70, -104, 62, -120]])
        heap(s, 92, 16, [CONCRETE, CONCRETE, STEEL])
    }
}

// Damage per level in addition to the previous one: [cracks, holes, fire]
//   crack [x, y, length, slope]   hole [x, y, r]   fire [x, y, k]
const HURT = {
    basis: [[[[-150, -92, 56, .3], [96, -98, 48, -.3]], [[-8, -140, 17]], []], [[[-60, -160, 40, .2], [30, -100, 40, .3]], [[128, -62, 26], [-128, -74, 20]], []], [[[-100, -100, 60, -.2]], [[14, -132, 32], [-74, -184, 17]], [[20, -118, 1.15], [128, -48, .9]]]],
    bunker: [[[[-124, -80, 44, .3], [104, -86, 40, .2]], [[66, -96, 15]], []], [[[-40, -46, 40, -.3], [30, -46, 34, .3]], [[-104, -42, 22], [120, -40, 18]], []], [[[0, -92, 40, .4]], [[22, -86, 30], [-56, -90, 18]], [[26, -74, 1.05], [-104, -30, .8]]]],
    depot: [[[[-164, -92, 52, .1], [62, -96, 46, -.2]], [[-90, -118, 17]], []], [[[-70, -134, 34, .3], [30, -92, 40, .1]], [[6, -120, 24], [-146, -56, 18]], []], [[[-20, -96, 44, -.2]], [[-60, -52, 32], [44, -54, 17]], [[-58, -34, 1.2], [8, -108, .95]]]],
    funkmast: [[[[-40, -54, 40, .2]], [[34, -28, 11]], []], [[[26, -56, 38, -.2]], [[-24, -36, 15], [0, -190, 9]], []], [[[-6, -56, 40, .2]], [[18, -42, 17]], [[20, -30, .95], [-4, -194, .8]]]],
    generator: [[[[-90, -140, 50, .2], [44, -124, 42, -.2]], [[-34, -40, 13]], []], [[[-54, -120, 44, .3], [90, -64, 36, .2]], [[-86, -104, 21], [94, -36, 15]], []], [[[20, -110, 40, .3]], [[40, -92, 26], [-72, -30, 19]], [[42, -78, 1.1], [-72, -18, .8], [94, -28, .75]]]],
    geschuetzturm: [[[[-66, -100, 52, .1], [62, -106, 44, .2]], [[34, -200, 11]], []], [[[-34, -204, 34, -.3], [30, -84, 40, .2]], [[-50, -52, 19], [48, -40, 15]], []], [[[-10, -114, 50, .3]], [[-34, -152, 17], [18, -76, 24]], [[20, -62, 1.05], [-34, -142, .75]]]]
}
function crack(x, y, length, lean) {
    let d = `M${at(x, y)}`, side = ''
    const steps = Math.max(3, Math.round(length / 13))
    for (let k = 1; k <= steps; ++k) {
        x += lean * length / steps + (k % 2 ? 7 : -7) * (.6 + .6 * rnd()); y += length / steps
        d += `L${at(x, y)}`
        if (k % 2) side += `M${at(x, y)}l${at((lean > 0 ? -1 : 1) * (8 + 6 * rnd()), 5 + 5 * rnd())}`
    }
    return d + side
}
function hurt(s, id, level) {
    for (let k = 0; k < level; ++k) {
        const [cracks, holes] = HURT[id][k]
        s.add(line(cracks.map(c => crack(...c)).join(''), 5))
        for (const [x, y, r] of holes) {
            const edge = (q, wild) => Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 6.283, w = r * q * (1 - wild / 2 + wild * rnd()); return [x + w * Math.cos(a), y + w * .88 * Math.sin(a)] })
            s.add(fill(poly(edge(1.42, .3)), SOOT)); s.plate(edge(1, .4), HOLE, { r: 1, amp: 0, w: 5.5 })
            if (r > 16) rods(s, [[x - r * .8, y - r * .2, x - r * .3, y - r * .1, x - r * .1, y + r * .35], [x + r * .85, y - r * .3, x + r * .4, y - r * .3, x + r * .25, y + r * .1]])
        }
    }
    for (let k = 0; k < level; ++k) for (const f of HURT[id][k][2]) flame(s, ...f)
}
function drawing(b, name, paint, outer) {
    reseed('bau' + name)
    const s = sheet(outer), w = 2 * FRAME.unit * b.half + 2 * FRAME.side, h = FRAME.unit * b.height + FRAME.above + FRAME.below
    paint(s)
    return svg(w, h, `<g transform="translate(${w / 2} ${h - FRAME.below})">${s.done()}</g>`)
}

export function buildings() {
    const out = {}
    for (const b of BUILDINGS) {
        out[`build-${b.id}`] = drawing(b, b.id, WHOLE[b.id], 13)
        out[`build-${b.id}-zerstoert`] = drawing(b, b.id + '0', RUIN[b.id], 13)
        for (let level = 1; level <= 3; ++level) out[`build-${b.id}-schaden${level}`] = drawing(b, b.id + 'x', s => hurt(s, b.id, level), 0)
    }
    // Barrel of the gun turret, 176 × 48, pivot on the left in the middle
    reseed('rohr')
    const gun = BUILDINGS.find(b => b.gun), tip = gun.gun.length * FRAME.unit, s = sheet(12)
    s.plate(box(8, 13, 74, 35), NIGHT.base, { r: 4, amp: .1, w: 6, facets: [[NIGHT.light, box(0, 10, 80, 20)]] })
    s.plate(box(70, 16, tip - 22, 32), STEEL.base, { r: 2, amp: .1, w: 6, facets: [[STEEL.light, box(60, 14, tip, 22)]] })
    s.plate(box(tip - 28, 11, tip, 37), STEEL.dark, { r: 4, amp: .1, w: 6, facets: [[STEEL.base, box(tip - 40, 8, tip + 4, 21)]] })
    s.add(line(`M${tip - 14} 13V35M92 18V30`, 4.5))
    out['build-geschuetzturm-rohr'] = svg(176, 48, s.done())
    return out
}
