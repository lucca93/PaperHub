// Three encounters that happen everywhere: automat (please pay the exact amount), klavier (a piano in the open), kontrolle (papers). Open country without houses, so that they suit every region. Sequence in szenen.mjs.
import * as S from "./szenenbau.mjs"
import { HALTUNG } from "./szenen-aussen.mjs"
const { W, H, F, L, zufall, eckig, form, linie, kreisPfad, voll, umriss, strichlage, glatt, textur, linienzug, blatt2, reihe, mix, klemme, flur } = S
const T = F.tinte

// Wide country: sky, hills, ground and a cracked road that vanishes in the distance
function land(b, K, M, r, { baender, berg, boden, wolken, weg = [[0.3, 3], [0.3, 9], [0.9, 18], [-0.8, 34], [-3, 70], [-2, 140]], breite = 5.4, saat = 5, pylon = 1080 }) {
    b.push(L.himmel(W, baender, { saat }))
    for (const [i, [x, y, w, h, f, s]] of wolken.entries()) b.push(L.wolke(M, x, y, w, h, { saat: saat + i * 3, farbe: f, schatten: s }))
    const y0 = K.horizont
    b.push(L.berge(M, [[-60, y0 - 26], [120, y0 - 66], [270, y0 - 30], [430, y0 - 84], [600, y0 - 24], [760, y0 - 48], [930, y0 - 18], [1100, y0 - 62], [1260, y0 - 30], [1420, y0 - 78], [1560, y0 - 34]], y0 + 6, { saat: saat + 2, farbe: berg, fern: 0.5, w: 1.6, abstand: 6 }))
    if (pylon) b.push(L.pylon(M, pylon, y0 + 2, 128, { fern: 0.55, saat: 3 }))
    const bo = flur(y0 + 2, 3, saat)
    b.push(voll(bo, M.ton(boden, 0.45)), textur(bo), textur(bo, "schmutz", 0.35), strichlage(bo, { winkel: 3, abstand: 11, w: 1.1, o: 0.2, saat }))
    b.push(L.strasse(K, M, weg, breite, { saat, farbe: "#A9A398", risse: 26, bewuchs: 34 }))
}
const halme = (b, M, r, wo, farben) => { for (const [i, [a, c]] of wo.entries()) for (let k = 0; k < 11; k++) b.push(L.gras(M, r.von(a, c), r.von(668, 716), r.von(40, 104), { saat: i * 20 + k + 4, farben, aehren: 0.3 })) }

// ---- Vending machine: it stands alone by the road and glows. In slot seven lies something that is not a drink.

