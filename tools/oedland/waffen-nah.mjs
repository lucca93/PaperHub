// Melee weapons: field knife, crowbar, bush machete, pipe spear, sledge, shock rod. Grip on the left, tip on the right, horizontal.
// The grip here is part of the body. Grip modules are lying sleeves that sit over the grip (see header of waffen.mjs, NAHKAMPF).
import * as B from "./waffenbau.mjs"
import { G as T, blattgruen, blitz, funke, isolator, kabel, schelle, schluessel, skala, stab, tropfen, wickel, zelle } from "./waffenteile.mjs"
const { F, M, abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, muffe, naht, nieten, nurFein, oese, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, saum, schraube, schrauben, strang, teil, wicklung, wurf, zaehlstriche, zufall } = B

const G = {}
// ---- Field knife: grip of leather discs, saw back, scratched-in ear of grain
G.n_messer = {
    scale: 1.1,
    anker: { griff: [306, 212, 1.8], gehaeuse: [900, 206, 1.6], spezial: [120, 272, 1.1] },
    koerper: () => {
        const klinge = kurve([[566, 176, 1], [596, 176, 1], ...Array.from({ length: 9 }, (_, i) => [[604 + i * 21, 176, 1], [612 + i * 21, 194, 1], [622 + i * 21, 176, 1]]).flat(), [806, 176, 1], [986, 178, 1], [1060, 194], [1130, 214], [1262, 258, 1], [1206, 296], [1130, 320], [1040, 328], [640, 328, 1], [630, 312], [614, 304], [598, 312], [590, 328, 1], [566, 328, 1]], true)
        const schliff = kurve([[640, 330, 1], [640, 292, 1], [1020, 288], [1130, 280], [1262, 257, 1], [1210, 300], [1130, 326], [1040, 334, 1]], true)
        const dick = x => 43 + Math.sin((x - 226) / 306 * Math.PI * 2.1 + 0.6) * 5 + (x > 490 ? (x - 490) * 0.12 : 0), farben = [M.leder, "#B98349", M.leder, M.rotlack, "#B98349", M.leder, M.messing, M.leder, "#B98349", M.leder, M.rotlack, M.leder, "#B98349", M.leder, M.messing]
        const scheiben = () => farben.map((f, i) => { const schmal = f === M.rotlack || f === M.messing, x = 226 + farben.slice(0, i).reduce((s, g) => s + (g === M.rotlack || g === M.messing ? 10 : 25.6), 0), b = schmal ? 10 : 25.6, a = dick(x), c = dick(x + b); return teil(kurve([[x, 252 - a, 1], [x + b / 2, 252 - (a + c) / 2 - 3], [x + b, 252 - c, 1], [x + b, 252 + c, 1], [x + b / 2, 252 + (a + c) / 2 + 3], [x, 252 + a, 1]], true), f, { schatten: 14, licht: 4, schmutz: 0.4, innen: [feder([[x + b * 0.4, 252 - a * 0.72], [x + b * 0.5, 252 - a * 0.4], [x + b * 0.4, 252 - a * 0.05]], schmal ? 3 : 7, { farbe: heller(f, 0.6), o: 0.8 }), schmal ? "" : kratzer(x + 3, 252 - a * 0.5, b - 8, a, 3, i + 4, { farbe: heller(f, 0.5), winkel: 80, lang: 16 })] }) })
        return [mit("translate(-140 -90) scale(1.2)", () => [
            // Lanyard with a wooden bead
            kabel([[200, 272, 1], [170, 316], [150, 366], [176, 410], [206, 404], [196, 356], [186, 312], [200, 272, 1]], 9, "#6D7848", "#C9C28E"), teil(kurve([[160, 392, 1], [174, 384], [196, 386], [208, 396, 1], [208, 422, 1], [194, 432], [172, 432], [160, 420, 1]], true), M.eiche, { schatten: 7, licht: 4, innen: [linie("M160 402Q184 396 208 404M160 412Q184 407 208 414", 2.4)] }), strang("M176 432L168 462M192 432L198 460", 6, "#6D7848"),
            // Blade
            teil(klinge, M.stahl, { schatten: 0, licht: 0, w: 4, innen: [form(kurve([[560, 176, 1], [986, 178], [1130, 212], [1262, 258, 1], [1180, 246], [980, 206], [560, 204, 1]], true), dunkler(M.stahl, 0.2), 0.75), form(schliff, "#D5DEDB"), nurFein(() => form(schliff, "url(#sl)", 0.35)), linie(kurve([[640, 292, 1], [1020, 288], [1130, 280], [1258, 257, 1]]), 3, dunkler(M.stahl, 0.55)), abrieb([[660, 330], [1040, 331], [1130, 322], [1240, 276]], 10, "#FFFFFF", 5, { seite: -1 }), kratzer(660, 196, 440, 120, 34, 6), nurFein(() => { const z = zufall(12); return federn(Array.from({ length: 46 }, () => { const x = z.von(600, 1090), y = z.von(196, 284), r = z.von(6, 13); return [[x - r, y], [x, y - r * 0.55], [x + r, y + 1]] }), 3, { farbe: dunkler(M.stahl, 0.45), o: 0.45 }) }), rostfleck(1010, 218, 12, 7), rostkante([[800, 178], [980, 180]], 9, 4), rostfleck(1132, 246, 8, 3)] }),
            // Fuller, ear of grain
            teil(kasten(686, 213, 272, 22, 11), dunkler(M.stahl, 0.28), { aussen: false, schatten: 0, licht: 0, w: 2.6, innen: feder([[704, 230], [820, 231], [944, 230]], 5, { farbe: "#EEF3EF" }) }),
            nurFein(() => [feder([[716, 268], [800, 262], [880, 264]], 4), federn([0, 1, 2, 3, 4, 5].map(i => [[[806 + i * 14, 262], [816 + i * 14, 250], [828 + i * 14, 250]], [[806 + i * 14, 263], [818 + i * 14, 275], [830 + i * 14, 274]]]).flat(), 7), feder([[886, 264], [902, 258], [916, 256]], 6), federn([[[746, 266], [734, 252], [716, 250]], [[762, 265], [748, 278], [730, 280]]], 5)].join("")), schraube(588, 214, 9, { art: "stift", farbe: M.messing }), gravur(606, 238, 58, 13, 8),
            // Crossguard with a curled end
            teil(kurve([[536, 142, 1], [552, 128], [572, 132], [580, 152], [574, 200], [574, 300], [582, 344], [600, 366], [596, 384], [572, 384], [548, 360], [538, 310], [536, 252], [534, 190]], true), M.messing, { schatten: 10, licht: 5, innen: [kratzer(540, 140, 30, 220, 12, 6), feder([[548, 160], [546, 250], [552, 340]], 6, { farbe: "#F3DDA0" })] }), nurFein(() => linie(kreisPfad(584, 370, 6), 2.6)),
            ...scheiben(), rohr(514, 540, 252, 50, M.messing, { enden: 5 }),
            // Pommel as a hammer head
            teil(kurve([[230, 206, 1], [210, 200], [178, 202, 1], [166, 214, 1], [166, 292, 1], [178, 304, 1], [210, 304], [230, 298, 1]], true), M.stahl, { schatten: 12, licht: 5, innen: [kratzer(170, 206, 50, 90, 10, 3), abrieb([[168, 214], [168, 292]], 8, "#FFFFFF", 4, { seite: -1 })] }), loecher([[200, 272]], 9, M.stahl), rillen(218, 226, 208, 296, 2, M.stahl)
        ].flat())]
    }
}

