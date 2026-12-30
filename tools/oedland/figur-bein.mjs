// Trousers and shoes. Limits that all of them keep: see figurbau.mjs (basic forms of the clothing).
import * as B from "./figurbau.mjs"
const { FUSSWINKEL, LEIBGEIST, RUMPF, S, beinachse, umbein, ohne, beinstelle, beule, dick, ei, halb, hosenbein, hosenform, kn, kugel, metall, minus, mitte, platte, plus, quader, raum, reif, riemen, schlauch, schnitt, schollen, setze, stab, stiefel, stoff, strichfeld, tasche, teil, vereint, walze, weich, zotteln } = B
const { abs } = Math

const LEDER = stoff("#8E5F3A", { hell: "#C2905C" }), STAHL = metall("#8D9A9C", { hell: "#D2DAD6", rost: 1 }), SEIL = stoff("#C9AA70", { hell: "#EBD6A2", strich: strichfeld(1, 0.8, 0.3, 0.4), strichab: 0.8, kreuz: null }), GUMMI = stoff("#5A5B58", { hell: "#9A9A90", dunkel: "#3D3E3D", tief: "#292A2A", strichab: 0.36, glanz: 0.42 })
const zwei = fn => [fn(0), fn(1)], s = i => i ? 1 : -1
// Belt around the waistband, y height
const guertel = (y, d = 0.75, h = 0.55) => schnitt(0.12, dick(RUMPF, d), halb([0, y + h, 0], [0, 1, 0.04]), halb([0, y - h, 0], [0, -1, -0.04]))
// Strap that lies exactly on the trouser leg and ends in the middle instead of running over both legs. o as with hosenform
// ueber: plates the strap runs over
const beinband = (i, t, o, h = 0.3, d = 0.3, neig = 0, ueber = null) => schnitt(0.05, riemen(ueber ? vereint(hosenbein(i, o), ueber) : hosenbein(i, o), beinstelle(i, t), plus(beinachse(i, t), [neig, 0, 0]), h, d), halb([s(i) * 0.12, 0, 0], [-s(i), 0, 0]))
// Centre of the leg (front) at height y
const mx = (i, y) => { const a = S.gelenk[i], k = S.knie[i], f = S.fuss[i]; return y > k[1] ? a[0] + (k[0] - a[0]) * (a[1] - y) / (a[1] - k[1]) : k[0] + (f[0] - k[0]) * (k[1] - y) / (k[1] - f[1]) }
const hosenlinien = Z => { Z.strich([[0.15, 3.2], [0.3, 0], [0.1, -3.4]], 3.2).strich([[1.2, 2.6], [1.3, 0.2], [0.4, -2.2]], 2.2, { o: 0.7 }).strich([[-5.0, 2.4], [-4.2, 0.6], [-5.6, -0.8]], 3).strich([[5.0, 2.4], [4.2, 0.6], [5.6, -0.8]], 3) }

