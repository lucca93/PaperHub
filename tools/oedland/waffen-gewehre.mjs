// Rifles: Forester, Steppe runner, Sergeant, Longears, Needle stick. Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
const { F, M } = B, { abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, gruppe, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, misch, mit, muendung, muffe, naht, niete, nieten, nurFein, oese, patrone, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, schiene, schraube, schrauben, spirale, strang, teil, wicklung, wurf, zaehlstriche, zufall, zunge } = B

const G = {}

// ---- Forester: repeating rifle with a walnut stock
G.g_foerster = {
    scale: 1,
    anker: { optik: [566, 163], lauf: [928, 190], griff: [452, 268], magazin: [652, 262], schaft: [404, 230], gehaeuse: [642, 230, 0.9], spezial: [840, 250], vorn: [736, 262], bein: [1040, 208], klinge: [1068, 208, 1] },
    schaft: () => {
        const d = kurve([[410, 197, 1], [372, 205], [338, 209], [306, 201], [286, 197, 1], [180, 210], [62, 232, 1], [56, 300], [66, 398, 1], [150, 374], [250, 330], [318, 290], [362, 270], [410, 264, 1]], true)
        // Oak leaf with round lobes along the midrib from (106, 330) to (238, 268)
        const l = (t, q) => [106 + 132 * t - q * 0.42, 330 - 62 * t - q * 0.9], blatt = kurve([[...l(0, 0), 1], l(0.14, 9), l(0.24, 24), l(0.36, 14), l(0.48, 31), l(0.6, 16), l(0.74, 25), l(0.86, 12), l(1.02, 0), l(0.88, -13), l(0.74, -26), l(0.62, -15), l(0.48, -32), l(0.36, -14), l(0.24, -23), l(0.12, -9)], true)
        const rippen = "M92 337L236 269" + [0.24, 0.48, 0.74].map(t => { const a = l(t - 0.08, 0), b = l(t, 20), c = l(t, -20); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}M${a[0]} ${a[1]}L${c[0]} ${c[1]}` }).join("")
        return [
            teil(d, M.nuss, { schatten: 16, licht: 5, innen: [
                maserung([[420, 232], [330, 246], [200, 290], [50, 318]], 190, { n: 46, saat: 4 }),
                form(kurve([[60, 398, 1], [150, 352], [250, 306], [330, 272], [410, 250, 1], [410, 300, 1], [60, 420, 1]], true), F.tinte, 0.22),
                form(kurve([[60, 398, 1], [150, 352], [250, 306], [330, 272], [410, 250, 1], [410, 300, 1], [60, 420, 1]], true), "url(#s)", 0.7),
                feder([[296, 203], [180, 215], [74, 236]], 7, { farbe: heller(M.nuss, 0.6), o: 0.75 }), ast(262, 262, 9, F.braun, -14),
                kratzer(90, 250, 150, 60, 9, 3, { farbe: "#E9C79A" }), form(kurve([[340, 209, 1], [350, 232], [380, 240], [410, 240, 1], [410, 197, 1]], true), heller(M.nuss, 0.3), 0.18)
            ] }),
            // Butt plate
            teil(kurve([[66, 230, 1], [48, 232, 1], [40, 300], [50, 402, 1], [70, 399, 1], [60, 300]], true), M.gummi, { schatten: 4, innen: [rillen(43, 43, 246, 390, 1, M.gummi)] }),
            // Carved oak leaf
            nurFein(() => [form(blatt, dunkler(M.nuss, 0.35), 0.75), linie(blatt, 3, dunkler(M.nuss, 0.75)), gruppe(linie(blatt, 1.6, heller(M.nuss, 0.6), 0.8), "translate(1.6 2)"), linie(rippen, 2.4, dunkler(M.nuss, 0.75))]),
            // Leather cartridge loops
            teil(kurve([[262, 200, 1], [276, 196, 1], [352, 211, 1], [352, 274, 1], [322, 288], [274, 316, 1], [262, 260]], true), M.leder, { schatten: 9, licht: 3, schmutz: 0.4 }),
            ...[0, 1, 2, 3].map(i => mit(`rotate(${-96 + i * 1.5} ${282 + i * 19} ${284 - i * 8})`, () => [patrone(282 + i * 19, 284 - i * 8, 78, 7)])),
            ...[0, 1].map(i => teil(kurve([[264, 236 + i * 30, 1], [300, 230 + i * 26], [352, 226 + i * 20, 1], [352, 240 + i * 20, 1], [300, 246 + i * 26], [265, 252 + i * 30, 1]], true), M.lederhell, { schatten: 4, licht: 2, w: 2.2 })),
            nurFein(() => linie("M268 206l0 104M346 216l0 58", 2, heller(M.leder, 0.6), 0.9).replace("/>", ' stroke-dasharray="5 6"/>')),
            oese(118, 384), schraube(118, 380, 5)
        ]
    },
    magazin: () => [
        teil(eckig([[614, 240], [694, 240], [690, 300], [618, 304]]), M.brueniert, { schatten: 8, innen: [rillen(632, 676, 278, 298, 5, M.brueniert), abrieb([[618, 301], [690, 297]], 5, F.stahlhell, 3, { seite: -1 })] }),
        teil(eckig([[608, 299], [698, 294], [700, 306], [610, 312]]), M.stahl, { schatten: 4, licht: 2 })
    ],
    lauf: () => [
        rohr(900, 1372, 190, 15, M.brueniert, { r2: 11, innen: [abrieb([[930, 176], [1370, 180]], 4, F.stahlhell, 5), rostkante([[940, 204], [1080, 203]], 9, 4, { seite: -1 }), rostkante([[1120, 202], [1290, 201]], 6, 9, { seite: -1 }), kratzer(960, 180, 330, 12, 10, 4)] }),
        rohr(1346, 1374, 190, 14, M.stahl, { enden: 4 }), muendung(1374, 190, 13, M.stahl, 0.54),
        // Front sight on a base with a brass bead
        teil(kurve([[1286, 180, 1], [1300, 166], [1312, 148, 1], [1326, 148, 1], [1330, 166], [1338, 180, 1]], true), M.dunkel, { schatten: 4, licht: 2 }), teil(kreisPfad(1319, 146, 6), M.messing, { w: 2.2, schatten: 2, licht: 2, schmutz: 0 }),
        // Sling swivel
        rohr(1084, 1112, 189, 18, M.stahl, { enden: 3 }), oese(1098, 206), schraube(1098, 190, 5)
    ],
    koerper: () => [
        // Barrel root with sliding sight
        rohr(676, 910, 190, 19, M.brueniert, { r2: 16, innen: [abrieb([[690, 172], [900, 175]], 5, F.stahlhell, 9)] }),
        rohr(676, 706, 190, 23, M.brueniert, { enden: 3 }),
        // Fore-end
        teil(kurve([[398, 197, 1], [440, 206, 1], [690, 206, 1], [700, 200, 1], [884, 200, 1], [896, 206], [914, 196, 1], [922, 214], [916, 244], [902, 257, 1], [880, 247], [800, 255], [690, 270, 1], [500, 274], [440, 270], [398, 264, 1]], true), M.nuss, { schatten: 13, licht: 4, innen: [
            maserung([[390, 238], [560, 246], [760, 232], [930, 222]], 84, { n: 44, saat: 11 }), ast(724, 226, 7, F.braun, -4),
            wurf(kurve([[430, 200, 1], [692, 200, 1], [692, 222, 1], [600, 224], [430, 220, 1]], true), 0.32),
            kratzer(620, 224, 250, 26, 10, 6, { farbe: "#E9C79A" }), feder([[704, 206], [800, 207], [880, 206]], 5, { farbe: heller(M.nuss, 0.6), o: 0.8 })
        ] }),
        fischhaut(kurve([[742, 222, 1], [868, 216, 1], [876, 232], [858, 244, 1], [744, 254, 1], [728, 238]], true), M.nuss, { abstand: 8 }),
        // Receiver
        teil(kurve([[430, 176, 1], [446, 168], [468, 166, 1], [512, 166, 1], [520, 178, 1], [606, 178, 1], [614, 166, 1], [672, 166], [690, 172, 1], [690, 212, 1], [430, 214, 1]], true), M.stahl, { schatten: 8, licht: 4, innen: [
            form(kasten(430, 196, 270, 20), dunkler(M.stahl, 0.4), 0.45), form(kasten(430, 196, 270, 20), "url(#s)", 0.5), abrieb([[614, 168], [690, 173]], 6, heller(M.stahl, 0.7), 2), rostkante([[600, 212], [688, 212]], 11, 2, { seite: -1 }), gravur(626, 182, 40, 10, 5, F.tinte, 0.7, 1.8)
        ] }),
        // Bolt with ejection port and cartridge
        teil(kasten(514, 176, 98, 24, 4), M.loch, { schatten: 0, licht: 0, schmutz: 0, wash: 0.2, w: 2.6 }),
        patrone(536, 191, 74, 7), rohr(506, 548, 188, 10, M.blank, { innen: [linie("M516 180v16", 1.8)] }),
        // Bolt handle: out of the receiver bridge, cranked downwards
        teil(kasten(462, 178, 40, 26, 5), M.blank, { schatten: 6, licht: 3 }), strang(kurve([[482, 194, 1], [496, 208], [502, 226], [508, 246, 1]]), 11, M.blank), teil(kreisPfad(510, 256, 15), M.blank, { schatten: 7, licht: 4, innen: [form(kreisPfad(504, 249, 4), "#FFFFFF", 0.8)] }),
        // Cocking piece and safety wing
        rohr(412, 440, 184, 12, M.blank, { enden: 5 }), teil(kurve([[418, 176, 1], [412, 158], [424, 152, 1], [436, 160], [434, 178, 1]], true), M.stahl, { schatten: 4, licht: 2 }),
        // Frame screws, fitting at the transition
        teil(kurve([[396, 206, 1], [420, 208, 1], [428, 236], [420, 262, 1], [396, 260, 1]], true), M.messing, { schatten: 6, licht: 3 }), schraube(410, 221, 6, { farbe: M.messing }), schraube(410, 248, 6, { farbe: M.messing }),
        // Trigger
        zunge(548, 270, 36), strang(kurve([[494, 272, 1], [512, 280], [522, 306], [556, 318], [590, 302], [598, 276, 1]]), 8, M.brueniert), teil(kasten(484, 264, 124, 12, 4), M.brueniert, { schatten: 4, licht: 2 }), schraube(498, 270, 5), schraube(600, 270, 5),
        // Sight: base with leaf sight
        teil(eckig([[742, 176], [752, 164], [826, 164], [836, 176]]), M.dunkel, { schatten: 4, licht: 2 }), teil(eckig([[762, 164], [768, 146], [776, 146], [782, 164]]), M.stahl, { schatten: 3, licht: 2, w: 2.4 }), schraube(812, 170, 4),
        // Barrel sleeve
        muffe(894, 928, 190, 22, M.stahl)
    ]
}

// ---- Steppe runner: lever action with brass receiver, rawhide and horsehair
G.g_steppe = {
    scale: 1,
    anker: { optik: [560, 160], lauf: [926, 186], griff: [462, 262], magazin: [636, 262], schaft: [440, 220], gehaeuse: [548, 214], spezial: [836, 250], vorn: [744, 252], bein: [1040, 206], klinge: [1068, 206, 1] },
    schaft: () => [
        teil(kurve([[446, 188, 1], [400, 196], [330, 208], [282, 208, 1], [160, 214], [62, 226, 1], [78, 262], [82, 312], [62, 384, 1], [80, 390, 1], [190, 346], [310, 292], [390, 262], [446, 256, 1]], true), M.esche, { schatten: 15, licht: 5, innen: [
            maserung([[450, 222], [330, 244], [200, 280], [60, 310]], 170, { n: 50, saat: 17, farbe: "#8A6238" }), form(kurve([[70, 392, 1], [190, 330], [310, 278], [446, 244, 1], [446, 300, 1], [70, 420, 1]], true), F.tinte, 0.2), form(kurve([[70, 392, 1], [190, 330], [310, 278], [446, 244, 1], [446, 300, 1], [70, 420, 1]], true), "url(#s)", 0.65), kratzer(100, 236, 150, 90, 10, 3), feder([[270, 212], [170, 220], [80, 232]], 7, { farbe: "#F6E6BD", o: 0.8 })
        ] }),
        teil(kurve([[70, 224, 1], [54, 226, 1], [70, 266], [73, 312], [54, 388, 1], [72, 392, 1], [92, 314], [88, 262]], true), M.messing, { schatten: 6, licht: 3 }), schraube(76, 246, 5, { farbe: M.messing }), schraube(76, 360, 5, { farbe: M.messing }),
        // Decorative nails as a diamond with a running animal
        ...nieten([[144, 292], [160, 262], [182, 242], [206, 234], [230, 240], [246, 256], [254, 280], [244, 302], [222, 314], [194, 322], [164, 318]], 5, M.messing),
        // Running antelope, burnt in
        nurFein(() => form(kurve([[170, 282], [178, 275], [194, 275], [205, 270], [212, 261, 1], [217, 257], [226, 260], [229, 264, 1], [220, 267], [215, 276], [210, 285], [196, 286], [182, 287], [173, 289]], true), "#5E3A1E") + federn([[[207, 282], [220, 288], [231, 285]], [[204, 284], [214, 294], [224, 297]], [[176, 285], [164, 292], [154, 291]], [[180, 286], [170, 298], [160, 303]]], 4.6, { farbe: "#5E3A1E", ab: 0.4 }) + federn([[[216, 259], [206, 251], [194, 251]], [[219, 258], [211, 247], [200, 244]], [[172, 281], [165, 277], [161, 279]]], 3.4, { farbe: "#5E3A1E" })),
        wicklung([[390, 226], [336, 240], [292, 254]], t => 66 + t * 26, 7, "#C9A878", { schraeg: 0.7, wulst: 2, saat: 6, schmutz: 0.4 }), nurFein(() => linie("M306 222l12 14M318 220l-14 18M330 218l12 14M342 216l-14 18M354 214l12 14M366 212l-14 18", 3, "#6A4526"))
    ].flat(),
    magazin: () => [
        rohr(870, 1236, 228, 14, M.brueniert, { innen: [abrieb([[900, 216], [1230, 216]], 5, F.stahlhell, 4), rostkante([[900, 241], [1100, 241]], 8, 7, { seite: -1 })] }), rohr(1228, 1250, 228, 16, M.messing, { enden: 5 }), schraube(1239, 228, 6, { farbe: M.messing }),
        teil(kurve([[1138, 180, 1], [1172, 180, 1], [1174, 236], [1155, 250], [1136, 236]], true), M.messing, { schatten: 7, licht: 3 }), schraube(1155, 212, 6, { farbe: M.messing })
    ],
    lauf: () => [
        rohr(896, 1352, 186, 16, M.brueniert, { r2: 13, innen: [abrieb([[930, 171], [1350, 174]], 5, F.stahlhell, 5), kratzer(950, 176, 330, 14, 10, 4), rostkante([[1200, 199], [1340, 198]], 6, 3, { seite: -1 })] }), rohr(1336, 1354, 186, 16, M.brueniert, { enden: 4 }), muendung(1355, 186, 14, M.stahl),
        teil(kurve([[1286, 174, 1], [1296, 160], [1304, 142, 1], [1318, 142, 1], [1324, 160], [1332, 174, 1]], true), M.messing, { schatten: 4, licht: 2 })
    ],
    // Loop of the lever, wrapped, the tassel in it. A grip module takes its place, otherwise it would be hidden behind it
    griff: () => [
        strang(kurve([[522, 310, 1], [508, 300], [494, 290], [462, 284], [410, 292], [382, 318], [390, 350], [430, 366], [476, 356], [502, 330], [514, 306, 1]]), 13, M.brueniert), wicklung([[398, 302], [383, 320], [386, 344], [408, 360], [440, 366]], 19, 9, M.leder, { schraeg: 0.3, wulst: 2, saat: 5 }),
        strang("M462 262V276", 5, M.stahl), quaste(462, 274, 74, 34, "#5E4636", 4)
    ],
    koerper: () => [
        rohr(640, 904, 186, 20, M.brueniert, { r2: 18, innen: [abrieb([[660, 168], [900, 170]], 5, F.stahlhell, 9)] }),
        // Trigger guard. The loop of the lever is the base part at the slot griff
        zunge(556, 266, 34, M.blank), strang(kurve([[614, 258, 1], [614, 292], [590, 312], [546, 316], [512, 306], [496, 290], [490, 262, 1]]), 13, M.brueniert),
        // Fore-end around the magazine tube
        teil(kurve([[640, 204, 1], [886, 204, 1], [892, 224], [886, 246, 1], [800, 254], [640, 260, 1]], true), M.esche, { schatten: 13, licht: 4, innen: [maserung([[640, 228], [760, 230], [890, 226]], 62, { n: 34, saat: 12, farbe: "#8A6238" }), wurf(kasten(640, 200, 250, 12), 0.35), kratzer(680, 218, 180, 26, 8, 6)] }),
        ...[700, 722, 744, 766, 788, 810].map(x => feder([[x + 6, 218], [x, 236], [x - 4, 250]], 5, { farbe: "#6A4526" })), teil(kasten(866, 198, 26, 56, 5), M.messing, { schatten: 7, licht: 3 }), schraube(879, 226, 6, { farbe: M.messing }),
        // Tap
        teil(kurve([[476, 176, 1], [450, 160], [430, 134], [408, 126, 1], [414, 112], [438, 116], [458, 134], [490, 152], [500, 176, 1]], true), M.stahl, { schatten: 6, licht: 3, innen: [rillen(414, 436, 112, 128, 5, M.stahl, { schraeg: 5 })] }),
        // Brass receiver
        teil(kurve([[436, 184, 1], [456, 166, 1], [640, 166, 1], [656, 176, 1], [656, 262, 1], [620, 272, 1], [476, 272, 1], [436, 258, 1]], true), M.messing, { schatten: 14, licht: 5, schmutz: 0.4, innen: [
            abrieb([[456, 168], [640, 168]], 7, "#F6E2A6", 3), kratzer(450, 180, 180, 70, 16, 7, { farbe: "#F6E8C0" }), form(kurve([[430, 240, 1], [520, 250], [656, 236, 1], [656, 280, 1], [430, 280, 1]], true), "url(#s)", 0.6),
            // Sun above grass
            nurFein(() => linie("M500 240a28 28 0 0 1 56 0M528 204v-12M508 210l-8 -9M548 210l8 -9M494 224l-11 -5M562 224l11 -5", 3, dunkler(M.messing, 0.7)) + federn(Array.from({ length: 19 }, (_, i) => [[462 + i * 8, 254], [464 + i * 8, 246], [466 + i * 8 + (i % 3 - 1) * 5, 236 + i * 7 % 6]]), 3.6, { farbe: dunkler(M.messing, 0.7) }))
        ] }),
        rohr(462, 600, 163, 9, M.blank), teil(kurve([[586, 228, 1], [630, 222, 1], [642, 234], [630, 250, 1], [590, 252], [578, 240]], true), M.stahl, { schatten: 5, licht: 3 }), linie("M592 240H624", 2.4), ...schrauben([[454, 200], [454, 246], [642, 190], [600, 262]], 6, { farbe: M.messing }),
        // Eyelet of the saddle ring
        teil(kreisPfad(470, 222, 7), M.stahl, { schatten: 3, licht: 2 }),
        teil(eckig([[690, 170], [700, 158], [768, 158], [778, 170]]), M.brueniert, { schatten: 4, licht: 2 }), teil(eckig([[708, 158], [712, 140], [719, 140], [723, 148], [729, 148], [733, 140], [740, 140], [744, 158]]), M.stahl, { schatten: 3, licht: 2, w: 2.4 }),
        muffe(890, 926, 186, 23, M.stahl)
    ]
}

// ---- Sergeant: grey-painted service rifle with shield, numbers and tally
const GRAU = "#A3AEA9", STAHLBLAU = "#667A86"
G.g_wacht = {
    scale: 1,
    anker: { optik: [560, 146], lauf: [936, 190], griff: [466, 252], magazin: [652, 278], schaft: [428, 212], gehaeuse: [586, 222, 0.95], spezial: [856, 248], vorn: [752, 252], bein: [1040, 211], klinge: [1068, 212, 1] },
    schaft: () => [
        teil(kurve([[434, 176, 1], [330, 182], [250, 184, 1], [70, 192, 1], [70, 352, 1], [180, 336], [280, 304], [340, 268], [434, 252, 1]], true), GRAU, { schatten: 16, licht: 5, innen: [
            form(kurve([[70, 340, 1], [190, 318], [290, 282], [350, 246], [434, 232, 1], [434, 300, 1], [70, 380, 1]], true), "url(#s)", 0.7), form(kurve([[70, 340, 1], [190, 318], [290, 282], [350, 246], [434, 232, 1], [434, 300, 1], [70, 380, 1]], true), F.tinte, 0.16),
            // Paint gone, wood underneath
            ...[[92, 338, 26, 3], [300, 188, 24, 5], [250, 306, 20, 8], [404, 246, 18, 2]].map(([x, y, r, z]) => platzer(x, y, r, z, M.eiche)), maserung([[434, 214], [250, 240], [70, 270]], 150, { n: 26, saat: 3, farbe: "#56625E", kraft: 0.55 }), kratzer(110, 210, 290, 90, 16, 4),
            linie("M250 184Q262 214 330 220T434 212", 3, dunkler(GRAU, 0.5), 0.8),
            // Shield with a bar
            form(kurve([[142, 224, 1], [166, 218], [192, 224, 1], [190, 262], [167, 288, 1], [144, 262]], true), F.knochen, 0.95), form(eckig([[142, 240], [192, 240], [191, 253], [143, 253]]), dunkler(GRAU, 0.55)), kratzer(138, 222, 50, 56, 7, 9, { farbe: GRAU, winkel: 30 }), zaehlstriche(222, 222, 30, 12, F.knochen, 0.95)
        ] }),
        teil(kasten(54, 186, 22, 172, 4), M.stahl, { schatten: 6, licht: 3, innen: [rostkante([[56, 356], [74, 356]], 12, 3, { seite: -1 })] }), schraube(65, 212, 6), schraube(65, 334, 6), oese(212, 326), teil(kasten(196, 318, 34, 12, 3), M.stahl, { schatten: 3, licht: 2 }),
        // Number plate
        teil(kasten(330, 194, 74, 30, 4), M.weiss, { schatten: 4, licht: 2, w: 2.6 }), gravur(342, 203, 52, 13, 7, F.tinte, 0.9, 2.6), niete(336, 209, 3), niete(398, 209, 3)
    ],
    griff: () => {
        const d = kurve([[424, 244, 1], [510, 244, 1], [506, 286], [490, 336], [484, 388, 1], [412, 396, 1], [414, 344], [430, 294]], true)
        return [teil(d, "#8A4630", { schatten: 12, licht: 4, innen: [feder([[438, 260], [430, 310], [422, 380]], 8, { farbe: "#D08A66", o: 0.8 }), ...[286, 300, 314, 328, 342, 356].map(y => [feder([[430 - (y - 286) * 0.16, y], [462, y + 3], [500 - (y - 286) * 0.3, y - 2]], 4.6), feder([[430 - (y - 286) * 0.16, y + 4], [462, y + 7], [500 - (y - 286) * 0.3, y + 2]], 2, { farbe: "#D9987A" })])] }), schraube(466, 268, 7), schraube(448, 376, 6)]
    },
    magazin: () => [
        teil(kurve([[608, 250, 1], [696, 250, 1], [700, 320], [712, 382, 1], [628, 396, 1], [612, 330]], true), M.stahl, { schatten: 12, licht: 4, innen: [...[0, 1, 2].map(i => linie(kurve([[626 + i * 24, 288, 1], [628 + i * 24, 330], [640 + i * 24, 384, 1]]), 5, dunkler(M.stahl, 0.5), 0.8)), ...[0, 1, 2].map(i => linie(kurve([[630 + i * 24, 288, 1], [632 + i * 24, 330], [644 + i * 24, 384, 1]]), 2, heller(M.stahl, 0.7), 0.8)), rostkante([[612, 330], [628, 394]], 8, 4), kratzer(620, 290, 70, 80, 9, 8)] }),
        teil(eckig([[622, 390], [716, 374], [720, 390], [626, 406]]), M.brueniert, { schatten: 5, licht: 3 })
    ],
    lauf: () => [
        rohr(900, 1330, 190, 15, M.brueniert, { r2: 14, innen: [abrieb([[940, 176], [1320, 177]], 5, F.stahlhell, 5), kratzer(1070, 180, 150, 16, 7, 4)] }), rohr(890, 1046, 160, 10, M.stahl, { innen: [abrieb([[900, 151], [1040, 151]], 4, "#FFFFFF", 5)] }),
        platte([[1030, 146], [1066, 146], [1076, 176], [1076, 208], [1026, 208], [1026, 156]], GRAU, { fase: 5 }), schraube(1050, 164, 6), schraube(1052, 196, 5, { art: "stift" }),
        // Bayonet mount, front sight base, flash hider
        teil(eckig([[1150, 200], [1206, 200], [1206, 214], [1192, 214], [1192, 222], [1164, 222], [1164, 214], [1150, 214]]), M.stahl, { schatten: 4, licht: 2 }),
        teil(kurve([[1216, 178, 1], [1238, 150], [1246, 116, 1], [1266, 116, 1], [1276, 150], [1286, 178, 1]], true) + kreisPfad(1254, 158, 9), GRAU, { schatten: 7, licht: 3 }), teil(eckig([[1250, 118], [1252, 100], [1260, 100], [1262, 118]]), M.dunkel, { w: 2.4, schatten: 2, licht: 1 }), rohr(1212, 1290, 190, 18, GRAU, { enden: 4 }),
        rohr(1318, 1386, 190, 20, M.brueniert, { enden: 5 }), loch([1334, 1352, 1370].map(x => kasten(x - 5, 176, 9, 28, 4)).join(""), M.stahl)
    ],
    koerper: () => [
        zunge(556, 250, 42, M.blank), strang(kurve([[512, 250, 1], [514, 290], [532, 308], [570, 310], [594, 292], [600, 250, 1]]), 9, M.brueniert),
        rohr(700, 912, 190, 18, M.brueniert), rohr(700, 912, 160, 11, M.stahl),
        // Handguard: sheet metal with slotted holes on top, wood below
        teil(kurve([[704, 198, 1], [900, 198, 1], [906, 220], [896, 244, 1], [800, 252], [704, 256, 1]], true), GRAU, { schatten: 13, licht: 4, innen: [maserung([[704, 226], [800, 226], [906, 222]], 60, { n: 14, saat: 8, farbe: "#56625E", kraft: 0.6 }), platzer(866, 240, 20, 4, M.eiche), platzer(716, 206, 12, 9, M.eiche), kratzer(730, 208, 150, 34, 9, 3), linie("M728 226H836M728 233H836", 2.6, dunkler(GRAU, 0.6), 0.9), form(eckig([[846, 190], [862, 190], [858, 256], [842, 256]]), M.rotlack, 0.92), form(eckig([[868, 190], [876, 190], [872, 256], [864, 256]]), F.knochen, 0.95), kratzer(840, 200, 40, 40, 6, 21, { farbe: GRAU }), form(kasten(836, 238, 60, 20), "url(#s)", 0.6)] }),
        teil(eckig([[704, 150], [892, 150], [900, 158], [900, 196], [704, 196]]), GRAU, { schatten: 9, licht: 4, innen: [abrieb([[704, 152], [892, 152]], 6, M.blank, 4), kratzer(710, 154, 180, 36, 9, 13)] }), loch([728, 762, 796, 830, 864].map(x => kasten(x - 10, 165, 22, 15, 7)).join(""), GRAU),
        // Magazine well and receiver
        platte([[592, 236], [712, 236], [706, 282], [598, 282]], STAHLBLAU, { fase: 5 }),
        platte([[424, 178], [442, 156], [694, 156], [708, 168], [708, 240], [686, 254], [440, 254], [424, 240]], STAHLBLAU, { fase: 8, innen: [form(kasten(420, 222, 300, 34), "url(#s)", 0.65), kratzer(450, 170, 230, 70, 18, 6), rostkante([[440, 252], [600, 252]], 9, 5, { seite: -1 }), gravur(600, 226, 84, 14, 3, F.knochen, 0.95, 2.8)] }), abrieb([[442, 158], [694, 158]], 7, M.blank, 3),
        // Cover with beads, cocking slot
        teil(eckig([[446, 158], [452, 144], [672, 144], [682, 158]]), M.brueniert, { schatten: 5, licht: 3, innen: [rillen(476, 650, 146, 156, 12, M.brueniert)] }),
        loch(kasten(562, 176, 124, 18, 7)), rohr(604, 688, 185, 7, M.blank, { schmutz: 0 }), rohr(572, 606, 185, 5, M.messing, { schmutz: 0 }), teil(kasten(586, 174, 20, 26, 5), M.blank, { schatten: 6, licht: 3 }), linie(kasten(562, 176, 124, 18, 7), 3),
        teil(kreisPfad(478, 228, 11), M.stahl, { schatten: 4, licht: 2 }), teil(eckig([[474, 222], [508, 212], [512, 220], [480, 234]]), M.stahl, { schatten: 3, licht: 2, w: 2.6 }), ...schrauben([[442, 182], [442, 236], [694, 226]], 6), schraube(612, 262, 5, { art: "stift" }), schraube(694, 262, 5, { art: "stift" }),
        // Sight drum
        teil(eckig([[694, 152], [700, 138], [744, 138], [752, 152]]), M.dunkel, { schatten: 4, licht: 2 }), teil(kreisPfad(722, 132, 13), M.stahl, { schatten: 5, licht: 3 }), nurFein(() => linie("M722 122v5M731 126l-3 3M713 126l3 3M722 137v5M732 132h-4M712 132h4", 2)),
        muffe(900, 936, 190, 23, M.stahl)
    ]
}

// ---- Longears: light ash wood, thumbhole stock, two tall sight ears
const OHR = (x, y, h, q = 1) => kurve([[x - 14 * q, y, 1], [x - 23 * q, y - h * 0.4], [x - 17 * q, y - h * 0.78], [x + 1, y - h, 1], [x + 15 * q, y - h * 0.74], [x + 18 * q, y - h * 0.38], [x + 12 * q, y, 1]], true)
const ohren = (x, y, h, q) => [teil(OHR(x - 24 * q, y, h * 0.94, q), dunkler(M.stahl, 0.18), { schatten: 6 * q, licht: 3 }), teil(OHR(x, y, h, q), M.stahl, { schatten: 7 * q, licht: 3, innen: [form(OHR(x + 1, y - h * 0.1, h * 0.74, q * 0.56), M.kupfer), form(OHR(x + 5 * q, y - h * 0.1, h * 0.68, q * 0.32), dunkler(M.kupfer, 0.5), 0.6), linie(OHR(x + 1, y - h * 0.1, h * 0.74, q * 0.56), 2)] })]
G.g_langohr = {
    scale: 1,
    anker: { optik: [560, 148], lauf: [928, 180], griff: [464, 240], magazin: [636, 246], schaft: [452, 214], gehaeuse: [630, 218, 0.95], spezial: [850, 236], vorn: [742, 244], bein: [1040, 198], klinge: [1068, 200, 1] },
    schaft: () => [
        teil(kurve([[462, 190, 1], [410, 204], [366, 202], [346, 180, 1], [326, 166], [180, 162], [66, 176, 1], [58, 262], [70, 354, 1], [190, 330], [296, 330], [370, 352], [440, 372, 1], [446, 326, 1], [386, 312], [342, 290], [330, 264], [348, 240], [400, 236], [462, 242, 1]], true), "#DCC08C", { schatten: 13, licht: 5, innen: [
            maserung([[470, 214], [360, 216], [220, 250], [60, 270]], 210, { n: 58, saat: 23, farbe: "#9A7446" }), kratzer(90, 190, 230, 120, 14, 5), ast(150, 280, 9, "#9A7446", -8), linie(kurve([[340, 184, 1], [330, 214], [270, 232], [180, 226], [110, 238]]), 3.4, "#8A6238", 0.85), linie(kurve([[343, 188, 1], [333, 218], [272, 236], [180, 230], [110, 242]]), 1.8, "#F8EAC4", 0.9)
        ] }),
        teil(kurve([[70, 172, 1], [50, 176, 1], [42, 262], [52, 360, 1], [74, 357, 1], [62, 262]], true), M.leder, { schatten: 5, licht: 2 }),
        // Fur around the butt
        nurFein(() => { const z = zufall(12), h = []; for (let i = 0; i < 70; i++) { const x = 204 + z() * 52, y = 170 + z() * 158; h.push([[x, y], [x + z.um(5) - 3, y + 9], [x + z.um(8) - 5, y + 20]]) } return teil(kurve([[202, 160, 1], [258, 160, 1], [264, 200], [256, 250], [264, 300], [258, 334, 1], [240, 342], [222, 332], [200, 344, 1], [194, 290], [204, 240], [194, 200]], true), "#A9957C", { schatten: 14, licht: 3, innen: [federn(h, 3, { farbe: "#6B5846" }), federn(h.map(p => p.map(q => [q[0] - 4, q[1] + 3])), 2, { farbe: "#E3D3B8" })] }) }), strang("M206 176Q232 186 260 176", 5, M.leder), strang("M202 318Q230 328 262 316", 5, M.leder)
    ],
    griff: () => [
        teil(kurve([[424, 230, 1], [504, 230, 1], [500, 262], [488, 284], [492, 306], [480, 324], [484, 346], [474, 362], [476, 388, 1], [404, 384, 1], [408, 330], [418, 276]], true), "#DCC08C", { schatten: 12, licht: 4, innen: [maserung([[464, 220], [452, 300], [436, 390]], 90, { n: 30, saat: 6, farbe: "#9A7446" })] }),
        wicklung([[460, 262], [451, 306]], 82, 5, "#C9855A", { schraeg: 0.4, wulst: 2, saat: 3 }), schraube(442, 350, 6), teil(kurve([[400, 374, 1], [440, 380], [480, 378, 1], [484, 394, 1], [440, 398], [398, 392, 1]], true), M.leder, { schatten: 6, licht: 3 })
    ],
    magazin: () => [teil(eckig([[598, 226], [676, 226], [670, 304], [606, 308]]), M.brueniert, { schatten: 9, licht: 3, innen: [rillen(620, 660, 262, 300, 4, M.brueniert, { w: 4.4 }), abrieb([[606, 306], [670, 302]], 6, F.stahlhell, 3, { seite: -1 })] }), teil(eckig([[600, 302], [676, 297], [680, 310], [602, 316]]), M.kupfer, { schatten: 4, licht: 2 })],
    lauf: () => [
        rohr(900, 1386, 180, 14, M.blank, { r2: 10, innen: [abrieb([[930, 168], [1380, 171]], 4, "#FFFFFF", 5), kratzer(950, 172, 340, 12, 8, 4), rostkante([[1000, 193], [1120, 192]], 6, 3, { seite: -1 })] }),
        // Swinging weight, front ears
        rohr(1086, 1142, 180, 21, M.kupfer, { enden: 6, innen: [rillen(1096, 1132, 162, 198, 5, M.kupfer)] }), rohr(1306, 1344, 180, 17, M.stahl, { enden: 4 }), ...ohren(1330, 166, 56, 0.6), rohr(1366, 1382, 180, 13, M.stahl, { enden: 4 }), muendung(1382, 180, 12, M.stahl, 0.54)
    ],
    koerper: () => [
        rohr(676, 906, 180, 19, M.blank, { r2: 17, innen: [abrieb([[690, 163], [900, 165]], 5, "#FFFFFF", 9)] }),
        zunge(536, 240, 40, M.messing), zunge(566, 240, 32, M.blank, 8), strang(kurve([[506, 240, 1], [508, 276], [526, 296], [566, 298], [590, 280], [596, 240, 1]]), 8, M.stahl),
        // Slim fore-end
        teil(kurve([[440, 194, 1], [694, 196, 1], [890, 194, 1], [908, 204], [902, 224, 1], [860, 236], [700, 246], [440, 246, 1]], true), "#DCC08C", { schatten: 12, licht: 4, innen: [maserung([[440, 220], [660, 222], [900, 214]], 56, { n: 44, saat: 31, farbe: "#9A7446" }), wurf(kasten(440, 192, 252, 15), 0.34), kratzer(640, 208, 240, 28, 9, 6), linie("M704 230L880 220", 3, "#8A6238", 0.85)] }),
        ...[[806, 0], [834, 1]].map(([x, i]) => klebeband(x, 190, 240, 24, i ? M.rotlack : M.weiss, { lagen: 1, schraeg: 8, saat: 4 + i })),
        // Receiver with straight-pull bolt
        rohr(446, 694, 182, 30, M.stahl, { enden: 7, innen: [kratzer(460, 160, 210, 40, 14, 6), gravur(462, 190, 66, 12, 9), rostkante([[560, 211], [690, 211]], 8, 4, { seite: -1 })] }), loch(kasten(566, 160, 100, 30, 6)), clip(kasten(566, 160, 100, 30, 6), [rohr(556, 612, 178, 14, M.blank, { schmutz: 0 }), patrone(612, 178, 70, 8)]), linie(kasten(566, 160, 100, 30, 6), 3),
        teil(kasten(516, 172, 38, 20, 5), M.blank, { schatten: 5, licht: 3 }), strang(kurve([[534, 182, 1], [528, 204], [512, 222, 1]]), 9, M.blank), teil(kreisPfad(508, 230, 15), M.rotholz, { schatten: 7, licht: 4, innen: [feder([[498, 226], [506, 220]], 4, { farbe: "#E7B08C" })] }),
        teil(kurve([[428, 192, 1], [420, 176], [430, 158], [452, 154, 1], [456, 206, 1], [436, 208, 1]], true), M.stahl, { schatten: 6, licht: 3 }), schraube(460, 226, 6), schraube(684, 224, 6), ...ohren(728, 164, 104, 1), rohr(694, 750, 170, 14, M.stahl, { enden: 4 }), schraube(716, 171, 5),
        muffe(892, 928, 180, 22, M.stahl)
    ]
}

// ---- Needle stick: petrol-blue chassis, barrel like a sewing needle, red thread
const ROT = "#C23A28", PETROL = "#4E8D90"
G.g_nadel = {
    scale: 1,
    anker: { optik: [560, 134], lauf: [934, 184], griff: [464, 242], magazin: [654, 242], schaft: [396, 198], gehaeuse: [598, 212, 0.95], spezial: [858, 236], vorn: [778, 246], bein: [1034, 211], klinge: [1068, 213, 1] },
    schaft: () => [
        // Ground spur at the back
        rohrVon([118, 330], [118, 424], 8, M.stahl), teil(eckig([[106, 418], [130, 418], [122, 456], [116, 456]]), M.blank, { schatten: 4, licht: 2 }), rohrVon([118, 346], [118, 372], 14, M.brueniert, { innen: [rillen(122, 142, 334, 358, 5, M.brueniert, { w: 2.4 })] }),
        rohrVon([92, 322], [404, 226], 12, PETROL), rohr(84, 410, 194, 15, PETROL, { innen: [abrieb([[100, 180], [400, 180]], 6, M.blank, 5), kratzer(110, 184, 270, 18, 10, 3)] }),
        teil(kurve([[196, 206, 1], [226, 206, 1], [236, 276, 1], [206, 288, 1]], true), PETROL, { schatten: 7, licht: 3 }), schraube(216, 222, 6, { art: "sechs" }), schraube(222, 264, 6, { art: "sechs" }),
        // Cheek rest with adjusting screws, bandaged
        rohrVon([190, 190], [190, 152], 8, M.blank), rohrVon([302, 190], [302, 152], 8, M.blank), teil(kurve([[140, 130, 1], [160, 118], [330, 118], [350, 132, 1], [346, 154], [330, 162, 1], [150, 162, 1], [138, 150]], true), M.leder, { schatten: 11, licht: 4 }), wicklung([[186, 140], [306, 140]], 46, 6, M.weiss, { schraeg: 0.3, wulst: 2, saat: 9, schmutz: 0.45 }),
        teil(kreisPfad(302, 194, 13), M.blank, { schatten: 5, licht: 3 }), schraube(302, 194, 7),
        teil(kurve([[62, 158, 1], [92, 154, 1], [96, 250], [94, 346, 1], [66, 350, 1], [56, 254]], true), M.brueniert, { schatten: 9, licht: 3 }), teil(kurve([[64, 156, 1], [44, 160, 1], [36, 254], [46, 350, 1], [68, 350, 1], [58, 254]], true), M.leder, { schatten: 6, licht: 3, innen: [rillen(46, 46, 180, 330, 1, M.leder)] }), schraube(80, 178, 6), schraube(82, 328, 6)
    ],
    griff: () => [
        teil(kurve([[424, 234, 1], [508, 234, 1], [504, 270], [490, 296], [492, 318], [478, 344], [474, 396, 1], [404, 402, 1], [408, 346], [424, 290]], true), "#4B5A60", { schatten: 11, licht: 4, innen: [feder([[438, 250], [428, 310], [416, 384]], 7, { farbe: "#9FB0B3", o: 0.8 })] }),
        fischhaut(kurve([[440, 268, 1], [488, 268, 1], [476, 306], [464, 372, 1], [420, 376, 1], [426, 320]], true), "#4B5A60", { abstand: 8 }), schraube(468, 254, 6)
    ],
    magazin: () => [
        teil(eckig([[600, 226], [710, 226], [704, 318], [608, 322]]), PETROL, { schatten: 10, licht: 4, innen: [platzer(620, 312, 16, 3), kratzer(610, 250, 86, 60, 9, 5)] }), loch([0, 1, 2].map(i => kasten(626, 258 + i * 19, 56, 9, 4)).join(""), PETROL), form([0, 1, 2].map(i => kasten(630, 260 + i * 19, 40, 5, 2)).join(""), M.messing),
        teil(eckig([[602, 316], [708, 312], [712, 326], [604, 332]]), M.stahl, { schatten: 5, licht: 2 })
    ],
    lauf: () => [
        rohr(900, 1300, 184, 23, M.blank, { r2: 13, innen: [...[[-0.5, 6], [0.12, 7]].map(([q, w]) => { const y = x => 184 + (23 - (x - 900) * 0.025) * q; return [feder([[1072, y(1072)], [1160, y(1160)], [1276, y(1276)]], w, { farbe: dunkler(M.stahl, 0.45) }), feder([[1072, y(1072) + 4], [1160, y(1160) + 4], [1276, y(1276) + 3]], 2.4, { farbe: "#FFFFFF" })] }), kratzer(940, 172, 320, 22, 10, 6)] }),
        // Red thread, wound tight, then loose through the eye of the needle
        wicklung([[972, 184], [1052, 184]], t => 43 - t * 4, 15, ROT, { schraeg: 0.4, wulst: 1.6, saat: 4, schmutz: 0.15, w: 2 }),
        strang(kurve([[1050, 200, 1], [1090, 232], [1160, 236], [1240, 216], [1322, 186, 1]]), 4.6, ROT, { glanz: 0.5 }),
        // Head of the needle as a muzzle with an eye
        teil(kurve([[1284, 168, 1], [1306, 158], [1342, 160], [1384, 177, 1], [1384, 191, 1], [1342, 208], [1306, 210], [1284, 200, 1]], true) + kurve([[1304, 184], [1314, 175], [1344, 176], [1356, 184], [1344, 192], [1314, 193]], true), M.blank, { schatten: 9, licht: 4 }),
        strang(kurve([[1322, 192, 1], [1326, 222], [1312, 248], [1322, 274], [1310, 300]]), 4.6, ROT, { glanz: 0.5 }), nurFein(() => federn([[[1310, 298], [1304, 310], [1306, 318]], [[1310, 298], [1312, 312], [1310, 322]], [[1310, 298], [1316, 308], [1318, 316]]], 3, { farbe: ROT })),
        teil(eckig([[1244, 174], [1248, 142], [1256, 142], [1260, 173]]), M.dunkel, { schatten: 3, licht: 2, w: 2.6 }), strang(kreisPfad(1252, 134, 11), 4, M.dunkel)
    ],
    koerper: () => [
        rohr(730, 906, 184, 26, M.blank, { r2: 24, innen: [abrieb([[740, 160], [900, 162]], 5, "#FFFFFF", 9)] }),
        zunge(556, 240, 42, M.blank, 9), strang(kurve([[512, 240, 1], [514, 280], [530, 300], [570, 302], [594, 284], [600, 240, 1]]), 9, PETROL),
        // Front part with lightening cuts
        teil(eckig([[726, 200], [890, 200], [904, 212], [904, 226], [884, 240], [726, 254]]), PETROL, { schatten: 10, licht: 4, innen: [platzer(888, 234, 14, 6), kratzer(740, 206, 150, 36, 8, 3), wurf(kasten(726, 196, 190, 12), 0.35)] }), loch([748, 790, 832].map((x, i) => kasten(x, 219, 32, 15 - i * 2, 6)).join(""), PETROL), schraube(738, 210, 5), schraube(880, 214, 5),
        // Bolt with a ball
        rohr(344, 430, 176, 17, M.blank, { enden: 5, innen: [rillen(352, 376, 162, 190, 4, M.blank)] }),
        platte([[396, 156], [414, 138], [718, 138], [738, 154], [738, 228], [708, 246], [410, 246], [396, 232]], PETROL, { fase: 9, innen: [form(kasten(390, 212, 350, 36), "url(#s)", 0.65), platzer(414, 238, 24, 4), platzer(722, 150, 16, 8), platzer(500, 146, 13, 2), kratzer(430, 150, 280, 80, 22, 6), gravur(560, 206, 92, 14, 6, F.knochen, 0.95, 2.6)] }), abrieb([[414, 140], [718, 140]], 7, M.blank, 7),
        loch(kasten(572, 154, 128, 34, 7)), clip(kasten(572, 154, 128, 34, 7), [rohr(560, 622, 174, 15, M.blank, { schmutz: 0 }), patrone(622, 174, 104, 12)]), linie(kasten(572, 154, 128, 34, 7), 3.2),
        teil(kasten(486, 160, 42, 26, 6), M.blank, { schatten: 6, licht: 3 }), strang(kurve([[506, 174, 1], [500, 194], [490, 212, 1]]), 12, M.blank), teil(kreisPfad(484, 220, 19), M.weiss, { schatten: 9, licht: 5, innen: [form(kreisPfad(477, 212, 5), "#FFFFFF", 0.95), linie(kurve([[466, 224, 1], [484, 232], [502, 222, 1]]), 2.4, ROT)] }),
        ...schrauben([[420, 168], [420, 226], [716, 212]], 7, { art: "sechs" }), rohr(600, 660, 232, 6, M.stahl, { enden: 3 }),
        teil(eckig([[700, 140], [708, 122], [716, 122], [720, 130], [726, 130], [730, 122], [738, 122], [742, 142]]), M.brueniert, { schatten: 4, licht: 2 }),
        muffe(896, 934, 184, 31, M.stahl, { n: 8 })
    ]
}

export const WAFFEN = G