export function automat() {
    const M = L.stimmung({ dunst: "#B9BFC2", licht: "#FFE9B0", schatten: "#38455C", himmel: "#C3C6C0", sonne: [-0.5, 0.5, -0.6] }), K = L.kamera({ cx: 640, horizont: 336, f: 900, auge: 1.9, sicht: 120 }), r = zufall(211), b = []
    land(b, K, M, r, { baender: [[60, "#5F7489"], [130, "#7C8E9B"], [200, "#A3A9A8"], [270, "#CDBF9F"], [350, "#EBCB8C"]], berg: "#6F7F90", boden: "#9A977A", wolken: [[300, 96, 520, 30, "#8E9CA6", "#6E8091"], [1180, 150, 440, 24, "#B9B5A6", "#8F979C"]], saat: 11, pylon: 380 })
    // Glow on the ground, then the box: 212 wide, 420 high, seen at an angle from the left
    const X = 842, Y = 612, s = 4.3, B = blatt2(M, X, Y, s, { w: 4 })
    b.push(form(eckig(glatt([[X - 40, Y + 6], [X + 210, Y + 2], [X + 330, Y + 56], [X + 120, Y + 88], [X - 190, Y + 72]], true, 10)), "#FFE7A0", 0.62), form(eckig(glatt([[X - 10, Y + 10], [X + 180, Y + 8], [X + 236, Y + 44], [X + 90, Y + 62], [X - 90, Y + 50]], true, 10)), "#FFF6D2", 0.7))
    b.push(S.schatten(M, X - 80, Y + 8, 120, 14, 0.4, 0))
    b.push(B.eck([[0, 0], [-15, 3], [-15, 97], [0, 100]], "#8E3524", { tiefe: 0, hell: -0.3, rost: 0.5 }), B.eck([[0, 100], [-15, 97], [31, 98.5], [46, 101]], "#D98A5E", { tiefe: 0 }))
    b.push(B.eck([[0, 0], [46, 0], [46, 101], [0, 100]], "#C4452E", { tiefe: 1.4, rost: 0.35, schmutz: 0.3 }))
    b.push(B.eck([[3, 84], [43, 84.6], [43, 97.4], [3, 97]], "#F6E6B4", { tiefe: 0 }))
    for (const [x, f] of [[9, "#3E7CA6"], [23, "#C4452E"], [37, "#5C8A3E"]]) b.push(B.eck([[x - 3, 92.6], [x + 3, 92.6], [x + 2, 86.4], [x - 2, 86.4]], f, { tiefe: 0.6, w: 2.8 }), B.strich([[x + 0.4, 92.6], [x + 2.4, 96]], 3.4))
    // Display window with three shelves of three slots; slot seven at the bottom left holds the lantern
    b.push(B.eck([[3.4, 25], [32, 25], [32, 81], [3.4, 81]], "#FFF0B8", { tiefe: 0, hell: 0.9, korn: false }))
    for (let e = 0; e < 3; e++) {
        const y = 27 + e * 18.4
        b.push(B.eck([[3.4, y - 2], [32, y - 2], [32, y], [3.4, y]], "#8C9AA0", { tiefe: 0, w: 2 }))
        for (let k = 0; k < 3; k++) {
            const x = 8.4 + k * 9.2, nr = e === 0 ? 7 + k : e === 1 ? 4 + k : 1 + k
            if (nr !== 7 && !(nr === 5 || nr === 3)) { const f = ["#4F8A8B", "#D9A33C", "#6E8C4A", "#B5522A", "#7B6A9A", "#3E7CA6", "#C46A4A"][nr % 7]; b.push(B.eck([[x - 2.5, y], [x + 2.5, y], [x + 2.5, y + 10], [x - 2.5, y + 10]], f, { tiefe: 0.9, w: 2.4 }), B.eck([[x - 2.5, y + 3.6], [x + 2.5, y + 3.6], [x + 2.5, y + 6.6], [x - 2.5, y + 6.6]], "#F6EBCB", { tiefe: 0, w: 1.4 })) }
            if (nr === 7) b.push(B.teil([[x - 3.6, y, 1], [x - 4, y + 4], [x - 2.4, y + 8.4], [x + 1, y + 10.6], [x + 3.8, y + 8.6], [x + 4, y + 3], [x + 3.4, y, 1]], "#5A6B44", { tiefe: 1.6, w: 2.6 }), B.strich([[x - 3.8, y + 4.6], [x, y + 6], [x + 4, y + 4.8]], 2.2), B.kreis(x + 0.4, y + 3, 1.4, "#E7C25A", { w: 1.8 }), B.strich([[x - 1.4, y + 10], [x - 0.4, y + 13], [x + 2.2, y + 12.6], [x + 2.2, y + 10]], 2.6))
        }
    }
    b.push(B.eck([[3.4, 25], [32, 25], [32, 81], [3.4, 81]], "#FFF0B8", { tiefe: 0, o: 0.001 }), linie(linienzug([[3.4, 25], [32, 25], [32, 81], [3.4, 81], [3.4, 25]].map(p => B.P(p[0], p[1]))), 4.4), B.striche([[[6, 60], [14, 78]], [[9.4, 58], [18.4, 78.4]]], 5, "#FFFFFF", 0.75), B.striche([[[27, 29], [23, 38]], [[23, 38], [29, 43]], [[23, 38], [17, 40]]], 2.2))
    // Keypad, coin slot, dispenser
    b.push(B.eck([[34.4, 52], [43.4, 52], [43.4, 72], [34.4, 72]], "#3C4A52", { tiefe: 0, w: 3 }))
    for (let i = 0; i < 9; i++) b.push(B.kreis(36.6 + (i % 3) * 2.3, 67.6 - Math.floor(i / 3) * 4.4, 0.85, i === 6 ? "#F0A83A" : "#E9E2CE", { w: 1.4, tiefe: 0 }))
    b.push(B.eck([[35.4, 44], [42.4, 44], [42.4, 48], [35.4, 48]], "#B4C0C2", { tiefe: 0, w: 2.4 }), B.strich([[38.9, 44.8], [38.9, 47.2]], 3), B.eck([[5, 7], [31, 7], [31, 17], [5, 17]], "#26323A", { tiefe: 0 }), B.eck([[5, 12], [31, 12], [31, 17], [5, 17]], "#8C9AA0", { tiefe: 0, w: 2.6 }))
    // Sign: no change given
    b.push(B.eck([[33.8, 27], [44.4, 26.4], [44.6, 38], [34, 38.4]], "#F1E7CE", { tiefe: 0, w: 2.4 }), B.striche([[[35.6, 35.4], [42.6, 35]], [[35.6, 32.6], [42, 32.2]], [[35.6, 29.8], [40, 29.6]]], 2))
    // Whoever stands in front of it holds a coin to the light. A crow sits on the box
    b.push(L.kraehe(X + 38, Y - 432, 30, { k: -1 }))
    { const px = 668, py = 640, ps = 3.7; b.push(S.schatten(M, px - 46, py + 2, 92, 13, 0.42, 0), S.mensch(M, px, py, ps, { jacke: "#6E7A50", hose: "#5C564A", w: 4, mantel: 12, rucksack: "#8A6238", kopf: { art: "kapuze", farbe: "#6E7A50" }, gel: { ...HALTUNG.stehen, e2: [11, 66], h2: [25, 71], a2: 30 } }), form(kreisPfad(px + 30.5 * ps, py - 75 * ps, 8), "#F2C24A"), linie(kreisPfad(px + 30.5 * ps, py - 75 * ps, 8), 2.6)) }
    // Empty cans, grass, stub of cable
    for (const [x, y, d, f] of [[1096, 640, 80, "#4F8A8B"], [1150, 658, -64, "#D9A33C"], [780, 668, 96, "#B5522A"]]) { const D = blatt2(M, x, y, 3.6, { w: 2.6, dreh: d }); b.push(S.schatten(M, x + 14, y + 4, 30, 6, 0.35), D.eck([[-2.5, 0], [2.5, 0], [2.5, 10], [-2.5, 10]], f, { tiefe: 1 }), D.eck([[-2.5, 3.6], [2.5, 3.6], [2.5, 6.6], [-2.5, 6.6]], "#F6EBCB", { tiefe: 0, w: 1.4 })) }
    halme(b, M, r, [[-20, 300], [1180, 1520]], ["#C6B66A", "#8E8C4C", "#5C6440"])
    b.push(L.voegel(r, 5, 1240, 90, 260, 60, 14, "#3E4A58"))
    return b
}

