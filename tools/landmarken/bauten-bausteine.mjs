// Houses, towers, trees, rocks and ships as building blocks for buildings, vignettes and title image.
// Slight bird's-eye view: u runs to the lower right, v to the upper right, h upwards. The light comes from the left.
import { TINTE, abtasten, dunkler, feder, federn, fleck, form, gruppe, heller, innen, kreis, kreisPfad, kurve, eckig, misch, ring, schraffur, umriss, vieleck, zufall } from "./figuren-stift.mjs"

export const FARBE = {
    ziegel: "#bf5a3d", ziegelAlt: "#a9493a", stroh: "#d8b566", schindel: "#a67a4c", schiefer: "#54789a",
    wand: "#f5ead0", stein: "#dfd3b8", steinDunkel: "#a99a80", holz: "#8a5a35", holzHell: "#c0915a", gras: "#b9c07e", erde: "#d6bd8c", wasser: "#8fb4bd", fels: "#cfc4ae", rot: "#b4322a", gold: "#dca93a"
}
const U = [0.86, 0.27], V = [0.64, -0.33]
export const raum = (x, y, k = 1) => (u, v, h = 0) => [x + (u * U[0] + v * V[0]) * k, y + (u * U[1] + v * V[1] - h) * k]

// Edge with slightly varying pressure
const kante = (pts, w = 2.6, farbe = TINTE) => ring(eckig(pts, false), farbe, w)
const flaeche = (pts, farbe, w = 2.4) => vieleck(pts, farbe) + ring(eckig(pts), TINTE, w)
const mitte = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Point on a quadrilateral a (top left), b (top right), c (bottom right), d (bottom left)
const auf = (a, b, c, d) => (s, t) => mitte(mitte(a, b, s), mitte(d, c, s), t)