// ---- Crowbar: red hexagonal steel, bicycle inner tube as a grip, plus loot from opened doors
G.n_brech = {
    scale: 1.1,
    anker: { griff: [300, 330, 0.95], gehaeuse: [944, 318, 1], spezial: [806, 350, 0.95] },
    koerper: () => {
        const bahnung = [[104, 334], [400, 332], [800, 326], [1080, 320], [1196, 308], [1276, 262], [1300, 186], [1262, 118], [1188, 92], [1112, 104]], dicke = t => 48 - (t > 0.8 ? (t - 0.8) * 60 : 0)
        return [
            // Claw with nail slot
            teil(kurve([[1190, 74, 1], [1150, 71], [1100, 80], [1050, 104], [1006, 146, 1], [1024, 154, 1], [1058, 132], [1046, 158], [1036, 182, 1], [1056, 184, 1], [1094, 146], [1130, 122], [1190, 108, 1]], true), M.blank, { schatten: 11, licht: 5, innen: [kratzer(1030, 80, 150, 80, 18, 5), rostfleck(1160, 104, 10, 4)] }), feder([[1056, 132], [1080, 114], [1112, 98]], 7),
            // Edge at the other end
            teil(kurve([[120, 308, 1], [70, 316], [22, 338, 1], [22, 346, 1], [70, 354], [120, 360, 1]], true), M.blank, { schatten: 10, licht: 5, innen: [kratzer(30, 320, 90, 34, 10, 7), abrieb([[24, 340], [70, 318]], 6, "#FFFFFF", 3)] }),
            stab(bahnung, dicke, M.rotlack, { w: 4, schmutz: 0.3, zeichnen: at => [platzer(610, 316, 22, 4), platzer(1016, 334, 26, 7, M.blank, 12), platzer(1284, 240, 22, 5, M.blank, 26), platzer(1236, 104, 24, 9, M.blank, 14), platzer(860, 312, 14, 3), platzer(1140, 306, 14, 8), kratzer(480, 306, 640, 44, 44, 6), abrieb(Array.from({ length: 30 }, (_, i) => at(0.42 + i * 0.012, -0.96)), 8, M.blank, 4), abrieb(Array.from({ length: 24 }, (_, i) => at(0.76 + i * 0.01, -0.9)), 12, M.blank, 7), rostkante(Array.from({ length: 30 }, (_, i) => at(0.4 + i * 0.012, 0.98)), 10, 8, { seite: -1 }), nurFein(() => zaehlstriche(1040, 298, 24, 13, F.knochen, 0.95))] }),
            // Bicycle inner tube with valve
            wicklung([[150, 334], [450, 332]], 62, 12, M.gummi, { schraeg: 0.55, wulst: 4, saat: 4, schmutz: 0.35, w: 3 }), rohrVon([386, 304], [392, 270], 5.5, M.messing), rohrVon([392, 280], [393.5, 262], 8, M.schwarz), klebeband(140, 304, 362, 22, "#C7B98F", { schraeg: 3, saat: 4 }), klebeband(448, 302, 362, 22, "#C7B98F", { schraeg: 3, saat: 8 }),
            // Door plate with handle, tied on with wire
            teil(kurve([[690, 226, 1], [712, 218], [734, 226, 1], [742, 252], [742, 396], [734, 420, 1], [712, 430], [690, 420, 1], [682, 396], [682, 252]], true), M.messing, { schatten: 10, licht: 5, innen: [linie(kurve([[696, 236, 1], [712, 230], [728, 236, 1], [733, 256], [733, 392], [728, 412, 1], [712, 418], [696, 412, 1], [691, 392], [691, 256]], true), 2.4, dunkler(M.messing, 0.5)), kratzer(688, 230, 48, 190, 14, 5), rostfleck(698, 408, 9, 4)] }), loch(kreisPfad(712, 372, 10) + eckig([[707, 376], [717, 376], [722, 402], [702, 402]]), M.messing), schraube(712, 240, 5), schraube(712, 416, 4.4),
            ...[[686, 304], [688, 322], [690, 340]].map(([x, y]) => strang(kurve([[x - 6, y - 3, 1], [x + 24, y - 7], [x + 62, y + 2, 1]]), 4.4, M.stahl)), teil(kreisPfad(712, 272, 15), M.messing, { schatten: 5, licht: 3 }), strang(kurve([[712, 272, 1], [760, 268], [806, 270], [834, 280, 1]]), 15, M.messing), teil(kreisPfad(836, 281, 10), M.messing, { schatten: 4, licht: 3, w: 2.6 }),
            // Bunch of keys
            strang(kurve([[566, 306, 1], [556, 330], [562, 358], [574, 366, 1]]), 4.4, M.stahl), strang(kurve([[582, 306, 1], [590, 330], [586, 356], [574, 366, 1]]), 4.4, M.stahl), strang(kreisPfad(574, 384, 19), 4.4, M.stahl), schluessel(566, 390, 104, M.messing, 24), schluessel(574, 394, 92, M.stahl, -4), schluessel(584, 390, 84, "#A8683C", -34)
        ].flat()
    }
}

