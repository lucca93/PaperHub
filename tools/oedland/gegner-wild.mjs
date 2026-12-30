// Creatures from forest and moor: claw runners, eye moths, moss mother, glass stag, the bosses One-Tooth and Father Bark.
import { F, form, zufall } from "./stift.mjs"
import { beule, dick, ei, halb, kugel, ohne, quader, raum, reif, schlauch, schnitt, stab, teil, vereint, walze, weich, weichstufe } from "./plastik.mjs"
import { buendel, kette, kraus, metall, stoff, strichfeld, webe } from "./kopf.mjs"
import { armform, beinform, dorn, eins, entlang, glied, glut, horn, klecks, kreuz, lappen, laub, mass, minus, mitte, plus, rumpf, schollen, seiten, setze, skelett, weit, zotteln } from "./gegnerbau.mjs"
import { huf, pranke } from "./gegner-tiere.mjs"
import { brett } from "./gegner-ruest.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt } = Math
export const WILD = {}
const LICHT = (f, hell) => stoff(f, { hell, licht: 0.35, schatten: 0.06, tiefab: 0, strich: null, kreuz: null, korn: 0 })
// Compute the shape only nearby
const nahe = (f, [a, b, c], R) => (x, y, z) => { const d = hypot(x - a, y - b, z - c) - R; return d > 1.2 ? d : f(x, y, z) }

// Clawed hand: p wrist, hin finger direction, flach normal. → { fleisch, krallen }
export function klaue(p, hin, flach, { g = 1, lang = 3, spreiz = 0.9, krumm = 0.5, zahl = 4, r = 0.62, kralle = 3.6 } = {}) {
    const u = eins(hin), n = eins(kreuz(kreuz(u, flach), u)), q = kreuz(n, u), O = (a, b, c) => p.map((v, i) => v + (u[i] * a + q[i] * b + n[i] * c) * g), fl = [stab(O(0, 0, 0), O(1.8, 0, 0.1), 1.0 * g, 1.35 * g)], kr = []
    const finger = (a, w, L, dick = 1) => { const c = krumm, A = a, m = (l, h) => A.map((v, i) => v + (u[i] * l * cos(w) + q[i] * l * sin(w) + n[i] * h) * g), B = m(L * 0.55, L * 0.12 * c), D = m(L, L * 0.5 * c); fl.push(stab(A, B, r * 1.15 * dick * g, r * 1.05 * dick * g), stab(B, D, r * 1.1 * dick * g, r * 0.8 * dick * g)); kr.push(horn([[...m(L * 0.92, L * 0.44 * c), r * 0.72 * dick * g], [...m(L + kralle * 0.5, L * 0.5 * c + kralle * 0.36 * c), r * 0.55 * dick * g], [...m(L + kralle * 0.92, L * 0.5 * c + kralle * (0.36 * c + 0.5 * c)), 0.06]], 4)) }
    for (let i = 0; i < zahl; i++) { const t = i - (zahl - 1) / 2; finger(O(2.2, t * 0.95, 0), t * 0.3 * spreiz, lang * (1 - abs(t) * 0.07)) }
    finger(O(0.7, 1.1, 0.3), 1.0, lang * 0.7)
    return { fleisch: weich(0.5 * g, ...fl), krallen: vereint(...kr) }
}

// ---------------------------------------------------------------- Claw runner
WILD.krallenlaeufer = {
    stoffe: {
        haut: stoff("#D5B8A2", { hell: "#F4E2CC", dunkel: "#A07C6D", tief: "#5C4246", licht: 0.76, schatten: 0.42, tiefab: 0.17, strich: strichfeld(0.4, 0.95, 0.3, 0.62), strichab: 0.4 }), kralle: stoff("#4A423E", { hell: "#A2978A", strich: null, glanz: 0.3 }), maul: stoff("#A33F38", { strich: null, dunkel: "#6C2428", tief: "#3C1418" }), zahn: stoff("#F2E7C6", { strich: null, dunkel: "#CBB88C", kreuz: null }), auge: LICHT("#F1EBCF", "#FFFFFF"), fetzen: stoff("#7F7A66")
    },
    bau: ({ k }) => {
        const S = skelett({ breit: 6.4, huefte: [4.6, -7.4, -9], brust: [-0.6, 3.4, 0.5], brustNick: 52, brustGier: -8, brustRoll: 8, arm: 15, unter: 14.5, schenkel: 13, wade: 12.4, fussL: [-1.6, -23.4, -1], fussR: [13.4, -23.4, -11], handL: [-14.6, -17.6, 13], handR: k ? [21.4, 5, 7] : [24.6, 7.4, 5], polL: [-1, 0.5, -0.4], polR: [0.5, -0.7, -0.8], kniepolL: [-0.9, 0.5, 1], kniepolR: [1, 0.5, 0.7] })
        const Hk = raum({ gier: 4, nick: 12, roll: -8, nach: k ? [-3.6, 6.4, 11.4] : [-3.4, 6.2, 11.2] }), g = k ? 1.5 : 1.22, T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.13, e: 0.04, sprung: 0.5 }, m))
        const L = klaue(S.hand[0], [-0.25, -0.75, 0.62], [0.1, -0.6, -0.8], { g: k ? 1.5 : 1.25, lang: 3.4, kralle: 4.6, krumm: 0.35 }), R = klaue(S.hand[1], [0.35, 0.85, 0.35], [-0.5, -0.2, 0.85], { g: k ? 1.6 : 1.3, lang: 3.6, kralle: 4.6, spreiz: 1.4, krumm: 0.6 })
        const roh = rumpf(S, { dick: 0.96, taille: 0.72 }), wir = Array.from({ length: 9 }, (_, i) => { const t = i / 8, m = mitte(S.H, S.hals, t), h = eins(plus(mitte(minus(S.Rh.hin([0, 0.2, -1]), S.H), minus(S.Rc.hin([0, 0.2, -1]), S.C), t), [0, 0.5, 0])); let q = 14; for (let j = 0; j < 40; j++) { const d = roh(...plus(m, h, q)); if (d < 0.1) break; q -= d * 0.8 } return plus(m, h, q) })
        const rippen = (x, y, z) => { const p = S.Rc.her([x, y, z]), t = weichstufe(-7, -4, p[1]) * weichstufe(5, 2.6, p[1]); return t * 0.42 * (cos((p[1] + abs(p[0]) * 0.35) * 2.5) - 0.35) }
        const schaedel = weich(1.2, ei([0, 1.6, -1], [3.5, 3.4, 4.2]), ei([0, -0.4, 2.4], [3.3, 2.0, 2.9]), ...seiten(s => stab([s * 2.7, 0.6, 1.4], [s * 1.3, 1.4, 4.2], 0.85, 0.7)), ...seiten(s => stab([s * 2.7, -0.6, 0.6], [s * 3.0, -2.8, 0], 0.9, 0.75))), hoehlen = ohne(0.35, schaedel, ...seiten(s => ei([s * 1.75, 0.75, 4.7], [1.05, 0.85, 1.3]))), kiefer = weich(0.8, schlauch([[-2.9, -2.8, 0, 0.95], [-2.5, -5.0, 2.4, 0.8], [0, -6.3, 3.8, 0.9], [2.5, -5.0, 2.4, 0.8], [2.9, -2.8, 0, 0.95]]))
        const zahn = []; for (let i = 0; i < (k ? 5 : 9); i++) { const n = k ? 4 : 8, u = (i / n - 0.5) * 2, x = u * 2.6, z = 4.7 - u * u * 2.4; const l = 1.5 + (i * 7 % 5) * 0.32; zahn.push(dorn([x, -1.5, z], [x * 1.04 + 0.12 * (i % 3 - 1), -1.7 - l, z + 0.15], k ? 0.5 : 0.36)); if (i < n) { const v = abs(x + 0.3) / 2.6; zahn.push(dorn([x + 0.3, -5.6 + v * 1.4, z - 0.7], [x + 0.36, -4.4 + v * 1.3 + (i * 3 % 4) * 0.28, z - 0.5], k ? 0.42 : 0.31)) } }
        const fuss = i => { const f = S.fuss[i], r = i ? [0.35, -0.1, 0.95] : [-0.25, -0.1, 1]; return klaue(plus(f, [0, -0.6, 0]), r, [0, -1, 0], { g: 1.25, lang: 3.2, kralle: 1.8, spreiz: 1.0, krumm: 0.12, zahl: 4 }) }, f0 = fuss(0), f1 = fuss(1)
        return {
            boden: -25.4, blick: { gier: k ? -22 : -26, nick: k ? 18 : 6 }, rand: k ? [18, 20, 18, 22] : [30, 34, 30, 40],
            teile: [
                teil("leib", "haut", beule(weich(1.6, roh, stab(S.hals, Hk.hin([0, 0, -3]), 3.0, 2.6), armform(S, 0, { r: [2.5, 1.6, 1.15] }), armform(S, 1, { r: [2.5, 1.6, 1.15] }), beinform(S, 0, { r: [3.3, 1.9, 1.2] }), beinform(S, 1, { r: [3.3, 1.9, 1.2] }), ...wir.map(p => ei(p, [0.85, 1.35, 0.85])), L.fleisch, R.fleisch, f0.fleisch, f1.fleisch), rippen, 1), undefined, { e: 0.06, fein: 0.26 }),
                teil("krallen", "kralle", vereint(L.krallen, R.krallen, f0.krallen, f1.krallen), undefined, { fein: 0.16, e: 0.04 }),
                T("kopf", "haut", hoehlen), T("kiefer", "haut", kiefer), T("schlund", "maul", ei([0, -3.2, 1.2], [2.6, 2.6, 2.9])), T("zaehne", "zahn", vereint(...zahn), { fein: 0.09, e: 0.03, kontur: 0.6 }), T("augen", "auge", vereint(...seiten(s => ei([s * 1.75, 0.7, 3.75], [0.66, 0.58, 0.55]))), { fein: 0.09, kontur: 0.8 }),
                teil("lumpen", "fetzen", schnitt(0.2, dick(rumpf(S, { dick: 0.98, taille: 0.76 }), 0.55), (x, y, z) => { const p = S.Rh.her([x, y, z]); return max(p[1] - 1.6 - 0.5 * sin(p[0] * 1.3), -4.6 + 1.4 * sin(p[0] * 1.9 + p[2]) - p[1]) }), undefined, { fein: 0.24 })
            ]
        }
    },
    malt: K => {
        const l = K.an("leib"), z = K.z; for (const [x, y, r] of [[-2, 8, 1.1], [6.4, -9, 1.3], [-10, -2, 0.8], [10.6, 8, 0.7]]) l.fleck(klecks(z, x, y, r, { n: 11 }), "#B98474", 0.65, 2)
        const f = K.an("kopf"), q = K.k ? 1.5 : 1.22; for (const s of [-1, 1]) { f.strich([[s * 0.5 * q, 0.6 * q], [s * 0.45 * q, 0.1 * q]], 5); f.fleck(klecks(z, s * 1.75 * q, 0.75 * q, 1.12 * q, { n: 12, wild: 0.3 }), "#5C4246", 0.8, 2); f.strich([[s * 3.0 * q, 1.3 * q], [s * 1.8 * q, 1.95 * q], [s * 0.6 * q, 1.3 * q]], 4); f.strich([[s * 2.9 * q, 0.1 * q], [s * 2.0 * q, -0.5 * q]], 3); f.strich([[s * 1.0 * q, -0.4 * q], [s * 2.2 * q, -1.0 * q], [s * 2.8 * q, -1.7 * q]], 3) } for (let i = 0; i < 3; i++) f.strich([[-1.4 * q, (2.8 + i * 0.6) * q], [0, (2.5 + i * 0.6) * q], [1.4 * q, (2.8 + i * 0.6) * q]], 2.4)
    },
    davor: K => { for (const s of [-1, 1]) { const [x, y, da] = K.P([s * 1.8, 0.75, 4.75].map(v => v * (K.k ? 1.5 : 1.22)), K.raum("kopf"), 1.5); if (da) K.dazu(`<circle cx="${(x - 0.12 * K.s).toFixed(1)}" cy="${(y - 0.12 * K.s).toFixed(1)}" r="${(0.17 * K.s * (K.k ? 1.5 : 1.1)).toFixed(1)}" fill="#FFFFFF"/>`) } }
}

