// Automatic weapons: Stutterer, Sewing machine, Column, Hornet, Grinding mill. Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
const { F, M } = B, { abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, gruppe, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, misch, mit, muendung, muffe, naht, niete, nieten, nurFein, oese, patrone, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, schiene, schraube, schrauben, spirale, strang, teil, wicklung, wurf, zaehlstriche, zufall, zunge } = B

const G = {}
// ---- Stutterer: stamped from sheet metal, wire stock, barrel jacket made from a tin can
const BLECH = "#A3AAA6", DOSE = "#D9A648"
G.a_stotter = {
    scale: 1,
    anker: { optik: [560, 150], lauf: [936, 190], griff: [506, 262], magazin: [690, 282], schaft: [420, 190], gehaeuse: [560, 214, 0.9], spezial: [850, 224], vorn: [786, 226], bein: [1034, 210], klinge: [1068, 210, 1] },
    schaft: () => [
        strang(kurve([[436, 172, 1], [300, 172, 1], [130, 172, 1], [96, 178], [80, 204, 1], [74, 330], [84, 356], [108, 352], [124, 326], [170, 292], [260, 262], [340, 236], [436, 216, 1]]), 12, M.stahl),
        strang(kurve([[214, 172, 1], [222, 230], [214, 278, 1]]), 9, M.stahl), naht([[208, 178], [222, 180]], 5), naht([[208, 270], [222, 272]], 5), rostkante([[300, 178], [420, 178]], 7, 3, { seite: -1 }),
        // Rags and adhesive tape on the shoulder piece
        wicklung([[82, 206], [76, 268], [80, 326]], 36, 8, "#9C8A66", { schraeg: 0.4, wulst: 4, saat: 6, schmutz: 0.6 }), nurFein(() => teil(kurve([[66, 318, 1], [52, 340], [56, 370], [44, 392, 1], [62, 388], [74, 396, 1], [76, 360], [92, 330, 1]], true), "#9C8A66", { schatten: 7, licht: 3 }))
    ],
    griff: () => [
        teil(kurve([[462, 252, 1], [552, 252, 1], [546, 300], [530, 350], [526, 398, 1], [444, 402, 1], [448, 350], [464, 300]], true), BLECH, { schatten: 11, licht: 4, innen: [linie(kurve([[478, 260, 1], [480, 310], [464, 360], [460, 398, 1]]), 3, dunkler(BLECH, 0.5)), rostkante([[446, 398], [526, 395]], 14, 4, { seite: -1 })] }),
        wicklung([[504, 286], [492, 330], [484, 372]], 92, 5, "#5E6163", { schraeg: 0.4, wulst: 2, saat: 9, schmutz: 0.3 }), nieten([[474, 268], [538, 268], [456, 390], [514, 388]], 4.5, BLECH)
    ],
    magazin: () => [
        teil(eckig([[654, 232], [726, 232], [726, 462], [654, 462]]), BLECH, { schatten: 11, licht: 4, innen: [
            ...[676, 702].map(x => [linie(`M${x} 288V446`, 6, dunkler(BLECH, 0.45), 0.85), linie(`M${x + 4} 288V446`, 2.2, "#FFFFFF", 0.8)]), rostkante([[654, 290], [654, 460]], 9, 8, { seite: -1 }), rostkante([[656, 460], [726, 460]], 13, 2, { seite: -1 }), kratzer(660, 300, 60, 140, 12, 4)
        ] }), loecher([[689, 310], [689, 346], [689, 382], [689, 418]], 7, BLECH), form([310, 346, 382].map(y => kreisPfad(688, y + 1, 4.4)).join(""), M.messing),
        mit("rotate(90 690 330)", () => [klebeband(674, 290, 370, 26, "#B9B6A6", { schraeg: 3, saat: 4 })]), teil(kasten(648, 456, 84, 14, 4), M.stahl, { schatten: 4, licht: 2 })
    ],
    lauf: () => [
        rohr(900, 1112, 190, 15, M.brueniert, { innen: [abrieb([[940, 176], [1100, 176]], 5, F.stahlhell, 5), rostkante([[940, 204], [1060, 204]], 8, 3, { seite: -1 }), anlauf(1050, 1108, 190, 16)] }),
        // Muzzle welded from a nut, front sight of sheet metal
        rohr(1086, 1118, 190, 22, BLECH, { enden: 5, innen: [linie("M1086 182H1118M1086 200H1118", 2.4)] }), naht([[1084, 170], [1083, 190], [1084, 210]], 5), muendung(1119, 190, 17, M.stahl), teil(eckig([[1090, 170], [1094, 140], [1110, 144], [1112, 170]]), BLECH, { schatten: 4, licht: 2 })
    ],
    koerper: () => [
        rohr(744, 908, 190, 16, M.brueniert), zunge(596, 256, 44, BLECH, 12), strang(kurve([[552, 256, 1], [554, 300], [570, 316], [622, 316], [638, 300], [642, 256, 1]]), 9, BLECH),
        // Barrel jacket: old can with faded print and drill holes
        rohr(740, 906, 190, 34, DOSE, { enden: 4, innen: [form(kasten(740, 176, 170, 28), M.rotlack, 0.95), form(kreisPfad(822, 190, 25), F.knochen), form(kreisPfad(822, 190, 14), M.rotlack), platzer(886, 214, 18, 4), platzer(758, 162, 13, 8), rostkante([[744, 223], [904, 223]], 12, 4, { seite: -1 }), kratzer(746, 160, 150, 60, 16, 5)] }),
        loecher([[760, 190], [788, 190], [856, 190], [884, 190]], 8, DOSE), loecher([[774, 168], [802, 168], [842, 168], [870, 168], [774, 212], [802, 212], [842, 212], [870, 212]], 6, DOSE), rohr(734, 746, 190, 37, BLECH, { enden: 4 }),
        // Trigger housing and magazine well of folded sheet metal
        teil(eckig([[446, 214], [652, 214], [652, 262], [630, 270], [462, 270], [446, 256]]), BLECH, { schatten: 10, licht: 3, innen: [rostkante([[462, 268], [630, 268]], 11, 9, { seite: -1 }), kratzer(460, 226, 180, 36, 12, 7)] }),
        teil(eckig([[640, 210], [740, 210], [740, 284], [640, 284]]), BLECH, { schatten: 10, licht: 4, innen: [linie("M654 224H726V272H654Z", 2.6, dunkler(BLECH, 0.5)), rostfleck(726, 270, 12, 3)] }), teil(kasten(636, 276, 108, 13, 3), M.stahl, { schatten: 4, licht: 2 }),
        // Tubular receiver with cocking slot
        rohr(420, 744, 190, 38, BLECH, { innen: [abrieb([[430, 154], [740, 154]], 6, "#FFFFFF", 4), kratzer(440, 160, 290, 60, 26, 6), rostfleck(486, 216, 17, 5, { lauf: 1 }), rostkante([[430, 226], [660, 226]], 10, 3, { seite: -1 }), gravur(646, 200, 74, 12, 5)] }),
        loch(kasten(472, 168, 222, 18, 8)), clip(kasten(472, 168, 222, 18, 8), [rohr(560, 700, 178, 14, M.blank, { schmutz: 0 }), spirale(476, 560, 178, 7, 8, M.stahl, 3)]), linie(kasten(472, 168, 222, 18, 8), 3.2), teil(kasten(574, 158, 18, 34, 6), M.stahl, { schatten: 6, licht: 3 }), teil(kreisPfad(583, 158, 11), M.rotlack, { schatten: 5, licht: 3 }),
        // Spot welds and seam
        ...[460, 500, 540, 580, 620].map(x => form(kreisPfad(x, 226, 4), "#6A5A4A") + form(kreisPfad(x - 0.6, 225.4, 2), "#C9C2B0")), naht([[640, 214], [640, 246], [640, 280]], 5.5, BLECH),
        rohr(402, 430, 190, 42, M.stahl, { enden: 6, innen: [rillen(410, 422, 152, 228, 3, M.stahl, { w: 3 })] }),
        teil(eckig([[716, 153], [722, 134], [732, 134], [736, 142], [742, 142], [746, 134], [756, 134], [762, 156]]), BLECH, { schatten: 4, licht: 2 }), muffe(900, 936, 190, 26, M.stahl)
    ].flat()
}

