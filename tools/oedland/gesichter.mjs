// Faces: 24 portraits for WASTELAND, each 420 × 520 and as a separate crop 168 × 168 (<kennung>-k.png).
//   node tools/oedland/gesichter.mjs [kennung …]
// For trying out: OEDLAND_GROB=1 (half sampling), OEDLAND_GROSS=1 (double image size), OEDLAND_ZIEL=folder,
// OEDLAND_MERK=folder (keep shapes as long as only colours and strokes change).
// Construction kit for heads, hair, clothing: kopf.mjs. Spatial shapes: plastik.mjs.
import { mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { rastern } from "./bildwerk.mjs"
import { auge, bart, braue, brille, buendel, falten, fell, fern, figur, filtermaske, geflecht, glaeser, haar, haarstoff, hand, hautstoff, huegel, kante, kapuze, kette, knitter, kragenrohr, kraus, leib, locke, locken, metall, mund, naehzeug, narbe, nase, pylon, ringfeld, rumpfform, schild, stoff, stoppeln, straehnen, STRAHL, strichfeld, wand, webe, wickel, wuelste, zeichnung, ziegelwand } from "./kopf.mjs"
import { auf, beule, dick, ei, gedreht, gemerkt, gestreckt, glocke, halb, klemm, kugel, ohne, platte, quader, raum, reif, riemen, schlauch, schnitt, spiegel, stab, teil, vereint, walze, weich, WELT } from "./plastik.mjs"
import { F, form, korn, linie, misch, zufall } from "./stift.mjs"

const ZIEL = process.env.OEDLAND_ZIEL || join(dirname(fileURLToPath(import.meta.url)), "../../modules/ch.paperhub.oedland/art/gesichter")
const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math
// Fixed order: the number is also the seed, so an image stays the same when others are added
const REIHE = ["n_brack", "n_oda", "h_6", "h_1", "h_2", "h_3", "h_4", "h_5", "h_7", "h_8", "h_9", "h_10", "n_fenna", "n_jarek", "n_ilke", "n_moos", "n_stille", "n_varga", "n_hedwig", "n_lucian", "n_oberst", "n_stimme", "n_kind", "n_vael"]

// ================================================================ People

export const PERSONEN = {}
const person = (id, c) => { PERSONEN[id] = Object.assign({ id }, c) }
// Redness on cheeks and nose
const roete = (K, farbe, o = 0.2, r = 1.8, nasenrot = false) => K.zone((x, y, z) => glocke(hypot(abs(x) - 4.2, (y + 2.7) * 1.2), r) + 0.2 * sin(x * 4 + y * 3) > 0.48 || (nasenrot && abs(x) < 1.7 && y < -2.6 && y > -5.2 && z > 9.2), farbe, o)
const augen = (K, o, rechts = {}) => { auge(K, -1, o); auge(K, 1, Object.assign({}, o, rechts)) }
const brauen = (K, o, rechts = {}) => { braue(K, -1, o); braue(K, 1, Object.assign({}, o, { saat: 3 }, rechts)) }

person("n_brack", {
    k: [150, 200, 520, 520], haut: "#D09C76", gier: -24, nick: 3, roll: 2, rumpf: -8, gegen: "#9FBAC0",
    kopf: { breit: 1.03, kiefer: 0.1, kinn: 0.5, brauen: 0.45, nasebreit: 0.16, hoecker: 0.35, naselang: 0.2, hals: 6.4, alter: 0.62, lippen: -0.35, mundbreit: 2.7, schaedel: 0.95, wangen: 0.2, augengross: 1.02 },
    stoffe: { mantel: stoff("#7E8C8E"), kragen: stoff("#66757A"), futter: stoff("#A8553A"), stahl: metall("#B9BDB2"), leder: stoff(F.leder), lauf: metall("#5F6C72", { rost: 1 }), holz: stoff(F.holz) },
    szene: ({ rumpf }) => {
        const r = wuelste(rumpfform({ breit: 19.5, dicke: 1.14, brust: 8.6 }), [[[-13, -17.4, -1], [-5, -24, 5.5], 0.7], [[-16, -20, -1], [-9, -28, 5], 0.6], [[13, -17.6, -1], [5, -25, 5.4], 0.7], [[17, -21, -1], [10, -28, 4.6], 0.6], [[-3, -21, 5.5], [-1, -30, 6.2], 0.5]]), rf = gemerkt(r, [0, -27, -3, 26, 15, 13], 0.4)
        return [
            teil("mantel", "mantel", r, rumpf),
            teil("kragen", "kragen", kragenrohr({ unten: -20.8, oben: -12.4, r: [8.9, 8.1], d: 0.5, kipp: 0.42, spalt: [0.5, 1.5] }), rumpf),
            teil("klappe", "futter", platte(rf, [[-1.2, -20], [1.2, -20], [6.4, -31], [-6.4, -31]], 0.42), rumpf, { e: 0.15 }),
            teil("schulterstueck", "kragen", vereint(...[-1, 1].map(s => gedreht(quader([s * 13.2, -17.1, -3.2], [4.2, 0.45, 2.1], 0.4), [0, 0, -s * 15], [s * 13.2, -17.1, -3.2]))), rumpf, { fein: 0.25 }),
            teil("gurt", "leder", riemen(rf, [6, -22, 0], [0.86, 0.5, 0.12], 1.5, 0.55), rumpf, { e: 0.15 }),
            teil("lauf", "lauf", vereint(walze([15.5, -28, -11], [13.0, 8.5, -11], 0.85), walze([13.0, 7.6, -11], [12.8, 10.4, -11], 1.25, 0.2), quader([13.1, 7.2, -9.8], [0.3, 1.1, 0.5], 0.1)), WELT, { fein: 0.25 }),
            teil("schaft", "holz", stab([15.6, -30, -11], [14.4, -11.5, -11], 2.0, 1.5), WELT)
        ]
    },
    grund: z => [wand("#CBC6AE"), fern(kante([[-30, 640], [-30, 470], [40, 470], [40, 440], [96, 440], [96, 470], [150, 470], [150, 300], [140, 300], [140, 268], [270, 268], [270, 300], [258, 300], [258, 520], [330, 520], [330, 490], [380, 490], [380, 520], [560, 520], [560, 480], [620, 480], [620, 520], [700, 520], [700, 420], [870, 420], [870, 1070], [-30, 1070]]), "#B4B3A2", { art: "sl" }), linie("M204 268V190M204 194L262 208L204 226", 5, "#7D7F76"), form("M176 320h18v30h-18zM216 320h18v30h-18z", "#87897E"), huegel(690, 20, 4, "#A9A892")],
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.4, (y + 2.9) * 1.25), 1.8) + 0.25 * sin(x * 3 + y * 2) > 0.5 || (abs(x) < 1.7 && y < -2.4 && y > -5.2 && z > 9.2), "#B4442C", 0.17)
        stoppeln(K, (x, y, z) => y < -5.4 - 0.12 * abs(x) && !(abs(x) < 2.9 && y > -8.4 && y < -5.7) && y > -11.4 && z > 0.5, 330, { farbe: "#4A4644" })
        stoppeln(K, (x, y, z) => y > 7.4 - max(0, 6 - z) * 0.9 && z < 7.4, 240, { farbe: "#7B6353", lang: 0.32 })
        falten(K, { stark: 0.7, saat: 4, stirn: 0.9, glabella: 1.1, wange: 0.4 })
        nase(K); mund(K, { ecke: -0.28, schief: 0.06, voll: 0.75, rot: "#A05A48", kraft: 1.05 })
        auge(K, -1, { offen: 0.5, unten: 0.36, blick: [0.15, -0.05], iris: "#6F8791", falte: 0.3, traene: 0.8 }); auge(K, 1, { offen: 0.48, unten: 0.36, blick: [0.15, -0.05], iris: "#6F8791", falte: 0.28, traene: 0.8 })
        braue(K, -1, { farbe: "#5B4A3C", zug: -0.35, hoch: -0.2, dicke: 0.72, wild: 0.7 }); braue(K, 1, { farbe: "#5B4A3C", zug: -0.3, hoch: -0.15, dicke: 0.7, wild: 0.7, saat: 2 })
        narbe(K, [[2.4, 7.4], [2.9, 5.2], [3.3, 3.2], [3.6, 1.6]], {}); narbe(K, [[4.1, -1.7], [4.6, -3.6], [4.2, -5.7], [4.5, -7.4]], { w: 6, stiche: 5 })
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("mantel"), K.rumpf)
        s.knopf(-3.6, -23.6, 0.8, "#B9BDB2"); s.knopf(-4.6, -26.8, 0.8, "#B9BDB2")
        s.naht([[-1.9, -20.6], [-7.2, -31]], { farbe: "#3E4A4E" })
        K.dazu(schild(K, K.b.form("kragen"), 5.0, -17.9))
    }
})

person("n_oda", {
    k: [180, 165, 550, 550], haut: "#C98F63", gier: 26, nick: -2, roll: -5, rumpf: 10, gegen: "#E0B45A",
    kopf: { breit: 0.98, kiefer: 0.02, wangen: 0.45, voll: 0.3, nase: 0.25, hoecker: 0.3, naselang: 0.35, nasebreit: 0.12, hals: 5.0, alter: 0.85, lippen: -0.15, kinn: 0.2, kehle: 0.2, augengross: 1.08 },
    stoffe: { tuch: stoff("#C4742F", { strich: straehnen([-7.4, -2.4, -6.5], [-0.8, -0.3, -0.6], 84, 4, 0.1), strichab: 0.62, webung: webe(straehnen([-7.4, -2.4, -6.5], [-0.8, -0.3, -0.6], 21, 4, 0.1), 1.7, 0.12) }), tuchinnen: stoff("#8E4A22"), leder: stoff("#4B3A30", { licht: 0.66 }), mantel: stoff("#8C7A4E"), weste: stoff("#5F6E58"), gold: metall("#D9A33C"), haar: stoff("#B9B2A6") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const rand = [[10, 5.6], [7.4, 5.3], [5.4, 4.2], [3.2, 3.0], [0.8, 2.2], [-1.4, -0.2], [-3.4, -3.8], [-6, -5.6], [-12, -6.4]], pol = [-7.4, -2.4, -6.5], achse = [-0.8, -0.3, -0.6]
        const tuch = haar({ g }, { oben: 1.5, seite: 1.15, hinten: 1.8, ansatz: rand, rillen: buendel(straehnen(pol, achse, 21, 4, 0.1), 1, 0.95), k: 0.5 })
        const r = wuelste(rumpfform({ breit: 16, dicke: 1.06, brust: 8 }), [[[-12, -17.6, -1], [-4, -26, 5], 0.6], [[12, -17.8, -1], [5, -26, 5], 0.6], [[15, -21, -1], [9, -28, 4.5], 0.55]]), rf = gemerkt(r, [0, -27, -3, 26, 15, 13], 0.4)
        return [
            teil("tuch", "tuch", tuch, kopf, { fein: 0.28 }),
            teil("knoten", "tuch", weich(0.6, ei([-7.9, -2.6, -6.2], [1.9, 1.7, 1.9]), schlauch([[-8.2, -3, -6, 1.2], [-10.4, -5.2, -5, 1.5], [-11.4, -9.2, -4, 1.7], [-10.8, -13, -3.2, 0.5]]), schlauch([[-8, -3.2, -6.2, 1.0], [-9, -7, -5.2, 1.4], [-8.6, -11.4, -4, 1.3], [-9.4, -15.4, -2.8, 0.4]])), kopf, { e: 0.1 }),
            teil("klappe", "leder", platte(kf, [[1.5, 1.35], [3.1, 1.7], [4.95, 1.3], [5.1, -0.4], [4.3, -1.75], [3.1, -2.1], [1.9, -1.5], [1.35, -0.2]], 0.38, { rund: 0.2 }), kopf, { fein: 0.22, e: 0.12 }),
            teil("band", "leder", riemen((x, y, z) => min(kf(x, y, z), tuch(x, y, z)), [3.2, 1.0, 8], [0.5, 0.85, 0.1], 0.32, 0.16), kopf, { fein: 0.22, e: 0.12 }),
            teil("mantel", "mantel", r, rumpf),
            teil("weste", "weste", platte(rf, [[-3.4, -18], [3.4, -18], [7.5, -34], [-7.5, -34]], 0.25), rumpf, { e: 0.15 }),
            teil("kragen", "mantel", kragenrohr({ unten: -21.5, oben: -14.6, r: [10.6, 7.6], d: 0.42, kipp: 0.35, spalt: [5.4, 2.6] }), rumpf),
            teil("kette", "gold", kette([[-6.4, -17.4, 3], [-4.6, -21.4, 6.2], [-1.4, -24.4, 7.2], [1.4, -24.6, 7.2], [4.6, -21.6, 6.2], [6.4, -17.4, 3]], 0.95, 0.27), rumpf, { fein: 0.18 }),
            teil("ohrring", "gold", spiegel(reif([7.9, -5.4, -0.2], [0.35, 0.1, 1], 1.25, 0.22)), kopf, { fein: 0.18 })
        ]
    },
    grund: z => [wand("#D9C795"), fern(kante([[-30, 300], [130, 210], [300, 296], [470, 214], [640, 300], [870, 190], [870, -30], [-30, -30]]), "#C99C56", { art: "sl" }), linie("M130 210V1070M470 214V460M700 270V1070", 9, "#A98B58"), ...[[40, 470, 90], [600, 430, 60], [760, 520, 84]].map(([x, y, r]) => linie(`M${x} ${y - r}V${y - r - 150}`, 4, "#A98B58") + fern(`M${x - r * 0.6} ${y - r}H${x + r * 0.6}L${x + r * 0.7} ${y + r * 0.4}Q${x} ${y + r} ${x - r * 0.7} ${y + r * 0.4}Z`, "#BE9F69")), huegel(800, 20, 3, "#C2A871")],
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.3, (y + 2.7) * 1.2), 1.8) + 0.2 * sin(x * 4 + y * 3) > 0.48 || (abs(x) < 1.7 && y < -2.8 && y > -5.6 && z > 9.2), "#A8371F", 0.18)
        falten(K, { stark: 0.95, saat: 9, stirn: 0.6, wange: 1, glabella: 0.6 })
        nase(K); mund(K, { ecke: 0.22, schief: -0.2, voll: 0.85, rot: "#A2503C", kraft: 1.05 })
        auge(K, -1, { offen: 0.6, unten: 0.4, blick: [0.35, 0], iris: "#6B4A24", falte: 0.36, traene: 0.9, neig: 0.04 })
        braue(K, -1, { farbe: "#7E7468", zug: 0.1, hoch: 0.25, dicke: 0.5, wild: 0.6, bogen: 0.5 }); braue(K, 1, { farbe: "#7E7468", hoch: 0.05, dicke: 0.5, wild: 0.6, saat: 4 })
        for (const [x, y] of [[-3.6, -7.9], [4.8, -5.2]]) K.fleck([[x - 0.16, y], [x, y + 0.17], [x + 0.17, y], [x, y - 0.16]], "#6E3A26", 0.8)
    },
    davor: K => { const s = naehzeug(K, K.b.form("mantel"), K.rumpf); s.naht([[-7.6, -20.4], [-10.6, -33]]); s.naht([[7.8, -20.4], [10.8, -33]]) }
})

person("h_6", {
    k: [160, 185, 530, 530], haut: "#EBC1A0", gier: 14, nick: 5, roll: 6, rumpf: -6, gegen: "#D9E0C4", halsende: -18.6, ohren: false,
    kopf: { breit: 0.94, kiefer: -0.07, voll: 0.75, wangen: 0.15, stups: 0.8, nase: -0.35, naselang: -0.25, nasebreit: -0.04, hals: 4.4, kehle: 0, alter: 0.05, lippen: 0.32, mundbreit: 2.3, brauen: -0.35, augengross: 1.24, kinn: -0.3 },
    stoffe: { haar: haarstoff("#B4562A", straehnen([1.4, 11, 3.4], [0.1, 1, 0.25], 74, 6, 0.2)), zopf: haarstoff("#B4562A", strichfeld(0.9, 0.55, 0.2, 0.42)), jacke: stoff("#6E7E54"), hemd: stoff("#D8CDB0"), leder: stoff(F.leder), gummi: stoff("#4F5B4C") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const r = wuelste(rumpfform({ breit: 14.6, dicke: 0.96, brust: 7.4 }), [[[-11, -17.8, -1], [-4, -25, 5], 0.55], [[11, -18, -1], [5, -26, 4.8], 0.55], [[-14, -21, -1], [-8, -28, 4.5], 0.5]]), rf = gemerkt(r, [0, -27, -3, 26, 15, 13], 0.4)
        const zopf = s => weich(0.2, geflecht([[s * 7.2, -1.6, -2.6], [s * 8.2, -6, -1.6], [s * 8.2, -11.5, 0.6], [s * 7.2, -17, 3.6], [s * 6.6, -22.6, 6.2]], u => 1.75 - 0.35 * u), schlauch([[s * 6.6, -23.2, 6.6, 0.8], [s * 6.5, -25, 6.9, 1.15], [s * 6.0, -28, 7.0, 0.25]]))
        return [
            teil("haar", "haar", haar({ g }, { oben: 1.35, seite: 0.75, hinten: 0.9, rillen: buendel(straehnen([1.4, 11, 3.4], [0.1, 1, 0.25], 26, 6, 0.2), 1, 0.42), ansatz: [[10, 6.4], [7.8, 6.2], [6.2, 5.2], [5.0, 3.0], [4.2, 0.4], [3.2, -2.6], [1.8, -4.4], [0.4, -4.9], [-2.4, -5], [-12, -6]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(
                locke(dick(kf, 0.9), [[1.5, 10.2, 0.9], [-1.6, 8.8, 1.15], [-4.4, 6.0, 1.1], [-6.1, 2.4, 0.85], [-6.6, -1.2, 0.5], [-6.2, -3.6, 0.08]]), locke(dick(kf, 0.7), [[1.2, 9.6, 0.8], [-1.2, 7.7, 0.95], [-3.4, 5.2, 0.7], [-4.6, 3.0, 0.4], [-4.9, 1.4, 0.06]]),
                locke(dick(kf, 0.9), [[1.6, 10.2, 0.9], [4.0, 8.2, 1.1], [6.0, 4.6, 0.95], [6.7, 0.8, 0.6], [6.5, -2.4, 0.3], [6.2, -4.0, 0.06]]), locke(dick(kf, 0.6), [[1.6, 9.4, 0.7], [3.2, 7.4, 0.75], [4.6, 5.0, 0.5], [5.2, 3.0, 0.08]]), locke(dick(kf, 0.5), [[1.0, 9.2, 0.6], [0.4, 7.2, 0.55], [-0.7, 5.4, 0.35], [-1.4, 4.2, 0.05]])
            ), kopf, { fein: 0.22, e: 0.08, stumm: "haar" }),            
            teil("zopf", "zopf", vereint(zopf(-1), zopf(1)), kopf, { fein: 0.24, sprung: 0.45 }),
            teil("gummi", "gummi", spiegel(walze([6.6, -22.9, 6.2], [6.55, -24.0, 6.6], 1.0, 0.25)), kopf, { fein: 0.18 }),
            teil("jacke", "jacke", r, rumpf),
            teil("hemd", "hemd", platte(rf, [[-3.6, -18], [3.6, -18], [1.6, -34], [-1.6, -34]], 0.2), rumpf, { e: 0.15 }),
            teil("bund", "hemd", wickel([0, -17.6, -2.6], [0, 1, 0.28], 5.9, 1.15, { zahl: 5, tiefe: 0.25 }), rumpf),
            teil("kragen", "jacke", kragenrohr({ unten: -21.6, oben: -15.4, r: [10.2, 7.3], d: 0.4, kipp: 0.35, spalt: [5.0, 2.4] }), rumpf),
            teil("riemen", "leder", riemen(rf, [-7, -22, 0], [0.9, -0.42, 0.1], 1.1, 0.5), rumpf, { e: 0.15 })
        ]
    },
    grund: z => [wand("#C9D3BC"), huegel(560, 46, 5, "#B3C1A2"), pylon(150, 566, 330, "#93A488", 6), huegel(700, 40, 9, "#A2B089", 180), ...Array.from({ length: 26 }, () => { const x = z() * 860, y = 720 + z() * 120; return linie(`M${x} ${y}q${z.um(10)} -40 ${z.um(26)} -${60 + z() * 60}`, 5, "#8B9B70") })],
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.0, (y + 2.7) * 1.2), 2.0) + 0.2 * sin(x * 4 + y * 3) > 0.48 || (abs(x) < 1.5 && y < -2.2 && y > -4.8 && z > 9), "#D0583A", 0.22)
        const z = zufall(12); for (let i = 0; i < 74; i++) { const a = z.um(1), x = a * 5.4, y = -1.3 - z() * 2.6 - (1 - abs(a)) * 0.6 + (z() > 0.85 ? 5.5 * z() : 0), r = 0.07 + z() * 0.1; if (hypot(abs(x) - 3.2, y) > 1.7) K.fleck([[x - r, y], [x, y + r], [x + r * 1.2, y], [x, y - r]], "#A9552F", 0.75, 3) }
        nase(K, { kraft: 0.75, fluegel: 0.7 }); mund(K, { ecke: 0.16, schief: 0.1, rot: "#C2604E", kraft: 0.85 })
        auge(K, -1, { offen: 0.74, unten: 0.44, blick: [-0.2, 0.05], iris: "#5F8A55", falte: 0.34, traene: 0, neig: 0.14, wimpern: 0.7 }); auge(K, 1, { offen: 0.74, unten: 0.44, blick: [-0.2, 0.05], iris: "#5F8A55", falte: 0.34, traene: 0, neig: 0.14, wimpern: 0.7 })
        braue(K, -1, { farbe: "#8E4522", hoch: 0.2, dicke: 0.4, wild: 0.2 }); braue(K, 1, { farbe: "#8E4522", hoch: 0.3, zug: 0.1, dicke: 0.4, wild: 0.2, saat: 3 })
    },
    davor: K => { const s = naehzeug(K, K.b.form("jacke"), K.rumpf); s.naht([[4.2, -20.6], [2.4, -33]]); s.naht([[-4.2, -20.6], [-2.4, -33]]); s.knopf(3.3, -25.4, 0.5, "#8E8B72") }
})

const DUNKLE_HAUT = f => hautstoff(f, { hell: misch(f, "#FFDDB0", 0.38), dunkel: misch(f, "#3E1A20", 0.42), tief: misch(f, "#1E1014", 0.62), tusche: misch(f, "#150A0A", 0.78) })
const ruine = (x, b, h, y, seed) => { const z = zufall(seed), p = [[x, y]]; for (let i = 0; i <= 6; i++) p.push([x + b * i / 6, y - h + z() * h * (i % 2 ? 0.28 : 0.08)]); p.push([x + b, y]); let f = ""; for (let j = 0; j < h / 62 - 1; j++) for (let i = 0; i < b / 44 - 0.6; i++) if (z() > 0.25) f += `M${x + 14 + i * 44} ${y - h * 0.72 + 20 + j * 62}h20v30h-20z`; return { d: kante(p), f } }

