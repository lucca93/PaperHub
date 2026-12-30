// Bosses without human form: Salt Widow, smelter, caretaker, needle heart.
import { F, form, zufall } from "./stift.mjs"
import { beule, bogen, dick, ei, halb, kugel, ohne, quader, raum, reif, schlauch, schnitt, stab, teil, vereint, walze, weich } from "./plastik.mjs"
import { kette, knitter, metall, stoff, strichfeld, trichter } from "./kopf.mjs"
import { dorn, eins, entlang, glied, glut, horn, klecks, mass, minus, mitte, plus, qualm, ringe, rock, schollen, seiten, setze, weit, wellrohr, zahnrad } from "./gegnerbau.mjs"
import { brett, raumauf, reifen } from "./gegner-ruest.mjs"
import { gestreift, LAMPE, nietkreis, traeger, WERK, zylinder } from "./gegner-maschinen.mjs"
import { kristall } from "./gegner-wild.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt, atan2 } = Math
export const BOSSE = {}

// ---------------------------------------------------------------- The Salt Widow
BOSSE.b_witwe = {
    stoffe: {
        chitin: stoff("#806370", { hell: "#BC9DA4", dunkel: "#57434F", tief: "#33272F", strich: strichfeld(0.5, 0.8, 0.4, 0.6), strichab: 0.38, glanz: 0.16 }), bein: stoff("#957580", { hell: "#CDADAE", dunkel: "#664E5A", tief: "#3B2E37", strichab: 0.38, glanz: 0.14 }), salz: stoff("#E3DCCB", { hell: "#FFFDF2", dunkel: "#AFA79C", tief: "#77717A", licht: 0.62, strich: strichfeld(0.7, 0.5, 0.4, 0.7), strichab: 0.36 }), kristall: stoff("#D5E3DF", { hell: "#FFFFFF", dunkel: "#8DA9AE", tief: "#5B7580", licht: 0.6, schatten: 0.4, strich: null, kreuz: null, glanz: 0.3 }), auge: LAMPE("#E2543A", "#FFD2B0"), gift: stoff("#E9A23C", { hell: "#FFE4A0", dunkel: "#A9642A", strich: null, glanz: 0.3 }), stachel: stoff("#3B2C33", { hell: "#9A8088", strich: null, glanz: 0.35 })
    },
    bau: ({ k }) => {
        const bein = (h, kn, f) => { const m = mitte(kn, f, 0.45); return weich(0.7, stab(h, mitte(h, kn, 0.5), 1.7, 1.45), stab(mitte(h, kn, 0.5), kn, 1.45, 1.25), kugel(...kn, 1.7), stab(kn, plus(m, [0, 0.6, 0]), 1.45, 1.05), kugel(...plus(m, [0, 0.6, 0]), 1.25), stab(plus(m, [0, 0.6, 0]), f, 0.95, 0.12)) }
        const B = [[[7, -3, 6], [17, 7.4, 12], [21.4, -15.4, 18]], [[8, -3, 2], [21, 9, 4.4], [27.6, -15.4, 6.4]], [[8, -3, -2], [20.6, 10, -5], [27, -15.4, -8]], [[7, -3, -6], [16, 11, -13], [21, -15.4, -20]]], beine = vereint(...B.flatMap(b => seiten(s => bein(...b.map(p => [s * p[0], p[1], p[2]])))))
        // Tail over the back to the front, stinger with venom sac
        const sw = k ? [[2, 6, -14, 4.6], [6, 14, -19, 4.0], [10, 22.6, -16, 3.5], [10.6, 27.4, -7, 3.1], [8, 26.6, 2.4, 2.8], [5, 22.4, 7.4, 2.4]] : [[2, 6, -14, 4.6], [7, 15, -20, 4.0], [11.4, 24.6, -17, 3.5], [12, 30.4, -8, 3.1], [9, 30, 2.4, 2.8], [5.4, 25.6, 8.4, 2.4]], n = sw.length - 1, bl = plus(sw[n].slice(0, 3), [-1.0, -3.6, 1.8]), schwanz = vereint(...bogen(sw, 2).map((p, i, a) => { const q = a[i + 1] || plus(p, [-0.6, -1.4, 0.8, 0]); return ei(mitte(p.slice(0, 3), q.slice(0, 3)), [p[3], p[3] * 0.98, p[3]]) }))
        const schere = s => { const e = [s * 15.4, -5.4, 14.4], R = entlang(e, plus(e, [s * (k ? 0.34 : 0.3), 0.8, 0.5]), [-s, 0.2, 0.3]), g = k ? 1.2 : 1.05, r = f => setze(mass(f, g), R); return { arm: weich(0.8, stab([s * 6, -4, 7], [s * 13.6, -0.4, 9.4], 1.8, 1.7), stab([s * 13.6, -0.4, 9.4], e, 1.8, 2.0)), hand: r(weich(0.9, ei([2.6, 0.2, 0], [4.0, 3.1, 2.6]), horn([[4.4, 1.6, 0, 1.9], [8.4, 3.2, 0.2, 1.35], [12.2, 1.6, 0.4, 0.12]], 5))), daumen: r(horn([[3.6, -1.8, 0, 1.6], [7.4, -3.6, 0.2, 1.15], [11.2, -1.4, 0.4, 0.1]], 5)) } }, sc = seiten(schere)
        const leib = weich(2.2, ei([0, 0.4, 2], [8.6, 5.8, 8.4]), ei([0, 1.4, 8.6], [5.4, 4.4, 4.6])), hinter = ei([1, 5.6, -11], [10.6, 9.4, 11]), kruste = schnitt(0.4, beule(weich(1.6, dick(leib, 0.7), dick(hinter, 0.8)), schollen(7, [0.26, 0.24, 0.26], 0.3, k ? 0.35 : 1.5), 2.4), (x, y, z) => ((k ? 2.4 : 3.6) + 1.6 * sin(x * 0.7 + z * 0.5) + 1.0 * sin(x * 1.7 + 2) - y) * 0.7)
        const kr = [[-4, 12, -8, -8, 20, -7, 2.4], [0.6, 13, -6, 1, 23, -3, 2.8], [-8, 9.6, -10, -14.6, 15.4, -10, 1.9], [-3, 13, -13, -6, 21, -17, 2.0], [5, 13, -11, 7, 18.4, -9, 1.7], [-6.4, 6, -2, -10.4, 11.4, 1, 1.6], [4, 7.4, 0, 6.8, 12.4, 2.6, 1.6], [8.6, 9, -8, 13.6, 14.4, -5, 1.7], [-1.4, 6.4, 3.4, -2.6, 11, 5.4, 1.4]].filter((_, i) => !k || i < 4 || i === 7).map(([a, b, c, d, e, f, r]) => kristall([a, b, c], [d, e, f], k ? r * 1.35 : r))
        const augen = [[-1.9, 2.8, 12.6, 1.15], [1.9, 2.8, 12.6, 1.15], [-4.0, 3.2, 11, 0.8], [4.0, 3.2, 11, 0.8], [-1.0, 4.9, 11.6, 0.65], [1.0, 4.9, 11.6, 0.65]]
        return {
            augen, bl, boden: -16.2, blick: { gier: k ? -20 : -26, nick: k ? 18 : 9 }, rand: k ? [20, 18, 20, 30] : [18, 20, 18, 30],
            teile: [
                teil("beine", "bein", beine, undefined, { fein: 0.24, e: 0.05 }), teil("beinsalz", "salz", vereint(...B.flatMap(b => seiten(s => beule(ei([s * b[1][0], b[1][1] + 0.9, b[1][2]], [2.3, 1.7, 2.3]), schollen(4, [0.5, 0.5, 0.5], 0.3, 0.7), 1)))), undefined, { fein: 0.2 }), teil("leib", "chitin", leib, undefined, { fein: 0.26 }), teil("hinter", "chitin", hinter, undefined, { fein: 0.3 }), teil("kruste", "salz", kruste, undefined, { fein: 0.3, e: 0.06, sprung: 0.6 }), teil("kristalle", "kristall", vereint(...kr), undefined, { fein: 0.18, e: 0.04, sprung: 0.4 }),
                teil("schwanz", "chitin", schwanz, undefined, { fein: 0.26, e: 0.06, sprung: 0.4 }), teil("schwanzsalz", "salz", vereint(...sw.slice(1).map((p, i) => beule(ei([p[0] + 0.6, p[1] + p[3] * 0.62, p[2] - 0.8], [p[3] * 0.72, p[3] * 0.5, p[3] * 0.8]), schollen(6, [0.5, 0.5, 0.5], 0.3, 0.8), 1.2))), undefined, { fein: 0.2 }),
                teil("giftblase", "gift", ei(bl, [2.7, 3.0, 2.8]), undefined, { fein: 0.2 }), teil("stachel", "stachel", horn([[...plus(bl, [-0.4, -1.8, 1.4]), 1.2], [...plus(bl, [-0.8, -4.2, 3.2]), 0.85], [...plus(bl, [-0.6, -7.6, 3.4]), 0.08]], 5), undefined, { fein: 0.15 }),
                teil("scherenarm", "bein", vereint(...sc.map(s => s.arm)), undefined, { fein: 0.22 }), teil("scheren", "chitin", vereint(...sc.map(s => s.hand)), undefined, { fein: 0.22 }), teil("daumen", "chitin", vereint(...sc.map(s => s.daumen)), undefined, { fein: 0.2 }), teil("scherensalz", "salz", vereint(...seiten(s => beule(ei([s * 13.8, 0.8, 10], [2.4, 1.6, 2.4]), schollen(5, [0.5, 0.5, 0.5], 0.3, 0.8), 1.2))), undefined, { fein: 0.2 }),
                teil("fuehler", "stachel", vereint(...seiten(s => horn([[s * 1.6, -1, 12.4, 1.2], [s * 2.0, -3.6, 14.6, 0.9], [s * 0.8, -6, 14.8, 0.08]], 4))), undefined, { fein: 0.15 }), teil("augen", "auge", vereint(...augen.map(([x, y, z, r]) => kugel(x, y, z, r))), undefined, { fein: 0.14 })
            ]
        }
    },
    malt: K => { const l = K.an("hinter"); l.strich([[-7, 2], [-5.4, -1], [-6, -3]], 4); const g = K.an("giftblase"), b = K.e.bl; g.strich([[b[0] - 1.6, b[1] + 1], [b[0] - 1.8, b[1] - 0.6]], 5, { farbe: "#FFF3C8" }) },
    davor: K => {
        for (const [x, y, z, r] of K.e.augen) K.dazu(glut(K, [x, y, z + r * 0.8], r * (K.k ? 0.95 : 0.85), { farbe: "#E2543A", kern: "#FFE3C8", strahlen: r > 1 && !K.k ? 6 : 0, spiel: 1.6 }))
        // Drop on the stinger, salt on the ground
        const [x, y] = K.P(plus(K.e.bl, [-0.6, -8.6, 3.4])), q = K.s * 0.7; K.dazu(`<path d="M${x} ${y - q}Q${x + q} ${y + q * 0.6} ${x} ${y + q * 1.4}Q${x - q} ${y + q * 0.6} ${x} ${y - q}Z" fill="#F2B545" stroke="${F.tinte}" stroke-width="${2.6 * K.dk}"/>`)
        for (let i = 0; i < (K.k ? 0 : 34); i++) { const [X, Y] = K.P([K.z.um(26), -16, K.z.um(20)]), r = K.s * (0.3 + K.z() * 0.6); K.hinter(`<path d="M${(X - r).toFixed(1)} ${Y.toFixed(1)}l${r * 0.8} ${-r}l${r} ${r * 0.5}l${-r * 0.5} ${r * 0.8}z" fill="#F4EFE0" stroke="${F.tinte}" stroke-width="${1.8 * K.dk}"/>`) }
    }
}

