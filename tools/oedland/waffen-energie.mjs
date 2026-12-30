// Energy weapons: Glimmer, Arc, Burning glass, Cold light, Sun wand. Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
import { G as T, blitz, funke, glas, isolator, kabel, kristall, reif, reifrand, schelle, skala, wickel, zapfen, zelle } from "./waffenteile.mjs"
const { F, M, abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, form, gravur, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, muendung, muffe, naht, nieten, nurFein, oese, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, saum, schraube, schrauben, strang, teil, wicklung, wurf, zaehlstriche, zunge } = B

const G = {}
// ---- Glimmer: yellow hand lamp with guard cage, copper coil and glow tube in the window
const LAMPE = "#E0AC3F"
G.e_glimmer = {
    scale: 1.4,
    anker: { optik: [560, 92, 1.1], lauf: [866, 150, 1.1], griff: [500, 210], schaft: [414, 150, 1.1], gehaeuse: [566, 150, 1], energie: [738, 204, 1.15], spezial: [838, 188, 1], vorn: [790, 206, 1.1], bein: [944, 230, 1.05] },
    griff: () => [
        teil(kurve([[442, 200, 1], [566, 200, 1], [560, 250], [540, 300], [534, 350], [524, 414, 1], [416, 414, 1], [420, 350], [436, 290], [438, 240]], true), M.gummi, { schatten: 14, licht: 5, innen: [...Array.from({ length: 9 }, (_, i) => 244 + i * 18).map(y => [feder([[428 - (y - 244) * 0.06, y + 3], [490 - (y - 244) * 0.1, y + 7], [552 - (y - 244) * 0.16, y]], 6), feder([[430 - (y - 244) * 0.06, y + 8], [490 - (y - 244) * 0.1, y + 12], [550 - (y - 244) * 0.16, y + 5]], 2.4, { farbe: heller(M.gummi, 0.5) })])] }),
        teil(kasten(406, 404, 128, 24, 7), LAMPE, { schatten: 7, licht: 4, innen: [platzer(520, 420, 10, 4)] }), oese(436, 426, M.stahl, 9), kabel([[436, 440, 1], [420, 468], [392, 480], [362, 470], [340, 446]], 8, M.rotlack, "#F0D9B4"), kabel([[436, 440, 1], [410, 456], [380, 450], [352, 432], [340, 446]], 8, M.rotlack, "#F0D9B4"), teil(kasten(328, 434, 22, 26, 6), M.leder, { schatten: 5, licht: 3 })
    ],
    energie: () => [zelle(738, 196, 66, 150), teil(eckig([[694, 190], [782, 190], [782, 236], [694, 236]]), LAMPE, { schatten: 8, licht: 4, innen: [rostkante([[694, 234], [782, 234]], 8, 4, { seite: -1 })] }), schraube(738, 220, 7)],
    lauf: () => [
        // Lamp head: funnel with vent slots, lens and guard cage
        teil(kurve([[1012, 52, 1], [1052, 78], [1072, 120], [1076, 150], [1072, 180], [1052, 222], [1012, 248, 1]], true), T.glas, { schatten: 0, licht: 0, schmutz: 0, innen: [form(kurve([[1010, 66, 1], [1040, 92], [1058, 124], [1060, 150], [1058, 176], [1040, 208], [1010, 234, 1]], true), T.gluthell), form(kurve([[1010, 98, 1], [1032, 116], [1040, 150], [1032, 184], [1010, 202, 1]], true), "#FFFFFF"), saum(kurve([[1012, 52, 1], [1052, 78], [1072, 120], [1076, 150], [1072, 180], [1052, 222], [1012, 248, 1]], true), 5, 7, T.gluttief, 0.5), feder([[1026, 74], [1046, 94], [1058, 124]], 7, { farbe: "#FFFFFF" })] }),
        teil(kurve([[846, 112, 1], [892, 108], [944, 78], [992, 48, 1], [1014, 48, 1], [1014, 252, 1], [992, 252, 1], [944, 222], [892, 192], [846, 188, 1]], true), LAMPE, { schatten: 16, licht: 6, innen: [feder([[880, 124], [930, 100], [990, 68]], 12, { farbe: heller(LAMPE, 0.7) }), platzer(980, 216, 17, 4), platzer(900, 182, 10, 8), kratzer(870, 100, 120, 110, 16, 5), rostkante([[900, 196], [992, 250]], 9, 5, { seite: -1 })] }),
        loch([0, 1, 2, 3].map(i => kasten(916 + i * 18, 132 - i * 4, 10, 36 + i * 8, 5)).join(""), LAMPE), form([0, 1, 2, 3].map(i => kasten(919 + i * 18, 142 - i * 4, 4, 18 + i * 8, 2)).join(""), T.gluthell),
        teil(kasten(988, 38, 32, 224, 9), M.gummi, { schatten: 9, licht: 5, innen: nurFein(() => linie(Array.from({ length: 14 }, (_, i) => `M986 ${54 + i * 15}H1024`).join(""), 3)) }),
        ...[[84, 40], [150, 0], [216, -40]].map(([y, k]) => strang(kurve([[1016, y - k * 0.7, 1], [1060, y - k * 0.36], [1088, y + (150 - y) * 0.34], [1094, 150 + (y - 150) * 0.5, 1]]), 6, M.blank)), strang(kurve([[1094, 112, 1], [1100, 150], [1094, 188, 1]]), 7, M.blank)
    ],
    koerper: () => [
        zunge(622, 206, 46, M.blank, 13), strang(kurve([[566, 206, 1], [570, 256], [588, 276], [650, 276], [670, 256], [674, 204, 1]]), 11, M.gummi),
        // Back cap with a hanging loop
        strang(kurve([[424, 118, 1], [388, 122], [376, 150], [388, 178], [424, 182, 1]]), 8, M.stahl), rohr(402, 446, 150, 56, M.gummi, { enden: 9, innen: [rillen(412, 438, 98, 202, 4, M.gummi, { w: 4 })] }),
        // Coil between two sheet-metal rings
        wickel(708, 800, 150, 44, 9, M.kupfer, { saat: 3 }), rohr(792, 818, 150, 54, LAMPE, { enden: 6, innen: [abrieb([[794, 98], [816, 98]], 6, "#FFFFFF", 3)] }),
        // Lamp tube
        rohr(440, 716, 150, 56, LAMPE, { enden: 5, innen: [platzer(458, 192, 15, 5), platzer(690, 108, 14, 7), platzer(700, 190, 9, 3), kratzer(450, 100, 250, 90, 26, 6), rostkante([[446, 205], [700, 205]], 10, 4, { seite: -1 }), form(kasten(676, 90, 11, 120), M.gummi), form(kasten(694, 90, 5, 120), M.gummi)] }),
        // Window with glow tube
        loch(kasten(482, 118, 172, 62, 20)), clip(kasten(482, 118, 172, 62, 20), [form(kasten(482, 118, 172, 62), "#22494C"), rohr(476, 512, 150, 18, M.messing, { schmutz: 0 }), rohr(630, 664, 150, 18, M.messing, { schmutz: 0 }), glas(kasten(508, 132, 126, 36, 17), T.gluthell, { schatten: 4, innen: [form(kasten(516, 142, 110, 16, 8), "#FFFFFF")] }), linie(kurve(Array.from({ length: 13 }, (_, i) => [512 + i * 9.8, 150 + (i % 2 ? (i % 4 === 1 ? -8 : 8) : 0)])), 4, "#D9822B")]), linie(kasten(482, 118, 172, 62, 20), 4), feder([[498, 128], [560, 124], [630, 127]], 6, { farbe: "#FFFFFF", o: 0.9 }),
        // Slider, rear sight, screws
        teil(kasten(516, 86, 92, 14, 5), M.gummi, { schatten: 4, licht: 3 }), teil(kasten(538, 74, 34, 20, 6), M.rotlack, { schatten: 5, licht: 3, innen: nurFein(() => linie("M548 74V94M555 74V94M562 74V94", 2.4)) }), ...schrauben([[464, 116], [668, 184], [464, 186]], 6), muffe(812, 866, 150, 34, M.stahl)
    ].flat()
}

