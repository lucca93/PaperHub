// Sculpture: spatial shapes that are output as an ink drawing.
// A scene consists of parts (distance functions with a material). `aufnehmen` samples them, which yields
// flat colour areas by brightness, an outline with varying width and hatching that follows the shape.
// Units: centimetres, x to the right, y up, z towards the viewer. Everything without randomness apart from fixed seeds.
//
//   const kopf = raum({ gier: 25, nick: -4, roll: 3, um: [0, -7, -2] })
//   const szene = [teil("kugel", "haut", kugel(0, 0, 0, 5), kopf)]
//   const b = aufnehmen(szene, { w: 840, h: 1040, s: 22, x: 420, y: 470 })
//   speicher: file in which the capture stays as long as only colours and strokes change
//   b.flaeche(i => b.ton[i] < 0.4, { nr: b.nummern("haut") })   → path      b.linien()  → outlines      b.schraffen({…})  → path

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { rauschen } from "./stift.mjs"

const { sqrt, abs, min, max, sin, cos, PI, floor, hypot } = Math
export const klemm = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const weichstufe = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const glocke = (d, breite) => Math.exp(-(d * d) / (breite * breite))

// Noise in space, −1 to 1
export function rausch3(seed) {
    const h = (x, y, z) => { let v = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483629) + Math.imul(seed, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1 }
    return (x, y, z) => {
        const a = floor(x), b = floor(y), c = floor(z), u = x - a, v = y - b, w = z - c, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), r = w * w * (3 - 2 * w)
        const l = k => (h(a, b, k) * (1 - s) + h(a + 1, b, k) * s) * (1 - t) + (h(a, b + 1, k) * (1 - s) + h(a + 1, b + 1, k) * s) * t
        return l(c) * (1 - r) + l(c + 1) * r
    }
}

// ---- Shapes: (x, y, z) → distance

