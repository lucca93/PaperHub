// Gloves. They follow the hand of the base figure (handform) and lie with the cuff over the sleeve.
import * as B from "./figurbau.mjs"
import { ST, aufsatz } from "./figurzeug.mjs"
const { F, HAND, S, armachse, armring, armstelle, beule, dorn, entlang, fingerspitze, halb, handform, handpunkt, kn, kugel, metall, minus, mitte, ohne, quader, raumauf, reif, riemen, ringe, schlauch, schnitt, setze, stab, stoff, strichfeld, teil, trichter, vereint, walze, weich, zotteln } = B

const s = i => i ? 1 : -1, zwei = fn => [fn(0), fn(1)]
// Sleeve as a ghost: the cuff runs around behind it
const AERMEL = () => [0, 1].map(i => teil("ae" + i, "geist", stab(armstelle(i, 1.2), armstelle(i, 1.94), 1.75, 1.35)))
// Cuff from the wrist (t1) up the forearm to t0, open at the top
const stulpe = (i, t0, r0, r1 = 1.75, t1 = 1.97) => schnitt(0.12, stab(armstelle(i, t1), armstelle(i, t0), r1, r0), halb(armstelle(i, t0), minus(armstelle(i, 1.0), armstelle(i, 1.9))))
// Space on the back of the hand: x towards the thumb, y towards the wrist, z towards the viewer
const ruecken = (i, a, b, c = 1.25) => { const o = handpunkt(i, a, b, c), u = HAND[i].hin.map(v => -v), R = raumauf(o, minus(handpunkt(i, a, b, c + 1), o)); return R }
const quer = (i, f, a, halbe, d = 0.22, neig = 0) => riemen(f, handpunkt(i, a, 0), HAND[i].hin.map((v, k) => v + [neig * s(i), 0, 0][k]), halbe, d)

