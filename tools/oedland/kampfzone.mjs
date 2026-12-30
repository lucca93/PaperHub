// Zones and symbols on the battlefield, 168 × 168, semi-transparent. Figures stand on them, so the middle stays calmer than the edge.
// Every zone has its own shape, not only its own colour: tongues, bubbles, rays, puffs, rings, leaves, disc, star, stripes.
import { F, LICHT, blattwerk, eckig, form, glatt, heller, klecks, kreisPfad, linie, linienzug as L2, strichlage, textur, umriss, voll, zufall } from "./kampfkoerper.mjs"

const M = LICHT.stadt, T = F.tinte
const punkt = (x, y, R, farbe, ry = R, o) => form(kreisPfad(x, y, R, ry), farbe, o)
// Blot that almost fills the square: soft quadrilateral with bays. bucht: depth of the waves, k: share of the size
function fleck(r, { a = 78, b = 76, bucht = 0.05, cx = 84, cy = 85, n = 64 } = {}) {
    const w = [2, 3, 5, 8, 13].map((f, i) => [f, r() * 6.283, bucht * [1, 0.9, 0.8, 0.6, 0.35][i]]), s = Array.from({ length: n }, (_, i) => { const g = i / n * 6.283, c = Math.cos(g), d = Math.sin(g), R = Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(d), 3.2), -1 / 3.2) * (0.97 + w.reduce((v, [f, o, h]) => v + Math.sin(g * f + o) * h, 0)); return [c * R, d * R] })
    const ring = (k = 1, dx = 0, dy = 0) => s.map(([x, y]) => [Math.max(2.5, Math.min(165.5, cx + dx + x * a * k)), Math.max(2.5, Math.min(165.5, cy + dy + y * b * k))])
    return ring
}

function flamme(r, x, y, b, h, k = 1) {
    const P = (u, v) => [x + u * b * k, y - v * h], zunge = (s, d = 0) => glatt([[...P(0, -0.02 * s)], P(-0.42 * s, 0.05), P(-0.5 * s, 0.26 * s), P(-0.3 * s, 0.46 * s), [...P(-0.36 * s, 0.7 * s), 1], P(-0.08 * s, 0.6 * s), P(0.02, 0.76 * s), [...P(0.16 + d, 1.02 * s), 1], P(0.24 * s, 0.72 * s), P(0.18 * s, 0.5 * s), [...P(0.42 * s, 0.6 * s), 1], P(0.5 * s, 0.3 * s), P(0.4 * s, 0.06)], true, 2.5)
    return [voll(zunge(1), "#E0622A"), umriss(zunge(1), 2.5, T, { betont: 1.2 }), voll(zunge(0.72), "#F4B040"), voll(zunge(0.42), "#FFF3C4"), linie(L2([P(-0.4, 0.2), P(-0.4, 0.34)]), 1.6, "#FFD78A")].join("")
}
const blase = (x, y, R, farbe) => punkt(x, y, R + 1.1, T) + punkt(x, y, R - 0.9, farbe, R - 0.9, 0.95) + linie(`M${x - R * 0.55} ${y - R * 0.05}q${R * 0.1} ${-R * 0.5} ${R * 0.55} ${-R * 0.5}`, Math.max(1.4, R * 0.2), "#FFFFFF")
// Puffs of smoke: shared silhouette, light tops, arcs of ink on the shadow sides
function ballen(r, liste, farbe, o) {
    const rund = (x, y, R, k = 1) => glatt(Array.from({ length: 14 }, (_, i) => { const g = i / 14 * 6.283; return [x + Math.cos(g) * R * k * r.von(0.95, 1.06), y + Math.sin(g) * R * 0.92 * k * r.von(0.95, 1.06)] }), true, 3), d = liste.map(q => eckig(rund(...q))).join("")
    const hell = liste.map(([x, y, R]) => rund(x - R * 0.17, y - R * 0.2, R, 0.72)), bogen = (x, y, R, a, b) => { const p = Array.from({ length: 9 }, (_, i) => { const g = a + (b - a) * i / 8; return [x + Math.cos(g) * R, y + Math.sin(g) * R * 0.92] }); return L2(p) }
    let k = "", f = ""; for (const [x, y, R] of liste) { const v = r.um(0.35); k += bogen(x, y, R * 0.74, 0.1 + v, 1.75 + v); if (R > 17) { f += bogen(x - R * 0.12, y - R * 0.1, R * 0.4, 0.3 + v, 1.9 + v); f += bogen(x - R * 0.06, y - R * 0.12, R * 0.62, 3.5 + v, 4.5 + v) } }
    return `<g opacity="${o}"><path d="${d}" fill="${T}" stroke="${T}" stroke-width="4.4" stroke-linejoin="round"/><path d="${d}" fill="${farbe}"/>${voll(hell, heller(farbe, 0.55))}</g>${linie(k, 2.4, T, 0.7)}${linie(f, 1.6, T, 0.6)}`
}
const blatt = (x, y, l, b, w) => { const c = Math.cos(w), s = Math.sin(w), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return glatt([[...P(0, 0), 1], P(l * 0.35, -b * 0.5), P(l * 0.7, -b * 0.36), [...P(l, 0), 1], P(l * 0.7, b * 0.36), P(l * 0.35, b * 0.5)], true, 3) }