export const kugel = (a, b, c, r) => (x, y, z) => { x -= a; y -= b; z -= c; return sqrt(x * x + y * y + z * z) - r }
export const ei = ([a, b, c], [r, s, t]) => { const m = min(r, s, t); return (x, y, z) => { x -= a; y -= b; z -= c; const u = x / r, v = y / s, w = z / t, k = sqrt(u * u + v * v + w * w); if (k < 1e-4) return -m; const p = u / r, q = v / s, o = w / t; return k * (k - 1) / sqrt(p * p + q * q + o * o) } }
export function stab([a, b, c], [d, e, f], r, r2 = r) {
    const u = d - a, v = e - b, w = f - c, l = u * u + v * v + w * w || 1, dr = r2 - r
    return (x, y, z) => { x -= a; y -= b; z -= c; let h = (x * u + y * v + z * w) / l; h = h < 0 ? 0 : h > 1 ? 1 : h; x -= u * h; y -= v * h; z -= w * h; return sqrt(x * x + y * y + z * z) - r - dr * h }
}
export const quader = ([a, b, c], [r, s, t], rund = 0) => (x, y, z) => { x = abs(x - a) - r + rund; y = abs(y - b) - s + rund; z = abs(z - c) - t + rund; const u = x > 0 ? x : 0, v = y > 0 ? y : 0, w = z > 0 ? z : 0; return sqrt(u * u + v * v + w * w) + min(0, max(x, y, z)) - rund }
const eins = ([a, b, c]) => { const l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
// Ring around axis n; quer: thickness along the axis (band instead of cord)
export function reif([a, b, c], n, R, r, quer = r) {
    const [u, v, w] = eins(n), k = r / quer
    return (x, y, z) => { x -= a; y -= b; z -= c; const d = x * u + y * v + z * w, q = sqrt(max(0, x * x + y * y + z * z - d * d)) - R, e = d * k; return (sqrt(q * q + e * e) - r) * min(1, 1 / k) }
}
export function walze([a, b, c], [d, e, f], r, rund = 0) {
    const u = d - a, v = e - b, w = f - c, l = hypot(u, v, w) || 1, p = u / l, q = v / l, o = w / l, m = l / 2
    return (x, y, z) => { x -= a; y -= b; z -= c; const h = x * p + y * q + z * o, k = sqrt(max(0, x * x + y * y + z * z - h * h)) - r + rund, g = abs(h - m) - m + rund, s = k > 0 ? k : 0, t = g > 0 ? g : 0; return sqrt(s * s + t * t) + min(0, max(k, g)) - rund }
}
// Half-space: inside on the side opposite to n
export function halb([a, b, c], n) { const [u, v, w] = eins(n), o = a * u + b * v + c * w; return (x, y, z) => x * u + y * v + z * w - o }
// Points of a soft line through pts
export function bogen(pts, je = 6) {
    const g = i => pts[max(0, min(pts.length - 1, i))], aus = []
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < je; j++) {
        const t = j / je, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2)
        aus.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
    }
    aus.push(pts[pts.length - 1].slice()); return aus
}
// Hose, strand, strap: points [x, y, z, r], platt < 1 squashes the cross-section along z
export function schlauch(pts, { je = 5, k = 0 } = {}) {
    const p = bogen(pts, je), glied = p.slice(1).map((q, i) => stab(p[i], q, p[i][3], q[3]))
    const lo = [0, 1, 2].map(i => min(...p.map(q => q[i] - q[3]))), hi = [0, 1, 2].map(i => max(...p.map(q => q[i] + q[3])))
    const kiste = quader(lo.map((v, i) => (v + hi[i]) / 2), lo.map((v, i) => (hi[i] - v) / 2 + 0.05))
    const f = k ? weich(k, ...glied) : vereint(...glied)
    return (x, y, z) => { const d = kiste(x, y, z); return d > 2.5 ? d : f(x, y, z) }
}
export const vereint = (...f) => f.length === 1 ? f[0] : (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z); if (e < d) d = e } return d }
const glatt = (a, b, k) => { const h = k - abs(a - b); return (a < b ? a : b) - (h > 0 ? h * h / (4 * k) : 0) }
export const weich = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = glatt(d, f[i](x, y, z), k); return d }
export const ohne = (k, f, ...weg) => (x, y, z) => { let d = f(x, y, z); for (let i = 0; i < weg.length; i++) d = k ? -glatt(-d, weg[i](x, y, z), k) : max(d, -weg[i](x, y, z)); return d }
export const schnitt = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z); d = k ? -glatt(-d, -e, k) : max(d, e) } return d }
export const schale = (f, d) => (x, y, z) => abs(f(x, y, z)) - d
export const dick = (f, d) => (x, y, z) => f(x, y, z) - d
export const beule = (f, g, nah = 1.5) => (x, y, z) => { const d = f(x, y, z); return d > nah ? d - nah * 0.4 : d - g(x, y, z) }
// Polygon in the x-y plane (positive outside), plus everything that can be laid onto a shape with it
export function vieleck(p) {
    const n = p.length
    return (x, y) => { let d = (x - p[0][0]) ** 2 + (y - p[0][1]) ** 2, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1], h = klemm((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), bx = wx - ex * h, by = wy - ey * h; d = min(d, bx * bx + by * by); const a = y >= p[i][1], b = y < p[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s } return s * sqrt(d) }
}
// Plate placed on the front of f: pocket, lapel, plaster, eye patch
export const platte = (f, ecken, d = 0.3, { rund = 0.12, hinten = false } = {}) => { const v = vieleck(ecken); return (x, y, z) => { if (hinten ? z > 1 : z < -1) return max(1, hinten ? z - 1 : -1 - z); const a = f(x, y, z) - d, b = v(x, y), h = rund * 2 - abs(a - b); return (a > b ? a : b) + (h > 0 ? h * h / (8 * rund) : 0) } }
// Strap, headband, belt: slice of the thickened shape, p point and n direction of the cutting plane
export const riemen = (f, p, n, halbe, d = 0.22) => { const e = halb(p, n); return (x, y, z) => { const a = f(x, y, z) - d, b = abs(e(x, y, z)) - halbe; return a > b ? a : b } }
export const spiegel = f => (x, y, z) => f(x < 0 ? -x : x, y, z)
export const gedreht = (f, w, um) => { const r = raum({ nick: w[0], gier: w[1], roll: w[2], um }), m = r.m, [a, b, c] = um; return (x, y, z) => { x -= a; y -= b; z -= c; return f(m[0] * x + m[3] * y + m[6] * z + a, m[1] * x + m[4] * y + m[7] * z + b, m[2] * x + m[5] * y + m[8] * z + c) } }
export const gestreckt = (f, [a, b, c], um = [0, 0, 0]) => { const m = min(a, b, c), [p, q, r] = um; return (x, y, z) => f((x - p) / a + p, (y - q) / b + q, (z - r) / c + r) * m }

