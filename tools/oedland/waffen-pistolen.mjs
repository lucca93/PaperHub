// Pistols: Short grip, Wasp, Double tongue, Borderer, Hammer head. Rules for dimensions and anchors: header of waffen.mjs
import * as B from "./waffenbau.mjs"
const { F, M } = B, { abrieb, anlauf, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, gruppe, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, misch, mit, muendung, muffe, naht, niete, nieten, nurFein, oese, patrone, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, schiene, schraube, schrauben, spirale, strang, teil, wicklung, wurf, zaehlstriche, zufall, zunge } = B

const G = {}
// ---- Short grip: stocky workshop pistol, the slide welded together from two donors
G.p_kurz = {
    scale: 1.5,
    anker: { optik: [562, 90, 1.1], lauf: [950, 140, 1.05], griff: [492, 238], magazin: [482, 312, 1.25], gehaeuse: [566, 142, 1.2], spezial: [884, 238, 1] },
    magazin: () => [
        teil(eckig([[418, 250], [546, 250], [528, 440], [396, 440]]), M.brueniert, { schatten: 10, innen: [rillen(430, 520, 262, 430, 4, M.brueniert, { schraeg: 14 })] }),
        teil(kurve([[366, 436, 1], [556, 436, 1], [584, 446], [604, 438, 1], [606, 454], [584, 466], [560, 466, 1], [370, 462, 1]], true), M.stahl, { schatten: 7, licht: 4, innen: [abrieb([[372, 462], [560, 465]], 6, F.stahlhell, 4, { seite: -1 })] })
    ],
    griff: () => {
        const p = kurve([[414, 248, 1], [568, 248, 1], [560, 296], [542, 360], [530, 414, 1], [398, 414, 1], [402, 372], [412, 326], [404, 284]], true)
        return [
            teil(kurve([[388, 220, 1], [606, 220, 1], [600, 262], [578, 330], [560, 396], [554, 438, 1], [370, 438, 1], [376, 392], [390, 334], [380, 284], [384, 250]], true), M.stahl, { schatten: 12, licht: 4, innen: [abrieb([[600, 250], [578, 330], [556, 420]], 8, heller(M.stahl, 0.7), 6, { seite: 1 }), rillen(566, 566, 0, 0, 0, M.stahl), ...[290, 306, 322, 338, 354, 370].map(y => feder([[574 - (y - 290) * 0.27, y], [600 - (y - 290) * 0.27, y - 4]], 4))] }),
            teil(p, M.nuss, { schatten: 14, licht: 4, innen: [maserung([[505, 240], [488, 320], [466, 420]], 150, { n: 40, saat: 21 }), form(kurve([[414, 248, 1], [470, 262], [452, 330], [430, 414, 1], [398, 414, 1], [404, 330]], true), heller(M.nuss, 0.4), 0.22), kratzer(430, 280, 90, 100, 9, 4, { farbe: "#EAC79A" })] }),
            schraube(494, 268, 11, { winkel: 20 }), schraube(462, 396, 11, { winkel: 100 }),
            wicklung([[486, 316], [472, 372]], 192, 3, "#5B88A0", { schraeg: 0.45, wulst: 2, saat: 3, schmutz: 0.6 }),
            nurFein(() => teil(kurve([[560, 372, 1], [588, 384], [600, 404], [592, 410], [570, 394], [552, 390, 1]], true), "#5B88A0", { schatten: 4, licht: 2, w: 2.4 }))
        ]
    },
    lauf: () => [rohr(920, 1010, 140, 22, M.brueniert, { innen: [abrieb([[950, 120], [1006, 120]], 6, F.stahlhell, 2), form(kasten(966, 116, 5, 50), F.tinte, 0.7)] }), muendung(1010, 140, 24, M.stahl)],
    koerper: () => [
        // Hammer with ring spur
        teil(kurve([[384, 200, 1], [354, 178], [338, 142], [322, 118], [330, 100], [352, 98], [366, 116], [380, 146], [402, 170, 1]], true), M.stahl, { schatten: 7, licht: 4 }), loecher([[343, 118]], 8), rillen(326, 338, 100, 110, 3, M.stahl, { schraeg: 8 }),
        // Trigger guard and trigger
        zunge(700, 246, 62, M.messing, 15), strang(kurve([[640, 246, 1], [644, 296], [668, 330], [726, 340], [776, 324], [794, 292], [798, 244, 1]]), 13, M.stahl),
        // Grip frame
        teil(kurve([[356, 190, 1], [336, 202], [316, 212, 1], [330, 228], [388, 242, 1], [604, 242, 1], [628, 256, 1], [806, 256, 1], [824, 240, 1], [914, 234, 1], [922, 186, 1]], true), M.brueniert, { schatten: 12, licht: 4, innen: [
            wurf(kasten(340, 184, 600, 14), 0.4), linie("M812 212H906M812 220H906", 2.4), abrieb([[628, 254], [806, 254]], 8, F.stahlhell, 8, { seite: -1 }), rostkante([[388, 240], [604, 240]], 7, 5, { seite: -1 }), gravur(500, 212, 70, 13, 8, F.stahlhell, 0.8)
        ] }),
        teil(kurve([[560, 198, 1], [650, 196, 1], [658, 206], [646, 214, 1], [590, 214], [560, 212, 1]], true), M.stahl, { schatten: 4, licht: 2 }), rillen(566, 588, 200, 212, 4, M.stahl), schraube(640, 205, 6),
        schraube(716, 216, 13, { farbe: M.stahl, winkel: 10 }), schraube(420, 218, 8, { art: "stift" }), schraube(606, 230, 6, { art: "stift" }),
        // Slide, dark replacement at the front, the weld seam in between
        platte([[362, 112], [384, 90], [896, 90], [926, 110], [926, 190], [362, 190]], M.stahl, { fase: 10, innen: [
            form(kasten(806, 80, 130, 120), "#8B9560"), form(kasten(872, 80, 12, 120), F.knochen, 0.95), form(kasten(892, 80, 12, 120), F.knochen, 0.95), form(kasten(362, 158, 440, 40), dunkler(M.stahl, 0.35), 0.4), form(kasten(362, 158, 560, 40), "url(#s)", 0.55),
            rillen(392, 474, 104, 180, 9, M.stahl, { schraeg: 14, w: 5 }), kratzer(500, 100, 150, 70, 12, 9), kratzer(820, 110, 80, 60, 6, 2), rostfleck(846, 180, 15, 7), gravur(504, 166, 90, 13, 12)
        ] }),
        naht([[808, 92], [812, 118], [803, 150], [809, 188]], 7),
        abrieb([[384, 92], [800, 92]], 7, heller(M.stahl, 0.8), 3), abrieb([[812, 92], [896, 92], [926, 112]], 8, F.stahlhell, 14), platzer(880, 122, 13, 5), platzer(830, 158, 9, 2),
        // Ejection port with chamber
        loch(kasten(664, 96, 112, 40, 6)), clip(kasten(664, 96, 112, 40, 6), [rohr(690, 790, 122, 17, M.blank, { schmutz: 0 }), rohr(664, 694, 122, 13, M.messing, { schmutz: 0 })]), linie(kasten(664, 96, 112, 40, 6), 3.4),
        // Sights
        teil(eckig([[392, 92], [396, 68], [412, 68], [416, 78], [424, 78], [428, 68], [442, 68], [448, 92]]), M.brueniert, { schatten: 5, licht: 3 }), teil(kurve([[872, 92, 1], [886, 72, 1], [904, 70, 1], [908, 92, 1]], true), M.brueniert, { schatten: 5, licht: 3 }), form(kreisPfad(897, 78, 4), F.knochen),
        muffe(916, 950, 140, 32, M.blank)
    ]
}

