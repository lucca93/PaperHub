// Magazines: nine magazines. Anchor = centre of the well at the bottom edge, tongue 40 upwards, at most 165 downwards.
// On pistols the magazine sits in the grip, only the lower third shows there. That is why every magazine also carries its mark at the very bottom.
import * as B from "./waffenbau.mjs"
import { C, G, glas, kette, leuchte, schnur, stich } from "./modulteile.mjs"
import { flamme, tropfen } from "./waffenteile.mjs"
const { F, M, abrieb, clip, dunkler, eckig, feder, federn, form, gravur, heller, kasten, klebeband, kratzer, kreisPfad, kurve, linie, loch, loecher, mit, naht, niete, nieten, nurFein, patrone, platte, platzer, rillen, rohr, rostfleck, rostkante, schraube, schrauben, spirale, strang, teil, umriss, wurf, zufall } = B

// Straight box of a magazine with lengthwise beads
const lader = (x1, x2, y2, farbe, { innen = [], sicken = true, ...o } = {}) => teil(eckig([[x1, -40], [x2, -40], [x2 - 1, y2], [x1 + 1, y2]]), farbe, Object.assign({ schatten: 10, licht: 5 }, o, { innen: [sicken ? nurFein(() => [0.3, 0.7].map(t => { const x = x1 + (x2 - x1) * t; return linie(`M${x} -40V${y2 - 6}`, 4, dunkler(farbe, 0.4), 0.7) + linie(`M${x + 3} -40V${y2 - 6}`, 1.8, heller(farbe, 0.6), 0.7) }).join("")) : "", kratzer(x1 + 4, -10, x2 - x1 - 14, y2, 9, Math.round(x2 + y2), { lang: 20 }), innen] }))
const boden = (x1, x2, y, h, farbe, innen = []) => teil(eckig([[x1, y], [x2, y], [x2 + 2, y + h], [x1 - 2, y + h]]), farbe, { schatten: h * 0.3, licht: 3, innen })
// Window with cartridges, lying crosswise
const fenster = (x, y, w, h, n, o) => [loch(kasten(x, y, w, h, 5), M.stahl), clip(kasten(x, y, w, h, 5), Array.from({ length: n }, (_, i) => patrone(x + 4, y + h * (i + 0.5) / n, w - 6, h / n * 0.36, o))), linie(kasten(x, y, w, h, 5), 3)]

// Mushroomed bullet from the front: copper petals around a lead core
const bluete = (x, y, r, n, dreh) => [...Array.from({ length: n }, (_, i) => mit(`rotate(${dreh + i * 360 / n} ${x} ${y})`, () => [teil(kurve([[x - r * 0.18, y - r * 0.2, 1], [x - r * 0.36, y - r * 0.62], [x - r * 0.24, y - r * 0.96], [x + r * 0.06, y - r * 1.02, 1], [x + r * 0.32, y - r * 0.66], [x + r * 0.18, y - r * 0.2, 1]], true), M.kupfer, { schatten: r * 0.16, licht: 3, w: 2.6, innen: [feder([[x - r * 0.06, y - r * 0.3], [x - r * 0.12, y - r * 0.62], [x - r * 0.04, y - r * 0.88]], r * 0.12, { farbe: heller(M.kupfer, 0.6) })] })])), teil(kreisPfad(x, y, r * 0.36), "#8E8B80", { schatten: 4, licht: 3, w: 2.6 }), form(kreisPfad(x, y, r * 0.15), F.tinte)]
const plus = (x, y, r) => eckig([[x - r * 0.34, y - r], [x + r * 0.34, y - r], [x + r * 0.34, y - r * 0.34], [x + r, y - r * 0.34], [x + r, y + r * 0.34], [x + r * 0.34, y + r * 0.34], [x + r * 0.34, y + r], [x - r * 0.34, y + r], [x - r * 0.34, y + r * 0.34], [x - r, y + r * 0.34], [x - r, y - r * 0.34], [x - r * 0.34, y - r * 0.34]])

