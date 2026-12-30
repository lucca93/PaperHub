// Title image 1500 × 900: two tanks on rock ledges, trajectory over the Alpine crest, impact in the gorge.
// The library shows it at 260 × 182 and cuts off 107 on the left and right each: important content lies between 120 and 1380.
import { INK, CREAM, reseed, rnd, sheet, box, both, fill, line, dots, outline, hatch, clip, poly, n, at } from './panzer-tusche.mjs'
import { tank, barrel } from './panzer-fahrzeuge.mjs'
import { shell, star } from './panzer-symbole.mjs'

const W = 1500, H = 900

function vehicle(type, color, x, y, scale, tilt, angle, flip) {
    return `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})">`
        + `<g transform="translate(144 64) rotate(${-angle}) translate(0 -16)">${barrel(type)}</g>${tank(type, color)}</g>`
}

// Jagged ridge between two points
function ridge(a, b, steps, wild) {
    const pts = []
    for (let i = 1; i < steps; ++i) {
        const t = i / steps + (rnd() - .5) * .5 / steps
        pts.push([a[0] + (b[0] - a[0]) * t + (rnd() - .5) * wild, a[1] + (b[1] - a[1]) * t + (i % 2 ? -1 : 1) * wild * (.35 + rnd() * .4)])
    }
    return pts
}

function mountain(x, y, left, right, base, snow, tone) {
    const top = [x, y], l = ridge([x - left, base], top, 6, 22), r = ridge(top, [x + right, base], 6, 22)
    const all = [[x - left, base], ...l, top, ...r, [x + right, base]]
    const spine = [top, [x + 16, y + (base - y) * .16], [x - 10, y + (base - y) * .32], [x + 34, y + (base - y) * .52], [x + 8, y + (base - y) * .74], [x + 40, base]]
    const dark = [...spine, [x + right, base], ...r.slice().reverse()]
    const cap = y + (base - y) * snow, zig = []
    const xl = x - left * snow, xr = x + right * snow
    for (let i = 0; i <= 8; ++i) zig.push([xl - 30 + (xr - xl + 60) * i / 8, cap + (i % 2 ? 58 : -26) * (1 + (rnd() - .5) * .5)])
    // Snow cap: mountain above the jagged line, cut into vertical strips
    const caps = part => zig.slice(0, -1).map((p, i) => poly(clip(part, [[p[0] - .4, 0], [zig[i + 1][0] + .4, 0], [zig[i + 1][0] + .4, zig[i + 1][1]], [p[0] - .4, p[1]]]))).join('')
    const inside = zig.filter(p => p[0] > xl - 4 && p[0] < xr + 4)
    return fill(poly(all), tone.light) + fill(poly(dark), tone.dark)
        + line(hatch(clip(dark, box(0, cap + 74, W, base)), 62, 26, 12, .6), 5)
        + fill(caps(all), '#FFFFFF') + fill(caps(dark), '#BBD3E8')
        + line('M' + inside.map(p => at(...p)).join('L'), 5) + line('M' + spine.slice(0, 4).map(p => at(...p)).join('L'), 5)
        + line(outline(all, 0, 2), 8)
}

function fir(x, y, h) {
    const w = h * .34
    const pts = [[x, y - h], [x + w * .5, y - h * .66], [x + w * .28, y - h * .66], [x + w * .78, y - h * .36], [x + w * .45, y - h * .36], [x + w, y], [x - w, y], [x - w * .45, y - h * .36], [x - w * .78, y - h * .36], [x - w * .28, y - h * .66], [x - w * .5, y - h * .66]]
    return fill(poly(pts), '#2F8A54') + fill(poly(pts.slice(0, 6).concat([[x, y]])), '#1B5F42') + line(poly(pts), 5)
}