person("h_1", {
    k: [165, 165, 520, 520], gier: -20, nick: -5, roll: -4, rumpf: 8, gegen: "#8FC2BC",
    kopf: { breit: 0.96, kiefer: -0.03, wangen: 0.55, voll: 0.45, nase: -0.25, nasebreit: 0.3, naselang: -0.1, hals: 4.5, kehle: 0, alter: 0.15, lippen: 0.75, mundbreit: 2.6, brauen: -0.2, augengross: 1.2, kinn: -0.1 },
    stoffe: { haut: DUNKLE_HAUT("#94603F"), haar: haarstoff("#54423A", kraus(3, 0.85, 3.4), { gegen: 0, webung: null, licht: 0.7, hell: "#7A6354", w: [1.4, 3] }), jacke: stoff("#B0623C"), futter: stoff("#D8B877"), seil: stoff("#D3BC8A", { strich: strichfeld(1.2, 0.2, 0.2, 0.62), strichab: 1.4, kreuz: null, w: [2, 3.4] }), gold: metall("#D9A33C") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.5, dicke: 1.02, brust: 7.8 })
        return [
            teil("haar", "haar", haar({ g }, { oben: 1.35, seite: 0.75, hinten: 1.2, rillen: locken(3, 1.0, 0.4), k: 0.5, ansatz: [[10, 7.3], [7.8, 7.0], [6.2, 5.6], [5.0, 3.4], [3.8, 1.2], [3.0, -0.6], [1.8, -0.8], [0.9, 0.8], [-0.4, 2.4], [-2.6, 2.0], [-3.4, -2.0], [-5, -5.4], [-12, -6.4]] }), kopf, { fein: 0.26, e: 0.09 }),
            teil("jacke", "jacke", r, rumpf),
            teil("kragen", "jacke", kragenrohr({ unten: -21.2, oben: -12.8, r: [8.4, 8.9], d: 0.55, kipp: 0.5, spalt: [1.2, 5.4] }), rumpf),
            teil("futter", "futter", kragenrohr({ unten: -20.8, oben: -13.4, r: [7.4, 7.8], d: 0.35, kipp: 0.5, spalt: [0.6, 4.2] }), rumpf),
            teil("seil", "seil", vereint(riemen(rf, [-6.5, -23, 0], [0.8, -0.6, 0.1], 1.0, 0.95), riemen(rf, [-8.4, -24.6, 0], [0.76, -0.62, 0.1], 0.9, 0.9)), rumpf, { e: 0.15 }),
            teil("ohrring", "gold", spiegel(reif([7.5, -4.9, -0.2], [0.4, 0.1, 1], 0.7, 0.17)), kopf, { fein: 0.15 })
        ]
    },
    grund: z => { const l = [wand("#C3D3CC")]; for (const [x, b, h, s] of [[-20, 150, 420, 3], [120, 110, 300, 5], [560, 130, 380, 8], [700, 160, 520, 2]]) { const q = ruine(x, b, h, 830, s); l.push(fern(q.d, "#A6BDB7", { art: "sl" }), form(q.f, "#8BA5A1")) } return [...l, huegel(790, 26, 4, "#98AFA6")] },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.3, (y + 2.6) * 1.2), 1.7) + 0.2 * sin(x * 4 + y * 3) > 0.5, "#B0432C", 0.2)
        falten(K, { stark: 0.2, saat: 5, stirn: 0, kraehen: 0 }); nase(K, { kraft: 0.95 }); mund(K, { ecke: 0.02, schief: 0.12, rot: "#9A4A40", kraft: 1, o: 0.7 })
        auge(K, -1, { offen: 0.64, unten: 0.4, blick: [-0.45, 0.1], iris: "#4A2E1C", falte: 0.36, traene: 0.1, neig: 0.16, wimpern: 0.6 }); auge(K, 1, { offen: 0.66, unten: 0.4, blick: [-0.45, 0.1], iris: "#4A2E1C", falte: 0.36, traene: 0.1, neig: 0.16, wimpern: 0.6 })
        braue(K, -1, { farbe: "#2A1D18", hoch: 0.15, dicke: 0.5, wild: 0.25 }); braue(K, 1, { farbe: "#2A1D18", hoch: 0.2, zug: -0.1, dicke: 0.5, wild: 0.25, saat: 3 })
        narbe(K, [[2.9, 4.4], [3.4, 2.6], [3.7, 1.7]], { farbe: "#C98F70", w: 5.5 }); narbe(K, [[4.0, -1.5], [4.5, -3.2], [4.4, -4.6]], { farbe: "#C98F70", w: 5.5 })
    },
    davor: K => { const s = naehzeug(K, K.b.form("jacke"), K.rumpf); s.naht([[-0.4, -21.6], [-0.6, -34]], { farbe: "#F0D9A8" }); s.naht([[1.2, -21.6], [1.4, -34]], { farbe: "#F0D9A8" }); s.knopf(3.0, -25.6, 0.7, "#8C8A78") }
})

person("h_2", {
    k: [165, 170, 560, 560], haut: "#DFAE88", gier: 20, nick: 4, roll: 3, rumpf: 4, gegen: "#E6B277", halsende: -18.4,
    kopf: { breit: 1.05, kiefer: 0.06, kinn: 0.3, brauen: 0.35, nase: 0.2, nasebreit: 0.2, hoecker: 0.2, hals: 6.4, alter: 0.5, lippen: 0.05, mundbreit: 2.4, wangen: 0.1, voll: 0.8, augengross: 1.04 },
    stoffe: { haar: haarstoff("#8A5430", straehnen([0, 4.6, 9.5], [0, 0.35, 1], 78, 4, 0.14)), bart: haarstoff("#A05A2C", STRAHL(5, 96)), pulli: stoff("#7D8A86", { strich: strichfeld(1, 0, 0.1, 0.62), strichab: 1.1, w: [0.8, 2.6], kreuzab: 0.24 }), leder: stoff("#8A5A38"), stahl: metall("#B9BDB2"), holz: stoff("#B98A54") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 19.5, dicke: 1.16, brust: 9 })
        return [
            teil("haar", "haar", haar({ g }, { oben: 1.5, seite: 0.7, hinten: 1.6, rillen: buendel(straehnen([0, 4.6, 9.5], [0, 0.35, 1], 30, 4, 0.14), 1, 0.5), k: 0.45, ansatz: [[10, 7.5], [7.8, 7.4], [6.0, 5.6], [5.0, 3.2], [3.9, 0.8], [3.2, -2.4], [1.7, -2.6], [0.9, 0.4], [-0.4, 2.0], [-2.6, 1.6], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("bart", "bart", bart({ g, kf }, { dicke: 0.7, unten: 1.9, lang: 1.6, rillen: buendel(STRAHL(5, 36), 1, 0.65), schnauz: 0.78, ohr: 1.0 }), kopf, { fein: 0.26, e: 0.1, sprung: 0.6, stumm: "haar", innen: 0.62 }),
            teil("pulli", "pulli", r, rumpf),
            teil("rolle", "pulli", wickel([0, -16.4, -2.6], [0, 1, 0.25], 7.2, 1.9, { zahl: 6, tiefe: 0.35, dreh: 0 }), rumpf),
            teil("schuerze", "leder", platte(rf, [[-6.4, -23.2], [6.2, -23], [7.6, -36], [-7.8, -36]], 0.42), rumpf, { e: 0.15 }),
            teil("traeger", "leder", vereint(riemen(rf, [-6.2, -22, 0], [0.97, 0.2, 0], 0.95, 0.5), riemen(rf, [6.2, -22, 0], [0.97, -0.2, 0], 0.95, 0.5)), rumpf, { e: 0.15 }),
            teil("ohrring", "stahl", spiegel(reif([8.2, -4.6, -0.2], [0.4, 0.1, 1], 0.62, 0.17)), kopf, { fein: 0.15 })
        ]
    },
    grund: z => {
        const w = "#CDB690", d = "#AE956C", l = [wand(w), linie("M-20 250H860M-20 560H860", 7, d), ...[80, 230, 640, 770].map(x => linie(`M${x} 250v26`, 6, d))]
        l.push(fern("M62 276h36v150l14 20v60h-64v-60l14-20z", "#BBA27A"), fern("M208 276h44v24l-12 14v150h-20v-150l-12-14z", "#BBA27A"), fern("M600 286q40-26 82 0l-14 26h-18v170h-20v-170h-18z", "#BBA27A"), fern("M758 276h24v120q34 20 34 60t-46 40q-46 0-46-40t34-60z", "#BBA27A"))
        return [...l, fern("M-20 760H860V1070H-20Z", "#BFA47C", { art: "q" })]
    },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.2, (y + 2.7) * 1.2), 1.9) + 0.2 * sin(x * 4 + y * 3) > 0.46 || (abs(x) < 1.8 && y < -2.4 && y > -5.2 && z > 9.2), "#C24A2C", 0.22)
        falten(K, { stark: 0.55, saat: 6, stirn: 0.9, mund: 0.5, glabella: 0.5 }); nase(K); mund(K, { ecke: 0.12, schief: -0.05, rot: "#B0604E" })
        auge(K, -1, { offen: 0.52, unten: 0.4, blick: [0.1, 0], iris: "#7B8F6A", falte: 0.3, traene: 0.55 }); auge(K, 1, { offen: 0.52, unten: 0.4, blick: [0.1, 0], iris: "#7B8F6A", falte: 0.3, traene: 0.55 })
        braue(K, -1, { farbe: "#7A4622", hoch: -0.05, dicke: 0.8, wild: 0.8, zug: 0.1 }); braue(K, 1, { farbe: "#7A4622", hoch: -0.05, dicke: 0.8, wild: 0.8, zug: 0.1, saat: 2 })
    },
    davor: K => { const s = naehzeug(K, K.b.form("schuerze"), K.rumpf); s.naht([[-5.6, -24], [5.5, -23.8]]); s.knopf(-5.2, -24.6, 0.6, "#B9BDB2"); s.knopf(5.0, -24.4, 0.6, "#B9BDB2") }
})

person("h_3", {
    k: [150, 185, 520, 520], haut: "#DDB288", gier: -14, nick: 4, roll: 3, rumpf: -4, gegen: "#A9C6C8", halsende: -18.6,
    kopf: { breit: 1.0, kiefer: 0.03, wangen: 0.6, voll: 0.4, nase: -0.3, naselang: 0, nasebreit: 0.16, hals: 5.0, kehle: 0.6, alter: 0.5, lippen: 0.05, mundbreit: 2.5, brauen: -0.1, augengross: 1.06 },
    stoffe: { haar: haarstoff("#4A4648", straehnen([2.6, 9.4, 7.6], [0.25, 0.5, 0.85], 74, 5, 0.18), { hell: "#8A898C", licht: 0.8 }), gestell: stoff("#4A3A30"), klebe: stoff("#EDE2C6", { strich: null, kreuz: null }), schal: stoff("#C98F3A", { strich: ringfeld([0, -16.6, -2.4], [0.12, 1, 0.3], 7.6, 34, 1.2), strichab: 0.52 }), jacke: stoff("#6F7F7A"), leder: stoff(F.leder), blatt: stoff("#EADFC0"), bart: haarstoff("#4A4648", STRAHL(5, 80), { hell: "#8A898C" }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.6, dicke: 1.0 }), f = dick(kf, 0.8), feld = straehnen([2.6, 9.4, 7.6], [0.25, 0.5, 0.85], 26, 5, 0.18)
        return [
            teil("haar", "haar", haar({ g }, { oben: 1.7, seite: 0.8, hinten: 1.7, rillen: buendel(feld, 1, 0.6), k: 0.45, neig: 0.12, ansatz: [[10, 7.6], [7.8, 7.5], [6.0, 5.8], [5.0, 3.6], [4.0, 1.2], [3.2, -1.6], [1.8, -2.2], [0.9, 0.4], [-0.4, 2.0], [-2.6, 1.6], [-3.4, -3.0], [-5, -7.4], [-12, -8.6]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(locke(f, [[2.4, 9.8, 1.0], [-0.4, 9.2, 1.2], [-3.2, 7.4, 1.1], [-5.4, 4.6, 0.8], [-6.3, 1.8, 0.08]]), locke(f, [[2.8, 9.7, 1.0], [4.8, 8.0, 1.1], [6.3, 5.0, 0.9], [6.9, 1.6, 0.6], [6.8, -1.2, 0.08]]), locke(f, [[1.8, 9.4, 0.6], [-0.2, 8.0, 0.65], [-2.2, 6.2, 0.45], [-3.4, 4.4, 0.06]])), kopf, { fein: 0.22, e: 0.08, stumm: "haar" }),
            teil("brille", "gestell", brille({ g }, { R: 2.25, r: 0.2, eckig: 1, z: 9.45 }), kopf, { fein: 0.14, kontur: 0.7 }), teil("klebe", "klebe", walze([-0.62, 0.2, 9.8], [0.62, 0.2, 9.8], 0.46, 0.15), kopf, { fein: 0.14, kontur: 0.75 }),
            teil("schnauz", "bart", spiegel(schlauch([[0.3, -5.8, 9.75, 0.34], [1.3, -5.95, 9.4, 0.42], [2.3, -6.35, 8.7, 0.3], [2.9, -6.75, 8.2, 0.07]])), kopf, { fein: 0.18, e: 0.08, innen: 0.5 }),
            teil("jacke", "jacke", r, rumpf),
            teil("schal", "schal", weich(0.6, wickel([0, -16.6, -2.4], [0.12, 1, 0.3], 7.4, 2.5, { zahl: 7, tiefe: 0.6, dreh: 1.2 }), wickel([0.4, -18.6, -1.6], [-0.14, 1, 0.36], 8.2, 2.0, { zahl: 6, tiefe: 0.5, dreh: -1, saat: 8 })), rumpf, { fein: 0.3 }),
            teil("riemen", "leder", riemen(rf, [-6.6, -23, 0], [0.86, -0.5, 0.1], 1.1, 0.5), rumpf, { e: 0.15 }),
            teil("rolle", "blatt", vereint(walze([-10.6, -30, -8.5], [-14.6, -4.6, -9.5], 1.75), walze([-14.4, -30, -9.5], [-17.6, -9.5, -10.4], 1.45)), WELT), teil("rollenband", "leder", vereint(reif([-13.2, -13.4, -9.1], [-0.16, 1, 0], 1.72, 0.28, 0.5), reif([-16.4, -17.2, -10], [-0.16, 1, 0], 1.42, 0.28, 0.5)), WELT, { fein: 0.18 })
        ]
    },
    grund: z => { // Map cabinet, above it a sheet with contour lines
        const l = [wand("#CFCDB6"), fern("M430 60H810V500H430Z", "#DDD8BE"), linie("M470 420q60-120 150-90t150-120M450 330q70-90 150-70t120-120M520 470q40-80 120-70t150-90", 4, "#A9A78C"), linie("M560 90l14 60-30 50 40 70-20 90 50 110", 5, "#8FAAA6"), linie("M668 236l22 22M690 236l-22 22", 6, "#B5673F")]
        for (let y = 560; y < 1060; y += 92) l.push(fern(`M-20 ${y}H860V${y + 86}H-20Z`, "#BDB395", { w: 4 }), ...[150, 610].map(x => linie(`M${x} ${y + 40}h70`, 7, "#8C8367")))
        return l
    },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.1, (y + 2.8) * 1.2), 1.9) + 0.2 * sin(x * 4 + y * 3) > 0.5, "#C8543A", 0.18)
        falten(K, { stark: 0.5, saat: 12, stirn: 1, kraehen: 1, mund: 0.8 }); stoppeln(K, (x, y, z) => y < -8.4 && abs(x) < 3.2 && y > -11.4 && z > 5, 170, { farbe: "#4A4446", lang: 0.26 }); nase(K, { kraft: 0.9, fluegel: 0.85 }); mund(K, { ecke: 0.1, schief: 0.1, rot: "#A8604E", kraft: 0.9 })
        auge(K, -1, { offen: 0.44, unten: 0.36, blick: [0.35, -0.05], iris: "#3E2A1C", falte: 0.18, traene: 0.6, neig: 0.16 }); auge(K, 1, { offen: 0.44, unten: 0.36, blick: [0.35, -0.05], iris: "#3E2A1C", falte: 0.18, traene: 0.6, neig: 0.16 })
        braue(K, -1, { farbe: "#3A3436", hoch: 0.45, dicke: 0.5, wild: 0.3, bogen: 0.25, zug: 0.12 }); braue(K, 1, { farbe: "#3A3436", hoch: 0.45, dicke: 0.5, wild: 0.3, bogen: 0.25, zug: 0.12, saat: 3 })
    },
    davor: K => { glaeser(K, { R: 2.25, eckig: 1, z: 9.45 }); for (const [p, r] of [[[-14.6, -4.6, -9.5], 1.75], [[-17.6, -9.5, -10.4], 1.45]]) { const [x, y] = K.W(WELT, p), s = K.b.s * r; K.dazu(linie(`M${x - s * 0.7} ${y}q${s * 0.2} ${-s * 0.34} ${s * 0.7} ${-s * 0.3}t${s * 0.55} ${s * 0.32}q${-s * 0.4} ${s * 0.26} ${-s * 0.8} ${s * 0.16}t${s * 0.2} ${-s * 0.3}`, 3 * K.dk)) } }
})

person("h_4", {
    k: [140, 150, 560, 560], haut: "#BC8258", gier: 24, nick: 0, roll: 4, rumpf: 10, gegen: "#EBD9A8", halsende: -17,
    kopf: { breit: 0.94, kiefer: -0.07, wangen: 0.6, voll: 0.45, nase: 0.05, hoecker: 0.25, naselang: 0.05, hals: 4.3, kehle: 0, alter: 0.3, lippen: 0.5, mundbreit: 2.45, brauen: -0.1, kinn: -0.2, augengross: 1.24 },
    stoffe: { tuch: stoff("#C9AE72", { strich: ringfeld([0, 7, -1.4], [0.1, 1, -0.28], 7.4, 26, 1.1), strichab: 0.74, hell: "#E9D8A8" }), streif: stoff("#A2503A", { strich: ringfeld([0, 7, -1.4], [0.1, 1, -0.28], 7.4, 26, 1.1), strichab: 0.5 }), bausch: stoff("#C9AE72", { strich: ringfeld([0, -15.4, -1.8], [-0.2, 1, 0.3], 6.8, 30, 1.2), strichab: 0.56, hell: "#E9D8A8" }), haar: haarstoff("#40302C", straehnen([0, 9, 0], [0, 1, 0], 76, 5, 0.2), { hell: "#7A6058" }), mantel: stoff("#6F6A78"), leder: stoff("#7E4A3A"), nadel: metall("#D3A24A") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.6, dicke: 1.04 }), f = dick(kf, 0.4)
        const bausch = weich(0.6, wickel([0, -15.4, -1.8], [-0.2, 1, 0.3], 6.8, 2.5, { zahl: 6, tiefe: 0.7, dreh: 1.4 }), wickel([-0.4, -18.4, -1.4], [0.22, 1, 0.4], 8.2, 2.3, { zahl: 5, tiefe: 0.6, dreh: -1.2, saat: 3 })), na = auf(bausch, -2.6, -17.4), ne = auf(bausch, 0.6, -18.8)
        // Knot behind the ear, with two short tails that taper to a point
        const zipfel = pts => weich(0.22, ...[[-0.75, 0.1, 0], [0.05, -0.1, 0.55], [0.85, -0.3, 0.1]].map(([a, b, c]) => schlauch(pts.map(([x, y, z, r]) => [x + a * r, y + b * r, z + c * r, r * 0.62]), { je: 8 })))
        return [
            teil("haar", "haar", haar({ g }, { oben: 0.5, seite: 0.6, hinten: 1.2, rillen: buendel(straehnen([0, 9, 0], [0, 1, 0], 26, 5, 0.2), 1, 0.45), ansatz: [[10, 7.6], [7.8, 7.0], [6.2, 5.6], [5.0, 3.2], [3.8, 0.8], [3.0, -2.6], [1.7, -3.2], [0.9, 0.2], [-0.4, 1.8], [-2.6, 1.4], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]] }), kopf, { fein: 0.26 }),
            teil("tuch", "tuch", weich(0.5, wickel([0, 6.7, -1.3], [0.1, 1, -0.26], 7.3, 2.3, { quer: 2.5, zahl: 5, tiefe: 0.8, dreh: 1.3 }), wickel([0.3, 9.2, -2.2], [-0.24, 1, -0.16], 5.9, 2.5, { quer: 2.7, zahl: 5, tiefe: 0.8, dreh: -1.4, saat: 8 }), wickel([-0.4, 11.6, -3.0], [0.2, 1, -0.3], 3.4, 2.3, { zahl: 4, tiefe: 0.7, dreh: 1.2, saat: 4 }), ei([0, 9, -2.2], [6.6, 4.6, 7.2])), kopf, { fein: 0.28, sprung: 0.45 }),
            teil("streif", "streif", vereint(reif([0, 5.0, -1.25], [0.1, 1, -0.26], 8.75, 0.72, 0.5), reif([0.3, 7.5, -1.9], [-0.16, 1, -0.2], 8.35, 0.62, 0.42)), kopf, { fein: 0.22, kontur: 0.75 }),
            teil("ende", "bausch", weich(0.35, ei([-7.9, 6.0, -4.8], [1.7, 1.9, 1.8]), zipfel([[-8.2, 5.4, -4.8, 0.9], [-9.6, 2.6, -4.6, 1.35], [-10.0, -1.6, -4.0, 1.3], [-10.6, -5.2, -3.6, 0.8], [-11.6, -7.4, -3.4, 0.1]]), zipfel([[-8.6, 6.2, -5.2, 0.9], [-11.0, 5.0, -5.4, 1.25], [-12.8, 1.8, -5.2, 1.1], [-14.6, -0.6, -5.0, 0.1]])), kopf, { fein: 0.24, sprung: 0.35 }),
            teil("ohrring", "nadel", spiegel(vereint(reif([7.3, -5.0, -0.2], [0.4, 0.1, 1], 0.62, 0.16), ei([7.4, -6.3, -0.1], [0.42, 0.7, 0.42]))), kopf, { fein: 0.14 }),
            teil("wickel", "bausch", bausch, rumpf, { fein: 0.3 }), teil("mantel", "mantel", r, rumpf),
            teil("riemen", "leder", riemen(rf, [6.8, -23, 0], [0.86, 0.5, 0.1], 1.2, 0.5), rumpf, { e: 0.15 }),
            teil("nadel", "nadel", vereint(kugel(na[0], na[1], na[2] + 0.35, 0.72), stab([na[0], na[1], na[2] + 0.4], [ne[0], ne[1], ne[2] + 0.25], 0.17)), rumpf, { fein: 0.15 })
        ]
    },
    grund: z => [wand("#E3D5B2"), form("M640 250m-92 0a92 92 0 1 0 184 0a92 92 0 1 0-184 0Z", "#F0E2B4"), linie("M548 250a92 92 0 1 1 184 0a92 92 0 1 1-184 0", 4, "#C9B587"), huegel(600, 14, 5, "#D3C49C"), ...Array.from({ length: 11 }, (_, i) => linie(`M${-20 + i * 84} ${640 + (i % 3) * 14}l46 26l38-22M${10 + i * 84} ${760 + (i % 2) * 20}l60 30l44-30`, 4, "#BBA97C")), linie("M60 604v-96M60 524h54M160 606v-60", 6, "#B5A376")],
    zuege: K => {
        roete(K, "#B4442C", 0.2); falten(K, { stark: 0.3, saat: 8, stirn: 0, kraehen: 0.8, mund: 0.7 }); nase(K, { kraft: 0.9 }); mund(K, { ecke: 0.1, schief: 0.05, rot: "#A34A3E", kraft: 0.95, o: 0.7 })
        augen(K, { offen: 0.62, unten: 0.4, blick: [-0.5, 0.05], iris: "#5B4020", falte: 0.4, traene: 0.3, neig: 0.16, wimpern: 0.9, lid: 1.2 }); brauen(K, { farbe: "#33241C", hoch: 0.1, dicke: 0.56, wild: 0.3, bogen: 0.45 })
        K.fleck([[-1.2, -6.0], [-1.05, -5.84], [-0.9, -6.0], [-1.05, -6.15]], "#4A2418", 0.9, 3)
    },
    davor: K => { const s = naehzeug(K, K.b.form("mantel"), K.rumpf); s.strich([[2.4, -21], [2.8, -34]], 4); s.knopf(4.4, -25.4, 0.6, "#B9A877") }
})

