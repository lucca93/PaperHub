// Component slots and branches of the skill tree, 96 × 96.
import { both, belt } from './panzer-tusche.mjs'
import { INK, CREAM, STEEL, BRASS, RED, TEAL, FLAME, OLIVE, NIGHT, SKY, SAND, RUST, box, line, fill, dot, dots, at,
    shell, star, turn, slab, mini, gear, bolt } from './kampagne-symbole-teile.mjs'

const wheel = (s, x, y, r, tone = STEEL) => {
    s.disc(x, y, r, NIGHT.dark, 5)
    s.add(`<circle cx="${x}" cy="${y}" r="${r * .68}" fill="${tone.base}"/>`, line(`M${at(x - r * .5, y - r * .08)}A${r * .5} ${r * .5} 0 0 1 ${at(x + r * .06, y - r * .5)}`, r * .18, tone.light), `<circle cx="${x}" cy="${y}" r="${r * .26}" fill="${CREAM}" stroke="${INK}" stroke-width="3.6"/>`)
}

export const SLOTS = {
    kanone(s) {
        const zone = (x0, y0, x1, y1) => turn(box(x0, y0, x1, y1), -40, 34, 62), tube = (x0, x1, h, tone, r = 2) => s.plate(turn([[x0, -h, r], [x1, -h, r], [x1, h, r], [x0, h, r]], -40, 34, 62), tone.base, { r: 1, amp: .2, facets: [[tone.light, zone(x0, -h, x1, -h * .3)], [tone.dark, zone(x0, h * .4, x1, h)]] })
        tube(4, 50, 7, STEEL)
        tube(30, 40, 9.5, STEEL)
        tube(49, 66, 12, STEEL, 3)
        s.add(line('M' + turn([[57, -5], [57, 5]], -40, 34, 62).map(p => at(p[0], p[1])).join('L'), 5))
        s.plate([[8, 88], [10, 62, 12], [28, 44, 16], [48, 52, 10], [54, 70, 8], [54, 88]], OLIVE.base, { r: 3, amp: .3, facets: [[OLIVE.light, [[0, 40], [44, 40], [22, 60], [18, 90], [0, 90]]], [OLIVE.dark, box(0, 80, 60, 96)]] })
        s.disc(32, 66, 9, NIGHT.base, 4.5, true)
        s.add(fill(dot(32, 66, 3), CREAM))
    },
    neben(s) {
        // Twin barrel on a tripod, belt feeds from below
        for (const y of [18, 34]) {
            s.plate([[40, y], [90, y], [90, y + 9], [40, y + 9]], STEEL.base, { r: 2, amp: .1, facets: [[STEEL.light, box(36, y, 96, y + 4)]] })
            s.plate([[77, y - 2], [90, y - 2], [90, y + 11], [77, y + 11]], NIGHT.base, { r: 2, w: 4.5, amp: 0 })
        }
        slab(s, 17, 13, 47, 49, OLIVE, { r: 4, flat: true, k: 8 })
        s.plate([[7, 22], [17, 22], [17, 40], [7, 40]], NIGHT.base, { r: 3, w: 4.5, amp: .1 })
        s.add(line('M25 27L39 27M25 35L39 35', 4.5))
        s.trace('M30 52L14 88M30 52L44 88M21 72L38 72', 6.5)
        for (const [x, y, d] of [[52, 55, 20], [59, 65, 30], [68, 74, 20], [80, 77, 0]]) s.plate(turn([[-5, -11], [5, -11], [5, 5], [0, 12, 1], [-5, 5]], d, x, y), BRASS.base, { r: 1, w: 4, amp: 0, facets: [[BRASS.light, turn(box(-6, -12, -1, 12), d, x, y)]] })
    },
    panzerung(s) {
        const slabs = [[STEEL, 22, 6], [STEEL, 11, 14], [OLIVE, 0, 22]]
        for (const [tone, dx, y] of slabs) s.plate([[10 + dx, y + 8, 2], [18 + dx, y, 3], [56 + dx, y, 3], [64 + dx, y + 8, 2], [64 + dx, y + 58, 3], [56 + dx, y + 66, 3], [18 + dx, y + 66, 3], [10 + dx, y + 58, 3]], tone.base, { amp: .2, facets: [[tone.light, [[0, 0], [96, 0], [96, y + 7], [18 + dx, y + 7], [18 + dx, 96], [0, 96]]], [tone.dark, box(57 + dx, y + 8, 80 + dx, 96)]] })
        s.add(fill(dots([[21, 34], [53, 34], [21, 76], [53, 76]], 3.6), INK), line('M28 48L46 48M28 56L46 56M28 64L40 64', 4.5))
    },
    motor(s) {
        // Two rows of cylinders, fan wheel, exhaust
        for (const [x, d] of [[26, -16], [48, 0], [70, 16]]) {
            const P = p => turn(p, d, x, 40)
            s.plate(P([[-10, -28], [10, -28], [10, 8], [-10, 8]]), STEEL.base, { r: 2, amp: .2, facets: [[STEEL.light, P(box(-10, -28, -4, 8))], [STEEL.dark, P(box(5, -28, 10, 8))]] })
            s.add(line([-19, -11, -3].map(y => 'M' + P([[-9, y], [9, y]]).map(p => at(p[0], p[1])).join('L')).join(''), 4))
        }
        s.plate([[12, 48, 3], [84, 48, 3], [84, 82, 4], [76, 88, 3], [20, 88, 3], [12, 82, 4]], OLIVE.base, { amp: .3, facets: [[OLIVE.light, box(0, 40, 96, 55)], [OLIVE.dark, box(0, 80, 96, 96)]] })
        s.disc(38, 68, 13, CREAM, 5, true)
        s.add(line([0, 60, 120, 180, 240, 300].map(a => 'M38 68L' + at(38 + 9 * Math.cos(a * Math.PI / 180), 68 + 9 * Math.sin(a * Math.PI / 180))).join(''), 4.5, RUST.base), fill(dot(38, 68, 4), INK), line('M60 62L76 62M60 70L76 70M60 78L70 78', 5))
    },
    fahrwerk(s) {
        // Road wheel on a swing arm with coil spring
        slab(s, 8, 8, 88, 22, OLIVE, { flat: true, k: 4 })
        s.cord('M24 22L64 62', 8, STEEL.base)
        s.plate([[56, 22], [72, 22], [72, 30], [56, 30]], NIGHT.base, { r: 1, w: 4.5, amp: 0 })
        s.cord('M58 34L72 38L56 44L72 49L58 54', 4.5, FLAME.base)
        wheel(s, 60, 68, 21)
        s.disc(24, 24, 7, STEEL.light, 4.5)
        s.trace('M10 90L30 90M88 90L90 90', 5)
    },
    ketten(s) {
        const list = [[24, 43, 9], [38, 60, 11], [60, 60, 11], [73, 43, 8]], b = belt(list, 9, 11)
        s.under(b.outer).add(both(b.outer, '#8D9CA6', 5), line(b.ticks, 4.2), both(b.inner, '#173242', 4))
        for (const [x, y, r] of list) s.add(`<circle cx="${x}" cy="${y}" r="${r - 1}" fill="${OLIVE.base}" stroke="${INK}" stroke-width="4"/>`, line(`M${at(x - r * .5, y - 1)}A${r * .5} ${r * .5} 0 0 1 ${at(x, y - r * .5)}`, 3, OLIVE.light), fill(dot(x, y, 3), CREAM))
        // Ground profile
        s.trace('M8 90L20 90M30 90L42 90M52 90L64 90M74 90L88 90', 5.5)
    },
    ziel(s) {
        // Telescopic sight, the view through the lens in front
        s.plate([[52, 24, 3], [84, 18, 3], [90, 24, 3], [90, 58, 3], [84, 64, 3], [52, 58, 3]], NIGHT.base, { amp: .2, facets: [[NIGHT.light, [[40, 0], [96, 0], [96, 28], [40, 34]]], [NIGHT.dark, [[40, 54], [96, 54], [96, 80], [40, 80]]]] })
        s.plate([[58, 60], [72, 60], [76, 84], [54, 84]], STEEL.base, { r: 2, amp: .2, facets: [[STEEL.light, box(50, 58, 61, 90)]] })
        s.plate([[46, 82], [84, 82], [84, 90], [46, 90]], OLIVE.base, { r: 2, w: 4.5, amp: .2 })
        s.disc(38, 41, 29, STEEL.base, 5.5)
        s.add(`<circle cx="38" cy="41" r="21" fill="${SKY.light}" stroke="${INK}" stroke-width="4.5"/>`, fill('M38 20A21 21 0 0 1 38 62A30 30 0 0 0 38 20Z', SKY.base))
        s.add(line('M38 22L38 34M38 48L38 60M19 41L31 41M45 41L57 41', 4), fill(dot(38, 41, 3.4), RED.base), `<circle cx="38" cy="41" r="21" fill="none" stroke="${INK}" stroke-width="4.5"/>`)
    },
    lager(s) {
        for (const [x, tip] of [[25, STEEL], [48, RED], [71, STEEL]]) shell(s, x, 32, 52, 19, -90, tip)
        s.plate([[8, 46], [88, 46], [88, 88], [8, 88]], OLIVE.base, { r: 3, amp: .3, facets: [[OLIVE.light, box(0, 40, 96, 53)], [OLIVE.dark, box(0, 80, 96, 96)]] })
        s.add(line('M10 60L86 60M10 74L86 74', 4), both('M34 56L62 56L62 70L34 70Z', CREAM, 4), line('M41 63L55 63', 4.5), fill(dots([[17, 53], [79, 53], [17, 81], [79, 81]], 3), INK))
    },
    tank(s) {
        // Upright barrel with drop
        s.plate([[20, 14, 5], [76, 14, 5], [76, 88, 5], [20, 88, 5]], RUST.base, { amp: .3, facets: [[RUST.light, box(16, 0, 32, 96)], [RUST.dark, box(66, 0, 84, 96)]] })
        s.plate([[15, 32], [81, 32], [81, 40], [15, 40]], STEEL.base, { r: 2, w: 4.5, amp: 0, facets: [[STEEL.light, box(10, 30, 36, 44)]] })
        s.plate([[15, 64], [81, 64], [81, 72], [15, 72]], STEEL.base, { r: 2, w: 4.5, amp: 0, facets: [[STEEL.light, box(10, 60, 36, 74)]] })
        s.plate([[54, 7], [68, 7], [68, 14], [54, 14]], NIGHT.base, { r: 1, w: 4.5, amp: 0 })
        s.add(`<circle cx="48" cy="52" r="17" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>`, both('M48 39Q57 50 57 55A9 9 0 0 1 39 55Q39 50 48 39Z', FLAME.base, 4), line('M44 56Q45 59 48 60', 3, CREAM))
    },
    schutz(s) {
        // Defence segments arch over the tank
        const p = (r, v) => [48 + r * Math.cos(v * Math.PI / 180), 72 + r * Math.sin(v * Math.PI / 180)]
        const seg = (a, b) => { const m = (a + b) / 2
            s.plate([p(45, a), [...p(47, m), 10], p(45, b), p(60, b), [...p(63, m), 12], p(60, a)].map(q => [48 + (q[0] - 48) * .68, 12 + (q[1] - 9) * .82].concat(q.slice(2))), TEAL.base, { r: 2, amp: 0 }) }
        seg(184, 220); seg(226, 262); seg(278, 314); seg(320, 356)
        mini(s, 46, 88, 56, OLIVE, { up: 24 })
        s.plate(star(48, 18, 14, 6.5, 7, -90), FLAME.light, { amp: 0, w: 4.5 })
    },
    modul(s) {
        // Plug-in module with contacts
        for (const v of [28, 48, 68]) {
            for (const [x0, y0, x1, y1] of [[v - 4, 8, v + 4, 24], [v - 4, 72, v + 4, 88], [8, v - 4, 24, v + 4], [72, v - 4, 88, v + 4]]) s.plate(box(x0, y0, x1, y1), BRASS.base, { r: 1, w: 4, amp: 0 })
        }
        slab(s, 18, 18, 78, 78, OLIVE, { r: 6, k: 7 })
        s.plate([[31, 31], [65, 31], [65, 65], [31, 65]], NIGHT.base, { r: 3, w: 4.5, amp: 0, inner: true, facets: [[NIGHT.light, [[28, 28], [66, 28], [28, 66]]]] })
        s.plate(gear(48, 48, 13, 6, 4), CREAM, { r: .5, w: 0.1, amp: 0, inner: true })
        s.add(fill(dot(48, 48, 4.5), NIGHT.base), fill(dot(26, 26, 2.8), INK))
    }
}