// ---- Arc: transformer in a green cast housing, porcelain discs, two horns up which the arc climbs
const TRAFO = "#6F9080", BAKELIT = "#7A4530"
G.e_bogen = {
    scale: 1,
    anker: { optik: [520, 128], lauf: [936, 190], griff: [474, 276], schaft: [414, 200], gehaeuse: [502, 204, 0.88], energie: [662, 280], spezial: [838, 232], vorn: [778, 238], bein: [1012, 233] },
    schaft: () => [
        teil(kurve([[426, 164, 1], [340, 160], [220, 146], [84, 140, 1], [70, 152, 1], [60, 240], [70, 330, 1], [84, 342, 1], [150, 338], [220, 300], [310, 262], [426, 246, 1]], true) + kurve([[164, 196, 1], [290, 200], [312, 216], [286, 234], [170, 276, 1], [146, 262], [146, 212]], true), M.nuss, { schatten: 14, licht: 5, innen: [maserung([[430, 200], [240, 214], [50, 240]], 190, { n: 46, saat: 11 }), kratzer(90, 160, 300, 140, 12, 6)] }),
        teil(kurve([[90, 134, 1], [60, 142, 1], [48, 240], [58, 342, 1], [88, 348, 1], [80, 240]], true), M.gummi, { schatten: 7, licht: 4 }),
        // Cloth cable around the stock, Bakelite plug in the housing
        ...[206, 228, 250].map((x, i) => kabel([[x + 6, 142 + i * 4, 1], [x - 4, 170], [x - 2, 196, 1]], 13, M.stoff, M.rotlack)), ...[214, 236, 258].map((x, i) => kabel([[x - 6, 262 - i * 9, 1], [x - 8, 288 - i * 8], [x, 306 - i * 11, 1]], 13, M.stoff, M.rotlack)), kabel([[262, 152, 1], [286, 118], [330, 104], [366, 116], [376, 142, 1]], 13, M.stoff, M.rotlack)
    ],
    griff: () => [
        teil(kurve([[424, 262, 1], [522, 262, 1], [514, 292], [500, 318], [504, 336], [490, 360], [484, 410, 1], [396, 410, 1], [402, 366], [422, 310]], true), BAKELIT, { schatten: 14, licht: 5, schmutz: 0.1, innen: [feder([[436, 280], [428, 330], [412, 398]], 10, { farbe: heller(BAKELIT, 0.7) }), ...[330, 346, 362, 378].map(y => [feder([[416, y + 3], [456, y + 5], [492, y]], 5), feder([[416, y + 8], [456, y + 10], [490, y + 5]], 2.2, { farbe: heller(BAKELIT, 0.6) })])] }), teil(kasten(388, 402, 104, 16, 5), M.messing, { schatten: 5, licht: 3 }), schraube(458, 292, 8, { farbe: M.messing })
    ],
    energie: () => [
        // Car battery in a leather strap
        teil(eckig([[596, 300], [732, 300], [728, 416], [600, 416]]), M.schwarz, { schatten: 13, licht: 5, innen: [...[624, 648, 672, 696].map(x => [linie(`M${x} 322V410`, 4, F.tinte), linie(`M${x + 3.4} 322V410`, 1.8, heller(M.schwarz, 0.4))]), rostfleck(712, 404, 14, 5)] }), teil(kasten(590, 292, 148, 22, 5), "#57646A", { schatten: 6, licht: 4 }), teil(kasten(616, 330, 96, 44, 4), "#D9C68E", { schatten: 5, licht: 3, innen: [form(kasten(616, 330, 96, 12), M.rotlack), gravur(626, 350, 76, 14, 8, F.tinte, 0.85, 2.6), platzer(706, 370, 11, 4, M.schwarz)] }),
        teil(kasten(612, 274, 24, 24, 4), M.blank, { schatten: 6, licht: 3 }), teil(kasten(692, 274, 24, 24, 4), M.blank, { schatten: 6, licht: 3 }), teil(kurve([[604, 284, 1], [646, 280, 1], [650, 296, 1], [604, 300, 1]], true), M.rotlack, { schatten: 5, licht: 3 }), teil(kurve([[684, 280, 1], [726, 284, 1], [724, 300, 1], [682, 296, 1]], true), "#3F5E7E", { schatten: 5, licht: 3 })
    ],
    lauf: () => {
        const h = s => [[934, 190 + s * 14, 1], [980, 190 + s * 20], [1040, 190 + s * 34], [1130, 190 + s * 66], [1220, 190 + s * 112], [1304, 190 + s * 162]]
        return [
            blitz([1062, 152], [1062, 228], { w: 5, zack: 8, n: 5, bauch: -14, saat: 4, aeste: 0 }), blitz([1146, 118], [1146, 262], { w: 6, zack: 12, n: 7, bauch: -26, saat: 7, aeste: 1 }), blitz([1248, 63], [1248, 317], { w: 7, zack: 17, n: 9, bauch: -42, saat: 12, aeste: 2 }),
            ...[-1, 1].map(s => [strang(kurve(h(s)), 17, M.kupfer), teil(kreisPfad(1310, 190 + s * 166, 17), M.messing, { schatten: 6, licht: 4, innen: form(kreisPfad(1304, 190 + s * 166 - 6, 5), "#FFFFFF") }), teil(kasten(1018, 190 + s * 29 - 11, 15, 22, 4), M.messing, { schatten: 4, licht: 2 })]).flat(),
            ...[-1, 1].map(s => funke(1250, 190 + s * 126, 20, undefined, 0.3)), isolator(912, 1000, 190, 46, 3)
        ]
    },
    koerper: () => [
        // Row of insulators on the main line
        rohr(716, 910, 190, 24, M.brueniert), isolator(726, 892, 190, 52, 5), strang(kurve([[700, 262, 1], [760, 262], [840, 256], [892, 226, 1]]), 9, M.kupfer),
        zunge(566, 276, 46, M.messing, 12), strang(kurve([[522, 276, 1], [526, 320], [544, 338], [586, 338], [606, 320], [610, 276, 1]]), 10, M.dunkel),
        // Socket at the back
        rohr(394, 432, 200, 34, M.gummi, { enden: 6 }), teil(kasten(364, 172, 40, 56, 10), BAKELIT, { schatten: 8, licht: 4, schmutz: 0.1, innen: [feder([[374, 182], [372, 200], [374, 218]], 6, { farbe: heller(BAKELIT, 0.7) })] }), kabel([[376, 146, 1], [380, 160], [382, 176, 1]], 13, M.stoff, M.rotlack),
        platte([[424, 146], [444, 128], [708, 128], [724, 146], [724, 262], [706, 282], [444, 282], [424, 264]], TRAFO, { fase: 9, schmutz: 0.3, innen: [form(kasten(420, 246, 310, 40), "url(#s)", 0.7), kratzer(436, 140, 280, 130, 26, 5), platzer(446, 270, 18, 3), platzer(714, 142, 13, 8), platzer(552, 138, 12, 6), rostkante([[446, 280], [704, 280]], 11, 6, { seite: -1 })] }), abrieb([[446, 130], [706, 130]], 7, M.blank, 5),
        // Transformer in an open window: lamination stack, two windings
        loch(kasten(566, 148, 146, 112, 9), TRAFO), clip(kasten(566, 148, 146, 112, 9), [form(kasten(560, 144, 160, 120), "#2B3437"), teil(kasten(572, 154, 134, 100, 3), M.stahl, { schatten: 7, licht: 3, aussen: false, innen: nurFein(() => linie(Array.from({ length: 13 }, (_, i) => `M572 ${160 + i * 7.6}H706`).join(""), 1.8, dunkler(M.stahl, 0.6))) }), form(kasten(590, 172, 98, 64), F.tinte), mit("rotate(90 616 204)", () => [wickel(586, 646, 204, 21, 7, M.kupfer, { neig: 2, saat: 5 })]), mit("rotate(90 664 204)", () => [wickel(634, 694, 204, 21, 7, "#C98F3C", { neig: 2, saat: 9 })])]), linie(kasten(566, 148, 146, 112, 9), 4), ...schrauben([[580, 158], [698, 158], [580, 250], [698, 250]], 5),
        skala(502, 204, 46, { winkel: -8, feld: [-40, 28] }), ...schrauben([[446, 150], [446, 260], [552, 262]], 7, { art: "sechs" }), gravur(462, 262, 80, 11, 9, F.knochen, 0.9, 2.4),
        // Knife switch on the back
        teil(kasten(604, 114, 110, 18, 4), T.porzellan, { schatten: 6, licht: 3 }), ...[620, 690].map(x => teil(kasten(x, 94, 12, 26, 3), M.messing, { schatten: 4, licht: 2 })), teil(eckig([[622, 106], [628, 96], [704, 70], [708, 80]]), M.kupfer, { schatten: 4, licht: 3 }), rohrVon([694, 78], [742, 60], 11, M.schwarz, { enden: 4 }), rohr(714, 730, 190, 62, TRAFO, { enden: 5 }), muffe(894, 936, 190, 28, M.stahl)
    ].flat()
}