person("h_5", {
    k: [160, 145, 560, 560], haut: "#E8BE9C", gier: -8, nick: 2, roll: -3, rumpf: 6, gegen: "#E3C7A0",
    kopf: { breit: 0.96, kiefer: -0.05, wangen: 0.3, voll: 0.5, nase: -0.1, hals: 4.7, kehle: 0.2, alter: 0.12, brauen: -0.1, augengross: 1.26 },
    stoffe: { haar: haarstoff("#B59A6A", straehnen([1, 11.2, 0], [0.1, 1, 0.1], 76, 12, 0.3)), gummi: stoff("#6B7660"), dose: metall("#8F9A92", { rost: 1 }), deckel: metall("#C6563A"), leder: stoff("#7E5636"), glas: metall("#7FB6B4", { glanz: 0.2, licht: 0.6 }), fassung: metall("#A78B52"), jacke: stoff("#8E8878"), kragen: stoff("#C2B79C") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.4, dicke: 1.04 }), m = filtermaske(), f = dick(kf, 1.0)
        const h = haar({ g }, { oben: 2.0, seite: 1.0, hinten: 1.4, rillen: buendel(straehnen([1, 11.2, 0], [0.1, 1, 0.1], 24, 12, 0.3), 1, 0.8), k: 0.4, ansatz: [[10, 6.6], [7.8, 6.4], [6.2, 5.0], [5.0, 2.6], [4.0, 0.2], [3.2, -2.6], [1.8, -3.2], [0.6, -1.4], [-1, -1.0], [-3.4, -4.4], [-12, -7]] }), kh = gemerkt((x, y, z) => min(kf(x, y, z), h(x, y, z)), [0, 1, 0, 12, 15, 14])
        const n = [0.22, 0.42, 1], bri = t => [2.95 + 0.2 * t, 6.3 + 0.4 * t, 10.0 + t * 0.92], tuft = (x, z, dx, dy, r = 1.0) => schlauch([[x, 9.8 - 0.05 * x * x, z, r * 1.5], [x + dx * 0.4, 11.4 - 0.05 * x * x + dy * 0.6, z + 0.4, r * 1.15], [x + dx * 0.95, 11.7 - 0.05 * x * x + dy, z + 0.8, r * 0.65], [x + dx * 1.6, 11.6 - 0.05 * x * x + dy * 1.1, z + 1, 0.08]])
        return [
            teil("haar", "haar", h, kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(
                locke(f, [[-3.5, 4.4, 0.7], [-4.6, 2.8, 0.7], [-5.4, 0.8, 0.5], [-5.6, -1.2, 0.06]]), locke(f, [[-5.6, 5.4, 1.0], [-6.8, 2.4, 0.9], [-7.1, -0.8, 0.6], [-6.6, -3.8, 0.06]]), locke(f, [[0.6, 4.2, 0.55], [0.1, 3.0, 0.5], [-0.8, 1.9, 0.06]]), locke(f, [[4.4, 4.6, 0.7], [5.4, 2.6, 0.65], [5.7, 0.4, 0.06]]), locke(f, [[5.8, 5.4, 1.0], [7.0, 2.0, 0.9], [7.2, -1.6, 0.5], [6.8, -4.4, 0.06]]),
                tuft(-5.2, -1, -0.9, 1.2, 1.2), tuft(-3.6, 1, 0.9, 1.9, 1.1), tuft(-2.0, -2, -1.0, 2.4, 1.2), tuft(-0.2, 1.5, 1.7, 2.1, 1.1), tuft(1.6, -1.5, 1.9, 1.5, 1.2), tuft(3.2, 0.5, 2.2, 1.5, 1.0), tuft(4.8, -2, 1.8, 0.4, 1.1), tuft(0.4, 3.4, -1.6, 0.9, 0.9)
            ), kopf, { fein: 0.22, e: 0.08, stumm: "haar" }),
            teil("brillenband", "leder", schnitt(0.05, riemen(kh, [0, 6.0, 7], [0, 0.95, -0.2], 0.95, 0.4), x => 4.3 - abs(x)), kopf, { fein: 0.24, e: 0.12 }),
            teil("becher", "leder", spiegel(walze(bri(-2.4), bri(0.3), 2.35, 0.3)), kopf, { fein: 0.2 }),
            teil("fassung", "fassung", spiegel(weich(0.3, reif(bri(0.6), n, 2.1, 0.5, 0.85), stab([0, 6.7, 10.9], [1.2, 6.6, 10.7], 0.42))), kopf, { fein: 0.18 }),
            teil("glas", "glas", spiegel(walze(bri(-0.4), bri(0.55), 1.85, 0.2)), kopf, { fein: 0.2 }),
            teil("gummi", "gummi", m.gummi, kopf, { fein: 0.22 }), teil("dose", "dose", m.dose, kopf, { fein: 0.18 }), teil("deckel", "deckel", m.deckel, kopf, { fein: 0.16 }),
            teil("maskenband", "leder", riemen(kh, [0, -4.4, 6], [0, 0.95, 0.3], 0.55, 0.3), kopf, { fein: 0.24, e: 0.12 }),
            teil("jacke", "jacke", r, rumpf), teil("kragen", "kragen", wickel([0, -17.6, -2.6], [0.05, 1, 0.3], 8.0, 2.4, { zahl: 7, tiefe: 0.6, dreh: 1.1 }), rumpf)
        ]
    },
    grund: z => { const l = [wand("#D3C6B2")]; for (let i = 0; i < 64; i++) { const x = z() * 900 - 40, y = z() * 1040, w = 60 + z() * 190; l.push(linie(`M${x} ${y}q${w / 2} ${-14 - z() * 14} ${w} ${-8 + z.um(12)}`, 3 + z() * 4, z() > 0.5 ? "#BFAF98" : "#E2D8C6")) } for (let i = 0; i < 46; i++) { const x = z() * 840, y = z() * 1000; l.push(form(`M${x} ${y}l${5 + z() * 7} ${-3 - z() * 4}l${3 + z() * 4} ${5 + z() * 4}z`, "#A9977F")) } l.push(huegel(850, 24, 6, "#BFAE96")); return l },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.0, (y + 2.3) * 1.2), 1.8) + 0.2 * sin(x * 4 + y * 3) > 0.5, "#CC5A40", 0.18)
        auge(K, -1, { offen: 0.68, unten: 0.44, blick: [0.05, 0.05], iris: "#6E93A0", falte: 0.36, traene: 0.35, neig: 0.08, wimpern: 0.4 }); auge(K, 1, { offen: 0.68, unten: 0.44, blick: [0.05, 0.05], iris: "#6E93A0", falte: 0.36, traene: 0.35, neig: 0.08, wimpern: 0.4 })
        braue(K, -1, { farbe: "#7A6238", hoch: 0.1, dicke: 0.52, wild: 0.4, zug: -0.2 }); braue(K, 1, { farbe: "#7A6238", hoch: 0.1, dicke: 0.52, wild: 0.4, zug: -0.2, saat: 3 })
        K.zone((x, y, z) => y > -3 && y < 3 && abs(x) > 3.4 && sin(x * 2.1 + y * 3.3) * sin(y * 2.7 - x) > 0.42, "#5B4C40", 0.22)
    },
    davor: K => { const s = naehzeug(K, K.b.form("jacke"), K.rumpf); s.strich([[0.6, -22], [0.8, -34]], 4); s.naht([[1.6, -22.4], [1.8, -34]]) }
})

person("h_7", {
    k: [190, 185, 560, 560], gier: 28, nick: -3, roll: -6, rumpf: 12, gegen: "#EBC27A",
    kopf: { breit: 0.98, kiefer: -0.02, wangen: 0.6, voll: 0.15, hohl: 0.5, nase: 0.15, nasebreit: 0.4, hals: 4.9, kehle: 0.7, alter: 0.95, lippen: 0.35, mundbreit: 2.7, brauen: 0.2, augengross: 1.06 },
    stoffe: { haut: DUNKLE_HAUT("#8C5C42"), haar: haarstoff("#CFC9BC", kraus(7, 0.9, 3.4), { webung: null, licht: 0.72, hell: "#EFEADF", dunkel: "#9A948A", tief: "#5E5A55", w: [1.4, 2.8], tusche: "#4A4540" }), hemd: stoff("#D9CDAE"), weste: stoff("#7C5A44", { strich: strichfeld(0.7, 0.7, 0.1, 0.55), kreuz: strichfeld(-0.7, 0.7, 0.1, 0.55), strichab: 0.8, kreuzab: 0.6, w: [0.8, 2.2] }), gold: metall("#D3A24A"), zifferblatt: stoff("#F3EAD0", { strich: null, kreuz: null, licht: 0.6 }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const r = wuelste(rumpfform({ breit: 15.4, dicke: 0.98 }), [[[-14, -21, -1], [-10.5, -30, 4], 0.45], [[13.6, -21, -1], [9, -30, 4.4], 0.45], [[-6, -31, 5], [-1.5, -28.6, 6.4], 0.35]]), rf = gemerkt(r, [0, -27, -3, 26, 15, 13], 0.4)
        return [
            teil("haar", "haar", haar({ g }, { oben: 0.7, seite: 0.75, hinten: 1.2, rillen: locken(7, 1.1, 0.35), k: 0.5, ansatz: [[10, 11], [7, 9.8], [5.6, 7.6], [4.6, 4.2], [3.6, 0.6], [3.0, -2.0], [1.7, -2.4], [0.9, 0.4], [-0.4, 2.2], [-2.6, 1.8], [-3.4, -2.6], [-5, -5.8], [-12, -6.6]] }), kopf, { fein: 0.26, e: 0.09, stumm: "haar" }),
            teil("bart", "haar", bart({ g, kf }, { dicke: 0.5, unten: 1.3, lang: 0.3, rillen: locken(9, 1.1, 0.35), schnauz: 0.56, ohr: 1.0 }), kopf, { fein: 0.26, e: 0.09, stumm: "haar", innen: 0.62 }),
            teil("hemd", "hemd", r, rumpf),
            teil("weste", "weste", vereint(platte(rf, [[-4.6, -17], [-1.0, -28.6], [-1.0, -36], [-14, -36], [-11.4, -17]], 0.4), platte(rf, [[4.6, -17], [1.0, -28.6], [1.0, -36], [14, -36], [11.4, -17]], 0.4)), rumpf, { e: 0.15 }),
            teil("kragen", "hemd", kragenrohr({ unten: -19.6, oben: -14.8, r: [9.0, 6.7], d: 0.35, kipp: 0.35, spalt: [3.4, 0.8] }), rumpf),
            teil("uhr", "gold", vereint(walze([4.6, -25.2, 6.6], [4.7, -25.0, 7.7], 2.6, 0.3), reif([4.6, -22.2, 7.2], [0.1, 0.1, 1], 0.55, 0.18)), rumpf, { fein: 0.18 }), teil("blatt", "zifferblatt", walze([4.7, -25.0, 7.6], [4.72, -24.97, 7.86], 2.1), rumpf, { fein: 0.16 }),
            teil("kette", "gold", kette([[4.6, -21.6, 7.2], [6.4, -20.2, 5.6], [8.6, -20.6, 4.2], [9.6, -23, 4.4]], 0.5, 0.15), rumpf, { fein: 0.14, kontur: 0.8 })
        ]
    },
    grund: z => [wand("#E0C48F"), form("M210 330m-104 0a104 104 0 1 0 208 0a104 104 0 1 0-208 0Z", "#F0D79C"), pylon(690, 640, 420, "#C09E63", 6), huegel(620, 36, 7, "#CDAE76"), huegel(760, 24, 3, "#BD9C66")],
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.3, (y + 2.5) * 1.2), 1.7) + 0.2 * sin(x * 4 + y * 3) > 0.5, "#A83E28", 0.2)
        falten(K, { stark: 1, saat: 3, stirn: 1.2, wange: 0.7, glabella: 0.4 }); nase(K, { kraft: 1.05 }); mund(K, { ecke: 0.32, schief: 0.06, rot: "#8E4A40", kraft: 1 })
        auge(K, -1, { offen: 0.5, unten: 0.42, blick: [0.2, 0.05], iris: "#3E2718", falte: 0.32, traene: 1, neig: 0 }); auge(K, 1, { offen: 0.5, unten: 0.42, blick: [0.2, 0.05], iris: "#3E2718", falte: 0.32, traene: 1, neig: 0 })
        braue(K, -1, { farbe: "#C9C2B4", hoch: 0.25, dicke: 0.62, wild: 1, zug: 0.25 }); braue(K, 1, { farbe: "#C9C2B4", hoch: 0.25, dicke: 0.62, wild: 1, zug: 0.25, saat: 4 })
    },
    davor: K => {
        const [x, y] = K.W(K.rumpf, [4.75, -24.95, 7.9]), s = K.b.s, l = (a, r1, r2, w) => linie(`M${(x + sin(a) * r1 * s).toFixed(1)} ${(y - cos(a) * r1 * s).toFixed(1)}L${(x + sin(a) * r2 * s).toFixed(1)} ${(y - cos(a) * r2 * s).toFixed(1)}`, w * K.dk)
        for (let i = 0; i < 12; i++) K.dazu(l(i * PI / 6, 1.5, 1.8, 2.4)); K.dazu(l(300 * PI / 180, -0.2, 1.45, 3), l(115 * PI / 180, -0.2, 0.95, 4))
        const n = naehzeug(K, K.b.form("hemd"), K.rumpf); n.knopf(0.1, -22.4, 0.42, "#EDE3C8"); n.knopf(0, -26, 0.42, "#EDE3C8")
    }
})

person("h_8", {
    k: [120, 80, 630, 630], haut: "#D8A07C", gier: -30, nick: -2, roll: 5, rumpf: -12, gegen: "#EFC79A",
    kopf: { breit: 1.02, kiefer: 0.1, kinn: 0.3, wangen: 0.4, voll: 0.6, nase: 0, nasebreit: 0.1, hoecker: 0.2, naselang: 0.1, hals: 5.8, kehle: 0, alter: 0.55, lippen: 0.2, mundbreit: 2.7, brauen: 0.1, augengross: 1.14 },
    stoffe: { haar: haarstoff("#A8A49C", straehnen([0, 2, 9], [0, 0.2, 1], 90, 3, 0.2), { hell: "#DAD6CB", dunkel: "#6E6A68" }), leder: stoff("#7A5240", { hell: "#A67E66", glanz: 0.62 }), hemd: stoff("#B9AE92"), stahl: metall("#C3C6BA") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 18.2, dicke: 1.12, brust: 8.8 }), feld = straehnen([0, 2, 9], [0, 0.2, 1], 30, 3, 0.2)
        const kamm = haar({ g }, { oben: 3.2, seite: 1.6, hinten: 2.6, rillen: buendel(feld, 1, 0.9), k: 0.5, ansatz: [[10, 7.2], [7.6, 7.0], [5, 6], [0, 5], [-6, 2], [-12, -4]] })
        return [
            teil("haar", "haar", schnitt(0.7, kamm, (x, y, z) => abs(x) - 3.0 - 0.06 * (y - 6)), kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(schlauch([[-1.2, 10.4, 6.6, 1.5], [-2.0, 11.6, 8.4, 1.3], [-3.0, 11.0, 9.8, 0.9], [-3.8, 9.6, 10.4, 0.1]]), schlauch([[1, 11.4, 5.8, 1.6], [0.7, 13.8, 6.6, 1.2], [-0.4, 15.0, 8.0, 0.7], [-1.6, 15.2, 9.0, 0.1]]), schlauch([[0.6, 13, 1, 1.6], [0.8, 16, 1.6, 1.0], [0, 17.2, 3.2, 0.1]]), schlauch([[0.6, 13, -4, 1.7], [1, 16, -4.4, 1.1], [0.6, 17.6, -3.4, 0.1]]), schlauch([[0.4, 11, -8, 1.7], [0.6, 13.6, -9.8, 1.1], [0.4, 15.2, -10, 0.1]])), kopf, { fein: 0.24, e: 0.08, stumm: "haar" }),
            teil("jacke", "leder", r, rumpf),
            teil("hemd", "hemd", platte(rf, [[-3.6, -17], [3.8, -17], [2.6, -36], [-0.6, -36]], 0.2), rumpf, { e: 0.15 }),
            teil("revers", "leder", vereint(platte(rf, [[-3.4, -17.4], [-9.4, -20], [-8.6, -22.6], [-9.8, -23.6], [-1.6, -35], [-0.4, -35]], 0.75), platte(rf, [[3.6, -17.4], [9.6, -20], [8.8, -22.6], [10, -23.6], [4.0, -35], [2.6, -35]], 0.75)), rumpf, { e: 0.12 }),
            teil("kragen", "leder", kragenrohr({ unten: -20.4, oben: -13.4, r: [10.4, 7.8], d: 0.45, kipp: 0.42, spalt: [6.2, 3.6] }), rumpf),
            teil("ringe", "stahl", spiegel(vereint(reif([7.9, -4.6, -0.2], [0.5, 0.1, 1], 0.6, 0.17), reif([8.3, -2.6, -2.4], [0.3, 1, 0.2], 0.5, 0.15), reif([8.5, -1.0, -3.0], [0.3, 1, 0.2], 0.5, 0.15))), kopf, { fein: 0.14 })
        ]
    },
    grund: z => { const l = [wand("#D5AD88")]; for (let x = -20; x < 870; x += 44) l.push(linie(`M${x} -20V1060`, 5, "#B98D67"), linie(`M${x + 12} -20V1060`, 8, "#E0BE9B")); l.push(linie("M-20 330H860M-20 700H860", 6, "#A67A56")); for (let x = 24; x < 860; x += 88) for (const y of [330, 700]) l.push(`<circle cx="${x}" cy="${y - 12}" r="6" fill="#A67A56"/>`); l.push(korn("M-30-30H870V1070H-30Z", "rost2", 0.28)); return l },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.3, (y + 2.7) * 1.2), 1.9) + 0.2 * sin(x * 4 + y * 3) > 0.48 || (abs(x) < 1.7 && y < -2.6 && y > -5.2 && z > 9.2), "#C24A2C", 0.2)
        stoppeln(K, (x, y, z) => y > 6.6 - max(0, 7 - z) * 1.35 + (z < 2.6 && z > -2.6 ? max(0, 3 - abs(z)) * 1.2 : 0) && y > -4 && z < 7.6, 520, { farbe: "#6B625C", lang: 0.36 })
        for (const [i, k] of [[0, 1], [1, 0.8], [2, 0.6]]) K.strich([[5.4 + i * 0.5, 4.6 + i * 0.7], [6.1 + i * 0.4, 3.4 + i * 0.5], [5.9 + i * 0.5, 2.0 + i * 0.6], [6.6 + i * 0.3, 0.9 + i * 0.6]], 5.4 * k, { farbe: "#3D6470", o: 0.9 })
        K.strich([[4.9, 5.6], [5.8, 5.4], [6.6, 5.9]], 5, { farbe: "#3D6470", o: 0.9 })
        falten(K, { stark: 0.6, saat: 7, stirn: 0.8, glabella: 0.7 }); nase(K); mund(K, { ecke: 0.1, schief: -0.3, rot: "#A34F40", kraft: 1.05 })
        auge(K, -1, { offen: 0.54, unten: 0.38, blick: [0.35, 0], iris: "#5F7A84", falte: 0.34, traene: 0.6, neig: 0.08, lid: 1.15 }); auge(K, 1, { offen: 0.5, unten: 0.38, blick: [0.35, 0], iris: "#5F7A84", falte: 0.32, traene: 0.6, neig: 0.08, lid: 1.15 })
        braue(K, -1, { farbe: "#6F6660", hoch: 0.4, dicke: 0.5, wild: 0.4, bogen: 0.5 }); braue(K, 1, { farbe: "#6F6660", hoch: 0, dicke: 0.5, wild: 0.4, zug: -0.2, saat: 4 })
        K.fleck([[0.75, -3.6], [0.95, -3.45], [1.12, -3.62], [0.94, -3.8]], "#E9E6D8", 1, 3)
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("revers"), K.rumpf); for (const [x, y] of [[-7.6, -21], [-6.6, -25.4], [-5.2, -28.2], [7.8, -21], [7.4, -25.4]]) s.knopf(x, y, 0.42, "#D5D6C8")
        const j = naehzeug(K, K.b.form("jacke"), K.rumpf); for (let i = 0; i < 5; i++) { j.knopf(-14.6 + i * 1.7, -19.4 + i * 0.35, 0.5, "#D5D6C8"); j.knopf(14.6 - i * 1.7, -19.4 + i * 0.35, 0.5, "#D5D6C8") }
    }
})

person("h_9", {
    k: [150, 170, 550, 550], haut: "#B27A50", gier: -26, nick: 4, roll: -7, rumpf: -4, gegen: "#A9D0C4",
    kopf: { breit: 0.95, kiefer: 0, wangen: 0.35, voll: 0.45, nase: 0, nasebreit: 0.2, hals: 5.0, kehle: 0.8, alter: 0.1, lippen: 0.5, mundbreit: 2.5, augengross: 1.16, kinn: 0.1 },
    stoffe: { haar: haarstoff("#74523C", strichfeld(0.35, 1, 0.2, 0.55), { hell: "#AD8A6E", dunkel: "#553B2B", tief: "#3A281F" }), band: stoff("#D9A33C"), kapuze: stoff("#5F8078"), pulli: stoff("#5F8078"), innen: stoff("#C9C2A6"), zahn: stoff("#EFE6CC", { strich: null }), schnur: stoff("#4A3426", { strich: null }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r } = leib({ breit: 15.4, dicke: 1.02 }), zopf = [], z = zufall(21)
        for (let lage = 0; lage < 2; lage++) for (let i = 0; i < 15; i++) {
            const w = (lage ? 66 : 74) + (i + lage * 0.5) * (360 - 2 * (lage ? 66 : 74)) / 14.5, a = w * PI / 180, u = sin(a), v = cos(a), k = 1 + lage * 0.1, e = (lage ? -8.5 : -12.5) - z() * 3.6, q = z.um(0.6)
            zopf.push(schlauch([[u * 2.4, 12.4 + lage * 0.7, -2 + v * 2.6, 0.72], [u * 6.4 * k, 10.2 + lage * 0.6, -1.8 + v * 7.4 * k, 0.8], [u * 8.7 * k, 5.2, -1.7 + v * 9.4 * k, 0.82], [u * 9.3 * k + q * 0.5, -1.6, -1.4 + v * 9.2 * k, 0.8], [u * 9.4 * k + q, -7, -1.2 + v * 8.8 * k, 0.76], [u * 9.2 * k + q * 1.6, e, -0.8 + v * 8.6 * k, 0.45]]))
        }
        for (let i = 0; i < 7; i++) { const x = -5.4 + i * 1.8, q = z.um(0.3); zopf.push(schlauch([[x * 1.05, 8.0 - abs(x) * 0.12, 7.4 - x * x * 0.07, 0.62], [x, 10.7 - x * x * 0.05, 4.8 - x * x * 0.05, 0.8], [x * 0.85 + q, 12.5 - x * x * 0.05, 0.6, 0.85], [x * 0.7 + q, 12.8 - x * x * 0.06, -4, 0.85]])) }
        const h = haar({ g }, { oben: 1.0, seite: 0.7, hinten: 1.2, k: 0.45, ansatz: [[10, 7.4], [7.8, 7.0], [6.2, 5.6], [5.0, 3.4], [3.8, 1.4], [3.1, -0.8], [1.8, -1.2], [0.9, 0.6], [-0.4, 2.2], [-2.6, 1.8], [-3.4, -3.0], [-5, -6], [-12, -7]] }), kh = gemerkt((x, y, z) => min(kf(x, y, z), h(x, y, z)), [0, 1, 0, 12, 15, 14])
        return [
            teil("haar", "haar", h, kopf, { fein: 0.26 }),
            teil("schopf", "haar", vereint(...zopf), kopf, { fein: 0.24, e: 0.08, sprung: 0.5, kontur: 0.8 }),
            teil("band", "band", riemen(kh, [0, 6.6, 8], [0, 0.93, -0.36], 1.15, 0.5), kopf, { fein: 0.22, e: 0.12 }),
            teil("pulli", "pulli", r, rumpf),
            teil("kapuze", "kapuze", weich(1.2, wickel([0, -17.6, -4], [0.06, 1, 0.42], 9.6, 3.0, { zahl: 8, tiefe: 0.7, dreh: 0.8 }), wickel([0, -14.6, -8], [0, 0.8, 0.6], 7.6, 3.2, { zahl: 6, tiefe: 0.6, dreh: 0.5, saat: 3 })), rumpf, { fein: 0.32 }),
            teil("schnur", "schnur", spiegel(schlauch([[4.6, -20.0, 5.6, 0.32], [4.2, -23.6, 7.0, 0.32], [4.5, -27, 7.4, 0.32]])), rumpf, { fein: 0.18 }),
            teil("zahn", "zahn", schlauch([[0, -22.2, 6.8, 0.75], [0.1, -23.8, 7.2, 0.62], [0.6, -25.6, 7.2, 0.12]]), rumpf, { fein: 0.18 })
        ]
    },
    grund: z => { const l = [wand("#B9CEC4"), fern("M-20 170H860V1070H-20Z", "#A5C0B6", { w: 6 })]; for (let x = 10; x < 860; x += 70) l.push(linie(`M${x} 178V1060`, 5, "#87A69C"), linie(`M${x + 14} 178V1060`, 10, "#B6CDC4")); l.push(linie("M600 170V1060M646 170V1060", 8, "#7F9E95"), linie("M600 520h46M600 700h46", 12, "#7F9E95"), korn("M-30 170H870V1070H-30Z", "rost1", 0.4)); return l },
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.2, (y + 2.7) * 1.2), 1.7) + 0.2 * sin(x * 4 + y * 3) > 0.52, "#B0432C", 0.18)
        stoppeln(K, (x, y, z) => (abs(x) < 2.9 && y > -6.4 && y < -5.3 && z > 7.5) || (abs(x) < 1.5 && y < -8.7 && y > -11.4 && z > 6), 150, { farbe: "#35231A", lang: 0.34, w: 2.2 })
        nase(K, { kraft: 0.95 }); mund(K, { ecke: 0.2, schief: 0.24, rot: "#A0574A", kraft: 0.95, o: 0.6 })
        auge(K, -1, { offen: 0.6, unten: 0.4, blick: [0.5, 0.05], iris: "#5A3A1E", falte: 0.34, traene: 0.1, neig: 0.1, wimpern: 0.3 }); auge(K, 1, { offen: 0.6, unten: 0.4, blick: [0.5, 0.05], iris: "#5A3A1E", falte: 0.34, traene: 0.1, neig: 0.1, wimpern: 0.3 })
        braue(K, -1, { farbe: "#33221A", hoch: 0.1, dicke: 0.62, wild: 0.4, bogen: 0.3 }); braue(K, 1, { farbe: "#33221A", hoch: 0.4, dicke: 0.62, wild: 0.4, bogen: 0.4, saat: 5 })
    }
})

