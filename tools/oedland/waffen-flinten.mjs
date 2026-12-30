// Shotguns: Barn gate, Pump works, Broom, Quick prayer. Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
const { F, M } = B, { abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, gruppe, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, misch, mit, muendung, muffe, naht, niete, nieten, nurFein, oese, patrone, platte, platzer, quaste, rillen, rohr, rohrVon, rostfleck, rostkante, schiene, schraube, schrauben, spirale, strang, teil, wicklung, wurf, zaehlstriche, zufall, zunge } = B

const G = {}
// ---- Barn gate: double-barrelled shotgun, the butt is a piece of red gate with white battens
const TOR = "#B24A35"
G.f_scheune = {
    scale: 1,
    anker: { optik: [560, 144], lauf: [934, 184, 1.08], griff: [462, 268], magazin: [604, 268], schaft: [442, 222], gehaeuse: [548, 206], spezial: [838, 270], vorn: [736, 274], klinge: [1068, 235, 1] },
    schaft: () => {
        const d = kurve([[452, 178, 1], [396, 194], [340, 200], [316, 192, 1], [190, 200], [64, 214, 1], [58, 300], [70, 404, 1], [180, 372], [300, 318], [370, 278], [452, 266, 1]], true)
        const latte = p => teil(eckig(p), M.weiss, { schatten: 6, licht: 3, w: 2.6, aussen: false, schmutz: 0.35, innen: [maserung([p[0], p[2]], 30, { n: 8, saat: p[0][0], farbe: "#9A8A6C", kraft: 0.9 }), platzer((p[0][0] + p[2][0]) / 2 + 6, (p[0][1] + p[2][1]) / 2, 9, p[1][0], "#A07A50")] })
        return [
            teil(d, TOR, { schatten: 15, licht: 5, innen: [
                maserung([[456, 222], [340, 244], [200, 290], [60, 320]], 200, { n: 46, saat: 7, farbe: "#6B2A1C" }),
                // Board joints
                ...[[222, 258, 240], [246, 312, 292]].map(([a, b, c]) => [feder([[448, a - 8], [330, (a + b) / 2 - 14], [60, b]], 6), feder([[448, a - 4], [330, (a + b) / 2 - 10], [60, b + 4]], 2.4, { farbe: "#E08A6C" })]),
                form(kurve([[60, 404, 1], [180, 350], [300, 298], [380, 256], [452, 246, 1], [452, 320, 1], [60, 430, 1]], true), "url(#s)", 0.7), ...[[400, 216, 15, 4], [352, 274, 18, 8], [230, 338, 20, 2], [92, 230, 12, 9]].map(([x, y, r, q]) => platzer(x, y, r, q, "#A07A50"))
            ] }),
            clip(d, [latte([[118, 380], [150, 372], [310, 208], [278, 206]]), latte([[84, 190], [116, 190], [122, 420], [90, 420]]), latte([[290, 180], [320, 180], [324, 340], [294, 340]])]), linie(d, 3),
            ...nieten([[101, 224], [104, 380], [306, 208], [310, 308], [104, 300], [213, 292]], 4.5, M.dunkel),
            teil(kurve([[70, 210, 1], [50, 213, 1], [44, 300], [56, 409, 1], [76, 405, 1], [64, 300]], true), M.brueniert, { schatten: 5, licht: 3, innen: [rostkante([[50, 300], [58, 406]], 9, 4)] })
        ].flat()
    },
    lauf: () => [
        rohr(900, 1226, 168, 24, M.brueniert, { innen: [rostkante([[930, 190], [1220, 190]], 10, 5, { seite: -1 }), kratzer(940, 150, 270, 24, 9, 6)] }), muendung(1227, 168, 24, M.stahl, 0.68),
        rohr(900, 1202, 204, 25, M.brueniert, { innen: [abrieb([[930, 181], [1200, 181]], 6, F.stahlhell, 4), rostkante([[960, 228], [1190, 228]], 12, 8, { seite: -1 }), rostfleck(1130, 214, 13, 4), kratzer(950, 190, 230, 26, 12, 3)] }), muendung(1203, 204, 25, M.stahl, 0.68),
        // Wire binding and brass bead
        ...[1046, 1056, 1066, 1076].map(x => strang(kurve([[x + 4, 144, 1], [x + 7, 184], [x, 230, 1]]), 5, M.kupfer)), strang(kurve([[1078, 206, 1], [1092, 200], [1100, 214], [1090, 222]]), 4, M.kupfer), teil(kreisPfad(1190, 140, 7), M.messing, { schatten: 3, licht: 2, w: 2.4 })
    ],
    koerper: () => [
        rohr(636, 908, 168, 26, M.brueniert, { innen: [abrieb([[650, 144], [900, 144]], 6, F.stahlhell, 9)] }), rohr(636, 908, 204, 27, M.brueniert, { innen: [abrieb([[660, 179], [900, 179]], 5, F.stahlhell, 11), kratzer(700, 190, 190, 26, 9, 4)] }),
        zunge(536, 268, 40, M.blank), zunge(566, 268, 34, M.blank, 9), strang(kurve([[500, 266, 1], [502, 306], [520, 324], [572, 326], [600, 306], [606, 264, 1]]), 10, M.stahl),
        // Two hammers like rabbit ears
        ...[[22, -6, dunkler(M.stahl, 0.15)], [0, 0, M.stahl]].map(([dx, dy, f]) => teil(kurve([[496 + dx, 190 + dy, 1], [482 + dx, 164 + dy], [462 + dx, 140 + dy], [438 + dx, 122 + dy, 1], [446 + dx, 108 + dy], [470 + dx, 112 + dy], [494 + dx, 134 + dy], [508 + dx, 134 + dy, 1], [528 + dx, 144 + dy, 1], [522 + dx, 166 + dy], [530 + dx, 190 + dy, 1]], true), f, { schatten: 7, licht: 4, innen: [rillen(446 + dx, 466 + dx, 108 + dy, 124 + dy, 4, f, { schraeg: 5 })] })),
        // Fore-end of oak
        teil(kurve([[640, 224, 1], [880, 224, 1], [902, 236], [896, 262, 1], [850, 272], [640, 280, 1]], true), M.eiche, { schatten: 13, licht: 4, innen: [maserung([[640, 252], [760, 252], [900, 248]], 60, { n: 34, saat: 22, farbe: "#7A5630" }), wurf(kasten(640, 218, 270, 14), 0.4), kratzer(690, 240, 190, 30, 9, 5)] }),
        // Action body
        teil(kurve([[436, 180, 1], [470, 166], [540, 152, 1], [640, 150, 1], [652, 160, 1], [652, 262, 1], [620, 276], [470, 276], [436, 268, 1]], true), M.stahl, { schatten: 14, licht: 5, innen: [form(kasten(430, 236, 230, 40), "url(#s)", 0.6), rostkante([[450, 272], [620, 274]], 12, 6, { seite: -1 }), rostkante([[640, 152], [640, 262]], 10, 3), kratzer(450, 170, 190, 80, 18, 8), linie("M636 152V270", 3)] }),
        teil(kurve([[476, 186, 1], [526, 180, 1], [540, 196], [530, 226], [496, 236], [472, 214]], true), M.brueniert, { schatten: 6, licht: 3 }), schraube(502, 208, 10), schraube(454, 212, 6), schraube(580, 262, 6), teil(kurve([[540, 150, 1], [560, 138, 1], [612, 138, 1], [622, 150, 1]], true), M.blank, { schatten: 4, licht: 2 }),
        // Gate strap: forged hinge over action body and fore-end
        teil(kurve([[592, 232, 1], [660, 226, 1], [796, 236, 1], [806, 222], [826, 220], [842, 232], [872, 247, 1], [842, 262], [826, 274], [806, 272], [796, 258, 1], [660, 268, 1], [592, 262, 1]], true), M.dunkel, { schatten: 7, licht: 3, innen: [feder([[600, 236], [700, 234], [796, 240]], 5, { farbe: F.stahlhell, o: 0.7 }), rostkante([[660, 266], [800, 259]], 8, 7, { seite: -1 })] }), teil(kreisPfad(618, 247, 24), M.stahl, { schatten: 8, licht: 4 }), schraube(618, 247, 13, { art: "sechs", rost: 1 }), ...schrauben([[688, 248], [742, 248], [824, 247]], 7, { farbe: M.stahl }),
        // Double sleeve
        teil(kasten(890, 136, 44, 102, 8), M.stahl, { schatten: 9, licht: 4, innen: [rillen(898, 926, 142, 232, 6, M.stahl, { w: 2.8 })] }), ...schrauben([[912, 150], [912, 224]], 8, { art: "sechs" })
    ].flat()
}

