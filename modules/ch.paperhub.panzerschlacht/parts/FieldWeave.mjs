// Turns terrain columns into smooth surfaces and contour lines.
//
// One list of segments per column (chained via down), neighbours are linked where they overlap.
// This yields continuous bands: no joints, no staircases, caves taper to a point.
// Runs on the tablet on every shot, hence simple loops and linked lists instead of array methods.
//
//   node(top, bottom, material, column)   segment in pixels; ty and by are the smoothed edges
//   weave(heads)                          linked; heads[k] = topmost segment of column k or null
//   smooth(heads, passes)                 smooths earth, ice and rock
//   traceArea(ctx, heads)                 lays out the surface as a path
//   traceLines(heads)                     -> [{ points: [x, y, …], nodes: [segment or null], top }]
//   addLine(ctx, points, shift)           appends a line to the path

export const STEP = 4           // Pixels per column
const SOIL = 1, MASONRY = 4

export function node(top, bottom, material, column) {
    return { t: top, b: bottom, ty: top, by: bottom, m: material, i: column, grown: 0,
             up: null, down: null, lf: null, ll: null, rf: null, rl: null,      // Neighbours left and right, first and last
             tl: null, tr: null, bl: null, br: null, taken: false, via: null }  // Continuation of the upper and lower edge
}
export function xOf(i) { return STEP * i + 2 }

// Upper and lower edges only belong together if the free space above or below also continues,
// otherwise a cave begins there.
export function weave(heads) {
    for (let k = 0; k + 1 < heads.length; k++) {
        for (let a = heads[k]; a; a = a.down) {
            for (let b = heads[k + 1]; b && b.t < a.b; b = b.down) {
                if (b.b <= a.t) continue
                if (!a.rf) a.rf = b
                a.rl = b
                if (!b.lf) b.lf = a
                b.ll = a
                const low = a.t < b.t ? a.t : b.t, high = a.b > b.b ? a.b : b.b
                if ((!a.up || a.up.b < low) && (!b.up || b.up.b < low)) { a.tr = b; b.tl = a }
                if ((!a.down || a.down.t > high) && (!b.down || b.down.t > high)) { a.br = b; b.bl = a }
            }
        }
    }
}
// Cliffs, walls and girders keep their corners.
export function smooth(heads, passes) {
    const moves = [], values = []
    for (let pass = 0; pass < passes; pass++) {
        moves.length = values.length = 0
        for (let k = 0; k < heads.length; k++) for (let n = heads[k]; n; n = n.down) {
            const l = n.tl, r = n.tr
            if (!l || !r || (n.m >= MASONRY && n.m < 7)) continue
            const limit = n.m === SOIL ? 40 : 14, a = l.ty - n.ty, b = r.ty - n.ty
            if (a === 0 && b === 0) continue
            if (a < limit && a > -limit && b < limit && b > -limit) { moves.push(n); values.push(n.ty + (a + b) / 4) }
        }
        for (let k = 0; k < moves.length; k++) moves[k].ty = values[k]
    }
    for (let k = 0; k < heads.length; k++) for (let n = heads[k]; n; n = n.down) {
        const l = n.bl, r = n.br
        if (!l || !r || n.m >= MASONRY) continue
        const a = l.b - n.b, b = r.b - n.b
        if (a < 24 && a > -24 && b < 24 && b > -24) n.by = n.b + (a + b) / 4
    }
}

// Pen that merges points lying on a straight line. Fewer points means noticeably faster filling.
let pen = null, ax = 0, ay = 0, px = 0, py = 0, slope = 0, waiting = false
function start(ctx, x, y) {
    pen = ctx
    ctx.moveTo(x, y)
    ax = x; ay = y; waiting = false
}
function line(x, y) {
    if (waiting) {
        const off = ay + slope * (x - ax) - y       // NaN for vertical pieces: never merge
        if (off < 0.2 && off > -0.2 && (x > px) === (px > ax)) { px = x; py = y; return }
        pen.lineTo(px, py)
        ax = px; ay = py
    }
    px = x; py = y; waiting = true
    slope = x === ax ? NaN : (y - ay) / (x - ax)
}
function lift() {
    if (waiting) pen.lineTo(px, py)
    waiting = false
}
export function addLine(ctx, points, shift) {
    start(ctx, points[0], points[1] + shift)
    for (let k = 2; k < points.length; k += 2) line(points[k], points[k + 1] + shift)
    lift()
}

