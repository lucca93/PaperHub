// Machines: sweeper drone, sentry gun, strider, patch spider, rolling bomb, plus the player's own turret. Looking towards +z.
import { F, form, zufall } from "./stift.mjs"
import { beule, dick, ei, halb, kugel, ohne, quader, raum, reif, schlauch, schnitt, stab, teil, vereint, walze, weich } from "./plastik.mjs"
import { kette, metall, stoff, strichfeld, trichter } from "./kopf.mjs"
import { dorn, eins, entlang, glut, klecks, mass, minus, mitte, plus, qualm, ringe, seiten, setze, staub, weit, wellrohr, zahnrad } from "./gegnerbau.mjs"
import { brett, KLEID, raumauf, reifen, tasche } from "./gegner-ruest.mjs"

const { abs, sin, cos, PI, max, min, hypot, atan2, floor } = Math
export const MASCHINEN = {}

// Strut between two points: box with height h and depth d (half units)
export const traeger = (a, b, h, d, rund = 0.25, oben = [0, 1, 0.01]) => { const l = weit(a, b); return setze(quader([l / 2, 0, 0], [l / 2, h, d], rund), entlang(a, b, oben)) }
// Hydraulic cylinder: thick tube, thin rod
export const zylinder = (a, b, r = 0.9, t = 0.55) => { const m = mitte(a, b, t); return { rohr: walze(a, m, r, 0.2), stange: walze(m, b, r * 0.5) } }
// Circle of rivets around an axis
export const nietkreis = (p, n, R, zahl, r = 0.4) => { const e = entlang(p, plus(p, n), [0.02, 1, 0.01]); return vereint(...Array.from({ length: zahl }, (_, i) => { const a = i / zahl * 2 * PI, q = e.hin([0, cos(a) * R, sin(a) * R]); return kugel(q[0], q[1], q[2], r) })) }
// Pattern for a material: stripes where feld(x, y, z) lies in the second half of a period
export const gestreift = (feld, farbe, wo = () => true, o = 1) => (b, fl) => { const d = fl(i => ((feld(b.px[i], b.py[i], b.pz[i]) % 1) + 1) % 1 > 0.5 && wo(b.px[i], b.py[i], b.pz[i]), 6); return d ? form(d, farbe, o) : "" }
export const LAMPE = (f, hell) => stoff(f, { hell, licht: 0.35, schatten: 0.06, tiefab: 0, strich: null, kreuz: null, korn: 0 })
export const WERK = {
    ...KLEID, blech: metall("#9AA5A2", { rost: 1, hell: "#CDD5CD", licht: 0.78 }), grau: metall("#6F7A7D", { rost: 1, hell: "#A9B3B2", licht: 0.76 }), blank: metall("#C3CBC8", { hell: "#F2F4EA" }), innen: stoff("#4B4A4C", { hell: "#7F807E", dunkel: "#343437", strich: null })
}

