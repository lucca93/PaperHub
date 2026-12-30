// Tops. Limits that all of them keep: see figurbau.mjs (basic forms of the clothing).
import * as B from "./figurbau.mjs"
import { ARMGEIST, BEINGEIST, HANDGEIST, HUEFTE, KOPFGEIST, ST, aufsatz, blume, fluegel, kreis, lamelle, rechteck, sitz, streu, wappen } from "./figurzeug.mjs"
const { F, RUMPF, S, aermel, armring, armstelle, beule, dick, ei, form, halb, kn, kragen, kugel, leib, linie, metall, minus, mitte, ohne, platte, quader, reif, riemen, rock, schal, schlauch, schnitt, schollen, stab, stoff, strichfeld, teil, vereint, walze, weich, zotteln } = B
const { abs } = Math

const s = i => i ? 1 : -1, zwei = fn => [fn(0), fn(1)]
const seite = (f, x, n) => schnitt(0.12, f, halb([x, 0, 0], [n, 0.02, 0]))
// Belt around the body at height y
const gurt = (f, y, h = 0.5, d = 0.25, neig = 0) => riemen(f, [0, y, 0], [neig, 1, 0], h, d)

export const OBERTEILE = {
    // From three jackets and a curtain: olive on the left, rust brown on the right, one sleeve blue, the other floral
    t_jacke: {
        z: 40, stoffe: { oliv: stoff("#87915A", { hell: "#B9C088", dunkel: "#5F6840" }), braun: stoff("#B0764A", { hell: "#DBA878", dunkel: "#7C4F32" }), blau: stoff("#6A92AC", { hell: "#A3C2D0", dunkel: "#48687E", strich: strichfeld(0.7, 0.7, 0.2, 0.42) }), vorhang: stoff("#E3CC98", { hell: "#F6E8C4", dunkel: "#B49A66" }), kragen: stoff("#7A5A44", { hell: "#AC8868" }), saum: stoff("#7C6A58", { hell: "#A8937C", strich: strichfeld(1, 0, 0.2, 0.36), strichab: 0.8 }) },
        bau: () => { const f = leib({ d: 0.85, unten: -2.6, saat: 4, falten: 0.5 }); return {
            geist: KOPFGEIST(), teile: [
                teil("links", "oliv", seite(dick(f, 0.16), 0.75, 1), undefined, { fein: 0.28, e: 0.07 }), teil("rechts", "braun", seite(f, 0.1, -1), undefined, { fein: 0.28, e: 0.07 }),
                teil("aermel0", "vorhang", aermel(0, { r: [2.75, 2.25, 1.8], falten: 0.5 }), undefined, { fein: 0.24, e: 0.06 }), teil("aermel1", "blau", aermel(1, { r: [2.75, 2.25, 1.8], falten: 0.5, saat: 11 }), undefined, { fein: 0.24, e: 0.06 }),
                teil("kragen", "kragen", vereint(kragen({ unten: 14.8, oben: 17.0, r: [3.6, 3.7], spalt: 1.0, d: 0.4 }), platte(dick(f, 0.1), [[-0.5, 13.0], [-1.5, 16.0], [-4.4, 15.4], [-4.6, 13.2], [-2.6, 12.2]], 0.45), platte(dick(f, 0.1), [[1.4, 13.0], [1.6, 16.0], [4.4, 15.4], [4.8, 13.0], [3.2, 12.0]], 0.45)), undefined, { fein: 0.18, e: 0.05 }),
                teil("saum", "saum", vereint(schnitt(0.15, dick(RUMPF, 1.15), halb([0, -1.9, 0], [0, 1, 0]), halb([0, -3.5, 0], [0, -1, 0])), armring(0, 1.86, 1.95, 0.42, 0.85), armring(1, 1.86, 1.95, 0.42, 0.85)), undefined, { fein: 0.18 })] } },
        malt: K => {
            const a = K.an("links"), b = K.an("rechts"), e = K.an("aermel1"), v = K.an("aermel0"), k = K.an("kragen")
            streu(K, "aermel0", 62, (x, y, t, z) => blume(x, y, 15 + z() * 4, z() > 0.35 ? "#B8432C" : "#5C7F8E", "#F2D27C") + linie(`M${(x + 14).toFixed(1)} ${(y + 12).toFixed(1)}q10 4 14 14`, 4, "#6F7E46"), { saat: 4 })
            a.strich([[0.4, 12.6], [0.62, 7], [0.5, 1], [0.6, -2]], 3).naht([[-0.2, 12.4], [0, 7], [-0.1, 1], [0, -1.8]], { farbe: "#EFE3C6" })
            const knoepfe = [["#D9B45A", 0.42], ["#B5452C", 0.5], ["#E9E0C8", 0.4], ["#5E8FB0", 0.46], ["#8A6A4A", 0.42]]; [11.2, 8.6, 6.0, 3.4, 0.8].forEach((y, i) => a.knopf(-0.35, y, knoepfe[i][1], knoepfe[i][0]))
            a.flicken([[-5.6, 8.6], [-2.4, 9.0], [-2.2, 5.6], [-5.4, 5.2]], "#C8883C"); a.strich([[-5.0, 1.6], [-2.2, 2.0]], 4).strich([[-5.0, 1.6], [-5.1, -1.2]], 2.6).strich([[-2.2, 2.0], [-2.1, -1.2]], 2.6)
            b.flicken([[2.2, 4.6], [5.0, 4.2], [5.2, 0.8], [2.4, 1.2]], "#6F8B96", { stich: "#F3D9A0" }); b.naht([[5.2, 12.6], [5.0, 9.4], [5.2, 6.2]], { farbe: "#F0D9A8" }).naht([[1.6, 9.2], [4.8, 9.0]], { farbe: "#3B2A20" })
            e.flicken([[8.2, 7.4], [10.6, 6.8], [11.4, 4.2], [9.2, 4.0]], "#B0764A").naht([[8.6, 12.0], [9.6, 8.2]], { farbe: "#EFE3C6" })
            k.naht([[-1.0, 13.4], [-2.6, 12.8], [-4.2, 13.5]], { farbe: "#E2C79A" }).naht([[1.9, 13.4], [3.2, 12.6], [4.4, 13.4]], { farbe: "#E2C79A" })
        }
    },
    // Long to below the knee, shoulder collar, cloth around the neck, a slit at the front for walking
    t_mantel: {
        z: 40, stoffe: { moos: ST.moos, tuch: stoff("#D0A552", { hell: "#EFCE88", dunkel: "#9A7234" }), leder: ST.leder, sand: ST.sand },
        bau: () => { const f = leib({ d: 0.8, unten: 0.5, saat: 6, falten: 0.4 }), schoss = rock([0, 4.4, 0], [0, -15.6, 0.7], 5.0, 8.4, { falten: 7, tiefe: 0.75, platt: 0.8, d: 0.34, saat: 5, spalt: [0.12, 0.17], saum: 0.7 }), a = aufsatz(dick(f, 0.2), -4.4, 1.4, [1.35, 1.5, 0.6]), c = aufsatz(dick(f, 0.2), 4.5, 1.4, [1.35, 1.5, 0.6]); return { a, c,
            geist: [...KOPFGEIST(), ...HANDGEIST(), ...BEINGEIST()], teile: [
                teil("mantel", "moos", weich(0.6, f, schoss, aermel(0, { r: [2.6, 2.2, 1.8] }), aermel(1, { r: [2.6, 2.2, 1.8], saat: 13 })), undefined, { fein: 0.3, e: 0.07 }),
                teil("pelerine", "moos", beule(schnitt(0.15, dick(weich(1.6, RUMPF, stab([-7.0, 12.7, -0.2], [7.0, 12.7, -0.2], 1.9)), 1.2), (x, y, z) => (9.4 + 0.6 * Math.sin(x * 1.3 + 1) - 0.03 * x * x - y) * 0.8, (x, y, z) => y - 15.4), kn(8, 0.4, 0.3)), undefined, { fein: 0.24, e: 0.06 }),
                teil("schal", "tuch", vereint(schal([0, 15.7, 0.7], 3.9, 1.5, { zahl: 6, tiefe: 0.4 }), schal([0, 14.4, 1.7], 3.6, 1.3, { zahl: 5, tiefe: 0.4, n: [-0.12, 1, 0.5], saat: 9 }), schlauch([[2.6, 13.4, 5.6, 1.0], [3.2, 11.4, 6.2, 1.15], [3.0, 9.2, 6.0, 1.3], [3.3, 7.4, 5.8, 1.35]])), undefined, { fein: 0.18, e: 0.05 }),
                teil("guertel", "leder", vereint(gurt(dick(f, 0.1), 3.6, 0.62, 0.32), a.sack, a.klappe, c.sack, c.klappe), undefined, { fein: 0.16 }),
                teil("stulpe", "sand", vereint(armring(0, 1.78, 2.05, 0.4, 1.35), armring(1, 1.78, 2.05, 0.4, 1.35)), undefined, { fein: 0.16 })] } },
        malt: K => {
            const m = K.an("mantel"), p = K.an("pelerine"), g = K.an("guertel")
            m.strich([[1.0, 10], [1.15, 6], [1.0, 2]], 3.4).strich([[0.95, 2.6], [1.0, -4], [1.05, -9]], 3).naht([[2.0, 2.4], [2.2, -5], [2.6, -14]], { farbe: "#D8C894", w: 2.4 }).naht([[-7.6, -14.2], [-4, -15.0], [-0.6, -14.8]], { farbe: "#D8C894", w: 2.4 }).naht([[2.8, -14.8], [5, -14.8], [8, -14.0]], { farbe: "#D8C894", w: 2.4 })
            m.flicken([[3.8, -7.4], [6.8, -7.2], [6.9, -10.8], [3.9, -11.2]], "#8B9668"); for (const y of [8.6, 6.2]) m.knopf(-0.2, y, 0.42, "#C9B074")
            for (const i of [0, 1]) m.flicken([[-1.2, 1.3], [1.2, 1.3], [1.2, -1.6], [-1.1, -1.7]].map(q => [armstelle(i, 1.02)[0] + q[0] * 0.95, armstelle(i, 1.02)[1] + q[1]]), "#B58552")
            p.naht([[-8.6, 9.0], [-5.6, 9.8], [-2, 9.6], [1.2, 10.5], [5, 9.9], [8.6, 8.8]], { farbe: "#D8C894", w: 2.4 }).strich([[0.4, 13.0], [0.7, 11.6], [0.6, 10.2]], 3); g.schnalle(0.2, 3.6, 1.7, 1.25); for (const q of [K.e.a, K.e.c]) g.knopf(q.knopf, 0.3, "#D6B565")
        }
    },
    // Sleeveless, waxed, with riveted bands and strips over the hips
    t_leder: {
        z: 40, stoffe: { panzer: stoff("#A06538", { hell: "#D29A62", dunkel: "#6E4226" }), band: stoff("#6A4630", { hell: "#9A7250" }), streif: stoff("#8E5A34", { hell: "#C08C58" }), stahl: ST.blank },
        bau: () => { const f = ohne(0.3, leib({ d: 0.95, unten: 1.4, falten: 0.14, hals: 3.1, saat: 7 }), ...zwei(i => stab([s(i) * 7.7, 12.2, 0], [s(i) * 10.4, 3.6, 0], 2.55))); return {
            geist: [...KOPFGEIST(), ...ARMGEIST()], teile: [
                teil("panzer", "panzer", weich(0.5, f, ...zwei(i => ei([s(i) * 2.7, 10.4, 3.0], [2.7, 2.3, 1.9]))), undefined, { fein: 0.28, e: 0.07 }),
                teil("streif", "streif", vereint(...[-6.0, -4.2, -2.4, -0.6, 1.2, 3.0, 4.8].map((x, k) => platte(HUEFTE, [[x - 0.05, 2.0], [x + 1.55, 2.0], [x + 1.6, -3.8 + (k % 2) * 0.5], [x + 0.8, -5.0 + (k % 2) * 0.5], [x, -3.8 + (k % 2) * 0.5]], 0.62))), undefined, { fein: 0.2 }),
                teil("band", "band", vereint(gurt(f, 2.6, 0.85, 0.35), gurt(f, 7.2, 0.5, 0.3), platte(dick(f, 0.02), rechteck(-4.7, 7.6, -3.3, 16), 0.36), platte(dick(f, 0.02), rechteck(3.3, 7.6, 4.7, 16), 0.36), reif([0, 15.7, 0.5], [0, 1, 0.36], 3.6, 0.55, 0.7)), undefined, { fein: 0.18 }),
                ...zwei(i => [0, 1, 2].map(k => teil("schulter" + i + k, k % 2 ? "band" : "panzer", lamelle(i, 0.04 + k * 0.2, [3.3, 3.15, 2.95][k], 1.15), undefined, { fein: 0.2 }))),
                teil("ring", "stahl", vereint(reif([0, 7.2, 5.7], [0, 0, 1], 1.0, 0.24)), undefined, { fein: 0.1, e: 0.03 })] } },
        malt: K => {
            const p = K.an("panzer"), b = K.an("band"), q = K.an("streif")
            p.strich([[-1.6, 13.4], [-0.6, 10.4], [-0.5, 8.0]], 3).strich([[1.6, 13.4], [0.6, 10.4], [0.5, 8.0]], 3).naht([[-2.6, 6.2], [0, 5.8], [2.6, 6.2]], { farbe: "#E9CE98" }).naht([[-5.0, 5.4], [-4.6, 3.8]], { farbe: "#E9CE98" }).strich([[1.6, 5.4], [2.6, 4.4], [3.8, 4.2]], 3, { farbe: "#5A3420" }).strich([[2.0, 5.6], [2.9, 4.8]], 2.4, { farbe: "#E3B98A" })
            b.nieten([[-4, 14.6], [-4, 12.4], [-4, 10.2], [4, 14.6], [4, 12.4], [4, 10.2], [-4.6, 2.6], [-3.0, 2.6], [3.0, 2.6], [4.6, 2.6], [-4.4, 7.2], [-2.4, 7.2], [2.4, 7.2], [4.4, 7.2]], 0.27, "#E0D9BE"); b.schnalle(0, 2.6, 2.1, 1.6, { farbe: "#D9DDD2" }); b.schnalle(-4, 8.6, 1.2, 0.8, { w: 90 }); b.schnalle(4, 8.6, 1.2, 0.8, { w: 90 })
            for (const [k, x] of [-6.0, -4.2, -2.4, -0.6, 1.2, 3.0, 4.8].entries()) { const u = (k % 2) * 0.5; q.nieten([[x + 0.8, -3.7 + u]], 0.27, "#E0D9BE"); q.strich([[x + 0.3, 1.2], [x + 0.35, -3.0 + u]], 2, { farbe: "#5A3420" }) }
            for (const i of [0, 1]) for (const k of [0, 1, 2]) { const t = armstelle(i, 0.18 + k * 0.2); K.an("schulter" + i + k).nieten([[t[0] - 1.6, t[1] - 0.7], [t[0] + 1.6, t[1] - 0.1]].map(v => [v[0], v[1]]), 0.24, "#E0D9BE") }
        }
    },
    // Blue work gear, sleeves rolled up, pockets everywhere, neckerchief
    t_overall: {
        z: 40, stoffe: { blau: ST.blau, tasche: stoff("#5F95A0", { hell: "#97C3C6", dunkel: "#3E6670" }), tuch: stoff("#D9762E", { hell: "#F2A85E", dunkel: "#9E4E20" }), leder: ST.leder, stahl: ST.blank, gelb: stoff("#E0AE3E", { strich: null }), krempe: stoff("#8FB9BE", { hell: "#C2DCDA", dunkel: "#5D868E" }) },
        bau: () => { const f = leib({ d: 0.9, unten: -4.2, falten: 0.5, saat: 14 }), g = weich(0.6, f, schnitt(0.2, dick(HUEFTE, 0.55), halb([0, 1, 0], [0, 1, 0]), halb([0, -4.6, 0], [0, -1, 0]))), t = [aufsatz(g, -3.1, 9.6, [1.55, 1.6, 0.5], 3), aufsatz(g, 3.2, 9.6, [1.55, 1.6, 0.5], -3), aufsatz(g, -4.6, -1.8, [1.7, 1.8, 0.6], 4), aufsatz(g, 4.7, -1.8, [1.7, 1.8, 0.6], -4), aufsatz(g, -3.0, 5.6, [1.3, 1.1, 0.42], 2), aufsatz(g, 3.0, 5.6, [1.3, 1.1, 0.42], -2)]; return { t,
            geist: [...KOPFGEIST(), ...ARMGEIST()], teile: [
                teil("kluft", "blau", weich(0.5, g, aermel(0, { r: [2.7, 2.4, 2.2], bis: 0.3, falten: 0.5 }), aermel(1, { r: [2.7, 2.4, 2.2], bis: 0.3, falten: 0.5, saat: 17 })), undefined, { fein: 0.28, e: 0.07 }),
                teil("krempe", "krempe", vereint(...zwei(i => vereint(armring(i, 1.24, 2.3, 0.5, 1.3), armring(i, 1.06, 2.5, 0.42, 0.55)))), undefined, { fein: 0.18, e: 0.05 }),
                teil("taschen", "tasche", vereint(...t.map(q => vereint(q.sack, q.klappe)), kragen({ unten: 14.9, oben: 17.0, r: [3.7, 4.0], spalt: 1.5, d: 0.4 }), platte(dick(g, 0.05), [[-0.7, 12.6], [-1.6, 16.0], [-4.6, 15.2], [-3.6, 13.0]], 0.4), platte(dick(g, 0.05), [[0.7, 12.6], [1.6, 16.0], [4.6, 15.2], [3.6, 13.0]], 0.4)), undefined, { fein: 0.17, e: 0.05 }),
                teil("halstuch", "tuch", vereint(schal([0, 15.5, 0.9], 3.7, 1.0, { zahl: 5, tiefe: 0.3, n: [0, 1, 0.42] }), stab([0.2, 13.8, 5.2], [-1.5, 11.2, 5.9], 0.75, 0.95), stab([0.2, 13.8, 5.2], [1.6, 10.8, 5.9], 0.7, 0.85), kugel(0.1, 13.9, 5.4, 1.05)), undefined, { fein: 0.14, e: 0.04 }),
                teil("guertel", "leder", gurt(g, 2.7, 0.75, 0.35), undefined, { fein: 0.16 }),
                teil("werkzeug", "stahl", vereint(walze([3.9, 10.2, 5.0], [4.2, 13.0, 4.6], 0.2), reif([4.25, 13.2, 4.6], [0, 0.2, 1], 0.5, 0.2)), undefined, { fein: 0.08, e: 0.03 }), teil("stift", "gelb", vereint(walze([-3.9, 10.4, 4.9], [-4.0, 12.8, 4.5], 0.24), stab([-4.0, 12.8, 4.5], [-4.02, 13.4, 4.4], 0.22, 0.05)), undefined, { fein: 0.08, e: 0.03 })] } },
        malt: K => {
            const k = K.an("kluft"), t = K.an("taschen"), g = K.an("guertel")
            k.strich([[-0.35, 12.4], [-0.3, 6], [-0.3, 0], [-0.2, -4.2]], 2.6).strich([[0.35, 12.4], [0.4, 6], [0.4, 0], [0.4, -4.2]], 2.6); for (let y = 11.8; y > -4; y -= 0.62) k.gerade([[-0.18, y], [0.24, y]], 3, { farbe: "#D9DDD2" }); k.knopf(0.05, 12.2, 0.4, "#D9DDD2")
            k.naht([[-5.4, 12.4], [-5.2, 8], [-4.6, 4]], { farbe: "#E8C98A" }).naht([[5.4, 12.4], [5.2, 8], [4.6, 4]], { farbe: "#E8C98A" }); for (const q of K.e.t) t.knopf(q.knopf, 0.3, "#D6B565")
            k.fleck([[1.2, 1.4], [2.6, 1.0], [2.4, -0.4], [1.0, 0.0]], "#26373B", 0.5); g.schnalle(0, 2.7, 1.6, 1.4); g.nieten([[-3.2, 2.7], [-2.2, 2.7], [2.2, 2.7], [3.2, 2.7]], 0.2)
            const h = K.an("halstuch"); for (const [x, y] of [[-1.8, 14.6], [-0.4, 13.4], [1.6, 14.8], [0.8, 12.9], [-2.6, 15.4], [2.7, 15.4]]) h.knopf(x, y, 0.17, "#FBEBCB", 0.6)
        }
    },
    // Yellow protective suit, wide, with neck ring, air hose and tape at the wrists
    t_anzug: {
        z: 40, stoffe: { gelb: stoff("#DDB23A", { hell: "#F6DD86", dunkel: "#A67A26", tief: "#6E5020", glanz: 0.5, strich: strichfeld(0.3, 1, 0.3, 0.55) }), doppel: stoff("#C98D2C", { hell: "#EDBE5E", dunkel: "#8D5F22", glanz: 0.5 }), gummi: ST.gummi, kasten: stoff("#C9D2CC", { hell: "#F0F4EC", dunkel: "#8D9A97", glanz: 0.6 }), rot: ST.rot },
        bau: () => { const f = leib({ d: 1.25, unten: -4.6, falten: 0.75, saat: 23, je: 0.27, hals: 2.9 }), g = weich(0.9, f, schnitt(0.2, dick(HUEFTE, 0.8), halb([0, 0, 0], [0, 1, 0]), halb([0, -4.8, 0], [0, -1, 0]))); return {
            geist: KOPFGEIST(), teile: [
                teil("anzug", "gelb", weich(0.7, g, aermel(0, { r: [3.0, 2.6, 1.95], falten: 0.75, saat: 21 }), aermel(1, { r: [3.0, 2.6, 1.95], falten: 0.75, saat: 27 })), undefined, { fein: 0.28, e: 0.07 }),
                teil("leiste", "doppel", vereint(platte(g, [[-0.8, 13.6], [1.0, 13.6], [1.3, -4.0], [-0.5, -4.0]], 0.3), platte(g, [[-3.6, -0.6], [-1.6, -0.6], [-1.6, -3.2], [-3.6, -3.2]], 0.3)), undefined, { fein: 0.2 }),
                teil("ring", "gummi", vereint(reif([0, 15.8, 0.7], [0, 1, 0.4], 4.1, 0.85, 1.0), gurt(g, 2.4, 0.7, 0.3), ...zwei(i => vereint(armring(i, 1.8, 2.25, 0.3, 0.6), armring(i, 1.62, 2.45, 0.28, 0.45))), schlauch([[4.9, 4.4, 5.6, 0.55], [5.6, 6.2, 5.9, 0.55], [5.9, 8.8, 5.6, 0.55], [5.0, 11.6, 5.6, 0.55], [3.4, 13.6, 5.2, 0.55], [2.6, 14.9, 4.6, 0.55]])), undefined, { fein: 0.18, e: 0.05 }),
                teil("kasten", "kasten", vereint(quader([4.0, 2.4, 5.2], [1.6, 1.7, 0.9], 0.3), walze([4.9, 3.8, 5.2], [5.0, 4.6, 5.0], 0.75, 0.15)), undefined, { fein: 0.12, e: 0.04 }), teil("ventil", "rot", vereint(walze([3.3, 3.0, 5.9], [3.3, 3.0, 6.6], 0.62, 0.15)), undefined, { fein: 0.08 })] } },
        malt: K => {
            const a = K.an("anzug"), l = K.an("leiste"), r = K.an("ring"), k = K.an("kasten")
            a.feld(kreis(-3.3, 9.0, 2.1, 18), "#FBEFC2", { w: 3.4 }); fluegel(a, -3.3, 9.0, 1.75)
            l.naht([[-0.5, 13.2], [-0.2, 4], [-0.1, -3.6]], { farbe: "#5B4218", w: 2.4 }).naht([[0.7, 13.2], [0.95, 4], [1.0, -3.6]], { farbe: "#5B4218", w: 2.4 }); for (const y of [11.6, 7.8, 4.6, 0.2]) l.knopf(0.2 + (11 - y) * 0.015, y, 0.36, "#8E8E84")
            r.schnalle(-1.6, 2.4, 1.6, 1.4, { farbe: "#C2CBC8" }); k.gerade([[4.0, 2.2], [5.1, 2.2]], 3).gerade([[4.0, 1.5], [5.1, 1.5]], 3); k.knopf(3.3, 1.7, 0.26, "#A9C22E")
            a.flicken([[-5.9, 6.4], [-3.7, 6.0], [-3.7, 4.0], [-5.7, 4.2]], "#8E9A94", { stich: "#2B2722" }); a.fleck([[-6.2, 3.6], [-5.4, 4.6], [-5.0, 2.4], [-5.8, 1.6]], "#FFF3C4", 0.9)
        }
    },
    // Steel plates over a blue-grey gambeson, emblem of the Watch on the chest
    t_platten: {
        z: 40, stoffe: { wams: stoff("#71889A", { hell: "#A6BAC4", dunkel: "#4E6272" }), stahl: ST.stahl, blank: metall("#9AA6A8", { hell: "#DDE4DF", rost: 1 }), leder: ST.leder },
        bau: () => { const f = leib({ d: 0.7, unten: -3.0, falten: 0.3, saat: 33 }), h = dick(HUEFTE, 0.2), brust = [[-5.3, 14.6], [-3.0, 15.0], [-2.2, 13.9], [2.2, 13.9], [3.0, 15.0], [5.3, 14.6], [5.6, 10.4], [4.6, 7.2], [0, 6.2], [-4.6, 7.2], [-5.6, 10.4]]; return {
            geist: KOPFGEIST(), teile: [
                teil("wams", "wams", weich(0.5, f, aermel(0, { r: [2.45, 2.05, 1.75], falten: 0.32 }), aermel(1, { r: [2.45, 2.05, 1.75], falten: 0.32, saat: 15 }), kragen({ unten: 14.8, oben: 17.0, r: [3.5, 3.5], spalt: 0, d: 0.5 })), undefined, { fein: 0.28, e: 0.07 }),
                teil("bauch2", "stahl", platte(vereint(f, h), [[-5.4, 1.0], [5.4, 1.0], [5.8, -2.0], [3.2, -3.4], [0, -4.2], [-3.2, -3.4], [-5.8, -2.0]], 0.75, { rund: 0.2 }), undefined, { fein: 0.2 }), teil("bauch1", "blank", platte(f, [[-5.0, 3.9], [5.0, 3.9], [5.1, 1.2], [0, 0.0], [-5.1, 1.2]], 0.95, { rund: 0.2 }), undefined, { fein: 0.2 }), teil("bauch0", "stahl", platte(f, [[-4.9, 7.0], [4.9, 7.0], [4.9, 4.0], [0, 2.9], [-4.9, 4.0]], 1.1, { rund: 0.2 }), undefined, { fein: 0.2 }),
                teil("brust", "blank", platte(weich(0.8, f, stab([0, 13.4, 3.4], [0, 7.6, 4.8], 0.9)), brust, 1.25, { rund: 0.25 }), undefined, { fein: 0.22 }),
                ...zwei(i => [0, 1, 2].map(k => teil("schulter" + i + k, k % 2 ? "blank" : "stahl", lamelle(i, 0.0 + k * 0.21, [3.55, 3.3, 3.0][k], 1.2), undefined, { fein: 0.2 }))),
                ...zwei(i => teil("ellbogen" + i, "blank", ei(armstelle(i, 1.0).map((v, k) => v + [s(i) * 0.3, 0, 0.9][k]), [2.2, 2.2, 2.0]), undefined, { fein: 0.16 })),
                teil("riemen", "leder", vereint(gurt(f, 5.4, 0.36, 0.3), armring(0, 0.8, 2.5, 0.28, 0.45), armring(1, 0.8, 2.5, 0.28, 0.45), armring(0, 1.25, 2.3, 0.26, 0.4), armring(1, 1.25, 2.3, 0.26, 0.4), platte(f, rechteck(-4.3, 13.6, -3.1, 16.6), 0.9), platte(f, rechteck(3.1, 13.6, 4.3, 16.6), 0.9)), undefined, { fein: 0.16 })] } },
        malt: K => {
            const b = K.an("brust"), w = K.an("wams"); wappen(b, -2.9, 11.2, 1.45)
            b.strich([[0.05, 13.2], [0.1, 9.4], [0.05, 6.8]], 2.6, { o: 0.8 }).nieten([[-4.7, 13.6], [4.7, 13.6], [-4.9, 10.2], [4.9, 10.2], [-4.0, 7.8], [4.0, 7.8]]).strich([[1.6, 11.6], [3.2, 9.8]], 3.2, { farbe: "#4E5B60" }).strich([[1.9, 11.5], [3.4, 9.9]], 2, { farbe: "#F2F5EE" })
            b.fleck([[3.6, 8.6], [4.4, 8.9], [4.3, 7.9], [3.5, 7.6]], "#B5522A", 0.8)
            for (const [n, y] of [["bauch0", 4.6], ["bauch1", 1.8], ["bauch2", -1.4]]) K.an(n).nieten([[-4.2, y], [4.2, y]])
            for (const i of [0, 1]) { for (const k of [0, 1, 2]) { const t = armstelle(i, 0.13 + k * 0.21); K.an("schulter" + i + k).nieten([[t[0] - 1.5, t[1] - 0.8], [t[0] + 1.7, t[1] - 0.2]]) } K.an("ellbogen" + i).nieten([[armstelle(i, 1)[0], armstelle(i, 1)[1]]], 0.34); for (const t of [1.4, 1.55, 1.7]) { const p = armstelle(i, t), q = armstelle(i, t + 0.1); w.strich([[p[0] - 1.7, p[1] + 0.4], [p[0], p[1] - 0.1], [p[0] + 1.7, p[1] + 0.3]], 2.2, { o: 0.7 }) } }
        }
    },
    // Bark plates on leather, fur over the shoulders, two tusks
    t_keiler: {
        z: 40, stoffe: { leder: stoff("#7B5A40", { hell: "#A98560", dunkel: "#533B2B" }), rinde: ST.rinde, fell: ST.fell, hauer: ST.knochen, sehne: ST.sehne },
        bau: () => { const f = leib({ d: 0.7, unten: -2.6, falten: 0.3, saat: 43 }), sch = schollen(9, [0.4, 0.28, 0.4], 0.16, 0.5), pl = (p, d) => beule(platte(f, p, d, { rund: 0.2 }), sch, 1), glatt = i => aermel(i, { r: [2.5, 2.05, 1.7], falten: 0 }), schiene = zwei(i => vereint(...[[1.1, 1.42, 0.85], [1.46, 1.74, 0.62]].map(([a, b, d], k) => beule(schnitt(0.3, dick(glatt(i), d), halb(armstelle(i, a), minus(armstelle(i, 0.9), armstelle(i, 1.4))), halb(armstelle(i, b), minus(armstelle(i, 1.9), armstelle(i, 1.4)))), kn(71 + i + k * 3, 0.7, 0.4), 1)))); return {
            geist: KOPFGEIST(), teile: [
                teil("wams", "leder", weich(0.5, f, aermel(0, { r: [2.5, 2.05, 1.7], falten: 0.35 }), aermel(1, { r: [2.5, 2.05, 1.7], falten: 0.35, saat: 45 })), undefined, { fein: 0.28, e: 0.07 }),
                teil("rinde", "rinde", vereint(pl([[-5.4, 12.4], [-0.6, 12.8], [-0.4, 8.0], [-1.6, 6.4], [-4.8, 7.0], [-5.8, 9.4]], 1.2), pl([[5.4, 12.4], [0.7, 12.8], [0.5, 8.4], [1.4, 6.6], [4.8, 7.0], [5.8, 9.4]], 1.05), pl([[-4.8, 6.6], [-1.0, 6.0], [1.0, 6.2], [4.8, 6.6], [5.0, 3.0], [1.6, 2.0], [-1.4, 2.2], [-5.0, 3.2]], 0.95), pl([[-5.0, 2.6], [-1.2, 1.6], [1.4, 1.5], [5.0, 2.6], [5.4, -1.8], [2.4, -3.8], [0, -3.0], [-2.6, -3.9], [-5.4, -1.6]], 0.85), ...schiene), undefined, { fein: 0.2, e: 0.06 }),
                teil("sehne", "sehne", vereint(gurt(f, 6.4, 0.16, 1.1), gurt(f, 2.2, 0.16, 1.0), ...zwei(i => vereint(...[1.22, 1.6].map((t, k) => riemen(vereint(glatt(i), schiene[i]), armstelle(i, t), minus(armstelle(i, 1.9), armstelle(i, 1.2)), 0.2, 0.28))))), undefined, { fein: 0.1, e: 0.03 }),
                teil("fell", "fell", beule(weich(1.4, reif([0, 14.6, 0.2], [0, 1, 0.3], 4.3, 1.5, 1.5), ...zwei(i => ei([s(i) * 7.2, 12.6, -0.1], [3.3, 2.6, 3.4]))), kn(47, 0.5, 0.6), 1.3), undefined, { fein: 0.24, e: 0.07 }),
                teil("hauer", "hauer", vereint(...zwei(i => schlauch([[s(i) * 4.9, 12.0, 3.9, 0.95], [s(i) * 7.6, 12.0, 5.0, 0.9], [s(i) * 9.6, 14.0, 4.6, 0.7], [s(i) * 10.2, 16.8, 3.6, 0.42], [s(i) * 9.6, 18.8, 2.8, 0.1]]))), undefined, { fein: 0.14, e: 0.04 })] } },
        malt: K => { const r = K.an("rinde"); for (const [a, b, c] of [[-4.2, 11.6, 8], [-2.4, 12.0, 7.4], [2.2, 12, 8.4], [4.0, 11.6, 7.6], [-3.2, 5.8, 3.2], [-0.6, 5.4, 2.8], [2.6, 5.8, 3.0], [-3.4, 1.4, -2.6], [0.4, 0.8, -2.4], [3.4, 1.4, -2.6]]) r.strich([[a, b], [a + 0.4, (b + c) / 2], [a - 0.1, c]], 3); const h = K.an("hauer"); for (const i of [0, 1]) h.strich([[s(i) * 6.4, 11.7], [s(i) * 8.6, 12.6], [s(i) * 9.8, 14.8]], 2.4, { farbe: "#8C764E" }) },
        davor: K => { K.dazu(zotteln(K, "fell", 190, (x, y) => [x * 0.16, -1], { hell: "#BFA280", dunkel: "#2B211B", lang: 1.7, w: 3, saat: 6, rand: 0.4 })) }
    },
    // Strange fabric from the time before the tone: fine mesh, light strips, no hem
    t_mesh: {
        z: 40, stoffe: { netz: stoff("#6FA9A6", { hell: "#A9D6CE", dunkel: "#477876", tief: "#2C5254", glanz: 0.45, strich: strichfeld(0.9, 0.5, 0, 0.5), strichab: 1.7, w: [1.0, 1.7], kreuz: strichfeld(-0.9, 0.5, 0, 0.5), kreuzab: 1.5, tusche: "#2F6466" }), bahn: stoff("#DCEBE2", { hell: "#FFFFFF", dunkel: "#9FBDB6", glanz: 0.5, strich: null }), kern: stoff("#F2B548", { hell: "#FFF0BE", strich: null, kreuz: null }), stahl: metall("#5F747A", { hell: "#A9BCBC", glanz: 0.35 }) },
        bau: () => { const f = leib({ d: 0.42, unten: -3.0, falten: 0.16, saat: 51, hals: 2.5 }), bahn = (p, d = 0.26) => platte(f, p, d, { rund: 0.1 }); return {
            geist: KOPFGEIST(), teile: [
                teil("netz", "netz", weich(0.6, f, aermel(0, { r: [2.25, 1.9, 1.5], falten: 0.16 }), aermel(1, { r: [2.25, 1.9, 1.5], falten: 0.16, saat: 53 })), undefined, { fein: 0.28, e: 0.07 }),
                teil("bahn", "bahn", vereint(kragen({ unten: 14.7, oben: 17.8, r: [3.3, 3.0], spalt: 0.35, d: 0.4, kipp: 0.35 }), bahn([[-6.6, 14.8], [-5.0, 15.4], [-1.1, 10.0], [-1.1, 7.0], [-2.0, 7.2]]), bahn([[6.6, 14.8], [5.0, 15.4], [1.1, 10.0], [1.1, 7.0], [2.0, 7.2]]), bahn([[-4.8, 5.6], [-1.6, 4.4], [-1.6, 3.2], [-4.9, 4.2]]), bahn([[4.8, 5.6], [1.6, 4.4], [1.6, 3.2], [4.9, 4.2]]), bahn([[-5.0, 2.4], [-1.6, 1.4], [-1.6, 0.2], [-5.1, 1.0]]), bahn([[5.0, 2.4], [1.6, 1.4], [1.6, 0.2], [5.1, 1.0]]), ...zwei(i => vereint(armring(i, 0.42, 2.35, 0.24, 0.5), armring(i, 1.1, 2.1, 0.24, 0.5), armring(i, 1.88, 1.62, 0.28, 0.6)))), undefined, { fein: 0.16, e: 0.05 }),
                teil("fassung", "stahl", vereint(schnitt(0.1, walze([0, 8.3, 3], [0, 8.3, 5.5], 1.55, 0.2), halb([0, 0, 0], [0, 0, -1])), platte(f, [[-0.55, 6.9], [0.55, 6.9], [0.5, -2.6], [-0.5, -2.6]], 0.34)), undefined, { fein: 0.12, e: 0.04 }), teil("kern", "kern", schnitt(0.1, ei([0, 8.3, 5.3], [0.95, 0.95, 0.6]), halb([0, 0, 5], [0, 0, -1])), undefined, { fein: 0.08, e: 0.03 })] } },
        malt: K => { const b = K.an("bahn"); for (const q of [-1, 1]) b.strich([[q * 5.6, 14.6], [q * 1.7, 9.4], [q * 1.6, 7.6]], 2.6, { farbe: "#2E9C9A" }); const g = K.an("fassung"); for (const y of [5.6, 4.2, 2.8, 1.4, 0, -1.4]) g.gerade([[-0.32, y], [0.32, y]], 4, { farbe: "#F2B548" }); K.an("netz").strich([[8.4, 8.6], [9.4, 7.8], [9.0, 7.0], [10.2, 6.2]], 4, { farbe: "#234447" }) },
        davor: K => { const [x, y] = K.P([0, 8.3, 5.9]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, q = 1.9 * K.s, l = 2.5 * K.s; K.dazu(K.feder([[x + Math.cos(a) * q, y + Math.sin(a) * q], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 5, { farbe: "#F2B548", an: 0.6, ab: 0.4 })) } }
    }
}
