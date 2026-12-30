// Targeting optics: nine attachments. Anchor = centre of the bottom edge of the foot. At most 64 above the anchor (eyrie more, it only fits rifles).
import * as B from "./waffenbau.mjs"
import { C, G, bock, fuss, glas, horn, leuchte, linse, reif, stich, strahlen, turm } from "./modulteile.mjs"
import { blitz, kabel, skala } from "./waffenteile.mjs"
const { F, M, abrieb, clip, dunkler, eckig, feder, federn, form, gravur, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, niete, nieten, nurFein, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, saum, schraube, schrauben, strang, teil, wicklung, zufall } = B

// Stocky drawing for the icon image of the four-power scope: short tube, large lenses. Centre at the origin
const VIERKLEIN = () => [
    teil(eckig([[-62, 62], [-68, 48], [-56, 38], [56, 38], [68, 48], [62, 62]]), M.brueniert, { schatten: 7, licht: 4 }), rohr(-66, 58, -14, 23, M.brueniert, { innen: [abrieb([[-60, -35], [50, -35]], 7, M.blank, 5)] }),
    teil(eckig([[-104, -50], [-72, -50], [-54, -40], [-54, 12], [-72, 22], [-104, 22]]), M.brueniert, { schatten: 14, licht: 6 }), rohr(-118, -98, -14, 38, M.gummi, { enden: 6 }), rohr(-80, -66, -14, 37, M.messing),
    teil(eckig([[44, -42], [72, -62], [106, -62], [106, 34], [72, 34], [44, 14]]), M.brueniert, { schatten: 16, licht: 7 }), rohr(78, 94, -14, 49, M.messing), linse(110, -14, 21, 50, "#E8A546", M.stahl, 8),
    ...[-34, 24].map(x => [teil(kasten(x - 13, -44, 26, 92, 5), M.brueniert, { schatten: 9, licht: 4 }), schraube(x, 34, 7), schraube(x, -14, 7)]), ...turm(-5, -36, 40, 21, M.stahl, M.messing),
    teil(kurve([[90, -62, 1], [98, -74, 1], [136, -70, 1], [142, -58], [134, -50, 1], [104, -56, 1]], true), M.leder, { schatten: 6, licht: 4 })
]

