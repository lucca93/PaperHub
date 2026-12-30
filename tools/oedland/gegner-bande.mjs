// People at the freight station: fire thrower, bouncer, chain captain, the conductor.
import { F, form, kurve, linie, misch, zufall } from "./stift.mjs"
import { beule, dick, ei, gedreht, gemerkt, halb, kugel, ohne, platte, quader, raum, reif, riemen, schale, schlauch, schnitt, spiegel, stab, teil, vereint, walze, weich, WELT } from "./plastik.mjs"
import { auge, bart, braue, buendel, falten, haar, haarstoff, hautstoff, kette, knitter, kragenrohr, metall, mund, narbe, nase, stoff, stoppeln, straehnen, STRAHL, strichfeld, trichter, wickel, wuelste } from "./kopf.mjs"
import { armform, dorn, eins, entlang, faust, flamme, glied, glut, handoffen, klecks, kopfzeug, lappen, mass, minus, mitte, plus, rock, rumpf, seiten, setze, skelett, streifen, zotteln } from "./gegnerbau.mjs"
import { aermel, brett, buendchen, flinte, hose, KLEID, raumauf, reifen, schal, stiefelpaar, tasche } from "./gegner-ruest.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt, atan2 } = Math
export const BANDE = {}
const naht = (S, i, d = 2.5) => plus(S.hand[i], eins(minus(S.ellbogen[i], S.hand[i])), d)

// Peaked cap in head units: crown, band, peak
export const schirmmuetze = (Z, { hoch = 14.4, weit = 10, kipp = -8, st = ["muetze", "band", "schirm"] } = {}) => [
    Z.T("muetze", st[0], gedreht(weich(1.2, ei([0, hoch, -1.4], [weit, 2.5, weit * 1.06]), walze([0, 8.0, -1.0], [0, hoch - 1, -1.2], 8.0, 0.8)), [kipp, 0, 0], [0, 7, -1])), Z.T("mband", st[1], gedreht(walze([0, 6.8, -0.9], [0, 9.8, -1.0], 8.35, 0.3), [kipp, 0, 0], [0, 7, -1])),
    Z.T("schirm", st[2], gedreht(ei([0, 7.6, 7.6], [7.0, 0.5, 4.8]), [12, 0, 0], [0, 7.6, 6.6]), { fein: 0.08 })
]
export const helm = (Z, { rand = 1.6, tief = 0 } = {}) => {
    const k = ei([0, 4.0, -1.4], [9.1, 9.3, 10.4]), u = (x, y, z) => 2.6 + tief + (z < 1 ? -0.42 * min(6, 1 - z) : 0.12 * z)
    return Z.T("helm", "helm", weich(0.7, schnitt(0.3, k, (x, y, z) => (u(x, y, z) - y) * 0.8), schnitt(0.2, dick(k, rand), (x, y, z) => abs(y - u(x, y, z) + 0.25 * (hypot(x, z) - 9)) - 0.42)), { fein: 0.09, sprung: 0.25 })
}

