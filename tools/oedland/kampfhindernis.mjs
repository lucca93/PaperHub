// Obstacles of the battlefield: eleven things in four groups, each 168 × 210, foot flush at the bottom.
// Rule for the eye: full cover reaches the top edge of the image and fills the width. Half cover ends at half height. Gas cylinders stand as a bundle with a yellow sign, with air between them: danger, not cover.
import {
    BLICK, F, LICHT, blattwerk, blech, bodenschatten, brocken, dunkler, efeu, eckig, felsform, form, glatt, gras, haube, heller, huelle, kiste, klecks, kreisPfad, kristall, linie, linienzug, maleBrocken, misch, nieten, prisma,
    rohr, sack, sicht, strichlage, textur, umriss, voll, wandebene, warnstreifen, warnzeichen, wehe, zufall
} from "./kampfkoerper.mjs"
import { auto, waggon } from "./landschaft.mjs"

export const GRUPPEN = ["stadt", "natur", "werk", "eis"]
export const VOLL = ["mauer", "container", "saeule", "wrack"], HALB = ["kiste", "sandsack", "stamm", "fels", "maschine", "fass"], OFFEN = ["gasflasche"]

const S = sicht()
const SCHNEE = "#F8F7F0"
const boden = (pts, o) => bodenschatten(huelle(pts.map(([x, z]) => S.p(x, 0, z))), o)
const L2 = linienzug
const reihe = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("")
const GRUEN = [F.schilf, "#8E9A48", F.moos], TROCKEN = ["#D9C48A", F.schilf, F.oliv]
const buschel = (M, liste, farben = GRUEN) => liste.map(([x, y, s, saat]) => gras(M, x, y, s, { saat, n: 9, farben, tinte: 0.35, w: s * 0.09 })).join("")

// ---- Walls

// Jagged top edge made of steps: [[u, v], …] from right to left
function bruchkante(r, l, hoehen, rau = 0.05) {
    const p = [], n = hoehen.length
    for (let i = n - 1; i >= 0; i--) { const a = l * (i + 1) / n, b = l * i / n; p.push([a - (i < n - 1 ? r() * 0.05 : 0), hoehen[i] + r.um(rau)], [(a + b) / 2 + r.um(0.06), hoehen[i] + r.um(rau * 1.4)], [b + (i ? r() * 0.05 : 0), hoehen[i] + r.um(rau)]) }
    return p
}
const kanteBei = (prof, u) => { for (let i = 0; i + 1 < prof.length; i++) { const a = prof[i], b = prof[i + 1]; if (u <= a[0] && u >= b[0]) return a[0] === b[0] ? Math.min(a[1], b[1]) : b[1] + (a[1] - b[1]) * (u - b[0]) / (a[0] - b[0]) } return Math.min(...prof.map(p => p[1])) }

const MAUER = {
    stadt(r, M) {
        const l = 1.84, t = 0.4, E = wandebene(S, l, -8, { vor: 0.03 }), prof = bruchkante(r, l, [2.32, 2.38, 2.3, 2.02, 2.08, 1.78]), ziegel = "#B8694A", out = []
        out.push(prisma(M, E, [[0, 0], [l, 0], ...prof], t, ziegel, { w: 2.6, oben: "#C98A68", schmutz: 0.3 }))
        // Brick bond
        const fug = []; let d = "", hell = "", dun = ""
        for (let k = 0; k * 0.155 < 2.4; k++) { const v = k * 0.155; for (let u = k % 2 ? -0.16 : 0; u < l; u += 0.32) { const a = Math.max(0, u), b = Math.min(l, u + 0.32), o = Math.min(kanteBei(prof, a + 0.02), kanteBei(prof, b - 0.02), kanteBei(prof, (a + b) / 2)); if (v + 0.155 > o || b - a < 0.05) continue; const q = E.eck(a + 0.012, v + 0.012, b - a - 0.024, 0.131), z = r(); if (z < 0.2) hell += eckig(q); else if (z < 0.38) dun += eckig(q); fug.push([a, v, b]) } }
        out.push(form(hell, "#D58E68"), form(dun, "#8F4A36"))
        for (const [a, v, b] of fug) d += L2([E(a, v), E(b, v)]) + L2([E(b, v), E(b, v + 0.155)])
        out.push(linie(d, 1.3, F.tinte, 0.8))
        // Plaster, flaked off in slabs
        for (const [c, f] of [[[[0, 0], [0.98, 0], [1.02, 0.22], [0.86, 0.36], [0.92, 0.6], [0.74, 0.78], [0.78, 1.02], [0.52, 1.1], [0.42, 1.42], [0.22, 1.5], [0.18, 1.86], [0, 1.94]], 1], [[[1.3, 1.22], [1.52, 1.16], [1.7, 1.3], [1.66, 1.56], [1.44, 1.66], [1.26, 1.5]], 1], [[[0.72, 1.72], [0.98, 1.66], [1.06, 1.86], [0.9, 2.02], [0.7, 1.96]], 1]]) {
            const p = E.weg(c.map(([u, v]) => [u && u < l ? u + r.um(0.02) : u, v + (v ? r.um(0.02) : 0)])), sch = p.map(q => [q[0] + 2, q[1] + 3])
            out.push(voll(sch, F.tinte, 0.4), voll(p, "#E6D9BA", f), textur(p), textur(p, "schmutz", 0.5), strichlage(p, { winkel: 62, abstand: 8, w: 1.4, o: 0.4, ton: (x, y) => (y - 150) / 60 }), umriss(p, 1.9, F.tinte, { betont: 1.2 }))
        }
        // Poster of the institute: tower with a sound arc
        const q = E.weg([[0.26, 0.62], [0.68, 0.58], [0.71, 1.18], [0.5, 1.2], [0.28, 1.24]]), m = E(0.48, 0.8)
        out.push(voll(q, "#F6E9C4"), voll(E.weg([[0.26, 0.62], [0.68, 0.58], [0.685, 0.76], [0.265, 0.8]]), F.funke), umriss(q, 1.8), linie(L2([[m[0] - 5, m[1] - 1], [m[0], m[1] - 21], [m[0] + 5, m[1] - 1]]) + `M${m[0] - 9} ${m[1] - 15}q9 -12 18 0`, 2.1, F.rost))
        out.push(linie(L2([E(1.24, 0), E(1.3, 0.24), E(1.2, 0.5), E(1.31, 0.82), E(1.22, 1.1)]), 2))
        // Rebar and chunks
        const e = E(1.5, 2.05, 0.2); out.push(linie(`M${e[0]} ${e[1]}q3 -14 -2 -24M${e[0] + 9} ${e[1] + 2}q0 -10 8 -17`, 2.6, F.tinte), linie(`M${e[0]} ${e[1]}q3 -14 -2 -24`, 1, F.rosthell))
        for (const [x, z, a] of [[0.62, 0.02, 0.13], [0.84, 0.1, 0.1], [0.36, -0.03, 0.08]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + a, a, b: a * 1.2, c: a, n: 9 }), a > 0.12 ? "#D9CDB2" : ziegel, { w: 1.8, risse: 0 }).bild)
        return [boden([[-0.9, 0], [0.98, 0.1], [1, 0.9], [-0.6, 0.9]]), out]
    },
    natur(r, M) {
        const l = 1.86, t = 0.46, E = wandebene(S, l, -7, { vor: 0.03 }), out = [], hoehe = u => 2.2 - 0.34 * Math.pow(u / l, 2.2)
        const prof = Array.from({ length: 9 }, (_, i) => { const u = l * (1 - i / 8); return [u, hoehe(u)] })
        out.push(prisma(M, E, [[0, 0], [l, 0], ...prof], t, "#7C7768", { w: 2.6 }))
        // Dry stone wall: uneven, angular stones in slanted courses
        const lage = [0]; while (lage[lage.length - 1] < 2.2) lage.push(lage[lage.length - 1] + r.von(0.24, 0.44))
        const fuge = (k, u) => k ? lage[k] + 0.05 * Math.sin(u * 2.3 + k * 1.9) + 0.03 * Math.sin(u * 5.1 + k) : 0
        for (let k = 0; k + 1 < lage.length; k++) {
            let u = -r() * 0.3
            while (u < l - 0.02) {
                const b = r.von(0.24, 0.72), a0 = Math.max(0, u), b0 = Math.min(l, u + b), lo = [fuge(k, a0), fuge(k, b0)], hi = [Math.min(hoehe(a0), fuge(k + 1, a0)), Math.min(hoehe(b0), fuge(k + 1, b0))]; u += b
                if (b0 - a0 < 0.09 || hi[0] - lo[0] < 0.1 || hi[1] - lo[1] < 0.1) continue
                const q = 0.018, c = () => r.von(0.03, 0.11), s = r.um(0.05), p = [[a0 + q, lo[0] + c()], [a0 + c(), lo[0] + q], [b0 - c(), lo[1] + q], [b0 - q - Math.max(0, s), lo[1] + c()], [b0 - q, hi[1] - c()], [b0 - c(), hi[1] - q], [(a0 + b0) / 2 + r.um(0.06), Math.max(hi[0], hi[1]) - q - r() * 0.03], [a0 + c(), hi[0] - q], [a0 + q + Math.max(0, -s), hi[0] - c()]].map(v => E(...v))
                const f = r.aus(["#C9C0A8", "#B4AC96", "#D6CCB0", "#A8A590", "#C2B490", "#BDB6A2"]), m = E((a0 + b0) / 2, (lo[0] + hi[0]) / 2), br = (b0 - a0) * 84
                out.push(voll(p, f), textur(p), strichlage(p, { winkel: 60, abstand: 5.6, w: 1.4, o: 0.6, saat: Math.round(m[0] * 3 + m[1]), ton: (x, y) => (x - m[0]) / br + (y - m[1]) / 26 + 0.05 }), umriss(p, 1.8, F.tinte, { betont: 1.6 }), linie(L2([E(a0 + 0.055, lo[0] + (hi[0] - lo[0]) * 0.5), E(a0 + 0.065, hi[0] - 0.075), E(a0 + (b0 - a0) * 0.45, (hi[0] + hi[1]) / 2 - 0.055)]), 1.6, "#FFF6DC", 0.8))
            }
        }
        // Cushions of moss on the top, fern and ivy
        const m = []; for (let u = 0.05; u < l; u += 0.1) for (const q of [0.02, 0.24, 0.42]) if (r() < 0.82) { const p = E(u + r.um(0.04), hoehe(u) + 0.01, q); m.push([p[0], p[1] - 1, r.von(5.5, 10)]) }
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8E9A48", 0, 1.8))
        out.push(efeu(r, M, [E(1.62, 1.86, -0.03), E(1.5, 1.5), E(1.62, 1.1), E(1.46, 0.7), E(1.56, 0.36)], { R: 7.5, farbe: "#6C7E3C" }), efeu(r, M, [E(1.3, 1.98), E(1.22, 1.66), E(1.3, 1.36)], { R: 6.5, farbe: "#6C7E3C" }))
        out.vorn = (buschel(M, [[18, 206, 26, 3], [60, 207, 18, 5], [142, 206, 30, 8]]))
        return [boden([[-0.92, 0], [0.98, 0.1], [1, 0.95], [-0.6, 0.95]]), out]
    },
    werk(r, M) {
        const l = 1.86, t = 0.5, E = wandebene(S, l, -8, { vor: 0.02 }), out = [], beton = "#C9C9C0"
        const uv = [[0, 0], [l, 0], [l, 2.22], [l - 0.1, 2.32], [0.1, 2.32], [0, 2.22]]
        out.push(prisma(M, E, uv, t, beton, { w: 2.8, schmutz: 0.45, oben: "#DCDBD0" }))
        // Steel frame, warning stripes, recessed panels
        out.push(warnstreifen(E, 0.02, 1.94, l - 0.04, 0.22, { farbe: "#E8B83E", schritt: 0.15 }))
        for (const u of [0.14, 1.0]) { const p = E.eck(u, 0.66, 0.72, 1.12); out.push(voll(p, M.ton(beton, 0)), voll(E.eck(u + 0.05, 0.66, 0.67, 1.07), "#B9BAB2"), textur(p, "schmutz", 0.5), strichlage(E.eck(u, 0.66, 0.72, 1.12), { winkel: 62, abstand: 6, w: 1.4, o: 0.42, ton: (x, y) => (y - p[2][1]) / 110 }), umriss(p, 2)) }
        // Pipe across the front with clamps
        for (const [v, R, f] of [[0.38, 0.115, "#A8583A"], [0.64, 0.07, "#5E8B8C"]]) {
            const a = E(-0.02, v, -0.12), b = E(l + 0.02, v, -0.12), q = [[a[0], a[1] - R * 84], [b[0], b[1] - R * 84], [b[0], b[1] + R * 84], [a[0], a[1] + R * 84]], z = k => [[a[0], a[1] + R * 84 * k], [b[0], b[1] + R * 84 * k]]
            out.push(voll(q, M.ton(f, 0.3)), voll([z(-0.8)[0], z(-0.8)[1], z(-0.25)[1], z(-0.25)[0]], heller(f, 0.45)), voll([z(0.3)[0], z(0.3)[1], z(1)[1], z(1)[0]], M.ton(f, 0)), textur(q, "rost1"), umriss(q, 2.3))
            for (const u of [0.24, 0.98, 1.66]) { const s = E(u, v, -0.12), w = 4, k = [[s[0] - w, s[1] - R * 84 - 2.5], [s[0] + w, s[1] - R * 84 - 2.5], [s[0] + w, s[1] + R * 84 + 2.5], [s[0] - w, s[1] + R * 84 + 2.5]]; out.push(voll(k, F.stahl), umriss(k, 1.8), nieten([[s[0], s[1]]], 1.6)) }
        }
        // Lamp in the middle, sign, cracks
        const c = E(0.5, 1.4), g = E(1.36, 1.3); out.push(form(kreisPfad(c[0], c[1], 12), F.tinte), form(kreisPfad(c[0], c[1], 9.4), F.stahl), form(kreisPfad(c[0], c[1], 6.4), F.funkehell), linie(`M${c[0] - 12} ${c[1]}h24M${c[0]} ${c[1] - 12}v24`, 1.6), form(kreisPfad(c[0] - 2.6, c[1] - 2.6, 1.8), "#FFFFFF"))
        out.push(voll([[g[0] - 14, g[1] - 11], [g[0] + 14, g[1] - 9], [g[0] + 14, g[1] + 12], [g[0] - 14, g[1] + 10]], "#F3E9CC"), umriss([[g[0] - 14, g[1] - 11], [g[0] + 14, g[1] - 9], [g[0] + 14, g[1] + 12], [g[0] - 14, g[1] + 10]], 1.8), linie(`M${g[0] - 8} ${g[1] - 3}l5 5l5 -7M${g[0] + 5} ${g[1] - 2}h4M${g[0] + 5} ${g[1] + 3}h4`, 2, F.rot))
        out.push(nieten([0.08, 0.5, 0.94, 1.38, 1.78].map(u => E(u, 1.87)), 2), linie(L2([E(1.78, 1.86), E(1.7, 1.6), E(1.8, 1.4), E(1.74, 1.16)]) + L2([E(0.06, 0.16), E(0.2, 0.2)]), 1.7))
        for (const u of [0.5, 1.36]) { const p = E(u, 2.32, 0.25); out.push(linie(`M${p[0] - 7} ${p[1]}q0 -11 7 -11t7 11`, 5), linie(`M${p[0] - 7} ${p[1]}q0 -11 7 -11t7 11`, 1.8, F.stahlhell)) }
        return [boden([[-0.92, 0], [0.98, 0.1], [1, 0.95], [-0.6, 0.95]]), out]
    },
    eis(r, M) {
        const l = 1.86, t = 0.5, E = wandebene(S, l, -8, { vor: 0.05 }), out = [], stufen = [1.98, 1.98, 2.12, 2.12, 1.76, 1.76], n = stufen.length
        const prof = []; for (let i = n - 1; i >= 0; i--) prof.push([l * (i + 1) / n, stufen[i]], [l * i / n, stufen[i]])
        out.push(prisma(M, E, [[0, 0], [l, 0], ...prof], t, "#A9C4CC", { w: 2.8, oben: SCHNEE }))
        // Blocks of ice and frozen stone
        let k = 0; for (let v = 0; v < 2.1; v += 0.42, k++) for (let u = k % 2 ? -0.31 : 0; u < l; u += 0.62) {
            const a = Math.max(0, u), b = Math.min(l, u + 0.62), o = Math.min(v + 0.42, kanteBei(prof, a + 0.02), kanteBei(prof, b - 0.02)); if (o - v < 0.1 || b - a < 0.08) continue
            const p = E.weg([[a + 0.02, v + 0.02], [b - 0.02, v + 0.02], [b - 0.02, o - 0.02], [a + 0.02, o - 0.02]]), c = r.aus(["#C6DDE0", "#B4D0D8", "#D6E7E6", "#A6C5D0", "#BFD2D2"]), m = E((a + b) / 2, (v + o) / 2)
            out.push(voll(p, c), textur(p, "wash", 0.7), strichlage(p, { winkel: 60, abstand: 6, w: 1.4, farbe: "#33566B", o: 0.6, saat: Math.round(m[0] + m[1] * 7), ton: (x, y) => ((x - m[0]) + (y - m[1])) / 44 + 0.12 }), umriss(p, 1.9, F.tinte, { betont: 1.3 }), linie(L2([E(a + 0.06, o - 0.16), E(a + 0.06, o - 0.07), E(a + 0.2, o - 0.07)]), 2, "#FFFFFF"))
            if (r() < 0.5) { const q = [E(a + (b - a) * r.von(0.4, 0.7), o - 0.06)]; for (let i = 0; i < 3; i++) q.push([q[i][0] + r.um(8), q[i][1] + r.von(4, 9)]); out.push(linie(L2(q), 1.4, "#EFFAFA"), linie(L2(q.map(z => [z[0] + 1.6, z[1] + 0.6])), 1.1, "#33566B")) }
        }
        for (const [a, b, h] of [[0, 2, 1.98], [2, 4, 2.12], [4, 6, 1.76]].sort((x, y) => x[2] - y[2])) out.push(haube(r, [E(l * a / n, h), E(l * b / n, h), E(l * b / n, h, t), E(l * a / n, h, t)], 9, { zapfen: 0.62 }))
        return [boden([[-0.92, 0], [0.98, 0.1], [1, 0.95], [-0.6, 0.95]]), out, wehe(r, 0, 112, 207, 24) + wehe(r, 88, 167, 208, 15)]
    }
}

