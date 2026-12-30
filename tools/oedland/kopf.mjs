// Head: people as spatial shapes, output as an ink drawing. Construction kit for portraits, also for other figures.
// The head is a spatial shape (plastik.mjs). Outline, shadow areas and hatching arise from it; eyes, brows,
// lips, wrinkles and scars lie as ink strokes on the surface and turn with the head.
//   zeichnung(beschreibung, nummer) → (strichstaerke, [x, y, width, height]) → SVG       Examples: gesichter.mjs
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { F, blatt, dunkler, form, gruppe, heller, korn, kurve, linie, misch, rauschen, zufall } from "./stift.mjs"
import { WELT, auf, aufnehmen, band, beule, bogen, dick, duenner, ei, gedreht, gemerkt, glocke, halb, klemm, kugel, ohne, platte, quader, raum, rausch3, reif, riemen, schale, schlauch, schnitt, spiegel, stab, teil, tuschekontur, vereint, walze, weich, weichstufe } from "./plastik.mjs"

const HIER = dirname(fileURLToPath(import.meta.url))
export const GROB = !!process.env.OEDLAND_GROB
const { abs, min, max, sin, cos, PI, atan2, hypot, floor, sqrt } = Math

// ================================================================ Head as a shape
// Eye level is at y = 0, crown at 11.6, chin at −11.5, tip of the nose at z = 11.6

export const KOPF = {
    breit: 1, stirn: 0, kiefer: 0, wangen: 0, voll: 0.5, hohl: 0, kinn: 0, kinnlang: 0, schaedel: 1,
    nase: 0, naselang: 0, nasebreit: 0, hoecker: 0, stups: 0, brauen: 0, auge: 3.2, lippen: 0, mund: 0, mundbreit: 2.5,
    hals: 5.0, kehle: 0.6, alter: 0.3, augengross: 1.1
}
export function kopfform(g) {
    const n = g.naselang, m = -7 - n * 0.5 + g.mund, k = -10.1 - g.kinnlang, h = g.schaedel
    const schaedel = weich(3, ei([0, 3.6, -1.6], [7.6, 8.0 * h, 8.9]), ei([0, 4.0, 2.3], [6.5, 5.5 * h, 6.4]))
    const mitte = weich(2.2, ei([0, -3.4, 2.4], [5.7, 5.8, 5.6]), ei([0, -6.6, 3.2], [4.3, 4.6, 4.8]), ei([3.3, -5.0, 3.9], [2.3 + g.voll * 0.5, 3.4, 2.7 + g.voll * 0.9]))
    const kiefer = weich(1.8, stab([4.9, -6.2, 0.4], [1.5, k + 0.5, 6.4], 1.35, 1.6), stab([5.6, -1.2, -0.4], [4.9, -6.2, 0.4], 1.25, 1.35), ei([0, k, 7.0], [2.3 + g.kinn, 1.5, 1.75]))
    const jochbein = weich(1.6, ei([4.35, -2.3, 5.1], [1.9 + g.wangen * 0.4, 1.3, 1.75 + g.wangen]), stab([5.2, -1.8, 3.7], [6.4, -1.0, -0.4], 0.9, 0.8))
    const mund = ei([0, m + 0.5, 5.3], [3.1, 2.8, 3.75])
    let f = weich(2.4, schaedel, mitte, kiefer, jochbein, mund)
    // Eye sockets, brow ridge, eyeballs under the lids
    f = weich(1.1, f, stab([1.2, 1.75, 7.6 + g.brauen], [4.7, 1.9, 6.1 + g.brauen], 0.85, 0.7))
    f = ohne(1.3, f, ei([g.auge - 0.05, -0.15, 9.2], [2.0, 1.25, 1.95]))
    if (g.hohl) f = ohne(2.4, f, ei([5.6, -5.6, 7.2], [1.7, 2.6, 1.8 + g.hohl]))
    f = weich(0.55, f, kugel(g.auge, 0, 6.05, 1.78))
    // Nose
    const ny = -3.9 - n, nz = 10.75 + g.nase, nb = 1 + g.nasebreit
    const ruecken = weich(0.8, stab([0, 1.0, 8.0], [0, -1.3 - n * 0.4, 9.15 + g.hoecker + g.nase * 0.4], 0.62, 0.72), stab([0, -1.3 - n * 0.4, 9.15 + g.hoecker + g.nase * 0.4], [0, ny + 0.25, nz - 0.15], 0.72, 0.85))
    const spitze = weich(0.7, ei([0, ny + g.stups * 0.4, nz], [0.95 * nb, 0.88, 0.95]), ei([1.2 * nb, ny - 0.45, 9.6 + g.nase * 0.5], [0.78, 0.78, 1.05]), stab([0, ny - 0.75, 10.4 + g.nase], [0, ny - 1.15, 9.0], 0.42, 0.5))
    f = weich(1.0, f, ei([0.55, -2.2 - n * 0.5, 8.4], [1.35 * nb, 2.5 + n * 0.5, 1.5])); f = weich(0.7, f, weich(0.6, ruecken, spitze))
    f = ohne(0.25, f, ei([0.62 * nb, ny - 1.02, 10.05 + g.nase * 0.6], [0.4 * nb, 0.36, 0.62]))
    // Lips, mouth slit, chin furrow
    const l = g.lippen, b = g.mundbreit
    f = weich(0.5, f, weich(0.35, stab([0.35, m + 0.55, 8.95 + l * 0.3], [b - 0.35, m + 0.08, 7.75], 0.55 + l * 0.35, 0.28), stab([0, m - 0.68 - l * 0.1, 8.7 + l * 0.3], [b - 0.6, m - 0.3, 7.7], 0.62 + l * 0.4, 0.28)))
    f = ohne(0.3, f, stab([0, m, 9.85 + l * 0.4], [b * 0.55, m - 0.02, 9.2 + l * 0.3], 0.12, 0.12), stab([b * 0.55, m - 0.02, 9.2 + l * 0.3], [b + 0.1, m - 0.05, 7.95], 0.12, 0.15))
    f = ohne(1.0, f, ei([0, m - 1.95, 9.3], [2.1, 0.4, 0.75]))
    if (g.alter > 0.35) f = ohne(0.9, f, stab([1.95 * nb, ny - 0.4, 9.5], [b + 0.7, m + 0.1, 8.55], 0.1 + g.alter * 0.12, 0.2 + g.alter * 0.2))
    if (g.alter > 0.7) f = ohne(0.8, f, stab([1.5, -1.5, 8.6], [4.0, -1.75, 7.6], 0.25, 0.2))
    const br = g.breit
    return spiegel((x, y, z) => { const q = br * (1 + g.stirn * weichstufe(1, 9, y) + g.kiefer * weichstufe(-3, -9, y)); return f(x / q, y, z) * (q < 1 ? q : 1) })
}
export function ohrform(g) {
    const w = 7.0 * g.breit
    const roh = weich(0.5, ohne(0.5, ei([w + 0.55, -1.0, -1.2], [0.72, 2.9, 1.85]), ei([w + 1.25, -0.7, -0.75], [0.75, 1.9, 1.05])), schlauch([[w + 0.5, -2.2, 0.35, 0.28], [w + 0.9, 0.2, 0.5, 0.32], [w + 1.0, 1.7, -0.9, 0.34], [w + 1.1, 1.0, -2.5, 0.36], [w + 1.0, -1.2, -2.7, 0.34], [w + 0.7, -3.3, -1.3, 0.42]]), stab([w + 0.4, -1.5, 0.3], [w + 0.7, -1.7, -0.1], 0.35), schlauch([[w + 0.75, 0.7, -0.6, 0.22], [w + 0.85, -0.6, -1.9, 0.25], [w + 0.7, -2.2, -1.0, 0.25]]))
    return spiegel(gedreht(roh, [-8, 0, 0], [w, -1, 0]))
}
export function halsform(g) {
    const r = g.hals
    return spiegel(weich(1.6, stab([0, -7, -2.6], [0, -21, -3.8], r * 0.92, r * 1.06), stab([4.4, -7.4, -2.6], [1.2, -20.4, 1.0], 0.9, 0.7), ei([0, -14.0, r * 0.12 + 1.5 - (g.kehle ? 0 : 2)], [0.9, 1.3, g.kehle + 0.5]), stab([1.8, -12.5, -5.5], [13, -20.5, -5], 2.4, 2.6), stab([1.7, -20.7, 1.2], [14.5, -19.3, -2.2], 0.75, 0.7), ei([0, -29, -4], [19, 9.6, 7.0])))
}

