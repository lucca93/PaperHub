// Landscape: components for places, scenes, map and battle grounds of WASTELAND.
// The core is a small camera: buildings, vehicles and pipes stand in space in metres and are drawn onto the sheet in perspective.
// Light and haze come from a shared mood, so all parts of an image fit together.
//
//   const M = stimmung({ dunst: "#E3D6B0", licht: "#F6DFA0", schatten: "#3E4A5C", himmel: "#EADBAE" })
//   const K = kamera({ cx: 750, horizont: 260, f: 1000, auge: 5, sicht: 160 })
//   bild.push(bau(K, M, { x: -14, z: 40, b: 12, t: 9, h: 18, dreh: 20, art: "altbau", saat: 4 }))
//
// Every component returns finished SVG text. Order in the image: distant things first. Dimensions in metres, z is the depth, y the height.
import { F, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, korn, kreisPfad } from "./stift.mjs"

const n1 = v => { const s = (Math.round(v * 10) / 10).toString(); return s === "-0" ? "0" : s }
const klemme = (v, a, b) => v < a ? a : v > b ? b : v
const zwischen = (a, b, t) => a + (b - a) * t
const auf2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

let clipNr = 0   // running number for crops

// ---- Points and areas on the sheet

// Soft line as a sequence of points. Points [x, y] or [x, y, 1] (corner) as in stift.mjs
export function glatt(pts, zu = true, fein = 7) {
    const n = pts.length, out = [], g = i => zu ? pts[(i + n) % n] : pts[klemme(i, 0, n - 1)]
    for (let i = 0; i < (zu ? n : n - 1); i++) {
        const b = g(i), c = g(i + 1), a = b[2] ? b : g(i - 1), e = c[2] ? c : g(i + 2)
        out.push([b[0], b[1]])
        if (b[2] && c[2]) continue
        const p = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], q = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
        const k = klemme(Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / fein), 1, 40)
        for (let j = 1; j < k; j++) { const t = j / k, s = 1 - t, A = s * s * s, B = 3 * s * s * t, C = 3 * s * t * t, D = t * t * t; out.push([A * b[0] + B * p[0] + C * q[0] + D * c[0], A * b[1] + B * p[1] + C * q[1] + D * c[1]]) }
    }
    if (!zu) out.push([pts[n - 1][0], pts[n - 1][1]])
    return out
}
export const inhalt = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 }
const rechtsum = p => inhalt(p) < 0 ? p.slice().reverse() : p
export const kiste2 = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of p) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1] } return [a, b, c, d] }
// Intersection of an area with a convex area
export function schnitt(was, mit) {
    const c = rechtsum(mit); let out = was
    for (let i = 0; i < c.length && out.length; i++) {
        const a = c[i], b = c[(i + 1) % c.length], innen = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), ein = out; out = []
        for (let j = 0; j < ein.length; j++) {
            const p = ein[j], q = ein[(j + 1) % ein.length], u = innen(p), v = innen(q)
            if (u >= 0) out.push(p)
            if ((u >= 0) !== (v >= 0)) out.push(auf2(p, q, u / (u - v)))
        }
    }
    return out
}
export function huelle(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), halb = l => { const h = []; for (const q of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) } h.pop(); return h }
    return halb(p).concat(halb(p.reverse()))
}
// Jagged line between two points (without the end point)
export function zacken(r, a, b, amp, schritt = 14) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / schritt)), out = [a], nx = -(b[1] - a[1]) / (l || 1), ny = (b[0] - a[0]) / (l || 1)
    for (let i = 1; i < n; i++) { const t = (i + r.um(0.32)) / n, d = r.um(amp); out.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]) }
    return out
}
// Irregular blob around a centre
export function klecks(r, x, y, rx, ry = rx, rau = 0.2, n = 12, eckigkeit = 0) {
    const v = r() * 7, p = []
    for (let i = 0; i < n; i++) { const a = v + i / n * Math.PI * 2, d = 1 + r.um(rau); p.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]) }
    return eckigkeit ? p : glatt(p, true, Math.max(3, Math.min(rx, ry) / 3))
}
// Strip around a line, width from d0 to d1
export function streifen(pts, d0, d1 = d0) {
    const n = pts.length, l = [], q = []
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = (d0 + (d1 - d0) * i / (n - 1)) / 2, nx = -(b[1] - a[1]) / h * d, ny = (b[0] - a[0]) / h * d; l.push([pts[i][0] + nx, pts[i][1] + ny]); q.push([pts[i][0] - nx, pts[i][1] - ny]) }
    return l.concat(q.reverse())
}

// ---- Ink

export const voll = (p, farbe, o) => form(Array.isArray(p[0][0]) ? p.map(q => eckig(q)).join("") : eckig(p), farbe, o)
const winzig = p => { const [a, b, c, d] = kiste2(Array.isArray(p[0][0]) ? p.flat() : p); return (c - a) * (d - b) < 1100 }   // Nobody sees grain on the smallest areas
export const textur = (p, art = "wash", o) => winzig(p) ? "" : korn(Array.isArray(p[0][0]) ? p.map(q => eckig(q)).join("") : eckig(p), art, art === "schmutz" ? Math.round((o === undefined ? 1 : o) * 58) / 100 : o)
// Outline, stronger on the shadow side (bottom, right)
export function umriss(p, w = 3, farbe = F.tinte, { zu = true, betont = 1.7, o } = {}) {
    let schwer = ""
    if (betont > 1 && zu) {
        const s = inhalt(p) < 0 ? -1 : 1; let offen = false
        for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], nx = (b[1] - a[1]) * s, ny = -(b[0] - a[0]) * s, l = Math.hypot(nx, ny) || 1; if ((nx * 0.6 + ny * 0.8) / l > 0.15) { schwer += offen ? `L${n1(b[0])} ${n1(b[1])}` : `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`; offen = true } else offen = false }
    }
    return linie(eckig(p, zu), w, farbe, o) + (schwer ? linie(schwer, w * betont, farbe, o) : "")
}
// Single pen stroke from a to b, widest in the middle. bauch: sideways bulge
export const zug = (a, b, w, bauch = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, mx = (a[0] + b[0]) / 2 + nx * bauch, my = (a[1] + b[1]) / 2 + ny * bauch; return `M${n1(a[0])} ${n1(a[1])}Q${n1(mx + nx * w)} ${n1(my + ny * w)} ${n1(b[0])} ${n1(b[1])}Q${n1(mx - nx * w)} ${n1(my - ny * w)} ${n1(a[0])} ${n1(a[1])}Z` }
// Blade of grass: wide at the bottom, pointed at the top
export const halm = (x, y, dx, h, w) => `M${n1(x - w / 2)} ${n1(y)}Q${n1(x + dx * 0.25 - w * 0.4)} ${n1(y - h * 0.6)} ${n1(x + dx)} ${n1(y - h)}Q${n1(x + dx * 0.35 + w * 0.4)} ${n1(y - h * 0.5)} ${n1(x + w / 2)} ${n1(y)}Z`
// Hatching made of single pen strokes, clipped to the area. ton(x, y) from 0 (light, empty) to 1 (dense) lets it fade out
export function strichlage(p, { winkel = 45, abstand = 7, w = 1.5, farbe = F.tinte, o = 0.7, ton = null, saat = 7, luecke = 0.12, bauch = 0 } = {}) {
    const ringe = Array.isArray(p[0][0]) ? p : [p], g = winkel * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), r = zufall(saat), hin = q => [q[0] * c + q[1] * s, -q[0] * s + q[1] * c], her = (x, y) => [x * c - y * s, x * s + y * c]
    const R = ringe.map(k => k.map(hin)); let lo = 1e9, hi = -1e9; for (const k of R) for (const q of k) { if (q[1] < lo) lo = q[1]; if (q[1] > hi) hi = q[1] }
    let d = ""
    const setze = (x0, x1, y) => { const l = x1 - x0; if (l < abstand * 0.5) return; d += zug(her(x0 + r() * l * luecke, y + r.um(abstand * 0.12)), her(x1 - r() * l * luecke, y + r.um(abstand * 0.12)), w * r.von(0.7, 1.1), bauch * l) }
    for (let y = lo + abstand * r(); y < hi; y += abstand * r.von(0.82, 1.18)) {
        const xs = []
        for (const k of R) for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) }
        xs.sort((a, b) => a - b)
        for (let i = 0; i + 1 < xs.length; i += 2) {
            if (!ton) { setze(xs[i], xs[i + 1], y); continue }
            const schwelle = r.von(0.08, 0.92), k = Math.max(1, Math.ceil((xs[i + 1] - xs[i]) / (abstand * 1.6))), st = (xs[i + 1] - xs[i]) / k; let ab = null
            for (let j = 0; j <= k; j++) { const x = xs[i] + j * st, q = her(x, y), an = j < k && ton(q[0], q[1]) > schwelle; if (an && ab === null) ab = x; if (!an && ab !== null) { setze(ab, x, y); ab = null } }
        }
    }
    return d ? form(d, farbe, o) : ""
}
// Several areas merged into one silhouette (branches, foliage)
export function verbund(polys, farbe, w = 3, tinte = F.tinte) {
    const d = polys.map(p => eckig(rechtsum(p))).join("")
    return (w ? `<path d="${d}" fill="${tinte}" stroke="${tinte}" stroke-width="${n1(w * 2)}" stroke-linejoin="round"/>` : "") + `<path d="${d}" fill="${farbe}"/>`
}
export const verlaufTon = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy; return (x, y) => ((x - x0) * dx + (y - y0) * dy) / l }

// ---- Mood: light, shadow and haze of an image

export function stimmung({ dunst = F.dunst, licht = "#FBE9B8", schatten = "#3A4654", himmel = dunst, sonne = [-0.55, 0.72, -0.42], kraft = 1, tinte = F.tinte } = {}) {
    const l = Math.hypot(...sonne), S = sonne.map(v => v / l)
    return {
        dunst, himmel, sonne: S, licht, schatten,
        hell: n => n[0] * S[0] + n[1] * S[1] + n[2] * S[2],
        // colour at brightness −1 … 1 at distance fern (0 near, 1 vanished)
        ton: (farbe, hell = 0.3, fern = 0) => { const f = hell > 0.44 ? misch(farbe, licht, 0.3 * kraft) : hell > 0.12 ? misch(farbe, schatten, 0.14 * kraft) : misch(farbe, schatten, 0.46 * kraft); return fern ? misch(f, dunst, fern) : f },
        tinte: (fern = 0) => fern ? misch(tinte, misch(dunst, schatten, 0.25), klemme(fern * 0.95, 0, 1)) : tinte
    }
}

// ---- Camera

const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const laenge3 = a => Math.hypot(a[0], a[1], a[2])
const ein3 = a => { const l = laenge3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export function kamera({ cx = 750, horizont = 260, f = 1000, auge = 5, sicht = 200 } = {}) {
    return {
        cx, horizont, f, auge, sicht,
        p: (x, y, z) => { const t = Math.max(0.4, z); return [cx + f * x / t, horizont - f * (y - auge) / t] },
        mass: z => f / Math.max(0.4, z),
        fern: z => klemme(1 - Math.exp(-z / sicht), 0, 0.93),
        // Ground point below a point on the sheet
        boden: (px, py) => { const z = f * auge / Math.max(1, py - horizont); return [(px - cx) * z / f, z] },
        blick: o => [-o[0], auge - o[1], -o[2]]
    }
}
// Plane in space: origin o, direction u (to the right as seen from outside), v (up). E(a, b, t) returns the sheet point, t goes inwards
export function ebene(K, o, u, v = [0, 1, 0]) {
    u = ein3(u); v = ein3(v)
    const n = kreuz(v, u), E = (a, b, t = 0) => K.p(o[0] + u[0] * a + v[0] * b - n[0] * t, o[1] + u[1] * a + v[1] * b - n[1] * t, o[2] + u[2] * a + v[2] * b - n[2] * t)
    E.n = n; E.o = o; E.u = u; E.v = v
    const s = K.blick(o); E.sichtbar = n[0] * s[0] + n[1] * s[1] + n[2] * s[2] > 0
    E.eck = (a, b, w, h, t = 0) => [E(a, b, t), E(a + w, b, t), E(a + w, b + h, t), E(a, b + h, t)]
    E.weg = (pts, t = 0) => pts.map(p => E(p[0], p[1], p[2] === undefined ? t : p[2]))
    return E
}
const drehen = (x, z, dreh) => { const c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180); return (a, b) => [x + a * c - b * s, z + a * s + b * c] }

// Area in space with tone according to the incidence of light, hatching in the shadow and outline
export function tafel(K, M, E, uv, farbe, { fern = 0, w = 3, t = 0, hell, korn: k = true, rost = 0, schmutz = 0, strich = true, kontur = true, abstand, winkel = 62, saat = 3 } = {}) {
    const p = E.weg(uv, t), h = hell === undefined ? M.hell(E.n) : hell, out = [voll(p, M.ton(farbe, h, fern))]
    if (k) out.push(textur(p))
    if (schmutz) out.push(textur(p, "schmutz", schmutz))
    if (rost) out.push(textur(p, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1 - fern))
    if (strich && h < 0.44) out.push(strichlage(p, { winkel, abstand: abstand || klemme(w * 2.6, 4, 9), w: klemme(w * 0.5, 0.7, 1.7), farbe: M.tinte(fern), o: h < 0.12 ? 0.62 : 0.32, saat, luecke: h < 0.12 ? 0.06 : 0.3 }))
    if (kontur) out.push(umriss(p, w, M.tinte(fern)))
    return out.join("")
}
// Cuboid on the ground (or at height y). auf(E, seite, masse) paints details on visible sides: 0 front, 1 right, 2 back, 3 left, 4 top, 5 bottom
export function quader(K, M, { x, y = 0, z, b, h, t, dreh = 0, farbe = F.beton, fern = K.fern(z), w = klemme(K.mass(z) * 0.09, 1, 4.5), auf, deckel = farbe, ...mehr }) {
    const d = drehen(x, z, dreh), e = [d(-b / 2, -t / 2), d(b / 2, -t / 2), d(b / 2, t / 2), d(-b / 2, t / 2)], out = [], seiten = []
    for (let i = 0; i < 4; i++) { const A = e[i], B = e[(i + 1) % 4], L = i % 2 ? t : b; seiten.push([ebene(K, [A[0], y, A[1]], [B[0] - A[0], 0, B[1] - A[1]]), i, L, h]) }
    const quer = [e[1][0] - e[0][0], 0, e[1][1] - e[0][1]], tief = [e[3][0] - e[0][0], 0, e[3][1] - e[0][1]]
    seiten.push([ebene(K, [e[0][0], y + h, e[0][1]], quer, tief), 4, b, t]); seiten.push([ebene(K, [e[3][0], y, e[3][1]], quer, tief.map(v => -v)), 5, b, t])
    for (const [E, i, L, H] of seiten) if (E.sichtbar) { out.push(tafel(K, M, E, [[0, 0], [L, 0], [L, H], [0, H]], i === 4 ? deckel : farbe, { fern, w, ...mehr })); if (auf) out.push(auf(E, i, [L, H]) || "") }
    return out.join("")
}
// Pipe, tower, barrel, chimney: truncated cone from p0 to p1 with the radii r0, r1
export function rohr(K, M, p0, p1, r0, r1 = r0, { farbe = F.stahl, fern = K.fern((p0[2] + p1[2]) / 2), w = klemme(K.mass((p0[2] + p1[2]) / 2) * 0.09, 1, 4.5), rost = 0, schmutz = 0, n = 22, ringe = [], deckel = farbe, offen = false, kontur = true, abstand, kappen = true } = {}) {
    const a = ein3([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]), e1 = ein3(kreuz(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), e2 = kreuz(a, e1)
    const punkt = (t, k, mehr = 0) => { const g = k / n * Math.PI * 2, R = zwischen(r0, r1, t) + mehr; return [0, 1, 2].map(i => zwischen(p0[i], p1[i], t) + (e1[i] * Math.cos(g) + e2[i] * Math.sin(g)) * R) }
    const ring = (t, mehr) => Array.from({ length: n }, (_, k) => K.p(...punkt(t, k, mehr))), u = ring(0), o = ring(1), h = huelle(u.concat(o)), out = [voll(h, M.ton(farbe, 0.3, fern))], hell = [], dunkel = []
    const nah = k => { const g = (k + 0.5) / n * Math.PI * 2, N = [0, 1, 2].map(i => e1[i] * Math.cos(g) + e2[i] * Math.sin(g)), s = K.blick(punkt(0.5, k)); return [N, N[0] * s[0] + N[1] * s[1] + N[2] * s[2] > 0] }
    for (let k = 0; k < n; k++) { const [N, da] = nah(k); if (!da) continue; const v = M.hell(N), q = [u[k], u[(k + 1) % n], o[(k + 1) % n], o[k]]; if (v > 0.5) hell.push(rechtsum(q)); else if (v < 0.08) dunkel.push(rechtsum(q)) }
    if (hell.length) out.push(voll(hell, M.ton(farbe, 0.6, fern))); if (dunkel.length) out.push(voll(dunkel, M.ton(farbe, 0, fern)))
    out.push(textur(h)); if (schmutz) out.push(textur(h, "schmutz", schmutz)); if (rost) out.push(textur(h, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1 - fern))
    const g = Math.atan2(o[0][1] - u[0][1], o[0][0] - u[0][0]) * 180 / Math.PI
    if (dunkel.length) out.push(strichlage(huelle(dunkel.flat()), { winkel: g + 90 + 14, abstand: abstand || klemme(w * 2.4, 3.6, 8), w: klemme(w * 0.5, 0.7, 1.7), farbe: M.tinte(fern), o: 0.6, saat: Math.round(r0 * 91 + p0[0] * 7) }))
    const sicht = Array.from({ length: n }, (_, k) => nah(k)[1]), anf = sicht.findIndex((v, k) => v && !sicht[(k + n - 1) % n]), zahl = sicht.filter(Boolean).length
    if (anf >= 0) for (const [t, breit, f] of ringe) { const u1 = ring(t - breit / 2, r0 * 0.05), o1 = ring(t + breit / 2, r0 * 0.05), ar = q => Array.from({ length: zahl + 1 }, (_, k) => q[(anf + k) % n]), q = ar(u1).concat(ar(o1).reverse()), d = dunkel.length ? schnitt(q, huelle(dunkel.flat())) : []; out.push(voll(q, M.ton(f || farbe, 0.5, fern)), d.length > 2 ? voll(d, M.ton(f || farbe, 0, fern)) : "", umriss(q, w * 0.7, M.tinte(fern))) }
    if (kontur) out.push(umriss(h, w, M.tinte(fern)))
    const s0 = K.blick(p0), s1 = K.blick(p1), v0 = -(a[0] * s0[0] + a[1] * s0[1] + a[2] * s0[2]) > 0, v1 = a[0] * s1[0] + a[1] * s1[1] + a[2] * s1[2] > 0
    if (kappen) for (const [da, q, N] of [[v0, u, a.map(v => -v)], [v1, o, a]]) if (da) out.push(voll(q, offen ? M.ton(dunkler(farbe, 0.5), 0, fern) : M.ton(deckel, M.hell(N), fern)), umriss(q, w * 0.8, M.tinte(fern)))
    return out.join("")
}
// Line between points in space (struts, cables, railings)
export const strebe = (K, a, b, w, farbe) => { const p = K.p(...a), q = K.p(...b); return linie(`M${n1(p[0])} ${n1(p[1])}L${n1(q[0])} ${n1(q[1])}`, w, farbe) }
export function kabel(a, b, durchhang, w = 1.6, farbe = F.tinte, o) { return linie(`M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 + durchhang * 2)} ${n1(b[0])} ${n1(b[1])}`, w, farbe, o) }

// ---- Facades

// Collects many small areas per colour so that the image stays small
const topf = () => ({ laib: [], dunkel: [], licht: [], sims: [], glas: [], brett: [], schatten: [], warm: [], strich: "", fein: "" })
function leeren(S, M, farbe, fern, w, bunt = {}) {
    const f = (l, c, o) => l.length ? voll(l, c, o) : "", t = M.tinte(fern)
    return f(S.schatten, M.ton(farbe, 0, fern), 0.85) + f(S.laib, M.ton(dunkler(farbe, 0.18), 0, fern)) + f(S.dunkel, misch(misch(F.nacht, M.schatten, 0.35), M.dunst, klemme(fern * 1.02, 0, 0.95))) + f(S.licht, misch(M.himmel, M.dunst, fern * 0.6)) + f(S.glas, misch(bunt.glas || F.stahlhell, M.dunst, fern), 0.85)
        + f(S.sims, M.ton(heller(farbe, 0.2), 0.6, fern)) + f(S.brett, M.ton(F.holz, 0.3, fern)) + (S.strich ? linie(S.strich, w * 0.55, t) : "") + (S.fein ? linie(S.fein, w * 0.34, t, 0.75) : "")
}
const linienzug2 = p => L2(p)
const L2 = p => `M${n1(p[0][0])} ${n1(p[0][1])}` + p.slice(1).map(q => `L${n1(q[0])} ${n1(q[1])}`).join("")
// Opening with reveal. hin: the sky shines through (no roof any more)
function oeffnung(E, S, u, v, b, h, tief, hin) {
    const a = E.eck(u, v, b, h), i = schnitt(E.eck(u, v, b, h, tief), a)
    S.laib.push(rechtsum(a)); if (i.length > 2) (hin ? S.licht : S.dunkel).push(rechtsum(i))
}
function fenster(r, E, S, u, v, b, h, px, hin, reich = 1) {
    oeffnung(E, S, u, v, b, h, 0.32, hin)
    const g = b * px
    if (g < 5) return
    S.strich += L2(E.eck(u, v, b, h)) + "Z"
    S.sims.push(rechtsum(E.eck(u - 0.12, v - 0.2, b + 0.24, 0.2)))
    const q = r()
    if (g > 8 && q < 0.3 * reich) { S.strich += L2([E(u + b / 2, v, 0.15), E(u + b / 2, v + h, 0.15)]) + (r() < 0.6 ? L2([E(u, v + h * 0.62, 0.15), E(u + b, v + h * 0.62, 0.15)]) : "") }
    else if (g > 8 && q < 0.42 * reich) { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const y = v + h * (0.12 + i / n * 0.8), s = r.um(0.18); S.brett.push(rechtsum([E(u - 0.15, y + s), E(u + b + 0.15, y - s), E(u + b + 0.15, y - s + 0.24), E(u - 0.15, y + s + 0.24)])) } }
    else if (g > 7 && q < 0.58 * reich) S.glas.push(rechtsum([E(u, v, 0.2), E(u + b * r.von(0.3, 0.8), v, 0.2), E(u + b * r.von(0.1, 0.4), v + h * r.von(0.3, 0.6), 0.2), E(u, v + h * r.von(0.5, 0.95), 0.2)]))
    else if (g > 10 && q < 0.66 * reich) { const s = [E(u, v + h, 0.1), E(u + b * 0.42, v + h, 0.1), E(u + b * r.von(0.2, 0.5), v + h * r.von(0.1, 0.4), 0.1), E(u + b * r.von(0.05, 0.2), v + h * r.von(0, 0.2), 0.1)]; S.sims.push(rechtsum(s)) }
    // Water streaks below the sill
    if (g > 6 && r() < 0.5) for (let i = 0; i < 3; i++) { const x = u + b * r(); S.fein += L2([E(x, v - 0.25), E(x + r.um(0.06), v - 0.25 - r.von(0.3, 1.3))]) }
}
// Top edge of the remains of a wall in metres: u from 0 to L, heights from h0 to h1
function abbruch(r, L, n, h0, h1, stock, schaden, oben) {
    if (schaden < 0.04) return [[0, oben], [L, oben]]
    const p = [[0, h0]]; let v = h0
    for (let i = 1; i < n; i++) { const u = L * i / n, ziel = zwischen(h0, h1, i / n) + r.um(stock * 2.4 * schaden), neu = klemme(r() < 0.55 ? Math.round(ziel / stock) * stock + 0.2 : ziel, stock * 0.5, oben); if (Math.abs(neu - v) > 0.3) p.push([u + r.um(0.25), v + r.um(0.3)]); p.push([u + r.um(0.35), neu]); v = neu }
    p.push([L, h1])
    const out = []; for (let i = 0; i + 1 < p.length; i++) out.push(...zacken(r, p[i], p[i + 1], 0.26, 0.8)); out.push(p[p.length - 1])
    return out.map((q, i) => i && i < out.length - 1 ? [klemme(q[0], 0.02, L - 0.02), Math.min(q[1], oben)] : q)
}
const hoeheBei = (prof, a, b) => { let m = 1e9; for (let i = 0; i + 1 < prof.length; i++) { const [p, q] = [prof[i], prof[i + 1]]; if (Math.max(p[0], q[0]) >= a && Math.min(p[0], q[0]) <= b) m = Math.min(m, p[1], q[1]) } return m }

