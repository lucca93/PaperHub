// Figure construction: the standing person seen from the front and everything they wear, as precisely fitting layers.
// All layers are built from the same body (S), from the same viewing angle and on the same canvas. That is why they fit on top of each other
// without rework. Shapes: plastik.mjs, limbs: gegnerbau.mjs, materials and heads: kopf.mjs.
//
//   Description of a layer:
//   { z, bau() → { teile, geist, … }, stoffe, malt(K), davor(K), hinter(K), wurf: true|false }
//   geist: parts that only occlude and cast shadows (head in front of the collar, torso in front of the sash); they are not drawn.
//   wurf: drop shadow onto the body underneath, limited to the outline of the base figure.
//   Body units: x to the right, y up, z towards the viewer. Sole −28, crotch −4, waist 4, shoulder 14, chin 19.4, eyes 24.2, crown 29.
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { F, blatt, form, gruppe, zufall } from "./stift.mjs"
import { WELT, auf, aufnehmen, band, beule, bogen, dick, ei, halb, kugel, ohne, quader, raum, reif, schlauch, schnitt, stab, teil, tuschekontur, vereint, walze, weich } from "./plastik.mjs"
import { auge, gesicht, knitter, malen } from "./kopf.mjs"
import { armform, beinform, eins, entlang, gelenk, kopfzeug, kreuz, minus, mitte, plus, seiten, setze, skelett, verbund } from "./gegnerbau.mjs"

const { abs, min, max, sin, cos, PI, hypot, floor, sqrt, atan2 } = Math
export const GROB = !!process.env.OEDLAND_GROB
export const FLAECHE = [640, 1120], FEIN = 1.5
const BLICK = raum({ nick: 8 }), LAGE = { s: 17 * FEIN, x: 320 * FEIN, y: 598 * FEIN }

// ================================================================ The body everything fits on

