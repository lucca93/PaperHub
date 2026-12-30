// Mission objectives, mission types and rewards, 96 × 96.
import { both, outline } from './panzer-tusche.mjs'
import { INK, CREAM, STEEL, BRASS, RED, EARTH, TEAL, FLAME, OLIVE, NIGHT, SKY, SAND, RUST, box, line, fill, dot, poly,
    shell, star, turn, slab, mini, bolt, burst, crown } from './kampagne-symbole-teile.mjs'

const ground = (s, y = 80) => s.plate([[7, y], [89, y], [89, 90], [7, 90]], EARTH.base, { r: 3, amp: .4, facets: [[EARTH.dark, box(0, y + 6, 96, 96)]] })
const sandbags = (s, rows) => { for (const [x, y] of rows) s.plate([[x - 12, y - 5.5, 5], [x + 12, y - 5.5, 5], [x + 12, y + 5.5, 5], [x - 12, y + 5.5, 5]], SAND.base, { amp: 0, w: 4.5, facets: [[SAND.light, box(x - 14, y - 8, x + 14, y - 1)]] }) }
const flag = (s, x, y0, y1, tone, w = 34) => {
    s.trace(`M${x} ${y1}L${x} ${y0}`, 6)
    s.plate([[x, y0 + 2], [x + w * .5, y0 + 6, 6], [x + w, y0 + 2], [x + w * .82, y0 + 12], [x + w, y0 + 24], [x + w * .5, y0 + 27, 6], [x, y0 + 23]], tone.base, { r: 1, amp: 0, facets: [[tone.light, box(x, 0, x + w * .3, 96)]] })
}

export const GOALS = {
    vernichten(s) {
        mini(s, 46, 84, 74, RUST, { up: 14 })
        s.cord('M22 16L74 68M74 16L22 68', 7, RED.base)
    },
    boss(s) {
        // Crown in the crosshairs
        s.disc(48, 50, 34, CREAM, 6)
        s.add(`<circle cx="48" cy="50" r="25" fill="${RED.base}" stroke="${INK}" stroke-width="4"/>`)
        s.trace('M48 6L48 22M48 78L48 92M6 50L20 50M76 50L90 50', 6.5)
        crown(s, 48, 63, 36, { inner: true })
    },
    ueberleben(s) {
        // Round counter: clock with a circling arrow
        s.disc(50, 52, 35, STEEL.base, 6)
        s.add(`<circle cx="50" cy="52" r="26" fill="${CREAM}" stroke="${INK}" stroke-width="4.5"/>`, fill('M50 52L50 28A24 24 0 0 1 70.800 64Z', TEAL.light))
        s.add(line('M50 31L50 34M71 52L68 52M50 73L50 70M29 52L32 52', 4.5), line('M50 52L50 36M50 52L62 60', 6), fill(dot(50, 52, 4), INK))
        s.plate([[42, 6], [58, 6], [58, 16], [42, 16]], NIGHT.base, { r: 2, w: 4.5, amp: 0 })
        s.trace('M78 22L85 15', 7)
    },
    verteidigen(s) {
        // Bunker, a shield in front
        ground(s)
        s.plate([[10, 80], [14, 48, 5], [26, 34, 5], [72, 34, 5], [84, 48, 5], [88, 80]], STEEL.base, { r: 2, amp: .3, facets: [[STEEL.light, [[0, 20], [96, 20], [96, 46], [0, 46]]], [STEEL.dark, box(76, 47, 96, 96)]] })
        s.add(fill('M18 54L34 54L34 61L18 61Z', INK))
        s.trace('M30 32L30 12', 5)
        s.plate([[30, 10], [50, 16], [30, 23]], RED.base, { r: 1, w: 4.5, amp: 0 })
        s.plate([[40, 48, 3], [60, 41, 6], [80, 48, 3], [79, 68, 9], [60, 90, 3], [41, 68, 9]], TEAL.base, { amp: 0, w: 5.5, facets: [[TEAL.light, box(30, 30, 60, 96)]] })
        s.add(line('M52 64L58 71L69 57', 6, CREAM))
    },
    zerstoeren(s) {
        ground(s)
        s.plate([[14, 80], [14, 38], [26, 30], [26, 38], [38, 30], [38, 38], [50, 30], [56, 42], [52, 54], [62, 60], [60, 80]], RUST.base, { r: 1, amp: .3, facets: [[RUST.light, box(10, 20, 21, 96)]] })
        s.add(both('M22 50L30 50L30 58L22 58ZM38 50L46 50L46 58L38 58ZM22 66L30 66L30 74L22 74Z', FLAME.light, 4))
        s.plate([[60, 80], [68, 66], [78, 70], [86, 80]], STEEL.dark, { r: 1, amp: .2 })
        burst(s, 65, 34, 27, 9, -80)
        s.add(fill(dot(65, 34, 6), CREAM))
    }
}

