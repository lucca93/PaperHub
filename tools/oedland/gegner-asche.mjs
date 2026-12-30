// Ash cult: ash child with sickle, tone caller with bell, ember bearer with brazier, preacher Vael.
import { F, form, zufall } from "./stift.mjs"
import { beule, dick, ei, gemerkt, halb, klemm, kugel, ohne, quader, raum, reif, riemen, schlauch, schnitt, stab, teil, vereint, walze, weich } from "./plastik.mjs"
import { auge, braue, buendel, falten, haar, haarstoff, hautstoff, kapuze, kette, knitter, metall, mund, nase, stoff, straehnen, strichfeld, trichter } from "./kopf.mjs"
import { armform, beinform, eins, entlang, faust, flamme, glied, glut, handoffen, klecks, kopfzeug, kuttenarm, lappen, mass, minus, mitte, plus, rock, rumpf, seiten, setze, skelett, streifen, weit, zehen } from "./gegnerbau.mjs"
import { aermel, brett, hose, KLEID, schal, stiefelpaar } from "./gegner-ruest.mjs"
import { gelenkpunkt } from "./gegner-krieger.mjs"
import { LAMPE } from "./gegner-maschinen.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt, atan2 } = Math
export const ASCHE = {}
const KULT = {
    ...KLEID, haut: hautstoff("#D3CBC0", { hell: "#F5F0E6", dunkel: "#988E8A", tief: "#57505A" }), robe: stoff("#B5AC9E", { hell: "#E0D9CB", dunkel: "#7E766F", tief: "#4C464A" }), dunkelrobe: stoff("#7D4A3C", { hell: "#B67A64", dunkel: "#53302B", tief: "#331F22" }), binde: stoff("#A83A28", { hell: "#DB6A50", dunkel: "#6E241F" }), klinge: metall("#AAB4B2", { hell: "#EFF3EA", rost: 1, licht: 0.68 }), bronze: metall("#B98A45", { hell: "#EBCB88", dunkel: "#7C5A2F", tief: "#4B3724", glanz: 0.3 }), kohle: stoff("#4A3E3B", { hell: "#8A5A44", dunkel: "#332B2B", strich: null }), glut: LAMPE("#F0852C", "#FFE08A")
}
// Body of revolution as a shell: profile [[t, r], …] from a (t = 0) to b (t = 1)
export function dreh(a, b, profil, d = 0.4) {
    const R = entlang(a, b, [0.02, 0.1, 1]), l = weit(a, b), r = t => { for (let i = 1; i < profil.length; i++) if (t <= profil[i][0]) { const u = (t - profil[i - 1][0]) / (profil[i][0] - profil[i - 1][0]), s = u * u * (3 - 2 * u); return profil[i - 1][1] + (profil[i][1] - profil[i - 1][1]) * s } return profil[profil.length - 1][1] }
    return setze((x, y, z) => { const t = klemm(x / l); return max((abs(hypot(y, z) - r(t)) - d) * 0.62, -x, x - l) }, R)
}
// Bare foot with toes: p ankle, vor angle as for the boot
export const fuss = (p, vor = 0, heben = 0, g = 1) => setze(mass(weich(0.6, stab([0, 0, 0], [0, -0.7, 0.6], 1.5, 1.6), ei([0, -1.2, 2.6], [1.7, 1.0, 2.6]), ei([0, -1.2, -0.8], [1.35, 1.1, 1.3]), ...[-1.2, -0.4, 0.3, 0.95].map((x, i) => ei([x * 1.05, -1.5, 5.0 - i * 0.22], [i ? 0.52 : 0.7, 0.55, 0.9]))), g), raum({ gier: vor, nick: heben, nach: p }))

const KUTTE = (S, i, o) => beule(kuttenarm(S, i, o), knitter(5 + i * 9, [0.42, 0.34, 0.42], 0.45), 1.3)
// Short, backward-tilted neck for bent-over figures: the long neck of the head kit would otherwise stick out of the chest at the front
export const kurzhals = (Z, r = 4.4) => Z.T("hals", "haut", stab([0, -7, -2.6], [0, -13, -6.4], r, r * 1.1))