// ================================================================ Materials
// farbe: base tone. Thresholds on brightness 0–1: licht, schatten, tief. strich: { feld, ab, w } follows the shape.

export const strichfeld = (a, b, c, je) => (x, y, z) => (x * a + y * b + z * c) / je
export const stoff = (farbe, mehr = {}) => Object.assign({
    farbe, hell: heller(farbe, 0.42), dunkel: misch(farbe, "#2A2030", 0.4), tief: misch(farbe, "#1A1418", 0.68), licht: 0.86, schatten: 0.42, tiefab: 0.2,
    webung: null, strich: strichfeld(0.62, 0.72, 0.3, 0.5), strichab: 0.46, kreuz: strichfeld(-0.6, 0.75, 0.3, 0.55), kreuzab: 0.17, w: [1.1, 3.0], unruhe: 0.05, korn: 0.8
}, mehr)
export const hautstoff = (farbe, mehr = {}) => stoff(farbe, Object.assign({ hell: misch(farbe, "#FFF3D6", 0.45), dunkel: misch(farbe, "#7C3626", 0.42), tief: misch(farbe, "#3A1D1E", 0.62), licht: 0.74, schatten: 0.4, tiefab: 0.17, strichab: 0.38, kreuzab: 0.12, tusche: misch(farbe, "#2A120F", 0.7), strich: strichfeld(0.62, 0.7, 0.3, 0.56), kreuz: strichfeld(-0.7, 0.62, 0.3, 0.52), unruhe: 0.035, korn: 0.5, w: [1.0, 2.9] }, mehr))
export const metall = (farbe, mehr = {}) => stoff(farbe, Object.assign({ licht: 0.72, hell: heller(farbe, 0.65), schatten: 0.45, glanz: 0.35 }, mehr))
// Hair: strands run as meridians away from a pole. pol and achse in head coordinates, fein = strands per revolution
export const eins = v => { const l = hypot(...v) || 1; return v.map(q => q / l) }
export const kreuzp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export function straehnen(pol, achse, fein, seed = 3, welle = 0.25) {
    const n = eins(achse), u = eins(kreuzp(n, abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), v = kreuzp(n, u), r = rausch3(seed)
    return (x, y, z) => { x -= pol[0]; y -= pol[1]; z -= pol[2]; const a = atan2(x * v[0] + y * v[1] + z * v[2], x * u[0] + y * u[1] + z * u[2]) / (2 * PI); return a * fein + welle * r(x * 0.28, y * 0.28, z * 0.28) * 4 }
}
// Grooves from a strand field: bundled masses instead of single hairs
export const buendel = (feld, teiler, tiefe, seed = 9) => { const r = rauschen(seed); return (x, y, z) => { const q = feld(x, y, z) / teiler, a = floor(q), t = q - a, h = 0.55 + 0.45 * r(a * 7.3, 1.7); return tiefe * h * (1 - abs(2 * t - 1)) ** 0.6 - tiefe * 0.4 } }
// webung: brightness jumps from strand to strand, so light and shadow zigzag along the hair
export const webe = (feld, je, stark, seed = 4) => { const r = rauschen(seed); return (x, y, z) => { const v = feld(x, y, z) * je; return stark * (r(v) + 0.5 * r(v * 2.3 + 50)) } }
export const haarstoff = (farbe, feld, mehr = {}) => stoff(farbe, Object.assign({ webung: webe(feld, 0.9, 0.16), hell: heller(farbe, 0.3), dunkel: misch(farbe, "#17120F", 0.45), tief: misch(farbe, "#120E0C", 0.75), licht: 0.86, schatten: 0.44, tiefab: 0.2, strich: feld, strichab: 0.84, kreuz: null, w: [0.9, 3.2], unruhe: 0.06 }, mehr))

// ================================================================ Drawing

export const punkte = p => "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")
export const zelle = () => GROB ? 4 : 2

export function malen(b, stoffe, { dick: dk = 1, saat = 3, gegenfarbe = null, ruhe = 1 } = {}) {
    const r1 = rauschen(saat), r2 = rauschen(saat + 9), aus = [], gruppen = [...new Set(b.teile.map(t => t.stoff))]
    const wirr = i => { const [x, y] = b.xy(i); return r1(x / 46, y / 46) * 0.7 + r2(x / 13, y / 13) * 0.3 }
    for (const name of gruppen) {
        const st = stoffe[name]; if (!st) throw new Error("Material missing: " + name)
        const nr = b.nummern(t => t.stoff === name), im = () => true, web = st.webung, T = i => b.ton[i] + wirr(i) * st.unruhe * ruhe + (web ? web(b.px[i], b.py[i], b.pz[i]) : 0)
        const fl = (test, klein) => b.flaeche(test, { klein, nr }), alles = fl(im, 4); if (!alles) continue
        aus.push(`<path d="${alles}" fill="${st.farbe}" stroke="${st.farbe}" stroke-width="2.5" fill-rule="evenodd"/>`)
        const lage = (d, f, o) => d && aus.push(`<path d="${d}" fill="${f}" fill-rule="evenodd"${o ? ` opacity="${o}"` : ""}/>`)
        lage(fl(i => T(i) > st.licht, 26), st.hell)
        lage(fl(i => T(i) < st.schatten, 20), st.dunkel)
        if (st.muster) aus.push(st.muster(b, fl, T))
        lage(fl(i => T(i) < st.tiefab, 16), st.tief)
        if (st.korn) aus.push(korn(alles, "wash", st.korn)); if (st.schmutz) aus.push(korn(alles, "schmutz", st.schmutz)); if (st.rost) aus.push(korn(alles, "rost" + st.rost, 1))
        if (gegenfarbe && st.gegen !== 0) lage(fl(i => b.kante[i] > 0.6 && b.ton[i] < 0.42, 24), st.gegen || misch(st.farbe, gegenfarbe, name === "haut" ? 0.42 : 0.6))
        if (st.glanz) lage(fl(i => b.hell[i] > st.glanz, 8), heller(st.farbe, 0.88))
        if (st.strich) aus.push(form(b.schraffen({ nur: nr, feld: st.strich, dunkel: i => (st.strichab - b.ton[i]) * 4.2, w: st.w.map(q => q * dk), saat }), st.tusche || misch(st.farbe, F.tinte, 0.82), 0.9))
        if (st.kreuz) aus.push(form(b.schraffen({ nur: nr, feld: st.kreuz, dunkel: i => (st.kreuzab - b.ton[i]) * 5, w: st.w.map(q => q * dk), saat: saat + 1 }), st.tusche || misch(st.farbe, F.tinte, 0.82), 0.85))
    }
    return aus.join("")
}

// Face: everything that goes onto the head with pen and brush. Coordinates x, y as seen from the front, the depth follows from that.
export function gesicht(b, g, R, dk) {
    const f = b.form("kopf"), nr = b.nummern("kopf"), clip = "gk" + g.nummer, teile = []
    const q = y => g.breit * (1 + g.stirn * weichstufe(1, 9, y) + g.kiefer * weichstufe(-3, -9, y))
    const P = p => { const w = R.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, 0.55)] }
    const A = (x, y) => auf(f, x * q(y), y)
    const K = {
        P, A, f, dk, nr, q, teile, g, b, R, m: -7 - g.naselang * 0.5 + g.mund, ny: -3.9 - g.naselang, nb: 1 + g.nasebreit,
        dazu: (...s) => { teile.push(...s) },
        // Pen stroke on the skin. w in pixels, an/ab: width at the ends
        strich(pts, w = 3, { farbe = F.tinte, an = 0.2, ab = 0.15, mitte = 0.45, o, je = 6, lage = 0 } = {}) {
            const p = bogen(pts.map(v => [v[0], v[1], 0]), je).map(v => P(lage ? A(v[0], v[1]).map((c, i) => i === 2 ? c + lage : c) : A(v[0], v[1])))
            const breit = t => t < mitte ? an + (1 - an) * sin(t / mitte * PI / 2) : ab + (1 - ab) * sin((1 - t) / (1 - mitte) * PI / 2)
            let d = "", lauf = []; const n = p.length - 1
            const raus = () => { if (lauf.length > 1) d += band(lauf.map(i => p[i]), i => max(0.6, w * dk * breit(lauf[i] / n))); lauf = [] }
            p.forEach((v, i) => { if (v[2]) lauf.push(i); else raus() }); raus()
            if (d) teile.push(form(d, farbe, o))
        },
        fleck(pts, farbe, o, je = 5) { const p = bogen([...pts, pts[0]].map(v => [v[0], v[1], 0]), je).map(v => P(A(v[0], v[1]))); teile.push(form(punkte(p) + "Z", farbe, o)) },
        // Colour zone according to a rule on body coordinates
        zone(regel, farbe, o) { const d = b.flaeche(i => regel(b.px[i] / q(b.py[i]), b.py[i], b.pz[i], b.ton[i]), { klein: 20, nr }); if (d) teile.push(form(d, farbe, o)) },
        beid: fn => { fn(-1); fn(1) },
        clip
    }
    return K
}

