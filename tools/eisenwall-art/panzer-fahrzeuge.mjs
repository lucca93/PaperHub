// The four vehicles, their barrels and the wreck. Size 288 × 176, facing right, ground = bottom edge, turret centre (144, 64).
import { INK, CREAM, STEEL, BRASS, CANVAS, TRACK, reseed, sheet, belt, box, both, fill, line, dot, dots, outline, hatch, clip, flat, poly, n, at } from './panzer-tusche.mjs'

export const COLORS = {
    rot: { light: '#FF8A6B', base: '#E8371F', dark: '#A31A10' },
    blau: { light: '#7CC4F7', base: '#2C88DF', dark: '#134F96' },
    gruen: { light: '#9BE07F', base: '#3FAE48', dark: '#1B7031' },
    gelb: { light: '#FFEE94', base: '#FFC814', dark: '#D18A00' },
    violett: { light: '#D3A9F5', base: '#9A58D6', dark: '#61309C' },
    grau: { light: '#EDF1F3', base: '#A8B3BA', dark: '#66747E' }
}
export const TYPES = ['luchs', 'keiler', 'wisent', 'kranich']
const PIVOT = [144, 64]

// Emblem per colour so that the tanks also differ in greyscale. Mirrored, freely invented.
function mark(color, x, y, s) {
    const bar = (cx, w) => poly(box(cx - w / 2, y - s, cx + w / 2, y + s))
    const shapes = {
        rot: () => bar(x, s * .8),
        blau: () => bar(x - s * .55, s * .62) + bar(x + s * .55, s * .62),
        gruen: () => poly([[x - s, y + s * .2], [x, y - s], [x + s, y + s * .2], [x + s, y + s], [x, y - s * .15], [x - s, y + s]]),
        gelb: () => poly([[x, y - s * 1.1], [x + s, y], [x, y + s * 1.1], [x - s, y]]),
        violett: () => poly([[x - s, y - s * .85], [x + s, y - s * .85], [x, y + s]]),
        grau: () => poly(box(x - s, y - s * .85, x + s, y - s * .2)) + poly(box(x - s, y + s * .25, x + s, y + s * .9))
    }
    return `<path d="${shapes[color]()}" fill="${color === 'gelb' || color === 'grau' ? INK : CREAM}"/>`
}

// Road wheels [x, y, r], merged into one path per layer
function wheels(p, list, bolts = 5) {
    let tyre = '', rim = '', bolt = '', hub = '', shine = ''
    for (const [x, y, r] of list) {
        const m = r * .7
        tyre += dot(x, y, r); rim += dot(x, y, m); hub += dot(x, y, r * .3)
        for (let i = 0; i < bolts; ++i) { const a = (i / bolts + .05) * 2 * Math.PI; bolt += dot(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .085) }
        shine += `M${at(x - m * .82, y - m * .1)}A${n(m * .83)} ${n(m * .83)} 0 0 1 ${at(x + m * .1, y - m * .82)}`
    }
    const r = list[Math.floor(list.length / 2)][2]
    return fill(tyre, INK) + fill(rim, p.base) + line(shine, n(r * .2), p.light) + fill(bolt, INK) + both(hub, STEEL.light, n(r * .15))
}

function tracks(s, p, list, t, step) {
    const b = belt(list, t, step)
    s.under(b.outer)
    s.add(both(b.outer, TRACK.belt, 5), line(b.ticks, 3.6), both(b.inner, TRACK.gap, 4), wheels(p, list.map(w => [w[0], w[1], w[2] - 1])))
}