export function dachflaeche(a, b, c, d, farbe, { zz, art = "ziegel", dicht = 0.62, w = 2.4, reihe = 7 } = {}) {
    const q = auf(a, b, c, d), o = [vieleck([a, b, c, d], farbe)], laenge = Math.hypot(b[0] - a[0], b[1] - a[1]), hoehe = Math.hypot(d[0] - a[0], d[1] - a[1])
    const n = Math.max(2, Math.round(hoehe / reihe)), tief = dunkler(farbe, 0.42), strich = []
    // Lower edge darker, a few light bricks
    o.push(vieleck([q(0, 0.72), q(1, 0.72), c, d], dunkler(farbe, 0.3), 0.35), vieleck([a, b, q(1, 0.2), q(0, 0.2)], heller(farbe, 0.4), 0.45))
    if (art === "stroh") {
        for (let i = 0; i < laenge / 3.4; i++) { const s = zz(), t = zz() * 0.75; strich.push([q(s, t), q(s + zz.um(0.02), Math.min(1, t + zz.von(0.16, 0.34)))]) }
        for (let i = 0; i < laenge / 6; i++) strich.push([q((i + 0.5) / (laenge / 6), 0.86), q((i + 0.4) / (laenge / 6), 1.05)])
        o.push(federn(strich, 1.7, { farbe: tief, an: 0.3, ab: 0.2 }))
    } else if (art === "bretter") {
        const m = Math.round(laenge / 8)
        for (let i = 1; i < m; i++) strich.push([q(i / m, 0.02), q(i / m + zz.um(0.01), 0.98)])
        o.push(federn(strich, 1.7, { farbe: tief, an: 0.5, ab: 0.5 }), federn([[q(0.02, 0.34), q(0.98, 0.34)], [q(0.02, 0.68), q(0.98, 0.68)]], 1.6, { farbe: tief, an: 0.5, ab: 0.5 }))
    } else {
        let bogen = ""
        const m = Math.max(3, Math.round(laenge / (reihe * 1.05)))
        for (let r = 1; r < n; r++) for (let i = 0; i < m; i++) {
            if (zz() > dicht) continue
            const s = (i + (r % 2) / 2) / m, e = s + 0.92 / m
            if (e > 1.01) continue
            const p = q(s, r / n), z = q(e, r / n), t = q((s + e) / 2, r / n + 0.62 / n)
            bogen += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${t[0].toFixed(1)} ${t[1].toFixed(1)} ${z[0].toFixed(1)} ${z[1].toFixed(1)}`
        }
        o.push(ring(bogen, tief, 1.45, 0.95))
    }
    o.push(ring(eckig([a, b, c, d]), TINTE, w))
    return o
}

function steine(q, zz, breit, hoch, anteil = 0.3, farbe = "#8a7a62") {
    let d = ""
    const zeilen = Math.max(2, Math.round(hoch / 7)), sp = Math.max(2, Math.round(breit / 11))
    for (let r = 0; r < zeilen; r++) for (let i = 0; i < sp; i++) {
        if (zz() > anteil) continue
        const s = (i + (r % 2) / 2) / sp, e = Math.min(1, s + 0.8 / sp), t = (r + 0.15) / zeilen, f = (r + 0.85) / zeilen, p = [q(s, f), q(e, f), q(e, t)]
        d += `M${p.map(v => v.map(x => x.toFixed(1)).join(" ")).join("L")}`
    }
    return ring(d, farbe, 1.3, 0.9)
}
const balken = (paare, w = 3.2) => ring(paare.map(p => eckig(p, false)).join(""), TINTE, w + 1.6) + ring(paare.map(p => eckig(p, false)).join(""), FARBE.holz, w - 0.4)

// House with gable at the front left. x, y: lower left corner of the gable
export function haus(x, y, w, d, h, r, m = {}) {
    const p = raum(x, y), zz = m.zz || zufall(x * 7 + y), e = m.traufe ?? 4, wand = m.wand || FARBE.wand, dach = m.dach || FARBE.ziegel, o = []
    const G = auf(p(0, 0, h), p(w, 0, h), p(w, 0), p(0, 0)), S = auf(p(w, 0, h), p(w, d, h), p(w, d), p(w, 0))
    o.push(vieleck([p(w, 0), p(w, d), p(w, d, h), p(w, 0, h)], m.seite || misch(wand, "#8f6f4c", 0.42)), vieleck([p(0, 0), p(w, 0), p(w, 0, h), p(w / 2, 0, h + r), p(0, 0, h)], wand))
    if (m.stein) o.push(steine(G, zz, w, h, 0.34), steine(S, zz, d, h, 0.34, "#6d5d49"))
    if (m.fach) {
        const giebel = p(w / 2, 0, h + r), b = [[p(0, 0, h), p(w, 0, h)], [p(w / 2, 0, h), giebel], [mitte(p(0, 0, h), giebel, 0.5), mitte(p(w, 0, h), giebel, 0.5)], [G(0, 0), G(0, 1)], [G(1, 0), G(1, 1)], [G(0.32, 0), G(0.32, 1)], [G(0.68, 0), G(0.68, 1)], [G(0, 0.98), G(0.32, 0.1)], [S(0.33, 0), S(0.33, 1)], [S(0.67, 0), S(0.67, 1)], [S(0.02, 0.5), S(0.98, 0.5)]]
        o.push(balken(b, m.fach === 1 ? 2.8 : m.fach))
    }
    if (m.bretter) { const l = []; for (let i = 1; i < w / 7; i++) l.push([G(i / (w / 7), -0.05), G(i / (w / 7), 1)]); for (let i = 1; i < d / 7; i++) l.push([S(i / (d / 7), 0), S(i / (d / 7), 1)]); o.push(federn(l, 1.6, { an: 0.5, ab: 0.5, o: 0.8 })) }
    o.push(ring(eckig([p(0, 0, h), p(0, 0), p(w, 0), p(w, d), p(w, d, h)], false) + eckig([p(w, 0), p(w, 0, h)], false), TINTE, 2.4))
    const fenster = (q, s, t, b, hh) => { const f = [q(s - b, t - hh), q(s + b, t - hh), q(s + b, t + hh), q(s - b, t + hh)]; return vieleck(f, "#37444c") + ring(eckig(f), TINTE, 1.6) + (m.licht ? vieleck([q(s - b * 0.7, t - hh * 0.7), q(s, t - hh * 0.7), q(s, t + hh * 0.6), q(s - b * 0.7, t + hh * 0.6)], "#e9c565") : "") }
    if (m.tuer !== 0) { const s = m.tuer ?? 0.5, b = Math.min(0.13, 6 / w), t0 = m.tuerHoch || 0.42; o.push(form(kurve([[...G(s - b, 1), 1], [...G(s - b, t0 + 0.12), 1], G(s, t0), [...G(s + b, t0 + 0.12), 1], [...G(s + b, 1), 1]], true), "#5b3a22"), ring(kurve([[...G(s - b, 1), 1], [...G(s - b, t0 + 0.12), 1], G(s, t0), [...G(s + b, t0 + 0.12), 1], [...G(s + b, 1), 1]]), TINTE, 2)) }
    for (const s of m.fenster || [0.18, 0.82]) o.push(fenster(G, s, 0.4, 3.4 / w, 5 / h))
    for (const s of m.seitenfenster || [0.3, 0.7]) o.push(fenster(S, s, 0.4, 3.4 / d, 5 / h))
    if (m.giebelfenster !== 0) { const q = auf(p(0, 0, h + r * 0.62), p(w, 0, h + r * 0.62), p(w, 0, h), p(0, 0, h)); o.push(fenster(q, 0.5, 0.45, 3 / w, 4.4 / (r * 0.62))) }
    // Roof: visible surface on the right, verge at the front
    const kippe = e * r / (w / 2), first = p(w / 2, -e, h + r), first2 = p(w / 2, d + e, h + r), tr = p(w + e, -e, h - kippe), tr2 = p(w + e, d + e, h - kippe), tl = p(-e, -e, h - kippe)
    o.push(vieleck([p(w, 0, h), p(w, d, h), p(w, d, h - 5), p(w, 0, h - 5)], TINTE, 0.4))
    o.push(dachflaeche(first, first2, tr2, tr, dach, { zz, art: m.dachart, dicht: m.dicht, reihe: m.reihe }))
    o.push(ring(eckig([tl, first, tr], false), TINTE, 6.6), ring(eckig([tl, first, tr], false), m.ort || heller(dach, 0.25), 3))
    if (m.kamin) {
        const s = m.kamin === true ? 0.6 : m.kamin, k = mitte(first, first2, s), b = 5, H = 15
        o.push(flaeche([[k[0] - b, k[1] + 5], [k[0] - b, k[1] - H], [k[0] + b * 0.4, k[1] - H + 2], [k[0] + b * 0.4, k[1] + 8]], "#d8c6a4", 2), flaeche([[k[0] + b * 0.4, k[1] + 8], [k[0] + b * 0.4, k[1] - H + 2], [k[0] + b * 1.4, k[1] - H], [k[0] + b * 1.4, k[1] + 6]], "#9c8468", 2))
        if (m.rauch) o.push(rauch(k[0] + 1, k[1] - H - 2, m.rauch))
    }
    return o
}
export const rauch = (x, y, g = 1) => ring(kurve([[x, y], [x + 5 * g, y - 8 * g], [x - 1 * g, y - 16 * g], [x + 7 * g, y - 24 * g], [x + 16 * g, y - 27 * g]]), "#efe7d4", 6 * g) + feder([[x, y], [x + 5 * g, y - 8 * g], [x - 1 * g, y - 16 * g], [x + 7 * g, y - 24 * g], [x + 16 * g, y - 27 * g]], 2, { farbe: "#6d6458" })

export function fahne(x, y, h, farbe = FARBE.rot, l = 22) {
    return [ring(`M${x} ${y}L${x} ${y - h}`, TINTE, 2.4), umriss([[x + 1, y - h, 1], [x + l * 0.4, y - h - 3], [x + l, y - h + 3, 1], [x + l * 0.72, y - h + 7, 1], [x + l * 0.95, y - h + 13, 1], [x + l * 0.4, y - h + 9], [x + 1, y - h + 13, 1]], farbe, 2.2), kreis(x, y - h - 2, 2.4, FARBE.gold)]
}

// Round tower. x, y: centre of the foot
export function turm(x, y, r, h, m = {}) {
    const k = 0.34, wand = m.wand || FARBE.stein, zz = m.zz || zufall(x * 3 + y), o = [], oben = y - h, dunkel = misch(wand, "#5b4c40", 0.55)
    const rumpf = `M${x - r} ${oben}L${x - r} ${y}A${r} ${r * k} 0 0 0 ${x + r} ${y}L${x + r} ${oben}Z`
    o.push(form(rumpf, wand), form(`M${x + r * 0.18} ${oben}L${x + r * 0.18} ${y + r * k * 0.98}A${r} ${r * k} 0 0 0 ${x + r} ${y}L${x + r} ${oben}Z`, dunkel, 0.62), form(`M${x - r * 0.92} ${oben}L${x - r * 0.92} ${y + r * k * 0.3}L${x - r * 0.6} ${y + r * k * 0.7}L${x - r * 0.6} ${oben}Z`, "#fff8e6", 0.6))
    // Wall stones follow the curve
    let d = ""
    for (let yy = oben + 8; yy < y; yy += 8) for (let i = 0; i < 6; i++) {
        if (zz() > (m.steine ?? 0.34)) continue
        const a = Math.PI * (0.96 - (i + zz() * 0.4) / 6), b = a - 0.36, u = t => [x + Math.cos(t) * r, yy + Math.sin(t) * r * k]
        if (b < 0.05) continue
        const p = u(a), q = u(b); d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${((p[0] + q[0]) / 2).toFixed(1)} ${(Math.max(p[1], q[1]) + 0.6).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}l0 -5`
    }
    o.push(ring(d, "#7d6d57", 1.3), ring(rumpf, TINTE, 2.6))
    for (const [s, t] of m.scharten || [[-0.2, 0.45]]) { const fx = x + r * s, fy = y - h * (1 - t); o.push(form(`M${fx - 2.4} ${fy + 6}L${fx - 2.4} ${fy - 4}A2.4 3 0 0 1 ${fx + 2.4} ${fy - 4}L${fx + 2.4} ${fy + 6}Z`, TINTE)) }
    const R = r * 1.2, kopf = m.kopf || 11
    if (m.dach) {
        const hd = m.spitz || r * 2.2, b = r * 1.26, s = oben + 2
        const kegel = `M${x - b} ${s}L${x} ${s - hd}L${x + b} ${s}A${b} ${b * k} 0 0 1 ${x - b} ${s}Z`
        o.push(form(kegel, m.dach), form(`M${x + b * 0.1} ${s + b * k}L${x} ${s - hd}L${x + b} ${s}A${b} ${b * k} 0 0 1 ${x + b * 0.1} ${s + b * k}Z`, dunkler(m.dach, 0.45), 0.6))
        let z = ""
        for (let i = 1; i < 6; i++) { const t = i / 6; if (hd * t < 8) continue; z += `M${(x - b * t * 0.97).toFixed(1)} ${(s - hd * (1 - t)).toFixed(1)}A${(b * t).toFixed(1)} ${(b * k * t).toFixed(1)} 0 0 0 ${(x + b * t * 0.97).toFixed(1)} ${(s - hd * (1 - t)).toFixed(1)}` }
        o.push(ring(z, dunkler(m.dach, 0.45), 1.5, 0.9), ring(kegel, TINTE, 2.6))
        if (m.fahne) o.push(fahne(x, s - hd + 1, 20, m.fahne, 20)); else o.push(ring(`M${x} ${s - hd}l0 -7`, TINTE, 2.2), kreis(x, s - hd - 8, 2.6, FARBE.gold), ring(kreisPfad(x, s - hd - 8, 2.6), TINTE, 1.2))
    } else {
        // Crenellation
        const s = oben + 1, zinnen = m.zinnen || 5
        const back = []
        for (let i = 0; i < zinnen - 1; i++) { const u = -1 + 2 * (i + 0.65) / (zinnen - 0.7) * 0.94, c = Math.sqrt(1 - u * u), bx = x + u * R, by = s - kopf - c * R * k; back.push(flaeche([[bx - 3, by], [bx - 3, by - 7], [bx + 3, by - 7], [bx + 3, by]], misch(dunkel, wand, 0.3), 1.6)) }
        o.push(back)
        const kranz = `M${x - R} ${s - kopf}L${x - R} ${s - 1}A${R} ${R * k} 0 0 0 ${x + R} ${s - 1}L${x + R} ${s - kopf}A${R} ${R * k} 0 0 1 ${x - R} ${s - kopf}Z`
        o.push(form(kreisPfad(x, s - kopf, R, R * k), "#6d6050"), ring(kreisPfad(x, s - kopf, R, R * k), TINTE, 1.8), form(kranz, heller(wand, 0.2)), form(`M${x + R * 0.2} ${s + R * k - kopf}L${x + R * 0.2} ${s + R * k * 0.98}A${R} ${R * k} 0 0 0 ${x + R} ${s - 1}L${x + R} ${s - kopf}Z`, dunkel, 0.6))
        for (let i = 0; i < zinnen; i++) {
            const a = Math.PI * (0.97 - 0.94 * i / (zinnen - 1)), dx = Math.PI * 0.94 / (zinnen - 1) * 0.28, u = t => [x + Math.cos(t) * R, s - kopf + Math.sin(t) * R * k], p = u(a + dx), q = u(a - dx)
            o.push(flaeche([[p[0], p[1] + 1], [p[0], p[1] - 8], [q[0], q[1] - 8], [q[0], q[1] + 1]], i / zinnen > 0.55 ? misch(wand, dunkel, 0.6) : heller(wand, 0.2), 1.9))
        }
        let kr = ""
        for (let i = 1; i < 7; i++) { const a = Math.PI * i / 7, px = x + Math.cos(a) * R * 0.96, py = s + Math.sin(a) * R * k; kr += `M${px.toFixed(1)} ${py.toFixed(1)}l0 5` }
        o.push(ring(kr, TINTE, 2.2), ring(kranz, TINTE, 2.4))
        if (m.fahne) o.push(fahne(x, s - kopf - 2, m.mast || 34, m.fahne, m.fahnelang || 24))
    }
    return o
}

// Wall with merlons between two foot points
export function mauer(a, b, h, m = {}) {
    const wand = m.wand || FARBE.stein, zz = m.zz || zufall(a[0] + b[1]), oben = p => [p[0], p[1] - h], q = auf(oben(a), oben(b), b, a), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / (m.teilung || 13))), o = [], ziel = m.schatten ? misch(wand, "#5b4c40", 0.4) : wand
    const kontur = [a, b]
    for (let i = n * 2 - 2; i >= 0; i--) { const s = i / (n * 2 - 1), e = (i + 1) / (n * 2 - 1), z = i % 2 ? 0 : -8; const p = q(e, 0), r = q(s, 0); kontur.push([p[0], p[1] + z], [r[0], r[1] + z]) }
    o.push(flaeche(kontur, ziel, 2.4), steine(q, zz, l, h, 0.3, m.schatten ? "#5f5040" : "#8a7a62"))
    o.push(ring(eckig([q(0, 0.16), q(1, 0.16)], false), TINTE, 1.4, 0.8))
    return o
}