// ---- Wasp: slim, nickel-plated, ringed
G.p_wespe = {
    scale: 1.45,
    anker: { optik: [540, 104, 1.05], lauf: [846, 152, 0.9], griff: [486, 232], magazin: [452, 316, 1.1], gehaeuse: [540, 158, 1], spezial: [768, 192, 0.9] },
    magazin: () => [
        teil(eckig([[420, 240], [528, 240], [478, 450], [366, 432]]), M.stahl, { schatten: 8 }),
        teil(kurve([[334, 428, 1], [472, 454, 1], [470, 474, 1], [400, 466], [328, 448, 1]], true), M.blank, { schatten: 6, licht: 3 }), teil(kreisPfad(394, 470, 13), M.blank, { schatten: 6, licht: 3 }), schraube(394, 470, 6)
    ],
    griff: () => [
        teil(kurve([[400, 214, 1], [566, 220, 1], [548, 272], [512, 356], [484, 456, 1], [334, 430, 1], [362, 360], [392, 290], [396, 250]], true), M.blank, { schatten: 10, licht: 4 }),
        teil(kurve([[420, 238, 1], [544, 242, 1], [526, 290], [494, 366], [472, 436, 1], [354, 416, 1], [382, 350], [410, 290]], true), M.weiss, { schatten: 13, licht: 4, schmutz: 0.4, innen: [
            maserung([[482, 230], [450, 330], [412, 430]], 130, { n: 22, saat: 5, farbe: "#B8A582", kraft: 0.8 }), ...[[0, F.tinte], [1, M.ocker], [2, F.tinte]].map(([i, f]) => form(kurve([[340, 372 + i * 17, 1], [420, 378 + i * 17], [520, 392 + i * 17, 1], [520, 409 + i * 17, 1], [420, 395 + i * 17], [340, 389 + i * 17, 1]], true), f, i === 1 ? 1 : 0.85)), form(kurve([[340, 389, 1], [420, 395], [520, 409, 1], [520, 440, 1], [340, 440, 1]], true), "url(#s)", 0.5)
        ] }),
        schraube(478, 262, 8, { winkel: 60 }), schraube(418, 352, 8, { winkel: 10 }),
        // Badge: wasp
        teil(kreisPfad(450, 308, 20), M.messing, { schatten: 5, licht: 3 }), form(kreisPfad(450, 315, 5.5, 9), F.tinte), form(kreisPfad(450, 301, 5, 5), F.tinte), linie("M446 304L434 296M454 304L466 296M446 308L433 309M454 308L467 309M445 317h10M446 321h8", 2.4)
    ],
    lauf: () => [
        rohr(820, 1078, 152, 14, M.blank, { r2: 8, innen: [abrieb([[850, 140], [1070, 145]], 4, "#FFFFFF", 5), anlauf(1010, 1078, 152, 14)] }), rohr(1066, 1086, 152, 11, M.blank, { enden: 3 }), muendung(1086, 152, 10, M.blank, 0.5),
        teil(kurve([[1034, 145, 1], [1050, 132], [1062, 118, 1], [1066, 132], [1064, 145, 1]], true), M.brueniert, { schatten: 3, licht: 2 })
    ],
    koerper: () => {
        const ring = [], n = 5; for (let i = n - 1; i >= 0; i--) { const x = 634 + i * 36, a = 44 - i * 4.6, b = a - 4.6, f = i % 2 ? "#454038" : M.ocker; ring.push(teil(kurve([[x, 152 - a + 5, 1], [x + 18, 152 - a - 2], [x + 38, 152 - b + 3, 1], [x + 40, 152], [x + 38, 152 + b - 3, 1], [x + 18, 152 + a + 2], [x, 152 + a - 5, 1]], true), f, { schatten: 13, licht: 5, schmutz: 0.35, innen: [i % 2 ? feder([[x + 7, 152 - a * 0.6], [x + 14, 152 - a * 0.72], [x + 28, 152 - a * 0.62]], 7, { farbe: "#A8A293" }) : platzer(x + 24, 152 - 12 + i * 7, 8, i + 3), kratzer(x, 130, 26, 50, 3, i + 8)] })) }
        return [
            zunge(646, 224, 50, M.blank, 11), strang(kurve([[592, 228, 1], [588, 270], [610, 304], [654, 308], [694, 284], [704, 240], [698, 212, 1]]), 9, M.blank),
            // Frame
            teil(kurve([[398, 184, 1], [372, 196], [346, 200, 1], [360, 218], [402, 234, 1], [580, 236, 1], [690, 228, 1], [716, 210], [812, 184, 1], [812, 170, 1]], true), M.blank, { schatten: 10, licht: 4, innen: [wurf(kasten(390, 180, 260, 12), 0.35), gravur(424, 208, 80, 12, 4)] }),
            ...ring,
            // Slide housing
            teil(kurve([[396, 196, 1], [390, 154], [408, 124], [440, 108, 1], [626, 104, 1], [640, 112, 1], [644, 152], [640, 194, 1], [600, 200, 1]], true), M.blank, { schatten: 15, licht: 5, innen: [
                feder([[430, 124], [530, 118], [630, 118]], 11, { farbe: "#FFFFFF", o: 0.7 }), rostkante([[410, 196], [600, 199]], 6, 4, { seite: -1 }), kratzer(490, 124, 130, 50, 10, 7),
                // Sails
                ...[[0, 1], [1, 0.72]].map(([i, q]) => { const d = kurve([[626, 138 + i * 18, 1], [560, 126 + i * 30], [500 + i * 26, 132 + i * 34], [492 + i * 26, 146 + i * 28], [560, 152 + i * 20], [626, 146 + i * 14, 1]], true); return form(d, F.papier, 0.75) + linie(d, 2.4) + nurFein(() => linie(`M624 ${142 + i * 16}Q560 ${138 + i * 24} ${504 + i * 26} ${142 + i * 30}M580 ${131 + i * 26}l-14 ${18 - i * 4}M548 ${129 + i * 30}l-16 ${20 - i * 4}`, 1.6, F.tinte, 0.7)) })
            ] }),
            // Cocking disc and rear sight
            teil(kreisPfad(438, 154, 29), M.stahl, { schatten: 9, licht: 4 }), nurFein(() => linie(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return `M${438 + Math.cos(a) * 21} ${154 + Math.sin(a) * 21}L${438 + Math.cos(a) * 28} ${154 + Math.sin(a) * 28}` }).join(""), 2.4)), teil(kreisPfad(438, 154, 18), M.blank, { schatten: 5, licht: 3 }), schraube(438, 154, 8),
            teil(eckig([[452, 109], [456, 90], [466, 90], [470, 98], [476, 90], [486, 90], [490, 108]]), M.brueniert, { schatten: 4, licht: 2 }),
            schraube(650, 218, 6, { art: "stift" }), schraube(560, 220, 7), muffe(810, 846, 152, 24, M.brueniert)
        ]
    }
}

