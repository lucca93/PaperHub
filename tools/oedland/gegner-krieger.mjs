// Distance view, deserter, plus for the battlefield only: the player character and the mercenary of the Chain Guild.
import { F, form, linie } from "./stift.mjs"
import { beule, dick, ei, gemerkt, halb, kugel, platte, quader, raum, reif, riemen, schlauch, schnitt, spiegel, stab, teil, vereint, walze, weich } from "./plastik.mjs"
import { auge, bart, braue, buendel, falten, haar, haarstoff, hautstoff, kapuze, knitter, kragenrohr, metall, mund, narbe, nase, stoff, stoppeln, straehnen, STRAHL, strichfeld } from "./kopf.mjs"
import { armform, eins, entlang, faust, kopfzeug, laub, linkefaust, mass, minus, mitte, plus, rock, rumpf, setze, skelett, streifen } from "./gegnerbau.mjs"
import { aermel, brett, flinte, hose, KLEID, schal, stiefelpaar, tasche } from "./gegner-ruest.mjs"
import { helm } from "./gegner-bande.mjs"

const { abs, sin, cos, PI, max, min, sqrt } = Math
export const KRIEGER = {}
export const gelenkpunkt = (S, i, d = 2.5) => plus(S.hand[i], eins(minus(S.ellbogen[i], S.hand[i])), d)
const taschen = (S, liste, g = [1.35, 1.5, 0.8]) => vereint(...liste.map(([x, y, z, nx]) => { const t = tasche(plus(S.H, [x, y, z]), [nx, 0, 0.8], g); return vereint(t.sack, t.klappe) }))

