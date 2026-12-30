// Seeded randomness, noise and a little geometry. A tile measures 270 units.

export const G = 270
export const M = G / 2

export function streuwert(text) {
    let h = 2166136261
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
    return h >>> 0
}

// Random generator with helpers: z() 0..1, z.von(a, b), z.wahl(list), z.ja(probability)
export function zufall(text) {
    let s = streuwert(String(text))
    const z = () => {
        s = (s + 0x6D2B79F5) | 0
        let t = Math.imul(s ^ (s >>> 15), 1 | s)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    z.von = (a, b) => a + (b - a) * z()
    z.wahl = liste => liste[Math.floor(z() * liste.length)]
    z.ja = p => z() < p
    return z
}

const hash2 = (x, y, s) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0
    h = Math.imul(h ^ (h >>> 13), 1103515245)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export const weich = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

// Soft noise from -1 to 1. With periode it repeats seamlessly.
export function rauschen(x, y, start, periode) {
    const xi = Math.floor(x), yi = Math.floor(y), u = weich(x - xi), v = weich(y - yi)
    const m = periode ? n => ((n % periode) + periode) % periode : n => n
    const a = hash2(m(xi), m(yi), start), b = hash2(m(xi + 1), m(yi), start)
    const c = hash2(m(xi), m(yi + 1), start), d = hash2(m(xi + 1), m(yi + 1), start)
    return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * 2 - 1
}

// Quarter turns clockwise around the centre
export function dreh(p, r) {
    let x = p[0], y = p[1]
    for (let i = 0; i < ((r % 4) + 4) % 4; i++) { const t = x; x = G - y; y = t }
    return [x, y]
}

export const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

// Smooth curve through all points, split into short pieces
export function kurve(punkte, geschlossen = false, schritt = 4) {
    const n = punkte.length, aus = []
    const p = i => geschlossen ? punkte[(i + n) % n] : punkte[Math.max(0, Math.min(n - 1, i))]
    for (let i = 0; i < (geschlossen ? n : n - 1); i++) {
        const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2)
        const k = Math.max(2, Math.ceil(abstand(b, c) / schritt))
        for (let j = 0; j < k; j++) {
            const t = j / k, t2 = t * t, t3 = t2 * t
            aus.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)))
        }
    }
    if (!geschlossen) aus.push(punkte[n - 1])
    return aus
}

export function bezier(a, b, c, d, n = 24) {
    const aus = []
    for (let i = 0; i <= n; i++) {
        const t = i / n, s = 1 - t
        aus.push([0, 1].map(q => s * s * s * a[q] + 3 * s * s * t * b[q] + 3 * s * t * t * c[q] + t * t * t * d[q]))
    }
    return aus
}

// Evenly spaced support points along a polyline
export function teile(punkte, schritt) {
    const aus = [punkte[0]]
    let rest = schritt
    for (let i = 1; i < punkte.length; i++) {
        let a = punkte[i - 1]
        const b = punkte[i]
        let l = abstand(a, b)
        while (l >= rest && l > 0) {
            const t = rest / l
            a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
            aus.push(a)
            l -= rest
            rest = schritt
        }
        rest -= l
    }
    if (abstand(aus[aus.length - 1], punkte[punkte.length - 1]) > schritt * 0.3) aus.push(punkte[punkte.length - 1])
    return aus
}

export function drin(p, poly) {
    let innen = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j]
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) innen = !innen
    }
    return innen
}

// Hatching: pieces of parallel lines inside a polygon
export function schraffen(poly, winkel, weite, versatz = 0) {
    const c = Math.cos(winkel), s = Math.sin(winkel)
    const q = poly.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c])
    let min = Infinity, max = -Infinity
    for (const p of q) { min = Math.min(min, p[1]); max = Math.max(max, p[1]) }
    const aus = []
    for (let y = min + weite * (0.5 + versatz); y < max; y += weite) {
        const xs = []
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
            const a = q[i], b = q[j]
            if ((a[1] > y) !== (b[1] > y)) xs.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])
        }
        xs.sort((a, b) => a - b)
        for (let i = 0; i + 1 < xs.length; i += 2) aus.push([[xs[i] * c - y * s, xs[i] * s + y * c], [xs[i + 1] * c - y * s, xs[i + 1] * s + y * c]])
    }
    return aus
}