// ---------------------------------------------------------------- Eye moths: swarm of large moths
const OBEN = [[0.3, 0.7], [2.2, 3.4], [5.0, 5.4], [7.2, 5.6], [7.0, 3.8], [5.8, 1.4], [3.2, -0.2], [0.3, -0.4]], UNTEN = [[0.3, 0], [3.0, 0], [5.2, -1.4], [5.6, -3.4], [4.0, -5.2], [2.2, -4.6], [0.5, -2]]
const FALTER = k => k ? [[-6.4, 0.6, 8, 1.75, -10, 14, 0.12], [11.0, 7.4, 4, 1.34, 14, -20, 0.2], [8.0, -11.8, 5, 1.2, 12, -12, 0.4], [-12.8, -15.4, 2, 1.0, -26, 26, 0.6], [-19.4, 14.6, -2, 1.0, -30, 24, 0.5], [-3.0, 18.6, -5, 0.98, 8, 10, 0.7], [21.2, -3.4, -1, 0.86, 30, -30, 0.7], [16.4, 21.4, -6, 0.8, 30, -14, 0.8]]
    : [[-7.4, 3.6, 8, 1.42, -8, 12, 0.12], [7.8, 4.4, 6, 1.42, 9, -10, 0.15], [0.2, -8.4, 5, 1.05, 2, 6, 0.5], [-12, -11.6, 2, 0.95, -24, 30, 0.75], [11.6, -10.4, 1, 0.92, 20, -30, 0.6], [-20.4, -3, -2, 0.8, -38, 40, 0.9], [20.6, -1.6, -3, 0.82, 34, -36, 0.8], [-17.6, 11.6, -4, 0.86, -30, 24, 0.5], [18.4, 12.4, -5, 0.8, 32, -24, 0.95], [-7, 17.4, -4, 0.8, -12, 10, 0.8], [6.4, 18.2, -5, 0.84, 14, -8, 0.6], [-2.4, -18.8, 0, 0.7, -8, 10, 0.9], [15.4, -20, -2, 0.62, 30, -20, 1.0], [-22, -17.4, -5, 0.6, -40, 26, 0.7], [25.4, 21.4, -7, 0.56, 44, -20, 0.8], [-24.6, 21.6, -7, 0.55, -30, 30, 1.0], [0, 26, -7, 0.55, 10, 0, 0.7]]
