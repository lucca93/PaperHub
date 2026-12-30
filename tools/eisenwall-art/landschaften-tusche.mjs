// Drawing library for the landscapes: irregular ink lines, hatching, mountain ranges.
// Everything is derived from a seed, so every generation produces the same files.

export function mulberry(seed) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
export function mix(a, b, t) {
    const p = hex(a), q = hex(b)
    return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("")
}

const num = (v, p) => { const s = v.toFixed(p); return p ? String(parseFloat(s)).replace(/^(-?)0\./, "$1.") : (s === "-0" ? "0" : s) }
const join = list => list.reduce((s, v) => s + (s && v[0] !== "-" ? " " : "") + v, "")

// Relative integers keep the files small. The rounding error is carried along so that nothing drifts.
export function polyD(pts, closed, p = 0) {
    const k = Math.pow(10, p), r = v => Math.round(v * k) / k
    let x = r(pts[0][0]), y = r(pts[0][1])
    let out = []
    for (let i = 1; i < pts.length; i++) {
        const nx = r(pts[i][0]), ny = r(pts[i][1])
        if (nx === x && ny === y) continue
        out.push(num(nx - x, p), num(ny - y, p)); x = nx; y = ny
    }
    return "M" + join([num(r(pts[0][0]), p), num(r(pts[0][1]), p)]) + (out.length ? "l" + join(out) : "") + (closed ? "z" : "")
}

export function smoothD(pts, closed, p = 0) {
    const k = Math.pow(10, p), r = v => Math.round(v * k) / k
    const mid = (a, b) => [r((a[0] + b[0]) / 2), r((a[1] + b[1]) / 2)]
    const n = pts.length
    let cur = closed ? mid(pts[n - 1], pts[0]) : [r(pts[0][0]), r(pts[0][1])]
    let s = "M" + join([num(cur[0], p), num(cur[1], p)]), out = []
    const seg = (c, e) => {
        const cc = [r(c[0]), r(c[1])]
        out.push(num(cc[0] - cur[0], p), num(cc[1] - cur[1], p), num(e[0] - cur[0], p), num(e[1] - cur[1], p)); cur = e
    }
    if (closed) for (let i = 0; i < n; i++) seg(pts[i], mid(pts[i], pts[(i + 1) % n]))
    else for (let i = 1; i < n - 1; i++) seg(pts[i], i === n - 2 ? [r(pts[n - 1][0]), r(pts[n - 1][1])] : mid(pts[i], pts[i + 1]))
    return s + "q" + join(out) + (closed ? "z" : "")
}

export function yAt(pts, x) {
    for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]
        if ((a[0] <= x && b[0] >= x) || (a[0] >= x && b[0] <= x)) {
            const t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0])
            return a[1] + (b[1] - a[1]) * t
        }
    }
    return pts[x < pts[0][0] ? 0 : pts.length - 1][1]
}