export const S = skelett({ kopfm: 0.41, breit: 6.9, huefte: [0, 0, 0], fussL: [-4.2, -26, 1.0], fussR: [4.6, -26, -0.2], kniepolL: [-0.3, 0, 1], kniepolR: [0.35, 0, 1], kopf: { gier: -5, nick: 1 }, kopfv: [0, 3.5, 0.3] })
// Shoulders slope down, arms slightly spread
S.schulter = [[-6.5, 13.3, -0.2], [6.5, 13.3, -0.2]]; S.hand = [[-11.4, -3.0, 2.8], [11.5, -2.8, 2.4]]
S.ellbogen = [0, 1].map(i => gelenk(S.schulter[i], S.hand[i], 9.0, 8.6, [i ? 0.75 : -0.75, -0.2, -1]))
export const KOPFZUG = { breit: 0.98, voll: 0.55, nase: -0.1, alter: 0.15, hals: 4.9, kiefer: 0.02 }
export const rumpfform = ({ bauch = 0, breit = 0 } = {}) => weich(2.4, ei([0, 10.2, 0.3], [5.9 + breit, 6.2, 4.1]), stab([0, 14.7, -0.4], [-5.9 - breit, 13.0, -0.4], 2.1, 2.0), stab([0, 14.7, -0.4], [5.9 + breit, 13.0, -0.4], 2.1, 2.0), ei([0, 4.6, 0.3 + bauch * 0.6], [4.7 + bauch, 5.2, 3.5 + bauch]), ei([0, -0.8, -0.1], [5.2, 4.0, 3.9]))
export const RUMPF = rumpfform()
export const FUSSWINKEL = [-27, 30]
// Wrist, direction of the fingers and palm, the same for hands and gloves
export const HAND = [0, 1].map(i => { const s = i ? 1 : -1; return { p: S.hand[i], hin: eins([s * 0.06, -1, 0.14]), innen: [-s, 0, 0.3], s } })
// Hand hanging relaxed, back of the hand in front, thumb towards the body. dickte: allowance for gloves, finger: length shown (0 to 1)
export function handform(i, dickte = 0, { finger = 1, g = 0.94 } = {}) {
    const h = HAND[i], u = h.hin, n = eins(kreuz(kreuz(u, [0, 0, 1]), u)), q0 = kreuz(n, u), q = q0[0] * h.innen[0] > 0 ? q0 : q0.map(v => -v), O = (a, b, c) => h.p.map((v, k) => v + (u[k] * (a - 0.6) + q[k] * b + n[k] * c) * g), r = dickte / g
    const f = [[-1.42, 2.5, -0.1], [-0.5, 3.15, -0.02], [0.44, 3.35, 0.03], [1.32, 3.0, 0.1]].map(([b, l, w], k) => { const L = l * finger, a = O(3.0, b, 0.1), m = O(3.0 + L * 0.52, b + L * 0.52 * w, 0.1 - L * 0.08), e = O(3.0 + L, b + L * w * 0.8, -L * 0.3); return stab(a, m, (0.5 + r) * g, (0.46 + r) * g) && vereint(stab(a, m, (0.5 + r) * g, (0.46 + r) * g), stab(m, e, (0.46 + r) * g, (0.38 + r) * g)) })
    const teller = weich(0.7 * g, stab(O(0, 0, 0), O(1.2, 0, 0), (1.08 + r) * g, (1.15 + r) * g), stab(O(1.3, -0.8, 0), O(2.9, -1.05, 0.1), (0.78 + r) * g, (0.62 + r) * g), stab(O(1.3, 0.8, 0), O(2.9, 0.95, 0.1), (0.8 + r) * g, (0.64 + r) * g))
    const daumen = weich(0.2, stab(O(0.8, 1.0, 0.3), O(2.2, 2.05, 0.75), (0.7 + r) * g, (0.56 + r) * g), stab(O(2.2, 2.05, 0.75), O(3.2 + 0.6 * finger, 2.25, 0.8), (0.56 + r) * g, (0.44 + r) * g))
    return weich(0.22 * g, teller, vereint(...f), daumen)
}
export const fingerspitze = (i, k, t = 1) => { const h = HAND[i], u = h.hin, n = eins(kreuz(kreuz(u, [0, 0, 1]), u)), q0 = kreuz(n, u), q = q0[0] * h.innen[0] > 0 ? q0 : q0.map(v => -v), [b, l, w] = [[-1.42, 2.5, -0.1], [-0.5, 3.15, -0.02], [0.44, 3.35, 0.03], [1.32, 3.0, 0.1]][k], L = l * t; return h.p.map((v, j) => v + (u[j] * (2.4 + L) + q[j] * (b + L * w * 0.8) + n[j] * (0.1 - L * 0.3 * t)) * 0.94) }
export const handpunkt = (i, a, b, c = 0) => { const h = HAND[i], u = h.hin, n = eins(kreuz(kreuz(u, [0, 0, 1]), u)), q0 = kreuz(n, u), q = q0[0] * h.innen[0] > 0 ? q0 : q0.map(v => -v); return h.p.map((v, j) => v + (u[j] * (a - 0.6) + q[j] * b + n[j] * c) * 0.94) }
// Head space: parts in head units (eyes at y = 0, see kopf.mjs), already placed at body scale
export const kopf = (mehr = {}, o = {}) => kopfzeug(S, Object.assign({}, KOPFZUG, mehr), o)
export const armstelle = (i, t) => t < 1 ? mitte(S.schulter[i], S.ellbogen[i], t) : mitte(S.ellbogen[i], S.hand[i], t - 1)     // 0 shoulder, 1 elbow, 2 wrist
export const beinstelle = (i, t) => t < 1 ? mitte(S.gelenk[i], S.knie[i], t) : mitte(S.knie[i], S.fuss[i], t - 1)              // 0 hip, 1 knee, 2 ankle
export const armachse = (i, t) => t < 1 ? minus(S.ellbogen[i], S.schulter[i]) : minus(S.hand[i], S.ellbogen[i])
export const beinachse = (i, t) => t < 1 ? minus(S.knie[i], S.gelenk[i]) : minus(S.fuss[i], S.knie[i])
// Ring around an arm or leg at position t, R inner, r thickness, quer width along the limb
export const armring = (i, t, R, r = 0.3, quer = 0.6) => reif(armstelle(i, t), armachse(i, t), R, r, quer)
export const beinring = (i, t, R, r = 0.3, quer = 0.6) => reif(beinstelle(i, t), beinachse(i, t), R, r, quer)

