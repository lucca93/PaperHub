// Stocks: six shoulder stocks and the bipod. Anchor = centre of the rear face of the housing, tongue 20 to the right, at most 300 to the left,
// 60 high at the joint, butt 60 above to 150 below the anchor. The bipod sits at the front (at: "vorn") and leaves the stock in place.
import * as B from "./waffenbau.mjs"
import { C, G, gurt, horn, klemme, leuchte, schnur, stich } from "./modulteile.mjs"
import { blattgruen } from "./waffenteile.mjs"
const { F, M, abrieb, ast, clip, dunkler, eckig, feder, federn, form, gravur, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, niete, nieten, nurFein, patrone, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, schraube, schrauben, spirale, strang, teil, wurf, zufall } = B

// Long bone between two points with double joint heads
const knochen = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, x = a[0], y = a[1], e = x + l; return mit(`rotate(${Math.round(g * 10) / 10} ${x} ${y})`, () => [teil(kurve([[x + w * 0.9, y - w * 0.36], [x + w * 0.5, y - w * 0.84], [x - w * 0.1, y - w * 0.8], [x - w * 0.36, y - w * 0.34], [x - w * 0.1, y], [x - w * 0.36, y + w * 0.34], [x - w * 0.1, y + w * 0.8], [x + w * 0.5, y + w * 0.84], [x + w * 0.9, y + w * 0.36], [(x + e) / 2, y + w * 0.28], [e - w * 0.9, y + w * 0.36], [e - w * 0.5, y + w * 0.84], [e + w * 0.1, y + w * 0.8], [e + w * 0.36, y + w * 0.34], [e + w * 0.1, y], [e + w * 0.36, y - w * 0.34], [e + w * 0.1, y - w * 0.8], [e - w * 0.5, y - w * 0.84], [e - w * 0.9, y - w * 0.36], [(x + e) / 2, y - w * 0.28]], true), C.knochen, { schatten: w * 0.24, licht: w * 0.12, innen: [nurFein(() => federn([[[x + w, y + w * 0.05], [(x + e) / 2, y + w * 0.1], [e - w, y + w * 0.02]], [[x + w * 1.4, y - w * 0.12], [x + l * 0.4, y - w * 0.08]]], 2.2, { farbe: C.knochentief }))] })]) }