export const MODULE = {
    // Extended: a second magazine welded on at the bottom, bent forward, a plus sign on the floor plate
    m_gross: { zeichnen: () => {
        const d = kurve([[-34, 44, 1], [-31, 84], [-20, 120], [-4, 150, 1], [68, 128, 1], [50, 96], [39, 66], [36, 42, 1]], true)
        return [mit("rotate(-17 32 139)", () => [boden(-8, 72, 130, 18, M.brueniert), schraube(4, 139, 4), schraube(60, 139, 4)]),
            teil(d, C.gelb, { schatten: 11, licht: 5, innen: [nurFein(() => [[-8, 26], [18, 50]].map(([a, b]) => { const p = kurve([[a - 3, 40], [a, 84], [b, 140]]); return linie(p, 4, dunkler(C.gelb, 0.4), 0.7) }).join("")), kratzer(-28, 54, 70, 80, 9, 5, { farbe: "#F8E6B0" }), rostkante([[-30, 60], [-20, 118], [-6, 146]], 7, 4, { seite: -1 })] }),
            lader(-35, 35, 48, M.stahl), loecher([[0, -4], [1, 16], [2, 36]], 6, M.stahl), ...[[0, -4], [1, 16], [2, 36]].map(([x, y]) => form(kreisPfad(x, y, 4), M.messing)), mit("rotate(-14 15 94)", () => [form(plus(15, 94, 21), C.creme), linie(plus(15, 94, 21), 2.6)]), naht([[-34, 50], [36, 47]], 6)]
    } },

    // Drum with winding key, spiral bead and rivets
    m_trommel: { zeichnen: () => {
        const X = 0, Y = 88, R = 68, sp = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 4 - 1.4, r = 26 + i / 40 * 28; sp.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]) }
        return [lader(-33, 33, 40, M.brueniert), teil(kreisPfad(X, Y, R), M.brueniert, { schatten: 22, licht: 7, innen: [linie(kurve(sp), 5, dunkler(M.brueniert, 0.55), 0.8), nurFein(() => linie(kurve(sp.map(p => [p[0] + 2, p[1] + 2.6])), 2, heller(M.brueniert, 0.6), 0.8)), linie(kreisPfad(X, Y, R - 9), 2.6, dunkler(M.brueniert, 0.6)), kratzer(-50, 40, 90, 90, 18, 6), rostfleck(-34, 126, 11, 4), rostfleck(42, 58, 8, 7)] }),
            ...nieten(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 + 0.2; return [X + Math.cos(a) * (R - 5), Y + Math.sin(a) * (R - 5)] }), 4.4).split("§"),
            // Counting window and winding key
            teil(kreisPfad(X, Y, 24), C.rot, { schatten: 7, licht: 4, innen: [kratzer(-18, 70, 36, 36, 6, 3)] }), teil(kurve([[-6, 82, 1], [-22, 66], [-34, 70], [-36, 84], [-26, 92], [-6, 94, 1]], true) + kreisPfad(-25, 79, 5), M.messing, { schatten: 5, licht: 3 }), teil(kurve([[6, 82, 1], [26, 84], [36, 92], [34, 106], [22, 110], [6, 94, 1]], true) + kreisPfad(25, 97, 5), M.messing, { schatten: 5, licht: 3 }), schraube(X, Y, 9, { art: "sechs", farbe: M.messing }),
            teil(kasten(-37, 14, 74, 12, 4), M.stahl, { schatten: 4, licht: 3 }), schraube(-28, 20, 4), schraube(28, 20, 4)]
    } },

    // Two magazines back to back with a red band, one points downwards with the cartridges, a tear loop on it
    m_schnell: { zeichnen: () => [
        ...[27, 39, 51].map(x => mit(`rotate(90 ${x} 128)`, () => [patrone(x - 8, 128, 42, 6)])),
        teil(eckig([[16, 6], [62, 6], [61, 138], [17, 138]]), M.stahl, { schatten: 10, licht: 4, innen: [kratzer(18, 14, 38, 110, 9, 5), nurFein(() => linie("M39 10V132", 4, dunkler(M.stahl, 0.45), 0.7)), rostkante([[60, 20], [60, 130]], 6, 5)] }), boden(14, 64, 0, 12, M.brueniert),
        lader(-36, 16, 128, "#97A29B", { sicken: false }), nurFein(() => linie("M-10 -40V124", 4, dunkler("#97A29B", 0.45), 0.7)), boden(-40, 18, 124, 16, M.brueniert), schraube(-28, 132, 4), schraube(6, 132, 4),
        ...[24, 82].map(y => [teil(eckig([[-40, y], [64, y - 5], [66, y + 17], [-38, y + 22]]), C.rot, { schatten: 6, licht: 3, schmutz: 0.4, innen: [nurFein(() => federn([[[-40, y + 6], [10, y + 3], [66, y + 1]], [[-40, y + 14], [0, y + 12], [66, y + 9]]], 2, { farbe: dunkler(C.rot, 0.5) }))] })]), teil(eckig([[44, 93], [62, 91], [70, 112], [60, 108], [52, 116]]), C.rot, { schatten: 4, licht: 2, w: 2.6 }),
        strang(kurve([[-26, 138, 1], [-34, 152], [-24, 164], [-6, 164], [4, 152], [-2, 138, 1]]), 8, C.gelb), nurFein(() => linie(kurve([[-26, 138, 1], [-34, 152], [-24, 164], [-6, 164], [4, 152], [-2, 138, 1]]), 2, F.tinte, 0.7).replace("/>", ' stroke-dasharray="3 6"/>'))
    ] },

    // Aluminium skeleton: triangular windows, spring and cartridges visible, a bird's feather at the bottom
    m_leicht: { zeichnen: () => {
        const loch3 = [[[-22, -30], [22, -30], [-22, 14]], [[23, -14], [23, 34], [-19, 30]], [[-22, 44], [22, 48], [-22, 92]], [[23, 64], [22, 108], [-16, 106]]].map(p => { const m = [0, 1].map(j => (p[0][j] + p[1][j] + p[2][j]) / 3); return eckig(p.map(q => [m[0] + (q[0] - m[0]) * 0.84, m[1] + (q[1] - m[1]) * 0.84])) }).join("")
        return [mit("rotate(90 0 40)", () => [spirale(20, 104, 40, 15, 6, M.blank, 4.6)]), ...[-26, -8, 10].map(y => patrone(-24, y, 46, 7)),
            teil(eckig([[-35, -40], [35, -40], [34, 122], [-34, 122]]) + loch3, C.alu, { schatten: 8, licht: 5, schmutz: 0.1, innen: [kratzer(-30, -20, 60, 140, 14, 5)] }),
            teil(eckig([[-38, 116], [38, 116], [42, 134], [-42, 134]]) + kreisPfad(-22, 125, 5) + kreisPfad(0, 125, 5) + kreisPfad(22, 125, 5), C.blau, { schatten: 5, licht: 3 }),
            // Feather on a thread
            strang(kurve([[26, 134, 1], [30, 140], [26, 146, 1]]), 3.4, C.rot), teil(kurve([[34, 138, 1], [16, 134], [-14, 140], [-44, 156], [-54, 164, 1], [-28, 166], [6, 160], [28, 150]], true), "#F2ECDC", { schatten: 5, licht: 2, innen: [feder([[34, 140], [0, 149], [-50, 163]], 3.4, { farbe: "#8A7A58" }), nurFein(() => federn([[-10, 151, -18, 160], [4, 148, -4, 158], [-24, 155, -32, 163], [16, 145, 10, 154], [-6, 149, -18, 143], [8, 146, -2, 139], [-22, 154, -32, 151]].map(([a, b, c, d]) => [[a, b], [c, d]]), 1.8, { o: 0.6 })), form(eckig([[-60, 150], [-34, 146], [-30, 170], [-60, 170]]), "#6B7F8C", 0.75)] })]
    } },

    // Steel core: riveted armour plates, window with bare tips, a row of steel teeth at the bottom
    m_kern: { zeichnen: () => [
        ...[-27, -9, 9, 27].map(x => teil(eckig([[x - 9, 126], [x + 9, 126], [x + 7, 144], [x, 166], [x - 7, 144]]), M.blank, { schatten: 4, licht: 3, schmutz: 0, innen: [form(eckig([[x + 1, 120], [x + 12, 120], [x + 12, 170], [x, 166]]), dunkler(M.blank, 0.45), 0.7), feder([[x - 4, 128], [x - 3, 142], [x - 1, 154]], 3, { farbe: "#FFFFFF" })] })),
        lader(-35, 35, 118, "#56707F", { sicken: false }), fenster(-24, -4, 48, 62, 3, { huelse: "#A3AFB1", kopf: "#F0F2EA" }).flat(),
        platte([[-41, 66], [41, 66], [41, 132], [-41, 132]], "#56707F", { fase: 6, innen: [kratzer(-34, 72, 68, 50, 10, 6), rostkante([[-38, 130], [38, 130]], 7, 3, { seite: -1 })] }), ...schrauben([[-30, 77], [30, 77], [-30, 121], [30, 121]], 5.4, { art: "sechs" }),
        // Arrow pointing down through a bar
        nurFein(() => form("M-5 78h10v26h9l-14 18l-14 -18h9Z", C.creme) + linie("M-5 78h10v26h9l-14 18l-14 -18h9Z", 2)), teil(kasten(-39, -14, 78, 9, 2), M.stahl, { schatten: 3, licht: 2 })
    ] },

    // Incendiary: red box with painted flames, a glowing grate at the bottom
    m_brand: { zeichnen: () => {
        const zunge = f => kurve([[-60, 170, 1], [-44, 100 / f], [-30, 62 * f, 1], [-24, 86 * f], [-14, 74 * f], [-8, 30 * f, 1], [2, 66 * f], [10, 78 * f], [18, 48 * f, 1], [26, 78 * f], [32, 60 * f, 1], [50, 110], [60, 170, 1]], true)
        return [lader(-35, 35, 126, C.rot, { sicken: false, innen: [form(zunge(1), "#D9762E"), linie(zunge(1), 2.4), form(zunge(1.24), "#F2B53A"), form(zunge(1.52), "#FBE79A"), form(kasten(-40, -44, 80, 26), F.tinte, 0.35), platzer(18, -2, 8, 4), platzer(-22, 22, 7, 7)] }),
            teil(eckig([[-42, 120], [42, 120], [46, 152], [-46, 152]]), M.schwarz, { schatten: 6, licht: 4, schmutz: 0.1 }), ...[-28, -9.5, 9, 27.5].map(x => [form(kasten(x - 6, 127, 12, 19, 4), F.tinte), form(kasten(x - 4.6, 128.4, 9.2, 16.2, 3), C.orange), form(kasten(x - 2.8, 133, 5.6, 11, 2.6), "#FBE79A")]), schraube(-37, 130, 3.6), schraube(37, 130, 3.6),
            // Embers drip from the grate
            teil(kurve([[-20, 151, 1], [-15, 160], [-19, 168], [-26, 166], [-26, 158]], true), C.orange, { schatten: 0, licht: 0, w: 2.6, schmutz: 0, innen: form(kreisPfad(-20, 162, 3), "#FBE79A") }),
            // Pilot flame on the side
            flamme(52, 92, 46, 24, { neig: 5, saat: 4 }), teil(kasten(34, 90, 26, 13, 3), M.stahl, { schatten: 3, licht: 2, w: 2.6 })]
    } },

    // Poison tips: metal frame with green liquid, at the bottom a glass flask with a death mark and drops
    m_gift: { zeichnen: () => {
        const kolben = kurve([[-13, 92, 1], [-15, 102], [-36, 112], [-47, 130], [-40, 150], [-18, 160], [18, 160], [40, 150], [47, 130], [36, 112], [15, 102], [13, 92, 1]], true)
        return [glas(kolben, "#DDE8CF", { schatten: 5, innen: [form(eckig([[-60, 122], [-30, 119], [0, 123], [30, 118], [60, 122], [60, 180], [-60, 180]]), C.gift), form(eckig([[-60, 122], [-30, 119], [0, 123], [30, 118], [60, 122], [60, 128], [0, 129], [-60, 128]]), "#DCEB7A"), ...[[-26, 142, 4], [28, 138, 5], [18, 150, 3], [-14, 152, 2.6]].map(([x, y, r]) => form(kreisPfad(x, y, r), "#DCEB7A") + linie(kreisPfad(x, y, r), 1.6, "#5F7A1E"))], glanz: [[[-36, 140], [-37, 126], [-26, 115]]], dick: 6 }),
            // Beetle with its legs up: an invented warning symbol
            nurFein(() => form(kreisPfad(2, 142, 8, 10), F.tinte) + linie("M-5 136l-7 -5M-6 142h-8M-5 148l-7 5M9 136l7 -5M10 142h8M9 148l7 5M-1 132l-3 -6M5 132l3 -6", 2.4)),
            lader(-35, 35, 84, "#8C9A72", { sicken: false }), glas(kasten(-24, -12, 48, 84, 8), C.gift, { schatten: 6, innen: [form(kasten(-30, -14, 60, 16), "#DDE8CF"), form(kasten(-30, 1, 60, 5), "#DCEB7A"), ...[18, 40, 62].map(y => patrone(-18, y, 40, 6.4, { huelse: "#5F7A1E", kopf: "#EFF6C6" }))], glanz: [[[-17, 24], [-17, 8], [-12, -4]]], dick: 4.4 }),
            teil(kasten(-40, 80, 80, 14, 4), M.messing, { schatten: 5, licht: 3 }), schraube(-30, 87, 4, { farbe: M.messing }), schraube(30, 87, 4, { farbe: M.messing }), tropfen(-30, 152, 16, C.gift)]
    } },

    // Fragmentation head: copper bullets with bent-up petals in the window, a copper flower at the bottom
    m_split: { zeichnen: () => {
        const pilz = y => [rohr(-27, 2, y, 8, M.messing, { w: 2.2, schmutz: 0 }), teil(kurve([[2, y - 6, 1], [12, y - 7], [16, y - 13, 1], [24, y - 9], [20, y - 3], [27, y, 1], [20, y + 3], [24, y + 9], [16, y + 13, 1], [12, y + 7], [2, y + 6, 1]], true), M.kupfer, { schatten: 3, licht: 2, w: 2.4, schmutz: 0 })]
        return [lader(-35, 35, 112, "#A66A4E", { sicken: false, innen: [rostfleck(-24, 96, 8, 3)] }), loch(kasten(-30, -14, 60, 96, 7), "#A66A4E"), ...[4, 34, 64].map(pilz), linie(kasten(-30, -14, 60, 96, 7), 3), boden(-40, 40, 100, 18, M.brueniert), schraube(-32, 109, 4), schraube(32, 109, 4), bluete(0, 132, 37, 8, 12)]
    } },

    // Casing catcher: short magazine with a wire hoop, on it a net full of empty casings
    m_huelse: { zeichnen: () => {
        const sack = kurve([[-40, 54, 1], [-54, 84], [-60, 116], [-46, 146], [-16, 160], [20, 160], [50, 146], [62, 116], [54, 84], [40, 54, 1]], true), z = zufall(8), h = []
        for (const [x, y, w] of [[-34, 140, 20], [2, 148, -8], [34, 138, -38], [-46, 116, -50], [-12, 124, 34], [22, 118, 8], [44, 108, 60], [-30, 96, 12], [6, 98, -30], [32, 88, 26]]) h.push(mit(`rotate(${w} ${x} ${y})`, () => [rohr(x - 15, x + 15, y, 7.4, z() > 0.3 ? M.messing : "#B9803F", { w: 2.4, schmutz: 0.1 }), form(kreisPfad(x + 15, y, 2.8, 7), F.tinte), rohr(x - 18, x - 13, y, 8.6, M.messing, { w: 2 })]))
        const netz = []; for (let i = -9; i < 14; i++) netz.push(`M${i * 14 - 60} 44L${i * 14 + 20} 170M${i * 14 + 20} 44L${i * 14 - 60} 170`)
        return [teil(sack, "#EADFC0", { schatten: 14, licht: 3, innen: [h] }), clip(sack, [linie(netz.join(""), 4.2, F.tinte), linie(netz.join(""), 2.2, "#7E8A5A")]), linie(sack, 3.4), lader(-35, 35, 44, C.oliv, { innen: [form(kasten(-40, 8, 80, 10), C.creme)] }),
            strang(kurve([[-44, 50, 1], [-46, 60], [0, 66], [46, 60], [44, 50, 1]]), 8, M.stahl), teil(kasten(-40, 38, 80, 14, 4), M.brueniert, { schatten: 5, licht: 3 }), schraube(-30, 45, 4), schraube(30, 45, 4),
            // Drawstring
            schnur([[40, 60], [54, 66], [62, 82]], 5, C.gelb), teil(kreisPfad(63, 86, 6), C.rot, { schatten: 3, licht: 2, w: 2.6 })]
    } }
}

