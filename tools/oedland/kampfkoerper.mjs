// Bodies for the battlefield: oblique top view without a vanishing point, so that every square looks the same.
// Dimensions in metres, a square is 2 m wide (84 pixels per metre). x to the right, y up, z into the depth. Front edge of an obstacle at z = 0.
import { F, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad } from "./stift.mjs"
import { ebene, huelle, inhalt, klecks, glatt, quader, rohr, stimmung, strichlage, textur, umriss, voll, linienzug, blattwerk, gras } from "./landschaft.mjs"

const NEIGUNG = 38 * Math.PI / 180, SE = Math.sin(NEIGUNG), CE = Math.cos(NEIGUNG)
export const JE_METER = 84
export const BLICK = [0, SE, -CE]
// View: point (0, 0, 0) lies on the sheet at (cx, fuss)
export const sicht = (cx = 84, fuss = 204, s = JE_METER) => ({ cx, f: s, auge: 0, s, p: (x, y, z) => [cx + s * x, fuss - s * (y * CE + z * SE)], mass: () => s, fern: () => 0, blick: () => BLICK })

export const LICHT = {
    stadt: stimmung({ licht: "#FFF0CE", schatten: "#3C4048" }), natur: stimmung({ licht: "#FFF2C8", schatten: "#363F3C" }),
    werk: stimmung({ licht: "#FFF6E0", schatten: "#343F4C" }), eis: stimmung({ licht: "#FFFDF4", schatten: "#4A6076" })
}
const mal3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const eins = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }

// A flat surface with tone according to the light, grain and hatching in the shadow
export function blech(M, p, n, farbe, { w = 2.4, rost = 0, schmutz = 0, strich = true, winkel = 62, hell, saat = 3, abstand = 6.4, kontur = F.tinte } = {}) {
    const h = hell === undefined ? M.hell(n) : hell, out = [voll(p, M.ton(farbe, h)), textur(p)]
    if (schmutz) out.push(textur(p, "schmutz", schmutz))
    if (rost) out.push(textur(p, "rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1)))
    if (strich && h < 0.44) out.push(strichlage(p, { winkel, abstand, w: 1.5, o: h < 0.12 ? 0.62 : 0.26, saat, luecke: h < 0.12 ? 0.06 : 0.35 }))
    if (w) out.push(umriss(p, w, kontur, { betont: 1 }))
    return out.join("")
}
// Outline in the front plane E, extruded by t into the depth. uv counter-clockwise (u right, v up)
export function prisma(M, E, uv, t, farbe, { oben = farbe, ...mehr } = {}) {
    const p = inhalt(uv) < 0 ? uv.slice().reverse() : uv, seiten = []
    for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) continue
        const q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], n = [0, 1, 2].map(k => E.u[k] * q[0] + E.v[k] * q[1])
        if (mal3(n, BLICK) > 0.03) seiten.push({ v: (a[1] + b[1]) / 2, n, p: [E(a[0], a[1]), E(b[0], b[1]), E(b[0], b[1], t), E(a[0], a[1], t)] })
    }
    seiten.sort((a, b) => a.v - b.v)
    return seiten.map(s => blech(M, s.p, s.n, s.n[1] > 0.5 ? oben : farbe, mehr)).join("") + blech(M, E.weg(p), E.n, farbe, mehr)
}
// Cuboid with the frontmost corner at z = vor. Returns the image, auf(E, seite, masse) as in landschaft.mjs
export function kiste(S, M, { x = 0, y = 0, vor = 0, b, h, t, dreh = 0, w = 2.8, ...mehr }) {
    const g = Math.abs(dreh) * Math.PI / 180
    return quader(S, M, { x, y, z: vor + (b * Math.sin(g) + t * Math.cos(g)) / 2, b, h, t, dreh, w, ...mehr })
}
// Front plane of a wall of length l rotated by dreh, centre at x
export function wandebene(S, l, dreh = 0, { x = 0, vor = 0 } = {}) {
    const g = dreh * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), z = vor + Math.max(0, l / 2 * s, -l / 2 * s)
    return ebene(S, [x - l / 2 * c, 0, z - l / 2 * s], [c, 0, s])
}
export { rohr, ebene }

