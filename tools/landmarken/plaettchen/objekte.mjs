// Objects of the map. Each stands upright with its foot at (x, y), the light comes from the upper left.
import { kurve } from "./grundlagen.mjs"
import { TUSCHE } from "./stift.mjs"

const TANNE = ["#4d7d69", "#5b8a70", "#437262", "#64906c"]
const LAUB = ["#86a64c", "#749a49", "#9ab158", "#668f4c", "#a3ad4e"]
const HERBST = ["#c79a3e", "#bd7f3b"]
const DACH = { ziegel: "#bf5a3d", ziegel2: "#a9493a", holz: "#a67a4c", stroh: "#d8b566", schiefer: "#5f7f9b" }
const WAND = "#f3e7cb", WANDSCHATTEN = "#cdb48a", STEIN = "#dfd3b8", STEINSCHATTEN = "#a99a80"

const zwischen = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const schatten = (s, x, y, b, op = 0.28) => s.flaeche(ellipse(x + b * 0.18, y - b * 0.02, b * 0.56, b * 0.15), "#4a4a2c", op, 0)
export function ellipse(x, y, a, b, n = 20) { return Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * a, y + Math.sin(i / n * 2 * Math.PI) * b]) }

// ---- Plants

export function tanne(s, x, y, h, farbe = s.z.wahl(TANNE)) {
    const z = s.z, b = h * z.von(0.46, 0.54), unten = y - h * 0.09, oben = y - h, re = [], li = []
    for (let i = 1; i <= 4; i++) {
        const t = i / 4, yy = oben + (unten - oben) * t, a = b / 2 * Math.pow(t, 0.85)
        re.push([x + a * z.von(0.92, 1.06), yy + z.von(-0.5, 0.7)]); li.push([x - a * z.von(0.92, 1.06), yy + z.von(-0.5, 0.7)])
        if (i < 4) { re.push([x + a * 0.55, yy - h * 0.04]); li.push([x - a * 0.55, yy - h * 0.04]) }
    }
    schatten(s, x, y, b, 0.3)
    s.form([[x - h * 0.035, y], [x - h * 0.035, unten - 1], [x + h * 0.035, unten - 1], [x + h * 0.035, y]], "#7a5535", 0.8)
    const umriss = [[x, oben], ...re, [x, unten + 0.8], ...li.reverse()]
    s.flaeche(umriss, farbe)
    s.flaeche([[x, oben], ...re, [x - b * 0.04, unten + 0.8]], "#1d4640", 0.5)
    for (let i = 1; i <= 4; i++) {
        const t = i / 4, yy = oben + (unten - oben) * t, a = b / 2 * t
        s.haar([x + a * 0.15, yy - h * 0.13], [x + a * 0.62, yy - h * 0.035], 0.8)
        if (i > 1) s.haar([x - a * 0.2, yy - h * 0.1], [x - a * 0.5, yy - h * 0.035], 0.6, TUSCHE, 0.7)
    }
    s.strich(umriss, 1.1, { zu: true })
}

function krone(x, y, a, b, zacken, phase) {
    const p = []
    for (let i = 0; i < 44; i++) {
        const w = i / 44 * Math.PI * 2, q = 0.87 + 0.17 * Math.abs(Math.sin(w * zacken / 2 + phase))
        p.push([x + Math.cos(w) * a * q, y + Math.sin(w) * b * q])
    }
    return p
}
export function laubbaum(s, x, y, h, farbe = s.z.ja(0.05) ? s.z.wahl(HERBST) : s.z.wahl(LAUB)) {
    const z = s.z, a = h * z.von(0.36, 0.42), b = h * z.von(0.36, 0.4), my = y - h + b
    schatten(s, x, y, a * 1.7, 0.3)
    s.form([[x - h * 0.055, y], [x - h * 0.035, my + b * 0.5], [x + h * 0.035, my + b * 0.5], [x + h * 0.06, y]], "#80593a", 0.8)
    const um = krone(x, my, a, b, z.wahl([7, 8, 9]), z() * 3)
    s.flaeche(um, farbe)
    s.flaeche(ellipse(x - a * 0.3, my - b * 0.35, a * 0.42, b * 0.36), "#e3e29a", 0.42)
    const dunkel = um.filter(p => (p[0] - x) / a + (p[1] - my) / b > -0.18)
    const w0 = um.indexOf(dunkel[0]), rund = um.slice(w0).concat(um.slice(0, w0)).filter(p => dunkel.includes(p))
    const start = rund.findIndex((p, i) => i && Math.hypot(p[0] - rund[i - 1][0], p[1] - rund[i - 1][1]) > a * 0.5)
    const kante = start > 0 ? rund.slice(start).concat(rund.slice(0, start)) : rund
    s.flaeche(kante.concat(kante.slice().reverse().map(p => [x + (p[0] - x) * 0.45 + a * 0.16, my + (p[1] - my) * 0.45 + b * 0.18])), "#2f5532", 0.48)
    for (let i = 0; i < 4; i++) {
        const u = x + a * z.von(-0.5, 0.45), v = my + b * z.von(-0.45, 0.5), q = h * 0.07
        s.strich([[u - q, v + q * 0.5], [u - q * 0.4, v - q * 0.4], [u + q * 0.4, v - q * 0.4], [u + q, v + q * 0.5]], 0.75, { rund: true, zittern: 0.1, op: 0.85 })
    }
    s.strich(um, 1.1, { zu: true })
}