// ---- Containers

// Freight container: tuer = side with the double door (0 front), the other visible side is corrugated
function behaelter(r, M, { b, t, h, dreh, farbe, tuer = 0, rost = 0.4, zeichen = null, x = 0, beulen = 1, decke = farbe }) {
    return kiste(S, M, { x, b, h, t, dreh, farbe, deckel: decke, rost, w: 2.8, vor: 0.02, auf(E, i, [L, H]) {
        const out = []; let d = "", fein = ""
        if (i === 4) { for (let u = 0.12; u < L - 0.05; u += 0.15) fein += L2([E(u, 0.06), E(u, H - 0.06)]); return linie(fein, 1.3, F.tinte, 0.5) }
        const hell = M.hell(E.n), dun = [], li = []
        if (i !== tuer) {
            // Corrugated iron
            const n = Math.round((L - 0.16) / 0.17), s = (L - 0.16) / n
            for (let k = 0; k < n; k++) { const u = 0.08 + k * s; dun.push(E.eck(u + s * 0.55, 0.14, s * 0.3, H - 0.28)); li.push(E.eck(u + s * 0.12, 0.14, s * 0.2, H - 0.28)); d += L2([E(u + s * 0.5, 0.14), E(u + s * 0.5, H - 0.14)]) }
            out.push(voll(dun, M.ton(dunkler(farbe, 0.3), 0), 0.8), hell > 0 ? voll(li, heller(farbe, 0.35), 0.55) : "", linie(d, 1.4, F.tinte, 0.85))
            if (beulen) { const m = E(L * 0.6, H * 0.4); out.push(linie(`M${m[0] - 9} ${m[1] - 6}q9 8 4 17M${m[0] - 2} ${m[1] - 9}q8 5 7 14`, 1.6)) }
            if (zeichen) out.push(zeichen(E, L, H))
        } else {
            // Double door with locking rods
            for (const u of [0.07, L / 2 + 0.015]) { const w = L / 2 - 0.085, p = E.eck(u, 0.12, w, H - 0.24); out.push(umriss(p, 2), voll(E.eck(u + 0.05, H * 0.55, w - 0.1, H * 0.33), M.ton(dunkler(farbe, 0.14), hell)), voll(E.eck(u + 0.05, 0.2, w - 0.1, H * 0.29), M.ton(dunkler(farbe, 0.14), hell)), umriss(E.eck(u + 0.05, H * 0.55, w - 0.1, H * 0.33), 1.5), umriss(E.eck(u + 0.05, 0.2, w - 0.1, H * 0.29), 1.5))
                for (const a of [0.3, 0.72]) { const x0 = u + w * a, g = E.eck(x0 - 0.018, 0.05, 0.036, H - 0.1, -0.03); out.push(linie(L2([E(x0, 0.05, -0.03), E(x0, H - 0.05, -0.03)]), 5), linie(L2([E(x0, 0.06, -0.03), E(x0, H - 0.06, -0.03)]), 2.2, F.stahlhell)); const q = E(x0, H * 0.46, -0.04); out.push(linie(`M${q[0] - 1} ${q[1]}l9 3`, 4.4), linie(`M${q[0] - 1} ${q[1]}l9 3`, 1.6, F.stahlhell)); void g } }
        }
        // Frame and corner fittings
        out.push(voll([E.eck(0, 0, L, 0.1), E.eck(0, H - 0.1, L, 0.1)], M.ton(heller(farbe, 0.08), hell)), umriss(E.eck(0, 0, L, 0.1), 1.8), umriss(E.eck(0, H - 0.1, L, 0.1), 1.8))
        for (const [u, v] of [[0, 0], [L - 0.14, 0], [0, H - 0.12], [L - 0.14, H - 0.12]]) { const p = E.eck(u, v, 0.14, 0.12, -0.01); out.push(voll(p, M.ton(F.stahl, hell)), umriss(p, 1.7), form(kreisPfad(...E(u + 0.07, v + 0.06), 2, 1.6), F.tinte)) }
        return out.join("")
    } })
}
const CONTAINER = {
    stadt(r, M) {
        const out = [behaelter(r, M, { b: 1.3, t: 1.16, h: 1.74, dreh: -32, farbe: "#B9553A", tuer: 0, rost: 0.35, x: -0.02 })]
        // Pallet, tyres and roof hatch
        out.push(kiste(S, M, { x: 0.06, y: 1.75, vor: 0.66, b: 0.62, h: 0.1, t: 0.52, dreh: -32, farbe: "#C2985E", w: 2.2, auf: (E, i, [L, H]) => i === 4 ? linie([1, 2, 3, 4].map(k => L2([E(L * k / 5, 0), E(L * k / 5, H)])).join(""), 2) : "" }))
        const q = S.p(-0.34, 1.76, 0.78); for (const k of [0, 1]) out.push(form(kreisPfad(q[0], q[1] - k * 7 + 1, 17, 11), F.tinte), form(kreisPfad(q[0], q[1] - k * 7 - 2, 15.6, 9.8), "#655E57")); out.push(form(kreisPfad(q[0], q[1] - 9, 7, 4.2), F.tinte), linie(`M${q[0] - 11} ${q[1] - 12}q5 -6 13 -5`, 1.7, "#D9CDB2"))
        return [boden([[-0.86, 0.6], [-0.3, 0], [0.4, 0.05], [1, 0.8], [0.7, 1.5], [0, 1.5]]), out, buschel(M, [[20, 178, 18, 4], [148, 170, 20, 6]], TROCKEN)]
    },
    natur(r, M) {
        const out = [behaelter(r, M, { b: 1.16, t: 1.3, h: 1.74, dreh: 33, farbe: "#7F9058", tuer: 0, rost: 0.62, x: 0.02 })], m = []
        for (let i = 0; i < 46; i++) { const a = r(), b = r(), g = 33 * Math.PI / 180, x = (a - 0.5) * 1.16, z = (b - 0.5) * 1.3, p = S.p(0.02 + x * Math.cos(g) - z * Math.sin(g), 1.76, 0.88 + x * Math.sin(g) + z * Math.cos(g)); if (b > 0.42 || a < 0.3) m.push([p[0], p[1] - 2, r.von(6, 12)]) }
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8A9848", 0, 1.8))
        const kr = [[24, 52], [20, 84], [30, 112], [22, 140], [28, 164]], k2 = [[52, 62], [57, 92], [48, 118], [56, 146]], k3 = [[128, 50], [134, 80], [126, 104]]
        out.push(efeu(r, M, kr, { R: 8, farbe: "#6E8040" }), efeu(r, M, k2, { R: 7, farbe: "#7C8C46" }), efeu(r, M, k3, { R: 7, farbe: "#6E8040" }), buschel(M, [[12, 184, 30, 3], [36, 202, 26, 5], [118, 204, 24, 7], [156, 184, 32, 8]]))
        return [boden([[-0.95, 0.7], [-0.4, 0], [0.4, 0], [1, 0.7], [0.8, 1.6], [-0.2, 1.6]]), out]
    },
    werk(r, M) {
        const zeichen = (E, L, H) => {
            const p = E.eck(L * 0.1, H * 0.46, 0.5, 0.52), c = E(L * 0.1 + 0.25, H * 0.46 + 0.26), o = [voll(p, "#F2EAD0"), umriss(p, 1.8), linie(`M${c[0] - 12} ${c[1] + 8}a13 13 0 0 1 24 0M${c[0] - 7} ${c[1] + 8}a7.5 7.5 0 0 1 14 0`, 3, F.funke), form(kreisPfad(c[0], c[1] + 7, 2.8), F.tinte), linie(L2([[c[0], c[1] + 6], [c[0], c[1] - 14]]), 2.4)]
            return o.join("") + warnstreifen(E, L * 0.52, 0.12, L * 0.44, 0.17, { farbe: "#E8B83E", schritt: 0.12 })
        }
        const out = [behaelter(r, M, { b: 1.62, t: 0.86, h: 2.0, dreh: -14, farbe: "#6F98A2", tuer: 1, rost: 0.2, zeichen, decke: "#93B2B6" })]
        // Vent on the roof
        out.push(kiste(S, M, { x: -0.22, y: 2.0, vor: 0.5, b: 0.5, h: 0.12, t: 0.34, dreh: -14, farbe: F.stahl, w: 2.2, auf: (E, i, [L, H]) => { if (i !== 4) return ""; const c = E(L / 2, H / 2); return form(kreisPfad(c[0], c[1], 11, 7), F.tinte) + reihe(6, k => { const g = k / 6 * 6.283; return linie(L2([c, [c[0] + Math.cos(g) * 10, c[1] + Math.sin(g) * 6]]), 1.6, F.stahlhell) }) } }))
        return [boden([[-0.85, 0.4], [0.6, 0], [1, 0.4], [1, 1.3], [-0.5, 1.4]]), out]
    },
    eis(r, M) {
        const b = 1.3, t = 1.14, h = 1.66, dreh = -31, g = dreh * Math.PI / 180, z0 = (b * Math.sin(-g) + t * Math.cos(g)) / 2 + 0.02, P = (x, z) => S.p(-0.02 + x * Math.cos(g) - z * Math.sin(g), h, z0 + x * Math.sin(g) + z * Math.cos(g))
        const out = [behaelter(r, M, { b, t, h, dreh, farbe: "#8FB4C4", tuer: 0, rost: 0.2, x: -0.02 }), haube(r, [P(-b / 2, -t / 2), P(b / 2, -t / 2), P(b / 2, t / 2), P(-b / 2, t / 2)], 10, { zapfen: 0.55 })]
        return [boden([[-0.86, 0.6], [-0.3, 0], [0.4, 0.05], [1, 0.8], [0.7, 1.5], [0, 1.5]]), out, wehe(r, 0, 84, 196, 24) + wehe(r, 56, 167, 208, 26)]
    }
}

