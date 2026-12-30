// Scenery of the scene images: wall and towers close up, hills, smoke, crates, barrels, flag.
export const INK = "#1F2A30"
export const ink = (p, pts, w = 5, o) => p.line(pts, INK, w, o)
export const flat = (p, pts, color) => p.fill(pts, color)
export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
export function dotRow(p, list, r, color = INK) { for (const [x, y] of list) p.circle(x, y, r, color) }

// Angular solid in three tones: light top and left, shadow bottom and right
export function shade3(p, x, y, w, h, [light, base, dark], o = {}) {
    const k = Math.max(4, Math.min(w, h) * .22)
    flat(p, box(x, y, w, h), base)
    if (w >= h) { flat(p, box(x, y, w, k), light); flat(p, box(x, y + h - k, w, k), dark) } else { flat(p, box(x, y, k, h), light); flat(p, box(x + w - k, y, k, h), dark) }
    ink(p, box(x, y, w, h), o.w || 6, { closed: true })
}

export function hill(p, ctrl, color, dark) {
    const c = p.curve(ctrl, 60, 3)
    p.fill(c.concat([[2300, p.h + 80], [-140, p.h + 80]]), color, { smooth: true })
    p.fill(c.map(q => [q[0], q[1] + 26 + p.n(6)]).concat([[2300, p.h + 80], [-140, p.h + 80]]), dark, { smooth: true })
    p.fill(c.map(q => [q[0], q[1] + 9]).concat(c.map(q => [q[0], q[1] + 25 + p.n(7)]).reverse()), color, { smooth: true })
    p.line(c, INK, 5, { smooth: true })
}

const FACE = "#8A979D", TOP = "#C6CDCB", DARK = "#56656E", RUST = "#B5532A"

export function bigTower(p, x, y, w, h, o = {}) {
    const k = w / 100, l = x - w / 2, r = x + w / 2, W = Math.max(3.5, 6 * Math.min(1, k + .2)), up = o.broken ? h * .8 : h
    if (o.flag) flagOn(p, x, y - h - 6 * k, o.fw || 110 * k, o.fh || 78 * k, o.flag, o.fold || "#6E1610")
    const crown = o.broken ? [[l + 5 * k, y - up * .82], [l + w * .2, y - up], [l + w * .34, y - up * .86], [l + w * .5, y - up * .94], [l + w * .62, y - up * .66], [l + w * .8, y - up * .72], [r - 5 * k, y - up * .5]] : [[l + 8 * k, y - h], [r - 8 * k, y - h]]
    const body = [[l - 4 * k, y + 8 * k]].concat(crown, [[r + 4 * k, y + 8 * k]])
    flat(p, body, FACE)
    const cut = l + w * .64, roof = v => { for (let i = 1; i < crown.length; i++) if (v <= crown[i][0]) { const a = crown[i - 1], b = crown[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]) } return crown[crown.length - 1][1] }
    const shade = [[cut + 4 * k, y + 8 * k], [cut, roof(cut)]].concat(crown.filter(q => q[0] > cut), [[r + 4 * k, y + 8 * k]])
    flat(p, shade, DARK); p.hatch(shade, 62, Math.max(9, 15 * k), INK, Math.max(1.8, 3 * k), { min: 14 * k, max: 46 * k, keep: .6 })
    // Armour plates with rivets
    for (let i = 1; i < 5; i++) { const yy = y - h * i / 5; if (yy > roof(l + w * .3) + 14 * k) p.line([[l + 2 * k, yy], [cut, yy + p.n(2)]], "#5D6B75", Math.max(2, 4 * k)); if (yy > roof(l + w * .3) + 30 * k) dotRow(p, [.12, .3, .48].map(t => [l + w * t, yy + 11 * k]), Math.max(1.4, 3 * k), "#4B5A63") }
    if (!o.broken) {
        const c = y - h, tooth = w * .2, top = [[l - 10 * k, c], [l - 10 * k, c - 28 * k]]
        for (let i = 0; i < 3; i++) { const a = l - 10 * k + i * (w + 20 * k - tooth) / 2.99; top.push([a, c - 28 * k], [a + tooth, c - 28 * k]); if (i < 2) top.push([a + tooth, c - 13 * k], [a + (w + 20 * k - tooth) / 2.99, c - 13 * k]) }
        top.push([r + 10 * k, c - 28 * k], [r + 10 * k, c])
        flat(p, top, TOP); flat(p, [[cut, c - 12 * k], [r + 10 * k, c - 12 * k], [r + 10 * k, c], [cut, c]], "#8D989C"); ink(p, top, W, { closed: true })
        flat(p, box(l + w * .16, c + h * .13, w * .4, 15 * k), INK)
        p.line([[l + w * .2, c + h * .13 + 24 * k], [l + w * .2, c + h * .13 + 60 * k]], RUST, 5 * k); p.line([[l + w * .46, c + h * .13 + 22 * k], [l + w * .46, c + h * .13 + 42 * k]], RUST, 5 * k)
    } else for (const [a, b] of [[.24, .5], [.44, .3]]) ink(p, [[l + w * a, y - up * b], [l + w * (a + .06), y - up * (b - .06)], [l + w * (a - .02), y - up * (b - .12)]], W * .7)
    ink(p, body, W, { closed: true })
}