// ---- Pump works: housing of a water pump, stock of water pipe, hand wheel and pressure gauge
const PUMPE = "#5C93B3"
G.f_pump = {
    scale: 1,
    anker: { optik: [590, 148], lauf: [948, 180, 1.04], griff: [468, 268], magazin: [612, 270], schaft: [428, 206], gehaeuse: [562, 240], spezial: [900, 264], vorn: [794, 270], klinge: [1068, 205, 1] },
    schaft: () => [
        // Lower copper pipe, upper water pipe with bend
        strang(kurve([[126, 336, 1], [220, 316], [320, 262], [430, 240, 1]]), 14, M.kupfer), strang(kurve([[438, 206, 1], [300, 206, 1], [156, 206, 1], [124, 218], [116, 250, 1], [118, 344, 1]]), 30, M.stahl),
        nurFein(() => [rostkante([[160, 220], [300, 221]], 9, 4, { seite: -1 }), kratzer(160, 196, 130, 18, 7, 3)]),
        ...[[150, 206, 0], [330, 206, 0], [398, 206, 0]].map(([x, y]) => rohr(x - 13, x + 13, y, 22, M.messing, { enden: 4, innen: [rillen(x - 7, x + 7, y - 20, y + 20, 3, M.messing, { w: 3 })] })), mit("rotate(90 118 300)", () => [rohr(104, 130, 300, 22, M.messing, { enden: 4 })]),
        // Valve with red hand wheel
        rohrVon([252, 200], [252, 148], 9, M.messing), rohr(224, 280, 206, 26, PUMPE, { enden: 8 }), schraube(252, 206, 11, { art: "sechs" }),
        ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2 - 1.3; return strang(`M252 132L${252 + Math.cos(a) * 34} ${132 + Math.sin(a) * 24}`, 7, M.rotlack) }), strang(kreisPfad(252, 132, 38, 27), 10, M.rotlack), schraube(252, 132, 8, { art: "sechs" }),
        // Shoulder piece of wood, wrapped with hose
        teil(kurve([[64, 174, 1], [98, 168, 1], [106, 270], [98, 392, 1], [66, 396, 1], [52, 286]], true), M.eiche, { schatten: 9, licht: 4, innen: [maserung([[82, 170], [80, 280], [84, 394]], 44, { n: 16, saat: 5, farbe: "#7A5630" })] }), wicklung([[84, 206], [78, 280], [82, 358]], 56, 9, M.gummi, { schraeg: 0.35, wulst: 5, saat: 3, schmutz: 0.4 })
    ].flat(),
    griff: () => [
        teil(kurve([[426, 256, 1], [512, 256, 1], [512, 290], [500, 306], [502, 324], [488, 340], [488, 358], [474, 374], [474, 402, 1], [408, 402, 1], [414, 350], [432, 300]], true), "#5B5E5F", { schatten: 11, licht: 4, innen: [...[292, 310, 328, 346, 364, 382].map(y => [feder([[424 - (y - 292) * 0.12, y], [460, y + 3], [508 - (y - 292) * 0.36, y - 2]], 5), feder([[424 - (y - 292) * 0.12, y + 4], [460, y + 7], [508 - (y - 292) * 0.36, y + 2]], 2, { farbe: "#A9ACA8" })])] }), schraube(468, 274, 7), teil(kasten(404, 394, 76, 14, 5), M.messing, { schatten: 4, licht: 2 })
    ],
    magazin: () => [
        rohr(700, 1150, 232, 19, M.stahl, { innen: [abrieb([[930, 214], [1140, 214]], 6, "#FFFFFF", 3), rostkante([[940, 250], [1140, 250]], 10, 6, { seite: -1 }), kratzer(940, 220, 190, 24, 9, 4)] }), rohr(1132, 1164, 232, 24, M.messing, { enden: 5, innen: [rillen(1142, 1156, 210, 254, 3, M.messing, { w: 3 })] }), rohr(1160, 1178, 232, 13, M.messing, { enden: 4 }),
        teil(kurve([[1040, 170, 1], [1072, 170, 1], [1076, 246], [1056, 262], [1036, 246]], true), M.brueniert, { schatten: 7, licht: 3 }), schraube(1056, 236, 7, { art: "sechs" })
    ],
    lauf: () => [
        rohr(920, 1236, 180, 20, M.brueniert, { innen: [abrieb([[950, 161], [1230, 161]], 6, F.stahlhell, 5), rostkante([[950, 199], [1200, 199]], 9, 3, { seite: -1 }), kratzer(960, 168, 250, 22, 10, 7)] }),
        // Pipe flange as a muzzle
        rohr(1192, 1210, 180, 25, PUMPE, { enden: 4 }), rohr(1210, 1230, 180, 38, PUMPE, { enden: 4, innen: [platzer(1218, 206, 11, 4), platzer(1222, 150, 8, 7)] }), ...[154, 180, 206].map(y => schraube(1204, y, 7, { art: "sechs", rost: 1 })), muendung(1234, 180, 26, M.stahl, 0.72), teil(eckig([[1160, 162], [1164, 144], [1174, 144], [1178, 162]]), M.messing, { schatten: 3, licht: 2 })
    ],
    koerper: () => [
        rohr(700, 922, 180, 23, M.brueniert, { innen: [abrieb([[710, 159], [900, 159]], 6, F.stahlhell, 9)] }), teil(kasten(704, 218, 60, 11), M.blank, { schatten: 4, licht: 2 }), teil(kasten(704, 240, 60, 10), M.blank, { schatten: 4, licht: 2 }),
        zunge(556, 266, 40, M.messing), strang(kurve([[514, 266, 1], [516, 304], [534, 322], [574, 324], [598, 304], [604, 266, 1]]), 10, PUMPE),
        // Pump grip with grooves
        teil(kurve([[752, 210, 1], [764, 202, 1], [900, 202, 1], [914, 212, 1], [914, 256, 1], [898, 268, 1], [766, 272, 1], [752, 262, 1]], true), M.eiche, { schatten: 15, licht: 5, innen: [maserung([[752, 236], [830, 236], [914, 234]], 66, { n: 30, saat: 15, farbe: "#7A5630" }), ...Array.from({ length: 9 }, (_, i) => 772 + i * 15.5).map(x => [feder([[x, 202], [x + 1, 236], [x, 272]], 6.4), feder([[x + 5, 204], [x + 6, 236], [x + 5, 270]], 2.6, { farbe: "#EACB96" })])] }), rohr(744, 756, 236, 27, M.stahl, { enden: 3 }), rohr(908, 920, 236, 27, M.stahl, { enden: 3 }),
        // Pressure gauge
        rohrVon([486, 158], [486, 134], 8, M.messing), teil(kreisPfad(486, 104, 34), M.messing, { schatten: 8, licht: 4 }), teil(kreisPfad(486, 104, 25), F.knochen, { schatten: 0, licht: 0, w: 2.6, innen: [form("M486 104L511 104A25 25 0 0 1 461 104Z", M.rotlack, 0)] }), nurFein(() => linie([-210, -180, -150, -120, -90, -60, -30, 0, 30].map(g => { const a = g * Math.PI / 180; return `M${486 + Math.cos(a) * 18} ${104 + Math.sin(a) * 18}L${486 + Math.cos(a) * 23} ${104 + Math.sin(a) * 23}` }).join(""), 2.2)), linie("M480 112L500 90", 3.6, M.rotlack), form(kreisPfad(486, 104, 4), F.tinte),
        // Cast housing between two flanges
        teil(kurve([[446, 164, 1], [490, 156], [600, 150, 1], [650, 152], [700, 162, 1], [700, 258, 1], [640, 272], [500, 274], [446, 262, 1]], true), PUMPE, { schatten: 16, licht: 5, innen: [
            form(kurve([[446, 232, 1], [560, 244], [700, 230, 1], [700, 290, 1], [446, 290, 1]], true), "url(#s)", 0.65), feder([[462, 170], [540, 164], [600, 162]], 9, { farbe: heller(PUMPE, 0.7) }), platzer(520, 258, 22, 3), platzer(664, 246, 14, 6), platzer(622, 158, 13, 8), platzer(474, 178, 9, 5), kratzer(470, 176, 210, 80, 18, 2), rostfleck(522, 262, 9, 7, { lauf: 2 }),
            // Cast mark: wave
            linie(kurve([[486, 206], [498, 196], [510, 206], [522, 216], [534, 206], [546, 196], [558, 206]]), 5, dunkler(PUMPE, 0.5)), linie(kurve([[486, 222], [498, 212], [510, 222], [522, 232], [534, 222], [546, 212], [558, 222]]), 5, dunkler(PUMPE, 0.5)), linie(kurve([[486, 209], [498, 199], [510, 209], [522, 219], [534, 209], [546, 199], [558, 209]]), 1.8, heller(PUMPE, 0.7))
        ] }),
        loch(kasten(588, 170, 98, 40, 8)), clip(kasten(588, 170, 98, 40, 8), [patrone(594, 192, 84, 15, { schrot: true, kopf: M.rotlack }), rohr(664, 700, 190, 17, M.blank, { schmutz: 0 })]), linie(kasten(588, 170, 98, 40, 8), 3.4),
        ...[[428, 146, 22, 126], [694, 148, 20, 124]].map(([x, y, b, h]) => teil(kasten(x, y, b, h, 5), PUMPE, { schatten: 8, licht: 4, innen: [platzer(x + 10, y + h - 14, 9, x)] })), ...[[439, 164], [439, 208], [439, 252], [704, 162], [704, 258]].map(([x, y]) => schraube(x, y, 8, { art: "sechs", rost: y > 240 ? 1 : 0 })),
        teil(eckig([[640, 151], [646, 136], [656, 136], [660, 144], [666, 144], [670, 136], [680, 136], [686, 154]]), M.brueniert, { schatten: 4, licht: 2 }), muffe(910, 948, 180, 29, M.stahl)
    ].flat()
}