// ---- Sewing machine: black lacquer with golden tendrils, spool of thread, hand wheel, cast-iron frame as a stock
const LACK = "#4F6169", GOLD = "#E3B656", GARN = "#C9473A"
const ranke = (x, y, r, um, start, dreh = 1) => { const p = []; for (let i = 0; i <= um * 14; i++) { const t = i / (um * 14), a = start + dreh * t * um * Math.PI * 2, q = r * (1 - t * 0.82); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]) } return p }
G.a_naeh = {
    scale: 1,
    anker: { optik: [656, 104], lauf: [904, 154], griff: [496, 294], magazin: [816, 292], schaft: [424, 206], gehaeuse: [496, 190, 0.8], spezial: [946, 180, 0.9], vorn: [700, 292, 0.9], bein: [1096, 175, 0.9], klinge: [1068, 184, 1] },
    schaft: () => [
        // Frame, tendrils, treadle
        strang("M290 168V278", 8, LACK), strang("M192 168V312", 8, LACK), ...[[[[298, 170], [318, 175]], ranke(338, 218, 40, 1.4, -1.5), 9], [[[194, 312], [214, 284]], ranke(240, 226, 48, 1.5, 1.7, -1), 10], [[[92, 262], [108, 230]], ranke(146, 262, 42, 1.4, -1.6), 9]].map(([v, p, w]) => strang(kurve(v.concat(p.filter((_, i) => i % 2 === 0))), w, LACK)),
        strang(kurve([[436, 164, 1], [330, 168], [230, 164], [140, 172], [88, 176, 1]]), 14, LACK), strang(kurve([[436, 268, 1], [340, 268], [260, 288], [170, 324], [92, 350, 1]]), 14, LACK),
        teil(kurve([[96, 160, 1], [66, 160, 1], [54, 200], [52, 262], [60, 330], [72, 366, 1], [102, 362, 1], [92, 320], [86, 262], [88, 200]], true), M.nuss, { schatten: 10, licht: 4, innen: [maserung([[80, 160], [70, 262], [86, 366]], 40, { n: 18, saat: 4 })] }), schraube(82, 182, 7, { farbe: M.messing }), schraube(86, 344, 7, { farbe: M.messing }),
        ...[[240, 226], [338, 218], [146, 262]].map(([x, y]) => teil(kreisPfad(x, y, 9), M.messing, { schatten: 4, licht: 2, w: 2.4 }))
    ].flat(),
    griff: () => [
        // Turned grip
        mit("rotate(102 496 290)", () => [teil(kurve([[486, 266, 1], [510, 264], [530, 256], [560, 254], [592, 262], [616, 258], [634, 268], [642, 290], [634, 312], [616, 322], [592, 318], [560, 326], [530, 324], [510, 316], [486, 314, 1]], true), M.rotholz, { schatten: 13, licht: 5, innen: [maserung([[486, 290], [642, 290]], 66, { n: 26, saat: 6, farbe: "#4C1F14" }), ...[512, 604].map(x => [linie(kurve([[x, 246], [x + 6, 290], [x, 334]]), 5), linie(kurve([[x + 6, 246], [x + 12, 290], [x + 6, 334]]), 2.4, "#E7A98A")]), form(kasten(518, 240, 10, 100), GOLD, 0.9)] })])
    ],
    magazin: () => [
        teil(kurve([[780, 270, 1], [852, 270, 1], [850, 380], [842, 454, 1], [778, 450, 1], [782, 380]], true), M.blank, { schatten: 11, licht: 4, innen: [...[0, 1, 2].map(i => [linie(`M${798 + i * 18} 304L${794 + i * 18} 436`, 4.4, dunkler(M.stahl, 0.35), 0.85), linie(`M${801 + i * 18} 304L${797 + i * 18} 436`, 1.8, "#FFFFFF")]), kratzer(784, 300, 60, 130, 10, 3)] }),
        teil(eckig([[772, 444], [848, 449], [847, 464], [771, 459]]), LACK, { schatten: 5, licht: 3, innen: [linie("M776 452L844 457", 2.4, GOLD)] })
    ],
    lauf: () => [
        rohr(880, 1172, 154, 13, M.blank, { innen: [kratzer(1080, 146, 80, 14, 5, 3), anlauf(1120, 1168, 154, 14)] }), rohr(890, 1096, 154, 24, M.blank, { enden: 7, innen: [rillen(912, 912, 130, 178, 1, M.blank), abrieb([[900, 131], [1090, 131]], 5, "#FFFFFF", 3)] }), loecher([[934, 154], [962, 154], [990, 154], [1018, 154], [1046, 154], [1072, 154]], 8, M.blank), rohr(1150, 1176, 154, 18, LACK, { enden: 5, innen: [form(kasten(1160, 130, 5, 50), GOLD)] }), muendung(1177, 154, 15, M.stahl), teil(eckig([[1074, 131], [1080, 108], [1088, 108], [1094, 131]]), M.blank, { schatten: 3, licht: 2 })
    ],
    koerper: () => {
        const d = kurve([[424, 136, 1], [438, 116], [474, 106, 1], [752, 106, 1], [768, 96], [790, 92, 1], [846, 92, 1], [866, 104, 1], [868, 284, 1], [856, 294, 1], [778, 294, 1], [768, 280, 1], [766, 232], [748, 208], [712, 200, 1], [620, 200], [580, 208], [560, 232], [560, 262, 1], [646, 262, 1], [654, 272, 1], [654, 294, 1], [424, 298, 1]], true)
        const gold = (p, w = 3.4) => linie(typeof p === "string" ? p : kurve(p), w, GOLD), blume = (x, y, r) => form([0, 1, 2, 3, 4].map(i => { const a = i / 5 * 6.283 - 1.57; return kreisPfad(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42) }).join(""), GOLD) + form(kreisPfad(x, y, r * 0.3), GARN)
        return [
            // Hand wheel seen edge-on, with crank knob
            rohr(352, 392, 140, 15, M.rotholz, { enden: 7 }), teil(kasten(384, 98, 30, 150, 11), M.blank, { schatten: 9, licht: 4, innen: [...Array.from({ length: 13 }, (_, i) => linie(`M384 ${106 + i * 11}H414`, 2.4, dunkler(M.stahl, 0.45))), feder([[392, 104], [391, 170], [392, 240]], 6, { farbe: "#FFFFFF" })] }), rohr(410, 430, 172, 24, M.stahl, { enden: 4 }),
            zunge(664, 204, 48, M.blank, 13), strang(kurve([[640, 278, 1], [690, 284], [734, 272], [760, 240], [768, 222, 1]]), 11, LACK),
            // Spool of thread
            rohrVon([520, 110], [520, 34], 4, M.blank), teil(kasten(496, 92, 48, 13, 4), M.eiche, { schatten: 4, licht: 2 }), teil(kasten(502, 56, 36, 38, 5), GARN, { schatten: 8, licht: 3, innen: [...[62, 68, 74, 80, 86].map(y => [linie(`M500 ${y + 2}L540 ${y - 2}`, 2.2, dunkler(GARN, 0.5)), linie(`M500 ${y + 4.4}L540 ${y + 0.4}`, 1.2, "#F0A08C")])] }), teil(kasten(496, 46, 48, 12, 4), M.eiche, { schatten: 4, licht: 2 }),
            // Machine arm
            teil(d, LACK, { schatten: 13, licht: 5, schmutz: 0.12, innen: [
                feder([[450, 126], [560, 118], [740, 118]], 9, { farbe: "#A9BBC0", o: 0.95 }), feder([[786, 104], [800, 102], [846, 104]], 7, { farbe: "#A9BBC0" }), feder([[436, 150], [434, 210], [436, 284]], 8, { farbe: "#A9BBC0", o: 0.8 }),
                platzer(446, 284, 15, 4), platzer(858, 270, 11, 5), platzer(642, 266, 9, 8), kratzer(560, 126, 190, 60, 10, 5)
            ] }),
            // Gold lines and tendrils
            gold("M440 288V152Q442 128 476 122H756Q770 112 790 108H842Q852 110 852 120V278H784V230Q776 196 714 186H616Q548 188 546 236V276H640"), ...[[600, 154, 22, 0.4, 1], [654, 154, 22, 2.8, -1], [706, 154, 20, 0.4, 1]].map(([x, y, r, a, s]) => gold(ranke(x, y, r, 1.5, a, s), 3.6)), ...[[627, 146], [680, 164], [578, 160], [732, 148]].map(([x, y]) => blume(x, y, 9)),
            gold(ranke(490, 252, 22, 1.4, 1, 1), 3.4), gold(ranke(490, 158, 20, 1.4, 4, -1), 3.4), blume(518, 228, 8), blume(470, 276, 7), blume(466, 190, 7), nurFein(() => federn([[[500, 210], [512, 204], [526, 206]], [[470, 232], [462, 222], [464, 210]], [[520, 184], [528, 172], [540, 168]], [[560, 140], [572, 134], [584, 138]], [[740, 170], [748, 178], [744, 188]]], 6, { farbe: GOLD })),
            // Thread tensioner, face plate, thread
            teil(kasten(796, 124, 48, 74, 8), M.blank, { schatten: 7, licht: 4, innen: [kratzer(800, 130, 40, 60, 7, 4)] }), ...schrauben([[806, 134], [834, 134], [806, 188], [834, 188]], 5), teil(kreisPfad(820, 161, 16), M.messing, { schatten: 6, licht: 3 }), schraube(820, 161, 8), strang(kurve([[540, 74, 1], [640, 66], [740, 76], [786, 88, 1], [808, 118], [818, 146, 1]]), 3, GARN, { glanz: 0.4 }), teil(kasten(778, 78, 14, 18, 4), M.blank, { schatten: 3, licht: 2 }),
            loch(kasten(792, 214, 58, 26, 7)), clip(kasten(792, 214, 58, 26, 7), [rohr(816, 860, 228, 12, M.blank, { schmutz: 0 }), rohr(790, 818, 228, 9, M.messing, { schmutz: 0 })]), linie(kasten(792, 214, 58, 26, 7), 3), teil(eckig([[576, 107], [582, 90], [592, 90], [596, 98], [602, 98], [606, 90], [616, 90], [622, 107]]), M.blank, { schatten: 4, licht: 2 }), muffe(866, 904, 154, 28, M.stahl)
        ].flat()
    }
}

