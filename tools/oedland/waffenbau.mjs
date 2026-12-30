// Weapon construction: drawing parts and output for all weapon images (waffen.mjs, waffen-*.mjs) and for the modules.
// Dimensions, anchors and layers are defined in the header of waffen.mjs. Everything here is repeatable from fixed seeds.
//
// Structure of an image: every layer (body, barrel, grip …) is a function that returns a list of parts. Every part registers
// its outline. All outlines of a layer lie behind it as a strong ink contour, inside the lines stay fine.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { ausschnitt, kontaktbogen, pngLesen, pngPalette, rahmen, rastern, verkleinern } from "./bildwerk.mjs"
import { F, blatt, dunkler, eckig, feder, federPfad, federn, form, gruppe, heller, kasten, kreisPfad, kurve, linie, misch, rauschen, zufall } from "./stift.mjs"

export { F, blatt, dunkler, eckig, feder, federPfad, federn, form, gruppe, heller, kasten, kreisPfad, kurve, linie, misch, rauschen, zufall }

// Materials of the weapons, tuned to the matte display
export const M = {
    stahl: "#8A989D", brueniert: "#64737B", dunkel: "#4C5B63", blank: "#B3BDBD", guss: "#8B8D86", messing: "#C99B3E", kupfer: "#B87445",
    nuss: "#96603A", eiche: "#B98A52", esche: "#CDAA72", rotholz: "#9A4B30", leder: "#8A5A36", lederhell: "#B07C48", stoff: "#BFB08A", gummi: "#565450",
    oliv: "#7E8650", petrol: "#3F7F83", ocker: "#D8A545", rotlack: "#B4452F", weiss: "#E4DCC6", schwarz: "#3A4348", loch: "#231D1A"
}

// ---- State of the layer currently being drawn

const lage = { strich: 1, fein: true, umriss: [], stapel: [], nr: 0, kachel: 0.92 }
export const istFein = () => lage.fein
export const id = () => "q" + (++lage.nr)
const deck = o => o === undefined || o === 1 ? "" : ` opacity="${o}"`
const n1 = v => String(Math.round(v * 10) / 10)
// Register an outline: d as an area, or with breite as a line
export function umriss(d, breite = 0, extra = 0) {
    const t = lage.stapel.join(" "), s = 8.4 * lage.strich + extra
    lage.umriss.push(`<path d="${d}" fill="${breite ? "none" : F.tinte}" fill-rule="evenodd" stroke="${F.tinte}" stroke-width="${n1(breite + s)}" stroke-linejoin="round" stroke-linecap="round"${t ? ` transform="${t}"` : ""}/>`)
}
// Draw content shifted or rotated, including its outline: mit("rotate(12 300 200)", () => [ … ])
export function mit(t, inhalt) { lage.stapel.push(t); const g = gruppe(inhalt(), t); lage.stapel.pop(); return g }
// Draw only in the large rendering
export const nurFein = f => lage.fein ? f() : ""

// ---- Geometry

// Points along the soft line through pts (same rounding as kurve)
export function glatt(pts, je = 14) {
    const out = [], n = pts.length
    for (let i = 0; i < n - 1; i++) {
        const b = pts[i], c = pts[i + 1], a = b[2] ? b : pts[Math.max(0, i - 1)], e = c[2] ? c : pts[Math.min(n - 1, i + 2)]
        const p = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], q = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
        for (let k = 0; k < je; k++) { const t = k / je, s = 1 - t; out.push([0, 1].map(j => s * s * s * b[j] + 3 * s * s * t * p[j] + 3 * s * t * t * q[j] + t * t * t * c[j])) }
    }
    out.push(pts[n - 1].slice(0, 2)); return out
}
// Path: f(t) → [x, y, nx, ny] for t from 0 to 1 by length. n points to the right of the running direction (so downwards for x to the right)
export function bahn(pts) {
    const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const g = l[l.length - 1], f = t => {
        const s = Math.max(0, Math.min(1, t)) * g; let i = 1; while (i < l.length - 1 && l[i] < s) i++
        const a = pts[i - 1], b = pts[i], u = (s - l[i - 1]) / (l[i] - l[i - 1] || 1), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1
        return [a[0] + dx * u, a[1] + dy * u, -dy / m, dx / m]
    }
    f.lang = g; return f
}
// Offset a polygon inwards
export function einzug(pts, b) {
    const n = pts.length; let fl = 0
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; fl += p[0] * q[1] - q[0] * p[1] }
    const s = fl > 0 ? 1 : -1, kante = i => { const p = pts[(i + n) % n], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * s, ny = dx / l * s; return [p[0] + nx * b, p[1] + ny * b, dx / l, dy / l] }
    return pts.map((p, i) => { const a = kante((i - 1 + n) % n), c = kante(i), det = a[2] * c[3] - a[3] * c[2]; if (Math.abs(det) < 0.05) return [c[0], c[1]]; const t = ((c[0] - a[0]) * c[3] - (c[1] - a[1]) * c[2]) / det; return [a[0] + a[2] * t, a[1] + a[3] * t] })
}

// ---- Areas