export function pappel(s, x, y, h, farbe = s.z.wahl(["#7d9f55", "#6d9150"])) {
    const b = h * 0.13, um = ellipse(x, y - h * 0.54, b, h * 0.47, 26).map((p, i) => [p[0] + (i % 2 ? 0.7 : -0.5), p[1]])
    schatten(s, x, y, b * 2.4)
    s.strich([[x, y], [x, y - h * 0.15]], 1.8, { spitz: false })
    s.flaeche(um, farbe)
    s.flaeche(um.filter(p => p[0] >= x - 0.3), "#2f5532", 0.45)
    for (let i = 0; i < 4; i++) s.haar([x + b * 0.1, y - h * (0.3 + i * 0.15)], [x + b * 0.6, y - h * (0.4 + i * 0.15)], 0.7)
    s.strich(um, 1, { zu: true })
}

export function busch(s, x, y, g, farbe = s.z.wahl(LAUB)) {
    const um = krone(x, y - g * 0.4, g * 0.62, g * 0.42, 6, s.z() * 3)
    schatten(s, x, y, g)
    s.flaeche(um, farbe)
    s.flaeche(um.filter(p => p[1] > y - g * 0.42 || p[0] > x + g * 0.3), "#2f5532", 0.4)
    s.strich([[x - g * 0.25, y - g * 0.4], [x - g * 0.05, y - g * 0.56], [x + g * 0.14, y - g * 0.4]], 0.7, { rund: true, zittern: 0 })
    s.strich(um, 1, { zu: true })
}

export function grasbueschel(s, x, y, g = 5) {
    for (const [d, w] of [[-0.55, 0.7], [-0.1, 1], [0.45, 0.75]]) s.haar([x + d * g * 0.35, y], [x + d * g, y - g * w], 0.9, "#6d7a38", 0.9)
}
export function blumen(s, x, y, farbe = s.z.wahl(["#c24a3a", "#f7f1de", "#4d6fa8", "#d9a020"])) {
    grasbueschel(s, x, y, 5)
    for (const [dx, dy] of [[-3, -5], [0.4, -6.8], [3.4, -4.6]]) { s.punkt(x + dx, y + dy, 1.75, TUSCHE); s.punkt(x + dx, y + dy, 1.25, farbe) }
}
export function schilf(s, x, y, g = 11) {
    for (let i = 0; i < 5; i++) {
        const u = x + (i - 2) * g * 0.22, n = s.z.von(-1.6, 1.6), h = g * s.z.von(0.75, 1.1)
        s.haar([u, y], [u + n, y - h], 1.1, "#5d6d30")
        if (i % 2 === 0) s.strich([[u + n * 0.85, y - h * 0.8], [u + n, y - h * 1.12]], 2, { farbe: "#7a4e2a", zittern: 0 })
    }
}

// ---- Mountains and stones

export function berg(s, x, y, w, h, { schnee = 0.36 } = {}) {
    const z = s.z, g = [x + w * z.von(-0.09, 0.08), y - h]
    const profil = (fuss, n) => Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n, p = zwischen(fuss, g, t)
        const f = i && i < n ? 1 : 0
        return [p[0] + f * z.von(-0.022, 0.022) * w, p[1] + Math.sin(t * Math.PI) * h * 0.07 + f * z.von(-0.035, 0.035) * h]
    })
    const li = profil([x - w / 2, y], 7), re = profil([x + w / 2, y], 7), n = 8
    const grat = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n
        return [g[0] + w * (0.13 * t + (i && i < n ? (i % 2 ? 0.05 : -0.035) * (0.5 + t * 0.6) : 0)), g[1] + h * 0.95 * t]
    })
    const beideRe = re.slice().reverse()
    s.verlauf([...li, ...beideRe], g[1], y, [[0, "#f1e6cd", 1], [0.55, "#dfc9a0", 1], [0.8, "#d3bb91", 1], [1, "#ceb98f", 0]])
    s.verlauf([...grat, ...re], g[1], y, [[0, "#877870", 1], [0.6, "#a08a6c", 0.95], [0.82, "#b39b75", 0.75], [1, "#bfa67e", 0]])
    // Snow cap with jagged hem
    if (schnee) {
        const amProfil = (pr, t) => { const q = t * (pr.length - 1), i = Math.min(pr.length - 2, Math.floor(q)); return zwischen(pr[i], pr[i + 1], q - i) }
        const saum = (pr, richtung) => {
            const aussen = amProfil(pr, 1 - schnee), innen = amProfil(grat, schnee * 1.05), p = []
            for (let i = 0; i <= 6; i++) { const q = zwischen(aussen, innen, i / 6); p.push([q[0], q[1] + (i % 2 ? -1 : 1) * h * 0.045 * (i && i < 6 ? 1 : 0)]) }
            const rand = []
            for (let t = 1 - schnee; t < 1; t += 0.06) rand.push(amProfil(pr, t))
            const mitte = []
            for (let t = 0; t < schnee * 1.05; t += 0.06) mitte.push(amProfil(grat, t))
            s.flaeche([...rand, ...mitte, ...p.slice().reverse()], richtung ? "#d3dce0" : "#fffdf6", 1, 0.2)
            s.strich(p, 0.7, { op: 0.75 })
        }
        saum(li, 0); saum(re, 1)
    }
    // Shadow side: strokes down the slope, dense at the ridge
    const steil = [w / 2, h]
    for (let i = 0; i < n * 2.2; i++) {
        const t = 0.07 + 0.83 * i / (n * 2.2), q = t * n, k = Math.min(n - 1, Math.floor(q)), a = zwischen(grat[k], grat[k + 1], q - k)
        const lang = h * (0.16 + 0.2 * z()) * (t < schnee ? 0.55 : 1) * (1 - t * 0.35)
        s.haar([a[0] + 0.5, a[1]], [a[0] + lang * steil[0] / steil[1] * 0.95, a[1] + lang], 0.95, TUSCHE, 0.8)
        if (i % 2 && t > 0.3) { const u = 0.45 + 0.3 * z(), v = w * 0.5 * t * u; s.haar([a[0] + v, a[1] + v * 0.35], [a[0] + v + h * 0.09, a[1] + v * 0.35 + h * 0.16], 0.75, TUSCHE, 0.6) }
    }
    // Light side: few ribs
    for (let i = 0; i < 4; i++) {
        const t = 0.14 + i * 0.13 + z() * 0.05, p = zwischen(li[0], g, t), d = w * z.von(0.1, 0.2)
        s.strich([[p[0] + w * 0.03, p[1] + h * 0.03], [p[0] + d * 0.5, p[1] + h * 0.07], [p[0] + d, p[1] + h * z.von(0.14, 0.2)]], 0.8, { op: 0.75 })
    }
    s.strich(grat, 1.05)
    s.strich(li, 1.7, { zittern: 0.5 }); s.strich(re.slice().reverse(), 1.9, { zittern: 0.5 })
}

