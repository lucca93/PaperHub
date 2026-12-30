// Animals and mutants. Quadrupeds stand with the head towards −x, the visible flank is at +z.
import { F, form, heller, linie, misch, zufall } from "./stift.mjs"
import { beule, dick, ei, glocke, halb, klemm, kugel, ohne, quader, raum, rausch3, reif, schlauch, schnitt, spiegel, stab, teil, vereint, walze, weich, weichstufe } from "./plastik.mjs"
import { buendel, kraus, locken, metall, stoff, strichfeld, webe } from "./kopf.mjs"
import { dorn, glied, glut, horn, klecks, lappen, laub, mass, rauh, schollen, seiten, setze, zotteln } from "./gegnerbau.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt } = Math
export const TIERE = {}

// Leg of a predator: points shoulder/hip … paw, then toes with claws in the zeh direction
export function pranke([x, y, z], { zeh = [-1, 0], g = 1, krallen = 0.9 } = {}) {
    const l = [ei([x + zeh[0] * 0.6 * g, y + 0.3 * g, z + zeh[1] * 0.6 * g], [1.9 * g, 1.25 * g, 1.55 * g])], n = [-zeh[1], zeh[0]], k = []
    for (const i of [-1.5, -0.5, 0.5, 1.5]) { const v = 1.9 - abs(i) * 0.35, a = [x + (zeh[0] * v + n[0] * i * 0.78) * g, y - 0.25 * g, z + (zeh[1] * v + n[1] * i * 0.78) * g]; l.push(ei(a, [0.82 * g, 0.85 * g, 0.72 * g])); k.push(dorn([a[0] + zeh[0] * 0.5 * g, a[1] + 0.1, a[2] + zeh[1] * 0.5 * g], [a[0] + zeh[0] * (0.7 + krallen) * g, a[1] - 0.55 * g, a[2] + zeh[1] * (0.7 + krallen) * g], 0.3 * g)) }
    return { fleisch: weich(0.45 * g, ...l), krallen: vereint(...k) }
}