// ---------------------------------------------------------------- Sweeper drone
const buerste = ([x, y, z], r, h, zahl) => { const f = stab([x, y + h * 0.5, z], [x, y - h * 0.1, z], r * 0.42, r * 0.86), w = (X, Z) => atan2(Z - z, X - x); return schnitt(0.2, (X, Y, Z) => { const q = hypot(X - x, Z - z), t = q / r; return (f(X, Y, Z) + 0.6 * max(0, cos(w(X, Z) * zahl + q * 0.5)) * t) * 0.75 }, halb([0, y - h * 0.36, 0], [0, -1, 0])) }
MASCHINEN.kehrdrohne = {
    stoffe: {
        ...WERK, huelle: stoff("#D9A441", { hell: "#F4D184", dunkel: "#A06F2B", tief: "#5E4122", rost: 2, strichab: 0.34, glanz: 0.12 }), schild: stoff("#E3B24A", { hell: "#F6D88C", dunkel: "#AC7C32", rost: 1, strichab: 0.3, muster: gestreift((x, y) => (x + y * 0.9) / 4.4, "#37322F") }), borste: stoff("#B8583A", { hell: "#E48C60", dunkel: "#7A3427", strich: null, kreuz: null }), rot: LAMPE("#E4422A", "#FFC29A"), orange: LAMPE("#F08A2A", "#FFE0A0"), zahn: metall("#D5D8CE")
    },
    bau: ({ k }) => {
        const g = k ? 1.12 : 1, bx = 12.6, bz = 9.6, H = schnitt(0.7, ei([0, -7.5, -1], [16, 17, 14.6]), halb([0, -7.6, 0], [0, -1, 0]), halb([0, 0, 9.2], [0, 0.34, 1]), halb([0, 7.4, 0], [0, 1, -0.05]))
        return {
            boden: -15, blick: { gier: -26, nick: k ? 24 : 13 }, rand: k ? [22, 22, 30, 36] : [44, 50, 60, 46],
            teile: [
                teil("huelle", "huelle", ohne(0.15, H, ...seiten(s => quader([s * 13.4, -1.5, -3], [3, 0.45, 3.4])), ...seiten(s => quader([s * 13.4, 0.4, -3], [3, 0.45, 3.4]))), undefined, { e: 0.05 }),
                teil("deckel", "blech", vereint(walze([0, 7, -1], [0, 8.4, -1], 6.4, 0.4), nietkreis([0, 8.4, -1], [0, 1, 0], 5.4, 8, 0.45)), undefined, { fein: 0.2 }),
                teil("schild", "schild", schnitt(0.3, dick(H, 0.55), quader([0, -4.4, 10], [15, 3, 7])), undefined, { fein: 0.22, e: 0.05 }),
                teil("fahrwerk", "innen", quader([0, -9.6, -1], [12.4, 2.4, 11.6], 1.4), undefined, { fein: 0.25 }),
                // Eye in its own housing
                teil("augenrohr", "grau", vereint(reif([0, 2.4, 9.4], [0, 0.32, 1], 3.9, 0.9, 1.5), nietkreis([0, 2.9, 10.6], [0, 0.32, 1], 3.9, 6, 0.4)), undefined, { fein: 0.18 }), teil("auge", "innen", walze([0, 1.8, 7.4], [0, 2.3, 9.2], 3.7), undefined, { fein: 0.2 }), teil("linse", "rot", ei([0, 2.5, 9.0], [2.3, 2.3, 1.4]), undefined, { fein: 0.15 }),
                // Suction maw with blades
                teil("maul", "grau", ohne(0.2, quader([0, -10.6, 11.4], [7.2, 2.9, 3.2], 0.8), quader([0, -12, 13.6], [6, 1.9, 3])), undefined, { fein: 0.2 }), teil("klingen", "zahn", vereint(...[-5, -3, -1, 1, 3, 5].map(x => dorn([x, -10.6, 14], [x * 1.05, -14.2, 14.9], 0.95, 0.05))), undefined, { fein: 0.15, e: 0.03 }),
                // Brushes on booms
                ...seiten(s => teil("besen" + s, "borste", mass(buerste([s * bx / g, -10.6 / g, bz / g], 8.4, 6.2, 15), g), undefined, { fein: 0.3, e: 0.05, sprung: 0.5 })), teil("naben", "blech", vereint(...seiten(s => walze([s * bx, -7.8, bz], [s * bx, -4.6, bz], 3.1, 0.5)), ...seiten(s => zahnrad([s * bx, -4.4, bz], [0, 1, 0], 1.9, 0.5, 8, 0.5))), undefined, { fein: 0.2 }),
                teil("ausleger", "grau", vereint(...seiten(s => traeger([s * 6, -5.4, 5], [s * bx, -5.8, bz], 0.9, 1.1))), undefined, { fein: 0.2 }),
                // Scrap in the bristles
                teil("scherben", "zahn", vereint(...[[-17, -9.8, 13.6, -18.8, -7.6, 15.6], [-9.6, -10.6, 16, -8.8, -8.6, 18.4], [17.2, -10, 13.2, 19, -7.6, 14.8], [10.6, -10.8, 16.4, 11.6, -9, 18.6]].map(([a, b, c, d, e, f]) => stab([a, b, c], [d, e, f], 0.85, 0.08))), undefined, { fein: 0.15 }),
                teil("raeder", "gummi", vereint(...seiten(s => reifen([s * 13.6, -10.4, -5.6], [1, 0, 0], 3.1, 1.5, { stollen: 14, quer: 1.7 }))), undefined, { fein: 0.22 }), teil("radkappe", "blech", vereint(...seiten(s => walze([s * 12.6, -10.4, -5.6], [s * 14.8, -10.4, -5.6], 1.9, 0.3))), undefined, { fein: 0.2 }),
                // Warning light, hose, antenna
                teil("sockel", "grau", walze([4.4, 8, -2.6], [4.4, 10, -2.6], 2.1, 0.3), undefined, { fein: 0.16 }), teil("leuchte", "orange", weich(0.4, walze([4.4, 10, -2.6], [4.4, 12.4, -2.6], 1.7, 0.4), kugel(4.4, 12.4, -2.6, 1.7)), undefined, { fein: 0.15 }), teil("gitter", "dunkel", vereint(reif([4.4, 11.6, -2.6], [0, 1, 0], 2.1, 0.22), ...[0.4, 1.97, 3.54, 5.1].map(a => stab([4.4 + 2.1 * cos(a), 9.8, -2.6 + 2.1 * sin(a)], [4.4 + 1.2 * cos(a), 14, -2.6 + 1.2 * sin(a)], 0.22))), undefined, { fein: 0.1 }),
                teil("schlauch", "gummi", wellrohr([[-4.4, 8.4, 0], [-7, 12.6, 1], [-13.4, 11.4, 2], [-16.4, 4.6, 3.4], [-15, -2.6, 6.2], [-12.8, -4.6, 8.6]], 1.25, { ab: 1.3 }), undefined, { fein: 0.2, e: 0.05 }), teil("antenne", "dunkel", vereint(schlauch([[-4, 8, -7, 0.35], [-4.6, 14, -8, 0.25], [-6.6, 20, -9, 0.2]]), kugel(-6.6, 20, -9, 0.6)), undefined, { fein: 0.1 })
            ]
        }
    },
    malt: K => {
        const h = K.an("huelle"), z = K.z; h.strich([[-9.6, 4.6], [-4.6, 6.2]], 4); h.strich([[-3.4, -0.8], [-2.4, -2]], 3)
        for (const [x, y, r] of [[-9, 2.4, 1.5], [7.6, 4.4, 1.2], [10.4, 0.4, 1.4]]) h.fleck(klecks(z, x, y, r, { n: 12, wild: 0.6 }), "#8E6A3A", 0.8, 2)
        h.strich([[5.6, 3.6], [8.2, 1.2], [9, 1.6]], 3, { farbe: "#F9E6B0" })
        // Bristles: tufts from the hub to the rim, alternating light and dark, ink in between
        const g = K.k ? 1.12 : 1, n = K.k ? 26 : 46; for (const s of [-1, 1]) { const b = K.an("besen" + s, { spiel: 2.6 }), c = [s * 12.6 / g, 9.6 / g]; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + z() * 0.08, w = a + 0.22, P = (r, y, u) => [(c[0] + cos(u) * r) * g, y * g, (c[1] + sin(u) * r) * g]; b.strich([P(3.6, -7.4, a), P(5.6, -9.8, a + 0.1), P(7.9 + z() * 0.5, -12.8, w)], i % 3 === 0 ? 4.6 : 5.4, { farbe: i % 3 === 0 ? F.tinte : i % 3 === 1 ? "#F0A070" : "#7A3427", an: 0.5, ab: 0.4 }) } }
    },
    davor: K => {
        K.dazu(glut(K, [0, 2.7, 10.2], K.k ? 1.9 : 1.5, { farbe: "#E4422A", kern: "#FFE3C2", strahlen: K.k ? 0 : 8, spiel: 2 }))
        const [x, y] = K.P([4.4, 12, -2.6]), q = K.s; for (let i = 0; i < 7; i++) { const a = -PI + 0.25 + i * 0.44; K.hinter(K.feder([[x + cos(a) * q * 4, y + sin(a) * q * 4], [x + cos(a) * q * (6 + i % 2 * 1.2), y + sin(a) * q * (6 + i % 2 * 1.2)]], K.k ? 9 : 7, { farbe: "#E8872B" })) }
        // Swirling dust in front of the brushes
        if (!K.k) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = K.z() * 2 - 1, [X, Y] = K.P([s * 12.6 + a * 10, -13.6 + K.z() * 5, 19 + K.z.um(2)]), r = 2 + K.z() * 5; K.dazu(`<path d="M${X.toFixed(1)} ${Y.toFixed(1)}l${r} ${-r * 0.7}l${r * 0.8} ${r}l${-r} ${r * 0.5}z" fill="${i % 3 ? "#A69A84" : "#6D6355"}" stroke="${F.tinte}" stroke-width="1.8"/>`) }
    }
}

