// Improvised weapons: nail thrower, pipe gun, bolt slinger, bottle launcher, scrap saw. All built from everyday things.
// Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
import { G as T, flamme, glas, kabel, schelle, skala, zahnrad } from "./waffenteile.mjs"
const { F, M, abrieb, anlauf, ast, bahn, clip, dunkler, eckig, feder, federn, form, glatt, gravur, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, muendung, muffe, naht, nieten, nurFein, oese, patrone, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, saum, schraube, schrauben, spirale, strang, teil, wicklung, wurf, zaehlstriche, zufall, zunge } = B

const G = {}
const ZINK = "#A2ADAE", TANNE = "#C79A5E"
const nagel = (x1, x2, y, r = 3.4, f = M.blank) => [rohr(x1, x2 - 9, y, r, f, { w: 2, schmutz: 0, band: 0.6, aussen: false }), form(eckig([[x2 - 10, y - r], [x2, y], [x2 - 10, y + r]]), f) + linie(eckig([[x2 - 10, y - r], [x2, y], [x2 - 10, y + r]], false), 2), teil(kasten(x1 - 5, y - r * 1.9, 5, r * 3.8, 1), f, { aussen: false, schatten: 1, licht: 1, w: 2, schmutz: 0 })].join("")
// Bolt of rebar with fins of can tin, shaft from x1 to x2 at height y
const bolzen = (x1, x2, y, { feder: f = M.rotlack, r = 6 } = {}) => [rohr(x1, x2, y, r, M.guss, { innen: nurFein(() => linie(Array.from({ length: Math.floor((x2 - x1) / 9) }, (_, i) => `M${x1 + i * 9} ${y + r}l5 ${-2 * r}`).join(""), 1.8, F.tinte, 0.6)) }), teil(eckig([[x2 - 6, y - r - 5], [x2 + 12, y - r - 3], [x2 + 48, y], [x2 + 12, y + r + 3], [x2 - 6, y + r + 5]]), M.blank, { schatten: 5, licht: 3 }), teil(eckig([[x1 + 6, y - 2], [x1 - 8, y - r - 13], [x1 + 36, y - r - 13], [x1 + 54, y - 2]]), f, { schatten: 4, licht: 3, w: 2.6 }), teil(eckig([[x1 + 6, y + 2], [x1 - 8, y + r + 11], [x1 + 36, y + r + 11], [x1 + 54, y + 2]]), dunkler(f, 0.12), { schatten: 4, licht: 2, w: 2.6 })].join("")