export const MODULE = {
    // Oak: heavy butt with iron bands, knotholes and inlaid acorns
    s_fest: { symbol: { dreh: 24 }, zeichnen: () => {
        const d = kurve([[20, -30, 1], [-22, -31], [-64, -24], [-110, -25], [-284, -40, 1], [-292, 38], [-280, 128, 1], [-226, 112], [-150, 76], [-92, 46], [-44, 34], [20, 31, 1]], true), H = "#C2904F"
        const eichel = (x, y, w) => mit(`rotate(${w} ${x} ${y})`, () => [teil(kurve([[x - 11, y - 2, 1], [x - 10, y + 14], [x, y + 28, 1], [x + 10, y + 14], [x + 11, y - 2, 1]], true), "#D8B56A", { schatten: 5, licht: 3, w: 2.6 }), teil(kurve([[x - 14, y, 1], [x - 13, y - 10], [x, y - 15], [x + 13, y - 10], [x + 14, y, 1], [x, y + 3]], true), "#7A5530", { schatten: 4, licht: 2, w: 2.6, innen: [nurFein(() => linie(`M${x - 9} ${y - 9}l6 9M${x - 1} ${y - 14}l6 14M${x + 8} ${y - 9}l-6 9M${x} ${y - 13}l-7 13`, 1.6, dunkler("#7A5530", 0.6)))] }), strang(`M${x} ${y - 15}L${x + 3} ${y - 24}`, 4, "#7A5530")])
        return [teil(d, H, { schatten: 17, licht: 6, innen: [maserung([[30, 0], [-90, 8], [-190, 30], [-300, 50]], 170, { n: 52, saat: 21, farbe: "#8A6238" }), form(kurve([[20, 18, 1], [-60, 20], [-150, 52], [-290, 104, 1], [-290, 150, 1], [20, 60, 1]], true), F.tinte, 0.16), ast(-232, 74, 9, F.braun, -20), ast(-120, 2, 7, F.braun, 6), kratzer(-270, -20, 230, 110, 18, 8, { farbe: "#F0DDB2" }), feder([[-30, -24], [-120, -18], [-276, -32]], 7, { farbe: heller(H, 0.6), o: 0.8 })] }),
            blattgruen([-196, 34], [-242, 14], 26, "#A8743A"), eichel(-186, 34, 24), eichel(-160, 26, -14),
            teil(kurve([[-280, -44, 1], [-300, -44, 1], [-305, 40], [-296, 136, 1], [-274, 130, 1], [-282, 40]], true), M.brueniert, { schatten: 7, licht: 4, innen: [rostkante([[-298, 132], [-276, 128]], 6, 4, { seite: -1 })] }), schraube(-291, -22, 5), schraube(-287, 110, 5),
            teil(eckig([[-18, -36], [6, -36], [8, 37], [-20, 39]]), M.brueniert, { schatten: 9, licht: 4 }), schraube(-6, -20, 5), schraube(-6, 22, 5), teil(eckig([[-104, -31], [-84, -30], [-82, 47], [-104, 57]]), M.brueniert, { schatten: 8, licht: 4, innen: [rostfleck(-92, 40, 7, 6)] }), schraube(-93, -14, 5), schraube(-93, 32, 5)]
    } },

    // Folding chair: aluminium tubes as a scissor, striped cloth in between, large hinge
    s_klapp: { symbol: { dreh: 20 }, zeichnen: () => {
        const tuch = kurve([[-52, -22, 1], [-140, -6], [-238, -28, 1], [-232, 20], [-236, 62, 1], [-150, 54], [-66, 30, 1]], true)
        return [rohrVon([-6, 14], [-252, 96], 9, C.alu), teil(tuch, C.creme, { schatten: 14, licht: 3, schmutz: 0.4, innen: [Array.from({ length: 6 }, (_, i) => form(kurve([[-70 - i * 34, -60, 1], [-68 - i * 34, 0], [-74 - i * 34, 90, 1], [-90 - i * 34, 90, 1], [-84 - i * 34, 0], [-86 - i * 34, -60, 1]], true), C.rot)), federn([[[-60, 0], [-140, 18], [-232, 0]], [[-80, 28], [-150, 40], [-230, 34]]], 4, { o: 0.4 }), stich("M-56 -16C-90 -6 -190 -6 -236 -22"), stich("M-70 24C-110 40 -190 52 -234 55")] }),
            rohrVon([-4, -12], [-250, -36], 9, C.alu), rohrVon([-60, -12], [-226, 80], 7, C.alu), rohrVon([-74, 34], [-228, -30], 7, C.alu), teil(kreisPfad(-144, 32, 11), M.messing, { schatten: 5, licht: 3 }), schraube(-144, 32, 6, { farbe: M.messing }),
            // Rubber feet as a shoulder rest
            teil(kasten(-276, -58, 26, 178, 11), M.gummi, { schatten: 8, licht: 4, innen: [rillen(-263, -263, -50, 110, 1, M.gummi), linie("M-276 -30h26M-276 -4h26M-276 22h26M-276 48h26M-276 74h26M-276 100h26", 3.4, dunkler(M.gummi, 0.6))] }),
            // Hinge with wing nut
            teil(kasten(-26, -32, 46, 64, 8), M.brueniert, { schatten: 9, licht: 4 }), teil(kreisPfad(-18, 0, 22), M.stahl, { schatten: 8, licht: 4, innen: [kratzer(-36, -16, 36, 32, 6, 4)] }), teil(kurve([[-24, -6, 1], [-40, -22], [-50, -16], [-46, -4], [-28, 4, 1]], true), C.rot, { schatten: 4, licht: 3 }), teil(kurve([[-12, 6, 1], [4, 22], [14, 16], [10, 4], [-8, -4, 1]], true), C.rot, { schatten: 4, licht: 3 }), schraube(-18, 0, 8, { art: "sechs" })]
    } },

    // Wing piece: riveted aluminium sheet with roundel, lightening holes and a small flap
    s_leicht: { symbol: { dreh: 22 }, zeichnen: () => {
        const d = kurve([[20, -26, 1], [-40, -30, 1], [-150, -42], [-262, -44, 1], [-270, 20], [-258, 92, 1], [-180, 66], [-70, 36, 1], [20, 26, 1]], true), l = [[-62, 4, 13], [-104, 8, 17], [-154, 14, 21]].map(([x, y, r]) => kreisPfad(x, y, r)).join("")
        return [teil(d + l, C.alu, { schatten: 14, licht: 6, schmutz: 0.12, innen: [form(kurve([[20, 14, 1], [-70, 24], [-180, 50], [-262, 76, 1], [-262, 120, 1], [20, 50, 1]], true), F.tinte, 0.16), kratzer(-240, -30, 230, 90, 26, 8), linie("M-36 -32V34M-184 -46V70M-262 -26L20 -14", 2, dunkler(C.alu, 0.5), 0.8)] }), linie(l, 3), nurFein(() => linie(l, 2, "#FFFFFF", 0.9).replace("<path", '<path transform="translate(1.6 2)"')),
            // Roundel
            form(kreisPfad(-222, 14, 28), F.tinte), form(kreisPfad(-222, 14, 25.4), C.blau), form(kreisPfad(-222, 14, 17), C.creme), form(kreisPfad(-222, 14, 8.6), C.rot), platzer(-208, 30, 7, 4, C.alu), kratzer(-242, -4, 40, 40, 5, 3),
            ...nieten([[-30, -22], [-30, -4], [-30, 14], [-30, 28], [-56, -24], [-84, -27], [-112, -31], [-140, -34], [-168, -36], [-60, 30], [-88, 37], [-116, 45], [-144, 53], [-170, 61], [-192, -36], [-192, 66]], 3.6, "#D9E0DD").split("§"),
            // Flap at the back as a butt
            teil(kurve([[-258, -48, 1], [-284, -44, 1], [-296, 22], [-282, 100, 1], [-254, 96, 1], [-264, 22]], true), C.orange, { schatten: 8, licht: 4, innen: [kratzer(-288, -30, 26, 110, 7, 5), platzer(-276, 78, 7, 3), linie("M-294 8H-262M-294 36H-264", 2.6, dunkler(C.orange, 0.6))] }), teil(kasten(-272, -20, 22, 12, 3), M.stahl, { schatten: 4, licht: 2 }), teil(kasten(-272, 58, 22, 12, 3), M.stahl, { schatten: 4, licht: 2 }),
            teil(kasten(-12, -32, 26, 64, 5), M.stahl, { schatten: 8, licht: 4 }), schraube(1, -18, 5), schraube(1, 18, 5)]
    } },

    // Car seat: quilted leather pads on a steel frame, chrome strip and belt buckle
    s_polster: { symbol: { dreh: 22 }, zeichnen: () => {
        const L = "#A5533A", d = kurve([[-26, -28, 1], [-70, -44], [-150, -46], [-230, -56], [-282, -46], [-298, 0], [-296, 70], [-278, 116], [-232, 118], [-188, 88], [-120, 58], [-60, 42], [-26, 30, 1]], true)
        const kn = [[-78, -4], [-126, -10], [-174, -16], [-222, -22], [-104, 24], [-152, 22], [-200, 22], [-248, 20], [-196, 62], [-240, 66]]
        return [rohrVon([10, 14], [-240, 128], 8, M.stahl), strang(kurve([[-228, 122, 1], [-262, 130], [-286, 116, 1]]), 15, M.stahl),
            teil(d, L, { schatten: 18, licht: 7, schmutz: 0.3, innen: [linie("M-54 -24L-104 24L-126 -10L-152 22L-174 -16L-200 22L-222 -22L-248 20L-270 -20M-78 -4L-60 30M-104 24L-90 60M-126 -10L-104 -50M-78 -4L-104 -50M-174 -16L-150 -50M-126 -10L-150 -50M-222 -22L-200 -56M-174 -16L-200 -56M-222 -22L-246 -60M-152 22L-126 62M-152 22L-196 62L-200 22L-240 66L-248 20L-290 64M-196 62L-176 94M-240 66L-216 116M-240 66L-268 118M-78 -4L-104 24M-126 -10L-78 -4", 4, dunkler(L, 0.55)), nurFein(() => [[-92, -24], [-138, -30], [-186, -36], [-232, -40], [-100, 4], [-150, 0], [-198, -2], [-248, -6], [-176, 38], [-222, 40], [-262, 48]].map(([x, y]) => feder([[x - 14, y + 5], [x, y - 3], [x + 12, y + 1]], 5, { farbe: heller(L, 0.6), o: 0.8 })).join("")), kratzer(-280, -30, 220, 120, 10, 6, { farbe: "#E0A080" })] }),
            ...kn.map(([x, y]) => [teil(kreisPfad(x, y, 6.4), M.messing, { schatten: 2.4, licht: 2, w: 2.4, schmutz: 0 })]),
            // Tear with stuffing
            nurFein(() => [form(kurve([[-272, 82, 1], [-256, 78], [-242, 88, 1], [-254, 96], [-266, 94]], true), "#F1E4BE"), linie(kurve([[-272, 82, 1], [-256, 78], [-242, 88, 1], [-254, 96], [-266, 94]], true), 2.4), linie("M-264 84l4 6M-254 82l2 8M-248 90l-4 5", 1.8, "#A9925F")]),
            teil(kasten(-38, -36, 56, 72, 7), M.stahl, { schatten: 10, licht: 5, innen: [kratzer(-32, -28, 44, 54, 8, 4)] }), schraube(-26, -22, 5), schraube(-26, 22, 5), schraube(6, -22, 5), schraube(6, 22, 5),
            // Belt buckle
            gurt([[-150, -54], [-152, 0], [-146, 60]], 24, "#4E5C62"), teil(kasten(-168, -10, 36, 40, 5), M.schwarz, { schatten: 6, licht: 4 }), teil(kasten(-161, -3, 22, 14, 3), C.rot, { schatten: 3, licht: 2, w: 2.6 })]
    } },

    // Bipod with two little boots, sits at the front of the stock
    s_bein: { at: "bein", keep: true, over: true, zeichnen: () => {
        const stiefel = (x, y, s) => [teil(kurve([[x - 9, y - 26, 1], [x + 9, y - 26, 1], [x + 9, y - 10], [x + s * 14, y - 7], [x + s * 26, y + 1], [x + s * 27, y + 7, 1], [x - s * 11, y + 7, 1], [x - s * 10, y - 8]], true), M.leder, { schatten: 5, licht: 3, innen: [nurFein(() => linie(`M${x - 5} ${y - 20}h11M${x - 5} ${y - 14}h11M${x - 3} ${y - 8}h11`, 2, C.creme))] }), teil(eckig([[x - s * 13, y + 5], [x + s * 29, y + 5], [x + s * 28, y + 12], [x - s * 13, y + 12]]), M.gummi, { schatten: 2, licht: 2, w: 2.6 })]
        const beinchen = s => [rohrVon([s * 8, 12], [s * 50, 104], 8, M.brueniert), rohrVon([s * 34, 70], [s * 58, 122], 5.4, M.blank), rohrVon([s * 32, 64], [s * 38, 78], 10.4, M.messing), stiefel(s * 60, 138, s)]
        return [beinchen(-1), beinchen(1), strang(kurve([[-26, 52, 1], [0, 62], [26, 52, 1]]), 4, M.stahl), mit("rotate(4 0 57)", () => [spirale(-20, 20, 59, 5.4, 7, M.blank, 3)]), ...klemme(-30, 30, 16, M.brueniert, 13), teil(kreisPfad(0, 14, 12), M.messing, { schatten: 5, licht: 3 }), schraube(0, 14, 6, { art: "sechs", farbe: M.messing })]
    } },

    // Skeleton: spine as the upper rail, ribs, breastbone and shoulder blade
    s_skelett: { symbol: { dreh: 20 }, zeichnen: () => {
        const wirbel = Array.from({ length: 8 }, (_, i) => { const x = -34 - i * 27, y = -8 - Math.sin(i / 7 * 2.6) * 12 - i * 1.6; return [x, y, i] })
        return [
            // Ribs
            ...wirbel.slice(1, 7).map(([x, y, i]) => { const l = 34 + i * 12, t = y + 12; return horn([[x + 3, t - 8], [x + 16, t + l * 0.34], [x + 10, t + l * 0.72], [x - 6, t + l]], 12.5, C.knochen, { spitz: 0.62 }) }),
            knochen([-30, 32], [-238, 104], 17),
            ...wirbel.map(([x, y, i]) => [teil(kurve([[x - 4, y - 8, 1], [x - 9, y - 27], [x - 2, y - 31], [x + 5, y - 26], [x + 5, y - 8, 1]], true), C.knochen, { schatten: 4, licht: 2 }), teil(kurve([[x - 12, y - 10], [x, y - 8], [x + 12, y - 10], [x + 14, y], [x + 12, y + 11], [x, y + 9], [x - 12, y + 11], [x - 14, y]], true), C.knochen, { schatten: 6, licht: 3, innen: [nurFein(() => feder([[x - 8, y + 2], [x, y + 4], [x + 8, y + 1]], 2.4, { farbe: C.knochentief }))] })]),
            // Shoulder blade as a butt
            teil(kurve([[-232, -54, 1], [-262, -58], [-284, -44], [-292, 10], [-282, 78], [-258, 128, 1], [-236, 120], [-234, 84], [-246, 40], [-244, 0], [-226, -24, 1]], true) + kreisPfad(-266, 30, 8, 22), C.knochen, { schatten: 9, licht: 5, innen: [nurFein(() => federn([[[-270, -44], [-280, 6], [-272, 70]], [[-250, -40], [-254, -10]], [[-250, 76], [-246, 104]]], 2.8, { farbe: C.knochentief })), linie("M-262 -56L-256 -38L-262 -28", 2.2)] }),
            // Wire bindings and steel mount
            ...[[-238, 92], [-232, -30]].map(([x, y]) => linie(`M${x - 9} ${y - 12}L${x + 11} ${y + 8}M${x - 11} ${y - 5}L${x + 9} ${y + 14}M${x + 10} ${y - 12}L${x - 10} ${y + 12}`, 3.4, "#7F5130")), teil(kasten(-28, -31, 48, 74, 6), M.brueniert, { schatten: 9, licht: 4, innen: [kratzer(-24, -20, 40, 50, 8, 4), rostkante([[-26, 41], [18, 41]], 6, 5, { seite: -1 })] }), schraube(-14, -17, 5), schraube(-14, 28, 5), schraube(8, -17, 5), schraube(8, 28, 5)]
    } },

    // Pocket stock: plain butt with canvas pouch, cartridge loops, sewn-on heart, dice and cloverleaf
    s_tasche: { symbol: { dreh: 20 }, zeichnen: () => {
        const T = "#A9A06A", d = kurve([[20, -28, 1], [-40, -28], [-90, -26], [-282, -44, 1], [-290, 36], [-280, 116, 1], [-200, 84], [-90, 42], [-40, 32], [20, 28, 1]], true)
        return [teil(d, "#8A5A3A", { schatten: 15, licht: 5, innen: [maserung([[30, 0], [-120, 10], [-300, 40]], 150, { n: 40, saat: 9 }), kratzer(-120, -16, 110, 40, 8, 4, { farbe: "#D9A878" })] }), teil(kurve([[-274, -48, 1], [-294, -46, 1], [-302, 36], [-292, 124, 1], [-272, 118, 1], [-280, 36]], true), M.gummi, { schatten: 6, licht: 3 }),
            // Clover and dice on the cord
            schnur([[-150, 78], [-146, 98], [-152, 112]], 4.6, C.gelb), mit("rotate(12 -152 124)", () => [teil(kasten(-165, 111, 27, 27, 5), C.creme, { schatten: 5, licht: 3, schmutz: 0.1, innen: [[-158, 118], [-145, 131], [-151.5, 124.5], [-158, 131], [-145, 118]].map(([x, y]) => form(kreisPfad(x, y, 2.8), F.tinte)) })]),
            schnur([[-128, 70], [-116, 86], [-114, 96]], 4.6, C.gelb), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => teil(kreisPfad(-114 + a * 7, 107 + b * 7, 8), "#6E9A4A", { schatten: 3, licht: 2, w: 2.4, schmutz: 0 })),
            // Pouch
            teil(kurve([[-258, -24, 1], [-120, -18, 1], [-112, 70, 1], [-120, 80], [-246, 88], [-258, 78, 1]], true), T, { schatten: 14, licht: 4, schmutz: 0.4, innen: [stich("M-250 76C-210 82 -160 78 -122 68"), federn([[[-240, 50], [-244, 64], [-240, 78]], [[-134, 48], [-130, 60], [-134, 72]]], 3.4, { o: 0.6 })] }),
            teil(kurve([[-264, -34, 1], [-114, -26, 1], [-112, 16, 1], [-160, 28], [-188, 34], [-216, 30], [-262, 20, 1]], true), heller(T, 0.14), { schatten: 9, licht: 4, schmutz: 0.4, innen: [stich("M-256 12C-220 22 -170 28 -120 8"), form(kasten(-246, -22, 34, 32, 3), C.creme), linie(kasten(-246, -22, 34, 32, 3), 2.4), mit("translate(-229 -4) scale(0.82)", () => [form(kurve([[0, 16, 1], [-14, 3], [-16, -7], [-8, -13], [0, -6, 1], [8, -13], [16, -7], [14, 3]], true), C.rot)])] }),
            ...[-196, -140].map(x => [gurt([[x, -30], [x - 1, 8], [x, 44]], 13, M.leder), teil(kasten(x - 9, 16, 18, 15, 3), M.messing, { schatten: 3, licht: 2, w: 2.6 }), loch(kasten(x - 4, 20, 8, 7))]),
            // Cartridge loops at the front
            ...[-88, -68, -48].map((x, i) => mit(`rotate(-90 ${x} 26)`, () => [patrone(x, 26 - i * 0.6, 58, 7.4, { schrot: i === 1, kopf: i === 1 ? C.rot : M.kupfer })])), teil(eckig([[-102, -8], [-34, -9], [-34, 12], [-102, 14]]), M.lederhell, { schatten: 5, licht: 3, innen: [linie("M-78 -10V16M-58 -10V16", 2.6), stich("M-100 -3L-36 -4", C.creme, 1.8)] }),
            teil(kasten(-14, -33, 28, 66, 5), M.brueniert, { schatten: 8, licht: 4 }), schraube(0, -18, 5), schraube(0, 18, 5)]
    } }
}