// Multi-storey building, as a ruin a hollow shell with back wall, remains of ceilings and rebar.
//   art: "altbau" (plaster, tall windows, shops) | "platte" (panels, balconies) | "buero" (ribbon windows) | "skelett" (only floors and columns) | "speicher" (brick, small hatches)
//   schaden 0 … 1, efeu 0 … 1
export function bau(K, M, { x, z, y = 0, b = 12, t = 9, h = 16, dreh = 0, art = "altbau", farbe = F.beton, stock = art === "altbau" ? 3.4 : 3, achse = art === "buero" ? 1.8 : art === "platte" ? 3.2 : 2.7, schaden = 0.5, saat = 1, fern = K.fern(z), w = klemme(K.mass(z) * 0.11, 1.1, 4.2), efeu = 0, rost = 0, hoch = null, schmutz = 0.55, laden = true, dachfarbe = F.rost }) {
    const r = zufall(saat), d = drehen(x, z, dreh), px = K.mass(z), e = [d(-b / 2, -t / 2), d(b / 2, -t / 2), d(b / 2, t / 2), d(-b / 2, t / 2)], H = hoch || e.map(() => h * (1 - schaden * r.von(0.05, 0.95))), tinte = M.tinte(fern), out = [], fassaden = []
    for (let i = 0; i < 4; i++) {
        const A = e[i], B = e[(i + 1) % 4], L = i % 2 ? t : b, n = Math.max(1, Math.round(L / achse)), E = ebene(K, [A[0], y, A[1]], [B[0] - A[0], 0, B[1] - A[1]])
        fassaden.push({ E, L, n, prof: abbruch(r, L, n, H[i], H[(i + 1) % 4], stock, schaden, h), i })
    }
    const innen = fassaden.filter(q => !q.E.sichtbar), aussen = fassaden.filter(q => q.E.sichtbar), maxH = Math.max(...H)
    if (schaden >= 0.04) for (const q of innen) {
        const p = q.E.weg([[0, 0], ...q.prof, [q.L, 0]]), S = topf()
        out.push(voll(p, M.ton(dunkler(farbe, 0.12), 0, fern)), textur(p), strichlage(p, { winkel: 90 - 8, abstand: klemme(w * 2.6, 4, 9), w: klemme(w * 0.45, 0.7, 1.5), farbe: tinte, o: 0.4, saat: saat + q.i }))
        const s = q.L / q.n
        for (let j = 0; j * stock < maxH; j++) { for (let k = 0; k < q.n; k++) if (hoeheBei(q.prof, k * s, k * s + s) > (j + 1) * stock - 0.3 && r() < 0.8) oeffnung(q.E, S, k * s + s * 0.28, j * stock + 0.9, s * 0.46, stock * 0.52, -0.2, true); if (hoeheBei(q.prof, 0, q.L) > j * stock) S.strich += L2([q.E(0, j * stock), q.E(q.L, j * stock)]) }
        out.push(leeren(S, M, farbe, fern, w), umriss(p, w * 0.8, tinte))
    }
    if (schaden > 0.2) for (let j = 1; j * stock < maxH; j++) if (r() < 0.75) {   // Remains of ceilings
        const a = e[(innen[0] ? innen[0].i : 2)], c = e[((innen[0] ? innen[0].i : 2) + 1) % 4], g = [(e[0][0] + e[2][0]) / 2, (e[0][1] + e[2][1]) / 2], hh = y + j * stock, i0 = r.von(0.3, 0.9), i1 = r.von(0.3, 0.9), P = q => K.p(q[0], hh, q[1])
        const vorn = zacken(r, P(auf2(c, g, i1)), P(auf2(a, g, i0)), px * 0.35, px * 0.9), p = [P(a), P(c), ...vorn, P(auf2(a, g, i0))]
        out.push(voll(p, M.ton(farbe, hh > K.auge ? 0 : 0.5, fern)), umriss(p, w * 0.8, tinte))
        for (let k = 0; k < 4; k++) { const s = vorn[Math.floor(r() * vorn.length)]; out.push(linie(`M${n1(s[0])} ${n1(s[1])}q${n1(r.um(px * 0.4))} ${n1(px * 0.4)} ${n1(r.um(px * 0.9))} ${n1(px * r.von(0.4, 1.1))}`, w * 0.5, tinte)) }
    }
    for (const q of aussen) {
        const { E, L, n, prof } = q, s = L / n, hell = M.hell(E.n), p = E.weg([[0, 0], ...prof, [L, 0]]), S = topf(), strichW = klemme(w * 0.5, 0.7, 1.6)
        if (schaden >= 0.04) { const t2 = E.weg([[0, 0], ...prof, [L, 0]], 0.5); out.push(voll(t2, M.ton(dunkler(farbe, 0.1), hell > 0.4 ? 0.2 : 0.6, fern)), umriss(t2, w * 0.7, tinte)) }
        out.push(voll(p, M.ton(farbe, hell, fern)), textur(p)); if (schmutz) out.push(textur(p, "schmutz", schmutz * (1 - fern))); if (rost) out.push(textur(p, "rost1", rost * (1 - fern)))
        const da = (k, j, m = 1) => hoeheBei(prof, k * s, k * s + s * m) > (j + 1) * stock - (stock - 2.9) - 0.25, dachlos = j => schaden > 0.25 && (j + 1) * stock > Math.min(...H) - stock * 0.4, stoecke = Math.ceil(maxH / stock)
        if (art === "altbau" || art === "speicher") {
            // Plaster gone: bricks
            const ziegel = [], flecken = Math.round(L * maxH / 70 * r.von(0.5, 1.4) * (art === "speicher" ? 0.4 : 1))
            for (let k = 0; k < flecken; k++) { const u = r() * L, v = r() * hoeheBei(prof, u - 0.1, u + 0.1), k2 = klecks(r, u, v, r.von(0.5, 1.7), r.von(0.4, 1.3), 0.35, 9, 1).map(m => [klemme(m[0], 0, L), klemme(m[1], 0, hoeheBei(prof, m[0] - 0.1, m[0] + 0.1))]); ziegel.push(k2) }
            for (const k of ziegel) { const m = E.weg(k); out.push(voll(m, M.ton(misch(F.rost, farbe, art === "speicher" ? 0.6 : 0.25), hell, fern)), linie(eckig(m), w * 0.4, tinte, 0.8)); if (px > 5) { const [a0, b0, a1, b1] = kiste2(k); let f = ""; for (let v = b0; v < b1; v += 0.26) for (let u = a0 + (Math.round(v / 0.26) % 2) * 0.25; u < a1; u += 0.5) { const m = [u + 0.2, v]; if (Math.hypot((m[0] - (a0 + a1) / 2) / (a1 - a0), (m[1] - (b0 + b1) / 2) / (b1 - b0)) < 0.42) f += L2([E(u, v), E(u + 0.38, v)]) } out.push(linie(f, w * 0.35, tinte, 0.7)) } }
            for (let j = 0; j < stoecke; j++) {
                if (j && r() < 0.95) { const v = j * stock; let von = null; for (let k = 0; k <= n; k++) { const an = k < n && hoeheBei(prof, k * s, k * s + s) > v + 0.4; if (an && von === null) von = k; if (!an && von !== null) { S.sims.push(rechtsum(E.eck(von * s, v - 0.16, (k - von) * s, 0.32))); S.strich += L2([E(von * s, v - 0.16), E(k * s, v - 0.16)]); von = null } } }
                for (let k = 0; k < n; k++) { if (!da(k, j)) continue
                    if (j === 0 && art === "altbau" && r() < 0.6) { oeffnung(E, S, k * s + s * 0.12, k % 3 ? 0.5 : 0, s * 0.76, stock * (k % 3 ? 0.6 : 0.76), 0.5); S.strich += L2(E.eck(k * s + s * 0.12, k % 3 ? 0.5 : 0, s * 0.76, stock * (k % 3 ? 0.6 : 0.76))) + "Z"; continue }
                    const fb = art === "speicher" ? s * 0.34 : s * 0.42, fh = art === "speicher" ? stock * 0.36 : stock * 0.56, u = k * s + (s - fb) / 2, v = j * stock + stock * 0.24
                    fenster(r, E, S, u, v, fb, fh, px, dachlos(j))
                    if (laden && art === "altbau" && px * fb > 7) for (const m of [-1, 1]) if (r() < 0.4) { const lb = fb * 0.5, lu = m < 0 ? u - lb - 0.06 : u + fb + 0.06, sch = r() < 0.3 ? r.um(0.25) : 0; S.brett.push(rechtsum([E(lu, v + sch), E(lu + lb, v - sch), E(lu + lb, v + fh - sch), E(lu, v + fh + sch)])); S.strich += L2([E(lu, v + sch), E(lu + lb, v - sch), E(lu + lb, v + fh - sch), E(lu, v + fh + sch)]) + "Z" } }
            }
        } else if (art === "platte") {
            for (let j = 0; j < stoecke; j++) { const v = j * stock; for (let k = 0; k < n; k++) { if (!da(k, j)) continue
                S.fein += L2([E(k * s, v), E(k * s + s, v), E(k * s + s, v + stock)])
                const balkon = L > 8 && (k + q.i) % 3 === 1 && j > 0
                fenster(r, E, S, k * s + s * 0.18, v + (balkon ? 0.1 : 0.95), s * 0.64, balkon ? 2.2 : 1.45, px, dachlos(j), 0.9)
                if (balkon && r() < 0.88) { const u0 = k * s + s * 0.06, u1 = k * s + s * 0.94, tb = -1.15; for (const m of [[E(u0, v), E(u1, v), E(u1, v, tb), E(u0, v, tb)]]) { S.schatten.push(rechtsum(m)); S.strich += L2(m) + "Z" }
                    const links = [E(u0, v), E(u0, v, tb), E(u0, v + 1, tb), E(u0, v + 1)], rechts = [E(u1, v), E(u1, v, tb), E(u1, v + 1, tb), E(u1, v + 1)], vorn = E.eck(u0, v, u1 - u0, 1, tb); S.schatten.push(rechtsum(links), rechtsum(rechts)); S.strich += L2(links) + "Z" + L2(rechts) + "Z"; if (r() < 0.8) { S.sims.push(rechtsum(vorn)); S.strich += L2(vorn) + "Z" } else for (let m = 0; m < 6; m++) S.strich += L2([E(zwischen(u0, u1, m / 5), v, tb), E(zwischen(u0, u1, m / 5), v + 1, tb)]) } } }
        } else if (art === "buero") {
            for (let j = 0; j < stoecke; j++) { const v = j * stock; for (let k = 0; k < n; k++) { if (!da(k, j)) continue; const u = k * s; oeffnung(E, S, u + 0.08, v + 1.02, s - 0.16, stock - 1.2, 0.25, dachlos(j) && r() < 0.6); if (r() < 0.42 && px * s > 4) S.glas.push(rechtsum(r() < 0.7 ? E.eck(u + 0.08, v + 1.02, s - 0.16, stock - 1.2, 0.1) : [E(u + 0.08, v + 1.02, 0.1), E(u + s - 0.08, v + 1.02, 0.1), E(u + 0.08, v + stock - 0.2, 0.1)])); S.fein += L2([E(u, v + 1), E(u, v + stock - 0.15)]) } }
            for (let j = 0; j < stoecke; j++) { const v = j * stock; let von = null; for (let k = 0; k <= n; k++) { const an = k < n && da(k, j); if (an && von === null) von = k; if (!an && von !== null) { S.strich += L2([E(von * s, v + 1), E(k * s, v + 1)]) + L2([E(von * s, v + stock - 0.16), E(k * s, v + stock - 0.16)]); von = null } } }
        } else {   // Skeleton
            for (let j = 0; j < stoecke; j++) { const v = j * stock; for (let k = 0; k < n; k++) if (da(k, j)) oeffnung(E, S, k * s + 0.22, v + 0.35, s - 0.44, stock - 0.4, 0.6, dachlos(j) || r() < 0.35) }
        }
        out.push(leeren(S, M, farbe, fern, w))
        // Drop shadow of the top edge, hatching in the shadow
        if (hell < 0.44) out.push(strichlage(p, { winkel: E.n[0] > 0 ? 58 : 122, abstand: klemme(w * 2.5, 3.8, 8), w: strichW, farbe: tinte, o: hell < 0.12 ? 0.5 : 0.24, luecke: hell < 0.12 ? 0.08 : 0.35, saat: saat + 40 + q.i }))
        else out.push(strichlage(p, { winkel: 60, abstand: klemme(w * 3, 5, 11), w: strichW, farbe: tinte, o: 0.36, saat: saat + 50, ton: verlaufTon(...p[1], ...p[p.length - 1].map((v, i) => i ? v * 1.02 : v)) }))
        // Cracks
        if (px > 4) for (let k = 0; k < Math.round(L / 6 * schaden * 2); k++) { let u = r() * L, v = hoeheBei(prof, u - 0.05, u + 0.05); const c = [E(u, v)]; for (let m = 0; m < 5; m++) { u = klemme(u + r.um(0.7), 0.1, L - 0.1); v -= r.von(0.4, 1.3); if (v > 0) c.push(E(u, v)) } if (c.length > 2) out.push(linie(L2(c), w * 0.5, tinte)) }
        out.push(umriss(p, w, tinte))
        if (schaden > 0.15) { let f = ""; for (let k = 2; k < prof.length - 2; k++) if (r() < 0.4) { const a = E(prof[k][0], prof[k][1]); f += `M${n1(a[0])} ${n1(a[1])}q${n1(r.um(px * 0.2))} ${n1(-px * 0.4)} ${n1(r.um(px * 0.7))} ${n1(-px * r.von(0.3, 0.95))}` } out.push(linie(f, w * 0.5, tinte)) }
        if (efeu) { const m = []; for (let k = 0; k < L * efeu * 1.6; k++) { const u = r() * L, top = hoeheBei(prof, u - 0.1, u + 0.1), hh = r.von(0.2, 1) * top * efeu * 1.2; for (let v = 0; v < hh; v += r.von(0.35, 0.8)) if (v < top) m.push([u + r.um(0.4) * (1 + v * 0.08), v, r.von(0.25, 0.6) * (1 - v / hh * 0.5)]) } out.push(blattwerk(r, m.map(q => [...E(klemme(q[0], 0.1, L - 0.1), q[1], -0.1), q[2] * px]), M, F.moos, fern, w * 0.7)) }
    }
    return out.join("")
}

