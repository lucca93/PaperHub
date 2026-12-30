// Crests, ammunition and abilities, 96 × 96. A light rim keeps the icons readable on dark buttons too.
import { INK, CREAM, STEEL, BRASS, reseed, sheet, box, ring, both, fill, line, dot, dots, outline, hatch, clip, poly, n, at } from './panzer-tusche.mjs'

const RED = { light: '#FF8A6B', base: '#E8371F', dark: '#A31A10' }
const EARTH = { light: '#D9A566', base: '#B0763A', dark: '#7A4A1E' }
const TEAL = { light: '#7FD3C8', base: '#1C9C90', dark: '#0C5F5C' }
const FLAME = { light: '#FFE169', base: '#FF9A1F' }

const turn = (pts, deg, cx, cy) => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180)
    return pts.map(p => [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c].concat(p.slice(2)))
}
export const star = (x, y, outer, inner, k, a0 = -90, wild = 0) => Array.from({ length: 2 * k }, (_, i) => {
    const a = (a0 + i * 180 / k) * Math.PI / 180, r = i % 2 ? inner : outer * (1 - wild * (i % 4 ? .5 : 0))
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
})

function icon(name, paint) {
    reseed(name)
    const s = sheet(0), traces = []
    // Open lines need the light rim separately, otherwise their area would be filled
    s.trace = (d, w, color = INK) => { traces.push([d, w]); s.add(line(d, w, color)); return s }
    paint(s)
    const shell = s.shell()
    return (shell ? `<path d="${shell}" fill="${CREAM}" stroke="${CREAM}" stroke-width="13"/>` : '')
        + traces.map(t => line(t[0], t[1] + 6, CREAM)).join('')
        + (shell ? `<path d="${shell}" fill="${INK}" stroke="${INK}" stroke-width="7.5"/>` : '') + s.done()
}

// Shell, axis to the right, then rotated
export function shell(s, x, y, len, w, deg, tip = STEEL, body = BRASS) {
    const h = w / 2, zone = (x0, y0, x1, y1) => turn(box(x0 * len, y0 * w, x1 * len, y1 * w), deg, x, y)
    s.plate(turn([[-len / 2, -h, 2], [len * .1, -h], [len * .3, -h * .78], [len * .5, 0, 2.5], [len * .3, h * .78], [len * .1, h], [-len / 2, h, 2]], deg, x, y), body.base, {
        r: 4, amp: .3,
        facets: [[body.light, zone(-1, -1, 1, -.18)], [body.dark, zone(-1, .22, 1, 1)], [tip.base, zone(.02, -1, 1, 1)], [tip.light, zone(.02, -1, 1, -.14)], [tip.dark, zone(.02, .2, 1, 1)]] })
    const cut = f => { const p = turn([[len * f, -h], [len * f, h]], deg, x, y); return 'M' + at(...p[0]) + 'L' + at(...p[1]) }
    s.add(line(cut(.02) + (len > 60 ? cut(-.36) : ''), len > 60 ? 5 : 4))
}

function ground(s, pts, hatches = []) {
    s.plate(pts, EARTH.base, { r: 3, facets: [[EARTH.dark, box(0, 76, 96, 96)]], hatch: hatches })
}