// A single texture tile placed so that it covers the shape (the full grid from stift.mjs costs many times as much per part)
const grenzen = d => { const z = handstrich(d, 0, 0).match(/-?\d*\.?\d+/g).map(Number); let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < z.length; i += 2) { a = Math.min(a, z[i]); c = Math.max(c, z[i]); b = Math.min(b, z[i + 1]); e = Math.max(e, z[i + 1]) } return [a, b, c - a, e - b] }
const kachelKorn = (art, o, g) => {
    lage.nr++; const T = 1024 * lage.kachel, frei = [Math.max(0, T - g[2] - 12), Math.max(0, T - g[3] - 12)], x0 = g[0] - 6 - lage.nr * 397 % 1024 / 1024 * frei[0], y0 = g[1] - 6 - lage.nr * 631 % 1024 / 1024 * frei[1]; let r = ""
    for (let x = x0; x < g[0] + g[2] + 6; x += T) for (let y = y0; y < g[1] + g[3] + 6; y += T) r += `<use href="#${art}0" x="${n1(x)}" y="${n1(y)}"${deck(o)}/>`
    return r
}
export function clip(d, inhalt) { const c = id(); return `<clipPath id="${c}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${c})">${[inhalt].flat(9).join("")}</g>` }
// Hard hem on side (dx, dy) of a shape: shadow for positive, light for negative values. Use only inside a clip.
export const saum = (d, dx, dy, farbe, o, art) => { const p = `M-600-600H2600V1800H-600Z${d}`, t = `transform="translate(${n1(-dx)} ${n1(-dy)})"`; return `<path d="${p}" fill="${farbe}" fill-rule="evenodd" ${t}${deck(o)}/>` + (art ? `<path d="${p}" fill="url(#${art})" fill-rule="evenodd" ${t} opacity="0.55"/>` : "") }
// Basic building block: coloured area with grain, hard shadow hem bottom right, light hem top left and fine inner outline
//   innen: drawing that is clipped to the shape · aussen: false registers no outline (small attached parts inside the shape)
const hell = f => [0.3, 0.59, 0.11].reduce((s, g, i) => s + g * parseInt(f.slice(1 + i * 2, 3 + i * 2), 16), 0)
export function teil(d, farbe, { w = 3, innen = [], licht = 3, schatten = 8, art = "s", schmutz = 0.22, rost = 0, aussen = true, wash = 0.8, lo = 0.75, so = 0.5 } = {}) {
    if (aussen) umriss(d)
    const g = grenzen(d), r = [`<path d="${d}" fill="${farbe}" fill-rule="evenodd"/>`, kachelKorn("wash", wash, g)]
    if (schmutz) r.push(kachelKorn("schmutz", schmutz * (hell(farbe) > 165 ? 0.55 : 1), g))      // light areas otherwise get blotchy with dirt
    if (rost) r.push(kachelKorn("rost" + (rost > 0.6 ? 3 : rost > 0.3 ? 2 : 1), Math.min(1, 0.55 + rost / 2), g))
    if (schatten) r.push(saum(d, schatten * 0.55, schatten, dunkler(farbe, 0.5), so, lage.fein ? art : ""))
    if (licht) r.push(saum(d, -licht * 0.6, -licht, heller(farbe, 0.6), lo))
    r.push(innen)
    return clip(d, r) + (w ? `<path d="${d}" fill="none" stroke="${F.tinte}" stroke-width="${n1(w * (lage.strich > 1 ? 1 + (lage.strich - 1) * 0.6 : 1))}" stroke-linejoin="round" stroke-linecap="round"/>` : "")
}
// Polygon with chamfered edges: every edge light or dark depending on its position to the light (top left)
export function platte(pts, farbe, { fase = 7, innen = [], ...o } = {}) {
    const i2 = einzug(pts, fase), n = pts.length; let fl = 0
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; fl += p[0] * q[1] - q[0] * p[1] }
    const s = fl > 0 ? 1 : -1, fas = pts.map((p, i) => { const q = pts[(i + 1) % n], a = i2[i], b = i2[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, h = (dy / l * -0.5 + -dx / l * -0.86) * s * -1
        return form(eckig([p, q, b, a]), h < 0 ? heller(farbe, -h * 0.62) : dunkler(farbe, h * 0.5), 0.92) })
    return teil(eckig(pts), farbe, Object.assign({ licht: 0, schatten: 0 }, o, { innen: [innen, fas, linie(eckig(i2), 1.4, dunkler(farbe, 0.55), 0.5)] }))
}
// Lying pipe: hard bands of light and shadow, optionally tapered (r2)
export function rohr(x1, x2, y, r, farbe, { r2 = r, innen = [], band = 1, saat = Math.round(x1 + y), enden = 0, ...o } = {}) {
    const d = enden ? `M${n1(x1 + enden)} ${n1(y - r)}L${n1(x2 - enden)} ${n1(y - r2)}Q${n1(x2)} ${n1(y - r2)} ${n1(x2)} ${n1(y - r2 + enden)}V${n1(y + r2 - enden)}Q${n1(x2)} ${n1(y + r2)} ${n1(x2 - enden)} ${n1(y + r2)}L${n1(x1 + enden)} ${n1(y + r)}Q${n1(x1)} ${n1(y + r)} ${n1(x1)} ${n1(y + r - enden)}V${n1(y - r + enden)}Q${n1(x1)} ${n1(y - r)} ${n1(x1 + enden)} ${n1(y - r)}Z` : eckig([[x1, y - r], [x2, y - r2], [x2, y + r2], [x1, y + r]])
    const st = (a, b, f, op) => form(eckig([[x1, y + r * a], [x2, y + r2 * a], [x2, y + r2 * b], [x1, y + r * b]]), f, op), z = zufall(saat), b = []
    for (let x = x1 - 10; x < x2;) { const l = z.von(90, 260), e = Math.min(x2 + 6, x + l), m = (x + e) / 2, a = z.von(-0.62, -0.42), q = s => r + (r2 - r) * (s - x1) / (x2 - x1 || 1); b.push(federPfad([[x, y + q(x) * a], [m, y + q(m) * a], [e, y + q(e) * a]], r * z.von(0.3, 0.42), { an: 0.35, ab: 0.2 })); x = e + z.von(-4, 16) }
    return teil(d, farbe, Object.assign({ licht: 0, schatten: 0 }, o, { innen: [st(-1.1, -0.8, dunkler(farbe, 0.2), 0.55), band ? form(b.join(""), heller(farbe, 0.62), 0.92 * band) : "", st(0.22, 1.1, dunkler(farbe, 0.42), 0.62), lage.fein ? form(eckig([[x1, y + r * 0.22], [x2, y + r2 * 0.22], [x2, y + r2 * 1.1], [x1, y + r * 1.1]]), "url(#s)", 0.45) : "", st(0.6, 1.1, dunkler(farbe, 0.62), 0.55), r > 7 ? st(0.8, 0.93, heller(farbe, 0.3), 0.4) : "", innen] }))
}
// Upright or slanted pipe between two points
export const rohrVon = (a, b, r, farbe, o = {}) => { const w = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return mit(`rotate(${n1(w)} ${n1(a[0])} ${n1(a[1])})`, () => [rohr(a[0], a[0] + l, a[1], r, farbe, o)]) }
// Bent band or wire of constant width (trigger guard, wire stock, cable)
export function strang(d, w, farbe, { glanz = 0.7, dunkelseite = 0.5, mehr = 0 } = {}) {
    umriss(d, w, mehr)
    const s = (b, f, o, dx = 0, dy = 0) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${n1(b)}" stroke-linecap="round" stroke-linejoin="round"${deck(o)}${dx || dy ? ` transform="translate(${n1(dx)} ${n1(dy)})"` : ""}/>`
    return s(w + 3.4 * Math.min(1.6, lage.strich), F.tinte) + s(w, dunkler(farbe, dunkelseite)) + s(w * 0.72, farbe, 1, -w * 0.12, -w * 0.13) + (glanz ? s(Math.max(1.2, w * 0.22), heller(farbe, 0.65), glanz, -w * 0.24, -w * 0.25) : "")
}

// ---- Surfaces