// ---- Double tongue: two slides on top of each other, blue on top, red below
// Coiled snake of the grip panel: tail inside, neck up to the left, head to the right
const SCHLANGE = [...Array.from({ length: 15 }, (_, i) => { const w = (-460 + i * 45) * Math.PI / 180, r = 7 + i * 2.25; return [478 + Math.cos(w) * r, 398 + Math.sin(w) * r] }), [436, 372], [444, 342], [464, 322], [492, 314, 1]]
G.p_doppel = {
    scale: 1.5,
    anker: { optik: [560, 74, 1], lauf: [926, 148, 1.1], griff: [506, 262], magazin: [482, 322, 1.2], gehaeuse: [574, 112, 1.1], spezial: [886, 254, 1] },
    magazin: () => [
        // Two magazines side by side with peepholes through which brass shimmers. You see them when a narrow grip replaces the rosewood
        ...[[420, 386, 0], [500, 468, 1]].map(([x, u, i]) => teil(eckig([[x + 4, 254], [x + 76, 254], [u + 78, 470], [u, 470]]), i ? "#6D8799" : M.stahl, { schatten: 10, licht: 5, innen: [
            abrieb([[x + 2, 282], [u + 2, 466]], 6, M.blank, 3 + i), kratzer(u + 10, 300, 60, 150, 8, 4 + i), ...[300, 332, 364, 396, 428].map(y => { const t = (y + 9 - 280) / 190, m = x + 36 + (u + 39 - x - 36) * t; return [form(kasten(m - 15, y, 30, 18, 9), F.tinte), form(kasten(m - 12, y + 3, 24, 12, 6), M.messing), form(kasten(m - 9, y + 4.6, 18, 3.4, 1.7), "#FBEFC2")] })
        ] })),
        ...[[368, 460], [470, 460]].map(([x, y], i) => teil(kurve([[x, y, 1], [x + 98, y, 1], [x + 100, y + 22], [x + 92, y + 28, 1], [x + 4, y + 28, 1], [x - 4, y + 16]], true), i ? M.brueniert : M.stahl, { schatten: 8, licht: 4, innen: [rillen(x + 18, x + 80, y + 10, y + 22, 6, M.stahl)] }))
    ],
    griff: () => [
        teil(kurve([[400, 246, 1], [616, 246, 1], [608, 286], [598, 310], [604, 330], [590, 352], [592, 374], [578, 396], [580, 420], [572, 466, 1], [364, 466, 1], [374, 410], [392, 350], [388, 300]], true), M.brueniert, { schatten: 12, licht: 4 }),
        teil(kurve([[422, 268, 1], [584, 268, 1], [576, 310], [566, 350], [552, 400], [544, 448, 1], [386, 448, 1], [394, 404], [412, 350], [408, 304]], true), M.rotholz, { schatten: 15, licht: 5, innen: [maserung([[505, 256], [492, 340], [462, 460]], 170, { n: 44, saat: 9, farbe: "#5C2A1D" }), kratzer(430, 290, 110, 130, 10, 6, { farbe: "#E2A27C" })] }),
        // Inlaid brass snake, the tongue forked twice
        strang(kurve(SCHLANGE), 12.5, M.messing),
        nurFein(() => { const f = B.bahn(B.glatt(SCHLANGE)), l = []; for (let i = 2; i < 27; i++) { const p = f(i / 28); l.push(`M${(p[0] - p[2] * 4.6).toFixed(1)} ${(p[1] - p[3] * 4.6).toFixed(1)}L${(p[0] + p[2] * 4.6).toFixed(1)} ${(p[1] + p[3] * 4.6).toFixed(1)}`) } return linie(l.join(""), 2, dunkler(M.messing, 0.6), 0.85) }),
        linie("M524 309Q536 306 541 302M541 302Q548 293 556 294M541 302Q552 303 556 311", 6.4), linie("M524 309Q536 306 541 302M541 302Q548 293 556 294M541 302Q552 303 556 311", 3, "#E8C9A0"),
        teil(kurve([[480, 318, 1], [490, 300], [512, 296], [530, 306, 1], [528, 316], [508, 326], [488, 326, 1]], true), M.messing, { schatten: 6, licht: 4 }), form(kreisPfad(507, 305, 3.6), F.tinte), nurFein(() => linie("M529 312Q516 317 504 315", 2)),
        schraube(440, 290, 9), schraube(530, 435, 8, { winkel: 120 })
    ],
    lauf: () => [[112, 1044], [184, 1004]].flatMap(([y, x]) => [rohr(900, x, y, 22, M.blank, { innen: [anlauf(x - 70, x, y, 24), abrieb([[930, y - 20], [x, y - 20]], 5, "#FFFFFF", y)] }), rohr(x - 16, x + 2, y, 25, M.brueniert, { enden: 4 }), muendung(x + 2, y, 24, M.brueniert, 0.6)]),
    koerper: () => [
        // Two hammers
        ...[[0, 0], [16, 66]].map(([dx, dy]) => teil(kurve([[392 + dx, 140 + dy, 1], [360 + dx, 126 + dy], [336 + dx, 96 + dy], [318 + dx, 84 + dy, 1], [336 + dx, 70 + dy], [360 + dx, 76 + dy], [380 + dx, 96 + dy], [404 + dx, 108 + dy, 1]], true), M.stahl, { schatten: 7, licht: 4, innen: [rillen(326 + dx, 344 + dx, 72 + dy, 86 + dy, 4, M.stahl, { schraeg: 6 })] })),
        zunge(712, 262, 64, M.messing, 17), strang(kurve([[646, 262, 1], [650, 320], [676, 352], [734, 358], [786, 340], [804, 304], [806, 260, 1]]), 13, M.brueniert),
        // Grip frame
        teil(kurve([[372, 214, 1], [352, 224], [326, 234, 1], [346, 252], [400, 264, 1], [620, 264, 1], [644, 274, 1], [812, 274, 1], [830, 258, 1], [900, 250, 1], [904, 212, 1]], true), M.stahl, { schatten: 12, licht: 4, innen: [wurf(kasten(340, 210, 580, 14), 0.42), gravur(646, 244, 80, 13, 3), kratzer(420, 230, 200, 26, 8, 4), rostkante([[646, 272], [812, 272]], 7, 8, { seite: -1 })] }),
        ...schrauben([[430, 240], [620, 244], [760, 244], [868, 236]], 8, { farbe: M.blank }),
        // Lower slide: red lacquer, chipped
        platte([[380, 150], [892, 150], [892, 220], [366, 220], [366, 164]], M.rotlack, { fase: 8, innen: [form(kasten(360, 196, 540, 30), "url(#s)", 0.6), rillen(388, 462, 158, 212, 8, M.rotlack, { w: 5 }), platzer(560, 206, 22, 4), platzer(690, 160, 14, 9), platzer(850, 212, 26, 12), kratzer(480, 160, 330, 44, 16, 5, { farbe: "#F0C0A0" }), abrieb([[380, 152], [892, 152]], 7, M.blank, 6), abrieb([[366, 219], [892, 219]], 9, M.blank, 11, { seite: -1 })] }),
        // Upper slide: blued steel
        platte([[366, 98], [390, 74], [880, 74], [892, 86], [892, 146], [366, 146]], "#6D8799", { fase: 9, innen: [form(kasten(360, 122, 540, 26), "url(#s)", 0.55), rillen(392, 470, 88, 138, 9, "#6D8799", { schraeg: 10, w: 5 }), kratzer(500, 84, 180, 46, 12, 2), gravur(500, 126, 60, 11, 6), rostfleck(800, 136, 11, 3)] }), abrieb([[390, 76], [880, 76]], 7, F.stahlhell, 21),
        ...[[676, 82, 92], [752, 162, 88]].flatMap(([x, y, w]) => [loch(kasten(x, y, w, 32, 6)), clip(kasten(x, y, w, 32, 6), [rohr(x + 26, x + w + 10, y + 20, 14, M.blank, { schmutz: 0 }), rohr(x, x + 28, y + 20, 10, M.messing, { schmutz: 0 })]), linie(kasten(x, y, w, 32, 6), 3.2)]),
        // Face plate in which both barrels sit
        platte([[884, 66], [926, 74], [926, 224], [884, 234]], M.brueniert, { fase: 6 }), ...schrauben([[904, 86], [904, 148], [904, 212]], 8, { art: "sechs", farbe: M.blank }),
        teil(eckig([[398, 76], [402, 54], [418, 54], [422, 64], [430, 64], [434, 54], [450, 54], [454, 76]]), M.brueniert, { schatten: 5, licht: 3 }), teil(eckig([[848, 75], [856, 54], [874, 54], [878, 75]]), M.rotlack, { schatten: 5, licht: 3 })
    ]
}

