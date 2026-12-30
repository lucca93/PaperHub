// Grips: pistol grips (anchor = top centre, tongue 18 upwards, 134 long, tilted to the left at the bottom), foregrips and horizontal sleeves for melee (<id>_nah).
// Sleeves wrap the grip of the weapon: anchor in the middle, 200 long, 76 thick, over and keep.
import * as B from "./waffenbau.mjs"
import { C, G, gurt, horn, klemme, leuchte, schnur, stich } from "./modulteile.mjs"
const { F, M, abrieb, ast, clip, dunkler, eckig, feder, federn, fischhaut, form, gravur, heller, kasten, kratzer, kreisPfad, kurve, linie, loch, loecher, maserung, mit, niete, nieten, nurFein, platte, platzer, quaste, rillen, rohr, rostfleck, rostkante, schraube, schrauben, strang, teil, wicklung, wurf, zufall } = B

// Stand upright what was drawn lying: x = 0 is at the top at the frame, negative x point down to the left
const stehend = inhalt => mit("rotate(-84 0 0)", inhalt)
const NAH = { over: true, keep: true }

// Handlebar grip: rubber with rings and collar, x1 is the closed end
const lenker = (x1, x2, r) => [rohr(x1 + 6, x2, 0, r, C.tuerkis, { enden: 12, schmutz: 0.2, innen: [rillen(x1 + 26, x2 - 20, -r - 4, r + 4, Math.round((x2 - x1) / 14), C.tuerkis, { w: 5 }), form(kasten(x1 + 6, -r, 12, 2 * r), dunkler(C.tuerkis, 0.3), 0.6), feder([[x1 + 20, -r * 0.62], [(x1 + x2) / 2, -r * 0.66], [x2 - 16, -r * 0.62]], 5, { farbe: "#D6EFE6", o: 0.9 })] }), rohr(x2 - 14, x2, 0, r + 7, C.tuerkis, { enden: 5 })]
const fransen = (x, y, l, saat, w = 90) => mit(`rotate(${w - 90} ${x} ${y})`, () => { const z = zufall(saat); return [[C.rot, -16, -26], [C.creme, -8, -10], [C.gelb, 0, 4], [C.rot, 8, 12], [C.creme, 15, 30]].map(([f, a, b]) => { const m = l * z.von(0.82, 1.06), q = [[x + a, y - 8], [x + a * 1.1 + z.um(4), y + m * 0.45], [x + b, y + m]]; return strang(kurve(q), 6.4, f, { glanz: 0.5 }) }) })
// Counterweight: knurled rod, at the left end a heavy iron ball with casting seam, red band and eyelet (x = centre, R = radius of the ball)
const kugelguss = (x, R) => [teil(kreisPfad(x - R - 5, 0, R * 0.3) + kreisPfad(x - R - 5, 0, R * 0.13), M.stahl, { schatten: 5, licht: 3 }), teil(kreisPfad(x, 0, R), M.guss, { schatten: R * 0.42, licht: 6, innen: [form(kurve([[x - R * 0.2, -R, 1], [x - R * 0.34, 0], [x - R * 0.2, R, 1], [x + R * 0.24, R, 1], [x + R * 0.12, 0], [x + R * 0.24, -R, 1]], true), C.rot), linie(kurve([[x - R * 0.2, -R, 1], [x - R * 0.34, 0], [x - R * 0.2, R, 1]]) + kurve([[x + R * 0.24, -R, 1], [x + R * 0.12, 0], [x + R * 0.24, R, 1]]), 2.6),
    feder([[x - R * 0.68, -R * 0.2], [x - R * 0.48, -R * 0.56], [x - R * 0.16, -R * 0.74]], R * 0.17, { farbe: "#F1EFE4" }), platzer(x + R * 0.02, R * 0.36, 7, 5), kratzer(x - R * 0.7, -R * 0.5, R * 1.3, R, 7, 5, { lang: 14 }), rostfleck(x + R * 0.5, -R * 0.34, 7, 6)] })]