// ---- Nail thrower: fire extinguisher as a pressure bottle, slanted nail magazine, folding rule as a sight
const BAU = "#DF9A33", LOESCH = "#BC3B2B"
G.i_nagel = {
    scale: 1.25,
    anker: { optik: [560, 92, 1.1], griff: [520, 230, 1.3], magazin: [806, 232, 1.2], gehaeuse: [596, 168, 0.95], spezial: [922, 192, 0.9] },
    griff: () => [
        teil(kurve([[458, 218, 1], [586, 218, 1], [578, 262], [556, 306], [556, 352], [548, 428, 1], [440, 428, 1], [444, 356], [460, 290]], true), BAU, { schatten: 14, licht: 6, innen: [form(kurve([[470, 300, 1], [540, 306], [530, 380], [520, 420, 1], [450, 420, 1], [454, 350]], true), M.gummi), ...[322, 340, 358, 376, 394].map(y => feder([[452, y + 3], [492, y + 6], [536, y]], 4.4, { farbe: heller(M.gummi, 0.5) })), platzer(566, 240, 9, 4)] }), teil(kasten(430, 418, 130, 20, 5), M.schwarz, { schatten: 6, licht: 4 })
    ],
    magazin: () => [
        // Slanted nail strip that ends below at the grip
        mit("translate(-20 0)", () => [ teil(eckig([[776, 214], [902, 214], [664, 462], [538, 462]]), M.stahl, { schatten: 12, licht: 5, innen: [kratzer(560, 230, 320, 220, 30, 4)] }), loch(eckig([[786, 240], [866, 240], [672, 442], [592, 442]]), M.stahl), clip(eckig([[786, 240], [866, 240], [672, 442], [592, 442]]), Array.from({ length: 15 }, (_, i) => { const y = 250 + i * 13.4, x = 786 - (y - 240) * 0.96; return nagel(x + 8, x + 78, y, 3.6, i % 4 === 2 ? M.messing : M.blank) })), linie(eckig([[786, 240], [866, 240], [672, 442], [592, 442]]), 3.6),
        teil(eckig([[548, 448], [682, 448], [664, 476], [526, 476]]), BAU, { schatten: 7, licht: 4 }), schraube(560, 462, 6), schraube(652, 462, 6)])
    ],
    koerper: () => [
        zunge(646, 224, 44, M.schwarz, 14), strang(kurve([[590, 222, 1], [594, 276], [612, 294], [676, 294], [696, 274], [700, 222, 1]]), 11, M.schwarz),
        // Compressed-air hose
        kabel([[352, 108, 1], [360, 60], [410, 42], [462, 58], [474, 100, 1]], 14, M.schwarz), rohrVon([474, 96], [474, 122], 12, M.messing),
        // Fire extinguisher
        rohr(368, 408, 168, 20, M.messing), teil(kasten(334, 88, 34, 30, 5), M.messing, { schatten: 6, licht: 3 }), teil(kurve([[372, 124, 1], [350, 106], [320, 102, 1], [130, 102, 1], [94, 112], [74, 142], [72, 170], [74, 198], [94, 226], [130, 236, 1], [320, 236, 1], [350, 230], [372, 212, 1]], true), LOESCH, { schatten: 20, licht: 7, innen: [feder([[104, 128], [200, 118], [330, 120]], 12, { farbe: "#E79A84" }), form(kasten(166, 96, 118, 150), "#EBDFC0"), linie("M166 96V240M284 96V240", 3), form(kasten(166, 206, 118, 40), "url(#s)", 0.5), linie(kreisPfad(202, 142, 15), 3.6), form(eckig([[202, 132], [208, 146], [196, 146]]), LOESCH), linie("M230 132H270M230 142H262M230 152H268", 3), gravur(182, 180, 90, 15, 5, F.tinte, 0.85, 3), platzer(110, 210, 16, 4), platzer(330, 118, 13, 7), rostkante([[96, 226], [166, 236]], 10, 3, { seite: -1 }), kratzer(90, 110, 260, 110, 20, 5)] }),
        ...[140, 270].map(x => teil(kurve([[x, 98, 1], [x + 16, 98, 1], [x + 20, 168], [x + 16, 242, 1], [x, 242, 1], [x + 4, 168]], true), M.leder, { schatten: 6, licht: 4 })), teil(kasten(266, 226, 28, 24, 4), M.messing, { schatten: 4, licht: 3 }), skala(332, 168, 33, { winkel: -120 }),
        // Folding rule as a sight
        ...[[606, 104, 700, 44], [698, 48, 792, 104], [784, 100, 842, 60]].map(([a, b, c, d], i) => { const w = Math.atan2(d - b, c - a) * 180 / Math.PI, l = Math.hypot(c - a, d - b); return mit(`rotate(${w.toFixed(1)} ${a} ${b})`, () => [teil(kasten(a - 6, b - 10, l + 12, 20, 6), i % 2 ? "#E9CF7C" : "#E0BE5C", { schatten: 5, licht: 3, w: 2.8, innen: nurFein(() => linie(Array.from({ length: Math.floor(l / 7) }, (_, k) => `M${a + k * 7} ${b - 10}v${k % 5 ? 5 : 11}`).join(""), 1.8)) })]) }), ...[[702, 48], [788, 100]].map(([x, y]) => schraube(x, y, 5, { farbe: M.messing, art: "stift" })),
        // Housing of a drill
        teil(kurve([[404, 128, 1], [430, 104], [470, 98, 1], [760, 98, 1], [806, 116, 1], [820, 136, 1], [820, 210, 1], [800, 234, 1], [430, 234, 1], [404, 214, 1]], true), BAU, { schatten: 16, licht: 6, innen: [platzer(420, 224, 15, 4), platzer(796, 122, 14, 8), platzer(724, 226, 12, 5), kratzer(430, 110, 370, 110, 40, 6), form(kasten(400, 196, 430, 44), "url(#s)", 0.4)] }), loch([0, 1, 2, 3, 4, 5].map(i => kasten(430 + i * 17, 128, 9, 72, 4)).join(""), BAU),
        teil(kasten(546, 132, 122, 72, 9), M.schwarz, { schatten: 6, licht: 4, innen: [form(eckig(Array.from({ length: 8 }, (_, i) => [[540 + i * 26, 210], [554 + i * 26, 210], [584 + i * 26, 126], [570 + i * 26, 126]]).flat().slice(0, 4)), BAU, 0), ...Array.from({ length: 6 }, (_, i) => form(eckig([[528 + i * 27, 210], [541 + i * 27, 210], [571 + i * 27, 126], [558 + i * 27, 126]]), BAU)), kratzer(550, 136, 110, 60, 10, 4)] }), ...schrauben([[690, 122], [690, 214], [778, 214]], 7, { art: "kreuz" }), rohr(708, 768, 168, 25, M.stahl, { enden: 5, innen: [rillen(718, 758, 146, 190, 6, M.stahl)] }),
        // Carpenter's pencil
        mit("rotate(-9 470 90)", () => [teil(eckig([[452, 80], [544, 80], [544, 94], [452, 94]]), M.rotlack, { schatten: 4, licht: 3, w: 2.6 }), teil(eckig([[544, 80], [570, 87], [544, 94]]), "#E8CFA0", { schatten: 2, licht: 2, w: 2.6, innen: form(eckig([[560, 80], [572, 80], [572, 94], [560, 94]]), F.tinte) })]), teil(kasten(486, 74, 14, 30, 3), M.blank, { schatten: 3, licht: 2, w: 2.6 }),
        // Nosepiece with safety spring
        teil(eckig([[812, 122], [868, 128], [884, 146], [884, 196], [868, 214], [812, 220]]), M.stahl, { schatten: 10, licht: 5, innen: [kratzer(816, 130, 60, 80, 12, 5), rostfleck(864, 204, 9, 3)] }), schraube(840, 170, 11, { art: "sechs" }), spirale(884, 960, 170, 20, 6, M.blank, 5), rohr(956, 1006, 170, 15, M.brueniert, { enden: 4 }), teil(eckig([[1002, 150], [1030, 156], [1042, 170], [1030, 184], [1002, 190]]), M.stahl, { schatten: 6, licht: 3, innen: [linie("M1006 162H1034M1006 178H1034", 2.4)] }), nagel(1030, 1086, 170, 4)
    ].flat()
}