export function huegel(s, x, y, w) {
    const h = w * 0.3, p = [[x - w / 2, y], [x - w * 0.25, y - h * 0.75], [x, y - h], [x + w * 0.28, y - h * 0.7], [x + w / 2, y]]
    s.verlauf(kurve(p), y - h, y, [[0, "#cfd292", 1], [1, "#d8d597", 0]])
    s.strich(p, 1.1, { rund: true })
    for (let i = 0; i < 4; i++) s.haar([x + w * (0.05 + i * 0.09), y - h * (0.86 - i * 0.13)], [x + w * (0.1 + i * 0.09), y - h * (0.4 - i * 0.08)], 0.75, TUSCHE, 0.7)
}

export function felsen(s, x, y, g) {
    const z = s.z, p = [[x - g / 2, y], [x - g * 0.42, y - g * 0.42], [x - g * 0.08, y - g * z.von(0.66, 0.8)], [x + g * 0.32, y - g * 0.5], [x + g / 2, y]]
    schatten(s, x, y, g)
    s.form(p, "#e4d9c0", 1)
    s.flaeche([p[2], p[3], p[4], [x + g * 0.08, y]], "#8c7d6d", 0.75)
    s.haar(p[2], [x + g * 0.08, y], 0.8)
}

// ---- Fields, fences, animals