// ---- Bush machete: cut from a blue road sign, the arrow still points
const SCHILD = "#3F6FA3"
G.n_machete = {
    scale: 1.1,
    anker: { griff: [276, 270, 1.25], gehaeuse: [880, 256, 1.4], spezial: [150, 330, 1] },
    koerper: () => {
        const d = kurve([[424, 214, 1], [560, 208], [760, 192], [980, 164], [1160, 138], [1240, 136], [1304, 166], [1336, 226], [1330, 300], [1284, 356], [1200, 380], [1080, 374], [900, 350], [700, 332], [540, 326], [470, 324, 1], [458, 306], [442, 304, 1], [424, 310, 1]], true)
        const schneide = kurve([[540, 330, 1], [540, 300, 1], [700, 304], [900, 318], [1080, 338], [1194, 342], [1262, 322], [1300, 276], [1304, 226], [1280, 180], [1240, 138, 1], [1310, 150], [1350, 230], [1340, 310], [1290, 370], [1200, 392], [1080, 384], [900, 360], [700, 340]], true)
        return [
            teil(d, SCHILD, { schatten: 0, licht: 6, w: 4, schmutz: 0.35, innen: [
                // Sign border and arrow
                linie(kurve([[420, 232, 1], [560, 226], [760, 210], [980, 182], [1160, 156], [1236, 154]]), 8, F.knochen, 0.95), form(eckig([[598, 252], [598, 288], [900, 282], [904, 314], [1010, 254], [890, 206], [894, 242]]), F.knochen), platzer(640, 268, 20, 4, M.stahl), platzer(956, 262, 16, 9, M.stahl), platzer(780, 226, 26, 6, M.stahl, 12), platzer(1080, 196, 24, 3, M.stahl, 14), platzer(1130, 296, 30, 8, M.stahl, 16), platzer(500, 296, 17, 5, M.stahl), platzer(1210, 210, 14, 2, M.stahl), rostfleck(1056, 246, 15, 5, { lauf: 2 }), rostfleck(730, 218, 10, 3), kratzer(540, 180, 700, 160, 60, 4, { winkel: -10, lang: 52 }),
                // Grind
                form(schneide, "#D3DCD9"), nurFein(() => form(schneide, "url(#sl)", 0.4)), linie(kurve([[540, 300, 1], [700, 304], [900, 318], [1080, 338], [1194, 342], [1262, 322], [1300, 276], [1304, 226], [1280, 180], [1240, 138, 1]]), 3.2, dunkler(M.stahl, 0.55)), abrieb([[560, 327], [700, 333], [900, 351], [1080, 375], [1200, 381], [1284, 357]], 11, "#FFFFFF", 6, { seite: -1 }),
                // Plant sap
                form([[1180, 362, 20, 11], [1236, 350, 14, 8], [1120, 366, 12, 6], [1290, 312, 9, 14], [1040, 356, 9, 5]].map(([x, y, a, b], i) => B.fleckPfad(x, y, a, i + 5, { ry: b, zack: 0.5 })).join(""), "#8FA243", 0.95), nurFein(() => form([[1206, 328], [1148, 336], [1262, 326], [1082, 336]].map(([x, y]) => kreisPfad(x, y, 3.4)).join(""), "#8FA243")), linie("M700 333l8 -16l9 18M1006 364l6 -13l10 14", 3)
            ] }),
            loecher([[470, 268], [1192, 206]], 12, SCHILD),
            // Grip: two wooden scales, parachute cord, wrist strap
            kabel([[156, 300, 1], [120, 340], [118, 400], [170, 440], [262, 430], [330, 392], [356, 340], [358, 306, 1]], 13, M.leder), teil(kasten(196, 418, 28, 32, 5), M.messing, { schatten: 6, licht: 3 }), loch(kasten(203, 426, 14, 16, 3), M.messing),
            teil(kurve([[438, 206, 1], [360, 212], [280, 220], [210, 214], [160, 210], [120, 226], [104, 262], [112, 312], [134, 346, 1], [168, 340, 1], [184, 320], [280, 322], [360, 326], [438, 322, 1]], true), M.nuss, { schatten: 16, licht: 6, innen: [maserung([[440, 260], [280, 268], [110, 280]], 120, { n: 36, saat: 6 })] }), schraube(144, 262, 9, { farbe: M.messing }), schraube(410, 264, 9, { farbe: M.messing }), loecher([[140, 312]], 9, M.nuss),
            strang(kurve([[214, 300, 1], [206, 336], [184, 356], [188, 392, 1]]), 7, "#7C8650"), wicklung([[194, 268], [382, 268]], 104, 14, "#C96A32", { schraeg: 0.7, wulst: 3, saat: 7, farbe2: "#7C8650", schmutz: 0.35, w: 2.8 }),
            teil(kasten(424, 196, 24, 138, 6), M.stahl, { schatten: 8, licht: 4, innen: [rostkante([[424, 332], [448, 332]], 10, 4, { seite: -1 })] }),
            // A tendril has got caught
            strang(kurve([[566, 178, 1], [540, 200], [530, 250], [552, 310], [590, 352], [582, 398], [610, 424, 1]]), 6, "#5F7A3C"), strang(kurve([[534, 240, 1], [510, 280], [500, 340, 1]]), 5, "#5F7A3C"), blattgruen([566, 180], [622, 140], 34), blattgruen([548, 196], [494, 158], 30, "#83994F"), blattgruen([586, 356], [642, 366], 32), blattgruen([600, 414], [566, 464], 30, "#83994F"), blattgruen([610, 424], [664, 436], 28), blattgruen([500, 340], [486, 392], 26)
        ].flat()
    }
}