// ---- Burning glass: plate camera with red bellows, an optical bench in front, the folded tripod behind
const BALG = "#A8402F", GLUT = "#F2A53A"
const sonnentafel = (x, y, w, h, t) => mit(t, () => [teil(kasten(x, y, w, h, 4), M.messing, { schatten: 6, licht: 4 }), teil(kasten(x + 8, y + 8, w - 16, h - 16), "#3F6C8C", { schatten: 0, licht: 0, w: 2.8, schmutz: 0.2, innen: [form(eckig([[x, y + h * 0.7], [x + w * 0.55, y], [x + w * 0.75, y], [x, y + h]]), "#9CC2CE", 0.8), linie(Array.from({ length: Math.round(w / 26) }, (_, i) => `M${x + 8 + (i + 1) * 26} ${y}V${y + h}`).join("") + `M${x} ${y + h / 2}H${x + w}`, 2.6, F.tinte)] }), ...schrauben([[x + 5, y + 5], [x + w - 5, y + 5]], 4)])
G.e_brenn = {
    scale: 1,
    anker: { optik: [524, 114], lauf: [914, 190], griff: [478, 284], schaft: [414, 206], gehaeuse: [512, 196, 0.9], energie: [646, 296], spezial: [848, 288, 0.95], vorn: [770, 290], bein: [1040, 346] },
    schaft: () => [
        // Tripod legs as a stock
        teil(eckig([[428, 158], [70, 150], [68, 178], [428, 192]]), M.eiche, { schatten: 8, licht: 4, innen: [maserung([[430, 174], [60, 164]], 30, { n: 16, saat: 5 }), kratzer(90, 154, 300, 26, 8, 4)] }), teil(eckig([[428, 218], [92, 316], [98, 342], [428, 250]]), M.eiche, { schatten: 9, licht: 4, innen: [maserung([[430, 236], [90, 332]], 32, { n: 16, saat: 8 })] }),
        teil(eckig([[250, 168], [274, 170], [246, 284], [222, 290]]), M.eiche, { schatten: 7, licht: 4, innen: [maserung([[262, 168], [234, 290]], 24, { n: 9, saat: 3 })] }),
        ...[[340, 154, 24, 40, 0], [130, 148, 22, 36, 0]].map(([x, y, w, h]) => teil(kasten(x, y, w, h, 3), M.messing, { schatten: 6, licht: 3, innen: [rostkante([[x, y + h - 1], [x + w, y + h - 1]], 6, x, { seite: -1 })] })), mit("rotate(-15 350 250)", () => [teil(kasten(338, 224, 24, 42, 3), M.messing, { schatten: 6, licht: 3 })]), schraube(262, 172, 10, { farbe: M.messing }), schraube(234, 286, 10, { farbe: M.messing }), schraube(352, 174, 6), schraube(350, 246, 6),
        teil(kurve([[86, 134, 1], [56, 142, 1], [44, 240], [66, 354, 1], [102, 350, 1], [84, 240]], true), M.leder, { schatten: 9, licht: 5, innen: [linie(kurve([[74, 142, 1], [60, 240], [80, 350, 1]]), 2.4, heller(M.leder, 0.6)).replace("/>", ' stroke-dasharray="7 6"/>')] })
    ],
    griff: () => [
        mit("rotate(98 478 290)", () => [teil(kurve([[470, 252, 1], [494, 250], [516, 258], [540, 250], [570, 252], [596, 264], [608, 290], [596, 316], [570, 328], [540, 330], [516, 322], [494, 330], [470, 328, 1]], true), M.nuss, { schatten: 13, licht: 5, innen: [maserung([[470, 290], [610, 290]], 76, { n: 26, saat: 9 }), linie(kurve([[516, 250], [521, 290], [516, 330]]), 4.4), linie(kurve([[522, 250], [527, 290], [522, 330]]), 2.2, "#E7B98A")] }), teil(kasten(586, 262, 24, 56, 9), M.messing, { schatten: 8, licht: 4 })])
    ],
    energie: () => [zelle(646, 284, 62, 148, { kern: "#D9822B", hell: "#F7D25A" }), teil(kasten(604, 280, 84, 34, 5), M.nuss, { schatten: 7, licht: 4, innen: [maserung([[604, 296], [688, 296]], 30, { n: 8, saat: 6 })] }), teil(kreisPfad(646, 298, 8), M.messing, { schatten: 3, licht: 2, w: 2.6 })],
    lauf: () => {
        const strahl = [[1016, 104, 1122, 70], [1016, 74, 1122, 46], [1016, 38, 1122, 22], [1132, 66, 1214, 42], [1132, 44, 1214, 26], [1132, 20, 1214, 12], [1222, 38, 1318, 3], [1222, 22, 1318, 2]]
        const linse = (x, rx, ry, w) => [glas(kreisPfad(x, 190, rx - w * 0.5, ry - w * 0.8), "#F0DDA6", { innen: [form(kreisPfad(x + rx * 0.24, 190, rx * 0.5, ry * 0.7), "#FBF0CC")], glanz: [[[x - rx * 0.42, 190 - ry * 0.42], [x - rx * 0.24, 190 - ry * 0.66], [x + rx * 0.06, 190 - ry * 0.76]]], dick: rx * 0.24, schatten: 6 }), reif(x, 190, rx, ry, w)]
        return [
            // Rail with rack teeth and riders
            rohr(896, 1262, 326, 11, M.messing, { enden: 5, innen: nurFein(() => linie(Array.from({ length: 24 }, (_, i) => `M${910 + i * 14.4} 326V340`).join(""), 2.6, dunkler(M.messing, 0.6))) }), teil(kurve([[886, 212, 1], [916, 212, 1], [922, 270], [950, 318, 1], [950, 340, 1], [908, 340, 1], [890, 280]], true), M.messing, { schatten: 8, licht: 4 }), rohr(896, 966, 190, 34, M.messing, { enden: 5, r2: 40, innen: [rillen(926, 952, 154, 228, 4, M.messing)] }),
            ...strahl.map(([a, b, c, d]) => [-1, 1].map(s => feder([[a, 190 + s * b], [c, 190 + s * d]], 7, { farbe: GLUT, an: 0.6, ab: 0.9 }))).flat(), feder([[1012, 190], [1318, 190]], 7, { farbe: GLUT, an: 0.7, ab: 0.7 }),
            ...linse(1006, 38, 126, 15), ...linse(1126, 30, 88, 13), ...linse(1218, 22, 54, 11),
            ...[[1006, 312], [1126, 274], [1218, 240]].map(([x, y]) => [teil(kasten(x - 7, y, 14, 336 - y - 8, 3), M.messing, { schatten: 5, licht: 3 }), teil(kasten(x - 19, 312, 38, 30, 5), M.nuss, { schatten: 6, licht: 4 }), schraube(x, 328, 7, { farbe: M.messing })]).flat(),
            funke(1322, 190, 46, [BALG, GLUT], 0), funke(1322, 190, 28, [GLUT, "#FFF6D8"], 0.4)
        ]
    },
    koerper: () => {
        const falten = [], n = 8; for (let i = n - 1; i >= 0; i--) { const x = 628 + i * 27, a = 80 - i * 4.6, b = 80 - (i + 1) * 4.6; falten.push(teil(eckig([[x, 190 - a + 9], [x + 13, 190 - a - 3], [x + 27, 190 - b + 9], [x + 27, 190 + b - 9], [x + 13, 190 + a + 3], [x, 190 + a - 9]]), BALG, { schatten: 10, licht: 3, schmutz: 0.2, innen: [form(eckig([[x + 13, 90], [x + 28, 90], [x + 28, 290], [x + 13, 290]]), dunkler(BALG, 0.55), 0.55), feder([[x + 7, 190 - a + 16], [x + 7, 180], [x + 7, 190 + a * 0.4]], 5, { farbe: heller(BALG, 0.6), o: 0.85 })] })) }
        return [
            // Two solar panels on a jointed arm
            strang(kurve([[446, 128, 1], [420, 96], [392, 92, 1]]), 11, M.messing), sonnentafel(202, 34, 184, 54, "rotate(5 398 70)"), sonnentafel(222, 70, 176, 56, "rotate(-5 398 92)"), teil(kreisPfad(398, 90, 13), M.messing, { schatten: 5, licht: 3 }), schraube(398, 90, 6),
            zunge(568, 284, 48, M.messing, 12), strang(kurve([[526, 284, 1], [530, 330], [546, 346], [584, 346], [600, 328], [602, 284, 1]]), 9, M.messing),
            // Camera bed with rack
            teil(kasten(600, 262, 286, 22, 4), M.nuss, { schatten: 8, licht: 4, innen: [maserung([[600, 272], [890, 272]], 20, { n: 14, saat: 7 })] }), rohr(610, 880, 290, 6, M.messing), ...falten,
            teil(kasten(844, 116, 26, 170, 5), M.nuss, { schatten: 9, licht: 4, innen: [maserung([[857, 116], [857, 286]], 24, { n: 9, saat: 2 })] }), ...schrauben([[857, 130], [857, 252]], 6, { farbe: M.messing }), teil(kreisPfad(806, 274, 16), M.messing, { schatten: 6, licht: 4, innen: nurFein(() => linie(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return `M${806 + Math.cos(a) * 11} ${274 + Math.sin(a) * 11}L${806 + Math.cos(a) * 16} ${274 + Math.sin(a) * 16}` }).join(""), 2.4)) }), schraube(806, 274, 6),
            // Camera box with brass fittings
            teil(kasten(420, 114, 212, 172, 6), M.nuss, { schatten: 16, licht: 6, innen: [maserung([[420, 200], [632, 196]], 180, { n: 44, saat: 14 }), kratzer(432, 124, 190, 150, 14, 5)] }), linie(kasten(440, 134, 172, 132, 4), 3.4, dunkler(M.nuss, 0.6)), linie(kasten(443, 137, 172, 132, 4), 1.8, "#DDAA74", 0.8),
            ...[[420, 114, 1, 1], [632, 114, -1, 1], [420, 286, 1, -1], [632, 286, -1, -1]].map(([x, y, a, b]) => teil(kurve([[x, y, 1], [x + a * 44, y, 1], [x + a * 36, y + b * 14], [x + a * 20, y + b * 20], [x + a * 14, y + b * 36], [x, y + b * 44, 1]], true), M.messing, { schatten: 5, licht: 3, aussen: false }) + schraube(x + a * 12, y + b * 12, 5, { farbe: M.messing })),
            // Exposure dial, shutter release
            teil(kreisPfad(520, 200, 46), M.messing, { schatten: 9, licht: 5, innen: [linie(kreisPfad(520, 200, 36), 2.4, dunkler(M.messing, 0.6)), nurFein(() => linie(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283; return `M${520 + Math.cos(a) * 36} ${200 + Math.sin(a) * 36}L${520 + Math.cos(a) * 43} ${200 + Math.sin(a) * 43}` }).join(""), 2.6))] }), form(eckig(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283, r = i % 2 ? 16 : 32; return [520 + Math.cos(a) * r, 200 + Math.sin(a) * r] })), BALG), teil(kreisPfad(520, 200, 13), GLUT, { schatten: 4, licht: 3, w: 2.8 }), feder([[596, 166], [590, 200], [596, 238]], 6, { farbe: "#DDAA74", o: 0.7 }),
            rohr(398, 428, 206, 40, M.messing, { enden: 6 }), muffe(870, 914, 190, 30, M.messing)
        ].flat()
    }
}