export const TYPES = {
    duell(s) {
        // Two tanks bow to bow, the impact between them
        mini(s, 27, 86, 42, OLIVE, { up: 40, w: 4.5 })
        mini(s, 69, 86, 42, RUST, { up: 40, flip: true, w: 4.5 })
        burst(s, 48, 27, 21, 8, -90)
        s.add(fill(dot(48, 27, 4.5), CREAM))
    },
    mehrere(s) {
        mini(s, 29, 44, 36, RUST, { w: 4.5, flip: true, up: 12 })
        mini(s, 72, 44, 36, RUST, { w: 4.5, flip: true, up: 12 })
        mini(s, 51, 88, 60, RUST, { flip: true, up: 12 })
    },
    ueberleben(s) {
        // Hourglass
        const glass = [[24, 16], [72, 16], [70, 32, 6], [54, 48, 4], [70, 64, 6], [72, 80], [24, 80], [26, 64, 6], [42, 48, 4], [26, 32, 6]]
        s.plate(glass, '#E3F3F7', { r: 1, amp: 0 })
        s.add(fill('M31 32L65 32L51 45L48 52L45 45Z', FLAME.base), fill('M28 80Q32 64 48 62Q64 64 68 80Z', FLAME.base), line('M48 46L48 62', 4, FLAME.base), line(outline(glass, 1, 0), 5))
        s.plate([[16, 7], [80, 7], [80, 17], [16, 17]], OLIVE.base, { r: 2, amp: 0, facets: [[OLIVE.light, box(10, 0, 96, 11)]] })
        s.plate([[16, 79], [80, 79], [80, 89], [16, 89]], OLIVE.base, { r: 2, amp: 0, facets: [[OLIVE.light, box(10, 70, 96, 83)]] })
    },
    verteidigung(s) {
        flag(s, 44, 7, 62, TEAL, 36)
        sandbags(s, [[36, 58], [60, 58], [24, 70], [48, 70], [72, 70], [18, 83], [42, 83], [66, 83]])
        s.plate([[74, 77.5, 5], [90, 77.5, 5], [90, 88.5, 5], [74, 88.5, 5]], SAND.base, { amp: 0, w: 4.5, facets: [[SAND.light, box(70, 70, 96, 82)]] })
    },
    zerstoerung(s) {
        // Radio mast collapses
        ground(s)
        s.trace('M20 80L33 46M54 80L41 46M26 66L48 66', 6.5)
        s.plate(turn([[-4, 0], [-3, -34], [3, -34], [4, 0]], 52, 40, 42), STEEL.light, { r: 1, amp: 0 })
        s.disc(68, 20, 6, RED.base, 4.5)
        s.trace('M76 11Q83 19 77 29M84 6Q94 20 85 35', 4.5)
        burst(s, 35, 43, 19, 8, -70)
        s.plate([[62, 80], [68, 70], [78, 72], [84, 80]], STEEL.dark, { r: 1, amp: .2 })
        s.trace('M16 24L20 30M10 40L17 41', 5)
    },
    knapp(s) {
        // Magazine with a single projectile
        slab(s, 8, 68, 88, 88, OLIVE, { flat: true, k: 6 })
        shell(s, 26, 42, 56, 21, -90, RED)
        const gone = x => s.trace(`M${x - 9} 66L${x - 9} 58M${x - 9} 48L${x - 9} 38M${x - 8} 28L${x - 3} 20M${x + 9} 66L${x + 9} 58M${x + 9} 48L${x + 9} 38M${x + 8} 28L${x + 3} 20`, 4.5)
        gone(51); gone(76)
        s.add(line('M20 79L32 79M45 79L57 79M70 79L82 79', 5, CREAM))
    },
    vorgabe(s) {
        // Assigned tank: vehicle with lock
        mini(s, 42, 66, 70, OLIVE, { up: 16 })
        s.trace('M60 66L60 58A11 11 0 0 1 82 58L82 66', 7)
        s.plate([[51, 64, 3], [91, 64, 3], [91, 91, 3], [51, 91, 3]], BRASS.base, { amp: 0, facets: [[BRASS.light, box(48, 60, 59, 96)], [BRASS.dark, box(84, 60, 96, 96)]] })
        s.add(fill(dot(71, 74, 4.8), INK), line('M71 76L71 84', 5))
    },
    wetter(s) {
        const c = 'M26 54C10 54 6 36 20 31C18 14 40 6 50 18C62 10 78 18 77 32C92 34 92 54 76 54Z'
        s.under(c).add(both(c, '#E4EBEE', 5), fill('M26 54C14 54 8 44 13 36C20 46 34 46 42 40C54 48 70 46 80 34C92 36 90 54 76 54Z', '#A3B3BC'), line(c, 5), line('M38 24Q44 20 50 25', 4))
        bolt(s, 47, 65, .86)
        s.trace('M22 63L17 74M33 64L25 82M68 63L62 76M79 63L70 84', 5.5, SKY.dark)
    },
    boss(s) {
        // Heavy tank from the front under the crown
        s.plate([[8, 56, 3], [24, 56, 3], [24, 90, 3], [8, 90, 3]], NIGHT.base, { amp: 0 })
        s.plate([[72, 56, 3], [88, 56, 3], [88, 90, 3], [72, 90, 3]], NIGHT.base, { amp: 0 })
        s.add(line('M9 64L23 64M9 73L23 73M9 82L23 82M73 64L87 64M73 73L87 73M73 82L87 82', 4, STEEL.base))
        s.plate([[18, 58, 3], [78, 58, 3], [74, 80, 4], [22, 80, 4]], RED.base, { amp: 0, facets: [[RED.light, box(0, 50, 96, 64)], [RED.dark, box(0, 74, 96, 90)]] })
        s.plate([[26, 58], [32, 36, 5], [64, 36, 5], [70, 58]], RED.base, { r: 2, amp: 0, facets: [[RED.light, box(0, 30, 96, 42)]] })
        s.disc(48, 53, 10.5, STEEL.base, 5)
        s.add(fill(dot(48, 53, 5), INK))
        crown(s, 48, 31, 40)
    },
    turnier(s) {
        s.cord('M28 20L14 20Q12 42 32 44M68 20L82 20Q84 42 64 44', 5, BRASS.base)
        s.plate([[24, 9], [72, 9], [69, 38, 14], [54, 54, 6], [42, 54, 6], [27, 38, 14]], BRASS.base, { r: 2, amp: 0, facets: [[BRASS.light, [[20, 0], [46, 0], [44, 60], [20, 60]]], [BRASS.dark, box(63, 0, 80, 60)]] })
        s.plate([[43, 54], [53, 54], [55, 70], [41, 70]], BRASS.dark, { r: 1, amp: 0 })
        s.plate([[28, 70], [68, 70], [72, 88], [24, 88]], OLIVE.base, { r: 2, amp: 0, facets: [[OLIVE.light, box(10, 60, 96, 76)]] })
        s.plate(star(48, 28, 12, 5.4, 5), CREAM, { r: .5, amp: 0, w: 4, inner: true })
    }
}