function trunnion(s, p, r) {
    const [x, y] = PIVOT, ring = []
    for (let i = 0; i < 6; ++i) ring.push([x + r * .56 * Math.cos((i + .5) / 3 * Math.PI), y + r * .56 * Math.sin((i + .5) / 3 * Math.PI)])
    s.disc(x, y, r, p.dark, 5, true)
    s.add(fill(`M${at(x - r + 2, y)}A${n(r - 2)} ${n(r - 2)} 0 0 1 ${at(x + r - 2, y)}Z`, p.base), fill(dots(ring, r * .14), INK))
    s.add(`<circle cx="${x}" cy="${y}" r="${n(r * .2)}" fill="${STEEL.light}"/>`)
}

// Cylindrical projectile, tip at the top, for the Kranich's ready ammunition
function round(s, x, y, w, h, tip) {
    s.plate([[x - w / 2, y], [x - w / 2, y - h * .58], [x - w * .3, y - h * .86], [x, y - h, 2], [x + w * .3, y - h * .86], [x + w / 2, y - h * .58], [x + w / 2, y]], BRASS.base, {
        r: 1, w: 4, amp: .3, facets: [[tip, box(x - w, y - h, x + w, y - h * .56)], [BRASS.dark, box(x - w, y - h * .56, x - w * .12, y)]] })
}