WILD.motten = {
    stoffe: {
        fluegel: stoff("#C9AE84", { hell: "#EBD9B2", dunkel: "#8C7050", tief: "#54402F", strich: strichfeld(0.8, 0.5, 0.1, 0.55), strichab: 0.42, licht: 0.72 }), unten: stoff("#C7744A", { hell: "#EBA777", dunkel: "#8A4A32", tief: "#55302A", strich: strichfeld(0.5, 0.8, 0.1, 0.55), strichab: 0.42 }), leib: stoff("#8C7A66", { hell: "#D3C2A4", dunkel: "#54473D", strich: null }), fuehler: stoff("#4A3C34", { strich: null })
    },
    bau: ({ k }) => {
        const L = FALTER(k).map(([x, y, z, g, gier, roll, f]) => ({ R: raum({ gier, roll, nick: 6, nach: [x, y, z] }), g, f })), bau = fn => vereint(...L.map(m => nahe(setze(mass(fn(m), m.g), m.R), m.R.hin([0, 0, 0]), 9.4 * m.g)))
        const paar = (ecken, versatz) => ({ f }) => { const l = lappen(ecken, (x, y) => f * x * 0.9 + 0.03 * x * x + versatz + 0.12 * sin(x * 2.4 + y), 0.16); return (x, y, z) => l(abs(x), y, z) }
        return {
            falter: L, boden: -31, blick: { gier: 0, nick: k ? 12 : 4 }, rand: k ? [22, 26, 22, 24] : [28, 28, 28, 40],
            teile: [
                teil("oben", "fluegel", bau(paar(OBEN, 0.3)), undefined, { fein: 0.2, e: 0.04, sprung: 0.4 }), teil("unten", "unten", bau(paar(UNTEN, -0.1)), undefined, { fein: 0.2, e: 0.04, sprung: 0.4 }),
                teil("leiber", "leib", bau(() => weich(0.4, ei([0, 0.8, 0.8], [1.05, 1.7, 1.05]), ei([0, 2.6, 0.9], [0.8, 0.75, 0.75]), stab([0, 0, 0.7], [0, -3.8, 0.7], 0.85, 0.3))), undefined, { fein: 0.18, e: 0.04 }), teil("fuehler", "fuehler", bau(() => vereint(...seiten(s => schlauch([[s * 0.4, 3.1, 1.1, k ? 0.32 : 0.16], [s * 1.2, 4.6, 1.8, k ? 0.36 : 0.2], [s * 2.6, 5.4, 2.0, k ? 0.26 : 0.1]])))), undefined, { fein: 0.1, kontur: 0.6 })
            ]
        }
    },
    malt: K => {
        const o = K.an("oben"), u = K.an("unten"), kreis = (cx, cy, r) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI; return [cx + cos(a) * r, cy + sin(a) * r * 0.92] })
        for (const m of K.e.falter) for (const s of [-1, 1]) {
            const P = (p, v) => p.map(([x, y]) => m.R.hin([s * x * m.g, y * m.g, (m.f * x * 0.9 + 0.03 * x * x + v + 0.12 * sin(x * 2.4 + y) + 0.2) * m.g]))
            // Eye spot, border band, veins
            o.fleck(P(kreis(4.5, 2.9, 1.7), 0.3), "#5A3E2C", 1, 1); o.fleck(P(kreis(4.5, 2.9, 1.32), 0.3), "#F2C04C", 1, 1); o.fleck(P(kreis(4.5, 2.9, 0.78), 0.3), F.tinte, 1, 1); o.fleck(P(kreis(4.15, 3.25, 0.26), 0.3), "#FFF8DE", 1, 1)
            if (m.g > 0.7) { o.strich(P([[2.0, 3.1], [3.6, 4.3], [6.8, 5.2]], 0.3), 3.2 * m.g, { farbe: "#6E4C34" }); o.strich(P([[6.7, 5.2], [6.4, 3.6], [5.2, 1.4], [3, 0.1]], 0.3), 7 * m.g, { farbe: "#6E4C34" }); o.strich(P([[0.8, 0.8], [2.4, 1.6], [3.0, 2.2]], 0.3), 2.6 * m.g); u.strich(P([[1, -0.6], [2.4, -2.2], [3.6, -4.6]], -0.1), 2.4 * m.g); u.strich(P([[1, -0.5], [3.2, -1.4], [5, -2.6]], -0.1), 2.4 * m.g) }
            u.fleck(P(kreis(3.6, -2.7, 0.85), -0.1), "#3B2A24", 1, 1); u.fleck(P(kreis(3.6, -2.7, 0.42), -0.1), "#EBD9A8", 1, 1)
        }
    },
    davor: K => {
        // Wing dust
        if (!K.k) for (let i = 0; i < 46; i++) { const x = (0.08 + K.z() * 0.84) * K.W, y = (0.06 + K.z() * 0.8) * K.W, r = 1.3 + K.z() * 2.4; K.hinter(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${i % 3 ? "#A8895C" : "#C7744A"}"/>`) }
        K.dazu(zotteln(K, "leiber", K.k ? 18 : 90, (x, y) => [x > 0 ? 0.4 : -0.4, -1], { hell: "#EADBBB", dunkel: "#3A2E28", lang: 0.75, saat: 4, rand: 0.4, dicht: 2 }))
    }
}

// ---------------------------------------------------------------- Moss mother
WILD.moosmutter = {
    stoffe: {
        moos: stoff("#7F9145", { hell: "#B9C774", dunkel: "#54652F", tief: "#313E22", strich: strichfeld(0.5, 0.9, 0.3, 0.6), strichab: 0.4 }), wurzel: stoff("#93765A", { webung: webe((x, y, z) => x * 0.7 + z * 0.7, 1.4, 0.13), hell: "#C2A47F", dunkel: "#634C3A", tief: "#392B25", strich: strichfeld(0.3, 0.9, 0.3, 0.55), strichab: 0.45 }), hoehle: stoff("#2E2A24", { hell: "#4A4235", dunkel: "#23201C", tief: "#191715", strich: null, kreuz: null }), auge: LICHT("#F2C24A", "#FFF6C8"), hut: stoff("#C6512F", { hell: "#EE8A5C", dunkel: "#8B3524", strich: null, glanz: 0.12 }), stiel: stoff("#E9DCB8", { strich: strichfeld(1, 0.1, 0.3, 0.5), strichab: 0.4 }), farn: stoff("#6E8A3C", { hell: "#A6BC5E", strich: null }), stein: stoff("#9C9A8E")
    },
    bau: ({ k, z }) => {
        const roh = weich(4, ei([0, 1, -2], [15.4, 14, 12]), ei([-4.6, -5.4, 3], [11.6, 9.4, 9.6]), ei([6.6, 7.6, -5], [9, 8.6, 8.4]), ei([8.6, -5, 1], [9.4, 9.4, 9])), huegel = beule(roh, (x, y, w) => 0.7 * kraus(4, 0.42, 1)(x, y, w) + 0.35 * kraus(8, 1.0, 1)(x, y, w), 1.8)
        const hoehle = weich(1.6, ei([-3.4, -1.6, 11.6], [6.6, 4.4, 5]), ei([-2.6, -4.6, 11.6], [4.4, 3.2, 4])), wur = (a, b, c, d, r) => weich(0.7, horn([[...a, r], [...b, r * 0.8], [...c, r * 0.55], [...d, 0.25]], 5), horn([[...mitte(b, c), r * 0.5], [...plus(c, [2.4, -0.4, 1.4]), r * 0.32], [...plus(d, [4.4, 0.2, 1.4]), 0.12]], 4), horn([[...mitte(b, c), r * 0.5], [...plus(c, [-2.2, -0.6, 1.6]), r * 0.32], [...plus(d, [-3.8, 0.2, 2.6]), 0.12]], 4))
        const beine = vereint(wur([-9, -8, 6], [-13, -12, 11], [-15.6, -18, 13], [-19.6, -21.4, 15.6], 3.2), wur([3, -9, 9], [4, -14, 13.6], [3.4, -18.6, 15], [4.6, -21.4, 19], 3.0), wur([12, -8, 3], [17, -12, 6], [18, -18, 7.4], [22.4, -21.4, 9], 3.2), wur([-8, -10, -6], [-15, -14, -7], [-19, -19, -7], [-24, -21.4, -6], 2.8))
        const arm = (p, r) => weich(0.6, horn(p.map((q, i) => [...q, r * (1 - i / (p.length - 0.3))]), 5)), L = [[-12, 2, 5], [-20, 4.4, 10], [-23, -3, 16], [-20.6, -9, 20]], R = k ? [[12, 5, 4], [20, 9, 7], [21, 16, 11], [17, 21, 13]] : [[12, 5, 4], [21, 9.4, 8], [24, 17, 12], [21, 24, 14]], zweig = (o, liste, r) => liste.map(e => horn([[...o, r], [...plus(mitte(o, e), [0, 0.6, 0.4]), r * 0.75], [...e, 0.1]], 4))
        const arme = weich(0.5, arm(L, 2.7), arm(R, 2.7), ...zweig(L[3], [[-25, -14, 22], [-21, -15.4, 23.4], [-17, -14.4, 23]], 0.95), ...zweig(R[3], [[25.6, 27, 16], [20.6, 29.4, 17], [15.4, 26, 18]].map(p => k ? plus(p, [-3.4, -3, 0]) : p), 0.95), ...zweig(L[1], [[-26, 9, 9]], 0.8), ...zweig(R[1], [[25, 6, 11]], 0.8))
        const pilz = [[-9.4, 9.4, 6.4, 3.4, 4.6, -12], [-4.4, 13.4, 3.6, 2.4, 3.6, -4], [2.4, 15.2, 2.6, 4.4, 6, 6], [8.4, 15.8, 1, 2.6, 4.2, 14], [12.6, 8.6, 5.4, 2.8, 3.6, 24], [-13.6, 3.4, 6.4, 2.0, 2.6, -26]], P = fn => vereint(...pilz.map(([x, y, w, r, h, n]) => setze(fn(r, h), raum({ roll: -n, nick: 10, nach: [x, y, w] }))))
        return {
            pilz, boden: -22.4, blick: { gier: k ? -4 : -6, nick: k ? 17 : 7 }, rand: k ? [26, 18, 20, 22] : [30, 34, 30, 42],
            teile: [
                teil("moos", "moos", ohne(1.2, huegel, hoehle), undefined, { e: 0.09, fein: 0.34 }), teil("hoehle", "hoehle", schnitt(0.4, dick(hoehle, 0.9), dick(roh, -0.9)), undefined, { fein: 0.3 }), teil("beine", "wurzel", beule(beine, buendel(strichfeld(0.7, 0.2, 0.7, 0.8), 1, 0.3), 0.8), undefined, { fein: 0.24, e: 0.05 }), teil("arme", "wurzel", beule(arme, buendel(strichfeld(0.5, 0.5, 0.7, 0.7), 1, 0.25), 0.7), undefined, { fein: 0.22, e: 0.05 }),
                teil("fransen", "wurzel", vereint(...[-8, -5.6, -3.2, -0.6, 1.8].map((x, i) => horn([[x, 2.0 - abs(x + 3) * 0.3, 11.4, 0.6], [x + 0.4, -0.6 - (i % 2), 12.8, 0.42], [x - 0.2, -2.6 - (i % 3) * 0.9, 12.6, 0.08]], 4))), undefined, { fein: 0.16 }),
                teil("augen", "auge", vereint(ei([-6.4, -1.6, 9.4], [1.5, 1.7, 1]), ei([-0.6, -1.6, 9.6], [1.5, 1.7, 1])), undefined, { fein: 0.18 }),
                teil("stiele", "stiel", P((r, h) => stab([0, -1.4, 0], [0, h, 0], r * 0.42, r * 0.3)), undefined, { fein: 0.2 }), teil("huete", "hut", P((r, h) => schnitt(0.3, ei([0, h - 0.3, 0], [r * 1.15, r * 0.95, r * 1.15]), halb([0, h - 0.4, 0], [0, -1, 0]))), undefined, { fein: 0.2 }),
                teil("steine", "stein", vereint(...[[-10, -13.4, 10.4, 2.2], [10, -13.6, 9.4, 2.6], [0.4, -13, 11.6, 1.7]].map(([x, y, w, r]) => beule(ei([x, y, w], [r * 1.2, r * 0.8, r]), schollen(3, [0.4, 0.4, 0.4], 0.2, 0.6), 1))), undefined, { fein: 0.22 })
            ]
        }
    },
    malt: K => { const h = K.an("huete"); for (const [x, y, w, r, hh, n] of K.e.pilz) { const R = raum({ roll: -n, nick: 10, nach: [x, y, w] }); for (const [a, b] of [[-0.5, 0.45], [0.2, 0.7], [0.55, 0.3], [-0.1, 0.25]]) { const q = R.hin([a * r, hh - 0.3 + b * r * 0.95, sqrt(max(0.05, 1 - a * a - b * b)) * r * 1.15]); h.fleck(klecks(K.z, q[0], q[1], r * 0.17, { n: 8 }).map(p => [p[0], p[1], q[2]]), "#F6E8C8", 1, 1) } } },
    davor: K => {
        const farben = ["#6E8338", "#93A54C", "#C3CC78", "#455428"]
        K.dazu(laub(K, "moos", K.k ? 46 : 260, { farben, gross: K.k ? 1.6 : 1.05, saat: 5, rand: 0.35 }))
        // Fern frond: rib with leaflets
        const wedel = (x, y, w, lang, neig) => { const [X, Y] = K.P([x, y, w]), q = K.s * lang, p = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [X + neig * q * t * t, Y - q * (t - 0.34 * t * t)] }); let d = ""; for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { const l = q * 0.32 * (1 - i / 9.4), a = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) + s * 1.15, e = [p[i][0] + cos(a) * l, p[i][1] + sin(a) * l], m = [(p[i][0] + e[0]) / 2, (p[i][1] + e[1]) / 2], n = [-sin(a) * l * 0.2, cos(a) * l * 0.2]; d += `M${p[i].map(v => v.toFixed(1))}Q${(m[0] + n[0]).toFixed(1)} ${(m[1] + n[1]).toFixed(1)} ${e.map(v => v.toFixed(1))}Q${(m[0] - n[0]).toFixed(1)} ${(m[1] - n[1]).toFixed(1)} ${p[i].map(v => v.toFixed(1))}Z` } return `<path d="${d}" fill="#7F9A44" stroke="${F.tinte}" stroke-width="${(2.2 * K.dk).toFixed(1)}" stroke-linejoin="round"/>` + K.feder(p, 5) }
        K.hinter(wedel(-7, 11, 0, K.k ? 11 : 12, -0.7), wedel(5, 14, -4, K.k ? 11 : 13, 0.15), wedel(13, 10, -3, K.k ? 11 : 12, 0.8)); if (!K.k) K.dazu(wedel(-14.6, -1, 8, 8, -0.6), wedel(14.4, 0, 7, 8, 0.5))
        for (const x of [-6.4, -0.6]) K.dazu(glut(K, [x, -1.6, 10.4], K.k ? 1.6 : 1.25, { farbe: "#F2B93A", kern: "#FFF8D0", strahlen: K.k ? 0 : 7, spiel: 4 }))
    }
}