export const HOSEN = {
    // Brown, wide ribs, turned up, rope as a belt
    b_cord: {
        z: 20, stoffe: { cord: stoff("#A06D42", { hell: "#CC9A66", dunkel: "#704A30", strich: strichfeld(1, 0.03, 0, 0.46), strichab: 1.15, w: [0.9, 2.2], kreuz: strichfeld(0.2, 1, 0.2, 0.5), kreuzab: 0.3 }), krempe: stoff("#C79C6C", { hell: "#E4C397" }), seil: SEIL },
        bau: () => ({
            geist: [LEIBGEIST], teile: [teil("hose", "cord", hosenform({ r: [4.15, 3.1, 2.15], falten: 0.6, saat: 3, bis: 0.93 }), undefined, { fein: 0.3, e: 0.07 }), teil("krempe", "krempe", vereint(...zwei(i => umbein(i, 1.83, [4.15, 3.1, 2.15], 0.0, 0.5, 1.15))), undefined, { fein: 0.18 }),
                teil("strick", "seil", vereint(guertel(3.0, 0.7, 0.3), guertel(2.5, 0.72, 0.28), kugel(-0.9, 2.7, 4.6, 0.62), schlauch([[-1.1, 2.6, 4.9, 0.26], [-1.9, 0.6, 5.2, 0.26], [-1.6, -1.6, 5.3, 0.24], [-2.0, -2.6, 5.3, 0.4]]), schlauch([[-0.7, 2.6, 4.9, 0.26], [-0.6, 0.8, 5.2, 0.26], [-0.9, -0.6, 5.3, 0.24], [-0.7, -1.4, 5.3, 0.4]])), undefined, { fein: 0.14, e: 0.04 })]
        }),
        malt: K => {
            const h = K.an("hose"); hosenlinien(h)
            h.fleck([[2.6, -11.4], [5.4, -11.2], [5.8, -13.6], [5.0, -16], [2.8, -15.6]], "#D3A878", 0.6)      // worn-through knee
            h.flicken([[-6.2, -11.2], [-2.6, -10.8], [-2.4, -14.8], [-6.2, -15.3]], "#6F7B52"); h.flicken([[3.6, -4.6], [6.4, -4.9], [6.0, -7.4], [3.4, -7.0]], "#C77A45")
            for (const i of [0, 1]) h.strich([[mx(i, -15.6) - 2, -16.0], [mx(i, -15.6), -16.7], [mx(i, -15.6) + 2, -16.2]], 3).strich([[mx(i, -20) - 1.6, -20.6], [mx(i, -20) + 1.4, -21.4]], 2.6)
        }
    },
    // Tight, knees of bicycle inner tube, shins wrapped in cloth
    b_laeufer: {
        z: 20, stoffe: { tuch: stoff("#66775F", { hell: "#97A888", dunkel: "#46543F" }), gummi: GUMMI, binde: stoff("#C8B992", { hell: "#E8DDBC", dunkel: "#97875F", strich: strichfeld(0.2, 1, 0.2, 0.35) }), leder: LEDER, messing: metall("#D0A24A") },
        bau: () => ({
            geist: [LEIBGEIST], teile: [teil("hose", "tuch", hosenform({ r: [3.95, 2.75, 1.75], falten: 0.42, saat: 8, bis: 0.94 }), undefined, { fein: 0.3, e: 0.07 }),
                teil("knie", "gummi", vereint(...zwei(i => vereint(...[0.87, 0.95, 1.03, 1.11].map((t, k) => weich(0.3, beinband(i, t, { r: [3.95, 2.75, 1.75], falten: 0.42, saat: 8 }, 0.4, 0.55), beinband(i, t, { r: [3.95, 2.75, 1.75], falten: 0.42, saat: 8 }, 0.2, 0.75)))))), undefined, { fein: 0.14, e: 0.04 }),
                teil("binde", "binde", vereint(...zwei(i => vereint(...[1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.89].map((t, k) => beinband(i, t, { r: [3.95, 2.75, 1.75], falten: 0.1, saat: 8 }, k % 2 ? 0.62 : 0.42, k % 2 ? 0.38 : 0.62, s(i) * (k % 2 ? 2.6 : 2)))))), undefined, { fein: 0.14, e: 0.04 }),
                teil("guertel", "leder", vereint(guertel(2.9, 0.72, 0.5), ...[[4.7, 1.5, 3.6, 0.9]].map(([x, y, z, n]) => { const t = tasche([x, y, z], [n, 0, 1], [1.2, 1.4, 0.7]); return vereint(t.sack, t.klappe) })), undefined, { fein: 0.15 })]
        }),
        malt: K => {
            const h = K.an("hose"); hosenlinien(h)
            for (const i of [0, 1]) { const x = y => mx(i, y) + s(i) * 2.2; h.naht([[x(0) + s(i), 0], [x(-5) + s(i) * 0.6, -5], [x(-10), -10.4]], { farbe: "#D9A33C", w: 3 }) }
            h.strich([[-5.6, -5.4], [-3.4, -4.4], [-1.4, -4.6]], 3).strich([[5.6, -6.4], [3.6, -5.2], [1.6, -5.0]], 3)
            const g = K.an("guertel"); g.schnalle(-0.2, 2.8, 1.5, 0.95); const k = K.an("knie"); for (const i of [0, 1]) k.knopf(mx(i, -13.8) + s(i) * 1.0, -13.4, 0.3, "#D6B565", 2.4)
        }
    },
    // Yellow waders with welded seams, double knees, taped over in black
    b_strahlen: {
        z: 20, stoffe: { gelb: stoff("#DDB23A", { hell: "#F6DD86", dunkel: "#A67A26", tief: "#6E5020", glanz: 0.5, strich: strichfeld(0.3, 1, 0.3, 0.55) }), doppel: stoff("#C98D2C", { hell: "#EDBE5E", dunkel: "#8D5F22", glanz: 0.5 }), band: GUMMI },
        bau: () => { const f = hosenform({ r: [4.45, 3.4, 2.2], falten: 0.75, saat: 12, je: 0.28, bis: 0.94, weite: 0.6 }); return {
            geist: [LEIBGEIST], teile: [teil("hose", "gelb", f, undefined, { fein: 0.3, e: 0.07 }), teil("doppel", "doppel", vereint(...zwei(i => platte(f, [[-2.5, 2.4], [2.5, 2.6], [2.7, -2.6], [0, -3.4], [-2.6, -2.4]].map(p => [S.knie[i][0] + p[0], S.knie[i][1] + p[1]]), 0.28))), undefined, { fein: 0.2 }),
                teil("band", "band", vereint(guertel(3.0, 0.95, 0.6), ...zwei(i => vereint(...[1.4, 1.84].map(t => beinband(i, t, { r: [4.45, 3.4, 2.2], falten: 0.75, saat: 12, je: 0.28 }, 0.55, 0.3))))), undefined, { fein: 0.16 })] } },
        malt: K => {
            const h = K.an("hose"); h.strich([[0.1, 2.4], [0.2, -0.6], [0, -3.6]], 4)
            for (const i of [0, 1]) { const x = y => mx(i, y) + s(i) * 1.6; h.strich([[x(0) + s(i) * 0.8, 1], [x(-4), -4.6]], 2.6).strich([[x(-17), -17.4], [x(-23), -23]], 2.6).fleck([[mx(i, -18) - 1.4, -17.6], [mx(i, -18) - 0.8, -17.6], [mx(i, -21) - 0.7, -20.4], [mx(i, -21) - 1.2, -20.4]], "#FFF3C4", 0.9) }
            const d = K.an("doppel"); for (const i of [0, 1]) { const [x, y] = S.knie[i]; d.naht([[x - 2.1, y + 2.0], [x + 2.1, y + 2.2], [x + 2.2, y - 2.3], [x, y - 3.0], [x - 2.2, y - 2.1], [x - 2.1, y + 2.0]], { farbe: "#5B4218", w: 2.4 }) }
            const b = K.an("band"); b.schnalle(0.2, 2.9, 1.7, 1.0, { farbe: "#C2CBC8" })
        }
    },
    // Workshop trousers full of pockets, screwdriver on the leg, leather knees
    b_taschen: {
        z: 20, stoffe: { blau: stoff("#4F8390", { hell: "#86B6BC", dunkel: "#355963", tief: "#243F48" }), tasche: stoff("#5F95A0", { hell: "#97C3C6", dunkel: "#3E6670" }), leder: LEDER, werkzeug: metall("#A9B3B2", { hell: "#E3E8E2" }), griff: stoff("#D9762E", { hell: "#F2A85E", strich: null }) },
        bau: () => { const f = hosenform({ r: [4.25, 3.15, 2.2], falten: 0.5, saat: 21, bis: 0.96 }), t = [tasche([-6.5, -6.2, 1.6], [-0.75, 0, 1], [1.7, 2.1, 0.7]), tasche([6.8, -6.4, 1.2], [0.75, 0, 1], [1.7, 2.1, 0.7]), tasche([-5.4, -18.4, 1.9], [-0.7, 0, 1], [1.15, 1.5, 0.45])]; return { t,
            geist: [LEIBGEIST], teile: [teil("hose", "blau", f, undefined, { fein: 0.3, e: 0.07 }), teil("taschen", "tasche", vereint(...t.map(q => vereint(q.sack, q.klappe)), platte(f, [[-5.4, 1.9], [-2.0, 2.2], [-2.1, -1.6], [-4.9, -1.8]], 0.25), platte(f, [[5.4, 1.9], [2.2, 2.2], [2.3, -1.6], [5.0, -1.8]], 0.25)), undefined, { fein: 0.17 }),
                teil("knie", "leder", vereint(...zwei(i => platte(f, [[-2.3, 2.1], [2.3, 2.3], [2.4, -1.9], [0, -2.8], [-2.3, -1.8]].map(p => [S.knie[i][0] + p[0], S.knie[i][1] + p[1]]), 0.3)), guertel(3.0, 0.72, 0.58)), undefined, { fein: 0.18 }),
                teil("stahl", "werkzeug", vereint(walze([7.0, -4.6, 3.1], [7.2, -2.2, 3.1], 0.2), quader([5.4, 0.2, 4.4], [0.22, 2.2, 0.16]), reif([5.4, 2.4, 4.5], [0, 0, 1], 0.52, 0.2)), undefined, { fein: 0.1, e: 0.03 }), teil("griffe", "griff", vereint(walze([6.95, -4.4, 3.0], [6.7, -1.6, 3.0], 0.42, 0.15)), undefined, { fein: 0.1 })] } },
        malt: K => {
            const h = K.an("hose"); h.strich([[0.15, 2.4], [0.3, 0], [0.1, -3.4]], 3.2)
            for (const i of [0, 1]) { const x = y => mx(i, y) + s(i) * 0.4; h.naht([[x(-3), -3], [x(-10), -10.6]], { farbe: "#E8C98A" }).naht([[x(-17), -17.2], [x(-24), -24.4]], { farbe: "#E8C98A" }) }
            h.fleck([[3.0, -19], [4.8, -18.6], [5.2, -20.4], [3.6, -21]], "#2C3E42", 0.55)
            const t = K.an("taschen"); for (const q of K.e.t) t.knopf(q.knopf, 0.32, "#D6B565"); t.naht([[-5.1, 1.2], [-2.3, 1.5]], { farbe: "#E8C98A" }).naht([[5.1, 1.2], [2.5, 1.5]], { farbe: "#E8C98A" })
            const k = K.an("knie"); for (const i of [0, 1]) { const [x, y] = S.knie[i]; k.naht([[x - 1.9, y + 1.7], [x + 1.9, y + 1.9], [x + 1.9, y - 1.6], [x, y - 2.4], [x - 1.9, y - 1.5], [x - 1.9, y + 1.7]]) } k.schnalle(0, 2.9, 1.5, 1.1)
        }
    },
    // Steel plates on thigh, knee and shin, blue-grey cloth
    b_wacht: {
        z: 20, stoffe: { tuch: stoff("#71889A", { hell: "#A6BAC4", dunkel: "#4E6272" }), stahl: STAHL, leder: LEDER },
        bau: () => { const f = hosenform({ r: [4.05, 2.9, 2.0], falten: 0.42, saat: 31, bis: 0.96 }), O = { r: [4.05, 2.9, 2.0], falten: 0.42, saat: 31 }, oben = i => platte(f, [[-2.4, -3.2], [2.3, -3.2], [2.1, -9.6], [0.2, -10.6], [-2.0, -9.8]].map(p => [mx(i, -6) + s(i) * 0.7 + p[0], p[1]]), 0.55, { rund: 0.2 }), unten = i => platte(f, [[-2.0, -16.4], [2.0, -16.4], [1.5, -23.6], [0, -24.6], [-1.5, -23.6]].map(p => [mx(i, p[1]) + p[0], p[1]]), 0.42, { rund: 0.2 }); return {
            geist: [LEIBGEIST], teile: [teil("hose", "tuch", f, undefined, { fein: 0.3, e: 0.07 }),
                teil("schenkel", "stahl", vereint(...zwei(oben)), undefined, { fein: 0.2 }),
                teil("knie", "stahl", vereint(...zwei(i => { const [x, y, z] = S.knie[i]; return weich(0.5, ei([x, y + 0.2, z + 2.2], [2.75, 2.5, 2.0]), stab([x - 2.3, y, z + 1.9], [x + 2.3, y, z + 1.9], 0.8)) })), undefined, { fein: 0.18 }),
                teil("schiene", "stahl", vereint(...zwei(unten)), undefined, { fein: 0.18 }),
                teil("riemen", "leder", vereint(guertel(3.0, 0.78, 0.62), ...zwei(i => vereint(...[0.36, 0.66].map(t => beinband(i, t, O, 0.45, 0.3, 0, oben(i))), ...[1.36, 1.72].map(t => beinband(i, t, O, 0.36, 0.28, 0, unten(i)))))), undefined, { fein: 0.15 })] } },
        malt: K => {
            K.an("hose").strich([[0.15, 2.4], [0.2, -0.4], [0, -3.6]], 3.2)
            const a = K.an("schenkel"), c = K.an("schiene"), k = K.an("knie")
            for (const i of [0, 1]) { const x = mx(i, -6) + s(i) * 0.7; a.strich([[x, -3.8], [x + 0.1, -7], [x + 0.1, -10]], 2.6, { o: 0.8 }).nieten([[x - 1.9, -3.9], [x + 1.8, -3.9], [x - 1.5, -9.2], [x + 1.6, -9.0]]); const y = S.knie[i][1], q = S.knie[i][0]; k.strich([[q - 1.7, y - 0.6], [q, y - 1.1], [q + 1.7, y - 0.6]], 2.6).nieten([[q - 1.8, y + 0.2], [q + 1.8, y + 0.2]]); c.strich([[mx(i, -17), -17], [mx(i, -23), -23.6]], 2.8, { o: 0.8 }).nieten([[mx(i, -17) - 1.5, -17.1], [mx(i, -17) + 1.5, -17.1]]) }
            a.fleck([[-5.6, -7.6], [-4.6, -7.2], [-4.4, -8.4], [-5.2, -8.8]], "#B5522A", 0.8); K.an("riemen").schnalle(0, 2.9, 1.8, 1.2, { farbe: "#C2CBC8" })
        }
    },
    // Bark plates over leather, fur at the hip, laced with sinews
    b_keiler: {
        z: 20, stoffe: { leder: stoff("#7B5A40", { hell: "#A98560", dunkel: "#533B2B" }), rinde: stoff("#A08560", { hell: "#CDB88C", dunkel: "#6E5740", tief: "#46372A", schmutz: 0.5, strich: strichfeld(1, 0.15, 0.3, 0.4) }), sehne: stoff("#E3D3A8", { hell: "#F6EBC8", strich: null, kreuz: null }), fell: stoff("#6B5747", { hell: "#9B826A", dunkel: "#463930", strich: null, kreuz: null }) },
        bau: () => { const f = hosenform({ r: [4.0, 2.95, 2.15], falten: 0.35, saat: 41, bis: 0.96 }), sch = schollen(5, [0.42, 0.3, 0.42], 0.16, 0.5), pl = (p, d) => beule(platte(f, p, d, { rund: 0.2 }), sch, 1), borke = zwei(i => { const g = y => mx(i, y) + s(i) * 0.4; return vereint(pl([[-2.8, -4.0], [2.6, -4.2], [2.7, -8.0], [1.6, -11.2], [-1.2, -11.6], [-2.6, -9.0]].map(p => [g(-7) + p[0], p[1]]), 0.7), pl([[-2.5, -12.0], [2.4, -12.2], [2.3, -15.4], [0.2, -16.6], [-2.4, -15.2]].map(p => [g(-14) + p[0], p[1]]), 0.75), pl([[-2.0, -17.0], [1.9, -17.0], [1.6, -22.6], [0.1, -24.6], [-1.6, -22.8]].map(p => [mx(i, p[1]) + p[0], p[1]]), 0.45)) }); return {
            geist: [LEIBGEIST], teile: [teil("hose", "leder", f, undefined, { fein: 0.3, e: 0.07 }), teil("rinde", "rinde", vereint(...borke), undefined, { fein: 0.2, e: 0.06 }),
                teil("sehne", "sehne", vereint(...zwei(i => vereint(...[0.45, 0.6, 1.02, 1.5, 1.68].map((t, k) => beinband(i, t, { r: [4.0, 2.95, 2.15], falten: 0.35, saat: 41 }, 0.18, 0.26, k % 2 ? 2 : -2, borke[i]))))), undefined, { fein: 0.1, e: 0.03 }),
                teil("fell", "fell", beule(vereint(guertel(2.6, 1.0, 1.1), platte(RUMPF, [[-5.8, 2.6], [5.8, 2.6], [6.0, -2.6], [3.2, -3.4], [1.2, -5.4], [-1.4, -5.0], [-3.4, -3.2], [-6.0, -2.8]], 1.1)), kn(7, 0.6, 0.5), 1.2), undefined, { fein: 0.22 })] } },
        malt: K => { const r = K.an("rinde"); for (const i of [0, 1]) for (const [a, b, c] of [[-0.9, -5, -10], [0.8, -4.8, -9.4], [-0.4, -13, -15.6], [0.7, -18, -22.6], [-0.7, -18.2, -21.4]]) r.strich([[mx(i, b) + a, b], [mx(i, b) + a + 0.4, (b + c) / 2], [mx(i, c) + a - 0.1, c]], 3) },
        davor: K => { K.dazu(zotteln(K, "fell", 95, (x, y) => [x * 0.12, -1], { hell: "#B99C7C", dunkel: "#2B211B", lang: 1.7, w: 3, saat: 4, rand: 0.35 })) }
    }
}