// ---- Piano: in the middle of the road, the lid open, no house far and wide. Four keys are missing, a stone lies on the music stand.

export function klavier() {
    const M = L.stimmung({ dunst: "#E2E0C8", licht: "#FFF0C0", schatten: "#4A5A6C", himmel: "#E6E4CC", sonne: [-0.6, 0.6, -0.4] }), K = L.kamera({ cx: 700, horizont: 300, f: 900, auge: 2.2, sicht: 120 }), r = zufall(223), b = []
    land(b, K, M, r, { baender: [[60, "#8FB0B6"], [130, "#ABC4C0"], [200, "#CBD6C4"], [310, "#EDE6C6"]], berg: "#8A9CA2", boden: "#B9AE7C", wolken: [[1130, 92, 560, 44, "#F4F0DC", "#CBD3C8"], [360, 150, 420, 28, "#ECEBD8", "#C4D0C8"]], saat: 17, breite: 7, pylon: 1230 })
    b.push(L.baum(M, 214, 372, 196, { saat: 4, kahl: 1, neigung: 0.1 }), L.kraehe(262, 232, 18))
    // Body of the piano from the front: 520 wide. Units: 1 = 5.2 pixels
    const X = 730, Y = 604, s = 5.2, B = blatt2(M, X, Y, s, { w: 4 }), HZ = "#8A5232", HD = "#6E3E26"
    b.push(S.schatten(M, X + 60, Y + 8, 350, 26, 0.42))
    b.push(B.eck([[50, 0], [58, 6], [58, 82], [50, 78]], HD, { tiefe: 0, hell: -0.3 }), B.eck([[-50, 0], [50, 0], [50, 78], [-50, 78]], HZ, { tiefe: 1.6, schmutz: 0.35 }))
    // Open lid on top, the hammers below it
    b.push(B.eck([[-52, 78], [-46, 84], [57, 84], [52, 78]], "#2E2A28", { tiefe: 0 }), B.eck([[-46, 84], [57, 84], [60, 101], [-43, 102]], "#A2683F", { tiefe: 1.6 }), B.striche(reihe(21, i => [[-44 + i * 4.8, 79.6], [-43 + i * 4.8, 83.4]]), 3.4, "#D9C59A"))
    // Panels with candle holders
    for (const x of [-46, 16]) b.push(B.eck([[x, 50], [x + 30, 50], [x + 30, 74], [x, 74]], "#A2683F", { tiefe: 1.2, w: 3 }), B.teil([[x + 4, 62], [x + 15, 71], [x + 26, 62], [x + 15, 53]], "#C08A54", { tiefe: 1, w: 2.4 }))
    for (const [x, k] of [[-48, -1], [48, 1]]) b.push(B.strich([[x, 58], [x + k * 6, 56], [x + k * 7, 61]], 5, "#B98A2E"), B.eck([[x + k * 7 - 1.6, 61], [x + k * 7 + 1.6, 61], [x + k * 7 + 1.4, 67.4], [x + k * 7 - 1.4, 66.4]], "#F1E7CE", { tiefe: 0.6, w: 2.4 }))
    // Music stand with a stone
    b.push(B.eck([[-13, 50], [13, 50], [12, 69], [-12, 69]], "#B9794A", { tiefe: 1, w: 3 }), B.striche([[[-9, 53.4], [-8.6, 66]], [[0, 53.4], [0, 66]], [[9, 53.4], [8.6, 66]]], 3), B.eck([[-14, 48.6], [14, 48.6], [14, 51], [-14, 51]], "#C98C58", { tiefe: 0, w: 2.8 }), B.teil([[-5.4, 51, 1], [-6.4, 54.6], [-2.8, 58.6], [2.6, 58.2], [6, 55], [5.4, 51, 1]], "#9C9A90", { tiefe: 1.8 }), B.striche([[[-2.6, 57], [-1, 54.4]], [[2.6, 54.6], [4.6, 53.6]]], 2.2))
    // Keyboard: fallboard raised, white keys, four missing, black ones above
    b.push(B.eck([[-52, 34], [52, 34], [50, 46.6], [-50, 46.6]], "#2A2422", { tiefe: 0 }))
    const N = 28, br = 98 / N, weg = [6, 7, 15, 23]
    for (let i = 0; i < N; i++) if (!weg.includes(i)) { const x = -49 + i * br; b.push(B.eck([[x - 0.02 * (N / 2 - i), 35], [x + br, 35], [x + br, 45.6], [x, 45.6]], "#F4EBD2", { tiefe: 0, w: 1.7, korn: false })) }
    for (let i = 0; i < N - 1; i++) if (![2, 6].includes(i % 7) && !weg.includes(i) && !weg.includes(i + 1)) { const x = -49 + (i + 1) * br; b.push(B.eck([[x - 1, 39.6], [x + 1, 39.6], [x + 0.9, 46], [x - 0.9, 46]], "#26211E", { tiefe: 0, w: 1.4 })) }
    b.push(B.eck([[-54, 29.6], [54, 29.6], [54, 34.6], [-54, 34.6]], "#A2683F", { tiefe: 1, w: 3.6 }))
    for (const x of [-52, 45]) b.push(B.eck([[x, 0], [x + 7, 0], [x + 6, 29.6], [x + 1, 29.6]], "#94593A", { tiefe: 1.6 }), B.eck([[x - 1, 0], [x + 8, 0], [x + 8, 3.6], [x - 1, 3.6]], HD, { tiefe: 0.8, w: 3 }))
    // Lower part: panel with a crack, pedals, ivy that is already taking over
    b.push(B.eck([[-40, 6], [40, 6], [40, 26], [-40, 26]], "#7A4629", { tiefe: 1.2, w: 3 }), B.striche([[[18, 26], [15, 19], [20, 14], [17, 7]]], 3.4), B.eck([[-6, 0], [6, 0], [6, 5.6], [-6, 5.6]], "#2A2422", { tiefe: 0, w: 2.4 }))
    for (const x of [-3, 2.4]) b.push(B.teil([[x - 1.2, 3.4], [x + 1.2, 3.4], [x + 1.7, -0.6], [x, -1.6], [x - 1.7, -0.6]], "#D0A03C", { tiefe: 0.6, w: 2.4 }))
    { const z = zufall(9); b.push(L.blattwerk(z, [[44, 4, 22], [50, 17, 17], [47, 30, 15], [54, 42, 12], [51, 55, 11], [55, 68, 9]].map(([x, y, m]) => { const p = B.P(x, y); return [p[0], p[1], m * 1.7] }), M, "#7E9448", 0, 2.6)) }
    // Stool, tipped over, the missing keys next to it
    { const h = blatt2(M, 420, 648, 4.4, { w: 3.6, dreh: -78 }); b.push(S.schatten(M, 400, 654, 96, 13, 0.4), h.strich([[-8, 0], [-5, 20]], 11), h.strich([[8, 0], [5, 20]], 11), h.strich([[-8, 0], [-5, 20]], 5, "#A2683F"), h.strich([[8, 0], [5, 20]], 5, "#A2683F"), h.strich([[-6.4, 9], [6.4, 9]], 7), h.teil([[-10.6, 20], [-10, 25], [0, 26.4], [10, 25], [10.6, 20], [0, 18.6]], "#A8402E", { tiefe: 1.6 }), h.strich([[-9.4, 21.4], [0, 20.4], [9.4, 21.4]], 2.2)) }
    for (const [x, y, d] of [[560, 662, 22], [600, 680, -34], [1006, 672, 64], [664, 668, 82]]) { const p = blatt2(M, x, y, 5, { w: 2.4, dreh: d }); b.push(S.schatten(M, x + 6, y + 3, 24, 5, 0.3), p.eck([[-1.6, 0], [1.6, 0], [1.6, 9], [-1.6, 9]], "#F4EBD2", { tiefe: 0.7 })) }
    for (let i = 0; i < 9; i++) b.push(L.gras(M, r.von(470, 1040), r.von(612, 640), r.von(18, 36), { saat: i + 60, farben: ["#A9A35A", "#7E8442"] }))
    halme(b, M, r, [[-20, 260], [1200, 1520]], ["#D6C880", "#A7A055", "#6E7440"])
    b.push(L.kraehe(X + 200, Y - 526, 24, { k: -1 }), L.voegel(r, 6, 1250, 120, 240, 60, 15, "#5E6A6C"))
    return b
}

