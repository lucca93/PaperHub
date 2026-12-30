// Pen, brush and paper: shared drawing helpers for all images except the tiles.
// Points are [x, y] or [x, y, 1]. The 1 makes the point a corner, otherwise the line runs smoothly through.
import { spawnSync } from "node:child_process"
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { deflateSync, inflateSync } from "node:zlib"

export const HIER = dirname(fileURLToPath(import.meta.url))
export const WURZEL = join(HIER, "..", "..")
export const ART = process.env.LM_ART || join(WURZEL, "modules", "ch.paperhub.landmarken", "art")     // LM_ART: other target folder for experimenting
export const TMP = process.env.LM_TMP || join(tmpdir(), "lm-figuren")
export const TINTE = "#2a201b"

export function zufall(seed) {
    let a = seed >>> 0
    const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
    r.um = d => (r() - 0.5) * 2 * d
    r.von = (a, b) => a + r() * (b - a)
    r.aus = list => list[Math.floor(r() * list.length)]
    return r
}

const n1 = v => { const s = (Math.round(v * 10) / 10).toString(); return s === "-0" ? "0" : s }
const pt = p => n1(p[0]) + " " + n1(p[1])

// ---- Paths

export function kurve(pts, zu) {
    const n = pts.length
    if (n < 2) return ""
    const g = i => zu ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
    let d = "M" + pt(pts[0])
    for (let i = 0; i < (zu ? n : n - 1); i++) {
        const b = g(i), c = g(i + 1)
        const a = b[2] ? b : g(i - 1), e = c[2] ? c : g(i + 2)
        if (b[2] && c[2]) { d += "L" + pt(c); continue }
        d += "C" + pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + " " + pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + " " + pt(c)
    }
    return d + (zu ? "Z" : "")
}
export function eckig(pts, zu = true) { return "M" + pts.map(pt).join("L") + (zu ? "Z" : "") }
export function kreisPfad(x, y, r, ry = r) { return `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(ry)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(ry)} 0 1 0 ${n1(-2 * r)} 0Z` }