// ================================================================ Shoes
// Shaft cut straight at the top and hollow, WADEN hides the back wall as a ghost
const WADEN = [0, 1].map(i => teil("wade" + i, "geist", stab(beinstelle(i, 1.1), beinstelle(i, 2), 2.25, 1.7)))
const paar = o => [0, 1].map(i => {
    const q = stiefel(S, i, Object.assign({ vor: FUSSWINKEL[i] }, o)), a = S.fuss[i], k = S.knie[i], auf = minus(k, a)
    return Object.assign(q, { leder: ohne(0.05, schnitt(0.12, q.leder, halb(mitte(a, k, o.schaft), auf)), stab(mitte(a, k, o.schaft * 0.55 + 0.03), mitte(a, k, o.schaft + 0.3), o.r[0] - 0.32)) })
})
// Point on the shoe: u across, y height above the sole, z forwards, in the space of the foot
const am = (i, p) => raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] }).hin(p)
// Lacing: crosses on the instep from z0 (top) to z1 (front)
function schnuerung(K, name, i, { von = 0.9, bis = 3.4, n = 4, b = 0.62, farbe = "#F3E8CC", w = 3.4, y0 = 1.3, y1 = 0.35 } = {}) {
    const Z = K.an(name, { spiel: 1.4 }), P = (u, t) => am(i, [u, y0 + (y1 - y0) * t + 0.35, von + (bis - von) * t])
    for (let k = 0; k < n; k++) { const t = k / n, q = (k + 1) / n; Z.gerade([P(-b, t), P(b, q)], w + 2.6).gerade([P(b, t), P(-b, q)], w + 2.6).gerade([P(-b, t), P(b, q)], w, { farbe }).gerade([P(b, t), P(-b, q)], w, { farbe }) }
}
const schaftring = (i, t, R, r = 0.3, q = 0.6) => reif(mitte(S.fuss[i], S.knie[i], t), minus(S.knie[i], S.fuss[i]), R, r, q)
const sohle = (i, h, b = 1, l = 1) => { const R = raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] }); return setze(schnitt(0.2, vereint(walze([0, -1.7 - h, 3.2 * l], [0, -1.6, 3.2 * l], 1.95 * b), quader([0, -1.65 - h / 2, 1.0], [1.8 * b, h / 2, 2.4 * l], 0.15), walze([0, -1.7 - h, -0.9], [0, -1.6, -0.9], 1.75 * b)), halb([0, -1.5, 0], [0, 1, 0])), R) }