// ---------------------------------------------------------------- Distance view: kneeling under camouflage netting, long barrel on the knee
KRIEGER.fernblick = {
    stoffe: {
        ...KLEID, haut: hautstoff("#D09A74"), jacke: stoff("#8B8A5C", { hell: "#BDBB86" }), hose: stoff("#9A8762", { hell: "#C8B68C" }), netz: stoff("#76824C", { hell: "#A6B06E", dunkel: "#525C36", tief: "#333B26", strich: strichfeld(0.7, 0.7, 0.2, 0.5), strichab: 0.6 }), tuch: stoff("#A9774A", { hell: "#D6A472" }), handschuh: stoff("#6E5038", { hell: "#A47E58" }), linse: metall("#7FC0CC", { hell: "#F2FFFF", glanz: 0.3 })
    },
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.54 : 0.44, huefte: [1, -13.2, -2.6], huefteGier: 22, brust: [-0.4, -3.4, 0.4], brustGier: 26, brustNick: 16, breit: 7.2, fussL: [-4.6, -25.8, 9.4], fussR: [7.4, -25, -13.4], handL: [-4.4, -1.6, 14.6], handR: [1.6, -1.0, 6.4], polL: [-0.4, -1, 0], polR: [1, -0.5, -0.1], kniepolL: [-0.25, 0.7, 1], kniepolR: [0.35, -0.3, 1], kopf: { gier: 6, nick: 6, roll: -7 }, kopfv: [0.1, 2.6, 1.8] })
        const Z = kopfzeug(S, { breit: 1.0, kiefer: 0.05, alter: 0.4, augengross: 1.2, hals: 5 }, { ohren: false }), T = Z.T, rf = rumpf(S, { dick: 1.12 }), m = eins([-0.36, 0.02, 1]), Rw = entlang(plus(S.hand[1], [0, 1.6, 0]), plus(plus(S.hand[1], [0, 1.6, 0]), m), [0, 1, 0]), g = k ? 1.14 : 1, wg = k ? 1.35 : 1.2
        const grob = (x, y, z) => 0.55 * sin(x * 0.9 + y * 0.5) * sin(y * 0.8 + z * 0.7)
        const umhang = beule(weich(1.4, schnitt(0.8, dick(rf, 1.1), (x, y, z) => (z - 3.6 - 0.25 * (y + 4)) * 0.8), rock(plus(S.C, [0.4, 1.6, -2.4]), plus(S.H, [1.4, -11.4, -5.4]), 7.6, 12.4, { falten: 7, tiefe: 1.3, d: 0.5, saat: 6, spalt: [0, 1.35], saum: 2, platt: 0.85 }), ei(plus(S.schulter[0], [-0.4, 0.4, -0.6]), [3.6, 3.2, 3.8]), ei(plus(S.schulter[1], [0.4, 0.4, -0.6]), [3.6, 3.2, 3.8])), grob, 1.4)
        const zw = plus(Rw.hin([12.4 * wg, 0.6, 0]), [0, 0, 0])
        return {
            zeug: Z, Rw, wg, boden: -28.2, blick: { gier: k ? -40 : -44, nick: k ? 16 : 6 }, rand: k ? [18, 20, 18, 22] : [30, 40, 30, 44],
            teile: [
                Z.teile[0], Z.teile[2], T("kapuze", "netz", beule(kapuze({ weit: 1.06, vor: 5.4, kipp: -0.16 }), (x, y, z) => 0.7 * sin(x * 0.7 + y * 0.4) * sin(y * 0.6 + z * 0.5), 1.4), { fein: 0.14 }), T("tuch", "tuch", schnitt(0.4, dick(Z.kf, 0.7), (x, y, z) => (y + 2.6 + 0.12 * z * 0) * 0.9, (x, y, z) => (-2 - z) * 0.9), { fein: 0.12 }),
                teil("jacke", "jacke", beule(rf, knitter(6, [0.36, 0.3, 0.36], 0.45), 1.3), undefined, { e: 0.08 }), teil("umhang", "netz", umhang, undefined, { fein: 0.3, e: 0.08 }), teil("aermelL", "jacke", aermel(S, 0, { r: [2.6, 2.1, 1.7] })), teil("aermelR", "jacke", aermel(S, 1, { r: [2.6, 2.1, 1.7] })),
                teil("handR", "handschuh", faust(plus(S.hand[1], [-0.3, 0.2, 0]), [0.05, 1, -0.35], gelenkpunkt(S, 1), { g, stange: 0.6 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "handschuh", faust(plus(S.hand[0], [0.1, 0.9, 0]), m, gelenkpunkt(S, 0), { g, stange: 0.95 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.0, 2.9, 2.0], saat: 8 })), teil("hoseR", "hose", hose(S, 1, { r: [4.0, 2.9, 2.0], saat: 9, bis: 0.8 })), stiefelpaar(S, { vor: -14, schaft: 0.5 }, { vor: 20, heben: 62, schaft: 0.4 }),
                teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0.1], 5.4, 0.4, 0.8), { nach: plus(S.H, [0, 2.8, 0]) }), taschen(S, [[-4.8, 1, 3.4, -0.6], [-1.2, 0.8, 5.2, 0]])), undefined, { fein: 0.18 }),
                flinte(Rw, { art: "scharf", g: wg, lauf: k ? 16 : 22 }), teil("optiklinse", "linse", mass(walze([7.4, 2.9, 0], [7.7, 2.9, 0], 0.7), wg), Rw, { fein: 0.1 }), teil("laufwickel", "netz", mass(vereint(...[0.5, 0.58, 0.66].map((t, i) => reif([(k ? 16 : 22) * t + i * 0.6, 1.25, 0], [1, 0.2, 0], 0.55, 0.35))), wg), Rw, { fein: 0.12 }),
                teil("zweibein", "stahl", vereint(stab(zw, plus(zw, [-3.2, -6.4, 1.6]), 0.4, 0.35), stab(zw, plus(zw, [2.6, -6.4, 2.6]), 0.4, 0.35)), undefined, { fein: 0.13 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => {
            // Camouflage paint in slanted stripes across forehead, nose and cheek
            for (const [a, b, w] of [[[-6, 6.6], [6.4, 4.6], 15], [[1.6, -1.8], [7.4, -3.4], 14], [[-1.6, 1.4], [1.8, 0.4], 10]]) G.strich([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.3], b], w, { farbe: "#5F6B42", o: 0.92 })
            nase(G, { kraft: 0.9 }); auge(G, 1, { offen: 0.34, unten: 0.28, iris: "#4A3F22", falte: 0, traene: 0.6, weiss: "#FBF3DE" }); auge(G, -1, { offen: 0.5, unten: 0.4, iris: "#7B6A3A", falte: 0, traene: 0.6, weiss: "#FBF3DE" }); braue(G, -1, { farbe: "#3A2A1E", zug: -0.5, dicke: 0.8 }); braue(G, 1, { farbe: "#3A2A1E", zug: -0.7, dicke: 0.8 }) }, K.k ? 0.85 : 0.6)
    },
    davor: K => {
        const farben = ["#6B7440", "#8D9656", "#B9BC78", "#474E2F"], braun = ["#8A6A40", "#A98A58", "#CFB482", "#5B452C"], n = K.k ? 0.32 : 1
        K.dazu(laub(K, ["umhang", "kapuze"], 150 * n, { farben, gross: K.k ? 1.5 : 1.15, saat: 4, rand: 0.5, spitz: 0.3 }), laub(K, ["umhang", "kapuze"], 60 * n, { farben: braun, gross: K.k ? 1.6 : 1.25, saat: 9, rand: 0.5, spitz: 0.24 }), laub(K, "laufwickel", K.k ? 3 : 10, { farben, gross: 1.2, saat: 5, rand: 1, spitz: 0.3 }))
        // Flash of the optics
        const [x, y] = K.P([7.9 * K.e.wg, 2.9 * K.e.wg, 0], K.raum("optiklinse")), r = K.s * (K.k ? 2.2 : 1.7); K.dazu(`<path d="M${x} ${y - r}L${x + r * 0.18} ${y - r * 0.18}L${x + r} ${y}L${x + r * 0.18} ${y + r * 0.18}L${x} ${y + r}L${x - r * 0.18} ${y + r * 0.18}L${x - r} ${y}L${x - r * 0.18} ${y - r * 0.18}Z" fill="#FFFFFF" stroke="#3E7F96" stroke-width="${2.4 * K.dk}"/>`)
    }
}