const FELD = { korn: ["#e8c978", "#a87a30"], saat: ["#c3ce80", "#73893f"], acker: ["#cfae82", "#86603e"], kraut: ["#b0c088", "#557852"], brache: ["#ded497", "#9a8f50"] }
// Field system of narrow, slightly curved strips. laenge and breite are dimensions in tile units
export function flur(s, x, y, winkel, laenge, breite, streifen, arten = ["korn", "saat", "acker", "brache", "kraut"]) {
    const z = s.z, bogen = z.von(-0.16, 0.16) * laenge, c = Math.cos(winkel), n = Math.sin(winkel), schief = z.von(-0.14, 0.14)
    const p = (u, v) => { const a = (u + schief * v) * laenge, b = v * breite + bogen * (0.25 - u * u); return [x + a * c - b * n, y + a * n + b * c] }
    const linie = (v, u0, u1) => Array.from({ length: 9 }, (_, i) => p(u0 + (u1 - u0) * i / 8, v))
    const grenzen = [-0.5]
    for (let i = 1; i < streifen; i++) grenzen.push(-0.5 + (i + z.von(-0.2, 0.2)) / streifen)
    grenzen.push(0.5)
    let vorher = ""
    for (let i = 0; i < streifen; i++) {
        const art = z.wahl(arten.filter(a => a !== vorher)), [hell, dunkel] = FELD[art], v0 = grenzen[i], v1 = grenzen[i + 1], u0 = -0.5 + z.von(0, 0.05), u1 = 0.5 - z.von(0, 0.05)
        vorher = art
        const um = [...linie(v0, u0, u1), ...linie(v1, u0, u1).reverse()]
        s.flaeche(um, hell, 0.92, 0.7)
        const reihen = Math.max(2, Math.round((v1 - v0) * breite / 3.4))
        for (let k = 0; k < reihen; k++) {
            const v = v0 + (v1 - v0) * (k + 0.5) / reihen
            if (art === "kraut") for (let q = 0; q < laenge / 5; q++) { const t = p(u0 + (u1 - u0) * (q + 0.5 + (k % 2) * 0.3) / (laenge / 5 + 0.3), v); s.punkt(t[0], t[1], 1.25, dunkel) }
            else s.strich(linie(v, u0 + z.von(0.01, 0.05), u1 - z.von(0.01, 0.05)), art === "acker" ? 1.15 : 0.85, { farbe: dunkel, zittern: 0.45, op: 0.9 })
        }
        s.strich(um, 0.95, { zu: true, zittern: 0.6, farbe: "#5d4526", op: 0.95 })
    }
    return p
}
// Small rectangular bed
export function beet(s, x, y, b, h, art = "saat") {
    const [hell, dunkel] = FELD[art], q = [[x - b / 2, y - h / 2], [x + b / 2, y - h / 2], [x + b / 2, y + h / 2], [x - b / 2, y + h / 2]]
    s.flaeche(q, hell)
    for (let v = y - h / 2 + 2; v < y + h / 2; v += 3) s.haar([x - b / 2 + 1, v], [x + b / 2 - 1, v], 0.9, dunkel)
    s.strich(q, 0.9, { zu: true })
}
export function garbe(s, x, y, g = 9) {
    s.form([[x - g * 0.35, y], [x - g * 0.12, y - g * 0.5], [x - g * 0.38, y - g], [x + g * 0.38, y - g], [x + g * 0.12, y - g * 0.5], [x + g * 0.35, y]], "#e9c65f", 0.9)
    s.haar([x - g * 0.15, y - g * 0.5], [x + g * 0.15, y - g * 0.5], 1.3)
    s.haar([x, y - g * 0.55], [x, y - g * 0.95], 0.6)
}
export function heuhaufen(s, x, y, g = 16) {
    const p = kurve([[x - g / 2, y], [x - g * 0.42, y - g * 0.5], [x, y - g * 0.92], [x + g * 0.42, y - g * 0.5], [x + g / 2, y]])
    schatten(s, x, y, g)
    s.haar([x, y - g * 0.8], [x + 0.5, y - g * 1.15], 1.2)
    s.flaeche(p, "#e2bf62").flaeche(p.filter(q => q[0] > x + g * 0.08), "#9a6c2b", 0.45)
    for (let i = 0; i < 6; i++) s.haar([x + g * (-0.3 + i * 0.12), y - g * (0.55 - Math.abs(i - 2.5) * 0.06)], [x + g * (-0.36 + i * 0.145), y - g * 0.12], 0.75, "#7c5522")
    s.strich([...p, p[0]], 1.1)
}
export function zaun(s, punkte) {
    const p = []
    for (let i = 1; i < punkte.length; i++) {
        const l = Math.hypot(punkte[i][0] - punkte[i - 1][0], punkte[i][1] - punkte[i - 1][1]), n = Math.max(1, Math.round(l / 9))
        for (let k = i === 1 ? 0 : 1; k <= n; k++) p.push(zwischen(punkte[i - 1], punkte[i], k / n))
    }
    for (const h of [2.6, 5]) s.strich(p.map(q => [q[0], q[1] - h]), 0.9, { spitz: false, zittern: 0.4, farbe: "#5b3d24" })
    for (const q of p) s.haar([q[0], q[1]], [q[0], q[1] - 7], 1.7, "#5b3d24")
}
export function schaf(s, x, y, g = 9, blick = s.z.wahl([-1, 1])) {
    s.haar([x - g * 0.25, y - g * 0.2], [x - g * 0.25, y], 1.1); s.haar([x + g * 0.22, y - g * 0.2], [x + g * 0.22, y], 1.1)
    s.form(krone(x, y - g * 0.45, g * 0.52, g * 0.36, 7, 1), "#fdf8e8", 0.95)
    s.form(ellipse(x + blick * g * 0.55, y - g * 0.55, g * 0.18, g * 0.15, 10), "#4a362a", 0.6)
}
export function kuh(s, x, y, g = 14, blick = s.z.wahl([-1, 1])) {
    const X = t => x + blick * t * g
    for (const t of [-0.36, -0.26, 0.2, 0.3]) s.haar([X(t), y - g * 0.3], [X(t), y], 1.2)
    s.form([[X(-0.44), y - g * 0.55], [X(0.3), y - g * 0.58], [X(0.38), y - g * 0.25], [X(-0.4), y - g * 0.24]], "#b9764a", 0.95)
    s.flaeche([[X(-0.2), y - g * 0.53], [X(0.02), y - g * 0.54], [X(0.05), y - g * 0.36], [X(-0.15), y - g * 0.33]], "#f8efdb")
    s.form([[X(0.3), y - g * 0.66], [X(0.46), y - g * 0.68], [X(0.62), y - g * 0.5], [X(0.54), y - g * 0.42], [X(0.34), y - g * 0.46]], "#b9764a", 0.9)
    s.haar([X(0.4), y - g * 0.66], [X(0.48), y - g * 0.82], 0.9)
}
export function hirsch(s, x, y, g = 17, blick = 1) {
    const X = t => x + blick * t * g
    for (const t of [-0.3, -0.22, 0.14, 0.22]) s.haar([X(t), y - g * 0.38], [X(t * 1.08), y], 1.1)
    s.form([[X(-0.36), y - g * 0.58], [X(0.12), y - g * 0.6], [X(0.26), y - g * 0.92], [X(0.36), y - g * 0.9], [X(0.3), y - g * 0.4], [X(-0.32), y - g * 0.34]], "#b8793f", 0.95)
    s.form([[X(0.24), y - g * 0.98], [X(0.38), y - g * 0.98], [X(0.52), y - g * 0.84], [X(0.3), y - g * 0.82]], "#b8793f", 0.8)
    for (const d of [-0.06, 0.12]) { s.strich([[X(0.3), y - g], [X(0.28 + d), y - g * 1.2], [X(0.3 + d * 1.6), y - g * 1.38]], 0.9, { zittern: 0 }); s.haar([X(0.28 + d), y - g * 1.18], [X(0.38 + d * 1.6), y - g * 1.24], 0.8) }
}