// Residential house with a gable roof. Ridge along the width b, gables at the sides.
export function haus(K, M, { x, z, y = 0, b = 10, t = 8, h = 3.4, first = 3.2, dreh = 0, farbe = F.sand, dach = F.rost, schaden = 0.4, saat = 1, fern = K.fern(z), w = klemme(K.mass(z) * 0.1, 1.1, 4.2), efeu = 0, schlot = true, veranda = false, schmutz = 0.6, warm = [], schnee = 0 }) {
    const r = zufall(saat), d = drehen(x, z, dreh), px = K.mass(z), e = [d(-b / 2, -t / 2), d(b / 2, -t / 2), d(b / 2, t / 2), d(-b / 2, t / 2)], tinte = M.tinte(fern), out = [], ue = 0.5
    const kamin = () => { const q = d(b * 0.22, t * 0.1); return quader(K, M, { x: q[0], z: q[1], y: y + h + first * 0.5, b: 0.8, t: 0.8, h: first * 0.5 + 1.1, dreh, farbe: misch(F.rost, F.beton, 0.5), fern, w: w * 0.8 }) + quader(K, M, { x: q[0], z: q[1], y: y + h + first + 1.1, b: 1.05, t: 1.05, h: 0.22, dreh, farbe: F.beton, fern, w: w * 0.7 }) }
    const hang = Math.hypot(first, t / 2), vor = ue / (t / 2) * hang
    const dachebene = i => { const A = i ? e[2] : e[0], B = i ? e[3] : e[1], u = [(B[0] - A[0]) / b, 0, (B[1] - A[1]) / b], q = [-u[2], 0, u[0]], v = [q[0] * t / 2 / hang, first / hang, q[2] * t / 2 / hang]; return ebene(K, [A[0] - u[0] * ue - v[0] * vor, y + h - v[1] * vor, A[1] - u[2] * ue - v[2] * vor], u, v) }
    for (const i of [2, 0]) { const E = dachebene(i); if (!E.sichtbar && schaden > 0.3) { const p = E.weg([[0, 0], [b + ue * 2, 0], [b + ue * 2, hang + vor], [0, hang + vor]]); out.push(voll(p, M.ton(dunkler(dach, 0.4), 0, fern)), umriss(p, w, tinte)) } }
    for (let i = 0; i < 4; i++) {
        const A = e[i], B = e[(i + 1) % 4], L = i % 2 ? t : b, E = ebene(K, [A[0], y, A[1]], [B[0] - A[0], 0, B[1] - A[1]]); if (!E.sichtbar) continue
        const uv = i % 2 ? [[0, 0], [L, 0], [L, h], [L / 2, h + first], [0, h]] : [[0, 0], [L, 0], [L, h], [0, h]], hell = M.hell(E.n), S = topf(), p = E.weg(uv)
        out.push(voll(p, M.ton(farbe, hell, fern)), textur(p), textur(p, "schmutz", schmutz * (1 - fern)))
        for (let v = 0.35; v < h - 0.1; v += 0.42) if (px > 9) S.fein += r() < 0.75 ? L2([E(L * r() * 0.4, v), E(L * r.von(0.55, 1), v + r.um(0.02))]) : ""
        const n = Math.max(2, Math.round(L / 2.7)), s = L / n, tuer = i % 2 ? -1 : Math.floor(n / 2)
        for (let k = 0; k < n; k++) if (k === tuer) { oeffnung(E, S, k * s + s * 0.24, 0, s * 0.42, 2.15, 0.25); S.strich += L2(E.eck(k * s + s * 0.24, 0, s * 0.42, 2.15)) + "Z"; if (r() < 0.6) { const u0 = k * s + s * 0.24, q = [E(u0, 0), E(u0 + 0.35, 0.05, -0.8), E(u0 + 0.35, 2.1, -0.8), E(u0, 2.15)]; S.brett.push(rechtsum(q)); S.strich += L2(q) + "Z" } } else fenster(r, E, S, k * s + s * 0.2, 1.0, s * 0.58, 1.25, px, false)
        if (i === 0) for (const k of warm) if (k !== tuer) S.warm.push([k * s + s * 0.2, 1.0, s * 0.58, 1.25])
        if (i % 2 && first > 2) fenster(r, E, S, L / 2 - 0.55, h + first * 0.2, 1.1, 1.1, px, schaden > 0.5)
        S.schatten.push(rechtsum(E.eck(0, h - 0.7, L, 0.7).slice(0)))
        out.push(leeren(S, M, farbe, fern, w), strichlage(E.eck(0, h - 0.75, L, 0.75), { winkel: 60, abstand: klemme(w * 2, 3, 6), w: klemme(w * 0.4, 0.7, 1.5), farbe: tinte, o: 0.6 }))
        for (const [u, v, bb, hh] of S.warm) { const q = E.eck(u, v, bb, hh, 0.1); out.push(voll(q, "#F6C65A"), voll(E.eck(u + bb * 0.1, v + hh * 0.5, bb * 0.36, hh * 0.42, 0.1), "#FCE9A6"), linie(eckig(q) + L2([E(u + bb / 2, v, 0.1), E(u + bb / 2, v + hh, 0.1)]) + L2([E(u, v + hh * 0.55, 0.1), E(u + bb, v + hh * 0.55, 0.1)]), w * 0.7, tinte)) }
        if (hell < 0.44) out.push(strichlage(p, { winkel: E.n[0] > 0 ? 58 : 118, abstand: klemme(w * 2.4, 4, 8), w: klemme(w * 0.45, 0.7, 1.6), farbe: tinte, o: hell < 0.12 ? 0.55 : 0.25, saat: saat + i }))
        out.push(umriss(p, w, tinte))
        if (efeu) { const m = []; for (let k = 0; k < L * 3 * efeu; k++) { const u = r() * L, hh = r.von(0.4, 1) * h * efeu * 1.5; for (let v = 0; v < hh; v += 0.4) m.push([...E(klemme(u + r.um(0.6), 0, L), Math.min(v, h), -0.1), r.von(0.25, 0.55) * px]) } out.push(blattwerk(r, m, M, F.moos, fern, w * 0.7)) }
    }
    for (const i of [2, 0]) {   // Roof surfaces, back first
        const E = dachebene(i), L = b + ue * 2, H = hang + vor
        if (!E.sichtbar) continue
        if (i === 0 && schlot) out.push(kamin())
        const kante = []; for (let k = 0; k <= 8; k++) kante.push([L * k / 8, H - (k > 1 && k < 7 && r() < schaden ? r.von(0, schaden * 0.9) : 0) - (schaden > 0.3 ? Math.sin(k / 8 * Math.PI) * schaden * 0.7 : 0)])
        const p = E.weg([[0, 0], [L, 0], ...kante.reverse()]), hell = M.hell(E.n)
        out.push(voll(p, M.ton(dach, hell, fern)), textur(p), textur(p, "schmutz", 0.7 * (1 - fern)))
        if (px > 4) { let f = "", g = ""; for (let vv = 0.32; vv < H - 0.2; vv += 0.36) { if (r() < 0.9) f += L2([E(L * r() * 0.25, vv), E(L * r.von(0.6, 1), vv)]); if (px > 8) for (let uu = r() * 0.6; uu < L; uu += r.von(0.35, 1.3)) g += L2([E(uu, vv), E(uu, vv + 0.3)]) } out.push(linie(f, w * 0.38, tinte, 0.7), linie(g, w * 0.32, tinte, 0.55)) }
        const loecher = Math.round(schaden * 3.4)
        for (let k = 0; k < loecher; k++) {
            const cu = L * (k + r.von(0.35, 0.85)) / (loecher + 0.4), cv = H * r.von(0.42, 0.78), ru = r.von(0.6, 1.7) * (0.5 + schaden), rv = r.von(0.5, 1.2) * (0.5 + schaden), uv = klecks(r, cu, cv, ru, rv, 0.4, 11, 1).map(m => [klemme(m[0], 0.2, L - 0.2), klemme(m[1], 0.3, H - 0.15)]), m = E.weg(uv)
            out.push(voll(m, misch(misch(F.nacht, M.schatten, 0.3), M.dunst, fern)))
            let f = ""; for (let a = cu - ru * 1.2; a < cu + ru * 1.2; a += 0.65) { const s = schnitt([E(a, cv - rv * 1.4), E(a + 0.14, cv - rv * 1.4), E(a + 0.14, cv + rv * 1.4), E(a, cv + rv * 1.4)], huelle(m)); if (s.length > 2) f += eckig(s) } if (f) out.push(form(f, M.ton(F.holz, 0.5, fern)))
            out.push(linie(eckig(m), w * 0.75, tinte)); for (let a = 0; a < 5; a++) { const s = klecks(r, cu + r.um(ru * 1.5), klemme(cv - rv * r.von(0.7, 1.7), 0.3, H), 0.22, 0.16, 0.3, 5, 1); out.push(voll(E.weg(s), M.ton(dunkler(dach, 0.4), 0, fern))) }
        }
        if (hell < 0.44) out.push(strichlage(p, { winkel: 64, abstand: klemme(w * 2.5, 4, 8), w: klemme(w * 0.45, 0.7, 1.6), farbe: tinte, o: hell < 0.12 ? 0.55 : 0.22, saat: saat + 9 }))
        else out.push(strichlage(p, { winkel: 64, abstand: klemme(w * 2.8, 4, 9), w: klemme(w * 0.45, 0.7, 1.6), farbe: tinte, o: 0.35, saat: saat + 9, ton: verlaufTon(...p[2], ...p[1]) }))
        if (schnee) { const unten = [], N = 12; for (let k = 0; k <= N; k++) unten.push([L * k / N, H * (1 - schnee) + r.um(H * 0.07) - (k % 3 === 1 ? H * 0.08 : 0)]); const q = E.weg([...glatt(unten, false, 0.5), [L, H + 0.12], [0, H + 0.12]], -0.12); out.push(voll(q, M.ton("#F5F3EC", 0.6, fern)), strichlage(q, { winkel: 12, abstand: 8, w: 1.1, farbe: M.ton("#8FA4B2", 0.3, fern), o: 0.6, saat, luecke: 0.4 }), umriss(q, w * 0.8, tinte)) }
        out.push(umriss(p, w, tinte)); const rinne = E.weg([[0, 0], [L, 0], [L, -0.16], [0, -0.16]], 0); out.push(voll(rinne, M.ton(F.stahl, 0.5, fern)), umriss(rinne, w * 0.6, tinte))
    }
    if (veranda) { const q = d(0, -t / 2 - 1.1); out.push(quader(K, M, { x: q[0], z: q[1], y: y + 2.5, b: b * 0.62, t: 2.2, h: 0.16, dreh, farbe: dach, fern, w: w * 0.8 })); for (const a of [-0.29, 0, 0.29]) { const s = d(b * a, -t / 2 - 2); out.push(quader(K, M, { x: s[0], z: s[1], y, b: 0.16, t: 0.16, h: 2.5, dreh, farbe: F.betonhell, fern, w: w * 0.6 })) } }
    return out.join("")
}

// ---- Plants