export function tor(x, y, b, h, dunkel = "#33261e") {
    return [form(`M${x - b} ${y}L${x - b} ${y - h + b}A${b} ${b} 0 0 1 ${x + b} ${y - h + b}L${x + b} ${y}Z`, dunkel), ring(`M${x - b} ${y}L${x - b} ${y - h + b}A${b} ${b} 0 0 1 ${x + b} ${y - h + b}L${x + b} ${y}`, TINTE, 5), ring(`M${x - b} ${y}L${x - b} ${y - h + b}A${b} ${b} 0 0 1 ${x + b} ${y - h + b}L${x + b} ${y}`, "#e8dcc0", 2.2)]
}

// ---- Nature

export function tanne(x, y, h, m = {}) {
    const zz = m.zz || zufall(x * 11 + y), f = m.farbe || zz.aus(["#4d7d69", "#5b8a70", "#437262", "#5f8b66"]), b = h * 0.26, li = [], re = []
    for (let i = 1; i <= 4; i++) { const t = i / 4, yy = y - h * 0.94 + h * 0.86 * t, a = b * t ** 0.85; li.push([x - a * zz.von(0.94, 1.1), yy, 1]); re.push([x + a * zz.von(0.94, 1.1), yy, 1]); if (i < 4) { li.push([x - a * 0.5, yy - h * 0.045, 1]); re.push([x + a * 0.5, yy - h * 0.045, 1]) } }
    const um = [[x, y - h, 1], ...re, [x, y - h * 0.05], ...li.reverse()], w = m.w || Math.max(1.5, h * 0.035)
    const striche = []
    for (let i = 1; i <= 4; i++) { const t = i / 4, yy = y - h * 0.94 + h * 0.86 * t, a = b * t; striche.push([[x + a * 0.1, yy - h * 0.13], [x + a * 0.68, yy - h * 0.03]]); if (i > 1) striche.push([[x - a * 0.2, yy - h * 0.1], [x - a * 0.52, yy - h * 0.03]]) }
    return [flaeche([[x - h * 0.03, y], [x - h * 0.03, y - h * 0.12], [x + h * 0.03, y - h * 0.12], [x + h * 0.03, y]], "#7a5535", w * 0.8), umriss(um, f, w), vieleck([[x, y - h * 0.97], ...re.map(p => [p[0] - w * 0.2, p[1] - w * 0.2]), [x + b * 0.05, y - h * 0.07]], "#1d4640", 0.42), federn(striche, w * 0.8, {})]
}
export function laubbaum(x, y, h, m = {}) {
    const zz = m.zz || zufall(x * 5 + y), f = m.farbe || zz.aus(["#86a64c", "#749a49", "#9ab158", "#668f4c", "#a3ad4e"]), a = h * 0.38, my = y - h * 0.6, um = [], n = 9, w = m.w || Math.max(1.5, h * 0.036), ph = zz() * 3
    for (let i = 0; i < n; i++) { const g = i / n * Math.PI * 2 + ph; um.push([x + Math.cos(g) * a * 0.88, my + Math.sin(g) * a * 0.88, 1], [x + Math.cos(g + Math.PI / n) * a * 1.13, my + Math.sin(g + Math.PI / n) * a * 1.1]) }
    const o = [flaeche([[x - h * 0.05, y], [x - h * 0.03, my], [x + h * 0.03, my], [x + h * 0.06, y]], "#80593a", w * 0.8), umriss(um, f, w)]
    o.push(fleck([[x + a * 0.5, my - a * 0.75], [x + a * 0.95, my - a * 0.1], [x + a * 0.8, my + a * 0.6], [x + a * 0.1, my + a * 0.95], [x - a * 0.65, my + a * 0.68], [x + a * 0.05, my + a * 0.45], [x + a * 0.45, my]], "#2f5532", 0.45), fleck([[x - a * 0.7, my - a * 0.2], [x - a * 0.35, my - a * 0.7], [x + a * 0.1, my - a * 0.65], [x - a * 0.2, my - a * 0.25]], "#eee9aa", 0.5))
    const b = []
    for (let i = 0; i < 4; i++) { const u = x + zz.um(a * 0.5), v = my + zz.um(a * 0.5), q = h * 0.07; b.push([[u - q, v + q * 0.5], [u, v - q * 0.5], [u + q, v + q * 0.5]]) }
    o.push(federn(b, w * 0.7, { an: 0.4, ab: 0.4 }))
    return o
}
export function busch(x, y, g, farbe = "#749a49") { return [umriss([[x - g, y, 1], [x - g * 1.05, y - g * 0.5], [x - g * 0.5, y - g * 0.75, 1], [x - g * 0.1, y - g * 1.1], [x + g * 0.45, y - g * 0.75, 1], [x + g, y - g * 0.55], [x + g, y, 1]], farbe, 2), fleck([[x + g * 0.3, y - g * 0.7], [x + g * 0.9, y - g * 0.5], [x + g * 0.9, y], [x - g * 0.5, y], [x + g * 0.2, y - g * 0.3]], "#2f5532", 0.4)] }