// ---- Column: olive assault rifle with carry handle and painted marching bars
const OLIV = "#8B9560"
G.a_kolonne = {
    scale: 1,
    anker: { optik: [578, 100], lauf: [940, 192], griff: [472, 262], magazin: [662, 280], schaft: [430, 206], gehaeuse: [518, 240, 0.95], spezial: [862, 240], vorn: [766, 248], bein: [1040, 211], klinge: [1068, 211, 1] },
    schaft: () => [
        teil(kurve([[438, 172, 1], [330, 172, 1], [90, 178, 1], [80, 190, 1], [82, 344, 1], [150, 344, 1], [232, 296], [330, 254], [438, 246, 1]], true), OLIV, { schatten: 15, licht: 5, innen: [
            form(kurve([[80, 320, 1], [150, 320], [230, 272], [330, 232], [438, 224, 1], [438, 300, 1], [80, 370, 1]], true), "url(#s)", 0.65), linie("M112 196H420", 3, dunkler(OLIV, 0.5), 0.7), linie("M112 200H420", 1.8, heller(OLIV, 0.6), 0.8), kratzer(110, 200, 290, 110, 22, 4), platzer(150, 336, 20, 4), platzer(420, 180, 12, 9), platzer(96, 188, 12, 2),
            ...[0, 1, 2, 3].map(i => form(eckig([[262 + i * 26, 210], [276 + i * 26, 210], [264 + i * 26, 244], [250 + i * 26, 244]]), F.knochen, 0.95)), kratzer(250, 206, 110, 40, 12, 7, { farbe: OLIV, winkel: 12 })
        ] }),
        teil(kurve([[90, 172, 1], [66, 176, 1], [60, 260], [66, 350, 1], [94, 350, 1], [90, 260]], true), M.gummi, { schatten: 6, licht: 3, innen: [...[192, 212, 232, 252, 272, 292, 312, 332].map(y => linie(`M62 ${y}H92`, 3))] }),
        // Canvas pouch on the stock
        teil(kurve([[128, 214, 1], [234, 208, 1], [238, 250], [232, 286, 1], [134, 306, 1], [124, 260]], true), M.stoff, { schatten: 10, licht: 4, schmutz: 0.4, innen: [linie("M136 292L226 274", 2.2, dunkler(M.stoff, 0.55)).replace("/>", ' stroke-dasharray="6 6"/>')] }), teil(kurve([[124, 208, 1], [238, 202, 1], [240, 234], [182, 252], [126, 242, 1]], true), dunkler(M.stoff, 0.08), { schatten: 7, licht: 3 }), schraube(184, 236, 7, { farbe: M.messing, art: "stift" }), strang(kurve([[124, 226, 1], [102, 230], [90, 226, 1]]), 7, M.stoff), oese(292, 266)
    ],
    griff: () => [
        teil(kurve([[430, 250, 1], [516, 250, 1], [510, 284], [496, 308], [500, 326], [484, 346], [478, 396, 1], [408, 398, 1], [414, 344], [430, 296]], true), "#6B7350", { schatten: 11, licht: 4, innen: [feder([[442, 266], [434, 320], [422, 386]], 7, { farbe: heller(OLIV, 0.6), o: 0.85 }), ...[300, 312, 324, 336, 348, 360, 372].map(y => feder([[438 - (y - 300) * 0.2, y], [484 - (y - 300) * 0.2, y - 3]], 4))] }), schraube(470, 268, 7)
    ],
    magazin: () => [
        teil(kurve([[612, 250, 1], [704, 250, 1], [712, 316], [732, 380], [764, 436, 1], [682, 470, 1], [646, 404], [622, 330]], true), M.brueniert, { schatten: 13, licht: 4, innen: [
            ...[0, 1].map(i => [linie(kurve([[640 + i * 32, 292, 1], [648 + i * 32, 344], [668 + i * 32, 400], [698 + i * 30, 452, 1]]), 6, dunkler(M.brueniert, 0.5), 0.85), linie(kurve([[645 + i * 32, 292, 1], [653 + i * 32, 344], [673 + i * 32, 400], [703 + i * 30, 450, 1]]), 2.4, F.stahlhell, 0.9)]), kratzer(630, 300, 100, 150, 14, 6), abrieb([[622, 330], [646, 404], [682, 468]], 7, F.stahlhell, 3, { seite: -1 })
        ] }), teil(eckig([[676, 462], [762, 428], [770, 442], [684, 478]]), OLIV, { schatten: 5, licht: 3 })
    ],
    lauf: () => [
        rohr(910, 1324, 192, 15, M.brueniert, { r2: 14, innen: [abrieb([[940, 178], [1310, 179]], 5, F.stahlhell, 5), kratzer(1170, 182, 130, 16, 6, 4), rostkante([[960, 206], [1100, 206]], 7, 3, { seite: -1 })] }), rohr(906, 1080, 166, 8, M.stahl),
        // Gas block with front sight base, sling swivel with a scrap of cloth
        teil(kurve([[1062, 206, 1], [1062, 158, 1], [1084, 150], [1098, 112, 1], [1120, 112, 1], [1130, 150], [1150, 176, 1], [1150, 206, 1]], true) + kurve([[1104, 172, 1], [1112, 140, 1], [1124, 172, 1]], true), M.brueniert, { schatten: 8, licht: 4 }), teil(eckig([[1103, 113], [1105, 94], [1113, 94], [1115, 113]]), M.dunkel, { w: 2.4, schatten: 2, licht: 1 }), strang("M1096 114C1090 92 1096 84 1109 84S1128 92 1122 114".replace("S1128 92 1122 114", "C1122 84 1128 92 1122 114"), 5, M.brueniert), schraube(1082, 190, 6, { art: "stift" }), schraube(1134, 190, 6, { art: "stift" }),
        oese(1100, 206), teil(kurve([[1094, 226, 1], [1108, 226, 1], [1114, 262], [1106, 300, 1], [1100, 290], [1092, 304, 1], [1088, 262]], true), OLIV, { schatten: 5, licht: 2, w: 2.6 }),
        rohr(1306, 1376, 192, 20, M.brueniert, { enden: 6 }), loch([1322, 1340, 1358].map(x => kasten(x - 4, 178, 8, 28, 4)).join(""), M.stahl)
    ],
    koerper: () => [
        zunge(558, 262, 42, M.blank), strang(kurve([[514, 262, 1], [518, 304], [534, 320], [576, 322], [596, 304], [602, 262, 1]]), 9, M.brueniert), rohr(720, 912, 192, 18, M.brueniert),
        // Handguard with ribs
        teil(kurve([[722, 158, 1], [744, 152, 1], [896, 158, 1], [910, 170, 1], [910, 224, 1], [896, 236, 1], [744, 248, 1], [722, 242, 1]], true), OLIV, { schatten: 14, licht: 5, innen: [platzer(900, 230, 14, 5), platzer(736, 158, 10, 2), kratzer(730, 164, 170, 70, 16, 8)] }), loch([752, 776, 800, 824, 848, 872].map(x => kasten(x, 170, 12, 22, 5)).join(""), OLIV), ...[212, 224].map(y => [feder([[736, y + 4], [820, y + 1], [902, y - 4]], 5), feder([[736, y + 8], [820, y + 5], [902, y]], 2.2, { farbe: heller(OLIV, 0.7) })]).flat(),
        // Carry handle
        teil(kurve([[452, 160, 1], [470, 134], [484, 108, 1], [496, 100, 1], [672, 100, 1], [686, 110, 1], [700, 136], [722, 160, 1]], true) + kurve([[500, 150, 1], [510, 132], [522, 124, 1], [652, 124, 1], [664, 134], [672, 150, 1]], true), OLIV, { schatten: 8, licht: 4, innen: [abrieb([[496, 102], [672, 102]], 8, M.blank, 5), kratzer(480, 104, 210, 26, 12, 3)] }), teil(eckig([[494, 101], [498, 86], [508, 86], [511, 93], [517, 93], [520, 86], [530, 86], [534, 101]]), M.brueniert, { schatten: 4, licht: 2 }),
        // Magazine well, receiver in two halves
        teil(eckig([[600, 226], [724, 226], [720, 270], [712, 284], [606, 284], [600, 270]]), OLIV, { schatten: 9, licht: 3, innen: [linie("M616 246H706M616 256H706M616 266H706", 2.6, dunkler(OLIV, 0.55)), platzer(712, 276, 10, 3)] }),
        platte([[430, 216], [724, 216], [724, 240], [600, 264], [446, 264], [430, 250]], OLIV, { fase: 6, innen: [kratzer(440, 222, 270, 34, 14, 9)] }),
        platte([[430, 166], [446, 150], [708, 150], [724, 164], [724, 218], [430, 218]], OLIV, { fase: 8, innen: [form(kasten(430, 194, 300, 26), "url(#s)", 0.6), kratzer(440, 158, 270, 56, 20, 6), platzer(440, 160, 13, 3), platzer(706, 208, 15, 7), ...[0, 1, 2, 3, 4].map(i => form(eckig([[462 + i * 13, 182], [470 + i * 13, 182], [464 + i * 13, 204], [456 + i * 13, 204]]), F.knochen, 0.9))] }), abrieb([[446, 152], [708, 152]], 7, M.blank, 4),
        // Ejection port with cover, forward assist, lever
        loch(kasten(570, 168, 116, 32, 5)), clip(kasten(570, 168, 116, 32, 5), [rohr(560, 640, 186, 14, M.blank, { schmutz: 0 }), patrone(640, 186, 66, 8)]), linie(kasten(570, 168, 116, 32, 5), 3.2), teil(eckig([[568, 200], [688, 200], [684, 214], [572, 214]]), OLIV, { schatten: 4, licht: 3, w: 2.6 }), teil(kreisPfad(546, 184, 11), M.brueniert, { schatten: 4, licht: 2 }),
        teil(kreisPfad(486, 238, 10), M.stahl, { schatten: 4, licht: 2 }), teil(eckig([[482, 232], [516, 230], [518, 239], [486, 245]]), M.stahl, { schatten: 3, licht: 2, w: 2.6 }), ...schrauben([[448, 238], [700, 230]], 7, { art: "stift", farbe: M.stahl }), rohr(416, 440, 196, 26, M.brueniert, { enden: 4 }), muffe(902, 940, 192, 25, M.stahl)
    ].flat()
}