export function bigWall(p, x0, x1, y0, y1, h, broken) {
    const k = h / 170, W = Math.max(3.5, 6 * Math.min(1, k + .2)), n = Math.max(4, Math.round((x1 - x0) / (44 * Math.max(.4, k)))), top = []
    const at = x => y0 + (y1 - y0) * (x - x0) / (x1 - x0), high = x => h * (1 + (y1 - y0) / h * .0)
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; top.push([x, at(x) - high(x) * (broken ? 1 - (i % 2 ? .1 : .3) * p.r(.6, 1.2) - Math.abs(i / n - .3) * .5 : 1)]) }
    const face = [[x0, at(x0) + 6]].concat(top, [[x1, at(x1) + 6]])
    if (!broken) {
        const back = [[x0, at(x0) - h - 22 * k], [x1, at(x1) - h - 22 * k]]
        flat(p, top.concat(back.reverse()), TOP)
        for (let x = x0 + 8 * k; x < x1 - 20 * k; x += 62 * k) { const t = box(x, at(x) - h - 26 * k, 34 * k, 32 * k); flat(p, t, "#AEB8B8"); ink(p, t, W * .8, { closed: true }) }
    }
    flat(p, face, FACE); flat(p, [[x0, at(x0) + 6], [x0, at(x0) - h * .2], [x1, at(x1) - h * .2], [x1, at(x1) + 6]], DARK)
    for (let x = x0 + 74 * k; x < x1 - 20 * k; x += 92 * k) p.line([[x, at(x)], [x, at(x) - h * (broken ? .5 : .92)]], "#56656E", Math.max(2, 5 * k))
    if (!broken) for (let x = x0 + 40 * k; x < x1; x += 184 * k) p.line([[x, at(x) - h * .9], [x, at(x) - h * p.r(.35, .6)]], RUST, Math.max(2, 6 * k))
    ink(p, face, W, { closed: true })
}

export function ruinLine(p, x0, x1, y, s) {
    for (let x = x0; x < x1; x += s * p.r(.5, .9)) { const r = s * p.r(.25, .6), q = [[x - r, y + 6], [x - r * .7, y - r * .7], [x + r * .1, y - r], [x + r * .9, y - r * .4], [x + r, y + 6]]; flat(p, q, p.pick(["#8A979D", "#A9B2B2", "#6F7D85"])); ink(p, q, 4, { closed: true }) }
}

export function plume(p, x, y, k, tones = ["#59655F", "#7C8779"]) {
    const list = [[0, 0, 14], [12, -34, 22], [6, -76, 28], [34, -122, 34], [70, -168, 40], [122, -206, 44]]
    const ring = (q, e) => Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 2 * Math.PI, r = (q[2] + e) * k * p.r(.92, 1.1); return [x + q[0] * k + Math.cos(a) * r, y + q[1] * k + Math.sin(a) * r * .86] })
    const rings = list.map(q => ring(q, 0))
    for (const r of rings) p.line(r, INK, 9, { closed: true, smooth: true })
    for (const r of rings) p.fill(r, tones[0], { smooth: true })
    list.forEach(q => p.fill(ring([q[0] - q[2] * .2, q[1] - q[2] * .22, q[2] * .62], 0), tones[1], { smooth: true }))
}

export function crate(p, x, y, w, h, color) {
    const s = Math.max(4, h * .09)
    flat(p, box(x, y, w, h), color); flat(p, box(x, y, w, h * .16), lighten(color)); flat(p, box(x, y + h * .86, w, h * .14), darken(color))
    for (const t of [.36, .64]) p.line([[x + 3, y + h * t], [x + w - 3, y + h * t]], darken(color), s * .7)
    for (const t of [.08, .78]) { const b = box(x + w * t, y, w * .14, h); flat(p, b, "#A9B9C4"); flat(p, box(x + w * t, y, w * .05, h), "#E1E8EC"); ink(p, b, s * .8, { closed: true }) }
    ink(p, box(x, y, w, h), Math.min(7, s + 1), { closed: true })
}
const channel = (c, f) => "#" + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(f(parseInt(c.slice(i, i + 2), 16))))).toString(16).padStart(2, "0")).join("")
const lighten = c => channel(c, v => v + (255 - v) * .38), darken = c => channel(c, v => v * .66)