// ---- Pipe gun: water pipe on pallet wood, fired by a mousetrap
G.i_rohr = {
    scale: 1.05,
    anker: { optik: [776, 142], griff: [486, 284], magazin: [742, 272, 1.1], gehaeuse: [770, 238, 1], spezial: [958, 262], klinge: [1066, 216, 1] },
    griff: () => [
        // Turned chair leg
        mit("rotate(100 486 282)", () => [teil(kurve([[466, 250, 1], [500, 248, 1], [508, 238, 1], [522, 238, 1], [530, 252], [556, 246], [586, 256], [598, 246, 1], [612, 246, 1], [620, 260], [634, 282], [620, 306], [612, 318, 1], [598, 318, 1], [586, 308], [556, 318], [530, 312], [522, 326, 1], [508, 326, 1], [500, 316, 1], [466, 314, 1]], true), M.rotholz, { schatten: 13, licht: 5, innen: [maserung([[466, 282], [634, 282]], 70, { n: 24, saat: 5, farbe: "#4C1F14" }), ...[508, 522, 598, 612].map(x => linie(`M${x} 236V330`, 3)), feder([[534, 262], [560, 258], [586, 264]], 7, { farbe: "#E0A488" }), platzer(570, 300, 9, 4, TANNE)] })])
    ],
    magazin: () => [
        // Tin can with loose cartridges
        ...[[700, 300, -78], [730, 296, -92], [760, 298, -84], [784, 304, -70]].map(([x, y, w], i) => mit(`rotate(${w} ${x} ${y})`, () => [patrone(x, y, 58, 14, { schrot: true, kopf: i % 2 ? "#4F86A0" : M.rotlack })])), teil(kasten(682, 288, 124, 112, 5), M.blank, { schatten: 14, licht: 5, innen: [...[298, 306, 384, 392].map(y => [linie(`M680 ${y}H810`, 3, dunkler(M.stahl, 0.35)), linie(`M680 ${y + 3}H810`, 1.6, "#FFFFFF")]), form(kasten(680, 314, 130, 62), "#C9493A"), form(kasten(680, 314, 130, 8), F.knochen), form(kasten(680, 368, 130, 8), F.knochen), form(kreisPfad(744, 346, 19), "#E7B24A"), form(kreisPfad(744, 346, 12), "#C9493A"), platzer(794, 330, 12, 4), rostkante([[684, 398], [804, 398]], 9, 3, { seite: -1 })] }), strang(kurve([[688, 292, 1], [700, 268], [744, 260], [788, 268], [800, 292, 1]]), 5, M.stahl)
    ],
    koerper: () => [
        // Pipe with sleeves, soot, patched crack
        rohr(330, 1316, 176, 33, ZINK, { innen: [anlauf(1150, 1290, 176, 34), form(B.fleckPfad(1306, 176, 46, 4, { ry: 40, zack: 0.4 }), "#3A3532", 0.75), rostfleck(560, 190, 20, 5, { lauf: 1 }), rostfleck(1010, 160, 16, 8), rostfleck(1200, 194, 14, 3), kratzer(440, 150, 820, 50, 60, 5), abrieb([[400, 145], [1240, 145]], 7, "#FFFFFF", 6), linie("M1030 170l14 7l10 -9l18 9M1160 178l16 -8l10 9l18 -7l12 6", 4)] }), mit("rotate(-3 1112 176)", () => [teil(eckig([[1066, 152], [1158, 150], [1160, 202], [1068, 204]]), "#7F9A86", { schatten: 8, licht: 4, innen: [kratzer(1070, 156, 80, 44, 12, 4), platzer(1146, 194, 9, 5), rostkante([[1068, 203], [1160, 201]], 8, 4, { seite: -1 })] }), nieten([[1078, 163], [1148, 161], [1078, 193], [1149, 191], [1113, 162], [1113, 192]], 5, M.blank)]), rohr(1298, 1348, 176, 43, ZINK, { enden: 7, innen: [rostkante([[1298, 218], [1348, 218]], 12, 4, { seite: -1 }), form(kasten(1320, 130, 40, 100), "#3A3532", 0.45)] }), rohr(1292, 1304, 176, 47, ZINK, { enden: 4 }), muendung(1349, 176, 36, ZINK, 0.78),
        // Pallet wood as a stock
        teil(eckig([[62, 190], [300, 204], [410, 214], [1010, 210], [1010, 262], [620, 270], [540, 292], [380, 296], [62, 356]]), TANNE, { schatten: 16, licht: 6, innen: [maserung([[1020, 236], [540, 246], [60, 270]], 150, { n: 70, saat: 12, farbe: "#7A5630" }), ast(250, 270, 11, "#7A5630", -8), ast(900, 238, 8, "#7A5630", 2), form(eckig([[62, 230], [300, 236], [300, 262], [62, 262]]), "#4F7F94", 0.75), platzer(130, 246, 24, 4, TANNE), platzer(250, 252, 20, 8, TANNE, 8), gravur(320, 240, 112, 24, 9, "#5A3218", 0.85, 5), kratzer(80, 200, 900, 90, 44, 6), nurFein(() => linie("M62 210l22 4M62 300l28 -3M62 330l16 -4M1010 226l-26 2M1010 246l-18 0", 3))] }),
        teil(eckig([[70, 180], [44, 186], [44, 362], [70, 358]]), M.gummi, { schatten: 7, licht: 4, innen: [linie("M46 206l24 10M46 226l24 10M46 246l24 10M46 266l24 10M46 286l24 10M46 306l24 10M46 326l24 10", 4)] }), ...nieten([[57, 196], [57, 346]], 5, M.messing), ...[[590, 238], [980, 232], [396, 276]].map(([x, y]) => schraube(x, y, 8, { rost: 1, art: "kreuz" })),
        // Clamps and wire
        schelle(560, 144, 272, 24), schelle(890, 144, 268, 24), ...[640, 650, 660].map(x => strang(kurve([[x, 144, 1], [x + 8, 200], [x, 276, 1]]), 4.6, M.kupfer)), strang(kurve([[660, 274, 1], [676, 284], [672, 298, 1]]), 4.6, M.kupfer),
        // End cap with a nail as a firing pin
        rohr(322, 392, 176, 47, LOESCH, { enden: 9, innen: [platzer(376, 210, 13, 4), rostkante([[326, 222], [390, 222]], 11, 5, { seite: -1 }), rillen(336, 380, 132, 220, 6, LOESCH, { w: 4 })] }), rohr(286, 326, 176, 6, M.blank), teil(kasten(278, 164, 9, 24, 2), M.blank, { schatten: 4, licht: 2 }),
        // Mousetrap: board, spring, cocked bail, cheese
        teil(eckig([[82, 176], [290, 190], [288, 208], [80, 194]]), "#E0C08A", { schatten: 6, licht: 4, innen: [maserung([[82, 184], [290, 198]], 16, { n: 10, saat: 4 }), form(eckig([[90, 176], [130, 179], [130, 200], [90, 196]]), M.rotlack, 0.8)] }), strang(kurve([[214, 184, 1], [176, 146], [128, 116], [108, 112, 1]]), 6, M.blank), strang(kurve([[232, 186, 1], [196, 150], [148, 122], [126, 116, 1]]), 6, M.blank), strang("M106 111L128 117", 7, M.blank), mit("rotate(4 224 184)", () => [spirale(200, 252, 182, 12, 6, M.kupfer, 4.6)]), strang(kurve([[118, 120, 1], [112, 150], [104, 172, 1]]), 3.4, M.stahl),
        teil(kurve([[138, 178, 1], [160, 150, 1], [190, 164, 1], [188, 182, 1]], true), "#EFC64A", { schatten: 5, licht: 4, w: 2.8, innen: [form(kreisPfad(164, 168, 4) + kreisPfad(176, 174, 3) + kreisPfad(153, 173, 2.6), "#A87A22")] }),
        // Trigger cord with a wooden toggle over an eye screw
        strang(kurve([[104, 176, 1], [92, 240], [150, 318], [330, 322], [540, 306], [580, 318], [588, 340, 1]]), 4.4, M.stoff, { glanz: 0.3 }), oese(330, 298, M.stahl, 9), oese(560, 284, M.stahl, 9), teil(kasten(562, 336, 52, 17, 7), M.rotholz, { schatten: 5, licht: 3 })
    ].flat()
}