// ---------------------------------------------------------------- Fire thrower
const flasche = (r = 1.35, h = 3.2) => ({ glas: weich(0.7, walze([0, -h, 0], [0, h * 0.5, 0], r, 0.4), walze([0, h * 0.4, 0], [0, h * 1.35, 0], r * 0.42, 0.15), reif([0, h * 1.3, 0], [0, 1, 0], r * 0.42, 0.16)), lappen: weich(0.4, stab([0, h * 1.3, 0], [0, h * 1.6, 0], r * 0.36, r * 0.4), stab([0, h * 1.6, 0], [r * 0.7, h * 1.9, 0.2], r * 0.4, r * 0.12)) })
BANDE.brandwerfer = {
    stoffe: {
        ...KLEID, haut: hautstoff("#CF9870"), hemd: stoff("#A89F88", { hell: "#D3CBB2" }), schuerze: stoff("#A9683C", { hell: "#D3965E", dunkel: "#6E4029" }), hose: stoff("#77807C", { hell: "#A5AEA6" }), handschuh: stoff("#C08A4A", { hell: "#E6B778" }), maske: metall("#77868C", { rost: 2, hell: "#B5C1C2", licht: 0.78 }), glas: metall("#E48A34", { hell: "#FFE29A", dunkel: "#A54A1E", glanz: 0.12, licht: 0.5, strich: null, kreuz: null }),
        gruen: metall("#7E9C54", { hell: "#CFE09A", dunkel: "#4C6636", glanz: 0.2 }), braun: metall("#B0703A", { hell: "#EFBE7E", dunkel: "#6B3E22", glanz: 0.2 }), lappen: stoff("#E6DBBE", { strich: null })
    },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.54 : 0.43, huefte: [1.8, -4.4, -1.2], huefteGier: 8, brust: [3.4, 5.8, -1.2], brustGier: 26, brustRoll: -13, breit: 7.7, fussL: [-7.6, -25.8, 8.4], fussR: [8.6, -25.8, -5.6], handL: k ? [-12.5, 10, 12] : [-15, 10.6, 12], handR: k ? [16.4, 8.2, 3] : [18.6, 10.4, -1], polR: [0.6, -0.9, -0.2], polL: [-0.4, -1, 0.1], kniepolR: [0.8, 0, 0.9], kopf: { gier: -12, nick: 0, roll: 5 }, kopfv: [-0.6, 3.4, 1.4] })
        const Z = kopfzeug(S, {}, { ohren: false }), T = Z.T, rf = rumpf(S, { dick: 1.16, bauch: 0.7 }), hemd = beule(rf, knitter(7, [0.34, 0.28, 0.34], 0.5), 1.3), g = k ? 1.3 : 1.1
        const Rf = entlang(plus(S.hand[1], [0.2, 0.6, 0]), plus(plus(S.hand[1], [0.2, 0.6, 0]), [-0.22, 1, 0.05]), [0, 0, 1]), fl = flasche(1.7, 3.3), dreh = f => (x, y, z) => f(z, x, y) // Bottle axis y onto space axis x
        // Bottles on the shoulder strap and on the belt
        const gurt = [[-4.6, 9.6, 4.6, -20], [-2.0, 6.4, 5.9, -30], [1.2, 3.2, 6.6, -36]].map(([x, y, z, r]) => ({ nach: plus(S.H, [x + 0.6, y - 0.6, z + 1]), roll: -r * 0.6 })), an = [[-5.6, -1.4, 4.6], [5.8, -1.0, 4.2]].map(([x, y, z]) => ({ nach: plus(S.H, [x, y, z]), roll: x * 1.5 })), kl = flasche(1.12, 2.0), gr = flasche(1.3, 2.5)
        const schurz = schnitt(0.3, platte(dick(rf, 0.35), [[-3.4, 10.6], [5.2, 10.8], [7.4, 3], [8, -6], [-5.6, -6], [-6, 3]], 0.45), (x, y, z) => -9), rk = lappen([[-6.6, 0], [8.8, 0], [9.6, -9], [9.2, -17], [6.4, -18.2], [2, -17.2], [-3, -18.4], [-7.4, -17]], (x, y) => 6.0 + 0.16 * (-y) - 0.035 * (x - 1) * (x - 1) + 0.5 * sin(x * 1.1 + y * 0.12) * min(1, -y / 8), 0.35)
        return {
            zeug: Z, Rf, boden: -28.2, blick: { gier: k ? -18 : -20, nick: k ? 16 : 7 }, rand: k ? [18, 118, 18, 22] : [28, 152, 28, 38],
            teile: [
                Z.teile[2], T("maske", "maske", weich(0.8, schnitt(0.8, ei([0, 0, 0.6], [8.6, 12.6, 10.6]), halb([0, 0, 11.2], [0, 0.1, 1]), halb([0, -10.6, 0], [0, -1, 0.25])), quader([0, 0.6, 9.6], [5.4, 3.2, 1.5], 0.4))), T("fenster", "glas", quader([0, 0.7, 11.0], [4.5, 2.2, 0.45], 0.2), { fein: 0.09 }), T("scharnier", "messing", spiegel(vereint(walze([8.0, 1.5, -1.6], [9.6, 1.5, -1.6], 2.0, 0.3), quader([8.6, 1.5, -1.6], [1.4, 0.4, 0.5]))), { fein: 0.1 }),
                teil("hemd", "hemd", hemd, undefined, { e: 0.08 }), teil("aermelL", "hemd", aermel(S, 0, { bis: 0.5, r: [2.9, 2.4, 2.2] })), teil("aermelR", "hemd", aermel(S, 1, { bis: 0.5, r: [2.9, 2.4, 2.2] })),
                teil("schurz", "schuerze", schurz, undefined, { e: 0.08 }), teil("schoss", "schuerze", setze(rk, { nach: plus(S.H, [-0.6, 1.6, 0]) }), undefined, { e: 0.08, fein: 0.24 }),
                teil("traeger", "schuerze", vereint(riemen(rf, plus(S.C, [-3.4, 0, 0]), [1, 0.1, -0.1], 0.7, 0.5), riemen(rf, plus(S.C, [4.2, 0, 0]), [1, -0.12, 0.1], 0.7, 0.5)), undefined, { e: 0.08 }),
                teil("handR", "handschuh", weich(0.5, faust(S.hand[1], [-0.22, 1, 0.05], naht(S, 1), { g, stange: 1.0 }), stab(naht(S, 1, 2.2), naht(S, 1, 5.4), 1.7, 2.3)), undefined, { fein: 0.15, e: 0.04, sprung: 0.4 }), teil("handL", "handschuh", weich(0.5, handoffen(S.hand[0], [-0.6, 0.35, 0.8], [0.2, -0.9, 0.3], { g: g * 1.05, spreiz: 0.8, krumm: 0.15 }), stab(naht(S, 0, 0.4), naht(S, 0, 4.4), 1.6, 2.3)), undefined, { fein: 0.15, e: 0.04, sprung: 0.4 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.2, 3.0, 2.2] })), teil("hoseR", "hose", hose(S, 1, { r: [4.2, 3.0, 2.2] })), stiefelpaar(S, { vor: -20, schaft: 0.34 }, { vor: 42, schaft: 0.34 }),
                teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0], 6.4, 0.45, 0.85), { nach: plus(S.H, [0, 2.4, 0.5]) }), riemen(rf, plus(S.H, [0.4, 6.8, 5]), [0.62, 0.78, 0], 0.85, 0.95)), undefined, { fein: 0.2, e: 0.06 }),
                teil("wurf", "gruen", dreh(fl.glas), Rf, { fein: 0.14, e: 0.04 }), teil("wurflappen", "lappen", dreh(fl.lappen), Rf, { fein: 0.14 }),
                teil("flaschen", "braun", vereint(...gurt.map(r => setze(kl.glas, r)), setze(gr.glas, an[1])), undefined, { fein: 0.15, e: 0.04 }), teil("flaschen2", "gruen", setze(gr.glas, an[0]), undefined, { fein: 0.15, e: 0.04 }), teil("lappen", "lappen", vereint(...gurt.map(r => setze(kl.lappen, r)), ...an.map(r => setze(gr.lappen, r))), undefined, { fein: 0.14 })
            ]
        }
    },
    malt: K => {
        const s = K.an("schoss"), z = K.z; for (const [x, y, r] of [[-1, -9, 1.6], [6, -14, 1.3], [3.4, -7, 0.9]]) s.fleck(klecks(z, x + 0.6, y, r), "#4C3222", 0.75, 2)
        s.naht([[-6.4, -2], [-7, -15.4], [1, -15.8], [9, -15.4]], { je: 14 }); K.an("schurz").naht([[-2.6, 8.0], [5.4, 8.2]], { je: 12 })
        const m = K.an("maske"); m.strich([[-7, 6], [-4, 8.2], [-0.4, 9]].map(p => p.map(v => v * K.e.zeug.k)), 3); m.strich([[2, -7], [3.4, -8.6], [5, -7.6]].map(p => p.map(v => v * K.e.zeug.k)), 3)
    },
    davor: K => {
        const [X, Y] = K.P([(K.k ? 6.6 : 6.4), 0, 0], K.e && K.b.teile.find(t => t.name === "wurf").raum), h = K.W * (K.k ? 0.2 : 0.18)
        K.hinter(flamme(K, X + h * 0.05, Y + h * 0.1, h, h * 0.62, { neig: 0.34, saat: 4 }))
        if (!K.k) for (let i = 0; i < 12; i++) { const a = K.z(), x = X + a * 90 + K.z.um(20), y = Y - h * 0.5 - K.z() * h * 0.9; K.hinter(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.6 + K.z() * 2.6).toFixed(1)}" fill="${i % 2 ? "#F29A2E" : "#D9531E"}"/>`) }
    }
}