// ---- Structures

export function haus(s, x, y, w, { dach = "ziegel", blick = 1, hoch = 1, kamin = true, tor = false } = {}) {
    const X = t => x + blick * (t - 0.5) * w, hw = w * 0.36 * hoch, dh = w * 0.4, tief = w * 0.09, a = 0.42
    const A = [X(0), y - tief * 0.35], B = [X(a), y], C = [X(1), y - tief], hebe = (p, h) => [p[0], p[1] - h]
    const A1 = hebe(A, hw), B1 = hebe(B, hw), C1 = hebe(C, hw), P = [X(a / 2), (A1[1] + B1[1]) / 2 - dh], Q = [X(1 - a * 0.36), P[1] - tief * 0.85]
    schatten(s, x, y, w * 1.05, 0.3)
    s.flaeche([A, B, B1, P, A1], WAND)
    s.flaeche([B, C, C1, B1], WANDSCHATTEN)
    s.strich([A1, A, B, C, C1], 1.1, { spitz: false }); s.strich([B, B1], 0.9)
    const trauf = 1.6, E = [B1[0] - blick * 0.4, B1[1] + trauf], F = [C1[0] + blick * 1.2, C1[1] + trauf]
    s.flaeche([P, Q, F, E], DACH[dach])
    s.flaeche([zwischen(P, E, 0.62), zwischen(Q, F, 0.62), F, E], "#3b1d16", 0.28)
    const n = Math.max(3, Math.round(w / 5.5))
    for (let i = 1; i < n; i++) s.haar(zwischen(E, F, i / n), zwischen(zwischen(E, F, i / n), zwischen(P, Q, i / n), s.z.von(0.55, 0.92)), 0.75, TUSCHE, 0.75)
    s.strich([P, Q, F, E, P], 1.2, { spitz: false })
    s.strich([P, [A1[0] - blick * 1.3, A1[1] + trauf]], 1.7, { spitz: false })
    if (tor) s.flaeche([[X(a * 0.24), y - 0.6], [X(a * 0.24), y - hw * 0.72], [X(a * 0.5), y - hw * 0.92], [X(a * 0.78), y - hw * 0.72], [X(a * 0.78), y - 0.3]], "#57381f")
    else s.flaeche([[X(a * 0.38), y - 0.5], [X(a * 0.38), y - hw * 0.62], [X(a * 0.66), y - hw * 0.62], [X(a * 0.66), y - 0.4]], "#57381f")
    if (w > 17) for (const t of w > 26 ? [0.55, 0.7, 0.85] : [0.6, 0.82]) { const v = y - tief * (t - a) / (1 - a) - hw * 0.62; s.flaeche([[X(t), v], [X(t + 0.055), v], [X(t + 0.055), v + hw * 0.3], [X(t), v + hw * 0.3]], TUSCHE, 0.9, 0) }
    if (kamin) { const k = zwischen(P, Q, 0.7); s.form([[k[0] - 1.4, k[1] + 1.5], [k[0] - 1.4, k[1] - w * 0.13], [k[0] + 1.7, k[1] - w * 0.13], [k[0] + 1.7, k[1] + 1.5]], "#b98a6a", 0.8) }
}

export function rauch(s, x, y, h = 20) {
    s.strich([[x, y], [x + 3, y - h * 0.3], [x - 1, y - h * 0.6], [x + 4, y - h]], 2.6, { farbe: "#f7f1e2", rund: true, op: 0.85 })
    s.strich([[x + 1.4, y], [x + 4.4, y - h * 0.3], [x + 0.6, y - h * 0.6], [x + 5.6, y - h]], 0.8, { rund: true, op: 0.6 })
}

export function kreuz(s, x, y, h, farbe = TUSCHE) {
    s.haar([x, y], [x, y - h], 1.5, farbe); s.strich([[x - h * 0.32, y - h * 0.66], [x + h * 0.32, y - h * 0.66]], 1.4, { spitz: false, zittern: 0, farbe })
}