// Eye: lid slit as a pair of arcs on the eyeball. s = −1 left in the picture, 1 right. offen, unten: height of the arcs, blick [x, y] −1 to 1
export function auge(K, s, { offen = 0.62, unten = 0.42, neig = 0.1, blick = [0, 0], iris = "#5C4A2E", weiss = "#EFE6D2", falte = 0.42, lid = 1, zu = false, traene = 0.3, wimpern = 0, rot = 0 } = {}) {
    const { g, P, dk } = K, ex = g.auge, w = 1.42 * g.augengross, R = 1.84 + (g.augengross - 1) * 0.5, kl = "au" + g.nummer + (s < 0 ? "l" : "r")
    const p3 = (u, v) => [s * (ex + u) * K.q(0), v, 6.05 + sqrt(max(0.02, R * R - u * u - v * v))]
    const p2 = (u, v) => P(p3(u, v)), eck = u => neig * u / w
    const profil = (t, h, e) => (1 - abs(t) ** e) ** 0.78 * h
    const oben = t => eck(t * w) + (zu ? -0.32 * (1 - t * t) : profil(t - 0.16 * (1 - t * t), offen, 2.2)), unter = t => eck(t * w) - (zu ? 0.36 * (1 - t * t) : profil(t + 0.2 * (1 - t * t), unten, 2.5))
    const reihe = (fn, a = -1, e = 1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (e - a) * i / n; return [t * w, fn(t)] })
    const streif = (pts, breite, farbe = F.tinte, o) => K.dazu(form(band(pts.map(v => p2(...v)), (i, t) => max(0.7, breite(t) * dk)), farbe, o))
    // Only where the eyeball is really visible (not behind the bridge of the nose)
    const b = K.b, mitte = p3(0, 0), sicht = b.flaeche(i => hypot(b.px[i] - mitte[0], b.py[i], b.pz[i] - 6.05) < 2.75, { klein: 4, nr: K.nr })
    K.dazu(`<clipPath id="s${kl}"><path d="${sicht || "M0 0Z"}"/></clipPath><g clip-path="url(#s${kl})">`)
    if (!zu) {
        const umriss = [...reihe(oben), ...reihe(unter).reverse()].map(v => p2(...v)), pfad = punkte(umriss) + "Z"
        K.dazu(`<clipPath id="${kl}"><path d="${pfad}"/></clipPath>`, form(pfad, weiss))
        const [bu, bv] = [blick[0] * 0.62 * s, blick[1] * 0.4 + 0.05], kreis = (r, du = 0, dv = 0) => punkte(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * PI; return p2(bu + du + cos(a) * r, bv + dv + sin(a) * r) })) + "Z"
        const innen = [form(kreis(0.7), dunkler(iris, 0.5)), form(kreis(0.58), iris), form(kreis(0.4, 0.06 * s, -0.2), heller(iris, 0.3), 0.8), form(kreis(0.31), F.tinte)]
        // Drop shadow of the upper lid on the eyeball, angle in pink
        innen.push(form(punkte([...reihe(oben), ...reihe(t => oben(t) - 0.26).reverse()].map(v => p2(...v))) + "Z", "#3A2A2A", 0.42))
        innen.push(form(punkte([[-w - 0.1, 0.25], [-w * 0.72, 0.05], [-w - 0.1, -0.35]].map(v => p2(v[0], v[1] + eck(v[0])))) + "Z", "#B9685A", 0.8))
        if (rot) innen.push(form(punkte([...reihe(unter), ...reihe(t => unter(t) + 0.2).reverse()].map(v => p2(...v))) + "Z", "#B9685A", rot))
        const gl = p2(bu - 0.24, bv + 0.26); innen.push(`<circle cx="${gl[0].toFixed(1)}" cy="${gl[1].toFixed(1)}" r="${(2.7).toFixed(1)}" fill="#FFFBEE"/>`)
        K.dazu(`<g clip-path="url(#${kl})">${innen.join("")}</g>`)
        streif(reihe(unter, -0.55, 1), t => 0.9 + 1.5 * t, F.tinte, 0.85)
    }
    // Upper lid: thick stroke, runs on past the outer corner
    const o1 = reihe(zu ? unter : oben, -1, 1, 18); if (!zu) o1.push([w * 1.1, eck(w) - 0.1]); else o1.push([w * 1.12, eck(w) - 0.02])
    streif(o1, t => (1.8 + 4.6 * sin(min(1, t * 1.15) * PI * 0.62)) * lid)
    if (wimpern) for (let i = 0; i < 6; i++) { const t = zu ? 0.0 + i * 0.17 : 0.35 + i * 0.12, u = t * w, v = (zu ? unter(t) : oben(t)); streif([[u, v], [u + 0.13, v + (zu ? -0.16 : 0.16)], [u + 0.3, v + (zu ? -0.26 : 0.24)]], k => 2.6 * (1 - k) * wimpern + 0.5) }
    if (falte) streif(reihe(t => (zu ? 0.3 + 0.5 * (1 - t * t) : oben(t) + falte * (0.75 + 0.35 * t)), -0.78, 1.02, 14), t => 1.0 + 1.9 * sin(t * PI))
    if (traene) streif([[-w * 0.85, eck(-w) - 0.62], [-w * 0.3, -1.02], [w * 0.35, -1.0]].flatMap((v, i, l) => i < 2 ? [v, [(v[0] + l[i + 1][0]) / 2, (v[1] + l[i + 1][1]) / 2 - 0.05]] : [v]), t => 0.7 + 2.2 * sin(t * PI) * (0.6 + traene), F.tinte, 0.5 + traene * 0.4)
    K.dazu("</g>")
}

// Brow: dark mass with a jagged top edge, then single hairs. zug: inside lower (angry) < 0 < inside higher (worried)
export function braue(K, s, { farbe = "#3A2A1E", dicke = 0.62, hoch = 0, zug = 0, lang = 1, wild = 0.3, saat = 1, bogen: bg = 0.35 } = {}) {
    const z = zufall(saat * 17 + (s < 0 ? 3 : 5)), n = 15, kern = t => [1.05 + (4.15 * lang) * t, 1.55 + hoch + zug * (1 - t) ** 1.5 + bg * sin(min(1, t * 1.25) * PI * 0.62) * 1.5 - max(0, t - 0.62) * 1.55], d = t => dicke * (0.62 + 0.5 * sin(min(1, t * 1.6) * PI / 2) - 0.85 * max(0, t - 0.5) * 1.5)
    const auss = [], inn = []
    for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = kern(t), h = max(0.1, d(t)); auss.push([s * x, y + h * (0.55 + (i % 2 ? 0.22 * wild : 0))]); inn.push([s * x, y - h * 0.45]) }
    const p = [...auss, ...inn.reverse()].map(v => K.P(K.A(...v))); K.dazu(form(punkte(p) + "Z", farbe))
    for (let i = 0; i < 17; i++) { const t = (i + z() * 0.6) / 17, [x, y] = kern(t), h = max(0.12, d(t)), a = 0.42 + t * 0.4; K.strich([[s * (x - 0.1), y - h * 0.4], [s * (x + 0.22 * a), y + h * 0.1], [s * (x + 0.55 * a), y + h * (0.62 + wild * z() * 0.7) * (1 - t * 0.55)]], 2.5, { farbe: z() > 0.45 ? F.tinte : farbe, an: 0.5, ab: 0.1, je: 3 }) }
}