// ---------------------------------------------------------------- Sentry gun: tripod, twin barrels, lens
MASCHINEN.wachgeschuetz = {
    stoffe: { ...WERK, turm: stoff("#8FA0A6", { hell: "#C4D0CF", dunkel: "#5F6E77", tief: "#38434B", rost: 1, strichab: 0.36, glanz: 0.1 }), marke: stoff("#D8D4C2", { rost: 1, muster: gestreift((x, y) => (x * 0.4 + y) / 3.2, "#B8412A") }), rot: LAMPE("#E4422A", "#FFC29A"), kiste: stoff("#7F8A5A", { hell: "#B3BC86", dunkel: "#56603D", rost: 1 }), patrone: metall("#D9A33C") },
    bau: ({ k }) => {
        const T = raum({ gier: k ? 14 : 12, nick: k ? 0 : -3, um: [0, 0, 0], nach: [0, 5.4, 0] }), l = k ? 15 : 19, dx = 2.3, t = (n, st, f, m) => teil(n, st, f, T, m), fuss = [[-15.4, -23.6, 9], [14.6, -23.6, 6.4], [1.4, -23.6, -16]], oben = [[-3.4, -5.6, 2], [3.4, -5.6, 1.4], [0, -5.6, -3]]
        const gurt = Array.from({ length: 11 }, (_, i) => { const a = i / 10, x = 5.4 + 5.2 * sin(a * PI * 0.95), y = 1.8 - 8.6 * a + 1.2 * sin(a * PI); return walze([x, y, 1.2], [x, y, 5.2], 0.62, 0.1) })
        return {
            boden: -25, blick: { gier: -46, nick: k ? 18 : 8 }, rand: k ? [18, 34, 18, 20] : [34, 104, 34, 40],
            teile: [
                teil("beine", "grau", vereint(...fuss.map((f, i) => traeger(oben[i], mitte(oben[i], f, 0.56), 1.3, 1.1))), undefined, { fein: 0.2 }), teil("schienen", "blank", vereint(...fuss.map((f, i) => traeger(mitte(oben[i], f, 0.5), f, 0.75, 0.65))), undefined, { fein: 0.18 }), teil("klemmen", "dunkel", vereint(...fuss.map((f, i) => { const m = mitte(oben[i], f, 0.55), u = eins(minus(f, oben[i])); return vereint(walze(plus(m, u, -0.8), plus(m, u, 0.8), 1.75, 0.3), stab(m, plus(m, [i ? 2.6 : -2.6, 0.6, 1]), 0.35, 0.5)) })), undefined, { fein: 0.18 }),
                teil("fuesse", "dunkel", vereint(...fuss.map(f => weich(0.5, ei([f[0], f[1] - 0.6, f[2]], [2.8, 0.9, 2.8]), kugel(f[0], f[1] + 0.4, f[2], 1.3)))), undefined, { fein: 0.18 }), teil("streben", "dunkel", vereint(...fuss.map((f, i) => stab([0, -13, 0], mitte(oben[i], f, 0.42), 0.4))), undefined, { fein: 0.15 }), teil("saeule", "blech", vereint(walze([0, -13.6, 0], [0, -4, 0], 2.1, 0.4), walze([0, -13.8, 0], [0, -12.2, 0], 2.7, 0.3)), undefined, { fein: 0.18 }),
                teil("kranz", "blank", vereint(zahnrad([0, -3.6, 0], [0, 1, 0], 5.4, 0.9, 22, 0.7), walze([0, -5.8, 0], [0, -4.4, 0], 4.4, 0.3)), undefined, { fein: 0.16 }),
                // Head: armoured box with a slanted front
                t("turm", "turm", vereint(schnitt(0.35, quader([0, 1.2, -1.4], [5.4, 5.6, 8.2], 0.8), halb([0, 5.2, 4.4], [0, 1, 0.75]), halb([0, 4.6, -7.6], [0, 1, -0.9])), quader([0, -3.4, -0.6], [6.2, 0.8, 7], 0.3)), { e: 0.05 }), t("schuerze", "marke", schnitt(0.3, brett([[-7.4, -4.6], [-7.4, 3.6], [-5.4, 6.6], [5.4, 6.6], [7.4, 3.6], [7.4, -4.6], [4.6, -6.4], [-4.6, -6.4]], 0.55, 0.2), (x, y, z) => -9), { fein: 0.18 }),
                t("nieten", "blank", vereint(...[[-6.4, 3], [-6.4, -3.6], [6.4, 3], [6.4, -3.6], [-4.6, 5.8], [4.6, 5.8]].map(([x, y]) => kugel(x, y, 0.6, 0.5))), { fein: 0.12 }),
                t("wiege", "dunkel", quader([0, -1.2, 3.2], [4.6, 2.0, 3.6], 0.5), { fein: 0.2 }), t("laeufe", "grau", vereint(...seiten(s => vereint(walze([s * dx, -1.2, 5], [s * dx, -1.2, l], 0.95), walze([s * dx, -1.2, 5.6], [s * dx, -1.2, 11], 1.5, 0.2), walze([s * dx, -1.2, l - 2.6], [s * dx, -1.2, l + 0.4], 1.4, 0.2)))), { fein: 0.16 }), t("muendung", "innen", vereint(...seiten(s => walze([s * dx, -1.2, l + 0.1], [s * dx, -1.2, l + 0.55], 0.8))), { fein: 0.12 }), t("ringe", "blank", vereint(...[6.6, 8, 9.4].flatMap(z => seiten(s => reif([s * dx, -1.2, z], [0, 0, 1], 1.5, 0.28)))), { fein: 0.12 }),
                // Lens on top, a small one next to it
                t("linsenrohr", "dunkel", vereint(walze([-1.2, 7.8, -2], [-1.2, 7.8, 4.4], 2.7, 0.4), walze([3.2, 7.2, -1], [3.2, 7.2, 3], 1.4, 0.3), quader([0, 6, -1], [2.2, 1.2, 2], 0.3)), { fein: 0.16 }), t("linsenring", "blank", vereint(reif([-1.2, 7.8, 4.4], [0, 0, 1], 2.5, 0.5), reif([3.2, 7.2, 3], [0, 0, 1], 1.25, 0.32)), { fein: 0.12 }), t("linse", "rot", ei([-1.2, 7.8, 4.1], [2.0, 2.0, 1.0]), { fein: 0.13 }),
                // Ammunition
                t("kiste", "kiste", vereint(quader([9.6, -6.4, 0], [3.8, 4.0, 4.4], 0.4), quader([9.6, -2.6, 0], [4.0, 0.5, 4.6], 0.2)), { fein: 0.2 }), t("gurt", "patrone", vereint(...gurt), { fein: 0.14 }), t("kabel", "gummi", schlauch([[-3, 4, -9, 0.7], [-7, 2, -12, 0.7], [-9, -6, -9, 0.7], [-6, -13, -4, 0.7], [-1.6, -16, -1, 0.7]]), { fein: 0.18 }), t("antenne", "dunkel", vereint(schlauch([[4, 5.6, -7, 0.35], [4.4, 11, -7.4, 0.25], [4, 17, -7.6, 0.2]]), stab([2, 13, -7.4], [6.4, 13, -7.4], 0.2)), { fein: 0.1 })
            ]
        }
    },
    malt: K => { const t = K.an("turm"); t.strich([[-4.4, 3.4], [4.4, 3.4]], 3); const k = K.an("kiste"); k.strich([[6.4, -5], [12.6, -5]], 3); k.strich([[6.4, -8.4], [12.6, -8.4]], 3); const s = K.an("schuerze"); s.strich([[-5.6, 1.6], [-3.4, 0.4]], 3.4, { farbe: "#FFF8E4" }); s.fleck(klecks(K.z, 5.4, 4.4, 0.8), "#33302E", 1, 2) },
    davor: K => {
        K.dazu(glut(K, [-1.2, 7.8, 5.2], K.k ? 1.8 : 1.35, { farbe: "#E4422A", kern: "#FFE3C2", strahlen: K.k ? 0 : 8, spiel: 2.5, raum: K.raum("linse") }))
        // Targeting beam
        const a = K.P([-1.2, 7.8, 8], K.raum("linse")), b = K.P([-1.2, 5.5, 60], K.raum("linse")); K.hinter(`<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="#E4422A" stroke-width="${K.k ? 5 : 4.4}" stroke-dasharray="${K.k ? "16 9" : "26 12"}" opacity="0.85"/>`)
    }
}