// All vertical seams between bands lie on whole pixels and are therefore invisible.
export function traceArea(ctx, heads) {
    ctx.beginPath()
    const forks = []
    for (let k = 0; k < heads.length; k++) for (let first = heads[k]; first; first = first.down) {
        if (first.taken) continue
        first.taken = true
        let last = first
        start(ctx, xOf(first.i) - (first.lf ? 0 : 2), first.ty)
        for (let n = first; n;) {
            line(xOf(n.i), n.ty)
            last = n
            let best = null, most = 0
            for (let r = n.rf; r; r = r === n.rl ? null : r.down) {
                const shared = (n.b < r.b ? n.b : r.b) - (n.t > r.t ? n.t : r.t)
                if (!r.taken && shared > most) { most = shared; best = r }
            }
            if (best) { best.taken = true; best.via = n }
            if (n.rf !== n.rl || (n.rf && best !== n.rf)) forks.push(n)
            n = best
        }
        const x1 = xOf(last.i) + (last.rf ? 0 : 2)
        line(x1, last.ty)
        line(x1, last.by)
        for (let n = last; n; n = n.via) line(xOf(n.i), n.by)
        line(xOf(first.i) - (first.lf ? 0 : 2), first.by)
        lift()
        ctx.closePath()
    }
    // Branches: neighbours that overlap but do not lie in the same band
    for (let k = 0; k < forks.length; k++) {
        const a = forks[k], x = xOf(a.i)
        for (let b = a.rf; b; b = b === a.rl ? null : b.down) {
            if (b.via === a) continue
            ctx.moveTo(x, a.ty)
            ctx.lineTo(x + STEP, b.ty)
            ctx.lineTo(x + STEP, b.by)
            ctx.lineTo(x, a.by)
            ctx.closePath()
        }
    }
}

export function traceLines(heads) {
    const lines = []
    for (let k = 0; k < heads.length; k++) for (let n = heads[k]; n; n = n.down) {
        if (!n.tl) lines.push(follow(n, true))
        if (!n.bl) lines.push(follow(n, false))
    }
    return lines
}
function follow(first, top) {
    const points = [], nodes = []
    let last = first
    end(points, nodes, first, -1, top)
    for (let n = first; n; n = top ? n.tr : n.br) {
        points.push(xOf(n.i), top ? n.ty : n.by)
        nodes.push(n)
        last = n
    }
    end(points, nodes, last, 1, top)
    return { points: points, nodes: nodes, top: top }
}
function touches(sibling, whole, side) {
    for (let n = side < 0 ? sibling.lf : sibling.rf, z = side < 0 ? sibling.ll : sibling.rl; n; n = n === z ? null : n.down) if (n === whole) return true
    return false
}
// Start or end of a line: tip of a cave, face of a free end or junction.
function end(points, nodes, n, side, top) {
    const whole = side < 0 ? (top ? n.lf : n.ll) : top ? n.rf : n.rl, sibling = top ? n.up : n.down, y = top ? n.ty : n.by
    if (whole && sibling && touches(sibling, whole, side)) {
        const upper = top ? sibling : n, lower = top ? n : sibling, thick = whole.by - whole.ty, gap = lower.ty - upper.by
        const share = thick / (thick + (gap > 1 ? gap : 1))
        points.push(xOf(whole.i) - side * STEP * share, whole.ty + (lower.ty - whole.ty) * share)
        nodes.push(null)
        return
    }
    const x = xOf(n.i) + 2 * side, middle = (n.ty + n.by) / 2
    if (whole) points.push(x, y)
    else if (side < 0) points.push(x, middle, x, y)
    else points.push(x, y, x, middle)
    nodes.push(null)
    if (!whole) nodes.push(null)
}