export const MODULE = {
    // Two notches: folded-up leaf at the back, bead in the ring at the front, inlaid in red and white
    o_kimme: { mass: 1.15, zeichnen: () => [
        teil(eckig([[-70, 6], [-74, -4], [-64, -14], [66, -14], [76, -4], [72, 6]]), M.brueniert, { schatten: 5, licht: 3, innen: [rillen(-8, 30, -14, -3, 7, M.brueniert, { w: 3 })] }), schraube(-60, -3, 4.6), schraube(62, -3, 4.6),
        teil(eckig([[-66, -10], [-62, -52], [-56, -58], [-46, -58], [-34, -33], [-22, -58], [-12, -58], [-6, -52], [-2, -10]]), M.stahl, { schatten: 7, licht: 4, innen: [form(eckig([[-46, -60], [-34, -34], [-40, -28], [-54, -58]]), C.creme), form(eckig([[-22, -60], [-34, -34], [-28, -28], [-14, -58]]), C.creme), form(eckig([[-34, -30], [-29, -22], [-39, -22]]), C.rot), abrieb([[-62, -50], [-64, -12]], 5, M.blank, 3), kratzer(-60, -30, 50, 16, 5, 4, { lang: 16 })] }),
        loch(kasten(-50, -21, 32, 6, 3)), teil(kasten(-16, -16, 22, 12, 4), M.messing, { schatten: 4, licht: 2, innen: [rillen(-12, 2, -15, -5, 5, M.messing, { w: 2 })] }),
        teil(kreisPfad(50, -36, 25) + kreisPfad(50, -36, 16.5), M.messing, { schatten: 6, licht: 3.4 }), teil(eckig([[34, -10], [40, -18], [60, -18], [66, -10]]), M.messing, { schatten: 4, licht: 2 }),
        teil(eckig([[46, -16], [48, -40], [52, -40], [54, -16]]), M.dunkel, { w: 2.4, schatten: 2, licht: 1.6 }), leuchte(50, -40, 5, C.rot)
    ] },
    // Open red dot sight: slanted pane in a frame, button cell, red dot with a halo
    o_rot: { mass: 1.25, zeichnen: () => [
        ...fuss(-58, 60, 12), teil(kurve([[-56, -10, 1], [-54, -28], [-40, -36, 1], [-12, -36, 1], [-2, -26, 1], [52, -24, 1], [56, -10, 1]], true), C.oliv, { schatten: 8, licht: 4, innen: [kratzer(-50, -32, 90, 20, 8, 3, { lang: 18 }), platzer(-46, -14, 7, 4), gravur(-46, -26, 24, 9, 5, C.creme, 0.95, 2)] }),
        turm(-26, -34, 26, 14, M.stahl, C.rot),
        // Pane
        glas(kurve([[14, -22, 1], [20, -58, 1], [30, -63], [60, -60], [66, -52, 1], [58, -20, 1]], true), "#9FCBBE", { innen: [form(eckig([[10, -20], [40, -70], [56, -70], [28, -20]]), "#CDE7DC", 0.9)], glanz: [[[25, -52], [22, -40], [20, -30]]], dick: 4 }),
        form(kreisPfad(40, -41, 10), "#F0B9A0"), form(kreisPfad(40, -41, 6.4), C.rot), form(kreisPfad(38, -43, 2), "#FFFFFF"),
        teil(kurve([[4, -18, 1], [12, -60, 1], [22, -70, 1], [66, -68, 1], [76, -58, 1], [68, -16, 1]], true) + kurve([[16, -22, 1], [22, -56, 1], [28, -61, 1], [60, -59, 1], [65, -54, 1], [57, -20, 1]], true), M.brueniert, { schatten: 5, licht: 3 }), schraube(8, -14, 4.6), schraube(62, -13, 4.6),
        strang(kurve([[-56, -20, 1], [-68, -20], [-70, -6], [-58, 0, 1]]), 5, C.rot)
    ] },
    // Rifle scope with two rings, turrets and flip cap
    o_vier: { mass: 1.15, symbol: { dreh: -28 }, klein: VIERKLEIN, zeichnen: () => [
        teil(eckig([[-74, 6], [-78, -2], [-70, -10], [70, -10], [78, -2], [74, 6]]), M.brueniert, { schatten: 4, licht: 2.6 }),
        rohr(-96, 84, -37, 13, M.brueniert, { innen: [abrieb([[-90, -49], [80, -49]], 4, M.blank, 5), kratzer(-80, -46, 150, 16, 9, 7, { lang: 20 })] }),
        // Eyepiece on the left with rubber
        teil(eckig([[-138, -57], [-108, -57], [-90, -50], [-90, -24], [-108, -17], [-138, -17]]), M.brueniert, { schatten: 9, licht: 4 }), rohr(-148, -134, -37, 22, M.gummi, { enden: 5 }), rohr(-118, -108, -37, 21, M.messing),
        // Objective on the right
        teil(eckig([[74, -50], [98, -62], [134, -62], [134, -12], [98, -12], [74, -24]]), M.brueniert, { schatten: 11, licht: 4, innen: [platzer(108, -22, 7, 6), rostkante([[98, -13], [132, -13]], 7, 3, { seite: -1 })] }), rohr(112, 122, -37, 26, M.messing), linse(136, -37, 11, 26, "#D9A04C", M.stahl, 5),
        ...bock(-62, -37, 13), ...bock(52, -37, 13), ...turm(-6, -48, 28, 12, M.stahl, M.messing), teil(kreisPfad(-6, -36, 12), M.stahl, { schatten: 5, licht: 3, innen: [rillen(-15, 3, -46, -26, 5, M.stahl, { w: 2 })] }), schraube(-6, -36, 6),
        // Flipped-up cap on the leather strap
        teil(kurve([[118, -61, 1], [124, -68, 1], [160, -64, 1], [164, -56], [158, -52, 1], [130, -58, 1]], true), M.leder, { schatten: 4, licht: 2.4 })
    ] },
    // Old draw-tube telescope in leather, held by an antler
    o_jagd: { mass: 1.2, symbol: { dreh: -26 }, zeichnen: () => [
        // Tube in three steps, thicker towards the front
        rohr(-118, -60, -38, 11, M.messing, { innen: [kratzer(-110, -46, 44, 12, 5, 2, { lang: 14 })] }), rohr(-130, -112, -38, 16, M.messing, { enden: 5, innen: [rillen(-126, -116, -52, -24, 4, M.messing, { w: 2 })] }),
        rohr(-66, 6, -38, 16, M.messing), rohr(-70, -60, -38, 18, M.messing, { enden: 2 }),
        teil(eckig([[2, -58], [96, -62], [96, -14], [2, -18]]), M.leder, { schatten: 11, licht: 4, schmutz: 0.4, innen: [stich("M8 -52L92 -56", M.lederhell), stich("M8 -24L92 -20", M.lederhell), kratzer(10, -54, 80, 30, 7, 5, { farbe: "#D9A878", lang: 18 })] }), wicklung([[34, -38], [62, -38]], 46, 4, "#B9925E", { schraeg: 0.2, wulst: 1, saat: 4 }),
        rohr(-2, 8, -38, 22, M.messing, { enden: 2 }), rohr(92, 112, -38, 25.5, M.messing, { enden: 3 }), linse(113, -38, 11, 25, "#8FC1D6", M.messing, 5),
        // Antler as a mount: beam on the top edge, two tines grip around the tube at the front, one sticks out to the back
        horn([[-30, -4], [-62, -2], [-96, -6], [-120, -20], [-126, -30]], 15), horn([[52, -4], [84, 0], [112, -6], [124, -16]], 14), horn([[-46, 0], [-44, -20], [-32, -40], [-34, -68]], 17), horn([[58, 0], [62, -22], [76, -42], [74, -72]], 17),
            teil(kurve([[-72, 6, 1], [-74, -6], [-60, -13], [-20, -11], [20, -12], [66, -13], [80, -6], [76, 6, 1]], true), C.knochen, { schatten: 6, licht: 3, innen: [federn([[[-62, -5], [-10, -4], [60, -5]], [[-50, 1], [10, 1], [60, 0]]], 2.4, { farbe: C.knochentief })] }),
            ...[-20, 28].map(x => [teil(kasten(x - 8, -17, 16, 24, 3), "#6E4529", { schatten: 5, licht: 3, w: 2.6 }), teil(kasten(x - 6, -11, 12, 11, 3), M.messing, { schatten: 3, licht: 2, w: 2.4 })])
    ] },
    // Car mirror as a panoramic glass: wide glass with a landscape in it
    o_breit: { mass: 1.2, symbol: { dreh: -14 }, zeichnen: () => [
        ...fuss(-46, 46, 12), rohrVon([0, -8], [0, -22], 9, M.stahl), teil(kreisPfad(0, -14, 11), M.stahl, { schatten: 5, licht: 3 }), schraube(0, -14, 5),
        teil(kurve([[-96, -54, 1], [-84, -63], [0, -67], [88, -63], [102, -52, 1], [104, -34], [94, -20, 1], [70, -15], [0, -12], [-74, -15], [-92, -22, 1], [-100, -38]], true), M.blank, { schatten: 6, licht: 5, innen: [abrieb([[-90, -60], [0, -65], [90, -61]], 4, "#FFFFFF", 5), rostfleck(88, -20, 7, 3)] }),
        glas(kurve([[-86, -50, 1], [-76, -56], [0, -60], [80, -56], [92, -47, 1], [94, -34], [86, -24, 1], [66, -21], [0, -19], [-68, -21], [-84, -27, 1], [-90, -38]], true), "#BFDCDD", { schatten: 4, innen: [
            form(kreisPfad(46, -36, 8), "#F6E3A0"), form(kurve([[-100, -34, 1], [-62, -44], [-34, -34], [-8, -40], [22, -32], [60, -38], [100, -32, 1], [100, 0, 1], [-100, 0, 1]], true), "#8FA38C"), form(kurve([[-100, -28, 1], [-40, -31], [20, -27], [100, -30, 1], [100, 0, 1], [-100, 0, 1]], true), "#C9A866"), form(eckig([[-22, -20], [-7, -30], [-3, -30], [4, -20]]), "#7A756A"), form(eckig([[-54, -32], [-54, -45], [-50, -45], [-50, -41], [-46, -41], [-46, -32]]), F.tinte, 0.8)
        ], glanz: [[[-74, -34], [-64, -48], [-46, -54]], [[-58, -32], [-50, -42], [-38, -48]]], dick: 6 }),
        nurFein(() => linie("M62 -55L70 -40L64 -33L78 -22M70 -40L84 -44", 1.8, F.tinte, 0.8)), teil(kasten(-12, -70, 24, 10, 3), M.dunkel, { schatten: 3, licht: 2, w: 2.4 }), teil(kurve([[-100, -44, 1], [-112, -46], [-118, -38], [-112, -30], [-100, -32, 1]], true), C.rot, { schatten: 4, licht: 2.4 })
    ] },
    // Night vision device: green cat's eye in an olive housing, infrared lamp, battery cable
    o_nacht: { mass: 1.2, symbol: { dreh: -18 }, zeichnen: () => [
        ...fuss(-62, 46, 12), teil(kurve([[-92, -48, 1], [-78, -58, 1], [30, -60, 1], [44, -62, 1], [44, -12, 1], [30, -10, 1], [-78, -10, 1], [-92, -20, 1]], true), C.oliv, { schatten: 12, licht: 4, schmutz: 0.3, innen: [kratzer(-86, -52, 120, 34, 11, 4, { lang: 22 }), platzer(-84, -16, 8, 5), platzer(20, -57, 8, 9), form(eckig([[-10, -62], [2, -62], [2, -8], [-10, -8]]), C.creme, 0.9), form(eckig([[6, -62], [11, -62], [11, -8], [6, -8]]), C.creme, 0.9)] }),
        rohr(-112, -88, -34, 19, M.gummi, { enden: 6, r2: 16, innen: [rillen(-106, -94, -50, -18, 3, M.gummi)] }), ...rillenfeld(-70, -28, -46, -22), ...schrauben([[-80, -50], [-80, -18], [-22, -50], [-22, -18]], 4.4),
        // Tube and eye
        rohr(40, 78, -34, 28, M.dunkel, { enden: 4, innen: [rillen(48, 66, -58, -10, 4, M.dunkel, { w: 3 })] }), linse(80, -34, 17, 29, "#7DB83A", M.stahl, 6, [form(kreisPfad(84, -33, 9, 19), "#C7E65A"), form(kurve([[85, -52, 1], [90, -34], [85, -15, 1], [80, -34]], true), F.tinte)]),
        // Lamp on top
        rohr(-34, 18, -61, 7, M.dunkel, { enden: 3 }), rohr(12, 24, -61, 8.4, C.rot, { enden: 3 }), kabel([[-34, -61, 1], [-58, -64], [-74, -60], [-80, -52, 1]], 5, "#4B565B", C.rot)
    ] },
    // Pulse finder: small box with a heartbeat on the screen, a small dish at the front
    o_puls: { mass: 1.2, zeichnen: () => [
        ...fuss(-70, 58, 12), rohr(56, 80, -34, 7, M.stahl),
        // Dish
        teil(kurve([[78, -62, 1], [90, -52], [94, -34], [90, -16], [78, -6, 1], [72, -20], [70, -34], [72, -48]], true), M.blank, { schatten: 6, licht: 4, innen: [linie(kurve([[82, -56], [86, -34], [82, -12]]), 2.2, dunkler(M.blank, 0.5))] }), strang("M92 -34L108 -34", 4.6, M.messing), leuchte(111, -34, 5, C.rot), strahlen(108, -34, 9, 24, -42, 42, 3, C.rot, 3.4),
        platte([[-80, -56], [-72, -63], [54, -63], [62, -56], [62, -14], [54, -8], [-72, -8], [-80, -14]], "#DDD3B6", { fase: 5, schmutz: 0.35, innen: [rostkante([[-70, -9], [52, -9]], 8, 5, { seite: -1 }), kratzer(-74, -58, 130, 44, 9, 6, { farbe: "#8A8068", lang: 18 })] }),
        // screen
        teil(kasten(-68, -56, 78, 42, 7), M.dunkel, { schatten: 4, licht: 2 }), glas(kasten(-63, -51, 68, 32, 6), "#2F6E64", { schatten: 4, innen: [nurFein(() => linie("M-52 -52V-18M-38 -52V-18M-24 -52V-18M-10 -52V-18M-64 -41H6M-64 -29H6", 1.2, "#5FA592", 0.9)), linie("M-66 -34H-46L-41 -39L-37 -34H-32L-27 -48L-20 -22L-15 -34H-9L-5 -38L-1 -34H8", 3.4, "#C9F2B0")], glanz: [[[-56, -30], [-54, -44], [-42, -47]]], dick: 3.6 }),
        // Heart as a lamp, rotary knobs
        teil(kurve([[34, -30, 1], [20, -42], [21, -52], [28, -54], [34, -48, 1], [40, -54], [47, -52], [48, -42]], true), C.rot, { schatten: 4, licht: 2.4, schmutz: 0 }), ...[22, 36, 50].map((x, i) => [teil(kreisPfad(x, -20, 5.4), M.stahl, { w: 2.2, schatten: 2, licht: 1.6, schmutz: 0 }), linie(`M${x} -20l${[3, -3, 0][i]} -4`, 2)]),
        rohr(-92, -78, -36, 15, M.gummi, { enden: 4 }), strang(kurve([[-64, -63, 1], [-70, -72, 1]]), 3.6, M.stahl), leuchte(-71, -73, 4, C.gift)
    ] },
    // Eyrie: four-stage brass telescope in a double yoke, on the base a nest with feathers
    o_fern: { symbol: { dreh: -26 }, zeichnen: () => {
        const z = zufall(5), zweige = []; for (let i = 0; i < 34; i++) { const x = z.von(-58, 52), y = z.von(-22, -2), a = z.um(0.5), l = z.von(20, 44); zweige.push([[x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2], [x, y - z.von(0, 4)], [x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2]]) }
        const ast = (n, m) => zweige.slice(n, m).map((p, i) => strang(kurve(p), 4.4, i % 3 ? "#9A7446" : "#6F4E30", { glanz: 0.4 })), adlerfeder = (x, y, l, w) => mit(`rotate(${w} ${x} ${y})`, () => [teil(kurve([[x, y, 1], [x - 8, y + l * 0.3], [x - 9, y + l * 0.75], [x, y + l, 1], [x + 9, y + l * 0.7], [x + 7, y + l * 0.3]], true), "#EFE6CE", { schatten: 3, licht: 2, innen: [form(eckig([[x - 12, y + l * 0.62], [x + 12, y + l * 0.55], [x + 12, y + l + 4], [x - 12, y + l + 4]]), "#5A4030"), nurFein(() => federn([0.3, 0.45, 0.6, 0.75].map(t => [[x, y + l * t], [x + 6, y + l * t + 7]]).concat([0.36, 0.52, 0.68].map(t => [[x, y + l * t], [x - 6, y + l * t + 7]])), 1.6, { farbe: F.tinte, o: 0.6 })), linie(`M${x} ${y}V${y + l - 3}`, 2.2, "#8A7A58")] })])
        const Y = -66
        return [
            ...fuss(-60, 60, 12),
            // Yoke with pivot pin
            teil(eckig([[-52, 2], [-44, -34], [-34, Y + 14], [-14, Y + 14], [-8, -34], [8, -34], [16, Y + 14], [36, Y + 14], [44, -34], [52, 2]]), M.guss, { schatten: 9, licht: 4 }),
            // Tube: thin at the back, wide at the front
            rohr(-158, -96, Y, 13, M.messing), rohr(-104, -30, Y, 19, M.messing, { innen: [kratzer(-98, Y - 14, 60, 24, 6, 3)] }), rohr(-38, 62, Y, 25, "#7A3B2C", { innen: [kratzer(-30, Y - 20, 80, 36, 9, 5), maserung([[-38, Y], [62, Y]], 44, { n: 16, saat: 4 })] }),
            teil(eckig([[56, Y - 26], [96, Y - 40], [150, Y - 41], [150, Y + 41], [96, Y + 40], [56, Y + 26]]), M.messing, { schatten: 18, licht: 6, innen: [abrieb([[96, Y - 38], [148, Y - 39]], 6, "#F6E2A6", 3), kratzer(80, Y - 30, 60, 56, 8, 8, { farbe: "#F6E8C0" }), gravur(94, Y - 6, 42, 13, 8, dunkler(M.messing, 0.7), 0.95, 2.4)] }),
            ...[[-108, 22], [-42, 28], [54, 29]].map(([x, r]) => rohr(x, x + 12, Y, r, M.messing, { enden: 3 })), rohr(142, 156, Y, 44, M.messing, { enden: 4 }), linse(157, Y, 17, 43, "#9CCBD8", M.messing, 7),
            // Eyepiece as an eagle's head: hood, beak pointing back and down, stern eye
            teil(kurve([[-150, Y - 17, 1], [-170, Y - 22], [-188, Y - 13], [-197, Y - 2], [-194, Y + 14, 1], [-184, Y + 6], [-172, Y + 9], [-162, Y + 19], [-150, Y + 17, 1]], true), "#EFE6CE", { schatten: 7, licht: 3, innen: [form(kurve([[-180, Y - 12, 1], [-200, Y - 8, 1], [-200, Y + 18, 1], [-186, Y + 10, 1], [-180, Y + 2]], true), C.gelb), federn([[[-160, Y - 16], [-152, Y - 10]], [[-164, Y + 8], [-154, Y + 13]], [[-162, Y - 4], [-152, Y - 1]]], 2.4)] }), feder([[-182, Y - 13], [-172, Y - 11], [-164, Y - 5]], 5, { an: 0.6, ab: 0.4 }), form(kreisPfad(-172, Y - 5, 3.6), F.tinte), form(kreisPfad(-173, Y - 6, 1.3), C.gelb),
            // Pin, adjusting wheel
            ...[-24, 26].map(x => [teil(kreisPfad(x, Y + 6, 13), M.guss, { schatten: 5, licht: 3 }), schraube(x, Y + 6, 7, { art: "sechs", farbe: M.blank })]),
            // Nest on the base, two eggs, two feathers
            ...ast(0, 14), teil(kreisPfad(-12, -20, 13, 10), "#E8E2CF", { schatten: 4, licht: 2.4, innen: [nurFein(() => loch(kreisPfad(-16, -22, 1.4) + kreisPfad(-8, -18, 1.6) + kreisPfad(-12, -26, 1.2)))] }), teil(kreisPfad(12, -20, 13, 10), "#D9DCC6", { schatten: 4, licht: 2.4 }), ...ast(14, 34),
            adlerfeder(-62, -12, 50, 34), adlerfeder(58, -10, 46, -38)
        ]
    } },
    // Targeting computer: tin box with an abacus, two vacuum tubes on top, lens and cable
    o_rechen: { mass: 1.2, zeichnen: () => [
        ...fuss(-72, 60, 12),
        // Tubes
        ...[-54, -26].map(x => [glas(kurve([[x - 10, -46, 1], [x - 11, -62], [x - 6, -72], [x, -75], [x + 6, -72], [x + 11, -62], [x + 10, -46, 1]], true), "#F3DCA0", { innen: [form(kreisPfad(x, -57, 6, 9), C.orange), form(kreisPfad(x, -56, 3, 6), "#FFF0B8"), linie(`M${x - 5} -46V-64M${x + 5} -46V-64`, 1.8, M.dunkel)], glanz: [[[x - 6, -54], [x - 6, -64], [x - 2, -70]]], dick: 3 }), teil(kasten(x - 12, -50, 24, 8, 2), C.bakelit, { schatten: 3, licht: 2, w: 2.4 })]),
        platte([[-88, -40], [-80, -47], [54, -47], [62, -40], [62, -14], [54, -7], [-80, -7], [-88, -14]], "#8FA6A6", { fase: 5, innen: [kratzer(-84, -44, 140, 34, 10, 6, { lang: 18 }), rostkante([[-78, -8], [50, -8]], 8, 7, { seite: -1 })] }),
        // Abacus with beads
        teil(kasten(-80, -42, 78, 31, 3), M.eiche, { schatten: 4, licht: 2.6 }), form(kasten(-75, -38, 68, 23), "#3A3A34"), linie("M-75 -32H-7M-75 -21H-7", 2.2, M.blank), ...[[-70, 0, C.rot], [-60, 0, C.rot], [-50, 0, C.rot], [-22, 0, C.creme], [-12, 0, C.creme], [-70, 1, C.tuerkis], [-40, 1, C.gelb], [-30, 1, C.gelb], [-20, 1, C.gelb], [-10, 1, C.gelb]].map(([x, r, f]) => [form(kreisPfad(x, r ? -21 : -32, 5.6, 6), F.tinte), form(kreisPfad(x, r ? -21 : -32, 4, 4.6), f), form(kreisPfad(x - 1.4, r ? -23 : -34, 1.3), "#FFFFFF")]),
        // Screen with crosshairs
        teil(kasten(6, -42, 48, 31, 5), M.dunkel, { schatten: 3, licht: 2 }), glas(kasten(10, -38, 40, 23, 4), "#24594F", { schatten: 3, innen: [linie("M30 -40V-14M8 -26.5H52", 1.8, "#9BE3A8"), linie(kreisPfad(33, -28, 7), 2.4, C.glut), form(kreisPfad(33, -28, 2), C.glut)] }),
        rohr(58, 84, -27, 14, M.dunkel, { enden: 3, innen: [rillen(64, 76, -39, -15, 3, M.dunkel)] }), linse(86, -27, 9, 15, "#D9574A", M.stahl, 4), kabel([[20, -47, 1], [34, -62], [58, -58], [70, -40, 1]], 5, C.gelb, F.tinte), strang("M44 -47V-72", 3.4, M.stahl), leuchte(44, -73, 4, C.rot), kabel([[-88, -26, 1], [-102, -26], [-102, -6], [-80, 0, 1]], 5, C.rot, F.tinte)
    ].flat() }
}
function rillenfeld(x1, x2, y1, y2) { return [teil(kasten(x1, y1, x2 - x1, y2 - y1, 4), M.dunkel, { schatten: 3, licht: 2, w: 2.6, innen: [rillen(x1 + 6, x2 - 6, y1 + 4, y2 - 4, 6, M.dunkel, { w: 3 })] })] }