// Foliage made of many tufts [x, y, radius]: merged silhouette, three tones, leaf strokes
export function blattwerk(r, m, M, farbe, fern = 0, w = 2.5, { hell = 0.5, dicht = 1 } = {}) {
    if (!m.length) return ""
    const zack = (x, y, R) => { const n = klemme(Math.round(R * 0.62), 5, 15), v = r() * 7, p = [], bu = r.von(2, 4.5), ph = r() * 6; for (let i = 0; i < n * 2; i++) { const a = v + (i + r.um(0.42)) / n * Math.PI, d = R * (1 + 0.16 * Math.sin(a * bu + ph)) * (i % 2 ? r.von(0.66, 0.9) : r.von(0.86, 1.2)); p.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9]) } return p }
    const tinte = M.tinte(fern), alle = m.map(q => zack(...q)), out = [verbund(alle, M.ton(farbe, 0.05, fern), w, tinte)]
    const mitte = m.map(([x, y, R]) => zack(x - R * 0.16, y - R * 0.18, R * 0.76)), licht = []
    for (const [x, y, R] of m) if (r() < hell) for (let i = 0; i < (R > 7 ? 3 : 1); i++) licht.push(zack(x - R * r.von(0.02, 0.62), y - R * r.von(0.12, 0.66), R * r.von(0.14, 0.32)))
    const lose = m.filter(q => q[2] > 5 && r() < 0.5).map(([x, y, R]) => { const a = r() * 6.3, k = R * r.von(1.15, 1.6), s = klemme(R * 0.13, 1.4, 4), g = r() * 3; return [[x + Math.cos(a) * k - Math.cos(g) * s, y + Math.sin(a) * k - Math.sin(g) * s], [x + Math.cos(a) * k + Math.sin(g) * s * 0.5, y + Math.sin(a) * k - Math.cos(g) * s * 0.5], [x + Math.cos(a) * k + Math.cos(g) * s, y + Math.sin(a) * k + Math.sin(g) * s], [x + Math.cos(a) * k - Math.sin(g) * s * 0.5, y + Math.sin(a) * k + Math.cos(g) * s * 0.5]] })
    if (lose.length) out.unshift(verbund(lose, M.ton(farbe, 0.2, fern), w * 0.5, tinte))
    out.push(verbund(mitte, M.ton(farbe, 0.3, fern), 0)); if (licht.length) out.push(verbund(licht, M.ton(heller(farbe, 0.12), 0.7, fern), 0))
    let d = ""; for (const [x, y, R] of m) { if (R < 3.4) continue; for (let i = 0; i < klemme(R * 0.5, 2, 16) * dicht; i++) { const a = r.von(-0.9, 2.2), k = R * r.von(0.35, 0.95), q = [x + Math.cos(a) * k, y + Math.sin(a) * k], l = klemme(R * 0.22, 2.2, 8); d += zug(q, [q[0] + l * r.von(0.5, 1), q[1] + l * r.um(0.9)], klemme(R * 0.05, 0.5, 1.5), l * 0.3) } }
    return out.join("") + form(d, tinte, 0.7)
}
function wachse(r, x, y, a, l, dick, tiefe, aus, o) {
    const p = [[x, y]], n = tiefe > 1 ? 5 : 3; let g = a
    for (let i = 0; i < n; i++) { g += r.um(o.krumm); g += (-Math.PI / 2 - g) * o.auf; x += Math.cos(g) * l / n; y += Math.sin(g) * l / n; p.push([x, y]) }
    const d1 = dick * (tiefe ? 0.6 : 0.12); aus.push({ p, d0: dick, d1, tiefe })
    if (!tiefe) return
    const kinder = 2 + (r() < o.viel ? 1 : 0)
    for (let k = 0; k < kinder; k++) { const ende = k === 0, i = ende ? n : 2 + Math.floor(r() * (n - 2)), s = k % 2 ? 1 : -1; wachse(r, p[i][0], p[i][1], g + (ende ? r.um(0.35) : s * r.von(0.45, 1.05)), l * r.von(0.62, 0.86) * (ende ? 1 : 0.86), dick * (ende ? 0.6 : 0.46), tiefe - 1, aus, o) }
}
// Tree, bare or with leaves. x, y base point on the sheet, h height in pixels.
export function baum(M, x, y, h, { saat = 1, farbe = "#6B5745", laub = null, fern = 0, w = klemme(h * 0.009, 0.9, 4), tiefe = h > 260 ? 5 : h > 90 ? 4 : 3, dick = h * 0.085, neigung = 0, krumm = 0.24, viel = 0.6, auf = 0.05, dichte = 1, laubR = 0.085, merke = null, geruest = null } = {}) {
    const r = zufall(saat), teile = [], out = [], tinte = M.tinte(fern)
    if (geruest) for (const g of geruest) {   // main branches placed by hand: { p: [[x, y], …] as fractions of the height, d: [bottom, top], zweige }
        const p = glatt(g.p.map(q => [x + q[0] * h, y - q[1] * h]), false, h * 0.05), n = p.length; teile.push({ p, d0: g.d[0] * h, d1: g.d[1] * h, tiefe })
        for (let i = 0; i < (g.zweige || 0); i++) { const ende = i < 2, t = ende ? 1 : r.von(0.35, 0.95), k = Math.min(n - 1, Math.max(1, Math.round(t * (n - 1)))), a = Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]), s = i % 2 ? 1 : -1; wachse(r, p[k][0], p[k][1], a + s * (ende ? r.von(0.15, 0.5) : r.von(0.5, 1.2)), h * r.von(0.1, 0.19), zwischen(g.d[0], g.d[1], t) * h * (ende ? 0.8 : 0.55), 3, teile, { krumm, auf, viel }) }
    } else wachse(r, x, y, -Math.PI / 2 + neigung, h * 0.36, dick, tiefe, teile, { krumm, auf, viel })
    if (merke) for (const q of teile) merke.push({ p: q.p, dick: q.d0, tiefe: q.tiefe })   // Branches, for example as perches for crows
    const polys = teile.filter(q => q.d0 > w * 2.6).map(q => streifen(q.p, q.d0, q.d1)), zweige = teile.filter(q => q.d0 <= w * 2.6).map(q => streifen(q.p, q.d0 + w * 0.7, q.d1 + w * 0.25))
    if (zweige.length) out.push(verbund(zweige, tinte, 0))
    const st = teile[0], m2 = st.p[Math.min(2, st.p.length - 1)], m1 = st.p[1], ml = Math.hypot(m2[0] - m1[0], m2[1] - m1[1]) || 1, qx = -(m2[1] - m1[1]) / ml * st.d0 * 0.44, qy = (m2[0] - m1[0]) / ml * st.d0 * 0.44
    const fuss = glatt([[x - dick * 1.15, y + dick * 0.12, 1], [x - dick * 0.6, y - dick * 0.32], [m2[0] - qx, m2[1] - qy, 1], [m2[0] + qx, m2[1] + qy, 1], [x + dick * 0.64, y - dick * 0.36], [x + dick * 1.3, y + dick * 0.16, 1], [x + dick * 0.3, y - dick * 0.02], [x - dick * 0.2, y + dick * 0.2]], true, 5)
    out.push(verbund(polys.concat([fuss]), M.ton(farbe, 0.6, fern), w, tinte))
    const dunkel = teile.filter(q => q.d0 > 2.2).map(q => { const n = q.p.length, s = []; for (let i = 0; i < n; i++) { const a = q.p[Math.max(0, i - 1)], b = q.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = zwischen(q.d0, q.d1, i / (n - 1)) / 2, m = b[1] < a[1] ? 1 : -1; s.push([q.p[i], [q.p[i][0] - (b[1] - a[1]) / l * d * m, q.p[i][1] + (b[0] - a[0]) / l * d * m]]) } const k0 = q === teile[0] ? 0 : Math.max(1, Math.round(n * 0.12)), u = s.slice(k0), m = u.length - 1; return u.map((v, i) => auf2(v[0], v[1], q.d0 < 7 ? -0.1 : -0.1 + 1.1 * Math.max(q === teile[0] ? 0 : Math.pow(1 - i / m, 6), Math.pow(i / m, 5)))).concat(u.map(v => v[1]).reverse()) }).filter(p => p.length > 3)
    if (dunkel.length) { out.push(verbund(dunkel, M.ton(farbe, 0, fern), 0)); let d = ""; for (const q of teile) if (q.d0 > 6) for (let i = 0; i < q.d0 * 0.9 * (q.tiefe === tiefe ? 2.4 : 1); i++) { const t = r() * (q.p.length - 1.2), k = Math.floor(t), a = auf2(q.p[k], q.p[k + 1], t - k), b = q.p[k + 1], s = r.um(q.d0 * 0.42), l = r.von(0.3, 0.9); d += zug([a[0] + s, a[1]], [a[0] + (b[0] - a[0]) * l + s * 0.9, a[1] + (b[1] - a[1]) * l], klemme(w * 0.35, 0.5, 1.4), r.um(2)) } if (d) out.push(form(d, tinte, 0.75)) }
    if (laub) { const m = []; for (const q of teile) if (q.tiefe < 2) for (const p of q.p.slice(q.tiefe ? 2 : 1)) if (r() < 0.62 * dichte) m.push([p[0] + r.um(h * 0.02), p[1] + r.um(h * 0.02), h * laubR * r.von(0.55, 1.15)]); m.sort((a, b) => b[1] - a[1]); out.push(blattwerk(r, m, M, laub, fern, w * 0.8)) }
    return out.join("")
}
// Conifer with drooping branches. licht: share of missing branches (died off)
export function tanne(M, x, y, h, { saat = 1, farbe = F.tanne, stamm = "#5C4A3A", fern = 0, w = klemme(h * 0.008, 0.9, 3.6), breit = 0.2, kahl = 0, etagen = klemme(Math.round(h / 24), 6, 17), neigung = 0 } = {}) {
    const r = zufall(saat), tinte = M.tinte(fern), out = [], X = v => x + neigung * v
    out.push(verbund([[[x - h * 0.02, y], [X(h) - 0.5, y - h * 0.94], [X(h) + 0.5, y - h * 0.94], [x + h * 0.022, y]]], M.ton(stamm, 0.3, fern), w, tinte))
    for (let i = 0; i < etagen; i++) {
        const t = i / etagen, yo = y - h * (0.1 + t * 0.86), hb = h * breit * Math.pow(1 - t, 0.85) * r.von(0.8, 1.15) + h * 0.012, eh = h / etagen * r.von(1.5, 2.1)
        for (const s of r() < 0.5 ? [1, -1] : [-1, 1]) {
            if (r() < kahl) { const q = X(y - yo); out.push(form(zug([q, yo], [q + s * hb * 0.8, yo + eh * 0.25], w * 0.9, -s * 3), tinte)); continue }
            const cx = X(y - yo), sp = [cx + s * hb * r.von(0.85, 1.1), yo + eh * r.von(0.35, 0.6)], n = klemme(Math.round(hb / (w * 3.2)), 3, 11), p = [[cx - s * hb * 0.06, yo - eh * 0.42], [cx + s * hb * 0.5, yo - eh * 0.02]]; p.push(sp)
            for (let k = n - 1; k >= 0; k--) { const u = k / n, m = [zwischen(cx, sp[0], u), zwischen(yo + eh * 0.3, sp[1] + eh * 0.02, u)]; p.push([m[0] + s * hb / n * 0.55, m[1] + eh * r.von(0.18, 0.42) * (1 - u * 0.5)], [m[0], m[1] - eh * 0.02]) }
            const hell = s < 0; out.push(voll(p, M.ton(hell ? heller(farbe, 0.12) : farbe, hell ? 0.5 : 0.05, fern)), umriss(p, w * 0.75, tinte, { betont: 1.4 }))
            if (hb > 16) { let d = ""; for (let k = 0; k < hb / (hell ? 7 : 4.4); k++) { const u = r(), a = [zwischen(cx, sp[0], u), zwischen(yo - eh * 0.2, sp[1], u) + r() * eh * 0.3]; d += zug(a, [a[0] + s * r.von(3, 9), a[1] + eh * r.von(0.12, 0.34)], klemme(w * 0.36, 0.5, 1.3)) } out.push(form(d, tinte, 0.7)) }
        }
    }
    return out.join("")
}
// Distant band of forest: row of pointed or round crowns as one silhouette
export function waldband(M, x0, x1, yVon, h, { saat = 1, farbe = F.tanne, fern = 0.5, w = 1.6, spitz = 1, abstand = h * 0.34, strich = true } = {}) {
    const r = zufall(saat), y = typeof yVon === "function" ? yVon : () => yVon, p = [[x0, y(x0) + h * 0.3]]
    for (let x = x0; x < x1; x += abstand * r.von(0.6, 1.3)) { const hh = h * r.von(0.55, 1.1), b = abstand * r.von(0.4, 0.62), yy = y(x)
        if (spitz) { const n = 4; for (let i = 0; i <= n; i++) { const t = i / n; p.push([x - b * (1 - t) * 1.05, yy - hh * t]); if (i < n) p.push([x - b * (1 - t) * 0.6, yy - hh * (t + 0.05)]) } for (let i = n; i >= 0; i--) { const t = i / n; if (i < n) p.push([x + b * (1 - t) * 0.6, yy - hh * (t + 0.05)]); p.push([x + b * (1 - t) * 1.05, yy - hh * t]) } }
        else for (let i = 0; i <= 9; i++) { const a = Math.PI + i / 9 * Math.PI, k = i % 2 ? 0.9 : 1.06; p.push([x + Math.cos(a) * b * 1.3 * k, yy - hh * 0.35 + Math.sin(a) * hh * 0.6 * k]) } }
    p.push([x1, y(x1) + h * 0.3])
    return voll(p, M.ton(farbe, 0.2, fern)) + textur(p) + (strich ? strichlage(p, { winkel: 70, abstand: 6, w: 1.1, farbe: M.tinte(fern), o: 0.5, saat }) : "") + linie(eckig(p.slice(1, -1), false), w, M.tinte(fern))
}
// Grasses: many blades around a point. farben light to dark
export function gras(M, x, y, s, { saat = 1, farben = [F.schilf, F.oliv, F.moos], fern = 0, n = 13, breit = 1, wind = 0.25, tinte = 0.3, aehren = 0, w = s * 0.055 } = {}) {
    const r = zufall(saat), out = farben.map(() => ""); let ink = "", kopf = ""
    for (let i = 0; i < n; i++) { const a = r.um(s * 0.5 * breit), h = s * r.von(0.45, 1.15), dx = a * 0.75 + wind * h * r.von(0.4, 1.4), k = Math.floor(r() * farben.length), q = halm(x + a, y + r.um(s * 0.05), dx, h, w * r.von(0.8, 1.5)); if (r() < tinte) ink += halm(x + a, y, dx * 1.05, h * 0.96, w * 0.75); else out[k] += q
        if (r() < aehren) for (let j = 0; j < 5; j++) kopf += zug([x + a + dx * (0.8 + j * 0.05), y - h * (0.8 + j * 0.05)], [x + a + dx * (0.84 + j * 0.05) + (j % 2 ? 1 : -1) * w * 1.6, y - h * (0.87 + j * 0.05)], w * 0.5) }
    return out.map((d, i) => d ? form(d, M.ton(farben[i], 0.5 - i * 0.2, fern)) : "").join("") + (ink ? form(ink, M.tinte(fern), 0.85) : "") + (kopf ? form(kopf, M.ton(farben[0], 0.5, fern)) : "")
}
export function schilf(M, x, y, s, { saat = 1, n = 9, fern = 0, farbe = F.schilf, wind = 0.12 } = {}) {
    const r = zufall(saat); let a = "", b = "", c = ""
    for (let i = 0; i < n; i++) { const u = x + r.um(s * 0.35), h = s * r.von(0.6, 1.2), dx = wind * h * r.von(0.3, 1.3) + r.um(s * 0.06); (r() < 0.5 ? a += halm(u, y, dx, h, s * 0.045) : b += halm(u, y, dx, h, s * 0.04)); if (r() < 0.45) c += eckig(streifen([[u + dx * 0.8, y - h * 0.88], [u + dx * 1.02, y - h * 1.12]], s * 0.055)) }
    return form(b, M.ton(dunkler(farbe, 0.3), 0, fern)) + linie(a, s * 0.012, M.tinte(fern)) + form(a, M.ton(farbe, 0.5, fern)) + (c ? linie(c, s * 0.02, M.tinte(fern)) + form(c, M.ton(F.leder, 0.3, fern)) : "")
}

// ---- Rock, rubble, clouds, sky

export function fels(M, x, y, b, h, { saat = 1, farbe = F.beton, fern = 0, w = klemme(h * 0.022, 1.1, 4), schnee = 0, moos = 0, hang = 0 } = {}) {
    const r = zufall(saat), n = 7, oben = []; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.7); oben.push([x - b / 2 + b * t + r.um(b * 0.045), y - h * e * r.von(0.78, 1.04) + hang * t]) }
    const p = [[x - b * 0.52, y + r() * h * 0.05], ...oben, [x + b * 0.53, y + hang + r() * h * 0.05]], k = 2 + Math.floor(r() * 3), grat = oben[k], tinte = M.tinte(fern)
    const knick = [grat]; let q = grat; for (let i = 0; i < 4; i++) { q = [q[0] + b * r.von(-0.03, 0.12), q[1] + (y - grat[1]) / 4]; knick.push(q) }
    const schatten = [...oben.slice(k), p[p.length - 1], [q[0], y + hang * 0.6], ...knick.slice(1, -1).reverse()], out = [voll(p, M.ton(farbe, 0.6, fern)), textur(p), voll(schatten, M.ton(farbe, 0, fern)), textur(p, "schmutz", 0.4 * (1 - fern))]
    if (moos) out.push(blattwerk(r, oben.slice(1, -1).filter(() => r() < moos).map(v => [v[0], v[1] + h * 0.05, h * r.von(0.07, 0.14)]), M, F.moos, fern, w * 0.5))
    out.push(strichlage(schatten, { winkel: 66, abstand: klemme(h * 0.045, 3.6, 8), w: klemme(w * 0.45, 0.7, 1.7), farbe: tinte, o: 0.65, saat, ton: verlaufTon(grat[0] - b * 0.2, grat[1], x + b * 0.42, y) }))
    let d = L2(knick); for (let i = 0; i < 4; i++) { const a = oben[1 + Math.floor(r() * (n - 2))]; let u = a; const c = [a]; for (let j = 0; j < 3; j++) { u = [u[0] + r.um(b * 0.07), u[1] + h * r.von(0.08, 0.2)]; if (u[1] < y) c.push(u) } d += L2(c) }
    out.push(linie(d, w * 0.55, tinte))
    if (schnee) { const c = oben.slice(1, -1).map(v => [v[0], v[1] - 1]), u = c.slice().reverse().map((v, i) => [v[0] + r.um(b * 0.02), v[1] + h * schnee * r.von(0.12, i % 2 ? 0.34 : 0.2)]), s = c.concat(u); out.push(voll(s, M.ton("#F4F2EA", 0.6, fern)), linie(eckig(s), w * 0.6, tinte)) }
    out.push(umriss(p, w, tinte)); return out.join("")
}
// Heap of concrete chunks, bricks, beams and iron
export function schutt(M, x, y, b, h, { saat = 1, farbe = F.beton, fern = 0, n = klemme(Math.round(b * h / 190), 14, 130), w = klemme(h * 0.022, 1, 2.8), eisen = true, ziegel = 0.3, balken = 0.12 } = {}) {
    const r = zufall(saat), out = [], teile = [], tinte = M.tinte(fern)
    for (let i = 0; i < n; i++) { const t = r.um(1), u = x + t * b / 2, dach = h * Math.pow(1 - Math.abs(t), 0.75), v = y - dach * r() * 0.92; teile.push([u, v, r.von(0.45, 1.2) * klemme(Math.sqrt(b * h) * 0.13, 6, 30) * (r() < 0.12 ? 1.8 : 1)]) }
    teile.sort((a, c) => a[1] - c[1])
    const huegel = []; for (let i = 0; i <= 14; i++) { const t = i / 7 - 1; huegel.push([x + t * b / 2, y - h * 0.8 * Math.pow(1 - Math.abs(t), 0.75) + r.um(h * 0.05)]) } out.push(voll([...huegel, [x + b / 2, y + 2], [x - b / 2, y + 2]], M.ton(dunkler(farbe, 0.12), 0, fern)), strichlage([...huegel, [x + b / 2, y + 2], [x - b / 2, y + 2]], { winkel: 24, abstand: 5, w: 1, farbe: tinte, o: 0.6, saat }))
    for (const [u, v, s] of teile) {
        if (r() < balken) { const a = r.von(-0.9, 0.5), l = s * r.von(1.8, 3.4), p = streifen([[u - Math.cos(a) * l / 2, v - Math.sin(a) * l / 2], [u + Math.cos(a) * l / 2, v + Math.sin(a) * l / 2]], s * 0.32); out.push(voll(p, M.ton(F.holz, 0.5, fern)), umriss(p, w * 0.8, tinte)); continue }
        const a = r.um(0.5), c = Math.cos(a), si = Math.sin(a), bb = s * r.von(0.7, 1.1), hh = s * r.von(0.35, 0.75), D = (m, k) => [u + m * c - k * si, v + m * si + k * c], f = r() < ziegel ? misch(F.rost, farbe, 0.35) : farbe
        const vorn = [D(-bb / 2, -hh / 2), D(bb / 2, -hh / 2 + r.um(2)), D(bb / 2 + r.um(2), hh / 2), D(-bb / 2, hh / 2)], ob = [vorn[0], D(-bb / 2 + s * 0.22, -hh / 2 - s * 0.24), D(bb / 2 + s * 0.16, -hh / 2 - s * 0.22), vorn[1]], se = [vorn[1], ob[2], D(bb / 2 + s * 0.17, hh / 2 - s * 0.2), vorn[2]]
        out.push(voll(ob, M.ton(f, 0.7, fern)), voll(vorn, M.ton(f, 0.3, fern)), voll(se, M.ton(f, 0, fern)), linie(eckig(ob) + eckig(vorn) + eckig(se), w * 0.8, tinte)); if (s > 10) out.push(strichlage(vorn, { winkel: 60, abstand: 4.5, w: 0.9, farbe: tinte, o: 0.45, saat: Math.round(u) }))
    }
    if (eisen) { let d = ""; for (let i = 0; i < n / 4; i++) { const t = r.um(0.8), u = x + t * b / 2, v = y - h * 0.8 * Math.pow(1 - Math.abs(t), 0.75) * r.von(0.6, 1); d += `M${n1(u)} ${n1(v)}q${n1(r.um(h * 0.1))} ${n1(-h * 0.2)} ${n1(r.um(h * 0.3))} ${n1(-h * r.von(0.18, 0.5))}` } out.push(linie(d, w * 0.6, tinte)) }
    return out.join("")
}
// Bank of clouds with a billowing top edge and a flat bottom
export function wolke(M, x, y, b, h, { saat = 1, farbe = "#F4EBD0", schatten = null, w = 0, tinte = null, strich = 0.3, fetzen = 1, o } = {}) {
    const r = zufall(saat), baelle = []; const n = klemme(Math.round(b / (h * 0.55)), 4, 16)
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, e = Math.sin(Math.PI * t); baelle.push([x - b / 2 + b * t + r.um(b / n * 0.4), y, h * (0.25 + 0.75 * e) * r.von(0.62, 1.05)]) }
    const top = X => { let v = y - 1; for (const [a, c, R] of baelle) { const d = Math.abs(X - a) / 1.25; if (d < R) v = Math.min(v, c - Math.sqrt(R * R - d * d)) } return v }, p = []
    for (let i = 0; i <= b / 5; i++) { const X = x - b / 2 + i * 5; p.push([X, top(X)]) }
    const unten = []; for (let i = 10; i >= 0; i--) unten.push([x - b / 2 + b * i / 10 + r.um(b * 0.02), y + r.um(h * 0.06)])
    const poly = p.concat(unten), dunkel = p.map(q => [q[0] + h * 0.16, Math.min(y, q[1] + h * 0.34 + (y - q[1]) * 0.18)]).concat(unten), out = [voll(poly, farbe, o)]
    if (schatten) { out.push(voll(dunkel, schatten, o)); if (strich) out.push(strichlage(dunkel, { winkel: 3, abstand: 6.5, w: 1.1, farbe: tinte || dunkler(schatten, 0.4), o: strich, saat })) }
    if (fetzen) for (let i = 0; i < 5 * fetzen; i++) { const u = x + r.um(b * 0.62), v = y + r.von(-0.1, 0.35) * h, l = b * r.von(0.06, 0.24); out.push(form(zug([u - l / 2, v], [u + l / 2, v + r.um(2)], h * r.von(0.02, 0.06)), r() < 0.5 || !schatten ? farbe : schatten, o)) }
    if (w) out.push(linie(eckig(p, false), w, tinte || F.tinte, 0.8))
    return out.join("")
}
// Sky made of flat colour bands with dry brush edges. baender: [[y bottom, colour], …] from top to bottom
export function himmel(W, baender, { saat = 1, rau = 7, pinsel = 1, dicke = 1, korn: kd = 0.75 } = {}) {
    const r = zufall(saat), out = []; let oben = -30
    baender.forEach(([y, farbe], i) => {
        const rn = rauschen(saat * 13 + i), p = [[-30, oben - 40], [W + 30, oben - 40]]; for (let x = W + 30; x >= -30; x -= 15) p.push([x, y + rn(x / 190) * rau * 2 + rn(x / 38, 4) * rau * 0.8])
        out.push([p, farbe, y]); oben = y
    })
    const s = []; for (let i = out.length - 1; i >= 0; i--) { const [p, farbe, y] = out[i]; s.push(voll(p, farbe)); if (i < out.length - 1 && pinsel) { let a = "", b = ""; const n = W / 26 * pinsel; for (let k = 0; k < n; k++) { const u = r() * W, v = y + r.um(rau * 3.2), l = r.von(40, 210); if (v > y) a += zug([u, v], [u + l, v + r.um(3)], r.von(0.8, 3.4) * dicke); else b += zug([u, v], [u + l, v + r.um(3)], r.von(0.8, 3) * dicke) } s.push(form(a, farbe), form(b, out[i + 1][1])) } }
    const ganz = [[-30, -40], [W + 30, -40], [W + 30, baender[baender.length - 1][0] + 40], [-30, baender[baender.length - 1][0] + 40]]
    return s.join("") + textur(ganz, "wash", kd)
}
export const pinselstriche = (r, n, x0, x1, y0, y1, farbe, { l = [30, 160], w = [0.8, 3], o } = {}) => { let d = ""; for (let i = 0; i < n; i++) { const u = r.von(x0, x1), v = r.von(y0, y1), k = r.von(...l); d += zug([u - k / 2, v], [u + k / 2, v + r.um(2.5)], r.von(...w)) } return form(d, farbe, o) }
// Mountain ridge: profile of peaks [x, y], with ridges, shadow flanks and snow on request
export function berge(M, gipfel, unten, { saat = 1, farbe = "#8B9196", fern = 0.4, w = 2.2, schnee = 0, rau = 1, abstand = 7 } = {}) {
    const r = zufall(saat), prof = [], tinte = M.tinte(fern), out = []
    for (let i = 0; i + 1 < gipfel.length; i++) { const teil = (a, b, k) => { if (k === 0) return [a]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + r.um(Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.09 * rau)]; return teil(a, m, k - 1).concat(teil(m, b, k - 1)) }; prof.push(...teil(gipfel[i], gipfel[i + 1], 4)) } prof.push(gipfel[gipfel.length - 1])
    const p = [...prof, [prof[prof.length - 1][0], unten], [prof[0][0], unten]]
    out.push(voll(p, M.ton(farbe, 0.6, fern)), textur(p))
    const spitzen = gipfel.filter((g, i) => i && i < gipfel.length - 1 && g[1] < gipfel[i - 1][1] && g[1] < gipfel[i + 1][1])
    for (const g of spitzen) {
        const k = prof.indexOf(g), grat = [g]; let q = g; const tal = Math.min(unten, g[1] + (unten - g[1]) * 0.9)
        while (q[1] < tal) { q = [q[0] + r.von(-0.55, 1.05) * (tal - g[1]) * 0.09, q[1] + (tal - g[1]) * r.von(0.06, 0.12)]; grat.push(q) }
        const seite = []; for (let i = k; i < prof.length; i++) { if (i > k + 6 && prof[i][1] < prof[i - 1][1] - 4) break; seite.push(prof[i]) }
        const ende = seite[seite.length - 1], s = [...seite, ...zacken(r, ende, q, (tal - g[1]) * 0.07, 22).slice(1), ...grat.slice().reverse()]
        out.push(voll(s, M.ton(farbe, 0, fern)), strichlage(s, { winkel: 58, abstand, w: 1.25, farbe: tinte, o: 0.55, saat: saat + k, ton: verlaufTon(g[0], g[1] - (tal - g[1]) * 0.1, g[0] + (tal - g[1]) * 0.35, tal) }), linie(L2(grat), w * 0.7, tinte))
        if (schnee) { const sn = []; const li = []; for (let i = k; i >= 0 && prof[i][1] < g[1] + (unten - g[1]) * schnee; i--) li.push(prof[i]); const re = seite.filter(v => v[1] < g[1] + (unten - g[1]) * schnee); sn.push(...li.slice().reverse(), ...re.slice(1)); if (sn.length > 3) { const a = sn[0], b = sn[sn.length - 1], u = []; for (let i = 0; i <= 12; i++) { const t = i / 12, m = [zwischen(b[0], a[0], t), zwischen(b[1], a[1], t)]; u.push([m[0], m[1] + (i % 2 ? 1 : -0.6) * (unten - g[1]) * r.von(0.02, 0.1)]) } const c = sn.concat(u); const id = "sn" + (++clipNr), li2 = grat.slice(0, 7).map((v, j) => [v[0] - (tal - g[1]) * (0.03 + 0.012 * j), v[1] + (tal - g[1]) * 0.05]); out.push(voll(c, M.ton("#F5F3EC", 0.6, fern)), `<clipPath id="${id}"><path d="${eckig(c)}"/></clipPath><g clip-path="url(#${id})">${voll(s, M.ton("#C2D0DA", 0.3, fern))}${strichlage(s, { winkel: 58, abstand: abstand * 1.5, w: 1.1, farbe: tinte, o: 0.35, saat: saat + k + 5 })}${linie(L2(grat) + L2(li2.slice(1)), w * 0.55, tinte, 0.8)}</g>`, linie(eckig(u, false), w * 0.6, tinte)) } }
        let d = ""; for (let i = 0; i < 16; i++) { const t = r(), a = [g[0] + r.um((tal - g[1]) * 0.5 * t), g[1] + (tal - g[1]) * t], l = (tal - g[1]) * r.von(0.03, 0.12); d += L2([a, [a[0] + l * r.um(0.6), a[1] + l]]) } out.push(linie(d, w * 0.45, tinte, 0.7))
    }
    out.push(linie(L2(prof), w, tinte))
    return out.join("")
}

