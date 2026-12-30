// People: Rust Gang, mercenaries, deserters. Looking towards +z, blick.gier < 0 turns the figure to the left in the picture.
import { F, form, linie, misch, zufall } from "./stift.mjs"
import { beule, dick, ei, gemerkt, halb, kugel, ohne, platte, quader, raum, reif, riemen, schale, schlauch, schnitt, spiegel, stab, teil, vereint, walze, weich, WELT } from "./plastik.mjs"
import { auge, bart, braue, buendel, falten, haar, haarstoff, hautstoff, kapuze, kette, knitter, kraus, metall, mund, narbe, nase, ringfeld, stoff, stoppeln, straehnen, STRAHL, strichfeld, wickel } from "./kopf.mjs"
import { armform, dorn, eins, entlang, faust, glied, glut, handoffen, klecks, kopfzeug, lappen, linkefaust, mass, minus, mitte, plus, rock, rumpf, seiten, setze, skelett, streifen, verbund, zotteln } from "./gegnerbau.mjs"
import { aermel, brett, buendchen, fetzen, flinte, gewehr, hose, KLEID, raumauf, reifen, rohrzange, schal, stiefelpaar, tasche } from "./gegner-ruest.mjs"

const { abs, sin, cos, PI, max, min, hypot, sqrt, atan2 } = Math
export const MENSCHEN = {}
const HAUT = { hell: "#EBC09A", ton: "#D7A27A", dunkel: "#B07A54" }
// Hex head of a screw: centre at x = c, half width across flats r, half thickness h
const sechskant = (c, r, h) => (x, y, z) => { let d = -9; for (let i = 0; i < 3; i++) d = max(d, abs(y * cos(i * PI / 3) + z * sin(i * PI / 3))); return max((d - r) * 0.95, abs(x - c) - h) }