export function mauerwerk(s, x1, x2, y1, y2, n) {
    for (let i = 0; i < n; i++) { const u = s.z.von(x1, x2 - 3), v = s.z.von(y1, y2); s.strich([[u, v], [u + 3.2, v]], 0.7, { spitz: false, zittern: 0.1, op: 0.65 }) }
}

// Square tower with spire or crenellations
export function turm(s, x, y, b, h, { helm = null, zinnen = false, spitze = 1.5 } = {}) {
    const l = x - b / 2, r = x + b / 2, m = x + b * 0.16
    schatten(s, x, y, b * 1.2)
    s.flaeche([[l, y], [m, y + b * 0.08], [m, y - h], [l, y - h]], STEIN).flaeche([[m, y + b * 0.08], [r, y - b * 0.06], [r, y - h], [m, y - h]], STEINSCHATTEN)
    s.strich([[l, y - h], [l, y], [m, y + b * 0.08], [r, y - b * 0.06], [r, y - h]], 1.2, { spitz: false }); s.haar([m, y - h], [m, y], 0.9)
    s.flaeche([[l + b * 0.24, y - h * 0.62], [l + b * 0.42, y - h * 0.62], [l + b * 0.42, y - h * 0.82], [l + b * 0.33, y - h * 0.88], [l + b * 0.24, y - h * 0.82]], TUSCHE)
    mauerwerk(s, l + 1, m, y - h * 0.55, y - 2, 4)
    if (helm) {
        const sp = [x, y - h - b * spitze], o = b * 0.1
        s.flaeche([[l - o, y - h + 1], [m, y - h + b * 0.12], sp], DACH[helm]).flaeche([[m, y - h + b * 0.12], [r + o, y - h], sp], DACH[helm]).flaeche([[m, y - h + b * 0.12], [r + o, y - h], sp], "#2a1a22", 0.38)
        s.strich([[l - o, y - h + 1], [m, y - h + b * 0.12], [r + o, y - h], sp, [l - o, y - h + 1]], 1.2, { spitz: false }); s.haar([m, y - h + b * 0.12], sp, 0.9)
        return sp
    }
    if (zinnen) for (let i = 0; i < 4; i++) { const u = l - 1 + (b + 2) * i / 4; s.form([[u, y - h + 1.5], [u, y - h - b * 0.24], [u + b * 0.17, y - h - b * 0.24], [u + b * 0.17, y - h + 1.5]], i < 3 ? STEIN : STEINSCHATTEN, 0.9) }
}

// ---- Water