// ---------------------------------------------------------------- Glass stag
// Crystal: six-sided prism with a tip from a to b
export const kristall = (a, b, r, { spitz = 0.62, fuss = 0.75, oben = [0.03, 1, 0.21] } = {}) => { const l = weit(a, b), R = entlang(a, b, oben); return setze((x, y, z) => { const t = x / l, k = r * (t < 0 ? 0.01 : t < spitz ? fuss + (1 - fuss) * t / spitz : max(0.02, (1 - t) / (1 - spitz))), y1 = abs(y), z1 = abs(z), h = max(y1, y1 * 0.5 + z1 * 0.866) - k; return max(h * 0.72, -x, x - l) }, R) }
WILD.glashirsch = {
    stoffe: {
        fell: stoff("#B7A691", { webung: webe((x, y, z) => y * 0.9 + x * 0.32 + z * 0.4, 1.4, 0.1), hell: "#E6DAC4", dunkel: "#7D6E64", tief: "#4A4142", strich: strichfeld(0.5, 0.95, 0.35, 0.62), strichab: 0.4, muster: (b, fl) => { const d = fl(i => sin(b.px[i] * 1.5 + 2 * sin(b.py[i] * 0.7)) * sin(b.py[i] * 1.7 + b.px[i] * 0.4) > 0.72 && b.px[i] > -8 && b.py[i] > 1, 8); return d ? form(d, "#F3ECDA", 0.8) : "" } }),
        glas: stoff("#7FC0CC", { hell: "#E6FBFA", dunkel: "#4688A0", tief: "#2B5672", licht: 0.6, schatten: 0.4, tiefab: 0.2, strich: null, kreuz: null, glanz: 0.35 }), huf: stoff("#4C463F", { hell: "#918674", strich: null }), auge: LICHT("#8FE3EE", "#FFFFFF"), nase: stoff("#4A3F42", { strich: null }), maehne: stoff("#8E7B69", { hell: "#C6B296", strich: strichfeld(0.9, 0.3, 0.3, 0.5), strichab: 0.5 })
    },
    bau: ({ k }) => {
        const g = k ? 1.3 : 1.05, N = k ? [-13.4, 12, 1] : [-14.6, 12.4, 1], Hk = raum({ gier: 6, roll: k ? 12 : 16, nach: N }), T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.15, e: 0.04, sprung: 0.6 }, m))
        const leib = weich(2.4, ei([-5, 2.6, 0], [7.6, 6.2, 4.6]), ei([3, 2.8, 0], [8, 4.6, 4.0]), ei([10.6, 3.6, 0], [5.8, 5.2, 4.2]), glied([[-8, 4, 0, 4.4], [-11.4, 8, 0.4, 3.2], [N[0] + 1.6, N[1] - 0.6, 0.9, 2.5]], 1.6))
        const vor = p => glied(p, 0.9), beine = [vor([[-7.4, -1, 3, 3], [-8.4, -8, 3.6, 1.6], [-8.8, -15.4, 3.6, 0.95], [-9, -22, 3.6, 0.85]]), vor([[-9, -1, -3, 3], [-15.6, -5.4, -3.6, 1.6], [-14.4, -12.4, -3.6, 0.95], [-18.2, -15.6, -3.6, 0.8]]), glied([[10.6, 1, 3, 4], [8.4, -7, 3.8, 2.2], [13.4, -13.6, 3.8, 1.05], [11.8, -22, 3.8, 0.9]], 1), glied([[12, 1, -3, 4], [12.4, -7, -3.8, 2.2], [18.4, -13, -3.8, 1.05], [18, -22, -3.8, 0.9]], 1)]
        const schaedel = weich(1.0, ei([0.4, 0.6, 0], [2.9, 2.5, 2.2]), glied([[-1.8, 0, 0, 1.85], [-5, -1.2, 0, 1.25], [-6.8, -1.8, 0, 1.05]], 0.8), ...seiten(s => stab([-2, 1.0, s * 1.2], [0.6, 1.8, s * 1.5], 0.6, 0.6)))
        // Antlers: beam with tines, all of glass
        const geweih = s => { const p = [[0.8, 2.2, s * 1.2], [2.6, 6.4, s * 3.6], [2.4, 11, s * 6.0], [-0.8, 15, s * 7.0]]; return [kristall(p[0], p[1], 0.85, { spitz: 0.95, fuss: 1 }), kristall(p[1], p[2], 0.8, { spitz: 0.95, fuss: 1 }), kristall(p[2], p[3], 0.85), kristall(p[0], [-3.4, 5.8, s * 2.8], 0.65), kristall(p[1], [-2.2, 10.2, s * 4.4], 0.7), kristall(p[1], [6.4, 9.8, s * 5.0], 0.62), kristall(p[2], [6.6, 14.6, s * 7.6], 0.72), kristall(p[2], [1.6, 16.4, s * 8.6], 0.62)] }
        const schulter = [[-6, 7.4, 2.4, -8.4, 14, 5, 1.7], [-3.4, 7.4, 2.2, -2.6, 15.4, 5.2, 2.0], [-0.6, 6.8, 2.4, 2.4, 12.4, 5.4, 1.4], [-8.4, 5.4, 3.4, -13, 9.4, 8, 1.2], [-4.4, 5, 4, -5.4, 8.6, 9.4, 1.4], [2.4, 7, 1, 5.2, 10.4, 2.4, 1.1], [-5, 7.6, -1, -5, 14, -3.4, 1.4], [8, 7.6, 1.4, 9.6, 11.4, 2.4, 1.1], [10.4, 7.8, 0.6, 13, 10.6, 1, 0.9]].map(([a, b, c, d, e, f, r]) => kristall([a, b, c], [d, e, f], r))
        return {
            boden: -24.8, blick: { gier: k ? 34 : 32, nick: k ? 17 : 5 }, rand: k ? [18, 18, 18, 22] : [30, 30, 30, 40],
            teile: [
                teil("leib", "fell", weich(1.1, leib, ...beine), undefined, { e: 0.06, fein: 0.26 }), teil("hufe", "huf", vereint(...[[-9.2, -23.4, 3.6], [-19.2, -16.6, -3.6], [11.6, -23.4, 3.8], [17.8, -23.4, -3.8]].map(p => huf(p, 0.72))), undefined, { fein: 0.16 }),
                T("kopf", "fell", schaedel), T("nase", "nase", ei([-7.6, -1.6, 0], [0.75, 0.8, 0.95])), T("ohren", "fell", ohne(0.2, vereint(...seiten(s => schlauch([[1.6, 1.4, s * 2.0, 0.7], [3.0, 1.8, s * 4.0, 1.1], [4.4, 2.6, s * 6.0, 0.1]]))), ...seiten(s => ei([2.4, 2.0, s * 4.2], [0.6, 0.6, 1.5])))), T("augen", "auge", vereint(...seiten(s => ei([-1.6, 0.8, s * 1.75], [0.72, 0.62, 0.45]))), { fein: 0.09 }),
                T("geweih", "glas", vereint(...geweih(1), ...geweih(-1)), { fein: 0.12, e: 0.03, sprung: 0.4 }), teil("scherben", "glas", vereint(...schulter), undefined, { fein: 0.15, e: 0.03, sprung: 0.4 }), teil("schwanz", "fell", horn([[15.6, 5.4, 0, 1.4], [18, 5.4, 0, 1.3], [19.4, 3, 0, 0.3]]), undefined, { fein: 0.2 })
            ]
        }
    },
    malt: K => {
        const l = K.an("leib"); l.strich([[-2.4, 1], [-3.6, -2.4], [-6, -4]], 4); l.strich([[8.6, 2], [7.4, -2.4], [7.6, -5]], 4)
        // Cracks out of which glass grows
        l.strich([[-9.4, 3.4], [-7.4, 1.6], [-7.8, -0.6], [-6.4, -2.4]], 5, { farbe: "#4688A0" }); l.strich([[-7.4, 1.6], [-5, 1.4], [-3.6, 0]], 4, { farbe: "#4688A0" }); l.strich([[1.4, 5], [3, 3.4], [2.6, 1.6]], 4, { farbe: "#4688A0" })
        const f = K.an("kopf"), q = K.k ? 1.3 : 1.05; f.strich([[-6.6 * q, -2.4 * q], [-4.6 * q, -2.0 * q]], 3)
    },
    davor: K => {
        const f = { hell: "#F2EADA", dunkel: "#40352F" }, m = K.k ? 0.4 : 1
        K.dazu(zotteln(K, "leib", 70 * m, (x, y) => [0.5, -1], { ...f, lang: 1.7, saat: 4, wo: (x, y) => x < -7 && y > -1 && y < 11 ? 1 : 0.02, rand: 0.5 }), zotteln(K, "schwanz", 12 * m, () => [0.6, -0.8], { ...f, lang: 1.4, saat: 6, rand: 0.8 }))
        K.dazu(...seiten(s => glut(K, [-1.7, 0.8, s * 2.1].map(v => v * (K.k ? 1.3 : 1.05)), K.k ? 1.0 : 0.66, { farbe: "#6FD3E4", kern: "#FFFFFF", raum: K.raum("kopf"), strahlen: 0 })))
        // Glints of light on the glass
        const g = K.raum("geweih"), q = K.k ? 1.3 : 1.05; if (!K.k) for (const p of [[-0.8, 15, 7], [1.6, 16.4, -8.6], [-2.2, 10.2, 4.4]]) { const [x, y] = K.P(p.map(v => v * q), g), r = 13; K.dazu(`<path d="M${x} ${y - r}L${x + r * 0.2} ${y - r * 0.2}L${x + r} ${y}L${x + r * 0.2} ${y + r * 0.2}L${x} ${y + r}L${x - r * 0.2} ${y + r * 0.2}L${x - r} ${y}L${x - r * 0.2} ${y - r * 0.2}Z" fill="#FFFFFF" stroke="#4688A0" stroke-width="2"/>`) }
    }
}