const AMMO = {
    standard(s) { shell(s, 49, 47, 90, 33, -45) },
    spreng(s) {
        s.plate(star(48, 48, 43, 27, 9, -80, .18), FLAME.base, { r: 1, amp: .4 })
        s.add(fill(poly(star(48, 48, 32, 21, 9, -80)), FLAME.light))
        shell(s, 47, 49, 58, 30, -45, RED, { light: '#5D7A8C', base: '#33505F', dark: '#1B3442' })
    },
    mehrfach(s) {
        for (const a of [-84, -6, -45]) shell(s, 14 + 46 * Math.cos(a * Math.PI / 180), 82 + 46 * Math.sin(a * Math.PI / 180), a === -45 ? 62 : 56, 20, a, a === -45 ? RED : STEEL)
    },
    abprall(s) {
        ground(s, [[8, 79], [88, 79], [88, 88], [8, 88]])
        s.trace('M11 19Q21 40 24 74Q34 34 46 46Q52 54 55 74Q58 52 64 46', 6.5)
        s.trace('M14 70L10 64M34 72L40 67M45 71L41 66M66 71L72 66', 4.5)
        shell(s, 71, 28, 46, 22, -52, RED)
    },
    bohr(s) {
        ground(s, [[8, 40], [28, 40], [28, 70], [48, 88], [68, 70], [68, 40], [88, 40], [88, 88], [8, 88]], [[box(8, 48, 26, 86), 60, 8], [box(70, 48, 88, 86), 60, 8]])
        s.add(fill('M28 42L68 42L68 70L48 88L28 70Z', INK))
        s.plate([[33, 9], [63, 9], [63, 34], [33, 34]], BRASS.base, { r: 4, amp: .3, facets: [[BRASS.light, box(30, 0, 43, 40)], [BRASS.dark, box(55, 0, 70, 40)]] })
        s.plate([[29, 34], [67, 34], [67, 44], [48, 85, 2], [29, 44]], STEEL.base, { r: 2, amp: .3, facets: [[STEEL.light, [[25, 30], [44, 30], [47, 90], [25, 50]]], [STEEL.dark, [[58, 30], [70, 30], [70, 50], [49, 90]]]] })
        s.add(line('M29 45Q50 54 66 43M34 57Q50 64 61 54M40 69Q50 73 56 65', 5))
    },
    gelaende(s) {
        ground(s, [[8, 51], [16, 47], [22, 66], [36, 79], [60, 79], [74, 66], [80, 47], [88, 51], [88, 88], [8, 88]])
        s.add(line('M12 60L17 72M80 72L85 60', 4))
        const stick = (x0, x1) => s.plate([[x0, 28], [x1, 28], [x1, 70], [x0, 70]], RED.base, { r: 3, amp: .3, facets: [[RED.light, box(x0, 20, x0 + 5, 80)], [RED.dark, box(x1 - 4, 20, x1, 80)]] })
        stick(27, 41); stick(55, 69); stick(40, 56)
        s.add(both('M26 42L70 42L70 54L26 54Z', CREAM, 4.5))
        s.trace('M48 27Q46 15 60 18', 5)
        s.plate(star(69, 19, 12, 5.5, 6), FLAME.light, { amp: 0, w: 4 })
    },
    streu(s) {
        s.trace('M32 40L23 54M40 44L36 60M48 45L48 64M56 44L60 60M64 40L73 54', 4.5)
        const half = m => s.plate([[48 + m * 3, 6], [48 + m * 18, 13, 6], [48 + m * 32, 32, 3], [48 + m * 22, 40, 3], [48 + m * 5, 27]], m < 0 ? STEEL.light : STEEL.base, { r: 2, amp: .3, facets: [[m < 0 ? STEEL.base : STEEL.dark, [[48 + m * 2, 20], [48 + m * 30, 40], [48 + m * 20, 50], [48 + m * 2, 36]]]] })
        half(-1); half(1)
        for (const [x, y] of [[16, 60], [30, 74], [48, 80], [66, 74], [80, 60]]) {
            s.disc(x, y, 8, RED.base, 4.5)
            s.add(fill(dot(x - 2.5, y - 2.5, 2.4), CREAM))
        }
    },
    rauch(s) {
        const can = pts => turn(pts, 38, 27, 71), zone = (x0, y0, x1, y1) => can(box(x0, y0, x1, y1))
        s.plate(can([[-14, -24], [14, -24], [14, 17], [-14, 17]]), '#4E6B78', { r: 4, amp: .3, facets: [[STEEL.base, zone(-20, -30, -6, 30)], ['#2B4654', zone(7, -30, 20, 30)], [FLAME.light, zone(-20, -8, 20, 4)]] })
        const edge = y => { const p = can([[-14, y], [14, y]]); return 'M' + at(...p[0]) + 'L' + at(...p[1]) }
        s.add(line(edge(-9) + edge(5), 4))
        const cloud = 'M36 60C24 58 20 46 28 38C20 26 32 14 43 19C48 6 68 6 72 19C86 16 94 30 86 40C94 52 84 66 71 62C64 72 44 72 36 60Z'
        s.under(cloud).add(fill(cloud, '#EDF1F2'), fill('M86 40C94 52 84 66 71 62C64 72 44 72 36 60C24 58 20 46 28 38C32 50 44 52 50 47C58 58 78 54 86 40Z', '#A9B7BF'),
            line('M43 19C38 25 40 33 48 35M72 19C75 25 73 31 67 34M52 60Q62 62 66 54', 4.5), line(cloud, 5))
    }
}