const deck = o => o === undefined || o === 1 ? "" : ` opacity="${o}"`
export const form = (d, fill, o) => `<path d="${d}" fill="${fill}"${deck(o)}/>`
export const ring = (d, farbe, w, o) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round"${deck(o)}/>`
export const fleck = (pts, fill, o) => form(kurve(pts, true), fill, o)
export const vieleck = (pts, fill, o) => form(eckig(pts), fill, o)
export const kreis = (x, y, r, fill, o) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${deck(o)}/>`
export const gruppe = (inhalt, t) => `<g transform="${t}">${Array.isArray(inhalt) ? inhalt.join("") : inhalt}</g>`

function normalen(pts, zu) {
    const n = pts.length
    return pts.map((p, i) => {
        const a = zu ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], b = zu ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)]
        let dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
        return [-dy / l, dx / l]
    })
}

// Pen stroke with swelling and tapering width. an, ab: fraction of the width at the ends, mitte: position of the thickest point
export function federPfad(pts, w, { an = 0.15, ab = 0.1, mitte = 0.45 } = {}) {
    const nn = normalen(pts), n = pts.length
    let sum = 0
    const len = pts.map((p, i) => i ? (sum += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0)
    const breit = t => t < mitte ? an + (1 - an) * Math.sin(t / mitte * Math.PI / 2) : ab + (1 - ab) * Math.sin((1 - t) / (1 - mitte) * Math.PI / 2)
    const seite = s => pts.map((p, i) => { const b = w / 2 * breit(sum ? len[i] / sum : 0) * s; return [p[0] + nn[i][0] * b, p[1] + nn[i][1] * b, p[2]] })
    if (n === 2) {
        const m = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2]
        return federPfad([pts[0], m, pts[1]], w, { an, ab, mitte })
    }
    const hin = kurve(seite(1)), her = kurve(seite(-1).reverse())
    return hin + "L" + her.slice(1) + "Z"
}
export const feder = (pts, w, mehr = {}) => form(federPfad(pts, w, mehr), mehr.farbe || TINTE, mehr.o)
// Many strokes in a single path
export const federn = (liste, w, mehr = {}) => liste.length ? form(liste.map(p => federPfad(p, w, mehr)).join(""), mehr.farbe || TINTE, mehr.o) : ""

// Filled shape with an outline that is stronger on the shadow side (bottom right)
export function umriss(pts, fill, w = 3, { tinte = TINTE, o } = {}) {
    let flaeche = 0
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; flaeche += p[0] * q[1] - q[0] * p[1] })
    const s = flaeche > 0 ? -1 : 1
    const nn = normalen(pts, true).map(n => [n[0] * s, n[1] * s])
    const versetzt = k => pts.map((p, i) => { const licht = nn[i][0] * 0.55 + nn[i][1] * 0.83, b = w * (0.62 + 0.38 * licht) * k; return [p[0] + nn[i][0] * b, p[1] + nn[i][1] * b, p[2]] })
    return form(kurve(versetzt(0.75), true), tinte, o) + form(kurve(versetzt(-0.35), true), fill, o)
}

// ---- Hatching, clipped to a polygon

export function abtasten(pts, zu = true, schritte = 6) {
    const n = pts.length, out = [], g = i => zu ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]
    for (let i = 0; i < (zu ? n : n - 1); i++) {
        const b = g(i), c = g(i + 1), a = b[2] ? b : g(i - 1), e = c[2] ? c : g(i + 2)
        if (b[2] && c[2]) { out.push([b[0], b[1]]); continue }
        const p1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], p2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
        for (let k = 0; k < schritte; k++) {
            const t = k / schritte, u = 1 - t
            out.push([0, 1].map(j => u * u * u * b[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * c[j]))
        }
    }
    if (!zu) out.push([pts[n - 1][0], pts[n - 1][1]])
    return out
}
export function innen(poly, x, y) {
    let ja = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j]
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ja = !ja
    }
    return ja
}
// Strokes at an angle (degrees) with spacing. bogen curves them, luecke lets some end shorter.
export function schraffur(pts, { winkel = 45, abstand = 6, w = 1.6, bogen = 0, farbe, o, rund = false, rand = 0, zz = zufall(7), an = 0.2, ab = 0.1 } = {}) {
    const poly = rund ? abtasten(pts) : pts
    const c = Math.cos(winkel * Math.PI / 180), s = Math.sin(winkel * Math.PI / 180)
    const dreh = ([x, y]) => [x * c + y * s, -x * s + y * c], zurueck = ([x, y]) => [x * c - y * s, x * s + y * c]
    const q = poly.map(dreh), ys = q.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), out = []
    for (let y = lo + abstand * 0.6; y < hi; y += abstand * (0.85 + 0.3 * zz())) {
        const xs = []
        for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y)) xs.push(q[i][0] + (y - q[i][1]) * (q[j][0] - q[i][0]) / (q[j][1] - q[i][1]))
        xs.sort((a, b) => a - b)
        for (let i = 0; i + 1 < xs.length; i += 2) {
            const a = xs[i] + rand, b = xs[i + 1] - rand - zz() * (xs[i + 1] - xs[i]) * 0.12
            if (b - a > 2) out.push([zurueck([a, y]), zurueck([(a + b) / 2, y + bogen]), zurueck([b, y])])
        }
    }
    return federn(out, w, { farbe, o, an, ab })
}

// ---- Colours

const hex = f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16))
export function misch(a, b, t) { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("") }
export const dunkler = (f, t = 0.25) => misch(f, "#1c1420", t)
export const heller = (f, t = 0.25) => misch(f, "#fff6e0", t)
export const verlauf = (id, stops, [x1, y1, x2, y2]) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`
export const strahl = (id, stops, [cx, cy, r]) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</radialGradient>`

// Writes paths with relative values. That saves about a third.
export function kuerzen(d) {
    let x = 0, y = 0, sx = 0, sy = 0, out = ""
    for (const [, c, rest] of d.matchAll(/([MLCQAaZlm])([^MLCQAaZlm]*)/g)) {
        const v = (rest.match(/-?\d*\.?\d+/g) || []).map(Number)
        if (c === "Z") { out += "z"; x = sx; y = sy; continue }
        if (c === "a" || c === "A") {
            for (let i = 0; i < v.length; i += 7) { const ex = c === "a" ? v[i + 5] : v[i + 5] - x, ey = c === "a" ? v[i + 6] : v[i + 6] - y; out += `a${n1(v[i])} ${n1(v[i + 1])} ${v[i + 2]} ${v[i + 3]} ${v[i + 4]} ${n1(ex)} ${n1(ey)}`; x += Number(n1(ex)); y += Number(n1(ey)) }
            continue
        }
        if (c === "l") { for (let i = 0; i < v.length; i += 2) { out += `l${n1(v[i])} ${n1(v[i + 1])}`; x += v[i]; y += v[i + 1] } continue }
        if (c === "m") { x += v[0]; y += v[1]; sx = x; sy = y; out += `M${n1(x)} ${n1(y)}`; continue }
        if (c === "M") { x = v[0]; y = v[1]; sx = x; sy = y; out += `M${n1(x)} ${n1(y)}`; continue }
        const k = { L: 2, C: 6, Q: 4 }[c]
        for (let i = 0; i < v.length; i += k) {
            const r = v.slice(i, i + k).map((w, j) => n1(w - (j % 2 ? y : x)))
            out += c.toLowerCase() + r.map((w, j) => j && w[0] !== "-" ? " " + w : w).join("").replace(/(^|[ -])0\./g, "$1.")
            x += Number(r[k - 2]); y += Number(r[k - 1])
        }
    }
    return out
}
export function svg(w, h, inhalt, defs = "") {
    const innen = (Array.isArray(inhalt) ? inhalt.flat(9).join("") : inhalt).replace(/ d="([^"]+)"/g, (_, d) => ` d="${kuerzen(d)}"`)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ""}${innen}</svg>\n`
}
export function sichern(pfad, text) { mkdirSync(dirname(pfad), { recursive: true }); writeFileSync(pfad, text) }