// ---- Pillars

const SAEULE = {
    stadt(r, M) {
        const out = [], beton = "#CFC5AC"
        out.push(kiste(S, M, { b: 1.16, h: 0.26, t: 1.0, dreh: -18, farbe: "#BDB39C", w: 2.6, schmutz: 0.5 }))
        const E = wandebene(S, 0.86, -18, { vor: 0.16, x: -0.02 }), prof = [[0.86, 1.9], [0.7, 1.98], [0.62, 1.88], [0.44, 2.06], [0.3, 2.0], [0.16, 2.14], [0, 2.08]]
        out.push(prisma(M, E, [[0, 0.26], [0.86, 0.26], ...prof], 0.74, beton, { w: 2.8, schmutz: 0.5, oben: "#E2D8BF" }))
        // Fluting, chipped corner with rebar
        for (const u of [0.16, 0.37, 0.58]) { const p = E.eck(u, 0.62, 0.1, 1.22); out.push(voll(p, M.ton(beton, 0)), voll(E.eck(u + 0.055, 0.62, 0.045, 1.2), heller(beton, 0.35)), umriss(p, 1.6)) }
        out.push(voll(E.eck(-0.02, 0.44, 0.9, 0.12, -0.03), heller(beton, 0.15)), umriss(E.eck(-0.02, 0.44, 0.9, 0.12, -0.03), 2))
        const b = E.weg([[0.86, 0.9], [0.86, 1.62], [0.74, 1.56], [0.7, 1.34], [0.6, 1.24], [0.68, 1.02], [0.76, 0.94]]); out.push(voll(b, "#8C8371"), strichlage(b, { winkel: 60, abstand: 5, w: 1.4, o: 0.6 }), umriss(b, 2), linie(L2([E(0.78, 0.94), E(0.79, 1.58)]), 4.4), linie(L2([E(0.78, 0.96), E(0.79, 1.56)]), 2, F.rosthell), linie(L2([E(0.66, 1.2), E(0.86, 1.18)]) + L2([E(0.7, 1.4), E(0.86, 1.38)]), 2.4, F.rost))
        for (const [u, x, y] of [[0.2, -4, -22], [0.42, 3, -26], [0.62, 10, -20]]) { const p = E(u, 1.96, 0.3); out.push(linie(`M${p[0]} ${p[1]}q${x * 0.2} ${y * 0.6} ${x} ${y}`, 4), linie(`M${p[0]} ${p[1]}q${x * 0.2} ${y * 0.6} ${x} ${y}`, 1.6, F.rosthell)) }
        // Band of red cloth: someone has been here
        const s = E.weg([[-0.01, 1.62], [0.87, 1.5], [0.87, 1.38], [-0.01, 1.5]]); out.push(voll(s, "#C2492F"), textur(s), umriss(s, 2), voll([E(0.3, 1.5), E(0.42, 1.48), E(0.44, 1.2), E(0.36, 1.26), E(0.28, 1.18)], "#C2492F"), umriss([E(0.3, 1.5), E(0.42, 1.48), E(0.44, 1.2), E(0.36, 1.26), E(0.28, 1.18)], 2))
        for (const [x, z, a] of [[-0.72, 0.08, 0.15], [0.74, 0.12, 0.18], [0.5, -0.02, 0.1], [-0.5, 0, 0.09]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + a, a, b: a * 1.2, c: a, n: 9 }), "#D3C8AE", { w: 1.9, risse: 0 }).bild)
        return [boden([[-0.8, 0.1], [0.5, 0], [1, 0.5], [1, 1.3], [-0.4, 1.3]]), out]
    },
    natur(r, M) {
        // Old bridge pier: drums of stone, a garden has settled on top
        const out = [], T = (y0, y1, x, R0, R1, f, mehr = {}) => rohr(S, M, [x, y0, 0.66], [x, y1, 0.66], R0, R1, { farbe: f, w: 2.6, schmutz: 0.5, n: 26, ...mehr })
        out.push(T(0, 0.16, 0, 0.74, 0.72, "#A9A28C"), T(0.16, 0.32, 0, 0.66, 0.6, "#BDB59C"))
        const lagen = [[0.32, 0.84, 0, "#CBC2A6"], [0.84, 1.32, 0.05, "#BBB297"], [1.32, 1.78, -0.02, "#CFC6AA"]]
        for (const [a, b, x, f] of lagen) {
            out.push(T(a, b, x, 0.56, 0.55, f)); let d = ""
            // Fluting and knocked-off edges
            for (let i = -4; i <= 4; i++) { const g = i / 4.6 * 1.45, p = S.p(x + Math.sin(g) * 0.55, a + 0.05, 0.66 - Math.cos(g) * 0.55), q = S.p(x + Math.sin(g) * 0.55, b - 0.05, 0.66 - Math.cos(g) * 0.55); d += L2([p, q]) }
            out.push(linie(d, 1.5, F.tinte, 0.6)); const k = S.p(x + r.von(-0.3, 0.2), b, 0.14), s = [[k[0] - 11, k[1] - 1], [k[0] + 9, k[1] - 1], [k[0] + 4, k[1] + 7], [k[0] - 5, k[1] + 9]]; out.push(voll(s, "#7E7764"), umriss(s, 1.8))
        }
        out.push(T(1.78, 1.92, 0, 0.64, 0.7, "#D2C9AD"))
        // Ivy winds diagonally around it
        out.push(efeu(r, M, [[38, 74], [52, 92], [74, 104], [98, 110], [122, 108]], { R: 8, farbe: "#7C8C46" }), efeu(r, M, [[126, 128], [108, 146], [84, 154], [60, 152], [40, 144]], { R: 8, farbe: "#6E8040" }), efeu(r, M, [[44, 162], [60, 178], [86, 188]], { R: 7, farbe: "#6E8040" }))
        const m = []; for (let i = 0; i < 40; i++) { const g = r() * 6.3, k = Math.sqrt(r()); m.push([84 + Math.cos(g) * 52 * k, 33 + Math.sin(g) * 21 * k - (1 - k) * 7, r.von(8, 14)]) }
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8A9A4A", 0, 2), efeu(r, M, [[48, 50], [40, 72], [46, 96]], { R: 7, farbe: "#7C8C46" }), efeu(r, M, [[126, 46], [130, 70]], { R: 7, farbe: "#6E8040" }))
        for (const [x, z, a] of [[0.76, 0.06, 0.16], [-0.8, 0.12, 0.13]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + a, a, b: a * 1.2, c: a, n: 9 }), "#CBC2A6", { w: 1.9, risse: 0, moos: 0.4 }).bild)
        out.vorn = (buschel(M, [[22, 206, 28, 3], [58, 208, 18, 4], [128, 207, 26, 9]]))
        return [boden([[-0.8, 0.3], [0, 0.02], [0.8, 0.1], [1, 0.8], [0.6, 1.4], [-0.5, 1.3]]), out]
    },
    werk(r, M) {
        const out = [], stahl = "#8FA3A8"
        out.push(kiste(S, M, { b: 1.3, h: 0.24, t: 1.0, dreh: -16, farbe: "#C2C2B8", w: 2.6, schmutz: 0.5 }))
        out.push(kiste(S, M, { b: 1.04, h: 0.07, t: 0.78, y: 0.24, vor: 0.13, dreh: -16, farbe: "#70828A", w: 2.4, auf: (E, i, [L, H]) => i === 4 ? nieten([[0.09, 0.09], [L - 0.09, 0.09]].map(q => E(...q)), 2.6) : "" }))
        // I-beam column: rear flange, web, front flange
        const E = wandebene(S, 1.0, -16, { vor: 0.16, x: -0.02 }), v0 = 0.31, h = 1.8, L0 = 1.0
        out.push(prisma(M, (() => { const G = (a, b, t = 0) => E(a, b, t + 0.5); return Object.assign(G, { n: E.n, u: E.u, v: E.v, weg: (p, t = 0) => p.map(q => E(q[0], q[1], t + 0.5)) }) })(), [[0, v0], [L0, v0], [L0, v0 + h], [0, v0 + h]], 0.1, stahl, { w: 2.4 }))
        out.push(prisma(M, (() => { const G = (a, b, t = 0) => E(a, b, t + 0.1); return Object.assign(G, { n: E.n, u: E.u, v: E.v, weg: (p, t = 0) => p.map(q => E(q[0], q[1], t + 0.1)) }) })(), [[0.44, v0], [0.56, v0], [0.56, v0 + h], [0.44, v0 + h]], 0.4, stahl, { w: 2.2 }))
        out.push(prisma(M, E, [[0, v0], [L0, v0], [L0, v0 + h], [0, v0 + h]], 0.11, stahl, { w: 2.8, rost: 0.45, hell: 0.3 }))
        out.push(warnstreifen(E, 0, 0.5, L0, 0.42, { farbe: "#E8B83E", schritt: 0.15 }))
        out.push(nieten([0.4, 1.02, 1.16, 1.3, 1.44, 1.58, 1.72, 1.85].flatMap(v => [E(0.08, v), E(L0 - 0.08, v)]), 2.2))
        const k = E.eck(0.17, 1.0, 0.66, 0.84, -0.02); out.push(voll(k, M.ton(stahl, 0.5)), umriss(k, 2))
        // Distribution box with cables
        const c = E.eck(0.27, 1.14, 0.46, 0.5, -0.08), K = (u, v) => E(u, v, -0.08); out.push(voll(c.map(q => [q[0] + 3, q[1] + 3]), F.tinte, 0.55), voll(c, "#E2DCC4"), textur(c), umriss(c, 2.2), linie(L2([K(0.35, 1.52), K(0.6, 1.52)]), 2.4)); for (const [u, f] of [[0.39, F.funkehell], [0.59, F.rosthell]]) out.push(form(kreisPfad(...K(u, 1.29), 4.4), F.tinte), form(kreisPfad(...K(u, 1.29), 2.7), f))
        const a = K(0.38, 1.14), b = K(0.5, 1.14), o = K(0.5, 1.64), kabel = (d, f) => out.push(linie(d, 6), linie(d, 2.8, f)); kabel(`M${a[0]} ${a[1]}C${a[0] - 2} ${a[1] + 34} ${a[0] - 30} ${a[1] + 44} ${a[0] - 44} 200`, "#C2492F"); kabel(`M${b[0]} ${b[1]}C${b[0] + 4} ${b[1] + 50} ${b[0] + 40} ${b[1] + 50} ${b[0] + 54} 197`, F.funke); kabel(`M${o[0]} ${o[1]}C${o[0] + 2} ${o[1] - 14} ${o[0] + 10} ${o[1] - 14} ${o[0] + 12} ${o[1] - 34}`, "#C9A25A")
        return [boden([[-0.8, 0.2], [0.5, 0], [1, 0.4], [1, 1.2], [-0.4, 1.3]]), out]
    },
    eis(r, M) {
        const out = [], liste = [[-0.3, 0.86, -0.2, 0.2, 1.72], [0.34, 0.92, 0.16, 0.22, 1.86], [0.02, 0.72, 0.02, 0.31, 2.36], [-0.5, 0.5, -0.36, 0.17, 1.24], [0.56, 0.5, 0.34, 0.18, 1.3], [-0.2, 0.36, -0.12, 0.17, 1.12], [0.26, 0.3, 0.12, 0.19, 1.0], [0.02, 0.14, 0.02, 0.12, 0.6]]
        liste.forEach(([x, z, n, R, l], i) => out.push(kristall(S, M, [x, 0, z], [n, 1, -0.03], R, l, { farbe: i % 3 === 1 ? "#8FC4D2" : "#A4D6CF", spitze: 0.2 + r() * 0.1, saat: i + 3, w: 2.3 })))
        for (const [x, z, a] of [[-0.66, 0.16, 0.16], [0.7, 0.2, 0.18], [0.44, 0.0, 0.12], [-0.36, 0.02, 0.12]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + a, a, b: a * 1.3, c: a, n: 9 }), "#C4D6DA", { w: 1.9, risse: 0 }).bild)
        return [boden([[-0.9, 0.3], [-0.2, 0], [0.8, 0.1], [1, 0.8], [0.5, 1.3], [-0.6, 1.2]]), out, wehe(r, 2, 76, 208, 15) + wehe(r, 84, 164, 208, 14)]
    }
}

