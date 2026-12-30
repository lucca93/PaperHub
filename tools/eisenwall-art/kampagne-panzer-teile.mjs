// Components that sit on a vehicle's anchors. Each part stands on the origin: x forwards, y upwards negative,
// (0, 0) = centre of the bottom edge of its box from BOXES. Barrels: 136 × 32, pivot (0, 16), the first 40 lie in the turret.
// At 144 pixels vehicle width one unit is half a pixel: shapes below 8 units vanish there.
import { sheet, reseed, fill, line, both, seg, lines, box, dot, dots, outline, shift, INK, PAINT as p, STEEL, BRASS, CANVAS, GLASS, GLOW, LAMP, RED, WARN, EMBER, CREAM } from './kampagne-panzer-tusche.mjs'

export const BOXES = {
    kanone: [136, 32], neben: [64, 34], motor: [52, 40], ziel: [34, 36], lager: [44, 38], tank: [48, 30],
    nebel: [38, 28], aktiv: [36, 36], schild: [36, 36], loescher: [30, 30],
    funk: [28, 60], kran: [74, 58], drohne: [56, 36], spaten: [36, 62], batterie: [46, 26], ersatz: [48, 24], stuetzen: [36, 60]
}

const turn = (pts, deg, cx = 0, cy = 0) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
    return pts.map(q => [cx + (q[0] - cx) * c - (q[1] - cy) * s, cy + (q[0] - cx) * s + (q[1] - cy) * c, ...q.slice(2)])
}
// Cylinder from (x0) to (x1) with light on top and shadow below
export function tube(s, x0, x1, h, o = {}) {
    const cy = o.y || 16, tone = o.tone || STEEL
    s.plate([[x0, cy - h], [x1, cy - h + (o.taper || 0)], [x1, cy + h - (o.taper || 0)], [x0, cy + h]], tone.base, {
        r: o.r === undefined ? 1 : o.r, w: o.w || 5, amp: .3,
        facets: [[tone.light, box(-5, cy - h - 2, 145, cy - h * .25)], [tone.dark, box(-5, cy + h * .4, 145, cy + h + 2)]] })
}