// ---- Chunks without a hollow mould: intersection of many half-spaces. ebenen: [[normal, distance], …]
export function brocken(ebenen) {
    const out = []
    ebenen.forEach(([n, d], i) => {
        const u = eins(kreuz(n, Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), v = kreuz(n, u), o = n.map(k => k * d)
        let p = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([a, b]) => o.map((k, j) => k + u[j] * a + v[j] * b))
        for (let j = 0; j < ebenen.length && p.length; j++) if (j !== i) {
            const [m, e] = ebenen[j], ein = p; p = []
            for (let k = 0; k < ein.length; k++) { const a = ein[k], b = ein[(k + 1) % ein.length], x = e - mal3(m, a), y = e - mal3(m, b); if (x >= 0) p.push(a); if ((x >= 0) !== (y >= 0)) { const t = x / (x - y); p.push(a.map((q, c) => q + (b[c] - q) * t)) } }
        }
        if (p.length > 2) out.push({ n, p })
    })
    return out
}
// Rock around (x, z) with semi-axes a, b (height), c
export function felsform(r, { x = 0, y = 0, z, a, b, c, n = 15, schief = 0.18 }) {
    const E = [[[0, -1, 0], -y]], m = [x, y + b * 0.18, z]
    for (let i = 0; i < n; i++) {
        const g = (i + r.um(0.3)) * 2.39996, k = 0.97 - 1.12 * (i + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - k * k)), N = eins([Math.cos(g) * q, k, Math.sin(g) * q])
        E.push([N, mal3(N, m) + Math.hypot(N[0] * a, N[1] * b * 0.84, N[2] * c) * r.von(1 - schief, 1)])
    }
    return brocken(E)
}
// Draw chunks: faces according to the light, light ridges at the top left, few cracks
export function maleBrocken(S, M, flaechen, farbe, { w = 2.2, saat = 1, risse = 3, schmutz = 0.35, glas = 0, moos = 0, schnee = 0, abstand = 6, rost = 0 } = {}) {
    const r = zufall(saat), out = [], da = flaechen.filter(f => mal3(f.n, BLICK) > 0.01).map(f => ({ n: f.n, p: f.p.map(q => S.p(...q)) })).sort((a, b) => M.hell(a.n) - M.hell(b.n))
    for (const f of da) {
        const h = M.hell(f.n)
        out.push(blech(M, f.p, f.n, glas ? misch(farbe, h > 0.4 ? "#F4FFFA" : "#2E6E78", h > 0.4 ? 0.35 : 0.22) : farbe, { w, schmutz, rost, abstand, winkel: 50 + f.n[0] * 30, saat: saat + Math.round(f.p[0][0]) }))
        if (h > 0.5) { const i = f.p.reduce((b, q, k) => q[0] + q[1] < f.p[b][0] + f.p[b][1] ? k : b, 0), a = f.p[i], b = f.p[(i + 1) % f.p.length], c = f.p[(i + f.p.length - 1) % f.p.length], m = f.p.reduce((s, q) => [s[0] + q[0] / f.p.length, s[1] + q[1] / f.p.length], [0, 0]), e = q => [q[0] + (m[0] - q[0]) * 0.13, q[1] + (m[1] - q[1]) * 0.13]; out.push(linie(linienzug([e(b), e(a), e(c)]), 1.8, "#FFFBEA", 0.85)) }
    }
    const h = huelle(da.flatMap(f => f.p))
    let d = ""; for (let i = 0; i < risse; i++) { const f = da[Math.floor(r() * da.length)], a = f.p[Math.floor(r() * f.p.length)], m = f.p.reduce((s, q) => [s[0] + q[0] / f.p.length, s[1] + q[1] / f.p.length], [0, 0]); let q = a; const c = [a]; for (let k = 0; k < 3; k++) { q = [q[0] + (m[0] - a[0]) * r.von(0.15, 0.42) + r.um(4), q[1] + (m[1] - a[1]) * r.von(0.15, 0.42) + r.um(4)]; c.push(q) } d += linienzug(c) }
    out.push(linie(d, 1.4))
    if (moos || schnee) {
        const oben = da.filter(f => f.n[1] > 0.55 && f.p.length > 2)
        if (schnee) out.push(oben.map(f => haube(r, f.p, 5 * schnee)).join(""))
        if (moos) { const m = []; for (const f of oben) for (const q of f.p) if (r() < moos) m.push([q[0] + r.um(3), q[1] + r.um(3), r.von(5, 9)]); out.push(blattwerk(r, m, M, F.oliv, 0, 1.4)) }
    }
    return { bild: out.join(""), huelle: h }
}
// Snow on a top side (sheet points): round corners, a thick, wavy lip at the front, icicles on request (0–1)
export function haube(r, p, dick = 7, { zapfen = 0, farbe = "#F9F8F1" } = {}) {
    const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), rand = [], tief = Math.max(...p.map(q => q[1])) - m[1]
    for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / 15))
        for (let j = 0; j < k; j++) { const t = (j + 0.5 + r.um(0.15)) / k, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; rand.push([q[0], q[1], Math.max(0, Math.min(1, (q[1] - m[1]) / (tief || 1) + 0.25)), j % 2]) }
    }
    const aussen = rand.map(([x, y, v, w]) => [x + (x - m[0]) * 0.05, y + (v ? v * dick * (w ? r.von(1.1, 1.7) : r.von(0.35, 0.8)) : -dick * r.von(0.25, 0.6))]), oben = aussen.map(([x, y], i) => { const v = rand[i][2]; return [x + (m[0] - x) * 0.05, y - v * dick * 0.95 + (v ? 0 : 1)] })
    const g = glatt(aussen, true, 3), o = glatt(oben, true, 3), out = []
    if (zapfen) { let d = "", e = ""; aussen.forEach((q, i) => { if (rand[i][2] > 0.35 && r() < zapfen) { const l = r.von(9, 25), b = r.von(2.4, 4), x = q[0] + r.um(3); d += `M${x - b} ${q[1] - 5}L${x + r.um(1)} ${q[1] + l}L${x + b} ${q[1] - 5}Z`; e += linienzug([[x - b * 0.3, q[1] - 2], [x, q[1] + l * 0.6]]) } }); out.push(`<path d="${d}" fill="#CFE5EA" stroke="${F.tinte}" stroke-width="1.7" stroke-linejoin="round"/>`, linie(e, 1.2, "#FFFFFF")) }
    out.push(voll(g, "#BCD0DA"), strichlage(g, { winkel: 78, abstand: 4.6, w: 1.3, farbe: "#4F7389", o: 0.8, saat: Math.round(m[0]) }), voll(o, farbe), strichlage(o, { winkel: 14, abstand: 6, w: 1.4, farbe: "#8FAAB9", o: 0.8, saat: Math.round(m[1]), ton: (x, y) => (x - m[0]) / 70 + (y - m[1]) / 40 - 0.15 }), umriss(g, 2.3, F.tinte, { betont: 1.2 }))
    return out.join("")
}
// Snowdrift at the foot: only the top edge carries ink
export function wehe(r, x0, x1, y, h) {
    const n = 6, rueck = glatt([[x0, y + 1], ...Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * (i + 0.3) / (n + 0.6), y - h * Math.pow(Math.sin(Math.PI * (0.12 + 0.76 * i / n)), 0.8) * r.von(0.62, 1.1)]), [x1, y + 1]], false, 4), g = rueck.concat([[x1 - 4, y + 4], [x0 + 4, y + 4]])
    return voll(g, "#F9F8F1") + strichlage(g, { winkel: 8, abstand: 4.6, w: 1.5, farbe: "#8FAAB9", o: 0.85, saat: Math.round(x0 + 9), ton: (x, v) => (v - y + h * 0.62) / h }) + linie(eckig(rueck, false), 2.3)
}// Crystal: six-sided prism with a slanted tip, from fuss [x, y, z] in direction dir
export function kristall(S, M, fuss, dir, R, l, { farbe = "#9CCFCB", spitze = 0.3, saat = 1, w = 2.2 } = {}) {
    const r = zufall(saat), a = eins(dir), u = eins(kreuz(a, [0, 0, 1])), v = kreuz(a, u), dreh = r() * 1.05, ring = (t, k) => Array.from({ length: 6 }, (_, i) => { const g = dreh + i / 6 * Math.PI * 2; return [0, 1, 2].map(j => fuss[j] + a[j] * t + (u[j] * Math.cos(g) + v[j] * Math.sin(g)) * R * k * (i % 2 ? 0.92 : 1.05)) })
    const kipp = Array.from({ length: 6 }, () => r.um(l * 0.05)), unten = ring(0, 0.86), oben = ring(l * (1 - spitze), 1).map((p, i) => p.map((q, j) => q + a[j] * kipp[i])), sp = fuss.map((q, j) => q + a[j] * l + (u[j] * r.um(0.4) + v[j] * r.um(0.4)) * R), fl = []
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; for (const p of [[unten[i], unten[j], oben[j], oben[i]], [oben[i], oben[j], sp]]) { let n = eins(kreuz(minus(p[1], p[0]), minus(p[2], p[0]))); const m = [0, 1, 2].map(k => (p[0][k] + p[1][k]) / 2 - fuss[k]), q = m.map((x, k) => x - a[k] * mal3(m, a)); if (mal3(n, q) < 0) n = n.map(x => -x); fl.push({ n, p }) } }
    const out = [], da = fl.filter(f => mal3(f.n, BLICK) > 0).map(f => ({ n: f.n, p: f.p.map(q => S.p(...q)) }))
    for (const f of da) {
        const h = M.hell(f.n), c = h > 0.42 ? misch(farbe, "#FBFFFA", 0.62) : h > 0.05 ? misch(farbe, "#FFFFFF", 0.18) : misch(farbe, "#2C5F74", 0.42)
        out.push(voll(f.p, c), textur(f.p, "wash", 0.6)); if (h <= 0.05) out.push(strichlage(f.p, { winkel: Math.atan2(-a[1], a[0]) * 180 / Math.PI + 14, abstand: 5.4, w: 1.4, o: 0.5, saat }))
        out.push(umriss(f.p, w, F.tinte, { betont: 1 }))
        if (h > 0.42 && f.p.length === 4) { const e = (s, t) => [0, 1].map(k => (f.p[0][k] * (1 - s) + f.p[1][k] * s) * (1 - t) + (f.p[3][k] * (1 - s) + f.p[2][k] * s) * t); out.push(linie(linienzug([e(0.35, 0.25), e(0.35, 0.8)]) + linienzug([e(0.62, 0.55), e(0.62, 0.88)]), 1.6, "#FFFFFF")) }
    }
    return out.join("")
}