// ---- Wrecks

// Vehicle placed across the view. P(a, y, q) gives points in space on the car: a lengthwise, q crosswise
const ohneSchatten = svg => svg.replace(/^<path[^>]*opacity="0\.5\d*"\/>/, "")
function wagen(M, art, farbe, dreh, saat, { cx = 84, fuss = 198, s = 61, ...rest } = {}) {
    const T = sicht(cx, fuss, s), g = dreh * Math.PI / 180, P = (a, y, q) => [a * Math.cos(g) - q * Math.sin(g), y, 1.7 + a * Math.sin(g) + q * Math.cos(g)]
    return { T, P, B: (a, y, q) => T.p(...P(a, y, q)), bild: ohneSchatten(auto(T, M, { x: 0, z: 1.7, dreh, art, farbe, saat, w: 2.9, raeder: 0.75, ...rest })), kiste: (a, q, y, b, h, t, f, w = 2.3) => kisteAn(T, M, P(a, y, q), b, h, t, dreh, f, w) }
}
const WAGENBODEN = [[-0.92, 0.02], [0.8, 0], [1, 0.5], [1, 1.9], [-0.6, 2.2]]
const WRACK = {
    stadt(r, M) {
        const W = wagen(M, "limousine", "#C0654A", 78, 3, { rost: 0.4 }), B = W.B, out = [W.bild]
        // Luggage on the roof: mattress, crates, tyre, tied up
        out.push(W.kiste(-0.3, 0, 1.44, 1.3, 0.2, 1.26, "#EADBB2"), W.kiste(-0.12, 0.26, 1.64, 0.66, 0.42, 0.56, "#8FA06A"), W.kiste(-0.3, -0.34, 1.64, 0.56, 0.3, 0.5, "#C2915A"))
        const rad = B(-0.62, 1.7, 0.28); out.push(form(kreisPfad(rad[0], rad[1] + 1, 17, 11), F.tinte), form(kreisPfad(rad[0], rad[1] - 3, 16, 10), "#5F5953"), form(kreisPfad(rad[0], rad[1] - 3, 7, 4.2), F.tinte), linie(`M${rad[0] - 12} ${rad[1] - 6}q5 -6 13 -6`, 1.7, "#D9CDB2"))
        for (const q of [-0.5, 0.5]) { const a = B(-0.94, 1.44, q), b = B(-0.94, 1.66, q); out.push(linie(L2([a, b]), 2.2)) }
        return [boden(WAGENBODEN), out, buschel(M, [[10, 200, 18, 3], [158, 190, 20, 5]], TROCKEN)]
    },
    natur(r, M) {
        const W = wagen(M, "kombi", "#93A6A4", -74, 5, { rost: 0.62, raeder: 0.2, s: 58, fuss: 197 }), B = W.B, out = [W.bild], m = [], k = []
        // Leaves on the roof, a young birch grows through the engine bay
        for (let i = 0; i < 30; i++) { const q = r.um(0.72), p = B(r.von(-1.9, 0.1 - Math.abs(q) * 0.7), 1.5, q); m.push([p[0], Math.max(16, p[1] - 2), r.von(7, 12)]) }
        for (const [a, y, q] of [[1.0, 1.0, 0.5], [1.7, 0.92, 0.5], [1.9, 0.9, 0.1]]) for (let i = 0; i < 3; i++) { const p = B(a, y, q); m.push([p[0] + r.um(7), p[1] + r.um(4), r.von(5, 8)]) }
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8A9848", 0, 1.9))
        const f = B(1.34, 0.94, -0.42), loch = Array.from({ length: 9 }, (_, i) => { const g = i / 9 * 6.283; return [f[0] + Math.cos(g) * 13 * r.von(0.8, 1.2), f[1] + 1 + Math.sin(g) * 6.5 * r.von(0.8, 1.2)] }), st = glatt([[f[0], f[1] + 2], [f[0] + 3, f[1] - 22], [f[0] - 2, f[1] - 44], [f[0] + 5, f[1] - 62]], false, 4)
        out.push(voll(loch, "#2A2826"), umriss(loch, 2), linie(eckig(st, false), 9.4), linie(eckig(st, false), 5.6, "#F1EBD8"), linie([8, 19, 30, 40].map(v => L2([[f[0], f[1] - v], [f[0] + 4, f[1] - v + 1]])).join(""), 1.9))
        for (let i = 0; i < 30; i++) { const g = r() * 6.3, q = Math.sqrt(r()); k.push([f[0] + 4 + Math.cos(g) * 30 * q, f[1] - 66 + Math.sin(g) * 25 * q, r.von(7, 11)]) }
        out.push(blattwerk(r, k.sort((a, b) => a[1] - b[1]), M, "#A9B45A", 0, 2))
        return [boden(WAGENBODEN), out, buschel(M, [[12, 204, 28, 3], [58, 208, 22, 5], [100, 208, 20, 6], [156, 204, 28, 8]])]
    },
    werk(r, M) {
        const T = sicht(84, 200, 38.4), out = [ohneSchatten(waggon(T, M, { x: 0.02, z: 1.62, dreh: 62, l: 3.5, b: 2.5, h: 2.05, farbe: "#B9674A", tuer: "offen", saat: 6, w: 2.8, rost: 0.35, schienenhoehe: 0.1 }))]
        // Hole in the roof, a board over it
        const p = glatt([[88, 40], [106, 32], [119, 43], [108, 58], [94, 55]], true, 5).map((q, i) => i % 3 ? q : [q[0] + r.um(5), q[1] + r.um(4)]), b = [[82, 50], [124, 35], [126, 41], [84, 57]]; out.push(voll(p, "#2C2A2C"), umriss(p, 2.2), voll(b, "#D0A062"), umriss(b, 1.9))
        return [boden([[-0.92, 0.3], [0, 0], [1, 0.6], [1, 1.7], [-0.4, 1.9]]), out, buschel(M, [[14, 204, 20, 3], [154, 196, 22, 5]], TROCKEN)]
    },
    eis(r, M) {
        const W = wagen(M, "kombi", "#7FA6B4", 76, 8, { rost: 0.25, s: 60, fuss: 197 }), B = W.B, feld = (a0, a1, q, y0, y1) => [B(a0, y0, q), B(a0, y0, -q), B(a1, y1, -q), B(a1, y1, q)]
        const out = [haube(r, feld(1.06, 1.96, 0.74, 1.02, 0.94), 7), W.bild]
        out.push(haube(r, feld(-1.86, 0.3, 0.68, 1.5, 1.54), 10, { zapfen: 0.6 }))
        // Drag mark across the snow on the roof: someone climbed up here
        const a = B(-1.5, 1.6, 0.34), b = B(-0.9, 1.6, 0.1), c = B(-0.3, 1.6, 0.26); for (const q of [a, b, c]) out.push(form(kreisPfad(q[0], q[1], 7, 4.2), "#9DB9C8"), linie(`M${q[0] - 7} ${q[1]}q3 -5 9 -4`, 1.7, "#3C5A6C"))
        return [boden(WAGENBODEN), out, wehe(r, 0, 74, 206, 24) + wehe(r, 62, 138, 208, 13) + wehe(r, 128, 167, 204, 22)]
    }
}
// Block with the centre of its bottom at p (point in space), same rotation as the vehicle
function kisteAn(T, M, p, b, h, t, dreh, farbe, w) { const g = Math.abs(dreh) * Math.PI / 180; return kiste(T, M, { x: p[0], y: p[1], vor: p[2] - (b * Math.sin(g) + t * Math.cos(g)) / 2, b, h, t, dreh, farbe, w }) }

// ---- Crates

