// Housing parts: ten plates and attachments that sit on the housing (or on blade and head). Anchor = centre, base size 140 × 56.
// They lie on top of everything except optics and special, so they may well be bold and colourful.
import * as B from "./waffenbau.mjs"
import { C, G, funke, glas, leuchte, stich } from "./modulteile.mjs"
import { blattgruen, isolator, reif, zahnrad } from "./waffenteile.mjs"
const { F, M, abrieb, clip, dunkler, eckig, feder, federn, form, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, mit, naht, niete, nieten, nurFein, platte, platzer, rillen, rohr, rostfleck, rostkante, schraube, schrauben, spirale, strang, teil, wurf, zufall } = B

const delle = (x, y, r) => [wurf(kreisPfad(x, y, r), 0.5), form(kreisPfad(x + 1, y + 1.4, r * 0.66), F.tinte), nurFein(() => federn([0.4, 1.5, 2.7, 3.8, 5.1].map((a, i) => [[x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05], [x + Math.cos(a + 0.1) * r * (1.7 + (i % 2) * 0.5), y + Math.sin(a + 0.1) * r * (1.7 + (i % 2) * 0.5)]]), 2.4)), nurFein(() => linie(`M${x - r * 0.4} ${y + r * 0.96}A${r} ${r} 0 0 0 ${x + r} ${y + r * 0.2}`, 2, "#E6ECE6"))]
const ranke = (pts, dreh = []) => [linie(kurve(pts), 5, F.tinte), linie(kurve(pts), 2.4, C.creme), ...dreh]