// ---------------------------------------------------------------- Ash child
const SICHEL = [[-0.4, 0], [1.8, 2.2], [2.6, 5.4], [1.4, 9.0], [-1.8, 11.6], [-5.6, 12.2], [-9.4, 10.6], [-5.8, 10.6], [-2.4, 9.4], [-0.4, 7.0], [0.1, 4.6], [-0.6, 2.2], [-1.6, 0.8]]
ASCHE.aschekind = {
    stoffe: { ...KULT, haar: haarstoff("#6E625A", straehnen([0, 4, -4], [0, 0.4, -1], 46, 5, 0.14), { hell: "#A89C8E", dunkel: "#443B39" }) },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.56 : 0.46, breit: 7.6, huefte: [1.4, -5.0, -2], huefteGier: 14, brust: [-1.4, 2.6, 3.4], brustNick: 30, brustGier: -14, brustRoll: 9, fussL: [-8, -25.8, 9], fussR: [9.4, -24.4, -10.6], handL: k ? [-14.6, 3, 12.6] : [-16.6, 3.2, 12.4], handR: k ? [12.4, 13.6, 0] : [14.6, 15.4, -2], polL: [-0.8, -0.8, 0], polR: [1, -0.2, -0.4], kniepolL: [-0.35, 0.3, 1], kniepolR: [0.7, 0, 1], kopf: { gier: 6, nick: -8, roll: 9 }, kopfv: [-1.2, 3.6, 3.4] })
        const Z = kopfzeug(S, { breit: 1.0, kiefer: 0.12, kinn: 0.4, voll: -0.5, wangen: -0.5, alter: 0.9, hals: 5, mundbreit: 2.8, hoecker: 0.5 }), T = Z.T, rf = rumpf(S, { dick: 1.12, taille: 1.0 }), g = k ? 1.3 : 1.08, hk = gemerkt((x, y, z) => min(Z.kf(x, y, z), haar({ g: Z.G }, { oben: 1.1, seite: 0.6, hinten: 0.9 })(x, y, z)), [0, 0, 0, 12, 15, 14])
        const kleid = weich(1.2, beule(weich(1.6, rf, ei(S.Rc.hin([0, 1.6, 1.8]), [5.8, 5.6, 3.8])), knitter(5, [0.32, 0.26, 0.32], 0.5), 1.3), rock(plus(S.H, [-0.2, 3, 0]), plus(S.H, [1.6, -11.6, -3]), 5.6, 10.4, { falten: 7, tiefe: 1.5, d: 0.35, saat: 7, saum: 2.6, spalt: [0.2, 0.5], platt: 0.9 }))
        const achse = eins(k ? [0.3, 0.9, 0.1] : [0.42, 0.88, 0.05]), Rs = entlang(S.hand[1], plus(S.hand[1], achse), [-0.8, 0.3, 0.5]), sg = k ? 1.12 : 1.02, dr = f => (x, y, z) => f(-y, x, z) // Blade stands on the grip
        const O = (s, a, b) => T("fetzen" + a, "binde", streifen([[s * 5.4, 0.6, -6, 1.1], [s * 7, 1.4, -11, 1.2], [s * 6.4 + a, 0.2 + b, -16, 1.2], [s * 8 + a, 1.6 + b, -21, 0.9]], [0.1, 1, 0], 0.3), { fein: 0.14 })
        return {
            zeug: Z, S, boden: -28, blick: { gier: k ? -24 : -28, nick: k ? 17 : 7 }, rand: k ? [16, 18, 16, 20] : [28, 30, 28, 40],
            teile: [
                Z.teile[0], Z.teile[1], kurzhals(Z), T("haar", "haar", beule(haar({ g: Z.G }, { oben: 1.3, seite: 0.8, hinten: 1.3, k: 0.4 }), buendel(straehnen([0, 4, -4], [0, 0.4, -1], 22, 5, 0.14), 1, 1.0), 1.4), { fein: 0.13 }), T("zotteln", "haar", vereint(...[[-7, 4, -1, -8.6, -4, 1], [-6, 6, -5, -9, -3, -6], [6.6, 4, -1, 8.4, -5, 0.6], [5, 6, -6, 8.4, -4, -7], [-2, 9, 7, -4.6, 5, 9.2], [1.4, 9.4, 7, 3.4, 5.6, 9.4]].map(([a, b, c, d, e, f]) => schlauch([[a, b, c, 1.2], [(a + d) / 2 * 1.06, (b + e) / 2 + 0.6, (c + f) / 2, 1.0], [d, e, f, 0.12]]))), { fein: 0.12 }), T("binde", "binde", riemen(hk, [0, 0.4, 0], [0.04, 1, -0.06], 2.0, 0.5), { e: 0.05 }), O(1, 1.4, 0.8), O(1, 3.4, -4),
                teil("kleid", "dunkelrobe", kleid, undefined, { e: 0.08, fein: 0.26 }), teil("kragen", "dunkelrobe", weich(1.4, schnitt(0.6, dick(weich(1.6, rf, ei(S.Rc.hin([0, 1.6, 1.8]), [5.8, 5.6, 3.8])), 0.9), (x, y, z) => { const p = S.Rc.her([x, y, z]); return 0.6 + 0.8 * sin(p[0] * 1.2) - p[1] }), schal(plus(S.hals, [0, -0.8, 0.2]), 4, 1.4, { zahl: 4 })), undefined, { fein: 0.24 }), teil("arme", "robe", vereint(aermel(S, 0, { r: [2.7, 2.2, 1.7], bis: 0.94 }), aermel(S, 1, { r: [2.7, 2.2, 1.7], bis: 0.94 })), undefined, { fein: 0.22 }), teil("beine", "robe", vereint(hose(S, 0, { r: [3.7, 2.7, 1.9], bis: 0.9 }), hose(S, 1, { r: [3.7, 2.7, 1.9], bis: 0.9 })), undefined, { fein: 0.24 }), teil("fuesse", "haut", vereint(fuss(S.fuss[0], -16, 0, 1.15), fuss(S.fuss[1], 22, 40, 1.15)), undefined, { fein: 0.2 }),
                teil("wickel", "leder", vereint(...[0, 1].flatMap(i => [0.45, 0.56, 0.67, 0.78, 0.89].map(t => reif(mitte(S.knie[i], S.fuss[i], t), minus(S.fuss[i], S.knie[i]), 2.3 - t * 0.5, 0.5, 0.75))), ...[0, 1].flatMap(i => [0.6, 0.71, 0.82].map(t => reif(mitte(S.ellbogen[i], S.hand[i], t), minus(S.hand[i], S.ellbogen[i]), 1.7, 0.42, 0.65)))), undefined, { fein: 0.15 }),
                teil("handR", "haut", faust(S.hand[1], achse, gelenkpunkt(S, 1, 2.2), { g, stange: 0.55 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "haut", handoffen(S.hand[0], [-0.4, 0.35, 0.8], [0.2, 0.6, -0.7], { g: g * 1.1, spreiz: 1.3, krumm: 0.5 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("griff", "holz", walze([-3.6, 0, 0], [4.2 * sg, 0, 0], 0.62, 0.15), Rs, { fein: 0.14 }), teil("zwinge", "stahl", walze([3.6 * sg, 0, 0], [4.8 * sg, 0, 0], 0.85, 0.15), Rs, { fein: 0.14 }), teil("sichel", "klinge", setze(mass(dr(brett(SICHEL, 0.26, 0.1)), sg), { nach: [4.6 * sg, 0, 0] }), Rs, { fein: 0.16, e: 0.03, sprung: 0.4 }),
                teil("strick", "seil", vereint(setze(reif([0, 0, 0], [0.05, 1, 0.35], 4.9, 0.5), { nach: plus(S.H, [-0.4, 3.4, 0.4]) }), schlauch([[...plus(S.H, [-1.6, 3, 5]), 0.45], [...plus(S.H, [-2.6, -1, 6.6]), 0.4], [...plus(S.H, [-2.2, -5, 7.2]), 0.6]])), undefined, { fein: 0.16 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => {
            nase(G, { kraft: 1.1 }); mund(G, { ecke: 0.4, rot: "#7A4A48", kraft: 1.2, offen: 1.6, o: 0.5 }); falten(G, { stark: 0.9, saat: 2, stirn: 0, glabella: 0, wange: 0.9 })
            for (const s of [-1, 1]) for (let i = 0; i < 2; i++) G.strich([[s * (2.6 + i * 1.7), -2.4], [s * (2.8 + i * 1.7), -5 - i]], 7, { farbe: "#7C7472", o: 0.8 })
        }, K.k ? 0.85 : 0.6)
        // Ash hand on the blindfold
        const b = K.an("binde"), q = K.e.zeug.k; b.fleck(klecks(K.z, -1.2 * q, 0.2 * q, 1.0 * q, { n: 10 }), "#EFE7DA", 0.9, 2); for (let i = 0; i < 4; i++) b.strich([[(-2 + i * 0.55) * q, 0.6 * q], [(-2.4 + i * 0.75) * q, 2.0 * q]], 6, { farbe: "#EFE7DA", o: 0.9 })
        if (!K.k) { zehen(K, "fuesse", K.e.S.fuss[0], -16, 0, 1.15); zehen(K, "fuesse", K.e.S.fuss[1], 22, 40, 1.15) }
        const kl = K.an("kleid"); kl.strich([[-3, 4], [-2.4, -2], [-3.4, -8]], 3.4); kl.strich([[2.4, 2], [3, -6]], 3.2)
    },
    davor: K => { if (!K.k) for (let i = 0; i < 26; i++) { const x = (0.05 + K.z() * 0.9) * K.W, y = (0.05 + K.z() * 0.8) * K.W, r = 1.6 + K.z() * 3; K.hinter(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${i % 6 ? "#A79F96" : "#D9672E"}"/>`) } }
}

// ---------------------------------------------------------------- Tone caller: stooped under the bell
ASCHE.tonrufer = {
    stoffe: { ...KULT, innen: stoff("#3A2F2C", { strich: null }), balken: stoff("#8F6A44", { hell: "#C19A6C", strich: strichfeld(0.1, 1, 0.2, 0.45), strichab: 0.55 }) },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.52 : 0.42, breit: 6.8, huefte: [-1, -5.4, -3], huefteGier: -8, brust: [-4.4, 3.4, 3.4], brustNick: 38, brustGier: -10, brustRoll: 6, fussL: [-8.4, -25.8, 6.4], fussR: [5.4, -25.8, -4], handL: k ? [-13, -2, 14] : [-14.6, -3, 14], handR: [8.4, -2.4, 11], polL: [-1, -0.2, -0.4], polR: [0.9, -0.6, -0.3], kniepolL: [-0.5, 0, 1], kniepolR: [0.5, 0, 1], kopf: { gier: -8, nick: 2, roll: 5 }, kopfv: [-0.6, 0.6, 1.8] })
        const Z = kopfzeug(S, { alter: 0.9, voll: -0.6, wangen: -0.4, hals: 4.6, nasebreit: 0.3, hoecker: 0.6 }, { ohren: false }), T = Z.T, rf = rumpf(S, { dick: 1.08, bauch: 0.2 }), g = k ? 1.3 : 1.1
        // Bell hangs in a yoke on the back, opening facing down and back
        const gm = k ? 1.12 : 1, oben = plus(S.C, [6.4, 15.4 * gm, -7]), ach = eins([0.22, -1, -0.1]), unten = plus(oben, ach, 17 * gm), pro = [[0, 1.4], [0.08, 4.4], [0.2, 5.6], [0.55, 6.6], [0.8, 8.0], [0.93, 9.6], [1, 10.2]].map(([t, r]) => [t, r * gm]), glocke = dreh(oben, unten, pro, 0.7), at = t => plus(oben, ach, 17 * gm * t)
        const robe = weich(1.2, beule(rf, knitter(5, [0.3, 0.24, 0.3], 0.55), 1.3), rock(plus(S.H, [-0.4, 3, 0.2]), plus(S.H, [0.6, -21, -0.6]), 5.4, 11.4, { falten: 9, tiefe: 1.6, d: 0.4, saat: 7, saum: 1.6, platt: 0.85 }))
        const seil = [plus(at(1), [-1, -2.6, 1.4]), plus(at(1), [-0.4, -8, 7]), plus(S.hand[1], [1, -1.4, 0.6]), S.hand[1], plus(S.hand[1], [-0.6, 2.4, 0.4])]
        return {
            zeug: Z, S, oben, ach, gm, boden: -28.2, blick: { gier: k ? -26 : -30, nick: k ? 16 : 6 }, rand: k ? [16, 18, 54, 20] : [28, 34, 84, 40],
            teile: [
                Z.teile[0], kurzhals(Z), T("kapuze", "dunkelrobe", kapuze({ weit: 1.05, vor: 4.6, kipp: 0.14, rillen: (x, y, z) => 0.3 * sin(z * 0.9 + y * 0.3) }), { fein: 0.14 }), teil("kragen", "dunkelrobe", weich(1.4, schnitt(0.6, dick(rf, 0.9), (x, y, z) => { const p = S.Rc.her([x, y, z]); return -1.4 + 0.8 * sin(p[0] * 1.2) - p[1] }), schal(plus(S.hals, [0, -0.6, 0.4]), 4, 1.5, { zahl: 5 })), undefined, { fein: 0.26 }),
                teil("robe", "robe", robe, undefined, { e: 0.08, fein: 0.28 }), teil("aermelL", "robe", KUTTE(S, 0, { r: [2.6, 2.5, 3.1], bis: 0.64 }), undefined, { fein: 0.22 }), teil("aermelR", "robe", KUTTE(S, 1, { r: [2.6, 2.5, 3.1], bis: 0.6 }), undefined, { fein: 0.22 }), teil("arme", "haut", vereint(armform(S, 0, { r: [1.8, 1.5, 1.15] }), armform(S, 1, { r: [1.8, 1.5, 1.15] })), undefined, { fein: 0.2 }),
                teil("handR", "haut", faust(S.hand[1], [0.1, 1, 0.1], gelenkpunkt(S, 1, 2.2), { g, stange: 0.55 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "haut", faust(S.hand[0], [0.06, 1, 0.02], gelenkpunkt(S, 0, 2.2), { g, stange: 0.75 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("stock", "balken", schlauch([[...plus(S.hand[0], [-1, -24.6, 0.4]), 0.75], [...plus(S.hand[0], [-0.4, -10, 0.2]), 0.75], [...S.hand[0], 0.8], [...plus(S.hand[0], [0.6, 9, 0.2]), 0.85], [...plus(S.hand[0], [2.4, 12.4, 0.4]), 0.9], [...plus(S.hand[0], [1.0, 15, 0.6]), 0.5]]), undefined, { fein: 0.16 }),
                teil("glocke", "bronze", weich(0.4, glocke, ...[0.24, 0.74, 0.8].map((t, i) => reif(at(t), ach, (i ? (i === 1 ? 7.6 : 8.1) : 5.9) * gm, 0.4))), undefined, { fein: 0.24, e: 0.05 }), teil("krone", "bronze", vereint(reif(plus(oben, ach, -1.4), [0.3, 0.1, 1], 1.7, 0.6), reif(plus(oben, ach, -1.4), [1, 0.1, -0.3], 1.7, 0.6)), undefined, { fein: 0.18 }), teil("kloeppel", "stahl", vereint(stab(at(0.4), at(1.06), 0.5), kugel(...at(1.08), 1.9)), undefined, { fein: 0.2 }), teil("dunkel", "innen", walze(at(0.86), at(0.9), 8.4 * gm), undefined, { fein: 0.3 }),
                teil("joch", "balken", vereint(...[-1, 1].map(s => setze(quader([0, 0, 0], [0.9, 9.4 * gm, 0.9], 0.2), { nach: plus(oben, [s * 9.8 * gm, -8 * gm, 0.6]), roll: s * 3 })), setze(quader([0, 0, 0], [11.6 * gm, 1.1, 1.1], 0.25), { nach: plus(oben, [0, 1.4, 0]), roll: -4 })), undefined, { fein: 0.2 }),
                teil("riemen", "leder", vereint(schlauch([[...plus(oben, [-9, -5, 1]), 0.7], [...S.Rc.hin([-3.4, 6.6, 1]), 0.75], [...S.Rc.hin([-4.4, 1, 6]), 0.7], [...S.Rc.hin([-6.4, -5, 2]), 0.6]]), schlauch([[...plus(oben, [2, -12, 6]), 0.7], [...S.Rc.hin([3.4, 6.4, 2]), 0.75], [...S.Rc.hin([4.2, 1, 6]), 0.7], [...S.Rc.hin([6.4, -5, 2]), 0.6]])), undefined, { fein: 0.18 }), teil("seil", "seil", schlauch(seil.map(p => [...p, 0.55])), undefined, { fein: 0.16 }), teil("fuesse", "haut", vereint(fuss(S.fuss[0], -26, 0, 1.1), fuss(S.fuss[1], 14, 0, 1.1)), undefined, { fein: 0.2 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => { falten(G, { stark: 1, saat: 3, stirn: 0.6, wange: 0.6 }); nase(G, { kraft: 1.2 }); mund(G, { ecke: -0.3, rot: "#7A4A48", kraft: 1.2, offen: 2.6, o: 0.5 }); for (const s of [-1, 1]) { auge(G, s, { zu: true, traene: 1 }); G.strich([[s * 3.2, -1.6], [s * 3.4, -7]], 9, { farbe: "#7C7472", o: 0.8 }) } }, K.k ? 0.85 : 0.6)
        if (!K.k) { zehen(K, "fuesse", K.e.S.fuss[0], -26, 0, 1.1); zehen(K, "fuesse", K.e.S.fuss[1], 14, 0, 1.1) }
        // Decorative band on the bell, notches, verdigris
        const b = K.an("glocke"), o = K.e.oben, z = K.z; for (const [x, y, r] of [[-4, -9, 1.2], [3, -5, 1.0], [6, -13, 1.4], [-6.4, -14, 1.0]]) b.fleck(klecks(z, o[0] + x, o[1] + y, r, { n: 12, wild: 0.6 }), "#6FA08A", 0.75, 2)
        for (let i = 0; i < 7; i++) b.fleck([[o[0] - 5.4 + i * 2.1, o[1] - 7.6], [o[0] - 4.7 + i * 2.1, o[1] - 6.8], [o[0] - 4.0 + i * 2.1, o[1] - 7.6], [o[0] - 4.7 + i * 2.1, o[1] - 8.4]], "#6B4A27", 1, 1)
        const r = K.an("robe"); for (const x of [-6, -2.4, 1.4, 5]) r.strich([[x, -8], [x * 1.2, -16], [x * 1.3 - 0.4, -25]], 3.4)
    },
    davor: K => {
        // Sound waves next to the bell
        const [x, y] = K.P(plus(K.e.oben, K.e.ach, 15 * K.e.gm)), q = K.s; for (const [r, w] of [[13.4, 7], [16.4, 6], [19.4, 5]]) for (const s of [[-0.62, 0.42]]) K.hinter(K.feder(Array.from({ length: 12 }, (_, i) => { const a = s[0] + (s[1] - s[0]) * i / 11; return [x + cos(a) * r * q, y + sin(a) * r * q] }), w * (K.k ? 1.1 : 1), { farbe: "#A8743A" }))
    }
}

// ---------------------------------------------------------------- Ember bearer: braziers on chains
ASCHE.gluttraeger = {
    stoffe: { ...KULT, becken: metall("#6C6460", { hell: "#B5A698", rost: 2 }) },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.52 : 0.42, breit: 7.2, huefte: [1, -2.8, -1.4], huefteGier: 8, brust: [1.6, 7.8, -0.6], brustGier: 12, brustRoll: -6, brustNick: 4, fussL: [-6.6, -25.8, 6.8], fussR: [6.6, -25.8, -4], handL: k ? [-13.6, 12, 11] : [-16.4, 13, 11], handR: [8, 1.4, 10.4], polL: [-0.5, -1, -0.2], polR: [0.9, -0.6, -0.4], kopf: { gier: -12, nick: 6, roll: 3 } })
        const Z = kopfzeug(S, { alter: 0.5, voll: -0.4, hals: 4.6 }, { ohren: false }), T = Z.T, rf = rumpf(S, { dick: 1.1, bauch: 0.2 }), g = k ? 1.34 : 1.12, bg = k ? 1.3 : 1.1, B = plus(S.hand[0], k ? [-1.4, -15.6, 2] : [-2.6, -17.6, 2])
        const schale = ohne(0.2, schnitt(0.3, ohne(0.2, ei(B, [5.6 * bg, 5.4 * bg, 5.6 * bg]), ei(B, [4.8 * bg, 4.6 * bg, 4.8 * bg])), halb(B, [0, 1, 0])), ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 2 * PI; return ei([B[0] + cos(a) * 5 * bg, B[1] - 2.3 * bg, B[2] + sin(a) * 5 * bg], [0.75 * bg, 1.1 * bg, 0.75 * bg]) }))
        const kohlen = Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = sqrt(i / 15) * 3.9 * bg; return ei([B[0] + cos(a) * r, B[1] + 0.3 + (15 - i) * 0.1, B[2] + sin(a) * r], [1.35 * bg, 1.05 * bg, 1.3 * bg]) }), robe = weich(1.2, beule(rf, knitter(5, [0.3, 0.24, 0.3], 0.55), 1.3), rock(plus(S.H, [-0.2, 3, 0]), plus(S.H, [0, -23, -0.4]), 5.2, 10.8, { falten: 9, tiefe: 1.5, d: 0.4, saat: 4, saum: 1.4, platt: 0.85 }))
        return {
            zeug: Z, S, B, bg, boden: -28.2, blick: { gier: k ? -20 : -22, nick: k ? 17 : 8 }, rand: k ? [22, 18, 16, 20] : [40, 28, 28, 40],
            teile: [
                Z.teile[0], Z.teile[2], T("kapuze", "dunkelrobe", kapuze({ weit: 1.1, vor: 6.6, kipp: 0.0, spitz: 3, rillen: (x, y, z) => 0.3 * sin(z * 0.9 + y * 0.3) }), { fein: 0.14 }), teil("kragen", "dunkelrobe", weich(1.4, schnitt(0.6, dick(rf, 0.9), (x, y, z) => { const p = S.Rc.her([x, y, z]); return -2.4 + 0.9 * sin(p[0] * 1.2) - p[1] }), schal(plus(S.hals, [0, -0.6, 0.4]), 4, 1.5, { zahl: 5 })), undefined, { fein: 0.26 }),
                teil("robe", "dunkelrobe", robe, undefined, { e: 0.08, fein: 0.28 }), teil("stola", "robe", weich(0.3, streifen([[...S.Rc.hin([-2.6, 4.4, 4.6]), 1.5], [...S.Rc.hin([-2.4, -2, 5.8]), 1.5], [...plus(S.H, [-2.6, 0, 6.2]), 1.6], [...plus(S.H, [-3.4, -8, 8]), 1.8], [...plus(S.H, [-3.6, -16, 10]), 1.9]], [1, 0, 0.1], 0.3), streifen([[...S.Rc.hin([2.6, 4.4, 4.6]), 1.5], [...S.Rc.hin([2.4, -2, 5.8]), 1.5], [...plus(S.H, [2.4, 0, 6.2]), 1.6], [...plus(S.H, [2.6, -8, 8]), 1.8], [...plus(S.H, [2.8, -14, 9.6]), 1.9]], [1, 0, -0.1], 0.3)), undefined, { fein: 0.2, e: 0.05 }),
                teil("aermelL", "dunkelrobe", KUTTE(S, 0, { r: [2.8, 2.7, 3.6], bis: 0.62 }), undefined, { fein: 0.22 }), teil("aermelR", "dunkelrobe", KUTTE(S, 1, { r: [2.8, 2.7, 3.5], bis: 0.66 }), undefined, { fein: 0.22 }), teil("arme", "haut", vereint(armform(S, 0, { r: [1.8, 1.5, 1.2] }), armform(S, 1, { r: [1.8, 1.5, 1.2] })), undefined, { fein: 0.2 }), teil("handL", "haut", faust(S.hand[0], [0.12, 1, 0.12], gelenkpunkt(S, 0, 2.2), { g: g * 1.06, stange: 0.55 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handR", "haut", handoffen(S.hand[1], [0.1, 0.9, 0.5], [-0.3, 0.3, 0.9], { g: g * 1.05, spreiz: 0.8, krumm: 0.35 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("ring", "stahl", vereint(reif(plus(S.hand[0], [0, -3.4 * g, 0]), [0.3, 0.1, 1], 1.3, 0.42), walze(plus(S.hand[0], [0.1, -2.6 * g, 0]), plus(S.hand[0], [0.3, 3 * g, 0.3]), 0.62, 0.2), kugel(...plus(S.hand[0], [0.35, 3.1 * g, 0.35]), 0.95)), undefined, { fein: 0.15 }), teil("ketten", "stahl", vereint(...(k ? [2.9, 5.9] : [0.5, 2.6, 4.7]).map(a => (k ? p => schlauch([[...p[0], 0.62], [...p[2], 0.62]]) : kette)([plus(S.hand[0], [0, -4.6 * g, 0]), mitte(plus(S.hand[0], [0, -4.6 * g, 0]), [B[0] + cos(a) * 5.2 * bg, B[1] + 0.4, B[2] + sin(a) * 5.2 * bg], 0.5), [B[0] + cos(a) * 5.2 * bg, B[1] + 0.4, B[2] + sin(a) * 5.2 * bg]], k ? 1.0 : 0.85, k ? 0.32 : 0.26))), undefined, { fein: 0.13, sprung: 0.5 }),
                teil("becken", "becken", vereint(schale, reif(B, [0, 1, 0], 5.3 * bg, 0.65), walze(plus(B, [0, -6.2 * bg, 0]), plus(B, [0, -5 * bg, 0]), 1.6)), undefined, { fein: 0.2 }), teil("glutkern", "glut", ei(plus(B, [0, -0.6, 0]), [4.5 * bg, 4.2 * bg, 4.5 * bg]), undefined, { fein: 0.24 }), teil("kohlen", "kohle", vereint(...kohlen.filter((_, i) => i % 3)), undefined, { fein: 0.2 }), teil("gluehend", "glut", vereint(...kohlen.filter((_, i) => i % 3 === 0)), undefined, { fein: 0.2 }),
                teil("guertel", "seil", vereint(setze(reif([0, 0, 0], [0, 1, 0.05], 5.8, 0.55), { nach: plus(S.H, [0, 3, 0.4]) }), schlauch([[...plus(S.H, [1, 2.8, 6.4]), 0.5], [...plus(S.H, [1.4, -4, 8]), 0.45], [...plus(S.H, [1, -9, 9]), 0.75]])), undefined, { fein: 0.18 }), teil("fuesse", "haut", vereint(fuss(S.fuss[0], -26, 0, 1.15), fuss(S.fuss[1], 14, 0, 1.15)), undefined, { fein: 0.2 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => { falten(G, { stark: 0.6, saat: 3, stirn: 0, glabella: 1.2 }); nase(G, { kraft: 1.2 }); mund(G, { ecke: 0.2, rot: "#7A4A48", kraft: 1.1 }); for (const s of [-1, 1]) { auge(G, s, { offen: 0.62, unten: 0.42, iris: "#D8762A", falte: 0, traene: 1, neig: 0.14, weiss: "#FBF3DE" }); braue(G, s, { farbe: "#4A3A34", zug: -0.7, dicke: 0.9 }); G.strich([[s * 3.2, -1.8], [s * 3.4, -7.4]], 9, { farbe: "#7C7472", o: 0.8 }) } G.strich([[0, 9], [0, 3.4]], 10, { farbe: "#7C7472", o: 0.8 }) }, K.k ? 0.85 : 0.6)
        if (!K.k) { zehen(K, "fuesse", K.e.S.fuss[0], -26, 0, 1.15); zehen(K, "fuesse", K.e.S.fuss[1], 14, 0, 1.15) }
        const s = K.an("stola"); for (let i = 0; i < 4; i++) for (const x of [-3.0, 2.6]) { const y = 1 - i * 5; s.strich([[x - 0.9, y], [x, y + 1.2], [x + 0.9, y]], 4.4, { farbe: "#A83A28" }); s.strich([[x - 0.9, y - 1.4], [x, y - 0.2], [x + 0.9, y - 1.4]], 4.4, { farbe: "#A83A28" }) }
        const r = K.an("robe"); for (const x of [-7, 5.4, 7.6]) r.strich([[x * 0.7, -6], [x, -14], [x * 1.15, -25]], 3.6)
    },
    davor: K => {
        const { B, bg } = K.e, [X, Y] = K.P(plus(B, [0, 1.6, 0])), q = K.s; K.hinter(flamme(K, X - q * 1.6, Y + q, q * (K.k ? 11.4 : 13) * bg * 0.8, q * 6.8, { neig: -0.1, saat: 3 }), flamme(K, X + q * 2.4, Y + q, q * 10 * bg * 0.8, q * 5, { neig: 0.14, saat: 7 }))
        const [Xv, Yv] = K.P(plus(B, [0, 1.5, 3 * bg])), hf = K.k ? 1.16 : 1; K.dazu(flamme(K, Xv - q * 2.9 * bg, Yv, q * 6.4 * bg * hf, q * 3.6 * bg, { neig: -0.12, saat: 11, rand: 3.6 }), flamme(K, Xv + q * 2.7 * bg, Yv, q * 5.4 * bg * hf, q * 3.4 * bg, { neig: 0.16, saat: 5, rand: 3.6 }), flamme(K, Xv - q * 0.1, Yv + q * 0.3, q * 8.2 * bg * hf, q * 4.6 * bg, { neig: 0.04, saat: 8, rand: 3.6 }))
        for (let i = 0; i < (K.k ? 8 : 26); i++) { const x = X + (K.z() - 0.5) * q * 17, y = Y + q * 6 - K.z() * q * 24, r = (K.k ? 3 : 1.6) + K.z() * 3; K.dazu(`<path d="M${x.toFixed(1)} ${(y - r).toFixed(1)}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" fill="${i % 3 ? "#EE7A2A" : "#FBC04A"}"/>`) }
        // Embers on the ground
        for (let i = 0; i < (K.k ? 0 : 11); i++) { const [x, y] = K.P([B[0] + K.z.um(7), -28, B[2] + K.z.um(7)]), r = q * (0.5 + K.z() * 0.5); K.hinter(`<path d="M${(x - r).toFixed(1)} ${y.toFixed(1)}l${r * 0.7} ${-r * 0.7}l${r * 1.2} ${r * 0.3}l${-r * 0.4} ${r * 0.7}z" fill="${i % 2 ? "#EE7A2A" : "#C93F1E"}" stroke="${F.tinte}" stroke-width="${2.4 * K.dk}" stroke-linejoin="round"/>`) }
    }
}