// ---------------------------------------------------------------- Deserter: upright in the dark coat of the Watch, the badge is missing
KRIEGER.deserteur = {
    ruhe: 1,
    stoffe: {
        ...KLEID, haut: hautstoff("#DBA882"), mantel: stoff("#4D6073", { hell: "#7F95A5", dunkel: "#354353", tief: "#232D39" }), kragen: stoff("#4D6073", { hell: "#7F95A5", dunkel: "#354353", tief: "#232D39" }), jacke: stoff("#8D9A97", { hell: "#C0CBC4" }), hose: stoff("#8B9794", { hell: "#BCC6BF", dunkel: "#626D6C" }), leder: stoff("#A0713F", { hell: "#D6A56C" }), helm: metall("#A9B9BB", { rost: 1, hell: "#E2EAE4", dunkel: "#74868C", licht: 0.72 }), flick: stoff("#E9EDE4", { hell: "#FFFFFA", dunkel: "#B6C0BC", strich: null }), gruen: metall("#7E8F52"), holz: stoff("#5E6466", { hell: "#9BA3A2", strichab: 0.4 }), klinge: metall("#C9D2CF", { hell: "#FFFFFF" }), messing: metall("#D0A24A")
    },
    bau: ({ k }) => {
        // Upright in the long coat, the rifle with bayonet held from the hip
        const m = eins([-0.86, 0.1, 0.5]), hr = k ? [4.6, 0.4, 7.8] : [4.8, 0.6, 7.6], wg = k ? 1.42 : 1.2, S = skelett({ kopfm: k ? 0.55 : 0.44, huefte: [0.2, -2.0, -0.8], huefteGier: 14, brust: [0.2, 9.0, -0.8], brustGier: 8, brustNick: 1, breit: 8.0, fussL: [-4.6, -26, 2.8], fussR: [5.6, -25.8, -3.0], handL: plus(plus(hr, m, 8.6 * wg), [0, 0.2, 0]), handR: hr, polL: [-0.5, -1, -0.2], polR: [1, -0.2, -0.9], kniepolL: [-0.2, 0, 1], kniepolR: [0.5, 0, 1], schenkel: 12.0, wade: 12.0, kopf: { gier: -8, nick: 4, roll: -2 }, kopfv: [0, 4.4, 1.0] })
        const Z = kopfzeug(S, { breit: 1.0, kiefer: 0.08, kinn: 0.3, brauen: 0.3, alter: 0.4, augengross: 1.2, hals: 5.4 }), T = Z.T, rf = rumpf(S, { dick: 1.16, bauch: 0.1 }), g = k ? 1.24 : 1.08, Rw = entlang(plus(hr, [0, 1.5, 0]), plus(plus(hr, [0, 1.5, 0]), m), [0, 1, 0]), C = p => S.Rc.hin(p)
        const rk = weich(1, beule(rf, knitter(4, [0.3, 0.2, 0.3], 0.45), 1.3), rock(plus(S.H, [0, 2.4, 0]), plus(S.H, [1.4, -20.6, -0.8]), 6.2, k ? 11.4 : 11.0, { falten: 7, tiefe: 1.2, d: 0.42, saat: 3, spalt: [0.3, 0.3], saum: 0.7, platt: 0.98, hoch: 0.72 })), oa = armform(S, 1, { r: [2.9, 2.5, 2.0] }), am = mitte(S.schulter[1], S.ellbogen[1], 0.46)
        const lauf = k ? 13 : 16, mz = lauf * 0.82
        return {
            zeug: Z, am, boden: -28.2, blick: { gier: k ? -26 : -30, nick: k ? 15 : 5 }, rand: k ? [14, 14, 14, 20] : [24, 24, 22, 36],
            teile: [
                Z.teile, helm(Z, { rand: 1.6 }), T("riemchen", "leder", riemen(Z.kf, [0, -5, 0], [0, 0.4, 1], 0.6, 0.35), { e: 0.05 }),
                teil("kragen", "kragen", setze(mass(kragenrohr({ unten: -23, oben: -9.4, r: [8.6, 10.6], d: 0.8, kipp: -0.16, spalt: [0.6, 5.4] }), Z.k * 1.04), { nach: S.kopf.hin([0, 0, 0]) }), undefined, { fein: 0.18, e: 0.05 }),
                teil("mantel", "mantel", rk, undefined, { e: 0.07, fein: 0.28 }), teil("knoepfe", "messing", vereint(...[6.0, 2.6, -0.8].flatMap(y => [-1, 1].map(s => { const p = C([s * 2.5, y - 1.2, 4]); let z0 = 16; for (let i = 0; i < 60; i++) { const d = rk(p[0], p[1], z0); if (d < 0.05) break; z0 -= d * 0.8 } return ei([p[0], p[1], z0 + 0.1], [0.72, 0.72, 0.5]) }))), undefined, { fein: 0.12 }),
                teil("aermelL", "mantel", aermel(S, 0, { r: [2.9, 2.5, 2.1], bis: 0.84 })), teil("aermelR", "mantel", aermel(S, 1, { r: [2.9, 2.5, 2.1], bis: 0.84 })), teil("aufschlag", "kragen", vereint(...[0, 1].map(i => walze(mitte(S.ellbogen[i], S.hand[i], 0.56), mitte(S.ellbogen[i], S.hand[i], 0.8), 2.75, 0.4))), undefined, { fein: 0.2 }),
                teil("stelle", "flick", schnitt(0.1, dick(oa, 0.5), setze(quader([0, 0, 0], [2.1, 2.3, 4.4], 0.3), { gier: 30, nach: plus(am, [1.2, 0, 1.8]) })), undefined, { fein: 0.16 }),
                teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0.03], 6.1, 0.55, 1.1), { nach: plus(S.H, [0, 2.8, 0.1]) }), taschen(S, [[-5.0, 0.4, 4.2, -0.6], [5.6, 0.4, 3.0, 0.8]], [1.7, 1.9, 0.9])), undefined, { fein: 0.2 }), teil("schultergurt", "leder", riemen(dick(rf, 0.5), S.C, [0.74, 0.66, 0], 0.95, 0.5), undefined, { e: 0.07, fein: 0.22 }),
                teil("granaten", "gruen", vereint(...[[-1.4, 0.6, 6.4], [1.4, 0.4, 6.2]].map(p => { const q = plus(S.H, p); return vereint(ei(q, [1.15, 1.45, 1.1]), stab(plus(q, [0, 1.2, 0]), plus(q, [0, 2.1, 0]), 0.5), reif(plus(q, [0.6, 2.1, 0.4]), [0, 0, 1], 0.5, 0.15)) })), undefined, { fein: 0.13 }),
                teil("handR", "haut", faust(plus(S.hand[1], [-0.2, -0.4, 0]), [0.2, 1, -0.2], gelenkpunkt(S, 1), { g, stange: 0.6 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "haut", faust(plus(S.hand[0], [0.1, 1.2, 0]), m, gelenkpunkt(S, 0), { g, stange: 0.95 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("hoseL", "hose", hose(S, 0, { saat: 8 })), teil("hoseR", "hose", hose(S, 1, { saat: 9 })), stiefelpaar(S, { vor: -20, schaft: 0.5, r: [2.8, 2.2] }, { vor: 24, schaft: 0.5, r: [2.8, 2.2] }),
                flinte(Rw, { art: "sturm", g: wg, lauf }), teil("bajonett", "klinge", mass(vereint(brett([[mz - 1.4, 0.2], [mz + 1.2, 0.0], [mz + 6.6, 0.5], [mz + 7.8, 1.3], [mz + 1.2, 1.4], [mz - 1.4, 1.2]], 0.24, 0.06), quader([mz - 0.4, 0.6, 0], [0.35, 1.2, 0.6], 0.1)), wg), Rw, { fein: 0.12 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => {
            falten(G, { stark: 0.5, saat: 3, stirn: 0, glabella: 1.4 }); nase(G, { kraft: 1.1 }); mund(G, { ecke: -0.4, rot: "#9A5A4A", kraft: 1.1 })
            for (const s of [-1, 1]) { auge(G, s, { offen: K.k ? 0.66 : 0.5, unten: 0.4, iris: "#5E7480", falte: 0, traene: 1.2, weiss: "#FBF3DE" }); braue(G, s, { farbe: "#5A4030", zug: -0.6, dicke: 0.9 }) }
            if (!K.k) stoppeln(G, (x, y, z) => y < -5 && z > 0 && !(abs(x) < 3 && y > -9 && y < -6.4), 150, { farbe: "#5A4A40", w: 2.2 })
        }, K.k ? 0.85 : 0.6)
        // Light patch where the badge used to be: loose threads at the edge
        const s = K.an("stelle"), [x, y] = K.e.am; s.naht([[x - 0.2, y + 1.8], [x + 2.6, y + 1.8]], { farbe: "#5B6E78", je: 6 }); s.naht([[x - 0.2, y - 1.8], [x + 2.6, y - 1.8]], { farbe: "#5B6E78", je: 6 })
        const h = K.an("helm"), q = K.e.zeug.k; h.strich([[-4 * q, 9 * q], [-1 * q, 7.6 * q], [1.4 * q, 8.4 * q]], 3)
        const r = K.an("mantel"); r.strich([[0.9, 9], [0.7, 4], [0.9, 0.6]], 4); for (const x of [-6.4, -3.6, 5.2, 7.8]) r.strich([[x * 0.8, -2.4], [x, -9], [x * 1.12, -18]], 3.4)
    }
}

// ---------------------------------------------------------------- Player character (battlefield only): hood, blue-green cloak, backpack, facing right
KRIEGER.held = {
    stoffe: {
        ...KLEID, haut: hautstoff("#DDAA84"), jacke: stoff("#C08A4E", { hell: "#E8BC84", dunkel: "#875C34" }), hose: stoff("#7A7462", { hell: "#ACA58C" }), umhang: stoff("#2F8C9A", { hell: "#7CCBCD", dunkel: "#1F6070", tief: "#17404F" }), kapuze: stoff("#2F8C9A", { hell: "#7CCBCD", dunkel: "#1F6070", tief: "#17404F" }), innen: stoff("#1D3A46", { strich: null }), haar: haarstoff("#5B4030", strichfeld(0.6, 1, 0.3, 0.4), { hell: "#8F6A4C" }), rolle: stoff("#D8C79A")
    },
    bau: () => {
        const S = skelett({ kopfm: 0.56, huefte: [0, -3.2, -1], huefteGier: -12, brust: [0.4, 7.2, 0.4], brustGier: -20, brustNick: 6, breit: 7.2, fussL: [-6.4, -25.8, -4.6], fussR: [6.8, -26, 6.6], handL: [-3.6, 1.4, 9.4], handR: [6.6, 5.2, 11.6], polL: [-1, -0.4, -0.4], polR: [0.8, -0.9, 0], kniepolR: [0.4, 0, 1], kopf: { gier: -14, nick: 0, roll: 3 }, kopfv: [0.2, 3.0, 1.4] })
        const Z = kopfzeug(S, { alter: 0.1, augengross: 1.5, hals: 4.8 }, { ohren: false }), T = Z.T, rf = rumpf(S, { dick: 1.1 }), m = eins(minus(S.hand[1], S.hand[0])), o = plus(S.hand[0], [0, 1.4, 0]), Rw = entlang(o, plus(o, m), [0, 1, 0]), pack = plus(S.C, [-1, -1, -7])
        return {
            zeug: Z, boden: -28.2, blick: { gier: 34, nick: 16 }, rand: [16, 18, 16, 20],
            teile: [
                Z.teile[0], Z.teile[2], // Forehead and eyes stay clear: short hair, hood far back, scarf low
                T("haar", "haar", haar({ g: Z.G }, { oben: 1.1, seite: 0.5, hinten: 0.8 })), T("kapuze", "kapuze", kapuze({ weit: 1.12, vor: 0.4, kipp: 0.3 }), { fein: 0.14 }),
                teil("jacke", "jacke", weich(1, beule(rf, knitter(4, [0.32, 0.26, 0.32], 0.4), 1.3), rock(plus(S.H, [0, 2.2, 0]), plus(S.H, [0, -5.4, 0]), 5, 7, { falten: 6, tiefe: 0.6, d: 0.35, saat: 3, spalt: [0.1, 0.3], platt: 0.92 })), undefined, { e: 0.08 }),
                teil("umhang", "umhang", weich(1.2, schnitt(0.5, dick(rf, 0.9), (x, y, z) => S.C[1] + 0.6 + 0.5 * sin(x) - y), schal(plus(S.hals, [0, -1.6, 0.2]), 4.4, 1.5, { zahl: 5 }), streifen([[-4, S.C[1] + 5, -4, 2.6], [-8, S.C[1] + 3, -8, 3.4], [-14, S.C[1] + 3.4, -10, 4.0], [-20, S.C[1] - 1, -10, 3.8]], [0.2, 1, 0.1], 0.35)), undefined, { fein: 0.28 }),
                teil("aermelL", "jacke", aermel(S, 0)), teil("aermelR", "jacke", aermel(S, 1)), teil("handL", "haut", faust(plus(S.hand[0], [0, 0, 0]), [0.1, 1, -0.3], gelenkpunkt(S, 0), { g: 1.2, stange: 0.6 }), undefined, { fein: 0.15, e: 0.04 }), teil("handR", "haut", faust(plus(S.hand[1], [0, 1, 0]), m, gelenkpunkt(S, 1), { g: 1.2, stange: 0.9 }), undefined, { fein: 0.15, e: 0.04 }),
                teil("hoseL", "hose", hose(S, 0)), teil("hoseR", "hose", hose(S, 1)), stiefelpaar(S, { vor: -26, schaft: 0.55 }, { vor: 12, schaft: 0.55 }), teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0], 5.4, 0.45, 0.9), { nach: plus(S.H, [0, 2.6, 0.2]) }), taschen(S, [[4.6, 0.6, 3.4, 0.6], [-4.8, 0.6, 3.2, -0.6]])), undefined, { fein: 0.2 }), teil("riemen", "leder", riemen(rf, S.C, [0.7, 0.66, 0], 0.75, 1.1), undefined, { e: 0.08 }),
                teil("pack", "leder", quader(plus(pack, [0, -3, 0]), [5.2, 5.6, 3], 1.2), undefined, { fein: 0.26 }), teil("rolle", "rolle", walze(plus(pack, [-6.8, 4.4, 0]), plus(pack, [6.8, 4.4, 0]), 2.4, 0.7), undefined, { fein: 0.24 }), flinte(Rw, { g: 1.35, lauf: 14.5, optik: 0 })
            ]
        }
    },
    malt: K => K.gesicht(K.e.zeug, G => { nase(G, { kraft: 1 }); mund(G, { ecke: 0.1, rot: "#A5604E", kraft: 1.2 }); for (const s of [-1, 1]) { auge(G, s, { offen: 0.68, unten: 0.42, iris: "#3F6E78", falte: 0, weiss: "#FFF8E6" }); braue(G, s, { farbe: "#4A3224", zug: -0.3, dicke: 1.0 }) } }, 0.85)
}