// Mouth: slit, upper and lower lip. ecke: mouth corners up (+) or down (−), schief: left and right side differ, offen: gap with teeth
export function mund(K, { rot = "#9C4A3C", ecke = 0, schief = 0, kraft = 1, o = 0.55, voll = 1, offen = 0 } = {}) {
    const { g, m } = K, b = g.mundbreit, l = 0.62 + g.lippen * 0.5
    const spalt = t => [t * b, m + (ecke + schief * t) * abs(t) ** 1.7 - 0.06 * cos(t * PI * 2) * (1 - abs(t)) + 0.03], T = (a, e, n) => Array.from({ length: n + 1 }, (_, i) => a + (e - a) * i / n)
    const ol = t => { const [x, y] = spalt(t); return [x, y + l * voll * (1 - abs(t) ** 1.8) * (0.92 + 0.2 * glocke(abs(t) - 0.2, 0.16) - 0.22 * glocke(t, 0.09)) + 0.02] }, ul = t => { const [x, y] = spalt(t); return [x * 0.94, y - (l * 1.18 * voll + offen) * (1 - abs(t) ** 2.3)] }
    const p = l => punkte(l.map(v => K.P(K.A(...v)))) + "Z"
    if (offen) { const un = t => { const [x, y] = spalt(t); return [x * 0.96, y - offen * (1 - t * t)] }; K.dazu(form(p([...T(-0.9, 0.9, 12).map(spalt), ...T(0.9, -0.9, 12).map(un)]), "#3A1D1A"), form(p([...T(-0.66, 0.66, 10).map(spalt), ...T(0.66, -0.66, 10).map(t => { const [x, y] = spalt(t); return [x, y - offen * 0.5 * (1 - t * t)] })]), "#E9DCC0")) }
    K.dazu(form(p([...T(-1, 1, 20).map(spalt), ...T(1, -1, 20).map(ol)]), dunkler(rot, 0.22), o), form(p([...T(-0.94, 0.94, 18).map(offen ? t => { const [x, y] = spalt(t); return [x * 0.96, y - offen * (1 - t * t)] } : spalt), ...T(0.94, -0.94, 18).map(ul)]), rot, o * 0.8))
    K.strich(T(-1.03, 1.03, 10).map(spalt), 5.2 * kraft, { an: 0.5, ab: 0.45, mitte: 0.5, je: 4 })
    K.strich([spalt(-0.32), [spalt(-0.16)[0], spalt(-0.16)[1] - 0.05], spalt(0), [spalt(0.18)[0], spalt(0.18)[1] - 0.04], spalt(0.36)], 6 * kraft, { an: 0.2, ab: 0.2, je: 3 })
    K.beid(s => K.strich([[spalt(s)[0], spalt(s)[1] + 0.12], [spalt(s)[0] + s * 0.14, spalt(s)[1] - 0.12], [spalt(s)[0] + s * 0.1, spalt(s)[1] - 0.38]], 3.6 * kraft, { an: 0.3, ab: 0.1, je: 4 }))
    K.strich([[-b * 0.46, m - l * 1.5 * voll - offen - 0.1], [0, m - l * 1.72 * voll - offen - 0.12], [b * 0.5, m - l * 1.45 * voll - offen - 0.08]], 3.8 * kraft, { an: 0.1, ab: 0.1, o: 0.9 })
    K.strich([ol(-0.34), ol(-0.2), ol(-0.03), ol(0.17), ol(0.33)], 1.8 * kraft, { o: 0.6 })
}

// Nose: nostrils, wings, tip
export function nase(K, { kraft = 1, fluegel = 1, rot = 0 } = {}) {
    const { ny, nb } = K
    K.beid(s => {
        K.strich([[s * 0.28 * nb, ny - 0.93], [s * 0.6 * nb, ny - 0.8], [s * 0.98 * nb, ny - 0.88]], 7 * kraft, { an: 0.35, ab: 0.3, je: 5 })
        if (fluegel) K.strich([[s * 1.62 * nb, ny + 0.42], [s * 2.02 * nb, ny - 0.05], [s * 2.0 * nb, ny - 0.62], [s * 1.55 * nb, ny - 0.98]], 3.4 * kraft * fluegel, { an: 0.1, ab: 0.35 })
    })
    K.strich([[-0.42 * nb, ny - 0.62], [0, ny - 0.8], [0.4 * nb, ny - 0.62]], 2.2 * kraft, { o: 0.7 })
}

// Wrinkles of age. stark 0 to 1. Every line slightly shifted, never a mirror image
export function falten(K, { stark = 0.5, saat = 1, stirn = 1, mund: fm = 1, kraehen = 1, wange = 0, glabella = 0, hals = 0 } = {}) {
    const z = zufall(saat * 31 + 7), { ny, nb, m, g } = K, b = g.mundbreit, o = 0.35 + 0.55 * stark, u = d => z.um(d)
    if (stirn) for (let i = 0; i < floor(1 + stark * 3 * stirn); i++) { const y = 3.6 + i * 1.05 + u(0.12), a = -3.9 + z() * 1.2, e = 3.4 + z() * 1.1; K.strich([[a, y - 0.25 + u(0.1)], [a * 0.5, y + 0.12 + u(0.1)], [u(0.4), y - 0.1], [e * 0.55, y + 0.14 + u(0.1)], [e, y - 0.22 + u(0.1)]], 2.4 + stark, { o, an: 0.1, ab: 0.1 }) }
    if (glabella) K.beid(s => K.strich([[s * (0.42 + u(0.1)), 2.7 + u(0.2)], [s * 0.5, 1.9], [s * (0.72 + u(0.1)), 1.15]], 3 * glabella, { o: min(1, o + 0.2) }))
    K.beid(s => {
        if (fm) K.strich([[s * 1.95 * nb, ny + 0.05], [s * (2.5 + 0.2 * stark), ny - 1.3 + u(0.15)], [s * (b + 0.72), m + 0.55 + u(0.1)], [s * (b + 0.78), m - 0.35 * stark]], (2.2 + 2.2 * stark) * fm, { o, an: 0.35, ab: 0.05, mitte: 0.35 })
        if (stark > 0.5 && fm) K.strich([[s * (b + 0.15), m - 0.75], [s * (b + 0.3), m - 1.5], [s * (b - 0.05), m - 2.3 + u(0.2)]], 2 + stark, { o: o * 0.9 })
        if (kraehen) for (let i = 0; i < 1 + floor(stark * 2.9); i++) K.strich([[s * (g.auge + 1.75), 0.25 - i * 0.4], [s * (g.auge + 2.3), 0.38 - i * 0.62 + u(0.08)], [s * (g.auge + 2.9 + u(0.2)), 0.5 - i * 0.92 + u(0.1)]], 1.8 + stark, { o })
        if (wange) for (let i = 0; i < 3 * wange; i++) K.strich([[s * (4.1 + i * 0.55), -4.2 - i * 0.3], [s * (4.35 + i * 0.45), -5.7], [s * (3.9 + i * 0.4), -7.2 + u(0.3)]], 1.8 + stark, { o: o * 0.8 })
    })
}
export const narbe = (K, pts, { w = 5, farbe = "#E9B79E", stiche = 0 } = {}) => {
    K.strich(pts.map(p => [p[0] + 0.12, p[1] - 0.06]), w * 1.5, { farbe: "#7C3A2C", an: 0.2, ab: 0.2, o: 0.85 }); K.strich(pts, w, { farbe, an: 0.2, ab: 0.2 })
    if (stiche) { const p = bogen(pts.map(q => [...q, 0]), 8); for (let i = 1; i <= stiche; i++) { const t = floor(i / (stiche + 1) * (p.length - 2)), a = p[t], c = p[t + 1], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l * 0.45, ny = (c[0] - a[0]) / l * 0.45; K.strich([[a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]], 2.6, { an: 0.7, ab: 0.6, farbe: "#5A2A20" }) } }
}