export class Pen {
    constructor(w, h, seed) {
        this.w = w; this.h = h; this.rand = mulberry(seed); this.items = []
        const t = []; for (let i = 0; i < 512; i++) t.push(this.rand())
        this.table = t
    }
    r(a, b) { return a + (b - a) * this.rand() }
    n(a) { return (this.rand() * 2 - 1) * a }
    pick(list) { return list[Math.floor(this.rand() * list.length)] }
    noise(x) {
        const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), t = this.table
        return t[i & 511] * (1 - u) + t[(i + 1) & 511] * u
    }

    // Compresses heights below a line: lifts foreground motifs above the later terrain without recalculating them.
    squeeze(from, k) { this.warp = y => y <= from || y >= 1000 ? y : from + (y - from) * k; return this }
    bend(pts) { return this.warp ? pts.map(q => [q[0], this.warp(q[1])]) : pts }

    // --- Output --------------------------------------------------------------
    raw(s) { this.items.push({ s }); return this }
    // Consecutive strokes of the same kind are merged into one path.
    put(attrs, d, merge) {
        const last = this.items[this.items.length - 1]
        if (merge && last && last.attrs === attrs) last.d += d
        else this.items.push({ attrs, d })
        return this
    }
    fill(pts, color, o = {}) {
        const d = (o.smooth ? smoothD : polyD)(this.bend(pts), true, o.p || 0)
        return this.put(`fill="${color}"` + (o.op ? ` opacity="${o.op}"` : ""), d, o.merge)
    }
    line(pts, color, w, o = {}) {
        const d = (o.smooth && pts.length > 2 ? smoothD : polyD)(this.bend(pts), o.closed, o.p || 0)
        return this.put(`fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` + (o.op ? ` opacity="${o.op}"` : ""), d, true)
    }
    circle(x, y, r, color, extra = "") { return this.raw(`<circle cx="${num(x, 1)}" cy="${num(y, 1)}" r="${num(r, 1)}" fill="${color}" ${extra}/>`) }
    group(x, y, s, content, flip) {
        return this.raw(`<g transform="translate(${num(x, 1)} ${num(y, 1)}) scale(${flip ? "-" : ""}${num(s, 3)} ${num(s, 3)})">${content}</g>`)
    }
    // pack: at most this many sub-strokes per path. Qt draws many short paths far faster than one long one.
    // Only with opaque colour, otherwise crossings would show darker.
    svg(pack = 0) {
        const path = i => {
            const strokes = i.d.split(/(?=M)/)
            if (!pack || strokes.length <= pack || !i.attrs.includes('fill="none"') || i.attrs.includes("opacity")) return `<path ${i.attrs} d="${i.d}"/>`
            let list = ""
            for (let k = 0; k < strokes.length; k += pack) list += `<path d="${strokes.slice(k, k + pack).join("")}"/>`
            return `<g ${i.attrs}>${list}</g>`
        }
        // Round ends and corners apply to everything, set once on the outside instead of on every path
        const body = this.items.map(i => i.s || path(i)).join("\n").replace(/ stroke-line(cap|join)="round"/g, "")
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}">\n<g stroke-linecap="round" stroke-linejoin="round">\n${body}\n</g>\n</svg>\n`
    }
    // --- Line work -----------------------------------------------------------
    fractal(ctrl, rough = 0.16, min = 16) {
        const out = [ctrl[0].slice(0, 2)]
        const rec = (a, b, k) => {
            const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy)
            if (len < min) { out.push(b); return }
            const t = 0.5 + this.n(0.14), off = this.n(k * len)
            const m = [a[0] + dx * t - dy / len * off, a[1] + dy * t + dx / len * off]
            rec(a, m, k); rec(m, b, k)
        }
        const marks = [0]
        for (let i = 1; i < ctrl.length; i++) { rec(ctrl[i - 1], ctrl[i].slice(0, 2), rough); marks.push(out.length - 1) }
        out.marks = marks
        return out
    }
    // Gentle curve through support points, cosine in between, with a slight jitter.
    curve(ctrl, step = 40, amp = 3) {
        const out = []
        for (let i = 1; i < ctrl.length; i++) {
            const a = ctrl[i - 1], b = ctrl[i], n = Math.max(1, Math.round((b[0] - a[0]) / step))
            for (let k = i === 1 ? 0 : 1; k <= n; k++) {
                const t = k / n, u = (1 - Math.cos(Math.PI * t)) / 2
                out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * u + (k && k < n ? this.n(amp) : 0)])
            }
        }
        return out
    }
    wobble(pts, amp = 1.5, step = 30, closed) {
        const src = closed ? pts.concat([pts[0]]) : pts, out = [src[0]]
        for (let i = 1; i < src.length; i++) {
            const a = src[i - 1], b = src[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / step))
            for (let k = 1; k <= n; k++) out.push(k === n ? b : [a[0] + (b[0] - a[0]) * k / n + this.n(amp), a[1] + (b[1] - a[1]) * k / n + this.n(amp)])
        }
        if (closed) out.pop()
        return out
    }
    // Pen stroke of varying width: falling flanks stronger, occasional gaps.
    ribbon(pts, color, w = 5, o = {}) {
        pts = this.bend(pts)
        const gap = o.gap === undefined ? 0.1 : o.gap, off = this.r(0, 400), n = pts.length
        let run = [], d = ""
        const flush = () => {
            if (run.length > 1) {
                const back = run.map(q => [q[0] + q[2], q[1] + q[3]]).reverse()
                d += polyD(run.map(q => [q[0], q[1]]).concat(back), true, o.p || 0)
            }
            run = []
        }
        let s = 0
        for (let i = 0; i < n; i++) {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
            s += len / 2
            const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len
            const down = (b[1] - a[1]) / len
            const end = Math.min(1, 0.35 + Math.min(i, n - 1 - i) / 3)
            const width = w * (0.3 + 1.05 * this.noise(off + s / 60)) * (1 + 0.4 * down) * end
            run.push([pts[i][0], pts[i][1], nx * width, ny * width])
            if (this.noise(off * 3 + s / 46) < gap && i > 2 && i < n - 3) { flush(); i++ }
        }
        flush()
        return this.put(`fill="${color}"`, d, o.merge)
    }

    // --- Hatching ------------------------------------------------------------
    hatch(poly, deg, gap, color, w, o = {}) {
        const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
        const R = poly.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c])
        const back = (u, v) => [u * c - v * s, u * s + v * c]
        const vs = R.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs)
        const min = o.min || 14, max = o.max || 90, keep = o.keep === undefined ? 0.8 : o.keep
        for (let v = lo + gap / 2; v < hi; v += gap * this.r(0.7, 1.3)) {
            const xs = []
            for (let i = 0; i < R.length; i++) {
                const p = R[i], q = R[(i + 1) % R.length]
                if ((p[1] <= v) !== (q[1] <= v)) xs.push(p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]))
            }
            xs.sort((m, n) => m - n)
            for (let i = 0; i + 1 < xs.length; i += 2) {
                let u = xs[i] + (o.inset === undefined ? 3 : o.inset) + (o.anchored ? 0 : this.r(0, max * 0.6))
                const end = xs[i + 1] - 3
                do {
                    const l = Math.min(end - u, this.r(min, max))
                    if (l > min * 0.6 && this.rand() < keep) {
                        const p = back(u, v), q = back(u + l, v + this.n(gap * 0.14))
                        if (!o.test || o.test(p, q)) this.line([p, q], color, w, { p: o.p, op: o.op })
                    }
                    u += l + this.r(min * 0.5, max * 0.8)
                } while (!o.anchored && u < end)
            }
        }
        return this
    }

    // --- Mountain range ------------------------------------------------------
    // ctrl: [x, y, isPeak, slope of the ridge]. Returns the silhouette.
    range(ctrl, o) {
        const sil = this.fractal(ctrl, o.rough || 0.15, o.min || 18), m = sil.marks, base = o.base
        const lo = [[sil[sil.length - 1][0], base], [sil[0][0], base]]
        this.fill(sil.concat(lo), o.fill)
        const peaks = ctrl.map((c, i) => i).filter(i => ctrl[i][2])
        const shadows = []
        if (o.snow) for (const i of peaks) {
            const line = o.snow.line + this.n(18)
            if (ctrl[i][1] > line - 25) continue
            let a = m[i], b = m[i]
            while (a > 0 && sil[a - 1][1] < line) a--
            while (b < sil.length - 1 && sil[b + 1][1] < line) b++
            const L = sil[a], R = sil[b], cap = sil.slice(a, b + 1), span = R[0] - L[0], depth = o.snow.depth || 60
            let x = R[0], tooth = true
            for (;;) {
                x -= this.r(0.4, 1) * (o.snow.step || 26)
                if (x < L[0] + 6) break
                const edge = Math.min(1, Math.min(x - L[0], R[0] - x) / (span * 0.3))
                const roof = yAt(sil, x) + 14
                cap.push([x, Math.max(roof, line + (tooth ? Math.pow(this.rand(), 1.6) * depth + depth * 0.12 : -this.r(0.1, 1) * depth * edge))])
                tooth = !tooth
            }
            this.fill(cap, o.snow.color)
        }
        for (const i of peaks) {
            const p = sil[m[i]], flank = sil.slice(m[i], m[Math.min(i + 1, m.length - 1)] + 1), v = flank[flank.length - 1]
            const lean = ctrl[i][3] === undefined ? 0.12 : ctrl[i][3], spine = [p]
            let x = p[0], y = p[1], dir = 1, h = base - p[1], stop = Math.min(base, p[1] + h * (o.spine || 1))
            while (y < stop) {
                const st = this.r(0.5, 1.1) * (o.stride || 46)
                const steep = Math.min(1, (0.25 + (y - p[1]) / h * 1.6)); x += dir * st * this.r(0.2, 0.8) * steep + lean * st; y += st; if (this.rand() < 0.8) dir = -dir
                spine.push([x, y])
            }
            const edge = [], ex = Math.max(x + 20, v[0] - (v[0] - x) * 0.55)
            for (let q = 1, m2 = Math.max(3, Math.round((stop - v[1]) / 34)); q <= m2; q++) edge.push([v[0] + (ex - v[0]) * q / m2 + (q % 2 ? 1 : -1) * this.r(4, 13), v[1] + (stop - v[1]) * q / m2])
            const poly = flank.concat(edge, spine.slice().reverse())
            shadows.push({ poly, spine })
            this.fill(poly, o.shade, { op: o.shadeOp || 0.5 })
            // Ribs on the light side
            const left = sil.slice(m[Math.max(0, i - 1)], m[i] + 1)
            for (let k = 0; k < (o.spurs === undefined ? 3 : o.spurs); k++) {
                const at = left[Math.floor(left.length * this.r(0.25, 0.92))]
                if (!at) continue
                const spur = [at]; let sx = at[0], sy = at[1], sd = 1
                const len = (base - at[1]) * this.r(0.25, 0.55)
                while (sy < at[1] + len) { const st = this.r(0.5, 1) * (o.stride || 46) * 0.7; sx += sd * st * 0.6 + st * 0.22; sy += st; sd = -sd; spur.push([sx, sy]) }
                const wide = this.r(18, 44) * (o.stride || 46) / 46
                const ret = spur.slice(1, -1).reverse().map((q, j, arr) => [q[0] + wide * Math.sin(Math.PI * (j + 1) / (arr.length + 1)) + 6, q[1] + 4])
                this.fill(spur.concat(ret), o.shade, { op: o.shadeOp || 0.5 })
                if (o.w) this.line(spur, o.ink, Math.max(1.5, o.w * 0.45), {})
            }
        }
        if (o.hatchGap) for (const s of shadows) this.hatch(s.poly, o.hatchDeg || 62, o.hatchGap, o.ink, o.hatchW || 2, { min: 16, max: o.hatchMax || 70, keep: o.keep || 0.7, inset: 4 })
        if (o.w) {
            for (const s of shadows) this.ribbon(s.spine, o.ink, o.w * 0.75, { gap: 0.2, merge: true })
            this.ribbon(sil, o.ink, o.w, { gap: o.gap, merge: true })
        }
        return sil
    }

    // --- Building blocks -----------------------------------------------------
    cloud(x, y, w, h, o) {
        const top = [], n = Math.max(4, Math.round(w / (o.puff || 62)))
        for (let i = 0; i <= n; i++) {
            const t = i / n
            top.push([x - w / 2 + w * t + (i && i < n ? this.n(w / n * 0.22) : 0), y - Math.pow(Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, t))), 0.8) * h * this.r(0.72, 1.08)])
        }
        top[0][1] = top[n][1] = y - h * 0.08
        let d = `M${num(top[0][0], 0)} ${num(top[0][1], 0)}`, arcs = ""
        for (let i = 1; i <= n; i++) {
            const dx = top[i][0] - top[i - 1][0], dy = top[i][1] - top[i - 1][1], r = Math.hypot(dx, dy) * this.r(0.54, 0.68)
            arcs += `a${num(r, 0)} ${num(r, 0)} 0 0 1 ${num(dx, 0)} ${num(dy, 0)}`
        }
        const tail = `q${num(-w * 0.2, 0)} ${num(h * 0.2, 0)} ${num(-w * 0.45, 0)} ${num(h * 0.13, 0)}t${num(-w * 0.55, 0)} ${num(-h * 0.13, 0)}z`
        this.raw(`<path fill="${o.fill}" d="${d}${arcs}${tail}"/>`)
        // Shadow on the belly as a flat shape
        if (o.shade) this.fill([[x - w * 0.42, y], [x - w * 0.2, y - h * 0.16], [x + w * 0.02, y - h * 0.06], [x + w * 0.24, y - h * 0.2], [x + w * 0.45, y - h * 0.04], [x + w * 0.2, y + h * 0.11], [x - w * 0.15, y + h * 0.08]], o.shade, { smooth: true })
        this.raw(`<path fill="none" stroke="${o.ink}" stroke-width="${o.w || 3}" stroke-linecap="round" d="${d}${arcs}"/>`)
        this.line([[x - w * 0.5, y - h * 0.06], [x - w * 0.4, y + h * 0.05], [x - w * this.r(0.1, 0.25), y + h * 0.1]], o.ink, (o.w || 3) * 0.8, { smooth: true })
        this.line([[x + w * 0.5, y - h * 0.06], [x + w * 0.42, y + h * 0.04], [x + w * this.r(0.2, 0.3), y + h * 0.06]], o.ink, (o.w || 3) * 0.8, { smooth: true })
        for (let i = 0; i < (o.lines === undefined ? 5 : o.lines); i++) {
            const lx = x + this.n(w * 0.26), l = this.r(0.06, 0.17) * w
            const ly = y - h * 0.16 + i * (o.lineGap || 8)
            this.line([[lx - l, ly], [lx + l, ly + this.n(2)]], o.ink, (o.w || 3) * 0.6)
        }
        return this
    }
    // Smoke puffs closed all round, open arcs inside suggest the rolling.
    puff(x, y, rx, ry, o) {
        const n = o.n || Math.max(7, Math.round((rx + ry) / 22)), pts = []
        for (let i = 0; i < n; i++) { const a = Math.PI * 2 * (i + this.n(0.2)) / n, q = this.r(0.9, 1.08); pts.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]) }
        let arcs = ""
        const arc = (a, b, k) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k; return `a${num(l, 0)} ${num(l, 0)} 0 0 1 ${num(b[0] - a[0], 0)} ${num(b[1] - a[1], 0)}` }
        for (let i = 0; i < n; i++) arcs += arc(pts[i], pts[(i + 1) % n], this.r(0.52, 0.66))
        this.raw(`<path fill="${o.fill}" stroke="${o.ink}" stroke-width="${o.w || 3.4}" stroke-linejoin="round" d="M${num(pts[0][0], 0)} ${num(pts[0][1], 0)}${arcs}z"/>`)
        const sh = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.02 + 0.8 * i / 8); sh.push([x + Math.cos(a) * rx * 0.93, y + Math.sin(a) * ry * 0.93]) }
        for (let i = 8; i >= 0; i--) { const a = Math.PI * (0.02 + 0.8 * i / 8); sh.push([x - rx * 0.1 + Math.cos(a) * rx * 0.74, y - ry * 0.16 + Math.sin(a) * ry * 0.66]) }
        if (o.shade) this.fill(sh, o.shade, { smooth: true })
        for (let i = 0; i < (o.curls === undefined ? 3 : o.curls); i++) { const cx = x + (i - 1 + this.n(0.4)) * rx * 0.46, cy = y + this.n(ry * 0.4), r = this.r(0.26, 0.4) * Math.min(rx, ry) + 4; this.raw(`<path fill="none" stroke="${o.ink}" stroke-width="${(o.w || 3.4) * 0.7}" stroke-linecap="round" d="M${num(cx - r, 0)} ${num(cy + r * 0.3, 0)}a${num(r, 0)} ${num(r, 0)} 0 0 1 ${num(r * 1.5, 0)} ${num(-r * 0.9, 0)}"/>`) }
        return this
    }
    // Loose layers of strokes along a curve, as in an engraving.
    strokes(line, count, spread, color, w = 2.4, len = 60) {
        for (let i = 0; i < count; i++) {
            const x = this.r(-20, this.w), l = this.r(0.4, 1.5) * len, dy = Math.pow(this.rand(), 1.4) * spread + 6
            this.line([[x, yAt(line, x) + dy], [x + l / 2, yAt(line, x + l / 2) + dy - 1], [x + l, yAt(line, x + l) + dy]], color, w, { smooth: true })
        }
        return this
    }
    spruce(x, y, h) {
        const tiers = h > 46 ? 4 : 3, w = h * this.r(0.4, 0.5), L = [], R = []
        for (let i = 1; i <= tiers; i++) {
            const t = i / tiers, yy = y - h + h * 0.93 * t, ww = w * 0.5 * (0.25 + 0.75 * t) * this.r(0.88, 1.12)
            L.push([x - ww, yy + this.n(h * 0.02)], [x - ww * 0.45, yy - h * 0.03]); R.push([x + ww, yy + this.n(h * 0.02)], [x + ww * 0.45, yy - h * 0.03])
        }
        L.pop(); R.pop()
        return [[x, y - h]].concat(R, [[x + h * 0.04, y - h * 0.07], [x + h * 0.04, y], [x - h * 0.04, y], [x - h * 0.04, y - h * 0.07]], L.reverse())
    }
    // Forest along a line, rear first.
    forest(list, fill, ink, w = 2, side) {
        let d = "", dark = ""
        for (const [x, y0, h] of list) {
            const y = this.warp ? this.warp(y0) : y0, t = this.spruce(x, y, h)
            d += polyD(t, true, h < 50 ? 1 : 0)
            if (side) { const half = [[x, y - h]].concat(t.slice(1, Math.floor(t.length / 2) - 1), [[x + h * 0.02, y - h * 0.1]]); dark += polyD(half, true, 1) }
        }
        this.put(`fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"`, d)
        if (side) this.put(`fill="${side}"`, dark)
        return this
    }
    birds(list, color, w = 3) {
        for (const [x, y, s] of list) this.raw(`<path fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" d="M${num(x - 14 * s, 0)} ${num(y - 5 * s, 0)}q${num(9 * s, 1)} ${num(-6 * s, 1)} ${num(14 * s, 1)} ${num(5 * s, 1)}q${num(6 * s, 1)} ${num(-11 * s, 1)} ${num(16 * s, 1)} ${num(-6 * s, 1)}"/>`)
        return this
    }
    ripples(x0, x1, y0, y1, count, color, w, o = {}) {
        for (let i = 0; i < count; i++) {
            const t = Math.pow(this.rand(), 1.2), y = y0 + (y1 - y0) * t, l = (o.len || 40) * (0.5 + t) * this.r(0.5, 1.4), x = this.r(x0, x1)
            this.line([[x - l, y], [x - l * 0.3, y + this.n(2.4)], [x + l, y]], color, w, { smooth: true })
        }
        return this
    }
}