const DRAW = {
    luchs(s, p, color) {
        tracks(s, p, [[52, 132, 13], [88, 143, 22], [138, 143, 22], [188, 143, 22], [228, 134, 13]], 8, 11)
        // Antenna with pennant, first: it sits behind the turret
        s.add(line('M116 56Q104 30 94 6', 4.5))
        s.plate([[94, 7], [62, 13], [98, 24]], p.base, { r: 1, w: 4, amp: .4 })
        // Wedge-shaped hull
        s.plate([[34, 114, 4], [50, 98, 6], [96, 93], [176, 91, 8], [272, 127, 5], [264, 137, 4], [226, 132], [206, 121], [44, 124, 4]], p.base, {
            r: 3,
            facets: [[p.light, [[60, 80], [176, 80], [290, 125], [262, 126], [172, 98], [30, 101], [20, 90]]], [p.dark, [[0, 113], [204, 111], [240, 128], [240, 150], [0, 150]]], [p.dark, box(0, 60, 50, 150)]],
            hatch: [[[[36, 98], [66, 98], [54, 124], [30, 124]], 118, 7, 2.5]]
        })
        s.add(line('M178 93L188 114L252 131', 4), line('M101 94L98 113', 4), fill(dots([[110, 108], [130, 108], [150, 108], [170, 108]], 2.7), INK))
        // Vent slits, lamp, towing hook
        s.add(line('M69 103L68 112M79 102L78 112M89 101L88 112', 4.5))
        s.plate([[214, 97], [229, 100], [231, 111], [216, 107]], '#FFFBE6', { r: 2, w: 4.5, amp: .3 })
        // Flat small turret
        s.plate([[108, 94, 3], [100, 78, 5], [118, 50, 7], [156, 47, 8], [196, 78, 5], [188, 94, 3]], p.base, {
            facets: [[p.light, [[100, 40], [162, 40], [206, 80], [184, 80], [154, 57], [90, 59]]], [p.dark, [[90, 85], [210, 83], [210, 100], [90, 100]]], [p.dark, [[90, 40], [116, 56], [114, 100], [90, 100]]]],
            hatch: [[[[96, 58], [124, 58], [120, 93], [96, 93]], 116, 7.5, 3]]
        })
        // Hatch with opened cover and periscope
        s.plate([[122, 49], [124, 39], [148, 38], [151, 48]], p.dark, { r: 2, w: 4.5 })
        s.plate([[121, 40], [108, 24], [114, 20], [128, 37]], p.light, { r: 2, w: 4.5, amp: .3 })
        s.add(mark(color, 170, 77, 9))
        trunnion(s, p, 11.5)
    },

    keiler(s, p, color) {
        tracks(s, p, [[33, 134, 14], [64, 148, 16], [103, 148, 16], [142, 148, 16], [181, 148, 16], [220, 148, 16], [254, 132, 13]], 9, 11)
        s.add(line('M104 48Q90 26 84 6', 4.5), fill(dot(84, 6, 5), INK))
        // Hull
        s.plate([[12, 114], [18, 95, 5], [58, 88], [206, 88, 5], [264, 108, 4], [268, 116]], p.base, {
            r: 2,
            facets: [[p.light, [[10, 84], [206, 84], [272, 107], [270, 118], [262, 118], [204, 97], [14, 97]]], [p.dark, box(0, 80, 26, 120)]],
            hatch: [[box(14, 97, 34, 116), 118, 7, 2]]
        })
        s.add(line('M206 90L214 114M80 90L78 113', 4), line('M42 98L41 109M53 97L52 109M64 97L63 109', 4.5), fill(dots([[92, 105], [112, 105], [176, 105], [196, 105]], 2.7), INK))
        // Lamp with guard bracket
        s.plate([[231, 91], [243, 91], [247, 97], [243, 105], [231, 103]], '#FFFBE6', { r: 3, w: 4.5, amp: .3 })
        // Mudguard with exhaust and tools
        s.plate([[4, 113, 3], [264, 112, 3], [284, 126, 4], [278, 135, 3], [262, 127], [30, 127], [8, 136, 3]], p.base, {
            facets: [[p.light, box(0, 108, 290, 117.5)], [p.dark, box(0, 122.5, 290, 140)]] })
        s.add(line('M84 120L150 120', 7), line('M86 120L138 120', 3, CANVAS.base), fill(poly([[146, 114], [164, 114], [168, 120], [164, 126], [146, 126]]), INK))
        s.plate([[6, 99], [28, 99], [28, 109], [6, 109]], STEEL.dark, { r: 3, w: 4.5, amp: .3, facets: [[STEEL.base, box(0, 90, 30, 103)]] })
        // Stowage box at the turret rear with rolled tarpaulin
        s.plate([[64, 62], [96, 60], [96, 84], [68, 84]], CANVAS.base, { r: 4, facets: [[CANVAS.light, box(50, 50, 100, 67)], [CANVAS.dark, box(50, 77, 100, 90)]] })
        s.add(line('M74 63L76 83M86 62L87 83', 4))
        // Round cast turret
        s.plate([[92, 91, 3], [84, 66, 10], [108, 38, 14], [170, 36, 14], [204, 62, 10], [206, 82, 5], [196, 91, 3]], p.base, {
            facets: [[p.light, [[90, 30], [180, 30], [214, 62], [196, 68], [166, 47], [112, 49], [94, 62], [80, 60]]], [p.dark, [[80, 81], [210, 79], [210, 100], [80, 100]]], [p.dark, [[80, 58], [100, 56], [103, 95], [80, 95]]]],
            hatch: [[[[84, 60], [112, 56], [116, 90], [84, 90]], 114, 7.5, 3]]
        })
        // Commander's cupola
        s.plate([[104, 39], [106, 25, 4], [138, 24, 4], [141, 37]], p.base, { r: 1, w: 4.5, facets: [[p.light, box(90, 20, 150, 29.5)], [p.dark, box(90, 20, 113, 45)]] })
        s.add(line('M119 33L132 32.5', 4.5), line('M112 22Q120 15 133 21', 4.5))
        s.plate([[156, 37], [158, 28], [170, 28], [172, 37]], STEEL.base, { r: 1, w: 4.5, amp: .3 })
        s.add(line('M170 47L184 55', 4.5), mark(color, 182, 70, 9.5), fill(dots([[118, 57], [118, 71]], 2.7), INK))
        trunnion(s, p, 14)
    },

    wisent(s, p, color) {
        tracks(s, p, [[27, 141, 12], [55, 152, 13], [90, 152, 13], [125, 152, 13], [160, 152, 13], [195, 152, 13], [230, 152, 13], [260, 140, 12]], 8, 10)
        s.add(line('M76 34Q70 18 70 5', 4.5), line('M88 32Q84 16 85 5', 4.5))
        // High hull
        s.plate([[4, 112], [8, 92, 5], [40, 83], [214, 82, 4], [268, 96, 5], [286, 114, 4], [280, 122]], p.base, {
            r: 2,
            facets: [[p.light, [[0, 78], [214, 78], [290, 98], [290, 112], [262, 104], [212, 91], [0, 93]]], [p.dark, box(0, 78, 18, 130)]],
            hatch: [[box(4, 92, 34, 112), 118, 7, 2]] })
        s.plate([[243, 81], [257, 83], [260, 91], [256, 98], [243, 95]], '#FFFBE6', { r: 3, w: 4.5, amp: .3 })
        // Skirts, five bolted plates
        const edges = [[6, 6], [60, 59], [114, 113], [168, 167], [222, 221], [280, 268]]
        for (let i = 0; i < 5; ++i) {
            const a = edges[i], b = edges[i + 1], rear = i === 0, front = i === 4
            s.plate([[a[0], 106], [b[0], 106, front ? 6 : 1], ...(front ? [[284, 122, 4]] : []), [b[1], 143], [a[1] + (rear ? 12 : 0), 143], ...(rear ? [[7, 130]] : [])], i % 2 ? p.light : p.base, {
                r: 1, facets: [[p.dark, box(0, 134, 290, 150)], ...(i % 2 ? [[p.base, box(0, 113, 290, 134)]] : [[p.light, box(0, 100, 290, 113)]])],
                hatch: rear ? [[box(0, 114, 30, 143), 118, 7.5, 3]] : [] })
            s.add(fill(dots(rear ? [[b[0] - 13, 123]] : [[a[0] + 13, 123], [b[0] - 13, 123]], 3.1), INK))
        }
        // Rear basket
        s.plate([[36, 46], [66, 44], [66, 78], [42, 78]], STEEL.dark, { r: 3, facets: [[CANVAS.base, box(30, 40, 70, 60)]] })
        s.add(line('M38 60L64 59M49 47L51 77', 4))
        // Large angular turret
        s.plate([[70, 90, 3], [54, 68, 4], [60, 37, 6], [84, 26, 5], [186, 24, 5], [222, 55, 5], [216, 82, 4], [204, 90, 3]], p.base, {
            facets: [[p.light, [[50, 20], [200, 20], [212, 34], [190, 38], [50, 42]]], [p.dark, [[50, 77], [240, 75], [240, 95], [50, 95]]], [p.dark, [[50, 30], [72, 28], [78, 95], [50, 95]]]],
            hatch: [[[[52, 40], [88, 36], [94, 88], [56, 88]], 114, 8, 3]]
        })
        // Additional armour at the front
        s.plate([[174, 30, 3], [190, 28, 3], [222, 55, 5], [216, 80, 4], [176, 84, 3]], p.base, {
            facets: [[p.light, [[170, 22], [194, 22], [230, 53], [202, 59], [170, 44]]], [p.dark, [[170, 73], [230, 70], [230, 90], [170, 90]]]] })
        s.add(fill(dots([[184, 41], [211, 57], [184, 76], [207, 74]], 3), INK))
        // Cupola, hatch, roof machine gun
        s.plate([[92, 26], [95, 14, 4], [130, 13, 4], [134, 25]], p.base, { r: 1, w: 4.5, facets: [[p.light, box(90, 10, 140, 18)], [p.dark, box(90, 10, 101, 30)]] })
        s.plate([[144, 25], [146, 18, 3], [172, 17, 3], [176, 24]], p.dark, { r: 1, w: 4.5 })
        s.add(line('M112 13L112 7M104 7L146 5', 6), fill(outline([[98, 3], [116, 2], [116, 11], [100, 11]], 1, 0), INK))
        // Smoke launchers
        s.add(mark(color, 104, 62, 12), line('M84 42L84 36L122 35L122 41', 4))
        s.add(fill(dots([[138, 37], [161, 37], [132, 83], [160, 82]], 3), INK))
        trunnion(s, p, 17)
    },

    kranich(s, p, color) {
        tracks(s, p, [[40, 145, 11], [66, 153, 12], [97, 153, 12], [128, 153, 12], [159, 153, 12], [190, 153, 12], [221, 153, 12], [246, 144, 11]], 8, 10)
        // Ready ammunition on the rear deck
        for (const x of [36, 53, 70]) round(s, x, 100, 15, 40, STEEL.light)
        s.plate([[24, 87], [84, 86], [84, 110], [24, 110]], p.base, { r: 2, facets: [[p.light, box(20, 80, 90, 92)], [p.dark, box(20, 80, 34, 112)]] })
        s.add(mark(color, 56, 99, 8.5))
        // Elevation arc behind the carriage
        const gear = []
        for (let i = 0; i < 16; ++i) for (const [f, r] of [[-.3, 33], [-.17, 41], [.17, 41], [.3, 33]]) { const a = (i + f) / 16 * 2 * Math.PI; gear.push([144 + r * Math.cos(a), 64 + r * Math.sin(a)]) }
        s.plate(gear, STEEL.base, { amp: 0, w: 4.5, facets: [[STEEL.light, [[90, 10], [190, 10], [90, 90]]]] })
        s.add(`<circle cx="144" cy="64" r="24" fill="${STEEL.dark}" stroke="${INK}" stroke-width="4"/>`)
        // Long low carriage with cab at the front
        s.plate([[6, 122], [8, 107, 4], [204, 105], [212, 82, 6], [246, 81, 6], [268, 101, 5], [282, 110, 5], [280, 128, 4], [12, 128, 4]], p.base, {
            r: 2,
            facets: [[p.light, [[0, 100], [204, 98], [206, 76], [250, 76], [262, 88], [212, 90], [208, 112], [0, 113]]], [p.light, [[258, 94], [290, 108], [290, 114], [250, 108]]], [p.dark, box(0, 120, 290, 132)]],
            hatch: [[box(24, 113, 86, 128), 118, 8, 2.5]] })
        s.plate([[222, 91], [243, 91], [256, 103], [222, 104]], '#BFE6F2', { r: 2, w: 4.5, inner: true, amp: .3 })
        s.add(line('M233 92L229 103', 3, '#FFFFFF'), line('M212 108L212 126', 4), fill(dots([[104, 117], [128, 117], [152, 117], [176, 117], [196, 117]], 2.8), INK))
        s.plate([[252, 98], [266, 100], [268, 109], [254, 109]], '#FFFBE6', { r: 3, w: 4.5, amp: .3, inner: true })
        // Side plate of the carriage with cut-out
        s.plate([[92, 108, 2], [120, 52, 9], [140, 38, 9], [156, 40, 9], [170, 56, 9], [194, 108, 2], [166, 108, 2], [153, 88, 8], [134, 88, 8], [122, 108, 2]], p.base, {
            facets: [[p.light, [[110, 60], [140, 34], [158, 34], [176, 56], [166, 58], [152, 48], [140, 48], [124, 64], [98, 112], [88, 108]]], [p.dark, [[150, 84], [172, 74], [200, 112], [160, 112]]]],
            hatch: [[[[150, 82], [176, 66], [200, 112], [160, 112]], 118, 7.5, 3]] })
        // Gun shield
        s.plate([[164, 24, 3], [177, 19, 3], [203, 84, 3], [191, 92, 3]], p.base, { facets: [[p.light, [[175, 12], [184, 12], [210, 84], [197, 88]]]] })
        s.add(fill(dots([[177, 40], [191, 75]], 2.8), INK))
        trunnion(s, p, 14)
        // Ground spade at the back and strut at the front
        s.plate([[4, 116], [18, 112], [26, 162], [12, 164]], STEEL.base, { r: 2, w: 4.5, facets: [[STEEL.dark, [[0, 110], [10, 110], [18, 170], [0, 170]]]] })
        s.plate([[2, 161, 3], [34, 160, 3], [37, 173, 2], [3, 173, 2]], p.dark, { w: 4.5, facets: [[p.base, box(0, 158, 40, 166)]] })
        s.plate([[262, 122], [276, 120], [278, 162], [265, 162]], STEEL.base, { r: 2, w: 4.5, facets: [[STEEL.light, box(271, 110, 290, 170)]] })
        s.plate([[252, 161, 3], [285, 160, 3], [286, 173, 2], [250, 173, 2]], p.dark, { w: 4.5, facets: [[p.base, box(240, 158, 290, 166)]] })
        s.disc(11, 117, 6, STEEL.light, 4.5).disc(269, 124, 6, STEEL.light, 4.5)
    }
}