// ---------------------------------------------------------------- Bouncer: car door as a shield, face in the window
BANDE.tuersteher = {
    stoffe: {
        ...KLEID, haut: hautstoff("#D09A74"), bart: haarstoff("#4E3B30", straehnen([0, -1, 2.4], [0, 0.15, 1], 50, 5, 0.16), { hell: "#85694F" }), jacke: stoff("#9A8259", { hell: "#C9B083" }), hose: stoff("#6F7F8A", { hell: "#9FAEB5" }), helm: metall("#8B9A8E", { rost: 2, hell: "#C2CCBC", licht: 0.78 }), tuer: stoff("#7FB0AC", { hell: "#B4D6CD", dunkel: "#53807F", tief: "#36585B", rost: 2, strichab: 0.36 }), rahmen: stoff("#C9CFC4", { hell: "#EEF0E4", dunkel: "#8D968F", rost: 1 }), innen: stoff("#6E6A60"), pistole: metall("#6B7478", { hell: "#AEB9BA", licht: 0.75 }), polster: stoff("#B3683E", { hell: "#DB9664" })
    },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.56 : 0.47, huefte: [0.6, -5.4, -3.4], brust: [-0.4, 5.0, -1.6], brustNick: 12, brustGier: -6, breit: 9.4, fussL: [-10.4, -25.8, 1.2], fussR: [10.6, -25.8, -4], handL: [-13.4, 1.4, 6.2], handR: k ? [3.6, 4.6, 9] : [4.6, 4.4, 10.4], polL: [-1, -0.2, -0.6], polR: [1, -0.6, -0.4], kopf: { gier: -4, nick: 4, roll: 2 }, kopfv: [-0.6, 0.6, 1.4] })
        const Z = kopfzeug(S, { breit: 1.12, kiefer: 0.14, kinn: 0.8, nasebreit: 0.45, hoecker: 0.5, brauen: 0.6, alter: 0.6, augengross: 1.15, hals: 7.4 }), T = Z.T, rf = rumpf(S, { dick: 1.34, bauch: 1.0 })
        const D = raum({ gier: 8, roll: 3, nick: -4, nach: k ? [-1.8, -5.6, 8.8] : [-2.2, -5.2, 9.2] }), aussen = [[-11.6, -15], [-12.8, -4], [-12.8, 7.2], [-7.6, 21.4], [9.4, 21.8], [12.4, 8.4], [12.4, -3], [10.4, -15.4]], loch = [[-10.8, 7.8], [-6.4, 19.6], [8.0, 20.0], [10.4, 8.4]]
        const w = (y) => 0.9 + 0.16 * max(0, 10 - abs(y + 3)) * 0.5, blech = (x, y, z) => { const v = brett(aussen, 0.95, 0.35)(x, y, z - 0.35 * cos(min(1.5, abs(y + 3) / 9))); return v }, l = brett(loch, 3, 0.3)
        const R = raumauf(S.hand[1], [-0.42, 0.04, 1]), pg = k ? 1.5 : 1.25
        return {
            zeug: Z, D, boden: -28.2, blick: { gier: -14, nick: k ? 15 : 7 }, rand: k ? [16, 16, 16, 20] : [28, 28, 28, 38],
            teile: [
                Z.teile, helm(Z, { rand: 1.4, tief: 2.4 }), T("riemchen", "leder", riemen(Z.kf, [0, -6, 0], [0, 0.35, 1], 0.6, 0.35), { e: 0.05 }), T("bart", "bart", bart({ g: Z.G, kf: Z.kf }, { dicke: 0.6, unten: 1.6, lang: 1.0, rillen: buendel(STRAHL(5, 36), 1, 0.6), schnauz: 0.9 }), { sprung: 0.25 }),
                teil("jacke", "jacke", beule(rf, knitter(8, [0.3, 0.26, 0.3], 0.6), 1.4), undefined, { e: 0.08 }), teil("aermelL", "jacke", aermel(S, 0, { r: [3.4, 2.8, 2.2] })), teil("aermelR", "jacke", aermel(S, 1, { r: [3.4, 2.8, 2.2] })), teil("schulterpolster", "polster", vereint(...[0, 1].map(i => beule(setze(schnitt(0.3, ei([0, 0, 0], [4.6, 3.6, 4.4]), halb([0, -0.6, 0], [0, -1, 0])), { nach: plus(S.schulter[i], [i ? 0.6 : -0.6, 0.6, 0]), roll: i ? -18 : 18 }), (x, y, z) => 0.16 * abs(sin(x * 1.5)), 1)))),
                teil("handL", "haut", faust(S.hand[0], [0.1, 1, 0], naht(S, 0), { g: 1.25, stange: 0.8 }), undefined, { fein: 0.16, e: 0.04, sprung: 0.4 }), teil("handR", "haut", faust(plus(S.hand[1], [0, -0.8, 0]), [0, 1, -0.25], naht(S, 1), { g: 1.2, stange: 0.6 }), undefined, { fein: 0.16, e: 0.04, sprung: 0.4 }),
                teil("pistole", "pistole", mass(vereint(quader([0, 1.1, 2.6], [0.55, 0.75, 3.6], 0.15), walze([0, 1.25, 5.8], [0, 1.25, 7.6], 0.5, 0.1), quader([0, -0.2, 1.2], [0.42, 0.5, 1.3], 0.1), quader([0, 2.0, 5.6], [0.14, 0.3, 0.3]), reif([0, -0.3, 2.2], [1, 0, 0], 0.7, 0.16)), pg), R, { fein: 0.13 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.8, 3.5, 2.5] })), teil("hoseR", "hose", hose(S, 1, { r: [4.8, 3.5, 2.5] })), stiefelpaar(S, { vor: -26, schaft: 0.44, breit: 1.15, r: [3, 2.4] }, { vor: 30, schaft: 0.44, breit: 1.15, r: [3, 2.4] }),
                teil("tuer", "tuer", ohne(0.15, blech, l, ei([-8.4, 1.6, 1.6], [2.2, 0.9, 0.9])), D, { fein: 0.2, e: 0.05 }), teil("fensterrahmen", "rahmen", ohne(0.1, brett(loch.map(([x, y]) => [x * 1.07 - 0.1, (y - 13.8) * 1.1 + 13.8]), 1.35, 0.2), brett(loch, 4, 0.3)), D, { fein: 0.18 }),
                teil("tuergriff", "rahmen", vereint(quader([-8.4, 1.7, 1.9], [2.0, 0.42, 0.35], 0.2), walze([-4.8, 1.6, 0.9], [-4.8, 1.6, 1.75], 0.7, 0.1), quader([0, -9.4, 1.35], [11.6, 0.7, 0.3], 0.2)), D, { fein: 0.16 }), teil("spiegel", "innen", vereint(stab([10.2, 7.6, 1], [13.6, 9.0, 2.4], 0.45), ei([14.8, 9.6, 2.6], [2.2, 1.6, 0.9])), D, { fein: 0.18 })
            ]
        }
    },
    malt: K => {
        const u = K.k ? 0.9 : 0.62
        K.gesicht(K.e.zeug, G => {
            falten(G, { stark: 0.6, saat: 3, stirn: 0.5, glabella: 1.6 }); nase(G, { kraft: 1.4 }); mund(G, { ecke: -0.5, rot: "#8A4A40", kraft: 1.3 })
            auge(G, -1, { offen: 0.5, unten: 0.4, iris: "#4A3A22", falte: 0, traene: 1, weiss: "#FBF3DE" }); auge(G, 1, { offen: 0.5, unten: 0.4, iris: "#4A3A22", falte: 0, traene: 1, weiss: "#FBF3DE" })
            braue(G, -1, { farbe: "#33261E", zug: -0.8, dicke: 1.2, wild: 0.7 }); braue(G, 1, { farbe: "#33261E", zug: -0.8, dicke: 1.2, wild: 0.7 }); narbe(G, [[2.2, 6], [3.2, 3], [4.2, 0], [4.6, -4]], { w: 9 })
        }, u)
        const t = K.an("tuer"), z = K.z
        // Beads, bullet holes, scratches, a painted symbol
        t.strich([[-12.2, -1.6], [0, -1.2], [12, -1.4]], 3.4); t.strich([[-11.6, -12.6], [0, -12.4], [10.4, -12.8]], 3)
        for (const [x, y] of [[-3.4, -5.4], [5.6, 3.6], [8.2, -6], [2, -7], [-7, -10.8]]) { t.fleck(klecks(z, x, y, 0.95, { n: 9 }), "#C9D8CF", 1, 2); t.fleck(klecks(z, x + 0.1, y - 0.1, 0.5, { n: 8 }), "#23282A", 1, 2); for (let i = 0; i < 4; i++) { const a = z() * 6.3; t.strich([[x + cos(a) * 0.9, y + sin(a) * 0.9], [x + cos(a) * 1.9, y + sin(a) * 1.9]], 2.4) } }
        t.strich([[4, 5.6], [0.6, 2.2], [-2, 1.4]], 3, { farbe: "#E9F2EA" }); t.strich([[5, 5.2], [2, 1.6]], 2.4, { farbe: "#E9F2EA" })
        if (!K.k) { t.strich([[2.6, -3.4], [5, -8.4]], 9, { farbe: "#B5432A" }); t.strich([[6.6, -3.2], [3.4, -8.8]], 9, { farbe: "#B5432A" }) } else { t.strich([[1.6, -2.6], [6, -9.4]], 12, { farbe: "#B5432A" }); t.strich([[7, -2.4], [1.4, -9.6]], 12, { farbe: "#B5432A" }) }
    }
}