// ---- Basic clothing shapes. All stay within the same limits so that every combination fits:
//   Trousers: from the waistband (y 3.6) to the ankle, at most HOSENWEITE from mid-calf down. Tops reach at least to y −2.
//   Sleeves end at the wrist (t 1.92) with at most 1.95; glove cuffs are wider there. Boot shafts are wider than the trousers.
const kn = (saat, je, h) => knitter(saat, [je, je * 0.8, je], h)
export const HOSENWEITE = 2.25
export const hosenbein = (i, { r = [4.0, 2.95, 1.85], saat = 3, falten = 0.5, bis = 0.97, wade = 0.12, je = 0.34 } = {}) => beule(beinform(S, i, { r, bis, wade }), kn(saat + i * 7, je, falten), 1.4)
export const bund = (d = 0.4, oben = 3.7) => schnitt(0.2, dick(RUMPF, d), halb([0, oben, 0], [0, 1, 0]), halb([0, -5.4, 0], [0, -1, 0]))
// Half-space below or above a limb: cuts off trouser leg, shaft and sleeve cleanly. t as in beinstelle, zu: side that is removed (1 bottom)
export const beinende = (i, t, zu = 1) => halb(beinstelle(i, t), beinachse(i, t).map(v => v * zu))
export const armende = (i, t, zu = 1) => halb(armstelle(i, t), armachse(i, t).map(v => v * zu))
// Trousers are hollow inside. This goes with the ghost LEIBGEIST, which hides the back wall.
export const hosenform = (o = {}) => ohne(0.05, weich(0.7, bund(o.weite || 0.45, o.oben), hosenbein(0, o), hosenbein(1, o)), schnitt(0, dick(RUMPF, 0.03), halb([0, 1.5, 0], [0, -1, 0])))
export const LEIBGEIST = teil("leib", "geist", RUMPF)
// Width of the trouser leg at position t, so that straps and rings lie on the outside
export const beinweite = (r, t, wade = 0.12) => { const m = r[1] * 0.92 + wade; return t < 1 ? r[0] + (r[1] - r[0]) * t : t < 1.35 ? r[1] + (m - r[1]) * (t - 1) / 0.35 : m + (r[2] - m) * min(1, (t - 1.35) / 0.59) }
export const umbein = (i, t, r, zu = 0.2, d = 0.3, quer = 0.6, neig = 0) => reif(beinstelle(i, t), plus(beinachse(i, t), [neig, 0, 0]), beinweite(r, t) + zu, d, quer)
export const aermel = (i, { r = [2.5, 2.05, 1.65], saat = 5, falten = 0.42, bis = 0.92, je = 0.42 } = {}) => beule(armform(S, i, { r, bis }), kn(saat + i * 9, je, falten), 1.3)
// Body of a top: torso with thickness d, cut off at the bottom at y = unten, open at the top for the neck
export const leib = ({ d = 0.6, saat = 4, falten = 0.42, je = 0.34, unten = -3, hals = 2.6, bauch = 0 } = {}) => {
    const f = beule(dick(bauch ? rumpfform({ bauch }) : RUMPF, d), kn(saat, je, falten), 1.3)
    return ohne(0.3, schnitt(0.2, f, halb([0, unten, 0], [0, -1, 0])), stab([0, 16.2, 1.2], [0, 23, 1.6], hals, hals + 0.5))
}
// Collar: band around the neck, open at the front. oben, unten: height, r: width at the bottom and top
export const kragen = ({ unten = 15.4, oben = 17.8, r = [3.4, 3.1], d = 0.35, spalt = 0.6, kipp = 0.25, z = 0.4 } = {}) => {
    const h = oben - unten, f = (x, y, zz) => { const t = max(0, min(1, (y - unten) / h)), q = r[0] + (r[1] - r[0]) * t; return (abs(hypot(x, (zz - z) / 1.05) - q) - d) * 0.85 }
    const g = schnitt(0.2, f, halb([0, oben, z], [0, 1, kipp]), halb([0, unten, z], [0, -1, 0]))
    return spalt ? ohne(0.2, g, (x, y, zz) => zz < 0 ? 9 : abs(x) - spalt * (0.6 + max(0, (y - unten) / h))) : g
}