export function welle(s, x, y, g = 9, op = 0.85) {
    for (const [dx, dy, k] of [[0, 0, 1], [g * 0.45, 3.4, 0.7]]) {
        const l = g * k
        s.strich([[x + dx - l * 0.6, y + dy], [x + dx - l * 0.3, y + dy - 1.7], [x + dx, y + dy], [x + dx + l * 0.3, y + dy - 1.7], [x + dx + l * 0.6, y + dy]], 0.95, { rund: true, farbe: "#245477", zittern: 0.1, op })
    }
}
export function kahn(s, x, y, g = 18, blick = 1, fischer = true) {
    const X = t => x + blick * t * g
    s.flaeche(ellipse(x, y, g * 0.55, g * 0.1), "#234f6d", 0.55)
    if (fischer) {
        s.form([[X(-0.12), y - g * 0.2], [X(-0.08), y - g * 0.52], [X(0.06), y - g * 0.52], [X(0.1), y - g * 0.2]], "#b8483a", 0.8)
        s.form(ellipse(X(-0.01), y - g * 0.6, g * 0.075, g * 0.08, 10), "#f0d3ae", 0.7)
        s.strich([[X(0.04), y - g * 0.42], [X(0.5), y - g * 0.72], [X(0.62), y - g * 0.02]], 0.7, { zittern: 0.1 })
    }
    const p = kurve([[X(-0.52), y - g * 0.3], [X(-0.34), y - g * 0.01], [X(0.3), y], [X(0.54), y - g * 0.34]])
    s.form([...p, [X(0.3), y - g * 0.19], [X(-0.3), y - g * 0.19]], "#a86f3f", 1.1)
    s.haar([X(-0.4), y - g * 0.12], [X(0.42), y - g * 0.12], 0.7)
}
export function kogge(s, x, y, g = 46, blick = 1, farbe = "#b8483a") {
    const X = t => x + blick * t * g
    s.flaeche(ellipse(x, y + 0.5, g * 0.52, g * 0.08), "#234f6d", 0.55)
    s.strich([[X(0), y - g * 0.15], [X(0), y - g * 1.02]], 1.9, { spitz: false })
    const segel = kurve([[X(-0.3), y - g * 0.9], [X(0), y - g * 0.94], [X(0.31), y - g * 0.9], [X(0.4), y - g * 0.6], [X(0.33), y - g * 0.34], [X(0), y - g * 0.29], [X(-0.28), y - g * 0.34], [X(-0.2), y - g * 0.62]], true)
    s.flaeche(segel, "#faf0d6")
    for (const t of [-0.16, 0.06, 0.27]) s.flaeche([[X(t), y - g * 0.9], [X(t + 0.09), y - g * 0.905], [X(t + 0.16), y - g * 0.6], [X(t + 0.09), y - g * 0.32], [X(t), y - g * 0.32], [X(t + 0.07), y - g * 0.6]], farbe, 0.95)
    s.strich(segel, 1.2, { zu: true })
    s.strich([[X(-0.36), y - g * 0.91], [X(0.36), y - g * 0.91]], 1.6)
    s.form([[X(0), y - g * 1.02], [X(-0.2), y - g * 1.07], [X(-0.02), y - g * 1.13]], "#d9a020", 0.8)
    const rumpf = kurve([[X(-0.5), y - g * 0.34], [X(-0.42), y - g * 0.1], [X(-0.26), y], [X(0.24), y], [X(0.42), y - g * 0.12], [X(0.56), y - g * 0.36]])
    s.form([...rumpf, [X(0.36), y - g * 0.21], [X(-0.24), y - g * 0.2], [X(-0.26), y - g * 0.36]], "#a4683a", 1.3)
    s.flaeche([[X(-0.42), y - g * 0.1], [X(-0.26), y], [X(0.24), y], [X(0.42), y - g * 0.12]], "#5d3820", 0.55)
    s.strich([[X(-0.42), y - g * 0.17], [X(0), y - g * 0.12], [X(0.46), y - g * 0.2]], 0.8)
    s.strich([[X(0), y - g * 0.98], [X(0.52), y - g * 0.36]], 0.6, { zittern: 0 }); s.strich([[X(0), y - g * 0.98], [X(-0.44), y - g * 0.36]], 0.6, { zittern: 0 })
}
export function seeschlange(s, x, y, g = 44) {
    const buckel = [[-0.44, 0.22, 0.12], [-0.15, 0.36, 0.19], [0.19, 0.27, 0.15]]
    for (const [t, h, b] of buckel) {
        const p = kurve([[x + (t - b) * g, y], [x + (t - b * 0.6) * g, y - h * g * 0.85], [x + t * g, y - h * g], [x + (t + b * 0.6) * g, y - h * g * 0.85], [x + (t + b) * g, y]])
        const i = p.slice().reverse().map(q => [x + t * g + (q[0] - x - t * g) * 0.3, y + (q[1] - y) * 0.38])
        s.form([...p, ...i], "#6f9a62", 1.1)
        for (let k = 0; k < 4; k++) { const q = p[Math.floor(p.length * (0.24 + k * 0.17))]; s.haar(q, [q[0] + 1, q[1] - 3], 1) }
    }
    const hals = kurve([[x + 0.36 * g, y], [x + 0.36 * g, y - 0.3 * g], [x + 0.42 * g, y - 0.52 * g], [x + 0.56 * g, y - 0.54 * g]])
    s.form([...hals, [x + 0.7 * g, y - 0.44 * g], [x + 0.56 * g, y - 0.4 * g], [x + 0.5 * g, y - 0.3 * g], [x + 0.5 * g, y]], "#6f9a62", 1.1)
    s.punkt(x + 0.55 * g, y - 0.48 * g, 1.1)
    for (const t of [-0.5, -0.26, 0.02, 0.32, 0.5]) welle(s, x + t * g, y + 2.5, 7)
}