// ---- Dome, thorns, glass

// Hemisphere made of panels, for example a glass dome. fehlt: share of open panels
export function kuppel(K, M, { x, y = 0, z, r: R, hoch = 1, farbe = "#A9C6C4", rippe = F.betonhell, fehlt = 0.25, n = 20, m = 6, saat = 1, fern = K.fern(z), w = klemme(K.mass(z) * 0.09, 1, 4) }) {
    const r = zufall(saat), P = (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI / 2; return [x + Math.cos(a) * Math.cos(b) * R, y + Math.sin(b) * R * hoch, z + Math.sin(a) * Math.cos(b) * R] }, felder = [], t = M.tinte(fern), alle = []
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const e = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], a = (i + 0.5) / n * Math.PI * 2, b = (j + 0.5) / m * Math.PI / 2, N = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], s = K.blick(e[0]); alle.push(...e.map(q => K.p(...q))); felder.push({ p: rechtsum(e.map(q => K.p(...q))), N, da: N[0] * s[0] + N[1] * s[1] + N[2] * s[2] > 0, weg: r() < fehlt }) }
    const h = huelle(alle), out = [voll(h, misch(misch(F.nacht, M.schatten, 0.45), M.dunst, klemme(fern + 0.12, 0, 0.9)))], f = [[], [], []], hin = felder.filter(q => !q.da), vorn = felder.filter(q => q.da)
    out.push(linie(hin.map(q => eckig(q.p)).join(""), w * 0.45, M.ton(rippe, 0, fern)))
    for (const q of vorn) if (!q.weg) f[M.hell(q.N) > 0.5 ? 0 : M.hell(q.N) > 0.1 ? 1 : 2].push(q.p)
    f.forEach((l, i) => l.length && out.push(voll(l, M.ton(i ? farbe : heller(farbe, 0.35), [0.7, 0.3, 0][i], fern))))
    const glanz = vorn.filter(q => !q.weg && r() < 0.3).map(q => [q.p[0], auf2(q.p[0], q.p[1], 0.4), auf2(q.p[3], q.p[2], 0.75), auf2(q.p[3], q.p[2], 0.35)].map(v => v)); if (glanz.length) out.push(voll(glanz, "#FFFFFF", 0.4))
    out.push(linie(vorn.map(q => eckig(q.p)).join(""), w * 1.3, t), linie(vorn.map(q => eckig(q.p)).join(""), w * 0.6, M.ton(rippe, 0.6, fern)), umriss(h, w, t))
    return out.join("")
}
// Thorn vine along a line, thick as a trunk. pts sheet points
export function dornen(M, pts, d0, d1, { saat = 1, farbe = "#75525A", fern = 0, w = klemme(d0 * 0.12, 1.2, 4), dicht = 1, blueten = 0 } = {}) {
    const r = zufall(saat), p = glatt(pts, false, 9), n = p.length, t = M.tinte(fern), leib = streifen(p, d0, d1), st = [], bl = []
    for (let i = 2; i < n - 1; i++) { if (r() > 0.42 * dicht) continue; const a = p[i - 1], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, d = zwischen(d0, d1, i / n), s = r() < 0.5 ? 1 : -1, h = d * r.von(0.9, 1.7) + 4, q = [p[i][0] - ty * s * d * 0.4, p[i][1] + tx * s * d * 0.4]; st.push([[q[0] - tx * d * 0.42, q[1] - ty * d * 0.42], [q[0] - ty * s * h * 0.45 + tx * h * 0.1, q[1] + tx * s * h * 0.45 + ty * h * 0.1], [q[0] - ty * s * h + tx * h * 0.75, q[1] + tx * s * h + ty * h * 0.75], [q[0] + tx * d * 0.42, q[1] + ty * d * 0.42]]); if (r() < blueten) bl.push([q[0] - ty * s * d, q[1] + tx * s * d, d]) }
    const mitte = p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) * 0.6 ? Math.sign(b[0] - a[0]) : -Math.sign(b[1] - a[1]), d = zwischen(d0, d1, i / (n - 1)) / 2; return [q, [q[0] - (b[1] - a[1]) / l * d * k, q[1] + (b[0] - a[0]) / l * d * k]] }), dunkel = mitte.map(q => q[0]).concat(mitte.map(q => q[1]).reverse()), hell = mitte.map(q => auf2(q[0], q[1], -0.8)).concat(mitte.map(q => auf2(q[0], q[1], -0.45)).reverse())
    let f = ""; for (let i = 1; i < n - 1; i += 1) if (r() < 0.6) { const q = auf2(mitte[i][0], mitte[i][1], r.von(-0.7, 0.8)); f += zug(q, [q[0] + (p[i + 1][0] - p[i][0]) * r.von(0.8, 2), q[1] + (p[i + 1][1] - p[i][1]) * r.von(0.8, 2)], klemme(d0 * 0.035, 0.5, 1.6)) }
    let b2 = ""; for (const [a, b, d] of bl) for (let i = 0; i < 5; i++) { const g = i / 5 * 6.28; b2 += kreisPfad(a + Math.cos(g) * d * 0.3, b + Math.sin(g) * d * 0.3, klemme(d * 0.26, 2, 6)) }
    return verbund([leib, ...st], M.ton(farbe, 0.35, fern), w, t) + voll(dunkel, M.ton(farbe, 0, fern)) + voll(hell, M.ton(heller(farbe, 0.3), 0.7, fern)) + form(f, t, 0.75) + (b2 ? linie(b2, w * 0.9, t) + form(b2, M.ton("#C23B2C", 0.5, fern)) : "")
}
// Glass splinter or crystal: foot (x, y), length l, tilt in degrees (0 = vertical), three faces
export function splitter(M, x, y, l, b, neig, { farben = ["#DDF3E4", "#8FCDBD", "#5C97A0"], fern = 0, w = klemme(l * 0.018, 1.1, 3.6), saat = 1, bruch = 0.5 } = {}) {
    const r = zufall(saat), g = neig * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), D = (u, v) => [x + u * b * c + v * l * s, y - v * l * c + u * b * s], t = M.tinte(fern), T = f => misch(f, M.dunst, fern), k = r.von(-0.34, 0.36), sp = D(k, 1), li = D(-0.5 + r.um(0.1), r.von(0.5, 0.9)), re = D(0.5 + r.um(0.1), r.von(0.42, 0.84)), fu = D(k * 0.6 + 0.06, 0), a = D(-0.3 + r.um(0.12), 0), e = D(0.34 + r.um(0.12), 0), kn = D(k * 0.5 + r.um(0.12), r.von(0.42, 0.78))
    const p = [a, li, sp, re, e], gl = [auf2(a, li, 0.15), auf2(a, li, 0.8), auf2(auf2(a, li, 0.8), kn, 0.3), auf2(auf2(a, li, 0.15), fu, 0.3)]
    let d = linienzug2([fu, kn, sp]) + linienzug2([kn, li]) + linienzug2([kn, re]); if (r() < bruch) { const q = auf2(fu, kn, r.von(0.3, 0.7)); d += linienzug2([q, auf2(e, re, r.von(0.4, 0.9))]) + linienzug2([auf2(fu, kn, 0.2), auf2(a, li, r.von(0.3, 0.7))]) }
    return voll(p, T(farben[1])) + voll([a, li, kn, fu], T(farben[0])) + voll([fu, kn, re, e], T(farben[2])) + voll(gl, "#FFFFFF", 0.65 * (1 - fern)) + strichlage([fu, kn, re, e], { winkel: neig + 75, abstand: klemme(l * 0.05, 4, 9), w: 1.1, farbe: t, o: 0.4, saat }) + linie(d, w * 0.5, t, 0.85) + umriss(p, w, t)
}

// ---- Masts, signs, fences

// Wooden pole with crossarms. Returns { bild, enden } (sheet points of the insulators for kabel)
export function mast(K, M, { x, z, y = 0, h = 9, neigung = 0, fern = K.fern(z), arme = 2, farbe = "#6E5A48", dreh = 0 }) {
    const px = K.mass(z), w = klemme(px * 0.07, 1, 3.6), fuss = K.p(x, y, z), kopf = K.p(x + neigung * h, y + h, z), out = [], d = px * 0.17, tinte = M.tinte(fern), enden = [], c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180)
    const st = [[fuss[0] - d, fuss[1]], [kopf[0] - d * 0.7, kopf[1]], [kopf[0] + d * 0.7, kopf[1]], [fuss[0] + d, fuss[1]]]
    out.push(voll(st, M.ton(farbe, 0.6, fern)), voll([auf2(st[0], st[3], 0.5), auf2(st[1], st[2], 0.5), st[2], st[3]], M.ton(farbe, 0, fern)), umriss(st, w, tinte))
    for (let i = 0; i < arme; i++) { const hh = h - 0.5 - i * 1.1, m = [x + neigung * hh, y + hh, z], l = 1.15, a = K.p(m[0] - l * c, m[1] - neigung * l, m[2] - l * s), b = K.p(m[0] + l * c, m[1] + neigung * l, m[2] + l * s), q = streifen([a, b], px * 0.17); out.push(voll(q, M.ton(farbe, 0.5, fern)), umriss(q, w * 0.8, tinte)); for (const t of [0.04, 0.3, 0.7, 0.96]) { const e = auf2(a, b, t); out.push(voll([[e[0] - px * 0.06, e[1] - px * 0.05], [e[0] + px * 0.06, e[1] - px * 0.05], [e[0] + px * 0.045, e[1] - px * 0.3], [e[0] - px * 0.045, e[1] - px * 0.3]], M.ton(F.funkehell, 0.5, fern)), linie(L2([[e[0], e[1] - px * 0.05], [e[0], e[1] - px * 0.3]]), w * 0.7, tinte)); enden.push([e[0], e[1] - px * 0.3]) } }
    return { bild: out.join(""), enden }
}
// Steel lattice pylon of a high-voltage line. bruch: share of the height from which it is bent over (0 = intact)
export function gittermast(M, x, y, h, { fern = 0, w = klemme(h * 0.008, 1, 4), farbe = F.stahldunkel, neigung = 0, felder = 9, arme = 3, saat = 1 } = {}) {
    const r = zufall(saat), tinte = M.tinte(fern), c = misch(misch(farbe, M.schatten, 0.2), M.dunst, fern), b = t => h * (t < 0.62 ? zwischen(0.115, 0.03, t / 0.62) : zwischen(0.03, 0.012, (t - 0.62) / 0.38)), P = (s, t) => [x + s * b(t) + neigung * h * t, y - h * t]; let d = L2([P(-1, 0), P(-1, 0.62), P(-1, 1), P(1, 1), P(1, 0.62), P(1, 0)]), f = "", enden = []
    const st = [0]; for (let i = 1; i <= felder; i++) st.push(1 - Math.pow(1 - i / felder, 1.25))
    for (let i = 0; i < felder; i++) { f += L2([P(-1, st[i]), P(1, st[i + 1])]) + L2([P(1, st[i]), P(-1, st[i + 1])]) + L2([P(-1, st[i + 1]), P(1, st[i + 1])]) }
    for (let i = 0; i < arme; i++) { const t = 0.66 + i * 0.12, l = h * (0.17 - i * 0.03); for (const s of [-1, 1]) { const a = P(s, t), o = P(s, t + 0.05), e = [a[0] + s * l, a[1] + neigung * 0 - h * 0.004]; d += L2([a, e, o]); f += L2([auf2(a, e, 0.33), auf2(o, e, 0.33)]) + L2([auf2(a, e, 0.66), auf2(o, e, 0.45)]); const k = [e[0], e[1] + h * 0.03]; f += L2([e, k]); enden.push(k) } }
    return { bild: linie(d + f, w * 1.9, tinte) + linie(d, w, c) + linie(f, w * 0.6, c), enden }
}
export function zaun(K, M, a, b, { h = 1.2, schritt = 0.27, farbe = F.betonhell, art = "latte", saat = 1, schaden = 0.25, fern } = {}) {
    const r = zufall(saat), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / schritt), out = []; let ink = "", latten = []
    for (let i = 0; i <= n; i++) { const p = auf2(a, b, i / n), z = p[1], fe = fern === undefined ? K.fern(z) : fern; if (z < 1) continue
        if (art === "latte") { if (r() < schaden * 0.7) continue; const s = r() < schaden ? r.um(0.3) : r.um(0.04), hh = h * r.von(0.9, 1.05), br = schritt * 0.4, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, q = [K.p(p[0] - dx * br, 0, z - dz * br), K.p(p[0] - dx * br + s, hh, z - dz * br), K.p(p[0] + s, hh + 0.12, z), K.p(p[0] + dx * br + s, hh, z + dz * br), K.p(p[0] + dx * br, 0, z + dz * br)]; out.push(voll(q, M.ton(farbe, r() < 0.8 ? 0.6 : 0.2, fe)), umriss(q, klemme(K.mass(z) * 0.024, 0.5, 2.4), M.tinte(fe), { betont: 1.3 })) }
        else if (i % 10 === 0) { const s = r() < schaden ? r.um(0.5) : 0; out.push(linie(L2([K.p(p[0], 0, z), K.p(p[0] + s, h, z), K.p(p[0] + s + 0.3, h + 0.3, z)]), klemme(K.mass(z) * 0.07, 1, 4), M.tinte(fe))) } }
    if (art === "draht") for (const hh of [0.3, 0.6, 0.9, 1.15]) { let d = ""; for (let i = 0; i < n / 10; i++) { const p = auf2(a, b, i * 10 / n), q = auf2(a, b, Math.min(1, (i + 1) * 10 / n)), A = K.p(p[0], hh * h, p[1]), B = K.p(q[0], hh * h, q[1]); d += `M${n1(A[0])} ${n1(A[1])}Q${n1((A[0] + B[0]) / 2)} ${n1((A[1] + B[1]) / 2 + K.mass(p[1]) * r.von(0, 0.25))} ${n1(B[0])} ${n1(B[1])}` } out.push(linie(d, 1.2, M.tinte(K.fern(zwischen(a[1], b[1], 0.5))))) }
    if (art === "latte") for (const hh of [0.35, 0.85]) { const A = K.p(a[0], hh * h, a[1]), B = K.p(b[0], hh * h, b[1]); out.unshift(linie(L2([A, B]), klemme(K.mass((a[1] + b[1]) / 2) * 0.06, 1, 4), M.tinte(K.fern(a[1])))) }
    return out.join("")
}