// Wood grain along an axis. breite: how far across the axis
export function maserung(achse, breite, { n = 26, farbe = F.braun, saat = 1, kraft = 1 } = {}) {
    if (!lage.fein) n = Math.round(n / 3)
    const f = bahn(glatt(achse)), z = zufall(saat), r = rauschen(saat + 7), dunkel = [], hell = [], breit = []
    for (let i = 0; i < n; i++) {
        const u = z.von(-0.5, 0.5) * breite, a = z.von(-0.1, 0.75), l = z.von(0.12, 0.5), pts = [], m = Math.max(4, Math.round(l * f.lang / 28))
        for (let k = 0; k <= m; k++) { const t = a + l * k / m, p = f(t), q = u + r(t * 5 + 3, u / 26) * Math.min(breite * 0.07, f.lang * 0.018); pts.push([p[0] + p[2] * q, p[1] + p[3] * q]) }
        if (i % 5 === 0) breit.push(federPfad(pts, z.von(7, 14), { an: 0.2, ab: 0.1 })); else (i % 3 ? dunkel : hell).push(federPfad(pts, z.von(1.4, 3.1), { an: 0.1, ab: 0.05 }))
    }
    return form(breit.join(""), farbe, 0.17 * kraft) + form(hell.join(""), "#F3D9A6", 0.4 * kraft) + form(dunkel.join(""), dunkler(farbe, 0.3), 0.62 * kraft)
}
export const ast = (x, y, r, farbe = F.braun, winkel = 0) => nurFein(() => gruppe([form(kreisPfad(x, y, r * 1.7, r), farbe, 0.35), linie(kreisPfad(x, y, r * 1.7, r), 1.6, dunkler(farbe, 0.4), 0.7), linie(kreisPfad(x + r * 0.15, y, r * 1.05, r * 0.56), 1.4, dunkler(farbe, 0.4), 0.7), form(kreisPfad(x + r * 0.2, y, r * 0.5, r * 0.26), dunkler(farbe, 0.6), 0.85)], `rotate(${winkel} ${x} ${y})`))
// Checkering (cut diamond pattern) in a shape
export const fischhaut = (d, farbe, { abstand = 9, winkel = 28 } = {}) => {
    const l = []; for (let i = -90; i < 260; i++) l.push(`M${i * abstand} -800V1400`)
    const s = (w, f, o, a) => `<g transform="rotate(${a} 700 260)"><path d="${l.join("")}" fill="none" stroke="${f}" stroke-width="${w}"${deck(o)}/></g>`
    return !lage.fein ? clip(d, [form(d, dunkler(farbe, 0.35), 0.8)]) : clip(d, [form(d, dunkler(farbe, 0.22)), s(1.9, dunkler(farbe, 0.7), 0.85, 90 - winkel), s(1.9, dunkler(farbe, 0.7), 0.85, winkel - 90), `<g transform="translate(1.6 1.8)">${s(1, heller(farbe, 0.5), 0.55, 90 - winkel)}</g>`]) + linie(d, 2.2, F.tinte)
}
// Irregular blotch
export function fleckPfad(x, y, r, saat, { ry = r, n = 11, zack = 0.34 } = {}) { const z = zufall(saat); return kurve(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = 1 + z.um(zack); return [x + Math.cos(a) * r * q, y + Math.sin(a) * ry * q] }), true) }
// Rust nest: several blisters grown into each other with halo, core, crumbs and runs downwards
export function rostfleck(x, y, r, saat = 1, { ry = r * 0.62, lauf = 0 } = {}) {
    const z = zufall(saat * 31 + 5), k = [], b = [[x, y, 1], ...Array.from({ length: 4 }, () => [x + z.um(r * 1.1), y + z.um(ry * 0.8), z.von(0.3, 0.65)])]
    const alle = (g, s) => b.map(([bx, by, q], i) => fleckPfad(bx, by, r * q * g, saat * 7 + i + s, { ry: ry * q * g, zack: 0.42 })).join("")
    for (let i = 0; i < (lage.fein ? 14 : 0); i++) { const a = z() * 7, q = z.von(1.2, 2.3); k.push(kreisPfad(x + Math.cos(a) * r * q, y + Math.sin(a) * ry * q, z.von(0.7, 2.1))) }
    const s = []; for (let i = 0; i < lauf; i++) { const sx = x + z.um(r * 0.8), l = z.von(12, 34); s.push(federPfad([[sx, y], [sx + z.um(2), y + ry * 0.7 + l * 0.6], [sx + z.um(3), y + ry * 0.7 + l]], z.von(3, 6.5), { an: 1, ab: 0.1, mitte: 0.1 })) }
    const mehr = p => p.replace(/Z/g, "Z ")
    return form(s.join(""), F.rost, 0.6) + `<path d="${mehr(alle(1.16, 0))}" fill="#C08457" opacity="0.8"/>` + form(alle(1, 0), F.rost, 0.95) + (lage.fein ? form(alle(0.55, 3), "#7A2F18", 0.75) + form(k.join(""), F.rost, 0.85) : "")
}
// Rust along an edge or seam, grows towards side n of the path (seite -1: opposite side)
export const rostkante = (pts, breite, saat = 1, { seite = 1, luecke = -0.05 } = {}) => lage.fein ? abrieb(pts, breite * 1.35, "#C08457", saat, { luecke: luecke - 0.12, o: 0.75, seite }) + abrieb(pts, breite, F.rost, saat, { luecke, o: 0.95, seite }) + abrieb(pts, breite * 0.6, "#7A2F18", saat, { luecke: luecke + 0.22, o: 0.8, seite }) : abrieb(pts, breite * 1.2, F.rost, saat, { luecke, seite })
// Worn edge: light, broken splinters along a line
export function abrieb(pts, breite, farbe = F.stahlhell, saat = 1, { luecke = 0.05, o = 0.9, seite = 1 } = {}) {
    if (!lage.fein && farbe !== F.rost) return ""
    const f = bahn(pts), r = rauschen(saat), out = []; let lauf = [], n = Math.max(8, Math.round(f.lang / 4))
    const zu = () => { if (lauf.length > 2) out.push(eckig([...lauf.map(p => [p[0], p[1]]), ...lauf.reverse().map(p => [p[0] + p[2] * p[4] * seite, p[1] + p[3] * p[4] * seite])])); lauf = [] }
    for (let i = 0; i <= n; i++) { const t = i / n, v = r(t * f.lang / 17, 0.5) * 0.7 + r(t * f.lang / 6, 7.5) * 0.45; if (v > luecke) lauf.push([...f(t), (v - luecke) * breite * 1.6]); else zu() }
    zu(); return form(out.join(""), farbe, o)
}
// Scratch: light tear with a dark companion
export function kratzer(x, y, w, h, n, saat, { winkel = -24, farbe = "#EDEBDD", lang = 34 } = {}) {
    if (!lage.fein) return ""
    const z = zufall(saat), a = [], b = []
    for (let i = 0; i < n; i++) { const px = x + z() * w, py = y + z() * h, q = (winkel + z.um(26)) * Math.PI / 180, l = z.von(0.3, 1) * lang, p = [[px, py], [px + Math.cos(q) * l, py + Math.sin(q) * l]]; a.push(federPfad(p, z.von(1.3, 2.4))); b.push(federPfad(p.map(k => [k[0] + 0.8, k[1] + 1.8]), 1.4)) }
    return form(b.join(""), F.tinte, 0.42) + form(a.join(""), farbe, 0.85)
}
// Chipped paint: bare metal with a dark edge
export const platzer = (x, y, r, saat, blank = M.blank, ry = r * 0.6) => { const d = fleckPfad(x, y, r, saat, { ry, zack: 0.5, n: 9 }); return form(d, dunkler(blank, 0.6), 0.9) + gruppe(form(fleckPfad(x, y, r * 0.84, saat, { ry: ry * 0.8, zack: 0.5, n: 9 }), blank), "translate(0.8 1.2)") }
// Small invented symbols: dots, bars, rings, angles, never letters
export function gravur(x, y, w, h, saat, farbe = F.tinte, o = 0.75, st = 2) {
    if (!lage.fein) return ""
    const z = zufall(saat), b = h * 0.55, l = []; let alt = -1
    for (let q = x; q < x + w - b * 0.6; q += b * 1.5) {
        let a = Math.floor(z() * 6); if (a === alt) a = (a + 1) % 6; alt = a
        const m = y + h / 2, r = b * 0.42, c = q + b / 2
        l.push([`M${n1(c)} ${n1(y)}v${n1(h)}`, `M${n1(q)} ${n1(m - h * 0.28)}h${n1(b)}M${n1(q)} ${n1(m + h * 0.28)}h${n1(b)}`, kreisPfad(c, m, r), `M${n1(q)} ${n1(m)}h${n1(b)}M${n1(c)} ${n1(m - h * 0.42)}v0.1M${n1(c)} ${n1(m + h * 0.42)}v0.1`, `M${n1(c)} ${n1(m - h * 0.3)}v0.1M${n1(c)} ${n1(m + h * 0.3)}v0.1`, `M${n1(q + b * 0.2)} ${n1(y)}v${n1(h)}M${n1(q + b * 0.8)} ${n1(y)}v${n1(h)}`][a])
    }
    return linie(l.join(""), st, farbe, o)
}export const zaehlstriche = (x, y, h, n, farbe = F.tinte, o = 0.8) => nurFein(() => { const l = []; for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), k = i % 5, q = x + g * h * 1.7 + k * h * 0.27; l.push(k < 4 ? `M${n1(q)} ${n1(y)}l1.5 ${n1(h)}` : `M${n1(q - h * 1.25)} ${n1(y + h * 0.72)}l${n1(h * 1.4)} ${n1(-h * 0.5)}`) } return linie(l.join(""), 2.2, farbe, o) })
// Shadow that a part casts on what is below (free shape, dark and hatched)
export const wurf = (d, o = 0.4) => form(d, F.tinte, o) + (lage.fein ? form(d, "url(#s)", 0.6) : "")