// ---------------------------------------------------------------- Looter: charging forward, pipe wrench over the head
MENSCHEN.pluenderer = {
    ruhe: 1,
    stoffe: k => ({
        ...KLEID, haut: hautstoff("#D9A27A"), jacke: stoff("#A9834F", { hell: "#D9B67E" }), sack: stoff("#D8C091", { hell: "#F4E3BC", dunkel: "#9C8258", tief: "#5A472F" }), lumpen: stoff("#A94E30", { hell: "#D98058", dunkel: "#6E3223", tief: "#3F2019" }), hose: stoff("#7F8A78", { hell: "#B2BBA4", dunkel: "#545E52" }), flicken: stoff("#B8613A"),
        gummi: stoff("#57585A", { hell: "#9A9A94", dunkel: "#3A3A3D", tief: "#28272A", strichab: 0.3 }), blech: metall("#9AA5A4", { rost: 1, hell: "#DCE2DA", licht: 0.74 }), stahl: metall("#8F9DA0", { rost: 1, hell: "#D8E0DC", licht: 0.74 }), rot: metall("#C6452A", { rost: 1, hell: "#EE8A66" }), muttern: metall("#C9A550", { hell: "#F6E09C" }),
        // Small: rags, trousers and wrench lighter, so that it does not turn into a dark blob in greyscale
        ...(k ? { lumpen: stoff("#C65F38", { hell: "#EE9A6C", dunkel: "#8A3E28", tief: "#4E261B" }), hose: stoff("#94A08C", { hell: "#C6CFB8", dunkel: "#626D5F" }), stahl: metall("#AAB8BA", { rost: 1, hell: "#EEF4EE", licht: 0.66 }) } : {})
    }),
    bau: ({ k }) => {
        const S = skelett({ kopfm: k ? 0.57 : 0.47, huefte: [0.6, -5.6, -1.6], huefteGier: 12, brust: [-1.0, 4.4, 2.4], brustNick: 18, brustGier: -8, brustRoll: 6, breit: 9.0, arm: 9.8, unter: 9.2, schenkel: 12.8, fussL: [-11.2, -25.6, 8.4], fussR: [11.6, -25.0, -7.6], handL: k ? [-15.4, -0.6, 11.5] : [-16.6, 0.4, 11.5], handR: k ? [18.6, 3.4, 5.5] : [17.4, 2.0, 5], polR: [0.9, -0.9, -0.5], polL: [-1, -0.5, -0.4], kniepolL: [-0.6, 0.3, 1], kniepolR: [0.8, 0.2, 0.9], kopf: { gier: 0, nick: 2, roll: 5 }, kopfv: [-0.6, 2.2, 2.6] })
        const Z = kopfzeug(S, { breit: 1.06, kiefer: 0.12, kinn: 0.4, brauen: 0.7, nasebreit: 0.3, hoecker: 0.4, alter: 0.5, augengross: 1.3, hals: 6.4 }, { ohren: false }), T = Z.T
        const rf = rumpf(S, { dick: 1.22, bauch: 0.3 }), C = p => S.Rc.hin(p), winkel = p => (x, z) => atan2(x - p[0], z - p[2])
        // Rags: jagged hem, tongue after tongue
        const zacke = (saat, tief, je) => { const h = i => { let v = Math.imul(i + saat * 57, 374761393); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296 }; return w => { const u = w * je + 40, i = Math.floor(u), t = u - i, m = 0.3 + 0.4 * h(i + 90); return tief * (0.45 + 0.55 * h(i)) * (t < m ? t / m : (1 - t) / (1 - m)) } }
        const w0 = winkel(S.H), z1 = zacke(3, k ? 6.4 : 6.0, 1.15), z2 = zacke(8, k ? 7 : 7.4, 1.4), z3 = zacke(5, k ? 5 : 5.2, 1.5), falt = (saat, je, h) => knitter(saat, [je, je * 0.35, je], h)
        const jacke = weich(1, beule(rf, knitter(4, [0.32, 0.26, 0.32], 0.55), 1.4), schnitt(0.2, rock(plus(S.H, [0, 2.4, 0]), plus(S.H, [0.4, -14, -1.0]), 5.8, 11.4, { falten: 7, tiefe: 1.1, d: 0.4, saat: 3, spalt: [0.1, 0.42], platt: 0.92 }), (x, y, z) => (S.H[1] - 2.6 - z1(w0(x, z)) - y) * 0.45))
        const unterrock = schnitt(0.2, rock(plus(S.H, [0, 1.6, 0]), plus(S.H, [0.6, -18, -1.6]), 5.0, 10.6, { falten: 9, tiefe: 0.9, d: 0.35, saat: 11, spalt: [0.1, 0.5], platt: 0.9 }), (x, y, z) => (S.H[1] - 6.4 - z2(w0(x, z)) - y) * 0.45)
        const umhang = beule(schnitt(0.3, dick(rf, 1.5), (x, y, z) => (S.C[1] - 0.6 - z3(winkel(S.C)(x, z)) - y) * 0.45), falt(6, 0.5, 0.7), 1.4)
        const achse = eins(k ? [0.1, 0.98, 0.12] : [0.26, 0.95, 0.12]), W = entlang(S.hand[1], plus(S.hand[1], achse), k ? [0.95, 0.2, -0.3] : [-0.95, 0.2, 0.35]), w = rohrzange(k ? 10.4 : 12, k ? 1.7 : 1.35), zg = k ? 1.42 : 1.3, g = k ? 1.42 : 1.22
        // Pieces of tyre as shoulder armour, with long screws in them
        const rs = [0, 1].map(i => { const s = i ? 1 : -1, p = plus(S.schulter[i], [s * 0.7, -1.7, 0.6]), n = eins([s * 0.22, 0.06, 1]); return { p, n, f: schnitt(0.2, reifen(p, n, 3.9, 2.3, { stollen: 17, quer: 3.6, tief: 0.55 }), (x, y, z) => (p[1] - 0.6 - s * (x - p[0]) * 0.6 - y) * 0.85) } }), dornen = rs.flatMap(({ p }, i) => { const s = i ? 1 : -1; return [16, 52, 90].map(a => { const c = [s * sin(a / 57.3), cos(a / 57.3), 0.22]; return stab(plus(p, c, 5.2), plus(p, c, k ? 10.6 : 9.8), k ? 1.25 : 1.0, 0.12) }) })
        const platteu = dick(Z.kf, 1.0), kiefer = schnitt(0.3, platteu, (x, y, z) => (y + 3.4 + 0.10 * abs(x)) * 0.9, (x, y, z) => (0.2 - z) * 0.9, (x, y, z) => (-12.6 - y) * 0.9)
        const gurt = dick(rf, 1.9), auf2 = (x, y) => { let z = 20; for (let i = 0; i < 70; i++) { const d = gurt(x, y, z); if (d < 0.03) break; z -= d * 0.8 } return [x, y, z] }
        const bolzen = entlang(S.hand[0], plus(S.hand[0], [-0.25, 1, 0.25]), [0, 0, 1])
        return {
            zeug: Z, gurt: [[-4.4, 3.4], [-1.4, 0.4], [1.6, -2.6]].map(([x, y]) => auf2(S.C[0] + x, S.C[1] + y)), boden: -28.2, blick: { gier: k ? -20 : -22, nick: k ? 15 : 5 }, rand: k ? [12, 12, 12, 18] : [22, 18, 20, 34],
            teile: [
                Z.teile[0], Z.teile[2], T("kapuze", "sack", beule(kapuze({ weit: 1.12, vor: 5.9, kipp: -0.1 }), (x, y, z) => 0.5 * sin(x * 0.8 + y * 0.5) * sin(y * 0.6 + z * 0.5), 1.4), { fein: 0.14 }),
                T("kiefer", "blech", kiefer, { fein: 0.1, e: 0.04 }), T("nieten", "muttern", spiegel(vereint(kugel(7.0, -4.6, 5.2, 0.7), kugel(6.6, -8.4, 5.0, 0.7))), { fein: 0.08 }),
                teil("jacke", "jacke", jacke, undefined, { e: 0.06, fein: 0.26 }), teil("unterrock", "lumpen", unterrock, undefined, { e: 0.06, fein: 0.24 }), teil("umhang", "lumpen", umhang, undefined, { e: 0.06, fein: 0.24 }),
                teil("aermelL", "jacke", aermel(S, 0, { bis: 0.3, r: [3.1, 2.7, 2.5] })), teil("aermelR", "jacke", aermel(S, 1, { bis: 0.3, r: [3.1, 2.7, 2.5] })), teil("arme", "haut", vereint(armform(S, 0, { r: [2.4, 2.15, 1.55] }), armform(S, 1, { r: [2.4, 2.15, 1.55] })), undefined, { fein: 0.2 }),
                teil("wickel", "sack", vereint(...[0, 1].flatMap(i => [0.5, 0.62, 0.74, 0.86].map((t, j) => reif(mitte(S.ellbogen[i], S.hand[i], t), plus(minus(S.hand[i], S.ellbogen[i]), [j % 2 ? 1.6 : -1.6, 0, 1]), 1.95 - j * 0.12, 0.5, 0.8)))), undefined, { fein: 0.17 }),
                teil("handR", "haut", faust(S.hand[1], achse, plus(S.hand[1], eins(minus(S.ellbogen[1], S.hand[1])), 2.6), { g, stange: 0.8 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "haut", linkefaust(S.hand[0], [-0.25, 1, 0.25], plus(S.hand[0], eins(minus(S.ellbogen[0], S.hand[0])), 2.6), { g, stange: 0.7 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("bolzen", "muttern", mass(vereint(walze([-4.4, 0, 0], [3.4, 0, 0], 0.85, 0.1), sechskant(4.0, 1.7, 1.0)), k ? 1.25 : 1.05), bolzen, { fein: 0.15 }),
                teil("hoseL", "hose", hose(S, 0, { r: [4.4, 3.2, 2.3], falten: 0.7 })), teil("hoseR", "hose", hose(S, 1, { r: [4.4, 3.2, 2.3], falten: 0.7 })), stiefelpaar(S, { vor: -22, schaft: 0.42, breit: 1.15, r: [3.0, 2.4] }, { vor: 34, schaft: 0.42, breit: 1.15, r: [3.0, 2.4] }),
                teil("beinwickel", "sack", vereint(...[[0, 0.3], [0, 0.44], [1, 0.36], [1, 0.5]].map(([i, t], j) => reif(mitte(S.knie[i], S.fuss[i], t), plus(minus(S.fuss[i], S.knie[i]), [j % 2 ? 2.4 : -2.4, 0, 1]), 3.3, 0.55, 0.95))), undefined, { fein: 0.18 }),
                teil("knie", "gummi", vereint(...[0, 1].map(i => setze(reifen([0, 0, 0], [0, 0, 1], 1.7, 1.15, { stollen: 12, tief: 0.25 }), raumauf(plus(S.knie[i], [i ? 0.6 : -0.4, 0.1, 2.7]), [i ? 0.35 : -0.25, 0.15, 1])))), undefined, { fein: 0.18 }),
                teil("schulter", "gummi", vereint(...rs.map(r => r.f)), undefined, { fein: 0.2, e: 0.05, sprung: 0.4 }), teil("dornen", "stahl", vereint(...dornen), undefined, { fein: 0.14, e: 0.04 }),
                teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0.06], 5.9, 0.6, 1.0), { nach: plus(S.H, [0, 2.4, 0.2]) }), ...[tasche(plus(S.H, [-5.6, 0.2, 3.6]), [-0.8, 0, 1], [1.9, 2.0, 1.0]), tasche(plus(S.H, [6.0, 0.4, 2.6]), [1, 0, 0.7], [1.6, 1.7, 0.9])].map(t => vereint(t.sack, t.klappe))), undefined, { fein: 0.2 }),
                teil("gurt", "leder", riemen(dick(rf, 1.3), S.C, [0.7, 0.7, 0.06], 1.0, 0.5), undefined, { e: 0.06, fein: 0.2 }),
                teil("zange", "stahl", mass(vereint(w.griff, w.backe, w.rad), zg), W, { fein: 0.16, e: 0.04, sprung: 0.4 }), teil("zangengriff", "rot", mass(w.farbe, zg), W, { fein: 0.16 })
            ]
        }
    },
    malt: K => {
        const Z = K.e.zeug
        K.gesicht(Z, G => {
            // Rust-red band across the eyes, with bright eyes in it
            for (const y of K.k ? [1.0, -0.9] : [1.7, 0.2, -1.3]) G.strich([[-7.4, y - 0.8], [-3.4, y - 0.3], [0, y], [3.4, y - 0.3], [7.4, y - 0.8]], K.k ? 34 : 38, { farbe: "#A83A22", an: 0.9, ab: 0.9 })
            falten(G, { stark: 0.6, saat: 3, stirn: 0.4, glabella: 1.6 }); nase(G, { kraft: 1.2 })
            for (const s of [-1, 1]) { auge(G, s, { offen: K.k ? 0.8 : 0.6, unten: K.k ? 0.55 : 0.44, iris: "#3A2A1A", falte: 0, traene: 0.8, neig: 0.24, weiss: "#FFF8E2" }); braue(G, s, { farbe: "#2E211A", zug: -1.0, hoch: -0.15, dicke: 1.15, wild: 0.6 }) }
        }, K.k ? 0.95 : 0.66)
        const h = K.an("hoseL"); h.fleck([[-6.9, -6.8], [-3.6, -6.4], [-3.4, -10.0], [-6.6, -10.4]], "#B8613A", 1, 1); h.naht([[-6.9, -6.8], [-3.6, -6.4], [-3.4, -10.0], [-6.6, -10.4], [-6.9, -6.8]], { je: 6 })
        // Teeth: uneven splinters of sheet metal, welded onto the jaw in two rows
        {
            const b = K.an("kiefer"), m = l => l.map(p => p.map(v => v * Z.k)), farbe = ["#F3EAD0", "#D6D9CE", "#FBF4DC", "#C9B48C"], zahn = (x, w, y, l, s, i) => { const e = m([[x - w, y], [x + w, y], [x + s, y - l]]); b.fleck(e, farbe[i % 4], 1, 1); b.strich([...e, e[0]], K.k ? 2.2 : 2.6, { je: 2, an: 1, ab: 1 }) }
            b.fleck(m([[-5.6, -5.0], [0, -4.6], [5.6, -5.0], [4.8, -9.5], [0, -10.2], [-4.8, -9.5]]), "#3A2A26", 1, 1)
            const oben = K.k ? [[-3.9, 1.3, 3.0], [-1.2, 1.3, 3.8], [1.5, 1.3, 3.2], [4.1, 1.2, 3.4]] : [[-4.7, 0.75, 2.5], [-3.2, 0.85, 3.6], [-1.6, 0.75, 2.7], [0, 0.85, 3.9], [1.7, 0.8, 2.6], [3.2, 0.75, 3.5], [4.7, 0.7, 2.3]], unten = K.k ? [[-2.5, 1.2, 2.8], [0.2, 1.2, 2.4], [2.8, 1.2, 2.9]] : [[-3.9, 0.75, 2.8], [-2.4, 0.75, 2.2], [-0.8, 0.75, 3.0], [0.9, 0.75, 2.1], [2.4, 0.8, 3.0], [3.9, 0.7, 2.2]]
            oben.forEach(([x, w, l], i) => zahn(x, w, -4.75 - 0.012 * x * x, l, 0.3 * (i % 3 - 1), i)); unten.forEach(([x, w, l], i) => zahn(x, w, -10.0 + 0.02 * x * x, -l, 0.3 * (1 - i % 3), i + 1))
        }
        // Wrench: adjusting nut knurled, edge light
        { const r = K.an("zange", { spiel: 1.6 }), l = K.k ? 10.4 : 12, g = K.k ? 1.42 : 1.3, m = p => p.map(([x, y]) => [x * g, y * g]); r.fleck(m([[l - 3.6, -1.25], [l - 1.9, -1.25], [l - 1.9, 1.25], [l - 3.6, 1.25]]), "#B4BEBB", 1, 1); for (let i = 0; i < (K.k ? 3 : 4); i++) { const x = l - 3.3 + i * (K.k ? 0.55 : 0.36); r.strich(m([[x, -1.2], [x, 1.2]]), K.k ? 3 : 2.4, { an: 1, ab: 1 }) }; for (const x of [l - 3.7, l - 1.8]) r.strich(m([[x, -1.35], [x, 1.35]]), 3.4, { an: 1, ab: 1 }); if (!K.k) r.strich(m([[l + 4.2, 0], [l + 4.7, 1.8], [l + 4.2, 3.8]]), 3, { farbe: "#F4F8F2" }) }
        const u = K.an("umhang"); if (!K.k) for (const x of [-6, -3.4, 3.2, 5.8]) u.strich([[x * 0.8, 8.4], [x, 5], [x * 1.05, 2.2]], 3)
    },
    davor: K => {
        // Screw nuts on the belt
        for (const p of K.e.gurt) { const [x, y, da] = K.P(p, K.R, 2); if (!da) continue; const r = K.s * (K.k ? 1.25 : 1.15), e = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI + 0.25; return `${(x + cos(a) * r).toFixed(1)} ${(y + sin(a) * r).toFixed(1)}` }); K.dazu(`<path d="M${e.join("L")}Z" fill="#CDB06A" stroke="${F.tinte}" stroke-width="${(2.8 * K.dk).toFixed(1)}" stroke-linejoin="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.42).toFixed(1)}" fill="#3A302A"/>`) }
    }
}