// x, y = centre of the bottom edge
export function drum(p, x, y, w, h, [light, base, dark]) {
    const l = x - w / 2, e = w * .12, W = Math.min(7, 3.5 + w * .03)
    // Arc of the bottom edge and the tyres, from fraction a to b of the width
    const arc = (yy, a = 0, b = 1) => Array.from({ length: 9 }, (_, i) => { const t = a + (b - a) * i / 8; return [l + w * t, yy + e * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))] })
    const part = (a, b, c) => flat(p, [[l + w * b, y - h], [l + w * a, y - h]].concat(arc(y, a, b)), c)
    part(0, 1, base); part(.07, .27, light); part(.76, 1, dark)
    for (const t of [.3, .64]) p.line(arc(y - h * t), INK, W * .9)
    p.line([[l + w, y - h], [l, y - h]].concat(arc(y)), INK, W, { closed: true })
    p.raw(`<ellipse cx="${x}" cy="${y - h}" rx="${w / 2}" ry="${e}" fill="${light}" stroke="${INK}" stroke-width="${W}"/>`)
}

// Mast from (x, y) upwards, cloth flies to the right
export function flagOn(p, x, y, w, h, color, dark) {
    const top = y - h * 1.06, W = Math.max(4, w * .035)
    const cloth = [[x, top], [x + w * .28, top + h * .09], [x + w * .58, top - h * .02], [x + w, top + h * .08], [x + w * .9, top + h * .42], [x + w, top + h * .74], [x + w * .6, top + h * .64], [x + w * .28, top + h * .76], [x, top + h * .68]]
    flat(p, cloth, color); flat(p, [cloth[1], [x + w * .44, top + h * .02], [x + w * .42, top + h * .7], cloth[7]], dark)
    ink(p, cloth, W, { closed: true }); ink(p, [[x, y + 4], [x, top - h * .1]], W * 1.7); p.circle(x, top - h * .13, W * 1.6, "#F2B21B", `stroke="${INK}" stroke-width="${W * .8}"`)
}

// Company emblem: juniper sprig with three berries. x, y = centre
export function sprig(p, x, y, k) {
    const c = "#F6EED6", at = (u, v) => [x + (u * .62 + v * .78) * k, y + (-u * .78 + v * .62) * k]
    p.line([at(-46, 0), at(44, 0)], c, 6 * k)
    for (let i = 0; i < 6; i++) { const u = -26 + i * 13, l = 20 - i * 1.6; for (const m of [-1, 1]) p.fill([at(u - 3, 0), at(u + 13, m * l), at(u + 5, 0)], c) }
    p.fill([at(38, -4), at(58, 0), at(38, 4)], c)
    for (const [u, v] of [[-34, -13], [-40, 12], [-22, 17]]) { const q = at(u, v); p.line([at(u + 6, 0), q], c, 4 * k); p.circle(q[0], q[1], 8.5 * k, "#8FB3D9", `stroke="${INK}" stroke-width="${3 * k}"`) }
}

// Dragon's teeth line: concrete teeth in front of the wall, rear ones first
export function teeth(p, x0, y0, x1, y1, s0, s1, n) {
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1), x = x0 + (x1 - x0) * t + p.n(s0 * .1), y = y0 + (y1 - y0) * t, s = s0 + (s1 - s0) * t, a = [x - s * .5, y], b = [x - s * .16, y - s * .82], c = [x + s * .12, y - s * .82], d = [x + s * .55, y - s * .06], m = [x + s * .22, y + s * .08]
        flat(p, [a, b, c, m], "#C9CCC0"); flat(p, [c, d, m], "#6F7D85"); ink(p, [a, b, c, d, m], Math.max(3, s * .08), { closed: true }); ink(p, [c, m], Math.max(2.5, s * .06))
    }
}

// Juniper bushes: narrow, pointed cones in small groups
export function junipers(p, list, tones = ["#5E7038", "#3C4C24"]) {
    for (const [x, y, h] of list) {
        const w = h * .3, q = [[x - w * .5, y], [x - w * .62, y - h * .3], [x - w * .34, y - h * .68], [x, y - h], [x + w * .36, y - h * .64], [x + w * .6, y - h * .26], [x + w * .46, y]]
        flat(p, q, tones[0]); flat(p, [[x, y - h], q[4], q[5], q[6], [x + w * .1, y], [x + w * .16, y - h * .4]], tones[1]); ink(p, q, Math.max(3, h * .045), { closed: true })
        for (const t of [.25, .45, .65]) ink(p, [[x - w * .2, y - h * t], [x - w * .06, y - h * (t + .1)]], Math.max(2, h * .028))
    }
}