// Short strokes in a skin zone: beard shadow, shaved hair
export function stoppeln(K, regel, zahl, { farbe = "#4A4644", lang = 0.22, w = 1.9, o = 0.75, saat = 3, richtung = [0.15, -1] } = {}) {
    const { b, q } = K, z = zufall(saat * 13 + 1), orte = []
    for (let i = 0; i < b.id.length; i++) if (K.nr.has(b.id[i]) && regel(b.px[i] / q(b.py[i]), b.py[i], b.pz[i], b.ton[i])) orte.push(i)
    let d = ""; for (let k = 0; k < zahl && orte.length; k++) { const i = orte[floor(z() * orte.length)], [x, y] = b.xy(i), l = lang * b.s * (0.7 + z() * 0.6), a = z.um(0.35); d += band([[x, y], [x + (richtung[0] + a) * l, y - richtung[1] * l]], (j, t) => w * K.dk * (1 - 0.6 * t)) }
    if (d) K.dazu(form(d, farbe, o))
}
// Badge of the Watch: shield with a bar
export function schild(K, f, x, y, r = 1.25) {
    const P = (u, v) => { const w = K.rumpf.hin(auf(f, x + u * r, y + v * r)), [X, Y] = K.b.ort(w); return [X, Y] }, p = l => punkte(l.map(q => P(...q))) + "Z"
    return form(p([[-0.9, 1], [0.9, 1], [0.9, -0.1], [0.5, -0.8], [0, -1.2], [-0.5, -0.8], [-0.9, -0.1]]), "#D7D9CB") + form(p([[-0.9, 0.42], [0.9, 0.42], [0.9, 0.02], [-0.9, 0.02]]), "#8E3524") + linie(p([[-0.9, 1], [0.9, 1], [0.9, -0.1], [0.5, -0.8], [0, -1.2], [-0.5, -0.8], [-0.9, -0.1]]), 3.4 * K.dk)
}

// ================================================================ Sheet: from a description to an image

// Description: { id, saat, kopf, gier, nick, roll, versatz, rumpf: { gier }, haut, szene(K) → Teile, stoffe, grund(z) → SVG, zuege(K), davor(K), gegen, k: [x, y, seite] }
export function aufbau(c, nummer) {
    const g = Object.assign({}, KOPF, c.kopf, { nummer }), v = c.versatz || [0, 0, 0]
    const kopf = raum({ gier: c.gier || 0, nick: c.nick || 0, roll: c.roll || 0, um: [0, -8, -2.5], nach: v }), rumpf = raum({ gier: c.rumpf || 0, um: [0, -20, -3], nach: [v[0], v[1] + (c.hoch || 0), v[2]] })
    if (c.nurform) return { g, kopf, rumpf, teile: c.szene({ g, kopf, rumpf }) }
    const teile = [teil("kopf", "haut", kopfform(g), kopf, { fein: 0.28 }), c.ohren === false ? null : teil("ohr", "haut", ohrform(g), kopf, { sprung: 0.4, fein: 0.2 }), teil("hals", "haut", c.halsfrei ? halsform(g) : schnitt(0.3, halsform(g), walze([0, c.halsende || -40, -3], [0, 0, -2.4], c.halsweite || 7.6)), rumpf), ...(c.szene ? c.szene({ g, kopf, rumpf, kf: gemerkt(kopfform(g), [0, 0, 0, 11, 14, 13]) }) : [])]
    return { g, kopf, rumpf, teile }
}
// With OEDLAND_MERK the capture is kept as long as nothing changes in the shapes
let quelltext = ""
export function merkort(c) {
    if (!process.env.OEDLAND_MERK) return ""
    if (!quelltext) { const a = readFileSync(fileURLToPath(import.meta.url), "utf8"), teil = (von, bis) => a.slice(a.indexOf("// ====" + von), a.indexOf("// ====" + bis)); quelltext = readFileSync(join(HIER, "plastik.mjs"), "utf8").split("// ---- Flächen")[0] + teil("============================================================ Kopf als", "============================================================ Stoffe") + teil("============================================================ Bausteine: Haar", "============================================================ Zeichenhilfen") }
    const h = createHash("sha1").update(quelltext + JSON.stringify([c.kopf, c.gier, c.nick, c.roll, c.versatz, c.rumpf, c.mass, c.x, c.y, c.licht, c.gegenrichtung, c.halsfrei, c.halsweite, c.halsende, c.ohren].concat(GROB ? [] : ["fein"], c.hoch || [])) + c.szene).digest("hex").slice(0, 16)
    mkdirSync(process.env.OEDLAND_MERK, { recursive: true }); return join(process.env.OEDLAND_MERK, c.id + "-" + h + ".bin")
}
// Figure without a background: strichstaerke → list of SVG pieces
export function figur(c, nummer) {
    const { g, kopf, rumpf, teile } = aufbau(c, nummer), s = c.mass || 22, x = c.x || 420, y = c.y || 440
    const b = aufnehmen(teile, { w: 840, h: 1040, s, x, y, zelle: zelle(), licht: c.licht || [-0.56, 0.6, 0.62], gegen: c.gegenrichtung || [0.86, 0.2, -0.42], speicher: merkort(c) })
    const stoffe = Object.assign({ haut: hautstoff(c.haut || F.haut) }, c.stoffe)
    return dk => {
        const K = gesicht(b, g, kopf, dk); K.rumpf = rumpf; K.kopf = kopf
        K.W = (R, p) => { const w = R.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, 0.6)] }
        c.zuege(K)
        const kopfpfad = b.flaeche(() => true, { klein: 6, nr: K.nr }), ketten = b.linien({ glatt: GROB ? 4 : 7, sprung: 0.75 })
        const inhalt = [
            malen(b, stoffe, { dick: dk, saat: nummer + 2, gegenfarbe: c.gegen }),
            `<clipPath id="${K.clip}"><path d="${kopfpfad}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${K.clip})">${K.teile.join("")}</g>`,
            form(tuschekontur(b, ketten, k => (k.art === 3 ? 8.4 : k.art === 2 ? 6.2 : 4.6) * dk * (k.von >= 0 && b.teile[k.von].kontur || 1) * (k.art === 2 && k.von >= 0 && b.teile[k.von].innen || 1), { saat: nummer }), F.tinte)
        ]
        if (c.davor) { const D = []; c.davor(Object.assign({}, K, { dazu: (...q) => D.push(...q) })); inhalt.push(...D) }
        return inhalt.flat(9)
    }
}
export function zeichnung(c, nummer) {
    const person = figur(c, nummer)
    return (dk, ausschnitt) => {
        const [ax, ay, aw, ah] = ausschnitt || [0, 0, 840, 1040]
        return blatt(840, 1040, [gruppe(c.grund(zufall(c.saat || nummer * 7 + 1), dk)), ...person(dk)], { massstab: 1.5 * dk, saat: nummer, voll: true }).replace(/viewBox="[^"]*"/, `viewBox="${ax} ${ay} ${aw} ${ah}"`)
    }
}

// ================================================================ Building blocks: hair, beard, headgear (head space)