// ---------------------------------------------------------------- Ash hound
const FELLZUG = (x, y, z) => y * 0.9 + x * 0.32 + z * 0.4
TIERE.aschhund = {
    stoffe: {
        fell: stoff("#A9A399", { webung: webe(FELLZUG, 1.5, 0.12), hell: "#D9D3C4", dunkel: "#77716F", tief: "#474347", licht: 0.78, schatten: 0.42, tiefab: 0.17, strich: strichfeld(0.5, 0.95, 0.35, 0.62), strichab: 0.4, schmutz: 0.3 }),
        horn: stoff("#5C534B", { strich: null }), maul: stoff("#B04A3C", { strich: null, dunkel: "#7A2F2A", tief: "#4A1C1E" }), zahn: stoff("#F4EBD2", { strich: null, dunkel: "#CDBB94", kreuz: null }), nase: stoff("#3A3336", { hell: "#8A8486", strich: null }),
        glut: stoff("#F6B23C", { hell: "#FFF0B0", dunkel: "#E88A24", tief: "#C85A18", strich: null, kreuz: null, licht: 0.3, schatten: 0.08, tiefab: 0.02, korn: 0 }), strick: stoff("#A9834C", { strich: strichfeld(1.4, 1, 0.2, 0.5), strichab: 0.7 })
    },
    bau: ({ k }) => {
        const g = k ? 1.36 : 1.14, Hk = raum({ gier: k ? 16 : 14, nick: 0, roll: k ? 6 : 8, um: [0, 0, 0], nach: k ? [-18, 1.4, 1] : [-18.4, 0.6, 1] }), T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.16, e: 0.04, sprung: 0.6 }, m))
        // Rib cage: ridges running diagonally to the back
        const rippen = (x, y, z) => { const u = x + 0.42 * y, t = weichstufe(-15, -10, x) * weichstufe(7, 2, x) * weichstufe(-6, -2, y) * weichstufe(6.5, 3.5, y); return t * 0.5 * (cos(u * 2.35) - 0.4) }
        const leib = weich(2.6, ei([-6, 1.4, 0], [9.4, 6.6, 4.9]), ei([3.5, 2.8, 0], [8.5, 3.8, 3.5]), ei([13.2, 2.4, 0], [5.6, 4.5, 3.9]), stab([-11, 5.8, 0], [-3, 6.8, 0], 2.3, 2), stab([-3, 6.8, 0], [14, 5.2, 0], 1.7, 2.2), glied([[-10.5, 3.8, 0, 4.6], [-14.5, 3.4, 0.4, 3.8], [-18.6, 1.6, 1.0, 3.1]], 2))
        const vorn = (z, a, b, c) => glied([[-9.6, 3.4, z * 0.8, 3.2], [a[0], a[1], z, 2.1], [b[0], b[1], z * 1.02, 1.35], [c[0], c[1], z, 1.25]], 1), hint = (z, a, b, c) => glied([[13, 1.6, z * 0.8, 4], [a[0], a[1], z * 1.12, 2.5], [b[0], b[1], z, 1.25], [c[0], c[1], z, 1.25]], 1.2)
        const p = [[-13.4, -22.6, 4.4], [-19.4, -22.6, -4.4], [11.4, -22.6, 4.8], [19, -22.6, -4.4]], pf = p.map((q, i) => pranke(q, { zeh: [-0.96, 0.2], g: 1.1 }))
        const beine = [vorn(4.2, [-7.4, -6.4], [-10.8, -14.6], [-12.4, -21.4]), vorn(-4.2, [-10.8, -5.6], [-16.4, -13.2], [-18.4, -21.4]), hint(4.6, [8.0, -7], [14.6, -14.8], [12.4, -21.6]), hint(-4.4, [12.4, -7.6], [20.6, -14], [20, -21.6])]
        const schaedel = weich(1.1, ei([0.6, 0.7, 0], [3.7, 3.1, 3.2]), glied([[-2.2, 0.3, 0, 2.1], [-6, -0.5, 0, 1.55], [-8.4, -0.8, 0, 1.3]], 0.8), ...seiten(s => stab([-2.2, 1.45, s * 1.5], [0.8, 2.3, s * 2.1], 0.8, 0.75)), ...seiten(s => ei([0.6, -1.4, s * 2.0], [2, 1.7, 1.1])), ...seiten(s => stab([-7.6, -0.9, s * 1.0], [-3, -1.4, s * 1.9], 0.55, 0.6)))
        const kiefer = weich(0.7, stab([0.4, -2.6, 0], [-6.4, -6.0, 0], 1.35, 0.95), ei([1, -2, 0], [2, 1.8, 2.3]))
        const ohr = (s, spitz) => ohne(0.2, weich(0.4, schlauch([[1.6, 2.4, s * 2.1, 1.15], [2.8, 5.0, s * 3.1, 1.0], spitz], { je: 4 })), ei([1.2, 4.6, s * 3.6], [0.8, 1.8, 0.8]))
        const oz = [], uz = []; for (let i = 0; i < (k ? 4 : 6); i++) for (const s of [-1, 1]) { const x = -8.2 + i * (k ? 1.9 : 1.25), w = 0.85 + i * 0.14, d = k ? 1.5 : 1; oz.push(dorn([x, -1.5 + i * 0.07, s * w], [x - 0.1, -2.6 * d - (i === 1 ? 1.7 : 0.1), s * w], (i === 1 ? 0.46 : 0.32) * d)); if (i < (k ? 0 : 5)) uz.push(dorn([x + 1.5, -5.4 + i * 0.52, s * (w - 0.12)], [x + 1.35, -4.2 + i * 0.48 + (i === 0 ? 0.8 : 0), s * (w - 0.05)], i === 0 ? 0.42 : 0.28)) }
        return {
            boden: -24, blick: { gier: k ? 46 : 44, nick: k ? 20 : 6, roll: 0 }, rand: k ? [22, 22, 22, 24] : [36, 40, 34, 44],
            teile: [
                teil("leib", "fell", beule(weich(1.3, leib, ...beine, ...pf.map(q => q.fleisch)), rippen, 1.2), undefined, { e: 0.07 }),
                T("kopf", "fell", schaedel), T("kiefer", "fell", kiefer), T("ohren", "fell", vereint(ohr(1, [4.8, 6.6, 4.2, 0.12]), ohr(-1, [3.6, 7.8, -3.9, 0.12]))),
                T("maul", "maul", weich(0.5, stab([-0.4, -2.0, 0], [-6.2, -4.2, 0], 1.05, 0.7), stab([-3, -3.4, 0.1], [-7.6, -4.9, 0.5], 0.8, 0.6))),
                T("zaehne", "zahn", vereint(...oz, ...uz), { fein: 0.1, e: 0.03, kontur: 0.6 }), T("nase", "nase", ei([-9.3, 0, 0], [0.85, 0.85, 1.05]), { fein: 0.14 }),
                T("augen", "glut", vereint(...seiten(s => ei([-2.55, 0.85, s * 1.95], [0.95, 0.72, 0.62]))), { fein: 0.1, e: 0.03, kontur: 0.9 }),
                teil("schwanz", "fell", horn([[17.5, 4.6, 0, 1.7], [22, 5.5, -0.4, 1.35], [26, 10.5, -1, 1.1], [27.5, 15.5, -1.4, 0.2]]), undefined, { fein: 0.25 }),
                teil("krallen", "horn", vereint(...pf.map(q => q.krallen)), undefined, { fein: 0.16, kontur: 0.8 }),
                teil("strick", "strick", vereint(setze(reif([0, 0, 0], [1, 0.3, -0.05], 4.1, 0.62), { nach: [-13.6, 3.2, 0.3] }), schlauch([[-14.6, -0.8, 2.2, 0.5], [-15, -4, 3.0, 0.42], [-14.4, -7.6, 3.4, 0.38], [-15.2, -10.4, 3.6, 0.55]])), undefined, { fein: 0.18 })
            ]
        }
    },
    malt: K => {
        const l = K.an("leib"), z = K.z
        // Mange: bald patches and scars on flank and haunch
        for (const [x, y, r] of [[11.4, 3.2, 1.7], [9.4, 1.6, 0.8], [-2.4, 4.6, 1.1], [13.6, 0.6, 0.6], [-12, 4.4, 0.8]]) { l.fleck(klecks(z, x, y, r * 1.18, { n: 13, wild: 0.6 }), "#8A5A4C", 0.9, 2); l.fleck(klecks(z, x, y, r, { n: 13, wild: 0.6 }), "#C98F78", 1, 2) }
        for (let i = 0; i < 3; i++) l.strich([[13 + i * 1.5, 5.4 - i * 0.2], [11.8 + i * 1.5, 2.6], [12 + i * 1.6, -0.4]], 4, { farbe: "#7A3A32" })
        l.strich([[-6.8, 0], [-8.2, -3], [-7.6, -6]], 4); l.strich([[8.8, 1], [9.6, -3], [8.6, -6]], 4)
        // Angry wrinkles on the snout
        const f = K.an("kopf"); if (!K.k) for (let i = 0; i < 3; i++) f.strich([[-6.6 + i * 1.1, 1.3 + i * 0.25], [-6.2 + i * 1.1, 0.4], [-6.6 + i * 1.2, -0.5]], 2.6)
        f.strich([[-4.2, 1.9], [-3, 2.6], [-1.2, 2.5], [0.4, 3.3]], K.k ? 5 : 4)
    },
    davor: K => {
        const f = { hell: "#EAE3D2", dunkel: "#38332F" }, m = K.k ? 0.4 : 1
        K.dazu(zotteln(K, "leib", 90 * m, (x, y) => [0.8, x < 0 ? 0.7 : 0.4], { ...f, lang: 1.7, saat: 4, wo: (x, y) => y > 5 ? 1 : 0.02, rand: 0.6 }), zotteln(K, "leib", 70 * m, (x, y) => [0.5, -1], { ...f, lang: 1.2, saat: 9, wo: (x, y) => y < -1 && y > -19 ? 0.7 : 0.15, rand: 0.5 }))
        K.dazu(zotteln(K, "schwanz", 34 * m, () => [0.7, 0.6], { ...f, lang: 2, saat: 6, rand: 0.8 }), zotteln(K, "kopf", 14 * m, () => [1, 0.5], { ...f, lang: 1.2, saat: 8, wo: x => x > 0 ? 1 : 0 }))
        K.dazu(...seiten(s => glut(K, [-3.0 * (K.k ? 1.36 : 1.14), 0.95, s * 2.5], K.k ? 1.15 : 0.72, { raum: K.raum("kopf"), strahlen: K.k ? 0 : 7 })))
        if (!K.k) for (let i = 0; i < 24; i++) { const x = K.z() * K.W, y = K.z() * K.W * 0.7, r = 1.5 + K.z() * 3; K.hinter(form(`M${x} ${y}l${r * 2} ${-r}l${r} ${r * 2}l${-r * 2} ${r}z`, i % 5 ? "#8F897F" : "#E08A2E", 0.8)) }
    }
}