// ---- Cold light: fridge with its rear grille as a stock, wool grip and icicles
const EMAIL = "#E3E4D8", CHROM = "#B9C6C9"
G.e_kalt = {
    scale: 1,
    anker: { optik: [540, 98], lauf: [936, 196], griff: [470, 288], schaft: [398, 206], gehaeuse: [500, 220, 0.95], energie: [660, 292], spezial: [850, 236], vorn: [774, 240], bein: [1046, 250] },
    schaft: () => {
        const l = "M416 158H120Q96 158 96 174T120 190H330Q352 190 352 204T330 218H120Q96 218 96 232T120 246H330Q352 246 352 260T330 274H120Q96 274 96 290T120 306H300"
        return [
            ...[132, 170, 208, 246, 284, 322].map(x => strang(`M${x} 138V326`, 4.4, M.stahl)), strang("M84 146V318", 11, M.dunkel), strang("M416 246L356 318L300 330H86", 11, M.dunkel), strang(l, 11, M.schwarz), teil(kasten(64, 134, 22, 196, 9), M.gummi, { schatten: 7, licht: 4 }), nurFein(() => [reifrand([[352, 154], [410, 154]], 9, 4), reifrand([[300, 186], [336, 186]], 7, 6)].join("")), rostfleck(140, 306, 9, 3), rostfleck(262, 158, 8, 7)
        ].flat()
    },
    griff: () => [
        // Knitted grip warmer
        teil(kurve([[424, 274, 1], [518, 274, 1], [514, 318], [500, 360], [494, 414, 1], [398, 414, 1], [404, 360], [420, 316]], true), "#D9D2BE", { schatten: 13, licht: 5, innen: [
            ...[[300, 18, M.rotlack], [336, 10, "#4F86A0"], [352, 10, "#4F86A0"], [376, 18, M.rotlack]].map(([y, h, f]) => form(eckig([[380, y + 3], [530, y - 2], [530, y + h - 2], [380, y + h + 3]]), f)),
            nurFein(() => linie(Array.from({ length: 13 }, (_, r) => Array.from({ length: 13 }, (_, i) => `M${392 + i * 11} ${284 + r * 10}l5 6l5 -6`).join("")).join(""), 1.8, F.tinte, 0.55))] }),
        teil(kurve([[392, 402, 1], [500, 400, 1], [504, 412], [500, 426, 1], [392, 428, 1], [388, 416]], true), M.rotlack, { schatten: 6, licht: 4, innen: nurFein(() => linie(Array.from({ length: 11 }, (_, i) => `M${399 + i * 9.6} 402V428`).join(""), 2.4)) }), teil(kasten(418, 268, 106, 14, 4), M.stahl, { schatten: 4, licht: 3 })
    ],
    energie: () => [
        // Two cells in a wire basket
        zelle(634, 286, 46, 126), zelle(690, 286, 46, 126), ...["M602 292V398Q602 424 628 424H696Q722 424 722 398V292", "M602 330H722", "M602 372H722"].map(d => strang(d, 6, CHROM)), reifrand([[604, 326], [664, 325], [720, 326]], 10, 5)
    ],
    lauf: () => [
        rohr(906, 1010, 196, 20, CHROM), ...Array.from({ length: 9 }, (_, i) => { const x = 990 + i * 21, r = 70 - i * 4; return rohr(x, x + 12, 196, r, i % 2 ? "#A9BEC4" : CHROM, { enden: 4, schmutz: 0.1 }) }),
        teil(kurve([[1176, 156, 1], [1226, 168], [1264, 172, 1], [1264, 220, 1], [1226, 224], [1176, 236, 1]], true), EMAIL, { schatten: 11, licht: 4 }), rohr(1250, 1280, 196, 34, CHROM, { enden: 5 }), teil(kreisPfad(1282, 196, 13, 29), "#40325A", { schatten: 0, licht: 0, w: 3, innen: [form(kreisPfad(1286, 200, 8, 20), "#5E4A80"), feder([[1276, 178], [1274, 190], [1276, 202]], 4, { farbe: "#FFFFFF" })] }),
        ...[[1000, 262, 30, 12], [1022, 258, 52, 15], [1064, 250, 40, 13], [1086, 246, 62, 16], [1128, 238, 34, 12], [1262, 230, 46, 14], [1274, 226, 24, 9]].map(([x, y, l, b], i) => zapfen(x, y, l, b, i + 2)),
        // Ice crystals at the mouth, frost on the fins
        kristall([1262, 170], [1318, 104], 26, T.eis), kristall([1266, 176], [1346, 142], 22, T.eis), kristall([1264, 222], [1334, 246], 22, T.eis), kristall([1250, 166], [1262, 104], 20, T.eis), nurFein(() => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => reifrand([[989 + i * 21, 128 + i * 4], [1003 + i * 21, 128 + i * 4]], 24 - i, i + 3)).join(""))
    ],
    koerper: () => [
        zunge(562, 288, 46, CHROM, 12), strang(kurve([[518, 286, 1], [522, 334], [540, 350], [578, 350], [594, 332], [598, 286, 1]]), 9, CHROM),
        // Insulated pipe
        rohr(690, 906, 196, 26, CHROM), wicklung([[704, 196], [890, 196]], 78, 7, "#D6CFB8", { schraeg: 0.3, wulst: 5, saat: 5, schmutz: 0.3, w: 3 }), ...[[742, 232, 30, 12], [768, 236, 54, 16], [812, 236, 38, 13], [838, 238, 22, 10]].map(([x, y, l, b], i) => zapfen(x, y, l, b, i + 12)),
        ...[736, 846].map(x => strang(kurve([[x + 5, 154, 1], [x - 2, 196], [x + 4, 238, 1]]), 6, "#6D8F9C")), nurFein(() => reifrand([[704, 154], [790, 152], [888, 154]], 15, 8)),
        // Cabinet with rounded corners, door, chrome handle
        rohr(382, 412, 206, 44, M.gummi, { enden: 6 }), teil(kasten(402, 98, 300, 196, 34), EMAIL, { schatten: 17, licht: 7, schmutz: 0.2, innen: [form(kasten(396, 262, 320, 40), "url(#s)", 0.5), platzer(420, 270, 17, 4, M.stahl), platzer(690, 250, 13, 6, M.stahl), rostkante([[430, 292], [560, 292]], 12, 5, { seite: -1 }), rostfleck(676, 278, 10, 6), kratzer(420, 110, 260, 160, 14, 5, { farbe: "#A9A893" }), feder([[424, 160], [424, 124], [456, 114]], 10, { farbe: "#FFFFFF" })] }),
        linie("M424 150H684", 4.4), linie("M424 155H684", 2, "#FFFFFF"), teil(kasten(596, 118, 78, 18, 8), CHROM, { schatten: 6, licht: 4 }), teil(kasten(634, 170, 24, 96, 11), CHROM, { schatten: 7, licht: 5, innen: [feder([[640, 180], [640, 216], [641, 254]], 6, { farbe: "#FFFFFF" })] }), ...schrauben([[646, 180], [646, 256]], 5),
        // Freezer compartment sensor, magnets: flower, fish, note
        skala(478, 214, 42, { winkel: -196, rand: CHROM, feld: [-210, -140], feldfarbe: "#3F86A8" }), teil(eckig([[548, 172], [600, 168], [604, 226], [552, 230]]), "#EFE0A8", { schatten: 5, licht: 2, w: 2.6, innen: [linie("M560 188L594 185M561 199L596 196M562 210L586 208", 2.4, "#6E6A58")] }), teil(kreisPfad(576, 172, 8), M.rotlack, { schatten: 4, licht: 3, w: 2.6 }),
        ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283 - 1.57; return teil(kreisPfad(576 + Math.cos(a) * 11, 256 + Math.sin(a) * 11, 8), "#4F86A0", { schatten: 2, licht: 2, w: 2.4, aussen: false }) }), teil(kreisPfad(576, 256, 7), M.ocker, { schatten: 2, licht: 2, w: 2.4 }), teil(kasten(508, 88, 74, 14, 5), CHROM, { schatten: 4, licht: 3 }), reifrand([[406, 126], [420, 108], [446, 98], [500, 96]], 13, 9), reifrand([[620, 97], [668, 99], [692, 114], [701, 150]], 14, 3), rohr(688, 712, 196, 50, CHROM, { enden: 6 }), muffe(890, 936, 196, 30, CHROM)
    ].flat()
}