// ---- Mounts for pistols whose magazine sits in the grip (weaponLayers selects them itself): only the shoe from 95 to 163. It lies over the end of the grip
Object.assign(MODULE, {
    m_gross_griff: { over: true, zeichnen: () => [teil(eckig([[-54, 98], [58, 98], [66, 152], [-46, 152]]), C.gelb, { schatten: 9, licht: 5, innen: [kratzer(-44, 104, 90, 44, 10, 5, { farbe: "#F8E6B0" }), rostkante([[-44, 150], [60, 150]], 7, 4, { seite: -1 })] }), naht([[-52, 101], [56, 101]], 6), boden(-52, 72, 149, 14, M.brueniert), schraube(-40, 156, 4), schraube(60, 156, 4), form(plus(8, 136, 13), C.creme), linie(plus(8, 136, 13), 2.4)] },
    m_trommel_griff: { over: true, zeichnen: () => [mit("translate(0 22) scale(0.98)", () => [MODULE.m_trommel.zeichnen()])], schnitt: 32 },
    m_schnell_griff: { over: true, zeichnen: () => [...[137, 151].map(y => patrone(46, y, 42, 6.2)), teil(eckig([[-70, 126], [56, 126], [56, 161], [-70, 161]]), M.stahl, { schatten: 9, licht: 4, innen: [kratzer(-60, 130, 110, 26, 9, 5), nurFein(() => linie("M-70 143H56", 4, dunkler(M.stahl, 0.45), 0.7)), rostkante([[-60, 160], [40, 160]], 6, 5, { seite: -1 })] }), teil(kasten(-78, 122, 13, 42, 3), M.brueniert, { schatten: 5, licht: 3 }), boden(-44, 40, 104, 18, M.brueniert),
        ...[-34, 18].map(x => teil(eckig([[x, 100], [x + 20, 100], [x + 17, 165], [x - 3, 165]]), C.rot, { schatten: 6, licht: 3, schmutz: 0.4, innen: [nurFein(() => federn([[[x + 6, 100], [x + 5, 130], [x + 3, 165]], [[x + 14, 100], [x + 13, 130], [x + 11, 165]]], 2, { farbe: dunkler(C.rot, 0.5) }))] })), strang(kurve([[-76, 132, 1], [-94, 128], [-104, 142], [-94, 156], [-76, 153, 1]]), 7.4, C.gelb)] },
    m_leicht_griff: { over: true, zeichnen: () => { const l = [[-50, 0], [-26, 1], [-2, 0], [22, 1], [46, 0]].map(([x, u]) => u ? eckig([[x - 13, 146], [x + 13, 146], [x, 124]]) : eckig([[x - 12, 122], [x + 12, 122], [x, 144]])).join(""); return [
        teil(kurve([[52, 146, 1], [70, 128], [96, 116], [122, 114, 1], [116, 132], [96, 148], [70, 156]], true), "#F2ECDC", { schatten: 5, licht: 2, innen: [feder([[54, 150], [86, 134], [118, 117]], 3.4, { farbe: "#8A7A58" }), nurFein(() => federn([[72, 142, 74, 132], [84, 136, 88, 124], [96, 129, 102, 118], [78, 140, 86, 146], [90, 133, 100, 138]].map(([a, b, c, d]) => [[a, b], [c, d]]), 1.8, { o: 0.6 })), form(eckig([[102, 108], [126, 108], [126, 136], [108, 134]]), "#6B7F8C", 0.75)] }),
        boden(-62, 60, 98, 14, C.blau), teil(eckig([[-66, 112], [62, 112], [58, 152], [-60, 152]]) + l, C.alu, { schatten: 5, licht: 4, schmutz: 0.1, innen: [kratzer(-56, 114, 110, 36, 12, 5)] }), boden(-64, 62, 149, 13, C.blau), schraube(-50, 155, 4), schraube(48, 155, 4)] } },
    m_kern_griff: { over: true, zeichnen: () => [...Array.from({ length: 6 }, (_, i) => -50 + i * 20).map(x => teil(eckig([[x - 10, 130], [x + 10, 130], [x + 7, 146], [x, 165], [x - 7, 146]]), M.blank, { schatten: 4, licht: 3, schmutz: 0, innen: [form(eckig([[x + 1, 124], [x + 12, 124], [x + 12, 170], [x, 165]]), dunkler(M.blank, 0.45), 0.7), feder([[x - 4, 132], [x - 3, 144], [x - 1, 155]], 3, { farbe: "#FFFFFF" })] })),
        platte([[-66, 96], [66, 96], [66, 142], [-66, 142]], "#56707F", { fase: 6, innen: [kratzer(-58, 100, 110, 36, 12, 6)] }), ...schrauben([[-54, 107], [54, 107], [-54, 132], [-18, 132], [18, 132], [54, 132]], 5.4, { art: "sechs" })] },
    m_brand_griff: { over: true, zeichnen: () => [mit("rotate(66 66 138)", () => [flamme(66, 138, 54, 30, { neig: -10, saat: 4 })]), teil(kasten(54, 130, 18, 17, 3), M.stahl, { schatten: 3, licht: 2, w: 2.6 }),
        teil(eckig([[-60, 96], [54, 96], [54, 128], [-60, 128]]), C.rot, { schatten: 6, licht: 4, innen: [form(eckig([[-60, 130], [-50, 104], [-42, 118], [-30, 98], [-18, 118], [-6, 102], [6, 118], [18, 98], [30, 118], [42, 104], [54, 130]]), "#F2B53A")] }), teil(eckig([[-64, 122], [58, 122], [62, 155], [-68, 155]]), M.schwarz, { schatten: 6, licht: 4, schmutz: 0.1 }), ...[-54, -34, -14, 6, 26, 46].map(x => [form(kasten(x - 7, 129, 14, 20, 4), F.tinte), form(kasten(x - 5.4, 130.6, 10.8, 16.8, 3), C.orange), form(kasten(x - 3.2, 136, 6.4, 11, 2.6), "#FBE79A")]), tropfen(-34, 152, 14, C.orange), tropfen(20, 152, 12, C.orange)] },
    m_gift_griff: { over: true, zeichnen: () => { const k = kurve([[-66, 124, 1], [-40, 110], [0, 107], [40, 110], [62, 124, 1], [84, 126, 1], [84, 146, 1], [62, 148, 1], [40, 160], [0, 163], [-44, 160], [-70, 148], [-76, 136]], true); return [glas(k, "#DDE8CF", { schatten: 5, innen: [form(eckig([[-90, 124], [-40, 121], [10, 125], [60, 121], [100, 124], [100, 180], [-90, 180]]), C.gift), form(eckig([[-90, 124], [-40, 121], [10, 125], [60, 121], [100, 124], [100, 129], [10, 131], [-90, 129]]), "#DCEB7A"), ...[[-52, 144, 5], [36, 140, 5], [50, 150, 3], [-34, 153, 3], [22, 154, 2.6]].map(([x, y, r]) => form(kreisPfad(x, y, r), "#DCEB7A") + linie(kreisPfad(x, y, r), 1.6, "#5F7A1E"))], glanz: [[[-66, 142], [-62, 128], [-46, 117]]], dick: 6 }),
        nurFein(() => form(kreisPfad(0, 144, 10, 9), F.tinte) + linie("M-8 138l-7 -6M-9 144h-9M-8 150l-7 5M8 138l7 -6M9 144h9M8 150l7 5M-3 135l-3 -5M3 135l3 -5", 2.4)), teil(kasten(80, 122, 17, 28, 4), "#B98A5A", { schatten: 5, licht: 3 }), tropfen(-60, 152, 14, C.gift), teil(kasten(-46, 98, 92, 13, 4), M.messing, { schatten: 5, licht: 3 })] } },
    m_split_griff: { over: true, zeichnen: () => [boden(-60, 60, 104, 20, M.brueniert), ...[-52, 0, 52].map((x, i) => bluete(x, 136, 28, 7, 10 + i * 17))] },
    m_huelse_griff: { over: true, zeichnen: () => {
        const sack = kurve([[-56, 104, 1], [-76, 122], [-80, 142], [-56, 160], [0, 164], [56, 160], [82, 142], [76, 122], [56, 104, 1]], true), h = [], netz = [], z = zufall(8)
        for (const [x, y, w] of [[-56, 146, 24], [-22, 152, -10], [14, 150, 16], [50, 148, -22], [-64, 130, -46], [-36, 130, 30], [0, 130, -14], [34, 128, 34], [64, 130, 66], [-50, 114, 6], [18, 112, -30], [48, 114, 12]]) h.push(mit(`rotate(${w} ${x} ${y})`, () => [rohr(x - 15, x + 15, y, 7.4, z() > 0.3 ? M.messing : "#B9803F", { w: 2.4, schmutz: 0.1 }), form(kreisPfad(x + 15, y, 2.8, 7), F.tinte), rohr(x - 18, x - 13, y, 8.6, M.messing, { w: 2 })]))
        for (let i = -9; i < 14; i++) netz.push(`M${i * 14 - 60} 90L${i * 14 + 10} 174M${i * 14 + 10} 90L${i * 14 - 60} 174`)
        return [teil(sack, "#EADFC0", { schatten: 10, licht: 3, innen: [h] }), clip(sack, [linie(netz.join(""), 4, F.tinte), linie(netz.join(""), 2.1, "#7E8A5A")]), linie(sack, 3.4), strang(kurve([[-58, 102, 1], [0, 110], [58, 102, 1]]), 8, M.stahl), schnur([[58, 104], [76, 108], [88, 124]], 5, C.gelb), teil(kreisPfad(90, 129, 6), C.rot, { schatten: 3, licht: 2, w: 2.6 })]
    } }
})
// The grips are tilted backwards, so the shoe sits slightly to the left of the anchor
for (const [k, m] of Object.entries(MODULE)) if (k.endsWith("_griff")) { const f = m.zeichnen; m.zeichnen = () => [mit("translate(-20 0)", () => [f()])] }