function bretterkiste(r, M, { x, y = 0, vor, b, h, t, dreh, farbe, moos = 0, kreuz = true, zeichen = null, fehlt = -1 }) {
    return kiste(S, M, { x, y, vor, b, h, t, dreh, farbe, w: 2.7, deckel: heller(farbe, 0.12), auf(E, i, [L, H]) {
        const out = []; let d = "", korn = ""
        if (i === 4) { const n = Math.max(3, Math.round(H / 0.17)); for (let k = 1; k < n; k++) d += L2([E(0, H * k / n), E(L, H * k / n)]); for (let k = 0; k < n * 2; k++) { const v = H * r(), u = L * r() * 0.6; korn += L2([E(u, v), E(u + L * r.von(0.1, 0.35), v)]) } out.push(linie(korn, 1, F.tinte, 0.5), linie(d, 1.7), nieten([[0.06, 0.06], [L - 0.06, 0.06], [0.06, H - 0.06], [L - 0.06, H - 0.06]].map(q => E(...q)), 1.5)); return out.join("") }
        const n = Math.max(3, Math.round(H / 0.19)), hell = M.hell(E.n)
        for (let k = 0; k < n; k++) { const p = E.eck(0, H * k / n, L, H / n); if (k === fehlt && i === 0) out.push(voll(E.eck(0.12, H * k / n + 0.01, L * 0.56, H / n - 0.02), "#33291F")); else if (r() < 0.4) out.push(voll(p, r() < 0.5 ? "#FFE9BE" : "#4A3424", 0.16)); if (k) d += L2([p[0], p[1]]); for (let m = 0; m < 3; m++) { const v = H * (k + r.von(0.25, 0.8)) / n, u = L * r() * 0.6; korn += L2([E(u, v), E(u + L * r.von(0.12, 0.35), v + r.um(0.01))]) } }
        out.push(linie(korn, 1, F.tinte, 0.55), linie(d, 1.7))
        const leiste = (p) => { out.push(voll(p.map(q => [q[0] + 1.4, q[1] + 2]), F.tinte, 0.45), voll(p, M.ton(heller(farbe, 0.16), hell)), textur(p), umriss(p, 2)) }
        if (kreuz && i === 0) leiste([E(0.1, 0.12), E(0.22, 0.06), E(L - 0.1, H - 0.12), E(L - 0.22, H - 0.06)])
        for (const u of [0, L - 0.13]) leiste(E.eck(u, 0, 0.13, H, -0.015))
        leiste(E.eck(0, H - 0.12, L, 0.12, -0.02)); leiste(E.eck(0, 0, L, 0.11, -0.02))
        out.push(nieten([[0.065, 0.055], [L - 0.065, 0.055], [0.065, H - 0.06], [L - 0.065, H - 0.06]].map(q => E(q[0], q[1], -0.02)), 1.7))
        if (zeichen && i === 0) out.push(zeichen(E, L, H))
        void moos
        return out.join("")
    } })
}
const KISTE = {
    stadt(r, M) {
        const out = [bretterkiste(r, M, { x: -0.2, vor: 0.16, b: 1.14, h: 0.82, t: 0.7, dreh: -13, farbe: "#C69558", fehlt: 2 }), bretterkiste(r, M, { x: 0.58, vor: 0, b: 0.58, h: 0.46, t: 0.5, dreh: 16, farbe: "#B5824C", kreuz: false })]
        const p = S.p(-0.36, 0.82, 0.72); out.push(linie(`M${p[0] - 15} ${p[1]}q4 -14 18 -13t18 12`, 5), linie(`M${p[0] - 15} ${p[1]}q4 -14 18 -13t18 12`, 2.2, "#E3D2A4"))
        return [boden([[-0.8, 0.2], [0.8, 0], [1, 0.4], [0.7, 1.1], [-0.6, 1.1]]), out]
    },
    natur(r, M) {
        const out = [bretterkiste(r, M, { x: 0.16, vor: 0.14, b: 1.16, h: 0.8, t: 0.72, dreh: 13, farbe: "#A98B5A", fehlt: 1 })], m = []
        out.unshift(bretterkiste(r, M, { x: -0.58, vor: 0.3, b: 0.56, h: 0.5, t: 0.5, dreh: -14, farbe: "#94784A", kreuz: false }))
        for (let i = 0; i < 22; i++) { const p = S.p(0.5 - r() * 0.75, 0.82, 0.62 + r() * 0.4); m.push([p[0], p[1] - 1, r.von(5, 9.5)]) }
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8E9A48", 0, 1.8), efeu(r, M, [[128, 112], [134, 136], [126, 158], [134, 178]], { R: 7, farbe: "#6E8040" }))
        out.vorn = (buschel(M, [[14, 204, 28, 3], [44, 207, 20, 4], [150, 206, 26, 8]]))
        // Mushrooms on the lid of the small crate
        for (const [x, y, s] of [[34, 128, 7], [44, 131, 5]]) out.push(voll([[x - s * 0.3, y], [x + s * 0.3, y], [x + s * 0.25, y - s], [x - s * 0.25, y - s]], "#F3E9CC"), umriss([[x - s * 0.3, y], [x + s * 0.3, y], [x + s * 0.25, y - s], [x - s * 0.25, y - s]], 1.6), `<path d="M${x - s} ${y - s * 0.8}q${s} ${-s * 1.5} ${2 * s} 0q${-s} ${s * 0.5} ${-2 * s} 0Z" fill="#C9653C" stroke="${F.tinte}" stroke-width="1.8"/>`)
        return [boden([[-0.85, 0.3], [0.5, 0], [1, 0.4], [0.8, 1.2], [-0.6, 1.1]]), out]
    },
    werk(r, M) {
        const blechkiste = (x, y, vor, b, h, t, dreh, farbe) => kiste(S, M, { x, y, vor, b, h, t, dreh, farbe, w: 2.8, rost: 0.2, deckel: heller(farbe, 0.15), auf(E, i, [L, H]) {
            if (i === 4) { const p = E.eck(0.1, 0.09, L - 0.2, H - 0.18); return umriss(p, 1.7) + linie(L2([E(0.1, H / 2), E(L - 0.1, H / 2)]), 1.5) + nieten([[0.05, 0.05], [L - 0.05, 0.05], [L - 0.05, H - 0.05], [0.05, H - 0.05]].map(q => E(...q)), 1.7) }
            const o = [linie(L2([E(0, H * 0.72), E(L, H * 0.72)]), 2.2)]; let d = ""
            for (const u of [0.12, L - 0.12]) d += L2([E(u, 0), E(u, H)])
            o.push(linie(d, 1.6)); for (const u of [L * 0.3, L * 0.7]) { const p = E.eck(u - 0.06, H * 0.6, 0.12, 0.2, -0.02); o.push(voll(p, F.stahlhell), umriss(p, 1.9)) }
            const g = E(L / 2, H * 0.4, -0.03); if (i === 0) o.push(linie(`M${g[0] - 14} ${g[1] - 4}v7h28v-7`, 5), linie(`M${g[0] - 14} ${g[1] - 4}v7h28v-7`, 2, F.stahlhell))
            o.push(nieten([[0.05, 0.08], [0.05, H - 0.08], [L - 0.05, 0.08], [L - 0.05, H - 0.08]].map(q => E(...q)), 1.7)); return o.join("") + (i === 0 ? warnstreifen(E, 0.13, 0.03, L - 0.26, 0.13, { farbe: "#E8B83E", schritt: 0.1 }) : "")
        } })
        const out = [blechkiste(-0.12, 0, 0.1, 1.42, 0.62, 0.74, -11, "#7F9A7A"), blechkiste(-0.28, 0.62, 0.3, 0.72, 0.26, 0.5, -11, "#C98A4A")]
        return [boden([[-0.8, 0.2], [0.7, 0], [1, 0.4], [0.9, 1.1], [-0.6, 1.1]]), out]
    },
    eis(r, M) {
        const dreh = -13, g = dreh * Math.PI / 180, b = 1.16, t = 0.72, x = -0.2, z = 0.14 + (b * Math.sin(-g) + t * Math.cos(g)) / 2, P = (u, v) => S.p(x + u * Math.cos(g) - v * Math.sin(g), 0.76, z + u * Math.sin(g) + v * Math.cos(g))
        const g2 = 15 * Math.PI / 180, z2 = 0.02 + (0.58 * Math.sin(g2) + 0.5 * Math.cos(g2)) / 2, Q = (u, v) => S.p(0.58 + u * Math.cos(g2) - v * Math.sin(g2), 0.42, z2 + u * Math.sin(g2) + v * Math.cos(g2))
        const out = [bretterkiste(r, M, { x, vor: 0.14, b, h: 0.76, t, dreh, farbe: "#B9A27C", fehlt: 2 }), haube(r, [P(-b / 2, -t / 2), P(b / 2, -t / 2), P(b / 2, t / 2), P(-b / 2, t / 2)], 7, { zapfen: 0.6 })]
        out.push(bretterkiste(r, M, { x: 0.58, vor: 0.02, b: 0.58, h: 0.42, t: 0.5, dreh: 15, farbe: "#A8926E", kreuz: false }), haube(r, [Q(-0.29, -0.25), Q(0.29, -0.25), Q(0.29, 0.25), Q(-0.29, 0.25)], 6, { zapfen: 0.4 }))
        return [boden([[-0.8, 0.2], [0.8, 0], [1, 0.4], [0.7, 1.1], [-0.6, 1.1]]), out, wehe(r, 0, 98, 207, 19)]
    }
}

// ---- Sandbags: four bonded layers, back row first