// ---------------------------------------------------------------- Smelter: furnace on legs, casting ladle, hammer arm
BOSSE.b_schmelz = {
    stoffe: { ...WERK, ofen: stoff("#8E6A58", { hell: "#C89E80", dunkel: "#5F443B", tief: "#38292A", rost: 2, strichab: 0.36, glanz: 0.1 }), arm: stoff("#C98B3C", { hell: "#EDBE78", dunkel: "#8E5C2A", tief: "#523721", rost: 2, strichab: 0.34 }), warn: stoff("#E3B24A", { hell: "#F6D88C", dunkel: "#AC7C32", rost: 1, muster: gestreift((x, y, z) => (x + y + z * 0.4) / 4.2, "#37322F") }), glut: LAMPE("#F5922E", "#FFEDA8"), metall: LAMPE("#FF9A2E", "#FFF0A8"), hammer: metall("#8B9494", { hell: "#CCD4CF", rost: 1, licht: 0.76 }) },
    bau: ({ k }) => {
        const L = k ? { s: [-12.4, 10.6, 0], e: [-19, 1.6, 6], h: [-18.4, -1.4, 15] } : { s: [-12.8, 11, 0], e: [-22, 3.4, 5], h: [-22.4, -1.0, 15] }, R = k ? { s: [12.4, 10.6, 0], e: [20.6, 14, 5], h: [19.4, 5.4, 13] } : { s: [12.8, 11, 0], e: [23, 15.4, 4], h: [23.4, 4.4, 13] }
        const kelle = plus(L.h, [-1, -2.6, 5.4]), kr = 6.6, ham = plus(R.h, [0, -7, 1.6]), beine = seiten(s => ({ h: [s * 6.4, -7.4, 0], kn: [s * 9.6, -14.6, 5], f: [s * 10.6, -24.6, 0.6] }))
        const giess = [[...plus(kelle, [-5.6, 1.6, 2.4]), 1.5], [...plus(kelle, [-7.8, -0.8, 3.4]), 1.3], [...plus(kelle, [-8.4, -9, 3.8]), 1.0], [...[kelle[0] - 8.5, -25.6, kelle[2] + 3.8], 1.3]]
        return {
            L, R, kelle, giess, boden: -27, blick: { gier: k ? -10 : -14, nick: k ? 17 : 7 }, rand: k ? [40, 16, 16, 20] : [64, 60, 20, 30],
            teile: [
                teil("ofen", "ofen", ohne(0.2, weich(1.4, walze([0, -7, 0], [0, 11, 0], 11.4, 1.6), ei([0, 12.4, 0], [10.4, 5.4, 10.4])), setze(quader([0, 0, 0], [5.4, 5.6, 6], 1.6), { nach: [0, 1.4, 10] })), undefined, { fein: 0.3, e: 0.06 }), teil("baender", "hammer", vereint(...[-6, 8.4].map(y => reif([0, y, 0], [0, 1, 0], 11.3, 0.5, 0.9)), nietkreis([0, 8.4, 0], [0, 1, 0], 11.9, 20, 0.45), nietkreis([0, -6, 0], [0, 1, 0], 11.9, 20, 0.45)), undefined, { fein: 0.2 }),
                teil("feuer", "glut", quader([0, 1.4, 6.6], [5.6, 5.8, 1.2], 0.4), undefined, { fein: 0.25 }), teil("rost", "innen", vereint(ohne(0.1, setze(quader([0, 0, 0], [6.8, 7, 1.2], 1.8), { nach: [0, 1.4, 10.4] }), setze(quader([0, 0, 0], [5.2, 5.4, 3], 1.4), { nach: [0, 1.4, 10.4] })), ...[-3.4, -1.15, 1.15, 3.4].map(x => stab([x, -4.4, 10.8], [x, 7.2, 10.8], 0.6)), stab([-5.6, 1.4, 11], [5.6, 1.4, 11], 0.6)), undefined, { fein: 0.18, e: 0.04 }),
                // Head with a viewing slit
                teil("kopf", "hammer", ohne(0.1, weich(0.6, schnitt(0.4, ei([0, 16.4, 1.6], [6, 6.4, 6.2]), halb([0, 15.4, 0], [0, -1, 0])), quader([0, 16, 2.6], [5.4, 2.2, 5.4], 0.9)), quader([0, 17.6, 8], [4.2, 0.95, 4])), undefined, { fein: 0.2 }), teil("blick", "glut", quader([0, 17.6, 4.6], [4.2, 1.1, 1], 0.2), undefined, { fein: 0.15 }), teil("kiefer", "innen", vereint(...[-3.4, -1.7, 0, 1.7, 3.4].map(x => quader([x, 14.6, 7.8], [0.55, 1.1, 0.7], 0.15))), undefined, { fein: 0.14 }),
                teil("schlote", "innen", vereint(...[[-6, 15, -5, 6.6], [6.4, 15, -5, 9.4]].flatMap(([x, y, z, h]) => [walze([x, y - 3, z], [x, y + h, z], 2.0, 0.3), reif([x, y + h, z], [0, 1, 0], 2.0, 0.5), reif([x, y + h * 0.4, z], [0, 1, 0], 2.0, 0.4)])), undefined, { fein: 0.22 }),
                teil("schultern", "hammer", vereint(...[L.s, R.s].map(p => weich(0.5, kugel(...p, 4.6), walze(plus(p, [-0.6, 0, -4.4]), plus(p, [0.6, 0, 4.8]), 2.6, 0.5)))), undefined, { fein: 0.22 }), teil("arme", "arm", vereint(traeger(L.s, L.e, 2.7, 2.2, 0.7), traeger(L.e, L.h, 2.3, 2.0, 0.6), traeger(R.s, R.e, 2.7, 2.2, 0.7), traeger(R.e, R.h, 2.5, 2.2, 0.6)), undefined, { fein: 0.22 }), teil("gelenke", "blech", vereint(...[L.e, R.e].map(p => walze(plus(p, [0, 0, -3]), plus(p, [0, 0, 3]), 3.1, 0.5)), walze(plus(L.h, [-2.2, 0, 0]), plus(L.h, [2.2, 0, 0]), 2.5, 0.4)), undefined, { fein: 0.2 }),
                (() => { const a = zylinder(plus(L.s, [-1, -4, 2]), plus(L.e, [1.4, -2.6, 1]), 1.2), b = zylinder(plus(R.s, [2, 4, 2]), plus(R.e, [-1, 2.6, 1]), 1.2); return [teil("rohre", "innen", vereint(a.rohr, b.rohr), undefined, { fein: 0.18 }), teil("stangen", "blank", vereint(a.stange, b.stange), undefined, { fein: 0.15 })] })(),
                // Casting ladle with molten metal
                teil("kelle", "hammer", weich(0.4, ohne(0.2, schnitt(0.3, ohne(0.2, ei(kelle, [kr, 6.4, kr]), ei(plus(kelle, [0, 0.4, 0]), [kr - 1.1, 5.4, kr - 1.1])), halb(plus(kelle, [0, 1.8, 0]), [-0.1, 1, 0.05])), ei(plus(kelle, [-6, 2, 2.4]), [2.4, 1.8, 1.8])), reif(plus(kelle, [0, 1.6, 0]), [-0.1, 1, 0.05], kr * 0.96, 0.7), schlauch([[...L.h, 1.5], [...plus(kelle, [0.6, 3.6, -5.4]), 1.3], [...plus(kelle, [0.4, 1.6, -6]), 1.3]])), undefined, { fein: 0.2 }), teil("schmelze", "metall", walze(plus(kelle, [0.1, 0, 0]), plus(kelle, [0, 1.1, 0]), kr * 0.86, 0.2), undefined, { fein: 0.2 }), teil("strahl", "metall", weich(0.8, schlauch(giess), schnitt(0.2, weich(1, ei([kelle[0] - 8.5, -26.4, kelle[2] + 3.8], [5.4, 1.3, 3.8]), ei([kelle[0] - 4.4, -26.6, kelle[2] + 5.4], [3, 0.9, 2.2])), halb([0, -26.8, 0], [0, -1, 0]))), undefined, { fein: 0.2, schatten: false }),
                // Hammer
                teil("hammer", "hammer", vereint(quader(ham, [6.4, 5.6, 6.4], 0.9), quader(plus(ham, [0, -5.4, 0]), [7.0, 1.4, 7.0], 0.5), walze(plus(ham, [0, 5, 0]), plus(R.h, [0, 1, 0]), 2.6, 0.4)), undefined, { fein: 0.22, e: 0.05 }), teil("hammerband", "warn", quader(plus(ham, [0, 1.2, 0]), [6.7, 1.9, 6.7], 0.7), undefined, { fein: 0.2 }),
                // Legs
                teil("huefte", "innen", quader([0, -8, 0], [9, 2.4, 5.4], 1), undefined, { fein: 0.25 }), teil("beine", "arm", vereint(...beine.map(b => vereint(traeger(b.h, b.kn, 3.0, 2.7, 0.7, [0, 0, 1]), traeger(b.kn, b.f, 2.8, 2.6, 0.7, [0, 0, 1])))), undefined, { fein: 0.24 }), teil("knie", "blech", vereint(...beine.map(b => walze(plus(b.kn, [-3.4, 0, 0]), plus(b.kn, [3.4, 0, 0]), 3.1, 0.5))), undefined, { fein: 0.2 }), teil("fuesse", "hammer", vereint(...beine.map(b => weich(0.5, quader(plus(b.f, [0, -1.2, 1.4]), [4.4, 1.4, 6.6], 0.6), quader(plus(b.f, [0, 0.4, 0]), [3.4, 1.6, 3.6], 0.8)))), undefined, { fein: 0.22 }),
                teil("schlaeuche", "gummi", vereint(wellrohr([[-10, 4, 6], [-14.6, -2, 9], [-17, -4, 9], [-19.4, -1.4, 10]], 1.1, { ab: 1.2 }), wellrohr([[9.6, 12.4, 4], [14, 19.4, 4], [20, 19.8, 5], [22, 15, 8]], 1.1, { ab: 1.2 })), undefined, { fein: 0.2 })
            ]
        }
    },
    malt: K => { const o = K.an("ofen"), z = K.z; for (const [x, y, r] of [[-8, 10, 1.6], [8.6, -2, 1.5], [-9, -3.4, 1.3]]) o.fleck(klecks(z, x, y, r, { n: 12, wild: 0.6 }), "#4A332D", 0.75, 2); o.strich([[-7.6, 6.4], [-9.4, 2]], 3.4); o.strich([[8.4, 5.4], [9.6, 1.4], [9.2, 0]], 3.4) },
    davor: K => {
        const q = K.s, z = K.z, P = p => K.P(p)
        // The glow behind the grate stays bright: tongues in a darker orange
        const f = K.an("feuer"); for (const [x, h] of [[-4, 4.4], [-2.2, 7], [0, 5.4], [2.2, 7.6], [4.2, 4.6]]) f.fleck([[x - 1.2, -4.4], [x - 0.8, h - 5], [x + 0.2, h - 2.4], [x + 0.9, h - 5], [x + 1.2, -4.4]], "#E9591F", 0.9, 2)
        // Splashes at the pour, sparks, smoke
        const g = K.e.giess, [x, y] = P(g[3].slice(0, 3)); for (let i = 0; i < (K.k ? 9 : 26); i++) { const a = -PI * z(), r = q * (4 + z() * 8), w = q * (0.25 + z() * 0.4); K.dazu(`<circle cx="${(x + cos(a) * r).toFixed(1)}" cy="${(y + sin(a) * r * 0.8).toFixed(1)}" r="${w.toFixed(1)}" fill="${i % 3 ? "#F58A2A" : "#FFD666"}" stroke="${F.tinte}" stroke-width="${1.6 * K.dk}"/>`) }
        if (!K.k) for (const [a, b] of [[-6, 22.6], [6.4, 25.4]]) { const [X, Y] = P([a, b, -5]); K.hinter(qualm(K, [[8.6, -4.6, 0.8], [6.8, -5.2, 1.4], [4.4, -4.6, 2.0], [5.4, -3.2, 1.3], [2.2, -3.2, 2.1], [0.6, -1.4, 1.6], [0, -0.2, 1.1]].map(([dx, dy, r]) => [X + dx * q, Y + dy * q, r * q]), { farben: ["#6F6862", "#9A9188", "#CBC2B4"], saat: a > 0 ? 4 : 9 })) }
        for (const s of [-1, 1]) K.dazu(glut(K, [s * 2.2, 17.6, 5.8], K.k ? 0.95 : 0.8, { farbe: "#FFD35A", kern: "#FFFFFF", strahlen: 0, spiel: 3, ring: 0 }))
    }
}