// Weld seam: scaled bead along a line
export function naht(pts, r = 5, farbe = M.stahl) {
    const f = bahn(glatt(pts)), n = Math.max(2, Math.round(f.lang / (r * 1.05))), out = []
    for (let i = n; i >= 0; i--) { const p = f(i / n), d = kreisPfad(p[0], p[1], r * (0.92 + 0.12 * (i % 3 - 1)), r); out.push(form(d, F.tinte), gruppe([form(kreisPfad(p[0], p[1], r * 0.74, r * 0.78), dunkler(farbe, 0.12)), form(kreisPfad(p[0] - r * 0.2, p[1] - r * 0.28, r * 0.34, r * 0.3), heller(farbe, 0.6))])) }
    return lage.fein ? out.join("") : linie(kurve(pts), r * 1.6)
}
// Temper colours: jagged bands of brown, violet and blue where steel got hot
export const anlauf = (x1, x2, y, r, saat = Math.round(x1)) => {
    const z = zufall(saat), l = x2 - x1, rand = t => [-1, -0.4, 0.2, 1].map(v => [x1 + l * t + z.um(l * 0.06), y + r * v]), g = [0, 0.3, 0.62, 1].map(rand)
    return [["#A87440", 0.42], ["#7F5A86", 0.34], ["#567FA0", 0.36]].map(([f, o], i) => form(kurve([...g[i].map((p, k) => k === 0 || k === 3 ? [...p, 1] : p), ...g[i + 1].slice().reverse().map((p, k) => k === 0 || k === 3 ? [...p, 1] : p)], true), f, o)).join("")
}
// Tassel of horsehair or fringes, hangs from (x, y)
export function quaste(x, y, l, b, farbe, saat = 1, bund = M.rotlack) {
    const z = zufall(saat), h = [], d = kurve([[x - b * 0.18, y + 6, 1], [x - b * 0.42, y + l * 0.5], [x - b * 0.5, y + l * 0.92, 1], [x - b * 0.2, y + l * 0.86], [x - b * 0.05, y + l], [x + b * 0.2, y + l * 0.88], [x + b * 0.52, y + l * 0.95, 1], [x + b * 0.4, y + l * 0.45], [x + b * 0.18, y + 6, 1]], true)
    for (let i = 0; i < 11; i++) { const u = z.um(0.44); h.push([[x + u * b * 0.3, y + 10], [x + u * b * 0.8 + z.um(2), y + l * 0.5], [x + u * b + z.um(3), y + l * z.von(0.75, 0.98)]]) }
    return teil(d, farbe, { schatten: b * 0.22, licht: 2, innen: [federn(h, 2.4, { farbe: dunkler(farbe, 0.6) }), federn(h.map(p => p.map(q => [q[0] - 2, q[1]])), 1.4, { farbe: heller(farbe, 0.5) })] }) + teil(kasten(x - b * 0.26, y - 2, b * 0.52, 14, 4), bund, { schatten: 4, licht: 2, w: 2.4 })
}
// ---- Small parts