// ---------------------------------------------------------------- Strider: two-legged load walker with a fork
MASCHINEN.schreiter = {
    stoffe: { ...WERK, haube: stoff("#D98A3A", { hell: "#F5BC74", dunkel: "#9E5A28", tief: "#5B3420", rost: 2, strichab: 0.34, glanz: 0.12 }), bein: stoff("#A9AFA2", { hell: "#D6DACA", dunkel: "#757C74", tief: "#474C4A", rost: 1, strichab: 0.36 }), warn: stoff("#E3B24A", { hell: "#F6D88C", dunkel: "#AC7C32", rost: 1, muster: gestreift((x, y) => (x + y) / 3.4, "#37322F") }), gelb: LAMPE("#F2B93E", "#FFF3BE"), kistenholz: stoff("#B98A54", { hell: "#E0B982", dunkel: "#835C38", strich: strichfeld(0.1, 1, 0.1, 0.5), strichab: 0.6 }) },
    bau: ({ k }) => {
        const teile = [], bein = (s, hoch) => {
            // Hip, knee bent backwards, fetlock, foot: one leg stands, the other lifts off
            const h = [s * 7.4, 0, -1], kn = hoch ? [s * 9.6, -6.6, 7.6] : [s * 9.6, -8.4, 5.6], fe = hoch ? [s * 9.8, -14.6, 0.6] : [s * 9.8, -17.4, -3.6], fu = hoch ? [s * 9.8, -20.4, 7.4] : [s * 9.8, -25.4, 0.6], q = zylinder(plus(h, [0, -1.6, -3.4]), plus(kn, [0, -2.4, -1.6]), 1.15), w = zylinder(plus(kn, [0, -1, 1.8]), plus(fe, [0, 1.4, 2.6]), 0.85)
            const zeh = [-1, 1].map(i => traeger(plus(fu, [i * 1.6, -0.4, 0]), plus(fu, [i * 3.0, -1.3, 6.4]), 1.0, 1.2, 0.4))
            return { traeger: vereint(traeger(h, kn, 2.5, 1.7, 0.5, [0, 0, 1]), traeger(kn, fe, 1.9, 1.4, 0.4, [0, 0, 1]), traeger(fe, fu, 1.5, 1.2, 0.4, [0, 0, 1])), gelenk: vereint(walze(plus(h, [-2.6, 0, 0]), plus(h, [2.6, 0, 0]), 3.4, 0.5), walze(plus(kn, [-2.3, 0, 0]), plus(kn, [2.3, 0, 0]), 2.5, 0.4), walze(plus(fe, [-1.9, 0, 0]), plus(fe, [1.9, 0, 0]), 1.9, 0.4)), rohr: vereint(q.rohr, w.rohr), stange: vereint(q.stange, w.stange), fuss: vereint(...zeh, traeger(plus(fu, [0, -0.6, 1]), plus(fu, [0, -1.3, -4.6]), 0.9, 1.3, 0.4), quader(plus(fu, [0, 0, 0.6]), [2.7, 1.3, 2.2], 0.6)), kappe: vereint(...[h, kn, fe].map((p, i) => walze(plus(p, [-2.9 + i * 0.4, 0, 0]), plus(p, [2.9 - i * 0.4, 0, 0]), 1.3 - i * 0.2, 0.2))) }
        }
        const L = bein(-1, true), R = bein(1, false), v = f => vereint(f(L), f(R)), mz = 11.2
        const gabel = s => vereint(quader([s * 5, -7.4, mz + 0.4], [1.1, 5.4, 0.7], 0.2), schnitt(0.1, quader([s * 5, -12.4, mz + 7.4], [1.2, 0.7, 7.6], 0.2), halb([0, -12.4, mz + 14], [0, 1, 0.3])))
        return {
            boden: -27.4, blick: { gier: -34, nick: k ? 17 : 7 }, rand: k ? [16, 20, 16, 20] : [30, 74, 30, 38],
            teile: [
                teil("beine", "bein", v(b => b.traeger), undefined, { fein: 0.24 }), teil("gelenke", "grau", v(b => b.gelenk), undefined, { fein: 0.22 }), teil("kappen", "blank", v(b => b.kappe), undefined, { fein: 0.16 }), teil("rohre", "dunkel", v(b => b.rohr), undefined, { fein: 0.18 }), teil("stangen", "blank", v(b => b.stange), undefined, { fein: 0.15 }), teil("fuesse", "grau", v(b => b.fuss), undefined, { fein: 0.2 }),
                teil("becken", "dunkel", vereint(quader([0, 0.4, -1], [6, 2.6, 4], 0.8), walze([0, 2, -1], [0, 5, -1], 4.6, 0.4)), undefined, { fein: 0.22 }),
                // Hull: engine hood, front with headlights, exhaust
                teil("haube", "haube", ohne(0.15, schnitt(0.6, quader([0, 11.2, -1.4], [8.6, 7, 9.2], 1.8), halb([0, 15, 7.4], [0, 0.8, 1]), halb([0, 7, 8], [0, -0.7, 1])), ...[0, 1, 2, 3].map(i => quader([-9, 9 + i * 1.7, -3.4], [1.4, 0.45, 3.6])), ...[0, 1, 2, 3].map(i => quader([9, 9 + i * 1.7, -3.4], [1.4, 0.45, 3.6]))), undefined, { e: 0.06, fein: 0.28 }),
                teil("stirn", "innen", quader([0, 10.6, 7.0], [6, 2.4, 1.2], 0.6), undefined, { fein: 0.2 }), teil("rahmen", "blech", ohne(0.1, quader([0, 10.6, 7.6], [7, 3.4, 1.0], 0.6), quader([0, 10.6, 8], [5.8, 2.3, 3], 0.4)), undefined, { fein: 0.18 }), teil("lampen", "gelb", vereint(ei([-3, 10.6, 8.1], [1.9, 1.9, 0.9]), ei([3, 10.6, 8.1], [1.9, 1.9, 0.9])), undefined, { fein: 0.15 }),
                teil("auspuff", "dunkel", vereint(schlauch([[6.4, 16, -6, 1.2], [6.8, 21, -6.4, 1.2], [6.6, 24.6, -7, 1.2], [5.6, 26.4, -8.4, 1.3]]), ringe(walze([6.7, 18.4, -6.2], [6.7, 22.4, -6.4], 1.8, 0.2), [0, 1, 0], 0.9, 0.2)), undefined, { fein: 0.18 }), teil("kaefig", "warn", vereint(...seiten(s => schlauch([[s * 7.6, 17.6, 4.6, 0.65], [s * 7.6, 20.6, 1, 0.65], [s * 7.6, 20.6, -5, 0.65], [s * 7.6, 17, -9.6, 0.65]])), stab([-7.6, 20.4, 0.6], [7.6, 20.4, 0.6], 0.65)), undefined, { fein: 0.18 }),
                // Mast and fork
                teil("mast", "warn", vereint(...seiten(s => quader([s * 6.4, 2, mz - 1], [0.9, 13.4, 1.0], 0.2)), quader([0, 14.6, mz - 1], [7.2, 0.9, 1.0], 0.2), quader([0, -8, mz - 1], [6.4, 0.8, 0.8], 0.2)), undefined, { fein: 0.2 }), teil("mastkette", "blank", vereint(...seiten(s => kette([[s * 3.4, 14, mz - 1], [s * 3.4, 4, mz - 0.6], [s * 3.4, -3, mz]], 0.85, 0.25))), undefined, { fein: 0.13, sprung: 0.5 }), teil("halter", "grau", vereint(...seiten(s => traeger([s * 6.2, 5.6, 5], [s * 6.4, 3.6, mz - 1.4], 1.0, 0.9)), quader([0, -2.6, mz], [7.2, 1.1, 0.8], 0.2), quader([0, -6, mz], [7.2, 0.8, 0.7], 0.2)), undefined, { fein: 0.2 }), teil("gabel", "blech", vereint(...seiten(gabel)), undefined, { fein: 0.18, e: 0.04 }),
                teil("kabel", "gummi", vereint(schlauch([[-8, 8, 4, 0.7], [-11.6, 4, 4, 0.7], [-11.4, -2, 3, 0.7], [-10.4, -5, 5, 0.7]]), schlauch([[8, 7, 3, 0.7], [11.8, 2, 2, 0.7], [11.6, -3, 1, 0.7], [10.6, -6, 3, 0.7]])), undefined, { fein: 0.18 })
            ]
        }
    },
    malt: K => {
        const h = K.an("haube"), z = K.z; h.strich([[-7.4, 13.6], [7.6, 13.6]], 3); h.strich([[-4, 16.6], [-3.6, 14.4]], 3); for (const [x, y, r] of [[-5, 15.8, 1.2], [4.6, 5.8, 1.4]]) h.fleck(klecks(z, x, y, r, { n: 12, wild: 0.6 }), "#8B4A2A", 0.8, 2)
        h.strich([[1.6, 16.4], [5, 14.6], [6.2, 15]], 3, { farbe: "#FFE6B8" })
    },
    davor: K => {
        for (const s of [-1, 1]) K.dazu(glut(K, [s * 3, 10.6, 9.2], K.k ? 1.7 : 1.35, { farbe: "#F2B93E", kern: "#FFF9DC", strahlen: K.k ? 0 : 7, spiel: 2 }))
        const [x, y] = K.P([5.2, 27.6, -9]), q = K.s; if (!K.k) K.hinter(qualm(K, [[9.6, -1.3, 0.8], [7.9, -1.9, 1.3], [5.7, -1.5, 1.7], [3.4, -2.1, 1.9], [1.5, -1.3, 1.5], [0.3, -0.5, 0.9]].map(([a, b, r]) => [x + a * q, y + b * q, r * q]), { saat: 3 }))
    }
}