// Reference space: gier turns to the right (seen by the viewer), nick lowers the chin (positive), roll tilts to the left
export function raum({ gier = 0, nick = 0, roll = 0, um = [0, 0, 0], nach = [0, 0, 0] } = {}) {
    const g = gier * PI / 180, n = nick * PI / 180, r = roll * PI / 180, cg = cos(g), sg = sin(g), cn = cos(n), sn = sin(n), cr = cos(r), sr = sin(r)
    const Y = [cg, 0, sg, 0, 1, 0, -sg, 0, cg], X = [1, 0, 0, 0, cn, -sn, 0, sn, cn], Z = [cr, -sr, 0, sr, cr, 0, 0, 0, 1]
    const mal = (a, b) => { const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return c }
    const m = mal(Z, mal(Y, X)), o = [um[0] + nach[0], um[1] + nach[1], um[2] + nach[2]]
    return {
        m, um, o,
        hin: ([x, y, z]) => { x -= um[0]; y -= um[1]; z -= um[2]; return [m[0] * x + m[1] * y + m[2] * z + o[0], m[3] * x + m[4] * y + m[5] * z + o[1], m[6] * x + m[7] * y + m[8] * z + o[2]] },
        her: ([x, y, z]) => { x -= o[0]; y -= o[1]; z -= o[2]; return [m[0] * x + m[3] * y + m[6] * z + um[0], m[1] * x + m[4] * y + m[7] * z + um[1], m[2] * x + m[5] * y + m[8] * z + um[2]] }
    }
}
export const WELT = raum()
export const teil = (name, stoff, f, r = WELT, mehr = {}) => Object.assign({ name, stoff, f, raum: r }, mehr)

// ---- Capture

// Bounding box by coarse sampling, so that distant parts cost no computing time
function huelle(t) {
    if (t.kasten) return t.kasten
    const lo = [99, 99, 99], hi = [-99, -99, -99]
    const tief = (x, y, z, h) => { // Cube with half edge h: only subdivide further if the shape can touch it
        if (t.f(x, y, z) > h * 1.74 + 0.3) return
        if (h < 1.6) { const p = [x, y, z]; for (let c = 0; c < 3; c++) { if (p[c] - h < lo[c]) lo[c] = p[c] - h; if (p[c] + h > hi[c]) hi[c] = p[c] + h } return }
        if (x - h > lo[0] && y - h > lo[1] && z - h > lo[2] && x + h < hi[0] && y + h < hi[1] && z + h < hi[2]) return
        h /= 2; for (let a = -1; a < 2; a += 2) for (let b = -1; b < 2; b += 2) for (let c = -1; c < 2; c += 2) tief(x + a * h, y + b * h, z + c * h, h)
    }
    for (let z = -26; z < 27; z += 10) for (let y = -35; y < 36; y += 10) for (let x = -30; x < 31; x += 10) tief(x, y, z, 5)
    return lo[0] > 90 ? [0, 0, 0, -1, -1, -1] : [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, (hi[0] - lo[0]) / 2 + 0.3, (hi[1] - lo[1]) / 2 + 0.3, (hi[2] - lo[2]) / 2 + 0.3]
}
// Remember distances on a grid: a corner value is only computed when a ray needs it
export const gemerkt = (f, kasten, q = 0.28) => raster(f, kasten, q)
function raster(f, [mx, my, mz, hx, hy, hz], fein) {
    if (hx < 0) return () => 99
    const q = Math.max(fein || 0.3, Math.max(hx, hy, hz) / 75), r = 1.2, x0 = mx - hx - r, y0 = my - hy - r, z0 = mz - hz - r
    const a = Math.ceil((2 * hx + 2 * r) / q) + 2, b = Math.ceil((2 * hy + 2 * r) / q) + 2, c = Math.ceil((2 * hz + 2 * r) / q) + 2, ab = a * b, g = new Float32Array(ab * c).fill(1e9)
    const eck = (i, j, k) => { const n = k * ab + j * a + i; let v = g[n]; if (v > 1e8) g[n] = v = f(x0 + i * q, y0 + j * q, z0 + k * q); return v }
    return (x, y, z) => {
        const u = (x - x0) / q, v = (y - y0) / q, w = (z - z0) / q
        if (u < 0 || v < 0 || w < 0 || u >= a - 1 || v >= b - 1 || w >= c - 1) return f(x, y, z)
        const nah = eck(floor(u + 0.5), floor(v + 0.5), floor(w + 0.5))
        if (nah > q * 4) return nah - q * 0.9
        const i = floor(u), j = floor(v), k = floor(w), s = u - i, t = v - j, o = w - k
        const p = (eck(i, j, k) * (1 - s) + eck(i + 1, j, k) * s) * (1 - t) + (eck(i, j + 1, k) * (1 - s) + eck(i + 1, j + 1, k) * s) * t
        return p * (1 - o) + ((eck(i, j, k + 1) * (1 - s) + eck(i + 1, j, k + 1) * s) * (1 - t) + (eck(i, j + 1, k + 1) * (1 - s) + eck(i + 1, j + 1, k + 1) * s) * t) * o
    }
}