// ---- Hornet: tiny, ringed back with a stinger, stock made of two wire wings
const GELB = "#DF9A35", KERBE = "#54463B"
G.a_horn = {
    scale: 1.25,
    anker: { optik: [742, 102, 1], lauf: [938, 164, 1], griff: [640, 240, 1.12], magazin: [628, 330, 1.15], schaft: [424, 168, 1.1], gehaeuse: [724, 180, 0.95], spezial: [892, 214, 1], vorn: [820, 236, 1.1], bein: [1022, 186, 1.1], klinge: [1054, 187, 1] },
    schaft: () => {
        const fl = (p, adern, w) => [form(kurve(p, true), "#F6EFD8", 0.85), nurFein(() => linie(adern, 2.4, dunkler(GELB, 0.45), 0.8)), strang(kurve([...p, p[0]].map((q, i, a) => i === 0 || i === a.length - 1 ? [q[0], q[1], 1] : q)), w, M.blank)]
        return [
            ...fl([[566, 112], [500, 60], [400, 26], [300, 24], [262, 48], [300, 80], [400, 104], [500, 118]], "M556 108Q450 56 280 44M540 110Q420 82 290 70M480 58Q470 80 476 108M400 34Q390 66 396 98M330 30Q322 52 324 82", 7),
            ...fl([[566, 128], [500, 104], [400, 88], [320, 92], [292, 112], [326, 134], [410, 142], [500, 142]], "M556 126Q440 104 312 110M540 132Q440 126 330 124M480 104Q474 120 476 140M400 94Q394 114 398 138", 7)
        ].flat()
    },
    griff: () => [
        teil(kurve([[574, 226, 1], [706, 226, 1], [698, 268], [682, 320], [674, 396, 1], [560, 392, 1], [566, 340], [580, 282]], true), KERBE, { schatten: 13, licht: 5 }),
        ...[[262, 0], [292, 1], [322, 2], [352, 3]].map(([y, i]) => teil(kurve([[582 - i * 6, y, 1], [636 - i * 5, y + 5], [692 - i * 8, y, 1], [688 - i * 8, y + 16, 1], [634 - i * 5, y + 21], [580 - i * 6, y + 16, 1]], true), GELB, { schatten: 5, licht: 3, w: 2.6, innen: [kratzer(590, y, 90, 14, 3, y)] }))
    ],
    magazin: () => [
        teil(eckig([[586, 250], [676, 250], [660, 494], [574, 490]]), M.stahl, { schatten: 11, licht: 4, innen: [...[604, 628].map(x => [linie(`M${x} 404L${x - 5} 480`, 5, dunkler(M.stahl, 0.45)), linie(`M${x + 4} 404L${x - 1} 480`, 2, "#FFFFFF")]), kratzer(580, 400, 80, 80, 9, 3), rostkante([[576, 486], [660, 490]], 9, 4, { seite: -1 })] }), teil(eckig([[566, 482], [668, 487], [667, 503], [565, 498]]), KERBE, { schatten: 5, licht: 3 })
    ],
    lauf: () => [
        rohr(910, 1080, 164, 16, M.brueniert, { innen: [abrieb([[940, 149], [1070, 149]], 5, F.stahlhell, 5), anlauf(1010, 1070, 164, 17)] }), rohr(1052, 1086, 164, 21, KERBE, { enden: 5, innen: [form(kasten(1062, 140, 10, 50), GELB)] }), muendung(1087, 164, 18, M.stahl)
    ],
    koerper: () => {
        const seg = [], n = 6, x0 = 398, q = 38, r = i => 26 + Math.sin((i + 0.6) / 6.4 * Math.PI * 0.62) * 46
        for (let i = 0; i < n; i++) { const x = x0 + i * q, a = r(i), b = r(i + 1), f = i % 2 ? GELB : KERBE, y = 170; seg.push(teil(kurve([[x, y - a + 4, 1], [x + 16, y - (a + b) / 2 - 5], [x + q + 2, y - b + 3, 1], [x + q + 5, y], [x + q + 2, y + b - 3, 1], [x + 16, y + (a + b) / 2 + 5], [x, y + a - 4, 1], [x - 4, y]], true), f, { schatten: 15, licht: 5, schmutz: 0.3, innen: [feder([[x + 7, y - a * 0.55], [x + 16, y - a * 0.68], [x + 30, y - b * 0.62]], 8, { farbe: i % 2 ? "#FBE0A0" : "#A9937E" }), i % 2 ? platzer(x + 24, y + a * 0.4, 8, i) : "", kratzer(x + 2, y - 30, 30, 60, 4, i + 3)] })) }
        return [
            // Stinger as a charging handle
            teil(kurve([[424, 148, 1], [390, 154], [352, 172], [312, 206, 1], [360, 196], [396, 194], [424, 196, 1]], true), M.blank, { schatten: 8, licht: 4 }),
            zunge(764, 232, 50, M.blank, 13), strang(kurve([[704, 236, 1], [708, 284], [726, 304], [778, 304], [796, 284], [800, 232, 1]]), 11, KERBE),
            // Thorax and head
            teil(kurve([[610, 110, 1], [650, 98], [700, 96, 1], [846, 100, 1], [884, 116], [908, 146, 1], [908, 188, 1], [886, 220], [846, 236, 1], [600, 242, 1], [592, 180]], true), KERBE, { schatten: 15, licht: 6, innen: [feder([[640, 112], [720, 108], [840, 112]], 9, { farbe: "#A9937E" }), kratzer(630, 120, 210, 100, 20, 5), form(kurve([[792, 90, 1], [820, 90, 1], [836, 170], [818, 250, 1], [786, 250, 1], [806, 170]], true), GELB), platzer(812, 214, 11, 4), rostkante([[620, 240], [840, 236]], 9, 6, { seite: -1 }), gravur(652, 210, 90, 13, 6, GELB, 0.95, 2.6)] }),
            ...seg.reverse(), teil(kurve([[598, 98, 1], [634, 94, 1], [640, 170], [632, 244, 1], [596, 244, 1], [604, 170]], true), GELB, { schatten: 10, licht: 4, innen: [platzer(622, 118, 9, 3)] }),
            // Compound eye with sight glass
            teil(kurve([[846, 124, 1], [872, 122], [892, 142], [890, 170], [866, 178], [844, 164]], true), M.rotlack, { schatten: 8, licht: 4, innen: [nurFein(() => linie(Array.from({ length: 9 }, (_, i) => `M${836 + i * 9} 116l-14 70M${826 + i * 9} 116l24 70`).join(""), 1.7, dunkler(M.rotlack, 0.6), 0.8)), form(kreisPfad(862, 136, 7, 5), "#FFFFFF", 0.9)] }),
            loch(kasten(662, 124, 112, 34, 7)), clip(kasten(662, 124, 112, 34, 7), [rohr(690, 790, 144, 16, M.blank, { schmutz: 0 }), rohr(664, 694, 144, 11, M.messing, { schmutz: 0 })]), linie(kasten(662, 124, 112, 34, 7), 3.4),
            // Antennae as sights
            strang(kurve([[848, 108, 1], [856, 84], [876, 70], [900, 72, 1]]), 5, KERBE), strang(kurve([[836, 104, 1], [838, 78], [852, 58], [876, 54, 1]]), 5, KERBE), teil(kreisPfad(902, 72, 6), GELB, { w: 2.4, schatten: 2, licht: 2 }), teil(kreisPfad(878, 54, 6), GELB, { w: 2.4, schatten: 2, licht: 2 }), teil(eckig([[646, 98], [650, 82], [660, 82], [664, 90], [670, 90], [674, 82], [684, 82], [688, 98]]), M.brueniert, { schatten: 4, licht: 2 }),
            schraube(570, 122, 7), schraube(652, 226, 7), schraube(836, 220, 7), muffe(902, 938, 164, 29, M.stahl)
        ].flat()
    }
}