function sackwall(r, M, farbe, { lagen = 4, tief = true } = {}) {
    const out = [], b = 55, h = 24
    if (tief) for (const x of [30, 82, 134]) out.push(sack(r, M, x + r.um(3), 204 - (lagen - 1) * 19 - 13, b, h, farbe, { ton: 1 }))
    for (let k = 0; k < lagen; k++) { const y = 204 - k * 19, xs = k % 2 ? [[18, 30], [57, 54], [110, 55], [150, 31]] : [[30, 55], [84, 56], [137, 55]]; for (const [x, bb] of r() < 0.5 ? xs : xs.slice().reverse()) out.push(sack(r, M, x + r.um(2), y + r.um(1), bb * r.von(0.98, 1.05), h * r.von(0.98, 1.12), farbe)) }
    return out
}
const SANDSACK = {
    stadt: (r, M) => [boden([[-0.96, 0.1], [0.96, 0], [1, 0.6], [0.8, 0.9], [-0.8, 0.9]]), sackwall(r, M, "#D8C091"), linie("M112 128l10 6l-7 5l9 5", 1.6)],
    natur: (r, M) => { const m = []; for (let i = 0; i < 15; i++) m.push([r.von(12, 92), 117 + r.um(6), r.von(5, 9)]); return [boden([[-0.96, 0.1], [0.96, 0], [1, 0.6], [0.8, 0.9], [-0.8, 0.9]]), sackwall(r, M, "#B5AB78"), blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8E9A48", 0, 1.8), buschel(M, [[98, 118, 26, 11], [14, 207, 26, 3], [112, 207, 20, 5], [154, 206, 28, 8]])] },
    werk: (r, M) => { const brett = [[4, 116], [160, 108], [165, 116], [9, 125]], v = [[9, 125], [165, 116], [165, 123], [9, 132]]; return [boden([[-0.96, 0.1], [0.96, 0], [1, 0.6], [0.8, 0.9], [-0.8, 0.9]]), [sackwall(r, M, "#B9B7A6", { tief: false }), voll(brett, "#D09A58"), textur(brett), linie(L2([[20, 119], [92, 114]]) + L2([[70, 120], [150, 113]]), 1.2), umriss(brett, 2.3), voll(v, "#A8743E"), umriss(v, 2.3), nieten([[18, 120], [152, 112]], 2)]] },
    eis: (r, M) => [boden([[-0.96, 0.1], [0.96, 0], [1, 0.6], [0.8, 0.9], [-0.8, 0.9]]), sackwall(r, M, "#C3C7BC"), haube(r, [[8, 128], [160, 126], [152, 110], [16, 112]], 8, { zapfen: 0.6 }), wehe(r, 0, 88, 207, 20) + wehe(r, 84, 167, 208, 13)]
}

// ---- Logs

// Lying log from front left to back right. Cut face on the left with growth rings
function stamm(r, M, a, b, R, { farbe = "#A07A50", holz = "#E3BE82", rinde = 1, birke = false, fleck = 0 } = {}) {
    const out = [rohr(S, M, a, b, R, R * 0.95, { farbe, w: 2.7, deckel: holz, schmutz: birke ? 0 : 0.35 })], p = S.p(...a), q = S.p(...b), dx = q[0] - p[0], dy = q[1] - p[1], h = R * 84
    // Bark: lengthwise strokes on the visible surface
    let d = "", hell = ""; for (let i = 0; i < 26 * rinde; i++) { const v = r.von(-0.86, 0.86), t0 = r.von(0.07, 0.85), t1 = Math.min(0.97, t0 + r.von(0.06, 0.24)), P = t => [p[0] + dx * t, p[1] + dy * t + v * h * 0.94]; if (birke) { const c = P(t0), l = h * r.von(0.18, 0.5); d += `M${c[0]} ${c[1] - l / 2}q${r.von(2, 5)} ${l / 2} 0 ${l}` } else { const c = P(t0), e = P(t1); d += `M${c[0]} ${c[1]}Q${(c[0] + e[0]) / 2} ${(c[1] + e[1]) / 2 + r.um(5)} ${e[0]} ${e[1]}`; if (v < -0.1 && r() < 0.5) hell += L2([[c[0], c[1] - 2], [e[0], e[1] - 2]]) } }
    out.push(linie(hell, 1.6, heller(farbe, 0.5), 0.8), linie(d, birke ? 2.6 : 1.5, F.tinte, 0.8))
    // Growth rings
    const n = 16, kopf = Array.from({ length: n }, (_, i) => { const g = i / n * Math.PI * 2, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...u), e1 = [-u[2] / l, 0, u[0] / l]; return [a[0] + e1[0] * Math.cos(g) * R, a[1] + Math.sin(g) * R, a[2] + e1[2] * Math.cos(g) * R] }).map(v => S.p(...v)), m = [p[0], p[1]], ring = k => eckig(glatt(kopf.map(v => [m[0] + (v[0] - m[0]) * k + r.um(0.6), m[1] + (v[1] - m[1]) * k + r.um(0.6)]), true, 3))
    out.push(voll(kopf, holz), textur(kopf), linie(ring(0.76) + ring(0.5) + ring(0.24), 1.4, "#7A5230"), linie(L2([m, [m[0] + (kopf[2][0] - m[0]) * 0.8, m[1] + (kopf[2][1] - m[1]) * 0.8]]), 1.5), linie(eckig(kopf), 2.8))
    void fleck
    return out.join("")
}
const STAMM = {
    stadt(r, M) {
        // Felled street trees with a tension strap
        const out = [stamm(r, M, [-0.5, 0.27, 0.86], [0.86, 0.27, 1.3], 0.27, {}), stamm(r, M, [-0.68, 0.27, 0.34], [0.8, 0.27, 0.8], 0.27, { farbe: "#94724E" }), stamm(r, M, [-0.6, 0.72, 0.56], [0.78, 0.72, 1.0], 0.25, { farbe: "#B58A5C" })]
        out.push(linie("M116 92q14 6 14 26t-7 54", 8.4), linie("M116 92q14 6 14 26t-7 54", 4.6, "#D27A42"), voll([[121, 126], [136, 124], [136, 137], [121, 138]], F.stahlhell), umriss([[121, 126], [136, 124], [136, 137], [121, 138]], 2))
        return [boden([[-0.8, 0.1], [0.8, 0.4], [1, 0.9], [0.8, 1.6], [-0.4, 1.2]]), out, buschel(M, [[22, 206, 18, 3], [140, 196, 20, 7]], TROCKEN)]
    },
    natur(r, M) {
        // Mighty old trunk with moss, mushrooms and a branch stump
        const a = [-0.5, 0.42, 0.5], b = [0.84, 0.42, 0.98], out = [], m = []
        out.push(rohr(S, M, [0.34, 0.7, 0.8], [0.46, 1.0, 0.84], 0.12, 0.09, { farbe: "#A07A50", w: 2.5, deckel: "#E3BE82" }), stamm(r, M, a, b, 0.42, { rinde: 1.5 }))
        for (let i = 0; i < 34; i++) { const t = r.von(0.16, 0.98), p = S.p(a[0] + (b[0] - a[0]) * t, 0.84, a[2] + (b[2] - a[2]) * t + r.um(0.16)); m.push([p[0], p[1] + r.von(-1, 8), r.von(5.5, 10)]) }
        out.push(blattwerk(r, m.sort((x, y) => x[1] - y[1]), M, "#8E9A48", 0, 1.9))
        for (const [x, y, s] of [[90, 152, 12], [103, 158, 9], [84, 164, 8]]) out.push(`<path d="M${x - s} ${y}q${s} ${-s * 1.1} ${2 * s} 0q${-s} ${s * 0.75} ${-2 * s} 0Z" fill="#E4C48C" stroke="${F.tinte}" stroke-width="2"/>`, linie(`M${x - s * 0.6} ${y - s * 0.1}q${s * 0.6} ${-s * 0.4} ${s * 1.2} 0`, 1.6, "#B5733A"))
        return [boden([[-0.8, 0.1], [0.8, 0.4], [1, 0.9], [0.8, 1.5], [-0.4, 1.2]]), out, buschel(M, [[18, 207, 26, 3], [74, 206, 24, 5], [118, 198, 22, 6], [152, 194, 30, 8]])]
    },
    werk(r, M) {
        // Stack of railway sleepers with iron
        const out = [], balken = (x, y, vor, l, f) => kiste(S, M, { x, y, vor, b: l, h: 0.27, t: 0.3, dreh: -10, farbe: f, w: 2.6, deckel: heller(f, 0.12), auf(E, i, [L, H]) { let d = ""; for (let k = 0; k < 7; k++) { const u = L * r() * 0.7, v = H * r.von(0.12, 0.88); d += L2([E(u, v), E(Math.min(L, u + L * r.von(0.1, 0.3)), v)]) } if (i === 1) { const c = E(L / 2, H / 2); return linie(kreisPfad(c[0], c[1], 6, 6) + kreisPfad(c[0], c[1], 3, 3), 1.4) } const p = i === 4 ? [E.eck(L * 0.16, 0.03, 0.2, H - 0.06), E.eck(L * 0.7, 0.03, 0.2, H - 0.06)] : []; return linie(d, 1.3, F.tinte, 0.75) + p.map(q => voll(q, F.stahl) + textur(q, "rost2") + umriss(q, 1.8) + nieten([q[0], q[1], q[2], q[3]].map(k => [k[0] + (q[0][0] + q[2][0] - 2 * k[0]) * 0.14, k[1] + (q[0][1] + q[2][1] - 2 * k[1]) * 0.18]), 1.5)).join("") } })
        for (const [y, n] of [[0, 3], [0.27, 3], [0.54, 2]]) for (let k = n - 1; k >= 0; k--) out.push(balken(r.um(0.03), y, 0.02 + k * 0.33 + (n === 2 ? 0.14 : 0), 1.66 + r.um(0.04), r.aus(["#8E6E50", "#9A7856", "#86684C"])))
        return [boden([[-0.8, 0.3], [0.8, 0], [1, 0.5], [0.9, 1.3], [-0.6, 1.4]]), out]
    },
    eis(r, M) {
        const o = { farbe: "#E2E1D6", holz: "#EDD3A2", birke: true }, out = [stamm(r, M, [-0.5, 0.27, 0.86], [0.86, 0.27, 1.3], 0.27, o), stamm(r, M, [-0.68, 0.27, 0.34], [0.8, 0.27, 0.8], 0.27, o), stamm(r, M, [-0.6, 0.7, 0.56], [0.78, 0.7, 1.0], 0.24, o)]
        const P = (t, z) => S.p(-0.6 + 1.38 * t, 0.93, 0.56 + 0.44 * t + z); out.push(haube(r, [P(0.08, -0.12), P(0.98, -0.12), P(1, 0.1), P(0.1, 0.1)], 7, { zapfen: 0.55 }))
        return [boden([[-0.8, 0.1], [0.8, 0.4], [1, 0.9], [0.8, 1.6], [-0.4, 1.2]]), out, wehe(r, 44, 128, 207, 17) + wehe(r, 108, 167, 200, 20) + wehe(r, 0, 40, 207, 9)]
    }
}

// ---- Rocks

const FELS = {
    stadt(r, M) {
        // Two collapsed ceiling slabs with rebar
        const platte = (x, y, z, a, h, c, dreh, kipp) => { const g = dreh * Math.PI / 180, k = kipp * Math.PI / 180, u = [Math.cos(g) * Math.cos(k), Math.sin(k), Math.sin(g) * Math.cos(k)], w = [-Math.sin(g), 0, Math.cos(g)], v = [u[2] * w[1] - u[1] * w[2], u[0] * w[2] - u[2] * w[0], u[1] * w[0] - u[0] * w[1]].map(q => q), m = [x, y, z], E = []; for (const [n, d] of [[u, a], [u.map(q => -q), a], [v, h], [v.map(q => -q), h], [w, c], [w.map(q => -q), c]]) E.push([n, n[0] * m[0] + n[1] * m[1] + n[2] * m[2] + d]); for (let i = 0; i < 6; i++) { const n0 = [r.um(1), r.um(0.35), -r()], l = Math.hypot(...n0), n = n0.map(q => q / l); E.push([n, n[0] * m[0] + n[1] * m[1] + n[2] * m[2] + (Math.abs(n[0]) * a + Math.abs(n[1]) * h + Math.abs(n[2]) * c) * r.von(0.84, 0.95)]) } return brocken([...E, [[0, -1, 0], 0]]) }
        const out = [], eisen = liste => { for (const [x, y, u, v] of liste) out.push(linie(`M${x} ${y}q${u * 0.2} ${v * 0.8} ${u} ${v}`, 4.4), linie(`M${x} ${y}q${u * 0.2} ${v * 0.8} ${u} ${v}`, 1.8, F.rosthell)) }
        out.push(maleBrocken(S, M, platte(0.02, 0.24, 0.62, 0.86, 0.22, 0.46, 9, 3), "#C6BDA6", { w: 2.4, saat: 4, risse: 2, schmutz: 0.6 }).bild)
        eisen([[146, 136, 14, -20], [150, 146, 15, -8]])
        out.push(maleBrocken(S, M, platte(-0.06, 0.66, 0.6, 0.7, 0.19, 0.36, -14, -13), "#D8CFB8", { w: 2.4, saat: 6, risse: 3, schmutz: 0.5 }).bild)
        eisen([[28, 118, -12, -20], [36, 112, -4, -22], [130, 146, 20, 6]])
        for (const [x, z, k, f] of [[0.7, -0.02, 0.18, "#C27656"], [-0.74, 0.02, 0.16, "#D8CFB8"], [0.36, -0.05, 0.11, "#C6BDA6"], [-0.42, -0.04, 0.09, "#C27656"]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + k, a: k, b: k * 1.2, c: k, n: 9 }), f, { w: 1.9, risse: 0 }).bild)
        return [boden([[-0.9, 0.1], [0.8, 0], [1, 0.6], [0.7, 1.2], [-0.6, 1.1]]), out]
    },
    natur(r, M) {
        const out = [maleBrocken(S, M, felsform(r, { x: -0.1, z: 0.62, a: 0.78, b: 0.96, c: 0.58, n: 17 }), "#C2BCA6", { w: 2.3, saat: 7, moos: 0.75, schmutz: 0.5 }).bild, maleBrocken(S, M, felsform(r, { x: 0.62, z: 0.26, a: 0.34, b: 0.5, c: 0.27, n: 12 }), "#B2AD98", { w: 2.1, saat: 3, moos: 0.4 }).bild]
        out.vorn = (buschel(M, [[16, 206, 28, 3], [66, 208, 20, 5], [156, 206, 24, 8]]))
        return [boden([[-0.9, 0.2], [0.8, 0], [1, 0.5], [0.7, 1.2], [-0.6, 1.2]]), out]
    },
    werk(r, M) {
        // Solidified slag with remnants of embers
        const f = felsform(r, { x: -0.06, z: 0.62, a: 0.82, b: 0.92, c: 0.58, n: 19, schief: 0.24 }), a = maleBrocken(S, M, f, "#94908A", { w: 2.3, saat: 9, risse: 2, schmutz: 0.6 }), out = [a.bild], d = "M34 150l14 9l-3 13l16 6l5 14M92 132l9 14l-7 11l11 13M60 118l12 10l-4 12"
        out.push(linie(d, 6), linie(d, 3.4, "#E07A2C"), linie(d, 1.3, "#FBE08A"))
        for (const [x, z, k] of [[0.7, 0.02, 0.2], [-0.72, 0.02, 0.13]]) out.push(maleBrocken(S, M, felsform(r, { x, z: z + k, a: k, b: k * 1.3, c: k, n: 10 }), "#A09A92", { w: 2, risse: 1 }).bild)
        return [boden([[-0.9, 0.2], [0.8, 0], [1, 0.5], [0.7, 1.2], [-0.6, 1.2]]), out]
    },
    eis(r, M) {
        const out = [maleBrocken(S, M, felsform(r, { x: 0.02, z: 0.66, a: 0.8, b: 0.8, c: 0.5, n: 15 }), "#AFCBD6", { w: 2.3, saat: 5, schmutz: 0, glas: 1 }).bild]
        for (const [x, z, n, R, l, s] of [[-0.44, 0.5, -0.4, 0.13, 0.94, 3], [0.36, 0.52, 0.34, 0.14, 0.98, 4], [-0.08, 0.34, -0.1, 0.17, 0.96, 6], [0.6, 0.2, 0.3, 0.12, 0.6, 8], [-0.66, 0.2, -0.3, 0.11, 0.54, 9]]) out.push(kristall(S, M, [x, 0, z], [n, 1, -0.1], R, l, { farbe: "#A4D6CF", saat: s, spitze: 0.3 }))
        return [boden([[-0.9, 0.2], [0.8, 0], [1, 0.5], [0.7, 1.2], [-0.6, 1.2]]), out, wehe(r, 8, 92, 208, 17) + wehe(r, 84, 164, 208, 14)]
    }
}

// ---- Machines