export function aufnehmen(szene, { w, h, s, x: X0, y: Y0, zelle = 2, rand = 7, licht = [-0.56, 0.62, 0.62], gegen = [0.8, 0.25, -0.5], schattenlaenge = 26, ferne = -20, glaetten = 2, speicher = "" }) {
    const teile = szene.flat(9).filter(Boolean), raeume = [...new Set(teile.map(t => t.raum))]
    const nT = teile.length, K = teile.map(huelle), R = teile.map(t => raeume.indexOf(t.raum)), Fn = teile.map(t => t.f), nR = raeume.length
    const M = raeume.map(r => r.m), O = raeume.map(r => r.o), U = raeume.map(r => r.um), lx = new Float64Array(nR), ly = new Float64Array(nR), lz = new Float64Array(nR)
    let treffer = -1
    const schatten = teile.map(t => t.schatten !== false), gitter = teile.map((t, i) => raster(t.f, K[i], t.fein))
    function abstand(x, y, z, nurSchatten) {
        for (let i = 0; i < nR; i++) { const m = M[i], a = x - O[i][0], b = y - O[i][1], c = z - O[i][2]; lx[i] = m[0] * a + m[3] * b + m[6] * c + U[i][0]; ly[i] = m[1] * a + m[4] * b + m[7] * c + U[i][1]; lz[i] = m[2] * a + m[5] * b + m[8] * c + U[i][2] }
        let best = 40; treffer = -1
        for (let i = 0; i < nT; i++) {
            if (nurSchatten && !schatten[i]) continue
            const r = R[i], k = K[i], a = abs(lx[r] - k[0]) - k[3], b = abs(ly[r] - k[1]) - k[4], c = abs(lz[r] - k[2]) - k[5]
            const d = sqrt((a > 0 ? a * a : 0) + (b > 0 ? b * b : 0) + (c > 0 ? c * c : 0))
            if (d >= best) continue
            if (d > 1) { best = d; treffer = -1; continue }
            let e = gitter[i](lx[r], ly[r], lz[r])
            if (!nurSchatten && e < 0.22 && e < best + 0.15) e = Fn[i](lx[r], ly[r], lz[r])
            if (e < best) { best = e; treffer = i }
        }
        return best
    }
    const gw = Math.ceil(w / zelle) + 2 * rand, gh = Math.ceil(h / zelle) + 2 * rand, n = gw * gh
    const id = new Int16Array(n).fill(-1), tiefe = new Float32Array(n).fill(-99), ton = new Float32Array(n), roh = new Float32Array(n), hell = new Float32Array(n), kante = new Float32Array(n), wurf = new Float32Array(n)
    const nx = new Float32Array(n), ny = new Float32Array(n), nz = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n)
    const L = eins(licht), G = eins(gegen), E = teile.map(t => t.e || 0.05)
    const felder = [tiefe, roh, hell, kante, wurf, nx, ny, nz, px, py, pz], da = speicher && existsSync(speicher) ? readFileSync(speicher) : null
    if (da) { id.set(new Int16Array(da.buffer.slice(da.byteOffset, da.byteOffset + n * 2))); felder.forEach((f, i) => f.set(new Float32Array(da.buffer.slice(da.byteOffset + n * 2 + i * n * 4, da.byteOffset + n * 2 + (i + 1) * n * 4)))) }
    else for (let j = 0, i = 0; j < gh; j++) for (let k = 0; k < gw; k++, i++) {
        const sx = (k - rand + 0.5) * zelle, sy = (j - rand + 0.5) * zelle, x = (sx - X0) / s, y = (Y0 - sy) / s
        let z = 26, d = 1, t = -1
        for (let q = 0; q < 110 && z > ferne; q++) { d = abstand(x, y, z, false); if (d < 0.012) { t = treffer; break } z -= d * 0.82 }
        if (t < 0) { if (d < 0.06 && treffer >= 0 && z > ferne) t = treffer; else continue }
        const e = E[t], r = R[t], f = Fn[t], a = lx[r], b = ly[r], c = lz[r], m = M[r]
        const f1 = f(a + e, b - e, c - e), f2 = f(a - e, b - e, c + e), f3 = f(a - e, b + e, c - e), f4 = f(a + e, b + e, c + e)
        const u = f1 - f2 - f3 + f4, v = -f1 - f2 + f3 + f4, o = -f1 + f2 - f3 + f4, l = hypot(u, v, o) || 1
        const Nx = (m[0] * u + m[1] * v + m[2] * o) / l, Ny = (m[3] * u + m[4] * v + m[5] * o) / l, Nz = (m[6] * u + m[7] * v + m[8] * o) / l
        id[i] = t; tiefe[i] = z; nx[i] = Nx; ny[i] = Ny; nz[i] = Nz; px[i] = a; py[i] = b; pz[i] = c
        const diff = Nx * L[0] + Ny * L[1] + Nz * L[2]
        let sch = 1
        if (diff > 0) { let g = 0.35; const ax = x + Nx * 0.3, ay = y + Ny * 0.3, az = z + Nz * 0.3; for (let q = 0; q < 40 && g < schattenlaenge; q++) { const dd = abstand(ax + L[0] * g, ay + L[1] * g, az + L[2] * g, true); sch = min(sch, 9 * (dd + 0.06) / g); if (dd < -0.06) { sch = 0; break } g += max(0.2, dd * 0.9) } sch = klemm(sch) }
        let ao = 0, gew = 1; for (let q = 1; q < 5; q++) { const g = 0.45 * q; ao += (g - abstand(x + Nx * g, y + Ny * g, z + Nz * g, true)) * gew; gew *= 0.62 }
        ao = klemm(1 - ao * 0.62)
        wurf[i] = sch
        roh[i] = klemm(max(0, diff) * (0.12 + 0.88 * sch) * (0.7 + 0.3 * ao) + (0.16 + 0.07 * Ny) * ao)
        kante[i] = max(0, Nx * G[0] + Ny * G[1] + Nz * G[2]) * ao
        const hx = L[0], hy = L[1], hz = L[2] + 1, hl = hypot(hx, hy, hz); hell[i] = Math.pow(max(0, (Nx * hx + Ny * hy + Nz * hz) / hl), 24) * sch
    }
    if (speicher && !da) writeFileSync(speicher, Buffer.concat([id, ...felder].map(f => Buffer.from(f.buffer))))
    // Calm the brightness within a part
    ton.set(roh)
    for (let q = 0; q < glaetten; q++) { const alt = Float32Array.from(ton); for (let j = 1; j < gh - 1; j++) for (let k = 1; k < gw - 1; k++) { const i = j * gw + k; if (id[i] < 0) continue; let sum = alt[i] * 2, g = 2; for (let c = 0; c < 4; c++) { const o = c === 0 ? i - 1 : c === 1 ? i + 1 : c === 2 ? i - gw : i + gw; if (id[o] === id[i] && abs(tiefe[o] - tiefe[i]) < 0.8) { sum += alt[o]; g++ } } ton[i] = sum / g } }

    // Image region per part, so that areas and hatching do not search the whole sheet
    const feld = teile.map(() => [gw, gh, -1, -1])
    for (let j = 0, i = 0; j < gh; j++) for (let k = 0; k < gw; k++, i++) if (id[i] >= 0) { const f = feld[id[i]]; if (k < f[0]) f[0] = k; if (j < f[1]) f[1] = j; if (k > f[2]) f[2] = k; if (j > f[3]) f[3] = j }
    const b = { feld, teile, gw, gh, id, tiefe, ton, roh, hell, kante, wurf, nx, ny, nz, px, py, pz, zelle, rand, s, X0, Y0, w, h }
    b.form = name => gitter[teile.findIndex(t => t.name === name)]
    b.ort = ([x, y]) => [X0 + x * s, Y0 - y * s]
    b.stelle = (X, Y) => { const k = floor(X / zelle) + rand, j = floor(Y / zelle) + rand; return k < 0 || j < 0 || k >= gw || j >= gh ? -1 : j * gw + k }
    b.sieht = (p, spiel = 0.6) => { const [X, Y] = b.ort(p), i = b.stelle(X, Y); return i >= 0 && tiefe[i] < p[2] + spiel }
    b.nummern = stoff => new Set(teile.map((t, i) => (typeof stoff === "function" ? stoff(t) : t.stoff === stoff || t.name === stoff) ? i : -1).filter(i => i >= 0))
    b.xy = i => [(i % gw - rand + 0.5) * zelle, (floor(i / gw) - rand + 0.5) * zelle]
    b.rahmen = nr => { const f = [gw, gh, -1, -1]; for (const i of nr) { const g = feld[i]; f[0] = min(f[0], g[0]); f[1] = min(f[1], g[1]); f[2] = max(f[2], g[2]); f[3] = max(f[3], g[3]) } return f }
    b.flaeche = (test, mehr) => regionPfad(b, test, mehr)
    b.linien = mehr => linien(b, mehr)
    b.schraffen = mehr => schraffen(b, mehr)
    return b
}