export const MODULE = {
    // Armour plate: bevelled, six large bolts, two impacts that did no damage
    h_stahl: { zeichnen: () => [
        naht([[-62, -30], [62, -30]], 5.4), naht([[-62, 31], [62, 31]], 5.4),
        platte([[-58, -31], [58, -31], [73, -17], [73, 17], [58, 31], [-58, 31], [-73, 17], [-73, -17]], "#7E96A0", { fase: 6, innen: [[-1, 1].map(s => [form(eckig([[s * 30, -40], [s * 80, -40], [s * 80, 40], [s * 30, 40]]), C.gelb), form([0, 1, 2, 3].map(i => eckig([[s * 30, -46 + i * 26], [s * 80, -76 + i * 26], [s * 80, -63 + i * 26], [s * 30, -33 + i * 26]])).join(""), F.tinte), linie(`M${s * 30} -40V40`, 3)]), kratzer(-60, -24, 120, 48, 14, 31), rostkante([[-70, 18], [-58, 30], [20, 30]], 7, 4, { seite: -1 })] }),
        ...schrauben([[-58, 0], [58, 0], [-44, -20], [44, -20], [-44, 20], [44, 20]], 7.4, { art: "sechs" }), delle(-9, -7, 8), delle(13, 10, 6.4)
    ] },

    // Perforated aluminium: you can see through it. One hole caught the edge, a plaster sticks there
    h_leicht: { zeichnen: () => {
        const l = [[-50, -6, 12], [-24, 8, 10], [0, -7, 13], [26, 9, 9], [48, -8, 11], [-46, 17, 5], [-24, -14, 5], [10, 17, 5], [27, -14, 4.4], [47, 14, 5]].map(([x, y, r]) => kreisPfad(x, y, r)).join("")
        return [teil(eckig([[-70, -28], [52, -28], [70, -12], [70, 28], [-70, 28]]) + l, "#E6EBE6", { schatten: 7, licht: 5, schmutz: 0.08, so: 0.35, innen: [kratzer(-64, -24, 128, 46, 14, 9)] }), linie(l, 3),
            teil(eckig([[-70, 22], [70, 22], [70, 35], [-70, 35]]), C.blau, { schatten: 4, licht: 3, w: 2.6 }), teil(eckig([[-70, -35], [50, -35], [56, -24], [-70, -24]]), C.blau, { schatten: 4, licht: 3, w: 2.6 }), schraube(-60, 28.5, 4), schraube(60, 28.5, 4), schraube(-60, -29.5, 4),
            mit("rotate(-38 62 -22)", () => [teil(kasten(41, -31, 42, 17, 8), "#D9A277", { schatten: 4, licht: 2.6, w: 2.8, schmutz: 0.1, innen: [form(kasten(54, -34, 16, 24), "#EBC7A2"), nurFein(() => [57, 62, 67].map(x => form(kreisPfad(x, -26, 1.3) + kreisPfad(x, -19, 1.3), F.tinte, 0.7)).join(""))] })])]
    } },

    // Dust seal: thick yellow rubber ring with a slot of broom bristles in it, the sand stays outside
    h_dicht: { zeichnen: () => {
        const z = zufall(4), borsten = s => Array.from({ length: 24 }, (_, i) => { const x = -52 + i * 4.5; return `M${x} ${s * 17}L${x + z.um(2.6)} ${s * (1 + z.um(2))}` }).join("")
        return [teil(kasten(-72, -31, 144, 62, 27) + kasten(-54, -16, 108, 32, 15), "#EDB92E", { schatten: 7, licht: 5, schmutz: 0.1, innen: [linie(kasten(-64, -24, 128, 48, 21), 2.6, dunkler("#EDB92E", 0.45), 0.8)] }), loch(kasten(-54, -16, 108, 32, 15), M.gummi),
            clip(kasten(-54, -16, 108, 32, 15), [linie(borsten(-1), 3, "#8A6B3F"), linie(borsten(1), 3, "#B08D55")]), linie(kasten(-54, -16, 108, 32, 15), 3), ...[[-63, 0], [63, 0], [-30, -24], [30, -24], [-30, 24], [30, 24], [0, -24]].map(([x, y]) => niete(x, y, 4.4, M.brueniert)),
            // Tab and little heap of sand
            teil(kurve([[-6, 20, 1], [14, 20, 1], [16, 40], [4, 47], [-8, 40]], true) + kreisPfad(4, 38, 4), "#EDB92E", { schatten: 4, licht: 3, w: 2.8 }), teil(kurve([[-66, 33, 1], [-56, 22], [-44, 17], [-30, 24], [-18, 33, 1]], true), "#E3C78B", { schatten: 5, licht: 2, w: 2.6, innen: [nurFein(() => [[-50, 24], [-42, 28], [-36, 25], [-54, 30], [-28, 30]].map(([x, y]) => form(kreisPfad(x, y, 1.3), F.tinte, 0.7)).join(""))] })]
    } },

    // Polished bolt: mirror-bright cylinder with bolt handle and two sparkle stars
    h_glatt: { zeichnen: () => [
        teil(kasten(-70, -25, 140, 50, 10), M.schwarz, { schatten: 5, licht: 4, schmutz: 0.1 }), schraube(-62, -17, 3.6), schraube(62, 17, 3.6),
        teil(kasten(-60, -18, 120, 36, 12), "#D3E0E2", { schatten: 0, licht: 0, schmutz: 0, innen: [form(kasten(-60, 7, 120, 12), "#7FA0AC"), form(kasten(-60, 2, 120, 5), "#4F6E7C"), form(kasten(-60, -18, 120, 5), "#A9C1C8"), form(kasten(-60, -11, 120, 7), "#FFFFFF"), nurFein(() => form(eckig([[-34, -20], [-22, -20], [-34, 20], [-46, 20]]) + eckig([[-16, -20], [-12, -20], [-24, 20], [-28, 20]]), "#FFFFFF", 0.8)), linie("M34 -20V20M42 -20V20", 3, F.tinte)] }),
        strang(kurve([[14, 2, 1], [20, 24], [32, 38, 1]]), 9, M.blank), teil(kreisPfad(36, 42, 11), C.rot, { schatten: 5, licht: 3, schmutz: 0, innen: [form(kreisPfad(32.4, 38, 3), "#FFFFFF")] }),
        funke(-44, -21, 17, [F.tinte, "#FFFFFF"]), funke(-44, -21, 13, ["#FFFFFF", "#FFFFFF"]), funke(54, -14, 12, [F.tinte, "#FFFFFF"]), funke(54, -14, 8.6, ["#FFFFFF", "#FFFFFF"])
    ] },

    // Hard spring: large open coil spring between two blocks, under tension
    h_feder: { zeichnen: () => [
        teil(kasten(-66, 10, 132, 17, 5), M.brueniert, { schatten: 6, licht: 4 }), rohr(-62, 62, -4, 6, M.blank, { w: 2.6 }), spirale(-44, 40, -4, 21, 7, C.orange, 8),
        ...[-70, 44].map((x, i) => [teil(eckig([[x, -29], [x + 26, -29], [x + 26, 30], [x, 30]]), M.stahl, { schatten: 7, licht: 4, innen: [kratzer(x + 3, -24, 18, 48, 4, 3 + i), rostfleck(x + 18, 24, 6, 5 + i)] }), schraube(x + 13, 18, 5.4), schraube(x + 13, -18, 5.4)]),
        // Tension nut and pressure lines
        teil(kasten(-52, -17, 14, 26, 3), C.rot, { schatten: 4, licht: 3, w: 2.8 })
    ] },

    // Engraved plate: brass shield with heart and tendrils
    h_gravur: { zeichnen: () => {
        const d = "M-58 -30H58Q60 -18 72 -16V16Q60 18 58 30H-58Q-60 18 -72 16V-16Q-60 -18 -58 -30Z", herz = kurve([[0, 19, 1], [-15, 5], [-18, -7], [-9, -15], [0, -7, 1], [9, -15], [18, -7], [15, 5]], true), T = dunkler(M.messing, 0.7)
        const seite = s => mit(`scale(${s} 1)`, () => [linie(kurve([[22, 4], [34, 12], [48, 6], [50, -6], [42, -12], [36, -6], [40, -1]]), 3.4, T), linie(kurve([[34, 12], [48, 18], [60, 10]]), 3, T), feder([[26, 8], [28, -2], [36, -14]], 6, { farbe: T }), feder([[48, 6], [58, 4], [64, -4]], 6, { farbe: T }), feder([[40, 11], [44, 18], [54, 21]], 5, { farbe: T })])
        return [teil(d, "#DDB04A", { schatten: 7, licht: 5, schmutz: 0.1, innen: [linie("M-52 -24H52Q55 -14 66 -11V11Q55 14 52 24H-52Q-55 14 -66 11V-11Q-55 -14 -52 -24Z", 2.4, T), seite(1), seite(-1), kratzer(-56, -22, 110, 40, 6, 4, { farbe: "#FFF0C0" })] }), form(herz, F.tinte), mit("translate(0 0.6) scale(0.8)", () => [form(herz, C.rot)]), feder([[-9, 1], [-10, -6], [-5, -9]], 4, { farbe: "#F3B49C" }),
            niete(-59, -21, 3.6, C.creme), niete(59, -21, 3.6, C.creme), niete(-59, 21, 3.6, C.creme), niete(59, 21, 3.6, C.creme)]
    } },

    // Steel fitting: three iron bands on a red-lead rail, with pointed studs. The rail sets it apart from grey blades
    h_beschlag: { zeichnen: () => [
        teil(eckig([[-76, -22], [76, -22], [76, 22], [-76, 22]]), "#DB6A3C", { schatten: 8, licht: 5, schmutz: 0.2, innen: [kratzer(-70, -18, 140, 34, 12, 7, { farbe: "#F6C7A4" }), platzer(-26, 13, 8, 3), platzer(28, -13, 7, 6)] }),
        ...[-54, 0, 54].map((x, i) => [teil(eckig([[x - 15, -38], [x + 14, -38], [x + 15, 38], [x - 14, 38]]), M.brueniert, { schatten: 8, licht: 5, innen: [kratzer(x - 10, -30, 22, 60, 4, 5 + i), rostkante([[x - 13, 37], [x + 14, 37]], 6, 3 + i, { seite: -1 })] }), schraube(x, -28, 4.6, { winkel: i * 50 }), schraube(x, 28, 4.6, { winkel: 20 + i * 50 }),
            mit(`translate(${x} 0) scale(1.22)`, () => [teil(eckig([[0, -15], [14, 0], [0, 15], [-14, 0]]), M.blank, { schatten: 0, licht: 0, w: 2.6, schmutz: 0, innen: [form(eckig([[0, -16], [0, 0], [15, 0]]), "#E3E9E4"), form(eckig([[0, 0], [15, 0], [0, 16]]), "#7D8C92"), form(eckig([[0, 0], [0, 16], [-15, 0]]), "#5F6E76"), form(eckig([[-15, 0], [0, -16], [0, 0]]), "#F6F8F2")] })])])
    ] },

    // Hollow grind: screwed-on crescent, ground out mirror-bright
    h_schliff: { zeichnen: () => {
        const d = kurve([[-74, -20, 1], [-30, -24], [30, -24], [74, -20, 1], [62, 12], [32, 38], [0, 45], [-32, 38], [-62, 12]], true), g = kurve([[-80, -10, 1], [-50, 10], [-26, 24], [0, 28], [26, 24], [50, 10], [80, -10, 1], [90, 60, 1], [-90, 60, 1]], true)
        return [teil(d, "#8FA4AC", { schatten: 0, licht: 4, schmutz: 0.1, innen: [form(kurve([[-60, -8, 1], [-30, 8], [0, 14], [30, 8], [60, -8, 1], [80, -4, 1], [40, 34], [0, 40], [-40, 34], [-80, -4, 1]], true), "#5F7680"), form(g, "#EEF4F1"), nurFein(() => federn(Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (0.14 + i * 0.04), c = Math.cos(a), s = Math.sin(a); return [[c * 57, s * 30 - 4], [c * 66, s * 41 - 3]] }), 1.8, { farbe: "#7D949D" })), kratzer(-56, -18, 110, 18, 7, 5)] }),
            teil(kasten(-58, -27, 116, 22, 5), M.messing, { schatten: 5, licht: 3 }), schraube(-38, -16, 5.6), schraube(0, -16, 5.6), schraube(38, -16, 5.6), funke(-34, 33, 15, [F.tinte, "#FFFFFF"]), funke(-34, 33, 11, ["#FFFFFF", "#FFFFFF"]),
            // A red drop
            teil(kurve([[26, 38, 1], [31, 49], [26, 56], [21, 49]], true), C.rot, { schatten: 2, licht: 2, w: 2.6, schmutz: 0 })]
    } },

    // Gear ring of a tractor, painted green, screwed on
    h_zahn: { zeichnen: () => [
        teil(eckig([[-70, -13], [70, -13], [70, 13], [-70, 13]]), M.brueniert, { schatten: 5, licht: 4 }), schraube(-60, 0, 5.4), schraube(60, 0, 5.4),
        zahnrad(0, 0, 44, 13, "#6E9457", 0.1, { naben: 5 }), teil(kreisPfad(0, 0, 16), M.stahl, { schatten: 5, licht: 3, innen: [kratzer(-12, -12, 24, 24, 4, 3)] }), schraube(0, 0, 9, { art: "sechs", farbe: C.gelb }), rostfleck(22, 24, 8, 4), platzer(-26, -16, 6, 3)
    ] },

    // Insulation chamber: porthole between porcelain fins, something looks out of it
    h_isolier: { zeichnen: () => [
        teil(kasten(-72, -15, 144, 30, 6), M.brueniert, { schatten: 6, licht: 4 }), isolator(-70, -36, 0, 24, 3), isolator(36, 70, 0, 24, 3),
        teil(kreisPfad(0, 0, 40), "#D8D2BE", { schatten: 9, licht: 5, schmutz: 0.2 }), ...nieten(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283 + 0.39; return [Math.cos(a) * 33.5, Math.sin(a) * 33.5] }), 4).split("§"),
        glas(kreisPfad(0, 0, 25), "#4A3566", { schatten: 5, dick: 5, innen: [form(kurve([[-30, 12, 1], [-18, 4], [-6, 10], [6, 3], [18, 9], [30, 4, 1], [30, 34, 1], [-30, 34, 1]], true), "#6E4F96"), ...[-9, 9].map((x, i) => [form(kreisPfad(x, -3, 6.6, 8), F.tinte), form(kreisPfad(x, -3, 5.4, 6.8), "#F6E36A"), form(kreisPfad(x + 1.4, -1.6 - i, 2, 3.6), F.tinte)]), nurFein(() => linie("M-7 13L-3 10L0 13L3 10L7 13", 2.6, "#F6E36A"))], glanz: [[[-18, 2], [-17, -9], [-8, -18]]] })
    ] }
}