person("h_10", {
    k: [165, 170, 560, 560], haut: "#D6A27C", gier: 10, nick: 7, roll: -2, rumpf: -10, gegen: "#C9D3C0",
    kopf: { breit: 0.99, kiefer: 0.03, wangen: 0.2, voll: 0.45, nase: 0.05, nasebreit: 0.08, hoecker: 0.3, hals: 5.3, kehle: 0.5, alter: 0.3, lippen: 0.1, mundbreit: 2.5, brauen: 0.15, augengross: 1.12 },
    stoffe: { haar: haarstoff("#5A4638", straehnen([0, 11, 0], [0, 1, 0], 84, 7, 0.22)), muetze: stoff("#8A3F30"), schirm: stoff("#6E3228"), pflaster: stoff("#EBDDBC", { strich: null, kreuz: null }), jacke: stoff("#9A8B62"), kragen: stoff("#6C5B45"), stahl: metall("#C3C6BA") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 16.4, dicke: 1.04 }), f = dick(kf, 0.9)
        const kappe = haar({ g }, { oben: 2.0, seite: 1.35, hinten: 1.6, k: 0.3, ansatz: [[10, 5.0], [6, 4.6], [2, 4.0], [-4, 2.4], [-12, 0.6]] })
        return [
            teil("haar", "haar", haar({ g }, { oben: 0.8, seite: 1.0, hinten: 1.5, rillen: buendel(straehnen([0, 11, 0], [0, 1, 0], 28, 7, 0.22), 1, 0.7), k: 0.4, ansatz: [[10, 6.8], [7.6, 6.4], [6.0, 4.6], [5.0, 1.6], [4.2, -1.2], [3.2, -4.2], [1.6, -5.4], [0, -5.8], [-3, -7.4], [-12, -8.4]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(locke(f, [[-6.0, 3.4, 1.0], [-6.8, -0.4, 1.1], [-7.0, -4.2, 0.9], [-6.2, -7.6, 0.06]]), locke(f, [[-5.4, 3.6, 0.8], [-5.8, 0.8, 0.7], [-6.0, -2.2, 0.4], [-5.5, -4.4, 0.06]]), locke(f, [[6.0, 3.4, 1.0], [6.8, -0.4, 1.1], [6.9, -4.0, 0.9], [6.4, -7.2, 0.06]]), locke(f, [[-2.0, 5.2, 0.6], [-3.0, 3.6, 0.55], [-3.3, 2.2, 0.06]]), locke(f, [[2.4, 5.2, 0.55], [1.7, 3.9, 0.5], [0.6, 2.9, 0.06]])), kopf, { fein: 0.22, e: 0.08, stumm: "haar" }),
            teil("muetze", "muetze", kappe, kopf, { fein: 0.26 }),
            teil("schirm", "schirm", spiegel(gedreht(ei([0, 5.6, 9.4], [6.9, 0.42, 5.8]), [16, 0, 0], [0, 5.6, 8.4])), kopf, { fein: 0.2, e: 0.08 }),
            teil("knopf", "muetze", ei([0, 13.6, -1], [0.9, 0.5, 0.9]), kopf, { fein: 0.2 }),
            teil("pflaster", "pflaster", platte(kf, [[-2.35, -1.2], [2.3, -0.9], [2.4, -2.5], [-2.25, -2.8]], 0.17, { rund: 0.1 }), kopf, { fein: 0.18, e: 0.1, kontur: 0.75 }),
            teil("jacke", "jacke", r, rumpf),
            teil("kragen", "kragen", kragenrohr({ unten: -21.4, oben: -13.4, r: [10.2, 7.9], d: 0.6, kipp: 0.45, spalt: [4.8, 2.6] }), rumpf),
            teil("reissverschluss", "stahl", platte(rf, [[-0.4, -18], [0.4, -18], [0.4, -36], [-0.4, -36]], 0.3), rumpf, { e: 0.15, kontur: 0.8 })
        ]
    },
    grund: z => [wand("#D3CAA8"), linie("M150 1060V210M690 1060V330", 9, "#AEA47F"), fern("M150 230l150-44v34l-150 44z", "#C08A66"), fern("M690 350l110 40v32l-110-40z", "#B9B08C"), `<circle cx="150" cy="300" r="22" fill="#C9BE97" stroke="#A19771" stroke-width="5"/>`, linie("M-20 420Q300 470 420 452T860 400M-20 452Q300 500 420 484T860 430", 4, "#B9AF8B"), huegel(720, 20, 8, "#BDB48F"), linie("M120 1060L380 726M720 1060L460 726", 8, "#A29873")],
    zuege: K => {
        K.zone((x, y, z) => glocke(hypot(abs(x) - 4.3, (y + 2.9) * 1.2), 1.8) + 0.2 * sin(x * 4 + y * 3) > 0.48 || (abs(x) < 1.7 && y < -3 && y > -5.2 && z > 9.2), "#C24A2C", 0.2)
        stoppeln(K, (x, y, z) => y < -5.6 && !(abs(x) < 2.8 && y > -8.3 && y < -5.8) && y > -11.4 && z > 2, 200, { farbe: "#5A4A40", lang: 0.24 })
        falten(K, { stark: 0.3, saat: 11, stirn: 0, glabella: 0.4 }); nase(K, { kraft: 0.95 }); mund(K, { ecke: -0.1, schief: 0.2, rot: "#A65E4C", kraft: 0.95 })
        auge(K, -1, { offen: 0.52, unten: 0.4, blick: [-0.1, 0.25], iris: "#6D6A3E", falte: 0.3, traene: 0.5 }); auge(K, 1, { offen: 0.52, unten: 0.4, blick: [-0.1, 0.25], iris: "#6D6A3E", falte: 0.3, traene: 0.5 })
        braue(K, -1, { farbe: "#3E2D22", hoch: -0.1, dicke: 0.62, wild: 0.4, zug: -0.15 }); braue(K, 1, { farbe: "#3E2D22", hoch: 0.05, dicke: 0.62, wild: 0.4, zug: -0.1, saat: 3 })
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("muetze"), K.kopf); s.strich([[0, 13.4], [0, 9], [0, 5.6]], 3, { o: 0.8 }); s.strich([[-0.4, 13.3], [-4.4, 11], [-6.2, 6.0]], 3, { o: 0.8 }); s.strich([[0.4, 13.3], [4.6, 11], [6.4, 6.0]], 3, { o: 0.8 })
        s.fleck([[-1.6, 9.4], [1.6, 9.4], [1.6, 7.0], [0, 6.2], [-1.6, 7.0]], "#D9C89A"); s.strich([[-1.6, 9.4], [1.6, 9.4]], 3); s.strich([[1.6, 9.4], [1.6, 7.0], [0, 6.2]], 3); s.strich([[0, 6.2], [-1.6, 7.0], [-1.6, 9.4]], 3); s.strich([[-0.9, 8.4], [0, 7.4], [0.9, 8.4]], 4, { farbe: "#8A3F30" })
        const p = naehzeug(K, K.b.form("pflaster"), K.kopf); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) p.strich([[-0.5 + i * 0.36, -1.6 - j * 0.42], [-0.42 + i * 0.36, -1.62 - j * 0.42]], 2.6, { farbe: "#A08E66", je: 2, an: 1, ab: 1 })
    }
})

person("n_fenna", {
    k: [180, 175, 560, 560], haut: "#DDAA84", gier: 20, nick: 4, roll: -6, rumpf: 6, gegen: "#F0C468", halsende: -18.6,
    kopf: { breit: 0.94, kiefer: -0.1, wangen: 0.55, voll: 0.6, nase: -0.15, hoecker: 0.25, naselang: -0.05, nasebreit: 0, hals: 4.2, kehle: 0, alter: 0.28, lippen: 0.6, mundbreit: 2.4, brauen: -0.25, kinn: -0.25, augengross: 1.28 },
    stoffe: { haar: haarstoff("#4A565C", straehnen([1.6, 11, 1], [0.15, 1, 0.1], 78, 9, 0.25), { hell: "#87979A" }), leder: stoff("#7E5636"), messing: metall("#C99A3E"), glas: metall("#CFE4DC", { licht: 0.55, glanz: 0.25 }), mantel: stoff("#4F8683"), kragen: stoff("#3F6E70"), griffb: stoff("#D9A33C"), stahl: metall("#B9BDB2") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.2, dicke: 1.0 }), f = dick(kf, 0.7)
        const h = haar({ g }, { oben: 1.7, seite: 0.55, hinten: 1.2, rillen: buendel(straehnen([1.6, 11, 1], [0.15, 1, 0.1], 25, 9, 0.25), 1, 0.6), k: 0.4, ansatz: [[10, 7.2], [7.8, 7.0], [6.2, 5.6], [5.0, 3.0], [4.0, 0.6], [3.2, -1.6], [1.8, -2.0], [0.9, 0.6], [-0.4, 2.0], [-2.6, 1.6], [-3.4, -2.6], [-5, -6.2], [-12, -7]] })
        const kh = gemerkt((x, y, z) => min(kf(x, y, z), h(x, y, z)), [0, 1, 0, 12, 15, 14]), n = [0.12, 0.5, 1], q = [3.1, 5.7, 11.4], q2 = [-1.5, 7.0, 11.0], v = (p, t) => p.map((c, i) => c + n[i] * t / 1.12)
        const buesch = (x, y, z, dx, dy) => schlauch([[x, y, z, 1.25], [x + dx * 0.5, y + 1.4 + dy * 0.6, z + 0.3, 0.9], [x + dx, y + 1.6 + dy, z + 0.6, 0.06]])
        const werk = (x, y, l, farbe) => { const p = auf(rf, x, y), z = p[2] + 0.85; return teil("griff" + x, farbe, vereint(walze([x, y - 3, z], [x + 0.3, y + l, z], 0.68, 0.3), reif([x + 0.2, y + l * 0.62, z], [0.08, 1, 0], 0.68, 0.14)), rumpf, { fein: 0.18 }) }
        return [
            teil("haar", "haar", h, kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(buesch(-3.4, 9.6, 1, -3.0, 0.9), buesch(-1.4, 10.6, 2, -1.8, 2.2), buesch(1.2, 10.8, 1, 1.4, 2.6), buesch(3.6, 9.8, 0, 2.6, 1.7), buesch(5.6, 7.8, -2, 2.8, 0.5), buesch(0.2, 11, -3, 0.4, 2.4), locke(f, [[-4.4, 5.6, 0.7], [-5.8, 3.4, 0.8], [-6.5, 0.4, 0.65], [-6.5, -2.8, 0.45], [-5.8, -5.0, 0.06]]), locke(f, [[-2.4, 5.8, 0.5], [-3.4, 4.6, 0.5], [-4.2, 3.2, 0.06]])), kopf, { fein: 0.22, e: 0.08, stumm: "haar" }),
            teil("stecker", "messing", spiegel(kugel(7.4, -4.0, 0.1, 0.42)), kopf, { fein: 0.14 }),
            teil("stirnband", "leder", riemen(kh, [0, 6.9, 8], [0, 0.95, -0.3], 0.95, 0.42), kopf, { fein: 0.22, e: 0.12 }),
            teil("halter", "messing", weich(0.3, quader([1.0, 7.3, 9.7], [2.2, 0.6, 0.45], 0.2), stab([2.8, 7.4, 9.8], [3.1, 8.0, 11.2], 0.32), stab([-0.8, 7.5, 9.8], [-1.4, 8.4, 10.6], 0.28)), kopf, { fein: 0.16 }),
            teil("fassung", "messing", vereint(reif(q, n, 2.5, 0.38, 0.6), reif(q2, n, 1.5, 0.3, 0.5), stab([5.5, 5.8, 11.3], [6.5, 5.9, 11.2], 0.36)), kopf, { fein: 0.16 }),
            teil("linse", "glas", vereint(walze(v(q, -0.2), v(q, 0.25), 2.35, 0.2), walze(v(q2, -0.2), v(q2, 0.22), 1.35, 0.15)), kopf, { fein: 0.18, innen: 0.6 }),
            teil("mantel", "mantel", r, rumpf),
            teil("kragen", "kragen", kragenrohr({ unten: -21.2, oben: -13.2, r: [8.8, 7.7], d: 0.5, kipp: 0.42, spalt: [2.2, 3.4] }), rumpf),
            teil("bund", "leder", wickel([0, -17.4, -2.6], [0, 1, 0.3], 6.0, 1.0, { zahl: 5, tiefe: 0.2 }), rumpf),
            teil("riemen", "leder", riemen(rf, [6.0, -23.4, 0], [0.42, 0.9, 0.05], 1.3, 0.55), rumpf, { e: 0.15 }),
            werk(8.2, -24.4, 2.6, "griffb"), werk(10.3, -25.4, 2.9, "stahl")
        ]
    },
    grund: z => { // Workbench: shelf with devices, light bulbs on cables
        const l = [wand("#D5D2B0"), linie("M-20 640H860", 10, "#A79C74"), linie("M-20 300H250M640 300H860", 10, "#A79C74")]
        for (const [x, y, b, h] of [[20, 300, 92, 84], [130, 300, 70, 120], [700, 300, 116, 96], [10, 640, 120, 130], [660, 640, 150, 150]]) l.push(fern(`M${x} ${y - 6}v${-h}h${b}v${h}z`, "#BDBB98"), `<circle cx="${x + b * 0.32}" cy="${y - h * 0.6}" r="${b * 0.17}" fill="#D8D4B2" stroke="#8D8A68" stroke-width="4"/>`, linie(`M${x + b * 0.62} ${y - h * 0.75}h${b * 0.24}M${x + b * 0.62} ${y - h * 0.55}h${b * 0.24}M${x + b * 0.2} ${y - h * 0.22}h${b * 0.6}`, 5, "#8D8A68"))
        for (const [x, y] of [[96, 150], [742, 120], [610, 60]]) l.push(`<circle cx="${x}" cy="${y}" r="62" fill="#EFE2A6"/>`, linie(`M${x} -20V${y - 40}`, 5, "#8D8A68"), fern(`M${x - 11} ${y - 42}h22v18q16 14 16 32a27 27 0 0 1-54 0q0-18 16-32z`, "#F7E9A8", { w: 4 }), linie(`M${x - 8} ${y + 10}l5-16 4 14 5-14 4 16`, 3, "#B98A3A"))
        return l
    },
    zuege: K => {
        roete(K, "#C24A2C", 0.2); falten(K, { stark: 0.25, saat: 14, stirn: 0, kraehen: 1, mund: 0.8 })
        nase(K, { kraft: 0.9 }); mund(K, { ecke: 0.24, schief: 0.18, rot: "#A84E46", kraft: 0.95, o: 0.7 })
        augen(K, { offen: 0.62, unten: 0.42, blick: [-0.25, -0.05], iris: "#4E7C74", falte: 0.36, traene: 0.25, neig: 0.16, wimpern: 0.8, lid: 1.15 }, { offen: 0.58 }); brauen(K, { farbe: "#3A4144", hoch: 0.15, dicke: 0.36, wild: 0.3, bogen: 0.45 }, { hoch: 0.4 })
        K.zone((x, y, z) => hypot(x + 5.0, (y + 5.4) * 1.6) < 1.5 + 0.4 * sin(x * 5 + y * 2) || hypot(x - 3.4, (y + 9.2) * 1.4) < 0.9, "#4A4038", 0.35)
    },
    davor: K => { const s = naehzeug(K, K.b.form("mantel"), K.rumpf); s.naht([[-1.4, -21.6], [-1.6, -34]], { farbe: "#CFE0D2" }); s.knopf(0.2, -23.4, 0.55, "#D9A33C"); s.knopf(0.3, -26.6, 0.55, "#D9A33C") }
})