// ---- Areas: edge of an image set as a soft path

const n1 = v => (Math.round(v * 10) / 10).toString()
function weichzug(p, runden, zu) {
    for (let q = 0; q < runden; q++) { const a = p, n = a.length; p = a.map((v, i) => { if (!zu && (i === 0 || i === n - 1)) return v; const l = a[(i - 1 + n) % n], r = a[(i + 1) % n]; return [(l[0] + 2 * v[0] + r[0]) / 4, (l[1] + 2 * v[1] + r[1]) / 4, v[2]] }) }
    return p
}
// nr: search only these parts (faster), test(i) decides per pixel
function regionPfad(b, test, { klein = 14, glatt = 5, je = 2, nr = null } = {}) {
    const { gw, gh, zelle, rand } = b, drin = new Uint8Array(gw * gh)
    const [k0, j0, k1, j1] = nr ? b.rahmen(nr) : [0, 0, gw - 1, gh - 1]; if (k1 < k0) return ""
    for (let j = j0; j <= j1; j++) for (let k = k0, i = j * gw + k0; k <= k1; k++, i++) if (b.id[i] >= 0 && (!nr || nr.has(b.id[i])) && test(i)) drin[i] = 1
    const W = gw + 1, flag = new Uint8Array(W * (gh + 1)), d0 = [1, W, -1, -W]
    const in2 = (k, j) => k >= 0 && j >= 0 && k < gw && j < gh && drin[j * gw + k]
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) if (drin[j * gw + k]) {
        if (!in2(k, j - 1)) flag[j * W + k] |= 1
        if (!in2(k + 1, j)) flag[j * W + k + 1] |= 2
        if (!in2(k, j + 1)) flag[(j + 1) * W + k + 1] |= 4
        if (!in2(k - 1, j)) flag[(j + 1) * W + k] |= 8
    }
    let d = ""
    for (let start = j0 * W; start < (j1 + 2) * W; start++) while (flag[start]) {
        let v = start, r = [0, 1, 2, 3].find(q => flag[v] & 1 << q), p = [], inhalt = 0
        do {
            flag[v] &= ~(1 << r); const x = v % W, y = floor(v / W); p.push([x, y]); const n = v + d0[r], xn = n % W, yn = floor(n / W); inhalt += x * yn - xn * y
            v = n; if (v === start && !(flag[v] & 1 << (r + 1) % 4)) break
            r = [(r + 1) % 4, r, (r + 3) % 4].find(q => flag[v] & 1 << q)
        } while (r !== undefined)
        if (abs(inhalt / 2) < klein) continue
        p = weichzug(p, glatt, true).filter((_, i) => i % je === 0)
        d += "M" + p.map(q => n1((q[0] - rand) * zelle) + " " + n1((q[1] - rand) * zelle)).join("L") + "Z"
    }
    return d
}