// ---------------------------------------------------------------- Patch spider: six legs, welding arm, sparks
MASCHINEN.flickspinne = {
    stoffe: { ...WERK, panzer: stoff("#6FA3A0", { hell: "#AED2C6", dunkel: "#46716F", tief: "#2B4647", rost: 2, strichab: 0.34, glanz: 0.12 }), orange: stoff("#D9803A", { hell: "#F5B678", dunkel: "#9A5228", rost: 1 }), gelb: LAMPE("#F2C64A", "#FFF7CE"), funke: LAMPE("#CFEFFF", "#FFFFFF"), platte: metall("#B9BDB2", { rost: 3 }) },
    bau: ({ k }) => {
        const bein = (h, kn, f) => { const m = mitte(kn, f, 0.32); return { ober: traeger(h, kn, 1.35, 1.0, 0.4), unter: weich(0.4, stab(kn, m, 1.35, 1.0), stab(m, f, 0.95, 0.25)), gelenk: vereint(kugel(...h, 1.9), walze(plus(kn, [0, 0, -1.3]), plus(kn, [0, 0, 1.3]), 1.9, 0.3)), z: zylinder(plus(mitte(h, kn, 0.3), [0, -1.3, 0]), plus(m, [0, 0.4, 0]), 0.6) } }
        const B = [[[-6.4, -3, 5.4], [-14.6, 6.4, 11], [-18.4, -13.4, 16.4]], [[-7.6, -3, 0], [-18.6, 8, 0.6], [-25, -13.4, 1.6]], [[-6.4, -3, -5.4], [-14.6, 8.6, -9.6], [-20.4, -13.4, -14]], [[6.4, -3, 5.4], [14.6, 6.4, 11], [18.4, -13.4, 16.4]], [[7.6, -3, 0], [18.6, 8, 0.6], [25, -13.4, 1.6]], [[6.4, -3, -5.4], [14.6, 8.6, -9.6], [20.4, -13.4, -14]]].map(b => bein(...b)), v = n => vereint(...B.map(b => b[n]))
        const arm = [[3, 5.6, 1], [9.4, 17.6, -2], [2.4, 21.6, 9.6], [-4.2, 14.6, 15.4]], zange = [[-4.4, -2, 8], [-8.6, -7, 14.4], [-4.6, -10.6, 18.6]]
        return {
            arm, boden: -14.2, blick: { gier: -18, nick: k ? 24 : 13 }, rand: k ? [16, 26, 16, 20] : [26, 40, 26, 38],
            teile: [
                teil("rumpf", "panzer", ohne(0.15, weich(1.2, ei([0, 0.6, -2.4], [8.2, 5.6, 9.4]), ei([0, -0.4, 5.6], [6, 4.4, 4.6])), ...[-6, -4, -2].map(z => quader([0, 6.4, z], [3.4, 1.4, 0.45]))), undefined, { fein: 0.25 }), teil("bauch", "innen", ei([0, -2.6, 0], [7.2, 3.6, 8.6]), undefined, { fein: 0.25 }), teil("naht", "blech", vereint(reif([0, -0.8, -1], [0, 1, 0.02], 8.4, 0.5, 0.8), nietkreis([0, 0.4, -1.4], [0, 1, 0], 8.7, 14, 0.42)), undefined, { fein: 0.18 }),
                teil("ober", "orange", v("ober"), undefined, { fein: 0.2 }), teil("unter", "grau", v("unter"), undefined, { fein: 0.2 }), teil("gelenke", "blech", v("gelenk"), undefined, { fein: 0.18 }), teil("rohre", "dunkel", vereint(...B.map(b => b.z.rohr)), undefined, { fein: 0.16 }), teil("stangen", "blank", vereint(...B.map(b => b.z.stange)), undefined, { fein: 0.13 }),
                // Eye stalk with four lenses
                teil("augenrohr", "dunkel", vereint(...[[-2.6, 0.6, 9.4, 2.0], [2.2, 0.8, 9.6, 2.5], [-0.4, 3.6, 8.6, 1.3], [4.6, 3.2, 7.6, 1.1]].map(([x, y, z, r]) => walze([x, y, z - 2], [x, y, z + 1.2], r, 0.3))), undefined, { fein: 0.15 }), teil("augen", "gelb", vereint(...[[-2.6, 0.6, 9.4, 2.0], [2.2, 0.8, 9.6, 2.5], [-0.4, 3.6, 8.6, 1.3], [4.6, 3.2, 7.6, 1.1]].map(([x, y, z, r]) => ei([x, y, z + 1.1], [r * 0.7, r * 0.7, 0.6]))), undefined, { fein: 0.12 }),
                // Welding arm
                teil("arm", "orange", vereint(traeger(arm[0], arm[1], 1.4, 1.1, 0.4), traeger(arm[1], arm[2], 1.15, 0.95, 0.4)), undefined, { fein: 0.2 }), teil("armgelenk", "blech", vereint(walze([3, 4.4, 1], [3, 7, 1], 2.4, 0.4), walze(plus(arm[1], [-1.4, 0, 0]), plus(arm[1], [1.4, 0, 0]), 2.0, 0.3), walze(plus(arm[2], [-1.2, 0, 0]), plus(arm[2], [1.2, 0, 0]), 1.7, 0.3)), undefined, { fein: 0.18 }), teil("brenner", "blank", vereint(walze(arm[2], mitte(arm[2], arm[3], 0.6), 1.1, 0.2), stab(mitte(arm[2], arm[3], 0.55), arm[3], 0.85, 0.3)), undefined, { fein: 0.15 }), teil("schlauch", "gummi", schlauch([[-2, 5.4, -6, 0.65], [-1, 13, -9, 0.65], [6, 20.4, -6, 0.65], [6.4, 23.4, 3, 0.65], [2.4, 22.8, 9, 0.6]]), undefined, { fein: 0.16 }),
                // Gripper with a patch plate
                teil("greifer", "grau", vereint(traeger(zange[0], zange[1], 0.95, 0.8, 0.3), traeger(zange[1], zange[2], 0.8, 0.7, 0.3), kugel(...zange[1], 1.4), stab(zange[2], plus(zange[2], [2.6, 1.4, 1.6]), 0.6, 0.35), stab(zange[2], plus(zange[2], [2.6, -1.0, 1.4]), 0.6, 0.35)), undefined, { fein: 0.18 }), teil("platte", "platte", setze(brett([[-4.4, -3], [-3.6, 3.4], [3.8, 3], [4.6, -1], [2, -3.4]], 0.35, 0.1), raum({ gier: 20, nick: 40, roll: 14, nach: plus(zange[2], [4.6, 1.2, 1.6]) })), undefined, { fein: 0.18 }),
                teil("flasche", "orange", vereint(weich(0.6, walze([-4.4, 5, -5.4], [-4.4, 9.4, -9.4], 1.9, 0.7)), walze([-4.4, 9.6, -9.6], [-4.4, 10.8, -10.7], 0.7)), undefined, { fein: 0.18 })
            ]
        }
    },
    malt: K => { const r = K.an("rumpf"), z = K.z; for (const [x, y, q] of [[-5, 2.4, 1.0], [5.6, 1.4, 1.1]]) r.fleck(klecks(z, x, y, q, { n: 12, wild: 0.6 }), "#35595A", 0.8, 2); r.strich([[-6.4, 0.6], [-4.6, 1.6]], 3) },
    davor: K => {
        [[-2.6, 0.6, 11.2, 1.3], [2.2, 0.8, 11.4, 1.65], [-0.4, 3.6, 10.4, 0.85], [4.6, 3.2, 9.4, 0.72]].forEach(([x, y, z, r], i) => K.dazu(glut(K, [x, y, z], r * (K.k ? 1.15 : 1), { farbe: "#F2B23A", kern: "#FFF7CE", strahlen: 0, spiel: 2 })))
        // Electric arc and sparks
        const [x, y] = K.P(plus(K.e.arm[3], [-0.4, -0.8, 0.5])), q = K.s, z = K.z, stern = (r1, r2, n) => "M" + Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, r = (i % 2 ? r2 : r1 * (0.75 + z() * 0.5)) * q; return (x + cos(a) * r).toFixed(1) + " " + (y + sin(a) * r).toFixed(1) }).join("L") + "Z"
        K.dazu(`<path d="${stern(5.4, 2.2, 9)}" fill="#F5A93A" stroke="${F.tinte}" stroke-width="${3.4 * K.dk}" stroke-linejoin="round"/><path d="${stern(3.4, 1.5, 9)}" fill="#FFF1B8"/><circle cx="${x}" cy="${y}" r="${q * 1.1}" fill="#FFFFFF"/>`)
        for (let i = 0; i < (K.k ? 9 : 22); i++) { const a = -0.3 + z() * 3.7, r1 = q * (5.4 + z() * 2), r2 = r1 + q * (1.2 + z() * 3); K.dazu(K.feder([[x + cos(a) * r1, y + sin(a) * r1], [x + cos(a) * (r1 + r2) / 2, y + sin(a) * (r1 + r2) / 2 + q * 0.1], [x + cos(a) * r2, y + sin(a) * r2 + q * 0.5]], K.k ? 9 : 6, { farbe: i % 3 ? "#E8872B" : "#F6C44A" })) }
    }
}