// ---- Bolt slinger: leaf spring of a lorry on a wooden crutch, cocked with a bicycle crank
G.i_bolzen = {
    scale: 1,
    anker: { optik: [516, 172], griff: [474, 284], magazin: [830, 262], gehaeuse: [838, 236, 0.95], spezial: [980, 262] },
    griff: () => [
        teil(kurve([[432, 270, 1], [520, 270, 1], [512, 306], [494, 336], [490, 408, 1], [408, 408, 1], [414, 352], [430, 310]], true), M.eiche, { schatten: 12, licht: 5, innen: [maserung([[476, 270], [450, 410]], 90, { n: 24, saat: 8 })] }), wicklung([[466, 306], [454, 350], [448, 392]], 88, 5, "#4F7F94", { schraeg: 0.4, wulst: 3, saat: 6, schmutz: 0.4 })
    ],
    magazin: () => [
        // Three bolts in a quiver made of roof gutter
        teil(kurve([[752, 250, 1], [776, 250, 1], [782, 300], [778, 356, 1], [752, 356, 1], [748, 300]], true), M.leder, { schatten: 6, licht: 3 }), teil(kurve([[900, 250, 1], [924, 250, 1], [930, 300], [926, 356, 1], [900, 356, 1], [896, 300]], true), M.leder, { schatten: 6, licht: 3 }), bolzen(708, 946, 296), bolzen(700, 930, 326, { feder: "#4F86A0" }), bolzen(714, 952, 356, { feder: BAU }), ...[754, 902].map(x => [teil(kurve([[x, 276, 1], [x + 22, 276, 1], [x + 26, 326], [x + 22, 384, 1], [x, 384, 1], [x + 4, 326]], true), M.leder, { schatten: 6, licht: 4, innen: [linie(kurve([[x + 5, 280, 1], [x + 9, 326], [x + 5, 380, 1]]) + kurve([[x + 17, 280, 1], [x + 21, 326], [x + 17, 380, 1]]), 1.8, heller(M.leder, 0.6))] }), teil(kasten(x - 2, 316, 28, 22, 4), M.messing, { schatten: 4, licht: 3 })]).flat()
    ],
    koerper: () => {
        const arm = s => [[1108, 232, 1], [1098, 232 + s * 70], [1058, 232 + s * 138], [990, 232 + s * 186], [908, 232 + s * 204, 1]]
        const blatt = (t0, dick, dx, farbe, saat) => { const o = glatt(arm(-1)).reverse().concat(glatt(arm(1)).slice(1)), f = bahn(o), n = 40, l = [], r = []; for (let i = 0; i <= n; i++) { const t = t0 + (1 - 2 * t0) * i / n, p = f(t); l.push([p[0] - p[2] * dx, p[1] - p[3] * dx]); r.push([p[0] - p[2] * (dx + dick), p[1] - p[3] * (dx + dick)]) } return teil(kurve([...l, ...r.reverse()].map((p, i) => [0, n, n + 1, 2 * n + 1].includes(i) ? [...p, 1] : p), true), farbe, { schatten: 6, licht: 4, innen: [kratzer(900, 30, 230, 400, 40, saat, { winkel: 60 }), rostkante(l, 8, saat, { seite: -1 }), rostfleck(1050, 232 + (saat - 5) * 40, 10, saat)] }) }
        return [
            // Crutch: two slats, crosspiece, armpit pad
            ...[[[640, 210], [420, 176], [92, 116]], [[640, 256], [420, 272], [92, 338]]].map((p, i) => teil(eckig([[p[0][0], p[0][1] - 13], [p[1][0], p[1][1] - 15], [p[2][0], p[2][1] - 15], [p[2][0], p[2][1] + 15], [p[1][0], p[1][1] + 15], [p[0][0], p[0][1] + 13]]), M.eiche, { schatten: 8, licht: 5, innen: [maserung(p, 28, { n: 24, saat: 4 + i }), kratzer(110, 110 + i * 180, 420, 60, 14, 5 + i)] })),
            teil(kasten(272, 140, 34, 174, 12), M.gummi, { schatten: 9, licht: 5, innen: nurFein(() => linie(Array.from({ length: 9 }, (_, i) => `M270 ${166 + i * 16}H308`).join(""), 3)) }), ...[[289, 148], [289, 306]].map(([x, y]) => [strang(`M${x - 18} ${y - 6}L${x + 18} ${y + 6}`, 9, M.blank), schraube(x, y, 9, { art: "sechs" })]).flat(),
            teil(kurve([[98, 76, 1], [66, 84], [46, 112], [58, 160], [66, 226], [58, 294], [44, 344], [64, 372], [98, 378, 1], [118, 340], [112, 290], [106, 226], [112, 164], [118, 112]], true), M.leder, { schatten: 13, licht: 6, innen: [feder([[70, 110], [80, 170], [82, 230]], 8, { farbe: heller(M.leder, 0.5), o: 0.7 }), feder([[62, 128], [84, 136], [108, 132]], 4), feder([[66, 316], [88, 312], [112, 320]], 4), linie(kurve([[90, 86, 1], [100, 130], [94, 226], [100, 326], [90, 368, 1]]), 2.6, heller(M.leder, 0.7)).replace("/>", ' stroke-dasharray="8 7"/>')] }),
            // Spoon as a trigger
            strang(kurve([[598, 262, 1], [606, 300], [588, 336], [566, 354, 1]]), 8, M.blank), teil(kurve([[572, 344, 1], [556, 346], [534, 362], [528, 382], [544, 392], [566, 382], [580, 360]], true), M.blank, { schatten: 6, licht: 4, innen: feder([[540, 376], [548, 362], [562, 354]], 5, { farbe: "#FFFFFF" }) }),
            // Rail
            teil(eckig([[420, 212], [1118, 214], [1118, 256], [420, 262]]), M.eiche, { schatten: 12, licht: 5, innen: [maserung([[1120, 236], [420, 238]], 42, { n: 34, saat: 19 }), kratzer(660, 216, 420, 36, 22, 4), zaehlstriche(900, 222, 22, 9, F.tinte)] }), rohr(640, 1112, 212, 5, M.blank),
            // Leaf spring in three layers, held by the clamp
            blatt(0.26, 13, 17, "#6F7D83", 7), blatt(0.13, 13, 4, M.stahl, 5), blatt(0, 15, -11, "#93A1A6", 6),
            // Wire rope over pulleys to the nut
            strang(kurve([[908, 28, 1], [640, 208, 1], [908, 436, 1]]), 5.4, M.blank), nurFein(() => linie(Array.from({ length: 27 }, (_, i) => { const t = i / 27; return `M${640 + 268 * t} ${208 - 180 * t - 3}l5 5M${640 + 268 * t} ${208 + 228 * t - 3}l1 7` }).join(""), 1.8, F.tinte, 0.8)), ...[28, 436].map(y => [teil(kreisPfad(908, y, 18), M.schwarz, { schatten: 5, licht: 4 }), linie(kreisPfad(908, y, 11), 2.4, M.stahl), schraube(908, y, 6, { art: "sechs" })]).flat(),
            bolzen(652, 1188, 206, { r: 7 }),
            teil(kasten(1062, 188, 62, 90, 7), M.guss, { schatten: 10, licht: 5, innen: [rostkante([[1062, 276], [1124, 276]], 11, 5, { seite: -1 })] }), ...[[1078, 204], [1108, 204], [1078, 262], [1108, 262]].map(([x, y]) => schraube(x, y, 8, { art: "sechs" })), linie("M1066 233H1122", 3),
            // Lock box of two metal plates, chainring with crank
            platte([[428, 188], [446, 174], [640, 176], [664, 200], [664, 256], [648, 274], [446, 276], [428, 262]], "#7F9A86", { fase: 7, innen: [kratzer(440, 180, 210, 90, 22, 6), platzer(446, 264, 14, 4), rostfleck(646, 264, 10, 5)] }), teil(kasten(626, 182, 28, 36, 6), M.stahl, { schatten: 6, licht: 4 }), zahnrad(568, 226, 56, 26, M.blank, 0.05, { aussen: true }), strang("M568 226L508 316", 13, M.stahl), schraube(568, 226, 12, { art: "sechs" }), rohrVon([508, 316], [508, 316.1], 12, M.stahl), teil(kasten(482, 304, 54, 27, 6), M.schwarz, { schatten: 6, licht: 4, innen: [form(kasten(490, 312, 14, 11, 2), BAU), form(kasten(514, 312, 14, 11, 2), BAU)] }), ...schrauben([[446, 194], [446, 258]], 7)
        ].flat()
    }
}