const HEX = Array.from({ length: 6 }, (_, i) => [48 + 43 * Math.cos((i * 60 - 90) * Math.PI / 180), 48 + 43 * Math.sin((i * 60 - 90) * Math.PI / 180), 4])
const badge = (s, tone) => s.plate(HEX, tone.base, { amp: 0, w: 6, facets: [[tone.dark, box(48, 0, 96, 96)]] })

// Each branch sits on a hexagon, so they stand out from components and abilities
export const BRANCHES = {
    genauigkeit(s) {
        badge(s, RUST)
        s.add(`<circle cx="48" cy="48" r="25" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>`, `<circle cx="48" cy="48" r="14.5" fill="${RED.base}" stroke="${INK}" stroke-width="4.5"/>`, fill(dot(48, 48, 5), CREAM))
        s.add(line('M48 16L48 29M48 67L48 80M20 48L30 48M66 48L76 48', 6))
    },
    mobilitaet(s) {
        badge(s, SKY)
        const chev = (x, tone) => s.plate([[x, 26], [x + 14, 26], [x + 30, 48, 1], [x + 14, 70], [x, 70], [x + 15, 48]], tone.base, { r: 1, amp: 0, w: 5, inner: true, facets: [[tone.light, box(0, 0, 96, 48)]] })
        chev(18, STEEL); chev(43, FLAME)
    },
    verteidigung(s) {
        badge(s, OLIVE)
        s.plate([[24, 26], [34, 26], [34, 33], [43, 33], [43, 26], [53, 26], [53, 33], [62, 33], [62, 26], [72, 26], [72, 44, 2], [65, 49], [65, 68], [72, 74], [72, 77], [24, 77], [24, 74], [31, 68], [31, 49], [24, 44, 2]], STEEL.light, { r: 1, amp: .2, inner: true, facets: [[STEEL.base, box(56, 0, 96, 96)]] })
        s.add(line('M31 48L65 48M38 57L46 57M50 65L58 65', 4), fill('M42 77L42 68Q48 60 54 68L54 77Z', INK))
    },
    technik(s) {
        badge(s, NIGHT)
        s.plate(gear(48, 48, 29, 8, 8), FLAME.base, { r: 1.5, amp: 0, inner: true, facets: [[FLAME.light, [[0, 0], [96, 0], [0, 96]]]] })
        s.plate(Array.from({ length: 6 }, (_, i) => [48 + 11 * Math.cos(i * Math.PI / 3), 48 + 11 * Math.sin(i * Math.PI / 3)]), CREAM, { r: 1, amp: 0, inner: true, w: 4.5 })
    },
    ressourcen(s) {
        badge(s, TEAL)
        s.plate([[19, 40], [57, 40], [57, 74], [19, 74]], SAND.base, { r: 2, amp: .2, inner: true, facets: [[SAND.light, box(10, 30, 60, 49)], [SAND.dark, box(10, 68, 60, 80)]] })
        s.add(line('M21 52L55 52M32 53L32 73M45 53L45 73', 4))
        s.disc(62, 38, 17, BRASS.base, 5, true)
        s.add(fill('M62 23.500A14.500 14.500 0 0 0 49 45L73 29A14.500 14.500 0 0 0 62 23.500Z', BRASS.light))
        s.plate([[55, 45], [52.500, 33, 1], [58, 37], [62, 30, 1], [66, 37], [71.500, 33, 1], [69, 45]], INK, { r: 1, amp: 0, w: 1.5, inner: true })
    },
    spezial(s) {
        badge(s, { base: '#7A3F8C', dark: '#54276A' })
        s.plate(star(48, 49, 31, 14, 5), CREAM, { r: 1, amp: 0, inner: true, facets: [['#CDBFD8', box(48, 0, 96, 96)]] })
        bolt(s, 48, 48, .62, { inner: true, w: 4 })
    }
}
