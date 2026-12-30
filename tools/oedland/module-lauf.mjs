// Barrels: eleven barrel modules. Anchor = centre of the right face of the barrel sleeve, the barrel axis lies on y = 0. Tongue 22 to the left, at most 415 to the right.
import * as B from "./waffenbau.mjs"
import { C, G, funke, glas, leuchte, linse, reif, stich, stutzen, turm } from "./modulteile.mjs"
import { blitz, schelle, tropfen, wickel } from "./waffenteile.mjs"
const { F, M, abrieb, anlauf, bahn, clip, dunkler, eckig, feder, federn, form, gravur, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, mit, muendung, naht, niete, nieten, nurFein, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, saum, schraube, schrauben, strang, teil, umriss, wurf, zufall } = B

// Stocky drawings for the icon images: short, thick tube, the feature of the barrel exaggerated. Centre at the origin
const KLEIN = {
    lang: () => [
        rohr(-88, 92, 25, 7.5, M.eiche, { innen: [] }), rohr(88, 106, 25, 10, M.messing, { enden: 3 }), rohr(-116, -84, 0, 25, M.stahl, { innen: [rillen(-110, -92, -21, 21, 4, M.stahl)] }),
        rohr(-88, 104, 0, 22, M.brueniert, { innen: [abrieb([[-78, -20], [96, -20]], 6, M.blank, 5), rostkante([[-60, 19], [40, 19]], 7, 4, { seite: -1 })] }), rohr(96, 116, 0, 26, M.stahl, { enden: 5 }), muendung(116, 0, 22, M.stahl, 0.54),
        ...[-66, 46].map(x => [teil(kasten(x, -27, 26, 66, 6), M.messing, { schatten: 8, licht: 4 }), schraube(x + 13, 26, 6.5, { farbe: M.messing })]),
        teil(kasten(-74, -80, 142, 54, 5), C.gelb, { schatten: 13, licht: 6, innen: [form(kasten(-74, -80, 17, 54), M.dunkel, 0.92), form(kasten(51, -80, 17, 54), M.dunkel, 0.92), form(kasten(-60, -40, 120, 16), dunkler(C.gelb, 0.4), 0.5)] }),
        glas(kasten(-43, -71, 80, 31, 14), "#BFD873", { schatten: 5, innen: [form(kreisPfad(-2, -58, 15, 10), "#FBFFE8"), linie(kreisPfad(-2, -58, 15, 10), 2.6, "#5E7025"), linie("M-22 -76V-36M18 -76V-36", 3.4)], glanz: [], w: 4 })
    ],
    schwer: () => {
        const kante = (x1, x2, r) => teil(kasten(x1, -r, x2 - x1, 2 * r), M.guss, { schatten: 0, licht: 0, innen: [form(kasten(x1, -r, x2 - x1, r * 0.55), heller(M.guss, 0.5)), form(kasten(x1, r * 0.3, x2 - x1, r * 0.8), dunkler(M.guss, 0.42), 0.8), linie(`M${x1} ${-r * 0.46}H${x2}M${x1} ${r * 0.3}H${x2}`, 3, dunkler(M.guss, 0.6)), abrieb([[x1, -r * 0.44], [x2, -r * 0.44]], 6, "#E4E3D8", 7), rostfleck(-18, 24, 17, 5, { lauf: 2 }), rostfleck(22, -30, 10, 8)] })
        return [rohr(-122, -92, 0, 30, M.guss, { innen: [rillen(-116, -98, -26, 26, 4, M.guss)] }), kante(-96, 92, 47), ...[-92, 32].map(x => [teil(kasten(x, -58, 44, 116, 7), M.brueniert, { schatten: 17, licht: 7 }), ...[-37, 0, 37].map(y => schraube(x + 22, y, 12, { art: "sechs", farbe: M.blank }))]), teil(kreisPfad(94, 0, 20, 50), M.guss, { schatten: 9, licht: 6 }), form(kreisPfad(96, 0, 12, 27), M.loch), linie(kreisPfad(96, 0, 12, 27), 3.4)]
    },
    fein: () => {
        const z = zufall(9), wellen = [], hell = []; for (let x = -110; x < 90; x += 17) { const u = z.um(2), w = [[x + 20 + u, -30], [x + 9, -15], [x + 14 + u, 0], [x + 1, 15], [x - 6 + u, 30]]; wellen.push(w); hell.push(w.map(p => [p[0] + 7, p[1]])) }
        return [rohr(-122, -88, 0, 27, M.messing, { innen: [rillen(-116, -94, -23, 23, 5, M.messing)] }), rohr(-92, 74, 0, 28, "#93A5AE", { r2: 26, innen: [federn(wellen, 7, { farbe: "#455A66", an: 0.6, ab: 0.6 }), federn(hell, 3.4, { farbe: "#E6EDEB", an: 0.5, ab: 0.5 }), form(kasten(-96, 11, 180, 22), F.tinte, 0.24)] }), ...[-90, -12].map(x => rohr(x, x + 16, 0, 33, M.messing, { enden: 4 })),
            teil(eckig([[56, -30], [72, -41], [108, -41], [120, -32], [120, 32], [108, 41], [72, 41], [56, 30]]), M.messing, { schatten: 13, licht: 7, innen: [form(eckig([[90, -22], [101, 0], [90, 22], [79, 0]]), dunkler(M.messing, 0.6)), linie("M70 -36V36M110 -36V36", 3.4, dunkler(M.messing, 0.7)), feder([[68, -28], [88, -34], [108, -28]], 6, { farbe: "#FBEFC2" })] }),
            teil(kreisPfad(120, 0, 17, 33), heller(M.messing, 0.35), { schatten: 5, licht: 3 }), form(eckig(Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, r = i % 2 ? 15 : 22; return [122 + Math.cos(a) * r * 0.52, Math.sin(a) * r] })), M.loch)]
    },
    brems: () => [
        rohr(-122, -92, 0, 24, M.stahl, { innen: [rillen(-116, -98, -20, 20, 4, M.stahl)] }), rohr(-96, -34, 0, 22, M.brueniert, { innen: [abrieb([[-90, -20], [-40, -20]], 6, M.blank, 5)] }), rohr(-58, -34, 0, 30, M.messing, { enden: 5, innen: [rillen(-52, -40, -26, 26, 3, M.messing)] }), rohr(-36, 100, 0, 15, M.dunkel, { schmutz: 0.1 }),
        ...[62, 30, -2, -34].map((x, i) => { const r = [50, 55, 58, 60][i]; return teil(eckig([[x, -17], [x + 26, -r], [x + 40, -r + 2], [x + 40, -r + 17], [x + 23, -11], [x + 23, 11], [x + 40, r - 17], [x + 40, r - 2], [x + 26, r], [x, 17]]), i % 2 ? "#B9C2C0" : C.rot, { schatten: 13, licht: 7, innen: [form(eckig([[x + 24, -60], [x + 44, -60], [x + 44, 60], [x + 24, 60]]), F.tinte, 0.2)] }) }),
        rohr(98, 118, 0, 24, M.stahl, { enden: 5 }), muendung(118, 0, 20, M.stahl, 0.54)
    ],
    eng: () => {
        const L = "#A24A34", korsett = kurve([[-46, -37, 1], [-14, -35], [10, -23], [26, -19], [42, -22], [60, -29, 1], [60, 29, 1], [42, 22], [26, 19], [10, 23], [-14, 35], [-46, 37, 1]], true), schnur = "M-16 -13L6 11M-16 13L6 -11M6 -11L28 9M6 11L28 -9M28 -9L48 11M28 9L48 -11"
        return [rohr(-124, -94, 0, 30, M.stahl, { innen: [rillen(-118, -100, -26, 26, 4, M.stahl)] }), rohr(-98, -40, 0, 31, M.brueniert, { innen: [abrieb([[-90, -29], [-46, -29]], 7, M.blank, 5)] }), rohr(50, 104, 0, 18, M.messing, { innen: [linie("M66 -18V-4M76 -18V-9M86 -18V-4", 3, dunkler(M.messing, 0.75))] }), rohr(94, 114, 0, 25, M.messing, { enden: 5 }), muendung(114, 0, 20, M.messing, 0.5),
            teil(korsett, L, { schatten: 15, licht: 7, innen: [stich("M-44 -29C-12 -27 8 -15 26 -12C40 -13 50 -17 58 -21", C.creme, 3), stich("M-44 29C-12 27 8 15 26 12C40 13 50 17 58 21", C.creme, 3)] }), linie(schnur, 8), linie(schnur, 4.6, C.creme),
            strang(kurve([[-16, 13, 1], [-30, 40], [-20, 66, 1]]), 6, C.creme), strang(kurve([[-16, 13, 1], [-4, 42], [-8, 70, 1]]), 6, C.creme), ...[[-20, 66], [-8, 70]].map(([x, y]) => teil(kasten(x - 5, y - 2, 10, 17, 3), M.messing, { schatten: 3, licht: 2, w: 2.6 })), rohr(-60, -34, 0, 40, M.messing, { enden: 6 }), schraube(-47, 0, 9, { farbe: M.messing })]
    }
}