// ---- Pipe spear: water pipe with a tap at the foot, red valve wheel and a spade blade as the tip
const ZINK = "#A2ADAE"
G.n_speer = {
    scale: 1,
    anker: { griff: [404, 256, 0.85], gehaeuse: [1204, 256, 1], spezial: [850, 278, 1] },
    koerper: () => {
        const blatt = kurve([[1066, 232, 1], [1092, 226], [1106, 196], [1130, 184, 1], [1220, 190], [1310, 214], [1384, 256, 1], [1310, 300], [1220, 324], [1130, 328, 1], [1106, 316], [1092, 286], [1066, 280, 1]], true), rippe = kurve([[1066, 240, 1], [1130, 236], [1230, 246], [1300, 256, 1], [1230, 266], [1130, 276], [1066, 272, 1]], true)
        const stueck = (x1, x2, r = 25) => [rohr(x1, x2, 256, r, ZINK, { enden: 4, innen: [rostkante([[x1, 256 + r - 1], [x2, 256 + r - 1]], 8, x1, { seite: -1 })] }), rohr(x1 - 3, x1 + 10, 256, r + 5, ZINK, { enden: 3 }), rohr(x2 - 10, x2 + 3, 256, r + 5, ZINK, { enden: 3 })]
        return [
            // Tap
            tropfen(62, 372, 24), teil(kurve([[150, 234, 1], [112, 232], [72, 246], [48, 282], [44, 338, 1], [82, 338, 1], [86, 304], [102, 286], [150, 280, 1]], true), M.messing, { schatten: 11, licht: 5, innen: [kratzer(52, 240, 90, 90, 12, 4)] }), teil(kasten(38, 332, 50, 24, 5), M.messing, { schatten: 6, licht: 4, innen: [rillen(46, 80, 334, 354, 6, M.messing, { w: 2.6 })] }), rohrVon([116, 236], [116, 196], 9, M.messing), teil(kurve([[70, 184, 1], [88, 176], [116, 184], [144, 176], [162, 184, 1], [162, 200, 1], [144, 206], [116, 200], [88, 206], [70, 200, 1]], true), M.messing, { schatten: 6, licht: 4 }), teil(kreisPfad(116, 190, 10), "#4F86A0", { schatten: 3, licht: 2, w: 2.6 }), rohr(138, 172, 256, 30, M.messing, { enden: 5, innen: [rillen(146, 164, 228, 284, 4, M.messing)] }),
            // Pipe
            rohr(166, 1092, 256, 18, ZINK, { innen: [rostfleck(236, 262, 14, 4), rostfleck(850, 264, 17, 6), rostfleck(1010, 250, 12, 9), kratzer(200, 240, 840, 30, 44, 5), form(kasten(872, 230, 30, 60), M.rotlack), form(kasten(912, 230, 12, 60), M.rotlack), platzer(890, 246, 9, 4, ZINK), abrieb([[180, 239], [1060, 239]], 5, "#FFFFFF", 6)] }),
            // Hemp wrapping with loose ends
            wicklung([[300, 256], [508, 256]], 50, 20, "#C6AC70", { schraeg: 0.5, wulst: 3, saat: 9, schmutz: 0.4, w: 2.4 }), nurFein(() => federn([[[306, 280], [298, 304], [304, 326]], [[314, 282], [316, 304], [308, 330]], [[322, 282], [330, 300], [326, 318]], [[500, 232], [514, 214], [510, 200]], [[494, 232], [498, 214], [490, 202]]], 5.5, { farbe: "#8A7038", an: 0.9 })), ...stueck(540, 594),
            // T-piece with valve wheel
            rohrVon([692, 262], [692, 204], 20, ZINK), rohr(676, 708, 214, 27, ZINK, { enden: 4 }), ...stueck(644, 740, 27), rohrVon([692, 196], [692, 158], 7, M.messing),
            strang(kreisPfad(692, 118, 52), 15, M.rotlack), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283 - 1.57; return strang(`M692 118L${692 + Math.cos(a) * 48} ${118 + Math.sin(a) * 48}`, 8, M.rotlack) }), teil(kreisPfad(692, 118, 16), M.rotlack, { schatten: 6, licht: 4 }), schraube(692, 118, 8, { art: "sechs" }), nurFein(() => [platzer(650, 90, 8, 4), platzer(738, 138, 8, 7), platzer(700, 168, 7, 3)].join("")),
            // Pressure gauge on the second outlet
            rohrVon([692, 280], [692, 312], 9, M.messing), skala(692, 346, 38, { winkel: -120, feld: [-40, 30] }),
            // Spade blade with midrib, hose clamps
            teil(blatt, "#7F6A58", { schatten: 0, licht: 5, w: 4, innen: [form(kurve([[1100, 330, 1], [1140, 300], [1230, 296], [1384, 256, 1], [1310, 306], [1220, 332]], true), "#D2DAD6"), form(kurve([[1100, 182, 1], [1140, 206], [1230, 214], [1384, 256, 1], [1310, 206], [1220, 182]], true), "#C3CDCA"), nurFein(() => form(kurve([[1100, 330, 1], [1140, 300], [1230, 296], [1384, 256, 1], [1310, 306], [1220, 332]], true), "url(#s)", 0.5)), linie(kurve([[1118, 316, 1], [1140, 300], [1230, 296], [1376, 258, 1]]) + kurve([[1118, 196, 1], [1140, 206], [1230, 214], [1376, 254, 1]]), 2.6), rostfleck(1150, 226, 14, 4), rostfleck(1190, 284, 12, 8), rostfleck(1260, 232, 9, 2), kratzer(1110, 196, 230, 110, 34, 7)] }),
            teil(rippe, "#8E7863", { aussen: false, schatten: 8, licht: 4, innen: [kratzer(1080, 244, 180, 24, 10, 3)] }), rohr(1036, 1078, 256, 27, "#8E7863", { enden: 3, innen: [rostkante([[1036, 282], [1078, 282]], 9, 3, { seite: -1 })] }), schelle(1010, 238, 274, 20), schelle(1050, 230, 282, 20),
            // Strip of cloth as a warning flag
            teil(kurve([[976, 236, 1], [996, 236, 1], [1000, 270], [992, 320], [1002, 366], [994, 400, 1], [982, 386], [968, 396, 1], [972, 350], [962, 310], [972, 270]], true), M.rotlack, { schatten: 8, licht: 4, schmutz: 0.4, innen: [feder([[984, 276], [978, 320], [986, 376]], 4), feder([[990, 284], [986, 316], [992, 350]], 3)] }), klebeband(966, 238, 274, 24, M.stoff, { schraeg: 3, saat: 5 })
        ].flat()
    }
}