export const ZONEN = {
    feuer(r) {
        const p = fleck(r, { a: 74, b: 72, bucht: 0.06 })(), riss = [[[24, 92], [44, 84], [58, 96], [80, 88]], [[146, 78], [122, 86], [112, 74], [92, 80]], [[78, 158], [84, 138], [74, 122], [84, 106]], [[116, 142], [106, 124], [118, 112]]], d = riss.map(q => L2(q)).join("")
        const out = [voll(p, "#4A3A30", 0.5), strichlage(p, { winkel: 20, abstand: 9, w: 2, o: 0.4, saat: 3 }), linie(d, 6.4, "#C2492F", 0.75), linie(d, 2.6, "#FBD98A")]
        for (const [x, y, b, h, k] of [[34, 64, 36, 46, 1], [84, 50, 30, 38, -1], [134, 60, 38, 50, -1], [18, 116, 26, 36, -1], [152, 112, 28, 40, 1], [42, 158, 48, 68, 1], [90, 163, 32, 40, -1], [130, 160, 46, 64, -1]]) out.push(flamme(r, x, y, b, h, k))
        for (const [x, y, R] of [[60, 24, 2.6], [104, 16, 2], [112, 104, 2.2], [66, 82, 2], [148, 30, 1.8], [22, 28, 1.7]]) out.push(punkt(x, y, R + 1.3, T), punkt(x, y, R, "#F4B040"))
        return out
    },
    gift(r) {
        const F2 = fleck(r, { bucht: 0.075, cy: 88, b: 73 }), p = F2(), i = F2(0.8, -2, -2), out = [voll(p, "#9DB52C", 0.6), textur(p, "wash", 0.5), umriss(p, 2.4, "#45531A", { betont: 1.6 }), voll(i, "#C3D455", 0.45), linie(eckig(i), 1.8, "#5F7020", 0.75)]
        // Streaks, bubbles, rising haze
        out.push(linie("M30 108q22 -14 44 -2t46 -4M52 132q22 -10 42 0t36 -6M44 74q16 -10 34 -2", 2.6, "#DCE98A", 0.9))
        for (const [x, y, R] of [[34, 128, 11], [50, 142, 6.5], [22, 104, 6], [130, 134, 13], [148, 116, 7], [112, 148, 6], [88, 140, 4.4], [140, 66, 8], [42, 62, 7]]) out.push(blase(x, y, R, "#C9DB55"))
        for (const [x, y, h, k] of [[28, 62, 46, 1], [66, 52, 40, -1], [104, 54, 44, 1], [146, 50, 40, -1]]) { const d = `M${x} ${y}c${10 * k} ${-h * 0.2} ${-12 * k} ${-h * 0.34} ${-1 * k} ${-h * 0.56}s${10 * k} ${-h * 0.2} ${2 * k} ${-h * 0.44}`; out.push(linie(d, 7.6, T, 0.75), linie(d, 4.4, "#C9DB55")) }
        return out
    },
    strahlung(r) {
        // Glowing ground: frayed rays with the trefoil inside
        const n = 30, st = Array.from({ length: n * 2 }, (_, i) => { const g = i / n * Math.PI, R = i % 2 ? r.von(57, 63) : r.von(74, 81); return [84 + Math.cos(g) * R, 84 + Math.sin(g) * R] }), out = [voll(st, "#D3DC4A", 0.5), linie(eckig(st), 2, "#6C7414", 0.9)]
        let d = "", e = ""; for (let i = 0; i < 24; i++) { const g = (i + 0.5) / 24 * Math.PI * 2, a = i % 2 ? 49 : 45, b = i % 2 ? 57 : 60; d += L2([[84 + Math.cos(g) * a, 84 + Math.sin(g) * a], [84 + Math.cos(g) * b, 84 + Math.sin(g) * b]]) }
        for (let k = 0; k < 3; k++) { const g = -Math.PI / 2 + Math.PI / 3 + k * Math.PI * 2 / 3, w = Math.PI / 6, P = (R, a) => `${(84 + Math.cos(a) * R).toFixed(1)} ${(84 + Math.sin(a) * R).toFixed(1)}`; e += `M${P(13, g - w)}L${P(40, g - w)}A40 40 0 0 1 ${P(40, g + w)}L${P(13, g + w)}A13 13 0 0 0 ${P(13, g - w)}Z` }
        out.push(linie(d, 2.6, T, 0.8), punkt(84, 84, 43, "#F1F3B2", 43, 0.55), form(e, T, 0.86), punkt(84, 84, 7.6, T, 7.6, 0.86))
        // Glowing splinters in the corners
        for (const [x, y, s, g] of [[20, 24, 15, -2.2], [148, 22, 13, -0.9], [150, 148, 16, 0.8], [22, 146, 14, 2.4]]) { const q = [[x + Math.cos(g) * s, y + Math.sin(g) * s], [x + Math.cos(g + 1.5) * s * 0.5, y + Math.sin(g + 1.5) * s * 0.5], [x - Math.cos(g) * s * 0.7, y - Math.sin(g) * s * 0.7], [x + Math.cos(g - 1.5) * s * 0.5, y + Math.sin(g - 1.5) * s * 0.5]]; out.push(voll(q, "#EEF29A"), umriss(q, 2.2), linie(L2([q[0], q[2]]), 1.5)) }
        return out
    },
    rauch(r) {
        const rand = [[30, 38, 27], [70, 22, 18], [98, 28, 23], [138, 36, 28], [17, 74, 15], [152, 78, 15], [20, 108, 18], [46, 138, 27], [84, 148, 19], [118, 140, 26], [150, 116, 17], [60, 46, 14], [118, 56, 13], [148, 148, 16], [16, 150, 14]]
        return [ballen(r, [[58, 82, 27], [92, 70, 24], [114, 92, 27], [78, 108, 25]], "#BAB8AE", 0.5), ballen(r, rand, "#A9A79E", 0.74)]
    },
    schlamm(r) {
        const F2 = fleck(r, { a: 79, b: 77, bucht: 0.07 }), p = F2(), i = F2(0.86, 1, -3), out = [voll(p, "#7C5C3A", 0.76), voll(i, "#A07E56", 0.6), textur(p, "schmutz", 0.7), umriss(p, 2.6, "#3A2A1C", { betont: 1.7 })]
        const ring = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 0 1 ${a * 1.2} ${-b * 0.98}M${x + a * 0.55} ${y - b * 0.84}a${a} ${b} 0 0 1 ${a * 0.36} ${b * 1.3}M${x + a * 0.6} ${y + b * 0.8}a${a} ${b} 0 0 1 ${-a * 1.1} ${b * 0.03}`
        out.push(linie(ring(54, 58, 30, 15) + ring(54, 58, 16, 8) + ring(112, 116, 36, 18) + ring(112, 116, 20, 10), 2.2, "#4A3422"), linie("M36 44q12 -9 28 -8M92 100q14 -8 32 -6M24 104q8 8 18 8M132 62q-6 -8 -16 -9", 2.6, "#D6B98A"))
        // Boot print, blades of grass, bubbles
        const s = (x, y, w) => `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M-8 -20Q0 -27 8 -20Q11 -6 7 4L-6 4Q-10 -8 -8 -20ZM-6 9L7 9Q8 21 0 22Q-8 21 -6 9Z" fill="#4A3422" opacity="0.85"/><path d="M-6 -14h12M-7 -8h14M-6 -2h12M-5 14h11" stroke="#B08E62" stroke-width="2"/></g>`
        out.push(s(46, 124, 24), s(120, 46, 16), blase(80, 86, 5.4, "#A5835A"), blase(92, 92, 3.6, "#A5835A"), blase(140, 90, 5, "#A5835A"), blase(26, 82, 4.4, "#A5835A"))
        return out
    },
    busch(r) {
        const m = []; for (const [x, y, R] of [[20, 34, 17], [44, 20, 15], [78, 16, 14], [116, 18, 15], [146, 32, 17], [14, 70, 14], [154, 68, 14], [18, 108, 17], [150, 106, 17], [24, 142, 20], [54, 150, 19], [86, 152, 17], [118, 150, 19], [146, 140, 20]]) m.push([x + r.um(3), y + r.um(3), R])
        const boden = fleck(r, { a: 74, b: 72, bucht: 0.06 })(); let gr = "", gd = ""; for (let i = 0; i < 46; i++) { const x = r.von(42, 126), y = r.von(48, 130), h = r.von(9, 17), dx = r.um(7), q = `M${x - 1.8} ${y}Q${x + dx * 0.3} ${y - h * 0.6} ${x + dx} ${y - h}Q${x + dx * 0.4 + 1.6} ${y - h * 0.5} ${x + 1.8} ${y}Z`; if (r() < 0.5) gr += q; else gd += q }
        const out = [voll(boden, "#7E9044", 0.46), form(gd, "#4C5C28", 0.6), form(gr, "#D3DA8E", 0.75), `<g opacity="0.94">${blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8A9C48", 0, 2.1)}</g>`]; const hell = [], dunkel = []
        for (let i = 0; i < 44; i++) { const g = r() * Math.PI * 2, R = r.von(44, 74), x = 84 + Math.cos(g) * R * 1.02, y = 84 + Math.sin(g) * R, q = blatt(x, y, r.von(13, 21), r.von(6, 9), g + r.um(1)); (r() < 0.5 ? hell : dunkel).push(q.map(([u, v]) => [Math.max(2, Math.min(166, u)), Math.max(2, Math.min(166, v))])) }
        for (const [l, f] of [[dunkel, "#5C6E30"], [hell, "#B4C064"]]) out.push(`<path d="${l.map(q => eckig(q)).join("")}" fill="${f}" stroke="${T}" stroke-width="1.8" stroke-linejoin="round"/>`)
        for (const [x, y] of [[36, 126], [44, 132], [38, 136], [132, 128], [140, 124], [128, 28], [136, 24]]) out.push(punkt(x, y, 4.4, T), punkt(x, y, 3, "#C2492F"), punkt(x - 1, y - 1, 0.9, "#FFE1C4"))
        return out
    },
    mine(r) {
        const erde = fleck(r, { a: 52, b: 38, cy: 98, bucht: 0.05 })(), out = [voll(erde, "#8A7250", 0.55), umriss(erde, 2, "#4A3A26", { betont: 1.4, o: 0.8 }), strichlage(erde, { winkel: 30, abstand: 7, w: 1.6, o: 0.4 })]
        // Own mine: dashed ring in the institute's colour
        out.push(`<ellipse cx="84" cy="90" rx="74" ry="62" fill="none" stroke="${T}" stroke-width="5.6" stroke-dasharray="17 12" stroke-linecap="round" opacity="0.7"/><ellipse cx="84" cy="90" rx="74" ry="62" fill="none" stroke="#3FA9A4" stroke-width="3" stroke-dasharray="17 12" stroke-linecap="round"/>`)
        out.push(punkt(84, 104, 45, T, 29), punkt(84, 102, 42.4, "#5F6B45", 26.6), punkt(84, 92, 45, T, 29), punkt(84, 92, 42, "#A3AB72", 26.2), textur(Array.from({ length: 20 }, (_, i) => [84 + Math.cos(i / 20 * 6.283) * 42, 92 + Math.sin(i / 20 * 6.283) * 26]), "rost1"))
        for (let k = 0; k < 8; k++) { const g = k / 8 * 6.283 + 0.2; out.push(punkt(84 + Math.cos(g) * 35, 92 + Math.sin(g) * 21, 2.6, T, 2)) }
        out.push(punkt(84, 86, 23, T, 15), punkt(84, 85, 20.4, "#6E7A4C", 12.6), punkt(84, 80, 22, T, 14), punkt(84, 80, 19.4, "#C6CB92", 11.6))
        for (const [x, y, dx] of [[76, 80, -9], [84, 76, 1], [92, 80, 10]]) out.push(linie(L2([[x, y], [x + dx, y - 21]]), 5), linie(L2([[x, y], [x + dx, y - 20]]), 2, F.stahlhell), punkt(x + dx, y - 22, 3.4, T))
        out.push(punkt(110, 99, 5.6, T), punkt(110, 99, 3.6, "#E0622A"), linie("M52 84q10 -14 28 -17", 2.2, "#EDF0C6"))
        return out
    },
    treffer(r) {
        const stern = (n, a, b, v) => Array.from({ length: n * 2 }, (_, i) => { const g = v + i / n * Math.PI, R = i % 2 ? b * r.von(0.85, 1.1) : a * r.von(0.82, 1.06); return [84 + Math.cos(g) * R, 84 + Math.sin(g) * R] }), a = stern(13, 78, 44, 0.1), b = stern(11, 54, 30, 0.3), c = stern(9, 32, 17, 0.5), out = []
        let d = ""; for (let i = 0; i < 16; i++) { const g = i / 16 * 6.283 + 0.12, u = r.von(58, 66), v = r.von(74, 82); d += L2([[84 + Math.cos(g) * u, 84 + Math.sin(g) * u], [84 + Math.cos(g) * v, 84 + Math.sin(g) * v]]) }
        out.push(linie(d, 3, T, 0.8), voll(a, "#D9572A", 0.88), umriss(a, 3, T, { betont: 1.3 }), voll(b, "#F6BE4C"), umriss(b, 1.8, "#8A3A18", { betont: 1 }), voll(c, "#FFFBEA"), umriss(c, 1.6, "#B5702A", { betont: 1 }))
        for (const [x, y, s] of [[22, 40, 7], [146, 34, 6], [152, 122, 7.5], [30, 138, 6], [92, 158, 5.5], [66, 10, 5]]) { const q = klecks(r, x, y, s, s * 0.8, 0.3, 6, 1); out.push(voll(q, "#8A7E6A"), umriss(q, 2)) }
        return out
    },
    gefahr() {
        // Announced attack: stripes and edge, the same on all sides, so that neighbouring squares merge
        const rot = "#B3261A", P = 28, out = [form("M5 5H163V163H5Z", rot, 0.14)]; let d = ""
        for (let k = -168; k < 168; k += P) { const s = [[k, 163], [k + 13, 163], [k + 13 + 158, 5], [k + 158, 5]]; const q = []; for (let i = 0; i < 4; i++) { const a = s[i], b = s[(i + 1) % 4]; q.push([a, b]) } d += eckig(s) }
        out.push(`<clipPath id="gf"><rect x="7" y="7" width="154" height="154"/></clipPath><g clip-path="url(#gf)">${form(d, rot, 0.5)}</g>`)
        out.push(`<path d="M6.5 6.5H161.5V161.5H6.5Z" fill="none" stroke="${rot}" stroke-width="5" stroke-linejoin="round"/>`)
        for (const [x, y, u, v] of [[4, 4, 1, 1], [164, 4, -1, 1], [164, 164, -1, -1], [4, 164, 1, -1]]) out.push(form(eckig([[x, y], [x + 40 * u, y], [x + 40 * u, y + 9 * v], [x + 9 * u, y + 9 * v], [x + 9 * u, y + 40 * v], [x, y + 40 * v]]), T))
        return out
    }
}
export const zone = art => ZONEN[art](zufall(300 + Object.keys(ZONEN).indexOf(art) * 7)).flat(9).join("")