const hantel = (x1, x2, r, scheiben, kugel) => [rohr(x1, x2, 0, r, M.stahl, { innen: [nurFein(() => fischhaut(kasten(x1 + 8, -r * 0.82, x2 - x1 - 16, r * 1.64), M.stahl, { abstand: 8, winkel: 34 }))] }), rohr(x2 - 12, x2, 0, r + 6, M.stahl, { enden: 4 }), ...kugelguss(...kugel), ...scheiben.map(([x, b, R, f]) => rohr(x, x + b, 0, R, f, { enden: 7, innen: [linie(`M${x + b * 0.5} ${-R}V${R}`, 2.4, dunkler(f, 0.6)), kratzer(x, -R + 6, b, 2 * R - 12, 5, x + 200, { lang: 12 })] }))]

export const MODULE = {
    r_gummi: { symbol: { dreh: 24 }, zeichnen: () => [fransen(-14, 126, 44, 3, 98), stehend(() => lenker(-138, 18, 31)), teil(kreisPfad(-13, 127, 10), M.messing, { schatten: 4, licht: 2.4 })] },
    r_gummi_nah: { ...NAH, zeichnen: () => [fransen(-104, 0, 52, 5, 168), lenker(-112, 104, 34), teil(kreisPfad(-106, 0, 9), M.messing, { schatten: 4, licht: 2.4 })] },

    // Walnut: curved, checkering in a diamond panel, brass diamond and cap
    r_holz: { zeichnen: () => {
        const d = kurve([[-38, -18, 1], [-40, 4, 1], [-34, 22], [-44, 56], [-58, 92], [-66, 126, 1], [18, 134, 1], [22, 104], [30, 74], [28, 50], [34, 28], [40, 4, 1], [38, -18, 1]], true)
        return [teil(d, M.nuss, { schatten: 13, licht: 5, innen: [maserung([[4, -20], [-4, 50], [-24, 134]], 96, { n: 30, saat: 7 }), ast(12, 112, 5, F.braun, 80), kratzer(-40, 10, 70, 100, 7, 4, { farbe: "#E9C79A" }), feder([[-28, -8], [-28, 26], [-40, 62], [-52, 106]], 6, { farbe: heller(M.nuss, 0.6), o: 0.8 })] }),
            fischhaut(kurve([[-6, 20, 1], [24, 52], [8, 92, 1], [-36, 96, 1], [-30, 58]], true), M.nuss, { abstand: 8 }), teil(eckig([[-6, 44], [5, 59], [-9, 75], [-20, 59]]), M.messing, { schatten: 4, licht: 2.6 }), schraube(-7.5, 59, 5, { farbe: M.messing }),
            teil(eckig([[-68, 120], [20, 128], [18, 143], [-70, 134]]), M.messing, { schatten: 5, licht: 3 }), schraube(0, 9, 5, { farbe: M.messing }), schraube(-48, 132, 4, { farbe: M.messing }), schraube(4, 137, 4, { farbe: M.messing })]
    } },
    r_holz_nah: { ...NAH, zeichnen: () => {
        const d = kurve([[-106, -38, 1], [-80, -42], [-50, -36], [-10, -41], [40, -36], [80, -41], [104, -34, 1], [104, 34, 1], [80, 41], [40, 36], [-10, 41], [-50, 36], [-80, 42], [-106, 38, 1]], true)
        return [teil(d, M.nuss, { schatten: 13, licht: 5, innen: [maserung([[-110, 0], [0, 2], [110, 0]], 80, { n: 30, saat: 12 }), feder([[-98, -28], [0, -30], [98, -26]], 6, { farbe: heller(M.nuss, 0.6), o: 0.8 }), kratzer(-90, -24, 170, 50, 8, 4, { farbe: "#E9C79A" })] }),
            fischhaut(kurve([[-66, 0, 1], [-40, -22], [0, -26], [40, -22], [66, 0, 1], [40, 22], [0, 26], [-40, 22]], true), M.nuss, { abstand: 8 }), teil(eckig([[-18, 0], [0, -13], [18, 0], [0, 13]]), M.messing, { schatten: 4, licht: 2.6 }), schraube(0, 0, 5, { farbe: M.messing }),
            ...[-108, 92].map(x => [teil(kasten(x, -41, 16, 82, 4), M.messing, { schatten: 9, licht: 4 }), schraube(x + 8, -24, 4, { farbe: M.messing }), schraube(x + 8, 24, 4, { farbe: M.messing })])]
    } },

    // Quick draw: skeleton painted orange with finger ring and catch hook
    r_schnell: { zeichnen: () => {
        const aussen = kurve([[-36, -18, 1], [-37, 6, 1], [-50, 40], [-62, 76], [-64, 108], [-52, 124], [-30, 128, 1], [4, 132, 1], [14, 108], [20, 70], [32, 40], [38, 8, 1], [36, -18, 1]], true), innen = kurve([[-20, 20, 1], [18, 20, 1], [16, 38], [8, 66, 1], [-34, 66, 1], [-28, 42]], true) + kurve([[-39, 80, 1], [4, 80, 1], [0, 112, 1], [-30, 110], [-44, 100]], true)
        return [teil(kurve([[8, 100, 1], [30, 92], [54, 100], [60, 122], [46, 142], [22, 146], [2, 134], [-4, 118, 1]], true) + kreisPfad(29, 119, 15, 14), M.stahl, { schatten: 8, licht: 4 }),
            teil(aussen + innen, C.orange, { schatten: 11, licht: 5, innen: [kratzer(-60, -6, 90, 130, 14, 5), platzer(-54, 60, 7, 3), platzer(24, 34, 6, 8), platzer(-24, 121, 6, 5)] }),
            // Haste: three bars
            nurFein(() => ["M-28 -6l12 0 6 16 -12 0Z", "M-8 -6l12 0 6 16 -12 0Z", "M12 -6l12 0 6 16 -12 0Z"].map(p => form(p, C.creme)).join("")), schraube(-46, 72, 5), schraube(12, 73, 5),
            horn([[-46, 32], [-62, 20], [-66, 2], [-58, -8]], 15, M.stahl, { tief: M.dunkel }), schraube(-46, 32, 5)]
    } },

    // Moulded grip: modelling clay with the impressions of someone else's hand
    r_form: { zeichnen: () => {
        const K = "#D08E66", d = kurve([[-40, -18, 1], [-42, 2], [-56, 2], [-66, 12], [-60, 26], [-50, 44], [-58, 76], [-66, 112], [-60, 132], [-30, 140], [14, 142], [44, 138], [50, 126], [36, 118], [20, 114], [16, 104], [30, 92], [30, 80], [16, 74], [24, 62], [36, 54], [34, 42], [22, 34], [30, 22], [42, 8], [40, -18, 1]], true)
        const mulde = (x, y, l, b, w) => mit(`rotate(${w} ${x} ${y})`, () => [form(kreisPfad(x, y, l, b), dunkler(K, 0.34)), form(kurve([[x - l * 0.9, y + b * 0.2], [x, y + b * 0.95], [x + l * 0.9, y + b * 0.2], [x, y + b * 0.5]], true), heller(K, 0.55)), linie(kreisPfad(x, y, l, b), 2, dunkler(K, 0.65)), nurFein(() => linie([-0.5, -0.2, 0.1, 0.4].map(q => `M${x + l * q} ${y - b * 0.55}q${l * 0.12} ${b * 0.5} 0 ${b}`).join(""), 1.5, dunkler(K, 0.6), 0.8))])
        return [teil(d, K, { schatten: 14, licht: 5, schmutz: 0.3, innen: [kratzer(-54, 20, 80, 100, 8, 4, { farbe: "#F0C9AA" }), feder([[-34, -6], [-38, 40], [-48, 84]], 6, { farbe: heller(K, 0.6), o: 0.7 })] }),
            mulde(4, 44, 23, 9, -8), mulde(0, 72, 23, 9, -10), mulde(-6, 100, 22, 9, -12), mulde(-34, 20, 15, 11, 28),
            schraube(6, 6, 5), teil(kasten(-52, 124, 84, 8, 3), M.stahl, { schatten: 3, licht: 2, w: 2.6 }), schraube(-42, 128, 3.6), schraube(22, 128, 3.6)]
    } },

    // Leather wrap: crossed straps over light leather, cords with beads and a feather
    r_leder: { zeichnen: () => {
        const d = kurve([[-37, -18, 1], [-39, 6, 1], [-47, 54], [-60, 142, 1], [21, 148, 1], [32, 62], [38, 6, 1], [37, -18, 1]], true), quer = Array.from({ length: 6 }, (_, i) => [i * 26 - 12, i])
        return [// The cords hang at the back of the grip, so that it does not get smaller on pistols and there is room for the magazine
            mit("translate(-30 -44)", () => [strang(kurve([[-10, 116, 1], [-32, 124], [-42, 146], [-36, 162, 1]]), 5, "#6E4529"), teil(kreisPfad(-39, 154, 8), C.rot, { schatten: 3, licht: 2, w: 2.6 })]),
            mit("translate(-26 -28)", () => [strang(kurve([[-14, 118, 1], [-46, 126], [-62, 140], [-60, 160], [-70, 176, 1]]), 5, "#6E4529"), teil(kreisPfad(-61, 154, 8), C.tuerkis, { schatten: 3, licht: 2, w: 2.6 }),
            teil(kurve([[-70, 170, 1], [-80, 178], [-88, 196], [-86, 206, 1], [-74, 200], [-64, 186]], true), "#EFE6CE", { schatten: 3, licht: 2, innen: [form(eckig([[-92, 190], [-70, 196], [-74, 212], [-96, 210]]), "#5A4030"), linie("M-69 172L-85 203", 1.8)] })]),
            teil(d, M.lederhell, { schatten: 13, licht: 5, schmutz: 0.4, innen: [kratzer(-50, 0, 80, 120, 8, 4, { farbe: "#E9C79A" })] }),
            ...clipGriff(d, quer.map(([y, i]) => [riemen([[-60, y + 26], [44, y]], 13), riemen([[-60, y], [44, y + 26]], 13)])),
            teil(eckig([[-62, 132], [23, 138], [21, 151], [-64, 145]]), "#6E4529", { schatten: 5, licht: 3 }), stich("M-56 139L17 145", C.creme), ...[2, 29, 56, 83, 110].map((y, i) => niete(-3 - y * 0.12, y + 14, 5, M.messing))]
    } },
    r_leder_nah: { ...NAH, zeichnen: () => {
        const d = kurve([[-104, -36, 1], [-60, -39], [0, -37], [60, -39], [104, -36, 1], [104, 36, 1], [60, 39], [0, 37], [-60, 39], [-104, 36, 1]], true)
        return [strang(kurve([[-88, 34, 1], [-96, 54], [-88, 72], [-94, 88, 1]]), 5.4, "#6E4529"), strang(kurve([[-76, 34, 1], [-72, 52], [-78, 72, 1]]), 5.4, "#6E4529"), teil(kreisPfad(-91, 66, 8), C.tuerkis, { schatten: 3, licht: 2, w: 2.6 }), teil(kreisPfad(-75, 58, 8), C.rot, { schatten: 3, licht: 2, w: 2.6 }),
            teil(d, M.lederhell, { schatten: 13, licht: 5, schmutz: 0.4 }), ...clipGriff(d, Array.from({ length: 7 }, (_, i) => -96 + i * 32).map(x => [riemen([[x, -46], [x + 30, 46]], 13), riemen([[x + 30, -46], [x, 46]], 13)])),
            ...[-108, 94].map(x => [teil(kasten(x, -41, 15, 82, 4), "#6E4529", { schatten: 8, licht: 4 }), stich(`M${x + 7.5} -36V36`, C.creme)]), ...[-65, -33, -1, 31, 63].map(x => niete(x, 0, 5, M.messing))]
    } },

    // Foregrip: turned table leg on a clamp
    r_vorder: { at: "vorn", keep: true, over: true, zeichnen: () => {
        const H = "#C08A4E", d = kurve([[-17, 10, 1], [-17, 22, 1], [-11, 28], [-12, 36, 1], [-22, 42], [-25, 54], [-18, 66], [-14, 72, 1], [-14, 78, 1], [-20, 88], [-19, 104], [-15, 116], [-22, 126], [-20, 138], [-10, 144, 1], [10, 144, 1], [20, 138], [22, 126], [15, 116], [19, 104], [20, 88], [14, 78, 1], [14, 72, 1], [18, 66], [25, 54], [22, 42], [12, 36, 1], [11, 28], [17, 22, 1], [17, 10, 1]], true)
        return [teil(d, H, { schatten: 8, licht: 4, innen: [form(kurve([[6, 8, 1], [6, 36], [12, 54], [5, 74], [9, 96], [5, 118], [10, 146, 1], [40, 146, 1], [40, 8, 1]], true), dunkler(H, 0.45), 0.5), nurFein(() => form(kurve([[6, 8, 1], [6, 36], [12, 54], [5, 74], [9, 96], [5, 118], [10, 146, 1], [40, 146, 1], [40, 8, 1]], true), "url(#s)", 0.6)), maserung([[0, 8], [0, 146]], 40, { n: 12, saat: 3 }), feder([[-13, 46], [-16, 54], [-12, 64]], 5, { farbe: "#F6E2B8" }), feder([[-11, 84], [-11, 96], [-9, 110]], 4.4, { farbe: "#F6E2B8" }), linie("M-20 36H20M-20 28H20M-20 72H20M-20 78H20M-24 118H24", 2.2, dunkler(H, 0.65))] }),
            ...klemme(-31, 31, 13, M.brueniert, 13), teil(kasten(30, -8, 14, 16, 3), M.stahl, { schatten: 4, licht: 2, innen: [rillen(33, 41, -7, 7, 3, M.stahl, { w: 2 })] })]
    } },

    // Thorns: leather sleeve around which a steel vine with long thorns winds
    r_dorn: { ...NAH, symbol: { dreh: -28 }, zeichnen: () => {
        const dorn = (x, y, w, l) => mit(`rotate(${w} ${x} ${y})`, () => [horn([[x, y], [x + l * 0.5, y - 2], [x + l, y + 5]], 19, M.blank, { tief: M.dunkel, spitz: 0.02 })])
        return [...[[-80, -34, -112, 34], [-34, -36, -84, 38], [16, -36, -76, 38], [66, -34, -66, 34]].map(a => dorn(...a)), ...[[-66, 34, 112, 34], [-16, 36, 96, 38], [34, 36, 80, 38], [82, 34, 66, 32]].map(a => dorn(...a)),
            teil(kurve([[-104, -35, 1], [0, -38], [104, -35, 1], [104, 35, 1], [0, 38], [-104, 35, 1]], true), "#7B4A33", { schatten: 13, licht: 5, schmutz: 0.4, innen: [kratzer(-96, -26, 190, 54, 12, 5, { farbe: "#C99A72" })] }),
            ...[-96, -46, 4, 54].map(x => strang(kurve([[x, 40, 1], [x + 8, 14], [x + 26, -14], [x + 40, -40, 1]]), 10, M.dunkel)), ...[[-75, 4], [-24, 2], [27, 2], [77, 2]].map(([x, y], i) => mit(`rotate(${-20 + i * 14} ${x} ${y})`, () => [horn([[x - 3, y], [x + 8, y - 8], [x + 20, y - 22]], 14, M.blank, { tief: M.dunkel, spitz: 0.02 })])),
            ...[-110, 96].map(x => [teil(kasten(x, -41, 15, 82, 4), M.brueniert, { schatten: 8, licht: 4 }), niete(x + 7.5, -26, 4.4), niete(x + 7.5, 0, 4.4), niete(x + 7.5, 26, 4.4)])]
    } },

    // Counterweight: dumbbell handle with plates
    r_gewicht: { zeichnen: () => [stehend(() => hantel(-104, 18, 25, [[-108, 14, 32, M.messing]], [-138, 44]))] },
    r_gewicht_nah: { ...NAH, zeichnen: () => [hantel(-84, 108, 34, [[-92, 17, 44, M.messing]], [-132, 60])] }
}
function riemen(p, b) { const [a, c] = p, dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * b / 2, ny = dx / l * b / 2; return teil(eckig([[a[0] + nx, a[1] + ny], [c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny], [a[0] - nx, a[1] - ny]]), "#7F5130", { aussen: false, schatten: 4, licht: 2.4, w: 2.6 }) }
function clipGriff(d, inhalt) { return [clip(d, inhalt), linie(d, 3)] }