export function schraube(x, y, r = 9, { farbe = M.blank, winkel = 35, art = "schlitz", rost = 0, saat = Math.round(x + y) } = {}) {
    const a = winkel * Math.PI / 180, c = Math.cos(a) * r * 0.86, s = Math.sin(a) * r * 0.86, k = kreisPfad(x, y, r), q = []
    if (art === "schlitz" || art === "kreuz") q.push(linie(`M${n1(x - c)} ${n1(y - s)}L${n1(x + c)} ${n1(y + s)}`, r * 0.32, F.tinte), nurFein(() => linie(`M${n1(x - c + 1)} ${n1(y - s + 1.6)}L${n1(x + c + 1)} ${n1(y + s + 1.6)}`, 1, heller(farbe, 0.7), 0.8)))
    if (art === "kreuz") q.push(linie(`M${n1(x + s)} ${n1(y - c)}L${n1(x - s)} ${n1(y + c)}`, r * 0.32, F.tinte))
    if (art === "sechs") { const h = Array.from({ length: 6 }, (_, i) => [x + Math.cos(a + i * Math.PI / 3) * r * 0.98, y + Math.sin(a + i * Math.PI / 3) * r * 0.98]); return [wurf(kreisPfad(x + r * 0.2, y + r * 0.32, r * 1.32), 0.35), teil(kreisPfad(x, y, r * 1.28), dunkler(farbe, 0.2), { w: 2, licht: 1.4, schatten: 2, schmutz: 0 }), teil(eckig(h), farbe, { w: 2.2, licht: 2, schatten: r * 0.4, schmutz: 0, rost: rost ? 0.9 : 0 }), nurFein(() => linie(kreisPfad(x, y, r * 0.42), 1.4, dunkler(farbe, 0.5), 0.8))].join("") }
    if (art === "stift") q.push(form(kreisPfad(x, y, r * 0.36), dunkler(farbe, 0.6)))
    return [wurf(kreisPfad(x + r * 0.22, y + r * 0.34, r * 1.12), 0.35), teil(k, farbe, { w: 2.2, licht: r * 0.24, schatten: r * 0.42, schmutz: 0, innen: q }), rost ? clip(kreisPfad(x, y, r * 1.8), rostfleck(x + r * 0.4, y + r * 0.7, r * 0.8, saat)) : ""].join("")
}
export const schrauben = (liste, r, o) => liste.map(([x, y], i) => schraube(x, y, r, Object.assign({}, o, { winkel: (i * 67 + x) % 180 }))).join("")
export const niete = (x, y, r = 5, farbe = M.blank) => wurf(kreisPfad(x + 1.4, y + 2, r * 1.1), 0.4) + form(kreisPfad(x, y, r), F.tinte) + form(kreisPfad(x, y, r - 1.4), farbe) + form(kreisPfad(x + r * 0.16, y + r * 0.22, r - 2.4), dunkler(farbe, 0.28)) + form(kreisPfad(x - r * 0.26, y - r * 0.3, r * 0.32), heller(farbe, 0.8))
export const nieten = (liste, r, f) => liste.map(([x, y]) => niete(x, y, r, f)).join("")
// Hole with a chamfer: dark, a light edge bottom right
export const loch = (d, farbe = M.stahl) => gruppe(linie(d, 2.4, heller(farbe, 0.6), 0.85), "translate(1.2 1.6)") + form(d, M.loch) + linie(d, 2.4 * Math.min(1.5, lage.strich))
export const loecher = (liste, r, farbe) => loch(liste.map(([x, y]) => kreisPfad(x, y, r)).join(""), farbe)
// Grooves (slide serrations, finger grooves): slanted notches with a light edge
export function rillen(x1, x2, y1, y2, n, farbe, { schraeg = 0, w = 3.4 } = {}) {
    if (!lage.fein) n = Math.ceil(n / 2)
    const a = [], b = []
    for (let i = 0; i < n; i++) { const x = x1 + (x2 - x1) * (n > 1 ? i / (n - 1) : 0.5); a.push(federPfad([[x + schraeg, y1], [x, y2]], w * (lage.fein ? 1 : 1.8), { an: 0.55, ab: 0.45 })); b.push(federPfad([[x + schraeg + w * 0.75, y1 + 1], [x + w * 0.75, y2 - 1]], w * 0.55, { an: 0.4, ab: 0.3 })) }
    return form(b.join(""), heller(farbe, 0.6), 0.8) + form(a.join(""), dunkler(farbe, 0.8), 0.95)
}
// Coil spring, lying
export function spirale(x1, x2, y, r, n, farbe = M.blank, w = 5) {
    const s = (x2 - x1) / n, h = [], v = []
    for (let i = 0; i < n; i++) { const x = x1 + i * s; h.push(`M${n1(x + s * 0.5)} ${n1(y + r)}L${n1(x + s)} ${n1(y - r)}`); v.push(`M${n1(x)} ${n1(y - r)}L${n1(x + s * 0.5)} ${n1(y + r)}`) }
    return strang(h.join(""), w * 0.85, dunkler(farbe, 0.45), { glanz: 0 }) + strang(v.join(""), w, farbe)
}
// Cartridge: head on the left, bullet on the right (rotate with mit())
export const patrone = (x, y, l, r, { huelse = M.messing, kopf = M.kupfer, schrot = false } = {}) => schrot
    ? [rohr(x, x + l * 0.3, y, r, huelse, { w: 2.2, schmutz: 0 }), rohr(x + l * 0.3, x + l, y, r * 0.96, kopf, { w: 2.2, schmutz: 0.1 }), rohr(x - 3, x + 2, y, r * 1.12, huelse, { w: 1.8, schmutz: 0 })].join("")
    : [teil(kurve([[x + l * 0.6, y - r * 0.62, 1], [x + l * 0.8, y - r * 0.5], [x + l, y, 1], [x + l * 0.8, y + r * 0.5], [x + l * 0.6, y + r * 0.62, 1]], true), kopf, { w: 2.2, licht: 1.6, schatten: 3, schmutz: 0 }), teil(eckig([[x, y - r], [x + l * 0.5, y - r * 0.94], [x + l * 0.6, y - r * 0.64], [x + l * 0.66, y - r * 0.64], [x + l * 0.66, y + r * 0.64], [x + l * 0.6, y + r * 0.64], [x + l * 0.5, y + r * 0.94], [x, y + r]]), huelse, { w: 2.2, licht: r * 0.3, schatten: r * 0.6, schmutz: 0 }), rohr(x - 3, x + 2, y, r * 1.1, huelse, { w: 1.8, schmutz: 0 })].join("")