// ---- Vehicles (length along their own X axis, dreh in degrees)

// Road wreck. art: "limousine" | "kombi" | "bus" | "laster"
export function auto(K, M, { x, z, y = 0, dreh = 0, art = "limousine", farbe = F.stahl, saat = 1, fern = K.fern(z), rost = 0.5, w = klemme(K.mass(z) * 0.055, 1, 4.4), raeder = 0.6, haube = false, gruen = 0, s = 1 }) {
    const r = zufall(saat), px = K.mass(z), tinte = M.tinte(fern), out = [], c = Math.cos(dreh * Math.PI / 180), si = Math.sin(dreh * Math.PI / 180), W3 = (a, b, q) => [x + (a * c - q * si) * s, y + b * s, z + (a * si + q * c) * s], P = (a, b, q) => K.p(...W3(a, b, q))
    const FORM = {
        limousine: { l: [[-2.1, 0.34], [-2.16, 0.72], [-2.0, 0.93], [-1.32, 0.98], [-0.86, 1.4], [0.28, 1.43], [0.98, 0.97], [1.98, 0.84], [2.16, 0.64], [2.12, 0.34]], dach: [3, 6], b: 0.86, o: 0.66, rad: [-1.3, 1.32], R: 0.33 },
        kombi: { l: [[-2.1, 0.34], [-2.16, 0.95], [-1.95, 1.46], [0.3, 1.5], [1.0, 1.0], [1.98, 0.86], [2.16, 0.64], [2.12, 0.34]], dach: [1, 4], b: 0.86, o: 0.7, rad: [-1.3, 1.32], R: 0.34 },
        bus: { l: [[-5, 0.45], [-5.05, 1.35], [-4.9, 2.95], [4.7, 2.95], [5.02, 1.5], [5.05, 0.45]], dach: [1, 4], b: 1.22, o: 1.12, rad: [-3.1, 3.2], R: 0.5 },
        laster: { l: [[1.5, 0.6], [1.5, 1.2], [1.55, 2.75], [3.1, 2.75], [3.42, 1.7], [3.5, 0.6]], dach: [1, 4], b: 1.2, o: 1.1, rad: [-2.7, -1.7, 2.6], R: 0.52 }
    }[art], N = FORM.l.length, dachY = Math.min(FORM.l[FORM.dach[0]][1], FORM.l[FORM.dach[1]][1]), topY = Math.max(...FORM.l.map(p => p[1])), hb = v => v <= dachY + 0.02 ? FORM.b : zwischen(FORM.b, FORM.o, (v - dachY) / (topY - dachY)), blick = K.blick([x, y + 0.8, z])
    const vorn = -si * blick[0] + c * blick[2] > 0 ? 1 : -1   // which long side faces us
    const stueck = (poly, nor, f, mehr = {}) => { const h = M.hell(nor), p = poly.map(q => P(...q)); return [voll(p, M.ton(f, h, fern)), textur(p), rost ? textur(p, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), 1 - fern) : "", h < 0.44 ? strichlage(p, { winkel: 60, abstand: klemme(w * 2.3, 3.5, 8), w: klemme(w * 0.42, 0.7, 1.6), farbe: tinte, o: h < 0.12 ? 0.6 : 0.25, saat: saat + Math.round(p[0][0]) }) : "", umriss(p, w, tinte)].join("") }
    const nor = (a, b, q) => [a * c - q * si, b, a * si + q * c]
    // Shadow on the ground
    const bod = glatt([P(-FORM.b * 2.6 + (art === "bus" ? -3 : 0), 0, -FORM.b * 1.05), P(FORM.b * 2.7 + (art === "bus" ? 3 : 0), 0, -FORM.b * 1.05), P(FORM.b * 3 + (art === "bus" ? 3 : 0), 0, FORM.b * 1.2), P(-FORM.b * 2.4 + (art === "bus" ? -3 : 0), 0, FORM.b * 1.2)], true, 9)
    out.push(voll(bod, M.tinte(fern), 0.5))
    const rad = (a, q, da) => { const ring = R => Array.from({ length: 16 }, (_, i) => { const g = i / 16 * Math.PI * 2; return P(a + Math.cos(g) * R, Math.max(0.02, FORM.R * (da ? 1 : 0.86) + Math.sin(g) * R), q * FORM.b * 0.98) }); return da ? voll(ring(FORM.R), M.ton("#3B3733", 0, fern)) + umriss(ring(FORM.R), w * 0.9, tinte) + voll(ring(FORM.R * 0.56), M.ton(misch(F.rost, F.stahl, 0.4), 0.4, fern)) + umriss(ring(FORM.R * 0.56), w * 0.6, tinte) + voll(ring(FORM.R * 0.16), tinte) : voll(ring(FORM.R * 0.62), M.ton(F.rost, 0.1, fern)) + umriss(ring(FORM.R * 0.62), w * 0.7, tinte) + voll(ring(FORM.R * 0.4), M.ton(F.stahl, 0.3, fern)) + umriss(ring(FORM.R * 0.4), w * 0.5, tinte) + voll(ring(FORM.R * 0.12), tinte) }
    let spaeter = null
    if (art === "laster") { const lade = (a0, a1, b0, b1, f, auf) => { const m = W3((a0 + a1) / 2, b0, 0); return quader(K, M, { x: m[0], y: m[1], z: m[2], b: (a1 - a0) * s, h: (b1 - b0) * s, t: FORM.b * 2 * s, dreh, farbe: f, fern, w, rost, auf }) }
        out.push(lade(-4, 3.3, 0.62, 0.95, F.stahldunkel)); const kasten = () => lade(-4.1, 1.2, 0.95, 3.5, farbe, (E, i, [L, H]) => { let d = ""; if (i < 4) for (let u = 0.45; u < L; u += 0.62) d += L2([E(u, 0.1), E(u, H - 0.1)]); return linie(d, w * 0.5, tinte, 0.8) }); const a = W3(-1.4, 1, 0), b = W3(2.5, 1, 0); if (Math.hypot(a[0], a[2]) > Math.hypot(b[0], b[2])) out.push(kasten()); else spaeter = kasten }
    const flaechen = []
    for (let i = 0; i < N - 1; i++) { const [a0, b0] = FORM.l[i], [a1, b1] = FORM.l[i + 1], n = [-(b1 - b0), a1 - a0], l = Math.hypot(...n), nn = nor(n[0] / l, n[1] / l, 0), m = W3((a0 + a1) / 2, (b0 + b1) / 2, 0), s2 = K.blick(m); if (nn[0] * s2[0] + nn[1] * s2[1] + nn[2] * s2[2] <= 0) continue
        flaechen.push({ d: Math.hypot(m[0], m[1] - K.auge, m[2]), i, nn, p: [[a0, b0, -hb(b0)], [a0, b0, hb(b0)], [a1, b1, hb(b1)], [a1, b1, -hb(b1)]], a0, b0, a1, b1 }) }
    flaechen.sort((a, b) => b.d - a.d)
    const glas = i => i === FORM.dach[0] || i === FORM.dach[1] - 1 || (art === "bus" && i === FORM.dach[1])
    const seite = () => {
        const v = vorn, L = FORM.l, unten = L.filter((p, i) => i <= FORM.dach[0] || i >= FORM.dach[1]), kab = L.slice(FORM.dach[0], FORM.dach[1] + 1), sn = nor(0, 0.12, v), q = [], dunkel = misch(misch(F.nacht, M.schatten, 0.3), M.dunst, fern), durch = misch(M.himmel, M.dunst, 0.4)
        const lay = (a, b) => [a, b, v * hb(b)]
        q.push(stueck(unten.map(p => lay(...p)), nor(0, 0, v), farbe), stueck(kab.map(p => lay(...p)), sn, farbe))
        const gl = []
        if (art === "bus" || art === "laster") { const a0 = art === "bus" ? -4.7 : 1.75, a1 = art === "bus" ? 4.4 : 2.95, n = art === "bus" ? 7 : 1; for (let i = 0; i < n; i++) { const u = zwischen(a0, a1, i / n) + 0.08, o = zwischen(a0, a1, (i + 1) / n) - 0.08; gl.push([[u, 1.55], [o, 1.55], [o, 2.45], [u, 2.45]]) } }
        else { const A = kab[0], B = kab[1], C = kab[kab.length - 2], D = kab[kab.length - 1], m = (B[0] + C[0]) / 2 - 0.02, u = Math.max(A[1], D[1]) + 0.05, o = Math.min(B[1], C[1]) - 0.07; const bei = (P0, P1, y2) => zwischen(P0[0], P1[0], (y2 - P0[1]) / ((P1[1] - P0[1]) || 1)); gl.push([[bei(A, B, u) + 0.09, u], [m - 0.04, u], [m - 0.04, o], [bei(A, B, o) + 0.07, o]], [[m + 0.04, u], [bei(D, C, u) - 0.09, u], [bei(D, C, o) - 0.07, o], [m + 0.04, o]]) }
        for (const g of gl) { const p = g.map(m => P(...lay(...m))); q.push(voll(p, r() < 0.35 ? durch : dunkel)); if (r() < 0.6 && px > 14) { const t = [p[0], p[1], auf2(p[1], p[2], r.von(0.2, 0.7)), auf2(p[0], p[1], r.von(0.2, 0.7))]; q.push(voll(t, misch(F.stahlhell, M.dunst, fern), 0.8)) } q.push(umriss(p, w * 0.7, tinte)) }
        if (px > 10 && art !== "laster") { const tuer = art === "bus" ? [[3.2, 0.5], [3.2, 2.5], [4.2, 2.5], [4.2, 0.5]] : [[-0.32, 0.4], [-0.34, 0.95]]; let d = L2(tuer.map(m => P(...lay(...m)))); if (art !== "bus") d += L2([[0.92, 0.42], [0.9, 0.92]].map(m => P(...lay(...m)))) + L2([[-1.15, 0.6], [-1.1, 0.9]].map(m => P(...lay(...m)))) + L2([[-1.9, 0.7], [1.95, 0.62]].map(m => P(...lay(...m)))) + L2([[-0.55, 0.8], [-0.4, 0.8]].map(m => P(...lay(...m)))) + L2([[0.62, 0.8], [0.78, 0.79]].map(m => P(...lay(...m)))); q.push(linie(d, w * 0.5, tinte)) }
        for (const a of FORM.rad) { const bogen = Array.from({ length: 11 }, (_, i) => { const g = Math.PI * i / 10; return P(a + Math.cos(g) * FORM.R * 1.28, FORM.R + Math.sin(g) * FORM.R * 1.2, v * FORM.b * 1.005) }); if (art !== "laster" || a > 0) q.push(voll([...bogen, P(a - FORM.R * 1.28, 0.3, v * FORM.b), P(a + FORM.R * 1.28, 0.3, v * FORM.b)], misch(M.tinte(fern), F.nacht, 0.4))); q.push(rad(a, v, r() < raeder)) }
        return q.join("")
    }
    // far side first, visible only as wheels
    for (const a of FORM.rad) out.push(rad(a, -vorn, r() < raeder))
    for (const f of flaechen) {
        out.push(stueck(f.p, f.nn, farbe))
        if (glas(f.i)) { const p = [[0.12, 0.1], [0.12, 0.9], [0.9, 0.86], [0.9, 0.14]].map(([t, q]) => P(zwischen(f.a0, f.a1, t), zwischen(f.b0, f.b1, t), zwischen(-1, 1, q) * hb(zwischen(f.b0, f.b1, t)))); out.push(voll(p, misch(misch(F.nacht, M.schatten, 0.3), M.dunst, fern))); const m = p.map(q => auf2(q, p[0], 0.5)); if (r() < 0.75) out.push(voll([p[0], m[1], m[2], m[3]], misch(F.stahlhell, M.dunst, fern), 0.75)); out.push(umriss(p, w * 0.7, tinte)); if (px > 14) { let d = ""; const k = auf2(p[0], p[2], r.von(0.4, 0.6)); for (let i = 0; i < 7; i++) { const g = i / 7 * 6.3; d += L2([k, [k[0] + Math.cos(g) * px * 0.22, k[1] + Math.sin(g) * px * 0.13]]) } out.push(linie(d, w * 0.35, F.papier, 0.9)) } }
        if ((f.i === 0 || f.i === N - 2) && f.nn[1] < 0.4 && px > 9) { for (const q of [-0.68, 0.68]) { const lh = klemme(0.2 / Math.hypot(f.a1 - f.a0, f.b1 - f.b0), 0, 0.5), l0 = f.i === 0 ? 0.55 : art === "bus" || art === "laster" ? 0.72 : 0.32, m = [[l0, q - 0.14], [l0, q + 0.14], [l0 + lh, q + 0.14], [l0 + lh, q - 0.14]].map(([t, k]) => P(zwischen(f.a0, f.a1, t), zwischen(f.b0, f.b1, t), k * FORM.b)); out.push(voll(m, misch(f.i === 0 ? F.rot : F.papier, M.dunst, fern)), umriss(m, w * 0.6, tinte)) } }
    }
    out.push(seite()); if (spaeter) out.push(spaeter())
    if (haube && art !== "bus") { const a = 0.98, p = [P(a, 1.0, -0.72), P(a, 1.0, 0.72), P(a + 0.42, 1.92, 0.7), P(a + 0.42, 1.92, -0.7)]; out.push(voll(p, M.ton(farbe, 0.1, fern)), textur(p, "rost2", 1 - fern), umriss(p, w, tinte)) }
    if (gruen) { const m = []; for (let i = 0; i < 26 * gruen; i++) { const a = r.um(FORM.b * 2.3), q = vorn * r.um(FORM.b), k = P(a, a > -1.3 && a < 0.8 ? topY : 0.95, q); m.push([k[0], k[1] + px * 0.05, px * r.von(0.08, 0.22)]) } out.push(blattwerk(r, m, M, F.moos, fern, w * 0.6)) }
    return out.join("")
}
// Freight wagon. art: "kasten" | "offen" | "kessel". tuer: "offen" | "zu"
export function waggon(K, M, { x, z, y = 0, dreh = 0, l = 11, b = 2.8, h = 2.9, farbe = F.rost, art = "kasten", tuer = "zu", saat = 1, fern = K.fern(z), rost = 0.5, w = klemme(K.mass(z) * 0.06, 1, 4.2), schienenhoehe = 0.15 }) {
    const r = zufall(saat), d = drehen(x, z, dreh), tinte = M.tinte(fern), out = [], y0 = y + schienenhoehe, dunkel = misch(misch(F.nacht, M.schatten, 0.3), M.dunst, fern), v = K.blick([x, y, z]), c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180), nah = (s * v[0] - c * v[2]) > 0 ? -1 : 1
    const rad = (a, q) => { const m = d(a, q * b * 0.36), k = d(a, q * b * 0.36 + q * 0.12); return rohr(K, M, [m[0], y0 + 0.46, m[1]], [k[0], y0 + 0.46, k[1]], 0.46, 0.46, { farbe: F.stahldunkel, fern, w: w * 0.8, n: 16 }) }
    out.push(voll([d(-l / 2, -b / 2), d(l / 2, -b / 2), d(l / 2, b / 2), d(-l / 2, b / 2)].map(q => K.p(q[0], y, q[1])), M.tinte(fern), 0.55))
    for (const q of [-nah, nah]) for (const a of [-l / 2 + 1.2, -l / 2 + 2.9, l / 2 - 2.9, l / 2 - 1.2]) out.push(rad(a, q))
    const pack = (a, q, b0, h0, t0, y1, f, mehr = {}) => { const m = d(a, q); return quader(K, M, { x: m[0], z: m[1], y: y1, b: b0, h: h0, t: t0, dreh, farbe: f, fern, w, ...mehr }) }
    out.push(pack(0, 0, l, 0.34, b, y0 + 0.8, F.stahldunkel, { rost }))
    for (const a of [-l / 2 + 2.05, l / 2 - 2.05]) out.push(pack(a, nah * b * 0.44, 2.3, 0.32, 0.14, y0 + 0.36, F.stahldunkel, { rost: 0.3, w: w * 0.8 }))
    if (art === "kessel") { const a = d(-l / 2 + 0.5, 0), e = d(l / 2 - 0.5, 0), R = b * 0.46; out.push(rohr(K, M, [a[0], y0 + 1.14 + R, a[1]], [e[0], y0 + 1.14 + R, e[1]], R, R, { farbe, fern, w, rost, schmutz: 0.5, ringe: [[0.12, 0.012], [0.5, 0.014], [0.88, 0.012]] })); const m = d(0, 0); out.push(rohr(K, M, [m[0], y0 + 1 + R * 2, m[1]], [m[0], y0 + 1.6 + R * 2, m[1]], 0.5, 0.5, { farbe, fern, w: w * 0.8, rost })) }
    else {
        const H = art === "offen" ? h * 0.48 : h
        out.push(pack(0, 0, l, H, b, y0 + 1.14, farbe, { rost, schmutz: 0.6, auf: (E, i, [L, HH]) => {
            if (i > 3) return ""; const lang = i % 2 === 0; let f = "", g = ""; const n = Math.round(L / (lang ? 0.95 : 0.7)), T = lang && art === "kasten" ? [L * 0.36, L * 0.64] : null, o = []
            for (let k = 1; k < n; k++) { const u = L * k / n; if (T && u > T[0] - 0.1 && u < T[1] + 0.1) continue; const q = E.eck(u - 0.07, 0.05, 0.14, HH - 0.1, -0.07); o.push(voll(q, M.ton(heller(farbe, 0.12), M.hell(E.n) + 0.12, fern))); f += eckig(q) }
            for (let k = 1; k < HH / 0.38; k++) g += L2([E(0.05, k * 0.38), E(L - 0.05, k * 0.38)])
            f += L2([E(0, 0.12), E(L, 0.12)]) + L2([E(0, HH - 0.14), E(L, HH - 0.14)])
            if (T) { const br = T[1] - T[0]; if (tuer === "offen") { const q = E.eck(T[0], 0.05, br, HH - 0.2), i2 = schnitt(E.eck(T[0], 0.05, br, HH - 0.2, 0.3), q); o.push(voll(q, M.ton(farbe, 0, fern)), voll(i2, dunkel), umriss(q, w * 0.8, tinte)); const s2 = E.eck(T[1] - 0.1, 0, br, HH - 0.15, -0.14); o.push(voll(s2, M.ton(farbe, M.hell(E.n), fern)), textur(s2, "rost2", 1 - fern), umriss(s2, w * 0.9, tinte), linie(L2([E(T[1] - 0.1, 0.05, -0.14), E(T[1] - 0.1 + br, HH - 0.2, -0.14)]) + L2([E(T[1] - 0.1, HH - 0.2, -0.14), E(T[1] - 0.1 + br, 0.05, -0.14)]), w * 0.55, tinte)) } else { const q = E.eck(T[0], 0, br, HH - 0.12, -0.1); o.push(voll(q, M.ton(heller(farbe, 0.08), M.hell(E.n), fern)), textur(q, "rost1", 1 - fern), umriss(q, w * 0.9, tinte)); f += L2([E(T[0], 0.1, -0.1), E(T[1], HH - 0.2, -0.1)]) + L2([E(T[0], HH - 0.2, -0.1), E(T[1], 0.1, -0.1)]) + L2([E((T[0] + T[1]) / 2, 0, -0.1), E((T[0] + T[1]) / 2, HH - 0.12, -0.1)]) } }
            if (lang && K.mass(z) > 14) { const q = E.eck(L * 0.08, HH * 0.52, L * 0.18, HH * 0.24, -0.02); o.push(voll(q, M.ton(F.papier, M.hell(E.n), fern), 0.85)); let k = ""; for (let m = 0; m < 3; m++) k += L2([E(L * 0.1, HH * (0.57 + m * 0.06), -0.02), E(L * (0.14 + r() * 0.1), HH * (0.57 + m * 0.06), -0.02)]); o.push(linie(k, w * 0.6, tinte, 0.8)) }
            return o.join("") + linie(g, w * 0.32, tinte, 0.6) + linie(f, w * 0.5, tinte) } }))
        if (art === "kasten") out.push(pack(0, 0, l + 0.16, 0.2, b + 0.2, y0 + 1.14 + H, dunkler(farbe, 0.12), { rost: 0.4, w: w * 0.9 }))
    }
    return out.join("")
}