export const ITEMS = {
    geld(s) {
        s.disc(62, 62, 27, BRASS.dark, 5.5)
        s.disc(40, 42, 33, BRASS.base, 6)
        s.add(fill('M40 12A30 30 0 0 0 16 60L62 22A30 30 0 0 0 40 12Z', BRASS.light), `<circle cx="40" cy="42" r="24" fill="none" stroke="${INK}" stroke-width="3.6"/>`)
        s.plate([[29, 53], [26, 34, 1], [34, 41], [40, 29, 1], [46, 41], [54, 34, 1], [51, 53]], INK, { r: 1, amp: 0, w: 3, inner: true })
    },
    xp(s) {
        // Rank chevron with star
        const chev = (y, tone) => s.plate([[10, y + 20, 1], [48, y, 2], [86, y + 20, 1], [86, y + 33, 1], [48, y + 14, 2], [10, y + 33, 1]], tone.base, { amp: 0, facets: [[tone.light, box(0, 0, 48, 96)]] })
        chev(56, OLIVE); chev(38, OLIVE)
        s.plate(star(48, 26, 21, 9.5, 5), FLAME.light, { r: 1, amp: 0, facets: [[FLAME.base, box(48, 0, 96, 60)]] })
    },
    stern(s) {
        const p = star(48, 51, 43, 19, 5)
        s.plate(p, '#FFD21F', { r: 2, amp: 0, w: 6 })
        let half = ''
        for (let i = 0; i < 5; ++i) half += poly([[48, 51], p[2 * i], p[2 * i + 1]])
        s.add(fill(half, '#E89A00'), line(outline(p, 2, 0), 6))
    },
    kiste(s) {
        s.plate([[8, 34], [22, 18, 2], [74, 18, 2], [88, 34]], SAND.light, { r: 2, amp: .2, facets: [[SAND.base, [[48, 10], [96, 10], [96, 40], [56, 40]]]] })
        s.plate([[8, 34], [88, 34], [88, 86], [8, 86]], EARTH.base, { r: 2, amp: .3, facets: [[EARTH.light, box(0, 30, 96, 48)], [EARTH.dark, box(0, 74, 96, 96)]] })
        s.add(line('M10 51L86 51M10 68L86 68', 4))
        for (const x of [16, 68]) s.plate([[x, 32], [x + 12, 32], [x + 12, 88], [x, 88]], STEEL.base, { r: 1, w: 4.5, amp: 0, facets: [[STEEL.light, box(x, 0, x + 5, 96)]] })
        s.plate([[38, 44], [58, 44], [58, 64], [38, 64]], BRASS.base, { r: 3, w: 4.5, amp: 0, facets: [[BRASS.light, box(30, 40, 45, 70)]] })
        s.add(fill(dot(48, 52, 3.4), INK), line('M48 53L48 58', 4))
    },
    reparatur(s) {
        // Hammer and wrench crossed
        const wrench = [[-46, -7, 7], [10, -7, 3], [18, -17, 5], [35, -17, 3], [42, -8], [26, -6], [26, 6], [42, 8], [35, 17, 3], [18, 17, 5], [10, 7, 3], [-46, 7, 7]]
        s.plate(turn(wrench, -45, 48, 48), STEEL.base, { amp: .2, facets: [[STEEL.light, turn(box(-60, -30, 60, -1), -45, 48, 48)]] })
        s.plate(turn([[-50, -6.500, 4], [22, -6.500], [22, 6.500], [-50, 6.500, 4]], -135, 48, 48), EARTH.base, { r: 1, amp: .2, facets: [[EARTH.light, turn(box(-60, 0, 40, 10), -135, 48, 48)]] })
        s.plate(turn([[14, -21, 3], [34, -21, 3], [35, 12, 3], [30, 22, 3], [14, 12, 3]], -135, 48, 48), NIGHT.base, { amp: .2, facets: [[NIGHT.light, turn(box(24, -30, 44, 30), -135, 48, 48)]] })
    },
    gewicht(s) {
        s.disc(48, 22, 13, STEEL.light, 6)
        s.add(`<circle cx="48" cy="22" r="6" fill="${CREAM}" stroke="${INK}" stroke-width="4.5"/>`)
        s.plate([[26, 34, 4], [70, 34, 4], [88, 88, 5], [8, 88, 5]], NIGHT.base, { amp: .2, facets: [[NIGHT.light, [[0, 20], [38, 20], [28, 96], [0, 96]]], [NIGHT.dark, box(0, 80, 96, 96)]] })
        s.add(both('M34 50L62 50L66 72L30 72Z', FLAME.light, 4.5), line('M40 61L56 61', 5))
    },
    strom(s) {
        s.plate([[24, 10], [38, 10], [38, 20], [24, 20]], STEEL.base, { r: 1, w: 4.5, amp: 0 })
        s.plate([[58, 10], [72, 10], [72, 20], [58, 20]], STEEL.base, { r: 1, w: 4.5, amp: 0 })
        s.plate([[10, 20, 4], [86, 20, 4], [86, 88, 4], [10, 88, 4]], TEAL.base, { amp: 0, facets: [[TEAL.light, box(0, 10, 96, 34)], [TEAL.dark, box(0, 78, 96, 96)]] })
        s.add(line('M12 34L84 34', 4), line('M22 27L30 27M66 27L74 27M70 23L70 31', 3.6))
        bolt(s, 48, 59, .92, { inner: true })
    },
    rueckstoss(s) {
        // Barrel recoils backwards
        s.plate([[38, 22], [74, 22], [74, 40], [38, 40]], STEEL.base, { r: 2, amp: .2, facets: [[STEEL.light, box(30, 10, 96, 28)], [STEEL.dark, box(30, 35, 96, 50)]] })
        slab(s, 12, 14, 42, 48, OLIVE, { r: 4, flat: true, k: 9 })
        s.plate([[66, 18], [77, 18], [77, 44], [66, 44]], STEEL.base, { r: 2, amp: 0 })
        s.trace('M85 23L89 19M86 31L91 31M85 39L89 43', 5)
        s.plate([[6, 72, 1], [30, 54, 2], [30, 63], [86, 63], [86, 81], [30, 81], [30, 90, 2]], RED.base, { r: 1, amp: 0, facets: [[RED.light, box(0, 50, 96, 71)]] })
    }
}