// Barrel sleeve: knurled ring into which every barrel is screwed. The right face lies at x2.
export const muffe = (x1, x2, y, r, farbe = M.stahl, { n = 7 } = {}) => rohr(x1, x2, y, r, farbe, { enden: 4, innen: [rillen(x1 + 6, x2 - 6, y - r + 3, y + r - 3, n, farbe, { w: 2.6 })] })
// Muzzle: face seen slightly at an angle with a dark bore
export const muendung = (x, y, r, farbe = M.stahl, bohrung = 0.56) => teil(kreisPfad(x, y, r * 0.36, r), heller(farbe, 0.15), { w: 2.6, licht: 2, schatten: r * 0.2, schmutz: 0 }) + form(kreisPfad(x + r * 0.05, y, r * 0.36 * bohrung, r * bohrung), M.loch)
// Trigger blade
export const zunge = (x, y, h = 40, farbe = M.blank, w = 11) => teil(kurve([[x - w * 0.7, y - 6, 1], [x + w * 0.7, y - 6, 1], [x + w * 0.62, y + h * 0.3], [x + w * 0.95, y + h * 0.66], [x + w * 1.55, y + h * 0.98], [x + w * 0.9, y + h, 1], [x + w * 0.05, y + h * 0.76], [x - w * 0.5, y + h * 0.36]], true), farbe, { w: 2.6, licht: 2, schatten: 4, schmutz: 0 })
// Wrapping of leather, cloth, cord or tape along an axis
//   n: turns · schraeg: offset per turn as a fraction · wulst: how round the edges are
export function wicklung(achse, breite, n, farbe, { von = 0, bis = 1, schraeg = 0.5, wulst = 3, saat = 1, art = "s", naht = false, farbe2, schmutz = 0.35, w = 2.4 } = {}) {
    const f = bahn(glatt(achse)), z = zufall(saat), out = [], s = (bis - von) / n, at = (t, u) => { const p = f(t), b = typeof breite === "function" ? breite(t) : breite; return [p[0] + p[2] * b / 2 * u, p[1] + p[3] * b / 2 * u] }
    if (!lage.fein) n = Math.max(3, Math.round(n * 0.7))
    for (let i = 0; i < n; i++) {
        const j = s * 0.12, a = von + i * s + z.um(j), b = a + s * 1.12, v = s * schraeg, p0 = at(a, -1), p1 = at(b, -1), q1 = at(b + v, 1), q0 = at(a + v, 1), m0 = f((a + b) / 2), m1 = f((a + b) / 2 + v), br = (typeof breite === "function" ? breite((a + b) / 2) : breite) / 2 + wulst
        const d = kurve([[...p0, 1], [m0[0] - m0[2] * br, m0[1] - m0[3] * br], [...p1, 1], [...q1, 1], [m1[0] + m1[2] * br, m1[1] + m1[3] * br], [...q0, 1]], true)
        out.push(teil(d, farbe2 && i % 2 ? farbe2 : z() > 0.5 ? farbe : dunkler(farbe, 0.08), { w, licht: 2.4, schatten: Math.max(3, s * f.lang * 0.24), schmutz, art }))
        if (naht && lage.fein) { const l = [], u0 = at((a + b) / 2, -0.8), u1 = at((a + b) / 2 + v, 0.8); for (let k = 0; k < 7; k++) { const t = k / 7, t2 = t + 0.07; l.push(`M${n1(u0[0] + (u1[0] - u0[0]) * t)} ${n1(u0[1] + (u1[1] - u0[1]) * t)}L${n1(u0[0] + (u1[0] - u0[0]) * t2)} ${n1(u0[1] + (u1[1] - u0[1]) * t2)}`) } out.push(linie(l.join(""), 2, heller(farbe, 0.6), 0.9)) }
    }
    return out.join("")
}
// Adhesive tape across a part: one layer with fibres, creases and a frayed end
export function klebeband(x, y1, y2, w, farbe = "#A9A79A", { schraeg = 6, saat = Math.round(x), lagen = 2 } = {}) {
    const z = zufall(saat), out = []
    for (let i = 0; i < lagen; i++) {
        const q = x + i * w * 0.42 + z.um(3), s = schraeg + z.um(3), d = eckig([[q + s, y1 - 3 - i], [q + w + s + z.um(2), y1 - 3 - i], [q + w - s, y2 + 3 + i], [q - s + z.um(2), y2 + 3 + i]])
        const f = []; if (lage.fein) for (let k = 0; k < 6; k++) { const yy = y1 + (y2 - y1) * (k + z()) / 6; f.push([[q - 8, yy], [q + w * z.von(0.4, 0.7), yy + z.um(3)], [q + w + 8, yy + z.um(3)]]) }
        out.push(teil(d, i % 2 ? dunkler(farbe, 0.08) : farbe, { w: 2.4, licht: 2.4, schatten: 6, schmutz: 0.5, innen: [federn(f, 1.5, { farbe: dunkler(farbe, 0.55), o: 0.5 })] }))
    }
    return out.join("")
}
// Sight rail with cross slots, bottom edge at y
export function schiene(x1, x2, y, h = 12, farbe = M.brueniert, teilung = 18) {
    const p = [[x1, y], [x1, y - h]]; for (let x = x1; x + teilung <= x2 + 1; x += teilung) p.push([x + teilung * 0.62, y - h], [x + teilung * 0.62, y - h * 0.42], [x + teilung, y - h * 0.42], [x + teilung, y - h])
    p.push([x2, y - h], [x2, y]); return teil(eckig(p), farbe, { w: 2.4, licht: 2.4, schatten: 3 })
}
// Sling loop: small wire ring on an eyelet
export const oese = (x, y, farbe = M.stahl, r = 11, unten = true) => strang(kurve(unten ? [[x - r * 0.7, y, 1], [x - r, y + r * 1.5], [x, y + r * 2], [x + r, y + r * 1.5], [x + r * 0.7, y, 1]] : [[x - r * 0.7, y, 1], [x - r, y - r * 1.5], [x, y - r * 2], [x + r, y - r * 1.5], [x + r * 0.7, y, 1]]), 4.4, farbe)

// ---- Hand stroke: jitters paths by calculation instead of with the "tusche" filter. The edges stay smooth that way, and the field is the same
// for all layers, so body and base parts fit together exactly. Long straight lines are subdivided for this.

const r1 = rauschen(41), r2_ = rauschen(97), r3 = rauschen(203)
const zitter = (x, y, a, v) => [x + a * (1.5 * r1(x / 37, y / 37) + 0.5 * r2_(x / 13 + 5, y / 13)) + v * r3(x / 21, y / 21), y + a * (1.5 * r1(x / 37 + 60, y / 37) + 0.5 * r2_(x / 13, y / 13 + 80)) + v * r3(x / 21 + 30, y / 21)]
export function handstrich(d, a = 1, v = 0) {
    const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], out = []; let i = 0, c = "", x = 0, y = 0, sx = 0, sy = 0, kx = 0, ky = 0
    const z = (px, py) => { const p = zitter(px, py, a, v); return n1(p[0]) + " " + n1(p[1]) }, num = () => Number(t[i++])
    const zu = (nx, ny) => { const dx = nx - x, dy = ny - y, l = Math.hypot(dx, dy), n = l > 1500 ? 1 : Math.max(1, Math.ceil(l / 26)); if (l < 7 || l > 1500) out.push("L" + z(nx, ny)); else for (let k = 0; k < n; k++) out.push("C" + z(x + dx * (k + 1 / 3) / n, y + dy * (k + 1 / 3) / n) + " " + z(x + dx * (k + 2 / 3) / n, y + dy * (k + 2 / 3) / n) + " " + z(x + dx * (k + 1) / n, y + dy * (k + 1) / n)); x = nx; y = ny }
    const bogen = (ax, ay, bx, by, ex, ey) => { out.push("C" + z(ax, ay) + " " + z(bx, by) + " " + z(ex, ey)); x = ex; y = ey }
    while (i < t.length) {
        if (/[a-zA-Z]/.test(t[i])) c = t[i++]
        const rel = c === c.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0, C = c.toUpperCase()
        if (C === "Z") { if (Math.hypot(sx - x, sy - y) > 0.3) zu(sx, sy); out.push("Z"); x = sx; y = sy; c = "" }
        else if (C === "M") { x = ox + num(); y = oy + num(); sx = x; sy = y; out.push("M" + z(x, y)); c = rel ? "l" : "L" }
        else if (C === "L") zu(ox + num(), oy + num())
        else if (C === "H") zu(ox + num(), y)
        else if (C === "V") zu(x, oy + num())
        else if (C === "C") bogen(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num())
        else if (C === "Q" || C === "T") { const qx = C === "T" ? 2 * x - kx : ox + num(), qy = C === "T" ? 2 * y - ky : oy + num(), ex = ox + num(), ey = oy + num(); bogen(x + (qx - x) * 2 / 3, y + (qy - y) * 2 / 3, ex + (qx - ex) * 2 / 3, ey + (qy - ey) * 2 / 3, ex, ey); kx = qx; ky = qy }
        else if (C === "A") { const rx = num(), ry = num(); num(); num(); const s = num(), ex = ox + num(), ey = oy + num(), h = (s ? -1 : 1) * Math.sign(ex - x), k = 0.5523, mx = (x + ex) / 2, my = y + h * ry; const x0 = x, y0 = y, w = (ex - x) / 2; bogen(x0, y0 + h * ry * k, mx - w * k, my, mx, my); bogen(mx + w * k, my, ex, ey + h * ry * k, ex, ey) }
        else throw new Error("Unknown path command: " + c + " in " + d.slice(0, 60))
    }
    return out.join("")
}
const zittern = (svg, a, v) => svg.replace(/ d="([^"]*)"/g, (_, d) => ` d="${handstrich(d, a, v)}"`)