// ---- Landmark: pylon of the Morgenrot Institute (tuning-fork tower)

// Foot at (x, y), height h in pixels. nadel: middle needle, bruch: left prong broken off, glut: glowing core, kabel: guy ropes
export function pylon(M, x, y, h, { fern = 0.3, w = klemme(h * 0.0052, 1.2, 6), farbe = "#8E989A", nadel = false, bruch = 0, glut = F.funkehell, seile = true, saat = 1, neigung = 0, reich = h > 420 ? 1 : h > 160 ? 0.5 : 0, streifenfarbe = F.rost } = {}) {
    const r = zufall(saat), e = h / 1000, X = (a, b) => [x + (a + neigung * b) * e, y - b * e], tinte = M.tinte(fern), T = (f, k) => M.ton(f, k, fern), out = [], S = (pts, zu = true) => glatt(pts.map(p => [...X(p[0], p[1]), p[2]]), zu, Math.max(3, 8 * e))
    const malen = (p, f, hell, mehr = {}) => { out.push(voll(p, T(f, hell))); if (reich) out.push(textur(p), mehr.rost ? textur(p, "rost" + mehr.rost, (1 - fern) * 0.9) : ""); if (mehr.kante !== 0) out.push(umriss(p, w * (mehr.kante || 1), tinte)) }
    if (seile) { let d = ""; for (const [a, b, c] of [[-60, 610, -620], [60, 610, 600], [-86, 480, -470], [86, 480, 455], [-46, 700, -800], [46, 700, 780]]) { const p = X(a, b), q = X(c, -10); d += `M${n1(p[0])} ${n1(p[1])}Q${n1(zwischen(p[0], q[0], 0.42))} ${n1(zwischen(p[1], q[1], 0.66))} ${n1(q[0])} ${n1(q[1])}` } out.push(linie(d, w * 0.55, tinte, 0.85)) }
    // rear legs
    for (const s of [-1, 1]) { const p = S([[s * 74, 0, 1], [s * 104, 0, 1], [s * 62, 150], [s * 36, 330], [s * 26, 440, 1], [s * 6, 440, 1], [s * 18, 320], [s * 44, 140]]); malen(p, dunkler(farbe, 0.15), 0) }
    // Main body with two curved legs
    const aussen = (s) => [[s * 196, 0, 1], [s * 128, 110], [s * 78, 250], [s * 52, 420], [s * 42, 560], [s * 38, 640, 1]], innen = [[-132, 0, 1], [-86, 100], [-44, 200], [0, 238], [44, 200], [86, 100], [132, 0, 1]]
    const koerper = S([...aussen(-1), ...aussen(1).reverse(), ...innen.slice().reverse()])
    malen(koerper, farbe, 0.6, { rost: 1, kante: 0.01 })
    const schatten = S([[14, 238], [20, 420], [14, 640, 1], [38, 640, 1], [42, 560], [52, 420], [78, 250], [128, 110], [196, 0, 1], [132, 0, 1], [86, 100], [44, 200]])
    out.push(voll(schatten, T(farbe, 0)), strichlage(schatten, { winkel: 62, abstand: klemme(h * 0.0085, 3, 9), w: klemme(w * 0.42, 0.6, 2), farbe: tinte, o: 0.55, saat }))
    const lk = S([[-168, 0, 1], [-112, 110], [-66, 250], [-42, 420], [-34, 560], [-30, 640, 1], [-38, 640, 1], [-42, 560], [-52, 420], [-78, 250], [-128, 110], [-196, 0, 1]]); out.push(voll(lk, T(heller(farbe, 0.35), 0.8)))
    if (reich) { let d = "", f = ""; const br = b => b < 250 ? zwischen(196, 78, Math.pow(b / 250, 0.7)) : zwischen(78, 38, Math.pow((b - 250) / 390, 0.6)), ib = b => b < 238 ? zwischen(132, 0, Math.pow(b / 238, 1.25)) : 0
        for (let b = 26; b < 636; b += reich === 1 ? 24 : 44) { const a = br(b), i = ib(b); if (i > 4) { d += L2([X(-a, b), X(-i, b)]) + L2([X(i, b), X(a, b)]) } else { d += `M${n1(X(-a, b)[0])} ${n1(X(-a, b)[1])}Q${n1(X(0, b)[0])} ${n1(X(0, b - 6)[1])} ${n1(X(a, b)[0])} ${n1(X(a, b)[1])}` } if (reich === 1) for (const s of [-1, 1]) for (const t of [0.12, 0.88]) { const q = X(s * zwischen(a, i, t), b + 7); f += kreisPfad(q[0], q[1], klemme(h * 0.0016, 0.7, 2.2)) } }
        for (const s of [-1, 1]) d += L2(S([[s * 160, 0, 1], [s * 106, 110], [s * 58, 250], [s * 30, 420], [s * 22, 636, 1]], false)); out.push(linie(d, w * 0.4, tinte, 0.7), form(f, tinte, 0.8))
        const fen = []; for (let i = 0; i < 9; i++) { const b = 262 + i * 40, a = [-10, 4][i % 2]; fen.push([X(a - 5, b), X(a + 5, b), X(a + 5, b + 15), X(a - 5, b + 15)]) } out.push(voll(fen, misch(F.nacht, M.dunst, fern)))
        // Ladder and rust streaks
        let l = ""; for (let b = 250; b < 630; b += 9) l += L2([X(-24, b), X(-17, b)]); out.push(linie(l + L2([X(-24, 250), X(-22, 630)]) + L2([X(-17, 250), X(-15, 630)]), w * 0.32, tinte, 0.8)) }
    out.push(umriss(koerper, w, tinte))
    // Rings with horn speakers
    const ring = (b, R, dicke) => { const ry = R * 0.2, el = (rr, ry2, von, bis, vb = 0) => Array.from({ length: 25 }, (_, i) => { const g = von + (bis - von) * i / 24; return X(Math.cos(g) * rr, b + vb - Math.sin(g) * ry2) }); const hinten = [...el(R, ry, Math.PI, 2 * Math.PI), ...el(R, ry, 2 * Math.PI, Math.PI, dicke)], vorn = [...el(R, ry, 0, Math.PI), ...el(R, ry, Math.PI, 0, dicke)]; return { hinten, vorn } }
    const RINGE = [[330, 128, 15], [470, 104, 13], [590, 84, 12]], hinten = [], vorn = []
    const A = ring(...RINGE[0]), B = ring(...RINGE[1]), C = ring(...RINGE[2])
    for (const [R, v] of [[A, RINGE[0]], [B, RINGE[1]], [C, RINGE[2]]]) {
        const [b, rad, di] = v, rohrb = b < 420 ? 62 : b < 540 ? 48 : 40; let d = ""; for (const s of [-1, 1]) d += L2([X(s * rohrb, b - 30), X(s * rad, b + 4)]) + L2([X(s * rohrb * 0.9, b + 34), X(s * rad, b + di)])
        out.push(linie(d, w * 0.8, tinte)); malen(R.vorn, b === 470 ? streifenfarbe : farbe, 0.5, { kante: 0.8 })
        const teil = R.vorn.slice(0, 11).concat(R.vorn.slice(-11)); out.push(voll(teil, T(b === 470 ? streifenfarbe : farbe, 0)), umriss(R.vorn, w * 0.8, tinte))
        if (reich) for (let i = -3; i <= 3; i++) { const g = Math.PI / 2 + i * 0.42, a = Math.cos(g) * rad, bb = b - Math.sin(g) * rad * 0.2, s = Math.sign(a) || 1, k = [X(a - 4, bb + di * 0.8), X(a + 4, bb + di * 0.8), X(a + 9 + s * 2, bb - 17), X(a - 9 + s * 2, bb - 17)]; out.push(voll(k, T(i > 0 ? farbe : heller(farbe, 0.2), i > 1 ? 0.6 : i < 0 ? 0 : 0.3)), umriss(k, w * 0.6, tinte)); const m = X(a + s * 2, bb - 17); out.push(form(kreisPfad(m[0], m[1], 9 * e, 3 * e), misch(F.nacht, M.dunst, fern * 0.8))) } }
    // Yoke and prongs
    const zinken = (s, top) => { const p = S([[s * 24, 660, 1], [s * 34, 690], [s * 60, 716], [s * 66, 770], [s * 58, 880], [s * 50, top - 8, 1], [s * 44, top, 1], [s * 38, top - 8, 1], [s * 40, 880], [s * 40, 780], [s * 30, 746], [s * 0, 728, 1], [s * 0, 660, 1]]); const offen = S([[s * 24, 660, 1], [s * 34, 690], [s * 60, 716], [s * 66, 770], [s * 58, 880], [s * 50, top - 8, 1], [s * 44, top, 1], [s * 38, top - 8, 1], [s * 40, 880], [s * 40, 780], [s * 30, 746], [s * 0, 728, 1]], false); malen(p, farbe, s < 0 ? 0.65 : 0.05, { rost: 1, kante: 0.01 }); if (s > 0) out.push(strichlage(p, { winkel: 62, abstand: klemme(h * 0.0085, 3, 9), w: klemme(w * 0.4, 0.6, 2), farbe: tinte, o: 0.5, saat: saat + 3 })); else { const q = S([[-34, 690], [-60, 716], [-66, 770], [-58, 880], [-50, top - 8, 1], [-46, top - 8, 1], [-52, 880], [-59, 770], [-54, 724], [-32, 700]]); out.push(voll(q, T(heller(farbe, 0.4), 0.8))) } out.push(linie(L2(offen), w * (s > 0 ? 1.5 : 1.1), tinte)); if (reich) { let d = ""; for (let b = 770; b < top - 14; b += 22) d += L2([X(s * 40, b), X(s * zwischen(65, 51, (b - 770) / 230), b)]); out.push(linie(d, w * 0.4, tinte, 0.75)) } }
    if (nadel) { const p = S([[-11, 700, 1], [-9, 900], [-3, 1180], [0, 1290, 1], [3, 1180], [9, 900], [11, 700, 1]]); malen(p, heller(farbe, 0.15), 0.6); out.push(voll(S([[1, 700, 1], [1, 900], [0, 1290, 1], [3, 1180], [9, 900], [11, 700, 1]]), T(farbe, 0)), umriss(p, w * 0.8, tinte)); for (const b of [820, 900, 980]) { const q = ring(b, 34 - (b - 820) * 0.08, 7); malen(q.vorn, farbe, 0.5, { kante: 0.6 }) } }
    zinken(1, 1000)
    if (bruch) { const b = 1000 - bruch * 260, p = S([[-24, 660, 1], [-34, 690], [-60, 716], [-66, 770], [-60, b - 20, 1], [-56, b + 8, 1], [-52, b - 14, 1], [-47, b + 14, 1], [-41, b - 10, 1], [-40, 780], [-30, 746], [0, 728, 1], [0, 660, 1]]); malen(p, farbe, 0.65, { rost: 1 }) } else zinken(-1, 1000)
    const joch = S([[-46, 636, 1], [46, 636, 1], [40, 676, 1], [-40, 676, 1]]); malen(joch, streifenfarbe, 0.4, { rost: 1 }); out.push(voll([X(12, 636), X(46, 636), X(40, 676), X(12, 676)], T(streifenfarbe, 0)), umriss(joch, w, tinte))
    // Core between the prongs
    if (glut && !nadel) { const c = X(0, 800), R = 17 * e; let d = ""; for (const [a, b] of [[-41, 830], [41, 830], [-41, 772], [41, 772]]) d += L2([c, X(a, b)]); out.push(linie(d, w * 0.55, tinte), form(kreisPfad(c[0], c[1], R * 1.02), tinte), form(kreisPfad(c[0], c[1], R * 0.78), glut), form(kreisPfad(c[0] - R * 0.2, c[1] - R * 0.22, R * 0.34), "#F4FBEF")) }
    if (glut && nadel) { const c = X(0, 760), R = 24 * e; out.push(form(kreisPfad(c[0], c[1], R * 1.02), tinte), form(kreisPfad(c[0], c[1], R * 0.8), glut), form(kreisPfad(c[0] - R * 0.2, c[1] - R * 0.22, R * 0.36), "#F4FBEF")) }
    return out.join("")
}
// Sound rings: broken arcs of cloud around a point (sky above the pylons)
export function schallringe(M, x, y, { radien = [120, 190, 280, 390], flach = 0.3, farbe = "#F6EED6", dicke = 10, saat = 1, o, luecken = 0.35, von = 0, bis = Math.PI * 2 } = {}) {
    const r = zufall(saat); let d = ""
    for (const R of radien) { let g = von + r() * 0.4; while (g < bis) { const l = r.von(0.35, 1.05) * (110 / R + 0.55), m = Math.min(bis, g + l), p = []; if (r() > luecken) { const n = Math.max(3, Math.round(R * l / 22)), k = r.um(R * 0.018); for (let i = 0; i <= n; i++) { const a = zwischen(g, m, i / n), rr = R + k + r.um(1.5); p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * flach]) } const nah = 0.55 + 0.45 * Math.abs(Math.sin((g + m) / 2)); const nn = p.length, bd = dicke * nah * r.von(0.5, 1.2) * (R / 260 + 0.4), o2 = [], u2 = []; for (let i = 0; i < nn; i++) { const t = i / (nn - 1), b = Math.pow(Math.sin(Math.PI * t), 0.7) * bd / 2; o2.push([p[i][0], p[i][1] - b * (1 + 0.35 * Math.sin(i * 1.7))]); u2.push([p[i][0], p[i][1] + b * 0.6]) } d += eckig(o2.concat(u2.reverse())) } g = m + r.von(0.02, 0.2) } }
    return form(d, farbe, o)
}

// ---- Odds and ends

