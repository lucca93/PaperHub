// New projectiles and abilities of the campaign, 96 × 96.
import { both, ring } from './panzer-tusche.mjs'
import { INK, CREAM, STEEL, RED, TEAL, FLAME, OLIVE, NIGHT, SKY, SAND, box, line, fill, dot, dots, at,
    shell, star, turn, slab, mini, bolt, burst } from './kampagne-symbole-teile.mjs'

const DARKTIP = { light: '#5D7A8C', base: '#33505F', dark: '#1B3442' }

export const SHELLS = {
    splitter(s) {
        // Ribbed body, sharp splinters in all directions
        const shard = (deg, r, l, w) => s.plate(turn([[r, -w], [r + l, w * .15, .5], [r + 2, w]], deg, 48, 48), STEEL.light, { r: 0, amp: 0, w: 4, facets: [[STEEL.dark, turn(box(r - 2, 0, r + l, w + 1), deg, 48, 48)]] })
        for (const [d, l] of [[-90, 17], [-38, 20], [14, 17], [62, 19], [118, 19], [166, 17], [218, 20]]) shard(d, 25, l, 7.5)
        s.plate(ring(48, 48, 20, 16), NIGHT.base, { r: 2, amp: .2, facets: [[NIGHT.light, [[20, 20], [54, 20], [30, 60], [20, 60]]]] })
        s.add(line('M35 36Q48 43 61 36M29 48L67 48M35 60Q48 53 61 60M41 29Q36 48 41 67M55 29Q60 48 55 67', 3.6))
        s.add(fill(dot(48, 48, 5), FLAME.base))
    },
    emp(s) {
        shell(s, 48, 48, 74, 28, -45, SKY, DARKTIP)
        bolt(s, 22, 27, .72)
        bolt(s, 76, 70, .72)
    },
    brand(s) {
        const flame = 'M52 6C56 24 80 34 80 60C80 78 66 90 48 90C30 90 16 78 16 60C16 46 25 40 28 26C35 30 38 37 38 43C46 34 52 22 52 6Z'
        s.under(flame).add(both(flame, RED.base), fill('M50 26C54 38 70 46 70 63C70 76 60 84 48 84C36 84 26 76 26 63C26 54 31 50 33 42C38 46 40 51 40 56C47 48 51 38 50 26Z', FLAME.base),
            fill('M49 50C51 57 60 61 60 70C60 78 55 82 48 82C41 82 36 77 36 70C36 65 39 63 40 58C43 60 44 62 45 65C48 61 50 56 49 50Z', FLAME.light), line(flame, 5))
    },
    energie(s) {
        s.plate(star(48, 48, 42, 25, 8, -90, .22), SKY.base, { r: 1, amp: .2 })
        s.add(`<circle cx="48" cy="48" r="20" fill="${CREAM}" stroke="${INK}" stroke-width="5"/>`, fill('M48 30A18 18 0 0 1 48 66A24 24 0 0 0 48 30Z', SKY.light))
        s.add(line('M37 42Q41 36 47 36', 4, SKY.base))
        s.cord('M12 68C2 54 40 24 66 16C88 10 92 22 84 34', 4, FLAME.light)
        s.add(`<circle cx="84" cy="34" r="6.5" fill="${FLAME.light}" stroke="${INK}" stroke-width="4"/>`)
    },
    lanze(s) {
        // Slender dart sticks through a thick armour plate
        const dart = [[4, 34, 1], [15, 43], [68, 43], [91, 50, 1], [68, 57], [15, 57], [4, 66, 1], [9, 50]]
        s.plate(dart, RED.base, { r: 1, amp: 0, facets: [[RED.light, box(0, 30, 60, 48)], [STEEL.light, box(60, 30, 96, 50)], [STEEL.dark, box(60, 50, 96, 60)], [NIGHT.base, box(0, 30, 18, 70)]] })
        s.plate([[32, 7], [62, 7], [62, 35], [67, 42], [60, 50], [67, 58], [62, 65], [62, 89], [32, 89]], STEEL.base, { r: 3, amp: .3, facets: [[STEEL.light, box(28, 0, 41, 96)], [STEEL.dark, box(54, 0, 70, 96)]] })
        s.add(fill(dots([[47, 17], [47, 79]], 3.6), INK), line('M58 42L47 36M56 50L44 50M58 58L48 65', 4.5))
        s.trace('M74 34L80 26M80 38L88 33M74 66L80 74M80 62L88 67', 4.5)
    },
    stoss(s) {
        shell(s, 25, 48, 40, 26, 0, FLAME, NIGHT)
        s.cord('M54 28Q65 48 54 68', 6, FLAME.light)
        s.cord('M66 18Q82 48 66 78', 6, FLAME.base)
        s.trace('M83 34L88 32M86 48L91 48M83 62L88 64', 4.5)
    },
    leucht(s) {
        // Flare on a parachute
        s.trace('M14 37L46 63M34 38L47 63M62 38L49 63M82 37L50 63', 4)
        s.plate([[10, 36, 2], [18, 14, 18], [48, 5, 24], [78, 14, 18], [86, 36, 2], [74, 31, 5], [61, 37, 2], [48, 31, 7], [35, 37, 2], [22, 31, 5]], SAND.light, { r: 2, amp: .2, facets: [[RED.base, [[35, 40], [30, 0], [66, 0], [61, 40]]], [SAND.dark, [[61, 40], [74, 0], [96, 0], [96, 40]]]] })
        s.add(line('M35 36Q34 18 48 7Q62 18 61 36', 4))
        burst(s, 48, 74, 17, 8, -90, { w: 4.5 })
        s.add(fill(dot(48, 74, 4), CREAM))
    }
}