// Stone bridge crosswise: the path runs horizontally, the arches are seen from the front
export function brueckeQuer(s, x1, x2, y, ufer1, ufer2, boegen, halb = 12) {
    const l = x2 - x1, wolbung = Math.min(8, l * 0.1), hub = t => Math.sin(Math.PI * t) * wolbung, tiefe = 13
    const oben = t => y - halb - hub(t), unten = t => y + halb - 1 - hub(t)
    const reihe = (f, n = 18) => Array.from({ length: n + 1 }, (_, i) => [x1 + l * i / n, f(i / n)])
    const o = reihe(oben), u = reihe(unten), an = x => unten((x - x1) / l)
    s.flaeche([...o, ...u.slice().reverse()], "#efdfba")
    for (let i = 1; i < l / 7; i++) { const t = i / (l / 7); s.haar([x1 + l * t, oben(t) + 3], [x1 + l * t + 0.6, unten(t) - 5], 0.6, "#8a6a42", 0.6) }
    s.flaeche([...reihe(t => oben(t) - 4.5), ...o.slice().reverse()], STEINSCHATTEN); s.strich(o, 0.9, { spitz: false }); s.strich(reihe(t => oben(t) - 4.5), 1.2, { spitz: false })
    // Front view: abutments on the shore, the arches in the water between them
    const front = [...reihe(t => unten(t) - 5), [x2, y + halb + 3], [ufer2 + 3, y + halb + tiefe], [ufer1 - 3, y + halb + tiefe], [x1, y + halb + 3]]
    s.flaeche([[ufer1, y + halb + tiefe - 2], [ufer2, y + halb + tiefe - 2], [ufer2 + 2, y + halb + tiefe + 5], [ufer1 + 2, y + halb + tiefe + 5]], "#1f4763", 0.4)
    s.flaeche(front, STEIN).strich([[x1, unten(0) - 5], [x1, y + halb + 3], [ufer1 - 3, y + halb + tiefe]], 1.2, { spitz: false }).strich([[x2, unten(1) - 5], [x2, y + halb + 3], [ufer2 + 3, y + halb + tiefe]], 1.2, { spitz: false })
    const feld = (ufer2 - ufer1) / boegen, fuss = y + halb + tiefe
    for (let i = 0; i < boegen; i++) {
        const m = ufer1 + feld * (i + 0.5), b = feld / 2 - 2.2, h = an(m) + 4
        const bogen = kurve([[m - b, fuss + 1], [m - b, fuss - (fuss - h) * 0.42], [m - b * 0.72, h + (fuss - h) * 0.18], [m, h], [m + b * 0.72, h + (fuss - h) * 0.18], [m + b, fuss - (fuss - h) * 0.42], [m + b, fuss + 1]], false, 2)
        s.flaeche(bogen, "#5f97b5", 1, 0).flaeche([...bogen.slice(0, Math.ceil(bogen.length * 0.62)), [m - b * 0.2, h + (fuss - h) * 0.55], [m - b * 0.35, fuss + 1]], "#1c3243", 0.85, 0)
        s.strich(bogen, 1.3)
        for (let k = 1; k < 6; k++) { const q = bogen[Math.floor(bogen.length * k / 6)], w = Math.atan2(q[1] - fuss + 3, q[0] - m); s.haar(q, [q[0] + Math.cos(w) * 2.6, q[1] + Math.sin(w) * 2.6], 0.7) }
    }
    mauerwerk(s, x1 + 2, x2 - 2, y + halb - 6 - wolbung * 0.6, y + halb - wolbung * 0.4, Math.round(l / 6))
    s.strich(reihe(t => unten(t) - 5), 1.4, { spitz: false }); s.strich(reihe(t => unten(t) - 1), 0.8, { spitz: false })
}
// Stone bridge lengthwise: the path runs towards the viewer, the piers project into the water at the sides
export function brueckeLaengs(s, x, y1, y2, pfeiler, halb = 13) {
    s.flaeche([[x + halb, y1 + 4], [x + halb + 9, y1 + 8], [x + halb + 9, y2 - 2], [x + halb, y2 - 4]], "#1f4763", 0.55)
    for (let i = 0; i < pfeiler; i++) {
        const y = y1 + (y2 - y1) * (i + 0.5) / pfeiler
        for (const d of [-1, 1]) s.form([[x + d * halb, y - 6], [x + d * (halb + 8), y], [x + d * (halb + 8), y + 4], [x + d * halb, y + 8]], d < 0 ? STEIN : STEINSCHATTEN, 1.1)
    }
    s.flaeche([[x - halb, y1], [x + halb, y1], [x + halb, y2], [x - halb, y2]], "#efdfba")
    for (let y = y1 + 5; y < y2 - 2; y += 6.5) s.haar([x - halb + 4 + s.z() * 3, y], [x + halb - 4 - s.z() * 3, y + 0.4], 0.6, "#8a6a42", 0.55)
    for (const d of [-1, 1]) {
        const a = x + d * halb, b = x + d * (halb - 4)
        s.form([[a, y1 - 3], [b, y1 - 3], [b, y2 + 1], [a, y2 + 1]], d < 0 ? STEIN : STEINSCHATTEN, 1.2)
        for (let y = y1 + 3; y < y2; y += 5) s.haar([a, y], [b, y], 0.7, TUSCHE, 0.7)
        s.form([[Math.min(a, b) - 1.2, y2 + 6], [Math.min(a, b) - 1.2, y2 - 4], [Math.max(a, b) + 1.2, y2 - 4], [Math.max(a, b) + 1.2, y2 + 6]], STEIN, 1)
    }
}

// Plank walkway from a to b
export function steg(s, a, b, breit = 13) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-t[1] * breit / 2, t[0] * breit / 2]
    const p = (q, d) => [a[0] + t[0] * q + n[0] * d, a[1] + t[1] * q + n[1] * d], stark = Math.abs(t[1]) > 0.7 ? 0 : 3
    for (let q = 8; q <= l; q += 14) for (const d of [-1, 1]) { const c = p(q, d); s.haar([c[0], c[1] - 1], [c[0], c[1] + 8], 2.4) }
    if (stark) s.flaeche([p(0, 1), p(l, 1), p(l, -1), p(0, -1)].map(c => [c[0], c[1] + stark]), "#4b2f1a", 0.9)
    s.flaeche([p(0, 1), p(l, 1), p(l, -1), p(0, -1)], "#d0a56b")
    for (let q = 3; q < l; q += 3.6) s.haar(p(q, -1), p(q, 1), 0.8, "#553820", 0.85)
    s.strich([p(0, 1), p(l, 1), p(l, -1), p(0, -1)], 1.2, { zu: true })
    for (const q of [l * 0.45, l - 1.5]) for (const d of [-1, 1]) { const c = p(q, d); s.haar([c[0], c[1] + 1], [c[0], c[1] - 5], 2.6) }
}

export function strassensteine(s, x, y) { s.strich([[x - 1.8, y], [x - 0.4, y - 1.2], [x + 1.6, y - 0.2]], 0.8, { zittern: 0, farbe: "#8a6a42", op: 0.85 }) }

export const farben = { DACH, WAND, STEIN, STEINSCHATTEN }