// ---------------------------------------------------------------- Chain captain: megaphone at the mouth, chain whirling
BANDE.kettenboss = {
    stoffe: {
        ...KLEID, haut: hautstoff("#C98E66"), haar: haarstoff("#3F3430", strichfeld(0.5, 1, 0.3, 0.42), { hell: "#7C6A5E" }), mantel: stoff("#8C5038", { hell: "#C07A56", dunkel: "#5C3428", tief: "#3A2320" }), fell: stoff("#C7B38A", { hell: "#EADCB6", dunkel: "#8C784F", strich: null }), hemd: stoff("#B7AE94", { hell: "#DDD6BC" }), hose: stoff("#6F7468", { hell: "#A0A694" }), kette: metall("#A3ACA8", { hell: "#E3E8DE", dunkel: "#66706F", licht: 0.72 }), horn: metall("#E0A23C", { hell: "#FBDD8C", dunkel: "#A9682A", rost: 1 }), innen: stoff("#7E4A26", { strich: null }), gold: metall("#D9A33C")
    },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.52 : 0.43, huefte: [0.4, -2.4, -1], huefteGier: -6, brust: [0, 8.6, -0.8], brustGier: 10, brustRoll: -4, brustNick: -4, breit: 8.8, fussL: [-7.2, -25.8, 4], fussR: [7.6, -25.8, -3.4], handL: k ? [-6.4, 13.4, 13] : [-7.2, 15.2, 12.4], handR: k ? [15.4, 15, 1] : [17.6, 17, 0], polL: [-0.8, -0.9, 0], polR: [0.7, -0.8, -0.2], kopf: { gier: -20, nick: -8, roll: -6 }, kopfv: [0, 1.2, 0.3] })
        const Z = kopfzeug(S, { breit: 1.04, kiefer: 0.12, brauen: 0.5, nasebreit: 0.3, alter: 0.5, augengross: 1.2, hals: 6.6 }), T = Z.T, rf = rumpf(S, { dick: 1.24, bauch: 0.5 }), g = k ? 1.35 : 1.15
        const m = S.kopf.hin([0, -7 * Z.k, 11.5 * Z.k]), ri = eins(minus(S.kopf.hin([0, -5 * Z.k, 40 * Z.k]), m)), M = t => plus(m, ri, t), ho = k ? 1.35 : 1.15
        const mantel = weich(1, beule(rf, knitter(4, [0.3, 0.24, 0.3], 0.5), 1.4)), schoss = rock(plus(S.H, [0, 3.4, -0.4]), plus(S.H, [0.6, -17, -2.4]), 5.8, 11.8, { falten: 8, tiefe: 1.5, d: 0.4, saat: 5, spalt: [0, 0.95], saum: 1.2, platt: 0.85 })
        const o = S.hand[1], kr = k ? 1.35 : 1, bahn = k ? [plus(o, [-0.2, -1.2, 0.4]), o, plus(o, [1.4, 5, 0]), plus(o, [6, 9.6, 0]), plus(o, [12.4, 8.6, 0]), plus(o, [15.4, 2.6, 0]), plus(o, [14.6, -4, 0])] : [plus(o, [3.4, -8.6, 1]), plus(o, [3.6, -4.4, 1.2]), plus(o, [2.2, -1.2, 0.6]), o, plus(o, [-2.6, 2.4, -0.4]), plus(o, [-6.4, 7.4, -2]), plus(o, [-13, 11.6, -4]), plus(o, [-20, 12.6, -5]), plus(o, [-25, 11.8, -5])], ende = bahn[bahn.length - 1]
        const Cb = (x, y, z) => S.Rc.hin([x, y, z])
        return {
            zeug: Z, boden: -28.2, blick: { gier: k ? -16 : -18, nick: k ? 15 : 6 }, rand: k ? [16, 16, 16, 20] : [26, 26, 26, 38],
            teile: [
                Z.teile, T("kamm", "haar", beule(schlauch([[0, 8.4, 8.2, 1.4], [0, 13.4, 4.4, 2.2], [0, 14.6, -2.6, 2.4], [0, 11.6, -8.6, 2.2], [0, 5, -11, 1.6]]), buendel(strichfeld(0.1, 0.4, 1, 1.5), 1, 0.9), 1.4), { fein: 0.12 }), T("bart", "haar", bart({ g: Z.G, kf: Z.kf }, { dicke: 0.6, unten: 1.8, lang: 2.6, rillen: buendel(STRAHL(5, 30), 1, 0.7), schnauz: 0.7 }), { sprung: 0.25 }), T("ohrringe", "gold", spiegel(reif([8.0, -4.6, -0.2], [0.4, 0.1, 1], 1.4, 0.35)), { fein: 0.07 }),
                teil("mantel", "mantel", mantel, undefined, { e: 0.08 }), teil("schoss", "mantel", schoss, undefined, { e: 0.08, fein: 0.28 }), teil("hemd", "hemd", platte(rf, [Cb(-2.6, 6, 0), Cb(2.8, 6, 0), Cb(2.6, -6, 0), [3, -4], [-2.6, -4], Cb(-2.6, -6, 0)].map(p => [p[0], p[1]]), 0.3), undefined, { e: 0.08 }),
                teil("aermelL", "mantel", aermel(S, 0, { r: [3.2, 2.6, 2.2] })), teil("aermelR", "mantel", aermel(S, 1, { r: [3.2, 2.6, 2.2], bis: k ? 0.88 : 0.72 })), k ? null : teil("unterarm", "haut", armform(S, 1, { r: [2, 1.8, 1.4], bis: 0.95 }), undefined, { fein: 0.2 }), k ? null : teil("armband", "leder", reif(mitte(S.ellbogen[1], S.hand[1], 0.8), minus(S.hand[1], S.ellbogen[1]), 1.7, 0.4, 0.9), undefined, { fein: 0.18 }),
                teil("kragen", "fell", beule(vereint(setze(reif([0, 0, 0], [0, 1, 0.42], 5.6, 2.0, 1.8), { nach: plus(S.hals, [0, -1.2, 0]) }), schlauch([[...Cb(-5.2, 5, 3.2), 1.9], [...Cb(-4.2, 0.6, 5.0), 1.6], [...Cb(-3.4, -4, 5.2), 1.0]]), schlauch([[...Cb(5.2, 5, 3.2), 1.9], [...Cb(4.4, 0.6, 5.0), 1.6], [...Cb(3.6, -4, 5.2), 1.0]])), (x, y, z) => 0.3 * sin(x * 3.1 + y) * sin(y * 2.7 + z * 2), 1), undefined, { fein: 0.24 }),
                teil("handL", "haut", faust(M(4.4 * ho), [0, 1, 0.1], naht(S, 0), { g, stange: 1.0 }), undefined, { fein: 0.15, e: 0.04, sprung: 0.4 }), teil("handR", "haut", k ? faust(o, [0.05, 1, 0], naht(S, 1), { g, stange: 0.7 }) : faust(o, [-0.86, 0.5, -0.1], naht(S, 1, 2.0), { g: 1.36, stange: 0.75 }), undefined, { fein: 0.15, e: 0.04, sprung: 0.4 }),
                teil("megafon", "horn", vereint(trichter(M(0.6), M(12.5 * ho), 1.0 * ho, 4.6 * ho, 0.35), walze(M(0), M(2.4), 1.5 * ho, 0.3), reif(M(12.4 * ho), ri, 4.6 * ho, 0.5), quader(plus(M(4), [0, -1.8, 0]), [0.7, 1.6, 0.9], 0.3)), undefined, { fein: 0.18 }), teil("schlund", "innen", walze(M(9 * ho), M(9.5 * ho), 2.9 * ho), undefined, { fein: 0.2 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.2, 3.0, 2.2] })), teil("hoseR", "hose", hose(S, 1, { r: [4.2, 3.0, 2.2] })), stiefelpaar(S, { vor: -18, schaft: 0.6, r: [2.9, 2.3] }, { vor: 26, schaft: 0.6, r: [2.9, 2.3] }),
                teil("schwung", "kette", kette(bahn, 1.25 * kr, 0.36 * kr), undefined, { fein: 0.13, e: 0.03, sprung: 0.5 }), teil("haken", "kette", mass(vereint(schlauch([[0, 2.6, 0, 0.55], [0, 0, 0, 0.7], [-1.6, -2.2, 0, 0.75], [-3.6, -0.6, 0, 0.6], [-3.6, 1.6, 0, 0.12]]), reif([0, 3.2, 0], [0, 0, 1], 0.9, 0.35)), 1.3 * kr), raum({ roll: k ? 170 : -68, nach: plus(ende, k ? [0, -2.6, 0] : [-4.4, -1.8, 0]) }), { fein: 0.14 }),
                teil("umhang", "kette", vereint(...[kette([Cb(-7.4, 5.6, 1.5), Cb(-5.4, 1.4, 5.6), Cb(0, -3.2, 6.6), Cb(4.6, -6.8, 5.4), plus(S.H, [7, 1, 1])], 1.0 * kr, 0.3 * kr), k ? null : kette([Cb(7.4, 5.6, 1.5), Cb(5.4, 1.4, 5.6), Cb(0.4, -2.8, 7.0), Cb(-4.4, -6.8, 5.6), plus(S.H, [-7, 1, 1.4])], 1.0 * kr, 0.3 * kr)].filter(Boolean)), undefined, { fein: 0.13, e: 0.03, sprung: 0.5 }),
                teil("guertel", "leder", setze(reif([0, 0, 0], [0, 1, 0], 6.3, 0.5, 1.0), { nach: plus(S.H, [0, 2.6, 0.2]) }), undefined, { fein: 0.2 }), teil("schnalle", "gold", quader(plus(S.H, [-0.2, 2.6, 5.4]), [1.5, 1.4, 0.7], 0.3), undefined, { fein: 0.16 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => {
            falten(G, { stark: 0.6, saat: 3, stirn: 0.4, glabella: 1.6 }); nase(G, { kraft: 1.3 })
            auge(G, -1, { offen: 0.6, unten: 0.42, iris: "#4A3A22", falte: 0, traene: 0.8, neig: 0.2, weiss: "#FBF3DE" }); auge(G, 1, { offen: 0.6, unten: 0.42, iris: "#4A3A22", falte: 0, traene: 0.8, neig: 0.2, weiss: "#FBF3DE" })
            braue(G, -1, { farbe: "#2E2420", zug: -0.9, dicke: 1.1, wild: 0.6 }); braue(G, 1, { farbe: "#2E2420", zug: -0.9, dicke: 1.1, wild: 0.6 })
            for (let i = 0; i < 3; i++) G.strich([[4.4 + i * 0.7, 7 - i * 0.7], [5.4 + i * 0.6, 5 - i * 0.6], [5 + i * 0.7, 3.4 - i * 0.6]], 5, { farbe: "#3D5560", o: 0.9 })
        }, K.k ? 0.85 : 0.6)
        const s = K.an("schoss"); for (const x of [-7.4, -4.6, 6, 8.6]) s.strich([[x * 0.8, -2], [x, -10], [x * 1.12, -18]], 3.2)
    },
    davor: K => { K.dazu(zotteln(K, "kragen", K.k ? 26 : 90, (x, y) => [x * 0.12, y > 14 ? 0.7 : -0.8], { hell: "#F6ECCB", dunkel: "#5E4C32", lang: 1.5, saat: 5, rand: 0.5 })) }
}