export const MODULE = {
    // Sawn off: thick stub, saw cut as a dashed line, jagged bare cut, adhesive tape
    l_kurz: { tief: 26, symbol: { dreh: -22 }, zeichnen: () => [
        stutzen(19, M.stahl, 10), rohr(4, 142, 0, 21, M.brueniert, { innen: [anlauf(84, 140, 0, 21, 3), abrieb([[10, -20], [120, -20]], 6, M.blank, 3), kratzer(20, -14, 96, 26, 12, 5), linie("M96 -22V22", 3, C.creme).replace("/>", ' stroke-dasharray="7 5"/>')] }),
        // Cut edge: crooked and jagged
        teil(eckig([[124, -22], [148, -21], [155, -14], [149, -9], [158, -3], [150, 3], [157, 9], [148, 14], [152, 21], [122, 22], [127, 8], [121, -4]]), M.blank, { schatten: 8, licht: 4, innen: [federn(Array.from({ length: 8 }, (_, i) => [[128, -18 + i * 5], [138, -19 + i * 5], [148, -21 + i * 5]]), 1.8)] }), teil(kreisPfad(138, 0, 5, 10.5), M.loch, { schatten: 0, licht: 0, w: 2.4, wash: 0 }),
        klebeband(34, -21, 21, 26, "#C9B98C", { saat: 4, lagen: 2 }), teil(kurve([[50, 20, 1], [66, 18, 1], [70, 32], [64, 46, 1], [60, 38, 1], [54, 45, 1]], true), "#C9B98C", { schatten: 4, licht: 2.4, w: 2.6 }),
        teil(eckig([[108, -20], [110, -31], [120, -31], [122, -20]]), M.dunkel, { schatten: 3, licht: 2 }), leuchte(115, -31, 4, C.rot)
    ] },
    // Long and straight: thin barrel with cleaning rod, brass rings and a spirit level on top
    l_lang: { symbol: { dreh: -38 }, klein: KLEIN.lang, zeichnen: () => [
        rohr(20, 366, 20, 4.6, M.eiche, { innen: [] }), rohr(360, 380, 20, 6.5, M.messing, { enden: 3 }), stutzen(18, M.stahl),
        rohr(8, 402, 0, 14, M.brueniert, { r2: 10.5, innen: [abrieb([[20, -13], [396, -10]], 4, M.blank, 5), kratzer(20, -10, 350, 14, 18, 4), rostkante([[60, 12], [180, 11]], 6, 4, { seite: -1 })] }), rohr(384, 408, 0, 14, M.stahl, { enden: 4 }), muendung(408, 0, 12, M.stahl, 0.52),
        ...[[96, 15], [226, 14], [330, 13.5]].map(([x, r]) => [teil(kurve([[x, -r - 2, 1], [x + 20, -r - 2, 1], [x + 21, 14], [x + 18, 28], [x + 10, 31], [x + 2, 28], [x - 1, 14]], true), M.messing, { schatten: 6, licht: 3 }), schraube(x + 10, 19, 4.4, { farbe: M.messing })]),
        // Spirit level
        ...[134, 204].map(x => teil(kasten(x, -22, 12, 14, 2), M.stahl, { schatten: 3, licht: 2, w: 2.6 })), teil(kasten(124, -46, 102, 27, 3), C.gelb, { schatten: 8, licht: 4, innen: [kratzer(128, -44, 90, 20, 7, 3, { farbe: "#F9E7B0", lang: 16 }), form(kasten(124, -46, 10, 27), M.dunkel, 0.9), form(kasten(216, -46, 10, 27), M.dunkel, 0.9)] }),
        glas(kasten(148, -41, 54, 15, 7), "#CFE08A", { schatten: 3, innen: [form(kreisPfad(175, -36, 9, 5.4), "#F6FBDA"), linie(kreisPfad(175, -36, 9, 5.4), 1.8, "#6F8030"), linie("M163 -44V-24M187 -44V-24", 2.2)], glanz: [], w: 3 }),
        teil(eckig([[366, -10], [372, -32], [380, -36], [386, -32], [390, -10]]), M.dunkel, { schatten: 4, licht: 2 }), leuchte(379, -34, 4.4, C.creme)
    ] },
    // Octagonal cast barrel with forged rings and thick bolts
    l_schwer: { symbol: { dreh: -30 }, klein: KLEIN.schwer, zeichnen: () => {
        const achtkant = (x1, x2, r) => teil(kasten(x1, -r, x2 - x1, 2 * r), M.guss, { schatten: 0, licht: 0, innen: [form(kasten(x1, -r, x2 - x1, r * 0.55), heller(M.guss, 0.4)), form(kasten(x1, r * 0.3, x2 - x1, r * 0.8), dunkler(M.guss, 0.42), 0.75), nurFein(() => form(kasten(x1, r * 0.3, x2 - x1, r * 0.8), "url(#s)", 0.6)), linie(`M${x1} ${-r * 0.46}H${x2}M${x1} ${r * 0.3}H${x2}`, 2.4, dunkler(M.guss, 0.6)), abrieb([[x1, -r * 0.44], [x2, -r * 0.44]], 5, "#D9D8CC", 7), kratzer(x1 + 10, -r * 0.4, x2 - x1 - 40, r * 0.6, 12, 6), rostfleck(150, 12, 13, 5, { lauf: 2 }), rostfleck(250, -14, 9, 8), rostkante([[60, r - 1], [320, r - 1]], 9, 3, { seite: -1 })] })
        return [stutzen(20, M.guss), achtkant(16, 336, 28),
            // Cast mark without lettering: anvil
            nurFein(() => form(kurve([[96, -8, 1], [140, -8, 1], [140, -2, 1], [126, 3], [124, 9, 1], [132, 14, 1], [106, 14, 1], [113, 9, 1], [111, 3], [92, -3], [84, -7, 1]], true), dunkler(M.guss, 0.62)) + feder([[98, -10], [118, -10.5], [138, -10]], 2, { farbe: "#EDEBDD" })),
            ...[[18, 30], [178, 26], [300, 30]].map(([x, b]) => [teil(kasten(x, -36, b, 72, 5), M.brueniert, { schatten: 12, licht: 5, innen: [kratzer(x, -30, b, 54, 4, x, { lang: 14 })] }), ...[-24, 0, 24].map(y => schraube(x + b / 2, y, 7, { art: "sechs", rost: y ? 0 : 1 }))]),
            teil(kreisPfad(337, 0, 12, 30), M.guss, { schatten: 6, licht: 4 }), form(kreisPfad(338, 0, 7, 15), M.loch), linie(kreisPfad(338, 0, 7, 15), 2.6),
            teil(eckig([[312, -34], [316, -50], [328, -50], [332, -34]]), M.dunkel, { schatten: 4, licht: 2 })]
    } },
    // Twisted Damascus with gold rings, a finely engraved crown at the front
    l_fein: { symbol: { dreh: -36 }, klein: KLEIN.fein, zeichnen: () => {
        const z = zufall(9), wellen = [], hell = []; for (let x = -10; x < 330; x += 11) { const u = z.um(1.6), w = [[x + 13 + u, -16], [x + 6, -8], [x + 9 + u, 0], [x + 1, 8], [x - 4 + u, 16]]; wellen.push(w); hell.push(w.map(p => [p[0] + 4.4, p[1]])) }
        return [stutzen(18, M.messing), rohr(12, 330, 0, 16, "#93A5AE", { r2: 14, innen: [federn(wellen, 4.6, { farbe: "#4F6470", an: 0.6, ab: 0.6 }), nurFein(() => federn(hell, 2.2, { farbe: "#DCE5E4", an: 0.5, ab: 0.5 })), form(kasten(10, 6, 330, 14), F.tinte, 0.26), feder([[16, -11], [170, -10.5], [326, -10]], 3, { farbe: "#FFFFFF", o: 0.6 })] }),
            ...[[14, 14], [112, 9], [212, 9]].map(([x, b]) => rohr(x, x + b, 0, 18.5, M.messing, { enden: 3 })),
            // Crown with rifling in the muzzle
            teil(eckig([[318, -17], [330, -21], [360, -21], [368, -16], [368, 16], [360, 21], [330, 21], [318, 17]]), M.messing, { schatten: 8, licht: 4, innen: [nurFein(() => linie("M326 -6q6 -8 12 0t12 0t12 0M326 6q6 8 12 0t12 0t12 0", 2, dunkler(M.messing, 0.7))), form(kreisPfad(343, 0, 2.6), dunkler(M.messing, 0.7))] }),
            teil(kreisPfad(368, 0, 8, 16), heller(M.messing, 0.3), { schatten: 3, licht: 2, w: 2.6 }), form(kreisPfad(369, 0, 5, 9.4), M.loch), nurFein(() => linie("M366 -7l3 4M372 -6l-2 4M366 7l3 -4M372 6l-2 -4", 1.8, M.messing)),
            teil(eckig([[334, -20], [338, -36], [344, -40], [350, -36], [354, -20]]), M.dunkel, { schatten: 3, licht: 2 }), leuchte(344, -37, 4, M.messing)]
    } },
    // Brake made of four funnels stacked one behind the other, open slots in between
    l_brems: { symbol: { dreh: -30 }, klein: KLEIN.brems, zeichnen: () => [
        stutzen(18, M.stahl), rohr(8, 200, 0, 15, M.brueniert, { innen: [abrieb([[14, -14], [190, -14]], 5, M.blank, 5), kratzer(20, -10, 170, 16, 10, 3)] }), rohr(176, 338, 0, 11, M.dunkel, { schmutz: 0.1 }),
        ...[298, 262, 226, 190].map((x, i) => { const r = 40 - (3 - i) * 0 - [6, 3, 1, 0][i]; return teil(eckig([[x, -12], [x + 25, -r], [x + 35, -r + 1], [x + 35, -r + 11], [x + 22, -7], [x + 22, 7], [x + 35, r - 11], [x + 35, r - 1], [x + 25, r], [x, 12]]), i % 2 ? M.stahl : C.rot, { schatten: 10, licht: 5, innen: [abrieb([[x + 2, -14], [x + 26, -r + 1]], 5, "#F2EDE0", x), rostkante([[x + 4, 12], [x + 26, r - 1]], 6, x + 3, { seite: -1 }), form(eckig([[x + 22, -40], [x + 40, -40], [x + 40, 40], [x + 22, 40]]), F.tinte, 0.25)] }) }),
        rohr(330, 356, 0, 17, M.stahl, { enden: 5 }), muendung(356, 0, 15, M.stahl, 0.54), rohr(162, 188, 0, 21, M.messing, { enden: 4, innen: [rillen(168, 184, -18, 18, 4, M.messing)] }),
        teil(eckig([[92, -14], [98, -34], [108, -34], [114, -14]]), M.dunkel, { schatten: 4, licht: 2 }), klebeband(48, -15, 15, 20, "#A9A79A", { saat: 7 })
    ] },
    // Oil filter as a suppressor: ribbed can with a drop symbol, hose clamp, a drop of oil
    l_daempf: { symbol: { dreh: -24 }, zeichnen: () => {
        const dose = kurve([[74, -40, 1], [84, -46, 1], [232, -46, 1], [246, -40], [252, -26, 1], [252, 26, 1], [246, 40], [232, 46, 1], [84, 46, 1], [74, 40, 1]], true)
        return [stutzen(18, M.stahl), rohr(8, 82, 0, 15, M.brueniert, { innen: [abrieb([[14, -14], [80, -14]], 5, M.blank, 5)] }),
            teil(kasten(66, -32, 14, 64, 4), M.stahl, { schatten: 8, licht: 4 }),
            teil(dose, C.blau, { schatten: 18, licht: 6, innen: [form(kasten(60, -46, 200, 13), heller(C.blau, 0.4), 0.8), form(kasten(120, -50, 66, 100), C.creme), form(kasten(60, 18, 200, 34), F.tinte, 0.2), nurFein(() => form(kasten(60, 14, 200, 40), "url(#s)", 0.6)), linie("M120 -50V50M186 -50V50", 2.6), rillen(210, 244, -40, 40, 5, C.blau, { w: 4 }),
                form(kurve([[153, -26, 1], [166, -4], [165, 12], [153, 20], [141, 12], [140, -4]], true), F.tinte), form(kurve([[153, -18, 1], [161, -2], [160, 9], [153, 14], [146, 9], [145, -2]], true), "#4B565B"), feder([[148, -2], [147, 6], [151, 11]], 3, { farbe: "#FFFFFF" }),
                rostfleck(100, 30, 10, 4, { lauf: 2 }), platzer(98, -34, 8, 6), kratzer(80, -36, 160, 60, 14, 9)] }),
            // Grooves for the filter wrench
            teil(eckig([[72, -42], [90, -46], [94, -40], [94, 40], [90, 46], [72, 42]]), dunkler(C.blau, 0.25), { schatten: 12, licht: 4, innen: [linie("M72 -30H94M72 -18H94M72 -6H94M72 6H94M72 18H94M72 30H94", 3, dunkler(C.blau, 0.7))] }),
            teil(kreisPfad(252, 0, 11, 32), M.stahl, { schatten: 6, licht: 4 }), form(kreisPfad(254, 0, 5, 12), M.loch), linie(kreisPfad(254, 0, 5, 12), 2.4), ...[-20, 20].map(y => schraube(252, y, 4)),
            schelle(42, -15, 15, 16, M.blank, true), tropfen(196, 42, 24, "#4B565B")]
    } },
    // Scatter crown: copper funnel with a jagged crown rim and balls
    l_streu: { symbol: { dreh: -20 }, zeichnen: () => {
        const rand = [], n = 5, R = 70; for (let i = 0; i < n; i++) { const y = -R + (i + 0.5) * 2 * R / n, h = R / n; rand.push([184, y - h], [208 + Math.cos(y / R) * 8, y]) } rand.push([184, R])
        const d = kurve([[24, -20, 1], [70, -21], [118, -32], [156, -54], [184, -R, 1]]) + "L" + rand.slice(1).map(p => p.map(v => Math.round(v * 10) / 10).join(" ")).join("L") + "L" + kurve([[184, R, 1], [156, 54], [118, 32], [70, 21], [24, 20, 1]]).slice(1) + "Z"
        return [stutzen(20, M.stahl), teil(d, M.kupfer, { schatten: 24, licht: 7, innen: [feder([[34, -12], [90, -16], [130, -28], [172, -54]], 10, { farbe: heller(M.kupfer, 0.65), o: 0.9 }), form(kurve([[24, 6, 1], [80, 8], [130, 18], [184, 40, 1], [184, 90, 1], [24, 40, 1]], true), dunkler(M.kupfer, 0.5), 0.45), form(kurve([[150, -90, 1], [162, -40], [166, 0], [162, 40], [150, 90, 1], [230, 90, 1], [230, -90, 1]], true), dunkler(M.kupfer, 0.35), 0.35),
                linie(kurve([[152, -56, 1], [163, -30], [167, 0], [163, 30], [152, 56, 1]]), 3.4), nurFein(() => linie(kurve([[144, -50, 1], [155, -28], [159, 0], [155, 28], [144, 50, 1]]), 2, heller(M.kupfer, 0.6), 0.9)), kratzer(60, -30, 110, 70, 14, 5, { farbe: "#F3CDA6" }), form(["M96 12l12 -8 14 6 -4 12 -14 4Z", "M132 -30l14 4 2 12 -12 -2Z"].join(""), "#6FA08C", 0.75)] }),
            // Balls on the points
            ...Array.from({ length: n }, (_, i) => { const y = -R + (i + 0.5) * 2 * R / n; return teil(kreisPfad(212 + Math.cos(y / R) * 8, y, 7), M.messing, { schatten: 4, licht: 2.4, w: 2.6 }) }), ...[-46, -16, 16, 46].map(y => niete(174, y, 4.4, M.messing)),
            rohr(14, 40, 0, 26, M.messing, { enden: 4, innen: [rillen(20, 36, -22, 22, 4, M.messing)] }), rohr(74, 86, 0, 26, M.messing, { enden: 3 })]
    } },
    // Choke crown: barrel with a laced leather corset, a narrow nozzle with graduation marks at the front
    l_eng: { tief: 34, symbol: { dreh: -30 }, klein: KLEIN.eng, zeichnen: () => {
        const korsett = kurve([[150, -25, 1], [176, -24], [200, -17], [218, -14], [236, -16], [252, -20, 1], [252, 20, 1], [236, 16], [218, 14], [200, 17], [176, 24], [150, 25, 1]], true)
        return [stutzen(20, M.stahl), rohr(8, 172, 0, 21, M.brueniert, { innen: [abrieb([[14, -20], [150, -20]], 6, M.blank, 5), kratzer(18, -14, 130, 24, 12, 3), rostkante([[40, 19], [140, 19]], 7, 4, { seite: -1 })] }),
            rohr(240, 312, 0, 13, M.messing, { innen: [nurFein(() => linie("M256 -13V-3M264 -13V-6M272 -13V-3M280 -13V-6M288 -13V-3M296 -13V-6", 2.2, dunkler(M.messing, 0.75)))] }), rohr(300, 322, 0, 17, M.messing, { enden: 5, innen: [rillen(305, 317, -15, 15, 4, M.messing)] }), muendung(322, 0, 14, M.messing, 0.5),
            teil(korsett, "#8E4434", { schatten: 11, licht: 5, innen: [stich("M152 -20C178 -20 200 -12 218 -9C230 -8 240 -12 250 -15", C.creme), stich("M152 20C178 20 200 12 218 9C230 8 240 12 250 15", C.creme), ...[164, 238].map(x => form(kasten(x - 2, -30, 4, 60), dunkler("#8E4434", 0.4), 0.7))] }),
            // Lacing
            linie("M176 -8L196 7M176 8L196 -7M196 -7L214 6M196 7L214 -6M214 -6L232 7M214 6L232 -7", 4.6), linie("M176 -8L196 7M176 8L196 -7M196 -7L214 6M196 7L214 -6M214 -6L232 7M214 6L232 -7", 2.4, C.creme), ...[[176, -8], [176, 8], [196, -7], [196, 7], [214, -6], [214, 6], [232, -7], [232, 7]].map(([x, y]) => niete(x, y, 3.4, M.messing)),
            strang(kurve([[176, 8, 1], [166, 26], [172, 44, 1]]), 3.6, C.creme), strang(kurve([[176, 8, 1], [184, 28], [180, 48, 1]]), 3.6, C.creme), ...[[172, 45], [180, 49]].map(([x, y]) => teil(kasten(x - 3, y - 2, 6, 11, 2), M.messing, { schatten: 2, licht: 1.4, w: 2.2 })),
            rohr(136, 156, 0, 27, M.messing, { enden: 4 }), schraube(146, 0, 6, { farbe: M.messing }), teil(eckig([[70, -20], [76, -36], [88, -36], [94, -20]]), M.dunkel, { schatten: 4, licht: 2 })]
    } },
    // Cooling jacket: ribbed water jacket with filler cap, steam, drain tap and hose
    l_kuehl: { tief: 40, symbol: { dreh: -24 }, zeichnen: () => {
        const rippen = Array.from({ length: 11 }, (_, i) => 50 + i * 22)
        return [stutzen(20, M.stahl), rohr(280, 344, 0, 14, M.brueniert, { innen: [anlauf(296, 342, 0, 14, 5)] }), rohr(334, 352, 0, 17, M.stahl, { enden: 4 }), muendung(352, 0, 14, M.stahl, 0.54),
            // Steam
            teil(kurve([[106, -46, 1], [94, -54], [98, -66], [84, -68], [68, -62], [50, -66], [44, -80], [54, -90], [68, -88], [76, -98], [94, -98], [102, -88], [116, -86], [122, -72], [116, -62], [122, -46, 1]], true), "#F4F1E4", { schatten: 5, licht: 0, schmutz: 0, innen: [linie(kurve([[60, -76], [66, -84], [74, -80]]) + kurve([[84, -90], [94, -88], [94, -78], [86, -76]]) + kurve([[104, -78], [110, -72], [106, -62]]), 2.6, "#94A6A6")] }),
            strang(kurve([[270, 36, 1], [262, 60], [200, 66], [120, 60], [60, 62], [40, 34, 1]]), 11, C.rot),
            teil(kasten(26, -38, 262, 76, 12), "#7E9A86", { schatten: 18, licht: 6, innen: [form(kasten(20, -34, 280, 13), heller("#7E9A86", 0.55), 0.85), form(kasten(20, 14, 280, 30), F.tinte, 0.2), rillen(50, 270, -40, 40, 11, "#7E9A86", { w: 5 }), kratzer(40, -30, 230, 50, 20, 4), rostfleck(90, 24, 12, 5, { lauf: 3 }), rostfleck(226, 28, 9, 9, { lauf: 2 }), platzer(158, -28, 9, 4)] }),
            rohr(22, 38, 0, 42, M.messing, { enden: 4 }), rohr(276, 292, 0, 42, M.messing, { enden: 4 }), ...[-28, 0, 28].flatMap(y => [schraube(30, y, 4.4, { farbe: M.messing }), schraube(284, y, 4.4, { farbe: M.messing })]),
            // Filler neck and tap
            ...turm(116, -36, 32, 12, M.messing, M.messing), teil(kasten(170, 36, 14, 16, 2), M.messing, { schatten: 4, licht: 2 }), teil(kasten(160, 50, 34, 8, 4), M.messing, { schatten: 3, licht: 2 }), tropfen(177, 60, 18), skalaKlein(220, -2)]
    } },
    // Focusing lens: brass tube with adjusting ring, a large ground lens at the front, a point of light in front of it
    l_linse: { symbol: { dreh: -22 }, zeichnen: () => [
        stutzen(20, M.messing), rohr(8, 60, 0, 19, M.messing, { innen: [kratzer(14, -14, 40, 24, 5, 3, { farbe: "#F6E8C0" })] }), teil(eckig([[52, -20], [96, -38], [96, 38], [52, 20]]), M.messing, { schatten: 14, licht: 5 }),
        rohr(90, 176, 0, 38, "#3F7F83", { innen: [kratzer(96, -28, 74, 50, 10, 5), nurFein(() => linie("M104 -4a14 14 0 0 1 28 0M112 -4a6 6 0 0 1 12 0M118 -24v-7M103 -19l-5 -5M133 -19l5 -5", 3, M.messing)), linie("M96 8H172", 3, M.messing)] }),
        rohr(168, 200, 0, 45, M.messing, { enden: 5, innen: [rillen(174, 196, -42, 42, 6, M.messing, { w: 3 })] }), rohr(196, 226, 0, 50, "#3F7F83", { enden: 5 }), rohr(86, 98, 0, 42, M.messing, { enden: 3 }),
        linse(226, 0, 24, 52, "#8FD6CC", M.messing, 8, [form(eckig([[226, -50], [234, -18], [250, 0], [234, 18], [226, 50], [218, 18], [204, 0], [218, -18]]), "#D8F3EC"), linie("M226 -50L234 -18L250 0L234 18L226 50L218 18L204 0L218 -18Z", 1.8, G.gluttief, 0.8)]),
        ...[[-34, -12], [34, 12]].map(([a, b]) => feder([[244, a], [290, b * 0.7], [330, 0]], 6, { farbe: G.glut, an: 0.8, ab: 0.4 })), feder([[250, 0], [290, 0], [330, 0]], 7, { farbe: G.gluthell, an: 0.9, ab: 0.5 }), funke(334, 0, 26, [G.gluttief, "#FFFFFF"], 0),
        ...schrauben([[106, 26], [160, 26]], 5, { farbe: M.messing })
    ] },
    // Fork coil: tuning fork with two copper coils, the current jumps between the prongs
    l_gabel: { kante: [0, 120, 126, 125, 127, 127, 127, 140, 162, 168, 187, 181, 181, 183, 183, 167, 165, 173, 157, 79, 0], symbol: { dreh: -20 }, zeichnen: () => {
        const zinke = s => [strang(kurve([[86, s * 8, 1], [112, s * 22], [126, s * 50], [156, s * 62], [200, s * 62, 1], [306, s * 58, 1]]), 17, M.stahl), wickel(170, 250, s * 61, 20, 9, M.kupfer, { neig: 4, saat: 5 + s }), rohr(160, 172, s * 61, 24, G.porzellan, { enden: 3, schmutz: 0.1 }), rohr(248, 260, s * 61, 24, G.porzellan, { enden: 3, schmutz: 0.1 }), teil(kreisPfad(314, s * 58, 16), M.messing, { schatten: 7, licht: 4, innen: form(kreisPfad(309, s * 58 - 6, 5), "#FFFFFF") })]
        return [blitz([314, -44], [314, 44], { w: 6, zack: 12, n: 7, bauch: -18, saat: 6, aeste: 1 }), blitz([210, -40], [212, 40], { w: 5, zack: 9, n: 6, bauch: 10, saat: 3, aeste: 0 }),
            stutzen(20, M.stahl), rohr(10, 34, 0, 26, G.porzellan, { enden: 4, schmutz: 0.1 }), wickel(34, 78, 0, 24, 6, "#C98F3C", { neig: 3, saat: 2 }), rohr(76, 98, 0, 28, G.porzellan, { enden: 4, schmutz: 0.1 }), ...zinke(-1), ...zinke(1),
            strang(kurve([[56, -24, 1], [70, -52], [120, -84], [176, -86, 1]]), 5, C.rot), strang(kurve([[56, 24, 1], [70, 52], [120, 84], [176, 86, 1]]), 5, C.blau), teil(kreisPfad(104, 0, 15), M.messing, { schatten: 6, licht: 4 }), schraube(104, 0, 8, { art: "sechs" })]
    } }
}
// Small temperature gauge on the jacket
function skalaKlein(x, y) { return [teil(kreisPfad(x, y, 21), M.messing, { schatten: 5, licht: 3 }), teil(kreisPfad(x, y, 15), "#F3EAD0", { schatten: 0, licht: 0, w: 2.4, innen: [form(`M${x} ${y}L${x + 5} ${y - 16}L${x + 17} ${y - 10}Z`, C.rot), linie(`M${x - 11} ${y}h3M${x - 7} ${y - 8}l2 2M${x} ${y - 12}v3`, 1.8)] }), feder([[x - 3, y + 2], [x + 4, y - 4], [x + 11, y - 9]], 3.6, { an: 0.9 }), form(kreisPfad(x, y, 2.6), F.tinte)] }