// ---------------------------------------------------------------- Bark boar
// Hoof with two toes, front at −x
export const huf = ([x, y, z], g = 1) => vereint(...[-1, 1].map(s => schnitt(0.2, weich(0.5, ei([x - 0.9 * g, y - 0.2 * g, z + s * 0.95 * g], [2.0 * g, 1.5 * g, 1.0 * g]), stab([x, y + 1.2 * g, z + s * 0.6 * g], [x - 0.4 * g, y - 0.4 * g, z + s * 0.9 * g], 1.05 * g)), halb([0, y - 1.35 * g, 0], [0, -1, 0]))))
TIERE.borkenkeiler = {
    stoffe: {
        fell: stoff("#8E7157", { webung: webe((x, y, z) => y * 0.8 + x * 0.5 + z * 0.3, 1.4, 0.13), hell: "#BD9C78", dunkel: "#604A3D", tief: "#3B2E2A", schatten: 0.42, strich: strichfeld(0.6, 0.9, 0.3, 0.62), strichab: 0.42 }),
        rinde: stoff("#A08D70", { webung: webe((x, y, z) => x * 0.8 + z * 0.6 + y * 0.12, 1.3, 0.16), hell: "#CDBD9A", dunkel: "#6E5D49", tief: "#40352C", strich: strichfeld(0.9, 0.18, 0.5, 0.6), strichab: 0.5, kreuz: null }),
        ruessel: stoff("#B27E6A", { strich: null, dunkel: "#7F4F45" }), hauer: stoff("#E9D9B2", { dunkel: "#B79B6C", strich: strichfeld(0.4, 1, 0.3, 0.6), strichab: 0.4, kreuz: null }), huf: stoff("#4C423A", { hell: "#8B7D6C", strich: null }), auge: stoff("#E9A13A", { hell: "#FFE79A", strich: null, kreuz: null, licht: 0.3, schatten: 0.05, tiefab: 0 }), ast: stoff("#7B6246"), pilz: stoff("#D8A35C", { hell: "#F0CF92", strich: null })
    },
    bau: ({ k, z }) => {
        const Hk = raum({ gier: 6, roll: k ? 12 : 14, nach: k ? [-13.6, 0.4, 0.8] : [-14.4, -0.6, 0.8] }), g = k ? 1.14 : 1, T = (n, st, f, m = {}) => teil(n, st, mass(f, g), Hk, Object.assign({ fein: 0.17, e: 0.04, sprung: 0.6 }, m))
        const leib = weich(3.2, ei([-6, 2.4, 0], [9.6, 9.4, 7.2]), stab([-8, 9.0, 0], [0, 8.2, 0], 4.2, 3.6), ei([4, 0.8, 0], [9.6, 7.6, 6.9]), ei([11.5, 1.6, 0], [6.8, 7, 6.2]), stab([-10, 3, 0], [-15.4, 0.6, 0.6], 6.2, 4.6))
        const vor = (z0, a, b, c) => glied([[-8, -2, z0 * 0.75, 4.4], [a[0], a[1], z0, 2.6], [b[0], b[1], z0, 1.35], [c[0], c[1], z0, 1.1]], 1.0), hin = (z0, a, b, c) => glied([[11.5, -1, z0 * 0.75, 5], [a[0], a[1], z0, 2.8], [b[0], b[1], z0, 1.35], [c[0], c[1], z0, 1.15]], 1.1)
        const beine = [vor(4.8, [-7.6, -9], [-9.6, -14.2], [-9.4, -18.6]), vor(-4.8, [-12.4, -8.6], [-18, -10.4], [-19.2, -14.4]), hin(5, [9.4, -8.6], [14, -13.6], [12.8, -18.6]), hin(-4.8, [14, -8.6], [19.4, -13.4], [18.6, -18.6])]
        const hufe = [[-9.8, -19.9, 4.8], [-19.8, -15.8, -4.8], [12.4, -19.9, 5], [18.2, -19.9, -4.8]]
        const kante = (x, zz) => 3.4 + 1.5 * sin(x * 0.9 + 1) + 1.2 * sin(x * 2.1 + zz) - 0.06 * abs(x + 5)
        const rinde = schnitt(0.4, beule(dick(leib, 1.15), schollen(5, [0.2, 0.17, 0.26], 0.3, 1.3), 2.6), (x, y, zz) => (kante(x, zz) - y) * 0.7, (x, y, zz) => (-13.4 + 0.8 * sin(y * 1.4) - x) * 0.8, (x, y, zz) => (x - 13.6 - 1.4 * sin(y * 1.1)) * 0.8)
        const schaedel = weich(1.6, ei([-0.5, 1.2, 0], [5.2, 4.8, 4.2]), glied([[-3, -0.6, 0, 3.5], [-7.5, -2.6, 0, 2.6], [-11.6, -4.2, 0, 2.05]], 1.4), stab([-0.6, -2.8, 0], [-9, -5.8, 0], 2.5, 1.5), ...seiten(s => stab([-3.4, 2.2, s * 2.3], [0.4, 3.6, s * 3], 1.0, 1.1)))
        const stirn = schnitt(0.3, beule(dick(schaedel, 0.75), schollen(9, [0.32, 0.25, 0.4], 0.32, 1), 2.2), (x, y, zz) => (0.4 + 0.32 * (-x) * -1 + 0.5 * sin(zz * 2 + x) - y) * 0.7, (x) => (-8.6 - x) * 0.9)
        const aeste = [], p = k ? 4 : 6; for (let i = 0; i < p; i++) { const x = -9 + i * (k ? 4.6 : 3.4), q = z.um(2.6), h = 3 + z() * 3.4, s = z.um(1.6) + 1; aeste.push(schlauch([[x, 11 - i * 0.35, q, 0.85], [x + s * 0.5, 13 - i * 0.3 + h * 0.4, q * 1.2, 0.62], [x + s * 1.6, 12.6 - i * 0.3 + h, q * 1.5, 0.12]]), stab([x + s * 0.7, 13.4 - i * 0.3 + h * 0.45, q * 1.25], [x + s * 0.7 - 2, 14.4 - i * 0.3 + h * 0.8, q * 1.2 + 0.6], 0.4, 0.1)) }
        return {
            boden: -21, blick: { gier: k ? 42 : 38, nick: k ? 20 : 6 }, rand: k ? [20, 20, 20, 22] : [34, 34, 34, 40],
            teile: [
                teil("leib", "fell", weich(1.4, leib, ...beine), undefined, { e: 0.07 }), teil("rinde", "rinde", rinde, undefined, { e: 0.07, fein: 0.3, sprung: 0.5 }), teil("hufe", "huf", vereint(...hufe.map(h => huf(h, 0.82))), undefined, { fein: 0.2 }),
                T("kopf", "fell", schaedel), T("stirn", "rinde", stirn, { sprung: 0.4 }), T("ruessel", "ruessel", ohne(0.25, walze([-11.4, -4.1, 0], [-13.2, -4.7, 0], 2.25, 0.5), ...seiten(s => ei([-13.3, -4.5, s * 0.85], [0.7, 0.55, 0.42])))),
                T("ohren", "fell", ohne(0.25, vereint(...seiten(s => schlauch([[1.2, 4.4, s * 3.4, 1.3], [2.2, 6.4, s * 4.8, 1.3], [3.8, 8.4, s * 5.4, 0.15]]))), ...seiten(s => ei([1.4, 6.6, s * 5.6], [0.9, 1.9, 0.8])))),
                T("hauer", "hauer", vereint(...seiten(s => horn([[-6.6, -5.0, s * 1.9, 1.05], [-8.6, -5.2, s * 4.0, 1.05], [-10.6, -3.0, s * 5.6, 0.9], [-11.4, 0.6, s * 5.8, 0.6], [-10.6, 3.6, s * 5.0, 0.08]])), ...seiten(s => horn([[-9.4, -4.0, s * 1.6, 0.8], [-10.8, -3.0, s * 3.0, 0.7], [-11.8, -0.8, s * 3.4, 0.1]])))),
                T("augen", "auge", vereint(...seiten(s => kugel(-3.3, 1.0, s * 3.35, 0.72))), { fein: 0.12 }),
                teil("aeste", "ast", vereint(...aeste), undefined, { fein: 0.18, e: 0.04 }), teil("pilze", "pilz", vereint(...[[-2.4, 8.4, 6.2], [0.4, 7.0, 7.2], [-5, 7.6, 7.0], [7.8, 6.2, 6.4]].map(([a, b, c]) => schnitt(0.2, ei([a, b, c], [1.7, 1.0, 1.7]), halb([0, b - 0.25, 0], [0, -1, 0])))), undefined, { fein: 0.18 }),
                teil("schwanz", "fell", horn([[17.4, 3.4, 0, 0.9], [20.4, 2.6, 0.6, 0.6], [22, -0.4, 1, 0.5], [21.6, -3, 1, 0.3]]), undefined, { fein: 0.2 })
            ]
        }
    },
    malt: K => {
        const l = K.an("leib"); l.strich([[-3.4, -3], [-4.6, -7], [-6, -9.6]], 4); l.strich([[7, -2], [7.8, -6], [7, -9]], 4)
        const f = K.an("kopf"); for (let i = 0; i < 3; i++) f.strich([[-9.4 + i * 1.5, -1.6 + i * 0.6], [-9 + i * 1.5, -2.8 + i * 0.5], [-9.4 + i * 1.6, -4]], 3)
        f.strich([[-5.4, -4.6], [-2.4, -4.2], [0.4, -2.6]], 4)
    },
    davor: K => {
        const f = { hell: "#D8B88E", dunkel: "#33261E" }, m = K.k ? 0.45 : 1
        K.dazu(zotteln(K, "leib", 130 * m, (x, y) => [0.7, -0.9], { ...f, lang: 1.8, saat: 4, wo: (x, y) => y < 4 && y > -15 ? 1 : 0.1, rand: 0.5 }), zotteln(K, "kopf", 40 * m, () => [1, -0.3], { ...f, lang: 1.4, saat: 8, wo: x => x > -5 ? 1 : 0.05 }), zotteln(K, "schwanz", 10 * m, () => [0.4, -1], { ...f, lang: 2.2, saat: 3, rand: 1 }))
        K.dazu(laub(K, "aeste", K.k ? 10 : 30, { farben: ["#66753A", "#8A9A4A", "#B4BC66", "#47552C"], gross: K.k ? 1.9 : 1.5, saat: 5, rand: 1 }), laub(K, "rinde", K.k ? 8 : 42, { farben: ["#66753A", "#7F8E44", "#A5AE5C", "#4B582F"], gross: 0.8, saat: 6, rand: 0.2, wo: (x, y) => y > 7 ? 0.9 : 0.1 }))
        K.dazu(...seiten(s => glut(K, [-3.9 * (K.k ? 1.14 : 1), 1.0, s * 3.8], K.k ? 0.95 : 0.62, { raum: K.raum("kopf"), strahlen: K.k ? 0 : 6 })))
        // Churned-up earth under the pawing hoof
        if (!K.k) for (let i = 0; i < 16; i++) { const [x, y] = K.P([-20 + K.z.um(5), -20.6, -3 + K.z.um(3)]), r = 3 + K.z() * 6, h = K.z() * 60; K.dazu(`<path d="M${(x - r).toFixed(1)} ${(y - h).toFixed(1)}l${r} ${-r}l${r * 1.2} ${r * 0.6}l${-r * 0.4} ${r}l${-r * 1.2} ${r * 0.2}z" fill="${i % 3 ? "#7B6246" : "#A08D70"}" stroke="${F.tinte}" stroke-width="2.4" stroke-linejoin="round"/>`) }
    }
}