// ---- Small parts

// Shadow on the ground: area and hatching, offset to the back right
export function bodenschatten(p, o = 0.34) { return `<g class="s">${voll(p, F.tinte, o)}${strichlage(p, { winkel: -28, abstand: 5, w: 1.4, o: 0.4, saat: 9 })}</g>` }
export const nieten = (pts, R = 1.7) => pts.length ? form(pts.map(p => kreisPfad(p[0] + 0.5, p[1] + 0.6, R)).join(""), F.tinte) + form(pts.map(p => kreisPfad(p[0] - 0.4, p[1] - 0.4, R * 0.55)).join(""), "#EFE6D0") : ""
// Slanted warning stripes in a plane
export function warnstreifen(E, u, v, b, h, { farbe = F.ocker, schritt = 0.16, hell = 0 } = {}) {
    const g = E.eck(u, v, b, h), out = [voll(g, dunkler(farbe, hell))]; let d = ""
    for (let a = -h; a < b; a += schritt * 2) { const q = [[a, 0], [a + schritt, 0], [a + schritt + h, h], [a + h, h]].map(([x, y]) => [Math.max(0, Math.min(b, x)), x < 0 ? Math.min(h, y - x) : x > b ? Math.max(0, y - (x - b)) : y]); if (q[2][0] - q[3][0] > 0.004 || q[1][0] - q[0][0] > 0.004) d += eckig(q.map(([x, y]) => E(u + x, v + y))) }
    out.push(form(d, F.tinte), umriss(g, 2, F.tinte, { betont: 1 }))
    return out.join("")
}
// Warning symbol as a shape: triangle with flame or diamond with star. Centre (x, y), height s
export function warnzeichen(x, y, s, art = "flamme") {
    if (art === "flamme") {
        const d = [[x, y - s * 0.56], [x + s * 0.6, y + s * 0.46], [x - s * 0.6, y + s * 0.46]]
        const f = (k, a = 0, b = 0) => eckig(glatt([[0, -0.3, 1], [0.1, -0.12], [0.19, 0.02], [0.2, 0.18], [0.12, 0.31], [0, 0.35], [-0.12, 0.31], [-0.2, 0.17], [-0.15, 0.03], [-0.07, 0.05, 1], [-0.07, -0.13]].map(q => [x + (q[0] * k + a) * s, y + (q[1] * k + b) * s + s * 0.05, q[2]]), true, 1.5))
        return `<path d="${eckig(d)}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${s * 0.2}" stroke-linejoin="round"/><path d="${eckig(d.map(q => [x + (q[0] - x) * 0.86, y + s * 0.03 + (q[1] - y - s * 0.03) * 0.86]))}" fill="#F3C640" stroke="#F3C640" stroke-width="${s * 0.07}" stroke-linejoin="round"/>` + form(f(1), F.tinte)
    }
    const q = [[x, y - s * 0.6], [x + s * 0.6, y], [x, y + s * 0.6], [x - s * 0.6, y]], st = Array.from({ length: 16 }, (_, i) => { const g = i / 16 * Math.PI * 2 - Math.PI / 2, R = (i % 2 ? 0.13 : i % 4 ? 0.27 : 0.36) * s; return [x + Math.cos(g) * R, y + Math.sin(g) * R] })
    return `<path d="${eckig(q)}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${s * 0.12}" stroke-linejoin="round"/><path d="${eckig(q.map(p => [x + (p[0] - x) * 0.86, y + (p[1] - y) * 0.86]))}" fill="#FBF1D6"/>` + form(eckig(st), F.tinte)
}
// Jute sack: centre bottom (x, y), drawn on the sheet
export function sack(r, M, x, y, b, h, farbe, { ton = 0 } = {}) {
    const k = r.um(0.05), P = (u, v) => [x + u * b, y - v * h + u * b * k], p = glatt([P(-0.47, 0.16), P(-0.5, 0.55), P(-0.41, 0.92), P(-0.1, 1.02), P(0.22, 1.0), P(0.43, 0.88), P(0.5, 0.5), P(0.45, 0.1), P(0.2, -0.02), P(-0.2, -0.03)], true, 3), f = misch(farbe, r() < 0.5 ? "#FFF2D0" : "#5A4A36", r.von(0, 0.16))
    const u = glatt([P(-0.47, 0.18), P(-0.2, 0.36), P(0.15, 0.3), P(0.44, 0.52), P(0.5, 0.5), P(0.45, 0.1), P(0.2, -0.02), P(-0.2, -0.03)], true, 3)
    let d = ""; for (let i = 0; i < 3; i++) { const v = r.von(0.3, 0.8), a = P(-0.38 + i * 0.05, v), c = P(-0.2 + r() * 0.1, v - 0.08); d += linienzug([a, c]) }
    return [voll(p, M.ton(f, ton ? 0.2 : 0.7)), textur(p), voll(u, M.ton(f, 0), 0.75), strichlage(u, { winkel: 58, abstand: 5, w: 1.3, o: 0.5, saat: Math.round(x * 3 + y) }), linie(d, 1.2, F.tinte, 0.75), linie(linienzug([P(0.36, 0.2), P(0.41, 0.5), P(0.35, 0.82)]), 1.3, F.tinte, 0.8), umriss(p, 2.5, F.tinte, { betont: 1.35 })].join("")
}
// Ivy: vine with single leaves along sheet points
export function efeu(r, M, pts, { R = 6, farbe = F.moos, dichte = 1 } = {}) {
    const out = [], g = glatt(pts, false, 5), blatt = [[], []]
    for (let i = 0; i < g.length; i++) if (r() < 0.75 * dichte) { const s = r.von(0.65, 1.2) * R, a = r() * 6.3, x = g[i][0] + r.um(R * 1.1), y = g[i][1] + r.um(R * 0.9); blatt[r() < 0.45 ? 0 : 1].push([[0, -1], [0.45, -0.35], [1, -0.2], [0.55, 0.3], [0.4, 0.95], [0, 0.6], [-0.4, 0.95], [-0.55, 0.3], [-1, -0.2], [-0.45, -0.35]].map(([u, v]) => [x + (u * Math.cos(a) - v * Math.sin(a)) * s, y + (u * Math.sin(a) + v * Math.cos(a)) * s * 0.92])) }
    out.push(linie(eckig(g, false), 2))
    for (const [k, h] of [[1, 0.2], [0, 0.7]]) if (blatt[k].length) { const d = blatt[k].map(b => eckig(b)).join(""); out.push(`<path d="${d}" fill="${M.ton(farbe, h)}" stroke="${F.tinte}" stroke-width="1.3" stroke-linejoin="round"/>`) }
    return out.join("")
}
export { F, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad, huelle, klecks, glatt, strichlage, textur, umriss, voll, linienzug, blattwerk, gras }