export const zug = p => v => { if (v >= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (v >= p[i][0]) { const t = (v - p[i][0]) / (p[i - 1][0] - p[i][0]); return p[i][1] + (p[i - 1][1] - p[i][1]) * t } return p[p.length - 1][1] }
// Hairline as a line [z, y] from the forehead to the nape. Hair lies above it.
export const ANSATZ = [[10, 6.9], [7.6, 6.6], [6.4, 5.4], [5.0, 3.2], [3.8, 1.6], [3.0, -1.0], [1.6, -1.6], [0.9, 0.6], [-0.4, 2.2], [-2.6, 2.0], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]]
export const schaedelform = g => weich(3, ei([0, 3.6, -1.6], [7.6, 8.0 * g.schaedel, 8.9]), ei([0, 4.0, 2.3], [6.5, 5.5 * g.schaedel, 6.4]))
export function haar({ g }, { oben = 1.4, seite = 0.7, hinten = 1.1, ansatz = ANSATZ, rillen = () => 0, k = 0.35, neig = 0 } = {}) {
    const roh = schaedelform(g), rand = zug(ansatz)
    return (x, y, z) => {
        const q = g.breit * (1 + g.stirn * weichstufe(1, 9, y)), d = roh(x / q, y, z) - seite - (oben - seite) * weichstufe(2, 10, y) - (hinten - seite) * weichstufe(0, -8, z), e = (rand(z) + neig * x - y) * 0.42
        if (d > 1.4) return max(d - 0.5, e)
        const a = d - rillen(x, y, z), h = k - abs(a - e); return (a > e ? a : e) + (h > 0 ? h * h / (4 * k) : 0)
    }
}
// Beard edge [|x|, y]: the beard lies below it
// Braided plait along a line: ridges are laid over the middle alternately from the left and the right.
// aussen(p) → direction towards the viewer (away from the head), r: half width, a number or a function of t (0 to 1)
export function geflecht(pts, r, { aussen = () => [0, 0, 1], schraeg = 0.62, je = 0.98 } = {}) {
    const p = bogen(pts, 24), dick0 = typeof r === "function" ? r : () => r, weg = [0], l = []
    for (let i = 1; i < p.length; i++) weg.push(weg[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]))
    const ganz = weg[weg.length - 1]
    for (let w = 0, i = 1, nr = 0; w < ganz; nr++) {
        while (i < p.length - 1 && weg[i] < w) i++
        const R = dick0(w / ganz), c = p[i], t = eins(c.map((v, j) => v - p[i - 1][j])), n0 = eins(aussen(c)), b = eins(kreuzp(t, n0)), n = kreuzp(b, t), s = nr % 2 ? 1 : -1
        const u = t.map((v, j) => v * cos(schraeg) - b[j] * s * sin(schraeg)), q = kreuzp(n, u), m = c.map((v, j) => v + b[j] * s * R * 0.44), a = [1.22 * R, 0.62 * R, 0.8 * R]
        l.push((x, y, z) => { x -= m[0]; y -= m[1]; z -= m[2]; const e = (x * u[0] + y * u[1] + z * u[2]) / a[0], f = (x * q[0] + y * q[1] + z * q[2]) / a[1], g = (x * n[0] + y * n[1] + z * n[2]) / a[2], k = sqrt(e * e + f * f + g * g); if (k < 1e-4) return -a[1]; return k * (k - 1) / sqrt((e / a[0]) ** 2 + (f / a[1]) ** 2 + (g / a[2]) ** 2) })
        w += R * je
    }
    return vereint(...l)
}
// Hand seen from outside (back of the hand in front), fingers up, in its own space. beuge: curvature in the base and middle joint, s = 1 right, −1 left hand
export function hand({ s = 1, beuge = [0.5, 0.9], spreiz = 0.06, daumen = [[-3.0, -1.6, -0.2], [-5.2, 1.4, -0.8], [-5.0, 4.6, -1.8]], arm = 14 } = {}) {
    const x0 = [-2.95, -1.0, 0.95, 2.75], y0 = [4.2, 4.6, 4.4, 3.7], l1 = [3.9, 4.4, 4.1, 3.1], l2 = [2.4, 2.8, 2.6, 2.0], f = [], ringe = []
    x0.forEach((x, i) => {
        const a = beuge[0], b = beuge[0] + beuge[1], k = [x, y0[i], 0.5], q = spreiz * (i - 1.5), m = [x + q * l1[i], k[1] + l1[i] * cos(a), k[2] - l1[i] * sin(a)], e = [m[0] + q * l2[i], m[1] + l2[i] * cos(b), m[2] - l2[i] * sin(b)], c = b + beuge[1] * 0.5, z = [e[0], e[1] + 1.9 * cos(c), e[2] - 1.9 * sin(c)]
        f.push(weich(0.3, stab(k, m, 0.98, 0.86), kugel(...m, 0.9), stab(m, e, 0.84, 0.76), stab(e, z, 0.76, 0.66)))
        ringe.push({ p: k.map((v, j) => v + (m[j] - v) * 0.5), n: m.map((v, j) => v - k[j]), r: 0.98 })
    })
    const flaeche = weich(1.3, stab([-2.6, 3.7, 0], [-1.4, -3.2, -0.2], 1.15, 1.5), stab([0, 4.0, 0.15], [0, -3.2, 0], 1.25, 1.6), stab([2.4, 3.2, 0], [1.3, -3.2, -0.2], 1.1, 1.45), stab([0, -3, -0.1], [0, -3 - arm, -0.6], 1.95, 2.7))
    const form0 = weich(0.55, flaeche, vereint(...f), stab(daumen[0], daumen[1], 1.25, 1.0), stab(daumen[1], daumen[2], 0.98, 0.75)), sp = g => s > 0 ? g : (x, y, z) => g(-x, y, z)
    return { form: sp(form0), ring: (i, r = 0.2, breit = 0.34) => sp(reif(ringe[i].p, ringe[i].n, ringe[i].r + 0.05, r, breit)), stein: (i, r = 0.42) => sp(kugel(ringe[i].p[0], ringe[i].p[1] + 0.25, ringe[i].p[2] + ringe[i].r + 0.15, r)) }
}
export const BARTRAND = [[7.5, 0], [6.4, -1.4], [5.2, -3.9], [3.9, -5.4], [3.1, -6.2], [2.7, -7.6], [1.6, -8.75], [0, -8.5]]
export function bart({ g, kf }, { dicke = 0.45, unten = 1.6, lang = 0, rand = BARTRAND, rillen = () => 0, schnauz = 0.62, spitz = 1, ohr = -0.5 } = {}) {
    const r = zug(rand), my = -7 - g.naselang * 0.5 + g.mund, u = my + 7, k = -10.1 - g.kinnlang
    const zusatz = spiegel(weich(1.5, ei([0, k - 1.0 - lang * 0.45, 6.3], [3.3 * spitz, 2.0 + lang * 0.7, 2.5]), ei([2.2 * spitz, k - 0.2 - lang * 0.2, 4.6], [2.6, 2.0 + lang * 0.45, 2.6])))
    const s = schnauz ? spiegel(schlauch([[0.15, my + 1.35, 9.6, schnauz * 0.75], [1.3, my + 1.2, 9.35, schnauz], [2.5, my + 0.35, 8.5, schnauz * 0.9], [3.25, my - 1.2, 7.6, schnauz * 0.8], [3.4, my - 2.6, 7.1, schnauz * 0.5]])) : null
    return (x, y, z) => {
        const ax = abs(x) / g.breit, a = kf(x, y, z) - dicke - unten * weichstufe(-6.5, -12, y), e = max((y - u - r(ax)) * 0.6, ohr - z)
        let d = max(a, e); const h = 0.5 - abs(a - e); if (h > 0) d += h * h / 2
        if (lang || unten > 1) { const b = zusatz(x, y, z), h2 = 1.2 - abs(d - b); d = min(d, b) - (h2 > 0 ? h2 * h2 / 4.8 : 0) }
        if (s) { const b = s(x, y, z), h2 = 0.5 - abs(d - b); d = min(d, b) - (h2 > 0 ? h2 * h2 / 2 : 0) }
        return d > 1.4 ? d - 0.5 : d - rillen(x, y, z)
    }
}
export const STRAHL = (seed, fein = 60) => straehnen([0, -2.5, 6], [0, 0.15, 1], fein, seed, 0.16)
// Frizzy hair: loops made of noise
export const kraus = (seed, f, je = 2.2) => { const r = rausch3(seed); return (x, y, z) => r(x * f, y * f, z * f) * je }
export const locken = (seed, f, hoehe) => { const r = rausch3(seed); return (x, y, z) => hoehe * (1 - abs(r(x * f, y * f, z * f)) * 2) }