// ---------------------------------------------------------------- Spitting toad
TIERE.spuckkroete = {
    stoffe: {
        haut: stoff("#8C9A55", { hell: "#BFC77F", dunkel: "#5E6B3C", tief: "#39432B", schatten: 0.42, strich: strichfeld(0.6, 0.75, 0.3, 0.7), strichab: 0.36, unruhe: 0.09, muster: (b, fl, T) => { const d = fl(i => sin(b.px[i] * 0.62 + 1.3 * sin(b.pz[i] * 0.5)) * sin(b.pz[i] * 0.55 + b.py[i] * 0.5 + 1) > 0.5 && b.py[i] > -2, 20); return d ? form(d, "#5C5A34", 0.5) : "" } }),
        bauch: stoff("#D9CE96", { hell: "#F0E8BC", dunkel: "#A79A62", strich: strichfeld(0.1, 1, 0.2, 0.75), strichab: 0.42 }), sack: stoff("#C9D158", { hell: "#F2F2A8", dunkel: "#8FA035", tief: "#5F7328", glanz: 0.3, licht: 0.66, schatten: 0.36, strichab: 0.3 }), auge: stoff("#E6A936", { hell: "#FBD777", dunkel: "#B5701F", strich: null, kreuz: null, licht: 0.6, glanz: 0.3 }),
        lid: stoff("#77853F", { hell: "#AAB56A", dunkel: "#4E5A32" }), maul: stoff("#9C4B49", { dunkel: "#642C30", tief: "#3D1A20", strich: null }), schleim: stoff("#B7D53A", { hell: "#EDF7A0", dunkel: "#7FA022", strich: null, kreuz: null, glanz: 0.25 }), zunge: stoff("#C9706B", { strich: null })
    },
    bau: ({ k, z }) => {
        const warzen = [], dz = z; for (let i = 0; i < 46; i++) { const a = dz() * 2 * PI, h = dz(), r = 0.5 + dz() * 0.75; warzen.push([sin(a) * (4 + h * 9), 8.5 - h * h * 6.5, -4 + cos(a) * (3 + h * 8), r]) }
        const roh = weich(3.5, ei([0, -2.6, -3], [14.2, 11, 12.4]), ei([0, 2.2, 5], [12, 7.4, 8.6]), ei([0, 1, 9], [10.8, 4.6, 6.4])), wz = warzen.map(([x, y, q, r]) => { for (let i = 0; i < 12; i++) { const d = roh(x, y, q); if (abs(d) < 0.1) break; y -= d * 0.6 * Math.sign(y || 1) } return kugel(x, y, q, r) })
        const spalt = schlauch([[-11.6, 1.6, 6.5, 0.5], [-8, -0.2, 12.4, 0.75], [0, -0.9, 16, 0.95], [8, -0.2, 12.4, 0.75], [11.6, 1.6, 6.5, 0.5]])
        const arm = s => glied([[s * 9, -3.5, 5, 4], [s * 15.4, -7.4, 6.6, 2.5], [s * 13.6, -13.4, 11, 2], [s * 13.4, -15.6, 12.4, 1.6]], 1.4), bein = s => weich(1.4, ei([s * 13.2, -7.6, -5.5], [5.4, 7.4, 8.2]), glied([[s * 15, -10, 2, 3.8], [s * 18.6, -14, -2, 2.4], [s * 17.6, -16, 3.4, 1.8]], 1.4))
        const zehen = (x, y, q, s, w, n = 4) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.52 + s * w, l = 5.2 - abs(i - 1.5) * 0.5, e = [x + sin(a) * l, y - 0.5, q + cos(a) * l]; return weich(0.5, stab([x, y, q], e, 1.05, 0.5), kugel(e[0], e[1], e[2], 0.85)) })
        const fuesse = weich(0.8, ...seiten(s => weich(0.8, ...zehen(s * 13.4, -16, 12.4, s, 0.25))), ...seiten(s => weich(0.8, ...zehen(s * 17.8, -16.2, 3.6, s, 0.9))))
        const R = (s, p) => [s * p[0], p[1], p[2]], blase = k ? 1.12 : 1
        return {
            boden: -17.4, blick: { gier: -24, nick: k ? 22 : 9 }, rand: k ? [20, 20, 20, 22] : [36, 40, 36, 40],
            teile: [
                teil("haut", "haut", ohne(0.5, weich(1.1, weich(0.7, roh, ...wz), ...seiten(arm), ...seiten(bein), fuesse), spalt, ei([0, -0.9, 14.2], [7.6, 1.5, 3])), undefined, { e: 0.06, fein: 0.28 }),
                teil("bauch", "bauch", schnitt(0.6, dick(roh, 0.25), (x, y, q) => (y + 2.4 - 0.05 * x * x * 0.4) * 0.8, (x, y, q) => (abs(x) - 9 + 0.3 * y * 0) * 0.8, (x, y, q) => 2 - q), undefined, { e: 0.08 }),
                teil("saecke", "sack", vereint(...seiten(s => ei([s * 11.6, -3.8, 10.4], [6.2 * blase, 6.0 * blase, 5.8 * blase])), ei([0, -7.4, 12.6], [6.4 * blase, 5 * blase, 4.8 * blase])), undefined, { fein: 0.25 }),
                teil("lider", "lid", vereint(...seiten(s => schnitt(0.2, ei([s * 6.8, 9.4, 7.6], [3.9, 3.9, 3.9]), halb([s * 6.8, 8.9, 8.6], [s * 0.25, -0.62, 0.95])))), undefined, { fein: 0.2 }),
                teil("augen", "auge", vereint(...seiten(s => ei([s * 6.9, 9.2, 7.9], [3.35, 3.35, 3.35]))), undefined, { fein: 0.2 }),
                teil("maul", "maul", ei([0, -0.6, 10.6], [9.6, 1.6, 5]), undefined, { fein: 0.2 }), teil("zunge", "zunge", weich(0.5, ei([-0.6, -1.0, 13.6], [3.6, 0.8, 2.6]), stab([-1, -1.1, 15], [-1.8, -2.4, 17.2], 1.5, 1.2)), undefined, { fein: 0.2 }),
                teil("schleim", "schleim", vereint(schlauch([[-2.2, -2.2, 17.4, 1.0], [-2.4, -5.4, 18, 0.5], [-2.4, -8.4, 18, 0.42], [-2.5, -10.6, 18, 0.95]]), schlauch([[4.6, -1.4, 15.2, 0.8], [5, -4, 16, 0.35], [5, -5.8, 16.2, 0.65]]), schlauch([[-7, -0.8, 13.4, 0.7], [-7.4, -3.6, 14.6, 0.3], [-7.4, -4.6, 14.8, 0.5]]), ...(k ? [] : [schnitt(0.2, weich(0.8, ei([-3, -17.4, 19], [3.6, 0.8, 2.4]), ei([0.4, -17.4, 20.4], [2, 0.7, 1.4]), ei([-6.4, -17.4, 20], [1.6, 0.6, 1.2])), halb([0, -17.4, 0], [0, -1, 0]))])), undefined, { fein: 0.18, e: 0.04 })
            ]
        }
    },
    malt: K => {
        const s = K.an("saecke"); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.85, x = q * 11.6, y = -3.8, z0 = 10.4; const P = r => [x + cos(a) * r * 0.9, y + sin(a) * r * 0.9, z0 + sqrt(max(0.1, 36 - r * r * 0.9)) + 0.2]; s.strich([P(1.2), P(2.8), [P(4.2)[0] + 0.5, P(4.2)[1] + 0.3, P(4.2)[2]], P(5.6)], 2.4, { farbe: "#7D8E2C" }) }
        for (let i = 0; i < 4; i++) s.strich([[-4 + i * 2.6, -5.6], [-4.4 + i * 2.8, -8], [-3.6 + i * 2.4, -11]], 2.4, { farbe: "#7D8E2C" })
        const b = K.an("bauch"); for (let i = 0; i < 4; i++) b.strich([[-8, -9.6 - i * 1.7], [0, -10.8 - i * 1.7], [8, -9.6 - i * 1.7]], 2.6, { o: 0.6 })
        const h = K.an("haut"); h.strich([[-2.4, 4.6], [-2.8, 5.4]], 5); h.strich([[2.4, 4.6], [2.8, 5.4]], 5)
        // Horizontal pupils
        const a = K.an("augen"); for (const q of [-1, 1]) a.fleck([[q * 6.9 - 2.1, 9.0], [q * 6.9 - 1, 9.8], [q * 6.9 + 1, 9.8], [q * 6.9 + 2.1, 9.0], [q * 6.9 + 1, 8.3], [q * 6.9 - 1, 8.3]], F.tinte), a.fleck([[q * 6.9 - 1.5, 10.4], [q * 6.9 - 0.9, 10.9], [q * 6.9 - 0.4, 10.4], [q * 6.9 - 0.9, 10.0]], "#FFF8DC")
    }
}