const DRAW = {
    kanone: {
        kurz(s) {           // Stubby barrel with a thick sleeve
            tube(s, 0, 96, 8.5); tube(s, 0, 62, 12, { tone: p, r: 2 }); tube(s, 88, 103, 11.5, { r: 2 })
            s.add(line('M70 8L70 24', 4))
            s.fine(line('M92 6L92 26M98 6L98 26M20 5.500L56 5.500', 1.6), fill(dots([[50, 10], [50, 22], [56, 16]], 1.6), INK))
        },
        lang(s) {           // slender barrel with fume extractor and muzzle brake
            tube(s, 0, 128, 6, { taper: .5 }); tube(s, 0, 58, 10, { tone: p }); tube(s, 76, 98, 10.5, { r: 5 }); tube(s, 116, 134, 10, { r: 2 })
            s.add(line('M125.500 8L125.500 24', 4))
            s.fine(line('M81 7L81 25M93 7L93 25M103 12L112 12M62 12L72 12', 1.5), fill(dots([[50, 11], [50, 21]], 1.6), INK))
        },
        schwer(s) {         // thick barrel, large multi-chamber brake
            tube(s, 0, 112, 10); tube(s, 0, 62, 13.5, { tone: p }); tube(s, 80, 89, 13, { r: 2 }); tube(s, 102, 134, 14.5, { r: 3 })
            s.add(line('M112.500 5L112.500 27M123.500 5L123.500 27', 5))
            s.fine(line('M66 10L78 10M91 10L100 10M107 6L107 26M118 6L118 26M129 6L129 26', 1.5), fill(dots([[54, 8], [54, 24], [46, 8], [46, 24]], 1.7), INK))
        },
        haubitze(s) {       // short, wide barrel with recuperator underneath
            tube(s, 0, 74, 5.5, { y: 27, tone: { light: STEEL.base, base: STEEL.dark, dark: STEEL.dark }, r: 3 })
            tube(s, 0, 104, 12, { y: 12 }); tube(s, 54, 66, 15, { y: 14, r: 2, tone: p }); tube(s, 96, 118, 15, { y: 12, r: 3 })
            s.add(fill(dots([[104, 12], [111.5, 12]], 3), INK))
            s.fine(line('M70 4L92 4M70 20L92 20M12 4L48 4', 1.5), fill(dots([[60, 4], [60, 24]], 1.7), INK))
        },
        zwilling(s) {       // two barrels one above the other, staggered
            tube(s, 0, 118, 5, { y: 8 }); tube(s, 0, 126, 5, { y: 25 }); tube(s, 0, 56, 16, { tone: p, r: 2 }); tube(s, 84, 93, 15.5, { r: 2 })
            tube(s, 110, 124, 7.5, { y: 8, r: 2 }); tube(s, 118, 132, 7.5, { y: 25, r: 2 })
            s.fine(line('M8 16L50 16M62 6L80 6M62 23L80 23', 1.5), fill(dots([[48, 7], [48, 25], [88.5, 16]], 1.7), INK))
        },
        spule(s) {          // rails with a glowing core and coil rings
            s.plate(box(0, 6, 124, 26), GLOW, { w: 5, amp: .2, r: 1, facets: [[CREAM, box(0, 13, 140, 19)]] })
            tube(s, 40, 132, 3.2, { y: 5, w: 4.5 }); tube(s, 40, 132, 3.2, { y: 27, w: 4.5 })
            tube(s, 0, 50, 13.5, { tone: p, r: 2 })
            for (const x of [58, 78, 98, 118]) tube(s, x, x + 10, 15, { r: 3, tone: { light: BRASS.light, base: BRASS.base, dark: BRASS.dark } })
            s.fine(line('M10 7L44 7M10 25L44 25', 1.5), fill(dots([[42, 11], [42, 21]], 1.7), INK))
        }
    },
    neben: {
        mg(s) {             // machine gun on a ring mount with shield
            s.plate([[-13, 0], [-10, -9], [9, -9], [12, 0]], STEEL.dark, { r: 2, w: 4.5, amp: .3 })
            s.add(line(seg([-1, -7], [-1, -15]), 9))
            s.plate(box(-28, -21, -13, -8), CANVAS.base, { r: 2, w: 4.5, amp: .3, facets: [[CANVAS.light, box(-30, -23, -10, -17)]] })
            s.pipe(seg([12, -18], [31, -19]), 3.6, STEEL.light)
            s.plate([[-15, -24], [13, -24], [14, -13], [-13, -12]], STEEL.base, { r: 2, w: 4.5, amp: .3, facets: [[STEEL.light, box(-20, -28, 20, -19.5)]] })
            s.plate([[3, -33], [10, -31], [15, -10], [6, -10]], 'plain', { r: 2, w: 4.5, amp: .3, facets: [[p.light, [[0, -36], [6, -36], [10, -8], [2, -8]]]] })
            s.fine(line(lines([[[20, -21], [20, -16]], [[24, -21.5], [24, -16.5]], [[28, -21.5], [28, -16.5]], [[-26, -13], [-15, -13]], [[-11, -20], [1, -20]]]), 1.4))
        },
        werfer(s) {         // grenade launcher, six tubes in a block
            s.plate([[-20, 0], [-14, -10], [8, -10], [14, 0]], STEEL.dark, { r: 2, w: 4.5, amp: .3 })
            const r = q => turn(q, -24, 0, -18)
            s.plate(r(box(-24, -29, 18, -7)), 'plain', { r: 2, w: 5, amp: .3, facets: [[p.light, r(box(-26, -32, 26, -23))], [p.dark, r(box(-26, -12, 26, -4))]] })
            s.add(line(lines([r([[-20, -21.8], [14, -21.8]]), r([[-20, -14.2], [14, -14.2]])]), 3))
            s.plate(r(box(15, -31, 24, -5)), STEEL.base, { r: 2, w: 4.5, amp: .3 })
            s.add(fill(dots(r([[19.5, -26], [19.5, -18], [19.5, -10]]), 3), INK))
            s.fine(line(lines([r([[-14, -28], [-14, -8]]), r([[4, -28], [4, -8]])]), 1.4))
        },
        flamme(s) {         // fuel bottle, hose, nozzle with pilot flame
            s.plate([[-29, -3], [-31, -13], [-27, -21], [-8, -21], [-4, -13], [-7, -3]], RED, { r: 5, w: 4.5, amp: .3, facets: [[EMBER, box(-35, -25, 0, -15)]] })
            s.add(line(seg([-19, -21], [-19, -4]), 4), line('M-6 -14Q0 -28 8 -20', 5.5))
            s.plate([[-4, 0], [0, -11], [12, -11], [15, 0]], STEEL.dark, { r: 2, w: 4.5, amp: .3 })
            s.plate([[-2, -22], [18, -21], [28, -25], [28, -9], [18, -13], [-2, -12]], STEEL.base, { r: 1, w: 4.5, amp: .3, facets: [[STEEL.light, box(-5, -28, 32, -18)]] })
            s.add(fill('M29 -23Q33 -30 41 -27Q37 -23 42 -17Q36 -10 29 -11Z', INK), fill('M31 -20Q34 -25 38 -24Q35 -20 38 -17Q34 -13 31 -14Z', WARN))
            s.fine(line(lines([[[4, -20], [4, -13]], [[10, -20], [10, -13]], [[-27, -9], [-9, -9]]]), 1.4))
        },
        rakete(s) {         // launch rail with two rockets
            s.plate([[-16, 0], [-9, -13], [6, -13], [12, 0]], STEEL.dark, { r: 2, w: 4.5, amp: .3 })
            const r = q => turn(q, -14, 0, -18)
            for (const y of [-12, -26]) {
                s.plate(r([[-31, y - 7], [-23, y - 4], [-23, y + 4], [-31, y + 7]]), RED, { w: 4, amp: 0 })
                s.plate(r([[-26, y - 4.6], [20, y - 4.6], [32, y, 2], [20, y + 4.6], [-26, y + 4.6]]), CREAM, { w: 4.5, amp: .2, facets: [[RED, r(box(15, y - 9, 36, y + 9))]] })
            }
            s.add(line(lines([r([[-12, -32], [-12, -6]]), r([[6, -32], [6, -6]])]), 5))
            s.fine(line(lines([r([[-4, -28], [2, -28]]), r([[-4, -14], [2, -14]])]), 1.4))
        }
    },
    motor: {
        diesel(s) {         // cover with slots, one exhaust pipe with flap
            s.pipe('M10 -12L10 -29Q10 -35 3 -35L-1 -35', 6, STEEL.dark, STEEL.base)
            s.plate([[-25, 0], [-24, -13], [-17, -19], [18, -19], [25, -12], [25, 0]], p.base, { r: 2, facets: [[p.light, box(-30, -24, 30, -13)], [p.dark, box(-30, -5, 30, 4)]] })
            s.add(line(lines([-14, -5, 4, 13].map(x => [[x + 1.5, -13], [x - 1, -4]])), 4.2))
            s.fine(line(lines([[[-20, -16], [17, -16]], [[6, -22], [14, -22]], [[6, -26], [14, -26]]]), 1.4), fill(dots([[-20, -10], [21, -9]], 1.5), INK))
        },
        doppelauspuff(s) {  // two tall chimneys with heat shield
            for (const x of [-12, 8]) {
                s.plate([[x - 7, -8], [x - 7, -34], [x + 4, -40], [x + 7, -37], [x + 7, -8]], STEEL.base, { r: 1, w: 4.5, amp: .2, facets: [[STEEL.light, box(x - 9, -42, x - 2, 0)], [STEEL.dark, box(x + 3, -42, x + 9, 0)]] })
                s.add(line(lines([[[x - 4, -26], [x + 4, -26]], [[x - 4, -19], [x + 4, -19]]]), 3.6))
                s.fine(line(lines([[[x - 7, -31], [x + 7, -31]], [[x - 7, -13], [x + 7, -13]]]), 1.4))
            }
            s.plate([[-25, 0], [-23, -11], [22, -11], [25, 0]], p.base, { r: 3, facets: [[p.light, box(-30, -14, 30, -7)]] })
            s.fine(fill(dots([[-18, -4], [-6, -4], [6, -4], [18, -4]], 1.6), INK))
        },
        turbine(s) {        // lying turbine, intake to the rear
            s.plate([[-10, -34, 3], [12, -32, 4], [26, -22, 2], [26, -12, 2], [12, -3, 4], [-10, -1, 3]], STEEL.base, { amp: .3, facets: [[STEEL.light, box(-15, -40, 30, -23)], [STEEL.dark, box(-15, -10, 30, 2)]] })
            s.add(line(lines([[[3, -32], [3, -3]], [[14, -30], [14, -5]]]), 3.6))
            s.disc(-10, -17.5, 16.5, p.plain, 5).disc(-10, -17.5, 11, INK, 0, true)
            let blades = ''
            for (let i = 0; i < 7; ++i) { const a = i / 7 * 2 * Math.PI; blades += seg([-10 + 3 * Math.cos(a), -17.5 + 3 * Math.sin(a)], [-10 + 9.5 * Math.cos(a + .45), -17.5 + 9.5 * Math.sin(a + .45)]) }
            s.add(line(blades, 2.8, STEEL.light), fill(dot(-10, -17.5, 3.4), STEEL.light))
            s.fine(line(lines([[[7, -28], [7, -7]], [[19, -26], [19, -9]]]), 1.4))
        },
        reaktor(s) {        // glowing core between collars and coils
            s.plate(box(-11, -33, 11, -6), GLOW, { w: 5, amp: .2, facets: [[CREAM, box(-4, -40, 3, 0)]] })
            s.add(line(lines([[[-10, -25], [10, -25]], [[-10, -15], [10, -15]]]), 3))
            s.plate(box(-15, -40, 15, -31), STEEL.dark, { r: 3, w: 4.5, amp: .2, facets: [[STEEL.base, box(-20, -45, 20, -36)]] })
            for (const x of [-20, 20]) {
                s.plate(box(x - 5, -26, x + 5, -4), BRASS.base, { r: 3, w: 4.5, amp: .2, facets: [[BRASS.light, box(x - 7, -30, x - 1, 0)]] })
                s.add(line(lines([-20, -14, -8].map(y => [[x - 4, y], [x + 4, y]])), 2.6))
            }
            s.plate([[-26, 0], [-24, -9], [24, -9], [26, 0]], p.dark, { r: 2, w: 5, amp: .3 })
            s.fine(fill(dots([[-10, -35.5], [0, -35.5], [10, -35.5], [-16, -4.5], [0, -4.5], [16, -4.5]], 1.5), CREAM))
        }
    },
    ziel: {
        visier(s) {         // flat periscope
            s.plate([[-14, 0], [-12, -13, 2], [8, -14, 3], [15, -4], [15, 0]], p.plain, { r: 1, w: 4.5, amp: .3, facets: [[p.light, box(-20, -18, 20, -9)]] })
            s.plate([[1, -11], [8, -11], [12, -4], [1, -4]], GLASS, { r: 1, w: 3.6, amp: 0, inner: true })
            s.fine(line(seg([-9, -5], [-3, -5]), 1.4))
        },
        periskop(s) {       // tall mast with angled head
            s.plate(box(-8, -7, 8, 0), STEEL.dark, { r: 2, w: 4.5, amp: .2 })
            s.plate(box(-4, -29, 4, -5), STEEL.base, { w: 4.5, amp: .2, facets: [[STEEL.light, box(-6, -32, -.5, 0)]] })
            s.plate([[-7, -36], [12, -36], [15, -25], [-7, -24]], p.plain, { r: 2, w: 4.5, amp: .2, facets: [[p.light, box(-10, -40, 20, -32)]] })
            s.plate([[7, -33], [11, -33], [13, -27], [7, -27]], GLASS, { w: 3, amp: 0, inner: true })
            s.fine(line(lines([[[-4, -20], [4, -20]], [[-4, -14], [4, -14]]]), 1.4))
        },
        optik(s) {          // wide head with a large lens
            s.plate(box(-9, -8, 9, 0), STEEL.dark, { r: 1, w: 4.5, amp: .2 })
            s.plate([[-17, -29, 4], [12, -31, 4], [17, -26, 4], [17, -8, 4], [-15, -7, 4]], p.plain, { w: 5, amp: .3, facets: [[p.light, box(-20, -35, 20, -24)], [p.dark, box(-20, -12, 20, 0)]] })
            s.disc(6, -18.5, 9, STEEL.dark, 4, true).disc(6, -18.5, 5.6, GLASS, 0, true)
            s.add(line('M3 -20Q4 -23 7 -23', 2.2, CREAM), fill(dot(-9, -19, 3.6), INK))
            s.fine(line(seg([-14, -13], [-6, -13]), 1.4), fill(dots([[-13, -25], [13, -28]], 1.3), INK))
        },
        radar(s) {          // dish on a mast
            s.plate(box(-9, -7, 7, 0), STEEL.dark, { r: 2, w: 4.5, amp: .2 })
            s.add(line(seg([-2, -5], [-4, -18]), 7), line(seg([14, -31], [-2, -20]), 4))
            s.plate([[-9, -37, 2], [-17, -26, 9], [-14, -13, 9], [0, -6, 3], [3, -9, 2], [-5, -34, 2]], STEEL.light, { w: 4.5, amp: .2, facets: [[STEEL.base, [[-20, -40], [-12, -34], [-8, -16], [6, -4], [-20, -2]]]] })
            s.disc(14, -31, 3.6, RED, 3.4)
            s.fine(line('M-13 -27Q-10 -16 -2 -10', 1.4))
        }
    },
    lager: {
        kiste(s) {          // stowage box with straps
            s.plate([[-21, -31], [21, -33], [21, 0], [-17, 0]], CANVAS.base, { r: 4, facets: [[CANVAS.light, box(-30, -40, 30, -23)], [CANVAS.dark, box(-30, -8, 30, 4)]] })
            s.add(line(lines([[[-8, -31], [-6, -1]], [[8, -32], [9, -1]]]), 4.2))
            s.fine(line(lines([[[-19, -20], [20, -21]], [[-10, -18], [-5, -18]], [[6, -19], [11, -19]]]), 1.4))
        },
        magazin(s) {        // open rack with upright shells
            for (const x of [-14, -1, 12]) {
                s.plate([[x - 5, -3], [x - 5, -27], [x, -38, 2], [x + 5, -27], [x + 5, -3]], BRASS.base, { w: 4, amp: 0, facets: [[RED, box(x - 8, -42, x + 8, -26)], [BRASS.light, box(x - 8, -26, x - 1.5, 0)]] })
            }
            s.plate([[-22, -17], [21, -18], [21, 0], [-19, 0]], STEEL.base, { r: 2, w: 5, facets: [[STEEL.light, box(-30, -22, 30, -12)], [STEEL.dark, box(-30, -5, 30, 4)]] })
            s.fine(fill(dots([[-17, -9], [-6, -9], [5, -9], [16, -9]], 1.7), INK), line(seg([-20, -4], [20, -4]), 1.4))
        },
        trommel(s) {        // round drum magazine
            s.plate(box(8, -28, 22, -8), STEEL.dark, { r: 1, w: 5, amp: .3 })
            s.disc(-2, -19, 18, STEEL.base, 5).disc(-2, -19, 13, INK, 0, true)
            const round = []
            for (let i = 0; i < 6; ++i) round.push([-2 + 8.4 * Math.cos(i / 3 * Math.PI), -19 + 8.4 * Math.sin(i / 3 * Math.PI)])
            s.add(fill(dots(round, 3.7), BRASS.base), fill(dot(-2, -19, 3), STEEL.light))
            s.fine(line(dot(-2, -19, 15.6), 1.3))
        }
    },
    tank: {
        intern(s) {         // only lid and filler neck
            s.plate([[-17, 0], [-15, -8], [15, -8], [17, 0]], p.plain, { r: 2, w: 4.5, amp: .3, facets: [[p.light, box(-20, -12, 20, -5)]] })
            s.plate(box(-7, -14, 5, -8), STEEL.base, { r: 2, w: 4.5, amp: .2 })
            s.fine(fill(dots([[-12, -3.5], [11, -3.5]], 1.5), INK))
        },
        faesser(s) {        // two barrels crosswise
            for (const x of [-13, 12]) {
                s.disc(x, -13, 12.6, RED, 5)
                s.add(fill(`M${x - 10} -13A10 10 0 0 1 ${x + 10} -13Z`, EMBER), line(dot(x, -13, 7.6), 2.8), fill(dot(x + 1, -18, 2.4), INK))
                s.fine(line(seg([x - 6, -13], [x + 6, -13]), 1.4))
            }
            s.add(line(lines([[[-26, -1], [25, -1]], [[-.5, -20], [-.5, -1]]]), 5))
        },
        panzertank(s) {     // angular container with warning stripes
            s.plate([[-23, -4], [-23, -20], [-16, -28], [16, -28], [23, -20], [23, -4], [17, 0], [-17, 0]], p.base, { r: 1, facets: [[p.light, box(-30, -32, 30, -21)], [p.dark, box(-30, -6, 30, 4)]] })
            s.plate(box(-15, -19, 15, -9), WARN, { w: 3.6, amp: 0, inner: true })
            s.add(line(lines([[[-10, -10], [-5, -18]], [[-1, -10], [4, -18]], [[8, -10], [13, -18]]]), 4))
            s.fine(fill(dots([[-19, -17], [19, -17], [-19, -7], [19, -7]], 1.6), INK), line(seg([-15, -24.5], [15, -24.5]), 1.4))
        }
    },
    schutz: {
        nebel(s) {          // three thick cups in a fan
            for (const [i, a] of [[0, -72], [1, -44], [2, -16]]) {
                const x = -10 + i * 9, y = -7, q = turn(box(x, y - 5, x + 20, y + 5), a, x, y)
                s.plate(q, STEEL.dark, { r: 1, w: 4, amp: 0, facets: [[CANVAS.light, turn(box(x + 12, y - 9, x + 24, y + 9), a, x, y)]] })
            }
            s.plate([[-19, 0], [-17, -9], [14, -7], [16, 0]], p.plain, { r: 3, w: 4.5, amp: .2 })
        },
        aktiv(s) {          // search panel with two interceptor tubes
            s.pipe(seg([2, -26], [16, -33]), 5, STEEL.light).pipe(seg([3, -16], [18, -20]), 5, STEEL.light)
            s.add(line(seg([-4, 0], [-4, -10]), 9))
            s.plate([[-17, -31], [5, -34], [7, -7], [-15, -6]], CREAM, { r: 3, w: 5, amp: .2, facets: [['ceramicD', box(-20, -14, 20, 0)]] })
            s.add(line(lines([[[-10, -29], [-8, -9]], [[-2, -30], [0, -9]], [[-15, -23], [5, -25]], [[-14, -15], [5, -16]]]), 2.8))
        },
        schild(s) {         // field ring with clamps
            s.disc(0, -18, 16, GLOW, 5).add(line(dot(0, -18, 10.5), 3.4), fill(dot(0, -18, 7), CREAM), fill(dot(0, -18, 3), INK))
            for (const a of [35, 145, 270]) s.plate(turn(box(11, -22.5, 20, -13.5), a, 0, -18), STEEL.base, { r: 1, w: 4, amp: 0 })
            s.fine(line(dot(0, -18, 13.2), 1.2))
        },
        loescher(s) {       // two red bottles
            for (const x of [-7, 8]) {
                s.plate([[x - 6, 0, 2], [x - 6, -20, 5], [x + 6, -20, 5], [x + 6, 0, 2]], RED, { w: 4.5, amp: 0, facets: [[EMBER, box(x - 8, -24, x - 1.5, 0)]] })
                s.add(line(seg([x, -21], [x, -26]), 5), line(seg([x - 3, -26], [x + 5, -26]), 4))
            }
            s.add(line(seg([-14, -9], [15, -9]), 7), line(seg([-13, -9], [14, -9]), 2.6, STEEL.light))
        }
    },
    modul: {
        funk(s) {           // radio box with whip antenna and frame
            s.add(line('M4 -12Q3 -36 -5 -55', 4.5), fill(dot(-5, -56, 4.5), INK))
            s.add(line('M-5 -14L-13 -27L-5 -40L3 -27L-5 -14', 4))
            s.plate([[-12, 0], [-12, -13], [11, -14], [12, 0]], STEEL.base, { r: 2, w: 4.5, amp: .3, facets: [[STEEL.light, box(-20, -18, 20, -9)]] })
            s.add(fill(dot(-5, -6, 2.6), RED), line(lines([[[2, -9], [8, -9]], [[2, -5], [8, -5]]]), 2.4))
        },
        kran(s) {           // jib with hook
            s.add(line(seg([27, -44], [27, -27]), 3.4), line('M27 -27Q32 -22 28 -18Q24 -16 22 -20', 4))
            s.plate([[-26, -10], [-20, -18], [29, -54, 3], [34, -47, 3], [-14, -7]], WARN, { r: 1, w: 4.5, amp: .3, facets: [[BRASS.light, [[-30, -12], [-24, -22], [30, -60], [34, -53], [-18, -13]]]] })
            s.add(line(lines([[[-10, -16], [-4, -23]], [[1, -24], [8, -31]], [[13, -32], [19, -40]]]), 3))
            s.pipe(seg([-4, -7], [6, -26]), 4, STEEL.light)
            s.plate([[-34, 0], [-32, -11], [-12, -13], [2, -9], [4, 0]], p.plain, { r: 2, w: 5, amp: .3, facets: [[p.light, box(-40, -16, 10, -7)]] })
            s.disc(-19, -10, 5, STEEL.light, 4)
        },
        drohne(s) {         // flying drone on a landing pad
            s.add(line(lines([[[-19, -25], [-19, -17]], [[19, -25], [19, -17]], [[-9, -6], [-12, -14]], [[9, -6], [12, -14]]]), 4))
            s.plate([[-22, -20], [22, -20], [18, -14], [-18, -14]], STEEL.base, { r: 2, w: 4.5, amp: .2 })
            s.plate([[-10, -24, 4], [10, -24, 4], [12, -12, 4], [-12, -12, 4]], WARN, { w: 4.5, amp: .2, facets: [[BRASS.light, box(-20, -28, 20, -19)]] })
            s.add(line(lines([[[-29, -28], [-9, -28]], [[9, -28], [29, -28]]]), 6), line(lines([[[-28, -28], [-10, -28]], [[10, -28], [28, -28]]]), 2, STEEL.light), fill(dot(5, -16, 3), INK))
            s.plate([[-24, 0], [-21, -6], [21, -6], [24, 0]], p.plain, { r: 1, w: 4.5, amp: .2 })
        },
        spaten(s) {         // dozer blade
            s.pipe(seg([-17, -36], [6, -22]), 6, STEEL.dark, STEEL.base)
            s.plate([[2, -48, 2], [11, -46, 3], [6, -26, 12], [9, -10, 6], [18, 0, 1], [7, 0, 2], [-3, -12, 6], [-4, -30, 10]], STEEL.base, { w: 5, amp: .3, facets: [[STEEL.light, box(-10, -52, 20, -33)], [WARN, box(-10, -14, 24, 4)]] })
            s.fine(line('M4 -44Q-1 -28 3 -14', 1.4), fill(dots([[-10, -32], [-2, -27]], 1.6), INK))
        },
        batterie(s) {       // cell block with lightning bolt
            for (const x of [-15, -5, 5, 15]) s.plate(box(x - 3, -25, x + 3, -16), BRASS.base, { w: 4, amp: 0 })
            s.plate([[-22, 0], [-22, -19], [22, -19], [22, 0]], STEEL.dark, { r: 3, w: 5, amp: .3, facets: [[STEEL.base, box(-30, -24, 30, -13)]] })
            s.add(fill('M3 -17L-7 -8L-1 -8L-4 -1L7 -11L1 -11Z', WARN))
            s.fine(line(lines([[[-15, -10], [-15, -3]], [[15, -10], [15, -3]], [[-11, -10], [-11, -3]], [[11, -10], [11, -3]]]), 1.4, STEEL.light))
        },
        ersatz(s) {         // track links as spares
            for (const x of [-16, 0, 16]) {
                s.plate([[x - 7, -1], [x - 7, -22], [x + 7, -22], [x + 7, -1]], STEEL.base, { r: 2, w: 4.5, amp: .2, facets: [[STEEL.light, box(x - 9, -26, x + 9, -15)], [STEEL.dark, box(x - 9, -7, x + 9, 2)]] })
                s.add(line(seg([x - 4, -11.5], [x + 4, -11.5]), 4))
            }
        },
        stuetzen(s) {       // extended strut with foot
            s.plate(box(-7, -52, 7, -10), STEEL.base, { r: 2, w: 4.5, amp: .2, facets: [[STEEL.light, box(-12, -60, -1, 0)]] })
            s.plate(box(-9.5, -56, 9.5, -31), WARN, { r: 2, w: 4.5, amp: .2, facets: [[BRASS.light, box(-14, -60, -2, 0)]] })
            s.plate([[-18, 0], [-15, -12], [15, -12], [18, 0]], p.plain, { r: 2, w: 5, amp: .2, facets: [[p.light, box(-20, -15, 20, -7)]] })
            s.add(fill(dots([[0, -50], [0, -38]], 2.8), INK))
        }
    }
}

export const LOOKS = {}
export function mounts() {
    const out = {}
    for (const slot of Object.keys(DRAW)) {
        out[slot] = {}
        LOOKS[slot] = Object.keys(DRAW[slot])
        for (const id of LOOKS[slot]) {
            reseed(slot + id)
            const s = sheet().slot(slot)
            DRAW[slot][id](s)
            out[slot][id] = { ops: s.ops, shell: slot === 'kanone' ? '' : s.shell() }
        }
    }
    return out
}