// ---- Grinding mill: machine gun with a hopper, open gear train and crank
const HAMMER = "#8FA68B"
const zahnrad = (x, y, r, n, farbe, dreh = 0) => { const p = []; for (let i = 0; i < n; i++) { const a = dreh + i / n * Math.PI * 2, s = Math.PI * 2 / n; for (const [q, u] of [[0.84, -0.3], [1.04, -0.17], [1.04, 0.17], [0.84, 0.3]]) p.push([x + Math.cos(a + s * u) * r * q, y + Math.sin(a + s * u) * r * q]) } return [teil(eckig(p), farbe, { schatten: r * 0.16, licht: 3, innen: [linie(kreisPfad(x, y, r * 0.7), 2.6, dunkler(farbe, 0.5)), linie(kreisPfad(x + 1.5, y + 1.8, r * 0.68), 1.6, heller(farbe, 0.6))] }), r > 34 ? loecher([0, 1, 2, 3, 4].map(i => { const a = dreh + i / 5 * 6.283; return [x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r * 0.46] }), r * 0.13, farbe) : "", schraube(x, y, r * 0.22, { art: "sechs" })] }
G.a_mahl = {
    scale: 1.12,
    anker: { optik: [656, 112, 1.05], lauf: [944, 196, 1.05], griff: [436, 300], magazin: [692, 304, 1.25], schaft: [352, 212, 1.05], gehaeuse: [656, 176, 0.9], spezial: [872, 262, 1], vorn: [776, 266, 1], bein: [1056, 235, 1], klinge: [1068, 235, 1] },
    schaft: () => [
        teil(kurve([[366, 158, 1], [280, 156], [180, 146, 1], [70, 152, 1], [58, 240], [68, 352, 1], [170, 344, 1], [260, 300], [366, 280, 1]], true), M.eiche, { schatten: 17, licht: 6, innen: [
            maserung([[370, 216], [240, 230], [60, 254]], 200, { n: 52, saat: 27, farbe: "#7A5630" }), ast(214, 268, 10, "#7A5630", -10), kratzer(90, 180, 240, 140, 14, 6), form(kurve([[60, 340, 1], [170, 322], [260, 278], [366, 256, 1], [366, 320, 1], [60, 380, 1]], true), "url(#s)", 0.7)
        ] }),
        teil(kurve([[80, 144, 1], [54, 148, 1], [42, 244], [54, 360, 1], [82, 358, 1], [72, 244]], true), M.guss, { schatten: 7, licht: 4, innen: [rostkante([[44, 250], [56, 356]], 10, 5)] }), ...[[296, 151, 146], [130, 143, 210]].map(([x, y, h]) => teil(kasten(x, y, 26, h, 4), M.guss, { schatten: 7, licht: 4, innen: [rostkante([[x, y + h - 2], [x + 26, y + h - 2]], 14, x, { seite: -1 })] })), ...schrauben([[309, 172], [309, 270], [143, 166], [143, 326]], 7, { art: "sechs", rost: 1 }),
        // Three name plates, two crossed out
        ...[0, 1, 2].map(i => teil(kasten(178, 186 + i * 32, 98, 24, 4), M.messing, { schatten: 4, licht: 2, w: 2.6, innen: [gravur(190, 193 + i * 32, 74, 11, i + 3, F.tinte, 0.85, 2.4)] }) + (i < 2 ? feder([[172, 202 + i * 32], [230, 196 + i * 32], [284, 192 + i * 32]], 6) : ""))
    ],
    griff: () => [
        teil(kurve([[388, 286, 1], [486, 286, 1], [480, 330], [464, 380], [462, 434, 1], [372, 434, 1], [376, 380], [390, 334]], true), M.guss, { schatten: 12, licht: 4 }), wicklung([[436, 310], [426, 360], [416, 412]], 100, 6, M.stoff, { schraeg: 0.45, wulst: 4, saat: 7, schmutz: 0.55 }), teil(kasten(364, 426, 106, 18, 5), M.guss, { schatten: 5, licht: 3 }), schraube(418, 435, 6)
    ],
    magazin: () => [
        // Box to the right of the trigger guard, the feed chute above it
        mit("translate(46 0)", () => [
        teil(eckig([[566, 332], [734, 332], [734, 474], [566, 474]]), OLIV, { schatten: 14, licht: 5, innen: [kratzer(574, 350, 150, 110, 18, 4), platzer(724, 464, 20, 3), platzer(578, 346, 14, 6), rostkante([[570, 472], [730, 472]], 12, 5, { seite: -1 }), linie("M584 368H716V456H584Z", 3, dunkler(OLIV, 0.5)), linie("M587 372H714", 2, heller(OLIV, 0.6)), gravur(606, 404, 90, 18, 11, F.knochen, 0.95, 3.4)] }),
        teil(kasten(558, 320, 184, 20, 5), OLIV, { schatten: 6, licht: 4 }), teil(kasten(638, 330, 28, 34, 4), M.stahl, { schatten: 5, licht: 3 }), schraube(652, 352, 6), rohr(548, 564, 382, 16, M.stahl, { enden: 4 }),
        teil(eckig([[602, 280], [672, 280], [672, 324], [602, 324]]), M.guss, { schatten: 7, licht: 3 }) ])
    ],
    lauf: () => [
        rohr(920, 1330, 196, 24, M.brueniert, { innen: [anlauf(1230, 1318, 196, 26)] }), rohr(940, 1230, 196, 34, M.guss, { enden: 6, innen: [abrieb([[950, 163], [1220, 163]], 7, F.stahlhell, 5), rostkante([[950, 229], [1220, 229]], 13, 3, { seite: -1 }), kratzer(960, 170, 250, 50, 14, 4)] }), loch([972, 1010, 1048, 1086, 1124, 1162, 1200].map(x => kasten(x - 11, 184, 22, 26, 9)).join(""), M.guss),
        // Cooling fins at the front, funnel muzzle, front sight
        ...[1236, 1252, 1268, 1284].map(x => rohr(x, x + 9, 196, 36 - (x - 1236) * 0.06, M.guss, { enden: 3 })), teil(kurve([[1306, 172, 1], [1326, 168], [1362, 148, 1], [1362, 244, 1], [1326, 224], [1306, 220, 1]], true), M.brueniert, { schatten: 11, licht: 5 }), muendung(1362, 196, 48, M.stahl, 0.68), teil(kurve([[1188, 164, 1], [1200, 136], [1204, 112, 1], [1218, 112, 1], [1224, 136], [1232, 164, 1]], true), M.guss, { schatten: 5, licht: 3 })
    ],
    koerper: () => [
        rohr(716, 926, 196, 40, M.guss), ...Array.from({ length: 9 }, (_, i) => 734 + i * 20).map(x => rohr(x, x + 11, 196, 52, M.guss, { enden: 3, innen: [rostkante([[x, 246], [x + 11, 246]], 12, x, { seite: -1 })] })), teil(eckig([[720, 244], [904, 244], [896, 268], [728, 272]]), M.brueniert, { schatten: 7, licht: 3 }),
        // Carrying grip
        strang(kurve([[752, 146, 1], [752, 92, 1], [770, 80], [880, 80, 1]]), 11, M.brueniert), rohr(782, 896, 80, 15, M.nuss, { enden: 6, innen: [maserung([[782, 80], [896, 80]], 28, { n: 10, saat: 3 })] }),
        zunge(552, 298, 50, M.blank, 14), strang(kurve([[492, 298, 1], [496, 348], [516, 366], [566, 368], [590, 348], [594, 298, 1]]), 12, M.guss),
        // Hopper with loose cartridges
        ...[[412, 36, -118], [540, 38, -58], [430, 34, -72], [524, 34, -104], [452, 30, -100], [500, 30, -76], [474, 28, -90]].map(([x, y, w]) => mit(`rotate(${w} ${x} ${y + 30})`, () => [patrone(x, y + 30, 46, 9)])),
        teil(kurve([[388, 52, 1], [566, 52, 1], [562, 64, 1], [530, 112, 1], [528, 134, 1], [424, 134, 1], [422, 112, 1], [392, 64, 1]], true), HAMMER, { schatten: 13, licht: 5, innen: [kratzer(420, 66, 120, 56, 12, 4), platzer(548, 70, 14, 5), rostkante([[424, 132], [528, 132]], 10, 3, { seite: -1 }), linie("M422 112H530", 3)] }), teil(kasten(380, 46, 194, 14, 5), HAMMER, { schatten: 5, licht: 4 }), ...nieten([[396, 53], [430, 53], [477, 53], [524, 53], [558, 53]], 3.6),
        // Housing
        platte([[348, 152], [370, 128], [706, 114], [728, 132], [728, 280], [704, 304], [370, 304], [348, 282]], HAMMER, { fase: 10, innen: [form(kasten(340, 262, 400, 50), "url(#s)", 0.65), kratzer(370, 140, 340, 150, 34, 6), platzer(374, 290, 22, 4), platzer(708, 146, 18, 6), platzer(700, 286, 16, 9), rostkante([[372, 302], [704, 302]], 11, 5, { seite: -1 }), gravur(600, 270, 90, 15, 14, F.tinte, 0.8, 2.6)] }), abrieb([[370, 130], [706, 116]], 8, M.blank, 5),
        // Gear train in an open window
        loch(kurve([[376, 166, 1], [560, 156, 1], [578, 170], [582, 240], [570, 282, 1], [384, 286, 1], [370, 270]], true), HAMMER), clip(kurve([[376, 166, 1], [560, 156, 1], [578, 170], [582, 240], [570, 282, 1], [384, 286, 1], [370, 270]], true), [zahnrad(536, 188, 34, 12, M.messing, 0.2), zahnrad(548, 256, 34, 12, M.guss, 0.1), zahnrad(446, 226, 62, 20, M.stahl, 0.06)].flat()), linie(kurve([[376, 166, 1], [560, 156, 1], [578, 170], [582, 240], [570, 282, 1], [384, 286, 1], [370, 270]], true), 4),
        // Crank
        strang("M446 226L366 262", 14, M.stahl), teil(kreisPfad(446, 226, 15), M.stahl, { schatten: 6, licht: 3 }), schraube(446, 226, 8, { art: "sechs" }), teil(kreisPfad(362, 264, 22), M.rotlack, { schatten: 9, licht: 5, innen: [form(kreisPfad(355, 256, 6), "#FFFFFF", 0.85)] }),
        // Feeder with cartridge belt
        loch(kasten(604, 208, 116, 50, 7)), clip(kasten(604, 208, 116, 50, 7), [0, 1, 2, 3].map(i => patrone(612, 218 + i * 13, 100, 6))), linie(kasten(604, 208, 116, 50, 7), 3.6), ...schrauben([[600, 146], [708, 140], [596, 284], [366, 156], [668, 192]], 7, { art: "sechs", rost: 0 }), teil(kasten(612, 148, 84, 12, 4), M.stahl, { schatten: 4, licht: 2 }), teil(kasten(642, 140, 20, 28, 5), M.stahl, { schatten: 5, licht: 3 }),
        muffe(904, 944, 196, 46, M.stahl, { n: 8 })
    ].flat()
}

export const WAFFEN = G