// ---- Bottle launcher: drain pipe, deposit bottles, plunger as a shoulder rest, grip of a hand saw
const PVC = "#C96F33", GRUEN = "#7FA365"
const flasche = (x, y, h, b, farbe, { voll = 0.55, etikett = "#EADFC2" } = {}) => { const k = h * 0.3, d = kurve([[x - b * 0.17, y, 1], [x + b * 0.17, y, 1], [x + b * 0.18, y + k * 0.6], [x + b * 0.3, y + k * 0.95], [x + b * 0.5, y + k * 1.35], [x + b * 0.5, y + h * 0.5, 1], [x + b * 0.5, y + h * 0.95, 1], [x + b * 0.42, y + h, 1], [x - b * 0.42, y + h, 1], [x - b * 0.5, y + h * 0.95, 1], [x - b * 0.5, y + h * 0.5, 1], [x - b * 0.5, y + k * 1.35], [x - b * 0.3, y + k * 0.95], [x - b * 0.18, y + k * 0.6]], true); return glas(d, farbe, { schatten: 6, innen: [form(kasten(x - b, y + h * (1 - voll), b * 2, h), dunkler(farbe, 0.28)), form(kasten(x - b, y + h * 0.56, b * 2, h * 0.28), etikett), linie(`M${x - b} ${y + h * 0.56}H${x + b}M${x - b} ${y + h * 0.84}H${x + b}`, 2.2), form(kreisPfad(x, y + h * 0.7, b * 0.2, h * 0.09), M.rotlack)], glanz: [[[x - b * 0.3, y + k * 1.4], [x - b * 0.34, y + h * 0.45], [x - b * 0.3, y + h * 0.54]]], dick: 5 }) }
G.i_flasche = {
    scale: 1.05,
    anker: { optik: [764, 129], griff: [452, 268, 1.05], magazin: [748, 266, 1.2], gehaeuse: [954, 192, 0.85], spezial: [990, 250] },
    griff: () => [
        // Hand saw grip
        teil(kurve([[384, 236, 1], [520, 236, 1], [540, 262], [526, 286], [512, 300], [520, 330], [524, 376], [496, 402], [440, 414], [396, 424], [372, 406], [384, 386, 1], [404, 378], [410, 350], [404, 310], [386, 276]], true) + kurve([[434, 288, 1], [470, 286], [486, 306], [490, 350], [480, 372], [448, 378], [436, 364], [440, 330]], true), M.eiche, { schatten: 13, licht: 6, innen: [maserung([[460, 236], [470, 330], [420, 420]], 150, { n: 40, saat: 7 }), nurFein(() => [federn([[[402, 402], [440, 396], [486, 386]], [[404, 254], [440, 262], [500, 254]]], 4, { farbe: "#6B4422" })].join(""))] }), ...schrauben([[416, 262], [502, 262], [420, 398]], 9, { farbe: M.messing })
    ],
    magazin: () => [
        // Drinks crate with three bottles
        ...[[692, "#7FA365"], [748, "#A8743C"], [804, "#7FA365"]].map(([x, f]) => flasche(x, 266, 150, 48, f)), teil(eckig([[652, 324], [844, 324], [838, 436], [658, 436]]) + [0, 1, 2].map(i => kasten(670 + i * 56, 346, 44, 48, 6)).join(""), "#E2B53C", { schatten: 11, licht: 5, innen: [kratzer(660, 330, 170, 100, 18, 4), form(kasten(650, 406, 200, 40), "url(#s)", 0.5), gravur(702, 408, 92, 17, 7, F.tinte, 0.75, 3.2), platzer(834, 424, 10, 3, "#F1DDA0")] }), teil(kasten(644, 316, 208, 18, 6), "#E2B53C", { schatten: 6, licht: 4 }), ...[660, 822].map(x => teil(eckig([[x, 250], [x + 15, 250], [x + 15, 322], [x, 322]]), M.stahl, { schatten: 5, licht: 3, innen: [rostkante([[x, 320], [x + 15, 320]], 10, x, { seite: -1 })] }))
    ],
    koerper: () => [
        // Plunger, garage door spring
        rohr(142, 380, 190, 13, M.esche, { innen: [maserung([[142, 190], [380, 190]], 24, { n: 16, saat: 5 })] }), teil(kurve([[156, 156, 1], [128, 160], [104, 132], [70, 108], [46, 104, 1], [38, 122, 1], [38, 258, 1], [46, 276, 1], [70, 272], [104, 248], [128, 220], [156, 224, 1]], true), "#A8452F", { schatten: 16, licht: 7, innen: [feder([[60, 122], [94, 144], [124, 172]], 10, { farbe: "#DE9279" }), linie(kurve([[62, 108, 1], [54, 190], [62, 272, 1]]), 4), linie(kurve([[132, 162, 1], [126, 190], [132, 220, 1]]), 3.4)] }), teil(kasten(34, 98, 18, 184, 8), "#8C3626", { schatten: 6, licht: 4 }),
        spirale(236, 420, 190, 46, 8, M.stahl, 11), rohr(222, 246, 190, 54, M.guss, { enden: 5, innen: [rostkante([[222, 242], [246, 242]], 10, 5, { seite: -1 })] }),
        // Return rod with a door knob
        strang(kurve([[420, 116, 1], [380, 106], [350, 106, 1]]), 9, M.stahl), teil(kreisPfad(340, 106, 20), M.messing, { schatten: 8, licht: 5, innen: form(kreisPfad(333, 98, 5.4), "#FFFFFF") }),
        zunge(566, 256, 48, M.messing, 13), strang(kurve([[530, 254, 1], [548, 306], [574, 320], [612, 318], [626, 300], [630, 254, 1]]), 9, M.stahl),
        // Bottle with a burning rag in the mouth of the pipe
        ...[flamme(1322, 146, 118, 74, { neig: -26, saat: 4 })], mit("rotate(90 1130 190)", () => [flasche(1130, 22, 210, 92, GRUEN, { voll: 0.7 })]), teil(kurve([[1284, 172, 1], [1300, 160], [1326, 134], [1346, 140], [1340, 158], [1362, 168, 1], [1344, 182], [1354, 206, 1], [1326, 206], [1300, 214], [1284, 208, 1]], true), M.stoff, { schatten: 7, licht: 3, schmutz: 0.5, innen: [feder([[1290, 186], [1314, 178], [1338, 158]], 4), feder([[1292, 196], [1316, 194], [1340, 196]], 3), form(B.fleckPfad(1344, 150, 18, 4, { zack: 0.5 }), "#5A4632", 0.8)] }), strang(kurve([[1280, 168, 1], [1286, 190], [1280, 212, 1]]), 5, M.stahl),
        // Drain pipe
        rohr(424, 1108, 190, 62, PVC, { innen: [kratzer(440, 134, 640, 110, 60, 4), platzer(1056, 228, 17, 4, "#E0A273"), form(kasten(420, 238, 700, 30), "url(#s)", 0.5), rostfleck(620, 236, 9, 6), linie("M444 142H1060", 2, dunkler(PVC, 0.4), 0.7), gravur(900, 212, 120, 16, 13, F.tinte, 0.7, 3)] }), ...[[1062, 1130], [410, 470]].map(([a, b]) => rohr(a, b, 190, 73, PVC, { enden: 7, innen: [rillen(a + 14, b - 12, 122, 258, 3, PVC, { w: 5 })] })),
        // Sawn-out window with the next bottle
        loch(kasten(660, 150, 196, 78, 14), PVC), clip(kasten(660, 150, 196, 78, 14), [form(kasten(660, 150, 196, 78), "#4A2A1A"), mit("rotate(90 760 190)", () => [flasche(760, 84, 186, 70, "#A8743C", { voll: 0.75 })])]), linie(kasten(660, 150, 196, 78, 14), 4), nurFein(() => linie("M660 166l-9 3M660 186l-8 0M856 170l9 -3M856 210l8 3M700 150l-2 -8M790 228l3 8", 3)),
        schelle(604, 128, 252, 24), schelle(880, 128, 252, 24), klebeband(1024, 128, 252, 26, "#B9B6A6", { schraeg: 4, saat: 6 }),
        // Rear sight of crown caps, lighter on the front pipe
        teil(kasten(560, 116, 30, 16, 4), M.stahl, { schatten: 4, licht: 2 }), teil(kreisPfad(575, 104, 15), M.rotlack, { schatten: 5, licht: 4, innen: nurFein(() => linie(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return `M${575 + Math.cos(a) * 11} ${104 + Math.sin(a) * 11}L${575 + Math.cos(a) * 15} ${104 + Math.sin(a) * 15}` }).join(""), 2.4)) }), teil(kasten(1072, 262, 42, 66, 6), "#4F86A0", { schatten: 8, licht: 5, innen: [linie("M1072 284H1114", 3), feder([[1082, 292], [1081, 306], [1083, 320]], 5, { farbe: "#BFE0EA" })] }), teil(kasten(1094, 250, 18, 16, 3), M.stahl, { schatten: 3, licht: 2 }), flamme(1128, 266, 34, 20, { neig: 5, saat: 8 }), teil(eckig([[1112, 258], [1138, 262], [1138, 272], [1112, 272]]), M.stahl, { schatten: 3, licht: 2 })
    ].flat()
}