// ---------------------------------------------------------------- The caretaker: bunker machine in a smock. No face: a caged lamp burns under the cap, the lit key cabinet inside the open smock
BOSSE.b_hausm = {
    ruhe: 1,
    stoffe: {
        ...WERK, schrank: stoff("#7F9C8C", { hell: "#BCD3BE", dunkel: "#557163", tief: "#334640", rost: 1, strichab: 0.36, glanz: 0.1 }), kittel: stoff("#4F6F96", { hell: "#8BABC8", dunkel: "#36506F", tief: "#22324B", strichab: 0.4 }), muetze: stoff("#4F6F96", { hell: "#8BABC8", dunkel: "#36506F", tief: "#22324B" }), schirm: stoff("#35343A", { hell: "#9A9CA2", strich: null, glanz: 0.25 }),
        lampe: LAMPE("#FFD565", "#FFF7D2"), rueck: stoff("#F5C465", { hell: "#FFE9A8", dunkel: "#E0A045", licht: 0.6, schatten: 0.14, tiefab: 0, strich: null, kreuz: null }), eisen: stoff("#8A5F36", { hell: "#DDB26A", dunkel: "#5E4026", tief: "#3E2A1A", licht: 0.7, strich: null, kreuz: null }), rot: LAMPE("#E4422A", "#FFC29A"), gold: metall("#D9A33C", { hell: "#FBE093" }), mop: stoff("#DED3B8", { hell: "#FFF9E8", dunkel: "#A3967C", tief: "#6C6153", strich: strichfeld(1, 0.1, 0.4, 0.35), strichab: 0.6 }),
        eimer: stoff("#C2452F", { hell: "#EC8462", dunkel: "#842B22", rost: 1 }), lauge: LAMPE("#A6C62C", "#D8EE6C"), borste: stoff("#B8583A", { hell: "#E48C60", dunkel: "#7A3427", tief: "#4A2019", strich: null, kreuz: null }), warn: stoff("#E3B24A", { hell: "#F6D88C", dunkel: "#AC7C32", rost: 1, strichab: 0.3, muster: gestreift((x, y) => (x + y * 0.9) / 4.2, "#37322F") }), klinge: metall("#C9D0CC", { hell: "#FFFFFF", dunkel: "#7F8B8E" })
    },
    bau: ({ k }) => {
        const d = k ? 1.35 : 1, m3 = (a, b, t) => mitte(a, b, t)
        // Six arms: shoulder, elbow, hand
        const A = { bund: [[-9.6, 9.4, 0], [-19.4, 19.4, 1], [-24.4, 10.4, 8]], mop: [[9.6, 9.4, 0], [19, 18.6, 0], [23.4, 10.4, 7]], eimer: [[-10.4, 0, 2], [-19.4, -4.4, 6], [-19.4, -11, 11.6]], wischer: [[10.4, 0, 2], [20.4, -3.4, 5], [20, -9.6, 11.8]], greifL: [[-8.4, 5, 5], [-15.6, -2.6, 12], [-10.2, 4.6, 17]], greifR: [[8.4, 5, 5], [15.6, -2.6, 12], [10.4, 4.2, 17]] }, arme = Object.values(A).slice(0, k ? 4 : 6), hand = Object.fromEntries(Object.entries(A).map(([n, p]) => [n, p[2]]))
        const kolben = arme.map(([a, b, c]) => zylinder(plus(m3(a, b, 0.35), [0, -1.5, 0.6]), plus(m3(b, c, 0.45), [0, -0.9, 0.4]), 0.75 * d))
        // Three-fingered claw: p hand, u direction, q roughly across it
        const klaue = (p, u, q, g = 1, auf = 1) => { const a = eins(u), R = entlang(p, plus(p, a), q); return vereint(walze(R.hin([-0.6, 0, 0]), R.hin([1.4, 0, 0]), 1.6 * g, 0.3), ...[0.4, 2.5, 4.6].map(w => { const y = cos(w), z = sin(w), P = (x, r, s) => [...R.hin([x * g, y * r * g * auf, z * r * g * auf]), s * g]; return vereint(schlauch([P(0.8, 1.1, 0.8), P(2.8, 3.0, 0.72), P(5.0, 2.6, 0.6)], { je: 3 }), schlauch([P(5.0, 2.6, 0.62), P(6.8, 1.7, 0.4), P(8.0, 0.4, 0.06)], { je: 3 })) })) }
        const greif = (p, u) => klaue(p, u, [0, 0, 1], 0.72 * (k ? 1.2 : 1), 0.8)
        // Torso with a niche, hooks and keys inside
        const hull = weich(1, quader([0, -3, -1], [8.8, 11, 6.4], 1.2), quader([0, 8, -1.4], [9.6, 4.4, 7], 2)), nische = quader([0, -3.6, 6.4], [6.7, 8.0, 3.5], 0.3)
        const schl = (p, w, l, g, bart = 0) => { const R = raum({ roll: w, nick: -4, nach: p }); return setze(mass(vereint(reif([0, 0, 0], [0, 0, 1], 1.15, 0.42), quader([0, -1.2 - l / 2, 0], [0.4, l / 2, 0.36], 0.1), quader([0.85, -0.8 - l, 0], [0.85, 0.4, 0.34], 0.08), quader([0.7, 0.45 - l + bart, 0], [0.7, 0.34, 0.34], 0.08)), g), R) }
        const reihen = k ? [[1.6, [-4.3, -0.1, 4.1]]] : [[2.8, [-4.9, -1.65, 1.65, 4.9]], [-5.0, [-4.9, -1.65, 4.9]]], z = zufall(31), haken = [], bund = []
        for (const [y, xs] of reihen) for (const x of xs) haken.push(schl([x, y - 0.4, 4.9], z.um(5), k ? 4.0 + z.um(0.4) : z.von(3.6, 4.8), k ? 1.5 : 0.92, z.um(0.4)))
        const ring = plus(hand.bund, [-0.2, -5.0, 0.8]), rr = k ? 3.6 : 3.4
        for (const [x, y, w, l] of k ? [[-2.7, -2.4, -24, 2.9], [2.4, -2.6, 16, 3.2]] : [[-3.2, -1.3, -28, 4.4], [-1.9, -2.9, -13, 5.6], [0.1, -3.6, 0, 5.0], [1.9, -3.0, 12, 6.0], [3.2, -1.3, 27, 4.4]]) bund.push(schl(plus(ring, [x, y, 0.8]), w, l, k ? 1.7 : 1))
        const M1 = [21.6, 30, 5.4], M0 = [25.4, -4, 8.6], W0 = [19.4, 8.6, 9], W1 = [20.6, -24.4, 14.6], eb = plus(hand.eimer, [0, -9.4, 1.2]), kopf = raum({ gier: -4, roll: 7, nick: k ? 0 : 5, nach: k ? [0, 15.6, 7.4] : [0, 15.0, 6.6] }), KG = k ? 1.24 : 1.08, H = (name, st, f, mehr) => teil(name, st, mass(f, KG), kopf, mehr), knit = knitter(5, [0.3, 0.2, 0.3], 0.55)
        const zotten = Array.from({ length: k ? 9 : 14 }, (_, i) => { const n = k ? 9 : 14, a = i / n * 2 * PI, r = 3.6 + (i % 3) * 0.7; return schlauch([[M1[0] + cos(a) * 0.8, M1[1] + 0.2, M1[2] + sin(a) * 0.8, 0.9 * d], [M1[0] + cos(a) * r, M1[1] - 1.0, M1[2] + sin(a) * r, 1.0 * d], [M1[0] + cos(a) * r * 1.3 + 0.4, M1[1] - 4.6 - (i % 2) * 1.2, M1[2] + sin(a) * r * 1.1, 0.85 * d], [M1[0] + cos(a) * r * 1.12 + 0.8, M1[1] - 7.4 - (i % 3) * 1.3, M1[2] + sin(a) * r, 0.4 * d]], { je: 3 }) })
        const gr = k ? 0.5 : 0.36, gitter = [...(k ? [] : [reif([0, 0, 5.3], [0, 0, 1], 2.5, gr)]), ...[0.785, 2.356, 3.927, 5.498].map(w => schlauch([[cos(w) * (k ? 3.7 : 2.5), sin(w) * (k ? 3.7 : 2.5), k ? 4.8 : 5.3, gr], [cos(w) * 4.4, sin(w) * 4.4, 4.5, gr], [cos(w) * 5.7, sin(w) * 5.7, 2.6, gr]], { je: 4 }))]
        return {
            ring, eb, KG, boden: -27, blick: { gier: k ? -8 : -10, nick: k ? 15 : 4 }, rand: k ? [10, 10, 10, 16] : [16, 14, 16, 30],
            teile: [
                teil("schrank", "schrank", ohne(0.15, hull, nische), undefined, { fein: 0.28, e: 0.05 }), teil("rueck", "rueck", quader([0, -3.6, 2.9], [6.9, 8.2, 0.5]), undefined, { fein: 0.25 }), teil("leisten", "eisen", vereint(...reihen.map(([y]) => quader([0, y + (k ? 1.5 : 1.0), 3.9], [6.6, k ? 0.5 : 0.34, 0.6]))), undefined, { fein: 0.16 }), teil("haken", "eisen", vereint(...haken), undefined, { fein: 0.13, e: 0.03, sprung: 0.3, kontur: k ? 0.6 : 0.72 }),
                teil("zarge", "schrank", ohne(0.1, quader([0, -3.6, 5.6], [7.9, 9.2, 0.8], 0.4), quader([0, -3.6, 5.6], [6.6, 7.9, 3], 0.3)), undefined, { fein: 0.2, e: 0.04 }),
                // Smock: closed at the back, wide open at the front, high collar, torn hem, sleeve stumps
                teil("kittel", "kittel", weich(1.4, beule(rock([0, 11.6, -1], [0, -15.6, -1.4], 9.6, 14.6, { falten: 8, tiefe: 1.5, d: 0.5, saat: 5, spalt: [0, k ? 1.24 : 1.18], saum: 2.4, platt: 0.8, hoch: 0.7 }), knit, 1.4), ...seiten(s => beule(ohne(0.2, stab([s * 7.4, 9.6, -0.6], [s * 14.6, 14.8, 0.4], 4.2, 3.5), stab([s * 13, 13.4, 0.2], [s * 18, 17.6, 0.6], 2.6, 3.2)), knit, 1.4))), undefined, { fein: 0.26, e: 0.06 }),
                teil("kragen", "kittel", rock([0, 9.4, 0.4], [0, 19.4, -2.2], 7.6, 10.6, { falten: 3, tiefe: 0.5, d: 0.6, saat: 4, spalt: [0, 1.5], platt: 0.86, saum: 0.8 }), undefined, { fein: 0.22, e: 0.05 }),
                // Lamp instead of a head
                teil("hals", "gummi", wellrohr([[0, 9, 0], [0, 12, 1.4], [0, 14.6, 3]], 2.6, { ab: 1.2 }), undefined, { fein: 0.2 }), H("kopf", "blech", weich(0.6, walze([0, 0, -4.8], [0, 0, 2.4], 6.1, 1.3), quader([0, -0.4, -1], [7.2, 2.0, 2.4], 0.8)), { fein: 0.2 }), H("fassung", "blech", vereint(reif([0, 0, 2.6], [0, 0, 1], 5.8, 0.75, 1.0), nietkreis([0, 0, 3.3], [0, 0, 1], 6.0, k ? 6 : 10, k ? 0.6 : 0.42)), { fein: 0.15 }), H("glas", "lampe", ei([0, 0, 2.4], [5.4, 5.4, 2.2]), { fein: 0.18, schatten: false }),
                H("gitter", "innen", vereint(...gitter), { fein: 0.12, e: 0.03, sprung: 0.3, schatten: false, kontur: 0.6 }),
                H("muetze", "muetze", weich(0.8, ei([0, 9.3, -1.8], [8.2, 2.1, 7.4]), walze([0, 5.4, -1.4], [0, 8.6, -1.6], 6.3, 0.5)), { fein: 0.2 }), H("schirm", "schirm", setze(ei([0, 0, 0], [6.0, 0.55, 3.9]), { nick: 8, nach: [0, 5.3, 4.2] }), { fein: 0.15 }), H("abzeichen", "gold", ei([0, 7.7, 5.0], [1.2, 1.4, 0.8]), { fein: 0.14 }),
                H("nebenauge", "grau", walze([-6.2, -4.6, -1], [-7.0, -5.2, 3.6], k ? 2.2 : 1.9, 0.3), { fein: 0.15 }), H("linse", "rot", ei([-7.0, -5.2, 3.6], k ? [1.6, 1.6, 0.9] : [1.35, 1.35, 0.8]), { fein: 0.12 }),
                // Arms
                teil("arme", "grau", vereint(...arme.map(([a, b, c]) => vereint(stab(a, b, 1.8 * d, 1.45 * d), stab(b, c, 1.45 * d, 1.1 * d)))), undefined, { fein: 0.2 }), teil("gelenke", "blech", vereint(...arme.map(([a, b, c]) => vereint(kugel(...b, 2.2 * d), kugel(...c, 1.6 * d)))), undefined, { fein: 0.2 }), k ? null : teil("rohre", "innen", vereint(...kolben.map(q => q.rohr)), undefined, { fein: 0.16 }), k ? null : teil("stangen", "blank", vereint(...kolben.map(q => q.stange)), undefined, { fein: 0.13 }),
                teil("greifer", "innen", vereint(greif(hand.bund, [0, -1, 0.1]), greif(hand.mop, [0.1, 0.1, 1]), greif(hand.eimer, [0, -1, 0.1]), greif(hand.wischer, [0, -0.2, 1])), undefined, { fein: 0.15 }), k ? null : teil("klauen", "klinge", vereint(klaue(hand.greifL, [0.1, 0.92, 0.34], [1, 0, 0.3], 0.86, 1.25), klaue(hand.greifR, [-0.1, 0.92, 0.34], [1, 0, -0.3], 0.86, 1.25)), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                // Tools
                teil("ring", "gold", reif(ring, [0.1, 0, 1], rr, k ? 0.8 : 0.5), undefined, { fein: 0.16 }), teil("bund", "gold", vereint(...bund), undefined, { fein: 0.14, e: 0.03, sprung: 0.4 }), teil("stiele", "holz", vereint(walze(M0, plus(M1, [0, 0.6, 0]), 0.75 * d, 0.2), walze(W0, W1, 0.75 * d, 0.2)), undefined, { fein: 0.18 }), teil("mop", "mop", weich(0.3, ...zotten), undefined, { fein: 0.2, e: 0.05 }), teil("mopkopf", "eimer", ei(plus(M1, [0, 0.8, 0]), [2.6, 1.3, 2.6]), undefined, { fein: 0.18 }),
                teil("wischer", "blank", vereint(quader(plus(W1, [0, 0, 0]), [k ? 6.4 : 7.6, 0.8, 0.9], 0.2), stab(plus(W1, [0, 2.4, -0.4]), W1, 1.1, 1.4)), undefined, { fein: 0.18 }), teil("lippe", "gummi", quader(plus(W1, [0, -1.5, 0.2]), [k ? 6.8 : 8.0, 1.1, 0.4], 0.1), undefined, { fein: 0.18 }),
                teil("eimer", "eimer", weich(0.2, trichter(plus(eb, [0, -4.6, 0]), plus(eb, [0, 3.6, 0]), 3.6, 5.0, 0.45), walze(plus(eb, [0, -4.8, 0]), plus(eb, [0, -3.8, 0]), 3.7), reif(plus(eb, [0, 3.6, 0]), [0, 1, 0], 5.0, 0.6)), undefined, { fein: 0.2 }), teil("lauge", "lauge", vereint(walze(plus(eb, [0, 0, 0]), plus(eb, [0, 3.6, 0]), 4.7), weich(0.6, ...[[-3.4, 3.4, 3.6, -1.6], [-1.6, 3.5, 4.6, -3.6], [1.0, 3.5, 4.8, -0.6]].map(([x, y, q, u]) => schlauch([[eb[0] + x, eb[1] + y + 0.4, eb[2] + q - 0.6, 0.7 * d], [eb[0] + x * 1.05, eb[1] + y - 0.8, eb[2] + q + 0.5, 0.75 * d], [eb[0] + x, eb[1] + u, eb[2] + q + 0.2, 0.6 * d]], { je: 3 })))), undefined, { fein: 0.18 }), teil("buegel", "blank", schlauch([[...plus(eb, [-4.9, 3.4, 0]), 0.42 * d], [...plus(eb, [-3.5, 7.6, 0]), 0.42 * d], [...plus(eb, [0, 9.2, 0]), 0.42 * d], [...plus(eb, [3.5, 7.6, 0]), 0.42 * d], [...plus(eb, [4.9, 3.4, 0]), 0.42 * d]]), undefined, { fein: 0.14 }),
                // Chassis: floor polishing roller at the front, wheels at the back
                teil("gestell", "innen", vereint(quader([0, -16.4, -1], [9.6, 2.6, 7], 1), ...seiten(s => quader([s * 12.2, -20.4, 4], [0.9, 3.6, 5.4], 0.6))), undefined, { fein: 0.24 }), teil("haube", "warn", schnitt(0.2, walze([-12, -22, 6.4], [12, -22, 6.4], 6.0, 0.5), halb([0, -19.6, 0], [0, -1, 0.12])), undefined, { fein: 0.22, e: 0.05 }), teil("walze", "borste", beule(walze([-11.2, -22.4, 6.4], [11.2, -22.4, 6.4], 4.3, 0.5), (x, y, q) => 0.45 * sin(atan2(y + 22.4, q - 6.4) * 9 + x * 0.55), 1), undefined, { fein: 0.22, e: 0.05 }),
                teil("raeder", "gummi", vereint(...seiten(s => reifen([s * 11.4, -22.4, -7], [1, 0, 0], 3.2, 1.6, { stollen: 16, quer: 2.0 }))), undefined, { fein: 0.24 }), teil("naben", "gold", vereint(...seiten(s => walze([s * 12.6, -21.6, 6.4], [s * 14.0, -21.6, 6.4], 2.0, 0.4))), undefined, { fein: 0.18 }),
                k ? null : teil("schlaeuche", "gummi", vereint(...seiten(s => wellrohr([[s * 5, 12, -5], [s * 11, 19, -5], [s * 17.6, 21.4, -2], [s * 21.4, 16.4, 2.4]], 1.0, { ab: 1.2 }))), undefined, { fein: 0.18 })
            ]
        }
    },
    malt: K => {
        // Glowing lamp: rings of the lens, hot core, a crack in the glass
        const kreis = (r, x = 0, y = 0, n = 22) => Array.from({ length: n }, (_, i) => { const w = i / (n - 1) * 2 * PI; return [x + cos(w) * r, y + sin(w) * r] }), g = K.an("glas", { spiel: 2 })
        const m = K.e.KG; g.fleck(kreis(4.6 * m), "#FFE48E", 1, 1); if (!K.k) g.strich(kreis(4.6 * m), 2.4, { farbe: "#C97F26", an: 1, ab: 1, je: 2 }); g.fleck(kreis(3.3 * m, 0, 0, 18), "#FFFDF0", 1, 1); if (!K.k) g.strich(kreis(3.3 * m), 2, { farbe: "#E0A23C", an: 1, ab: 1, je: 2 })
        if (!K.k) { g.strich([[5.2, -2.0], [3.6, -2.8], [3.0, -2.2], [1.4, -3.8], [0.4, -3.6]], 3.2, { je: 2 }); g.strich([[3.6, -2.8], [3.2, -4.4]], 2.6, { je: 2 }) }
        // Edge of the smock lit brightly, buttons, seam
        const c = K.an("kittel"); for (const x of [-12.4, -10.6, 10.8, 12.6]) c.strich([[x * 0.86, 4], [x, -5], [x * 1.06, -14]], 3.6); for (const s of [-1, 1]) K.an("kragen").strich([[s * 5.4, 11], [s * 7, 14.4], [s * 8.4, 18.2]], K.k ? 5 : 4, { farbe: "#F2C46A" })
        const w = K.an("walze"); for (let i = 0; i < (K.k ? 16 : 34); i++) { const x = -10.6 + i * 21.2 / (K.k ? 15 : 33); w.strich([[x - 0.5, -20.6], [x + 0.2, -23], [x + 0.9, -26]], K.k ? 4 : 3, { farbe: i % 3 ? F.tinte : "#F0A070" }) }
    },
    davor: K => {
        const q = K.s, P = K.P
        K.dazu(glut(K, [-7.0, -5.2, 4.4].map(v => v * K.e.KG), K.k ? 1.7 : 1.25, { farbe: "#E4422A", kern: "#FFE3C8", raum: K.raum("linse"), strahlen: 0, spiel: 3, ring: 0 }))
        // Shine on the key ring
        const [x, y] = P(plus(K.e.ring, [-2.4, 2.6, 1])), r = q * 1.5; K.dazu(`<path d="M${x} ${y - r}L${x + r * 0.2} ${y - r * 0.2}L${x + r} ${y}L${x + r * 0.2} ${y + r * 0.2}L${x} ${y + r}L${x - r * 0.2} ${y + r * 0.2}L${x - r} ${y}L${x - r * 0.2} ${y - r * 0.2}Z" fill="#FFFFFF"/>`)
    }
}
// ---------------------------------------------------------------- Needle heart: core within rings, nest of cables, the needle above
BOSSE.b_nadel = {
    stoffe: { ...WERK, kern: LAMPE("#DB3F7C", "#F47FAB"), schale: metall("#B9C2C6", { hell: "#F1F6F2", dunkel: "#76838C", tief: "#46525C", licht: 0.66, glanz: 0.3 }), kabelA: stoff("#5F6670", { hell: "#99A2A8", dunkel: "#40464F", tief: "#292D35", strichab: 0.34 }), kabelB: stoff("#9C4A58", { hell: "#D68A8C", dunkel: "#692F40", tief: "#40202E", strichab: 0.34 }), kabelC: stoff("#4E8C94", { hell: "#92C6C4", dunkel: "#335F69", tief: "#213D47", strichab: 0.34 }), nadel: metall("#D3D9D8", { hell: "#FFFFFF", dunkel: "#8793A0", tief: "#525E6C", licht: 0.62, glanz: 0.35 }), sockel: stoff("#8C8A84", { hell: "#BFBCB0", dunkel: "#5F5E5C" }) },
    bau: ({ k }) => {
        // Cables leave the bottom of the core, sag and curl out on the floor. At the front they start lower so that the core stays clear
        const z = zufall(23), O = [0, 4.6, 2], A = [], B = [], C = [], kab = (i, n, r0, hoch, r) => { const a = i / n * 2 * PI + z() * 0.3, vorn = max(0, sin(a)), y0 = O[1] - 3 + hoch * (1 - vorn) - 3.4 * vorn, w = (z() < 0.5 ? -1 : 1) * (0.35 + z() * 0.35), R = r0 + z() * 3, P = (u, q, y, d = 1) => [cos(a + u) * q, y, O[2] * (1 - q / 24) + sin(a + u) * q, r * d]; return schlauch([P(0, 5, y0), P(0.05, 10.4, y0 + 0.6 - 2 * vorn), P(w * 0.3, 13.4, -7 - z() * 3), P(w * 0.8, 14.6 + z() * 2, -15.4), P(w * 1.4, R, -19), P(w * 2.1, R + 2.4, -19.6), P(w * 2.7, R - 0.6, -19.2, 0.9)], { je: 5 }) }
        for (let i = 0; i < 8; i++) A.push(kab(i, 8, 19, 1, 1.6)); for (let i = 0; i < 6; i++) B.push(kab(i + 0.5, 6, 21, 3.4, 1.3)); for (let i = 0; i < 7; i++) C.push(kab(i + 0.3, 7, 17, -0.6, 1.1))
        // Loops on the floor and around the core
        const nest = Array.from({ length: 7 }, (_, i) => { const a = i * 0.9, R = 11 + i * 1.5; return setze(reif([0, 0, 0], [z.um(0.22), 1, z.um(0.22)], R, 1.5 - (i % 3) * 0.2), { nach: [z.um(2.4), -18.4 + (i % 3) * 1.9, z.um(2.4)] }) })
        const ringa = [[[0.42, 1, 0.42], 11.6, 1.0], [[-0.6, 1, 0.3], 13.6, 0.8]], spitze = k ? 33 : 38
        return {
            O, ringa, boden: -21.4, blick: { gier: -8, nick: k ? 16 : 6 }, rand: k ? [18, 40, 18, 20] : [26, 40, 26, 34],
            teile: [
                teil("kern", "kern", kugel(...O, 7.6), undefined, { fein: 0.25, schatten: false }), teil("schale", "schale", vereint(...[-62, 62, 0].map(a => reif(O, [Math.cos(a / 57.3), 0, Math.sin(a / 57.3)], 8.1, 0.6, a ? 1.1 : 0.01)).slice(0, 2), schnitt(0.2, dick(kugel(...O, 7.7), 0.7), halb([0, O[1] - 4.6, 0], [0, 1, 0])), schnitt(0.2, dick(kugel(...O, 7.7), 0.7), halb([0, O[1] + 5.4, 0], [0, -1, 0]))), undefined, { fein: 0.2, e: 0.04 }),
                teil("ringe", "schale", vereint(...ringa.map(([n, R, r]) => vereint(reif(O, n, R, r * 0.55, r), nietkreis(O, n, R + r * 0.5, 14, 0.5)))), undefined, { fein: 0.2, e: 0.04 }), teil("knoten", "kabelB", vereint(...ringa.flatMap(([n, R], j) => [0.6, 2.5, 4.4].map(a => { const e = entlang(O, plus(O, n), [0.02, 0.1, 1]), p = e.hin([0, cos(a + j) * R, sin(a + j) * R]); return ei(p, [1.7, 1.7, 1.7]) }))), undefined, { fein: 0.2 }),
                // Needle: long, sharp prism above the core, supported by three struts
                teil("nadel", "nadel", vereint(kristall([0, 14.4, 1], [1.0, spitze, 0], 3.0, { spitz: 0.22, fuss: 0.55 }), kristall([-4.4, 13, 1], [-8.4, spitze * 0.74, 0], 1.6, { spitz: 0.25 }), kristall([4.6, 13, 1], [8.8, spitze * 0.67, -1], 1.5, { spitz: 0.25 })), undefined, { fein: 0.18, e: 0.04, sprung: 0.4 }), teil("fassung", "grau", vereint(walze([0, 12, 1.6], [0, 15, 1.4], 5.4, 0.6), nietkreis([0, 15, 1.4], [0, 1, 0], 4.6, 9, 0.5)), undefined, { fein: 0.2 }),
                teil("kabelA", "kabelA", vereint(...A), undefined, { fein: 0.24, e: 0.05 }), teil("kabelB", "kabelB", vereint(...B), undefined, { fein: 0.22, e: 0.05 }), teil("kabelC", "kabelC", vereint(...C), undefined, { fein: 0.2, e: 0.05 }), teil("nestA", "kabelA", vereint(...nest.filter((_, i) => i % 3 === 0)), undefined, { fein: 0.24 }), teil("nestB", "kabelC", vereint(...nest.filter((_, i) => i % 3 === 1)), undefined, { fein: 0.24 }), teil("nestC", "kabelB", vereint(...nest.filter((_, i) => i % 3 === 2)), undefined, { fein: 0.24 }), teil("sockel", "sockel", walze([0, -21.4, 0], [0, -18, 0], 12, 0.6), undefined, { fein: 0.3 })
            ]
        }
    },
    malt: K => {
        const k = K.an("kern"); k.fleck(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * PI; return [K.e.O[0] + cos(a) * 4.4, K.e.O[1] + sin(a) * 4.4] }), "#FFB3CF", 1, 2); k.fleck(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI; return [K.e.O[0] + cos(a) * 2.5, K.e.O[1] + sin(a) * 2.5] }), "#FFFFFF", 1, 2); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + 0.2; k.strich([[cos(a) * 4.6, K.e.O[1] + sin(a) * 4.6], [cos(a + 0.2) * 5.8, K.e.O[1] + sin(a + 0.2) * 5.8], [cos(a + 0.05) * 7, K.e.O[1] + sin(a + 0.05) * 7]], 5, { farbe: "#A52A5E" }) }
    },
    davor: K => {
        const [x, y] = K.P(K.e.O), q = K.s, kreis = (r, f, o = 1) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * q).toFixed(1)}" fill="${f}" opacity="${o}"/>`
        // Pulse rings behind everything, veins and a bright dot on the core
        for (const [r, w] of K.k ? [[16, 9], [21, 7]] : [[17, 8], [21.4, 6.4], [26, 5]]) { const n = 40; for (let s = 0; s < 5; s++) K.hinter(K.feder(Array.from({ length: 14 }, (_, i) => { const a = s / 5 * 2 * PI + i / 13 * 0.96; return [x + cos(a) * r * q, y + sin(a) * r * q] }), w, { farbe: "#E8508A" })) }
        // Little lamps in the nest
        const z = K.z, L = [[-13, -12, 14], [11, -13, 15], [-4, -15.4, 18], [17, -16, 8], [-19, -17, 6], [4, -9, 13]]; L.forEach((p, i) => K.dazu(glut(K, p, K.k ? 0.8 : 0.55, { farbe: i % 2 ? "#F2B93A" : "#E8508A", kern: "#FFFFFF", strahlen: 0, spiel: 6 })))
        // Arcs between needle and ring
        if (!K.k) for (const [a, b] of [[[1.0, 36, 0], [8.8, 25.6, 0]], [[-8.4, 27.6, 0], [-14, 12, 4]]]) { const p = K.P(a), e = K.P(b), l = [p]; for (let i = 1; i < 5; i++) l.push([p[0] + (e[0] - p[0]) * i / 5 + z.um(12), p[1] + (e[1] - p[1]) * i / 5 + z.um(12)]); l.push(e); K.hinter(`<path d="M${l.map(v => v[0].toFixed(1) + " " + v[1].toFixed(1)).join("L")}" fill="none" stroke="#E8508A" stroke-width="7" stroke-linejoin="round"/><path d="M${l.map(v => v[0].toFixed(1) + " " + v[1].toFixed(1)).join("L")}" fill="none" stroke="#FFF" stroke-width="2.6"/>`) }
    }
}