// ================================================================ Capture

const HIER = dirname(fileURLToPath(import.meta.url))
let quelle = ""
function merkort(c) {
    if (!process.env.OEDLAND_MERK) return ""
    const teil1 = (datei, bis) => readFileSync(join(HIER, datei), "utf8").split(bis)[0].replace(/^\s*\/\/.*\n/gm, "")
    if (!quelle) quelle = teil1("figurbau.mjs", "// ================================================================ Aufnahme") + teil1("gegnerbau.mjs", "// ================================================================ Aufnahme") + teil1("plastik.mjs", "// ---- Flächen")
    mkdirSync(process.env.OEDLAND_MERK, { recursive: true })
    return join(process.env.OEDLAND_MERK, c.id + (GROB ? "-g-" : "-") + createHash("sha1").update(quelle + c.bau + (c.quelle || "")).digest("hex").slice(0, 14) + ".bin")
}
const W = FLAECHE[0] * FEIN, H = FLAECHE[1] * FEIN
// View of the figure. Icon images (dinge.mjs) pass their own: space R, canvas w × h, position s x y, stroke dk, weg: parts that are missing, dazu(e): parts that are added, form(f): rebuild of every shape, versatz(p): the same rebuild for points, ohneGeist
const FIGURSICHT = Object.assign({ w: W, h: H, R: BLICK, dk: 0.95, massstab: 1.2, zelle: GROB ? 4 : 2 }, LAGE)
export function aufnahme(c, sicht = FIGURSICHT) {
    const { R: BLICK } = sicht, W = sicht.w, H = sicht.h, eigen = sicht !== FIGURSICHT
    const e = c.bau(), setzen = (t, geist) => Object.assign({}, t, { geist, raum: t.raum === WELT ? BLICK : verbund(BLICK, t.raum) })
    if (sicht.weg) e.teile = e.teile.flat(9).filter(t => t && !sicht.weg.includes(t.name))
    if (sicht.dazu) e.teile = [e.teile, sicht.dazu(e)]
    if (sicht.form) e.teile = e.teile.flat(9).filter(Boolean).map(t => Object.assign({}, t, { f: sicht.form(t.f, t) }))
    if (sicht.ohneGeist) e.geist = []
    const teile = [...e.teile.flat(9).filter(Boolean).map(t => setzen(t, false)), ...(e.geist || []).flat(9).filter(Boolean).map((t, i) => Object.assign(setzen(t, true), { stoff: "geist", name: "geist" + i }))]
    const b = aufnehmen(teile, Object.assign({ w: W, h: H, zelle: sicht.zelle, licht: [-0.42, 0.62, 0.7], gegen: [0.86, 0.2, -0.42], ferne: -30, schattenlaenge: 16, speicher: eigen ? "" : merkort(c) }, { s: sicht.s, x: sicht.x, y: sicht.y }))
    const tief = Float32Array.from(b.tiefe)
    for (let i = 0; i < b.id.length; i++) if (b.id[i] >= 0 && teile[b.id[i]].geist) { b.id[i] = -1; b.tiefe[i] = -99 }
    b.sieht = (p, spiel = 0.6) => { const [X, Y] = b.ort(p), i = b.stelle(X, Y); return i >= 0 && tief[i] < p[2] + spiel }
    return { b, e }
}