// ---------------------------------------------------------------- One-Tooth: huge pack leader with a road sign in its back
WILD.b_zahn = {
    stoffe: {
        fell: stoff("#8E7A6A", { muster: (b, fl) => { const d = fl(i => b.px[i] > -12 && b.py[i] > 5.6 + 1.6 * sin(b.px[i] * 0.55) + 0.8 * sin(b.px[i] * 1.7 + 1), 20); return d ? form(d, "#3A3236", 0.72) : "" }, webung: webe((x, y, z) => y * 0.9 + x * 0.32 + z * 0.4, 1.4, 0.12), hell: "#C6B097", dunkel: "#5D4B46", tief: "#33282B", licht: 0.76, schatten: 0.42, strich: strichfeld(0.5, 0.95, 0.35, 0.62), strichab: 0.4 }), brust: stoff("#C9B79C", { hell: "#EADCC0", dunkel: "#8F7D69", strichab: 0.36 }), horn: stoff("#4B423D", { hell: "#9A8E80", strich: null }), maul: stoff("#B04A3C", { strich: null, dunkel: "#7A2F2A", tief: "#4A1C1E" }), zahn: stoff("#F6EBCB", { dunkel: "#CDB98A", strich: strichfeld(0.4, 1, 0.3, 0.6), strichab: 0.36, kreuz: null }), nase: stoff("#38312F", { hell: "#8A8486", strich: null }),
        glut: LICHT("#F0A32E", "#FFE9A0"), blind: stoff("#DCE3DC", { hell: "#FFFFFF", strich: null, kreuz: null }), schild: stoff("#C9352A", { hell: "#EE7356", dunkel: "#8E2420", rost: 1, strich: null }), weiss: stoff("#F0EADA", { rost: 1, strich: null }), mast: metall("#A2A9A6", { rost: 2 }), kette: metall("#9AA3A0", { rost: 1 })
    },
    bau: ({ k }) => {
        const g = k ? 1.62 : 1.42, Hk = raum({ gier: k ? 2 : -2, nick: 0, roll: k ? 4 : 5, nach: k ? [-17.6, 6.0, 2.8] : [-19.0, 6.6, 3.0] }), T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.18, e: 0.05, sprung: 0.6 }, m))
        const leib = weich(2.8, ei([-7, 3.4, 0], [10.4, 9.0, 7.4]), stab([-10, 9.4, 0], [-3, 9.6, 0], 4.2, 3.4), ei([4, 4.6, 0], [9, 4.1, 4.2]), ei([13, 3.2, 0], [6.2, 5.6, 5.0]), glied([[-10.5, 5.4, 0, 6.6], [-14.6, 6.4, 0.8, 5.7], [-18.2, 6.2, 1.8, 4.7]], 2))
        const vorn = (z, a, b, c) => glied([[-10, 2.4, z * 0.8, 5], [a[0], a[1], z, 2.9], [b[0], b[1], z * 1.02, 1.75], [c[0], c[1], z, 1.6]], 1.2), hint = (z, a, b, c) => glied([[13, 1.6, z * 0.8, 5], [a[0], a[1], z * 1.12, 3.0], [b[0], b[1], z, 1.4], [c[0], c[1], z, 1.35]], 1.4)
        const p = [[-13.6, -22.4, 7], [-21, -22.4, -6.6], [11.4, -22.4, 6], [19.6, -22.4, -5.4]], pf = p.map(q => pranke(q, { zeh: [-0.96, 0.2], g: 1.5 }))
        const beine = [vorn(6.8, [-9.4, -7.4], [-11.6, -14.8], [-12.2, -20.8]), vorn(-6.6, [-13, -6.4], [-18, -13.4], [-19.6, -20.8]), hint(5.8, [8, -7], [14.8, -14.6], [12.6, -21]), hint(-5.4, [13, -7.4], [21, -14], [20.6, -21])]
        // Broad mastiff skull, drooping lips
        // Eyes lie above the bridge of the nose, the forehead step in front; the brows rise towards the outside (evil look)
        const schaedel = weich(1.0, ei([1.0, 1.5, 0], [3.9, 3.3, 3.6]), glied([[-1.6, -0.1, 0, 2.3], [-5.2, -1.2, 0, 1.75], [-8.8, -1.6, 0, 1.45]], 0.9), ...seiten(s => stab([-2.7, 2.35, s * 1.0], [0.5, 3.7, s * 2.9], 0.72, 0.6)), ...seiten(s => ei([0.6, -1.2, s * 2.5], [2.3, 2.2, 1.3])), ...seiten(s => stab([-8.4, -2.1, s * 1.15], [-2.4, -2.9, s * 2.3], 0.62, 0.85)))
        const kiefer = weich(0.7, stab([0.4, -3.0, 0], [-7.0, -7.0, 0], 1.65, 1.1), ei([0.8, -2.4, 0], [2.1, 1.9, 2.8]))
        const klein = []; for (let i = 0; i < (k ? 0 : 5); i++) for (const s of [-1, 1]) { klein.push(dorn([-6.8 + i * 1.3, -6.0 + i * 0.66, s * (0.9 + i * 0.18)], [-6.9 + i * 1.3, -4.8 + i * 0.6, s * (0.95 + i * 0.18)], 0.34)); if (i) klein.push(dorn([-7.4 + i * 1.3, -2.6 - i * 0.04, s * (1.25 + i * 0.14)], [-7.5 + i * 1.3, -3.7 - i * 0.02, s * (1.2 + i * 0.14)], 0.32)) }
        const M = raum({ gier: 0, roll: -20, nick: 12, nach: [-1.6, 9, 0.6] }), mh = k ? 13.6 : 15.4, sr = k ? 6.4 : 6.0, sg = raum({ gier: k ? -34 : -30, nick: -6, roll: 6, nach: [0, mh, 0] })
        const S2 = f => { const R0 = setze(f, sg); return R0 }
        return {
            M, sg, sr, boden: -24.4, blick: { gier: k ? 46 : 43, nick: k ? 18 : 6 }, rand: k ? [14, 14, 14, 18] : [20, 20, 20, 32],
            teile: [
                teil("leib", "fell", weich(1.5, leib, ...beine, ...pf.map(q => q.fleisch)), undefined, { e: 0.07, fein: 0.3 }), teil("brust", "brust", schnitt(1, dick(leib, 0.35), ei([-15.4, -2.6, 3.4], [5.6, 6.8, 5.8])), undefined, { fein: 0.28 }), teil("krallen", "horn", vereint(...pf.map(q => q.krallen)), undefined, { fein: 0.2, kontur: 0.8 }), teil("schwanz", "fell", horn([[18.4, 5, 0, 2.2], [23, 4.6, -0.4, 1.7], [27, 8, -1, 1.4], [28.6, 12.6, -1.4, 0.9]]), undefined, { fein: 0.28 }),
                T("kopf", "fell", schaedel), T("kiefer", "fell", kiefer), T("ohren", "fell", vereint(...[[1, 4.4, 9.4, 4.8], [-1, 3.2, 9.4, -4.4]].map(([s, a, b, c]) => ohne(0.25, schlauch([[1.6, 2.6, s * 2.5, 1.2], [2.8, 5.2, s * 3.5, 1.05], [a, b, c, 0.12]], { je: 4 }), ei([1.2, 4.8, s * 4.0], [0.8, 1.9, 0.8]), ...(s > 0 ? [ei([5, 6.6, 4.0], [1.0, 0.9, 1.6])] : []))))),
                T("maul", "maul", weich(0.5, stab([-0.4, -2.4, 0], [-6.4, -4.4, 0], 1.5, 0.8), stab([-3.4, -4.6, 0.2], [-8.0, -6.2, 0.3], 0.85, 0.7), stab([-8.0, -6.2, 0.3], [-9.0, -8.2, 0.7], 0.7, 0.5))), T("zahn", "zahn", horn([[-6.9, -1.9, 1.5, 0.86], [-7.7, -3.9, 2.1, 0.84], [-7.9, -6.2, 2.3, 0.62], [-7.3, -8.4, 2.2, 0.34], [-6.5, -9.9, 2.0, 0.05]], 6), { fein: 0.12 }), klein.length ? T("zaehne", "zahn", vereint(...klein), { fein: 0.1, kontur: 0.6 }) : null, T("nase", "nase", ei([-10.0, -1.0, 0], [0.95, 0.95, 1.2]), { fein: 0.14 }),
                T("auge", "glut", ei([-1.9, 2.0, 2.45], [1.0, 0.8, 0.75]), { fein: 0.1 }), T("blind", "blind", ei([-2.0, 2.0, -2.2], [1.0, 0.8, 0.75]), { fein: 0.1 }),
                // Road sign on a bent pole
                teil("mast", "mast", schlauch([[0, -3, 0, 0.75], [0.3, 4, 0, 0.75], [-0.3, 9, 0, 0.75], [0, mh + sr * 0.6, -0.4, 0.75]]), M, { fein: 0.2 }), teil("schild", "schild", S2(walze([0, 0, 0.4], [0, 0, 1.0], sr, 0.15)), M, { fein: 0.2, e: 0.04 }), teil("rand", "weiss", S2(vereint(reif([0, 0, 0.95], [0, 0, 1], sr - 0.4, 0.42, 0.35), quader([0, 0, 1.05], [sr * 0.62, sr * 0.19, 0.28], 0.1))), M, { fein: 0.16 }),
                teil("halsband", "kette", kette([[-11.6, 14.4, 2.4], [-11.8, 9.6, 7.8], [-12.4, 3.4, 9.6], [-13.4, -2.0, 8.6], [-14.2, -6.6, 7.6], [-14.0, -11.0, 8.0]], 1.7, 0.48), undefined, { fein: 0.16, e: 0.04, sprung: 0.5 })
            ]
        }
    },
    malt: K => {
        const l = K.an("leib"), z = K.z, st = (p, w = 6) => { l.strich(p, w + 3, { farbe: "#4A2F2D" }); l.strich(p, w, { farbe: "#D29C86" }) }
        // Scars across shoulder and flank, stitches
        st([[-8.4, 6.4], [-5.8, 2.4], [-5, -2]]); st([[-5.6, 7.4], [-3, 3.4], [-2.4, -0.6]], 5); st([[4, 6], [6.6, 3], [7, 0]], 5); st([[14, 6], [12.4, 2.6], [13, -1.4]]); for (let i = 0; i < 4; i++) { const t = i / 4 + 0.12; l.strich([[-8.4 + 3.2 * t - 1, 6.2 - 7.6 * t], [-8.4 + 3.2 * t + 1.6, 6.6 - 7.6 * t]], 3) }
        for (const [x, y, r] of [[9.4, 4.4, 1.2], [16, 2.4, 0.9]]) { l.fleck(klecks(z, x, y, r * 1.2, { n: 13, wild: 0.6 }), "#54342F", 0.9, 2); l.fleck(klecks(z, x, y, r, { n: 13, wild: 0.6 }), "#B98474", 1, 2) }
        l.strich([[-3.4, 10.4], [-1.4, 9.4], [0.6, 10.2]], 7, { farbe: "#7A2F2A" })
        const f = K.an("kopf"), q = K.k ? 1.62 : 1.42, s = a => a.map(p => p.map(v => v * q)); for (let i = 0; i < 3; i++) f.strich(s([[-6.6 + i * 1.2, 0.0 + i * 0.35], [-6.3 + i * 1.2, -0.7 + i * 0.2], [-6.7 + i * 1.25, -1.6]]), 3)
        // Scar over the eye down to the lip, fold under the eye
        f.strich(s([[-0.4, 4.6], [-1.5, 3.3]]), 11, { farbe: "#4A2F2D" }); f.strich(s([[-0.4, 4.6], [-1.5, 3.3]]), 6, { farbe: "#E3AE96" }); f.strich(s([[-2.5, 0.6], [-3.2, -0.6], [-3.0, -1.8]]), 11, { farbe: "#4A2F2D" }); f.strich(s([[-2.5, 0.6], [-3.2, -0.6], [-3.0, -1.8]]), 6, { farbe: "#E3AE96" }); f.strich(s([[-0.6, 1.4], [-1.6, 0.9], [-2.9, 1.0]]), 4)
    },
    davor: K => {
        const f = { hell: "#DDBE97", dunkel: "#2E2224" }, m = K.k ? 0.4 : 1, q = K.k ? 1.62 : 1.42
        K.dazu(zotteln(K, "leib", 130 * m, (x, y) => [0.8, x < 0 ? 0.8 : 0.4], { ...f, lang: 2.3, saat: 4, wo: (x, y) => y > 7 ? 1 : 0.02, rand: 0.6 }), zotteln(K, "leib", 90 * m, (x, y) => [0.5, -1], { ...f, lang: 1.6, saat: 9, wo: (x, y) => y < -1 && y > -18 ? 0.7 : 0.12, rand: 0.5 }), zotteln(K, "schwanz", 40 * m, () => [0.7, 0.6], { ...f, lang: 2.4, saat: 6, rand: 0.8 }), zotteln(K, "brust", 40 * m, () => [-0.1, -1], { hell: "#F4E9D0", dunkel: "#5E4E40", lang: 1.8, saat: 7, rand: 0.5 }), zotteln(K, "kopf", 20 * m, () => [1, 0.5], { ...f, lang: 1.2, saat: 8, wo: x => x > 0 ? 1 : 0 }))
        K.dazu(glut(K, [-2.4, 2.05, 3.0].map(v => v * q), K.k ? 1.35 : 0.95, { raum: K.raum("kopf"), strahlen: K.k ? 0 : 8, farbe: "#F0A32E" }))
        // Drool
        const R = K.raum("kopf"); if (!K.k) for (const [x, y, z, l] of [[-9.0, -8.6, 0.8, 2.2], [-6.5, -10.2, 1.9, 1.3]]) { const [a, b] = K.P([x, y, z].map(v => v * q), R), L = l * K.s; K.dazu(`<path d="M${a - 4} ${b}Q${a - 2} ${b + L * 0.6} ${a - 5} ${b + L}Q${a} ${b + L + 9} ${a + 4} ${b + L}Q${a + 2} ${b + L * 0.6} ${a + 4} ${b}Z" fill="#E9EFE4" stroke="${F.tinte}" stroke-width="2.4"/>`) }
    }
}