function cloud(x, y, s, light, shade, w = 6) {
    const p = (a, b) => at(x + a * s, y + b * s)
    const d = `M${p(-60, 20)}C${p(-92, 18)} ${p(-92, -20)} ${p(-62, -22)}C${p(-58, -56)} ${p(-14, -62)} ${p(0, -36)}C${p(22, -58)} ${p(58, -42)} ${p(54, -14)}C${p(86, -14)} ${p(86, 22)} ${p(56, 22)}C${p(36, 40)} ${p(-34, 40)} ${p(-60, 20)}Z`
    const lower = `M${p(-60, 20)}C${p(-84, 18)} ${p(-88, -4)} ${p(-78, -14)}C${p(-60, 8)} ${p(-24, 10)} ${p(-8, -4)}C${p(14, 14)} ${p(44, 10)} ${p(60, -13)}C${p(84, -10)} ${p(84, 22)} ${p(56, 22)}C${p(36, 40)} ${p(-34, 40)} ${p(-60, 20)}Z`
    return (w ? both(d, light, w) : fill(d, light)) + fill(lower, shade) + (w ? line(d, w) : '')
}

// Strip below the top edge of a ledge, jagged underneath like overhanging grass
function strip(top, depth, step, jag) {
    const lower = []
    for (let i = 0; i + 1 < top.length; ++i) {
        const a = top[i], b = top[i + 1], k = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / step))
        for (let j = 0; j < k; ++j) lower.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k + depth + (jag ? (lower.length % 2 ? jag : -jag) * (.6 + rnd() * .8) : 0)])
    }
    return top.concat(lower.reverse())
}

function ledge(pts, count, facets, marks, cracks) {
    const s = sheet(12), top = pts.slice(0, count).map(p => p.slice(0, 2))
    s.plate(pts, '#A98258', { r: 4, w: 7, amp: 2, hw: 5, facets, hatch: marks })
    const turf = strip(top, 24, 26, 9)
    return s.done() + fill(poly(strip(top, 62, 900, 0)), '#D0A36F') + both(poly(turf), '#7CC656', 6) + line(cracks, 6)
}