// ---- Outlines: boundaries between parts and jumps in depth, as chains { p: [[x, y]…], art: 3 silhouette, 2 part boundary, 1 overlap, zu, von: part in front, seite }

function linien(b, { sprung = 0.8, glatt = 7, kurz = 7 } = {}) {
    const { gw, gh, id, tiefe, zelle, rand } = b, W = gw + 1, waag = new Uint8Array(W * (gh + 1)), senk = new Uint8Array(W * (gh + 1)), vorn = new Map()
    const art = (i, j) => { const a = id[i], c = id[j]; if (a < 0 && c < 0) return 0; if (a < 0 || c < 0) return 3; if (a !== c) { const s = b.teile[a].stumm && b.teile[a].stumm === b.teile[c].stumm; return s ? (abs(tiefe[i] - tiefe[j]) > sprung ? 1 : 0) : 2 } return abs(tiefe[i] - tiefe[j]) > (b.teile[a].sprung || sprung) ? 1 : 0 }
    for (let j = 0; j < gh; j++) for (let k = 0; k < gw; k++) {
        const i = j * gw + k
        if (j) waag[j * W + k] = art(i - gw, i)
        if (k) senk[j * W + k] = art(i - 1, i)
    }
    // Silhouette before part boundary before overlap: strong lines run through, weaker ones end at them
    const nachbar = (v, art) => { const x = v % W, l = []; if (waag[v] === art) l.push([v + 1, waag, v]); if (x && waag[v - 1] === art) l.push([v - 1, waag, v - 1]); if (senk[v] === art) l.push([v + W, senk, v]); if (v >= W && senk[v - W] === art) l.push([v - W, senk, v - W]); return l }
    const ketten = [], besetzt = new Uint8Array(W * (gh + 1)), grad = new Uint8Array(W * (gh + 1))
    for (const art of [3, 2, 1]) {
        for (let v = 0; v < grad.length; v++) { const l = nachbar(v, art).length; grad[v] = l && besetzt[v] ? 9 : l }
        const lauf = (v, erst) => { const p = [v]; let s = erst; for (;;) { s[1][s[2]] = 0; v = s[0]; p.push(v); if (grad[v] !== 2) break; const w = nachbar(v, art); if (!w.length) break; s = w[0] } return { p, art } }
        const neu = []
        for (let v = 0; v < grad.length; v++) if (grad[v] && grad[v] !== 2) for (let l = nachbar(v, art); l.length; l = nachbar(v, art)) neu.push(lauf(v, l[0]))
        for (let v = 0; v < grad.length; v++) if (grad[v]) for (let l = nachbar(v, art); l.length; l = nachbar(v, art)) { const k = lauf(v, l[0]); k.zu = k.p[0] === k.p[k.p.length - 1]; neu.push(k) }
        for (const k of neu) for (const v of k.p) besetzt[v] = 1
        ketten.push(...neu)
    }
    return ketten.filter(k => k.art === 1 ? k.p.length > kurz : k.p.length > 3).map(k => {
        let p = k.p.map(v => [v % W, floor(v / W)]); if (k.zu) p.pop()
        p = weichzug(p, glatt, k.zu).map(q => [(q[0] - rand) * zelle, (q[1] - rand) * zelle])
        const m = p[p.length >> 1], q = p[min(p.length - 1, (p.length >> 1) + 2)], dx = q[0] - m[0], dy = q[1] - m[1], l = hypot(dx, dy) || 1
        const s1 = b.stelle(m[0] - dy / l * 4, m[1] + dx / l * 4), s2 = b.stelle(m[0] + dy / l * 4, m[1] - dx / l * 4), z1 = s1 < 0 ? -99 : tiefe[s1], z2 = s2 < 0 ? -99 : tiefe[s2]
        const seite = z1 > z2 ? 1 : -1, nah = seite > 0 ? s1 : s2, weit = seite > 0 ? s2 : s1
        return { p, art: k.art, zu: !!k.zu, seite, von: nah < 0 ? -1 : id[nah], hinter: weit < 0 ? -1 : id[weit], stufe: abs(z1 - z2) }
    })
}