// ---- Assembling and output

export const FLAECHE = [1400, 520]
export const PLAETZE = ["magazin", "lauf", "schaft", "energie", "griff"]                      // Base parts from back to front, the body always lies on top
const HIER = dirname(fileURLToPath(import.meta.url)), ART = join(HIER, "../../modules/ch.paperhub.oedland/art"), BILDPLAN = join(HIER, "../../modules/ch.paperhub.oedland/parts/waffenbild.mjs")

// One layer as SVG content. strich > 1 and fein = false: coarsened version for small images
export function schicht(zeichnen, { strich = 1, fein = true } = {}) {
    Object.assign(lage, { strich, fein, umriss: [], stapel: [], nr: strich > 1 ? 5000 : 0, kachel: strich > 1 ? 2 : MASSSTAB })
    const innen = [zeichnen()].flat(9).join("")
    return `<g transform="translate(0.8 1.4)">${zittern(lage.umriss.join(""), strich, 0.9 * strich)}</g>` + zittern(innen, strich, 0)
}
const eigen = s => { const p = "e" + (++eigen.nr) + "_"; return s.replace(/id="q(\d+)"/g, `id="${p}$1"`).replace(/url\(#q(\d+)\)/g, `url(#${p}$1)`) }
eigen.nr = 0
const MASSSTAB = 0.92      // Grain and hatching somewhat finer than in the rest of the game, because the weapons are shown large
// Sheet without filters and without unused textures
const bogenBlatt = (w, h, inhalt, massstab) => { const s = blatt(w, h, inhalt, { massstab, tusche: false }); return ["wash", "schmutz", "rost1", "rost2", "rost3"].reduce((t, k) => { const o = t.replace(new RegExp(`<g id="${k}">.*?</g>`), ""); return o.includes(`href="#${k}0"`) ? o : o.replace(new RegExp(`<image id="${k}0"[^>]*/>`), "") }, s) }
const ganz = (w, o) => PLAETZE.concat("koerper").filter(p => w[p]).map(p => eigen(schicht(w[p], o)))

// Preview: whole weapon on paper
export function vorschau(liste, ordner, { b = FLAECHE[0] } = {}) {
    const h = Math.round(FLAECHE[1] * b / FLAECHE[0]), pfade = liste.map(w => join(ordner, w.id + ".png"))
    rastern(liste.map((w, i) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}" viewBox="0 0 1400 520"><rect width="1400" height="520" fill="${F.papier}"/>${bogenBlatt(1400, 520, ganz(w), MASSSTAB)}</svg>`, png: pfade[i], w: b, h, farben: 200, dither: 0 })))
    return pfade
}
// Final images and dimensions of a group of weapons
export function ausgeben(liste) {
    const roh = join(process.env.OEDLAND_TMP || HIER, "waffen-roh-" + process.pid), auftraege = [], werk = []
    mkdirSync(roh, { recursive: true })
    try {
        for (const w of liste) {
            for (const p of ["koerper", ...PLAETZE]) if (w[p]) { const png = join(roh, `${w.id}-${p}.png`); auftraege.push({ svg: bogenBlatt(1400, 520, schicht(w[p]), MASSSTAB), png, w: 1400, h: 520, farben: 250, dither: 0 }); werk.push([w, p, png]) }
            const png = join(roh, w.id + "-k.png"); auftraege.push({ svg: bogenBlatt(1400, 525, gruppe(ganz(w, { strich: 2, fein: false }), w.klein || "translate(0 2)"), 2), png, w: 1400, h: 525, farben: 250, dither: 0 }); werk.push([w, "k", png])
        }
        rastern(auftraege)
        const daten = {}
        for (const [w, p, png] of werk) {
            const bild = pngLesen(png)
            if (p === "k") { pngPalette(join(ART, "waffen/k", w.id + ".png"), klein(bild), 48, 0.2); continue }
            const r = rahmen(bild, 2), e = daten[w.id] || (daten[w.id] = { body: null, parts: {}, anchors: w.anker, scale: w.scale || 1 })
            if (r.x <= 0 || r.y <= 0 || r.x + r.w >= 1400 || r.y + r.h >= 520) console.log(`Warning: ${w.id} ${p} touches the edge of the canvas`)
            pngPalette(join(ART, "waffen", w.id + (p === "koerper" ? "" : "-" + p) + ".png"), ausschnitt(bild, r), p === "koerper" ? 80 : 56, 0.3)
            if (p === "koerper") e.body = [r.x, r.y, r.w, r.h]; else e.parts[p] = [r.x, r.y, r.w, r.h]
        }
        eintragen("WEAPON_ART", daten)
    } finally { rmSync(roh, { recursive: true, force: true }) }
}
// Small overall view: cropped to the content, fitted with a margin into 320 × 120
function klein(bild) {
    const r = rahmen(bild, 4), f = Math.min(312 / r.w, 112 / r.h), w = Math.round(r.w * f), h = Math.round(r.h * f), q = verkleinern(ausschnitt(bild, r), w, h), px = new Uint8Array(320 * 120 * 4), x0 = (320 - w) >> 1, y0 = (120 - h) >> 1
    for (let y = 0; y < h; y++) px.set(q.px.subarray(y * w * 4, (y + 1) * w * 4), ((y + y0) * 320 + x0) * 4)
    return { w: 320, h: 120, px }
}

// ---- waffenbild.mjs: every generator enters only its own IDs, the others stay

const LISTEN = ["WEAPON_ART", "MOD_ART"]
function bildplanLesen() {
    const text = existsSync(BILDPLAN) ? readFileSync(BILDPLAN, "utf8") : "", out = {}
    for (const l of LISTEN) { out[l] = {}; const m = text.match(new RegExp(`export const ${l} = \\{\\r?\\n([\\s\\S]*?)^\\}`, "m")); if (m)      // The end is the bracket at the start of a line, otherwise the last entry gets lost
 for (const z of m[1].split(/\r?\n/)) { const k = z.match(/^\s*(\w+): (\{.*\}),?$/); if (k) out[l][k[1]] = k[2] } }
    return out
}
export function eintragen(name, daten) {
    const sperre = BILDPLAN + ".sperre"; mkdirSync(dirname(BILDPLAN), { recursive: true })
    for (let i = 0; i < 200; i++) { try { mkdirSync(sperre); break } catch (e) { if (i > 150) rmSync(sperre, { recursive: true, force: true }); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40) } }
    try {
        const alles = bildplanLesen(), js = v => Array.isArray(v) ? "[" + v.map(js).join(", ") + "]" : v && typeof v === "object" ? "{ " + Object.entries(v).map(([k, x]) => k + ": " + js(x)).join(", ") + " }" : JSON.stringify(v)
        for (const k of Object.keys(daten)) alles[name][k] = js(daten[k]).replace("{  }", "{}")
        const block = l => `export const ${l} = {\n${Object.keys(alles[l]).sort().map(k => `    ${k}: ${alles[l][k]}`).join(",\n")}\n}\n`
        writeFileSync(BILDPLAN + ".neu", KOPF + block("WEAPON_ART") + block("MOD_ART") + FUSS); renameSync(BILDPLAN + ".neu", BILDPLAN)
    } finally { rmSync(sperre, { recursive: true, force: true }) }
}
const KOPF = `// Generated by tools/oedland/waffen*.mjs and the module generator, do not change by hand.
// WEAPON_ART: body and parts [x, y, w, h] on the area 1400 × 520, anchors { slot: [x, y] or [x, y, own scale] }, scale applies to all other modules.
// MOD_ART: w, h size and px, py mounting point at scale 1 (rifle) · over: above the body · at: different anchor than the own slot · keep: the base part stays visible
//          kante: lower edge of a barrel module every 20 units from its left edge, bipod and bayonet sit on it (at: "bein", "klinge")
`
const FUSS = `const ORDER = ${JSON.stringify(PLAETZE)}
// layers of a weapon from back to front: [{ src, x, y, w, h }], paths starting from art/. mods: { slot: module id or nothing }
export function weaponLayers(id, mods) {
    const art = WEAPON_ART[id], under = [], over = []
    if (!art) return []
    // scale at the anchor, smaller if necessary: no module sticks out beyond the area 1400 × 520
    const fit = (room, need) => need > 0 ? room / need : 9
    const put = (a, mod) => {
        const s = Math.min(a[2] || art.scale, fit(a[0] - 3, mod.px), fit(a[1] - 3, mod.py), fit(1397 - a[0], mod.w - mod.px), fit(517 - a[1], mod.h - mod.py))
        return { x: a[0] - mod.px * s, y: a[1] - mod.py * s, w: mod.w * s, h: mod.h * s }
    }
    // own versions: _nah for melee weapons (without optics), _griff for pistols whose magazine sits in the grip
    const at = art.anchors, kind = !at.optik ? "_nah" : id[0] === "p" && at.magazin[0] < at.griff[0] + 20 ? "_griff" : ""
    const near = key => key && kind && MOD_ART[key + kind] ? key + kind : key
    const used = slot => mods && mods[slot] && MOD_ART[near(mods[slot])] && at[slot] ? MOD_ART[near(mods[slot])] : null
    // Bipod (bein) and bayonet (klinge) sit on the barrel. With a barrel module, its lower edge and muzzle apply.
    // The bayonet pushes the bipod from the barrel to below the fore-end
    const spot = (slot, mod) => {
        const own = art.anchors[mod.at], blade = used("spezial"), barrel = used("lauf")
        if (!own) return art.anchors[slot] || art.anchors.vorn
        if (mod.at === "bein" && blade && blade.at === "klinge") return art.anchors.spezial
        if (!barrel || !barrel.kante || mod.at === "vorn") return own
        const l = put(at[barrel.at] || at.lauf, barrel), s = l.w / barrel.w, x = Math.min(own[0], l.x + l.w - 45 * s), i = (x - l.x) / s / 20
        return [x, l.y + Math.max(barrel.kante[Math.floor(i)], barrel.kante[Math.ceil(i)]) * s, own[2]]
    }
    const place = (slot, mod) => put(spot(slot, mod), mod)
    for (const slot of ORDER) {
        const mod = used(slot), part = art.parts[slot]
        if (part && (!mod || mod.keep)) under.push({ src: "waffen/" + id + "-" + slot + ".png", x: part[0], y: part[1], w: part[2], h: part[3] })
        if (mod && !mod.over) under.push(Object.assign({ src: "module/" + near(mods[slot]) + ".png" }, place(slot, mod)))
    }
    for (const slot of ORDER.concat(["gehaeuse", "optik", "spezial"])) {
        const mod = used(slot)
        if (mod && (mod.over || ORDER.indexOf(slot) < 0)) over.push(Object.assign({ src: "module/" + near(mods[slot]) + ".png" }, place(slot, mod)))
    }
    return under.concat([{ src: "waffen/" + id + ".png", x: art.body[0], y: art.body[1], w: art.body[2], h: art.body[3] }], over)
}
`

// ---- Invocation: node waffen.mjs [--probe folder] [--breite 700] [IDs …]

export async function starte(args) {
    const wert = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }, alle = [], pannen = []
    const probe = wert("--probe"), b = Number(wert("--breite") || 1400)
    for (const datei of readdirSync(HIER).filter(f => /^waffen-[\w-]+\.mjs$/.test(f)).sort()) {
        try { const { WAFFEN } = await import("./" + datei); for (const k of Object.keys(WAFFEN)) alle.push(Object.assign({ id: k }, WAFFEN[k])) } catch (e) { pannen.push(datei + ": " + e.stack) }
    }
    const ids = args.length ? args : alle.map(w => w.id), fehlt = ids.filter(k => !alle.some(w => w.id === k))
    if (pannen.length && (fehlt.length || !args.length)) console.error(pannen.join("\n"))
    if (fehlt.length) throw new Error("Unknown weapon: " + fehlt.join(" "))
    const liste = alle.filter(w => ids.includes(w.id))
    if (probe) return console.log(vorschau(liste, probe, { b }).length + " previews in " + probe)
    for (let i = 0; i < liste.length; i += 4) { ausgeben(liste.slice(i, i + 4)); console.log(liste.slice(i, i + 4).map(w => w.id).join(" ")) }
}
export { kontaktbogen }