export function berg(x, y, b, h, m = {}) {
    const zz = m.zz || zufall(x + y * 3), sp = [x + b * (m.neigung ?? 0.02), y - h], w = m.w || 3, n = 6, li = [], re = [], grat = []
    for (let i = 1; i < n; i++) { const t = i / n; li.push([x - b / 2 + (sp[0] - x + b / 2) * t + zz.um(b * 0.02), y - h * t + zz.um(h * 0.035) + Math.sin(t * Math.PI) * h * 0.06, 1]); re.push([x + b / 2 + (sp[0] - x - b / 2) * t + zz.um(b * 0.02), y - h * t + zz.um(h * 0.035) + Math.sin(t * Math.PI) * h * 0.06, 1]) }
    for (let i = 0; i <= n; i++) { const t = i / n; grat.push([sp[0] + b * (0.14 * t + (i && i < n ? (i % 2 ? 0.05 : -0.035) : 0)), sp[1] + h * t, 1]) }
    const um = [[x - b / 2, y, 1], ...li, [...sp, 1], ...re.slice().reverse(), [x + b / 2, y, 1]], f = m.farbe || "#e2d0aa", o = [vieleck(um, f)]
    o.push(vieleck([...grat, [x + b / 2, y], ...re], m.dunkel || "#93826f", 0.92))
    const sch = m.schnee ?? 0.36
    if (sch) {
        const lx = i => { const t = 1 - sch; const k = [[x - b / 2, y], ...li, sp], j = Math.floor(t * n); return mitte(k[j], k[Math.min(n, j + 1)], t * n - j) }, rx = () => { const t = 1 - sch, k = [[x + b / 2, y], ...re, sp], j = Math.floor(t * n); return mitte(k[j], k[Math.min(n, j + 1)], t * n - j) }
        const L = lx(), Q = rx(), saum = []
        for (let i = 0; i <= 8; i++) saum.push([L[0] + (Q[0] - L[0]) * i / 8, L[1] + (Q[1] - L[1]) * i / 8 + (i && i < 8 ? (i % 2 ? h * 0.07 : -h * 0.05) : 0)])
        o.push(vieleck([sp, ...re.filter(p => p[1] < Q[1]).reverse(), ...saum.slice().reverse(), ...li.filter(p => p[1] < L[1])], "#fdf9ee"), vieleck([sp, ...re.filter(p => p[1] < Q[1]).reverse(), ...saum.slice(4).reverse()], "#c3ced4", 0.95), ring(eckig(saum, false), TINTE, w * 0.45))
    }
    const s = []
    for (let i = 0; i < h / 4.6; i++) { const t = zz.von(0.1, 0.95); if (t < sch + 0.06 && zz() < 0.75) continue; const a = mitte(grat[Math.min(n - 1, Math.floor(t * n))], grat[Math.min(n, Math.floor(t * n) + 1)], t * n % 1), l = h * zz.von(0.1, 0.24); s.push([[a[0] + 1, a[1]], [a[0] + l * b / h * 0.42, a[1] + l]]) }
    for (let i = 0; i < h / 14; i++) { const t = zz.von(0.3, 0.85), a = mitte([x - b / 2, y], sp, 1 - t), l = h * zz.von(0.08, 0.16); s.push([[a[0] + b * 0.05, a[1] + h * 0.05], [a[0] + b * 0.12, a[1] + h * 0.05 + l]]) }
    o.push(federn(s, w * 0.62, { an: 0.7, o: 0.85 }), feder(grat, w * 0.8, { an: 0.6, ab: 0.3 }), ring(eckig(um.map(p => [p[0], p[1]]), false), TINTE, w))
    return o
}

