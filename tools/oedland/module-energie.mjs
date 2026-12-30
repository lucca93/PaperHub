// Energy parts: seven cells and regulators under the housing. Anchor = centre of the mount at the bottom edge,
// tongue 20 upwards (the body lies behind it), at most 120 wide and 150 deep.
import * as B from "./waffenbau.mjs"
import { C, G, funke, glas, leuchte, schnur, stich } from "./modulteile.mjs"
import { blitz, kabel, reif, reifrand, skala, tropfen, wickel, zapfen, zelle } from "./waffenteile.mjs"
const { F, M, clip, dunkler, eckig, feder, federn, form, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, mit, naht, niete, nieten, nurFein, platte, platzer, rillen, rohr, rohrVon, rostfleck, rostkante, schraube, schrauben, spirale, strang, teil, wurf, zufall } = B

const sockel = (b, h, farbe = M.brueniert, y = 0) => [teil(eckig([[-b / 2, y - 20], [b / 2, y - 20], [b / 2 + 3, y + h], [-b / 2 - 3, y + h]]), farbe, { schatten: 7, licht: 3 }), schraube(-b / 2 + 9, y + h - 9, 4.4), schraube(b / 2 - 9, y + h - 9, 4.4)]

export const MODULE = {
    // Double cell: one turquoise and one amber tube in a yellow frame, bridged at the top and bottom
    e_zelle: { zeichnen: () => [
        zelle(-29, 12, 46, 112, { stand: 0.78 }), zelle(29, 12, 46, 112, { kern: "#D9822B", hell: "#F6CF6B", stand: 0.62 }),
        ...sockel(104, 22, C.gelb), teil(kasten(-60, 112, 120, 26, 6), C.gelb, { schatten: 7, licht: 4, innen: [kratzer(-54, 116, 108, 18, 8, 3, { farbe: "#F8E6B0" }), rostkante([[-56, 137], [50, 137]], 6, 6, { seite: -1 })] }), ...schrauben([[-46, 125], [46, 125]], 5.4),
        // Two dots as a symbol and the connecting cable
        form(kreisPfad(-9, 125, 5) + kreisPfad(9, 125, 5), F.tinte), kabel([[-29, 138], [-16, 150], [16, 150], [29, 138]], 9, C.rot, C.creme)
    ] },

    // Saver regulator: green box with a needle in the green range, red handle, at the bottom a tap that only drips
    e_spar: { zeichnen: () => [
        // Tap
        teil(kurve([[-16, 84, 1], [16, 84, 1], [16, 98], [34, 104], [38, 122, 1], [22, 124, 1], [18, 116], [4, 114], [-12, 108]], true), M.messing, { schatten: 5, licht: 3 }), tropfen(30, 127, 21, G.gluthell),
        teil(kurve([[-52, 96, 1], [-46, 88], [-8, 93], [-8, 103], [-46, 108]], true), C.rot, { schatten: 4, licht: 3 }), teil(kreisPfad(-2, 98, 8), M.stahl, { schatten: 3, licht: 2.6 }), schraube(-2, 98, 4.4),
        ...sockel(66, 12), teil(kasten(-42, 4, 84, 84, 10), "#7FA06B", { schatten: 10, licht: 5, innen: [kratzer(-38, 8, 76, 76, 9, 5), platzer(30, 78, 7, 3)] }),
        skala(0, 44, 31, { winkel: -58, feld: [-88, -30], feldfarbe: "#6FA24C" }), schraube(-33, 13, 4), schraube(33, 13, 4), schraube(-33, 79, 4), schraube(33, 79, 4)
    ] },

    // Fast loader: a jar full of glowing juice in a wire basket, two striped drinking straws lead into the weapon
    e_schnell: { zeichnen: () => {
        const becher = kurve([[-42, 48, 1], [42, 48, 1], [35, 128, 1], [28, 138], [-28, 138], [-35, 128, 1]], true)
        const halm = (x1, y1, x2, y2, farbe) => { const l = Math.hypot(x2 - x1, y2 - y1), w = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return mit(`rotate(${w.toFixed(1)} ${x1} ${y1})`, () => [teil(kasten(x1, y1 - 6.5, l, 13, 3), C.creme, { schatten: 3.4, licht: 2.4, w: 2.8, schmutz: 0, innen: [form(Array.from({ length: 9 }, (_, i) => eckig([[x1 + i * 18, y1 - 8], [x1 + 9 + i * 18, y1 - 8], [x1 + 3 + i * 18, y1 + 8], [x1 - 6 + i * 18, y1 + 8]])).join(""), farbe)] })]) }
        return [halm(-20, -20, -10, 74, C.rot), halm(22, -20, 8, 74, C.blau),
            glas(becher, "#E4EFEA", { schatten: 5, innen: [form(eckig([[-60, 70], [-30, 66], [0, 71], [30, 66], [60, 70], [60, 150], [-60, 150]]), G.glut), form(eckig([[-60, 70], [-30, 66], [0, 71], [30, 66], [60, 70], [60, 77], [0, 78], [-60, 77]]), G.gluthell), form(eckig([[-14, 72], [-4, 72], [0, 118], [-9, 119]]), "#D98A78", 0.85), form(eckig([[6, 72], [15, 72], [8, 118], [0, 118]]), "#8FB8CC", 0.85), ...[[-24, 92, 4.4], [22, 102, 5], [-18, 116, 3], [16, 124, 3.4], [26, 84, 2.6]].map(([x, y, r]) => form(kreisPfad(x, y, r), "#C9F1EA"))], glanz: [[[-34, 112], [-37, 84], [-38, 58]]], dick: 5 }),
            // Wire basket and foot
            linie("M-46 100H46", 8, F.tinte), linie("M-46 100H46", 3.6, M.blank), strang(kurve([[-40, 30, 1], [-52, 50], [-46, 100], [-36, 140, 1]]), 6, M.stahl), strang(kurve([[40, 30, 1], [52, 50], [46, 100], [36, 140, 1]]), 6, M.stahl), teil(kasten(-42, 134, 84, 13, 5), M.brueniert, { schatten: 4, licht: 3 }),
            // Terminal strip on top, the straws run through in front of it
            teil(kasten(-48, 16, 96, 18, 5), M.brueniert, { schatten: 5, licht: 3 }), schraube(-38, 25, 4.6), schraube(38, 25, 4.6), funke(0, 25, 10, [F.tinte, C.gelb])]
    } },

    // Overcharge coil: thick copper winding with a ring cap, sparks jump across, the needle stands past the end of the scale
    e_spule: { zeichnen: () => [
        ...sockel(60, 10), mit("rotate(90 0 40)", () => [wickel(-24, 50, 40, 31, 9, M.kupfer)]), teil(kasten(-40, 6, 80, 12, 5), M.schwarz, { schatten: 4, licht: 3 }),
        teil(kasten(-54, 84, 108, 22, 11), M.blank, { schatten: 7, licht: 5, schmutz: 0.1, innen: [feder([[-46, 90], [0, 88], [40, 90]], 5, { farbe: "#FFFFFF" })] }),
        blitz([-38, 18], [-46, 84], { w: 5, zack: 9, n: 6, saat: 3, aeste: 1 }), blitz([38, 18], [46, 84], { w: 5, zack: 9, n: 6, saat: 8, aeste: 1 }),
        skala(0, 120, 28, { winkel: 74, feld: [-10, 52], feldfarbe: C.rot }), funke(27, 112, 10, [F.tinte, "#FFF3B0"])
    ] },

    // Cold circuit: frosted pipe coil with snow star and icicles
    e_kalt: { zeichnen: () => {
        const w = [28, 50, 72, 94], weg = kurve([[-24, -14, 1], [-24, 28, 1], [34, 28, 1], [47, 39], [34, 50, 1], [-34, 50, 1], [-47, 61], [-34, 72, 1], [34, 72, 1], [47, 83], [34, 94, 1], [-34, 94, 1]])
        return [...[-36, -22, -8, 8, 22, 36].map((x, i) => zapfen(x, 98, [34, 22, 44, 28, 48, 24][i], 13, i + 3)), teil(kasten(-52, 12, 14, 96, 5), M.stahl, { schatten: 4, licht: 3 }), teil(kasten(38, 12, 14, 96, 5), M.stahl, { schatten: 4, licht: 3 }), strang(weg, 13, "#8FC0D4"), rohr(-36, 40, 94, 7, "#8FC0D4"),
            ...w.map((y, i) => reifrand([[-38, y - 6], [0, y - 7], [38, y - 6]], 7, i + 2)), ...sockel(64, 12, "#8FB0BE"), reifrand([[-34, 14], [0, 13], [34, 14]], 10, 9),
            // Snow star on the disc
            teil(kreisPfad(0, 61, 24), "#EAF4F6", { schatten: 5, licht: 3, schmutz: 0 }), linie([0, 60, 120].map(a => { const c = Math.cos(a * Math.PI / 180 + 0.52), s = Math.sin(a * Math.PI / 180 + 0.52), q = (r, u) => `${(c * r - s * u).toFixed(1)} ${(61 + s * r + c * u).toFixed(1)}`; return `M${q(-17, 0)}L${q(17, 0)}M${q(16, -5)}L${q(10, 0)}L${q(16, 5)}M${q(-16, -5)}L${q(-10, 0)}L${q(-16, 5)}` }).join(""), 3.6, "#2E6F94")]
    } },

    // Solar foil: five panels as a fan, unfolded downwards, with a small brass sun at the pivot
    e_solar: { zeichnen: () => [
        ...[-2, 2, -1, 1, 0].map(i => mit(`rotate(${i * 21} 0 14)`, () => { const h = 128 - Math.abs(i) * 4; return [teil(eckig([[-11, 22], [11, 22], [22, h], [-22, h]]), i % 2 ? "#3F6F9E" : "#33598A", { schatten: 5, licht: 4, schmutz: 0.05, innen: [form(eckig([[-30, 60 + i * 5], [30, 38 + i * 5], [30, 52 + i * 5], [-30, 78 + i * 5]]), "#8FB9D6", 0.85), linie(`M0 22V${h}M-30 46H30M-30 70H30M-30 94H30`, 2.4, "#D9E6EA", 0.95)] }), teil(eckig([[-23, h - 4], [23, h - 4], [23, h + 5], [-23, h + 5]]), C.alu, { schatten: 2, licht: 2, w: 2.6 })] })),
        ...sockel(54, 8), teil(eckig(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, r = i % 2 ? 17 : 27; return [Math.cos(a) * r, 24 + Math.sin(a) * r] })), C.gelb, { schatten: 4, licht: 3, schmutz: 0.05 }), teil(kreisPfad(0, 24, 13), M.messing, { schatten: 4, licht: 3 }), nurFein(() => linie("M-6 22q2 -3 4 0M2 22q2 -3 4 0M-5 28q5 5 10 0", 2.2))
    ] },

    // Unstable core: glowing, cracked sphere in a bent cage, warning stripes, sparks
    e_kern: { zeichnen: () => {
        const X = 0, Y = 70, R = 37
        return [...[[-52, 40, -64, 26], [52, 44, 66, 32], [-50, 98, -62, 112], [51, 98, 62, 110], [-56, 70, -72, 70], [56, 70, 72, 72]].map(([a, b, c, d]) => feder([[a, b], [c, d]], 9) + feder([[a, b], [c, d]], 5, { farbe: C.glut })),
            teil(kreisPfad(X, Y, R), "#E8622A", { schatten: 0, licht: 0, schmutz: 0, innen: [form(kreisPfad(X - 2, Y - 2, R * 0.8), "#F2913A"), form(kreisPfad(X - 4, Y - 4, R * 0.56), "#F9CC58"), form(kreisPfad(X - 6, Y - 6, R * 0.3), "#FFF6CE"), linie(`M-40 60L-22 66L-14 52L-2 62L6 46L12 32M-14 52L-20 38M-2 62L4 80L-6 92L2 110M4 80L20 84L28 98M20 84L40 74`, 4, "#7A1F12")] }),
            // Cage: two hoops, one sprung open
            strang(kurve([[-26, 18, 1], [-48, 42], [-50, 70], [-46, 98], [-26, 122, 1]]), 9, M.brueniert), strang(kurve([[26, 18, 1], [48, 42], [50, 70], [46, 98], [26, 122, 1]]), 9, M.brueniert), strang(kurve([[-6, 18, 1], [-15, 44], [-17, 62], [-26, 74, 1]]), 8, M.brueniert), strang(kurve([[6, 122, 1], [16, 102], [18, 88], [30, 78, 1]]), 8, M.brueniert),
            ...sockel(66, 20), teil(kasten(-42, 116, 84, 24, 5), C.gelb, { schatten: 6, licht: 4, innen: [form([0, 1, 2, 3, 4].map(i => eckig([[-46 + i * 22, 144], [-34 + i * 22, 144], [-22 + i * 22, 112], [-34 + i * 22, 112]])).join(""), F.tinte)] }), funke(34, 42, 15, [F.tinte, "#FFF6CE"]), funke(-34, 96, 12, [F.tinte, "#FFF6CE"])]
    } }
}