// ---------------------------------------------------------------- Rolling bomb
MASCHINEN.rollbombe = {
    stoffe: { ...WERK, kugel: stoff("#7D868A", { hell: "#B9C2C0", dunkel: "#525B62", tief: "#30373D", rost: 2, strichab: 0.36, glanz: 0.15 }), warn: stoff("#E8B540", { hell: "#FADB8A", dunkel: "#AE7C2C", rost: 1, strichab: 0.3, muster: gestreift((x, y, z) => atan2(z, x) / (2 * PI) * 14 + y * 0.16, "#2F2B2A") }), rot: LAMPE("#E4422A", "#FFC29A"), horn: metall("#A9AFA8", { rost: 1 }) },
    bau: ({ k }) => {
        const r = 15, R = raum({ gier: -10, roll: 20, nick: -8 }), t = (n, st, f, m) => teil(n, st, f, R, m), haut = kugel(0, 0, 0, r), hoerner = [], auge = eins([-0.3, 0.1, 1]), z0 = zufall(5)
        for (const [h, n, o] of [[0.74, 5, 0.3], [-0.72, 5, 0.8], [0.99, 1, 0]]) for (let i = 0; i < n; i++) { const a = o + i / n * 2 * PI, q = Math.sqrt(1 - h * h); hoerner.push([cos(a) * q, h, sin(a) * q]) }
        return {
            auge, boden: -16.2, blick: { gier: 0, nick: k ? 20 : 8 }, rand: k ? [20, 22, 40, 44] : [34, 90, 160, 46], schieb: k ? 0 : -1,
            teile: [
                t("kugel", "kugel", ohne(0.12, haut, ...[0.45, -0.45].map(h => reif([0, h * r, 0], [0, 1, 0], r * Math.sqrt(1 - h * h), 0.35)), reif([0, 0, 0], [1, 0, 0.35], r, 0.3), schnitt(0.1, ei([-7.4, 9.6, 8], [3, 2.6, 3]))), { fein: 0.3 }), t("guertel", "warn", schnitt(0.25, dick(haut, 0.7), quader([0, 0, 0], [20, 4.4, 20])), { fein: 0.25 }), t("raender", "gummi", vereint(...[-1, 1].map(s => ringe(reif([0, s * 5.2, 0], [0, 1, 0], r * 0.955, 1.15, 1.0), [1, 0, 0.4], 1.6, 0.0))), { fein: 0.2 }),
                t("nieten", "blank", vereint(nietkreis([0, 6.9, 0], [0, 1, 0], 13.5, 22, 0.5), nietkreis([0, -6.9, 0], [0, 1, 0], 13.5, 22, 0.5)), { fein: 0.14 }),
                t("hoerner", "horn", vereint(...hoerner.map(h => vereint(walze(plus([0, 0, 0], h, r - 0.4), plus([0, 0, 0], h, r + 0.7), 2.1, 0.2), walze(plus([0, 0, 0], h, r + 0.5), plus([0, 0, 0], h, r + 3.2), 1.05, 0.5)))), { fein: 0.16 }),
                t("rohr", "grau", vereint(reif(plus([0, 0, 0], auge, r + 0.6), auge, 4.3, 1.0, 1.3), nietkreis(plus([0, 0, 0], auge, r + 1.7), auge, 4.3, 6, 0.5)), { fein: 0.18 }), t("tief", "innen", walze(plus([0, 0, 0], auge, r - 1), plus([0, 0, 0], auge, r + 0.7), 4.2), { fein: 0.2 }), t("licht", "rot", setze(ei([0, 0, 0], [3.0, 3.0, 1.6]), raumauf(plus([0, 0, 0], auge, r + 0.7), auge)), { fein: 0.15 })
            ]
        }
    },
    malt: K => { const k = K.an("kugel"), z = K.z; k.strich([[4, 11.4], [7.4, 9], [8.4, 9.4]], 4); k.strich([[-6, -9.6], [-3, -11.6]], 4); for (const [x, y, q] of [[4.6, 9.2, 1.4], [-8.4, -8.4, 1.6], [2.4, -10.6, 1.2]]) k.fleck(klecks(z, x, y, q, { n: 12, wild: 0.6 }), "#A34F2C", 0.85, 2) },
    davor: K => {
        const q = K.s, p = plus([0, 0, 0], K.e.auge, 17.6); K.dazu(glut(K, p, K.k ? 2.6 : 2.3, { farbe: "#E4422A", kern: "#FFE3C2", strahlen: K.k ? 0 : 9, spiel: 3, raum: K.raum("licht") }))
        // Speed: lines and dust behind the ball
        const [X, Y] = K.P([0, 0, 0]), L = K.k ? 0.92 : 1; for (const [a, von, l] of [[-13.4, 2.6, 7.4], [-10, 1.6, 5.6], [-5.6, 1.6, 5.2], [-1.4, 1.4, 4.4], [2.8, 1.8, 4.2], [6.4, 1.4, 5]]) { const x0 = X + q * (Math.sqrt(max(0, 16.4 * 16.4 - a * a)) + von), y = Y + a * q, x1 = min(K.W - 24, x0 + l * q); if (!K.k && x1 > x0 + q) K.hinter(K.feder([[x0, y], [(x0 + x1) / 2, y - 1], [x1, y - 3]], 7, { farbe: "#6B6258", an: 1, ab: 0.05 })) }
        if (!K.k) {
            K.hinter(staub(K, [[15.0, 9.4, 1.5], [13.4, 11.4, 2.2], [17.0, 11.0, 2.3], [19.4, 13.0, 1.5], [10.2, 14.8, 1.9], [12.8, 14.6, 2.5], [16.2, 14.4, 2.7], [19.2, 15.4, 1.7], [21.0, 16.3, 0.8]].map(([a, b, r]) => [X + a * q, Y + b * q, r * q]), Y + 16.4 * q, { saat: 6, rand: 3.6 }))
            for (const [a, b, r] of [[14.4, 6.6, 0.5], [18.2, 5.8, 0.36], [20.4, 8.6, 0.5], [17.2, 7.4, 0.28], [21.2, 11.4, 0.34]]) K.hinter(`<path d="M${(X + (a - r) * q).toFixed(1)} ${(Y + b * q).toFixed(1)}l${(r * q * 0.8).toFixed(1)} ${(-r * q).toFixed(1)}l${(r * q * 1.1).toFixed(1)} ${(r * q * 0.6).toFixed(1)}l${(-r * q * 0.5).toFixed(1)} ${(r * q * 1.1).toFixed(1)}z" fill="#8D8068" stroke="${F.tinte}" stroke-width="${2.6 * K.dk}" stroke-linejoin="round"/>`)
        }
    }
}