export function fels(pts, m = {}) {
    // Boulder with light top and dark right side: pts = [top left, top right, bottom right, bottom left]
    const f = m.farbe || FARBE.fels
    return [umriss(pts.map(p => [...p, 1]), f, 2.6), vieleck([mitte(pts[0], pts[1], 0.6), pts[1], pts[2], mitte(pts[3], pts[2], 0.62)], "#6f6357", 0.55), federn([[mitte(pts[0], pts[1], 0.6), mitte(pts[3], pts[2], 0.62)], [mitte(pts[0], pts[1], 0.25), mitte(pts[0], pts[3], 0.7)]], 2)]
}

export function wellen(x, y, n, l = 16, farbe = "#2f6474") {
    const o = []
    for (let i = 0; i < n; i++) o.push([[x + i * l, y], [x + i * l + l * 0.25, y - l * 0.18], [x + i * l + l * 0.5, y], [x + i * l + l * 0.75, y + l * 0.05]])
    return federn(o, 1.9, { farbe, an: 0.3, ab: 0.2 })
}

// Cog with one sail. x, y: centre of the waterline, k: scale
export function kogge(x, y, k = 1, segel = "#f3e7cb", streif = FARBE.rot, fl = FARBE.rot) {
    const o = [ring("M4 -12L4 -100", TINTE, 5.4), ring("M4 -12L4 -100", FARBE.holz, 2.6)]
    o.push(ring("M4 -98L-48 -22M4 -98L50 -26", TINTE, 1.5))
    o.push(umriss([[-34, -88, 1], [4, -84], [40, -90, 1], [46, -62], [42, -34, 1], [4, -26], [-36, -32, 1], [-28, -60]], segel, 2.8))
    for (const s of [-0.62, 0, 0.62]) { const a = 4 + s * 34; o.push(fleck([[a - 5.5, -86 + Math.abs(s) * -1, 1], [a + 5.5, -86, 1], [a + 9, -60], [a + 6, -30, 1], [a - 6, -29, 1], [a - 2, -60]], streif)) }
    o.push(schraffur([[24, -86], [40, -90], [46, -62], [42, -34], [24, -29], [32, -60]], { winkel: 82, abstand: 5.5, w: 1.5, o: 0.7 }), ring("M-36 -89L42 -91", TINTE, 4.6), ring("M-36 -89L42 -91", FARBE.holzHell, 2))
    o.push(umriss([[-54, -26, 1], [-40, -20], [0, -13], [38, -19], [56, -30, 1], [50, -8], [38, 6, 1], [-36, 6, 1], [-48, -8]], "#a5703f", 3), fleck([[-44, -6], [0, -1], [48, -7], [38, 5], [-36, 5]], "#5a3719", 0.55), federn([[[-50, -15], [0, -5], [50, -16]], [[-46, -5], [0, 1], [46, -6]]], 1.8))
    o.push(umriss([[-60, -40, 1], [-38, -34, 1], [-38, -19, 1], [-55, -25, 1]], "#c0915a", 2.6), umriss([[40, -36, 1], [62, -44, 1], [57, -28, 1], [40, -20, 1]], "#c0915a", 2.6))
    o.push(fahne(4, -99, 16, fl, 20))
    return gruppe(o.flat(9), `translate(${x} ${y}) scale(${k})`)
}

// Irregular ground patch on which a building stands
export function boden(pts, farbe, m = {}) {
    const zz = m.zz || zufall(9), poly = abtasten(pts), o = [umriss(pts, farbe, m.w ?? 2.4), ], g = []
    o.push(fleck(pts.map(p => [p[0] * 0.8 + 28, p[1] * 0.8 + 40]), heller(farbe, 0.3), 0.6))
    for (let i = 0; i < (m.gras ?? 26); i++) { const x = zz.von(10, 290), y = zz.von(140, 290); if (innen(poly, x, y) && innen(poly, x + 5, y + 4)) g.push([[x, y], [x - 2, y - 6]], [[x + 2, y], [x + 3, y - 7]], [[x + 4, y], [x + 7, y - 5]]) }
    o.push(federn(g, 1.6, { farbe: m.halm || "#66702f", an: 0.8 }))
    return o
}
export { auf, balken, flaeche, kante, mitte, steine }