// ---------------------------------------------------------------- Mercenary of the Chain Guild (battlefield only): broad, shoulder armour, shotgun on the hip, yellow cloak, facing right
KRIEGER.soeldner = {
    ruhe: 1,
    stoffe: {
        ...KLEID, haut: hautstoff("#D09A74"), jacke: stoff("#7A4A3A", { hell: "#B07C62", dunkel: "#4E2F28" }), hose: stoff("#8A6E4A", { hell: "#BDA077", dunkel: "#5C4830" }), panzer: metall("#B4C0BC", { rost: 1, hell: "#EDF2EA", dunkel: "#7E8C8C", licht: 0.7 }), gelb: stoff("#EFC04A", { hell: "#FFE9A2", dunkel: "#C28F30", tief: "#8A6122", licht: 0.7, strichab: 0.3 }), innen: stoff("#A9762C", { hell: "#D9A84C", dunkel: "#75501F", strich: null }), kette: metall("#D0A24A", { hell: "#FBE8B0" }), bart: haarstoff("#A5522C", strichfeld(0.4, 1, 0.2, 0.5), { hell: "#D98652" })
    },
    bau: () => {
        // Legs wide apart, the shotgun braced on the hip, barrel up. The yellow cloak covers the other arm completely
        const hr = [14.6, 2.0, 7.4], m = eins([0.46, 0.88, 0.1]), wg = 1.45, S = skelett({ kopfm: 0.55, huefte: [-0.2, -3.6, -1], huefteGier: -8, brust: [-0.4, 7.2, -0.4], brustGier: -10, brustNick: 0, breit: 9.8, arm: 9.6, unter: 9.0, fussL: [-8.8, -25.8, -1.6], fussR: [9.0, -26, 3.4], handL: [-10.6, -4.6, 2.0], handR: hr, polL: [-0.4, 0, -1], polR: [0.8, -1, -0.5], kniepolL: [-0.5, 0, 1], kniepolR: [0.6, 0, 1], kopf: { gier: -4, nick: 0, roll: 2 }, kopfv: [0.2, 4.6, 2.2] })
        const Z = kopfzeug(S, { breit: 1.08, kiefer: 0.14, brauen: 0.5, hals: 6.8, augengross: 1.3 }), T = Z.T, rf = rumpf(S, { dick: 1.34, bauch: 0.7 }), Rw = entlang(plus(hr, [-1.2, 0.7, 0]), plus(plus(hr, [-1.2, 0.7, 0]), m), [-0.88, 0.46, 0]), C = p => S.Rc.hin(p)
        const glocke = rock(plus(S.C, [-0.6, 5.2, -0.6]), plus(S.H, [-1.4, -15.6, -1.6]), 10.6, 17.4, { falten: 8, tiefe: 1.7, d: 0.45, saat: 5, spalt: [-0.62, 1.24], saum: 1.8, platt: 0.7, hoch: 0.62 })
        return {
            zeug: Z, boden: -28.2, blick: { gier: 20, nick: 15 }, rand: [12, 12, 12, 18],
            teile: [
                Z.teile, T("haar", "bart", haar({ g: Z.G }, { oben: 0.7, seite: 0.3, hinten: 0.6, rillen: buendel(strichfeld(0.4, 1, 0.2, 0.9), 1, 0.5) }), { sprung: 0.25 }), T("stirnband", "gelb", vereint(reif([0, 5.4, -0.4], [0, 1, 0.12], 8.6, 1.0, 1.7), schlauch([[-6.4, 5.2, -7.0, 1.4], [-10.0, 3.4, -9.0, 1.5], [-12.6, -0.4, -8.6, 1.4], [-13.4, -4.4, -8.2, 0.5]])), { fein: 0.13 }), T("bart", "bart", bart({ g: Z.G, kf: Z.kf }, { dicke: 0.9, unten: 2.8, lang: 3.8, rillen: buendel(STRAHL(5, 26), 1, 0.6), schnauz: 1.05 }), { sprung: 0.25 }),
                teil("jacke", "jacke", weich(1, beule(rf, knitter(4, [0.32, 0.26, 0.32], 0.4), 1.3), rock(plus(S.H, [0, 2.2, 0]), plus(S.H, [0, -6.4, 0]), 6.4, 8.8, { falten: 6, tiefe: 0.6, d: 0.35, saat: 3, spalt: [0.1, 0.3], platt: 0.92 })), undefined, { e: 0.08 }),
                teil("brust", "panzer", schnitt(0.5, dick(rf, 0.9), (x, y, z) => { const p = S.Rc.her([x, y, z]); return max(abs(p[0]) - 6.8 + 0.12 * abs(p[1]), p[1] - 4.6, -5.8 - p[1], -1 - p[2]) }), undefined, { fein: 0.26 }),
                teil("umhang", "gelb", weich(1.2, glocke, beule(schnitt(0.4, dick(rf, 1.5), (x, y, z) => S.C[1] + 2.6 + 0.5 * sin(x * 0.9) - y, (x, y, z) => y - S.C[1] - 6.6 + 0.3 * z), knitter(6, [0.5, 0.16, 0.5], 0.6), 1.4)), undefined, { fein: 0.28, e: 0.06 }),
                teil("schulter", "panzer", vereint(...[0, 1].flatMap(i => [0, 1].map(j => setze(schnitt(0.3, ei([0, 0, 0], [5.0 - j * 0.3, 3.9, 5.0]), halb([0, -0.4 - j * 0.2, 0], [0, -1, 0])), { nach: plus(S.schulter[i], [(i ? 1 : -1) * (0.9 + j * 1.3), 1.3 - j * 2.3, 0.4]), roll: i ? -22 : 22 })))), undefined, { fein: 0.24 }),
                teil("aermelL", "jacke", aermel(S, 0, { r: [3.2, 2.7, 2.2] })), teil("aermelR", "jacke", aermel(S, 1, { r: [3.2, 2.7, 2.2] })), teil("schienen", "panzer", vereint(...[0, 1].map(i => walze(mitte(S.ellbogen[i], S.hand[i], 0.3), mitte(S.ellbogen[i], S.hand[i], 0.76), 2.75, 0.4))), undefined, { fein: 0.2 }),
                teil("handL", "leder", linkefaust(S.hand[0], [0.3, 1, 0.1], gelenkpunkt(S, 0), { g: 1.35, stange: 0.6 }), undefined, { fein: 0.15, e: 0.04 }), teil("handR", "leder", faust(plus(hr, [0, -0.6, 0]), m, gelenkpunkt(S, 1), { g: 1.35, stange: 0.75 }), undefined, { fein: 0.15, e: 0.04 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.8, 3.6, 2.6] })), teil("hoseR", "hose", hose(S, 1, { r: [4.8, 3.6, 2.6] })), stiefelpaar(S, { vor: -24, schaft: 0.6, breit: 1.15, r: [3.2, 2.6] }, { vor: 24, schaft: 0.6, breit: 1.15, r: [3.2, 2.6] }), teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0], 6.8, 0.6, 1.2), { nach: plus(S.H, [0, 2.6, 0.2]) }), taschen(S, [[4.4, 0.4, 5.2, 0.4]], [1.7, 1.9, 0.9])), undefined, { fein: 0.2 }),
                teil("zeichen", "kette", vereint(reif(C([1.2, -0.6, 7.8]), [-0.1, 0, 1], 1.5, 0.58), reif(C([3.6, -0.6, 7.4]), [0.2, 0, 1], 1.5, 0.58)), undefined, { fein: 0.14 }), flinte(Rw, { g: wg, lauf: 13.5, optik: 0 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => { nase(G, { kraft: 1.3 }); for (const s of [-1, 1]) { auge(G, s, { offen: 0.66, unten: 0.42, iris: "#4A3A22", falte: 0, weiss: "#FFF8E6" }); braue(G, s, { farbe: "#7E3E22", zug: -0.6, dicke: 1.1 }) } }, 0.85)
        const u = K.an("umhang"); for (const x of [-14.4, -11.4, -8.2, -5]) u.strich([[x * 0.76, 6], [x * 0.92, -4], [x * 1.06, -17]], 3.8, { farbe: "#7A551F" })
    }
}