// ---------------------------------------------------------------- Own turret (battlefield only): small, squat, blue light
MASCHINEN.geschuetz = {
    stoffe: { ...WERK, turm: stoff("#7F9A5E", { hell: "#B7CB92", dunkel: "#56703F", tief: "#334428", rost: 1, strichab: 0.36 }), blau: LAMPE("#4FB3CF", "#D8F6FF"), holz2: stoff("#B98A54"), patrone: metall("#D9A33C"), marke: stoff("#E9E2CC", { strich: null }) },
    bau: () => {
        const T = raum({ gier: -12, nick: 0, nach: [0, 0, 0] }), t = (n, st, f, m) => teil(n, st, f, T, m), fuss = [[-12, -14.4, 8], [12, -14.4, 8], [0, -14.4, -12]]
        return {
            boden: -15.8, blick: { gier: 42, nick: 20 }, rand: [18, 26, 18, 22],
            teile: [
                teil("beine", "grau", vereint(...fuss.map(f => traeger([f[0] * 0.2, -5, f[2] * 0.2], f, 1.5, 1.2, 0.4))), undefined, { fein: 0.2 }), teil("fuesse", "dunkel", vereint(...fuss.map(f => ei([f[0], f[1] - 0.2, f[2]], [3.2, 1.2, 3.2]))), undefined, { fein: 0.2 }), teil("kranz", "blank", vereint(zahnrad([0, -4.2, 0], [0, 1, 0], 5, 1, 16, 0.8), walze([0, -8, 0], [0, -4, 0], 3, 0.4)), undefined, { fein: 0.18 }),
                t("turm", "turm", weich(0.8, schnitt(0.5, ei([0, 0.6, -0.6], [7.2, 7.2, 8]), halb([0, -3.2, 0], [0, -1, 0])), quader([0, -1.2, 0], [6.4, 2, 6.6], 0.8)), { fein: 0.25 }), t("lauf", "grau", vereint(walze([0, 0.4, 5], [0, 0.4, 19], 1.35), walze([0, 0.4, 5], [0, 0.4, 11.4], 2.3, 0.3), walze([0, 0.4, 16], [0, 0.4, 19.6], 2.1, 0.3)), { fein: 0.18 }), t("muendung", "innen", walze([0, 0.4, 19.4], [0, 0.4, 20], 1.2), { fein: 0.15 }),
                t("auge", "dunkel", walze([3.4, 7.2, -2], [3.4, 7.2, 3.4], 2.2, 0.4), { fein: 0.16 }), t("linse", "blau", ei([3.4, 7.2, 3.4], [1.7, 1.7, 0.8]), { fein: 0.14 }), t("trommel", "dunkel", vereint(walze([-6.4, -0.6, -1], [-10.8, -0.6, -1], 3.6, 0.5)), { fein: 0.2 }), t("reifen", "blank", vereint(...[-7.4, -9.8].map(x => reif([x, -0.6, -1], [1, 0, 0], 3.7, 0.35, 0.5))), { fein: 0.15 }), t("griff", "dunkel", schlauch([[-3.4, 6.4, -4, 0.7], [-3.4, 10, -4, 0.7], [1, 10, -5, 0.7], [1, 6.4, -5, 0.7]]), { fein: 0.18 })
            ]
        }
    },
    malt: K => { const t = K.an("turm"); t.fleck([[-4.6, 3.4], [-1.6, 3.8], [-1.8, 1.0], [-4.8, 0.8]], "#EFE8D2", 1, 2); t.strich([[-3.9, 2.2], [-3.3, 1.5], [-2.3, 3.2]], 6, { farbe: "#3E7F96" }) },
    davor: K => K.dazu(glut(K, [3.4, 7.2, 4.6], 1.6, { farbe: "#4FB3CF", kern: "#F0FCFF", strahlen: 0, spiel: 2.5, raum: K.raum("linse") }))
}