// Glasses: two rims, bridge, temples. The lenses are added as an area in `davor`.
export function brille({ g }, { R = 2.1, r = 0.17, y = -0.25, z = 9.0, x = 3.25, eckig = 0 } = {}) {
    const b = g.breit, glas = eckig ? (X, Y, Z) => { const a = max(abs(X - x) - R + 0.55, 0), c = max(abs(Y - y) - R * 0.72 + 0.55, 0), k = sqrt(a * a + c * c) - 0.55, d = Z - z + (X - x) * 0.17; return sqrt(k * k + d * d) - r } : reif([x, y, z], [0.17, 0, 1], R, r)
    return spiegel(vereint(glas, schlauch([[0, y + 0.55, z + 0.35, r], [0.5, y + 0.5, z + 0.32, r], [x - R + 0.08, y + 0.2, z + 0.2, r]]), schlauch([[x + R, y + 0.35, z - 0.4, r], [x + R + 0.55, y + 0.45, z - 0.9, r * 1.2], [7.35 * b, y + 0.9, 3.5, r], [7.6 * b, y + 1.2, -1.5, r]])))
}
export const glasrand = ({ R = 2.1, y = -0.25, z = 9.0, x = 3.25, eckig = 0 } = {}, s) => Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 2 * PI; let u = cos(a), v = sin(a); if (eckig) { const k = 1 / (abs(u) ** 5 + abs(v / 0.72) ** 5) ** 0.2; u *= k; v *= k } return [s * (x + u * R), y + v * R, z - u * R * 0.17] })
export function glaeser(K, form0, { farbe = "#DCE8DC", o = 0.22 } = {}) {
    K.beid(s => { const p = glasrand(form0, s).map(q => K.W(K.kopf, q)), d = punkte(p) + "Z", id = "gl" + K.g.nummer + (s < 0 ? "a" : "b"), mx = p.reduce((a, q) => a + q[0], 0) / 30, my = p.reduce((a, q) => a + q[1], 0) / 30; K.dazu(`<clipPath id="${id}"><path d="${d}"/></clipPath>`, form(d, farbe, o), `<g clip-path="url(#${id})"><path d="M${mx - 30} ${my - 2}L${mx - 4} ${my - 46}L${mx + 9} ${my - 46}L${mx - 22} ${my + 8}Z M${mx - 14} ${my + 12}L${mx + 20} ${my - 46}L${mx + 25} ${my - 46}L${mx - 9} ${my + 18}Z" fill="#FFFDF2" opacity="0.62"/></g>`) })
}

// ================================================================ Building blocks: clothing (torso space)

// Coarse creases: ridged noise, stretched in one direction
export const knitter = (seed, [a, b, c], hoehe) => { const r = rausch3(seed); return (x, y, z) => { const v = 1 - abs(r(x * a, y * b, z * c)), u = 1 - abs(r(x * a * 2.1 + 9, y * b * 2.1, z * c * 2.1)); return hoehe * (v * v * v + 0.4 * u * u * u - 0.35) } }
// Upper body under cloth: breit = half shoulder width, fall = how low the shoulders lie
export const rumpfform = ({ breit = 17, fall = 0, dicke = 1, brust = 7.4 } = {}) => spiegel(weich(3.2, stab([2.5, -17.4, -4.2], [breit - 3, -20.4 - fall, -4.6], 3.0 * dicke, 3.6 * dicke), ei([0, -31, -3.2], [breit * 0.98, 12.4, brust]), stab([breit - 2.5, -21 - fall, -4.6], [breit + 0.5, -36, -3.5], 3.9 * dicke, 4.2 * dicke)))
// Tension folds: ridges from a to b, fading out towards the end
export const wuelste = (f, liste, k = 1.3) => weich(k, f, ...liste.map(([a, b, r = 0.5]) => stab(a, b, r, r * 0.35)))
// Tube around the neck (stand-up collar, turn-down collar): one radius each at bottom and top, upper edge tilted, a gap at the front [unten, oben]
export const kragenrohr = ({ unten = -21, oben = -11.5, r = [7.4, 6.6], d = 0.35, kipp = 0.35, spalt = null, mz = -2.8, tief = 1.12, rillen = null }) => {
    const h = oben - unten, f = (x, y, z) => { const t = klemm((y - unten) / h), q = r[0] + (r[1] - r[0]) * t, e = (z - mz) / tief; return (abs(sqrt(x * x + e * e) - q) - d) * 0.85 }
    const g = schnitt(0.25, rillen ? beule(f, rillen) : f, halb([0, oben, mz], [0, 1, kipp]), halb([0, unten, mz], [0, -1, 0]))
    return spalt ? ohne(0.3, g, (x, y, z) => z < -2 ? 9 : abs(x) - spalt[0] - (spalt[1] - spalt[0]) * klemm((y - unten) / h)) : g
}
// Scarf, collar roll: ring around the neck with folds that run along it and twist slightly
export const ringfeld = (c, n, R, zahl, dreh = 1) => { const a = eins(n), u = eins(kreuzp(a, [0, 0, 1])), v = kreuzp(a, u); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const h = x * a[0] + y * a[1] + z * a[2], p = x * u[0] + y * u[1] + z * u[2], q = x * v[0] + y * v[1] + z * v[2]; return zahl * (atan2(h, hypot(p, q) - R) / (2 * PI)) + dreh * atan2(q, p) / (2 * PI) * 2 } }
export const wickel = (c, n, R, r, { quer = r, zahl = 9, dreh = 1, tiefe = 0.45, saat = 5 } = {}) => beule(reif(c, n, R, r, quer), buendel(ringfeld(c, n, R, zahl, dreh), 1, tiefe, saat))
// Chain of links along a line
export const kette = (pts, R = 0.75, r = 0.2) => { const p = bogen(pts, 12); let weg = 0; const l = []; for (let i = 1; i < p.length; i++) { weg += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); if (weg > R * 1.42) { weg = 0; const t = eins(p[i].map((v, j) => v - p[i - 1][j])), n = eins(kreuzp(t, [0.2, 0.3, 1])); l.push(reif(p[i], l.length % 2 ? n : eins(kreuzp(t, n)), R, r)) } } return vereint(...l) }

// Body including the usual tension folds from the shoulders to the chest: { r: shape, rf: remembered shape for attachments }
export const leib = (o = {}, mehr = []) => { const b = o.breit || 17, r = wuelste(rumpfform(o), [[[-b * 0.72, -17.5, -1], [-4.5, -25, 5], 0.6], [[b * 0.72, -17.7, -1], [5, -26, 5], 0.6], [[b * 0.9, -21, -1], [b * 0.55, -28, 4.5], 0.55], [[-b * 0.86, -21, -1], [-b * 0.5, -29, 4.6], 0.5], ...mehr]); return { r, rf: gemerkt(r, [0, -27, -3, 26, 15, 13], 0.4) } }
// Strand of hair, designed from the front: points [x, y, dicke], the depth comes from the shape f
export const locke = (f, pts, tief = 0.4) => schlauch(pts.map(([x, y, r]) => [x, y, auf(f, x, y)[2] - r * tief, r]), { je: 4 })
// Hood: open shell around the head, hem in front. vor: how far it juts past the face, kipp < 0: top further forward
export function kapuze({ weit = 1, vor = 5.8, rillen = null, spitz = 0, kipp = 0.1 } = {}) {
    const e = weich(3, ei([0, -2, -2.2], [10 * weit, 15.6, 11.2 * weit]), ...(spitz ? [stab([0, 9, -4], [0, 13 + spitz, -9], 4.5, 1.2)] : [])), g = gemerkt(e, [0, -2, -3, 13, 19, 14], 0.4), s = schale(g, 0.42)
    return weich(0.5, schnitt(0.25, rillen ? beule(s, rillen, 1) : s, halb([0, 0, vor], [0, kipp, 1])), schnitt(0.2, schale(dick(g, 0.12), 0.62), halb([0, 0, vor + 0.25], [0, kipp, 1]), halb([0, 0, vor - 0.9], [0, -kipp, -1])))
}
// Half mask with two filters: { gummi, dose, deckel }
export function filtermaske() {
    const paar = f => spiegel(f), a = [3.3, -7.4, 8.4], n = [0.78, -0.22, 0.6], p = t => a.map((v, i) => v + n[i] * t)
    return {
        gummi: weich(0.6, ei([0, -5.7, 6.3], [4.3, 4.7, 5.6]), stab([0, -1.2, 9.3], [0, -4, 11.1], 1.25, 1.7), paar(walze(p(-1), p(1.0), 1.7, 0.3)), walze([0, -8.2, 9.6], [0, -8.7, 11.9], 1.35, 0.3)),
        dose: paar(vereint(walze(p(0.8), p(3.1), 2.15, 0.35), reif(p(1.4), n, 2.15, 0.16), reif(p(2.1), n, 2.15, 0.16))), deckel: vereint(paar(walze(p(3.0), p(3.35), 1.65, 0.15)), walze([0, -8.7, 11.7], [0, -8.8, 12.3], 1.05, 0.15))
    }
}
// Funnel from a to b that opens out to rb
export function trichter(a, b, ra, rb, d = 0.25) {
    const n = eins(b.map((v, i) => v - a[i])), l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const h = x * n[0] + y * n[1] + z * n[2], t = klemm(h / l), r = ra + (rb - ra) * t ** 2.2, q = (abs(sqrt(max(0, x * x + y * y + z * z - h * h)) - r) - d) * 0.6; return max(q, -h, h - l) }
}