// ---------------------------------------------------------------- Rust markswoman: cleanly aiming, scarf in the wind. On the battlefield she kneels: separate outline, light jacket
MENSCHEN.rostschuetzin = {
    ruhe: 1,
    stoffe: k => ({
        ...KLEID, haut: hautstoff("#E3B08A"), haar: haarstoff("#8A5236", straehnen([0, 2.4, -4.4], [0, 0.4, -1], 60, 6, 0.1), { hell: "#BE7E58" }), jacke: stoff("#8C9468", { hell: "#BFC596" }), hose: stoff("#A08C6C", { hell: "#CDBB96" }), schal: stoff("#D9703E", { hell: "#F6A872", dunkel: "#B8552F", tief: "#7A3420", licht: 0.6, schatten: 0.24, tiefab: 0.06, strich: null, kreuz: null }), glas: metall("#6FB7B6", { glanz: 0.18, hell: "#D6F1EA", licht: 0.55 }), fassung: metall("#B08B4C"), rolle: stoff("#B8AA86"), handschuh: stoff("#6E5038", { hell: "#A47E58" }),
        ...(k ? { jacke: stoff("#A9B27E", { hell: "#DDE2B6", dunkel: "#6F7850" }), hose: stoff("#8A7354", { hell: "#BFA680", dunkel: "#5A4A36" }), schal: stoff("#F08A4C", { hell: "#FFC79C", dunkel: "#D2622F", tief: "#8E4322", licht: 0.62, schatten: 0.3, tiefab: 0.08, strich: null, kreuz: null }) } : {})
    }),
    bau: ({ k }) => {
        const g = k ? 1.12 : 1, S = skelett(k ? { kopfm: 0.58, huefte: [1.6, -12.8, -2.4], huefteGier: 24, brust: [0.4, -2.4, -0.4], brustGier: 26, brustNick: 4, breit: 7.0, fussL: [-5.0, -25.8, 9.6], fussR: [8.4, -25, -13.0], handL: [-4.4, 1.6, 14.2], handR: [1.8, 0.2, 5.8], polL: [-0.4, -1, 0.3], polR: [1, -0.35, -0.1], kniepolL: [-0.25, 0.7, 1], kniepolR: [0.35, -0.3, 1], kopf: { gier: 4, nick: 0, roll: -5 }, kopfv: [0.3, 1.8, 1.0] } : { kopfm: k ? 0.54 : 0.42, huefte: [0.6, -3.2, -1.6], huefteGier: 34, brust: [0, 7.6, -0.4], brustGier: 26, brustNick: 4, breit: 6.5, fussL: [-3.4, -26, 9.6], fussR: [6.8, -26, -8.6], handL: [-3.4, 9.2, 13.6], handR: [2.0, 9.4, 5.6], polR: [1, -0.35, -0.1], polL: [-0.5, -1, 0], kniepolL: [-0.35, 0, 1], kniepolR: [0.7, 0, 0.8], kopf: { gier: 6, nick: 6, roll: -5 }, kopfv: [0.3, 1.0, 1.0] })
        const Z = kopfzeug(S, { breit: 0.94, kiefer: -0.06, voll: 0.6, nase: -0.1, alter: 0.1, augengross: 1.2, hals: 4.4, kehle: 0, lippen: 0.3 }), T = Z.T, kf = Z.kf
        const rf = rumpf(S, { dick: 1.02, brust: 0.7, taille: 0.86 }), jacke = weich(1, beule(rf, knitter(6, [0.36, 0.3, 0.36], 0.45), 1.3), rock(plus(S.H, [0, 2.2, 0]), plus(S.H, [0, -3.6, 0]), 4.7, 6.8, { falten: 6, tiefe: 0.6, d: 0.35, saat: 6, spalt: [0.3, 0.3], platt: 0.95 }))
        const muendung = eins(k ? [-0.36, 0.15, 1] : [-0.36, 0.02, 1]), Rw = entlang(plus(S.hand[1], [0, 1.6, 0]), plus(plus(S.hand[1], [0, 1.6, 0]), muendung), [0, 1, 0])
        const brille = t => [3.05 + 0.2 * t, -0.1, 8.0 + t], n = [0.24, 0.03, 1], hk = gemerkt((x, y, z) => min(kf(x, y, z), haar({ g: Z.G }, { oben: 1.4, seite: 0.8, hinten: 1.2 })(x, y, z)), [0, 0, 0, 12, 15, 14])
        const schwanz = k ? [[0, 5, -9, 2.2], [1.5, 6.5, -14, 2.4], [2.5, 4.5, -19, 2.1], [2, 1.5, -23.5, 0.3]] : [[0, 5, -9, 2.0], [1.4, 6.8, -13.6, 2.2], [2.4, 5.4, -19, 2.0], [3, 6.8, -24, 1.2], [3, 5, -28, 0.2]]
        const pack = plus(S.C, [1.2, -1.5, -7]), y = S.hals[1]
        // Two scarf ends in the wind: points with half width, plus the direction of the width
        const bahn = k ? [[[[1.2, y + 0.4, -2.6, 1.9], [2.4, y + 3.0, -8, 2.5], [2.6, y + 1.4, -13.5, 3.0], [4.0, y + 4.8, -19, 3.4], [4.0, y + 3.6, -24, 3.2]], [0.3, 1, 0.1]], [[[1.2, y - 0.8, -3, 1.7], [2.0, y - 3.0, -8, 2.1], [3.4, y - 3.6, -12.6, 2.5], [4.6, y - 5.6, -17.4, 2.5]], [0.5, 1, 0.2]]] : [[[[1.5, y, -3, 1.7], [3, y + 1.8, -8, 2.1], [3.6, y - 0.6, -13.5, 2.5], [5.4, y + 2.4, -19, 2.8], [6, y + 0.4, -23.6, 2.7]], [0.3, 1, 0.1]], [[[1.5, y - 1, -3, 1.6], [1.6, y - 3.4, -8, 1.9], [2.6, y - 5.8, -12.5, 2.2], [3, y - 8.4, -17, 2.2]], [0.5, 1, 0.2]]]
        return {
            zeug: Z, bahn, boden: -28.2, blick: { gier: k ? -40 : -36, nick: k ? 14 : 7 }, rand: k ? [10, 12, 14, 18] : [26, 26, 30, 38],
            teile: [
                Z.teile, T("haar", "haar", haar({ g: Z.G }, { oben: 1.3, seite: 0.5, hinten: 1.0, rillen: buendel(straehnen([0, 5, -10], [0, 0.4, -1], 26, 6, 0.1), 1, 0.7), k: 0.4, ansatz: [[10, 8.4], [7.8, 8.0], [6.2, 6.0], [5.0, 3.4], [3.8, 1.6], [3.0, -1.0], [1.6, -1.6], [0.9, 0.6], [-0.4, 2.2], [-2.6, 2.0], [-3.4, -3.0], [-5, -6.4], [-12, -7.4]] })), T("straehne", "haar", vereint(schlauch([[-1.5, 9.5, 7.5, 1.0], [-3.6, 7.6, 9.2, 0.9], [-5.4, 4.6, 8.6, 0.6], [-6.4, 1.6, 7.6, 0.1]]), schlauch([[0.6, 9.6, 7.6, 1.0], [2.6, 7.4, 9.4, 0.8], [3.6, 5.0, 9.4, 0.1]]), schlauch([[6.4, 3, 3.4, 0.8], [7.4, -1, 3.6, 0.7], [7.0, -5, 4.2, 0.1]])), { fein: 0.09 }), T("schwanz", "haar", beule(schlauch(schwanz), buendel(strichfeld(0.5, 1, 0.1, 1.1), 1, 0.7), 1.2), { fein: 0.12 }), T("zopfband", "leder", reif([0.4, 5.6, -10.4], [0.2, 0.3, -1], 1.9, 0.6, 0.8)),
                T("brillenband", "leder", riemen(hk, [0, 0, 5], [0, 1, -0.05], 0.8, 0.45), { e: 0.05 }), T("fassung", "fassung", spiegel(weich(0.35, reif(brille(0.9), n, 2.15, 0.6, 1.0), stab([0, 0, 9.4], [1.2, 0, 9.2], 0.6))), { fein: 0.08 }), T("glas", "glas", spiegel(walze(brille(0), brille(1.1), 1.9, 0.2)), { fein: 0.08 }),
                teil("jacke", "jacke", jacke, undefined, { e: 0.08 }), teil("aermelL", "jacke", aermel(S, 0, { r: [2.35, 1.95, 1.6] })), teil("aermelR", "jacke", aermel(S, 1, { r: [2.35, 1.95, 1.6] })),
                teil("schal", "schal", weich(0.5, schal(plus(S.hals, [0, 0.4, 0.4]), 3.0, 1.35, { zahl: 6 }), schal(plus(S.hals, [0.1, -1.0, 0.7]), 3.7, 1.2, { n: [-0.1, 1, 0.3], saat: 8, dreh: -1 })), undefined, { fein: 0.2, e: 0.05 }),
                teil("schalende", "schal", beule(vereint(...bahn.map(([p, v]) => streifen(p, v, 0.33))), knitter(5, [0.5, 0.3, 0.3], 0.3), 0.8), undefined, { fein: 0.22, e: 0.05 }),
                teil("handR", "handschuh", faust(plus(S.hand[1], [-0.3, 0.2, 0]), [0.05, 1, -0.35], plus(S.hand[1], eins(minus(S.ellbogen[1], S.hand[1])), 2.4), { g: 0.95 * g, stange: 0.6 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }), teil("handL", "handschuh", faust(plus(S.hand[0], [0.1, 0.9, 0]), muendung, plus(S.hand[0], eins(minus(S.ellbogen[0], S.hand[0])), 2.4), { g: 0.95 * g, stange: 0.95 }), undefined, { fein: 0.14, e: 0.04, sprung: 0.4 }),
                teil("hoseL", "hose", hose(S, 0, { r: [3.6, 2.6, 1.9], saat: 8 })), teil("hoseR", "hose", hose(S, 1, { r: [3.6, 2.6, 1.9], saat: 9 })), stiefelpaar(S, k ? { vor: -12, schaft: 0.6 } : { vor: 6, schaft: 0.62 }, k ? { vor: 20, heben: 62, schaft: 0.4 } : { vor: 48, schaft: 0.62 }),
                teil("guertel", "leder", vereint(setze(reif([0, 0, 0], [0, 1, 0], 4.9, 0.4, 0.75), { nach: plus(S.H, [0, 2.6, 0]) }), ...[[-4.6, 0.9, 3.0, -0.8], [-1.6, 0.8, 4.9, -0.2], [4.6, 0.8, 2.2, 1]].map(([x, y, q, nx]) => { const t = tasche(plus(S.H, [x, y, q]), [nx, 0, 0.8], [1.35, 1.5, 0.75]); return vereint(t.sack, t.klappe) })), undefined, { fein: 0.18 }),
                teil("riemen", "leder", riemen(rf, S.C, [0.75, 0.62, -0.1], 0.65, 0.45), undefined, { e: 0.08 }),
                ...(k ? [] : [teil("rolle", "rolle", beule(walze(plus(pack, [-6.2, 4, 0]), plus(pack, [6.2, 3.4, 0]), 2.5, 0.6), ringfeld(pack, [1, 0, 0], 0.4, 4, 3) && knitter(3, [0.3, 0.5, 0.5], 0.4), 1.2), undefined, { fein: 0.24 }), teil("pack", "leder", quader(plus(pack, [0, -3, 0.3]), [4.6, 4.6, 2.2], 1), undefined, { fein: 0.24 }), teil("packgurt", "seil", vereint(...[-3.4, 3.4].map(x => reif(plus(pack, [x, 3.7, 0]), [1, 0, 0], 2.6, 0.35, 0.5))))]),
                flinte(Rw, { g: k ? 1.45 : 1.3, lauf: k ? 18 : 15.5, optik: 0 })
            ]
        }
    },
    malt: K => {
        K.gesicht(K.e.zeug, G => { nase(G, { kraft: 0.9 }); mund(G, { ecke: -0.15, rot: "#B0574A", kraft: 1.1 }) }, K.k ? 0.85 : 0.6)
        const j = K.an("jacke"); if (!K.k) j.strich([[1.4, 12], [1, 5], [1.4, -4]], 3.4)
        // Scarf: light cross stripes at the end, one fold along the strip
        const s = K.an("schalende", { spiel: 1.6 })
        for (const [p, v] of K.e.bahn) {
            const n = p.length - 1, u = eins(v), q = t => { const a = p[n - 1 - Math.floor(t)], b = p[n - Math.floor(t)], f = t % 1; return b.map((w, i) => w + (a[i] - w) * f) }, rand = (t, o) => { const c = q(t); return plus(c.slice(0, 3), u, c[3] * o) }
            for (const t of [0.22, 0.52]) s.strich([rand(t, -1.05), rand(t + 0.04, 0), rand(t, 1.05)], K.k ? 11 : 9, { farbe: "#FBE9C6", an: 1, ab: 1 })
            s.strich([rand(n - 0.6, 0.3), rand(n * 0.6, -0.2), rand(1.0, 0.35), rand(0.75, 0.2)], K.k ? 3.4 : 3)
        }
    },
    // Fringes
    hinter: K => {
        for (const [p, v] of K.e.bahn) {
            const n = p.length - 1, e = p[n], u = eins(v), w = eins(minus(e.slice(0, 3), p[n - 1].slice(0, 3)))
            for (let i = -3; i <= 3; i++) { const a = plus(e.slice(0, 3), u, e[3] * i / 3.3), b = plus(plus(a, w, K.k ? 1.7 : 1.5), [0, K.z.um(0.5) - 0.3, 0]), P = [a, b].map(q => K.P(q).slice(0, 2)); K.hinter(K.feder(P, K.k ? 8 : 7, { an: 1, ab: 0.7 }), K.feder(P, K.k ? 4 : 3.4, { farbe: "#EE9A62", an: 1, ab: 0.7 })) }
        }
    }
}