const SKILLS = {
    reparatur(s) {
        const gear = []
        for (let i = 0; i < 8; ++i) for (const [f, r] of [[-.3, 27], [-.2, 38], [.2, 38], [.3, 27]]) { const a = (i + f + .5) / 8 * 2 * Math.PI; gear.push([54 + r * Math.cos(a), 42 + r * Math.sin(a)]) }
        s.plate(gear, TEAL.base, { r: 1.5, amp: 0, facets: [[TEAL.light, [[0, 0], [96, 0], [0, 86]]]] })
        s.add(`<circle cx="54" cy="42" r="12" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>`)
        // Spanner, axis to the upper right
        const wrench = [[-50, -8, 7], [8, -8, 3], [16, -18, 5], [34, -18, 3], [40, -9], [24, -7], [24, 7], [40, 9], [34, 18, 3], [16, 18, 5], [8, 8, 3], [-50, 8, 7]]
        s.plate(turn(wrench, -45, 46, 51), STEEL.base, { amp: .3, facets: [[STEEL.light, turn(box(-60, -30, 60, -2), -45, 46, 51)], [STEEL.dark, turn(box(-60, 4.5, 14, 30), -45, 46, 51)]] })
        s.add(fill(dot(16.500, 80.500, 3.6), INK))
    },
    schild(s) {
        s.plate([[9, 20, 3], [40, 9, 8], [71, 20, 3], [70, 52, 12], [40, 89, 4], [10, 52, 12]], TEAL.base, { amp: .5, facets: [[TEAL.light, box(0, 0, 40, 96)]] })
        s.add(line(outline([[19, 28], [40, 20, 6], [61, 28], [60, 50, 10], [40, 76, 3], [20, 50, 10]], 2, 0), 4), line('M40 21L40 75', 4))
        s.plate(star(72, 27, 18, 8, 7, -100, .1), FLAME.light, { amp: 0, w: 4.5 })
        s.add(fill(dot(72, 27, 4), RED.base))
    },
    treibstoff(s) {
        s.plate([[14, 24, 4], [24, 13, 3], [58, 13, 3], [70, 25, 5], [70, 86, 5], [14, 86, 5]], RED.base, { amp: .4, facets: [[RED.light, box(10, 0, 23, 96)], [RED.dark, box(60, 0, 75, 96)]] })
        s.add(both('M30 21L52 21L52 29L30 29Z', CREAM, 4.5), line('M26 42L56 78M56 42L26 78', 6))
        s.plate([[58, 5], [73, 13], [68, 23], [55, 15]], STEEL.base, { r: 2, w: 4.5, amp: .2 })
        const drop = 'M72 43Q88 64 88 73A16 16 0 0 1 56 73Q56 64 72 43Z'
        s.under(drop).add(both(drop, FLAME.light), line('M64 73Q65 80 71 81', 4.5, '#FFFFFF'))
    },
    verlegung(s) {
        // Empty spot on the left, jump arrow, tank on the right
        s.trace('M6 85L14 85M22 85L30 85M9 74L12 68M27 68L30 74M17 66L22 66', 5)
        s.plate([[17, 60], [17, 54], [27, 27, 16], [52, 14, 18], [70, 26, 10], [73, 32], [82, 29], [71, 52], [52, 37], [61, 35], [51, 27, 8], [34, 37, 10], [28, 60]], FLAME.base, { r: 1, amp: .3, facets: [[FLAME.light, [[0, 0], [70, 0], [66, 28], [50, 22], [36, 30], [22, 60], [0, 60]]]] })
        s.plate([[55, 72], [58, 61], [77, 61], [81, 72]], TEAL.base, { r: 3, amp: .2, facets: [[TEAL.light, box(50, 55, 90, 66)]] })
        s.plate([[38, 77], [44, 71], [86, 71], [92, 78], [86, 90], [44, 90]], TEAL.base, { r: 3, amp: .2, facets: [[TEAL.light, box(30, 70, 96, 76)]] })
        s.add(line('M48 84L82 84', 10), fill(dots([[50, 84], [60.500, 84], [71, 84], [81, 84]], 3), CREAM))
        s.trace('M56 65L42 60', 6)
    },
    verstaerkung(s) {
        s.plate([[48, 4, 2], [68, 24, 2], [57, 24], [57, 44], [39, 44], [39, 24], [28, 24, 2]], FLAME.light, { r: 1, amp: 0, facets: [[FLAME.base, box(50, 0, 80, 50)]] })
        const stone = (x0, y0, x1, y1, tone) => s.plate([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], tone ? STEEL.base : '#CBD6DC', { r: 3, amp: .3, w: 4.5, facets: [[STEEL.light, box(x0, y0, x1, y0 + 5)], [STEEL.dark, box(x0, y1 - 4.5, x1, y1)]] })
        stone(9, 36, 34, 53, 1); stone(62, 36, 87, 53, 0)
        stone(9, 53, 27, 71, 0); stone(27, 53, 60, 71, 1); stone(60, 53, 87, 71, 0)
        stone(9, 71, 42, 89, 1); stone(42, 71, 70, 89, 0); stone(70, 71, 87, 89, 1)
    }
}