// ---------------------------------------------------------------- The conductor: giant in a railway uniform, red lantern, signal paddle
BANDE.b_schaffner = {
    stoffe: {
        ...KLEID, haut: hautstoff("#D3A07C"), haar: haarstoff("#CDC3AE", strichfeld(1, 0.8, 0.2, 0.3), { hell: "#F1EAD6", dunkel: "#978C7A" }), rockstoff: stoff("#5F7386", { hell: "#93A7B3", dunkel: "#3F4F61", tief: "#2B3644" }), hose: stoff("#566472", { hell: "#83919A", dunkel: "#3A4551", tief: "#293039" }), muetze: stoff("#5F7386", { hell: "#93A7B3", dunkel: "#3F4F61" }), band: stoff("#B8371F", { hell: "#E2694A", strich: null }), schirm: stoff("#3E3C40", { hell: "#A6A8AA", glanz: 0.25, strich: null }), gold: metall("#D9A33C", { hell: "#FBE093" }),
        rot: stoff("#C23A22", { hell: "#EE7450", strich: null }), weiss: stoff("#EFE7D2", { hell: "#FFFBEC", dunkel: "#BDB39A" }), licht: stoff("#F0512E", { hell: "#FFC58A", dunkel: "#D2331C", tief: "#B02A18", licht: 0.4, schatten: 0.12, tiefab: 0.02, strich: null, kreuz: null, korn: 0 }), blech: metall("#8A9488", { rost: 1, hell: "#C6CDBD", licht: 0.78 }), futter: stoff("#A5503A")
    },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.54 : 0.44, huefte: [0, -3.0, -1], huefteGier: -4, brust: [0, 7.2, -0.6], brustGier: -6, brustRoll: 2, breit: 9.6, arm: 9.8, unter: 9.2, fussL: [-6.8, -25.8, 4.6], fussR: [7.4, -25.8, -2.6], handL: k ? [-15.4, 0.4, 9] : [-18.0, -1.6, 7.6], handR: k ? [15.8, 7.8, 9] : [17.0, 9.6, 8], polL: [-1, -0.25, -0.5], polR: [0.7, -1, -0.2], kopf: { gier: -10, nick: 1, roll: 3 }, kopfv: [0, 5.4, 1.5] })
        const Z = kopfzeug(S, { breit: 1.1, kiefer: 0.18, kinn: 0.9, brauen: 0.6, nasebreit: 0.35, naselang: 0.4, hoecker: 0.4, alter: 0.9, augengross: 1.1, hals: 7.6, wangen: 0.4 }), T = Z.T, rf = rumpf(S, { dick: 1.42, bauch: 0.7, taille: 1.02 }), g = k ? 1.6 : 1.4, C = (x, y, z) => S.Rc.hin([x, y, z])
        const rs = beule(rf, knitter(4, [0.24, 0.2, 0.24], 0.45), 1.4), schoss = rock(plus(S.H, [0, 3.2, -0.2]), plus(S.H, [0.4, -14.6, -1]), 7.4, 11.6, { falten: 7, tiefe: 1.2, d: 0.45, saat: 5, spalt: [-0.1, 0.42], saum: 0.3, platt: 0.8 })
        const lg = k ? 1.35 : 1.15, L = plus(S.hand[0], [0, -7.5 * lg, 0]), la = f => setze(mass(f, lg), { nach: L }), o = S.hand[1], ka = eins(k ? [-0.02, -1, 0.1] : [-0.16, -1, 0.1]), kp = t => plus(o, ka, t), kn = k ? 1.3 : 1.1, scheibe = kp(-10.4 * kn), kr = [0.05, 0.1, 1]
        return {
            zeug: Z, L, lg, scheibe, kr, kn, boden: -28.2, blick: { gier: k ? -10 : -12, nick: k ? 14 : 5 }, rand: k ? [14, 14, 14, 18] : [18, 16, 18, 30],
            teile: [
                Z.teile, schirmmuetze(Z), T("kokarde", "gold", vereint(ei([0, 11.4, 7.6], [1.9, 1.9, 0.9]), spiegel(stab([1.8, 11.4, 7.4], [4.8, 12.6, 6.6], 0.7, 0.2))), { fein: 0.09 }), T("schnauz", "haar", beule(spiegel(schlauch([[0.2, -4.6, 10.6, 0.8], [1.6, -5.4, 10.2, 1.35], [3.6, -7.2, 8.8, 1.5], [5.0, -9.8, 7.4, 1.2], [5.6, -12.4, 6.8, 0.15]])), buendel(strichfeld(0.5, 1, 0.2, 0.8), 1, 0.4), 1), { fein: 0.1 }), T("kotelett", "haar", spiegel(schlauch([[7.2, 2.4, 1.6, 0.9], [7.3, -1.6, 2.4, 1.2], [6.8, -5.4, 3.4, 1.0], [6.2, -7.4, 4.4, 0.2]])), { fein: 0.1 }),
                teil("rock", "rockstoff", rs, undefined, { e: 0.08 }), teil("schoss", "rockstoff", schoss, undefined, { e: 0.08, fein: 0.28 }), teil("aermelL", "rockstoff", aermel(S, 0, { r: [3.7, 3.0, 2.5], saat: 2 })), teil("aermelR", "rockstoff", aermel(S, 1, { r: [3.7, 3.0, 2.5], saat: 7 })), teil("aufschlag", "band", vereint(...[0, 1].map(i => walze(mitte(S.ellbogen[i], S.hand[i], 0.62), mitte(S.ellbogen[i], S.hand[i], 0.84), 3.0, 0.4)))),
                teil("kragen", "band", setze(mass(kragenrohr({ unten: -20.4, oben: -13.6, r: [8.6, 7.9], d: 0.5, kipp: 0.35, spalt: [0.4, 1.2] }), Z.k * 1.04), S.kopf.m ? { nach: plus(S.kopf.hin([0, 0, 0]), [0, 0, 0]) } : {}), undefined, { fein: 0.14 }),
                teil("epauletten", "gold", vereint(...[0, 1].map(i => { const R = { nach: plus(S.schulter[i], [i ? -0.4 : 0.4, 3.0, 0]), roll: i ? -14 : 14 }; return setze(vereint(quader([0, 0, 0], [3.4, 0.4, 2.0], 0.3), ...Array.from({ length: 7 }, (_, j) => stab([(i ? 1 : -1) * 3.2, -0.2, -1.8 + j * 0.6], [(i ? 1 : -1) * 3.7, -2.4, -1.8 + j * 0.6], 0.3))), R) })), undefined, { fein: 0.14 }),
                teil("knoepfe", "gold", vereint(...[4.6, 1.4, -1.8, -5].flatMap(y => [-1, 1].map(s => { const p = C(s * (2.9 - 0.12 * (4 - y)), y, 4); let z0 = 16; for (let i = 0; i < 60; i++) { const d = rs(p[0], p[1], z0); if (d < 0.05) break; z0 -= d * 0.8 } return ei([p[0], p[1], z0 + 0.1], [0.85, 0.85, 0.6]) }))), undefined, { fein: 0.13 }),
                teil("guertel", "leder", setze(reif([0, 0, 0], [0, 1, 0], 7.9, 0.5, 1.1), { nach: plus(S.H, [0, 2.6, 0.2]) }), undefined, { fein: 0.22 }), teil("schnalle", "gold", quader(plus(S.H, [0, 2.6, 6.6]), [1.8, 1.6, 0.8], 0.3), undefined, { fein: 0.18 }), teil("tasche", "leder", (() => { const t = tasche(plus(S.H, [8.2, -2.4, 4.8]), [0.7, 0, 1], [2.6, 2.8, 1.2]); return vereint(t.sack, t.klappe) })(), undefined, { fein: 0.2 }),
                teil("handL", "haut", faust(S.hand[0], [1, 0, 0.12], naht(S, 0), { g, stange: 0.45 }), undefined, { fein: 0.17, e: 0.05, sprung: 0.4 }), teil("handR", "haut", faust(o, ka, naht(S, 1), { g, stange: 0.6 }), undefined, { fein: 0.17, e: 0.05, sprung: 0.4 }),
                // Lantern
                teil("laterne", "blech", la(vereint(walze([0, -5.6, 0], [0, -4.4, 0], 3.3, 0.3), walze([0, 2.6, 0], [0, 3.6, 0], 3.3, 0.3), weich(0.5, walze([0, 3.4, 0], [0, 4.6, 0], 2.2, 0.4), walze([0, 4.4, 0], [0, 6, 0], 1.3, 0.3)), ...[0, 1, 2, 3].map(i => stab([2.9 * cos(i * PI / 2 + 0.6), -4.6, 2.9 * sin(i * PI / 2 + 0.6)], [2.9 * cos(i * PI / 2 + 0.6), 2.8, 2.9 * sin(i * PI / 2 + 0.6)], 0.35)), schlauch([[-2.8, 3, 0, 0.3], [-2.2, 7, 0, 0.3], [0, 7.6 / 1, 0, 0.3], [2.2, 7, 0, 0.3], [2.8, 3, 0, 0.3]])))), teil("laternenglas", "licht", la(walze([0, -4.4, 0], [0, 2.8, 0], 2.5, 0.4)), undefined, { schatten: false }),
                // Paddle
                teil("stiel", "holz", walze(kp(5.4), kp(-5.7 * kn), 0.62, 0.2), undefined, { fein: 0.16 }), teil("kelle", "weiss", walze(plus(scheibe, kr, -0.5), plus(scheibe, kr, 0.5), 5.2 * kn, 0.2), undefined, { fein: 0.18 }), teil("kellenrand", "rot", vereint(reif(plus(scheibe, kr, 0.1), kr, 4.7 * kn, 0.75, 0.8), walze(plus(scheibe, kr, 0.3), plus(scheibe, kr, 0.8), 2.0 * kn, 0.1)), undefined, { fein: 0.16 }),
                teil("pfeifenkette", "gold", kette([C(-3.4, 4.4, 6), C(-4.6, 1.0, 7), C(-6.2, 0.6, 6.4), C(-7.4, 3, 4.6)], 0.6, 0.18), undefined, { fein: 0.1, kontur: 0.8 }),
                teil("hoseL", "hose", hose(S, 0, { r: [5.0, 3.6, 2.6], saat: 4 })), teil("hoseR", "hose", hose(S, 1, { r: [5.0, 3.6, 2.6], saat: 9 })), stiefelpaar(S, { vor: -20, schaft: 0.66, breit: 1.2, r: [3.3, 2.6] }, { vor: 22, schaft: 0.66, breit: 1.2, r: [3.3, 2.6] })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => {
            falten(G, { stark: 0.95, saat: 3, stirn: 0, glabella: 1.6, wange: 0.6 }); nase(G, { kraft: 1.3 })
            auge(G, -1, { offen: 0.42, unten: 0.36, iris: "#7FA3AC", falte: 0, traene: 1.2, neig: 0.06, weiss: "#FBF3DE" }); auge(G, 1, { offen: 0.42, unten: 0.36, iris: "#7FA3AC", falte: 0, traene: 1.2, neig: 0.06, weiss: "#FBF3DE" })
            braue(G, -1, { farbe: "#B9B2A4", zug: -0.7, dicke: 1.2, wild: 0.9 }); braue(G, 1, { farbe: "#B9B2A4", zug: -0.7, dicke: 1.2, wild: 0.9 })
        }, K.k ? 0.8 : 0.6)
        const r = K.an("rock"); r.strich([[0.6, 12.6], [0.3, 6], [0.4, 0]], 4); r.strich([[-9, 6], [-7.4, 3], [-8, 0]], 3.4); r.strich([[9.6, 6], [8, 2.6], [8.4, 0]], 3.4)
        const s = K.an("schoss"); for (const x of [-8, -5, 6, 9]) s.strich([[x * 0.8, -1.4], [x, -8], [x * 1.12, -16]], 3.6); s.strich([[-10, -14.4], [0, -15.4], [11, -14.4]], 4, { farbe: "#D9A33C" })
        const n = K.an("tasche"); n.knopf(8.6, -2.6, 0.5, "#D9A33C")
    },
    davor: K => {
        const e = K.e, [X, Y] = K.P(plus(e.L, [0, -0.8 * e.lg, 2.6 * e.lg])), q = K.s * e.lg
        // Flame behind glass and rays of light
        K.dazu(`<ellipse cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" rx="${(q * 1.15).toFixed(1)}" ry="${(q * 1.7).toFixed(1)}" fill="#FFD9A0"/><ellipse cx="${X.toFixed(1)}" cy="${(Y + q * 0.3).toFixed(1)}" rx="${(q * 0.55).toFixed(1)}" ry="${(q * 0.95).toFixed(1)}" fill="#FFF7DA"/>`)
        if (!K.k) for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + 0.1, r1 = q * 6.6, r2 = q * (7.8 + (i % 2) * 1.5); K.hinter(K.feder([[X + cos(a) * r1, Y + sin(a) * r1], [X + cos(a) * r2, Y + sin(a) * r2]], 5, { farbe: "#D9482A" })) }
    }
}