export function draw(save) {
    reseed('titel')
    const out = []
    // Sky: dark storm bands above the evening light
    out.push(`<rect width="${W}" height="${H}" fill="#FFC45C"/>`,
        fill('M0 0H1500V330C1300 300 1160 372 960 338C760 306 600 372 400 340C240 316 100 350 0 330Z', '#F58B3C'),
        fill('M0 0H1500V236C1330 270 1180 206 990 232C800 258 640 204 430 238C260 262 120 222 0 244Z', '#3B86A0'),
        fill('M0 0H1500V128C1300 96 1160 152 960 122C740 92 600 150 380 118C230 98 110 128 0 112Z', '#1D5471'))
    // Sun with a corona of rays behind the main peak
    out.push(`<circle cx="770" cy="330" r="262" fill="#FFB04A"/><circle cx="770" cy="330" r="214" fill="#FFD873"/><circle cx="770" cy="330" r="168" fill="#FFF3CF"/>`)
    out.push(cloud(214, 116, 1.25, '#3B86A0', '#2C6C88', 0), cloud(1330, 96, 1.15, '#3B86A0', '#2C6C88', 0))
    // Alps
    const far = { light: '#8FAFD0', dark: '#5F83AC' }, near = { light: '#7698C2', dark: '#42658F' }
    out.push(mountain(470, 300, 330, 300, 760, .3, far), mountain(1152, 316, 300, 330, 760, .3, far))
    out.push(mountain(160, 214, 390, 330, 900, .3, near), mountain(1386, 226, 330, 380, 900, .3, near), mountain(770, 196, 330, 340, 800, .34, near))
    // Forest fringe in the gorge
    out.push(both('M480 690Q640 610 770 640Q900 604 1040 660L1040 926L480 926Z', '#4FA35A', 7))
    for (const [x, y, h] of [[560, 672, 96], [612, 660, 122], [664, 652, 92], [890, 650, 104], [938, 652, 128]]) out.push(fir(x, y, h))

    // Gorge with stream
    out.push(fill('M690 760L880 740L880 926L690 926Z', '#2C7049'), both('M772 800Q800 826 784 860T756 940L842 940Q846 900 822 866T806 800Z', '#8FD3E8', 6), line('M800 872Q806 890 800 912M786 838L796 850', 5, '#FFFFFF'))

    // Impact
    const ex = 786, ey = 716
    out.push(cloud(ex - 74, ey - 118, 1.05, '#8C99A1', '#5E6E79'), cloud(ex + 76, ey - 134, 1.1, '#A9B4BA', '#6D7D87'), cloud(ex + 4, ey - 196, 1, '#C5CDD0', '#87959D'))
    out.push(both(outline(star(ex, ey, 158, 84, 13, -90, .2), 3, 1), '#F4511E', 9), fill(poly(star(ex, ey + 4, 122, 66, 13, -90, .18)), '#FFA51F'), fill(poly(star(ex, ey + 10, 82, 44, 11, -80, .1)), '#FFE873'), fill(poly(star(ex, ey + 12, 42, 24, 9)), '#FFFFFF'))

    // Ledges: red on the left, blue on the right
    const left = [[-30, 826], [70, 806], [300, 786], [520, 754], [664, 736], [700, 758, 8], [690, 812], [728, 850], [716, 960], [-30, 960]]
    const right = [[1540, 728], [1420, 716], [1180, 697], [1010, 678], [906, 668], [868, 692, 8], [884, 744], [842, 800], [858, 960], [1540, 960]]
    out.push(ledge(left, 5, [['#6F4E33', [[650, 700], [760, 700], [760, 960], [570, 960]]]], [[[[640, 800], [740, 800], [740, 960], [576, 960]], 62, 24, 8, .4]],
        'M90 884L150 892L176 926M330 862L372 880L364 926M510 832L538 862L524 892M232 868L250 884'))
    out.push(ledge(right, 5, [['#6F4E33', [[820, 660], [926, 660], [984, 960], [820, 960]]]], [[[[830, 740], [936, 740], [980, 960], [830, 960]], 118, 24, 8, .4]],
        'M1080 782L1112 812L1100 852L1140 888M1290 796L1336 816L1330 860M1440 806L1420 848L1462 880M1206 790L1222 806'))

    // Debris
    for (const [x, y, r, a] of [[640, 566, 20, 10], [612, 640, 14, 40], [716, 470, 15, 70], [884, 492, 22, 25], [962, 566, 15, 60], [936, 628, 12, 15], [806, 440, 12, 30]]) {
        const p = star(x, y, r, r * .82, 3, a, .3)
        out.push(both(outline(p, 1, 0), '#8B6239', 7), fill(poly(p.slice(0, 4)), '#C79A64'))
    }

    // Vehicles, muzzle flash behind them
    const muzzle = [573, 417]
    out.push(cloud(612, 380, .6, '#F3F5F4', '#B4C1C8'), both(outline(star(...muzzle, 62, 27, 8, -44), 1, 0), '#FF8A1F', 7), fill(poly(star(...muzzle, 42, 20, 8, -44)), '#FFE873'))
    out.push(vehicle('wisent', 'rot', 130, 507, 1.72, -6, 38, false))
    out.push(vehicle('keiler', 'blau', 1370, 446, 1.56, -5, 30, true))

    // Trajectory: Bézier arc in dashes, the shell in front
    const P = [[643, 344], [760, 70], [930, 40], [1052, 214]]
    const bez = t => [0, 1].map(i => (1 - t) ** 3 * P[0][i] + 3 * t * (1 - t) ** 2 * P[1][i] + 3 * t * t * (1 - t) * P[2][i] + t ** 3 * P[3][i])
    let dashes = ''
    for (let i = 0; i < 9; ++i) dashes += 'M' + at(...bez(i / 9 * .95 + .015)) + 'Q' + at(...bez(i / 9 * .95 + .043)) + ' ' + at(...bez(i / 9 * .95 + .071))
    out.push(line(dashes, 22), line(dashes, 11, CREAM))
    const s = sheet(12)
    shell(s, 1076, 250, 116, 42, 54, { light: '#FF8A6B', base: '#E8371F', dark: '#A31A10' })
    out.push(line('M1010 246L992 220M1108 176L1090 148', 8), line('M1010 246L992 220M1108 176L1090 148', 8, CREAM), s.done())
    // Whole numbers are enough for the large scene, only the enlarged vehicles keep their decimal place
    const coarse = text => text.startsWith('<g') ? text : text.replace(/ d="[^"]*"/g, d => d.replace(/\d+\.\d/g, v => Math.round(v)))
    save('preview.svg', W, H, out.map(coarse).join(''), 60000)
}