const MASCHINE = {
    stadt(r, M) {
        // Power generator: housing with louvres, fan and exhaust
        const f = "#C98A3C", out = [rohr(S, M, [0.56, 0.6, 0.86], [0.56, 1.02, 0.86], 0.07, 0.07, { farbe: F.stahl, w: 2.4, offen: true })]
        out.push(kiste(S, M, { x: -0.04, y: 0.1, vor: 0.12, b: 1.5, h: 0.72, t: 0.72, dreh: -10, farbe: f, rost: 0.35, w: 2.8, deckel: heller(f, 0.18), auf(E, i, [L, H]) {
            if (i === 4) return umriss(E.eck(0.12, 0.12, L * 0.36, H - 0.24), 1.7) + linie(L2([E(L * 0.6, 0.14), E(L * 0.6, H - 0.14)]) + L2([E(L * 0.68, 0.14), E(L * 0.68, H - 0.14)]) + L2([E(L * 0.76, 0.14), E(L * 0.76, H - 0.14)]), 2.4)
            if (i === 1) return umriss(E.eck(0.08, 0.1, L - 0.16, H - 0.2), 1.6)
            const c = E(L * 0.24, H * 0.5), o = [form(kreisPfad(c[0], c[1], 21, 20), F.tinte), form(kreisPfad(c[0], c[1], 17.6, 16.6), "#5B6970")]; let d = ""
            for (let k = 0; k < 5; k++) { const g = k / 5 * 6.283 + 0.4; o.push(voll([c, [c[0] + Math.cos(g) * 15, c[1] + Math.sin(g) * 14], [c[0] + Math.cos(g + 0.7) * 15, c[1] + Math.sin(g + 0.7) * 14]], F.stahlhell)) }
            for (const k of [6, 11.5, 17]) d += kreisPfad(c[0], c[1], k, k * 0.95)
            o.push(linie(d, 1.7), form(kreisPfad(c[0], c[1], 3.4), F.tinte)); const p = E.eck(L * 0.47, H * 0.5, L * 0.24, H * 0.36), q = E.eck(L * 0.47, H * 0.12, L * 0.46, H * 0.28); o.push(voll(p, "#EDE4CA"), umriss(p, 1.9)); const m = E(L * 0.59, H * 0.62); o.push(linie(`M${m[0] - 9} ${m[1] + 5}a9.5 9.5 0 0 1 18 0M${m[0]} ${m[1] + 4}l5 -8`, 1.8), voll(q, "#4A4038")); let l = ""; for (let k = 0; k < 4; k++) l += L2([E(L * 0.48, H * (0.16 + k * 0.065)), E(L * 0.92, H * (0.16 + k * 0.065))]); o.push(linie(l, 2.4, "#E3B36A"), umriss(q, 1.9))
            for (const [u, k] of [[0.79, F.rot], [0.89, "#6E9A3A"]]) { const e = E(L * u, H * 0.68); o.push(form(kreisPfad(e[0], e[1], 5), F.tinte), form(kreisPfad(e[0], e[1], 3.2), k)) }
            return o.join("") } }))
        for (const x of [-0.56, 0.42]) out.push(form(kreisPfad(...S.p(x, 0.12, 0.14 + (x < 0 ? 0.24 : 0.04)), 11), F.tinte), form(kreisPfad(...S.p(x, 0.12, 0.14 + (x < 0 ? 0.24 : 0.04)), 5), F.stahl))
        const a = S.p(0.56, 1.04, 0.86); out.push(linie(`M${a[0]} ${a[1] - 2}q-5 -5 0 -10`, 2, F.betondunkel)); out.push(linie("M148 166q14 4 8 18t-22 18", 5.4), linie("M148 166q14 4 8 18t-22 18", 2.4, "#C2492F"))
        return [boden([[-0.85, 0.3], [0.7, 0], [1, 0.4], [0.9, 1.1], [-0.6, 1.2]]), out]
    },
    natur(r, M) {
        // Overgrown pump with flywheel
        const f = "#8FA07E", out = [], m = []
        out.push(kiste(S, M, { x: 0.04, vor: 0.1, b: 1.5, h: 0.16, t: 0.76, dreh: -8, farbe: "#A8A28C", w: 2.6, schmutz: 0.6 }))
        out.push(rohr(S, M, [-0.1, 0.5, 0.5], [0.72, 0.5, 0.6], 0.31, 0.31, { farbe: f, w: 2.7, rost: 0.62, ringe: [[0.12, 0.07], [0.5, 0.05], [0.92, 0.08]] }), rohr(S, M, [0.3, 0.78, 0.58], [0.3, 1.02, 0.58], 0.13, 0.13, { farbe: "#B5522A", w: 2.4, ringe: [[0.85, 0.2]] }))
        const c = S.p(-0.34, 0.5, 0.36), R = 37, rad = [form(kreisPfad(c[0] + 5, c[1] - 3, R, R), F.tinte), form(kreisPfad(c[0], c[1], R, R), F.tinte), form(kreisPfad(c[0], c[1], R - 2.8), "#A85B40"), form(kreisPfad(c[0], c[1], R - 9), F.tinte), form(kreisPfad(c[0], c[1], R - 11.4), "#4A4A3C")]
        for (let k = 0; k < 6; k++) { const g = k / 6 * Math.PI + 0.3; rad.push(linie(L2([[c[0] - Math.cos(g) * (R - 10), c[1] - Math.sin(g) * (R - 10)], [c[0] + Math.cos(g) * (R - 10), c[1] + Math.sin(g) * (R - 10)]]), 6.2), linie(L2([[c[0] - Math.cos(g) * (R - 9), c[1] - Math.sin(g) * (R - 9)], [c[0] + Math.cos(g) * (R - 9), c[1] + Math.sin(g) * (R - 9)]]), 2.8, "#C27A56")) }
        rad.push(form(kreisPfad(c[0], c[1], 9), F.tinte), form(kreisPfad(c[0], c[1], 6.2), F.stahlhell), form(kreisPfad(c[0], c[1], 2.2), F.tinte), linie(`M${c[0] - 27} ${c[1] - 17}q8 -13 22 -16`, 2.4, "#F0B48A")); out.push(rad)
        for (const [x, y] of [[118, 108], [128, 112], [138, 122], [104, 112], [146, 134], [112, 104]]) for (let i = 0; i < 3; i++) m.push([x + r.um(6), y + r.um(5), r.von(5, 9)])
        out.push(blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#8E9A48", 0, 1.8), efeu(r, M, [[140, 118], [150, 142], [142, 166], [150, 188]], { R: 7, farbe: "#6E8040" }), buschel(M, [[14, 204, 30, 3], [92, 208, 20, 4], [156, 206, 26, 8]]))
        return [boden([[-0.85, 0.3], [0.8, 0], [1, 0.4], [0.9, 1.1], [-0.6, 1.2]]), out]
    },
    werk(r, M) {
        // Control desk with dials, levers and pipes
        const f = "#86A3A6", out = [], dreh = -9, E = wandebene(S, 1.6, dreh, { vor: 0.06 })
        out.push(kiste(S, M, { vor: 0.06, b: 1.6, h: 0.52, t: 0.78, dreh, farbe: f, rost: 0.2, w: 2.8, deckel: heller(f, 0.2), auf(G, i, [L, H]) {
            if (i !== 0) return ""
            const o = []; for (const [u, b] of [[0.08, 0.46], [0.6, 0.46], [1.12, 0.4]]) { const p = G.eck(u, 0.1, b, H - 0.18); o.push(umriss(p, 1.9)); let d = ""; for (let k = 0; k < 3; k++) d += L2([G(u + 0.08, 0.16 + k * 0.055), G(u + b - 0.08, 0.16 + k * 0.055)]); o.push(linie(d, 2.2), nieten([G(u + 0.05, H - 0.13), G(u + b - 0.05, H - 0.13)], 1.7)) } return o.join("") } }))
        // Slanted desk top
        const A = [E(-0.03, 0.52, 0.02), E(1.63, 0.52, 0.02), E(1.63, 0.84, 0.46), E(-0.03, 0.84, 0.46)], q = (u, v) => [0, 1].map(k => (A[0][k] * (1 - u) + A[1][k] * u) * (1 - v) + (A[3][k] * (1 - u) + A[2][k] * u) * v)
        const seite = [E(1.63, 0.52, 0.02), E(1.63, 0.52, 0.76), E(1.63, 0.84, 0.76), E(1.63, 0.84, 0.46)]; out.push(voll(seite, M.ton(f, 0)), strichlage(seite, { winkel: 62, abstand: 5, w: 1.4, o: 0.6 }), umriss(seite, 2.5))
        const dach = [E(-0.03, 0.84, 0.46), E(1.63, 0.84, 0.46), E(1.63, 0.84, 0.76), E(-0.03, 0.84, 0.76)]; out.push(voll(dach, heller(f, 0.4)), umriss(dach, 2.4), voll(A, "#D6D8CC"), textur(A), umriss(A, 2.7))
        for (const [u, R, g] of [[0.12, 11, -0.7], [0.29, 11, 0.5]]) { const c = q(u, 0.56); out.push(form(kreisPfad(c[0], c[1], R + 2, R), F.tinte), form(kreisPfad(c[0], c[1], R - 0.6, R - 2.4), "#FBF1D6"), linie(L2([[c[0], c[1] + 3], [c[0] + Math.sin(g) * 8, c[1] + 3 - Math.cos(g) * 8]]), 2.1, F.rot), linie(`M${c[0] - 7} ${c[1] - 1}l2 1M${c[0]} ${c[1] - 7}v2M${c[0] + 7} ${c[1] - 1}l-2 1`, 1.4)) }
        const sch = [q(0.41, 0.2), q(0.66, 0.2), q(0.66, 0.86), q(0.41, 0.86)]; out.push(voll(sch, F.tinte), voll(sch.map(p => [p[0] + (sch[0][0] + sch[2][0] - 2 * p[0]) * 0.06, p[1] + (sch[0][1] + sch[2][1] - 2 * p[1]) * 0.08]), "#2C6E6E")); { const a = q(0.43, 0.5), b = q(0.64, 0.5), k = (b[0] - a[0]) / 8; let d = `M${a[0]} ${a[1]}`; for (const v of [0, -3, 5, -9, 8, -4, 2, 0]) d += `l${k} ${v}`; out.push(linie(d, 2, F.funkehell)) }
        for (let i = 0; i < 6; i++) { const c = q(0.74 + (i % 3) * 0.085, i < 3 ? 0.7 : 0.32); out.push(form(kreisPfad(c[0], c[1], 4.6), F.tinte), form(kreisPfad(c[0], c[1], 2.9), [F.rosthell, F.funkehell, "#F3C640", "#F3C640", F.papier, F.rot][i])) }
        const h = q(0.36, 0.3); out.push(linie(L2([[h[0], h[1]], [h[0] - 3, h[1] - 16]]), 4.6), form(kreisPfad(h[0] - 3, h[1] - 18, 5), F.tinte), form(kreisPfad(h[0] - 3, h[1] - 18, 3.2), F.rot))
        out.push(rohr(S, M, [-0.62, 0.84, 0.92], [-0.62, 1.04, 0.92], 0.09, 0.09, { farbe: "#A85B40", w: 2.3, offen: true }), linie("M150 178q14 2 12 14t-20 13", 5.4), linie("M150 178q14 2 12 14t-20 13", 2.4, F.funke))
        return [boden([[-0.85, 0.3], [0.7, 0], [1, 0.4], [0.9, 1.1], [-0.6, 1.2]]), out]
    },
    eis(r, M) {
        // Iced-up radio cabinet with vacuum tubes, technology of the institute
        const f = "#8AA6B6", dreh = -11, g = dreh * Math.PI / 180, b = 1.46, t = 0.7, h = 0.78, z = 0.1 + (b * Math.sin(-g) + t * Math.cos(g)) / 2, P = (u, v) => S.p(-0.03 + u * Math.cos(g) - v * Math.sin(g), h, z + u * Math.sin(g) + v * Math.cos(g)), out = []
        out.push(kiste(S, M, { x: -0.03, vor: 0.1, b, h, t, dreh, farbe: f, w: 2.8, rost: 0.15, auf(E, i, [L, H]) {
            if (i === 4) return ""
            if (i === 1) { let d = ""; for (let k = 0; k < 5; k++) d += L2([E(0.12, 0.2 + k * 0.09), E(L - 0.12, 0.2 + k * 0.09)]); return linie(d, 2.2) }
            const o = [], w = E.eck(0.1, 0.14, 0.72, H - 0.26); o.push(voll(w, "#23414C"), umriss(w, 2.2))
            for (let k = 0; k < 4; k++) { const a = E(0.19 + k * 0.18, 0.2), c = E(0.19 + k * 0.18, H - 0.2); o.push(linie(L2([a, c]), 9.6), linie(L2([a, c]), 6.4, k === 2 ? "#4E7F88" : F.funkehell), linie(L2([[a[0] - 1.4, a[1] - 3], [c[0] - 1.4, c[1] + 4]]), 1.8, k === 2 ? "#7FA6AA" : "#FFFFFF")) }
            const p = E.eck(0.92, 0.4, L - 1.02, H - 0.52); o.push(voll(p, "#E9EEE6"), umriss(p, 2)); const m = E(0.92 + (L - 1.02) / 2, 0.52); o.push(linie(`M${m[0] - 12} ${m[1]}l4 -5l4 9l4 -13l4 12l4 -6l4 3`, 1.8, F.funke))
            for (let k = 0; k < 3; k++) { const e = E(1.0 + k * 0.15, 0.24); o.push(form(kreisPfad(e[0], e[1], 4.6), F.tinte), form(kreisPfad(e[0], e[1], 2.8), k ? "#D6E2E0" : F.rosthell)) }
            return o.join("") } }))
        out.push(haube(r, [P(-b / 2, -t / 2), P(b / 2, -t / 2), P(b / 2, t / 2), P(-b / 2, t / 2)], 7, { zapfen: 0.55 }))
        out.push(linie("M34 112q-4 -12 6 -16M128 106q6 -8 14 -6", 5), linie("M34 112q-4 -12 6 -16M128 106q6 -8 14 -6", 2.2, F.funke))
        return [boden([[-0.85, 0.3], [0.7, 0], [1, 0.4], [0.9, 1.1], [-0.6, 1.2]]), out, wehe(r, 0, 82, 207, 17) + wehe(r, 92, 167, 208, 15)]
    }
}

// ---- Barrels and gas cylinders

function fass(r, M, { x = -0.12, z = 0.56, R = 0.5, h = 0.94, farbe, rost = 0.3, band = farbe, deckel = heller(farbe, 0.25), schnee = 0 }) {
    const out = [rohr(S, M, [x, 0, z], [x, h, z], R, R, { farbe, w: 2.9, rost, deckel, n: 28, ringe: [[0.03, 0.06, band], [0.35, 0.05, band], [0.67, 0.05, band], [0.97, 0.06, band]] })], c = S.p(x, h, z), v = S.p(x, h * 0.5, z - R)
    out.push(linie(kreisPfad(c[0], c[1], R * 84 - 6, (R * 84 - 6) * 0.6), 1.7), form(kreisPfad(c[0] - 14, c[1] + 6, 6.4, 4.4), F.tinte), form(kreisPfad(c[0] - 14, c[1] + 5, 4.4, 2.8), F.stahlhell), form(kreisPfad(c[0] + 15, c[1] - 6, 4, 2.7), F.tinte))
    if (schnee) out.push(haube(r, Array.from({ length: 12 }, (_, i) => { const g = i / 12 * 6.283; return [c[0] + Math.cos(g) * R * 74, c[1] + Math.sin(g) * R * 44 + 2] }), 5, { zapfen: 0.45 }))
    out.push(warnzeichen(v[0], v[1] + 3, 46, "flamme"))
    return out
}
// Jerrycan next to the barrel
const kanister = (M, x, vor, farbe) => kiste(S, M, { x, vor, b: 0.38, h: 0.46, t: 0.26, dreh: -14, farbe, w: 2.5, rost: 0.25, auf(E, i, [L, H]) { if (i === 4) { const c = E(L * 0.5, H / 2); return linie(`M${c[0] - 9} ${c[1]}q0 -9 9 -9t9 8`, 5.4) + linie(`M${c[0] - 9} ${c[1]}q0 -9 9 -9t9 8`, 2.4, farbe) } if (i) return ""; return linie(L2([E(0.06, 0.06), E(L - 0.06, H - 0.08)]) + L2([E(L - 0.06, 0.06), E(0.06, H - 0.08)]), 2.1) + umriss(E.eck(0.05, 0.05, L - 0.1, H - 0.12), 1.6) } })
const FASSBODEN = [[-0.7, 0.4], [-0.3, 0], [0.8, 0.05], [1, 0.5], [0.6, 1.1], [-0.3, 1.1]]
const FASS = {
    stadt: (r, M) => [boden(FASSBODEN), [fass(r, M, { farbe: "#C2543A", rost: 0.35, band: "#D27A5A" }), kanister(M, 0.68, 0.06, "#8A9A56")]],
    natur: (r, M) => { const m = []; for (let i = 0; i < 9; i++) m.push([r.von(34, 66), 104 + r.um(7), r.von(5, 9)]); return [boden(FASSBODEN), fass(r, M, { farbe: "#8E9A56", rost: 0.62, band: "#A9B070" }), blattwerk(r, m.sort((a, b) => a[1] - b[1]), M, "#A3AE58", 0, 1.8), buschel(M, [[18, 205, 28, 3], [122, 207, 26, 5], [150, 204, 32, 8]])] },
    werk: (r, M) => [boden(FASSBODEN), [fass(r, M, { farbe: "#4F86A0", rost: 0.2, band: "#7DAABD" }), kanister(M, 0.68, 0.06, "#D9A33C")], linie("M44 98q-20 2 -22 24t-12 40", 5), linie("M44 98q-20 2 -22 24t-12 40", 2.2, "#C9A25A")],
    eis: (r, M) => [boden(FASSBODEN), fass(r, M, { farbe: "#A9BFC4", rost: 0.35, band: "#C6D6D6", schnee: 1 }), wehe(r, 86, 160, 206, 20), wehe(r, 8, 52, 205, 12)]
}

// A gas cylinder: body, light shoulder, valve with hand wheel. kipp tilts it (degrees), band is a coloured ring below the shoulder
function flasche(r, M, { x = 0, z = 0.42, R = 0.25, h = 1.0, farbe, kappe = "#F3E9CC", band = "", rost = 0.2, kipp = 0, rad = "#C2492F" }) {
    const out = [], o = S.p(x, h, z), b = R * 84, f = b / 16 * 0.86, fuss = S.p(x, 0, z)
    out.push(rohr(S, M, [x, 0, z], [x, h, z], R, R, { farbe, w: 2.8, rost, n: 26, ringe: [[0.04, 0.07, F.stahldunkel], ...(band ? [[0.87, 0.09, band]] : [])] }))
    const k = glatt([[o[0] - b, o[1] + 2, 1], [o[0] - b, o[1] - 7 * f], [o[0] - b * 0.74, o[1] - 15 * f], [o[0] - b * 0.3, o[1] - 19 * f, 1], [o[0] + b * 0.3, o[1] - 19 * f, 1], [o[0] + b * 0.74, o[1] - 15 * f], [o[0] + b, o[1] - 7 * f], [o[0] + b, o[1] + 2, 1], [o[0] + b * 0.6, o[1] + b * 0.5], [o[0], o[1] + b * 0.62], [o[0] - b * 0.6, o[1] + b * 0.5]], true, 3)
    out.push(voll(k, kappe), textur(k), strichlage(k, { winkel: 60, abstand: 5, w: 1.4, o: 0.6, ton: (u, v) => (u - o[0]) / b + 0.1 }), umriss(k, 2.8), linie(`M${o[0] - b * 0.66} ${o[1] - 5 * f}q2 ${-7 * f} ${8 * f} ${-9 * f}`, 2.2, "#FFFFFF"))
    const y = o[1] - 19 * f, ven = [[o[0] - 5.4, y + 1], [o[0] + 5.4, y + 1], [o[0] + 4.6, y - 11], [o[0] - 4.6, y - 11]]; out.push(voll(ven, "#D9A33C"), umriss(ven, 2.3), linie(L2([[o[0] + 4, y - 5], [o[0] + 13, y - 5]]), 6.4), linie(L2([[o[0] + 5, y - 5], [o[0] + 12, y - 5]]), 2.8, "#D9A33C"), form(kreisPfad(o[0], y - 13, 13, 5.8), F.tinte), form(kreisPfad(o[0], y - 14, 10, 3.6), rad), linie(`M${o[0] - 6} ${y - 15}q4 -1.6 8 -1`, 1.6, heller(rad, 0.5)))
    return kipp ? `<g transform="rotate(${kipp} ${fuss[0]} ${fuss[1]})">${out.flat(9).join("")}</g>` : out
}
// Chain over sheet points: links alternate between face and edge
function kettenzug(pts, farbe = F.stahlhell, je = 7.4) {
    const g = glatt(pts, false, 12), glied = []; let weg = 0
    for (let i = 1; i < g.length; i++) { const l = Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); weg += l; if (weg >= je) { weg = 0; glied.push([g[i], Math.atan2(g[i][1] - g[i - 1][1], g[i][0] - g[i - 1][0]) * 180 / Math.PI]) } }
    return glied.map(([p, a], i) => `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${a.toFixed(1)})">` + (i % 2 ? linie("M-4.6 0h9.2", 5) + linie("M-4.2 0h8.4", 1.9, farbe) : linie(kreisPfad(0, 0, 4.8, 3.4), 4.6) + linie(kreisPfad(0, 0, 4.8, 3.4), 1.7, farbe)) + "</g>").join("")
}
// Warning triangle with a bursting star: the same yellow sign as on the barrel, because both blow up
function berstzeichen(x, y, s, dreh = 0) {
    const d = [[x, y - s * 0.56], [x + s * 0.62, y + s * 0.46], [x - s * 0.62, y + s * 0.46]], weg = q => eckig(q), zu = (k, u = 0) => d.map(q => [x + (q[0] - x) * k, y + s * 0.09 + u + (q[1] - y - s * 0.09) * k]), st = Array.from({ length: 18 }, (_, i) => { const g = i / 18 * Math.PI * 2 - Math.PI / 2, R = (i % 2 ? 0.13 : i % 6 ? 0.25 : 0.34) * s; return [x + Math.cos(g) * R, y + s * 0.17 + Math.sin(g) * R] })
    return `<g transform="rotate(${dreh} ${x} ${y})"><path d="${weg(d.map(q => [q[0] + 2.4, q[1] + 3]))}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${s * 0.16}" stroke-linejoin="round"/><path d="${weg(d)}" fill="${F.tinte}" stroke="${F.tinte}" stroke-width="${s * 0.2}" stroke-linejoin="round"/><path d="${weg(zu(0.9))}" fill="#F6CB42" stroke="#F6CB42" stroke-width="${s * 0.08}" stroke-linejoin="round"/>` + linie(`M${x - s * 0.44} ${y + s * 0.4}L${x - s * 0.06} ${y - s * 0.4}`, 1.8, "#FFF1B8") + form(weg(st), F.tinte) + `</g>`
}
const GAS = [[-0.72, 0.34], [-0.4, 0.06], [0.6, 0.1], [1, 0.5], [0.76, 1.1], [0, 1.2]], schlauch = (d, f) => linie(d, 5.4) + linie(d, 2.6, f)
const GASFLASCHE = {
    // Three cylinders tied together with a chain, the sign hangs on the chain
    stadt: (r, M) => [boden(GAS), [flasche(r, M, { x: 0.06, z: 0.94, h: 1.12, farbe: "#8D9A92", band: "#E8D9B4", rost: 0.62, kappe: "#D8A33E" }), flasche(r, M, { x: -0.44, z: 0.46, h: 1.02, farbe: "#C2543A", band: "#F0DFB8", rost: 0.35 }), flasche(r, M, { x: 0.42, z: 0.44, h: 0.98, farbe: "#C2543A", band: "#F0DFB8", rost: 0.35, kipp: 3 }), schlauch("M57 86q-26 -8 -34 16t-4 48t8 40t-14 12", "#D9A33C"), kettenzug([[25, 128], [40, 141], [66, 140], [90, 134], [120, 142], [142, 130]]), berstzeichen(84, 163, 56, -4)]],
    // Forgotten in the grass: one stands, one leans against it, the fat little one in front
    natur: (r, M) => [boden(GAS), [flasche(r, M, { x: -0.3, z: 0.74, h: 1.12, farbe: "#8FAA5E", band: "#D9CF9C", rost: 0.3, kappe: "#E6DAB2", kipp: -5 }), flasche(r, M, { x: 0.36, z: 0.6, h: 1.0, farbe: "#B86E42", band: "#E0C68C", rost: 0.5, kappe: "#D9CBA0", kipp: 8, rad: "#7E6A4A" }), efeu(r, M, [[38, 176], [46, 146], [38, 120], [48, 96]], { R: 7, farbe: "#6E8040" }), efeu(r, M, [[128, 178], [136, 150], [130, 126]], { R: 6.5, farbe: "#6E8040" }), berstzeichen(82, 162, 56, 6)], buschel(M, [[24, 200, 30, 3], [58, 204, 22, 5], [112, 204, 26, 6], [146, 200, 30, 8]])],
    // Bundle of cylinders in a steel rack with warning stripes
    werk: (r, M) => {
        const E = wandebene(S, 1.62, 0, { vor: 0.1 }), rohrchen = (a, b, w = 7) => { const p = S.p(...a), q = S.p(...b); return linie(L2([p, q]), w + 3.4) + linie(L2([p, q]), w - 1.4, "#E3B24A") + linie(L2([[p[0] - 1.4, p[1] - 1], [q[0] - 1.4, q[1] - 1]]), 1.6, "#FBE6A2") }
        const vier = [[-0.5, "#4F86A0"], [0, "#7DA0A0"], [0.5, "#4F86A0"]].map(([x, f], i) => flasche(r, M, { x, z: 0.52, R: 0.22, h: i === 1 ? 1.1 : 1.0, farbe: f, band: "#F0E2B8", rost: 0.15, rad: "#C2492F" }))
        return [boden([[-0.86, 0.3], [-0.5, 0.02], [0.8, 0.02], [1, 0.5], [0.8, 1.0], [-0.2, 1.05]]), [rohrchen([-0.8, 0.1, 0.92], [-0.8, 1.12, 0.92]), rohrchen([0.8, 0.1, 0.92], [0.8, 1.12, 0.92]), rohrchen([-0.8, 1.12, 0.92], [0.8, 1.12, 0.92]), vier, kiste(S, M, { vor: 0.08, b: 1.7, h: 0.18, t: 0.24, farbe: "#8B9698", w: 2.6 }), warnstreifen(E, 0.0, 0.02, 1.62, 0.14, { farbe: "#E8B83E", schritt: 0.13 }), rohrchen([-0.8, 0.16, 0.2], [-0.8, 0.8, 0.2]), rohrchen([0.8, 0.16, 0.2], [0.8, 0.8, 0.2]), rohrchen([-0.8, 0.74, 0.2], [0.8, 0.74, 0.2]), schlauch("M50 88q8 -22 34 -20t38 20", "#C2492F"), berstzeichen(84, 160, 54)]]
    },
    // Cylinder cart, snowed in and forgotten
    eis: (r, M) => {
        const st = (d, f = "#B0572F") => linie(d, 8.6) + linie(d, 4.4, f) + linie(d, 1.4, heller(f, 0.5)), c = [S.p(-0.32, 1.06, 0.6), S.p(0.32, 1.0, 0.56)], rad = x => [form(kreisPfad(x, 180, 17, 18), F.tinte), form(kreisPfad(x, 180, 13.6, 14.6), "#6C6A66"), form(kreisPfad(x, 180, 7), F.tinte), form(kreisPfad(x, 180, 4.8), "#D9DFDC")]
        return [boden(GAS), [st("M34 178V62q0 -12 -12 -14M134 178V62q0 -12 12 -14M34 84H134"), rad(24), rad(144), flasche(r, M, { x: -0.32, z: 0.6, R: 0.27, h: 1.06, farbe: "#7FA6B8", band: "#F3EFDC", rost: 0.3, kappe: "#EAF1EE" }), flasche(r, M, { x: 0.32, z: 0.56, R: 0.27, h: 1.0, farbe: "#C2684A", band: "#F3EFDC", rost: 0.3, kappe: "#EAF1EE" }), ...c.map(o => haube(r, [[o[0] - 19, o[1] - 7], [o[0] + 19, o[1] - 7], [o[0] + 12, o[1] - 20], [o[0] - 12, o[1] - 20]], 5, { zapfen: 0.7 })), kettenzug([[36, 132], [58, 142], [84, 136], [110, 143], [132, 132]]), berstzeichen(84, 162, 56, 3)], wehe(r, 6, 70, 206, 16), wehe(r, 96, 164, 207, 18)]
    }
}
export const BAU = { mauer: MAUER, container: CONTAINER, saeule: SAEULE, wrack: WRACK, kiste: KISTE, sandsack: SANDSACK, stamm: STAMM, fels: FELS, maschine: MASCHINE, fass: FASS, gasflasche: GASFLASCHE }
export const OBJEKTE = Object.keys(BAU)

// Content of an image: shadow on the ground, the thing with a strong outer rim (filter "rand", see kampffeld.mjs), in front of it grass and snow without a rim
export function hindernis(objekt, gruppe) {
    const saat = 100 + OBJEKTE.indexOf(objekt) * 10 + GRUPPEN.indexOf(gruppe), [unten, oben, ...vorn] = BAU[objekt][gruppe](zufall(saat), LICHT[gruppe])
    return [unten].flat(9).join("") + `<g filter="url(#rand)">${[oben].flat(9).join("")}</g>` + (oben.vorn || "") + vorn.flat(9).join("")
}
void BLICK; void klecks; void dunkler