export function vogel(x, y, s, { saat = 1, farbe = F.tinte, gleiten = 0 } = {}) {   // flying crow
    const r = zufall(saat), f = r.von(-0.5, 0.7), k = r() < 0.5 ? -1 : 1, P = (a, b) => [x + a * s * k, y + b * s], hoch = gleiten ? 0.18 : f
    return form(eckig(glatt([[...P(0.42, 0.02), 1], P(0.3, -0.07), P(0.14, -0.08), [...P(-0.1, -hoch * 0.6 - 0.14)], [...P(-0.42, -hoch - 0.05), 1], [...P(-0.36, -hoch * 0.7 + 0.04), 1], [...P(-0.26, -hoch * 0.6 + 0.1), 1], P(-0.1, 0.03), [...P(-0.42, 0.1), 1], [...P(-0.4, 0.17), 1], P(-0.06, 0.13), [...P(0.02, hoch * 0.5 + 0.34), 1], [...P(0.12, hoch * 0.4 + 0.27), 1], P(0.16, 0.09)], true, 2)), farbe)
}
export const voegel = (r, n, x, y, b, h, s, farbe = F.tinte) => Array.from({ length: n }, (_, i) => vogel(x + r.um(b / 2), y + r.um(h / 2), s * r.von(0.5, 1.15), { saat: i * 7 + 3, farbe })).join("")
export function kraehe(x, y, s, { k = 1, farbe = F.tinte, saat = 1 } = {}) {   // sitting crow, foot at (x, y)
    const r = zufall(saat), b = r.um(0.06), P = (a, c) => [x + a * s * k, y - c * s]
    return form(eckig(glatt([[...P(0.52, 0.66 + b), 1], P(0.34, 0.76 + b), P(0.2, 0.8 + b), P(0.08, 0.68), P(-0.1, 0.5), P(-0.3, 0.24), [...P(-0.62, -0.06), 1], [...P(-0.56, -0.14), 1], P(-0.22, 0.1), P(0.0, 0.12), P(0.2, 0.3), P(0.28, 0.54), [...P(0.36, 0.64 + b), 1]], true, 2)), farbe) + linie(L2([P(-0.02, 0.14), P(0.0, 0)]) + L2([P(0.08, 0.16), P(0.1, 0)]), s * 0.05, farbe)
}
// Column of smoke made of puffs, bent by the wind. Points from bottom to top
export function rauch(M, x, y, h, { saat = 1, farbe = F.beton, wind = 0.5, dick = h * 0.12, fern = 0.3, w = 1.4, n = 14 } = {}) {
    const r = zufall(saat), p = [], q = []; for (let i = 0; i <= n; i++) { const t = Math.pow(i / n, 1.5), a = x + wind * h * t * t + r.um(dick * 0.3 * t), b = y - h * t, R = dick * (0.2 + 0.92 * t) * r.von(0.8, 1.2); p.push(klecks(r, a, b, R, R * 0.86, 0.12, 10)); q.push(klecks(r, a - R * 0.22, b - R * 0.22, R * 0.7, R * 0.6, 0.14, 9)) }
    return verbund(p, M.ton(farbe, 0.1, fern), w, M.tinte(fern + 0.15)) + verbund(q, M.ton(heller(farbe, 0.2), 0.6, fern), 0)
}
// Standing figure seen from a distance: cloak, head, legs. h in pixels
export function gestalt(M, x, y, h, { fern = 0, farbe = "#5A4A3E", kopf = null, w = klemme(h * 0.03, 0.9, 3), k = 1, stab = false, laterne = null, last = null, saat = 1, umhang = 1 } = {}) {
    const r = zufall(saat), P = (a, b) => [x + a * h * k, y - b * h], tinte = M.tinte(fern), out = [], T = (f, q) => M.ton(f, q, fern), s = r.von(0.02, 0.07)
    for (const a of [-0.055 - s, 0.055 + s * 0.4]) { const p = [P(a * 0.7 - 0.035, 0.34), P(a - 0.035, 0.02), P(a + 0.05, 0), P(a * 0.7 + 0.04, 0.34)]; out.push(voll(p, T(dunkler(farbe, 0.35), 0)), umriss(p, w * 0.8, tinte)) }
    if (last) { const p = glatt([P(-0.1, 0.8), P(-0.26, 0.76), P(-0.27, 0.48), P(-0.1, 0.44)], true, 3); out.push(voll(p, T(last, 0.4)), umriss(p, w, tinte)) }
    if (stab) out.push(linie(L2([P(0.2, 0), P(0.24, 1.06)]), w * 1.2, tinte))
    const m = glatt([[...P(-0.07, 0.85), 1], P(-0.13, 0.76), P(-0.15 * umhang, 0.5), [...P(-0.17 * umhang - 0.02, 0.24), 1], [...P(-0.04, 0.27), 1], [...P(0.05, 0.22), 1], [...P(0.16 * umhang, 0.26), 1], P(0.13 * umhang, 0.52), P(0.12, 0.76), [...P(0.07, 0.85), 1]], true, 3)
    out.push(voll(m, T(farbe, 0.5)), voll(schnitt(m, [P(0.02, 1), P(0.4, 1), P(0.4, 0.1), P(0.02, 0.1)].map(v => v)), T(farbe, 0)), linie(L2([P(-0.05, 0.62), P(-0.08, 0.32)]) + L2([P(0.03, 0.66), P(0.02, 0.28)]), w * 0.5, tinte), umriss(m, w, tinte))
    const c = glatt([P(-0.07, 0.86), P(-0.075, 0.94), P(-0.01, 1), P(0.065, 0.95), P(0.065, 0.87), P(0, 0.835)], true, 2); out.push(voll(c, T(kopf || farbe, 0.4)), umriss(c, w * 0.9, tinte))
    if (laterne) { const l = P(0.22, 0.42); out.push(linie(L2([P(0.1, 0.6), P(0.21, 0.5), l]), w, tinte), form(kreisPfad(l[0], l[1] + h * 0.05, h * 0.05), tinte), form(kreisPfad(l[0], l[1] + h * 0.05, h * 0.034), laterne)) }
    return out.join("")
}
// Ground: blotches, strokes and pebbles, finer towards the back. grenze: [yOben, yUnten]
export function bodenkorn(K, M, { W = 1500, unten = 640, z0, z1 = 120, n = 260, farbe = F.sand, saat = 1, steine = 0.35, risse = 0, wahl = () => true }) {
    const r = zufall(saat), out = []; let hell = "", dunkel = "", ink = ""; const y1 = K.horizont + K.f * K.auge / z1, st = []
    for (let i = 0; i < n; i++) { const t = Math.pow(r(), 1.5), v = y1 + (unten - y1) * t, u = r() * (W + 60) - 30; if (!wahl(u, v)) continue; const z = K.boden(u, v)[1], px = K.mass(z), l = px * r.von(0.4, 2.2); const q = zug([u - l / 2, v], [u + l / 2, v + r.um(1)], klemme(px * r.von(0.02, 0.07), 0.5, 5)); if (r() < 0.45) hell += q; else dunkel += q; if (r() < 0.5) ink += zug([u, v + px * 0.06], [u + l * 0.5, v + px * 0.06], klemme(px * 0.012, 0.4, 1.4)); if (r() < steine) st.push([u + r.um(40), v, px * r.von(0.05, 0.22)]) }
    out.push(form(dunkel, M.ton(farbe, 0, 0.25), 0.55), form(hell, M.ton(heller(farbe, 0.3), 0.8, 0.1), 0.8), form(ink, M.tinte(0.2), 0.7))
    for (const [u, v, s] of st) { if (s < 1) continue; const p = klecks(r, u, v - s * 0.4, s, s * 0.6, 0.25, 6, 1); out.push(voll(p, M.ton(farbe, 0.6, 0.1)), umriss(p, klemme(s * 0.18, 0.7, 2.4), M.tinte(0.1), { betont: 1.8 })) }
    return out.join("")
}
export { F, zufall, rauschen, misch, dunkler, heller, eckig, form, linie, kreisPfad, L2 as linienzug }

// ---- Water

// Second camera for the reflection in a water surface at height 0. Every component in space can be drawn once more with it.
export const spiegel = K => Object.assign({}, K, { auge: -K.auge, p: (x, y, z) => K.p(x, -y, z), blick: o => [-o[0], -K.auge - o[1], -o[2]] })
// Part standing in the water: real above the waterline, mirrored below it. ecken: floor plan [[x, z], …], malen(K): draws the part
export function imWasser(K, ecken, malen, { o = 0.62, farbe = "#5F9490", kipp = 0 } = {}) {
    const p = ecken.map(e => K.p(e[0], 0, e[1])), h = huelle(p), li = h.reduce((a, b) => b[0] < a[0] ? b : a), re = h.reduce((a, b) => b[0] > a[0] ? b : a), unten = h.filter(q => q[1] >= Math.min(li[1], re[1]) - 0.5 && (re[0] - li[0]) * (q[1] - li[1]) - (re[1] - li[1]) * (q[0] - li[0]) >= -0.5).sort((a, b) => a[0] - b[0])
    const id = "w" + (++clipNr), m = 500, l0 = [li[0] - m, li[1]], r0 = [re[0] + m, re[1]], linieU = [l0, ...unten, r0], drueber = [...linieU, [re[0] + m, -900], [li[0] - m, -900]], drunter = [...linieU, [re[0] + m, 2600], [li[0] - m, 2600]], mx = (li[0] + re[0]) / 2, my = (li[1] + re[1]) / 2, d = w => w ? ` transform="rotate(${n1(w)} ${n1(mx)} ${n1(my)})"` : ""
    return `<clipPath id="${id}a"><path d="${eckig(drueber)}"/></clipPath><clipPath id="${id}b"><path d="${eckig(drunter)}"/></clipPath><g clip-path="url(#${id}b)"><g opacity="${o}"${d(-kipp)}>${malen(spiegel(K))}</g></g><g clip-path="url(#${id}a)"><g${d(kipp)}>${malen(K)}</g></g>` + linie(L2(unten), 2.4, F.tinte) + linie(L2(unten.map(q => [q[0], q[1] + 4])), 1.8, misch(farbe, "#FFFFFF", 0.55))
}
// Waves: horizontal strokes, large in front, fine at the back. wahl(x, y) can leave out spots
export function wellen(K, M, { W = 1500, unten = 640, z1 = 200, n = 320, farbe = "#5F9490", saat = 1, wahl = () => true, hell = 0.5, dunkel = 0.32, deckend = 0.9 } = {}) {
    const r = zufall(saat), y1 = K.horizont + K.f * K.auge / z1; let a = "", b = "", c = ""
    for (let i = 0; i < n; i++) { const t = Math.pow(r(), 1.35), v = y1 + (unten - y1) * t, u = r() * (W + 80) - 40; if (!wahl(u, v)) continue; const l = (16 + 150 * t) * r.von(0.5, 1.4), q = zug([u - l / 2, v], [u + l / 2, v + r.um(0.8)], (0.7 + 5.5 * t) * r.von(0.4, 1), (0.6 + 3 * t) * r.um(1)); const k = r(); if (k < 0.4) a += q; else if (k < 0.75) b += q; else c += q }
    return form(a, farbe, deckend) + form(b, misch(farbe, "#FFFFFF", hell), 0.9) + form(c, misch(farbe, M.schatten, dunkel), 0.85)
}

// ---- Ground in space

// Polygon on the ground (or at height y) from world points [x, z]
export const grund = (K, pts, y = 0) => pts.map(p => K.p(p[0], y, p[1]))
// Drop shadow of a cuboid, direction from the mood
export function schattenwurf(K, M, { x, z, b, t, h, dreh = 0, y = 0, fern = K.fern(z), o = 0.34 }) {
    const d = drehen(x, z, dreh), s = M.sonne, k = h / Math.max(0.25, s[1]), e = [d(-b / 2, -t / 2), d(b / 2, -t / 2), d(b / 2, t / 2), d(-b / 2, t / 2)], p = huelle([...e, ...e.map(q => [q[0] - s[0] * k, Math.max(3, q[1] - s[2] * k)])].map(q => K.p(q[0], y, q[1])))
    return voll(p, M.tinte(fern), o) + strichlage(p, { winkel: 4, abstand: klemme(K.mass(z) * 0.16, 2.6, 7), w: 1.1, farbe: M.tinte(fern), o: 0.35, saat: Math.round(x * 3 + z) })
}
// Road straight ahead or as a band through centre points [[x, z], …]. With cracks, patches, kerbstones and a faded centre line
export function strasse(K, M, mitte, breite, { farbe = "#A39E95", saat = 1, rand = F.betonhell, linieF = F.papier, risse = 26, bewuchs = 40, fern, y = 0 } = {}) {
    const r = zufall(saat), out = [], li = [], re = [], n = mitte.length, seite = (k, s) => { const a = mitte[Math.max(0, k - 1)], b = mitte[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mitte[k][0] + s * (b[1] - a[1]) / l * breite / 2, mitte[k][1] - s * (b[0] - a[0]) / l * breite / 2] }
    for (let k = 0; k < n; k++) { li.push(seite(k, -1)); re.push(seite(k, 1)) }
    const G = (pts, h = 0) => grund(K, pts, y + h), P = v => K.p(v[0], y, v[1]), p = G([...li, ...re.slice().reverse()]), f = z => fern === undefined ? K.fern(z) : fern, zm = mitte[Math.floor(n / 2)][1]
    out.push(voll(p, M.ton(farbe, 0.5, f(zm) * 0.4)), textur(p), textur(p, "schmutz", 0.2))
    const bei = (t, q) => { const s = klemme(t, 0, 0.9999) * (n - 1), k = Math.floor(s), u = auf2(li[k], li[k + 1], s - k), v = auf2(re[k], re[k + 1], s - k); return auf2(u, v, q) }
    for (let i = 0; i < 9; i++) { const t = Math.pow(r(), 1.6) * 0.7, q = r.von(0.1, 0.8), s = [bei(t, q), bei(t, q + r.von(0.08, 0.2)), bei(t + 0.03 + r() * 0.03, q + r.von(0.1, 0.2)), bei(t + 0.03, q)], m = G(s); out.push(voll(m, M.ton(dunkler(farbe, 0.16), 0.3, f(s[0][1]) * 0.6), 0.8), linie(eckig(m), 1, M.tinte(f(s[0][1])), 0.6)) }
    if (linieF) for (let i = 0; i < 26; i++) { const t = i / 26 + 0.004, l = 0.018; if (r() < 0.2) continue; out.push(voll(G([bei(t, 0.488), bei(t, 0.512), bei(t + l, 0.512), bei(t + l, 0.488)]), M.ton(linieF, 0.5, f(bei(t, 0.5)[1])), 0.8)) }
    for (const s of [li, re]) { const q = s === li ? -1 : 1, a = G(s), b = G(s.map(v => [v[0] + q * 0.32, v[1]]), 0.13), m = a.concat(b.slice().reverse()); out.push(voll(m, M.ton(rand, 0.7, f(zm) * 0.5)), linie(L2(a), 1.6, M.tinte(f(zm) * 0.5)), linie(L2(b), 2, M.tinte(f(zm) * 0.4))); let d = ""; for (let i = 0; i < 40; i++) { const t = Math.pow(i / 40, 1.7), v = bei(t, q < 0 ? 0 : 1); d += L2([P(v), K.p(v[0] + q * 0.32, y + 0.13, v[1])]) } out.push(linie(d, 1.1, M.tinte(f(zm) * 0.5), 0.8)) }
    let ink = ""; const kraut = []
    for (let i = 0; i < risse; i++) { let t = Math.pow(r(), 2) * 0.75, q = r(); const c = [P(bei(t, q))], dt = r.um(0.012), dq = r.um(0.09); for (let k = 0; k < 7; k++) { t += dt + r.um(0.006); q += dq * 0.6 + r.um(0.05); if (q < 0.02 || q > 0.98 || t < 0) break; const v = bei(t, q); c.push(P(v)); if (r() < 0.35) kraut.push(v) } if (c.length > 2) ink += L2(c) }
    out.push(linie(ink, 1.7, M.tinte(0.1), 0.85))
    for (let i = 0; i < bewuchs; i++) { const t = Math.pow(r(), 1.6) * 0.8; kraut.push(bei(t, r() < 0.5 ? r() * 0.04 - 0.03 : 0.99 + r() * 0.04)) }
    kraut.sort((a, b) => b[1] - a[1]); for (const [i, v] of kraut.entries()) { const q = P(v), s = klemme(K.mass(v[1]) * r.von(0.16, 0.5), 2, 60); if (s > 3) out.push(gras(M, q[0], q[1], s, { saat: saat + i, n: s > 14 ? 9 : 5, fern: f(v[1]) })) }
    return out.join("")
}
// Elevated road on pillars. punkte [[x, z], …], luecken: numbers of the collapsed spans, the direction far → near is sorted automatically
export function hochstrasse(K, M, punkte, { hoehe = 11, breite = 9, dick = 1.3, farbe = F.beton, saat = 1, luecken = [], pfeiler = true, gelaender = true } = {}) {
    const r = zufall(saat), out = [], felder = punkte.slice(0, -1).map((a, i) => ({ a, b: punkte[i + 1], i })).sort((p, q) => (q.a[1] + q.b[1]) - (p.a[1] + p.b[1]))
    const saeule = (q, dreh) => { const f = K.fern(q[1]), k = (y, b, h, t, c = farbe) => quader(K, M, { x: q[0], z: q[1], y, b, h, t, dreh: dreh + 90, farbe: c, fern: f, schmutz: 0.4 }); return k(0, 2.4, hoehe - 3.2, 1.8) + k(-0.1, 3.4, 0.7, 2.8) + (() => { const E = ebene(K, [q[0], 0, q[1]], [Math.cos((dreh + 90) * Math.PI / 180), 0, Math.sin((dreh + 90) * Math.PI / 180)]), p = E.weg([[-1.2, hoehe - 3.2], [1.2, hoehe - 3.2], [breite * 0.42, hoehe - 1.2], [breite * 0.42, hoehe - dick], [-breite * 0.42, hoehe - dick], [-breite * 0.42, hoehe - 1.2]], 0); return voll(p, M.ton(farbe, 0.3, f)) + umriss(p, klemme(K.mass(q[1]) * 0.09, 1, 4), M.tinte(f)) })() }
    for (const { a, b, i } of felder) {
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), dreh = Math.atan2(dz, dx) * 180 / Math.PI, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = K.fern(m[1]), px = K.mass(m[1]), t = M.tinte(f)
        if (pfeiler && !luecken.includes(i)) out.push(saeule(a[1] > b[1] ? a : b, dreh))
        if (luecken.includes(i)) continue
        out.push(quader(K, M, { x: m[0], z: m[1], y: hoehe - dick * 0.45, b: l + 0.2, h: dick * 0.45, t: breite, dreh, farbe, fern: f, schmutz: 0.6, rost: 0 }))
        for (const s of (K.p(m[0], 0, m[1])[0] > K.cx ? [1, -1] : [1, -1])) { const q = [m[0] - s * dz / l * breite * 0.26, m[1] + s * dx / l * breite * 0.26]; out.push(quader(K, M, { x: q[0], z: q[1], y: hoehe - dick, b: l + 0.2, h: dick * 0.58, t: 1.5, dreh, farbe: dunkler(farbe, 0.1), fern: f, schmutz: 0.6 })) }
        if (gelaender) for (const s of [1, -1]) { let d = ""; const q = u => [a[0] + dx * u - s * dz / l * breite * 0.5, a[1] + dz * u + s * dx / l * breite * 0.5], n = Math.round(l / 2); for (let k = 0; k <= n; k++) if (r() < 0.88) { const v = q(k / n), n2 = r.um(0.12); d += L2([K.p(v[0], hoehe, v[1]), K.p(v[0] + n2, hoehe + 1, v[1])]) } for (const h of [0.55, 1]) { let von = 0; while (von < 1) { const bis = Math.min(1, von + r.von(0.25, 0.8)); d += L2([K.p(q(von)[0], hoehe + h, q(von)[1]), K.p(q(bis)[0], hoehe + h + r.um(0.1), q(bis)[1])]); von = bis + (r() < 0.3 ? 0.1 : 0) } } out.push(linie(d, klemme(px * 0.07, 0.9, 3.2), t)) }
        // Broken edges with iron
        for (const [e, n] of [[a, i - 1], [b, i + 1]]) if (luecken.includes(n)) { let d = ""; const P = u => K.p(e[0] - dz / l * breite * u, hoehe - dick * r.von(0.1, 0.9), e[1] + dx / l * breite * u), k = []; for (let j = 0; j <= 10; j++) k.push(P(-0.5 + j / 10)); const brocken = k.map((q, j) => [q[0] + r.um(px * 0.3), q[1] + (j % 2 ? px * r.von(0.4, 1.2) : 0)]); out.push(voll([...k.map(q => [q[0], q[1] - px * 0.3]), ...brocken.slice().reverse()], M.ton(farbe, 0, f)), linie(L2(brocken), klemme(px * 0.08, 1, 3), t)); for (let j = 0; j < 13; j++) { const q = brocken[Math.floor(r() * brocken.length)]; d += `M${n1(q[0])} ${n1(q[1])}q${n1(r.um(px * 0.5))} ${n1(px * r.von(0.3, 0.9))} ${n1(r.um(px * 1.1))} ${n1(px * r.von(0.7, 2.2))}` } out.push(linie(d, klemme(px * 0.05, 0.8, 2.4), t)) }
    }
    return out.join("")
}
// Lying tyre, s = radius in pixels
export function reifen(M, x, y, s, { flach = 0.42, fern = 0, w = klemme(s * 0.06, 1, 3.4) } = {}) {
    const t = M.tinte(fern), h = s * 0.32, ring = (v, R, f, k) => form(kreisPfad(x, v, R, R * flach), M.ton(f, k, fern)) + linie(kreisPfad(x, v, R, R * flach), w, t)
    return ring(y - h * 0.5, s, "#4B4640", 0) + ring(y - h, s, "#5E5850", 0.5) + ring(y - h, s * 0.54, "#2F2B28", 0)
}
export function fass(K, M, x, z, { farbe = F.rost, y = 0, liegt = false, dreh = 0, fern = K.fern(z), rost = 0.4 } = {}) {
    const c = Math.cos(dreh * Math.PI / 180), s = Math.sin(dreh * Math.PI / 180), mehr = { farbe, fern, rost, ringe: [[0.33, 0.03], [0.67, 0.03]] }
    return liegt ? rohr(K, M, [x - 0.44 * c, y + 0.3, z - 0.44 * s], [x + 0.44 * c, y + 0.3, z + 0.44 * s], 0.3, 0.3, mehr) : rohr(K, M, [x, y, z], [x, y + 0.88, z], 0.3, 0.3, mehr)
}