// ---- Checkpoint: four grey ones in a row, a folding table, an ink pad. There have been no papers for sixty years.

export function kontrolle() {
    const M = L.stimmung({ dunst: "#D3D8D6", licht: "#FFF3D2", schatten: "#46546A", himmel: "#D9DED6", sonne: [-0.6, 0.6, -0.4] }), K = L.kamera({ cx: 620, horizont: 312, f: 900, auge: 2, sicht: 120 }), r = zufall(239), b = []
    land(b, K, M, r, { baender: [[70, "#93A5AF"], [140, "#AAB8BB"], [220, "#C5CEC8"], [320, "#E2DFC8"]], berg: "#8494A0", boden: "#ABA682", wolken: [[420, 104, 600, 46, "#DDE0D8", "#AAB6BA"], [1230, 80, 420, 34, "#D2D8D3", "#A2AFB5"]], saat: 23, breite: 7.4, pylon: 330 })
    // Barrier across the road, red and white, with the flag of the Watch
    const G = (x, y0, y1) => { const p = [[x - 11, y1], [x + 11, y1], [x + 13, y0], [x - 13, y0]]; return voll(p, M.ton("#8E979A", 0.4)) + textur(p) + strichlage([[x + 2, y1], [x + 11, y1], [x + 13, y0], [x + 2, y0]], { winkel: 62, abstand: 6, w: 1.4, o: 0.5 }) + umriss(p, 3) }
    b.push(S.schatten(M, 690, 508, 640, 12, 0.24, 0), G(196, 512, 366), G(1300, 512, 380))
    for (let i = 0; i < 12; i++) { const x0 = 168 + i * 98, q = [[x0, 398], [x0 + 98, 398], [x0 + 98, 420], [x0, 420]]; b.push(voll(q, i % 2 ? "#F3EAD2" : "#C2412C"), textur(q)) } b.push(umriss([[168, 398], [1344, 398], [1344, 420], [168, 420]], 3.4))
    b.push(linie(linienzug([[196, 368], [196, 150]]), 8), linie(linienzug([[196, 368], [196, 150]]), 3, "#B4C0C2")); { const f = glatt([[200, 156, 1], [262, 168], [330, 152], [352, 160, 1], [340, 200], [350, 240, 1], [280, 250], [200, 236, 1]], true, 6); b.push(voll(f, M.ton("#4C5A66", 0.5)), textur(f), strichlage(f, { winkel: 80, abstand: 12, w: 1.3, o: 0.35 }), umriss(f, 3)); const c = [[250, 176], [296, 172], [296, 206], [274, 228], [250, 210]]; b.push(voll(c, "#E9E2CE"), umriss(c, 2.6), linie(linienzug([[273, 180], [273, 218]]) + linienzug([[256, 194], [291, 191]]), 3)) }
    // Three stand in a row behind the barrier, the same height, dressed alike
    const grau = { jacke: "#66747E", hose: "#4C5660", schuh: "#2E2A28", w: 3.6, mantel: 16, handschuh: "#3A342E" }
    for (const [x, art, hr] of [[846, "helm", "#8A939A"], [984, "helm", "#8A939A"], [1122, "helm", "#8A939A"]]) {
        const y = 548, m = 3.05
        b.push(S.schatten(M, x + 26, y + 2, 66, 9, 0.38), S.mensch(M, x, y, m, { ...grau, k: -1, kopf: { art, farbe: hr, haut: x === 984 ? F.hautdunkel : F.haut, bart: x === 1122 ? "#6B5A48" : null }, gel: { ...HALTUNG.stehen, e1: [9, 62], h1: [15, 52], e2: [6, 61], h2: [14, 49] } }))
        const g = blatt2(M, x - 14 * m, y, m, { k: -1, w: 3 }); b.push(g.strich([[1, 22], [5, 88]], 9), g.strich([[1, 22], [5, 88]], 3.4, "#8E979A"), g.strich([[0.6, 18], [1.8, 40]], 13), g.strich([[0.6, 19], [1.8, 39]], 7, "#8A5A34"))
    }
    // The sergeant at the folding table, hand outstretched
    const tx = 720, ty = 640
    b.push(S.schatten(M, 890, 646, 76, 11, 0.4), S.mensch(M, 880, 642, 3.7, { ...grau, w: 4, k: -1, kopf: { art: "muetze", farbe: "#4C5A66", bart: "#8C8674", haut: F.haut }, gel: { ...HALTUNG.stehen, e2: [12, 63], h2: [27, 60], a2: 6, e1: [9, 60], h1: [18, 50] }, hand2: "offen" }))
    { const B = blatt2(M, tx, ty, 4.4, { w: 4 }); b.push(S.schatten(M, tx + 10, ty + 8, 150, 12, 0.36))
        for (const [a, c] of [[-24, 20], [24, -20]]) b.push(B.strich([[a, 0], [c, 33]], 9), B.strich([[a, 0], [c, 33]], 4, "#B4C0C2"))
        b.push(B.eck([[-31, 33], [29, 33], [24, 40], [-25, 40]], "#8A9068", { tiefe: 0, hell: 0.6 }), B.eck([[-31, 30], [29, 30], [29, 33.4], [-31, 33.4]], "#6A704C", { tiefe: 0, w: 3 }))
        // Ink pad, stamp, forms, bell
        b.push(B.eck([[-12, 35], [-1, 35], [-2, 38.4], [-11, 38.4]], "#7E2A22", { tiefe: 0, w: 2.6 }), B.eck([[-12, 33.8], [-1, 33.8], [-1, 35.4], [-12, 35.4]], "#3C4A52", { tiefe: 0, w: 2.4 }))
        b.push(B.eck([[3, 35], [9, 35], [9, 37.6], [3, 37.6]], "#3C2A20", { tiefe: 0, w: 2.6 }), B.strich([[6, 37.6], [6, 42]], 8), B.strich([[6, 37.6], [6, 42]], 4, "#A2683F"), B.kreis(6, 44, 2.6, "#A2683F", { w: 2.8 }))
        b.push(B.eck([[-26, 35], [-15, 35], [-15.4, 38.6], [-24, 38.6]], "#F4EBD2", { tiefe: 0, w: 2.4 }), B.eck([[-25, 36.4], [-14.4, 36.2], [-15, 39.6], [-23.4, 39.8]], "#FBF4E0", { tiefe: 0, w: 2.4 }), B.striche([[[-22, 38.4], [-17, 38.3]], [[-22.6, 37.3], [-18, 37.2]]], 1.6))
        b.push(B.teil([[14, 35, 1], [14.4, 38.4], [18, 40.4], [21.6, 38.4], [22, 35, 1]], "#D0A03C", { tiefe: 1, w: 2.8 }), B.kreis(18, 41.2, 0.9, "#D0A03C", { w: 2 })) }
    // The one being checked: from behind, pockets turned inside out
    { const x = 470, y = 664, m = 4.2; b.push(S.schatten(M, x + 44, y + 2, 92, 13, 0.42), S.mensch(M, x, y, m, { jacke: "#8A7048", hose: "#5F6256", w: 4.4, mantel: 6, rucksack: "#7A4A2E", kopf: { art: "kapuze", farbe: "#8A7048" }, gel: { ...HALTUNG.stehen, e1: [12, 64], h1: [21, 56], a1: 20, e2: [5, 61], h2: [15, 50], a2: -10 }, hand1: "offen", hand2: "offen" }), blatt2(M, x, y, m, { w: 3 }).teil([[4, 46, 1], [10, 45, 1], [12, 38], [7, 36.4], [3.4, 39]], "#EFE6CE", { tiefe: 1.4 })) }
    // A yellowed form has already blown away
    for (const [x, y, d] of [[318, 662, 18], [1080, 664, -24], [1210, 632, 40]]) { const p = blatt2(M, x, y, 4, { w: 2.2, dreh: d }); b.push(p.eck([[-6, 0], [6, 0.6], [7, 5.4], [-4.6, 5]], "#F1E7CE", { tiefe: 0 }), p.striche([[[-3, 3.6], [4, 3.9]], [[-3.6, 2.2], [3, 2.5]]], 1.3)) }
    halme(b, M, r, [[-20, 210], [1290, 1520]], ["#C9C07C", "#99985A", "#687044"])
    b.push(L.voegel(r, 5, 760, 120, 360, 70, 15, "#5E6A74"))
    return b
}