// ---- Broom: revolving shotgun with three fanned barrels, butt made from a broom head
const STROH = "#DDB65A"
const borsten = (x, y1, y2, l, saat) => { const z = zufall(saat), h = [], n = 13, rand = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x - l * (0.86 + z() * 0.22), y1 + (y2 - y1) * t + (t - 0.5) * 34, 1] }); for (let i = 0; i < 46; i++) { const t = z(), y = y1 + (y2 - y1) * t, e = y + (t - 0.5) * 34; h.push([[x, y], [x - l * 0.5, (y + e) / 2 + z.um(3)], [x - l * z.von(0.75, 1), e + z.um(5)]]) } return teil(kurve([[x, y1, 1], ...rand, [x, y2, 1]], true), STROH, { schatten: 12, licht: 3, innen: [federn(h, 3.6, { farbe: "#8A6424", o: 0.8 }), federn(h.map(p => p.map(q => [q[0], q[1] + 4])), 2.2, { farbe: "#FBE9AE" })] }) }
G.f_besen = {
    scale: 1,
    anker: { optik: [630, 112], lauf: [908, 160, 1.15], griff: [476, 272], magazin: [630, 286], schaft: [444, 206], gehaeuse: [496, 224, 0.75], spezial: [850, 230], vorn: [766, 238], klinge: [1068, 228, 1] },
    schaft: () => [
        borsten(140, 164, 372, 92, 5),
        teil(kurve([[128, 156, 1], [158, 160], [186, 196], [196, 262], [186, 330], [160, 374], [130, 382, 1], [134, 268]], true), M.rotholz, { schatten: 12, licht: 5, innen: [maserung([[160, 160], [168, 268], [158, 380]], 60, { n: 20, saat: 3, farbe: "#5C2A1D" })] }), nurFein(() => loecher([[144, 190], [146, 220], [148, 250], [148, 282], [147, 314], [144, 346]], 4, M.rotholz)),
        // Broomstick as a stock tube
        rohrVon([176, 266], [450, 208], 21, M.esche, { innen: [maserung([[176, 266], [450, 266]], 40, { n: 16, saat: 8, farbe: "#8A6238" }), form(kasten(300, 240, 16, 60), M.petrol, 0.95), form(kasten(324, 240, 8, 60), M.petrol, 0.95)] }), wicklung([[190, 263], [232, 254]], 50, 5, "#9FA39D", { schraeg: 0.4, wulst: 2, saat: 4 }),
        // Iron strut
        strang(kurve([[180, 330, 1], [260, 320], [360, 268], [446, 250, 1]]), 9, M.brueniert), schraube(184, 330, 7, { art: "sechs" })
    ],
    griff: () => [
        mit("rotate(104 480 262)", () => [rohr(472, 620, 262, 32, M.esche, { enden: 12, innen: [maserung([[472, 262], [620, 262]], 60, { n: 26, saat: 9, farbe: "#8A6238" }), ...[[520, 22], [548, 9]].map(([x, b]) => form(kasten(x, 220, b, 90), M.petrol, 0.95)), kratzer(490, 240, 110, 40, 8, 4)] }), rohr(608, 632, 262, 24, M.stahl, { enden: 6 })])
    ],
    lauf: () => {
        const rohrF = (a, b, r, s) => { const w = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return mit(`rotate(${w} ${a[0]} ${a[1]})`, () => [rohr(a[0], a[0] + l, a[1], r, M.stahl, { innen: [abrieb([[a[0], a[1] - r + 1], [a[0] + l, a[1] - r + 1]], 6, "#FFFFFF", s), rostkante([[a[0] + 60, a[1] + r - 1], [a[0] + l, a[1] + r - 1]], 9, s + 3, { seite: -1 }), kratzer(a[0] + 30, a[1] - 10, l - 40, 20, 7, s)] }), teil(kurve([[a[0] + l - 34, a[1] - r, 1], [a[0] + l - 14, a[1] - r - 3], [a[0] + l, a[1] - r - 11, 1], [a[0] + l, a[1] + r + 11, 1], [a[0] + l - 14, a[1] + r + 3], [a[0] + l - 34, a[1] + r, 1]], true), M.brueniert, { schatten: 8, licht: 4 }), muendung(a[0] + l, a[1], r + 11, M.stahl, 0.7)]) }
        return [
            rohrF([930, 148], [1212, 70], 17, 3), rohrF([930, 172], [1212, 250], 17, 5), rohrF([920, 160], [1240, 160], 18, 7),
            // Spreader plate with screws, wire binding
            teil(kurve([[1090, 76, 1], [1116, 70, 1], [1136, 160], [1116, 250, 1], [1090, 244, 1], [1108, 160]], true), M.brueniert, { schatten: 7, licht: 3 }), ...schrauben([[1106, 101], [1121, 160], [1106, 219]], 7, { art: "sechs", rost: 1 }),
            teil(eckig([[888, 128], [948, 118], [978, 132], [978, 188], [948, 202], [888, 192]]), M.stahl, { schatten: 10, licht: 4, innen: [rostfleck(950, 186, 11, 4)] }), ...schrauben([[938, 134], [938, 186]], 7)
        ]
    },
    koerper: () => [
        rohr(716, 896, 160, 27, M.brueniert, { innen: [abrieb([[730, 134], [890, 134]], 6, F.stahlhell, 4)] }), rohr(720, 850, 200, 9, M.blank, { enden: 4 }),
        teil(kurve([[726, 184, 1], [862, 180, 1], [876, 196], [868, 226, 1], [800, 236], [726, 240, 1]], true), M.esche, { schatten: 12, licht: 4, innen: [maserung([[726, 212], [800, 210], [876, 202]], 56, { n: 26, saat: 18, farbe: "#8A6238" })] }), ...[744, 756, 768, 838, 850].map(x => strang(kurve([[x + 3, 134, 1], [x + 7, 186], [x, 238, 1]]), 4.6, M.kupfer)),
        // Hammer, trigger guard, trigger
        teil(kurve([[520, 172, 1], [490, 160], [468, 136], [446, 128, 1], [452, 112], [478, 114], [500, 132], [530, 140, 1]], true), M.stahl, { schatten: 6, licht: 3, innen: [rillen(454, 474, 112, 128, 5, M.stahl, { schraeg: 5 })] }),
        zunge(566, 280, 40, M.blank), strang(kurve([[518, 276, 1], [522, 318], [542, 336], [586, 336], [608, 316], [612, 282, 1]]), 10, M.brueniert),
        // Frame
        teil(kurve([[436, 178, 1], [480, 166], [520, 132], [548, 118, 1], [722, 118, 1], [738, 128, 1], [738, 270, 1], [716, 288, 1], [500, 288, 1], [436, 270, 1]], true) + kasten(556, 140, 148, 128), M.stahl, { schatten: 13, licht: 5, innen: [abrieb([[548, 120], [722, 120]], 7, "#FFFFFF", 3), rostkante([[500, 286], [716, 286]], 11, 5, { seite: -1 }), kratzer(450, 180, 100, 90, 12, 6), form(kasten(430, 262, 320, 30), "url(#s)", 0.65), rostfleck(470, 250, 13, 2)] }), form(kasten(556, 140, 148, 128), M.loch),
        ...[156, 186, 222, 252].map((y, i) => rohr(544, 562, y, [11, 17, 17, 10][i], M.messing, { w: 2.4, schmutz: 0 })),
        // Cylinder with six chambers, ring painted straw yellow
        rohr(560, 704, 204, 84, M.blank, { enden: 10, band: 0.75, innen: [
            ...[[136, 10], [188, 20], [244, 16]].map(([y, h]) => { const d = kurve([[716, y - h, 1], [646, y - h * 0.9], [618, y], [646, y + h * 0.9], [716, y + h, 1]], true); return form(d, dunkler(M.stahl, 0.42)) + form(kurve([[716, y - h, 1], [646, y - h * 0.9], [618, y], [656, y - h * 0.2], [716, y - h * 0.2, 1]], true), F.tinte, 0.5) + linie(d, 3) + gruppe(linie(kurve([[622, y + 3], [646, y + h * 0.95], [716, y + h, 1]]), 2.6, "#F4F4EA", 0.9), "translate(0 3)") }),
            form(kasten(572, 110, 20, 190), STROH, 0.95), form(kasten(572, 230, 20, 70), "url(#s)", 0.6), linie("M572 116V292M592 116V292", 2.4), platzer(583, 150, 8, 3), platzer(580, 216, 9, 6), ...[[162, 8], [214, 9], [262, 6]].map(([y, h]) => form(kreisPfad(604, y, 7, h), M.loch)), kratzer(600, 130, 90, 140, 12, 3)
        ] }),
        schraube(476, 226, 10), schraube(462, 190, 6), schraube(716, 256, 8), schraube(526, 262, 7, { art: "stift" }), teil(eckig([[568, 119], [574, 100], [588, 100], [592, 109], [600, 109], [604, 100], [618, 100], [624, 119]]), M.brueniert, { schatten: 4, licht: 2 }),
        muffe(870, 908, 160, 34, M.stahl, { n: 8 })
    ].flat()
}