export const SCHUHE = {
    // One red, one blue: canvas, white toe caps
    s_turn: {
        z: 30, wurf: false, stoffe: { rot: stoff("#C6442F", { hell: "#EA8262" }), blau: stoff("#3E7FA6", { hell: "#7FB4CC" }), weiss: stoff("#EDE4CC", { hell: "#FFFBEC", dunkel: "#B5A98C", tief: "#80765F" }) },
        bau: () => { const p = paar({ schaft: 0.09, r: [1.95, 1.85] }); return { geist: WADEN, teile: [teil("rot", "rot", p[0].leder, undefined, { fein: 0.18 }), teil("blau", "blau", p[1].leder, undefined, { fein: 0.18 }),
            teil("sohle", "weiss", vereint(...[0, 1].map(i => sohle(i, 0.75, 1, 1.02))), undefined, { fein: 0.15 }), teil("kappe", "weiss", vereint(...[0, 1].map(i => setze(schnitt(0.15, ei([0, -0.75, 3.9], [1.72, 1.25, 1.95]), halb([0, 0, 3.7], [0, -0.35, -1])), raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] })))), undefined, { fein: 0.14 }), teil("rand", "weiss", vereint(schaftring(0, 0.1, 1.9, 0.26, 0.4), schaftring(1, 0.1, 1.9, 0.26, 0.4)), undefined, { fein: 0.14 })] } },
        malt: K => { schnuerung(K, "rot", 0, { von: 0.6, bis: 2.6, n: 3, y0: 1.3, y1: 0.6 }); schnuerung(K, "blau", 1, { von: 0.6, bis: 2.6, n: 3, y0: 1.3, y1: 0.6 }); const Z = K.an("sohle", { spiel: 1.2 }); for (const i of [0, 1]) Z.strich([[-1.9, -2.0, 3.4], [-1.2, -2.0, 4.8], [0, -2.0, 5.3], [1.2, -2.0, 4.8], [1.9, -2.0, 3.4]].map(p => am(i, p)), 3.4, { farbe: i ? "#3E7FA6" : "#C6442F" }) }
    },
    // Soft leather, laced crosswise, cloth cuff
    s_laeufer: {
        z: 30, stoffe: { leder: stoff("#B58552", { hell: "#E0B784", dunkel: "#80572F" }), sohle: stoff("#5D4C3E", { hell: "#8E7A66", strich: null }), tuch: stoff("#66775F", { hell: "#97A888" }), schnur: stoff("#EADBB2", { strich: null, kreuz: null }) },
        bau: () => { const p = paar({ schaft: 0.5, r: [2.6, 2.05], lang: 0.98 }); return { geist: WADEN, teile: [teil("leder", "leder", beule(vereint(p[0].leder, p[1].leder), kn(6, 0.5, 0.35), 1), undefined, { fein: 0.2, e: 0.05 }), teil("sohle", "sohle", vereint(sohle(0, 0.5, 0.97), sohle(1, 0.5, 0.97)), undefined, { fein: 0.15 }),
            teil("stulpe", "tuch", vereint(...[0, 1].map(i => vereint(schaftring(i, 0.5, 2.5, 0.5, 1.0), schaftring(i, 0.44, 2.5, 0.42, 0.7)))), undefined, { fein: 0.16 }), teil("schnur", "schnur", vereint(...[0, 1].map(i => vereint(...[0.08, 0.16, 0.24, 0.32].map((t, k) => riemen(p[i].leder, mitte(S.fuss[i], S.knie[i], t), plus(minus(S.knie[i], S.fuss[i]), [k % 2 ? 4 : -4, 0, k < 2 ? -3 : 0]), 0.17, 0.3))))), undefined, { fein: 0.1, e: 0.03 })] } },
        malt: K => { const Z = K.an("leder", { spiel: 1.2 }); for (const i of [0, 1]) Z.strich([[-1.5, -0.2, 2.2], [-0.8, 0.3, 3.4], [0.8, 0.3, 3.4], [1.5, -0.2, 2.2]].map(p => am(i, p)), 3.2).naht([[-1.2, -0.5, 4.2], [0, -0.1, 4.6], [1.2, -0.5, 4.2]].map(p => am(i, p))) }
    },
    // Rubber boots on thick lead blocks
    s_strahlen: {
        z: 30, stoffe: { gummi: stoff("#566A5C", { hell: "#93A892", dunkel: "#3A4A40", tief: "#28332D", glanz: 0.4 }), blei: metall("#8B979F", { hell: "#D3DADA", dunkel: "#5D676E", tief: "#3B444A" }), gelb: stoff("#E0B53C", { hell: "#FBE493", glanz: 0.5, strich: null }) },
        bau: () => { const p = paar({ schaft: 0.62, r: [3.0, 2.35], breit: 1.08 }); return { geist: WADEN, teile: [teil("gummi", "gummi", vereint(p[0].leder, p[1].leder), undefined, { fein: 0.22, e: 0.06 }), teil("blei", "blei", vereint(...[0, 1].map(i => vereint(sohle(i, 1.5, 1.2, 1.08), setze(schnitt(0.2, ei([0, -1.0, 4.2], [2.05, 1.5, 2.0]), halb([0, 0, 3.9], [0, -0.2, -1])), raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] }))))), undefined, { fein: 0.16 }),
            teil("band", "gelb", vereint(...[0, 1].map(i => vereint(schaftring(i, 0.62, 2.95, 0.34, 0.6), schaftring(i, 0.3, 2.6, 0.26, 0.5)))), undefined, { fein: 0.14 })] } },
        malt: K => { const b = K.an("blei", { spiel: 1.4 }); for (const i of [0, 1]) { b.strich([[-2.3, -2.3, 3.4], [-1.4, -2.3, 5.2], [0, -2.3, 5.8], [1.4, -2.3, 5.2], [2.3, -2.3, 3.4]].map(p => am(i, p)), 3); for (const u of [-1.3, 0, 1.3]) b.knopf(am(i, [u, -2.55, 5.5 - abs(u) * 0.35]), 0.26, "#E3E6DE", 2.2) } const g = K.an("gummi"); for (const i of [0, 1]) g.fleck([[mx(i, -20) - 1.6, -19.6], [mx(i, -20) - 1.0, -19.6], [mx(i, -23) - 1.0, -23], [mx(i, -23) - 1.5, -23]], "#CFE0C8", 0.85) }
    },
    // Ankle-high work shoes with shiny steel caps
    s_mech: {
        z: 30, stoffe: { leder: stoff("#A4602F", { hell: "#D6945A", dunkel: "#6E3F22" }), stahl: metall("#A9B4B5", { hell: "#EDF0EA", glanz: 0.3 }), sohle: stoff("#57504A", { hell: "#8A8178", strich: null }), futter: stoff("#D8C49A", { hell: "#F0E2BE" }) },
        bau: () => { const p = paar({ schaft: 0.27, r: [2.45, 2.2], breit: 1.06 }); return { geist: WADEN, teile: [teil("leder", "leder", vereint(p[0].leder, p[1].leder), undefined, { fein: 0.18, e: 0.05 }), teil("sohle", "sohle", vereint(sohle(0, 0.95, 1.1, 1.05), sohle(1, 0.95, 1.1, 1.05)), undefined, { fein: 0.15 }), teil("kappe", "stahl", vereint(...[0, 1].map(i => setze(schnitt(0.15, ei([0, -0.7, 3.9], [2.0, 1.5, 2.2]), halb([0, 0, 3.6], [0, -0.3, -1])), raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] })))), undefined, { fein: 0.14 }),
            teil("futter", "futter", vereint(schaftring(0, 0.27, 2.3, 0.42, 0.62), schaftring(1, 0.27, 2.3, 0.42, 0.62)), undefined, { fein: 0.14 })] } },
        malt: K => { for (const i of [0, 1]) schnuerung(K, "leder", i, { von: 1.0, bis: 2.6, n: 4, y0: 3.0, y1: 0.7, b: 0.75, farbe: "#E0A23C" }); const k = K.an("kappe", { spiel: 1.2 }); for (const i of [0, 1]) k.nieten([[-1.4, 0.0, 4.0], [1.4, 0.0, 4.0]].map(p => am(i, p))) , k.strich([[-1.0, 0.0, 5.0], [0.2, 0.2, 5.2]].map(p => am(i, p)), 3, { farbe: "#5D676C" }) }
    },
    // High marching boots, gaiter with three buckles
    s_wacht: {
        z: 30, stoffe: { leder: stoff("#5B5450", { hell: "#97897C", dunkel: "#3D3835", tief: "#2A2624", glanz: 0.45 }), gamasche: stoff("#71889A", { hell: "#A6BAC4", dunkel: "#4E6272" }), riemen: LEDER, sohle: stoff("#4A443F", { hell: "#7D7468", strich: null }) },
        bau: () => { const p = paar({ schaft: 0.6, r: [2.8, 2.2], breit: 1.02 }), g = i => { const a = mitte(S.fuss[i], S.knie[i], 0.1), b = mitte(S.fuss[i], S.knie[i], 0.6); return schnitt(0.2, stab(a, b, 2.5, 3.0), halb(b, minus(S.knie[i], S.fuss[i])), halb(a, minus(S.fuss[i], S.knie[i]))) }; return { geist: WADEN, teile: [teil("leder", "leder", vereint(p[0].leder, p[1].leder), undefined, { fein: 0.2, e: 0.05 }), teil("gamasche", "gamasche", beule(vereint(g(0), g(1)), kn(3, 0.5, 0.25), 1), undefined, { fein: 0.2, e: 0.05 }), teil("sohle", "sohle", vereint(sohle(0, 0.9, 1.06, 1.04), sohle(1, 0.9, 1.06, 1.04)), undefined, { fein: 0.15 }),
            teil("riemen", "riemen", vereint(...[0, 1].map(i => vereint(...[0.18, 0.34, 0.5].map(t => schaftring(i, t, 2.5 + t * 0.85, 0.24, 0.42))))), undefined, { fein: 0.12 })] } },
        malt: K => { const r = K.an("riemen"), g = K.an("gamasche"); for (const i of [0, 1]) { for (const t of [0.18, 0.34, 0.5]) { const p = mitte(S.fuss[i], S.knie[i], t); r.schnalle(p[0] + s(i) * 0.9, p[1], 0.85, 0.95, { farbe: "#D3D8D0" }) } g.strich([[mx(i, -19) - s(i) * 0.9, -18.8], [mx(i, -24) - s(i) * 0.8, -24.4]], 3).naht([[mx(i, -19) - s(i) * 1.3, -18.8], [mx(i, -24) - s(i) * 1.2, -24.4]]) } const l = K.an("leder", { spiel: 1.2 }); for (const i of [0, 1]) l.strich([[-1.3, -0.4, 3.6], [0, 0.2, 3.9], [1.3, -0.4, 3.6]].map(p => am(i, p)), 3) }
    },
    // Fur with cloven hooves
    s_keiler: {
        z: 30, stoffe: { fell: stoff("#7A6350", { hell: "#AB9076", dunkel: "#51402F", strich: null, kreuz: null }), huf: stoff("#5F564E", { hell: "#A89C8A", dunkel: "#3E3732", tief: "#292421", glanz: 0.42, strich: strichfeld(0.1, 1, 0.1, 0.4) }), sehne: stoff("#E3D3A8", { hell: "#F6EBC8", strich: null, kreuz: null }) },
        bau: () => { const p = paar({ schaft: 0.5, r: [2.85, 2.1], lang: 0.8 }), huf = i => setze(vereint(...[-1, 1].map(q => schnitt(0.2, weich(0.6, ei([q * 0.98, -1.2, 3.0], [0.98, 1.6, 2.6]), ei([q * 0.95, -1.7, 3.4], [1.12, 0.9, 2.7])), halb([0, -2.35, 0], [0, -1, 0]), halb([0, 0, 1.3], [0, -0.3, -1]))), schnitt(0.2, ei([0, -1.6, -0.6], [1.7, 1.2, 1.7]), halb([0, -2.35, 0], [0, -1, 0]))), raum({ gier: FUSSWINKEL[i], nach: S.fuss[i] })); return { geist: WADEN, teile: [teil("fell", "fell", beule(vereint(p[0].leder, p[1].leder), kn(9, 0.6, 0.5), 1.1), undefined, { fein: 0.22, e: 0.06 }), teil("huf", "huf", vereint(huf(0), huf(1)), undefined, { fein: 0.14, e: 0.04 }), teil("sehne", "sehne", vereint(...[0, 1].map(i => vereint(schaftring(i, 0.12, 2.3, 0.2, 0.2), reif(mitte(S.fuss[i], S.knie[i], 0.24), plus(minus(S.knie[i], S.fuss[i]), [4, 0, 0]), 2.5, 0.2, 0.2), reif(mitte(S.fuss[i], S.knie[i], 0.34), plus(minus(S.knie[i], S.fuss[i]), [-4, 0, 0]), 2.65, 0.2, 0.2)))), undefined, { fein: 0.1, e: 0.03 })] } },
        davor: K => { K.dazu(zotteln(K, "fell", 120, (x, y) => [x * 0.03, -1], { hell: "#C6AA88", dunkel: "#2B211B", lang: 1.3, w: 2.8, saat: 9, rand: 0.4 })) }
    }
}