person("n_jarek", {
    k: [120, 180, 590, 590], licht: [-0.54, 0.4, 0.74], haut: "#D2976E", gier: -24, nick: 2, roll: 3, rumpf: -10, gegen: "#C7CFC0", halsende: -19,
    kopf: { breit: 1.08, kiefer: 0.08, kinn: 0.4, brauen: 0.4, nase: 0.35, nasebreit: 0.34, hoecker: 0.4, naselang: 0.1, hals: 6.6, alter: 0.7, lippen: 0, mundbreit: 2.6, wangen: 0.3, voll: 0.9, augengross: 1.04 },
    stoffe: { muetze: stoff("#8C8064", { strich: strichfeld(1, 0.7, 0, 0.62), kreuz: strichfeld(-1, 0.7, 0, 0.62), strichab: 0.85, kreuzab: 0.6, w: [0.8, 2.4] }), bart: haarstoff("#9E8B7C", STRAHL(8, 84), { hell: "#C9BBAC" }), haar: haarstoff("#7A685C", straehnen([0, 9, 0], [0, 1, 0], 80, 5, 0.2), { hell: "#A99A8C" }), jacke: stoff("#8E6A4A"), hemd: stoff("#CFC4A4"), tuch: stoff("#B5482E"), stift: stoff("#D9A33C", { strich: null }), mine: stoff("#EAD8B0", { strich: null }), mass: stoff("#E6BE4E", { strich: null }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 20, dicke: 1.2, brust: 9.2 })
        const kappe = schnitt(0.8, weich(2.2, ei([0, 7.6, -1.2], [9.6, 5.2, 10.6]), ei([0.4, 8.0, 5.0], [7.6, 3.0, 5.6]), ei([-1.6, 9.6, -3], [8.4, 3.6, 8])), halb([0, 5.0, 4], [0, -1, 0.16]))
        const m = auf(rf, 8.4, -23.4)[2]
        return [
            teil("haar", "haar", haar({ g }, { oben: 0.9, seite: 0.7, hinten: 1.2, rillen: buendel(straehnen([0, 9, 0], [0, 1, 0], 28, 5, 0.2), 1, 0.55), ansatz: [[10, 9], [6.4, 7], [5.0, 3.4], [4.0, 0.6], [3.2, -2.2], [1.8, -2.6], [0.9, 0.4], [-0.4, 2.0], [-2.6, 1.6], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("bart", "bart", bart({ g, kf }, { dicke: 0.6, unten: 1.2, lang: 0.7, rillen: buendel(STRAHL(8, 32), 1, 0.6), schnauz: 0.8, ohr: 1.0 }), kopf, { fein: 0.26, e: 0.1, sprung: 0.6, innen: 0.62 }),
            teil("kappe", "muetze", kappe, kopf, { fein: 0.28 }), teil("kappenrand", "muetze", schnitt(0.2, dick(kappe, 0.25), halb([0, 6.0, 4], [0, 1, -0.16]), halb([0, 4.7, 4], [0, -1, 0.16])), kopf, { fein: 0.26 }),
            teil("schirm", "muetze", spiegel(gedreht(ei([0, 5.6, 8.8], [6.8, 0.5, 4.8]), [20, 0, 0], [0, 5.6, 7])), kopf, { fein: 0.2, e: 0.08 }), teil("knopf", "muetze", ei([-0.8, 13.0, -2.4], [0.9, 0.5, 0.9]), kopf, { fein: 0.2 }),
            teil("stift", "stift", stab([8.3, 0.7, 6.2], [10.2, 2.6, -4.0], 0.46), kopf, { fein: 0.16 }), teil("mine", "mine", stab([7.98, 0.38, 7.9], [8.28, 0.68, 6.3], 0.08, 0.44), kopf, { fein: 0.14 }),
            teil("jacke", "jacke", r, rumpf), teil("hemd", "hemd", platte(rf, [[-3.8, -17], [3.8, -17], [1.4, -36], [-1.4, -36]], 0.25), rumpf, { e: 0.15 }),
            teil("revers", "jacke", vereint(platte(rf, [[-4.0, -17.6], [-10.4, -20.2], [-9.4, -23], [-10.4, -24.4], [-1.6, -35], [-0.6, -35]], 0.8), platte(rf, [[4.0, -17.6], [10.4, -20.2], [9.4, -23], [10.4, -24.4], [2.4, -35], [1.4, -35]], 0.8)), rumpf, { e: 0.12 }),
            teil("tuch", "tuch", weich(0.5, wickel([0, -16.6, -2.6], [0, 1, 0.34], 7.4, 1.7, { zahl: 6, tiefe: 0.5, dreh: 1.2 }), ei([-0.8, -19.6, 5.8], [1.5, 1.3, 1.3]), schlauch([[-1.2, -20.2, 6.4, 0.8], [-3.0, -22.4, 7.6, 1.2], [-3.8, -25.4, 8.2, 0.1]]), schlauch([[-0.4, -20.2, 6.4, 0.8], [0.8, -23.0, 7.8, 1.2], [0.6, -26.4, 8.4, 0.1]])), rumpf, { fein: 0.28 }),
            teil("mass", "mass", vereint(quader([12.2, -22.2, m - 1.2], [0.6, 4.2, 0.35], 0.08), quader([13.5, -22.6, m - 1.6], [0.6, 4.2, 0.35], 0.08)), rumpf, { fein: 0.18 }), teil("tasche", "jacke", platte(rf, [[10.0, -23.2], [15.6, -22.6], [15.8, -36], [10.2, -36]], 1.5), rumpf, { e: 0.12 })
        ]
    },
    grund: z => { // Half-built brick wall with a mason's line
        const l = [wand("#D3CDB4")]
        for (let j = 0; j < 17; j++) for (let i = -1; i < 9; i++) { const x = i * 112 + (j % 2) * 56 - 20, y = 1040 - j * 52; if (y < 250 + 210 * (x > 420 ? 1 : 0) + ((i * 7 + j * 3) % 3) * 40 || (x > 600 && y < 640)) continue; const e = () => z.um(3).toFixed(1) * 1; l.push(form(kante([[x + 4 + e(), y + 4 + e()], [x + 106 + e(), y + 4 + e()], [x + 106 + e(), y + 46 + e()], [x + 4 + e(), y + 46 + e()]]), misch("#CC9C7C", z() > 0.5 ? "#E8D2B4" : "#A8674A", z() * 0.45))) }
        return [...l, linie("M-20 196H860", 4, "#A5553A"), linie("M724 -20V640M724 120H860", 12, "#B39C70"), korn("M-30-30H870V1070H-30Z", "wash", 0.6)]
    },
    zuege: K => {
        roete(K, "#C24A2C", 0.24, 1.9, true); falten(K, { stark: 0.7, saat: 16, stirn: 0, kraehen: 1.2, wange: 0, glabella: 0.6 })
        nase(K, { kraft: 1.05 }); mund(K, { ecke: 0.2, schief: 0.1, rot: "#A65A48" })
        augen(K, { offen: 0.48, unten: 0.42, blick: [0.3, 0], iris: "#6A5A34", falte: 0.3, traene: 0.8 }); brauen(K, { farbe: "#6E5D50", hoch: 0.05, dicke: 0.8, wild: 1, zug: 0.15 })
        // Brick dust: a touch on forehead, nose, cheekbone and a few splashes
        K.zone((x, y, z) => sin(x * 1.7 + y * 2.3) * sin(y * 1.9 - x * 1.3) > 0.5 && y > -4 && z > 3, "#C4623E", 0.3); const q = zufall(5); for (let i = 0; i < 40; i++) { const x = q.um(6), y = -5 + q() * 9, r = 0.05 + q() * 0.1; K.fleck([[x - r, y], [x, y + r], [x + r, y], [x, y - r]], "#B4532F", 0.8, 3) }
    },
    davor: K => {
        const m = naehzeug(K, K.b.form("kappe"), K.kopf); m.strich([[-1.0, 12.8], [-0.4, 10.6], [0.2, 7.0]], 3, { o: 0.8 }); m.strich([[-0.4, 12.6], [4.6, 11.0], [7.6, 7.4]], 3, { o: 0.8 })
        const s = naehzeug(K, K.b.form("tasche"), K.rumpf); s.naht([[10.6, -24.2], [15.4, -23.6]]); const h = naehzeug(K, K.b.form("hemd"), K.rumpf); h.knopf(0.2, -25.8, 0.42, "#EFE6CC")
        const z = zufall(9), b = K.b, nr = b.nummern(t => t.name === "jacke" || t.name === "kappe" || t.name === "revers"); let d = ""; for (let k = 0; k < 4000 && d.length < 5200; k++) { const i = floor(z() * b.id.length); if (!nr.has(b.id[i]) || b.ton[i] < 0.3) continue; const [x, y] = b.xy(i), r = 1.6 + z() * 3.4; d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}l${r.toFixed(1)} ${(-r * 0.7).toFixed(1)}l${r.toFixed(1)} ${(r * 0.8).toFixed(1)}l${(-r).toFixed(1)} ${(r * 0.6).toFixed(1)}z` } K.dazu(form(d, "#D07A52", 0.75))
    }
})

person("n_ilke", {
    k: [150, 190, 550, 550], haut: "#E6BE9E", gier: 18, nick: 8, roll: 3, rumpf: 8, gegen: "#C2D4CC", halsende: -18.4,
    kopf: { breit: 0.92, kiefer: -0.09, wangen: 0.6, voll: 0.5, hohl: 0.15, nase: -0.05, hoecker: 0.3, naselang: 0.15, nasebreit: 0, hals: 4.1, kehle: 0, alter: 0.9, lippen: 0.2, mundbreit: 2.3, brauen: -0.25, kinn: -0.3, augengross: 1.2 },
    stoffe: { haar: haarstoff("#B4B1A8", straehnen([0, 11.5, -6], [0, 0.75, -0.65], 88, 3, 0.12), { hell: "#E4E1D6", dunkel: "#7E7C78", tief: "#4E4C4C" }), knoten: haarstoff("#B4B1A8", straehnen([0, 13, -4.5], [0.3, 0.8, 0.5], 40, 6, 0.3), { hell: "#E4E1D6", dunkel: "#7E7C78", tief: "#4E4C4C" }), gestell: metall("#A5823C"), holz: stoff("#B06A3C", { strich: null }), schal: stoff("#7C5A7A", { strich: ringfeld([0, -16.6, -2.4], [0.1, 1, 0.3], 7.4, 40, 1.4), strichab: 0.75, w: [0.9, 2.6] }), kittel: stoff("#DCD6BF", { dunkel: "#A9A592" }), schlauch: stoff("#3F5A5C", { strich: null }), stahl: metall("#C3C6BA") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 14.6, dicke: 0.96 }), f = dick(kf, 0.6)
        const schal = weich(0.6, reif([0, -16.4, -2.7], [0, 1, 0.24], 5.5, 1.3), wickel([0, -16.4, -2.4], [0.1, 1, 0.3], 7.2, 2.3, { zahl: 7, tiefe: 0.6, dreh: 1.2 }), wickel([-0.4, -18.6, -1.8], [-0.16, 1, 0.34], 7.8, 2.0, { zahl: 6, tiefe: 0.5, dreh: -1, saat: 8 })), auflage = gemerkt((x, y, z) => min(schal(x, y, z), rf(x, y, z)), [0, -24, -1, 16, 12, 13], 0.35)
        const k = auf(auflage, 4.8, -25)
        return [
            teil("haar", "haar", haar({ g }, { oben: 1.2, seite: 0.7, hinten: 1.2, rillen: buendel(straehnen([0, 11.5, -6], [0, 0.75, -0.65], 30, 3, 0.12), 1, 0.45), k: 0.4, ansatz: [[10, 7.6], [7.8, 7.3], [6.0, 5.8], [5.0, 3.6], [3.8, 1.4], [3.0, -0.8], [1.8, -1.0], [0.9, 0.9], [-0.4, 2.2], [-2.6, 1.8], [-3.4, -3.0], [-5, -6.0], [-12, -7]] }), kopf, { fein: 0.26, stumm: "haar" }),
            teil("knoten", "knoten", beule(weich(0.8, ei([0, 13.6, -4.4], [3.7, 3.0, 3.6]), reif([0, 11.9, -5.0], [0, 0.85, -0.45], 2.9, 0.9)), buendel(straehnen([0, 13, -4.5], [0.3, 0.8, 0.5], 15, 6, 0.3), 1, 0.7)), kopf, { fein: 0.24, e: 0.08, sprung: 0.5 }),
            teil("nadel", "holz", stab([-6.4, 15.0, -3.6], [6.2, 12.4, -5.2], 0.36, 0.28), kopf, { fein: 0.16 }),
            teil("straehne", "haar", vereint(locke(f, [[-5.6, 4.6, 0.6], [-6.6, 1.6, 0.5], [-6.9, -2.0, 0.35], [-6.4, -4.8, 0.05]]), locke(f, [[1.6, 7.4, 0.4], [3.2, 5.8, 0.4], [4.2, 3.6, 0.3], [4.3, 2.2, 0.05]])), kopf, { fein: 0.2, e: 0.08, stumm: "haar" }),
            teil("brille", "gestell", brille({ g }, { R: 1.95, r: 0.15, y: -1.75, z: 9.75, x: 3.05, eckig: 1 }), kopf, { fein: 0.13, kontur: 0.65 }),
            teil("kittel", "kittel", r, rumpf), teil("kragen", "kittel", kragenrohr({ unten: -22.4, oben: -17.0, r: [11.4, 9.6], d: 0.42, kipp: 0.2, spalt: [5.0, 3.0] }), rumpf),
            teil("schal", "schal", schal, rumpf, { fein: 0.28 }), teil("schalende", "schal", beule(platte(rf, [[-7.6, -19], [-3.4, -19], [-3.0, -36], [-7.4, -36]], 1.1), (x, y, z) => 0.25 * sin(x * 2.4)), rumpf, { e: 0.12 }),
            teil("schlauch", "schlauch", vereint(...[[[7.9, -12.9, -4.5], [8.0, -13.2, -1.0], [[8.2, -16.4], [7.9, -19.4], [7.0, -21.6], [6.2, -22.9]]], [[-7.7, -11.9, -4.5], [-7.8, -12.4, -1.0], [[-7.4, -15.6], [-4.6, -19.8], [-1.6, -23.4], [0.4, -27], [0.6, -31]]]].map(([a, b, l]) => schlauch([[...a, 0.5], [...b, 0.5], ...l.map(([x, y]) => [x, y, auf(auflage, x, y)[2] + 0.25, 0.5])]))), rumpf, { fein: 0.2 }),
            teil("bruststueck", "stahl", vereint(walze([k[0], k[1], k[2] - 0.4], [k[0] + 0.1, k[1] + 0.3, k[2] + 1.0], 1.9, 0.3), walze([k[0], k[1], k[2] + 0.8], [k[0] + 0.1, k[1] + 0.3, k[2] + 1.6], 0.9, 0.2)), rumpf, { fein: 0.18 })
        ]
    },
    grund: z => { // Medicine shelf
        const l = [wand("#D8DCC8")]
        for (const y of [330, 640, 950]) { for (let x = -4; x < 850;) { const b = 40 + z() * 34, h = 80 + z() * 90, f = z.aus(["#B9C9B8", "#C9BE9A", "#AFC2C4", "#CDB08E"]), n = b * 0.26; if (z() > 0.16) l.push(fern(`M${x} ${y}v${-h}q0-12 ${b / 2 - n}-20v-20h${2 * n}v20q${b / 2 - n} 8 ${b / 2 - n} 20v${h}z`, f, { w: 4 }), form(`M${x + 6} ${y - h * 0.68}h${b - 12}v${h * 0.36}h${12 - b}z`, "#ECE6CE")); x += b + 12 } l.push(fern(`M-20 ${y}H860v20H-20z`, "#B7AF90", { w: 4 })) }
        return l
    },
    zuege: K => {
        roete(K, "#C8543A", 0.18); falten(K, { stark: 0.8, saat: 18, stirn: 0.7, wange: 0.7, glabella: 0.4, kraehen: 1 })
        nase(K, { kraft: 0.9 }); mund(K, { ecke: 0.14, schief: 0.08, rot: "#B05A50", kraft: 0.9, voll: 0.9, o: 0.65 })
        augen(K, { offen: 0.6, unten: 0.42, blick: [-0.35, 0.3], iris: "#5E7F86", falte: 0.36, traene: 0.9, neig: 0.1, wimpern: 0.6 }); brauen(K, { farbe: "#8A867E", hoch: 0.25, dicke: 0.46, wild: 0.6, bogen: 0.45, zug: 0.2 })
    },
    davor: K => { glaeser(K, { R: 1.95, y: -1.75, z: 9.75, x: 3.05, eckig: 1 }, { o: 0.18 }); const s = naehzeug(K, K.b.form("kittel"), K.rumpf); s.strich([[9.6, -24.6], [13, -24.2]], 4); s.strich([[-13.6, -21], [-12, -26], [-12.4, -31]], 3, { o: 0.7 }); s.knopf(0.6, -27.0, 0.5, "#B9B08E") }
})

person("n_moos", {
    k: [205, 180, 510, 510], haut: "#C99268", gier: 26, nick: -2, roll: -7, rumpf: 10, gegen: "#E4C07A", halsende: -13.5,
    kopf: { breit: 0.97, kiefer: 0, wangen: 0.7, voll: 0.2, hohl: 0.7, nase: 0.5, hoecker: 0.6, naselang: 0.6, nasebreit: 0.22, hals: 4.8, kehle: 0.9, alter: 0.85, lippen: 0, mundbreit: 2.8, brauen: 0.3, kinn: 0.1, augengross: 1.06 },
    ohren: false,
    stoffe: { kapuze: stoff("#7F8A58"), umhang: stoff("#77805A"), flicken: stoff("#B08A54"), gummi: stoff("#5D6B62"), dose: metall("#9AA39A", { rost: 1 }), deckel: metall("#D0A23E"), leder: stoff(F.leder), topf: metall("#8E969A", { rost: 1 }), rohr: metall("#A8744A"), matte: stoff("#B9A27A"), haar: haarstoff("#A39C90", straehnen([0, 9, 4], [0, 1, 0.4], 60, 5, 0.3), { hell: "#D4CEC2" }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 16.4, dicke: 1.08 }), m = filtermaske(), mr = raum({ gier: 4, nick: 26, roll: 5, um: [0, -6, 6], nach: [0.6, -14.6, -0.6] }), f = dick(kf, 0.5)
        return [
            teil("kapuze", "kapuze", kapuze({ weit: 0.98, vor: 5.2, spitz: 1.6, rillen: knitter(4, [0.16, 0.1, 0.2], 0.6) }), kopf, { fein: 0.3 }),
            teil("haar", "haar", vereint(haar({ g }, { oben: 0.5, seite: 0.45, hinten: 0.6, rillen: buendel(straehnen([0, 9, 4], [0, 1, 0.4], 22, 5, 0.3), 1, 0.4), ansatz: [[10, 8.6], [7.8, 8.3], [6.6, 7.4], [5.4, 5.8], [4.2, 3.6], [3.0, 1.4], [-12, 0]] }), ...[[[-3.4, 9.6, 0.5], [-4.8, 7.4, 0.5], [-5.7, 5.0, 0.36], [-5.9, 3.0, 0.04]], [[-2.4, 9.6, 0.5], [-3.6, 7.8, 0.5], [-4.6, 6.0, 0.32], [-5.0, 4.6, 0.04]], [[-1.2, 9.8, 0.5], [-1.9, 8.2, 0.46], [-3.0, 6.8, 0.3], [-3.7, 6.0, 0.04]], [[0.2, 9.8, 0.5], [0.2, 8.2, 0.44], [-0.5, 7.0, 0.28], [-1.2, 6.2, 0.04]], [[1.6, 9.8, 0.5], [2.4, 8.2, 0.46], [2.8, 6.8, 0.3], [2.5, 5.7, 0.04]], [[2.8, 9.6, 0.5], [4.2, 7.6, 0.5], [5.0, 5.6, 0.34], [5.0, 3.8, 0.04]]].map(p => locke(f, p, 0.7))), kopf, { fein: 0.18, e: 0.08, kontur: 0.75 }),
            teil("umhang", "umhang", r, rumpf), teil("kragen", "umhang", wickel([0, -18.6, -2.6], [0.08, 1, 0.3], 9.4, 2.5, { zahl: 8, tiefe: 0.8, dreh: 1.1 }), rumpf, { fein: 0.3 }),
            teil("flicken", "flicken", platte(rf, [[-13.2, -22.4], [-7.6, -21.8], [-7.2, -29], [-12.6, -29.4]], 0.24), rumpf, { e: 0.15 }),
            teil("gummi", "gummi", m.gummi, mr, { fein: 0.22 }), teil("dose", "dose", m.dose, mr, { fein: 0.18 }), teil("deckel", "deckel", m.deckel, mr, { fein: 0.16 }), teil("maskenband", "leder", vereint(schlauch([[-4, -17.8, 7.4, 0.42], [-7.3, -18.6, 6.4, 0.42], [-10.3, -17.2, 2.5, 0.42], [-11.4, -15.8, -2.4, 0.42], [-11.0, -16.2, -5, 0.42]]), schlauch([[4.4, -17.8, 7.4, 0.42], [7.3, -19.6, 6.4, 0.42], [10.3, -18.7, 2.5, 0.42], [11.4, -17.4, -2.4, 0.42], [11.0, -17.8, -5, 0.42]])), rumpf, { fein: 0.2 }),
            teil("matte", "matte", walze([-16.5, 6.6, -14], [13, 9.8, -14], 3.0, 0.5), WELT), teil("mattenband", "leder", vereint(reif([-12, 7.1, -14], [1, 0.1, 0], 3.0, 0.3, 0.6)), WELT, { fein: 0.2 }),
            teil("pfanne", "topf", vereint(walze([14.2, -5.4, -12.4], [14.0, -5.2, -11.2], 5.2, 0.4), stab([14.2, 0, -12], [15.4, 7.6, -12], 0.7, 0.6)), WELT, { fein: 0.22 }), teil("boden", "topf", reif([14.0, -5.2, -11.1], [-0.15, 0.1, 1], 3.9, 0.22), WELT, { fein: 0.18 }),
            teil("rohr", "rohr", vereint(stab([-15.8, -30, -12], [-16.6, 13.6, -13], 0.75), stab([-16.6, 13.6, -13], [-13.4, 15.8, -13], 0.75), walze([-13.4, 15.8, -13], [-11.6, 16.6, -13], 1.3, 0.2)), WELT, { fein: 0.24 })
        ]
    },
    grund: z => { // Scrap heaps under a hazy sky
        const l = [wand("#DDD1AE"), huegel(520, 90, 6, "#CDBE98", 180), huegel(690, 80, 12, "#BFAE86", 150)]
        for (const [x, y, w, r] of [[90, 560, 120, -12], [240, 640, 90, 18], [700, 600, 130, 9], [600, 700, 90, -24], [40, 760, 110, 6]]) l.push(`<g transform="translate(${x} ${y}) rotate(${r})">` + fern(`M${-w / 2} 0l${w * 0.12} -34h${w * 0.5}l${w * 0.2} 30h${w * 0.18}v34h${-w}z`, "#B09C74") + `<circle cx="${-w * 0.25}" cy="32" r="16" fill="#A08D68" stroke="#7C6B4C" stroke-width="4"/><circle cx="${w * 0.27}" cy="32" r="16" fill="#A08D68" stroke="#7C6B4C" stroke-width="4"/></g>`)
        return [...l, linie("M680 560V330l90-60M770 270v90", 9, "#A8976C"), linie("M756 360h28l-6 26h-16z", 5, "#A8976C")]
    },
    zuege: K => {
        roete(K, "#B4442C", 0.24, 1.9, true); stoppeln(K, (x, y, z) => y < -5.2 - 0.1 * abs(x) && !(abs(x) < 3 && y > -8.6 && y < -6.4) && y > -11.4 && z > 1, 420, { farbe: "#7A7268", lang: 0.36, w: 2.2 })
        falten(K, { stark: 0.95, saat: 21, stirn: 1, wange: 0.6, glabella: 0.3 }); nase(K, { kraft: 1.05 })
        mund(K, { ecke: 0.42, schief: 0.12, rot: "#9A5040", offen: 0.42 }); K.fleck([[0.62, -7.36], [1.12, -7.34], [1.1, -7.62], [0.64, -7.64]], "#3A1D1A", 1, 2)
        augen(K, { offen: 0.5, unten: 0.44, blick: [-0.4, 0.05], iris: "#7A7A3E", falte: 0.3, traene: 1, neig: -0.02 }, { offen: 0.42 }); brauen(K, { farbe: "#8E867A", hoch: 0.3, dicke: 0.62, wild: 1, zug: 0.3 }, { hoch: 0.6 })
    },
    davor: K => { const s = naehzeug(K, K.b.form("flicken"), K.rumpf); for (const p of [[[-12.8, -22.8], [-7.9, -22.2]], [[-12.8, -22.8], [-12.4, -29]], [[-7.9, -22.2], [-7.5, -29]]]) s.naht(p, { farbe: F.tinte, w: 3, je: 9 }); const k = naehzeug(K, K.b.form("kapuze"), K.kopf); k.naht([[-7.8, 6.6], [-5.6, 10.6], [-2.4, 13]], { farbe: "#D9D2A8" }) }
})

person("n_stille", {
    k: [160, 180, 520, 520], gier: 6, nick: 6, roll: 2, rumpf: -8, gegen: "#C9B6DC", halsende: -17,
    kopf: { breit: 0.94, kiefer: -0.02, wangen: 0.4, voll: 0.2, nase: 0, nasebreit: 0.1, hals: 4.6, kehle: 0, alter: 0.25, lippen: 0.2, brauen: 0.1, augengross: 1.3 },
    ohren: false,
    stoffe: { haut: hautstoff("#A87350", { hell: "#D3A27C" }), kapuze: stoff("#6B647C"), umhang: stoff("#6B647C"), tuch: stoff("#A85A4A", { strich: ringfeld([0, -7, 0], [0, 1, 0.2], 8, 30, 0.8), strichab: 0.6 }), stirn: stoff("#C9A86A", { strich: strichfeld(0.25, 1, 0, 0.5), strichab: 0.6 }), futter: stoff("#8E7A54"), leder: stoff("#7A5A3E"), glasa: metall("#8FB65A", { glanz: 0.2 }), glasb: metall("#D9883C", { glanz: 0.2 }), glasc: metall("#6FA8C4", { glanz: 0.2 }), kork: stoff("#C9A673", { strich: null }), muenze: metall("#D3A24A") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 15.6, dicke: 1.04 }), masse = gemerkt(weich(2.6, kf, ei([0, -6.6, 2.6], [6.0, 6.6, 7.0])), [0, -4, 1, 11, 16, 12])
        const falt = (x, y, z) => 0.2 * sin((y + 0.16 * x + 0.06 * x * x * 0.4) * 1.45 + 1.4 * sin(x * 0.45 + 1)) ** 3 * klemm((-2.6 - y) * 0.6)
        const flasche = (x, y, farbe, i) => { const p = auf(rf, x, y), z = p[2] + 1.0; return [teil("flasche" + i, farbe, weich(0.3, walze([x, y - 3.4, z], [x + 0.2, y, z], 0.95, 0.35), walze([x + 0.2, y, z], [x + 0.25, y + 1.1, z], 0.5, 0.1)), rumpf, { fein: 0.16 }), teil("kork" + i, "kork", walze([x + 0.25, y + 1.0, z], [x + 0.3, y + 1.8, z], 0.46, 0.12), rumpf, { fein: 0.14 })] }
        return [
            teil("kapuze", "kapuze", kapuze({ weit: 0.98, vor: 6.5, spitz: 2.6, rillen: knitter(9, [0.17, 0.09, 0.2], 0.8) }), kopf, { fein: 0.3 }),
            teil("stirntuch", "stirn", beule(riemen(kf, [0, 7.6, 6], [0, 0.97, -0.24], 2.3, 0.5), (x, y, z) => 0.07 * sin(y * 4.2 + x * 0.9 + sin(x * 0.7) * 1.6)), kopf, { fein: 0.22, e: 0.1 }),
            teil("tuch", "tuch", schnitt(0.25, (x, y, z) => { const a = masse(x, y, z) - 0.45; return a > 1.2 ? a - 0.5 : a - falt(x, y, z) }, (x, y, z) => (y + 1.75 - 0.34 * glocke(x, 1.6) * 1.6 + 0.02 * x * x) * 0.9, (x, y, z) => -1.5 - z), kopf, { fein: 0.24 }),
            teil("tuchsaum", "tuch", schnitt(0.1, dick(masse, 0.75), (x, y, z) => abs(y + 2.15 - 0.34 * glocke(x, 1.6) * 1.6 + 0.02 * x * x) - 0.34, (x, y, z) => -1.5 - z), kopf, { fein: 0.2, e: 0.1 }),
            teil("umhang", "umhang", r, rumpf), teil("wickel", "tuch", wickel([0, -17.4, -2.0], [0.12, 1, 0.34], 7.4, 2.6, { zahl: 7, tiefe: 0.7, dreh: 1.3 }), rumpf, { fein: 0.3 }),
            teil("futter", "futter", platte(rf, [[2.0, -18], [11.6, -21.4], [9.2, -36], [0.4, -36]], 0.4), rumpf, { e: 0.15 }), teil("schlaufe", "leder", platte(rf, [[1.4, -25.8], [10.6, -26.4], [10.4, -27.6], [1.2, -27.0]], 2.0), rumpf, { e: 0.15 }),
            flasche(3.4, -24.2, "glasa", 1), flasche(6.0, -24.4, "glasb", 2), flasche(8.6, -24.8, "glasc", 3),
            teil("schluessel", "muenze", (() => { const [x, y, z] = auf(rf, -5.0, -23.6), v = z + 0.7; return vereint(reif([x, y, v], [0.1, 0, 1], 1.0, 0.28), stab([x, y - 1.2, v], [x + 0.3, y - 5.2, v + 0.3], 0.3), quader([x + 0.95, y - 4.7, v + 0.3], [0.7, 0.24, 0.2], 0.08), quader([x + 0.8, y - 3.8, v + 0.25], [0.55, 0.24, 0.2], 0.08)) })(), rumpf, { fein: 0.15 })
        ]
    },
    grund: z => { // Warehouse aisle with crates, a sliver of light
        const l = [wand("#C2BBC8"), form("M330-30H560L640 1070H250Z", "#DAD2D4")]
        for (const [x, y, b, h] of [[-30, 300, 210, 190], [-30, 498, 250, 230], [-30, 736, 230, 330], [640, 250, 230, 170], [600, 428, 270, 260], [630, 696, 230, 370]]) l.push(fern(`M${x} ${y}h${b}v${h}h${-b}z`, "#A79FAE", { w: 5 }), linie(`M${x + 14} ${y + 16}h${b - 28}v${h - 32}h${28 - b}zM${x + 14} ${y + 16}l${b - 28} ${h - 32}`, 4, "#857C90"))
        return [...l, linie("M-20 180H860M120 180V300M730 180V250", 7, "#978EA0")]
    },
    zuege: K => {
        falten(K, { stark: 0.2, saat: 23, stirn: 0, mund: 0, kraehen: 0.8 })
        augen(K, { offen: 0.66, unten: 0.42, blick: [0, 0], iris: "#8FB59A", falte: 0.4, traene: 0.3, neig: 0.2, wimpern: 0.7, lid: 1.35 }); brauen(K, { farbe: "#33231C", hoch: -0.1, dicke: 0.56, wild: 0.25, bogen: 0.4, zug: -0.25 })
        K.strich([[0.1, 4.6], [-0.05, 3.9], [0.05, 3.1]], 5, { farbe: "#3D5F6B", an: 0.6, ab: 0.6 }); for (const y of [4.95, 2.75]) K.fleck([[-0.18, y], [0, y + 0.2], [0.18, y], [0, y - 0.2]], "#3D5F6B", 0.95, 3)
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("tuchsaum"), K.kopf); for (let i = -7; i <= 7; i++) { const x = i * 0.86, y = -2.1 - 0.02 * x * x + 0.5 * glocke(x, 1.6); s.fleck([[x - 0.17, y], [x, y + 0.2], [x + 0.17, y], [x, y - 0.2]], "#E9C98A", 0.95, 2) }
        const u = naehzeug(K, K.b.form("umhang"), K.rumpf); u.strich([[-6.4, -20.4], [-5.6, -21.6], [-5.1, -22.8]], 4); u.strich([[-3.4, -20.4], [-4.4, -21.6], [-4.9, -22.8]], 4)
    }
})

person("n_varga", {
    k: [150, 170, 540, 540], haut: "#B97F58", gier: -22, nick: -4, roll: -5, rumpf: -4, gegen: "#EFC98A", halsende: -20,
    kopf: { breit: 0.98, kiefer: 0.02, wangen: 0.75, voll: 0.45, nase: 0.2, hoecker: 0.5, naselang: 0.2, nasebreit: 0.12, hals: 5.0, kehle: 0, alter: 0.62, lippen: 0.6, mundbreit: 2.6, brauen: 0, augengross: 1.16, kinn: 0.1 },
    stoffe: { haar: haarstoff("#4C3C3E", straehnen([0, 12, -5], [0, 0.8, -0.6], 84, 3, 0.1), { hell: "#8A7274" }), weiss: haarstoff("#C9C2B8", straehnen([0, 12, -5], [0, 0.8, -0.6], 84, 3, 0.1), { hell: "#EDE8DC", dunkel: "#8D8780" }), knoten: haarstoff("#4C3C3E", straehnen([0, 13, -5], [0.5, 0.7, 0.4], 46, 6, 0.35), { hell: "#8A7274" }), pelz: stoff("#B08B62", { strich: null, kreuz: null, hell: "#D3B287" }), mantel: stoff("#8E3F3E"), gold: metall("#DDA83C"), stein: metall("#3F9A86", { glanz: 0.2 }), rubin: metall("#C23A3A", { glanz: 0.2 }), aermel: stoff("#8E3F3E") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r } = leib({ breit: 18, dicke: 1.1 }), feld = straehnen([0, 12, -5], [0, 0.8, -0.6], 28, 3, 0.1)
        const ansatz = [[10, 7.4], [7.8, 7.2], [6.2, 5.6], [5.0, 3.4], [3.8, 1.2], [3.0, -1.0], [1.8, -1.2], [0.9, 0.8], [-0.4, 2.2], [-2.6, 1.8], [-3.4, -3.0], [-5, -6.0], [-12, -7]], h = haar({ g }, { oben: 1.9, seite: 0.9, hinten: 1.6, rillen: buendel(feld, 1, 0.55), k: 0.4, ansatz })
        const keil = (x, y, z) => { const a = atan2(x - 0.4, z + 5) ; return (abs(a - 0.2) - 0.13) * 6 }, handr = raum({ gier: 6, nick: -4, roll: 38, um: [0, 0, 0], nach: [8.0, -25.6, 13.4] }), H = hand({ s: -1, spreiz: 0.1, beuge: [0.3, 1.0], daumen: [[-3.0, -1.0, -0.4], [-4.8, 1.6, -1.4], [-4.4, 4.0, -3.0]] }), rausch = knitter(6, [0.4, 0.4, 0.4], 0.9)
        return [
            teil("haar", "haar", schnitt(0.05, h, (x, y, z) => -keil(x, y, z)), kopf, { fein: 0.24, stumm: "haar" }), teil("strich", "weiss", schnitt(0.05, h, keil), kopf, { fein: 0.24, stumm: "haar" }),
            teil("knoten", "knoten", beule(weich(0.9, ei([0.4, 14.0, -4.4], [5.0, 4.0, 4.6]), ei([0.2, 16.6, -4.6], [3.4, 2.8, 3.2])), buendel(straehnen([0, 13, -5], [0.5, 0.7, 0.4], 17, 6, 0.35), 1, 0.9)), kopf, { fein: 0.26, e: 0.08, sprung: 0.5 }),
            teil("haarnadel", "gold", vereint(stab([-7.4, 16.6, -3], [7.2, 12.6, -4.6], 0.32), stab([-5.6, 13.0, -2.4], [6.6, 17.2, -4.8], 0.32), kugel(-7.6, 16.7, -3, 0.85), kugel(7.0, 17.3, -4.8, 0.85)), kopf, { fein: 0.16 }),
            teil("ohrring", "gold", spiegel(vereint(reif([7.7, -5.2, -0.2], [0.4, 0.1, 1], 0.9, 0.2), stab([7.8, -6.2, -0.1], [7.9, -9.6, 0.1], 0.16), ei([7.9, -9.8, 0.1], [0.7, 1.0, 0.7]))), kopf, { fein: 0.14 }),
            teil("mantel", "mantel", r, rumpf),
            teil("pelz", "pelz", beule(weich(1.4, reif([0, -17.8, -3.0], [0, 1, 0.42], 9.8, 3.9), stab([-6.4, -21.4, 4.6], [-2.6, -33, 6.6], 3.6, 3.4), stab([6.4, -21.4, 4.6], [3.4, -33, 6.6], 3.6, 3.4)), (x, y, z) => rausch(x, y, z) + 0.35 * sin(x * 1.9 + z) * sin(y * 1.7)), rumpf, { fein: 0.32, e: 0.12 }),
            teil("kette", "gold", kette([[-5.4, -15.6, 4.6], [-3.6, -18.2, 6.8], [0, -20.2, 8.0], [3.6, -18.2, 6.8], [5.4, -15.6, 4.6]], 0.62, 0.2), rumpf, { fein: 0.15 }), teil("anhaenger", "stein", ei([0, -21.6, 8.6], [0.95, 1.3, 0.7]), rumpf, { fein: 0.16 }),
            teil("hand", "haut", H.form, handr, { fein: 0.22, sprung: 0.35 }), teil("ringe", "gold", vereint(H.ring(0), H.ring(1), H.ring(2, 0.24, 0.42)), handr, { fein: 0.12 }), teil("ringstein", "rubin", H.stein(2, 0.5), handr, { fein: 0.12 }), teil("ringstein2", "stein", H.stein(0, 0.4), handr, { fein: 0.12 }),
            teil("aermel", "aermel", stab([0, -8.4, -0.3], [0, -22, -1], 3.5, 4.4), handr), teil("aermelpelz", "pelz", beule(reif([0, -7.6, -0.3], [0, 1, 0], 2.6, 1.3), rausch), handr, { fein: 0.26, e: 0.12 })
        ]
    },
    grund: z => { // The guild's counting house: heavy chains in front of a light wall
        const l = [wand("#E2C98F"), fern("M-20 700H860V1070H-20Z", "#D0B274", { w: 5 })]
        for (const x of [90, 730]) for (let y = -30, i = 0; y < 700; y += 74, i++) l.push(i % 2 ? linie(`M${x} ${y}v74`, 20, "#A98748") + linie(`M${x} ${y}v74`, 9, "#C9A85E") : linie(`M${x - 24} ${y + 14}q0-26 24-26t24 26v42q0 26-24 26t-24-26z`, 20, "#A98748") + linie(`M${x - 24} ${y + 14}q0-26 24-26t24 26v42q0 26-24 26t-24-26z`, 9, "#C9A85E"))
        return l
    },
    zuege: K => {
        roete(K, "#B4442C", 0.22); falten(K, { stark: 0.6, saat: 25, stirn: 0.4, kraehen: 1, mund: 0.9 })
        nase(K, { kraft: 0.95 }); mund(K, { ecke: 0.12, schief: -0.16, rot: "#A3303A", kraft: 1.05, o: 0.8 })
        augen(K, { offen: 0.5, unten: 0.38, blick: [-0.1, -0.1], iris: "#6B4A22", falte: 0.42, traene: 0.6, neig: 0.18, wimpern: 0.9, lid: 1.3 }); brauen(K, { farbe: "#33231F", hoch: 0.35, dicke: 0.46, wild: 0.15, bogen: 0.55 }, { hoch: 0.6 })
        K.fleck([[2.9, -5.6], [3.05, -5.42], [3.2, -5.6], [3.05, -5.77]], "#4A2418", 0.9, 3)
    },
    davor: K => { fell(K, "pelz", 520, (x, y, z) => [x * 0.18 + sin(y) * 0.4, -1.2], { hell: "#E6CC9E", dunkel: "#5A3E2A", lang: 1.2 }) }
})

person("n_hedwig", {
    k: [130, 175, 550, 550], haut: "#DFA880", gier: -14, nick: 2, roll: 5, rumpf: 6, gegen: "#D5DDBE", halsende: -21,
    kopf: { breit: 1.02, kiefer: -0.09, wangen: 0.5, voll: 1.3, nase: -0.45, nasebreit: -0.04, naselang: -0.3, stups: 0.7, hals: 4.7, kehle: 0, alter: 0.52, lippen: 0.55, mundbreit: 2.5, brauen: -0.35, kinn: -0.35, augengross: 1.24 },
    stoffe: { haar: haarstoff("#A9854E", straehnen([0, 11.5, 2], [0, 1, 0.1], 84, 5, 0.12), { hell: "#D9BC84" }), zopf: haarstoff("#A9854E", strichfeld(0.7, 0.5, 0.7, 0.42), { hell: "#D9BC84" }), latz: stoff("#5E7C94", { strich: strichfeld(0.5, 0.6, 0.2, 0.42), kreuz: strichfeld(-0.6, 0.5, 0.2, 0.42), strichab: 0.6, kreuzab: 0.45, w: [0.7, 2.2] }), hemd: stoff("#C96A4A"), kragen: stoff("#D98A66"), knopf: metall("#D3A24A"), ziegel: stoff("#B5522A") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 18.2, dicke: 1.14, brust: 9 }), h = haar({ g }, { oben: 1.1, seite: 0.7, hinten: 1.3, rillen: buendel(straehnen([0, 11.5, 2], [0, 1, 0.1], 28, 5, 0.12), 1, 0.45), k: 0.4, neig: 0.05, ansatz: [[10, 7.0], [7.8, 6.8], [6.2, 5.4], [5.0, 3.2], [3.8, 1.0], [3.0, -1.4], [1.8, -1.6], [0.9, 0.6], [-0.4, 2.0], [-2.6, 1.6], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]] })
        const kranz = Array.from({ length: 17 }, (_, i) => { const a = (-162 + i * 324 / 16) * PI / 180, u = sin(a), v = cos(a); return [u * 7.3, 9.2 + 1.3 * v, -1.6 + v * 8.3] }), brust = gemerkt((x, y, z) => rf(x, y, z) - 0.4, [0, -28, 2, 16, 12, 12], 0.35)
        return [
            teil("haar", "haar", h, kopf, { fein: 0.26 }), teil("zopf", "zopf", geflecht(kranz, 1.75, { aussen: ([x, y, z]) => [x * 0.7, 5.5, (z + 1.6) * 0.7] }), kopf, { fein: 0.24, sprung: 0.4 }),
            teil("straehne", "haar", vereint(locke(dick(kf, 0.4), [[5.0, 7.0, 0.4], [6.0, 4.4, 0.4], [6.8, 1.6, 0.4], [6.9, -1.6, 0.3], [6.5, -3.8, 0.05]]), locke(dick(kf, 0.4), [[-2.4, 6.6, 0.4], [-4.4, 5.2, 0.4], [-5.8, 2.6, 0.3], [-6.1, 0.6, 0.05]])), kopf, { fein: 0.18, e: 0.08 }),
            teil("hemd", "hemd", r, rumpf), teil("kragen", "kragen", kragenrohr({ unten: -20.6, oben: -14.8, r: [10.0, 7.6], d: 0.4, kipp: 0.36, spalt: [4.4, 1.6] }), rumpf),
            teil("latz", "latz", platte(rf, [[-6.6, -23.4], [6.6, -23.4], [8.2, -36], [-8.2, -36]], 0.4), rumpf, { e: 0.15 }), teil("tasche", "latz", platte(brust, [[-4.4, -25.4], [4.0, -25.4], [4.2, -36], [-4.6, -36]], 0.75), rumpf, { e: 0.12 }),
            teil("traeger", "latz", vereint(riemen(rf, [-6.6, -22, 0], [0.98, 0.16, 0], 1.25, 0.5), riemen(rf, [6.6, -22, 0], [0.98, -0.16, 0], 1.25, 0.5)), rumpf, { e: 0.15 })
        ]
    },
    grund: z => { // Brick houses behind a field
        const l = [wand("#DCDFC2")], haus = (x, y, b, h) => fern(`M${x} ${y}v${-h}l${b / 2} ${-b * 0.42} ${b / 2} ${b * 0.42}v${h}z`, "#D3A585") + fern(`M${x - 12} ${y - h + 8}l${b / 2 + 12} ${-b * 0.46} ${b / 2 + 12} ${b * 0.46}`, "none", { w: 9 }) + form(`M${x + b * 0.2} ${y - h * 0.62}h${b * 0.18}v${h * 0.3}h${-b * 0.18}zM${x + b * 0.6} ${y - h * 0.62}h${b * 0.18}v${h * 0.3}h${-b * 0.18}z`, "#A97C62")
        l.push(linie("M96 372q-20-50 10-84t-6-90q-18-40 14-80", 14, "#C9CCB0"), fern("M84 470V372h26v98z", "#C08E70"), haus(20, 610, 170, 150), haus(640, 620, 200, 190), haus(560, 620, 96, 90), huegel(606, 14, 3, "#C5C789"))
        for (let i = 0; i < 9; i++) l.push(linie(`M${-40 + i * 60} 1060Q${150 + i * 34} 760 ${300 + i * 26} 624`, 5, "#A5A766"))
        return [...l, ...Array.from({ length: 34 }, () => { const x = z() * 860, y = 700 + z() * 180; return linie(`M${x} ${y}q${z.um(6)} -26 ${z.um(12)} -50`, 5, "#B0A356") })]
    },
    zuege: K => {
        roete(K, "#CC5236", 0.28, 2.1, true); falten(K, { stark: 0.55, saat: 27, stirn: 0.7, kraehen: 1.6, mund: 0.9 })
        const z = zufall(4); for (let i = 0; i < 26; i++) { const x = z.um(5), y = -1.6 - z() * 2.6, r = 0.07 + z() * 0.07; if (hypot(abs(x) - 3.2, y) > 1.7) K.fleck([[x - r, y], [x, y + r], [x + r, y], [x, y - r]], "#A9552F", 0.6, 3) }
        nase(K, { kraft: 0.9 }); mund(K, { ecke: 0.34, schief: 0.06, rot: "#B8503F", kraft: 0.95, o: 0.7 })
        augen(K, { offen: 0.56, unten: 0.44, blick: [0.2, 0], iris: "#4F7A9A", falte: 0.34, traene: 0.6, neig: 0.08, wimpern: 0.7, lid: 1.1 }); brauen(K, { farbe: "#8E6C3C", hoch: 0.3, dicke: 0.4, wild: 0.3, bogen: 0.5 }, { hoch: 0.15 })
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("latz"), K.rumpf); s.naht([[-6.0, -24.1], [6.0, -24.1]]); s.knopf(-6.0, -24.6, 0.72, "#D3A24A"); s.knopf(6.0, -24.6, 0.72, "#D3A24A")
        const t = naehzeug(K, K.b.form("tasche"), K.rumpf); t.naht([[-4.0, -26.2], [3.7, -26.2]]); const h = naehzeug(K, K.b.form("hemd"), K.rumpf)
        // Three ears of grain in the breast pocket
        const [ax, ay] = t.P(-1.6, -25.5), korn1 = (x, y, w, f) => `<path d="M0 0Q12 -14 0 -34Q-12 -14 0 0Z" transform="translate(${x} ${y}) rotate(${w})" fill="${f}" stroke="${F.tinte}" stroke-width="${3.2 * K.dk}" stroke-linejoin="round"/>`
        const aehre = (dx, w, l) => { let g = linie(`M0 4Q${-w * 0.2} ${-l * 0.3} 0 ${-l * 0.45}`, 9 * K.dk) + linie(`M0 4Q${-w * 0.2} ${-l * 0.3} 0 ${-l * 0.45}`, 4.4, "#D9B45A"); const n = 5; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = -l * 0.42 - i * 15 - (s > 0 ? 7 : 0); g += linie(`M${s * 9} ${y - 24}q${s * 7} -16 ${s * 10} -34`, 2 * K.dk, "#8E6A2C") + korn1(s * 3, y, s * 26, s > 0 ? "#D3A03A" : "#EBC868") } const y = -l * 0.42 - n * 15; return `<g transform="translate(${(ax + dx).toFixed(1)} ${ay.toFixed(1)}) rotate(${w})">${g}${linie(`M0 ${y - 28}v-32`, 2 * K.dk, "#8E6A2C")}${korn1(0, y, 0, "#EBC868")}</g>` }
        h.knopf(0, -22.4, 0.4, "#F0DDB8"); K.dazu(aehre(-22, -24, 96), aehre(26, 17, 88), aehre(2, -3, 124))
        for (const x of [-15, -12.4, 12.4, 15]) h.strich([[x, -19.4], [x * 1.01, -35]], 3, { farbe: "#8E3E2C", o: 0.7 }); for (const y of [-22.4, -25.2]) { h.strich([[-16.6, y - 0.4], [-9.4, y]], 3, { farbe: "#8E3E2C", o: 0.7 }); h.strich([[9.4, y], [16.6, y - 0.4]], 3, { farbe: "#8E3E2C", o: 0.7 }) }
    }
})

person("n_lucian", {
    k: [200, 190, 540, 540], haut: "#D9B394", gier: -24, nick: 6, roll: 2, rumpf: -8, gegen: "#8FB8BC", halsende: -20, ohren: false,
    kopf: { breit: 0.88, kiefer: -0.08, wangen: 0.85, voll: 0, hohl: 1.1, nase: 0.25, hoecker: 0.35, naselang: 0.5, nasebreit: -0.04, hals: 4.2, kehle: 1.1, alter: 0.8, lippen: -0.2, mundbreit: 2.4, brauen: 0.35, kinn: -0.2, kinnlang: 0.6, augengross: 1.08, stirn: 0.03 },
    stoffe: { haar: haarstoff("#C6BDA6", straehnen([0, 9, -4], [0, 1, -0.2], 76, 4, 0.18), { hell: "#ECE5D2", dunkel: "#8F8772", tief: "#5E584C" }), robe: stoff("#3F7476", { hell: "#79A9A6" }), futter: stoff("#C9A95E"), holz: stoff("#8E6238"), messing: metall("#C99A3E"), licht: stoff("#FFE9A0", { strich: null, kreuz: null, schatten: 0, tiefab: 0, hell: "#FFF8DC", licht: 0.5, korn: 0.2, gegen: 0 }), kordel: stoff("#D9C08A", { strich: strichfeld(0.4, 1, 0, 0.5), strichab: 1.2, kreuz: null }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r } = leib({ breit: 15.4, dicke: 1.04 }), f = dick(kf, 0.5), lx = -14.2, lz = 3, ly = -1.5
        const glas = walze([lx, ly - 3.4, lz], [lx, ly + 3.4, lz], 2.7, 0.5), draht = [0, 60, 120, 180, 240, 300].map(w => { const a = (w + 15) * PI / 180; return stab([lx + 3 * sin(a), ly - 3.8, lz + 3 * cos(a)], [lx + 3 * sin(a), ly + 3.8, lz + 3 * cos(a)], 0.2) })
        return [
            teil("haar", "haar", schnitt(0.3, haar({ g }, { oben: 0.7, seite: 0.9, hinten: 1.6, rillen: buendel(straehnen([0, 9, -4], [0, 1, -0.2], 25, 4, 0.18), 1, 0.7), k: 0.4, ansatz: [[10, 14], [4.6, 13], [4.0, 5.0], [3.2, 1.0], [2.4, -3.0], [1.4, -4.6], [0, -5.2], [-3, -8], [-12, -11]] }), (x, y, z) => (y - 6.2 + 0.35 * z) * 0.8), kopf, { fein: 0.26, stumm: "haar" }),
            teil("straehne", "haar", vereint(...[1, -1].flatMap(s => [schlauch([[s * 5.6, 5.6, -1.6, 1.2], [s * 6.1, 2.6, -0.4, 1.6], [s * 6.2, -1, -0.6, 1.8], [s * 6.2, -6, -1.8, 1.8], [s * 6.6, -12, -1.4, 1.5], [s * 7.2, -16, -0.8, 0.3]]), schlauch([[s * 6.2, 6.0, -1.4, 0.7], [s * 7.3, 1.0, -1.0, 1.0], [s * 7.4, -5, -0.6, 1.0], [s * 7.0, -10.4, 0.4, 0.8], [s * 7.6, -14.4, 1.4, 0.06]]), schlauch([[s * 6.0, 6.2, -4, 0.8], [s * 7.6, 0, -4, 1.2], [s * 7.8, -7, -3.4, 1.2], [s * 7.8, -13, -2.4, 0.9], [s * 8.4, -16.6, -1.4, 0.06]]), schlauch([[s * 5.9, 5.2, 2.2, 0.35], [s * 6.5, 2.0, 2.6, 0.5], [s * 6.7, -3.4, 2.2, 0.45], [s * 6.3, -7.6, 2.6, 0.05]])])), kopf, { fein: 0.24, e: 0.08, stumm: "haar" }),
            teil("robe", "robe", r, rumpf), teil("kragen", "robe", kragenrohr({ unten: -21.6, oben: -10.6, r: [9.2, 9.6], d: 0.5, kipp: 0.62, spalt: [1.4, 5.6] }), rumpf), teil("futter", "futter", kragenrohr({ unten: -21.2, oben: -11.1, r: [8.2, 8.6], d: 0.4, kipp: 0.62, spalt: [1.0, 4.6] }), rumpf),
            teil("kordel", "kordel", vereint(schlauch([[-6.0, -21.0, 6.6, 0.5], [-2.2, -23.4, 8.2, 0.5], [2.4, -23.2, 8.2, 0.5], [6.0, -21.0, 6.6, 0.5]]), schlauch([[0.2, -23.6, 8.4, 0.5], [0.4, -28, 8.6, 0.5]]), kugel(0.1, -23.5, 8.6, 0.9)), rumpf, { fein: 0.18 }),
            teil("stab", "holz", stab([-18.4, -32, 2.4], [-17.8, 15.0, 1.4], 0.85, 0.75), WELT, { fein: 0.22 }),
            teil("haken", "messing", vereint(schlauch([[-17.8, 13.4, 1.4, 0.45], [-17.6, 16.2, 1.6, 0.42], [-15.6, 16.9, 2.2, 0.4], [-14.2, 14.8, 2.8, 0.38], [-14.2, 12.4, 3.0, 0.36]]), walze([-18.1, 11.8, 1.5], [-18.0, 13.6, 1.4], 1.15, 0.2)), WELT, { fein: 0.18 }),
            teil("leuchtehenkel", "messing", vereint(reif([lx, 10.2, lz], [0.1, 0, 1], 1.9, 0.24), stab([lx, 8.4, lz], [lx, 6.6, lz], 0.4)), WELT, { fein: 0.16 }),
            teil("leuchtehut", "messing", schnitt(0.15, ei([lx, ly + 4.0, lz], [4.1, 4.6, 4.1]), halb([lx, ly + 4.0, lz], [0, -1, 0])), WELT, { fein: 0.2 }), teil("leuchteboden", "messing", vereint(walze([lx, ly - 5.2, lz], [lx, ly - 3.6, lz], 3.5, 0.35), walze([lx, ly - 5.9, lz], [lx, ly - 5.1, lz], 2.6, 0.25), ...draht), WELT, { fein: 0.18 }),
            teil("leuchte", "licht", glas, WELT, { fein: 0.22, schatten: false })
        ]
    },
    grund: z => { // Lamp hall: row of arches, circle of light from the lantern
        const l = [wand("#A9C2BC")]
        for (const x of [300, 540, 780]) l.push(fern(`M${x} 1070V420q0-120 95-120t95 120V1070z`, "#94B1AC", { w: 5 }), linie(`M${x + 95} 300v60`, 4, "#6F918D"), fern(`M${x + 80} 360h30l8 46h-46z`, "#E6D79A", { w: 4 }))
        return [...l, `<circle cx="108" cy="470" r="330" fill="#CFD3AE"/><circle cx="108" cy="470" r="232" fill="#E6DDA6"/><circle cx="108" cy="470" r="150" fill="#F7EBB2"/>`, linie(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI + 0.1; return `M${(108 + cos(a) * 176).toFixed(1)} ${(470 + sin(a) * 176).toFixed(1)}L${(108 + cos(a) * 214).toFixed(1)} ${(470 + sin(a) * 214).toFixed(1)}` }).join(""), 5, "#D3B35E")]
    },
    zuege: K => {
        roete(K, "#B9604A", 0.14, 1.5); falten(K, { stark: 0.8, saat: 29, stirn: 1.2, wange: 0.4, glabella: 0.8 })
        nase(K, { kraft: 1 }); mund(K, { ecke: -0.02, schief: 0.06, rot: "#A5695C", kraft: 0.95, voll: 0.7 })
        augen(K, { offen: 0.54, unten: 0.42, blick: [-0.55, 0], iris: "#5E8E96", falte: 0.4, traene: 1, neig: -0.04 }); brauen(K, { farbe: "#A2977E", hoch: 0.15, dicke: 0.56, wild: 0.7, zug: 0.35 })
        for (const s of [-1, 1]) K.strich([[s * 5.7, 6.6], [s * 6.0, 5.2], [s * 5.7, 3.8]], 2.6, { o: 0.55 })
    },
    davor: K => {
        const [x, y] = K.W(WELT, [-14.2, -2.2, 3]), s = K.b.s; K.dazu(form(`M${x} ${y + s * 1.9}q${-s * 1.15} ${-s * 0.5} ${-s * 0.6} ${-s * 1.7}q${s * 0.5} ${-s * 0.8} ${s * 0.6} ${-s * 2.1}q${s * 1.2} ${s * 1.2} ${s * 0.75} ${s * 2.4}q${-s * 0.2} ${s} ${-s * 0.75} ${s * 1.4}z`, "#F0A23C"), form(`M${x} ${y + s * 1.7}q${-s * 0.6} ${-s * 0.4} ${-s * 0.15} ${-s * 1.3}q${s * 0.7} ${s * 0.5} ${s * 0.15} ${s * 1.3}z`, "#FFF6D2"))
        const r = naehzeug(K, K.b.form("robe"), K.rumpf); r.strich([[-9.8, -19.8], [-11.6, -24], [-11.8, -31]], 3, { o: 0.7 }); r.naht([[8.4, -21.6], [8.8, -34]], { farbe: "#D9C08A" })
    }
})

person("n_oberst", {
    k: [130, 130, 580, 580], haut: "#D8A886", gier: -10, nick: -1, roll: 0, rumpf: -4, gegen: "#A9BCC4", halsende: -19,
    kopf: { breit: 1.0, kiefer: 0.08, kinn: 0.5, wangen: 0.55, voll: 0.2, hohl: 0.4, brauen: 0.4, nase: 0.15, hoecker: 0.5, naselang: 0.25, nasebreit: 0.02, hals: 5.8, kehle: 0.4, alter: 0.85, lippen: -0.3, mundbreit: 2.4, augengross: 1.06 },
    stoffe: { muetze: stoff("#77858B"), band: stoff("#9C3F30"), schirm: metall("#4C5358", { glanz: 0.3, hell: "#7D878B", licht: 0.8, gegen: 0 }), abzeichen: stoff("#E4E2D2", { strich: null, kreuz: null }), gold: metall("#D3A24A"), haar: haarstoff("#A7A49B", straehnen([0, 9, 0], [0, 1, 0], 80, 4, 0.12), { hell: "#D9D6CA" }), bart: haarstoff("#A7A49B", STRAHL(6, 80), { hell: "#DAD7CC" }), rock: stoff("#7E8D92"), kragen: stoff("#66757A"), spiegel: stoff("#A8432F"), schulter: stoff("#66757A"), leder: stoff(F.leder), ordena: stoff("#C9A23C", { strich: null }), ordenb: stoff("#A8432F", { strich: null }), ordenc: stoff("#4C7A8E", { strich: null }), stern: metall("#D9D3BC") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 18.6, dicke: 1.1, brust: 9 }), rund = (f, z = 1.19) => gestreckt(f, [1, 1, z], [0, 0, -1.2])
        const kopfband = rund(walze([0, 4.3, -1.2], [0, 8.2, -1.2], 8.4, 0.35)), teller = weich(1.0, gedreht(rund(ei([0, 11.6, -1.2], [11.0, 1.7, 10.4])), [-10, 0, 0], [0, 9, -8]), rund(weich(1.5, walze([0, 7.6, -1.2], [0, 10.4, -1.2], 8.5, 0.5), ei([0, 10.4, 2.4], [7.0, 4.2, 6.0]))))
        const orden = (x, y, farbe, n) => teil("orden" + n, farbe, platte(rf, [[x, y], [x + 2.3, y], [x + 2.3, y - 1.4], [x, y - 1.4]], 0.5, { rund: 0.06 }), rumpf, { fein: 0.18, e: 0.12, kontur: 0.75 }), st = auf(rf, 7.4, -25.6)
        return [
            teil("haar", "haar", haar({ g }, { oben: 0.7, seite: 0.55, hinten: 0.8, rillen: buendel(straehnen([0, 9, 0], [0, 1, 0], 27, 4, 0.12), 1, 0.4), ansatz: [[10, 12], [5.4, 9], [4.8, 3.4], [3.9, 0.8], [3.2, -2.2], [1.9, -2.6], [0.9, 0.2], [-0.4, 1.8], [-2.6, 1.4], [-3.4, -2.6], [-5, -5.6], [-12, -6.4]] }), kopf, { fein: 0.24 }),
            teil("schnauz", "bart", spiegel(schlauch([[0.2, -6.1, 10.0, 0.5], [1.3, -6.35, 9.6, 0.68], [2.5, -7.0, 8.8, 0.6], [3.5, -7.6, 8.1, 0.36], [4.4, -7.2, 7.4, 0.06]])), kopf, { fein: 0.18, e: 0.08, innen: 0.6 }),
            teil("kopfband", "band", kopfband, kopf, { fein: 0.22 }), teil("teller", "muetze", teller, kopf, { fein: 0.26 }), teil("paspel", "gold", gedreht(rund(reif([0, 11.6, -1.2], [0, 1, 0], 10.9, 0.26)), [-10, 0, 0], [0, 9, -8]), kopf, { fein: 0.2, kontur: 0.7 }), teil("abzeichen", "abzeichen", platte(teller, [[-1.8, 11.4], [1.8, 11.4], [1.8, 9.2], [1.1, 7.9], [0, 7.1], [-1.1, 7.9], [-1.8, 9.2]], 0.4, { rund: 0.06 }), kopf, { fein: 0.16, e: 0.1 }), teil("abzeichenbalken", "band", platte(teller, [[-1.6, 10.3], [1.6, 10.3], [1.6, 9.3], [-1.6, 9.3]], 0.5, { rund: 0.05 }), kopf, { fein: 0.14, kontur: 0.6 }),
            teil("schirm", "schirm", schnitt(0.15, gedreht(ei([0, 5.2, 7.4], [7.6, 0.5, 6.4]), [30, 0, 0], [0, 5.2, 7.4]), (x, y, z) => 5.2 - z), kopf, { fein: 0.2, e: 0.08 }), teil("kordel", "gold", rund(schnitt(0.05, reif([0, 5.5, -1.2], [0, 1, 0.02], 8.6, 0.36), (x, y, z) => 1.5 - z)), kopf, { fein: 0.16 }), teil("kordelknopf", "gold", spiegel(kugel(8.0, 5.5, 2.4, 0.7)), kopf, { fein: 0.16 }),
            teil("rock", "rock", r, rumpf), teil("kragen", "kragen", kragenrohr({ unten: -21.0, oben: -12.6, r: [8.4, 7.4], d: 0.5, kipp: 0.4, spalt: [0.25, 0.7] }), rumpf), teil("kragenspiegel", "spiegel", schnitt(0.1, kragenrohr({ unten: -20.0, oben: -14.0, r: [8.55, 7.6], d: 0.5, kipp: 0.4, spalt: [0.9, 1.3] }), (x, y, z) => abs(x) - 4.3, (x, y, z) => -z), rumpf, { fein: 0.2, kontur: 0.8 }),
            teil("schulterstueck", "schulter", vereint(...[-1, 1].map(s => gedreht(quader([s * 13.0, -16.6, -3.2], [4.6, 0.5, 2.4], 0.4), [0, 0, -s * 14], [s * 13.0, -16.6, -3.2]))), rumpf, { fein: 0.24 }), teil("fransen", "gold", vereint(...[-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => stab([s * (17.6 - abs(i - 4) * 0.12), -18.0, -6 + i * 0.75], [s * (18.6 - abs(i - 4) * 0.12), -20.6, -6 + i * 0.78], 0.42, 0.3)))), rumpf, { fein: 0.2 }),
            orden(5.2, -22.2, "ordena", 1), orden(7.6, -22.2, "ordenb", 2), orden(10.0, -22.2, "ordenc", 3), teil("ordensband", "ordenb", platte(rf, [[6.6, -23.6], [8.4, -23.6], [7.9, -25.4], [7.1, -25.4]], 0.45), rumpf, { fein: 0.18, kontur: 0.75 }), teil("stern", "stern", vereint(...[0, 60, 120].map(w => gedreht(quader([7.5, -26.4, st[2] + 0.5], [1.5, 0.42, 0.25], 0.1), [0, 0, w], [7.5, -26.4, st[2] + 0.5]))), rumpf, { fein: 0.14 }),
            teil("gurt", "leder", riemen(rf, [-6, -24, 0], [0.86, -0.5, 0.1], 1.5, 0.55), rumpf, { e: 0.15 })
        ]
    },
    grund: z => { // Bunker wall with embrasure and flag of the Watch
        const l = [wand("#C9C7B6"), linie("M-20 250H860M-20 560H860M-20 850H860M250 -20V250M600 -20V250M120 250V560M720 250V560M250 560V850M600 560V850", 5, "#A9A693")]
        for (const [x, y] of [[40, 200], [210, 200], [640, 200], [800, 200], [70, 510], [770, 510], [210, 610], [640, 610]]) l.push(`<circle cx="${x}" cy="${y}" r="9" fill="#ABA894"/>`)
        l.push(fern("M-20 326H108v66H-20z", "#8B8F8B", { w: 6 }), form("M-20 340H92v36H-20z", "#DDE2D8"))
        return [...l, fern("M664 60h150v470l-75-52-75 52z", "#8FA0A6", { w: 5 }), form("M694 170h90v96q0 58-45 84q-45-26-45-84z", "#D9DBCD"), form("M694 208h90v34h-90z", "#A8432F"), linie("M650 60h178", 12, "#7E7A68")]
    },
    zuege: K => {
        roete(K, "#B4553F", 0.16, 1.6); falten(K, { stark: 0.8, saat: 31, stirn: 0, wange: 0.7, glabella: 1.1, kraehen: 0.8 }); nase(K, { kraft: 1 }); mund(K, { ecke: -0.18, schief: 0, rot: "#9E5E4E", kraft: 1.05, voll: 0.7 })
        auge(K, -1, { offen: 0.48, unten: 0.36, blick: [0.1, -0.05], iris: "#6A7E6A", falte: 0.3, traene: 0.9 }); auge(K, 1, { offen: 0.58, unten: 0.42, blick: [-0.5, 0.2], iris: "#A9D3E0", weiss: "#FBFAF2", falte: 0.34, traene: 0.5 })
        brauen(K, { farbe: "#8C887C", hoch: -0.25, dicke: 0.66, wild: 0.8, zug: -0.3 }); narbe(K, [[4.6, 3.6], [4.3, 2.2], [4.35, 1.2]], { w: 5.5 }); narbe(K, [[4.2, -1.3], [4.5, -2.8], [4.1, -4.4], [4.3, -5.4]], { w: 5.5 })
    },
    davor: K => {
        const s = naehzeug(K, K.b.form("rock"), K.rumpf); for (const y of [-22.4, -25.8]) { s.knopf(-1.6, y, 0.62, "#D3A24A"); s.knopf(2.2, y, 0.62, "#D3A24A") } s.strich([[3.6, -21], [3.8, -34]], 3.4)
    }
})

person("n_kind", {
    k: [130, 170, 590, 590], licht: [-0.5, 0.26, 0.83], haut: "#E2AE84", gier: 12, nick: 3, roll: 6, rumpf: -6, gegen: "#C6DCD0", halsende: -17, mass: 21, y: 505, hoch: 2.2,
    kopf: { breit: 0.97, kiefer: -0.1, wangen: -0.1, voll: 1.25, nase: -0.75, naselang: -0.9, nasebreit: -0.06, stups: 1.0, hals: 3.5, kehle: 0, alter: 0, lippen: 0.2, mund: 0.35, mundbreit: 2.2, brauen: -0.5, kinn: -0.6, kinnlang: -0.9, augengross: 1.42 },
    stoffe: { helm: metall("#D9913A", { rost: 1, hell: "#F0C27A", glanz: 0.45 }), rand: metall("#B8722C", { rost: 1 }), lampe: metall("#A9B0AA"), glas: stoff("#FFF0B4", { strich: null, kreuz: null, hell: "#FFFBE6", licht: 0.6 }), haar: haarstoff("#8A5836", straehnen([0, 10, 0], [0, 1, 0], 70, 5, 0.3), { hell: "#C08E60" }), jacke: stoff("#5F7F78"), kragen: stoff("#D3C29A"), riemen: stoff("#7E5636"), hase: stoff("#D8C6A0"), innen: stoff("#C98A78") },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r } = leib({ breit: 13.6, dicke: 1.0, brust: 7.6 }), f = dick(kf, 0.5), um = [0, 4, 0], w = [0, 0, 9], schraeg = (x, y, z) => 2.5 + 0.1 * z - y
        const haube = ei([0, 5.4, -0.8], [11.0, 11.2, 12.6]), schale0 = gedreht(schnitt(0.2, haube, schraeg), w, um), krempe = gedreht(schnitt(0.3, (x, y, z) => haube(x, y, z) - 1.0, (x, y, z) => abs(schraeg(x, y, z) + 0.35) - 0.5), w, um), lr = p => p, la = gedreht(walze([0, 9.4, 9.6], [0, 9.8, 13.4], 2.6, 0.35), w, um), lg = gedreht(walze([0, 9.8, 12.6], [0, 9.86, 13.8], 2.05, 0.25), w, um)
        return [
            teil("helm", "helm", schale0, kopf, { fein: 0.28 }), teil("krempe", "rand", krempe, kopf, { fein: 0.24 }), teil("grat", "rand", gedreht(schnitt(0.15, dick(haube, 0.35), (x, y, z) => abs(x) - 0.8, (x, y, z) => 4.6 - y), w, um), kopf, { fein: 0.22 }),
            teil("lampe", "lampe", la, kopf, { fein: 0.2 }), teil("lampenglas", "glas", lg, kopf, { fein: 0.18 }),
            teil("haar", "haar", vereint(locke(f, [[-4.6, 5.0, 1.0], [-6.2, 1.8, 1.0], [-6.7, -2.4, 0.8], [-6.0, -5.6, 0.06]]), locke(f, [[-2.4, 4.6, 0.7], [-3.8, 2.6, 0.7], [-4.9, 1.2, 0.06]]), locke(f, [[0.8, 4.8, 0.7], [0.2, 3.0, 0.65], [-1.0, 1.9, 0.06]]), locke(f, [[2.4, 4.6, 0.6], [3.4, 3.0, 0.6], [4.6, 2.2, 0.06]]), locke(f, [[5.6, 4.6, 1.0], [6.6, 1.0, 1.0], [6.8, -3.0, 0.8], [6.2, -6.4, 0.06]]), ...[-1, 1].map(s => schlauch([[s * 7.4, 3, -3, 1.4], [s * 8.2, -2, -3, 1.3], [s * 8.0, -7, -2, 0.9], [s * 8.8, -10, -1.4, 0.06]]))), kopf, { fein: 0.22, e: 0.08, sprung: 0.5 }),
            teil("riemen", "riemen", vereint(schlauch([[-9.4, 3, 1.6, 0.42], [-8.6, -3.6, 3.2, 0.42], [-6.4, -9.2, 6.2, 0.42], [-3.4, -12.0, 8.4, 0.42], [-1.6, -12.6, 9.0, 0.42]]), schlauch([[9.4, 1.6, 1.6, 0.42], [9.0, -4.4, 3.0, 0.42], [8.0, -10, 5.0, 0.42], [7.6, -14.6, 6.4, 0.42]]), quader([7.6, -15.0, 6.6], [0.8, 0.9, 0.3], 0.15)), kopf, { fein: 0.2 }),
            teil("jacke", "jacke", r, rumpf), teil("kragen", "kragen", wickel([0, -18.0, -2.6], [0.04, 1, 0.34], 7.8, 2.4, { zahl: 7, tiefe: 0.5, dreh: 1 }), rumpf, { fein: 0.28 }),
            teil("hase", "hase", weich(0.5, ei([4.6, -23.2, 9.2], [3.0, 2.6, 2.3]), schlauch([[3.4, -21.2, 9.0, 0.9], [2.4, -18.4, 9.6, 1.15], [2.0, -15.6, 10.0, 0.6]]), schlauch([[5.8, -21.2, 9.0, 0.9], [7.4, -18.8, 9.6, 1.15], [9.6, -17.6, 10.4, 0.6]])), rumpf, { fein: 0.22 })
        ]
    },
    grund: z => { // Brick wall with chalk drawing, washing line
        const l = [ziegelwand(z, "#D6B093", { fuge: 0.16, b: 104, h: 50, luecken: 0.04 })], kr = "#FBF4E2"
        l.push(linie("M40 640v-110h120v110zM30 532l70-66 72 66M86 640v-50h28v50", 8, kr, 0.9), linie("M720 420a46 46 0 1 0 92 0a46 46 0 1 0-92 0M766 350v-30M766 490v30M690 420h-28M700 366l-20-20M832 366l14-14", 8, kr, 0.9), linie("M706 660q-6-26 16-28t18 26q-2 20-18 20t-16-18M722 680v54M722 696l-26 20M722 696l26 20M722 734l-20 40M722 734l20 40", 8, kr, 0.9))
        return [...l, linie("M-20 90Q420 150 860 70", 5, "#8E7A66"), fern("M56 98l92 8-8 118-96-10z", "#C9D3C4", { w: 5 }), fern("M690 92l96-8 14 96-54 6-6-28-10 32-44-2z", "#D9C28E", { w: 5 })]
    },
    zuege: K => {
        roete(K, "#D8563A", 0.26, 2.1); const z = zufall(8); for (let i = 0; i < 22; i++) { const x = z.um(4.6), y = -1.9 - z() * 1.8, r = 0.08 + z() * 0.08; if (hypot(abs(x) - 3.2, y) > 1.9) K.fleck([[x - r, y], [x, y + r], [x + r, y], [x, y - r]], "#A9552F", 0.7, 3) }
        nase(K, { kraft: 0.7, fluegel: 0.6 }); mund(K, { ecke: 0.4, schief: 0.14, rot: "#C2604E", kraft: 0.85, offen: 0.5 }); K.fleck([[-0.2, K.m - 0.02], [0.42, K.m - 0.02], [0.4, K.m - 0.34], [-0.16, K.m - 0.34]], "#3A1D1A", 1, 2)
        augen(K, { offen: 0.82, unten: 0.5, blick: [0.1, 0.15], iris: "#6B4A24", falte: 0.3, traene: 0, neig: 0.06, wimpern: 0.6 }); brauen(K, { farbe: "#7A4A2A", hoch: 0.35, dicke: 0.4, wild: 0.3, bogen: 0.45, zug: 0.2 })
        K.zone((x, y, z2) => hypot(x - 4.6, (y + 5.2) * 1.5) < 1.6 + 0.5 * sin(x * 4 + y * 3) || hypot(x + 1.2, (y + 9.0) * 1.6) < 0.8, "#6A5444", 0.3)
    },
    davor: K => {
        const h = naehzeug(K, K.b.form("hase"), K.rumpf); h.knopf(3.6, -22.8, 0.42, "#4A3426"); h.strich([[5.2, -22.5], [5.9, -23.1]], 3.6); h.strich([[5.9, -22.5], [5.2, -23.1]], 3.6); h.strich([[4.4, -23.7], [4.7, -24.2], [5.1, -23.8]], 3); h.naht([[4.6, -21.0], [4.7, -22.2]], { farbe: "#8E5A3E", je: 8 }); h.strich([[2.6, -20], [2.2, -17.2]], 4, { farbe: "#C98A78" }); h.strich([[6.6, -20], [8.4, -18.3]], 4, { farbe: "#C98A78" })
        const m = naehzeug(K, K.b.form("helm"), K.kopf), rund = (x, y, r) => Array.from({ length: 8 }, (_, i) => [x + cos(i * PI / 4) * r, y + sin(i * PI / 4) * r]); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; m.fleck(rund(-5.6 + cos(a) * 1.35, 9.0 + sin(a) * 1.35, 0.78), "#3E8290", 0.95, 2) } m.fleck(rund(-5.6, 9.0, 0.72), "#FBF1D2", 1, 2); m.strich([[5.4, 11.2], [6.6, 9.8], [6.4, 8.6]], 3); m.strich([[6.6, 9.8], [7.6, 9.4]], 2.6)
        const s = naehzeug(K, K.b.form("jacke"), K.rumpf); s.strich([[-0.6, -20.6], [-0.4, -32]], 3.6); s.knopf(-2.0, -22.8, 0.62, "#C9A45A"); s.fleck([[-11.6, -22.8], [-7.6, -23.2], [-7.4, -27.0], [-11.4, -26.8]], "#C9824E", 1, 1); for (const p of [[[-11.6, -22.8], [-7.6, -23.2]], [[-7.6, -23.2], [-7.4, -27.0]], [[-7.4, -27.0], [-11.4, -26.8]], [[-11.4, -26.8], [-11.6, -22.8]]]) s.naht(p, { farbe: F.tinte, w: 3, je: 8 })
    }
})

person("n_vael", {
    k: [110, 110, 620, 620], haut: "#CDB6A2", gier: -8, nick: -9, roll: 0, rumpf: 2, gegen: "#E8A07C", halsende: -20, halsweite: 5.3, mass: 20.5, y: 500,
    kopf: { breit: 0.94, kiefer: 0, wangen: 0.75, voll: 0.1, hohl: 0.6, nase: 0.1, hoecker: 0.2, naselang: 0.2, nasebreit: 0.04, hals: 4.9, kehle: 0.9, alter: 0.5, lippen: 0.25, mundbreit: 2.4, brauen: 0.35, schaedel: 1.03, augengross: 1.12 },
    stoffe: { draht: metall("#A8744A", { rost: 1 }), stange: metall("#9AA3A0", { rost: 1 }), robe: stoff("#A8553C"), kragen: stoff("#8C8478"), binde: stoff("#D6CBB2", { strich: ringfeld([0, -15, -2.6], [0, 1, 0.2], 6.4, 26, 0.5), strichab: 0.8 }), gabel: metall("#C3C6BA"), schnur: stoff("#4A3426", { strich: null }), leuchte: metall("#D9502E", { glanz: 0.2 }) },
    szene: ({ g, kopf, rumpf, kf }) => {
        const { r, rf } = leib({ breit: 16.6, dicke: 1.04 }), reifen = riemen(kf, [0, 6.6, 6], [0, 0.97, -0.24], 0.36, 0.5), stangen = [], quer = [], kuppen = [], z = zufall(3)
        for (let i = 0; i < 9; i++) { const a = (-64 + i * 16) * PI / 180, l = [9.6, 11.6, 10.4, 13.2, 14.4, 12.6, 11.0, 12.2, 9.2][i], von = [sin(a) * 6.8, 6.0 + cos(a) * 3.6, -5.2], bis = [sin(a) * (6.8 + l), 6.0 + cos(a) * (3.6 + l), -7.4]; stangen.push(stab(von, bis, 0.42, 0.26)); kuppen.push(kugel(...bis, 0.55)); for (const t of [0.52, 0.72, 0.88]) { const m = von.map((v, k) => v + (bis[k] - v) * t), b = (1.0 - t) * 3.4 + 0.5; if (i % 2 === 0 || t > 0.8) quer.push(stab([m[0] - cos(a) * b, m[1] + sin(a) * b, m[2]], [m[0] + cos(a) * b, m[1] - sin(a) * b, m[2]], 0.24)) } }
        const gab = (x, y) => { const p = auf(rf, x, y)[2] + 1.2; return vereint(schlauch([[x - 1.0, y + 4.2, p, 0.36], [x - 1.0, y + 1.0, p + 0.1, 0.38], [x - 0.5, y - 0.1, p + 0.15, 0.4], [x, y - 0.4, p + 0.2, 0.42], [x + 0.5, y - 0.1, p + 0.15, 0.4], [x + 1.0, y + 1.0, p + 0.1, 0.38], [x + 1.0, y + 4.2, p, 0.36]]), stab([x, y - 0.4, p + 0.2], [x, y - 3.4, p + 0.3], 0.42), kugel(x, y - 3.6, p + 0.3, 0.66)) }
        return [
            teil("reifen", "draht", vereint(reifen, riemen(kf, [0, 7.3, 6], [0.06, 0.97, -0.24], 0.3, 0.55), riemen(kf, [0, 5.9, 6], [-0.06, 0.97, -0.24], 0.3, 0.55)), kopf, { fein: 0.18, e: 0.1 }), teil("stirnlicht", "leuchte", ei([0, 7.0, 8.7], [0.95, 0.95, 0.7]), kopf, { fein: 0.16 }),
            teil("stangen", "stange", vereint(...stangen), kopf, { fein: 0.2 }), teil("quer", "stange", vereint(...quer), kopf, { fein: 0.18, kontur: 0.8 }), teil("kuppen", "leuchte", vereint(...kuppen), kopf, { fein: 0.18 }),
            teil("binde", "binde", wickel([0, -15.8, -2.6], [0.04, 1, 0.2], 5.4, 1.2, { quer: 4.2, zahl: 9, tiefe: 0.4, dreh: 1 }), rumpf, { fein: 0.24 }), teil("robe", "robe", r, rumpf),
            teil("kragen", "kragen", kragenrohr({ unten: -21.4, oben: -12.0, r: [10.6, 11.6], d: 0.55, kipp: 0.75, spalt: [2.6, 7.0] }), rumpf), teil("saum", "robe", kragenrohr({ unten: -21.2, oben: -11.4, r: [11.4, 12.4], d: 0.45, kipp: 0.75, spalt: [3.4, 7.8] }), rumpf),
            teil("schnur", "schnur", vereint(locke(rf, [[-4.6, -19.4, 0.24], [-2.4, -21.2, 0.24], [-0.9, -22.2, 0.24]], -1), locke(rf, [[4.6, -19.4, 0.24], [2.6, -21.2, 0.24], [1.1, -22.2, 0.24]], -1)), rumpf, { fein: 0.14 }), teil("gabel", "gabel", gab(0.1, -25.6), rumpf, { fein: 0.15 })
        ]
    },
    grund: z => { // Rings of sound around the head, pylon in the ash
        const l = [wand("#D9CDBE")]
        for (let i = 9; i > 0; i--) l.push(`<circle cx="425" cy="380" r="${i * 78}" fill="${i % 2 ? "#D9CDBE" : "#E3CDB6"}" stroke="#C9A48C" stroke-width="4"/>`)
        l.push(pylon(110, 860, 330, "#B09C8C", 6), pylon(752, 850, 300, "#B09C8C", 6), huegel(830, 26, 7, "#BEB0A0"))
        return [...l, ...Array.from({ length: 60 }, () => { const x = z() * 850, y = z() * 1030, r = 2 + z() * 4; return form(`M${x} ${y}l${r} ${-r * 0.6}l${r} ${r}l${-r * 0.8} ${r * 0.7}z`, "#9A8C80") })]
    },
    zuege: K => {
        roete(K, "#A8553C", 0.14, 1.5)
        // Three stripes of ash, drawn vertically over forehead, eyelids and cheeks
        const streif = (x0, oben, unten, b) => K.zone((x, y, z) => { const t = (y - unten) / (oben - unten); return z > 1 && t > 0 && t < 1 && abs(x - x0 - 0.12 * sin(y * 0.9 + x0)) < b * (0.55 + 0.45 * sin(min(1, t * 1.6) * PI / 2)) * (1 - 0.35 * max(0, sin(y * 5.1 + x * 7))) }, "#4E4A4C", 0.66)
        streif(-3.3, 5.6, -7.6, 0.62); streif(3.3, 5.6, -7.6, 0.62); streif(0, 5.8, -3.4, 0.5); streif(0, -8.4, -11.6, 0.5)
        stoppeln(K, (x, y, z) => y > 7.6 && z < 8, 260, { farbe: "#7E6C60", lang: 0.28 }); falten(K, { stark: 0.45, saat: 33, stirn: 0, wange: 0.6, glabella: 0.4, kraehen: 0.8 })
        nase(K, { kraft: 0.95 }); mund(K, { ecke: 0.04, schief: 0, rot: "#8E4C40", offen: 0.55, kraft: 0.95 }); K.fleck([[-1.3, K.m - 0.02], [0, K.m - 0.04], [1.3, K.m - 0.02], [1.1, K.m - 0.36], [0, K.m - 0.5], [-1.1, K.m - 0.36]], "#3A1D1A", 1, 4)
        augen(K, { zu: true, falte: 0.4, traene: 0.8, neig: 0, wimpern: 0.6 }); brauen(K, { farbe: "#5E4E46", hoch: 0.3, dicke: 0.46, wild: 0.3, bogen: 0.5, zug: 0.25 })
    },
    davor: K => { const s = naehzeug(K, K.b.form("robe"), K.rumpf); for (const x of [-12.4, -10.6, 10.6, 12.4]) s.naht([[x, -21.4], [x * 1.03, -34]], { farbe: "#E8C9A0" }); s.strich([[-2.2, -23], [-2.4, -34]], 3.6); s.strich([[2.6, -23], [2.8, -34]], 3.6) }
})

// The voice: a radio set. Whoever sits in front of it is reflected in the glass of the dial.
const SPIEGELBILD = {
    id: "n_stimme-spiegel", haut: "#A9CFC4", gier: 16, nick: 5, roll: -6, rumpf: 6, gegen: "#E9F0D8", halsende: -20,
    kopf: { breit: 0.95, wangen: 0.45, voll: 0.35, hals: 4.6, kehle: 0, alter: 0.4, lippen: 0.35, augengross: 1.2, nase: 0.05 },
    stoffe: { haut: hautstoff("#A9CFC4", { hell: "#DDF0E0", dunkel: "#6FA09C", tief: "#3F6E72", tusche: "#1F4448" }), haar: haarstoff("#4F8486", straehnen([1.5, 11, 2], [0.1, 1, 0.2], 70, 5, 0.2), { hell: "#8CBDB6", dunkel: "#33605F", tief: "#234A4C" }), kapsel: metall("#C98A3E"), mantel: stoff("#5F9290", { dunkel: "#3F6E72", tief: "#2B5254" }) },
    szene: ({ g, kopf, rumpf }) => [
        teil("haar", "haar", haar({ g }, { oben: 1.6, seite: 1.0, hinten: 1.6, rillen: buendel(straehnen([1.5, 11, 2], [0.1, 1, 0.2], 24, 5, 0.2), 1, 0.6), ansatz: [[10, 6.8], [7.8, 6.6], [6.2, 5.0], [5.0, 2.4], [4.0, -0.6], [3.2, -4.6], [1.6, -6], [-3, -8.6], [-12, -9]] }), kopf, { fein: 0.3 }),
        teil("buegel", "kapsel", reif([0, 2.0, -1.4], [0, 0, 1], 11.0, 0.5, 1.0), kopf, { fein: 0.24 }), teil("kapsel", "kapsel", spiegel(walze([7.4, -1.2, -1], [10.6, -1.2, -1], 3.4, 0.7)), kopf, { fein: 0.24 }),
        teil("mantel", "mantel", leib({ breit: 15 }).r, rumpf)
    ],
    zuege: K => { nase(K); mund(K, { ecke: 0.04, rot: "#4F8486", offen: 0.3 }); augen(K, { offen: 0.6, unten: 0.42, blick: [-0.5, 0], iris: "#2F6468", weiss: "#F2F7E4", falte: 0.36 }); brauen(K, { farbe: "#2F5A5C", hoch: 0.2 }) }
}
let gespiegelt = null
const spiegelbild = dk => (gespiegelt = gespiegelt || figur(SPIEGELBILD, 99))(dk)
person("n_stimme", {
    haut: "#8D9478", mass: 21, x: 420, y: 470, k: [196, 176, 448, 448], gegen: "#F0C98A", nurform: true,
    stoffe: { blech: metall("#8A9372", { rost: 1, licht: 0.8, hell: "#B5BC98", glanz: 0.6, strich: strichfeld(0.62, 0.72, 0.04, 0.5), kreuz: strichfeld(-0.6, 0.75, 0.04, 0.55) }), rahmen: metall("#6E775C", { rost: 1 }), messing: metall("#C99A3E"), glas: stoff("#2F5F64", { strich: null, kreuz: null, hell: "#4F8486", dunkel: "#2B5254", tief: "#234A4C" }), gitter: metall("#6B6656"), loch: stoff("#3A3A34", { strich: null, kreuz: null }), knopf: stoff("#4A4038", { hell: "#8E7E6C" }), rot: metall("#C6452C", { glanz: 0.2 }), licht: stoff("#FFD976", { strich: null, kreuz: null, hell: "#FFF3C4", licht: 0.6 }), skala: stoff("#EFE4C2", { strich: null, kreuz: null }), tisch: stoff("#A87A4C", { strich: strichfeld(0.1, 0.4, 1.4, 0.8), strichab: 0.75 }), schnur: stoff("#4B4A44", { strich: null }), stahl: metall("#B9BDB2") },
    szene: () => {
        const R = raum({ gier: 10, nick: 5, um: [0, 0, 0], nach: [0.6, 0, -4] }), v = 7.0, kasten0 = quader([0, -1.6, 0], [15.6, 17.0, 6.6], 1.3), glasort = [-1.2, 4.2, v]
        const schlitze = []; for (let i = 0; i < 7; i++) schlitze.push(quader([-6.6, -9.4 - i * 1.25, v], [5.4, 0.3, 1.1], 0.2))
        const knopf = (x, y, r) => vereint(walze([x, y, v - 0.6], [x, y, v + 1.4], r, 0.25), walze([x, y, v + 1.2], [x, y, v + 2.4], r * 0.66, 0.2), ...Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6; return stab([x + cos(a) * r, y + sin(a) * r, v - 0.2], [x + cos(a) * r, y + sin(a) * r, v + 1.2], 0.16) }))
        const wendel = Array.from({ length: 70 }, (_, i) => { const t = i / 69, a = t * 26 * PI; return [17.4 + 3.4 * sin(t * PI) + cos(a) * 1.0, -4 - 17.4 * t + sin(a) * 0.2, 3.4 + sin(a) * 1.0, 0.32] })
        return [
            teil("kasten", "blech", ohne(0.15, kasten0, quader([0, -1.6, 7.0], [13.9, 15.3, 0.7], 0.6)), R, { fein: 0.3 }), teil("fuesse", "rahmen", vereint(...[-1, 1].map(s => walze([s * 12, -19.6, 2], [s * 12, -18.2, 2], 1.4, 0.2))), R),
            teil("ecken", "rahmen", spiegel(vereint(quader([14.6, 14.4, 5.4], [1.6, 1.6, 1.7], 0.4), quader([14.6, -17.6, 5.4], [1.6, 1.6, 1.7], 0.4))), R, { fein: 0.24 }),
            teil("griff", "rahmen", vereint(schlauch([[-7.6, 14.8, -0.5, 0.8], [-7.2, 18.2, -0.5, 0.8], [-5.4, 19.4, -0.5, 0.8], [5.4, 19.4, -0.5, 0.8], [7.2, 18.2, -0.5, 0.8], [7.6, 14.8, -0.5, 0.8]]), spiegel(quader([7.6, 15.6, -0.5], [1.5, 0.6, 1.5], 0.2))), R, { fein: 0.24 }),
            teil("ring", "messing", vereint(reif([glasort[0], glasort[1], v + 0.3], [0, 0, 1], 9.4, 0.95, 1.3), ...Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4 + 0.39; return kugel(glasort[0] + cos(a) * 9.5, glasort[1] + sin(a) * 9.5, v + 1.5, 0.45) })), R, { fein: 0.24 }), teil("glas", "glas", ei([glasort[0], glasort[1], v - 0.4], [9.0, 9.0, 1.2]), R, { fein: 0.24 }),
            teil("gitterrahmen", "gitter", ohne(0.1, quader([-6.6, -13.2, v - 0.1], [6.4, 4.9, 0.6], 0.4), ...schlitze), R, { fein: 0.18 }), teil("loch", "loch", quader([-6.6, -13.2, v - 0.75], [6.0, 4.5, 0.4], 0.2), R, { fein: 0.2 }),
            teil("knoepfe", "knopf", vereint(knopf(4.2, -10.6, 2.2), knopf(10.4, -10.6, 2.2)), R, { fein: 0.18 }), teil("schalter", "stahl", vereint(...[3.0, 6.0, 9.0].map((x, i) => vereint(walze([x, -15.6, v - 0.6], [x, -15.6, v + 0.7], 0.75, 0.15), stab([x, -15.6, v + 0.6], [x, -15.6 + (i === 1 ? -1.4 : 1.4), v + 2.2], 0.3, 0.45)))), R, { fein: 0.16 }),
            teil("anzeige", "skala", quader([11.6, 5.6, v - 0.1], [1.7, 4.2, 0.35], 0.2), R, { fein: 0.18 }), teil("anzeigerahmen", "messing", ohne(0.05, quader([11.6, 5.6, v], [2.2, 4.7, 0.5], 0.3), quader([11.6, 5.6, v], [1.6, 4.1, 2], 0.2)), R, { fein: 0.18 }),
            teil("lampe", "licht", ei([12.2, -2.6, v + 0.2], [1.15, 1.15, 1.0]), R, { fein: 0.16 }), teil("lampenring", "messing", reif([12.2, -2.6, v], [0, 0, 1], 1.35, 0.32), R, { fein: 0.16 }), teil("warnlampe", "rot", ei([12.2, -15.6, v + 0.2], [0.95, 0.95, 0.9]), R, { fein: 0.16 }),
            teil("antenne", "stahl", vereint(stab([12.8, 14.8, -3], [16.4, 40, -4], 0.42, 0.32), walze([12.7, 14.4, -3], [13.0, 16.6, -3], 0.95, 0.2)), R, { fein: 0.22 }),
            teil("schnur", "schnur", vereint(schlauch(wendel, { je: 2 }), schlauch([[15.4, -3.4, 3.4, 0.5], [17.4, -3.2, 3.4, 0.45], [18.2, -4.2, 3.4, 0.4]])), R, { fein: 0.2, kontur: 0.8 }),
            teil("tisch", "tisch", quader([0, -26.2, 0], [40, 6.4, 13], 0.3), WELT)
        ]
    },
    grund: z => { // Wall in the hideout, papers, faint waves
        const l = [wand("#CFC6A6"), linie("M150 -20V1060M320 -20V1060M520 -20V1060M700 -20V1060", 5, "#B5AB88")]
        l.push(`<g transform="rotate(-4 60 300)">` + fern("M-10 210h120v150h-120z", "#E9E0C2") + linie("M8 240h80M8 264h64M8 288h84M8 312h50", 4, "#B1A683") + "</g>", `<g transform="rotate(5 770 330)">` + fern("M742 262h110v130h-110z", "#DCE0C8") + linie("M752 350l24-40 20 26 30-54", 5, "#8FA59A") + "</g>")
        return [...l, linie("M690 120q34-44 0-88M722 146q56-70 0-140M756 172q78-96 0-192", 7, "#C9824E", 0.85)]
    },
    zuege: () => {},
    davor: K => {
        // Face in the glass: separate capture, cut into the edge of the glass, with dial marks, pointer and streaks of light on top
        const { b } = K, glas = b.flaeche(() => true, { klein: 30, nr: b.nummern("glas") }), R = b.teile.find(t => t.name === "glas").raum, P = (x, y, z = 8) => K.W(R, [x, y, z]), [mx, my] = P(-1.2, 4.2), s = b.s
        K.dazu(`<clipPath id="glasrand"><path d="${glas}"/></clipPath><g clip-path="url(#glasrand)">`, form(glas, "#3F7478"), `<g transform="translate(${(mx - 420 * 0.6 - 8).toFixed(1)} ${(my - 488 * 0.6).toFixed(1)}) scale(0.6)">`, ...spiegelbild(K.dk * 1.35), "</g>")
        K.dazu(`<path d="${glas}" fill="url(#q)" opacity="0.16"/>`)
        K.dazu(form(`M${mx - s * 7.4} ${my + s * 1.6}Q${mx - s * 7.0} ${my - s * 6.4} ${mx - s * 0.4} ${my - s * 8.0}L${mx - s * 1.6} ${my - s * 6.6}Q${mx - s * 5.8} ${my - s * 4.6} ${mx - s * 6.2} ${my + s * 1.2}z`, "#F4F7E4", 0.5), form(`M${mx + s * 7.2} ${my + s * 2.2}q${-s * 0.8} ${s * 3.2} ${-s * 3.6} ${s * 4.6}q${s * 1.6} ${-s * 2} ${s * 2.4} ${-s * 5}z`, "#F4F7E4", 0.3), "</g>")
        let d = ""; for (let i = 0; i <= 24; i++) { const a = (-116 + i * 232 / 24) * PI / 180, l = i % 4 ? 7.9 : 7.3, [x1, y1] = P(-1.2 + sin(a) * 8.5, 4.2 + cos(a) * 8.5), [x2, y2] = P(-1.2 + sin(a) * l, 4.2 + cos(a) * l); d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}` } K.dazu(linie(d, 3.4 * K.dk, "#F0E4B8"))
        const za = 38 * PI / 180, [zx, zy] = P(-1.2 + sin(za) * 8.2, 4.2 + cos(za) * 8.2), [zx2, zy2] = P(-1.2 + sin(za) * 5.4, 4.2 + cos(za) * 5.4); K.dazu(linie(`M${zx} ${zy}L${zx2} ${zy2}`, 6 * K.dk, "#D9502E"))
        let e = ""; for (let i = 0; i < 9; i++) { const [x1, y1] = P(10.4, 9.0 - i * 0.86, 7.3), [x2, y2] = P(i % 4 ? 11.3 : 12.0, 9.0 - i * 0.86, 7.3); e += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}` } const [n1, n2] = P(10.2, 3.2, 7.4), [n3, n4] = P(12.9, 7.4, 7.4); K.dazu(linie(e, 3 * K.dk), linie(`M${n1} ${n2}L${n3} ${n4}`, 4.4 * K.dk, "#B8301F"))
        for (const x of [4.2, 10.4]) { const [x1, y1] = P(x + 0.2, -10.3, 9.6), [x2, y2] = P(x + 0.9, -9.2, 9.6); K.dazu(linie(`M${x1} ${y1}L${x2} ${y2}`, 5 * K.dk, "#F0E4B8")) }
        for (const [x, y] of [[-12.8, 12.6], [12.8, 12.6], [-12.8, -15.8], [0.8, -16.4]]) { const [u, w] = P(x, y, 6.4); K.dazu(`<circle cx="${u.toFixed(1)}" cy="${w.toFixed(1)}" r="8" fill="#B9BDA2" stroke="${F.tinte}" stroke-width="${3 * K.dk}"/>`, linie(`M${u - 4} ${w - 3}l8 6`, 2.6 * K.dk)) }
    }
})

// ================================================================ Output

function lauf(ids) {
    mkdirSync(ZIEL, { recursive: true })
    const auftraege = []
    for (const id of ids) {
        const c = PERSONEN[id]; if (!c) { console.error("Unknown: " + id); process.exitCode = 1; continue }
        const t0 = performance.now(), mal = zeichnung(c, REIHE.indexOf(id) + 1)
        auftraege.push({ svg: mal(1), png: join(ZIEL, id + ".png"), w: process.env.OEDLAND_GROSS ? 840 : 420, h: process.env.OEDLAND_GROSS ? 1040 : 520, farben: 96, dither: 0.3 })
        if (!process.env.OEDLAND_GROSS) auftraege.push({ svg: mal(1.35, c.k || [180, 160, 480, 480]), png: join(ZIEL, id + "-k.png"), w: 168, h: 168, farben: 80, dither: 0.25 })
        console.log(id, Math.round(performance.now() - t0), "ms")
    }
    rastern(auftraege)
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) { const ids = process.argv.slice(2); lauf(ids.length ? ids : REIHE.filter(id => PERSONEN[id])) }