// ---------------------------------------------------------------- Father Bark: half boar, half tree
const kraehe = (p, gier, g, flug = 0) => { const R = raum({ gier, roll: flug ? 10 : 0, nach: p }), s = f => setze(mass(f, g), R); return { leib: s(weich(0.5, ei([0, 0, 0], [2.6, 1.5, 1.4]), kugel(-2.4, 1.5, 0, 1.15), stab([2, -0.2, 0], [5.4, -1.2, 0], 0.9, 0.5), ...(flug ? seiten(q => lappen([[-1.6, 0], [1.8, 0], [3.4, 3.4], [2.2, 7.4], [0.6, 4.6], [-1, 6.6], [-1.4, 3]], () => 0, 0.2) && setze(brett([[-1.4, 0], [2, 0], [3.4, 3.4], [1.6, 7.6], [0.2, 5.2], [-1.2, 6.8]], 0.2, 0.05), raum({ nick: q * 58, nach: [0, 0.6, q * 0.8] }))) : [ei([0.6, 0.3, 1.0], [2.8, 1.2, 0.6]), ei([0.6, 0.3, -1.0], [2.8, 1.2, 0.6])]))), schnabel: s(vereint(dorn([-3.2, 1.5, 0], [-5.4, 1.0, 0], 0.5), ...(flug ? [] : seiten(q => stab([0, -1.2, q * 0.5], [0, -2.6, q * 0.5], 0.2))))) } }
WILD.b_borke = {
    stoffe: {
        fell: stoff("#87694F", { webung: webe((x, y, z) => y * 0.8 + x * 0.5 + z * 0.3, 1.4, 0.13), hell: "#B8946E", dunkel: "#5B4336", tief: "#382A27", schatten: 0.42, strich: strichfeld(0.6, 0.9, 0.3, 0.62), strichab: 0.42 }), rinde: stoff("#9C8B70", { webung: webe((x, y, z) => x * 0.8 + z * 0.6 + y * 0.12, 1.3, 0.16), hell: "#CDBD9A", dunkel: "#6B5B48", tief: "#3E332B", strich: strichfeld(0.9, 0.18, 0.5, 0.6), strichab: 0.5, kreuz: null }), ruessel: stoff("#B27E6A", { strich: null, dunkel: "#7F4F45" }), hauer: stoff("#EADAB2", { dunkel: "#B79B6C", strich: strichfeld(0.4, 1, 0.3, 0.6), strichab: 0.4, kreuz: null }), huf: stoff("#4C423A", { hell: "#8B7D6C", strich: null }), auge: LICHT("#E9A13A", "#FFE79A"),
        krone: stoff("#6C8038", { hell: "#A9B85C", dunkel: "#46562A", tief: "#2A351F", strichab: 0.42 }), kraehe: stoff("#3B3B44", { hell: "#7A7F90", dunkel: "#27272E", tief: "#1B1B20", strich: null, kreuz: null }), schnabel: stoff("#C9A65A", { strich: null }), hoehle: stoff("#2B251F", { strich: null, kreuz: null }), pilz: stoff("#D8A35C", { hell: "#F0CF92", strich: null })
    },
    bau: ({ k, z }) => {
        const Hk = raum({ gier: 6, roll: k ? 8 : 10, nach: k ? [-15.4, -5.6, 1.4] : [-15.6, -6.4, 1.4] }), g = k ? 1.24 : 1.1, T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.18, e: 0.05, sprung: 0.6 }, m))
        const leib = weich(3.2, ei([-6, -3, 0], [10.4, 9.0, 8]), ei([5, -4.4, 0], [10, 7.6, 7.4]), ei([12.6, -4, 0], [6.8, 7, 6.6]), stab([-10, -3, 0], [-15.4, -5.4, 0.8], 6.6, 4.8)), vor = (z0, p) => glied([[-8, -7, z0 * 0.75, 4.6], ...p.map(q => [q[0], q[1], z0, q[2]])], 1), hin = (z0, p) => glied([[12, -6, z0 * 0.75, 5], ...p.map(q => [q[0], q[1], z0, q[2]])], 1.1)
        const beine = [vor(5.2, [[-8, -13.6, 2.9], [-10, -18.4, 1.6], [-9.8, -22.6, 1.3]]), vor(-5.2, [[-12.4, -13, 2.9], [-17, -17.6, 1.6], [-17.4, -22.6, 1.3]]), hin(5.4, [[9.6, -13.2, 3], [14.4, -18, 1.6], [13.2, -22.6, 1.35]]), hin(-5.2, [[14.6, -13.2, 3], [20, -18, 1.6], [19.4, -22.6, 1.35]])]
        // Trunk grows out of the back, roots clutch the body
        const stamm = weich(1.8, glied([[1, -0.6, 0, 7.4], [1.6, 6, -0.4, 5.0], [0.4, 13, -1, 4.2], [1.6, 18.6, -1.6, 3.8]], 2), glied([[1, 16, -1, 3.2], [-6, 21.6, 1, 2.2], [-12.4, 24.6, 2, 1.3], [-17, 24, 3, 0.5]], 1), glied([[2, 17, -1.4, 3.2], [8.6, 22, -2, 2.2], [15.6, 23.4, -1.4, 1.4], [21, 26.4, -1, 0.5]], 1), glied([[1.6, 18, -1.6, 3.2], [1.4, 25, -3, 2.0], [-1.4, 31, -4, 0.7]], 1), glied([[-1, 11, 2, 1.7], [-6.4, 13.4, 5, 1.2], [-11.4, 12.2, 7, 0.4]], 0.8))
        const wurzel = weich(0.8, ...[[[-3, 2, 5], [-6.4, -1, 8], [-7, -6.4, 8.6], [-5, -11.4, 8]], [[1.4, 1.4, 6.4], [1.6, -3.4, 8.2], [3.6, -8.4, 7.8], [2, -13, 7.6]], [[5.4, 2, 5], [9.4, -1.6, 7.4], [10, -6.8, 7.6], [13, -10.6, 6.4]], [[-4.6, 3.6, 2.4], [-11, 1.6, 4.4], [-14, -1, 5.4], [-16.6, -1.6, 4]], [[7, 1.6, 1], [13.4, 1.4, 3], [18, -2, 3.4], [19.6, -7, 2.6]], [[-2, 0, 6.6], [-2.6, -5, 8.6], [-1, -10, 8.6], [-3, -15, 7]]].map(p => horn(p.map((q, i) => [...q, [1.9, 1.35, 1.0, 0.25][i]]), 5)))
        const loch = ei([0.8, 11.4, 3.6], [2.0, 2.9, 2]), krone = [[-13.4, 26, 2, 5.4], [-6, 30.4, -1, 5.6], [2, 33.4, -3, 5.4], [9.6, 29.6, -3, 5.6], [17, 28, -1.6, 5.4], [-19, 22.6, 3, 3.6], [22.4, 23.6, 0, 3.6], [1.4, 27.4, -4, 5]].map(([x, y, w, r]) => ei([x, y, w], [r * 1.15, r * 0.82, r]))
        const schaedel = weich(1.6, ei([-0.5, 1.2, 0], [5.4, 5.0, 4.6]), glied([[-3, -0.6, 0, 3.7], [-7.5, -2.6, 0, 2.8], [-11.6, -4.2, 0, 2.2]], 1.4), stab([-0.6, -2.8, 0], [-9, -5.8, 0], 2.6, 1.6), ...seiten(s => stab([-3.4, 2.2, s * 2.4], [0.4, 3.6, s * 3.2], 1.1, 1.2)))
        const stirn = schnitt(0.3, beule(dick(schaedel, 0.8), schollen(9, [0.32, 0.25, 0.4], 0.32, 1), 2.2), (x, y, w) => (0.6 + 0.32 * x + 0.5 * sin(w * 2 + x) - y) * 0.7, x => (-8.6 - x) * 0.9), v = k ? [kraehe([14, 7.4, 1], 165, 1.6)] : [kraehe([-21, 28.4, 3], 20, 0.95), kraehe([24.4, 29.4, 0], 170, 0.95), kraehe([-9.4, 14.6, 7.2], 10, 0.9), kraehe([25, 13.6, 4], 30, 0.85, 1)]
        return {
            boden: -25.2, blick: { gier: k ? 36 : 32, nick: k ? 13 : 5 }, rand: k ? [16, 18, 16, 26] : [18, 18, 18, 30],
            teile: [
                teil("leib", "fell", weich(1.4, leib, ...beine), undefined, { e: 0.08, fein: 0.32 }), teil("hufe", "huf", vereint(...[[-10.2, -23.8, 5.2], [-17.8, -23.8, -5.2], [13, -23.8, 5.4], [19.2, -23.8, -5.2]].map(h => huf(h, 0.95))), undefined, { fein: 0.22 }),
                teil("stamm", "rinde", ohne(0.5, beule(stamm, (x, y, w) => buendel((a, b, c) => Math.atan2(c + 1, a - 1) * 4.2 + b * 0.12, 1, 0.55)(x, y, w), 1.4), loch), undefined, { fein: 0.3, e: 0.07, kasten: undefined }), teil("loch", "hoehle", schnitt(0.2, dick(loch, 0.5), dick(stamm, -0.5)), undefined, { fein: 0.22 }), teil("wurzeln", "rinde", wurzel, undefined, { fein: 0.24, e: 0.05 }), teil("krone", "krone", beule(weich(1.6, ...krone), (x, y, w) => 0.9 * kraus(4, 0.5, 1)(x, y, w) + 0.4 * kraus(8, 1.1, 1)(x, y, w), 2), undefined, { fein: 0.4, e: 0.1, sprung: 1 }),
                T("kopf", "fell", schaedel), T("stirn", "rinde", stirn, { sprung: 0.4 }), T("ruessel", "ruessel", ohne(0.25, walze([-11.4, -4.1, 0], [-13.2, -4.7, 0], 2.4, 0.5), ...seiten(s => ei([-13.3, -4.5, s * 0.9], [0.7, 0.6, 0.45])))), T("ohren", "fell", ohne(0.25, vereint(...seiten(s => schlauch([[1.2, 4.4, s * 3.6, 1.4], [2.2, 6.4, s * 5.2, 1.4], [3.8, 8.0, s * 6.4, 0.15]]))), ...seiten(s => ei([1.4, 6.4, s * 6.2], [0.9, 1.9, 0.9])))),
                T("hauer", "hauer", vereint(...seiten(s => horn([[-6.4, -5.0, s * 2.0, 1.3], [-8.6, -5.6, s * 4.4, 1.3], [-11.0, -3.4, s * 6.4, 1.15], [-12.4, 1.0, s * 6.8, 0.85], [-11.4, 5.4, s * 5.6, 0.1]])), ...seiten(s => horn([[-9.4, -4.0, s * 1.7, 0.9], [-11.2, -3.0, s * 3.4, 0.8], [-12.4, -0.2, s * 3.8, 0.1]])))), T("augen", "auge", vereint(...seiten(s => kugel(-3.3, 1.0, s * 3.6, 0.8))), { fein: 0.12 }),
                teil("pilze", "pilz", vereint(...[[-3.4, 7.4, 3.6], [-3, 9.4, 3.2], [5.4, 8.4, 3.4], [4.8, 5.6, 4.6]].map(([a, b, c]) => schnitt(0.2, ei([a, b, c], [1.9, 1.0, 1.9]), halb([0, b - 0.25, 0], [0, -1, 0])))), undefined, { fein: 0.2 }), teil("kraehen", "kraehe", vereint(...v.map(q => q.leib)), undefined, { fein: 0.16, e: 0.04 }), teil("schnaebel", "schnabel", vereint(...v.map(q => q.schnabel)), undefined, { fein: 0.12, kontur: 0.7 })
            ].map(t => t && (t.name === "krone" || t.name === "stamm" || t.name === "kraehen" || t.name === "schnaebel") ? Object.assign(t, { kasten: undefined }) : t)
        }
    },
    malt: K => { const f = K.an("kopf"), q = K.k ? 1.24 : 1.1; for (let i = 0; i < 3; i++) f.strich([[(-9.4 + i * 1.5) * q, (-1.6 + i * 0.6) * q], [(-9 + i * 1.5) * q, (-2.8 + i * 0.5) * q], [(-9.4 + i * 1.6) * q, -4 * q]], 3); f.strich([[-5.4 * q, -4.6 * q], [-2.4 * q, -4.2 * q], [0.4 * q, -2.6 * q]], 5) },
    davor: K => {
        const f = { hell: "#D2AE84", dunkel: "#33261E" }, m = K.k ? 0.45 : 1, farben = ["#66783A", "#8A9A4A", "#B9C26C", "#3F4E27"], q = K.k ? 1.24 : 1.1
        K.dazu(zotteln(K, "leib", 120 * m, () => [0.7, -0.9], { ...f, lang: 1.9, saat: 4, wo: (x, y) => y < 1 && y > -20 ? 1 : 0.1, rand: 0.5 }), zotteln(K, "kopf", 40 * m, () => [1, -0.3], { ...f, lang: 1.4, saat: 8, wo: x => x > -5 ? 1 : 0.05 }))
        K.dazu(laub(K, "krone", K.k ? 60 : 300, { farben, gross: K.k ? 2.0 : 1.35, saat: 5, rand: 0.42 }), laub(K, ["stamm", "wurzeln"], K.k ? 8 : 44, { farben, gross: 0.85, saat: 6, rand: 0.3 }))
        K.dazu(...seiten(s => glut(K, [-3.9 * q, 1.0 * q, s * 4.15 * q], K.k ? 1.05 : 0.8, { raum: K.raum("kopf"), strahlen: K.k ? 0 : 6 }))); K.dazu(glut(K, [0.2, 12, 3.4], K.k ? 0.8 : 0.5, { strahlen: 0, spiel: 5 }), glut(K, [1.8, 12, 3.4], K.k ? 0.8 : 0.5, { strahlen: 0, spiel: 5 }))
        if (!K.k) for (let i = 0; i < 14; i++) { const x = (0.1 + K.z() * 0.8) * K.W, y = (0.25 + K.z() * 0.6) * K.W; K.hinter(`<path d="M${x.toFixed(0)} ${y.toFixed(0)}q9 -9 17 -1q-8 9 -17 1z" fill="${farben[i % 3]}" stroke="${F.tinte}" stroke-width="2"/>`) }
    }
}