export function tank(type, color) {
    reseed(type)
    const s = sheet(9)
    DRAW[type](s, COLORS[color], color)
    return s.done()
}

// Barrels: 136 × 32, pivot (0, 16). The first 40 units or so lie under the turret.
export function barrel(type) {
    reseed('rohr' + type)
    const s = sheet(0)
    const tube = (x0, x1, h, o = {}) => s.plate([[x0, 16 - h], [x1, 16 - h + (o.taper || 0)], [x1, 16 + h - (o.taper || 0)], [x0, 16 + h]], o.color || STEEL.base, {
        r: o.r === undefined ? 1 : o.r, w: o.w || 5, amp: .3,
        facets: [[STEEL.light, box(0, 0, 140, 16 - h * .25)], [STEEL.dark, box(0, 16 + h * .4, 140, 32)]] })
    if (type === 'luchs') { tube(0, 122, 5.5, { taper: .5 }); tube(0, 66, 8.5); tube(116, 133, 7.5) }
    if (type === 'keiler') {
        tube(0, 124, 7, { taper: .5 }); tube(0, 60, 10.5); tube(76, 98, 11, { r: 5 }); tube(112, 133, 10.5, { r: 2 })
        s.add(line('M122.500 7L122.500 25', 4))
    }
    if (type === 'wisent') {
        tube(0, 112, 9); tube(0, 64, 12.5); tube(84, 92, 11); tube(104, 133, 13, { r: 3 })
        s.add(line('M113.500 6L113.500 26M123.500 6L123.500 26', 4.5))
    }
    if (type === 'kranich') {
        s.plate([[0, 19], [78, 19], [78, 29], [0, 29]], STEEL.dark, { r: 3, w: 5, amp: .3 })
        s.plate([[0, 4], [116, 5], [116, 18], [0, 20]], STEEL.base, { r: 1, amp: .3, facets: [[STEEL.light, box(0, 0, 140, 10)], [STEEL.dark, box(0, 15.5, 140, 32)]] })
        s.plate([[54, 3], [64, 3], [64, 29], [54, 29]], STEEL.base, { r: 2, amp: .3 })
        s.plate([[110, 3, 2], [133, 3, 2], [133, 21, 2], [110, 21, 2]], STEEL.base, { amp: .3, facets: [[STEEL.light, box(0, 0, 140, 9)], [STEEL.dark, box(0, 17, 140, 32)]] })
        s.add(fill(dots([[117, 12], [126, 12]], 2.8), INK))
    }
    return s.done()
}