// ---- Sledge: a small anvil on an ash handle, held with iron bands
G.n_vorschlag = {
    scale: 1.1,
    anker: { griff: [286, 232, 1], gehaeuse: [1164, 356, 1.1], spezial: [760, 256, 1] },
    koerper: () => {
        const kopf = kurve([[1052, 64, 1], [1296, 64, 1], [1296, 104, 1], [1268, 122], [1236, 146], [1226, 190], [1226, 256], [1240, 292], [1262, 316, 1], [1304, 330], [1350, 366], [1384, 418, 1], [1376, 428, 1], [1262, 432, 1], [1262, 446, 1], [1014, 446, 1], [1010, 360, 1], [1062, 344], [1104, 312], [1120, 280], [1122, 190], [1112, 146], [1080, 122], [1052, 104, 1]], true)
        return [
            // Leather loop at the end of the handle
            kabel([[78, 238, 1], [40, 270], [28, 330], [58, 372], [100, 356], [110, 306], [98, 252, 1]], 11, M.leder), ...[0, 1].map(i => strang(kurve([[70 + i * 12, 366, 1], [64 + i * 20, 392], [70 + i * 16, 420, 1]]), 7, M.leder)),
            // Ash handle, thicker towards the head
            teil(kurve([[70, 206, 1], [58, 218], [58, 246], [70, 258, 1], [300, 254], [620, 252], [900, 260], [1130, 266, 1], [1130, 194, 1], [900, 200], [620, 212], [300, 210]], true), M.esche, { schatten: 14, licht: 5, innen: [maserung([[60, 232], [500, 232], [1130, 230]], 66, { n: 60, saat: 13, farbe: "#8A6636" }), ast(560, 238, 8, "#8A6636", 4), kratzer(460, 210, 420, 44, 30, 5), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => feder([[620 + i * 22, 204], [630 + i * 22, 232], [622 + i * 22, 262]], 6, { farbe: "#6B4422" })), nurFein(() => form([0, 1, 2, 3, 4, 5, 6].map(i => kreisPfad(638 + i * 22, 232, 3.6)).join(""), "#6B4422"))] }),
            wicklung([[142, 232], [438, 232]], 62, 11, M.lederhell, { schraeg: 0.55, wulst: 4, saat: 6, naht: true, w: 3 }), nieten([[136, 224], [136, 242], [452, 222], [452, 242]], 5, M.messing),
            // Red cloth
            teil(kurve([[486, 256, 1], [512, 254, 1], [522, 300], [512, 340], [524, 384, 1], [506, 374], [488, 388, 1], [494, 340], [480, 300]], true), M.rotlack, { schatten: 9, licht: 4, schmutz: 0.35, innen: [feder([[500, 276], [496, 320], [506, 368]], 4)] }), teil(kurve([[474, 204, 1], [526, 202, 1], [532, 232], [526, 262, 1], [474, 262, 1], [468, 232]], true), M.rotlack, { schatten: 9, licht: 4, schmutz: 0.35, innen: [feder([[484, 212], [496, 232], [488, 256]], 4), feder([[506, 208], [512, 232], [508, 258]], 4)] }),
            // Wedge on the opposite side, anvil
            teil(eckig([[1216, 204], [1262, 210], [1262, 252], [1216, 258]]), M.esche, { schatten: 8, licht: 4, innen: [maserung([[1210, 230], [1270, 230]], 44, { n: 10, saat: 3, farbe: "#8A6636" })] }), teil(eckig([[1240, 222], [1284, 226], [1284, 238], [1240, 242]]), M.stahl, { schatten: 4, licht: 3 }),
            teil(kopf, "#7D8890", { schatten: 18, licht: 7, w: 4.4, schmutz: 0.35, innen: [
                form(kurve([[1262, 316, 1], [1304, 330], [1350, 366], [1384, 418, 1], [1330, 384], [1262, 352, 1]], true), "#A9B5B9"), form(eckig([[1004, 408], [1266, 408], [1266, 452], [1004, 452]]), "#B9C4C5"), linie("M1010 408H1262", 3.4), linie("M1262 318V432", 3.4), linie("M1052 100H1296", 3, dunkler(M.stahl, 0.5)), form(eckig([[1052, 66], [1296, 66], [1296, 78], [1052, 78]]), "#A9B5B9"), nurFein(() => form(eckig([[1180, 100], [1240, 100], [1232, 300], [1262, 330], [1262, 404], [1190, 404], [1200, 300]]), "url(#s)", 0.6)), form(eckig([[1186, 104], [1240, 104], [1232, 300], [1262, 330], [1262, 404], [1196, 404], [1204, 300]]), dunkler(M.stahl, 0.5), 0.35),
                rostkante([[1056, 100], [1290, 100]], 12, 4), rostfleck(1070, 372, 14, 6), rostfleck(1216, 140, 13, 3), kratzer(1020, 340, 330, 100, 40, 5), kratzer(1070, 70, 210, 60, 14, 8), abrieb([[1014, 444], [1262, 444]], 7, "#F2F6F4", 5, { seite: -1 }), linie("M1080 446l8 -13l12 15M1204 446l5 -9l10 11", 3.4),
                // Ten dots: ten pounds
                nurFein(() => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const x = 1122 + i % 5 * 18, y = 368 + Math.floor(i / 5) * 18; return form(kreisPfad(x, y, 5), F.tinte) + form(kreisPfad(x + 1.4, y + 1.8, 2.6), "#B9C4C5") }).join(""))
            ] }), loecher([[1040, 428]], 7, "#B9C4C5"),
            // Iron bands, nails
            ...[[1086, 40], [1140, 34], [1206, 34]].map(([x, b], i) => i ? teil(kurve([[x, 180, 1], [x + 22, 178, 1], [x + 25, 230], [x + 22, 284, 1], [x, 282, 1], [x + 3, 230]], true), M.guss, { schatten: 7, licht: 4, aussen: false }) + schraube(x + 12, 198, 6, { art: "sechs" }) + schraube(x + 12, 264, 6, { art: "sechs" }) : ""), teil(eckig([[930, 190], [1128, 184], [1128, 206], [930, 208]]), M.guss, { schatten: 6, licht: 4, innen: [rostkante([[930, 207], [1128, 205]], 7, 4, { seite: -1 })] }), teil(eckig([[930, 254], [1128, 256], [1128, 278], [930, 272]]), M.guss, { schatten: 6, licht: 4, innen: [rostkante([[930, 271], [1128, 277]], 7, 6, { seite: -1 })] }), ...nieten([[944, 199], [1000, 198], [1056, 196], [1108, 195], [944, 263], [1000, 264], [1056, 266], [1108, 267]], 6, M.blank), rohr(956, 982, 231, 46, M.guss, { enden: 4, innen: [rostkante([[956, 276], [982, 276]], 9, 7, { seite: -1 })] })
        ].flat()
    }
}