// ---- Borderer: revolver with octagonal barrel
G.p_grenzer = {
    scale: 1.5,
    anker: { optik: [610, 86, 1.1], lauf: [776, 140, 1.15], griff: [482, 262], magazin: [726, 264, 1.2], gehaeuse: [492, 190, 0.7], spezial: [868, 172, 1] },
    griff: () => {
        const d = kurve([[414, 226, 1], [566, 250, 1], [556, 300], [530, 356], [506, 410], [500, 470, 1], [430, 490], [344, 478, 1], [364, 424], [394, 366], [408, 310], [400, 266]], true)
        return mit("translate(0 -9)", () => [
            teil(d, M.brueniert, { schatten: 10, licht: 4 }),
            teil(kurve([[430, 252, 1], [540, 268, 1], [530, 304], [506, 356], [482, 408], [474, 462, 1], [420, 472], [368, 464, 1], [386, 420], [416, 366], [430, 310]], true), M.nuss, { schatten: 16, licht: 5, innen: [
                maserung([[488, 240], [474, 330], [430, 400], [410, 490]], 140, { n: 46, saat: 14 }), kratzer(410, 290, 90, 150, 8, 8, { farbe: "#EAC79A" }),
                // Six notches
                ...[0, 1, 2, 3, 4, 5].map(i => feder([[372 + i * 4.6, 440 - i * 11], [396 + i * 4.6, 446 - i * 11]], 6)), ...[0, 1, 2, 3, 4, 5].map(i => feder([[373 + i * 4.6, 443.5 - i * 11], [394 + i * 4.6, 449 - i * 11]], 2.4, { farbe: "#E6BD8A" }))
            ] }),
            // Shield of the border posts
            teil(kurve([[466, 312, 1], [488, 306], [510, 316, 1], [506, 346], [484, 366, 1], [464, 344]], true), M.messing, { schatten: 7, licht: 4 }), form(eckig([[466, 330], [508, 334], [507, 344], [465, 340]]), dunkler(M.messing, 0.65)),
            schraube(496, 286, 9), schraube(420, 452, 8, { winkel: 110 }), teil(kurve([[340, 462, 1], [430, 478], [502, 462, 1], [500, 484, 1], [430, 498], [338, 486, 1]], true), M.messing, { schatten: 7, licht: 4 }),
            strang(kurve([[372, 490, 1], [362, 500], [376, 509], [392, 503], [388, 492, 1]]), 5, M.stahl)
        ])
    },
    lauf: () => [
        // Ejector tube and octagon
        rohr(766, 962, 178, 13, M.stahl, { enden: 4 }), rohr(950, 984, 178, 9, M.blank, { enden: 4, innen: [rillen(958, 976, 170, 186, 4, M.blank)] }), teil(eckig([[900, 158], [936, 158], [930, 196], [906, 196]]), M.brueniert, { schatten: 5, licht: 3 }), schraube(918, 180, 6),
        teil(eckig([[750, 112], [1092, 116], [1092, 162], [750, 168]]), "#6B7F8C", { schatten: 0, licht: 0, innen: [form(eckig([[750, 112], [1092, 116], [1092, 129], [750, 128]]), "#B9C6CB"), form(eckig([[750, 150], [1092, 147], [1092, 164], [750, 170]]), "#465862"), form(eckig([[750, 150], [1092, 147], [1092, 164], [750, 170]]), "url(#s)", 0.7), linie("M750 128L1092 129M750 150L1092 147", 2.2), kratzer(790, 118, 280, 40, 14, 5), gravur(820, 134, 110, 11, 9, F.stahlhell, 0.85), abrieb([[770, 129], [1092, 130]], 4, "#FFFFFF", 3)] }),
        teil(eckig([[1078, 110], [1100, 112], [1100, 166], [1078, 168]]), "#6B7F8C", { schatten: 7, licht: 4 }), muendung(1101, 139, 21, M.stahl, 0.58),
        teil(kurve([[1010, 116, 1], [1040, 104], [1066, 84, 1], [1080, 84, 1], [1084, 114, 1]], true), M.brueniert, { schatten: 5, licht: 3 }), teil(eckig([[1062, 92], [1080, 86], [1081, 98], [1064, 102]]), M.messing, { w: 2, schatten: 2, licht: 1, schmutz: 0 })
    ],
    koerper: () => [
        // Tap
        teil(kurve([[500, 140, 1], [466, 138], [446, 116], [420, 100], [392, 98, 1], [386, 84], [410, 72], [442, 78], [470, 96], [500, 104, 1]], true), M.stahl, { schatten: 8, licht: 4, innen: [rillen(394, 424, 74, 92, 6, M.stahl, { schraeg: 8 })] }),
        zunge(624, 262, 58, M.blank, 14), strang(kurve([[560, 264, 1], [566, 316], [592, 346], [642, 350], [690, 332], [712, 296], [718, 258, 1]]), 11, M.brueniert),
        // Frame with cylinder window
        teil(kurve([[470, 120, 1], [492, 96], [530, 86, 1], [752, 86, 1], [760, 110], [762, 190], [752, 246], [726, 268, 1], [560, 270, 1], [470, 262], [404, 240, 1], [396, 226, 1], [430, 206], [448, 176], [452, 146]], true) + kasten(526, 112, 178, 126), "#6B7F8C", { schatten: 13, licht: 5, innen: [abrieb([[500, 92], [750, 88]], 7, F.stahlhell, 4), rostkante([[560, 268], [726, 266]], 7, 3, { seite: -1 }), kratzer(440, 150, 80, 90, 8, 3), gravur(566, 248, 90, 12, 5, F.stahlhell, 0.8), form(kurve([[404, 240, 1], [470, 262], [560, 270, 1], [560, 244, 1], [480, 238], [440, 220, 1]], true), "url(#s)", 0.6)] }),
        form(kasten(526, 112, 178, 126), M.loch), teil(kurve([[466, 158, 1], [500, 150], [524, 156, 1], [524, 214, 1], [496, 222], [470, 206, 1]], true), M.stahl, { schatten: 7, licht: 4 }), schraube(498, 186, 9), schraube(472, 236, 7), schraube(676, 254, 7, { art: "stift" }), schraube(740, 226, 8),
        // Cartridge heads, fluted cylinder
        ...[118, 154, 196, 226].map((y, i) => rohr(517, 532, y, [9, 15, 15, 8][i], M.messing, { w: 2.4, schmutz: 0 })),
        rohr(530, 700, 172, 70, M.blank, { enden: 9, band: 0.7, innen: [
            ...[[112, 9], [157, 17], [207, 14]].map(([y, h]) => { const d = kurve([[712, y - h, 1], [630, y - h * 0.86], [604, y], [630, y + h * 0.86], [712, y + h, 1]], true); return form(d, dunkler(M.stahl, 0.42)) + form(kurve([[712, y - h, 1], [630, y - h * 0.86], [604, y], [640, y - h * 0.2], [712, y - h * 0.2, 1]], true), F.tinte, 0.5) + linie(d, 2.8) + gruppe(linie(kurve([[606, y + 2], [630, y + h * 0.9], [712, y + h, 1]]), 2.6, "#F4F4EA", 0.9), "translate(0 3)") }),
            ...[[132, 6], [182, 9], [226, 5]].map(([y, h]) => form(kreisPfad(560, y, 9, h), M.loch) + linie(kreisPfad(560, y, 9, h), 2, heller(M.stahl, 0.5), 0.8)), linie("M543 100V244", 2.4), kratzer(570, 120, 60, 100, 7, 11)
        ] }),
        muffe(746, 776, 140, 34, M.stahl), teil(eckig([[508, 90], [512, 72], [526, 72], [530, 80], [536, 72], [550, 72], [554, 90]]), M.brueniert, { schatten: 4, licht: 3 })
    ]
}

