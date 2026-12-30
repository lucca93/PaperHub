// Special parts: eight attachments under the barrel. Anchor = centre at the bottom edge, the clamp reaches 18 above it.
// At most 160 wide and 90 deep, the bayonet up to 260 to the right. Magazine and foregrip hang to the left of it, so better build to the right.
import * as B from "./waffenbau.mjs"
import { C, G, funke, glas, gurt, kette, klemme, leuchte, linse, schnur, stich, strahlen } from "./modulteile.mjs"
const { F, M, abrieb, clip, dunkler, eckig, feder, federn, form, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, mit, muendung, naht, niete, nieten, nurFein, patrone, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, schraube, schrauben, spirale, strang, teil, wurf, zufall, zunge } = B

const bogen = (x, y, r, von, bis) => kurve(Array.from({ length: 7 }, (_, i) => { const a = (von + (bis - von) * i / 6) * Math.PI / 180; return i % 6 ? [x + Math.cos(a) * r, y + Math.sin(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, 1] }))
const welle = (d, farbe = G.glut) => linie(d, 9, F.tinte) + linie(d, 5, farbe)

// Stocky drawing for the icon image of the bayonet: short, wide blade, clear barrel ring. Centre at the origin
const BAJONETTKLEIN = () => [
    teil(kurve([[-52, 22, 1], [-70, 48], [-60, 70], [-80, 92, 1], [-48, 82], [-36, 88, 1], [-30, 58], [-32, 22, 1]], true), C.rot, { schatten: 9, licht: 5, innen: [federn([[[-46, 30], [-56, 52], [-54, 74]]], 4)] }),
    teil(kurve([[-20, -26, 1], [20, -28, 1], [92, -26, 1], [150, 4, 1], [104, 24], [40, 27], [-20, 26, 1]], true), "#C9D4D3", { schatten: 0, licht: 0, schmutz: 0.1, innen: [form(kurve([[-20, 6, 1], [40, 8], [100, 6], [156, 0, 1], [156, 50, 1], [-20, 50, 1]], true), "#F7FAF5"), linie(kurve([[-20, 6, 1], [40, 8], [100, 6], [148, 3, 1]]), 3.2), form(kasten(-8, -14, 86, 10, 5), "#5F747D"), rostfleck(34, 19, 12, 3), rostfleck(66, -18, 8, 6)] }),
    form(Array.from({ length: 7 }, (_, i) => eckig([[-4 + i * 15, -29], [11 + i * 15, -29], [3.5 + i * 15, -17]])).join(""), F.tinte), teil(kasten(-34, -44, 20, 88, 7), M.messing, { schatten: 8, licht: 5 }),
    teil(kasten(-108, -19, 78, 40, 12), M.holzrot || "#7A4630", { schatten: 11, licht: 6 }), schraube(-90, 1, 7.5, { farbe: M.messing }), schraube(-54, 1, 7.5, { farbe: M.messing }), teil(kasten(-122, -24, 20, 50, 7), M.messing, { schatten: 7, licht: 4 }),
    teil(kreisPfad(-24, -58, 24) + kreisPfad(-24, -58, 13), M.stahl, { schatten: 8, licht: 5 })
]

export const MODULE = {
    // Carry strap from a school bus: yellow belt with black stripes, large buckle with a red button
    x_riemen: { zeichnen: () => {
        const weg = [[-68, 8], [-64, 34], [-42, 57], [-4, 66], [36, 59], [60, 36], [68, 8]]
        return [gurt([[22, 60], [32, 78], [26, 100]], 19, "#EDB92E", { rand: F.tinte }), teil(eckig([[14, 95], [37, 99], [35, 109], [12, 105]]), M.stahl, { schatten: 3, licht: 2, w: 2.8 }), gurt(weg, 22, "#EDB92E", { rand: F.tinte }), ...[-68, 68].map(x => [...klemme(x - 13, x + 13, 6, M.brueniert), strang(kreisPfad(x, 14, 9), 5, M.blank)]),
            mit("rotate(2 0 72) translate(0 -7)", () => [teil(kasten(-31, 48, 40, 48, 6), M.schwarz, { schatten: 7, licht: 5 }), teil(kasten(-25, 57, 26, 28, 4), C.rot, { schatten: 5, licht: 4, w: 2.8, innen: [nurFein(() => linie("M-19 66H-5M-19 71H-5M-19 76H-5", 2.4, dunkler(C.rot, 0.5)))] }), teil(kasten(9, 57, 20, 30, 3), M.blank, { schatten: 5, licht: 3 })])]
    } },

    // Flashlight: thick torch with a wide head, bright rays to the front
    x_lampe: { zeichnen: () => [
        strahlen(74, 30, 14, 52, -38, 38, 5, "#F6D54A", 9),
        teil(kasten(-66, 17, 13, 26, 5), M.schwarz, { schatten: 5, licht: 3 }), rohr(-56, 26, 30, 16, C.oliv, { innen: [rillen(-46, -14, 16, 44, 6, C.oliv, { w: 3 })] }), teil(eckig([[24, 14], [34, 13], [60, -1], [60, 61], [34, 47], [24, 46]]), C.oliv, { schatten: 11, licht: 5, innen: [kratzer(28, 6, 28, 46, 5, 4)] }),
        teil(kasten(56, -6, 11, 72, 4), M.blank, { schatten: 8, licht: 4 }), linse(68, 30, 12, 32, "#FFF3B0", M.blank, 5),
        teil(kasten(-4, 11, 20, 11, 4), C.rot, { schatten: 3, licht: 3, w: 2.8 }), ...klemme(-32, 14, 6, M.brueniert), teil(kasten(-16, 2, 14, 46, 4), M.brueniert, { schatten: 5, licht: 3 }), schraube(-9, 40, 4.4)
    ] },

    // Bayonet: long blade with fuller and saw back, ring around the barrel, red cloth
    x_bajonett: { at: "klinge", mass: 1.25, symbol: { dreh: -40 }, klein: BAJONETTKLEIN, zeichnen: () => {
        const d = kurve([[28, 14, 1], [66, 13, 1], [196, 15, 1], [258, 29, 1], [204, 42], [120, 44], [28, 42, 1]], true)
        return [teil(kurve([[-6, 38, 1], [-14, 58], [-8, 76], [-20, 90, 1], [2, 84], [10, 88, 1], [12, 66], [8, 40, 1]], true), C.rot, { schatten: 6, licht: 3, innen: [nurFein(() => federn([[[0, 44], [-4, 62], [-2, 80]]], 3))] }),
            teil(d, "#C9D4D3", { schatten: 0, licht: 0, schmutz: 0.1, innen: [form(kurve([[28, 34, 1], [120, 35], [200, 34], [262, 27, 1], [262, 60, 1], [28, 60, 1]], true), "#F4F7F2"), linie(kurve([[28, 34, 1], [120, 35], [200, 34], [252, 29, 1]]), 2.4), form(kasten(44, 21, 128, 6, 3), "#6E828A"), nurFein(() => linie("M46 28.5H170", 1.8, "#FFFFFF")), kratzer(60, 16, 170, 22, 8, 3), rostfleck(70, 39, 8, 3), rostfleck(150, 18, 6, 6)] }),
            nurFein(() => form(Array.from({ length: 9 }, (_, i) => eckig([[70 + i * 10, 11.5], [80 + i * 10, 11.5], [75 + i * 10, 19]])).join(""), F.tinte)), funke(214, 25, 13, [F.tinte, "#FFFFFF"]), funke(214, 25, 9, ["#FFFFFF", "#FFFFFF"]),
            teil(kasten(18, 2, 13, 52, 5), M.messing, { schatten: 5, licht: 3 }), teil(kasten(-52, 16, 72, 24, 9), M.holzrot || "#7A4630", { schatten: 7, licht: 4, innen: [kratzer(-46, 20, 60, 14, 5, 3, { farbe: "#C99A74" })] }), schraube(-34, 28, 5, { farbe: M.messing }), schraube(0, 28, 5, { farbe: M.messing }), teil(kasten(-62, 13, 14, 30, 5), M.messing, { schatten: 5, licht: 3 }), ...klemme(-24, 14, 16, M.brueniert)]
    } },

    // Rabbit's foot on a chain with brass cap and little bells
    x_talisman: { mass: 1.25, zeichnen: () => {
        const p = kurve([[-13, 38, 1], [-17, 54], [-19, 72], [-14, 86], [4, 92], [26, 91], [37, 82], [33, 72], [20, 68], [15, 54], [13, 38, 1]], true)
        return [kette([[0, -4], [-3, 10], [1, 24]], 5.6, M.messing), teil(p, "#D9C3A0", { schatten: 8, licht: 4, schmutz: 0.1, innen: [form(kurve([[-24, 80, 1], [0, 82], [20, 76], [44, 72, 1], [44, 100, 1], [-24, 100, 1]], true), "#F3EAD6"), nurFein(() => federn([[[-8, 46], [-10, 56]], [[0, 50], [-1, 60]], [[8, 46], [9, 57]], [[-12, 62], [-13, 71]], [[-4, 66], [-5, 76]], [[6, 62], [8, 72]], [[12, 72], [18, 77]]], 2.6, { farbe: "#8A6A44" }))] }), linie("M16 91C15 86 17 83 20 81M27 90C26 86 28 83 31 81", 3), nurFein(() => federn([[[-18, 58], [-24, 61]], [[-19, 70], [-25, 74]], [[15, 54], [21, 56]]], 3.4)),
            teil(kurve([[-16, 26, 1], [-10, 20], [10, 20], [16, 26, 1], [16, 42, 1], [-16, 42, 1]], true), M.messing, { schatten: 6, licht: 4, innen: [linie("M-16 35H16", 2.6, dunkler(M.messing, 0.6))] }), strang(kreisPfad(0, 17, 6), 4, M.messing),
            // Little bell and bead on a red thread
            strang(kurve([[14, -2, 1], [26, 10], [30, 26, 1]]), 4.4, C.rot), teil(kreisPfad(28, 18, 6), C.tuerkis, { schatten: 3, licht: 2, w: 2.6 }), teil(kurve([[30, 26, 1], [40, 32], [42, 44], [48, 50, 1], [16, 50, 1], [20, 43], [21, 32]], true), M.messing, { schatten: 5, licht: 3 }), teil(kreisPfad(32, 53, 5), M.brueniert, { schatten: 2, licht: 2, w: 2.6 }), ...klemme(-18, 22, 5, M.brueniert)]
    } },

    // Target memory: tape recorder with two reels and a screen with crosshairs and a face
    x_speicher: { zeichnen: () => {
        const spule = (x, y, r, w) => [teil(kreisPfad(x, y, r), C.creme, { schatten: 5, licht: 3, schmutz: 0.1 }), ...[0, 1, 2].map(i => { const a = w + i * 2.094; return form(kreisPfad(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.25), F.tinte) }), linie(kreisPfad(x, y, r - 3), 2, C.knochentief), niete(x, y, 4, C.rot)]
        return [...klemme(-36, 36, 4, M.brueniert), teil(kasten(-70, 4, 140, 82, 8), "#B98B4E", { schatten: 11, licht: 5, innen: [kratzer(-64, 8, 128, 72, 12, 4), rostfleck(-58, 78, 8, 3)] }), teil(kasten(-64, 11, 74, 52, 5), M.schwarz, { schatten: 4, licht: 3 }), linie("M-46 53C-36 60 -18 60 -8 53", 4, "#8A5A3A"), spule(-45, 34, 17, 0.4), spule(-9, 34, 17, 1.2),
            // screen
            glas(kasten(18, 11, 44, 44, 9), "#1F4F42", { schatten: 4, dick: 4, innen: [form(kurve([[31, 30, 1], [32, 22], [40, 18], [48, 22], [49, 30], [46, 40], [40, 44], [34, 40]], true) + "M27 56C30 47 50 47 53 56Z", "#8BE0B0"), form(kreisPfad(36.4, 29, 2.2) + kreisPfad(43.6, 29, 2.2) + kasten(36, 36, 8, 2.4), "#1F4F42")], glanz: [[[23, 34], [23, 22], [29, 16]]] }), linie(kreisPfad(40, 31, 15), 2.6, "#E8553A"), linie("M40 11V20M40 42V53M20 31H29M51 31H60", 2.6, "#E8553A"),
            // Buttons
            ...[C.rot, C.creme, C.creme, C.creme].map((f, i) => teil(kasten(-60 + i * 18, 68, 14, 12, 3), f, { schatten: 3, licht: 2, w: 2.6 })), leuchte(28, 70, 5.4, "#E8553A"), leuchte(46, 70, 5.4, "#7CCB5A")]
    } },

    // Jammer: yellow and black box with two coil antennas that send zigzags into the air
    x_stoer: { zeichnen: () => [
        ...klemme(-30, 30, 4, M.brueniert), welle("M44 60L54 52L58 66L68 56L74 72"), welle("M-44 60L-54 52L-58 66L-68 56L-74 72"),
        ...[-1, 1].map(s => [rohrVon([s * 22, 44], [s * 38, 82], 3.4, M.blank), mit(`rotate(${s * -23} ${s * 30} 63)`, () => [mit(`rotate(90 ${s * 30} 63)`, () => [spirale(s * 30 - 14, s * 30 + 12, 63, 8, 6, M.kupfer, 4.4)])]), teil(kreisPfad(s * 38.6, 83, 7), C.rot, { schatten: 3, licht: 3, w: 2.8, schmutz: 0 })]),
        teil(kasten(-40, 3, 80, 48, 7), C.gelb, { schatten: 8, licht: 5, innen: [kratzer(-34, 6, 68, 40, 8, 4, { farbe: "#F8E6B0" }), platzer(30, 44, 7, 3)] }), teil(kasten(-31, 10, 40, 30, 4), M.schwarz, { schatten: 3, licht: 2 }), nurFein(() => linie("M-27 26L-23 26L-20 15L-15 36L-10 14L-5 34L-2 26H5", 3, "#8BE0B0")), linie("M-27 26H5", 1.4, "#8BE0B0", 0.6),
        // Crossed-out robot head and rotary knob
        form(kasten(16, 11, 16, 13, 2), F.tinte), form(kreisPfad(21, 17, 2) + kreisPfad(27, 17, 2), C.gelb), linie("M24 11V7", 2.6), linie("M13 27L35 9", 4.4, C.rot), teil(kreisPfad(24, 37, 7), C.rot, { schatten: 3, licht: 2, w: 2.6 }), linie("M24 37L28 32", 2.6)
    ] },

    // Underbarrel launcher: short thick tube with its own trigger, the grenade peeks out at the front
    x_unter: { zeichnen: () => [
        ...klemme(-58, -26, 6, M.brueniert), ...klemme(26, 58, 6, M.brueniert),
        // Grenade with a painted grin
        teil(kurve([[62, 12, 1], [84, 14], [101, 24], [106, 34], [101, 44], [84, 54], [62, 56, 1]], true), "#C24B33", { schatten: 7, licht: 4, innen: [nurFein(() => form("M84 29a2.8 3.6 0 1 0 0.1 0ZM93 29a2.6 3.4 0 1 0 0.1 0Z", F.creme || "#F2E7CC")), nurFein(() => linie("M80 41Q90 48 98 39", 3, "#F2E7CC"))] }),
        rohr(-46, 66, 34, 27, C.oliv, { innen: [form(kasten(8, 0, 10, 80), C.creme), form(kasten(24, 0, 5, 80), C.creme), kratzer(-40, 12, 98, 44, 10, 5), rostfleck(-10, 52, 9, 3)] }), teil(kasten(58, 2, 13, 64, 4), M.stahl, { schatten: 8, licht: 4 }), teil(kasten(-68, 8, 26, 52, 6), M.brueniert, { schatten: 8, licht: 4 }), schraube(-55, 20, 5), schraube(-55, 48, 5),
        rillen(-34, -6, 9, 59, 5, C.oliv, { w: 4 }),
        // Trigger
        strang(kurve([[-44, 58, 1], [-46, 78], [-30, 86], [-10, 82], [-6, 62, 1]]), 6, M.brueniert), zunge(-26, 60, 20, M.messing, 7)
    ] },

    // Echo chamber: glass bell with a tuning fork between brass rings, waves run to the front
    x_echo: { zeichnen: () => [
        ...klemme(-40, 24, 4, M.brueniert), ...[56, 43, 30].map((r, i) => welle(bogen(12, 42, r + 14, -36, 36), [G.gluthell, "#8E5BAE", G.glut][i])),
        teil(kasten(-68, 16, 14, 52, 6), M.messing, { schatten: 5, licht: 3 }), glas(kurve([[-56, 12, 1], [-10, 8], [22, 14], [36, 42], [22, 70], [-10, 76], [-56, 72, 1]], true), "#DCEBE6", { schatten: 6, dick: 5, innen: [form(kurve([[-60, 60, 1], [-20, 54], [10, 60], [40, 52, 1], [40, 90, 1], [-60, 90, 1]], true), "#B79BD0", 0.8), nurFein(() => linie(kreisPfad(-6, 42, 17) + kreisPfad(-6, 42, 25), 2.4, "#8E5BAE", 0.75))], glanz: [[[-44, 30], [-30, 19], [-4, 16]]] }),
        // Tuning fork
        linie(kurve([[14, 32, 1], [-12, 32, 1], [-22, 42], [-12, 52, 1], [14, 52, 1]]), 11, F.tinte), linie(kurve([[14, 32, 1], [-12, 32, 1], [-22, 42], [-12, 52, 1], [14, 52, 1]]), 6, M.blank), linie("M-22 42H-52", 10, F.tinte), linie("M-22 42H-52", 5, M.blank), nurFein(() => linie("M2 25l5 -4M10 26l5 -4M2 60l5 4M10 59l5 4", 2.6)),
        teil(kasten(-58, 6, 13, 72, 5), M.messing, { schatten: 6, licht: 4 }), teil(kasten(-18, 3, 9, 12, 3), M.messing, { schatten: 3, licht: 2, w: 2.6 })
    ] }
}