const CREST = [[9, 13, 3], [48, 6, 30], [87, 13, 3], [86, 52, 16], [48, 91, 5], [10, 52, 16]]
function crest(s, color, shade) {
    s.plate(CREST, color, { amp: 0, w: 6, facets: shade ? [[shade, box(48, 0, 96, 96)]] : [] })
}

const EMBLEMS = {
    baer(s) {
        crest(s, '#FFDF8C', '#F7C65A')
        const fur = { light: '#B57A45', base: '#8A5426', dark: '#5B3414' }
        for (const x of [27, 69]) s.disc(x, 27, 9.5, fur.base, 5, true).disc(x, 28, 4, '#E8B98A', 0, true)
        s.plate([[24, 34, 9], [38, 22, 8], [58, 22, 8], [72, 34, 9], [76, 52, 3], [70, 58], [66, 68, 6], [54, 79, 8], [42, 79, 8], [30, 68, 6], [26, 58], [20, 52, 3]], fur.base, {
            inner: true, amp: .3, facets: [[fur.light, [[20, 20], [48, 16], [44, 44], [18, 50]]], [fur.dark, [[62, 20], [80, 20], [80, 90], [58, 90], [70, 52]]]] })
        s.add(`<ellipse cx="48" cy="64" rx="14.500" ry="12.500" fill="#F4D3A4" stroke="${INK}" stroke-width="4.5"/>`, fill(outline([[39, 54], [57, 54], [48, 65]], 3.5, 0), INK), line('M48 63L48 69M42 71Q48 75 54 71', 3.8))
        s.add(line('M31 41L42 45M65 41L54 45', 5), fill(dots([[37.500, 49], [58.500, 49]], 3.4), INK))
    },
    wolf(s) {
        crest(s, '#2D6580', '#1C4A62')
        const fur = { light: '#F3F6F7', base: '#B4C2CB', dark: '#6F8593' }
        s.plate([[24, 16, 1], [39, 32], [57, 32], [72, 16, 1], [75, 44], [81, 56, 1], [72, 57], [74, 66, 1], [64, 66], [56, 80, 5], [40, 80, 5], [32, 66], [22, 66, 1], [24, 57], [15, 56, 1], [21, 44]], fur.base, {
            r: 2, inner: true, amp: .3, facets: [[fur.dark, [[48, 10], [80, 10], [84, 60], [70, 70], [62, 50], [48, 44]]], [fur.light, [[20, 53], [36, 55], [40, 82], [20, 82]]], [fur.light, [[76, 53], [60, 55], [56, 82], [76, 82]]]] })
        s.add(fill('M28 24L36 34L27 41ZM68 24L60 34L69 41Z', INK), fill('M40 52L48 34L56 52L54 70L42 70Z', fur.light))
        s.add(both('M26 44L43 52L33 57ZM70 44L53 52L63 57Z', '#FFD03A', 3.6), fill(outline([[40, 67], [56, 67], [52, 76], [44, 76]], 3, 0), INK), line('M48 36L48 46', 4))
    },
    adler(s) {
        crest(s, '#CDEAF5', '#9FD2E6')
        const plume = { light: '#A8683A', base: '#6E3F1C', dark: '#45240D' }
        // Neck with jagged feathers, light head, hooked beak
        s.plate([[24, 52], [58, 54], [62, 66], [55, 64], [58, 74], [50, 72], [48, 84, 2], [38, 77], [27, 67], [20, 58]], plume.base, { r: 1, inner: true, amp: .2, facets: [[plume.light, [[14, 50], [34, 50], [44, 90], [14, 70]]]] })
        s.plate([[16, 60, 1], [19, 46], [17, 36, 6], [30, 19, 12], [52, 18, 12], [64, 32, 6], [62, 46, 6], [60, 58, 1], [52, 52], [48, 62, 1], [40, 54], [34, 64, 1], [27, 55]], '#FFFFFF', { r: 1, inner: true, amp: .2, facets: [['#B9CBD5', [[10, 14], [26, 14], [28, 40], [34, 70], [10, 70]]]] })
        s.plate([[55, 29, 3], [70, 28, 8], [83, 40, 9], [80, 57, 1], [73, 47, 5], [57, 47, 3]], '#FFC21A', { r: 1, inner: true, amp: .2, facets: [['#D98A00', [[52, 42], [76, 42], [84, 60], [52, 60]]]] })
        s.add(line('M57 41L70 41', 4), line('M38 30L54 34', 5.5), fill(dot(48, 38, 4.4), INK), fill(dot(49.200, 37, 1.5), '#FFFFFF'), line('M27 34Q24 42 27 48', 3.6))
    },
    steinbock(s) {
        crest(s, '#F4F1E6', '#D5DEE0')
        s.add(fill('M11 56L26 44L36 54L48 48L85 58L82 63L48 91L16 63Z', '#8FA5B4'))
        const horn = { light: '#D9B98A', base: '#9C7446', dark: '#64441F' }, coat = { light: '#D99A5B', base: '#B06C30', dark: '#7A451A' }
        // Horn sweeps far back
        const c = 'M55 38C54 20 38 11 24 18C14 24 13 38 20 48C19 36 24 29 32 29C40 29 43 34 43 43Z'
        s.add(both(c, horn.base, 5), fill('M52 32C50 20 36 14 26 20C20 24 17 30 18 37C21 27 28 23 35 24C43 25 47 32 48 38Z', horn.light), line('M48 21L43 30M38 16L35 28M27 18L28 29M18 26L23 33', 4.2), line(c, 5))
        s.plate([[40, 44], [50, 34, 5], [60, 37, 5], [80, 57, 6], [77, 67, 5], [66, 66, 4], [59, 63], [56, 76, 3], [46, 84], [30, 74], [34, 56]], coat.base, { r: 2, inner: true, amp: .3, facets: [[coat.light, [[48, 30], [64, 34], [84, 58], [72, 58], [54, 44], [44, 44]]], [coat.dark, [[28, 50], [42, 50], [52, 90], [28, 90]]]] })
        s.plate([[63, 66], [72, 68], [66, 81, 1]], coat.dark, { r: 1, inner: true, w: 4, amp: 0 })
        s.plate([[45, 44], [28, 46, 1], [32, 55, 2], [44, 53]], coat.light, { r: 1, inner: true, w: 4, amp: 0 })
        s.add(fill(dot(58, 48, 3.7), INK), line('M52 42L61 44', 4), line('M73 57L75 58', 5), line('M66 64L72 62', 3.6))
    },
    blitz(s) {
        crest(s, '#0F3A55', '#0B2C42')
        s.plate([[52, 14], [26, 50], [43, 51], [36, 82], [70, 40], [52, 40], [64, 14]], '#FFD21F', { r: 1.5, inner: true, amp: .2, facets: [['#FFF0A0', [[40, 0], [58, 10], [38, 44], [46, 52], [20, 54]]], ['#E89A00', [[53, 40], [80, 38], [34, 90], [42, 58]]]] })
        s.add(line('M22 26L30 30M20 38L25 38M74 54L66 52M70 66L63 61', 4.5, CREAM))
    },
    stern(s) {
        crest(s, '#1C9C90', '#12807A')
        // Eight-pointed guiding star with divided points
        const long = star(48, 46, 35, 12.5, 4), small = star(48, 46, 27, 14, 4, -45)
        s.plate(small, '#FFFFFF', { inner: true, amp: 0 }).plate(long, '#FFD21F', { inner: true, amp: 0 })
        let half = ''
        for (let i = 0; i < 4; ++i) half += poly([[48, 46], long[2 * i], long[2 * i + 1]])
        s.add(fill(half, '#E08E00'), line(poly(long), 5), `<circle cx="48" cy="46" r="5.500" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>`)
    },
    // Only for campaign enemies, not in any selection
    tanne(s) {
        crest(s, '#F6EED6', '#E9D9AE')
        s.plate([[43, 62], [53, 62], [53, 76], [43, 76]], EARTH.base, { r: 1, inner: true, amp: 0 })
        for (const [y, w] of [[65, 22], [51, 18], [37, 13]]) s.plate([[48, y - 22, 1], [48 + w, y, 2], [48 - w, y, 2]], '#3F7A3A', { inner: true, amp: .2, facets: [['#27552A', [[48, 0], [90, 0], [90, 90], [48, 90]]]] })
    },
    flocke(s) {
        crest(s, '#2F6FA8', '#1F5688')
        let arms = ''
        for (let i = 0; i < 6; ++i) {
            const p = (r, a) => at(48 + r * Math.cos((i * 60 + a) * Math.PI / 180), 46 + r * Math.sin((i * 60 + a) * Math.PI / 180))
            arms += 'M48 46L' + p(28, 90) + 'M' + p(26, 66) + 'L' + p(14, 90) + 'L' + p(26, 114)
        }
        s.add(line(arms, 10), line(arms, 4.5, '#FFFFFF'))
    }
}

export function draw(save) {
    for (const [id, paint] of Object.entries(EMBLEMS)) save(`emblem-${id}.svg`, 96, 96, icon('w' + id, paint))
    for (const [id, paint] of Object.entries(AMMO)) save(`ammo-${id}.svg`, 96, 96, icon('m' + id, paint))
    for (const [id, paint] of Object.entries(SKILLS)) save(`skill-${id}.svg`, 96, 96, icon('f' + id, paint))
}