// ---- Quick prayer: organ pipes above the barrel, spring buffer, prayer cushion as a shoulder piece
const PULT = "#7F3A2B", SCHWARZ = "#5F6B70"
const pfeife = (x1, x2, y, r) => [teil(eckig([[x1, y - r * 0.4], [x1 + 34, y - r], [x1 + 34, y + r], [x1, y + r * 0.4]]), M.messing, { schatten: 5, licht: 2, w: 2.6 }), rohr(x1 + 34, x2, y, r, M.messing, { innen: [abrieb([[x1 + 40, y - r + 1], [x2, y - r + 1]], 4, "#FFF3C4", x2)] }), loch(kurve([[x1 + 44, y - r * 0.5, 1], [x1 + 66, y - r * 0.5, 1], [x1 + 70, y + r * 0.2], [x1 + 44, y + r * 0.5, 1]], true), M.messing), muendung(x2, y, r, M.messing, 0.7)]
G.f_stoss = {
    scale: 1.08,
    anker: { optik: [520, 144, 1], lauf: [956, 202, 1.02], griff: [470, 276], magazin: [650, 280], schaft: [420, 206], gehaeuse: [674, 246, 0.8], spezial: [890, 288], vorn: [786, 298], klinge: [1068, 257, 1] },
    schaft: () => [
        rohr(130, 424, 206, 17, M.blank, { innen: [rillen(150, 230, 190, 222, 12, M.blank, { w: 2.4 })] }), spirale(236, 408, 206, 36, 7, M.stahl, 11), rohr(212, 236, 206, 42, SCHWARZ, { enden: 6 }), rohr(404, 428, 206, 42, SCHWARZ, { enden: 6 }),
        strang(kurve([[136, 316, 1], [240, 304], [330, 274], [424, 262, 1]]), 13, SCHWARZ), schraube(224, 206, 8, { art: "sechs" }),
        teil(kasten(108, 136, 30, 216, 7), PULT, { schatten: 8, licht: 4, innen: [maserung([[122, 136], [122, 350]], 28, { n: 9, saat: 3, farbe: "#46190F" })] }),
        // Velvet cushion with decorative nails and tassel
        teil(kurve([[112, 128, 1], [84, 118], [52, 134], [40, 190], [36, 250], [42, 312], [56, 354], [86, 368], [112, 358, 1]], true), "#A6362F", { schatten: 15, licht: 6, innen: [federn([[[108, 170], [84, 178], [62, 172]], [[108, 230], [80, 236], [54, 228]], [[108, 292], [84, 294], [58, 304]], [[70, 140], [78, 156], [96, 166]], [[60, 340], [76, 326], [100, 322]]], 5, { farbe: "#5E1A18" }), federn([[[100, 190], [78, 196]], [[96, 250], [72, 252]], [[84, 134], [66, 142]]], 6, { farbe: "#DB7A66", o: 0.8 })] }), ...nieten([[110, 146], [110, 176], [110, 206], [110, 236], [110, 266], [110, 296], [110, 326], [110, 346]], 5, M.messing), quaste(60, 356, 62, 26, M.ocker, 6, M.messing)
    ],
    griff: () => [
        teil(kurve([[426, 266, 1], [518, 266, 1], [514, 306], [498, 350], [494, 414, 1], [410, 420, 1], [414, 360], [434, 310]], true), PULT, { schatten: 13, licht: 4, innen: [maserung([[472, 260], [460, 340], [450, 416]], 90, { n: 26, saat: 4, farbe: "#46190F" })] }),
        // Pointed arch in the grip, brass cap
        teil(kurve([[444, 384, 1], [444, 340], [464, 306, 1], [482, 340], [478, 384, 1]], true), M.messing, { schatten: 5, licht: 3, w: 2.6 }), form(kurve([[451, 378, 1], [451, 344], [464, 320, 1], [475, 344], [472, 378, 1]], true), "#46190F"), teil(kasten(404, 408, 96, 18, 5), M.messing, { schatten: 5, licht: 3 }), schraube(476, 284, 6, { farbe: M.messing })
    ],
    magazin: () => [
        teil(eckig([[588, 262], [716, 262], [722, 412], [600, 418]]), SCHWARZ, { schatten: 13, licht: 4, innen: [kratzer(600, 290, 110, 110, 12, 6), abrieb([[600, 416], [722, 410]], 7, F.stahlhell, 3, { seite: -1 })] }),
        loch(eckig([[612, 304], [702, 302], [706, 398], [618, 402]]), SCHWARZ), clip(eckig([[612, 304], [702, 302], [706, 398], [618, 402]]), [0, 1, 2, 3].map(i => patrone(620, 316 + i * 24, 78, 11, { schrot: true, kopf: i % 2 ? M.rotlack : "#C75B3C" }))), linie(eckig([[612, 304], [702, 302], [706, 398], [618, 402]]), 3.4),
        teil(eckig([[592, 410], [730, 402], [732, 422], [594, 430]]), M.messing, { schatten: 6, licht: 3 })
    ],
    lauf: () => [
        ...[178, 228].map(y => rohr(930, 1200, y, 24, SCHWARZ, { innen: [abrieb([[960, y - 22], [1190, y - 22]], 6, F.stahlhell, y), kratzer(960, y - 14, 190, 28, 8, y), anlauf(1090, 1180, y, 26)] })),
        // Muzzle block with angled chambers, bead in the pointed arch
        platte([[1150, 156], [1170, 138], [1290, 138], [1312, 158], [1312, 248], [1290, 268], [1170, 268], [1150, 250]], SCHWARZ, { fase: 9, innen: [kratzer(1160, 146, 140, 110, 14, 4), rostkante([[1170, 266], [1290, 266]], 11, 4, { seite: -1 })] }), loch([1186, 1220, 1254].map(x => eckig([[x, 160], [x + 18, 160], [x + 8, 246], [x - 10, 246]])).join(""), SCHWARZ), ...schrauben([[1168, 158], [1168, 248]], 6), muendung(1312, 178, 19, M.stahl, 0.72), muendung(1312, 228, 19, M.stahl, 0.72),
        teil(kurve([[1222, 140, 1], [1222, 116], [1243, 86, 1], [1264, 116], [1264, 140, 1]], true) + kurve([[1232, 136, 1], [1232, 118], [1243, 102, 1], [1254, 118], [1254, 136, 1]], true), M.messing, { schatten: 4, licht: 2, w: 2.6 }), teil(eckig([[1240, 138], [1240, 116], [1246, 116], [1246, 138]]), M.messing, { schatten: 2, licht: 1, w: 2 })
    ],
    koerper: () => [
        ...[178, 228].map(y => rohr(740, 930, y, 25, SCHWARZ, { innen: [abrieb([[750, y - 23], [920, y - 23]], 6, F.stahlhell, y + 3)] })),
        // Organ: wind chest and three pipes
        ...pfeife(690, 1010, 92, 13), ...pfeife(690, 940, 120, 13).flat(), ...pfeife(690, 872, 146, 11),
        teil(kasten(652, 72, 46, 90, 6), PULT, { schatten: 9, licht: 4, innen: [maserung([[674, 72], [674, 162]], 40, { n: 10, saat: 5, farbe: "#46190F" })] }), teil(kasten(646, 66, 58, 14, 4), M.messing, { schatten: 4, licht: 2 }), teil(kasten(812, 74, 18, 92, 4), M.brueniert, { schatten: 6, licht: 3 }), schraube(821, 106, 5), schraube(821, 134, 5),
        zunge(566, 276, 44, M.messing), strang(kurve([[522, 276, 1], [524, 318], [544, 334], [582, 334], [598, 312], [600, 276, 1]]), 10, SCHWARZ),
        // Fore-end from a church pew
        teil(kurve([[744, 250, 1], [900, 246, 1], [920, 260], [908, 288, 1], [830, 298], [744, 302, 1]], true), PULT, { schatten: 14, licht: 4, innen: [maserung([[744, 276], [830, 276], [920, 268]], 60, { n: 26, saat: 12, farbe: "#46190F" }), linie("M756 292Q830 290 904 280", 3, M.messing), linie("M756 262Q830 260 904 256", 3, M.messing)] }),
        platte([[422, 172], [446, 146], [724, 146], [748, 168], [748, 266], [722, 284], [446, 284], [422, 262]], SCHWARZ, { fase: 9, innen: [form(kasten(420, 246, 340, 40), "url(#s)", 0.6), kratzer(440, 158, 280, 110, 22, 5), rostkante([[446, 282], [580, 282]], 10, 3, { seite: -1 })] }), abrieb([[446, 148], [724, 148]], 7, F.stahlhell, 5),
        // Three pointed-arch windows with stained glass
        ...[[494, "#C8523A", "#E2A93E"], [544, "#4E9A98", "#E2A93E"], [594, "#E2A93E", "#C8523A"]].map(([x, a, b]) => { const d = kurve([[x, 250, 1], [x, 204], [x + 19, 168, 1], [x + 38, 204], [x + 38, 250, 1]], true); return teil(d, a, { schatten: 0, licht: 0, w: 3, innen: [form(kasten(x, 212, 40, 20), b), form(kreisPfad(x + 19, 198, 9), b), feder([[x + 6, 244], [x + 14, 200]], 5, { farbe: "#FFFFFF", o: 0.5 }), linie(`M${x + 19} 168V250M${x} 212H${x + 38}M${x} 232H${x + 38}`, 2.6), linie(kreisPfad(x + 19, 198, 9), 2.4)] }) + linie(d, 6, M.messing) + linie(d, 1.8, dunkler(M.messing, 0.5)) }),
        loch(kasten(650, 176, 84, 40, 8)), clip(kasten(650, 176, 84, 40, 8), [rohr(680, 750, 196, 17, M.blank, { schmutz: 0 }), patrone(636, 196, 60, 14, { schrot: true, kopf: M.rotlack })]), linie(kasten(650, 176, 84, 40, 8), 3.4), ...schrauben([[446, 174], [446, 258], [728, 256], [668, 258]], 7, { farbe: M.messing }),
        // Prayer cord with little bells
        ...(() => { const p = B.bahn(B.glatt([[772, 300], [786, 344], [830, 362], [868, 338], [880, 294]])), q = []; for (let i = 0; i <= 15; i++) { const [x, y] = p(i / 15); q.push(teil(kreisPfad(x, y, i % 5 === 2 ? 8.5 : 6), i % 5 === 2 ? M.messing : "#6B3A2C", { w: 2.2, schatten: 3, licht: 2, schmutz: 0 })) } return [linie(kurve([[772, 300], [786, 344], [830, 362], [868, 338], [880, 294]]), 4), ...q] })(), linie("M826 366V380", 4), teil(kurve([[826, 378, 1], [840, 388], [842, 404], [850, 414, 1], [802, 414, 1], [810, 404], [812, 388]], true), M.messing, { schatten: 6, licht: 3, w: 2.6 }), form(kreisPfad(826, 418, 4.5), F.tinte),
        teil(kasten(914, 146, 42, 112, 7), M.stahl, { schatten: 9, licht: 4, innen: [rillen(922, 948, 152, 252, 6, M.stahl, { w: 2.8 })] }), ...schrauben([[935, 160], [935, 203], [935, 246]], 7, { art: "sechs" }), teil(eckig([[452, 147], [458, 128], [470, 128], [474, 136], [482, 136], [486, 128], [498, 128], [504, 147]]), M.brueniert, { schatten: 4, licht: 2 })
    ].flat()
}

export const WAFFEN = G