// ---- Hammer head: stripper-clip pistol with a muzzle block in the shape of a blacksmith's hammer
const HAI = "#7890A0"
G.p_hammer = {
    scale: 1.55,
    anker: { optik: [530, 86, 1.1], lauf: [902, 150, 1.15], griff: [446, 250], magazin: [738, 262, 1.4], gehaeuse: [560, 150, 1.3], spezial: [886, 206, 1] },
    magazin: () => [
        teil(eckig([[672, 230], [804, 230], [796, 372], [680, 378]]), M.guss, { schatten: 12, licht: 4, rost: 0.2, innen: [form(kasten(696, 270, 84, 84, 8), M.loch), ...[0, 1, 2].map(i => patrone(700, 286 + i * 25, 78, 10)), linie(kasten(696, 270, 84, 84, 8), 3.4)] }),
        teil(eckig([[664, 368], [814, 362], [816, 384], [668, 392]]), M.brueniert, { schatten: 7, licht: 4 }), schraube(690, 381, 6), schraube(792, 375, 6)
    ],
    griff: () => [
        teil(kurve([[382, 232, 1], [540, 232, 1], [528, 290], [508, 370], [500, 452, 1], [346, 452, 1], [356, 380], [376, 310]], true), M.guss, { schatten: 12, licht: 4 }),
        wicklung([[460, 252], [444, 330], [424, 440]], t => 146 + 12 * Math.sin(t * 9), 8, M.leder, { schraeg: 0.62, wulst: 3, saat: 8, naht: true, schmutz: 0.5 }),
        teil(kurve([[340, 440, 1], [506, 440, 1], [514, 460], [500, 478, 1], [344, 478, 1], [332, 460]], true), M.guss, { schatten: 9, licht: 4 }), schraube(424, 460, 9, { art: "sechs" }), nurFein(() => teil(kurve([[354, 420, 1], [330, 436], [322, 470], [310, 492], [324, 496], [340, 470], [346, 446], [366, 434, 1]], true), M.lederhell, { schatten: 5, licht: 2, w: 2.4 }))
    ],
    lauf: () => [
        rohr(870, 1066, 150, 34, M.guss, { innen: [rillen(920, 1010, 118, 182, 6, M.guss, { w: 5 }), anlauf(1010, 1060, 150, 36), rostfleck(960, 172, 13, 5)] }),
        // Hammer head: face on top, peen below
        teil(kurve([[1046, 50, 1], [1168, 50, 1], [1174, 58, 1], [1174, 92, 1], [1158, 108, 1], [1158, 196, 1], [1146, 236], [1118, 284, 1], [1100, 284, 1], [1072, 236], [1056, 196, 1], [1056, 108, 1], [1040, 92, 1], [1040, 58, 1]], true), HAI, { schatten: 14, licht: 5, innen: [
            form(kasten(1040, 92, 140, 18), dunkler(M.guss, 0.45), 0.6), form(kurve([[1056, 196, 1], [1158, 196, 1], [1146, 236], [1118, 284, 1], [1100, 284, 1], [1072, 236]], true), dunkler(M.guss, 0.3), 0.45), linie("M1056 196H1158M1040 92H1174", 3), feder([[1050, 58], [1110, 56], [1166, 58]], 9, { farbe: heller(M.guss, 0.7) }),
            rostkante([[1044, 90], [1172, 90]], 12, 3, { seite: -1 }), rostfleck(1082, 226, 12, 9, { lauf: 2 }), kratzer(1060, 56, 100, 26, 8, 3), abrieb([[1072, 236], [1100, 282]], 9, F.stahlhell, 6, { seite: -1 })
        ] }),
        // Eye of the shark between the bolts
        teil(kreisPfad(1107, 74, 15, 14), F.knochen, { aussen: false, schatten: 3, licht: 0, schmutz: 0, w: 3.4, innen: [form(kreisPfad(1110, 75, 6.4), F.tinte), form(kreisPfad(1108, 72, 2), "#FFFFFF"), form(eckig([[1088, 56], [1126, 56], [1126, 66], [1088, 70]]), HAI), linie("M1088 70L1126 66", 3)] }),
        ...[1078, 1108].map(x => loch(kasten(x, 122, 16, 56, 7))), muendung(1160, 150, 29, M.guss, 0.62), ...schrauben([[1064, 74], [1150, 74]], 9, { art: "sechs", rost: 1 })
    ],
    koerper: () => [
        // Bolt rod with ball knob
        rohr(262, 350, 148, 20, M.blank), teil(kreisPfad(258, 148, 27), M.stahl, { schatten: 11, licht: 5, innen: [form(kreisPfad(249, 138, 7), "#FFFFFF", 0.8)] }), ...[286, 304, 322].map(x => linie(`M${x} 130V166`, 3)),
        zunge(612, 248, 64, M.blank, 17), strang(kurve([[552, 246, 1], [556, 306], [580, 338], [622, 344], [660, 328], [674, 292], [678, 246, 1]]), 14, M.guss),
        teil(kurve([[352, 206, 1], [330, 222], [318, 236, 1], [346, 252], [380, 254, 1], [664, 254, 1], [668, 276, 1], [808, 276, 1], [812, 250, 1], [860, 236, 1], [866, 204, 1]], true), M.brueniert, { schatten: 12, licht: 4, innen: [wurf(kasten(340, 200, 540, 14), 0.42), rostkante([[668, 274], [808, 274]], 9, 6, { seite: -1 }), gravur(410, 224, 90, 14, 14, F.stahlhell, 0.8), abrieb([[380, 252], [660, 252]], 7, F.stahlhell, 12, { seite: -1 })] }),
        ...schrauben([[372, 230], [540, 230], [690, 236], [786, 236]], 9),
        platte([[334, 112], [358, 86], [842, 86], [868, 108], [868, 210], [334, 210]], HAI, { fase: 11, innen: [
            // Painted shark: light belly, gills, mouth with two rows of teeth
            form(kurve([[330, 178, 1], [470, 184], [600, 176], [690, 160, 1], [880, 152, 1], [880, 220, 1], [330, 220, 1]], true), "#CFD3CB"), form(kasten(330, 192, 540, 20), "url(#s)", 0.55), ...[612, 630, 648].map((x, i) => feder([[x + 8, 122 + i * 2], [x - 4, 146], [x + 6, 172 - i * 2]], 8)),
            form(kurve([[694, 184, 1], [720, 166], [780, 158], [880, 154, 1], [880, 206, 1], [790, 206], [730, 200]], true), M.rotlack), form(Array.from({ length: 8 }, (_, i) => eckig([[712 + i * 21, 170 - i * 1.6], [734 + i * 21, 168 - i * 1.6], [724 + i * 21, 185 - i * 0.6]])).join("") + Array.from({ length: 8 }, (_, i) => eckig([[720 + i * 20, 201], [742 + i * 20, 202], [731 + i * 20, 187]])).join(""), F.knochen), linie(kurve([[694, 184, 1], [720, 166], [780, 158], [880, 154, 1]]) + kurve([[694, 184, 1], [730, 200], [790, 206], [880, 206, 1]]) + Array.from({ length: 8 }, (_, i) => eckig([[712 + i * 21, 170 - i * 1.6], [724 + i * 21, 185 - i * 0.6], [734 + i * 21, 168 - i * 1.6]], false) + eckig([[720 + i * 20, 201], [731 + i * 20, 187], [742 + i * 20, 202]], false)).join(""), 2.6), rostfleck(390, 188, 20, 2, { lauf: 2 }), rostfleck(836, 112, 11, 12), kratzer(420, 104, 400, 80, 22, 4), zaehlstriche(384, 112, 26, 7, F.knochen, 0.9)] }),
        // Cast mark: blacksmith's hammer in a ring
        teil(kreisPfad(560, 146, 35), dunkler(M.guss, 0.16), { aussen: false, w: 2.6, schatten: 5, licht: 3, innen: [linie(kreisPfad(560, 146, 28), 1.8, dunkler(M.guss, 0.6), 0.8)] }),
        gruppe([teil(kasten(555, 146, 10, 28, 2), heller(M.guss, 0.35), { aussen: false, w: 2.4, schatten: 2, licht: 1.5, schmutz: 0 }), teil(eckig([[541, 130], [571, 130], [580, 137], [571, 146], [541, 146]]), heller(M.guss, 0.35), { aussen: false, w: 2.6, schatten: 4, licht: 2, schmutz: 0 })], "rotate(28 560 146)"),
        abrieb([[358, 88], [842, 88], [866, 108]], 9, F.stahlhell, 15),
        // Ejection port with a heavy cartridge, striker hammer
        loch(kasten(664, 98, 146, 48, 7)), clip(kasten(664, 98, 146, 48, 7), [patrone(690, 126, 130, 14), rohr(650, 694, 126, 16, M.blank, { schmutz: 0 })]), linie(kasten(664, 98, 146, 48, 7), 3.6),
        teil(kurve([[372, 90, 1], [356, 66], [336, 52, 1], [350, 42], [376, 48], [398, 70], [404, 90, 1]], true), M.stahl, { schatten: 7, licht: 4, innen: [rillen(344, 366, 44, 58, 4, M.stahl, { schraeg: 6 })] }),
        teil(eckig([[428, 87], [434, 66], [450, 66], [454, 76], [462, 76], [466, 66], [482, 66], [488, 87]]), M.brueniert, { schatten: 5, licht: 3 }), muffe(862, 902, 150, 46, M.stahl, { n: 9 })
    ]
}

export const WAFFEN = G