// ---- Qt draws SVG to PNG. Jobs: [{ svg: path, png: path, w, h }]

export function rastern(auftraege) {
    const tc = process.env.PAPERHUB_TC
    if (!tc) throw new Error("PAPERHUB_TC is missing")
    const basis = join(tc, "qt-win", "6.10.3"), bin = join(basis, readdirSync(basis)[0], "bin")
    mkdirSync(TMP, { recursive: true })
    const liste = join(TMP, `auftrag-${process.pid}.json`)
    writeFileSync(liste, JSON.stringify(auftraege.map(a => ({ svg: pathToFileURL(a.svg).href, png: a.png.replace(/\\/g, "/"), w: a.w, h: a.h }))))
    const r = spawnSync(join(bin, "qml.exe"), [join(HIER, "figuren-zeichnen.qml"), "--", pathToFileURL(liste).href], {
        encoding: "utf8",
        env: Object.assign({}, process.env, { PATH: bin + ";" + process.env.PATH, QT_QPA_PLATFORM: "offscreen", QT_QUICK_BACKEND: "software", QT_SCALE_FACTOR: "1", QML_XHR_ALLOW_FILE_READ: "1", QT_FORCE_STDERR_LOGGING: "1", QML_DISABLE_DISK_CACHE: "1", QT_QPA_FONTDIR: join(WURZEL, "tests", "fonts") })
    })
    if (r.status !== 0) throw new Error("Drawing failed: " + r.status + " " + r.stderr)
    if (r.stderr.trim()) console.warn(r.stderr.trim())
}

// ---- Read and write PNG (8 bit, no interlacing)

export function pngLesen(pfad) {
    const b = readFileSync(pfad), teile = []
    let w = 0, h = 0, k = 4, at = 8
    while (at < b.length) {
        const len = b.readUInt32BE(at), typ = b.toString("latin1", at + 4, at + 8), d = b.subarray(at + 8, at + 8 + len)
        if (typ === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); k = { 0: 1, 2: 3, 4: 2, 6: 4 }[d[9]]; if (d[8] !== 8 || !k) throw new Error("PNG type not supported: " + pfad) }
        if (typ === "IDAT") teile.push(d)
        at += len + 12
    }
    const roh = inflateSync(Buffer.concat(teile)), z = w * k, px = new Uint8Array(w * h * 4), alt = new Uint8Array(z), neu = new Uint8Array(z)
    for (let y = 0; y < h; y++) {
        const f = roh[y * (z + 1)]
        for (let i = 0; i < z; i++) {
            const v = roh[y * (z + 1) + 1 + i], a = i >= k ? neu[i - k] : 0, c = i >= k ? alt[i - k] : 0, o = alt[i]
            let p = 0
            if (f === 1) p = a; else if (f === 2) p = o; else if (f === 3) p = (a + o) >> 1
            else if (f === 4) { const q = a + o - c, pa = Math.abs(q - a), pb = Math.abs(q - o), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? o : c }
            neu[i] = v + p
        }
        for (let x = 0; x < w; x++) {
            const s = x * k, t = (y * w + x) * 4
            if (k >= 3) { px[t] = neu[s]; px[t + 1] = neu[s + 1]; px[t + 2] = neu[s + 2]; px[t + 3] = k === 4 ? neu[s + 3] : 255 }
            else { px[t] = px[t + 1] = px[t + 2] = neu[s]; px[t + 3] = k === 2 ? neu[s + 1] : 255 }
        }
        alt.set(neu)
    }
    return { w, h, px }
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
export function pngSchreiben(pfad, { w, h, px }, alpha = true) {
    const k = alpha ? 4 : 3, z = w * k, roh = Buffer.alloc((z + 1) * h), zeile = new Uint8Array(z), alt = new Uint8Array(z), probe = [0, 1, 2, 3, 4].map(() => new Uint8Array(z))
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) for (let c = 0; c < k; c++) zeile[x * k + c] = px[(y * w + x) * 4 + c]
        const summe = [0, 0, 0, 0, 0]
        for (let i = 0; i < z; i++) {
            const a = i >= k ? zeile[i - k] : 0, o = alt[i], c = i >= k ? alt[i - k] : 0
            const q = a + o - c, pa = Math.abs(q - a), pb = Math.abs(q - o), pc = Math.abs(q - c), paeth = pa <= pb && pa <= pc ? a : pb <= pc ? o : c
            const vor = [0, a, o, (a + o) >> 1, paeth]
            for (let f = 0; f < 5; f++) { const v = (zeile[i] - vor[f]) & 255; probe[f][i] = v; summe[f] += v < 128 ? v : 256 - v }
        }
        const f = summe.indexOf(Math.min(...summe))
        roh[y * (z + 1)] = f; roh.set(probe[f], y * (z + 1) + 1); alt.set(zeile)
    }
    const stueck = (typ, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(typ, 4, "latin1"); d.copy(b, 8); let c = 0xFFFFFFFF; for (let i = 4; i < d.length + 8; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, d.length + 8); return b }
    const kopf = Buffer.alloc(13); kopf.writeUInt32BE(w, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = alpha ? 6 : 2
    mkdirSync(dirname(pfad), { recursive: true })
    writeFileSync(pfad, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck("IHDR", kopf), stueck("IDAT", deflateSync(roh, { level: 9 })), stueck("IEND", Buffer.alloc(0))]))
}