// ================================================================ Drawing helpers on clothing

// Fur: short strokes in the direction of growth, past the outline at the edge. richtung(x, y, z) → [dx, dy] in the image
export function fell(K, name, zahl, richtung, { hell = "#E3D2AC", dunkel = F.tinte, lang = 1.3, saat = 5 } = {}) {
    const { b } = K, nr = b.nummern(name), z = zufall(saat), innen = [], rand = []
    for (let i = 0; i < b.id.length; i++) if (nr.has(b.id[i])) { innen.push(i); if (!nr.has(b.id[i - 2]) || !nr.has(b.id[i + 2]) || !nr.has(b.id[i - 2 * b.gw])) rand.push(i) }
    const zieh = (liste, n, farbe, w, f) => { let d = ""; for (let k = 0; k < n && liste.length; k++) { const i = liste[floor(z() * liste.length)], [x, y] = b.xy(i), r = richtung(b.px[i], b.py[i], b.pz[i]), l = hypot(...r) || 1, g = lang * b.s * f * (0.6 + z() * 0.8), a = z.um(0.5), dx = r[0] / l * cos(a) - r[1] / l * sin(a), dy = r[0] / l * sin(a) + r[1] / l * cos(a), m = z.um(0.25) * g; d += band([[x, y], [x + dx * g * 0.5 - dy * m, y - dy * g * 0.5 - dx * m], [x + dx * g, y - dy * g]], (j, t) => w * K.dk * (t < 0.5 ? 0.6 + 0.8 * t : 2 - 2 * t) + 0.5) } return form(d, farbe) }
    K.dazu(zieh(innen, zahl, hell, 4.2, 1), zieh(innen, zahl * 0.8, dunkel, 2.6, 0.9), zieh(rand, zahl * 0.45, hell, 5, 0.9), zieh(rand, zahl * 0.6, dunkel, 3.4, 1))
}
// Spot of light or circle in space
export const scheibe = (K, R, p, r, farbe, w = 3) => { const [X, Y] = K.W(R, p); return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${(r * K.b.s).toFixed(1)}" fill="${farbe}"${w ? ` stroke="${F.tinte}" stroke-width="${w * K.dk}"` : ""}/>` }

// Strokes on clothing: f shape, R space. naht: dashed with stitches
export function naehzeug(K, f, R) {
    const P = (x, y, von = 14) => { const w = R.hin(auf(f, x, y, von)), [X, Y] = K.b.ort(w); return [X, Y, K.b.sieht(w, 0.7)] }
    const zugl = (pts, je = 6) => bogen(pts.map(p => [p[0], p[1], 0]), je).map(p => P(p[0], p[1]))
    const S = {
        P, strich(pts, w = 3, { farbe = F.tinte, o, je = 6, an = 0.25, ab = 0.2 } = {}) { let l = [], d = ""; const p = zugl(pts, je), n = p.length - 1, raus = () => { if (l.length > 1) d += band(l.map(i => p[i]), i => { const t = l[i] / n; return max(0.7, w * K.dk * min(1, (t < 0.5 ? an : ab) + 4 * min(t, 1 - t))) }); l = [] }; p.forEach((q, i) => q[2] ? l.push(i) : raus()); raus(); if (d) K.dazu(form(d, farbe, o)) },
        naht(pts, { farbe = "#E8DCBE", w = 2.6, je = 10 } = {}) { const p = zugl(pts, je); let d = ""; for (let i = 0; i + 1 < p.length; i += 2) if (p[i][2] && p[i + 1][2]) d += band([p[i], p[i + 1]], () => w * K.dk); if (d) K.dazu(form(d, farbe, 0.9)) },
        fleck(pts, farbe, o, je = 5) { K.dazu(form(punkte(zugl([...pts, pts[0]], je)) + "Z", farbe, o)) },
        knopf(x, y, r = 0.55, farbe = "#C9B074") { const p = P(x, y); if (!p[2]) return; const q = r * K.b.s; K.dazu(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${q.toFixed(1)}" fill="${farbe}" stroke="${F.tinte}" stroke-width="${(3.2 * K.dk).toFixed(1)}"/><path d="M${(p[0] - q * 0.5).toFixed(1)} ${(p[1] - q * 0.15).toFixed(1)}a${(q * 0.55).toFixed(1)} ${(q * 0.55).toFixed(1)} 0 0 1 ${(q * 0.65).toFixed(1)} ${(-q * 0.4).toFixed(1)}" fill="none" stroke="#FFF6DC" stroke-width="2.6" stroke-linecap="round"/><path d="M${(p[0] - q * 0.4).toFixed(1)} ${(p[1] + q * 0.62).toFixed(1)}a${q.toFixed(1)} ${q.toFixed(1)} 0 0 0 ${(q * 0.95).toFixed(1)} ${(-q * 0.5).toFixed(1)}" fill="none" stroke="${F.tinte}" stroke-width="2" opacity="0.6"/>`) }
    }
    return S
}

// ================================================================ Backgrounds: calm, lighter than the figure, lines in a darker tone of the same colour

export const wand = (farbe, mehr = "") => [form("M-30-30H870V1070H-30Z", farbe), mehr, korn("M-30-30H870V1070H-30Z", "wash", 0.75)]
export const fern = (d, farbe, { w = 4, o = 1, tief = 0.42, art = 0 } = {}) => `<g opacity="${o}">` + form(d, farbe) + (art ? `<path d="${d}" fill="url(#${art})" opacity="0.28"/>` : "") + (w ? linie(d, w, dunkler(farbe, tief)) : "") + "</g>"
export const kante = (pts, zu = true) => "M" + pts.map(p => p[0] + " " + p[1]).join("L") + (zu ? "Z" : "")
export function ziegelwand(z, farbe, { fuge = 0.3, b = 92, h = 40, von = -20, bis = 1060, luecken = 0.1 } = {}) {
    const l = []; for (let j = 0, y = von; y < bis; j++, y += h) for (let x = -60 + (j % 2) * b / 2; x < 880; x += b) { if (z() < luecken) continue; const e = () => z.um(3); l.push(form(kante([[x + 4 + e(), y + 4 + e()], [x + b - 4 + e(), y + 4 + e()], [x + b - 4 + e(), y + h - 4 + e()], [x + 4 + e(), y + h - 4 + e()]]), misch(farbe, z() > 0.5 ? "#FFF0D8" : "#5A3A2A", z() * 0.16))) }
    return [form("M-30-30H870V1070H-30Z", dunkler(farbe, fuge)), l.join(""), korn("M-30-30H870V1070H-30Z", "wash", 0.8)]
}
export const huegel = (y0, amp, seed, farbe, je = 220) => { const r = rauschen(seed), p = [[-30, 1070]]; for (let x = -30; x <= 870; x += 15) p.push([x, y0 + r(x / je) * amp + r(x / je * 4 + 7) * amp * 0.25]); p.push([870, 1070]); return fern(kante(p), farbe) }
export function pylon(x, y, h, farbe, w = 5) {
    const b = h * 0.13, l = []; for (let i = 0; i < 9; i++) { const t = i / 9, u = (i + 1) / 9, p = b * (1 - t * 0.86), q = b * (1 - u * 0.86), a = y - h * t, e = y - h * u; l.push(`M${x - p} ${a}L${x + q} ${e}M${x + p} ${a}L${x - q} ${e}M${x - q} ${e}H${x + q}`) }
    return linie(`M${x - b} ${y}L${x - b * 0.14} ${y - h}M${x + b} ${y}L${x + b * 0.14} ${y - h}`, w, farbe) + linie(l.join(""), w * 0.62, farbe) + linie(`M${x - b * 0.8} ${y - h * 0.86}H${x + b * 0.8}M${x - b * 0.55} ${y - h * 0.95}H${x + b * 0.55}M${x} ${y - h}v${-h * 0.09}`, w * 0.8, farbe)
}
