// Grounds of the battlefield: twelve places, each 1512 × 1512 (nine squares of 168). Top view, light and calm.
// Rule: nothing on the ground is darker than a fine pencil line. Ink belongs to the figures, obstacles and markers.
// Every place has its own symbol that is also recognisable in greyscale. Joints lie on the square borders where possible.
import { blatt, rauschen } from "./stift.mjs"
import { F, eckig, form, glatt, klecks, kreisPfad, linie, linienzug as L2, misch, voll, zufall } from "./kampfkoerper.mjs"
import { zug } from "./landschaft.mjs"

const N = 1512, Z = 168
const recht = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const pfade = l => l.map(p => eckig(p)).join("")
const ganz = farbe => form(`M-30 -30H${N + 30}V${N + 30}H-30Z`, farbe)
// Dull blotches from the shared dirt tile
const matt = (o = 0.1) => `<g opacity="${o}"><use href="#schmutz"/></g>`
const klemme = (v, a, b) => v < a ? a : v > b ? b : v

// Areas where f is above the threshold: closed rings (fill with evenodd)
function iso(f, schwelle, step = 24) {
    const n = Math.ceil((N + 120) / step), v = [], an = new Map(), P = new Map()
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i === 0 || j === 0 || i === n || j === n ? -1 : f(i * step - 60, j * step - 60) - schwelle)
    const at = (i, j) => v[j * (n + 1) + i], ecke = (i, j, k) => { const [a, b, c, d] = k === 0 ? [i, j, i + 1, j] : k === 1 ? [i + 1, j, i + 1, j + 1] : k === 2 ? [i, j + 1, i + 1, j + 1] : [i, j, i, j + 1], p = at(a, b), q = at(c, d), t = p / (p - q), key = (b * (n + 1) + a) * 2 + (a === c ? 1 : 0); if (!P.has(key)) P.set(key, [(a + (c - a) * t) * step - 60, (b + (d - b) * t) * step - 60]); return key }
    const FALL = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = (at(i, j) > 0 ? 1 : 0) | (at(i + 1, j) > 0 ? 2 : 0) | (at(i + 1, j + 1) > 0 ? 4 : 0) | (at(i, j + 1) > 0 ? 8 : 0); for (const [a, b] of FALL[c] || []) { const p = ecke(i, j, a), q = ecke(i, j, b); for (const [x, y] of [[p, q], [q, p]]) { if (!an.has(x)) an.set(x, []); an.get(x).push(y) } } }
    const weg = new Set(), ringe = []
    for (const s of an.keys()) { if (weg.has(s)) continue; const ring = []; let k = s; while (k !== undefined) { weg.add(k); ring.push(P.get(k)); k = an.get(k).find(q => !weg.has(q)) } if (ring.length > 6) ringe.push(ring) }
    // Tiny islands are noise of the grid, not a shape
    return ringe.filter(p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) > 14000)
}
const flaechen = (ringe, farbe, o) => `<path d="${ringe.map(p => eckig(p)).join("")}" fill="${farbe}" fill-rule="evenodd"${o ? ` opacity="${o}"` : ""}/>`
const ufer = (ringe, w, farbe, o) => linie(ringe.map(p => eckig(p)).join(""), w, farbe, o)

// Polygon net: cells around given points
function zellen(pts, rand = 60) {
    return pts.map((a, i) => {
        let p = [[-rand, -rand], [N + rand, -rand], [N + rand, N + rand], [-rand, N + rand]]
        const nah = pts.map((b, j) => [b, (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, j]).filter(q => q[2] !== i).sort((x, y) => x[1] - y[1]).slice(0, 22)
        for (const [b] of nah) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1], ein = p; p = []; for (let k = 0; k < ein.length; k++) { const u = ein[k], v = ein[(k + 1) % ein.length], s = (u[0] - mx) * nx + (u[1] - my) * ny, t = (v[0] - mx) * nx + (v[1] - my) * ny; if (s <= 0) p.push(u); if ((s <= 0) !== (t <= 0)) { const m = s / (s - t); p.push([u[0] + (v[0] - u[0]) * m, u[1] + (v[1] - u[1]) * m]) } } if (p.length < 3) break }
        return p
    })
}
const streupunkte = (r, abstand, wackel = 0.36) => { const l = []; let k = 0; for (let y = -abstand; y < N + abstand; y += abstand * 0.87, k++) for (let x = -abstand + (k % 2) * abstand / 2; x < N + abstand; x += abstand) l.push([x + r.um(abstand * wackel), y + r.um(abstand * wackel)]); return l }
const schrumpfe = (p, d) => { const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); return p.map(q => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1, k = Math.max(0, 1 - d / l); return [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k] }) }

// Blot with a soft edge
const lache = (r, x, y, a, b, rau = 0.16, n = 14) => glatt(klecks(r, x, y, a, b, rau, n, 1), true, 7)
// Fine grain: dots as the shortest possible strokes with round ends. wo(x, y) decides whether there is grain there
const korn = (r, n, farbe, w = 3, o = 1, wo = null) => { let d = ""; for (let i = 0; i < n; i++) { const x = r.von(-10, N + 10), y = r.von(-10, N + 10); if (!wo || wo(x, y)) d += `M${x.toFixed(0)} ${y.toFixed(0)}h.1` } return linie(d, w, farbe, o) }
// Crack with branches, as a pen stroke
function riss(r, x, y, winkel, laenge, w = 3.4, ast = 2) {
    let d = "", g = winkel, p = [x, y]; const n = Math.max(3, Math.round(laenge / 34))
    for (let i = 0; i < n; i++) { const l = laenge / n * r.von(0.7, 1.3), q = [p[0] + Math.cos(g) * l, p[1] + Math.sin(g) * l], b = w * (1 - i / n * 0.75); d += zug(p, q, b, r.um(4)) + kreisPfad(q[0], q[1], b * 0.32); p = q; g += r.um(0.75); g += (winkel - g) * 0.35; if (ast && r() < 0.3) d += riss(r, p[0], p[1], g + (r() < 0.5 ? 1 : -1) * r.von(0.5, 1.1), laenge * r.von(0.2, 0.4), b * 0.75, ast - 1) }
    return d
}
// Tufts of grass, delicate
function grasig(r, x, y, s, hell, dunkel) { let a = "", b = ""; for (let i = 0; i < 9; i++) { const u = x + r.um(s * 0.4), h = s * r.von(0.5, 1.1), dx = r.um(s * 0.5) + s * 0.12, q = `M${(u - 2).toFixed(1)} ${y}Q${(u + dx * 0.3).toFixed(1)} ${(y - h * 0.6).toFixed(1)} ${(u + dx).toFixed(1)} ${(y - h).toFixed(1)}Q${(u + dx * 0.4 + 2).toFixed(1)} ${(y - h * 0.5).toFixed(1)} ${(u + 2.2).toFixed(1)} ${y}Z`; if (r() < 0.5) a += q; else b += q } return [a, b, hell, dunkel] }
const rasen = l => { const m = {}; for (const [a, b, h, d] of l) { m[d] = (m[d] || "") + b; m[h] = (m[h] || "") + a } return Object.keys(m).map(f => form(m[f], f)).join("") }
const laub = (r, x, y, s) => { const w = r() * 6.3, c = Math.cos(w), q = Math.sin(w), P = (u, v) => [x + (u * c - v * q) * s, y + (u * q + v * c) * s]; return glatt([[...P(-1, 0), 1], P(-0.3, -0.5), P(0.4, -0.42), [...P(1, 0), 1], P(0.4, 0.44), P(-0.3, 0.5)], true, 4) }
const kiesel = (r, x, y, s) => klecks(r, x, y, s, s * 0.76, 0.24, 7, 1)
// Line at distance d beside a sequence of points
const neben = (g, d) => g.map((p, i) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d] })
const bandflaeche = (g, d) => neben(g, d / 2).concat(neben(g, -d / 2).reverse())
// Worn paint: rectangle with an eaten-away edge and holes
function farbauftrag(r, p, farbe, o = 1, loch = 6) {
    const rand = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 13)); for (let k = 0; k < n; k++) rand.push([a[0] + (b[0] - a[0]) * k / n + r.um(1.8), a[1] + (b[1] - a[1]) * k / n + r.um(1.8)]) }
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), l = []; for (let i = 0; i < loch; i++) l.push(klecks(r, r.von(x0, x1), r.von(y0, y1), r.von(2, 9), r.von(2, 6), 0.4, 7, 1).reverse())
    return `<path d="${eckig(rand)}${pfade(l)}" fill="${farbe}" fill-rule="evenodd"${o < 1 ? ` opacity="${o}"` : ""}/>`
}
// Grid: only small crosses at the square corners
const raster = (farbe, o = 0.5) => { let d = ""; for (let y = 1; y < 9; y++) for (let x = 1; x < 9; x++) d += `M${x * Z - 10} ${y * Z}h20M${x * Z} ${y * Z - 10}v20`; return linie(d, 2.4, farbe, o) }
const nietenreihe = (pts, R, dunkel, hell) => form(pts.map(p => kreisPfad(p[0] + 1, p[1] + 1.4, R)).join(""), dunkel) + form(pts.map(p => kreisPfad(p[0] - 0.4, p[1] - 0.6, R * 0.68)).join(""), hell)