export function wreck() {
    reseed('wrack')
    const s = sheet(9), burnt = { light: '#BDB4A6', base: '#7F7970', dark: '#4B4C4E' }
    // Smoke
    const puff = '#D5D8D4', puffDark = '#929CA0'
    const cloud = 'M62 92C44 88 34 74 42 62C24 60 18 42 32 34C28 18 46 6 60 14C70 0 96 2 98 18C114 20 118 38 106 46C112 60 100 70 90 70C92 82 80 94 62 92Z'
    s.add(both(cloud, puff, 9), fill(cloud, puff), fill('M106 46C112 60 100 70 90 70C92 82 80 94 62 92C44 88 34 74 42 62C50 70 60 68 66 60C80 64 92 58 106 46Z', puffDark), line('M60 14C54 21 57 30 66 32M98 18C102 25 98 32 91 34M42 62C48 63 53 59 53 53', 5), line(cloud, 5))
    // Running gear, track torn off at the front
    s.add(line('M40 122L30 134L34 156L52 168L196 168', 17), line('M40 122L30 134L34 156L52 168L196 168', 8, TRACK.belt))
    s.add(line('M34 126L26 121M33 140L24 141M38 158L30 164M60 163L60 174M74 163L74 174M88 163L88 174M102 163L102 174M116 163L116 174M130 163L130 174M144 163L144 174M158 163L158 174M172 163L172 174M186 163L186 174', 3.8))
    s.add(line('M212 171L280 170', 14), line('M212 171L280 170', 6, TRACK.belt), line('M222 166L222 174M234 166L234 174M246 166L246 174M258 166L258 174M270 166L270 174', 3.8))
    s.under(dot(238, 151, 17)).add(wheels(burnt, [[58, 147, 16], [96, 148, 16], [134, 148, 16], [176, 149, 16], [238, 151, 16]]))
    // Hull with torn-open side
    s.plate([[14, 124], [22, 100, 5], [70, 90], [118, 96], [212, 100], [262, 126, 4], [252, 140], [206, 134], [30, 134]], burnt.base, {
        r: 2, facets: [[burnt.light, [[10, 80], [212, 88], [270, 124], [250, 126], [208, 109], [10, 107]]], [burnt.dark, box(0, 124, 290, 145)]],
        hatch: [[box(14, 104, 84, 134), 118, 8, 3], [box(196, 108, 260, 140), 118, 8, 3]] })
    s.add(both('M112 134L104 118L118 120L116 104L132 112L142 98L150 112L170 104L166 120L182 120L172 134Z', INK, 5), fill('M124 134L120 124L130 126L134 113L144 124L156 114L157 126L166 126L160 134Z', '#F2541B'), fill('M134 134L136 124L144 130L152 124L154 134Z', '#FFD03A'))
    // Turret slid off the turret ring, barrel hangs down broken
    s.plate([[176, 56], [246, 80], [241, 96], [170, 74]], STEEL.base, { r: 1, facets: [[STEEL.light, [[176, 50], [250, 78], [248, 84], [174, 62]]], [STEEL.dark, [[170, 70], [243, 90], [243, 104], [168, 84]]]] })
    s.plate([[242, 82, 1], [252, 80, 1], [266, 108, 1], [262, 116, 1], [255, 111, 1], [250, 117, 1], [238, 96, 1]], STEEL.base, { facets: [[STEEL.dark, [[236, 86], [246, 86], [262, 120], [236, 120]]]] })
    s.plate([[98, 92, 4], [92, 70, 8], [110, 48, 9], [152, 40, 10], [186, 62, 9], [184, 88, 6], [170, 100, 3], [112, 100, 3]], burnt.base, {
        facets: [[burnt.light, [[90, 30], [156, 30], [196, 62], [174, 66], [150, 52], [114, 60], [96, 82], [84, 80]]], [burnt.dark, [[86, 88], [200, 84], [200, 110], [86, 110]]]],
        hatch: [[[[92, 66], [120, 60], [124, 98], [92, 98]], 114, 8, 3]] })
    s.plate([[116, 47], [110, 30], [138, 22], [146, 40]], burnt.dark, { r: 2, w: 4.5 })
    s.add(line('M160 58L150 68L156 78L146 88', 4), fill(dots([[132, 62], [172, 74], [132, 86]], 2.8), INK))
    return s.done()
}