export const ABILITIES = {
    nebel(s) {
        // Launcher cups on the turret expel a wall of fog
        const cloud = 'M22 50C8 48 6 32 18 28C16 14 34 6 44 16C54 4 74 8 76 22C92 22 94 42 80 48C74 56 60 56 54 50C44 58 30 58 22 50Z'
        s.under(cloud).add(both(cloud, '#EDF1F2'), fill('M22 50C12 48 8 42 10 35C20 44 34 44 42 36C54 46 70 42 78 30C90 34 88 46 80 48C74 56 60 56 54 50C44 58 30 58 22 50Z', '#A9B7BF'), line(cloud, 5), line('M40 26Q46 22 51 27M62 24Q68 22 71 28', 4))
        for (const [x, d] of [[26, -24], [48, 0], [70, 24]]) { const P = b => turn(b, d, x, 78); s.plate(P([[-8, -15], [8, -15], [8, 9], [-8, 9]]), OLIVE.base, { r: 2, amp: 0, w: 4.5, facets: [[OLIVE.light, P(box(-9, -16, -2, 10))]] }) }
        slab(s, 12, 80, 84, 90, NIGHT, { flat: true, k: 3 })
    },
    abfangen(s) {
        // Incoming projectile is hit in front of the tank
        mini(s, 32, 88, 46, OLIVE, { bare: true, w: 4.5 })
        s.trace('M37 60L46 50', 5.5)
        shell(s, 73, 23, 32, 17, 135, RED)
        burst(s, 54, 42, 20, 8, -70)
        s.add(fill(dot(54, 42, 5), CREAM))
        s.trace('M66 74A34 34 0 0 0 58 62M80 74A48 48 0 0 0 72 56', 5, TEAL.base)
    },
    zielhilfe(s) {
        // Trajectory ends exactly in the crosshairs
        s.trace('M9 86Q22 26 50 21', 6)
        s.disc(60, 48, 27, CREAM, 6)
        s.add(`<circle cx="60" cy="48" r="17" fill="${RED.base}" stroke="${INK}" stroke-width="4.5"/>`, `<circle cx="60" cy="48" r="7" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>`)
        s.trace('M60 12L60 28M60 68L60 84M24 48L40 48M78 48L90 48', 6)
        s.add(fill(dot(60, 48, 2.6), INK))
        s.disc(12, 83, 6.5, FLAME.base, 4.5)
    },
    loeschen(s) {
        s.trace('M34 22L22 22Q12 24 13 40L14 58', 5.5)
        slab(s, 26, 32, 58, 88, RED, { r: 7, k: 7 })
        s.add(both('M28 54L56 54L56 70L28 70Z', CREAM, 4))
        s.add(fill('M42 57Q48 62 46 66Q42 70 38 66Q37 62 42 57Z', FLAME.dark))
        s.plate([[34, 18], [50, 18], [50, 32], [34, 32]], STEEL.base, { r: 2, w: 4.5, amp: .2 })
        s.plate([[30, 10], [54, 8], [58, 14], [32, 18]], NIGHT.base, { r: 2, w: 4.5, amp: .2 })
        s.plate([[50, 18], [62, 16], [62, 28], [50, 28]], NIGHT.light, { r: 1, w: 4.5, amp: .2 })
        const cloud = 'M64 22C66 12 78 10 82 17C92 17 94 28 88 33C94 40 88 50 79 47C72 52 64 46 66 38C60 34 60 26 64 22Z'
        s.under(cloud).add(both(cloud, '#EDF4F6', 4.5), line('M76 24Q82 25 82 31M74 39Q78 40 80 37', 3.6))
        s.trace('M72 60L70 66M82 58L82 65M90 53L93 59', 4.5)
    },
    nachladen(s) {
        shell(s, 48, 49, 50, 21, -90, RED)
        s.cord('M71 24A34 34 0 0 1 60 80', 6.5, TEAL.light)
        s.cord('M25 74A34 34 0 0 1 36 18', 6.5, TEAL.light)
        s.plate([[62, 68], [66, 90, 1], [46, 85, 1]], TEAL.base, { r: 1, amp: 0 })
        s.plate([[34, 30], [30, 8, 1], [50, 13, 1]], TEAL.base, { r: 1, amp: 0 })
    },
    drohne(s) {
        s.trace('M20 30L40 46M76 30L56 46M34 60L26 78L18 78M62 60L70 78L78 78', 6)
        for (const x of [20, 76]) {
            s.plate([[x - 5, 24], [x + 5, 24], [x + 5, 34], [x - 5, 34]], NIGHT.base, { r: 2, w: 4.5, amp: 0 })
            s.plate([[x - 15, 21, 3], [x, 16, 6], [x + 15, 21, 3], [x, 25, 6]], STEEL.light, { r: 3, w: 4.5, amp: 0 })
        }
        s.plate([[30, 44, 7], [48, 34, 14], [66, 44, 7], [64, 60, 8], [48, 66, 10], [32, 60, 8]], OLIVE.base, { r: 5, amp: .2, facets: [[OLIVE.light, [[20, 30], [76, 30], [70, 45], [26, 49]]], [OLIVE.dark, box(20, 58, 76, 70)]] })
        s.disc(48, 54, 9.5, CREAM, 4.5)
        s.add(fill(dot(48, 54, 5), SKY.dark), fill(dot(46.4, 52.4, 1.8), CREAM))
    },
    ueberladen(s) {
        // Gauge at the limit, the overload above it
        const arc = (r, a, b) => { const p = v => at(48 + r * Math.cos(v * Math.PI / 180), 62 + r * Math.sin(v * Math.PI / 180)); return [p(a), p(b)] }
        const ringPart = (a, b, color) => { const [o1, o2] = arc(38, a, b), [i1, i2] = arc(22, a, b); s.add(fill(`M${o1}A38 38 0 0 1 ${o2}L${i2}A22 22 0 0 0 ${i1}Z`, color)) }
        s.under('M8 74L8 62A40 40 0 0 1 88 62L88 74Q88 80 82 80L14 80Q8 80 8 74Z')
        s.add(fill('M8 74L8 62A40 40 0 0 1 88 62L88 74Q88 80 82 80L14 80Q8 80 8 74Z', CREAM))
        ringPart(180, 240, OLIVE.light); ringPart(240, 300, FLAME.base); ringPart(300, 360, RED.base)
        s.add(line(`M${arc(22, 240, 300)[0]}L${arc(38, 240, 300)[0]}M${arc(22, 240, 300)[1]}L${arc(38, 240, 300)[1]}M26 62A22 22 0 0 1 70 62`, 4))
        s.add(line('M8 74L8 62A40 40 0 0 1 88 62L88 74Q88 80 82 80L14 80Q8 80 8 74Z', 5.5), line('M48 64L78 46', 7), fill(dot(48, 64, 7), INK))
        bolt(s, 22, 26, .8)
        s.trace('M75 14L79 8M84 24L90 20', 5)
    }
}