export const HANDSCHUHE = {
    // Knitted, the fingers are missing from the middle
    h_fingerlos: {
        z: 50, stoffe: { wolle: stoff("#A8503A", { hell: "#D6896A", dunkel: "#74342A", strich: strichfeld(1, 0.12, 0, 0.34), strichab: 1.1, w: [0.9, 1.9], kreuz: null }), rand: stoff("#D9B878", { hell: "#F0DAA6", dunkel: "#A58450" }) },
        bau: () => ({ geist: AERMEL(), teile: [
            teil("wolle", "wolle", vereint(...zwei(i => beule(handform(i, 0.24, { finger: 0.4 }), kn(7 + i, 0.9, 0.12), 0.8))), undefined, { fein: 0.14, e: 0.05 }),
            teil("rand", "rand", vereint(...zwei(i => ringe(stulpe(i, 1.74, 2.1, 1.62), armachse(i, 1.5), 0.62, 0.16))), undefined, { fein: 0.12, e: 0.04 })] }),
        malt: K => { const w = K.an("wolle"); for (const i of [0, 1]) for (const a of [1.5, 2.6]) w.strich([-2.0, -0.9, 0.4, 1.7].map(b => handpunkt(i, a, b, 1.4)), 4.6, { farbe: "#E3C083", an: 0.8, ab: 0.8 }); w.naht([[-0.9, 0.2], [0.6, 0.5]].map(([b, a]) => handpunkt(0, a, b, 1.5)), { farbe: "#6F8B96", w: 3 }) }
    },
    // Soft leather, wrapped with thin rope
    h_laeufer: {
        z: 50, stoffe: { leder: ST.lederhell, seil: ST.seil, moos: ST.moos },
        bau: () => { const f = zwei(i => handform(i, 0.2)); return { geist: AERMEL(), teile: [
            teil("leder", "leder", vereint(...f), undefined, { fein: 0.14, e: 0.05 }),
            teil("stulpe", "moos", vereint(...zwei(i => stulpe(i, 1.7, 2.25, 1.75))), undefined, { fein: 0.14, e: 0.05 }),
            teil("seil", "seil", vereint(...zwei(i => vereint(...[0.7, 1.35, 2.0, 2.65].map((a, k) => quer(i, f[i], a, 0.17, 0.2, k % 2 ? 0.16 : -0.1)), ...[1.74, 1.81, 1.88, 1.95].map(t => armring(i, t, 2.32 - (t - 1.7) * 1.5, 0.19, 0.2))))), undefined, { fein: 0.1, e: 0.03 })] } },
        malt: K => { const l = K.an("leder"); for (const i of [0, 1]) for (const k of [0, 1, 2, 3]) { const p = fingerspitze(i, k, 0.55); l.strich([[p[0] - 0.5, p[1] + 0.05, p[2] + 0.6], [p[0] + 0.5, p[1], p[2] + 0.6]], 2.6) } }
    },
    // Long rubber gloves with rolled rim
    h_strahlen: {
        z: 50, stoffe: { gummi: stoff("#C4583A", { hell: "#EE9A76", dunkel: "#8A3626", tief: "#56221C", glanz: 0.42 }), rand: stoff("#E0B53C", { hell: "#FBE493", glanz: 0.5, strich: null }) },
        bau: () => ({ geist: AERMEL(), teile: [
            teil("gummi", "gummi", vereint(...zwei(i => weich(0.6, handform(i, 0.3), beule(stulpe(i, 1.42, 2.85, 1.7), kn(13 + i, 0.55, 0.32), 1)))), undefined, { fein: 0.16, e: 0.05 }),
            teil("rand", "rand", vereint(...zwei(i => armring(i, 1.44, 2.72, 0.32, 0.42))), undefined, { fein: 0.12, e: 0.04 })] }),
        malt: K => { const g = K.an("gummi"); for (const i of [0, 1]) { for (const a of [0.3, 0.75, 1.2]) g.strich([-1.7, 0, 1.7].map(b => handpunkt(i, a, b, 1.6)), 2.4, { farbe: "#6E2A1E" }); const p = armstelle(i, 1.62); g.fleck([[p[0] - 1.5, p[1] + 0.9], [p[0] - 0.9, p[1] + 0.9], [p[0] - 0.9, p[1] - 0.8], [p[0] - 1.4, p[1] - 0.7]], "#FFD9BE", 0.9) } }
    },
    // Heavy leather gloves, a horseshoe magnet on the back, screws hang from it
    h_mech: {
        z: 50, stoffe: { leder: stoff("#A4662F", { hell: "#D69B5A", dunkel: "#6F4220" }), blau: ST.blau, magnet: stoff("#C23A28", { hell: "#EC8A6A", dunkel: "#8A241C", glanz: 0.5 }), pol: ST.blank, schraube: metall("#B4BEBC", { hell: "#F0F3EC" }) },
        bau: () => { const M = zwei(i => ruecken(i, 2.2, 0.1, 1.2)), m = i => setze(ohne(0, schnitt(0.1, reif([0, 0.15, 0], [0, 0, 1], 0.95, 0.42, 0.36), halb([0, 0, 0], [0, -1, 0])), quader([0, -9, 0], [0.4, 0.4, 0.4])), M[i]), pol = i => setze(vereint(quader([-0.95, -0.55, 0], [0.4, 0.62, 0.38], 0.08), quader([0.95, -0.55, 0], [0.4, 0.62, 0.38], 0.08)), M[i]); return { geist: AERMEL(), teile: [
            teil("leder", "leder", vereint(...zwei(i => handform(i, 0.32))), undefined, { fein: 0.14, e: 0.05 }),
            teil("stulpe", "blau", vereint(...zwei(i => weich(0.3, stulpe(i, 1.6, 2.5, 1.85), armring(i, 1.62, 2.4, 0.3, 0.5)))), undefined, { fein: 0.14, e: 0.05 }),
            teil("magnet", "magnet", vereint(m(0), m(1)), undefined, { fein: 0.08, e: 0.03 }), teil("pol", "pol", vereint(pol(0), pol(1)), undefined, { fein: 0.08, e: 0.03 }),
            teil("schraube", "schraube", vereint(...zwei(i => setze(vereint(walze([-0.8, -1.2, 0.1], [-1.5, -2.5, 0.3], 0.15), walze([-0.72, -1.05, 0.1], [-0.9, -1.4, 0.15], 0.34), walze([0.7, -1.2, 0.2], [0.5, -2.6, 0.4], 0.13), walze([0.72, -1.05, 0.2], [0.68, -1.4, 0.2], 0.32), reif([1.35, -1.5, 0.2], [0.3, 0, 1], 0.32, 0.15)), M[i]))), undefined, { fein: 0.07, e: 0.03 })] } },
        malt: K => { const b = K.an("stulpe"), l = K.an("leder"); for (const i of [0, 1]) { const p = armstelle(i, 1.78); b.naht([[p[0] - 2, p[1] + 0.1], [p[0], p[1] - 0.3], [p[0] + 2, p[1] + 0.1]], { farbe: "#E8C98A" }); for (const k of [0, 1, 2, 3]) { const q = fingerspitze(i, k, 0.75); l.fleck([[q[0] - 0.42, q[1] + 0.3, q[2] + 0.7], [q[0] + 0.42, q[1] + 0.3, q[2] + 0.7], [q[0] + 0.4, q[1] - 0.6, q[2] + 0.6], [q[0] - 0.4, q[1] - 0.6, q[2] + 0.6]], "#6F4220", 1, 1) } } }
    },
    // Steel in lames, wide cuff
    h_wacht: {
        z: 50, stoffe: { leder: stoff("#5C6C7A", { hell: "#94A6B0", dunkel: "#3E4B57" }), stahl: ST.stahl, blank: metall("#9FABAC", { hell: "#E3E9E4", rost: 1 }) },
        bau: () => { const f = zwei(i => handform(i, 0.24)), O = (i, k, t) => fingerspitze(i, k, t), glied = i => vereint(...[0, 1, 2, 3].flatMap(k => [[0.05, 0.38], [0.5, 0.74], [0.84, 0.98]].map(([a, b], j) => { const vor = p => [p[0], p[1], p[2] + 0.3]; return stab(vor(O(i, k, a)), vor(O(i, k, b)), 0.66 - j * 0.06, 0.62 - j * 0.08) }))); return { geist: AERMEL(), teile: [
            teil("leder", "leder", vereint(...f), undefined, { fein: 0.14, e: 0.05 }),
            teil("finger", "blank", vereint(glied(0), glied(1)), undefined, { fein: 0.1, e: 0.04, sprung: 0.25 }),
            ...zwei(i => [0, 1, 2].map(k => teil("lame" + i + k, k % 2 ? "blank" : "stahl", schnitt(0.1, quer(i, f[i], 0.55 + k * 0.86, 0.5, 0.42 - k * 0.05), (x, y, z) => handpunkt(i, 1, 0, -0.2)[2] - z), undefined, { fein: 0.1, e: 0.04 }))),
            teil("stulpe", "stahl", vereint(...zwei(i => trichter(armstelle(i, 1.98), armstelle(i, 1.42), 1.75, 3.1, 0.26))), undefined, { fein: 0.13, e: 0.04 }), teil("ring", "blank", vereint(...zwei(i => vereint(armring(i, 1.44, 3.05, 0.26, 0.32), armring(i, 1.94, 1.95, 0.24, 0.34)))), undefined, { fein: 0.1, e: 0.04 })] } },
        malt: K => { const g = K.an("stulpe"); for (const i of [0, 1]) { const p = armstelle(i, 1.62), q = armstelle(i, 1.86); g.strich([[p[0], p[1] + 0.8], [q[0], q[1]]], 2.6, { o: 0.8 }).nieten([[p[0] - 1.7, p[1] + 0.5], [p[0] + 1.7, p[1] + 0.5], [q[0] - 1.1, q[1] - 0.1], [q[0] + 1.1, q[1] - 0.1]], 0.24) } }
    },
    // Fur and leather, real claws on the fingers
    h_keiler: {
        z: 50, stoffe: { leder: stoff("#7B5A40", { hell: "#A98560", dunkel: "#533B2B" }), fell: ST.fell, kralle: ST.knochen, sehne: ST.sehne },
        bau: () => { const f = zwei(i => handform(i, 0.26, { finger: 0.92 })); return { geist: AERMEL(), teile: [
            teil("leder", "leder", vereint(...f), undefined, { fein: 0.14, e: 0.05 }),
            teil("sehne", "sehne", vereint(...zwei(i => vereint(quer(i, f[i], 2.5, 0.12, 0.2, 0.25), quer(i, f[i], 1.7, 0.12, 0.2, -0.25), quer(i, f[i], 0.9, 0.12, 0.2, 0.25)))), undefined, { fein: 0.08, e: 0.03 }),
            teil("kralle", "kralle", vereint(...zwei(i => vereint(...[0, 1, 2, 3].map(k => { const p = fingerspitze(i, k, 0.72); return schlauch([[p[0], p[1], p[2] + 0.55, 0.52], [p[0] + s(i) * 0.08, p[1] - 1.3, p[2] + 0.85, 0.42], [p[0] - s(i) * 0.05, p[1] - 2.5, p[2] + 0.35, 0.22], [p[0] - s(i) * 0.3, p[1] - 3.3, p[2] - 0.4, 0.05]]) })))), undefined, { fein: 0.09, e: 0.03 }),
            teil("fell", "fell", vereint(...zwei(i => beule(weich(0.6, stulpe(i, 1.56, 2.55, 1.9), stab(handpunkt(i, 0.2, 0, 0.4), handpunkt(i, 1.0, 0, 0.7), 1.5, 1.0)), kn(61 + i, 0.6, 0.45), 1.1))), undefined, { fein: 0.16, e: 0.06 })] } },
        davor: K => { K.dazu(zotteln(K, "fell", 110, (x, y) => [x * 0.03, -1], { hell: "#BFA280", dunkel: "#2B211B", lang: 1.25, w: 2.8, saat: 12, rand: 0.4 })) }
    }
}