// ---- Scrap saw: circular saw blade on a moped engine, frying pan as a guard, handlebar as a grip
G.i_saege = {
    scale: 1.1,
    anker: { optik: [806, 208, 0.9], griff: [420, 288, 1.05], magazin: [560, 292, 1.05], gehaeuse: [842, 236, 0.95], spezial: [700, 292, 1], klinge: [690, 292, 0.8] },
    griff: () => [
        teil(kurve([[376, 276, 1], [468, 276, 1], [460, 318], [440, 372], [434, 424, 1], [348, 420, 1], [356, 364], [372, 316]], true), M.gummi, { schatten: 13, licht: 5, innen: Array.from({ length: 8 }, (_, i) => 304 + i * 14).map(y => [feder([[366 - (y - 304) * 0.16, y + 3], [410 - (y - 304) * 0.2, y + 6], [456 - (y - 304) * 0.24, y]], 5), feder([[368 - (y - 304) * 0.16, y + 7], [410 - (y - 304) * 0.2, y + 10], [454 - (y - 304) * 0.24, y + 4]], 2.2, { farbe: heller(M.gummi, 0.5) })]) }), teil(kurve([[340, 412, 1], [442, 418, 1], [444, 436, 1], [336, 430, 1]], true), M.rotlack, { schatten: 5, licht: 3 })
    ],
    magazin: () => [
        // Lunch box full of bolts
        mit("translate(0 34)", () => [ ...[[516, 304, -112], [540, 300, -84], [566, 302, -98], [592, 300, -76], [606, 306, -62]].map(([x, y, w], i) => mit(`rotate(${w} ${x} ${y})`, () => [rohr(x - 20, x + 24, y, 6, M.guss), teil(eckig([[x + 22, y - 9], [x + 34, y - 9], [x + 34, y + 9], [x + 22, y + 9]]), i % 2 ? M.messing : M.blank, { schatten: 3, licht: 2, w: 2.6 })])), teil(kasten(496, 304, 128, 98, 12), "#7FA3A6", { schatten: 13, licht: 5, innen: [kratzer(504, 314, 110, 80, 16, 5), platzer(610, 390, 13, 4), platzer(506, 318, 10, 7), linie(kasten(508, 326, 104, 60, 8), 2.6, dunkler("#7FA3A6", 0.5)), form(kreisPfad(560, 356, 17), F.knochen), form(kreisPfad(560, 356, 9), M.rotlack), rostkante([[500, 400], [620, 400]], 10, 5, { seite: -1 })] }), teil(kasten(546, 298, 28, 26, 4), M.blank, { schatten: 5, licht: 3 }), ...[500, 606].map(x => teil(kasten(x, 250, 14, 70, 3), M.stahl, { schatten: 4, licht: 3 }))])
    ],
    koerper: () => {
        const X = 1130, Y = 238, R = 176, zaehne = (n => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 0.62) / n * 6.2832, c = (i + 0.86) / n * 6.2832, r = i === 5 || i === 17 ? R - 18 : R; p.push([X + Math.cos(a) * (R - 22), Y + Math.sin(a) * (R - 22), 1], [X + Math.cos(b) * (r - 4), Y + Math.sin(b) * (r - 4), 1], [X + Math.cos(c) * r, Y + Math.sin(c) * r, 1]) } return p })(28)
        return [
            // Blade
            teil(eckig(zaehne), M.blank, { schatten: 0, licht: 5, w: 4, innen: [form(kreisPfad(X, Y, 132), "#8A989D"), nurFein(() => linie(Array.from({ length: 5 }, (_, i) => kreisPfad(X, Y, 74 + i * 19)).join(""), 2, "#FFFFFF", 0.45)), form(kreisPfad(X, Y, 118) + kreisPfad(X, Y, 102), "#D9772E").replace("<path", '<path fill-rule="evenodd"'), form(eckig([[X, Y], [X + 200, Y + 60], [X + 120, Y + 200], [X - 40, Y + 210]]), "url(#s)", 0.5), rostfleck(X + 84, Y + 74, 22, 4), rostfleck(X - 40, Y + 128, 17, 7), rostfleck(X + 126, Y - 40, 15, 3), kratzer(X - 170, Y - 170, 340, 340, 60, 5, { winkel: 40, lang: 44 }), linie(Array.from({ length: 4 }, (_, i) => { const a = 0.5 + i * 1.571; return `M${X + Math.cos(a) * 152} ${Y + Math.sin(a) * 152}L${X + Math.cos(a) * 128} ${Y + Math.sin(a) * 128}` }).join(""), 5), form(Array.from({ length: 4 }, (_, i) => { const a = 0.5 + i * 1.571; return kreisPfad(X + Math.cos(a) * 126, Y + Math.sin(a) * 126, 5) }).join(""), F.tinte), form(eckig([[X + 60, Y - 160], [X + 90, Y - 150], [X - 30, Y - 30], [X - 44, Y - 44]]), "#FFFFFF", 0.4)] }),
            // Handlebar at the back, brake lever with cable
            strang(kurve([[470, 222, 1], [380, 220], [280, 196], [220, 150], [196, 138, 1]]), 19, M.blank), teil(kurve([[212, 124, 1], [190, 116], [120, 104], [82, 106], [70, 124], [80, 146], [116, 152], [184, 160], [206, 156, 1]], true), M.gummi, { schatten: 9, licht: 5, innen: Array.from({ length: 7 }, (_, i) => feder([[96 + i * 14, 104 + i], [93 + i * 14, 128 + i], [90 + i * 14, 154 + i]], 4.4)) }), strang(kurve([[300, 214, 1], [252, 216], [170, 200], [100, 178, 1]]), 9, M.blank), teil(kreisPfad(96, 177, 10), M.blank, { schatten: 4, licht: 3 }), kabel([[306, 206, 1], [340, 262], [430, 296], [520, 276, 1]], 7, M.schwarz), teil(kasten(286, 190, 34, 34, 6), M.stahl, { schatten: 7, licht: 4 }), schraube(303, 207, 7),
            strang(kurve([[418, 254, 1], [340, 262], [240, 290], [196, 330], [196, 360, 1]]), 14, M.blank), teil(kurve([[176, 344, 1], [216, 344, 1], [224, 380], [214, 412, 1], [178, 412, 1], [168, 380]], true), M.gummi, { schatten: 8, licht: 4 }),
            // Exhaust with clamp
            strang(kurve([[660, 110, 1], [700, 70], [760, 52], [830, 52, 1]]), 20, "#8E7863"), rohr(812, 926, 52, 27, "#8E7863", { enden: 10, innen: [rostfleck(850, 58, 16, 4), rostkante([[822, 78], [916, 78]], 10, 5, { seite: -1 })] }), loecher([[846, 44], [866, 44], [886, 44], [856, 58], [876, 58]], 4, "#8E7863"), muendung(927, 52, 16, M.stahl),
            // Cylinder with cooling fins, spark plug
            rohrVon([560, 86], [560, 44], 8, T.porzellan), teil(kasten(546, 28, 28, 22, 5), M.schwarz, { schatten: 4, licht: 3 }), strang(kurve([[560, 32, 1], [520, 14], [470, 30], [452, 90], [470, 204, 1]]), 7, M.schwarz), ...Array.from({ length: 7 }, (_, i) => { const y = 82 + i * 15, b = 74 - Math.abs(i - 3) * 2; return teil(kasten(590 - b, y, b * 2, 9, 4), M.guss, { schatten: 3, licht: 2.6, w: 2.8, schmutz: 0.3 }) }), rohrVon([590, 84], [590, 190], 44, M.guss, { aussen: true }), ...Array.from({ length: 7 }, (_, i) => { const y = 82 + i * 15, b = 74 - Math.abs(i - 3) * 2; return teil(kasten(590 - b, y, b * 2, 8, 4), i % 2 ? "#A3A59C" : M.guss, { schatten: 3, licht: 2.6, w: 2.8, aussen: false }) }), teil(kasten(498, 106, 78, 18, 5), M.stahl, { schatten: 5, licht: 4 }),
            // Crankcase with pull starter
            teil(kurve([[424, 208, 1], [460, 186], [520, 182, 1], [690, 182, 1], [736, 196], [752, 224, 1], [752, 256, 1], [730, 286], [690, 298, 1], [480, 298, 1], [440, 286], [424, 262, 1]], true), "#6F8D93", { schatten: 16, licht: 6, innen: [platzer(446, 276, 15, 4), platzer(734, 212, 13, 7), rostkante([[480, 296], [690, 296]], 11, 5, { seite: -1 }), kratzer(440, 194, 290, 90, 30, 6)] }), teil(kreisPfad(506, 240, 48), M.rotlack, { schatten: 11, licht: 6, innen: [linie(kreisPfad(506, 240, 38), 2.6, dunkler(M.rotlack, 0.5)), loch(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283; return kreisPfad(506 + Math.cos(a) * 27, 240 + Math.sin(a) * 27, 6) }).join(""), M.rotlack), platzer(540, 214, 8, 3)] }), schraube(506, 240, 10, { art: "sechs" }), strang(kurve([[474, 270, 1], [440, 300], [436, 330, 1]]), 4.6, M.stoff, { glanz: 0.3 }), rohr(414, 462, 336, 9, M.rotholz, { enden: 4 }),
            // Boom of U-section, V-belt, pulleys
            platte([[720, 206], [1150, 212], [1172, 238], [1150, 264], [720, 270]], M.guss, { fase: 7, innen: [kratzer(730, 214, 400, 46, 34, 7), rostkante([[720, 268], [1150, 263]], 12, 4, { seite: -1 }), rostfleck(910, 226, 14, 6)] }), loch([800, 856, 912].map(x => kasten(x - 16, 228, 32, 20, 9)).join(""), M.guss),
            // Frying pan as a guard
            teil(kurve([[942, 238, 1], [946, 186], [976, 118], [1036, 66], [1112, 44], [1196, 54], [1262, 92], [1286, 124, 1], [1262, 142, 1], [1206, 104], [1130, 92], [1066, 108], [1018, 150], [1000, 200], [998, 240, 1]], true), M.schwarz, { schatten: 12, licht: 6, innen: [feder([[960, 208], [990, 132], [1050, 82], [1120, 62]], 9, { farbe: "#8FA0A6" }), kratzer(950, 50, 310, 170, 40, 4), rostkante([[1000, 200], [1018, 150], [1066, 108], [1130, 92], [1206, 104]], 10, 6, { seite: -1 }), rostfleck(1230, 96, 11, 3)] }), ...nieten([[972, 176], [1022, 98], [1112, 68], [1206, 80]], 6, M.blank), rohrVon([984, 112], [924, 44], 12, M.schwarz, { enden: 6 }), loecher([[936, 58]], 5, M.schwarz),
            strang(eckig([[704, 198], [1130, 200]], false) + eckig([[704, 280], [1130, 276]], false), 9, M.schwarz, { glanz: 0.4 }), zahnrad(704, 239, 44, 1, M.stahl, 0, { naben: 0 }), teil(kreisPfad(704, 239, 44), M.stahl, { schatten: 10, licht: 5, innen: [linie(kreisPfad(704, 239, 35), 2.6, dunkler(M.stahl, 0.5))] }), loecher([[704, 216], [724, 250], [684, 250]], 7, M.stahl), schraube(704, 239, 12, { art: "sechs" }), teil(kreisPfad(X, Y, 42), M.blank, { schatten: 10, licht: 5, innen: [linie(kreisPfad(X, Y, 33), 2.6, dunkler(M.stahl, 0.5))] }), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283; return schraube(X + Math.cos(a) * 24, Y + Math.sin(a) * 24, 4.6) }), schraube(X, Y, 11, { art: "sechs" })
        ].flat()
    }
}

export const WAFFEN = G