// ---- Shock rod: cattle prod with bicycle grip, battery box, ear tag and two electrodes
const FIBER = "#E0B23F", KASTEN = "#DDD8C6"
G.n_strom = {
    scale: 1.1,
    anker: { griff: [194, 246, 1.15], gehaeuse: [452, 246, 1], spezial: [850, 268, 1] },
    koerper: () => [
        // Electrodes with an arc
        blitz([1236, 206], [1238, 288], { w: 6, zack: 12, n: 5, bauch: -16, saat: 5, aeste: 0 }), blitz([1330, 168], [1330, 326], { w: 7, zack: 17, n: 7, bauch: -28, saat: 9, aeste: 1 }),
        ...[-1, 1].map(s => [strang(kurve([[1150, 247 + s * 14, 1], [1190, 247 + s * 30], [1240, 247 + s * 46], [1300, 247 + s * 74], [1330, 247 + s * 82, 1]]), 13, M.blank), teil(kreisPfad(1336, 247 + s * 86, 15), M.kupfer, { schatten: 6, licht: 4, innen: form(kreisPfad(1331, 247 + s * 86 - 5, 4.4), "#FFFFFF") })]).flat(), funke(1330, 178, 17, undefined, 0.3), funke(1330, 316, 17, undefined, 0.1),
        // Fibreglass rod, wrapped cable
        rohr(646, 1090, 247, 17, FIBER, { innen: [kratzer(660, 232, 420, 28, 26, 4), form([720, 800, 880, 960, 1040].map(x => eckig([[x, 226], [x + 18, 226], [x + 4, 270], [x - 14, 270]])).join(""), M.schwarz), platzer(846, 252, 10, 3, "#F0E2B8"), platzer(1010, 240, 9, 6, "#F0E2B8")] }),
        ...[690, 760, 830, 900, 970].map((x, i) => kabel([[x - 26, 270, 1], [x - 10, 262], [x + 8, 228], [x + 30, 222, 1]], 9, i % 2 ? "#A8402F" : "#A8402F")), kabel([[640, 286, 1], [652, 284], [664, 270, 1]], 9, "#A8402F"), kabel([[1000, 222, 1], [1030, 210], [1062, 216], [1082, 226, 1]], 9, "#A8402F"), klebeband(1002, 230, 266, 22, M.schwarz, { schraeg: 3, saat: 4 }),
        isolator(1090, 1160, 247, 42, 3, "#A8693E"), rohr(1072, 1096, 247, 27, M.stahl, { enden: 4 }), rohr(1156, 1176, 247, 32, M.stahl, { enden: 4 }),
        // Ear tag on a wire
        strang(kurve([[604, 290, 1], [600, 312], [606, 326, 1]]), 4.4, M.stahl), mit("rotate(9 606 330)", () => [teil(kurve([[592, 322, 1], [622, 322, 1], [630, 346], [646, 356, 1], [646, 414, 1], [566, 414, 1], [566, 356, 1], [584, 346]], true), "#E9C63F", { schatten: 8, licht: 4, innen: [gravur(576, 372, 62, 17, 6, F.tinte, 0.9, 3.2), linie("M576 400H636", 2.6), platzer(638, 408, 8, 3, "#F7E9B0")] })]), loecher([[605, 337]], 6, "#E9C63F"),
        // Battery box
        rohr(322, 352, 246, 50, M.stahl, { enden: 5 }), teil(kasten(340, 182, 304, 128, 22), KASTEN, { schatten: 15, licht: 6, innen: [form(kasten(334, 182, 320, 22), M.rotlack), form(kasten(334, 292, 320, 24), M.rotlack), form(kasten(334, 270, 320, 44), "url(#s)", 0.5), kratzer(350, 190, 280, 110, 26, 6, { farbe: "#A9A28A" }), platzer(364, 302, 15, 4), platzer(626, 196, 15, 7), platzer(520, 194, 11, 5), rostkante([[356, 309], [630, 309]], 10, 5, { seite: -1 })] }),
        // Window with two cells
        loch(kasten(512, 212, 114, 66, 9), KASTEN), clip(kasten(512, 212, 114, 66, 9), [mit("rotate(-90 570 246)", () => [zelle(556, 184, 27, 124), zelle(590, 184, 27, 124)])]), linie(kasten(512, 212, 114, 66, 9), 3.8), feder([[520, 220], [560, 217], [610, 219]], 5, { farbe: "#FFFFFF" }),
        // Cow's head as a tag
        teil(kreisPfad(416, 247, 39), "#5F8F94", { schatten: 7, licht: 4, innen: [form(kurve([[396, 226, 1], [386, 214], [392, 206, 1], [404, 220], [428, 220], [440, 206, 1], [446, 214], [436, 226, 1], [452, 230], [446, 240], [434, 240, 1], [430, 264], [426, 276], [416, 280], [406, 276], [402, 264], [398, 240, 1], [386, 240], [380, 230]], true), F.knochen), form(kreisPfad(408, 242, 3.4) + kreisPfad(424, 242, 3.4) + kreisPfad(411, 269, 2.6) + kreisPfad(421, 269, 2.6), F.tinte), linie("M406 260H426", 2)] }), ...schrauben([[360, 220], [360, 278], [482, 220], [482, 278]], 6),
        // Switch under the flap
        teil(kasten(452, 170, 62, 18, 5), M.stahl, { schatten: 5, licht: 3 }), rohrVon([474, 172], [458, 134], 6, M.blank), teil(kreisPfad(456, 130, 10), M.rotlack, { schatten: 4, licht: 3 }), teil(kurve([[494, 170, 1], [512, 132], [534, 128, 1], [540, 136, 1], [522, 172, 1]], true), M.rotlack, { schatten: 5, licht: 3, innen: [form(eckig([[500, 168], [520, 130], [528, 128], [508, 170]]), F.knochen)] }),
        // Bicycle grip with ribs and fringes
        ...[[-14, 0], [6, 1], [24, 2]].map(([k, i]) => strang(kurve([[70, 238 + i * 8, 1], [46, 246 + k], [24, 270 + k * 2.2], [18, 296 + k * 2.4, 1]]), 7, [M.rotlack, F.knochen, "#4F86A0"][i])), teil(kurve([[326, 208, 1], [310, 196], [292, 200], [282, 216], [220, 210], [150, 214], [96, 210], [68, 216], [58, 246], [68, 278], [96, 284], [150, 280], [220, 284], [282, 278], [292, 294], [310, 298], [326, 286, 1]], true), M.gummi, { schatten: 14, licht: 6, innen: [...Array.from({ length: 11 }, (_, i) => 92 + i * 17).map(x => [feder([[x, 206], [x + 5, 246], [x, 288]], 6), feder([[x + 6, 210], [x + 11, 240], [x + 7, 268]], 2.6, { farbe: heller(M.gummi, 0.5) })])] }), loecher([[74, 247]], 5, M.gummi)
    ].flat()
}

export const WAFFEN = G