export const BOEDEN = {
    // Roadway between two pavements, centre line, zebra crossing, manhole cover
    strasse(r) {
        const A = "#D4D0C5", G = "#E0D7C2", t = misch(A, F.tinte, 0.34), g = misch(G, F.tinte, 0.3), out = [ganz(A)], X0 = 336, X1 = 1176, strasse = x => x > X0 && x < X1
        const flick = [[430, 610, 210, 150], [860, 1180, 240, 190], [980, 380, 150, 210]].map(([x, y, w, h]) => recht(x, y, w, h).map(q => [q[0] + r.um(12), q[1] + r.um(12)]))
        out.push(voll(flick, misch(A, "#8F8B82", 0.17)), matt(0.065), korn(r, 2600, "#E7E3D8", 3.2, 0.9, strasse), korn(r, 1900, misch(A, "#5E5A52", 0.3), 3, 0.8, strasse))
        for (const p of flick) { const naht = glatt(p.flatMap((a, i) => { const b = p[(i + 1) % 4]; return [0, 0.25, 0.5, 0.75].map(k => [a[0] + (b[0] - a[0]) * k + r.um(4), a[1] + (b[1] - a[1]) * k + r.um(4)]) }), true, 9); out.push(linie(eckig(naht), 9, misch(A, "#6A655C", 0.38), 0.8), linie(eckig(naht.slice(0, Math.round(naht.length * 0.55)), false), 2, "#ECE8DD", 0.8)) }
        for (const p of flick) { let q = ""; const m = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]; for (let i = 0; i < 9; i++) { const x = m[0] + r.um(70), y = m[1] + r.um(50); q += L2([[x, y], [x + r.von(12, 34), y + r.um(5)]]) } out.push(linie(q, 2.2, t, 0.3)) }
        // Skid marks
        for (const d of [0, 62]) { const g = glatt([[562 + d, 1540], [566 + d, 1330], [604 + d, 1110], [700 + d, 860]], false, 16); let q = ""; for (const [o, ab] of [[-9, 6], [-3, 2], [3, 0], [9, 4]]) q += eckig(neben(g, o).slice(0, g.length - ab), false); out.push(linie(q, 4.4, misch(A, "#5E5A54", 0.3), 0.85)) }
        // Zebra crossing, centre line, arrow
        const m = "#F3EDDC"; for (let x = X0 + 44; x < X1 - 50; x += 84) out.push(farbauftrag(r, recht(x, 190, 42, 130), m, 1, 7))
        out.push(farbauftrag(r, recht(X0 + 40, 356, 380, 16), m, 1, 9)); for (let y = 440; y < N; y += 210) out.push(farbauftrag(r, recht(746, y, 20, 118), m, 1, 5)); for (let y = -60; y < 150; y += 210) out.push(farbauftrag(r, recht(746, y, 20, 118), m))
        out.push(farbauftrag(r, [[955, 1130], [955, 1010], [925, 1010], [966, 940], [1007, 1010], [977, 1010], [977, 1130]], m, 0.85, 8))
        // Pavements with slabs and kerb
        for (const [a, b, k] of [[-20, X0, 1], [X1, N + 20, -1]]) {
            out.push(form(`M${a} -20H${b}V${N + 20}H${a}Z`, G)); const hell = [], dun = []; let f = ""
            for (let y = 0; y < 18; y++) for (let x = 0; x < 4; x++) { const u = (k > 0 ? 0 : X1 + 24) + x * 78 + 1, v = y * 84, q = r(); if (q < 0.16) hell.push(recht(u, v, 78, 84)); else if (q < 0.3) dun.push(recht(u, v, 78, 84)) }
            out.push(voll(hell, misch(G, "#FFFFFF", 0.35)), voll(dun, misch(G, "#A89878", 0.2)))
            for (let y = 0; y < 19; y++) f += L2([[k > 0 ? -10 : X1 + 24, y * 84], [k > 0 ? X0 - 24 : N + 10, y * 84]]); for (let x = 1; x < 4; x++) f += L2([[(k > 0 ? 0 : X1 + 24) + x * 78, -10], [(k > 0 ? 0 : X1 + 24) + x * 78, N + 10]])
            out.push(linie(f, 2.4, g, 0.6)); const bx = k > 0 ? X0 - 24 : X1; out.push(form(`M${bx} -20h24v${N + 40}h-24Z`, "#EDE6D3")); let s = ""; for (let y = 40; y < N; y += 168) s += `M${bx} ${y}h24`
            out.push(form(`M${k > 0 ? X0 : X1 - 9} -20h9v${N + 40}h-9Z`, misch(A, "#6E6A64", 0.35)), linie(s + `M${bx} -20V${N + 20}M${bx + 24} -20V${N + 20}`, 2.6, g, 0.8))
        }
        out.push(`<g clip-path="url(#g1)">${matt(0.07)}</g>`, korn(r, 1500, misch(G, "#7A6A4C", 0.35), 2.6, 0.7, x => x < X0 - 26 || x > X1 + 26))
        // Manhole cover, drain
        const c = [1008, 756]; out.push(form(kreisPfad(...c, 62), misch(A, "#8A857A", 0.35)), form(kreisPfad(...c, 52), misch(A, "#A39D90", 0.3)), linie(kreisPfad(...c, 62) + kreisPfad(...c, 52) + kreisPfad(...c, 20), 2.6, t, 0.8)); let e = ""; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; e += L2([[c[0] + Math.cos(a) * 25, c[1] + Math.sin(a) * 25], [c[0] + Math.cos(a) * 46, c[1] + Math.sin(a) * 46]]) } out.push(linie(e, 5, t, 0.4))
        const ab = recht(X0 + 10, 1040, 46, 96); out.push(voll(ab, misch(A, "#8A857A", 0.4)), linie(eckig(ab), 2.6, t, 0.8), linie([0, 1, 2, 3, 4, 5].map(i => `M${X0 + 17} ${1052 + i * 14}h32`).join(""), 5, t, 0.5))
        let d = ""; for (const [x, y, w, l] of [[360, 470, 0.5, 420], [1170, 900, 2.6, 380], [640, 1500, -1.3, 360], [900, 20, 1.7, 160], [60, 700, 0.3, 220], [1500, 380, 2.7, 230], [1260, 1300, 0.9, 180]]) d += riss(r, x, y, w, l)
        out.push(form(d, t, 0.75))
        const gr = []; for (let i = 0; i < 34; i++) { const x = r() < 0.5 ? X0 + r.um(9) : X1 + r.um(9); gr.push(grasig(r, x, r.von(20, N), r.von(18, 36), "#BFC58F", "#A3AC74")) } for (const [x, y] of [[470, 545], [1010, 1010], [70, 880], [1400, 620], [1290, 1180]]) for (let i = 0; i < 3; i++) gr.push(grasig(r, x + r.um(26), y + r.um(12), r.von(16, 30), "#BFC58F", "#A3AC74")); out.push(rasen(gr))
        const bl = [[], []]; for (let i = 0; i < 70; i++) { const k = r() < 0.6; bl[r() < 0.5 ? 0 : 1].push(laub(r, k ? (r() < 0.5 ? r.von(20, 330) : r.von(1190, 1490)) : r.von(350, 1160), r.von(10, N - 10), r.von(6, 11))) } out.push(voll(bl[0], "#D9BE8A"), voll(bl[1], "#CFA57C"))
        return [out, raster(t, 0.6), `<clipPath id="g1"><path d="M-20 -20H${X0}V${N + 20}H-20ZM${X1} -20H${N + 20}V${N + 20}H${X1}Z"/></clipPath>`]
    },
    // Forest floor with a path, moss, leaves and roots from the edges
    wald(r) {
        const B = "#DDD8B8", t = misch(B, "#4A3A20", 0.42), rn = rauschen(31), out = [ganz(B), matt(0.09)]
        const weg = (x, y) => Math.abs(x - (980 - y * 0.42 + 90 * Math.sin(y / 260))), moos = iso((x, y) => rn(x / 210, y / 210) * 0.8 + rn(x / 70, y / 70 + 9) * 0.3 - klemme(1.2 - weg(x, y) / 170, 0, 1.4), 0.12), pfad = iso((x, y) => 1 - (weg(x, y) + rn(x / 60, y / 60) * 34) / 96, 0)
        const tritt = iso((x, y) => 1 - (weg(x, y) + rn(x / 90, y / 90 + 4) * 26) / 52, 0); let kante = "", kies = [], fuss = ""
        for (let i = 0; i < 900; i++) { const y = r.von(0, N), x = 980 - y * 0.42 + 90 * Math.sin(y / 260) + (r() < 0.5 ? 1 : -1) * r.von(70, 104); kante += L2([[x, y], [x + r.von(5, 15), y - r.von(2, 8)]]) }
        for (let i = 0; i < 90; i++) { const y = r.von(0, N), x = 980 - y * 0.42 + 90 * Math.sin(y / 260) + r.um(84); kies.push(kiesel(r, x, y, r.von(3.5, 9))) }
        { let y = 1500, k = 0; while (y > 0) { const x = 980 - y * 0.42 + 90 * Math.sin(y / 260) + (k % 2 ? 19 : -19), g = Math.atan2(-60, -(-0.42 + 0.346 * Math.cos(y / 260)) * 60), c = Math.cos(g), s = Math.sin(g), P = (u, v) => [x + u * c - v * s, y + u * s + v * c]; if (k % 9 < 7) fuss += eckig(glatt([P(-3, -7), P(9, -10), P(20, -6), P(20, 5), P(9, 9), P(-3, 6)], true, 5)) + eckig(glatt([P(-20, -7), P(-8, -7), P(-8, 6), P(-20, 6)], true, 5)); y -= 58; k++ } }
        out.push(flaechen(pfad, "#E7DDC1"), flaechen(tritt, "#EFE8D2"), linie(kante, 2.4, "#C9BB90", 0.75), form(fuss, "#D9CCA9", 0.9), voll(kies.map(q => q.map(v => [v[0] + 1.5, v[1] + 2.5])), "#C9BB95"), voll(kies, "#E4DDCB"), linie(pfade(kies), 1.6, t, 0.5), flaechen(moos, "#CDD19F"), rasen(moos.flatMap(p => p.filter((_, i) => i % 3 === 0).map(q => grasig(r, q[0] + r.um(6), q[1] + 6, r.von(9, 17), "#C9D094", "#AEB777")))), ufer(moos, 2.4, misch("#CDD19F", "#55602C", 0.32), 0.7))
        // Dots of moss and needles
        let p = "", n1 = "", n2 = ""; for (let i = 0; i < 2100; i++) { const x = r() * N, y = r() * N, q = rn(x / 210, y / 210) * 0.8 - klemme(1.2 - weg(x, y) / 170, 0, 1.4); if (q > 0.18) p += `M${x.toFixed(0)} ${y.toFixed(0)}q4 -7 8 0`; else if (weg(x, y) > 80) { const g = r() * 6.3, l = r.von(9, 20), s = L2([[x, y], [x + Math.cos(g) * l, y + Math.sin(g) * l]]); if (r() < 0.5) n1 += s; else n2 += s } }
        out.push(linie(p, 2.4, "#A9B270", 0.8), linie(n1, 2.2, "#C2AC7C", 0.8), linie(n2, 2.2, "#F0E9CF", 0.9))
        // Roots: branching, tapering bands
        const arm = [], wachse = (x, y, g, l, d, tief) => { const q = [[x, y]]; const k = Math.round(l / 46); for (let i = 0; i < k; i++) { g += r.um(0.42); x += Math.cos(g) * 46; y += Math.sin(g) * 46; q.push([x, y]); if (tief && i > 0 && r() < 0.42) wachse(x, y, g + (r() < 0.5 ? 1 : -1) * r.von(0.4, 0.9), l * r.von(0.3, 0.55), d * (1 - i / k * 0.7) * 0.6, tief - 1) } arm.push([glatt(q, false, 10), d]) }
        for (const [x, y, g, l, d] of [[-30, 150, 0.35, 560, 46], [-30, 330, 0.0, 380, 34], [40, -30, 1.0, 420, 36], [1540, 1180, 3.0, 600, 48], [1540, 1370, 3.35, 420, 36], [1480, 1540, -1.9, 420, 32], [-30, 1240, -0.2, 420, 38], [1540, 420, 2.9, 330, 32], [160, 1540, -1.2, 300, 28]]) wachse(x, y, g, l, d, 2)
        const wurz = arm.sort((a, b) => a[1] - b[1]).map(([g, d]) => { const o = [], u = []; g.forEach((q, i) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = d / 2 * Math.pow(1 - i / g.length, 0.8) + 1.5; o.push([q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w]); u.push([q[0] + (b[1] - a[1]) / l * w, q[1] - (b[0] - a[0]) / l * w]) }); return [o.concat(u.reverse()), g, d] })
        out.push(form(wurz.map(w => eckig(w[0].map(q => [q[0] + 5, q[1] + 7]))).join(""), misch(B, "#6B5B34", 0.24))); for (const [q, g, d] of wurz) out.push(voll(q, "#CDB58B"), linie(eckig(q), 2.6, t, 0.8), d > 12 ? linie(eckig(neben(g, -d * 0.12).slice(0, Math.round(g.length * 0.7)), false), 3, "#E5D3AC") + linie(eckig(neben(g, d * 0.14).slice(2, Math.round(g.length * 0.6)), false), 2, t, 0.45) : "")
        // Leaves, fern, mushrooms, stones
        const bl = [[], [], [], []]; for (let i = 0; i < 230; i++) { const x = r() * N, y = r() * N; if (weg(x, y) < 60 && r() < 0.75) continue; bl[Math.floor(r() * 4)].push(laub(r, x, y, r.von(7, 14))) } out.push(["#D9BC84", "#CFA274", "#C8C283", "#E6D3A2"].map((f, i) => voll(bl[i], f)).join(""), linie(pfade(bl[1]) + pfade(bl[2]), 1.6, t, 0.4))
        for (const [x, y, s, g0] of [[96, 640, 92, -0.4], [1420, 760, 96, 3.5], [1330, 90, 84, 2.2], [420, 1450, 88, -1.3], [90, 960, 70, 0.4]]) { let a = "", b = ""; for (let k = 0; k < 5; k++) { const g = g0 + (k - 2) * 0.5, L = s * r.von(0.85, 1.15), e = [x + Math.cos(g) * L, y + Math.sin(g) * L]; b += L2([[x, y], e]); for (let i = 2; i < 10; i++) { const u = i / 10, m = [x + (e[0] - x) * u, y + (e[1] - y) * u], h = L * 0.24 * Math.sin(Math.PI * (0.15 + u * 0.8)); for (const q of [-1, 1]) a += zug(m, [m[0] + Math.cos(g + q * 1.15) * h, m[1] + Math.sin(g + q * 1.15) * h], 6) } } out.push(form(a, "#AEBB78"), linie(b, 2.4, "#7F8C4C", 0.8)) }
        const st = []; for (const [x, y] of [[700, 260], [742, 284], [300, 1120], [1160, 610], [1196, 634], [560, 880], [980, 1330]]) st.push(kiesel(r, x, y, r.von(15, 27))); out.push(voll(st.map(q => q.map(v => [v[0] + 3, v[1] + 5])), misch(B, "#6B5B34", 0.26)), voll(st, "#DDD8C8"), linie(pfade(st), 2.6, t, 0.7))
        for (const [x, y, s] of [[214, 520, 15], [240, 532, 11], [1290, 1010, 15], [1268, 1026, 10]]) out.push(form(kreisPfad(x + 2, y + 4, s, s * 0.9), misch(B, "#6B5B34", 0.3)), form(kreisPfad(x, y, s, s * 0.9), "#DDAE86"), linie(kreisPfad(x, y, s, s * 0.9), 2.4, t, 0.7), form(kreisPfad(x - s * 0.3, y - s * 0.2, s * 0.2) + kreisPfad(x + s * 0.35, y + s * 0.15, s * 0.16), "#F6EAD0"))
        return [out, raster(t, 0.55)]
    },
    // Gravel with two tracks and a plank crossing
    gleise(r) {
        const B = "#D9D1BF", t = misch(B, F.tinte, 0.4), out = [ganz(B)], st = [[], [], [], []]
        for (let i = 0; i < 3000; i++) st[Math.floor(r() * 4)].push(kiesel(r, r.von(-10, N + 10), r.von(-10, N + 10), r.von(5, 13)))
        out.push(["#E4DDCD", "#CDC4B1", "#D5CFC4", "#DCCBB2"].map((f, i) => voll(st[i], f)).join(""), linie(pfade(st[1].slice(0, 420)), 1.6, t, 0.42))
        // Service path in the middle
        const wegk = [], n = 24; for (let i = 0; i <= n; i++) wegk.push([676 + r.um(9), -20 + i * 65]); for (let i = n; i >= 0; i--) wegk.push([836 + r.um(9), -20 + i * 65]); out.push(voll(wegk, "#E3DCC9"), matt(0.07), korn(r, 260, "#C5B99E", 4.4, 0.8, x => x > 690 && x < 822), korn(r, 420, "#F0EAD9", 3.4, 0.9, x => x > 690 && x < 822), linie(eckig(wegk), 2.4, t, 0.4))
        let d = "", h = "", k = "", schatten = ""
        const bolzen = []
        for (const cx of [420, 1092]) {
            for (let y = 26; y < N; y += 84) { const w = 300, q = [[cx - w / 2 + r.um(7), y + r.um(3)], [cx + w / 2 + r.um(7), y + r.um(3)], [cx + w / 2 + r.um(7), y + 44 + r.um(3)], [cx - w / 2 + r.um(7), y + 44 + r.um(3)]]; schatten += eckig(q.map(v => [v[0] + 4, v[1] + 7])); h += eckig(q); for (let i = 0; i < 4; i++) { const x = cx + r.um(w * 0.4), v = y + r.von(8, 38); k += L2([[x, v], [Math.min(cx + w / 2 - 9, x + r.von(20, 90)), v + r.um(2)]]) } for (const s of [-100, 100]) bolzen.push([cx + s - 19, y + 22], [cx + s + 19, y + 22]) }
        }
        out.push(form(schatten, misch(B, "#5C5142", 0.24)), form(h, "#D5C2A3"), linie(k, 2, misch("#D5C2A3", "#5A4326", 0.3), 0.7), linie(h, 2.4, t, 0.5))
        // Plank crossing on row five
        const bo = []; for (let i = 0; i < 7; i++) bo.push([[-20, 700 + i * 24], [N + 20, 700 + i * 24 + r.um(2)], [N + 20, 721 + i * 24], [-20, 721 + i * 24 + r.um(2)]]); out.push(form(`M-20 706H${N + 20}V878H-20Z`, misch(B, "#5C5142", 0.24)), voll(bo, "#DCC7A2"), linie(pfade(bo), 2.2, t, 0.55)); let ma = ""; for (let i = 0; i < 60; i++) { const x = r() * N, y = 700 + Math.floor(r() * 7) * 24 + r.von(5, 16); ma += L2([[x, y], [x + r.von(30, 120), y + r.um(2)]]) } out.push(linie(ma, 1.8, misch("#DCC7A2", "#5A4326", 0.3), 0.7))
        for (const x of [252, 504, 756, 1008, 1260]) bolzen.push([x, 712], [x, 856])
        out.push(nietenreihe(bolzen, 5.6, misch(B, F.tinte, 0.42), "#CFCDC4"))
        for (const cx of [420, 1092]) for (const s of [-100, 100]) { const x = cx + s; d += `M${x - 10} -20V${N + 20}M${x + 10} -20V${N + 20}`; out.push(form(`M${x + 10} -20h7v${N + 40}h-7Z`, misch(B, "#5C5142", 0.36)), form(`M${x - 10} -20h20v${N + 40}h-20Z`, "#B9BFBC"), form(`M${x - 5} -20h7v${N + 40}h-7Z`, "#E9ECE6"), form([330, 980, 1290].map(y => `M${x - 10} ${y + s * 0.4}h20v40h-20Z`).join(""), "#CDA287", 0.8)) }
        out.push(linie(d, 2.6, t, 0.85))
        const gr = []; for (let i = 0; i < 46; i++) { const a = r(), x = a < 0.4 ? r.von(660, 850) : a < 0.7 ? r.von(10, 250) : r.von(1260, 1500); gr.push(grasig(r, x, r() * N, r.von(18, 34), "#C4C48E", "#AAAE74")) } out.push(rasen(gr))
        // Base of a switch lantern, wire
        out.push(linie("M250 -20C230 260 262 420 240 690M1272 880C1290 1080 1262 1300 1284 1532", 4, misch(B, "#6B4A36", 0.45), 0.7))
        return [out, raster(t, 0.55)]
    },
    // Salt crust: polygons with raised edges, brine, tyre track
    salz(r) {
        const B = "#F0EADB", t = misch(B, "#6A5242", 0.42), rn = rauschen(12), z = zellen(streupunkte(r, 192, 0.34)), out = [ganz("#DCCFB9")], eimer = [[], [], [], []]
        for (const p of z) if (p.length > 2) eimer[Math.floor(r() * 4)].push(glattVieleck(r, schrumpfe(p, 9)))
        out.push(["#F3EEE1", "#EEE7D7", "#F2E6DA", "#ECE8DC"].map((f, i) => voll(eimer[i], f)).join(""), matt(0.06))
        const alle = eimer.flat(); out.push(linie(pfade(alle), 2.4, t, 0.5), linie(pfade(alle.map(p => schrumpfe(p, 10))), 5, "#FBF8EF", 0.95), linie(pfade(alle.map(p => schrumpfe(p, 17))), 1.8, t, 0.28))
        // Fine second generation of cracks
        let d = ""; for (const p of alle) if (r() < 0.5) { const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); for (let i = 0; i < 3; i++) { const q = p[Math.floor(r() * p.length)]; d += L2([[m[0] + r.um(8), m[1] + r.um(8)], [(m[0] + q[0]) / 2 + r.um(12), (m[1] + q[1]) / 2 + r.um(12)], [m[0] + (q[0] - m[0]) * 0.86, m[1] + (q[1] - m[1]) * 0.86]]) } } out.push(linie(d, 1.8, t, 0.36))
        // Brine pools in two corners
        const S = (x, y) => Math.max(1 - Math.hypot(x - 1440, y - 120) / 430, 1 - Math.hypot(x - 60, y - 1330) / 400) + rn(x / 130, y / 130) * 0.22, s0 = iso(S, 0.0), s1 = iso(S, 0.1), s2 = iso(S, 0.3)
        out.push(flaechen(s0, "#F7F3E8"), ufer(s0, 2.4, t, 0.4), flaechen(s1, "#E8CFC4"), ufer(s1, 5, "#FBF8EF"), ufer(s1, 2.2, t, 0.55), flaechen(s2, "#DDBFB6"), ufer(s2, 2, "#F3E2D8")); let w = ""; for (let i = 0; i < 26; i++) { const a = r() < 0.5, x = a ? r.von(1200, 1500) : r.von(10, 280), y = a ? r.von(10, 330) : r.von(1120, 1500); if (S(x, y) > 0.2) w += `M${x} ${y}q18 -7 36 0t36 0` } out.push(linie(w, 2.4, "#F8ECE4", 0.9))
        // Tyre track across
        for (const o of [0, 118]) { const g = glatt([[-40, 340 + o], [380, 470 + o], [800, 760 + o], [1180, 940 + o], [1560, 1010 + o]], false, 13); out.push(voll(bandflaeche(g, 34), "#E2D8C4", 0.75)); let q = ""; for (let i = 1; i < g.length - 1; i++) { const a = neben(g, 13)[i], b = g[i], c = neben(g, -13)[i]; q += L2([a, [b[0] + 6, b[1] + 3], c]) } out.push(linie(q, 3, misch(B, "#7A6450", 0.34), 0.7), linie(eckig(neben(g, 17), false) + eckig(neben(g, -17), false), 2, t, 0.4)) }
        // Nests of crystals
        const kr = [], sch = []; for (const [x, y] of [[620, 200], [300, 860], [1010, 1240], [1290, 620], [520, 1300]]) for (let i = 0; i < 6; i++) { const s = r.von(9, 20), a = x + r.um(38), b = y + r.um(26), q = [[a, b - s], [a + s * 0.55, b - s * 0.2], [a + s * 0.4, b + s * 0.6], [a - s * 0.4, b + s * 0.6], [a - s * 0.55, b - s * 0.1]]; kr.push(q); sch.push([[a, b - s], [a + s * 0.55, b - s * 0.2], [a + s * 0.4, b + s * 0.6], [a, b + s * 0.6]]) } out.push(voll(kr, "#FDFBF4"), voll(sch, "#E3D9CB"), linie(pfade(kr), 2.2, t, 0.65))
        return [out, raster(t, 0.6)]
    },
    // Workshop hall: screed, yellow driving lanes, gratings, oil
    halle(r) {
        const B = "#D6D6CC", t = misch(B, F.tinte, 0.38), out = [ganz(B), matt(0.075), korn(r, 2400, "#E6E6DE", 3, 0.9), korn(r, 1100, "#B4B4A8", 2.6, 0.7)], ge = "#E9D79A"
        let f = ""; for (const v of [336, 672, 1008, 1344]) f += `M${v} -20V${N + 20}M-20 ${v}H${N + 20}`; out.push(linie(f, 4, misch(B, "#8E8C82", 0.4)), linie(f, 1.8, t, 0.5))
        // Oil stains
        for (const [x, y, s] of [[590, 1190, 110], [1120, 330, 84], [250, 640, 70], [900, 760, 58]]) { const a = lache(r, x, y, s, s * 0.7, 0.2, 13), b = lache(r, x - 6, y - 3, s * 0.66, s * 0.44, 0.2, 11), tr = []; for (let i = 0; i < 9; i++) { const g = r() * 6.3, q = r.von(1.15, 1.7); tr.push(lache(r, x + Math.cos(g) * s * q, y + Math.sin(g) * s * 0.7 * q, r.von(4, 12), r.von(3, 9), 0.2, 8)) } out.push(voll(a, misch(B, "#6E6A60", 0.2)), voll(b, misch(B, "#5E5A52", 0.32)), voll(tr, misch(B, "#5E5A52", 0.26)), linie(eckig(a), 2.2, misch(B, "#5E5A52", 0.42), 0.6), linie([[-0.34, -0.12, 0.3], [-0.2, 0.02, 0.2], [0.12, 0.16, 0.22]].map(([u, v, l]) => `M${x + u * s} ${y + v * s}q${l * s * 0.5} ${-l * s * 0.22} ${l * s} 0`).join(""), 4, "#E9EAE2", 0.85)) }
        // Driving lanes
        for (const x of [Z * 3, Z * 6]) out.push(farbauftrag(r, recht(x - 9, -20, 18, N + 40), ge, 1, 40)); out.push(farbauftrag(r, recht(-20, Z * 6 - 9, Z * 3 + 11, 18), ge, 1, 14), farbauftrag(r, recht(Z * 6, Z * 3 - 9, Z * 3 + 20, 18), ge, 1, 14))
        for (let i = 0; i < 9; i++) { const y = Z * 3 + 20 + i * 38; out.push(farbauftrag(r, [[Z * 6 + 22, y + 26], [Z * 6 + 22, y + 8], [Z * 6 + 66, y - 14], [Z * 6 + 66, y + 4]], ge, 1, 2)) }
        out.push(farbauftrag(r, [[756 - 14, 1010], [756 - 14, 900], [756 - 44, 900], [756, 836], [756 + 44, 900], [756 + 14, 900], [756 + 14, 1010]], ge, 0.9, 9))
        // Gratings
        for (const [cx, cy, cw, ch] of [[1, 1, 1, 3], [4, 0, 1, 2], [7, 5, 1, 3], [0, 7, 2, 1]]) {
            const x = cx * Z, y = cy * Z, w = cw * Z, h = ch * Z, q = recht(x + 5, y + 5, w - 10, h - 10), i = recht(x + 17, y + 17, w - 34, h - 34); out.push(voll(q, "#C6CAC6"), voll(i, "#BABFBC")); let a = "", b = ""
            for (let v = x + 26; v < x + w - 18; v += 14) a += `M${v} ${y + 17}V${y + h - 17}`; for (let v = y + 42; v < y + h - 18; v += 42) b += `M${x + 17} ${v}H${x + w - 17}`
            out.push(linie(a, 4.4, "#D9DCD6"), linie(a.replace(/M(\d+)/g, (_, v) => "M" + (Number(v) + 4)), 1.8, t, 0.45), linie(b, 5, "#DEE0DA"), linie(b.replace(/ (\d+)H/g, (_, v) => " " + (Number(v) + 4) + "H"), 1.6, t, 0.4), linie(eckig(q) + eckig(i), 2.6, t, 0.75), nietenreihe([[x + 11, y + 11], [x + w - 11, y + 11], [x + 11, y + h - 11], [x + w - 11, y + h - 11]], 4.4, t, "#E6E7E1"))
        }
        // Crane rail, scratches, swarf
        for (const y of [Z * 8 + 20]) out.push(form(`M-20 ${y}H${N + 20}v26H-20Z`, "#C3C7C3"), form(`M-20 ${y + 6}H${N + 20}v8H-20Z`, "#E8EAE4"), linie(`M-20 ${y}H${N + 20}M-20 ${y + 26}H${N + 20}`, 2.4, t, 0.7))
        let k = ""; for (let i = 0; i < 60; i++) { const x = r() * N, y = r() * N, g = r.von(-0.5, 0.5) + (r() < 0.5 ? 1.57 : 0), l = r.von(24, 120); k += L2([[x, y], [x + Math.cos(g) * l, y + Math.sin(g) * l]]) } out.push(linie(k, 1.8, t, 0.3)); let s = "", s2 = ""; for (const [ox, oy] of [[430, 760], [1290, 640], [980, 1230], [90, 300], [720, 560]]) for (let i = 0; i < 26; i++) { const x = ox + r.um(70), y = oy + r.um(46), g = r() * 6.3, l = r.von(5, 13), c = Math.cos(g) * l, q = Math.sin(g) * l, d = `M${x.toFixed(1)} ${y.toFixed(1)}q${(c + q * 0.6).toFixed(1)} ${(q - c * 0.6).toFixed(1)} ${(c * 1.9).toFixed(1)} ${(q * 1.9).toFixed(1)}`; if (r() < 0.5) s += d; else s2 += d } out.push(linie(s, 2.2, "#B99474", 0.75), linie(s2, 2.2, "#F2EFE4", 0.95))
        let d = riss(r, 1500, 1180, 2.9, 300) + riss(r, 420, 20, 1.3, 240) + riss(r, 1260, 1500, -1.7, 200); out.push(form(d, t, 0.6))
        return [out, raster(t, 0.6)]
    },
    // Flooded street: cobblestones rise out of shallow water
    flut(r) {
        const B = "#DDD6C3", W1 = "#CBDAD4", W2 = "#BCD0CC", t = misch(B, F.tinte, 0.36), tw = misch(W1, "#1F4650", 0.42), rn = rauschen(57), out = [ganz("#CFC6B1")], st = [[], [], []]
        // Paving in arcs
        for (let y = -20; y < N + 40; y += 38) for (let x = -20 + (Math.round(y / 38) % 2) * 27; x < N + 30; x += 54) { const v = y + 12 * Math.sin(x / 107), q = glatt([[x + 3, v + 3], [x + 50 + r.um(2), v + 3], [x + 50 + r.um(2), v + 34], [x + 3, v + 34 + r.um(2)]].map(p => [p[0] + r.um(2), p[1] + r.um(2)]), true, 14); st[Math.floor(r() * 3)].push(q) }
        out.push(["#E2DBC9", "#D8D0BC", "#DED9CC"].map((f, i) => voll(st[i], f)).join(""), linie(pfade(st.flat()), 2, t, 0.42))
        const T0 = (x, y) => rn(x / 330, y / 330) + rn(x / 120, y / 120 + 5) * 0.34 + (Math.hypot(x - 756, y - 1100) < 330 ? -0.12 : 0), w0 = iso(T0, -0.3), w1 = iso(T0, -0.24), w2 = iso(T0, 0.14)
        out.push(flaechen(w0, misch(B, "#7E7A66", 0.3), 0.55), flaechen(w1, W1, 0.84), ufer(w1, 7, "#F1F3EA"), ufer(w1, 2.4, tw, 0.75), flaechen(w2, W2, 0.8), ufer(w2, 2.4, "#DCE8E2", 0.95), ufer(iso(T0, -0.12), 2, "#E3ECE6", 0.8))
        // Waves, rings, drifting leaves and boards
        let a = "", b = ""; for (let i = 0; i < 240; i++) { const x = r() * N, y = r() * N; if (T0(x, y) < -0.02) continue; const l = r.von(18, 52), s = `M${x.toFixed(0)} ${y.toFixed(0)}q${(l / 4).toFixed(0)} -6 ${(l / 2).toFixed(0)} 0t${(l / 2).toFixed(0)} 0`; if (r() < 0.55) a += s; else b += s } out.push(linie(b, 2.2, tw, 0.42), linie(a, 2.8, "#EAF1EC", 0.95))
        const orte = []; for (let i = 0; orte.length < 6 && i < 400; i++) { const x = r.von(120, N - 120), y = r.von(120, N - 120); if (T0(x, y) > 0.22 && orte.every(o => Math.hypot(o[0] - x, o[1] - y) > 260)) orte.push([x, y]) } for (const [x, y] of orte) out.push(linie([18, 34, 54].map(R => kreisPfad(x, y, R, R * 0.7)).join(""), 2.4, "#EDF3EE", 0.9), linie(kreisPfad(x, y, 26, 18), 1.8, tw, 0.35))
        const bl = [[], []]; for (let i = 0; i < 60; i++) { const x = r() * N, y = r() * N; if (T0(x, y) > -0.16) bl[r() < 0.5 ? 0 : 1].push(laub(r, x, y, r.von(7, 12))) } out.push(voll(bl[0], "#CDBB86"), voll(bl[1], "#B3BC83"))
        for (const [x, y, l, g] of [[1180, 300, 190, 0.3], [260, 1240, 160, -0.5], [980, 1330, 140, 1.2]]) { const c = Math.cos(g), s = Math.sin(g), q = [[0, 0], [l, 0], [l - 8, 24], [6, 26]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); out.push(voll(q.map(p => [p[0] + 4, p[1] + 8]), tw, 0.25), voll(q, "#D8C39C"), linie(eckig(q), 2.4, t, 0.75), linie(L2([[x + 20 * c - 12 * s, y + 20 * s + 12 * c], [x + l * 0.7 * c - 12 * s, y + l * 0.7 * s + 12 * c]]), 1.8, t, 0.5)) }
        out.push(matt(0.05))
        return [out, raster(misch(B, "#1F4650", 0.45), 0.55)]
    },
    // Fortress yard: large concrete slabs, weathered landing circle, tank tracks
    fort(r) {
        const B = "#DAD3C0", t = misch(B, F.tinte, 0.36), out = [ganz(B)], hell = [], dun = []
        for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) { const q = r(), p = recht(x * 336 + 168, y * 336 + 168, 336, 336); if (q < 0.26) hell.push(p); else if (q < 0.5) dun.push(p) }
        out.push(voll(hell, "#E2DCCB"), voll(dun, "#D2CAB6"), matt(0.085), korn(r, 1700, "#EAE4D4", 3, 0.9), korn(r, 900, "#B5AB94", 2.8, 0.7))
        // Landing circle with crossbar
        const c = [756, 756], ro = "#E7C3A6", we = "#EFE9DA"; let bogen = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + 0.03, b = a + 0.25, p = []; for (let k = 0; k <= 5; k++) p.push([c[0] + Math.cos(a + (b - a) * k / 5) * 560, c[1] + Math.sin(a + (b - a) * k / 5) * 560]); for (let k = 5; k >= 0; k--) p.push([c[0] + Math.cos(a + (b - a) * k / 5) * 520, c[1] + Math.sin(a + (b - a) * k / 5) * 520]); bogen.push([p, i % 2]) } for (const [p, k] of bogen) out.push(farbauftrag(r, p, k ? ro : we, 1, 4))
        for (const g of [0.785, 2.356]) { const u = Math.cos(g), v = Math.sin(g), L = 330, b = 27; out.push(farbauftrag(r, [[-L, -b], [L, -b], [L, b], [-L, b]].map(([m, n]) => [c[0] + m * u - n * v, c[1] + m * v + n * u]), we, 1, 30)) }
        // Tar joints on the square borders
        let f = ""; for (const v of [168, 504, 840, 1176, 1512]) { let a = `M${v} -20`, b = `M-20 ${v}`; for (let s = 0; s <= N + 40; s += 56) { a += `L${(v + r.um(2.4)).toFixed(1)} ${s}`; b += `L${s} ${(v + r.um(2.4)).toFixed(1)}` } f += a + b } out.push(linie(f, 8, misch(B, "#7B7466", 0.42)), linie(f, 2.2, t, 0.6))
        // Tank tracks
        for (const o of [0, 210]) { const g = glatt([[1040 + o, -40], [1020 + o, 380], [1080 + o, 800], [1230 + o, 1160], [1320 + o, 1560]], false, 21), a = neben(g, 32), b = neben(g, -32); let q = ""; for (let i = 0; i < g.length; i++) q += L2([a[i], g[i], b[i]].map((p, k) => k === 1 ? [p[0], p[1] + 7] : p)); out.push(linie(q, 7, misch(B, "#7B6E58", 0.24), 0.8)) }
        // Sand drifts, cracks, impacts, shell casings
        const rn = rauschen(77), saf = (x, y) => rn(x / 260, y / 180) + rn(x / 90, y / 70 + 7) * 0.14 + 0.32 - klemme((Math.min(x, y, N - x, N - y) - 60) / 250, 0, 1) * 0.66, sa = iso(saf, 0.34); { let d = ""; for (const [x, y, w, l] of [[504, 300, 0.4, 330], [840, 1176, 0.9, 340], [168, 900, -0.3, 300], [1340, 504, 2.2, 260], [672, 40, 1.9, 190], [330, 1420, -0.9, 200]]) d += riss(r, x, y, w, l, 3.8); out.push(form(d, t, 0.75)) }; out.push(flaechen(sa, "#E8DBBB", 0.88), ufer(iso(saf, 0.5), 2.4, "#F2E9CF", 0.9), ufer(sa, 2, t, 0.35), korn(r, 2200, "#CDBC94", 2.6, 0.8, (x, y) => saf(x, y) > 0.3)); let we2 = ""; for (let i = 0; i < 140; i++) { const x = r() * N, y = r() * N; if (saf(x, y) > 0.42) we2 += `M${x.toFixed(0)} ${y.toFixed(0)}q16 -6 32 0` } out.push(linie(we2, 2.2, "#C7B58C", 0.7))
        for (const [x, y, s] of [[340, 610, 24], [396, 640, 15], [1130, 250, 26], [620, 1320, 20], [1240, 930, 17]]) { const k = klecks(r, x, y, s, s * 0.8, 0.25, 9, 1); let e = ""; for (let i = 0; i < 7; i++) { const g = r() * 6.3; e += zug([x + Math.cos(g) * s * 0.9, y + Math.sin(g) * s * 0.8], [x + Math.cos(g) * s * r.von(1.5, 2.2), y + Math.sin(g) * s * r.von(1.3, 2)], 3) } out.push(form(e, t, 0.6), voll(k, misch(B, "#7B7466", 0.34)), linie(eckig(k), 2.4, t, 0.7)) }
        const h = []; for (let i = 0; i < 16; i++) { const x = 560 + r.um(120), y = 470 + r.um(70), g = r() * 6.3, cc = Math.cos(g), s = Math.sin(g); h.push([[-9, -3.4], [9, -3.4], [9, 3.4], [-9, 3.4]].map(([u, v]) => [x + u * cc - v * s, y + u * s + v * cc])) } out.push(voll(h, "#DDBF7C"), linie(pfade(h), 2, t, 0.7))
        const gr = []; for (let i = 0; i < 40; i++) { const a = r() < 0.5, v = [168, 504, 840, 1176][Math.floor(r() * 4)], u = r() * N; gr.push(grasig(r, a ? v : u, a ? u : v + 4, r.von(16, 32), "#C6C894", "#A9AF78")) } out.push(rasen(gr))
        return [out, raster(t, 0.55)]
    },
    // Ground melted to glass: cracks radiate from impacts, loose shards
    glas(r) {
        const B = "#D5DFD3", t = misch(B, "#234A46", 0.46), out = [ganz(B)], pts = [], zentren = [[420, 430], [1120, 980], [1290, 190], [240, 1250]]
        for (const [x, y] of zentren) for (const [R, n] of [[34, 5], [96, 8], [186, 11], [300, 14]]) for (let i = 0; i < n; i++) { const g = (i + r.um(0.3)) / n * 6.283 + R, q = [x + Math.cos(g) * R * r.von(0.88, 1.12), y + Math.sin(g) * R * r.von(0.88, 1.12)]; if (zentren.every(z => z[0] === x || Math.hypot(z[0] - q[0], z[1] - q[1]) > R * 0.95)) pts.push(q) }
        for (const q of streupunkte(r, 230, 0.4)) if (zentren.every(z => Math.hypot(z[0] - q[0], z[1] - q[1]) > 370)) pts.push(q)
        const z = zellen(pts).filter(p => p.length > 2), eimer = [[], [], [], [], []]; for (const p of z) eimer[Math.floor(r() * 5)].push(p)
        out.push(["#DDE7DB", "#CFDCD2", "#D3E2DE", "#DADFD9", "#D9DBE0"].map((f, i) => voll(eimer[i], f)).join(""))
        // Reflection: a light wedge on each shard
        const keil = []; for (const p of z) if (r() < 0.6) { const i = Math.floor(r() * p.length), a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], u = r.von(0.2, 0.5); keil.push([a, b, [b[0] + (c[0] - b[0]) * u, b[1] + (c[1] - b[1]) * u]]) } out.push(voll(keil, "#EEF5EC", 0.75))
        out.push(linie(pfade(z), 5.4, "#EFF5EC", 0.9), linie(pfade(z), 2.2, t, 0.5))
        let st = ""; for (const p of z) if (r() < 0.5) { const m = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]); st += L2([[m[0] - 26, m[1] + 14], [m[0] + 14, m[1] - 26]]) + L2([[m[0] - 8, m[1] + 18], [m[0] + 20, m[1] - 10]]) } out.push(linie(st, 3.4, "#F8FBF5", 0.9))
        for (const [x, y] of zentren) { let d = ""; for (let i = 0; i < 9; i++) d += riss(r, x, y, i / 9 * 6.283 + r.um(0.2), r.von(120, 260), 4, 0); out.push(form(d, t, 0.55), ...[klecks(r, x, y, 25, 21, 0.25, 9, 1)].flatMap(q => [voll(q, "#B9CCC4"), linie(eckig(q), 2.4, t, 0.7)])) }
        // Islands of sand where the ground has not melted
        const rn = rauschen(91), saf = (x, y) => rn(x / 240, y / 240) + rn(x / 80, y / 80 + 3) * 0.12 - klemme(1.5 - Math.min(...zentren.map(q => Math.hypot(q[0] - x, q[1] - y))) / 230, 0, 1) * 1.1, sa = iso(saf, 0.4); out.push(flaechen(sa, "#DFD5BD"), ufer(sa, 6, "#EFEADB"), ufer(sa, 2.2, t, 0.55)); let ko = ""; for (let i = 0; i < 600; i++) { const x = r() * N, y = r() * N; if (saf(x, y) > 0.46) ko += kreisPfad(x, y, r.von(1.6, 3.6)) } out.push(form(ko, "#C3B491", 0.8))
        // Loose shards with shadows, bubbles
        const s = [[], []], sc = []; for (let i = 0; i < 74; i++) { const o = zentren[Math.floor(r() * 4)], g = r() * 6.3, R = r.von(60, 420), x = o[0] + Math.cos(g) * R, y = o[1] + Math.sin(g) * R, k = r.von(9, 25), w = r() * 6.3, q = [0, r.von(1.9, 2.4), r.von(3.6, 4.4)].map(v => [x + Math.cos(w + v) * k * r.von(0.6, 1.3), y + Math.sin(w + v) * k]); s[r() < 0.5 ? 0 : 1].push(q); sc.push(q.map(v => [v[0] + 4, v[1] + 6])) } out.push(voll(sc, misch(B, "#234A46", 0.26)), voll(s[0], "#EDF6EE"), voll(s[1], "#BFDAD2"), linie(pfade(s.flat()), 2.3, t, 0.75))
        let bl = "", bh = ""; for (let i = 0; i < 90; i++) { const o = [[700, 200], [840, 560], [620, 1100], [1420, 640]][Math.floor(r() * 4)], x = o[0] + r.um(100), y = o[1] + r.um(80), k = r.von(3, 11); if (saf(x, y) > 0.34) continue; bl += kreisPfad(x, y, k); bh += `M${(x - k * 0.5).toFixed(1)} ${y.toFixed(1)}q0 ${(-k * 0.5).toFixed(1)} ${(k * 0.5).toFixed(1)} ${(-k * 0.5).toFixed(1)}` } out.push(linie(bl, 2, t, 0.45), linie(bh, 2, "#FFFFFF", 0.9), matt(0.04))
        return [out, raster(t, 0.55)]
    },
    // Pass summit: drifted snow, tracks, rock breaking through
    schnee(r) {
        const B = "#F2F2EC", t = misch(B, "#3C5468", 0.5), rn = rauschen(23), out = [ganz(B)], H = (x, y) => rn(x / 420 + y / 900, y / 150) + rn(x / 170, y / 70 + 3) * 0.35, a = iso(H, 0.12), b = iso(H, 0.42)
        out.push(flaechen(a, "#E6EBEA"), flaechen(b, "#DAE3E6")); out.push(ufer(a, 2.2, t, 0.4));
        // Wind furrows
        let w = "", v = ""; for (let i = 0; i < 420; i++) { const x = r() * N, y = r() * N, h = H(x, y), l = r.von(30, 120); if (h > 0.16) w += zug([x, y], [x + l, y + r.um(5) - l * 0.05], 4, r.um(6)); else if (h < -0.1) v += zug([x, y], [x + l, y + r.um(5) - l * 0.05], 5, r.um(6)) } out.push(form(w, "#B9CBD4", 0.75), form(v, "#FFFFFF"))
        // Rock breaking through
        for (const [x, y, s, k] of [[210, 270, 74, 4], [1330, 1210, 92, 5], [1240, 150, 60, 3], [300, 1330, 62, 3], [820, 690, 40, 2]]) for (let i = 0; i < k; i++) { const q = klecks(r, x + r.um(s), y + r.um(s * 0.6), s * r.von(0.35, 0.75), s * r.von(0.24, 0.46), 0.24, 9, 1), m = q.reduce((p, c) => [p[0] + c[0] / q.length, p[1] + c[1] / q.length], [0, 0]); out.push(voll(q.map(c => [c[0] - 3, c[1] - 8]), "#FFFFFF"), voll(q, "#D3D1C6"), voll([...q.filter(c => c[0] > m[0]), m], "#C1C2BC"), linie(eckig(q), 2.6, t, 0.7), linie(L2([q[0], m, q[4]]), 2, t, 0.45)) }
        // Sled track
        for (const o of [0, 74]) { const g = glatt([[-40, 1010 + o], [330, 980 + o], [760, 1080 + o], [1130, 1000 + o], [1560, 820 + o]], false, 14); out.push(linie(eckig(neben(g, 3), false), 13, "#D3DEE3"), linie(eckig(neben(g, -4), false), 3, "#FFFFFF"), linie(eckig(neben(g, 9), false), 2.2, t, 0.5)) }
        // Boot prints and a trail of paw prints
        const tritt = (g, sch, fn) => { let k = 0, rest = 0; for (let i = 1; i < g.length; i++) { rest += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); if (rest > sch) { rest = 0; k++; const w = Math.atan2(g[i][1] - g[i - 1][1], g[i][0] - g[i - 1][0]); fn(g[i][0] - Math.sin(w) * (k % 2 ? 17 : -17), g[i][1] + Math.cos(w) * (k % 2 ? 17 : -17), w) } } }
        let sp = "", sr = ""; const stiefel = (x, y, w) => { const c = Math.cos(w), s = Math.sin(w), P = (u, q) => [x + u * c - q * s, y + u * s + q * c]; const f = glatt([P(-4, -8), P(10, -11), P(22, -6), P(22, 6), P(10, 10), P(-4, 7)], true, 5), h = glatt([P(-22, -8), P(-9, -8), P(-9, 7), P(-22, 7)], true, 5); sp += eckig(f) + eckig(h); sr += eckig(f.map(q => [q[0] - 2, q[1] - 3])) + eckig(h.map(q => [q[0] - 2, q[1] - 3])) }
        tritt(glatt([[1010, 1560], [960, 1300], [820, 1140], [640, 930], [600, 640], [470, 380], [450, -40]], false, 8), 66, stiefel); tritt(glatt([[1100, -40], [1060, 260], [1130, 560], [1320, 760], [1560, 860]], false, 8), 64, stiefel)
        out.push(form(sr, "#AFC2CC"), form(sp, "#CBD8DE")); let pf = ""; tritt(glatt([[60, 1540], [190, 1130], [430, 860], [760, 420], [860, -40]], false, 8), 46, (x, y, w) => { pf += kreisPfad(x, y, 7, 6); for (const q of [-0.8, 0, 0.8]) pf += kreisPfad(x + Math.cos(w + q) * 11, y + Math.sin(w + q) * 11, 3) }); out.push(form(pf, "#AFC2CC"))
        const gr = []; for (const [x, y] of [[160, 330], [270, 200], [1250, 1290], [1420, 1150], [1190, 190], [360, 1370], [860, 720], [90, 780], [1450, 480]]) for (let i = 0; i < 2; i++) gr.push(grasig(r, x + r.um(34), y + r.um(14), r.von(26, 46), "#D8CCA6", "#BFB189")); out.push(rasen(gr))
        return [out, raster(t, 0.55)]
    },
    // Institute: tiles, coloured guide lines, coat of arms with a tuning fork, drain
    labor(r) {
        const B = "#E4E9E1", fu = "#C5CFC8", t = misch(B, "#24403E", 0.44), out = [ganz(fu)], e = [[], [], [], []], fehlt = [], K = Z / 2, weg = new Set()
        for (const [x, y, n] of [[2, 3, 5], [14, 12, 6], [13, 3, 3], [5, 15, 4]]) { let a = x, b = y; for (let i = 0; i < n; i++) { weg.add(a + "," + b); if (r() < 0.5) a += r() < 0.5 ? 1 : -1; else b += r() < 0.5 ? 1 : -1 } }
        for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) { const p = recht(x * K + 3, y * K + 3, K - 6, K - 6); if (weg.has(x + "," + y)) { fehlt.push(p); continue } const q = r(); e[(x + y) % 2 ? (q < 0.12 ? 2 : 0) : q < 0.1 ? 3 : 1].push(p) }
        out.push(["#EAEEE7", "#E0E7E0", "#E9E7D8", "#D8E2DD"].map((f, i) => voll(e[i], f)).join(""), form(fehlt.map(p => eckig(p.map(q => [q[0] + (q[0] % K < K / 2 ? -3 : 3), q[1] + (q[1] % K < K / 2 ? -3 : 3)]))).join(""), "#D5C9B0")); let ri = ""; for (const p of fehlt) for (let k = 0; k < 4; k++) ri += L2([[p[0][0] + 8, p[0][1] + 13 + k * 17], [p[1][0] - 8, p[1][1] + 13 + k * 17 + r.um(3)]]); out.push(linie(ri, 3, "#C2B394", 0.8), linie(pfade(fehlt), 2.6, t, 0.55))
        let gl = ""; for (const l of e) for (const p of l) if (r() < 0.16) gl += L2([[p[0][0] + 12, p[0][1] + 34], [p[0][0] + 34, p[0][1] + 12]]); out.push(linie(gl, 4, "#F8FAF5")); let kf = ""; for (let i = 1; i < 9; i++) kf += `M${i * Z} -10V${N + 10}M-10 ${i * Z}H${N + 10}`; out.push(linie(kf, 2, t, 0.3))
        // Coat of arms: ring with a tuning-fork tower
        const c = [756, 756], wa = "#C4DAD3"; out.push(`<path d="${kreisPfad(...c, 236)}${kreisPfad(...c, 204)}" fill="${wa}" fill-rule="evenodd"/>`, linie(kreisPfad(...c, 236) + kreisPfad(...c, 204), 2.4, t, 0.4)); out.push(form(`M${c[0] - 17} ${c[1] + 170}V${c[1] + 20}C${c[0] - 92} ${c[1] + 6} ${c[0] - 92} ${c[1] - 60} ${c[0] - 86} ${c[1] - 160}H${c[0] - 54}C${c[0] - 60} ${c[1] - 60} ${c[0] - 56} ${c[1] - 26} ${c[0]} ${c[1] - 20}C${c[0] + 56} ${c[1] - 26} ${c[0] + 60} ${c[1] - 60} ${c[0] + 54} ${c[1] - 160}H${c[0] + 86}C${c[0] + 92} ${c[1] - 60} ${c[0] + 92} ${c[1] + 6} ${c[0] + 17} ${c[1] + 20}V${c[1] + 170}Z`, wa), linie([-1, 1].map(s => `M${c[0] + s * 114} ${c[1] - 78}q${s * 13} -30 0 -58M${c[0] + s * 142} ${c[1] - 66}q${s * 16} -34 0 -66`).join(""), 10, wa))
        // Guide lines with arrows
        for (const [p, f] of [[[[-20, 1218], [462, 1218], [462, 1386], [1532, 1386]], "#8FC3BC"], [[[-20, 1246], [434, 1246], [434, 1414], [1532, 1414]], "#E8B98C"], [[[1218, -20], [1218, 294], [1532, 294]], "#8FC3BC"]]) out.push(`<path d="${eckig(p, false)}" fill="none" stroke="${f}" stroke-width="17" stroke-linejoin="miter"/>`, linie(eckig(p.map(q => q), false), 1.4, "#F4F7F1", 0.5))
        for (const [x, y, d] of [[900, 1386, 1], [250, 1218, 1]]) out.push(voll([[x, y - 26], [x + 40 * d, y], [x, y + 26]], "#8FC3BC"))
        // Drain, scratches, cracks, paper, glass tubes
        const ab = [1092, 588]; out.push(form(kreisPfad(...ab, 44), "#C9D1CC"), linie(kreisPfad(...ab, 44) + kreisPfad(...ab, 34), 2.6, t, 0.7)); let lo = ""; for (let i = 0; i < 6; i++) for (let k = 0; k < (i ? 6 : 1); k++) { if (i > 2) continue; const g = k / 6 * 6.283 + i * 0.5; lo += kreisPfad(ab[0] + Math.cos(g) * i * 12, ab[1] + Math.sin(g) * i * 12, 3.6) } out.push(form(lo, t, 0.65))
        let d = ""; for (const [x, y, w, l] of [[252, 420, 0.5, 230], [1260, 1080, 2.4, 260], [1430, 520, 1.9, 200], [520, 60, 1.1, 190], [640, 1200, -0.4, 170]]) d += riss(r, x, y, w, l, 3); out.push(form(d, t, 0.65))
        { const p = lache(r, 330, 960, 92, 62, 0.17, 12), q = [lache(r, 446, 1012, 17, 12, 0.2, 8), lache(r, 214, 1014, 12, 9, 0.2, 8), lache(r, 246, 884, 8, 6, 0.2, 7)]; out.push(voll(p, "#CFDDB9", 0.75), voll(lache(r, 322, 954, 60, 36, 0.18, 10), "#DCE7C9", 0.8), voll(q, "#CFDDB9"), linie(eckig(p) + pfade(q), 2.2, "#9DB07C", 0.7), linie("M276 936q22 -18 52 -16M288 956q10 -8 22 -9", 4, "#F4F8EA")) }
        for (const [x, y, g] of [[960, 250, 0.3], [1010, 290, -0.4], [180, 1080, 1.0], [1370, 900, 0.2]]) { const c2 = Math.cos(g), s = Math.sin(g), P = (u, v) => [x + u * c2 - v * s, y + u * s + v * c2], q = [P(-26, -36), P(26, -36), P(26, 36), P(-26, 36)]; out.push(voll(q.map(v => [v[0] + 3, v[1] + 5]), misch(B, "#24403E", 0.2)), voll(q, "#F7F4E8"), linie(eckig(q), 2.2, t, 0.6), linie([0, 1, 2, 3].map(k => L2([P(-17, -22 + k * 14), P(k === 3 ? 4 : 17, -22 + k * 14)])).join(""), 2, t, 0.35)) }
        for (const [x, y, g] of [[1180, 760, 0.6], [1230, 800, 1.3], [560, 330, 2.4]]) { const c2 = Math.cos(g), s = Math.sin(g), q = [[-34, -7], [34, -7], [40, 0], [34, 7], [-34, 7]].map(([u, v]) => [x + u * c2 - v * s, y + u * s + v * c2]); out.push(voll(q, "#CDE6DE"), linie(eckig(q), 2.3, t, 0.7), linie(L2([[x - 24 * c2 + 2 * s, y - 24 * s - 2 * c2], [x + 18 * c2 + 2 * s, y + 18 * s - 2 * c2]]), 2.4, "#FFFFFF")) }
        out.push(matt(0.05))
        return [out, raster(t, 0.5)]
    },
    // Deep bunker: riveted steel plates, chequer plate, access hatch, channel
    bunker(r) {
        const B = "#D1D2CA", t = misch(B, F.tinte, 0.4), out = [ganz(B)], h = [[], [], []], ni = [], platten = []; let ri = "", rh = "", fuge = ""
        // Plates: alternately upright and crosswise
        for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { if (platten.some(p => x >= p[0] && x < p[0] + p[2] && y >= p[1] && y < p[1] + p[3])) continue; const frei = (a, b) => a < 9 && b < 9 && !platten.some(p => a >= p[0] && a < p[0] + p[2] && b >= p[1] && b < p[1] + p[3]), q = r(); const w = q < 0.42 && frei(x + 1, y) ? 2 : 1, v = w === 1 && q < 0.86 && y < 8 ? 2 : 1; platten.push([x, y, w, v]) }
        platten.forEach(([x, y, w, v], i) => {
            const a = x * Z, b = y * Z, W = w * Z, V = v * Z, p = recht(a + 3, b + 3, W - 6, V - 6), riffel = r() < 0.36; h[i % 3].push(p); fuge += eckig(recht(a + 3, b + 3, W - 6, V - 6)); rh += L2([[a + 7, b + V - 12], [a + 7, b + 7], [a + W - 12, b + 7]])
            for (let u = a + 18; u <= a + W - 18; u += (W - 36) / (w * 3)) ni.push([u, b + 17], [u, b + V - 17]); for (let u = b + 17 + (V - 34) / (v * 3); u < b + V - 25; u += (V - 34) / (v * 3)) ni.push([a + 18, u], [a + W - 18, u])
            if (riffel) for (let n = 0, u = a + 44; u < a + W - 36; u += 26, n++) for (let m = b + 44 + (n % 2) * 13; m < b + V - 34; m += 26) { const s = (n + Math.round(m / 26)) % 2 ? 1 : -1; ri += zug([u - 8 * s, m - 8], [u + 8 * s, m + 8], 6) }
        })
        out.push(["#D7D8D0", "#CDCFC8", "#D3D1C6"].map((f, i) => voll(h[i], f)).join(""), matt(0.08), form(ri, "#E6E7E0"), form(ri, t, 0.12), linie(fuge, 5, misch(B, "#7C7B72", 0.4)), linie(fuge, 2, t, 0.6), linie(rh, 2.6, "#EBECE5", 0.9))
        // Rust on the seams
        const ro = []; for (let i = 0; i < 26; i++) { const p = platten[Math.floor(r() * platten.length)], x = p[0] * Z + (r() < 0.5 ? 6 : r() * p[2] * Z), y = p[1] * Z + (r() < 0.5 ? 6 : r() * p[3] * Z); ro.push(lache(r, x, y, r.von(14, 40), r.von(8, 20), 0.24, 9)) } let lauf = ""; for (const p of ro) for (let i = 0; i < 4; i++) { const q = p[Math.floor(r() * p.length)]; lauf += zug(q, [q[0] + r.um(3), q[1] + r.von(14, 46)], 3.4) } out.push(form(lauf, "#C99C7E", 0.7), voll(ro, "#D6B296", 0.8), voll(ro.map(p => schrumpfe(p, 7)), "#C99C7E", 0.65), korn(r, 60, "#B98A6C", 4, 0.8))
        // Wide red guide stripe across the field, arrow notches
        const st = "#DDB3A0"; out.push(farbauftrag(r, recht(-20, 1050, N + 40, 84), st, 0.85, 60)); for (const x of [336, 840, 1344]) out.push(voll([[x - 40, 1064], [x - 14, 1064], [x + 18, 1092], [x - 14, 1120], [x - 40, 1120], [x - 8, 1092]], "#EDE7DC", 0.95))
        // Channel with grate
        const x0 = 1260; out.push(form(`M${x0 - 34} -20h68v1034h-68Z`, "#BFC2BC")); let g = ""; for (let y = -10; y < 996; y += 20) g += `M${x0 - 24} ${y}h48`; out.push(linie(g, 8, "#D8DAD3"), linie(g.replace(/ (-?\d+)h/g, (_, v) => " " + (Number(v) + 6) + "h"), 2, t, 0.4), linie(`M${x0 - 34} -20V1014H${x0 + 34}V-20M${x0 - 34} 1000H${x0 + 34}`, 2.8, t, 0.7))
        out.push(nietenreihe(ni.filter(q => Math.abs(q[0] - x0) > 44 && !(q[1] > 1040 && q[1] < 1144)), 5, t, "#E4E5DE"))
        // Access hatch with hand wheel
        const c = [504, 504]; out.push(form(kreisPfad(c[0] + 6, c[1] + 9, 128), misch(B, F.tinte, 0.2)), form(kreisPfad(...c, 128), "#C5C8C2"), form(kreisPfad(...c, 108), "#D9DAD2"), linie(kreisPfad(...c, 128) + kreisPfad(...c, 108), 2.8, t, 0.75)); const lu = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; lu.push([c[0] + Math.cos(a) * 118, c[1] + Math.sin(a) * 118]) } out.push(nietenreihe(lu, 5, t, "#E9EAE4")); let ha = kreisPfad(...c, 52); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; ha += L2([[c[0], c[1]], [c[0] + Math.cos(a) * 52, c[1] + Math.sin(a) * 52]]) } out.push(linie(ha, 15, t, 0.55), linie(ha, 9.6, "#D6B08E"), form(kreisPfad(...c, 13), "#BFA48A"), linie(kreisPfad(...c, 13), 2.4, t, 0.7)); for (const s of [-1, 1]) { const q = recht(c[0] - 150, c[1] + s * 46 - 13, 44, 26); out.push(voll(q, "#C5C8C2"), linie(eckig(q), 2.4, t, 0.7)) }
        let k = ""; for (let i = 0; i < 64; i++) { const x = r() * N, y = r() * N, a = r() < 0.7 ? r.von(-0.4, 0.2) : r.von(1.2, 1.8), l = r.von(24, 130); k += L2([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]]) } out.push(linie(k, 1.8, "#EDEEE8", 0.9), linie(k.slice(0, Math.floor(k.length * 0.4)).replace(/M[^M]*$/, ""), 1.6, t, 0.26))
        return [out, raster(t, 0.5)]
    },
    // Inside the Needle: ring platform, light strips, cable bundles to the core
    turm(r) {
        const B = "#D6D8D6", t = misch(B, "#25303A", 0.42), out = [ganz(B), matt(0.07)], c = [756, 672], ton = "#A9D6CE"
        // Radial plates
        const ringe = [170, 330, 520, 730, 980, 1300], seg = [8, 12, 16, 20, 24, 28], eimer = [[], [], []]; let f = ""
        for (let i = 0; i + 1 < ringe.length; i++) for (let k = 0; k < seg[i]; k++) { const a = k / seg[i] * 6.283 + i * 0.13, b = a + 6.283 / seg[i], p = []; for (let m = 0; m <= 8; m++) p.push([c[0] + Math.cos(a + (b - a) * m / 8) * (ringe[i + 1] - 5), c[1] + Math.sin(a + (b - a) * m / 8) * (ringe[i + 1] - 5)]); for (let m = 8; m >= 0; m--) p.push([c[0] + Math.cos(a + (b - a) * m / 8) * (ringe[i] + 5), c[1] + Math.sin(a + (b - a) * m / 8) * (ringe[i] + 5)]); eimer[Math.floor(r() * 3)].push(p); f += L2([[c[0] + Math.cos(a) * (ringe[i] + 5), c[1] + Math.sin(a) * (ringe[i] + 5)], [c[0] + Math.cos(a) * (ringe[i + 1] - 5), c[1] + Math.sin(a) * (ringe[i + 1] - 5)]]) }
        out.push(["#DCDEDB", "#D1D4D4", "#D8D6D6"].map((q, i) => voll(eimer[i], q)).join(""), linie(f, 2.4, t, 0.5))
        for (const [i, R] of ringe.entries()) out.push(linie(kreisPfad(...c, R), 13, misch(B, "#7C848A", 0.32)), linie(kreisPfad(...c, R - 7) + kreisPfad(...c, R + 7), 2.4, t, 0.55), i % 2 ? linie(kreisPfad(...c, R), 6, ton) : "")
        // Core: mount with a light ring
        out.push(form(kreisPfad(...c, 160), "#C9CDCE"), form(kreisPfad(...c, 128), "#DCE3E0"), linie(kreisPfad(...c, 160) + kreisPfad(...c, 128) + kreisPfad(...c, 62), 2.8, t, 0.7), linie(kreisPfad(...c, 95), 17, "#B9DFD7"), linie(kreisPfad(...c, 104) + kreisPfad(...c, 86), 2, t, 0.5)); let z = ""; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; z += L2([[c[0] + Math.cos(a) * 134, c[1] + Math.sin(a) * 134], [c[0] + Math.cos(a) * 153, c[1] + Math.sin(a) * 153]]) } out.push(linie(z, 6, t, 0.32))
        const g3 = (a, R) => [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R], sy = []; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; sy.push([g3(a - 0.42, 48), g3(a, 20), g3(a + 0.42, 48)]) } out.push(linie(sy.map(p => eckig(p, false)).join(""), 9, "#A9D6CE"))
        // Cable bundles
        const buendel = (pts, farben, d) => { const g = glatt(pts, false, 14), n = farben.length, o = [voll(bandflaeche(g.map(q => [q[0] + 6, q[1] + 10]), n * d + 4), misch(B, "#25303A", 0.24))]; farben.forEach((q, i) => { const l = neben(g, (i - (n - 1) / 2) * d); o.push(linie(eckig(l, false), d + 1.6, t, 0.8), linie(eckig(l, false), d - 2.6, q), linie(eckig(neben(l, -d * 0.18), false), 2.4, "#F3F2EA", 0.75)) }); for (let i = 9; i < g.length - 6; i += 15) { const a = neben(g, n * d / 2 + 5)[i], b = neben(g, -n * d / 2 - 5)[i], u = g[i + 1], w = [u[0] - g[i][0], u[1] - g[i][1]], q = [a, b, [b[0] + w[0] * 1.1, b[1] + w[1] * 1.1], [a[0] + w[0] * 1.1, a[1] + w[1] * 1.1]]; o.push(voll(q, "#C5C8C4"), linie(eckig(q), 2.4, t, 0.75)) } return o.join("") }
        const K = { r: "#DDB5A4", g: "#C7CBC8", o: "#E0CC9C", t: "#B4D2CC", v: "#CFC3D3" }
        out.push(buendel([[-40, 1190], [220, 1130], [380, 960], [520, 900], [650, 790]], [K.g, K.r, K.g, K.o], 19), buendel([[1560, 1330], [1290, 1260], [1170, 1050], [1010, 920], [860, 790]], [K.g, K.v, K.t, K.g, K.r], 18), buendel([[140, -40], [200, 210], [390, 330], [560, 420], [650, 560]], [K.o, K.g, K.t], 19), buendel([[1560, 260], [1330, 300], [1140, 440], [980, 520], [884, 590]], [K.g, K.r, K.g], 19), buendel([[700, 1560], [660, 1330], [740, 1130], [752, 980], [756, 840]], [K.t, K.g, K.o, K.g], 18))
        // Clamps at the core, grid field, swarf
        for (const a of [2.3, 0.78, 3.93, 5.6, 1.57]) { const q = g3(a, 158), w = [Math.cos(a), Math.sin(a)], p = [[-14, -48], [22, -48], [22, 48], [-14, 48]].map(([u, v]) => [q[0] + u * w[0] - v * w[1], q[1] + u * w[1] + v * w[0]]); out.push(voll(p, "#CDD1D0"), linie(eckig(p), 2.6, t, 0.75), nietenreihe([[-6, -38], [-6, 38], [14, -38], [14, 38]].map(([u, v]) => [q[0] + u * w[0] - v * w[1], q[1] + u * w[1] + v * w[0]]), 4.4, t, "#ECEDE8")) }
        let kr = ""; for (let i = 0; i < 46; i++) { const a = r() * 6.283, R = r.von(190, 1000), b = a + r.von(0.03, 0.13), p = g3(a, R), q = g3(b, R + r.um(5)); kr += L2([p, q]) } out.push(linie(kr, 1.8, t, 0.3))
        return [out, raster(t, 0.55)]
    }
}
// Polygon with slightly rounded, restless edges
function glattVieleck(r, p) { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 16) { out.push(a); continue } for (const t of [0.12, 0.38, 0.62, 0.88]) out.push([a[0] + (b[0] - a[0]) * t + r.um(3), a[1] + (b[1] - a[1]) * t + r.um(3)]) } return out }

export function boden(ground) {
    const teile = BOEDEN[ground](zufall(500 + Object.keys(BOEDEN).indexOf(ground) * 13))
    return blatt(N, N, teile, { massstab: 1 })
}