// ---- Sun wand: a lying pylon with tuning fork, sphere and bell rings
const TURM = "#93A4AA", KRAGEN = "#B9502F", GOLD = "#E2AE48"
const glocke = (x, y, h = 40) => [strang(`M${x} ${y - 14}V${y}`, 4, M.dunkel), teil(kurve([[x - h * 0.14, y - 4, 1], [x + h * 0.14, y - 4, 1], [x + h * 0.2, y + h * 0.4], [x + h * 0.36, y + h * 0.84, 1], [x - h * 0.36, y + h * 0.84, 1], [x - h * 0.2, y + h * 0.4]], true), M.brueniert, { schatten: 6, licht: 4 }), teil(kasten(x - h * 0.4, y + h * 0.8, h * 0.8, 7, 3), M.stahl, { schatten: 2, licht: 2, w: 2.6 }), form(kreisPfad(x, y + h * 1.06, 4), F.tinte)].flat()
G.e_sonne = {
    scale: 1.1,
    anker: { optik: [640, 124, 1], lauf: [918, 200], griff: [494, 300, 1.05], schaft: [352, 206], gehaeuse: [628, 206, 0.95], energie: [694, 292, 1], spezial: [866, 252, 1], vorn: [790, 266], bein: [1010, 294, 1] },
    schaft: () => [
        // Tower feet with arch
        teil(kurve([[372, 138, 1], [300, 128], [190, 108], [60, 82, 1], [44, 92, 1], [40, 134, 1], [140, 154], [232, 178], [262, 206, 1], [232, 234], [140, 268], [40, 294, 1], [44, 336, 1], [60, 344, 1], [190, 308], [300, 278], [372, 268, 1]], true), TURM, { schatten: 14, licht: 6, innen: [
            nurFein(() => linie("M330 120V290M286 110V300M236 100V320M184 90V330M134 80V340M88 70V350M372 172L300 164 190 142 40 112M372 236L300 246 190 274 40 318", 2.4, dunkler(TURM, 0.6))), rostfleck(150, 122, 13, 4, { lauf: 1 }), rostfleck(110, 302, 15, 8), rostfleck(318, 258, 10, 6), kratzer(60, 90, 280, 200, 20, 5)] }), nurFein(() => nieten([[322, 134], [322, 264], [278, 126], [278, 276], [226, 116], [226, 290], [174, 106], [174, 304], [124, 96], [124, 318]], 3.4, TURM)),
        teil(kasten(26, 70, 32, 78, 7), M.gummi, { schatten: 8, licht: 4 }), teil(kasten(26, 282, 32, 74, 7), M.gummi, { schatten: 8, licht: 4 }), strang("M42 146V284", 9, M.dunkel), ...[178, 214, 250].map(y => teil(kasten(34, y, 16, 10, 3), M.stahl, { schatten: 2, licht: 2, w: 2.4 }))
    ],
    griff: () => [
        teil(kurve([[442, 288, 1], [544, 288, 1], [538, 330], [520, 372], [514, 440, 1], [414, 440, 1], [420, 380], [440, 334]], true), T.porzellan, { schatten: 14, licht: 6, innen: [form(eckig([[400, 346], [560, 340], [560, 358], [400, 364]]), KRAGEN), form(eckig([[400, 372], [560, 366], [560, 374], [400, 380]]), KRAGEN), linie("M438 398H506M436 410H505M435 422H504", 4), kratzer(430, 300, 80, 120, 10, 3, { farbe: "#A79F88" })] }), teil(kasten(406, 430, 116, 16, 5), M.stahl, { schatten: 5, licht: 3 })
    ],
    energie: () => [zelle(664, 278, 50, 146), zelle(724, 278, 50, 146), teil(eckig([[628, 274], [760, 274], [754, 316], [634, 316]]), TURM, { schatten: 8, licht: 4, innen: [form(eckig([[628, 300], [760, 300], [760, 308], [628, 308]]), KRAGEN)] }), schraube(646, 290, 6), schraube(742, 290, 6)],
    lauf: () => {
        const arm = s => kurve([[900, 200 - s * 2, 1], [900, 200 + s * 62, 1], [960, 200 + s * 86], [1040, 200 + s * 90], [1200, 200 + s * 82], [1350, 200 + s * 74], [1376, 200 + s * 66, 1], [1350, 200 + s * 57, 1], [1200, 200 + s * 50], [1060, 200 + s * 48], [1006, 200 + s * 38], [990, 200 - s * 2, 1]], true)
        return [
            ...[[96, 120], [66, 84]].map(([rx, ry]) => linie(kreisPfad(1142, 200, rx, ry), 5, T.glut) + nurFein(() => linie(kreisPfad(1140, 198, rx, ry), 1.8, T.gluthell))),
            ...[[1068, 156], [1068, 244], [1216, 156], [1216, 244]].map(([x, y]) => strang(`M${x} ${y}L1142 200`, 4, M.dunkel, { glanz: 0 })),
            ...[-1, 1].map(s => [teil(arm(s), TURM, { schatten: 12, licht: 5, innen: [nurFein(() => linie([940, 990, 1050, 1110, 1170, 1230, 1290, 1334].map(x => `M${x} ${200 + s * 40}V${200 + s * 98}`).join(""), 2.4, dunkler(TURM, 0.6))), rostfleck(1080 + s * 40, 200 + s * 68, 12, 5 + s), rostfleck(1284, 200 + s * 62, 9, 9 + s), kratzer(940, s < 0 ? 116 : 250, 400, 34, 16, 4 + s)] }), nurFein(() => nieten([950, 1040, 1100, 1160, 1220, 1280].map(x => [x, 200 + s * (72 - (x - 950) * 0.02)]), 3.2, TURM))]).flat(),
            teil(kreisPfad(1142, 200, 34), T.gluthell, { schatten: 0, licht: 0, schmutz: 0, w: 4, innen: [saum(kreisPfad(1142, 200, 34), 7, 9, T.glut, 1), form(kreisPfad(1132, 188, 12), "#FFFFFF")] }), rohr(892, 948, 200, 74, KRAGEN, { enden: 6, innen: [rostkante([[892, 270], [948, 270]], 14, 5, { seite: -1 }), platzer(934, 146, 12, 3), kratzer(896, 140, 46, 110, 9, 4)] }), ...schrauben([[906, 150], [906, 200], [906, 250]], 6, { art: "sechs" })
        ]
    },
    koerper: () => [
        // Bell rings below the tower
        ...[[786, 262], [812, 262], [838, 260]].map(([x, y]) => glocke(x, y, 40)).flat(), rohr(766, 858, 258, 7, M.dunkel, { enden: 3 }),
        zunge(590, 294, 48, GOLD, 13), strang(kurve([[544, 290, 1], [548, 338], [564, 356], [604, 356], [622, 338], [626, 290, 1]]), 10, M.dunkel),
        // Tower shaft, tapering towards the front
        teil(eckig([[352, 130], [640, 128], [866, 146], [866, 254], [640, 286], [352, 280]]), TURM, { schatten: 17, licht: 6, innen: [nurFein(() => linie("M700 120V290M750 120V290M806 120V290M640 168L870 176M640 236L870 224", 2.4, dunkler(TURM, 0.6))), rostfleck(764, 162, 14, 3, { lauf: 1 }), rostkante([[640, 284], [866, 253]], 11, 5, { seite: -1 }), rostfleck(724, 262, 11, 8), kratzer(640, 140, 220, 120, 22, 6)] }), nurFein(() => nieten([[708, 144], [742, 146], [758, 148], [798, 150], [708, 268], [742, 262], [814, 156], [850, 158]], 3.4, TURM)),
        // Ivory plate with the sun of the Morgenrot Institute
        platte([[366, 146], [384, 122], [620, 118], [664, 160], [664, 246], [620, 296], [384, 298], [366, 276]], T.porzellan, { fase: 9, schmutz: 0.25, innen: [form(kasten(360, 262, 320, 40), "url(#s)", 0.5), kratzer(380, 136, 270, 150, 22, 5, { farbe: "#A79F88" }), platzer(384, 286, 17, 4, TURM), platzer(650, 170, 13, 6, TURM), rostkante([[386, 296], [620, 294]], 10, 6, { seite: -1 })] }),
        teil(kreisPfad(478, 208, 74), "#3E7E82", { schatten: 10, licht: 5, innen: [form(eckig(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * 6.283, r = i % 2 ? 40 : 66; return [478 + Math.cos(a) * r, 208 + Math.sin(a) * r] })), GOLD), nurFein(() => linie(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283; return `M${478 + Math.cos(a) * 40} ${208 + Math.sin(a) * 40}L${478 + Math.cos(a) * 60} ${208 + Math.sin(a) * 60}` }).join(""), 2, dunkler(GOLD, 0.55)))] }), teil(kreisPfad(478, 208, 36), "#EFC667", { schatten: 8, licht: 5, w: 3 }), linie(kurve([[458, 200, 1], [465, 206], [472, 200, 1]]) + kurve([[484, 200, 1], [491, 206], [498, 200, 1]]), 3.4), form(kreisPfad(478, 222, 6, 8), F.tinte), reif(478, 208, 76, 76, 9, GOLD, { aussen: false }),
        // Warning signs: triangle, sleeping figure, bar
        teil(kurve([[602, 146, 1], [632, 194, 1], [572, 194, 1]], true), "#EBC05A", { schatten: 4, licht: 3, w: 3, innen: [linie("M594 164V172Q594 178 602 178T610 172V164M602 178V188", 4.4)] }), teil(kasten(568, 210, 76, 50, 4), "#F3EAD0", { schatten: 5, licht: 3, w: 2.8, innen: [form(kasten(568, 210, 76, 12), KRAGEN), form(kreisPfad(582, 238, 5.4), F.tinte), linie("M590 242H624M590 242L604 236", 5), linie("M614 236Q619 230 614 225M622 238Q629 230 622 223M630 240Q639 230 630 224", 2.4, F.tinte)] }),
        ...schrauben([[388, 140], [388, 280], [612, 280], [640, 240]], 7), teil(kasten(596, 108, 88, 20, 5), TURM, { schatten: 5, licht: 3 }), rohr(334, 372, 206, 62, KRAGEN, { enden: 7, innen: [platzer(350, 160, 9, 4), rostkante([[336, 264], [370, 264]], 10, 4, { seite: -1 })] }), rohr(852, 878, 200, 60, KRAGEN, { enden: 6 }), muffe(870, 918, 200, 34, M.stahl)
    ].flat()
}

export const WAFFEN = G