// Band with its own width per point. Points are thinned out, the edge stays soft.
export function band(p, breite, zu = false) {
    const n = p.length; if (n < 2) return ""
    const li = [], re = []
    for (let i = 0; i < n; i++) {
        const a = p[zu ? (i - 1 + n) % n : max(0, i - 1)], c = p[zu ? (i + 1) % n : min(n - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = hypot(dx, dy) || 1, w = breite(i, i / (n - 1), -dy / l, dx / l) / 2
        li.push([p[i][0] - dy / l * w, p[i][1] + dx / l * w]); re.push([p[i][0] + dy / l * w, p[i][1] - dx / l * w])
    }
    const zug = q => q.map(v => n1(v[0]) + " " + n1(v[1])).join("L")
    return zu ? "M" + zug(li) + "ZM" + zug(re.reverse()) + "Z" : "M" + zug(li) + "L" + zug(re.reverse()) + "Z"
}
export function duenner(p, je) { return p.length <= je * 2 ? p : p.filter((_, i) => i % je === 0 || i === p.length - 1) }
// Ink outline of all chains: light side thin, shadow side strong, free ends fade out. mass(kette) → base width (0 = omit)
export function tuschekontur(b, ketten, mass, { licht = [-0.62, -0.78], saat = 7, je = 3 } = {}) {
    const r = rauschen(saat); let d = ""
    ketten.forEach((k, nr) => {
        const w = mass(k); if (!w) return
        const p = duenner(k.p, je)
        d += band(p, (i, t, a, c) => { const o = k.seite < 0 ? 1 : -1, l = (a * o * licht[0] + c * o * licht[1]), aus = k.zu ? 1 : k.art === 1 ? min(1, 0.25 + 5 * min(t, 1 - t)) : min(1, 0.86 + 3 * min(t, 1 - t)); return max(0.8, w * (0.98 - 0.42 * l) * aus * (1 + 0.22 * r(i * 0.22, nr * 3.7))) }, k.zu)
    })
    return d
}

// ---- Hatching: contour lines of a field on the surface. feld(x, y, z, i) in body coordinates, one line per integer.
//   dunkel(i) → 0 no line … 1 full width. If lines fall too densely (edge of the shape), they are left out.
function schraffen(b, { nur, feld, dunkel, w = [1.2, 3], kurz = 5, saat = 5, luecke = 0.25, eng = 2.4, glatt = 2 }) {
    const { gw, gh, id, tiefe, px, py, pz } = b, n = gw * gh, v = new Float32Array(n), r = rauschen(saat), [k0, j0, k1, j1] = b.rahmen(nur)
    if (k1 < k0) return ""
    for (let j = j0; j <= j1; j++) for (let i = j * gw + k0; i <= j * gw + k1; i++) if (id[i] >= 0 && nur.has(id[i])) v[i] = feld(px[i], py[i], pz[i], i)
    const an = new Map(), verb = (a, c) => { if (!an.has(a)) an.set(a, []); an.get(a).push(c) }, ort = new Map()
    for (let j = j0; j < min(gh - 1, j1 + 1); j++) for (let k = k0; k < min(gw - 1, k1 + 1); k++) {
        const a = j * gw + k, c = a + 1, d = a + gw + 1, e = a + gw, t = id[a]
        if (t < 0 || !nur.has(t) || id[c] !== t || id[d] !== t || id[e] !== t) continue
        if (abs(tiefe[a] - tiefe[d]) > 1.1 || abs(tiefe[c] - tiefe[e]) > 1.1) continue
        const lo = min(v[a], v[c], v[d], v[e]), hi = max(v[a], v[c], v[d], v[e])
        if (hi - lo > 0.95 || floor(hi) === floor(lo)) continue
        const q = floor(hi), treff = []
        const seite = (i, o, key, x, y, dx, dy) => { const f = v[i] - q, g = v[o] - q; if (f < 0 === g < 0) return; const u = f / (f - g), s = key * 32 + ((q % 32) + 32) % 32; treff.push(s); if (!ort.has(s)) ort.set(s, [x + dx * u, y + dy * u, i]) }
        seite(a, c, a * 2, k, j, 1, 0); seite(c, d, c * 2 + 1, k + 1, j, 0, 1); seite(e, d, e * 2, k, j + 1, 1, 0); seite(a, e, a * 2 + 1, k, j, 0, 1)
        if (treff.length >= 2) verb(treff[0], treff[1]), verb(treff[1], treff[0])
        if (treff.length === 4) verb(treff[2], treff[3]), verb(treff[3], treff[2])
    }
    const weg = new Set(); let aus = "", nr = 0
    const zug = start => {
        const p = [start]; weg.add(start)
        for (let at = start; ;) { const w = an.get(at).find(q => !weg.has(q)); if (w === undefined) break; weg.add(w); p.push(w); at = w }
        return p
    }
    const ketten = []
    for (const [s, l] of an) if (l.length === 1 && !weg.has(s)) ketten.push(zug(s))
    for (const s of an.keys()) if (!weg.has(s)) ketten.push(zug(s))
    for (const k of ketten) {
        nr++
        let p = k.map(s => ort.get(s)), lauf = []
        p = weichzug(p, glatt, false)
        const schluss = () => {
            if (lauf.length >= kurz) { const q = duenner(lauf, 2), m = q.length - 1; aus += band(q.map(o => [(o[0] - b.rand + 0.5) * b.zelle, (o[1] - b.rand + 0.5) * b.zelle]), (i, t) => (w[0] + (w[1] - w[0]) * q[i][3]) * min(1, 0.3 + 3.2 * min(t, 1 - t) + (m < 3 ? 0.4 : 0))) }
            lauf = []
        }
        for (let i = 0; i < p.length; i++) {
            const o = p[i], du = dunkel(o[2]) + luecke * r(i * 0.06, nr * 5.3), nb = p[min(p.length - 1, i + 1)], st = abs(v[o[2]] - v[min(n - 1, o[2] + 1)]) + abs(v[o[2]] - v[min(n - 1, o[2] + gw)])
            if (du > 0.02 && st * eng < 1.6) lauf.push([o[0], o[1], o[2], klemm(du)]); else schluss()
            if (hypot(nb[0] - o[0], nb[1] - o[1]) > 3) schluss()
        }
        schluss()
    }
    return aus
}

// ---- Drawing on the surface

// Point of the shape f that is hit from the front (along z) at position x, y, in body coordinates
export function auf(f, x, y, von = 16) { let z = von; for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < 0.01) break; z -= d * 0.8; if (z < -12) break } return [x, y, z] }