// ================================================================ Drawing

const punkte = p => "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")
let klippnr = 0
// stift.mjs shifts the grain using a counter that runs through the whole pass. Here it is counted anew for each image, so that
// an image always comes out the same, no matter what was drawn before.
function koernung(svg) { let i = 0; return svg.replace(/(<use href="#[^"]+" x=")\d+(" y=")\d+(?=")/g, (_, a, b) => { i++; return a + i * 397 % 1024 + b + i * 631 % 1024 }) }
export function schicht(c, nr, umrissGrund = "", sicht = FIGURSICHT) {
    const { b, e } = sicht.fertig || aufnahme(c, sicht), dk = sicht.dk * (c.strich || 1), schichten = new Map(), davor = [], hinter = [], R = sicht.R, W = sicht.w, H = sicht.h, stumm = new Proxy({}, { get: (_, n) => n === "P" ? () => [0, 0, false] : n === "zug" ? () => [] : () => stumm })
    const teilvon = name => { const t = b.teile.find(q => q.name === name); if (!t) throw new Error(c.id + ": part missing: " + name); return t }
    const K = {
        b, e, dk, R, W, k: false, s: b.s, z: zufall(nr * 77 + 5), nr, dazu: (...s) => { davor.push(...s) }, hinter: (...s) => { hinter.push(...s) },
        P: (p, r = R, spiel = 0.7) => { const w = r.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, spiel)] },
        raum: name => teilvon(name).raum,
        flaeche: (...namen) => b.flaeche(() => true, { klein: 4, nr: b.nummern(t => namen.includes(t.name)) }),
        // Drawing tools on a part, coordinates x, y (and z) in the space of the part. frei: beyond the edge of the part and on top of the outlines
        an(name, { von = 26, frei = false, spiel = 0.8, hinten = false } = {}) {
            if (sicht.weg && sicht.weg.includes(name)) return stumm
            const t = teilvon(name), f = t.f, liste = frei ? davor : schichten.get(name) || (schichten.set(name, []), schichten.get(name))
            const P = q0 => { const q = sicht.versatz ? sicht.versatz(q0) : q0, p = q.length > 2 ? q : hinten ? auf((u, v, n) => f(u, v, -n), q[0], q[1], von).map((v, i) => i === 2 ? -v : v) : auf(f, q[0], q[1], von), w = t.raum.hin(p), [X, Y] = b.ort(w); return [X, Y, b.sieht(w, spiel)] }
            const zug = (pts, je = 5) => { const drei = pts[0].length > 2; return bogen(pts.map(p => drei ? p : [p[0], p[1], 0]), je).map(p => P(drei ? p : [p[0], p[1]])) }
            const Z = {
                P, zug, dazu: (...s) => { liste.push(...s) },
                strich(pts, w = 3, { farbe = F.tinte, o, je = 5, an = 0.25, ab = 0.2 } = {}) { let l = [], d = ""; const p = zug(pts, je), n = p.length - 1 || 1, raus = () => { if (l.length > 1) d += band(l.map(i => p[i]), i => { const t = l[i] / n; return max(0.8, w * dk * min(1, (t < 0.5 ? an : ab) + 4 * min(t, 1 - t))) }); l = [] }; p.forEach((q, i) => q[2] ? l.push(i) : raus()); raus(); if (d) liste.push(form(d, farbe, o)); return Z },
                gerade(pts, w, m = {}) { return Z.strich(pts, w, Object.assign({ je: 1, an: 1, ab: 1 }, m)) },
                naht(pts, { farbe = "#EFE3C6", w = 2.6, je = 8 } = {}) { const p = zug(pts, je); let d = ""; for (let i = 0; i + 1 < p.length; i += 2) if (p[i][2] && p[i + 1][2]) d += band([p[i], p[i + 1]], () => w * dk); if (d) liste.push(form(d, farbe, 0.95)); return Z },
                fleck(pts, farbe, o, je = 4) { const p = zug([...pts, pts[0]], je); if (p.filter(q => q[2]).length > p.length * 0.4) liste.push(form(punkte(p) + "Z", farbe, o)); return Z },
                // Polygon that follows the shape: edges are subdivided. w: outline
                feld(pts, farbe, { w = 0, o, je = 5, kontur = F.tinte, mehr = "" } = {}) { const p = []; pts.forEach((a, i) => { const c2 = pts[(i + 1) % pts.length]; for (let k = 0; k < je; k++) p.push(P(a.map((v, j) => v + (c2[j] - v) * k / je))) }); if (p.filter(q => q[2]).length >= p.length * 0.4) liste.push(`<path d="${punkte(p)}Z" fill="${farbe}"${w ? ` stroke="${kontur}" stroke-width="${(w * dk).toFixed(1)}" stroke-linejoin="round"` : ""}${o ? ` opacity="${o}"` : ""}/>`, mehr ? `<path d="${punkte(p)}Z" fill="url(#${mehr})" opacity="0.5"/>` : ""); return Z },
                // Sewn-on patch with stitches all round
                flicken(pts, farbe, { stich = "#EFE3C6", w = 2.8 } = {}) {
                    Z.feld(pts, farbe, { w }); const m = [0, 1].map(j => pts.reduce((a, q) => a + q[j], 0) / pts.length), inn = pts.map(q => q.map((v, j) => j < 2 ? m[j] + (v - m[j]) * 0.84 : v)); Z.naht([...inn, inn[0]].flatMap((q, i, l) => i + 1 < l.length ? [q, q.map((v, j) => (v + l[i + 1][j]) / 2)] : [q]), { farbe: stich, w: 2.4, je: 4 }); return Z
                },
                knopf(x, y, r = 0.4, farbe = "#C9B074", w = 2.6) { const p = P(Array.isArray(x) ? x : [x, y]); if (Array.isArray(x)) { w = typeof farbe === "number" ? farbe : 2.6; farbe = typeof r === "string" ? r : "#C9B074"; r = y } if (!p[2]) return Z; const q = r * b.s; liste.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${q.toFixed(1)}" fill="${farbe}" stroke="${F.tinte}" stroke-width="${(w * dk).toFixed(1)}"/><circle cx="${(p[0] - q * 0.3).toFixed(1)}" cy="${(p[1] - q * 0.35).toFixed(1)}" r="${(q * 0.32).toFixed(1)}" fill="#FFF6DC"/>`); return Z },
                nieten(l, r = 0.26, farbe = "#D9DAD0") { for (const [x, y] of l) Z.knopf(x, y, r, farbe, 2.2); return Z },
                // Buckle: frame with prong, b × h, rotated by w degrees
                schnalle(x, y, bb = 1, h = 0.8, { farbe = "#D6B565", w = 0 } = {}) { const p = P([x, y]); if (!p[2]) return Z; const q = b.s; liste.push(`<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${w})"><rect x="${(-bb / 2 * q).toFixed(1)}" y="${(-h / 2 * q).toFixed(1)}" width="${(bb * q).toFixed(1)}" height="${(h * q).toFixed(1)}" rx="3" fill="none" stroke="${F.tinte}" stroke-width="${(9.5 * dk).toFixed(1)}"/><rect x="${(-bb / 2 * q).toFixed(1)}" y="${(-h / 2 * q).toFixed(1)}" width="${(bb * q).toFixed(1)}" height="${(h * q).toFixed(1)}" rx="3" fill="none" stroke="${farbe}" stroke-width="${(5 * dk).toFixed(1)}"/><path d="M${(-bb * 0.5 * q).toFixed(1)} 0H${(bb * 0.42 * q).toFixed(1)}" stroke="${F.tinte}" stroke-width="${(3 * dk).toFixed(1)}"/></g>`); return Z }
            }
            return Z
        },
        feder: (p, w, { farbe = F.tinte, o, an = 0.2, ab = 0.1 } = {}) => form(band(p, (i, t) => max(0.7, w * dk * min(1, (t < 0.5 ? an : ab) + 3 * min(t, 1 - t)))), farbe, o),
        klipp: (d, inhalt) => { const id = `fk${nr}-${++klippnr}`; return `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${[inhalt].flat(9).join("")}</g>` },
        gesicht(zeug, zieh, staerke = 1) {
            const t = teilvon("kopf"), k = zeug.k, eigen = Object.assign({}, b, { form: () => zeug.kf, px: b.px.map(v => v / k), py: b.py.map(v => v / k), pz: b.pz.map(v => v / k), s: b.s * k, nummern: () => b.nummern(q => q.name === "kopf") })
            eigen.sieht = w => b.sieht(w, 0.35)
            const G = gesicht(eigen, Object.assign({ nummer: nr * 10 }, zeug.G), { hin: p => t.raum.hin(p.map(v => v * k)) }, dk * staerke)
            G.b = eigen; G.nr = b.nummern(q => q.name === "kopf"); zieh(G); schichten.set("kopf", [...(schichten.get("kopf") || []), ...G.teile])
        }
    }
    K.auge = auge
    if (c.malt) c.malt(K)
    if (sicht.malt) sicht.malt(K)
    const echt = Object.assign({}, b, { teile: b.teile.filter(t => !t.geist) })
    const farbe = malen(echt, Object.assign({}, typeof c.stoffe === "function" ? c.stoffe() : c.stoffe, sicht.stoffe), { dick: dk * 0.85, saat: nr + 2 }), ketten = b.linien({ glatt: GROB ? 4 : 6, sprung: 0.7, kurz: 7 })
    const kontur = form(tuschekontur(b, ketten, k => (k.art === 3 ? 7.4 : k.art === 2 ? 5.0 : 3.7) * dk * (k.von >= 0 && b.teile[k.von].kontur || 1) * (k.art === 2 && k.von >= 0 && b.teile[k.von].innen || 1), { saat: nr }), F.tinte)
    const lagen = [...schichten].filter(([, l]) => l.length).map(([name, l]) => K.klipp(K.flaeche(name), l))
    if (c.davor && !sicht.ohneDavor) c.davor(K)
    if (sicht.davor) sicht.davor(K)
    if (c.hinter && !sicht.ohneGeist) c.hinter(K)
    const alles = b.flaeche(() => true, { klein: 6 })
    // Drop shadow onto the body underneath: shifted outline, only inside the base figure
    const wurf = c.wurf !== false && umrissGrund ? K.klipp(umrissGrund, [`<path d="${alles}" transform="translate(4 15)" fill="#2B211C" opacity="0.4"/>`, `<path d="${alles}" transform="translate(4 15)" fill="url(#s)" opacity="0.45"/>`]) : ""
    // Same seed for all: the edges jitter the same way everywhere
    return { svg: koernung(blatt(W, H, [wurf, gruppe([hinter, farbe, lagen, kontur, davor])], { massstab: sicht.massstab, saat: 3 })), w: sicht === FIGURSICHT ? FLAECHE[0] : W, h: sicht === FIGURSICHT ? FLAECHE[1] : H, alles }
}
// Everything needed from one source: import * as B from "./figurbau.mjs"
export * from "./plastik.mjs"
export * from "./kopf.mjs"
export * from "./gegnerbau.mjs"
export * from "./stift.mjs"
export { eins, kreuz } from "./gegnerbau.mjs"
export { brett, fetzen, raumauf, reifen, schal, tasche } from "./gegner-ruest.mjs"
export { kn }