// ---- Paper: noise, downscaling, halo

// Soft noise from -1 to 1. With periode it repeats seamlessly (in grid cells).
export function rauschen(seed, periode = 0) {
    const h = (x, y) => { if (periode) { x = ((x % periode) + periode) % periode; y = ((y % periode) + periode) % periode } let v = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 2147483648 - 1 }
    return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h(a, b) * (1 - s) + h(a + 1, b) * s) * (1 - t) + (h(a, b + 1) * (1 - s) + h(a + 1, b + 1) * s) * t }
}

// Jitters the lines slightly, applies pigment and downscales by the factor n.
export function aquarell({ w, h, px }, n, { zittern = 0.7, korn = 0.05, wolken = 0.06, seed = 1 } = {}) {
    const W = w / n, H = h / n, out = new Uint8Array(W * H * 4), r1 = rauschen(seed), r2 = rauschen(seed + 1), r3 = rauschen(seed + 2), r4 = rauschen(seed + 3)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let r = 0, g = 0, b = 0, a = 0
        const dx = r1(x / 9, y / 9) * zittern * n, dy = r2(x / 9, y / 9) * zittern * n
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
            const sx = Math.max(0, Math.min(w - 1, Math.round(x * n + i + dx))), sy = Math.max(0, Math.min(h - 1, Math.round(y * n + j + dy))), s = (sy * w + sx) * 4, al = px[s + 3]
            r += px[s] * al; g += px[s + 1] * al; b += px[s + 2] * al; a += al
        }
        const t = (y * W + x) * 4
        if (!a) continue
        const f = 1 + r3(x / 1.6, y / 1.6) * korn + (r4(x / 26, y / 26) + r4(x / 11 + 50, y / 11) * 0.5) * wolken
        out[t] = Math.max(0, Math.min(255, r / a * f)); out[t + 1] = Math.max(0, Math.min(255, g / a * f)); out[t + 2] = Math.max(0, Math.min(255, b / a * f)); out[t + 3] = Math.round(a / (n * n))
    }
    return { w: W, h: H, px: out }
}

// Light halo around everything drawn so that it stands out from the ground
export function hof(bild, { weite = 7.5, farbe = [249, 241, 219], staerke = 0.95 } = {}) {
    const { w, h, px } = bild, dist = new Float32Array(w * h).fill(1e9), out = new Uint8Array(px.length)
    for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 128) dist[i] = 0
    const zieh = (i, j, d) => { if (dist[j] + d < dist[i]) dist[i] = dist[j] + d }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) zieh(i, i - 1, 1); if (y) { zieh(i, i - w, 1); if (x) zieh(i, i - w - 1, 1.41); if (x < w - 1) zieh(i, i - w + 1, 1.41) } }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) zieh(i, i + 1, 1); if (y < h - 1) { zieh(i, i + w, 1); if (x) zieh(i, i + w - 1, 1.41); if (x < w - 1) zieh(i, i + w + 1, 1.41) } }
    for (let i = 0; i < w * h; i++) {
        const t = i * 4, a = px[t + 3] / 255, u = Math.max(0, Math.min(1, (weite - dist[i]) / (weite * 0.55))) * staerke, s = a + u * (1 - a)
        if (!s) continue
        for (let c = 0; c < 3; c++) out[t + c] = (px[t + c] * a + farbe[c] * u * (1 - a)) / s
        out[t + 3] = Math.round(s * 255)
    }
    return { w, h, px: out }
}
export function grau({ w, h, px }) { const o = new Uint8Array(px); for (let i = 0; i < o.length; i += 4) o[i] = o[i + 1] = o[i + 2] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; return { w, h, px: o } }
