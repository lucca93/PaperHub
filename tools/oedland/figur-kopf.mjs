// Headgear. Built in head measurements (eyes y = 0, crown 11.6, chin −11.5, see kopf.mjs), the head itself is a ghost.
import * as B from "./figurbau.mjs"
import { ST, streu } from "./figurzeug.mjs"
const { F, S, auf, beule, dick, ei, filtermaske, form, halb, kapuze, kn, knitter, kopf, kreisPfad, kugel, metall, ohne, platte, quader, reif, riemen, schaedelform, schale, schlauch, schnitt, spiegel, stab, stoff, straehnen, strichfeld, vereint, walze, weich, zotteln } = B
const { abs, max, min, PI, cos, sin } = Math

// Head with accessories: Z.T(name, stoff, form) places parts in head measurements
const ansatz = mehr => { const Z = kopf({}, {}); return Object.assign(Z, { geist: Z.teile, sch: schaedelform(Z.G) }, mehr) }
// Drawing in head measurements: points [x, y] (depth from the shape) or [x, y, z] times head measure
const kz = (K, name, mehr) => { const Z = K.an(name, mehr), k = S.kopfm, m = l => l.map(p => p.map(v => v * k)); const zieh = {}; for (const n of ["strich", "gerade", "naht", "fleck", "feld", "flicken"]) zieh[n] = (p, ...r) => { Z[n](m(p), ...r); return zieh }; zieh.nieten = (l, r = 0.6, f) => { Z.nieten(m(l), r * k, f); return zieh }; zieh.knopf = (x, y, r = 0.6, f, w) => { Array.isArray(x) ? Z.knopf(x.map(v => v * k), y * k, r, f) : Z.knopf(x * k, y * k, r * k, f, w); return zieh }; zieh.schnalle = (x, y, b, h, o) => { Z.schnalle(x * k, y * k, b * k, h * k, o); return zieh }; zieh.dazu = Z.dazu; return zieh }
const rund = (r, n = 20, cx = 0, cy = 0, z = null, ry = r) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, p = [cx + cos(a) * r, cy + sin(a) * ry]; return z === null ? p : [...p, z] })

export const HELME = {
    // Coarse knit, turned-up brim, bobble
    k_muetze: {
        z: 70, stoffe: { wolle: stoff("#B4482E", { hell: "#E08A66", dunkel: "#7C2E22", strich: straehnen([0, 12, -2], [0, 1, 0.12], 74, 5, 0.05), strichab: 1.0, w: [0.9, 2.2], kreuz: null }), band: stoff("#E6D3A2", { hell: "#FBEFCE", dunkel: "#B39C68", strich: straehnen([0, 12, -2], [0, 1, 0.12], 74, 5, 0.05), strichab: 1.0, kreuz: null }), rand: stoff("#C95F3C", { hell: "#EC9C74", dunkel: "#8E3B28", strich: straehnen([0, 12, -2], [0, 1, 0.12], 62, 5, 0.05), strichab: 1.1, w: [1.0, 2.6], kreuz: null }), bommel: stoff("#E9D8AC", { hell: "#FFF6DC", dunkel: "#B59F6C", strich: null }) },
        bau: () => { const Z = ansatz(), h = weich(2, dick(Z.sch, 1.35), ei([0, 9.6, -2.2], [6.4, 5.2, 7.2])); return { geist: Z.geist, teile: [
            Z.T("wolle", "wolle", beule(schnitt(0.3, h, halb([0, 4.2, 0], [0, -1, -0.12])), knitter(5, [0.3, 0.2, 0.3], 0.35), 1), { fein: 0.14, e: 0.05 }),
            Z.T("band", "band", vereint(riemen(h, [0, 9.4, 0], [0, 1, 0.1], 0.8, 0.52)), { fein: 0.12 }),
            Z.T("rand", "rand", riemen(h, [0, 4.6, 0], [0, 1, 0.14], 1.75, 0.8), { fein: 0.12, e: 0.05 }),
            Z.T("bommel", "bommel", beule(kugel(0.4, 16.8, -2.4, 2.9), kn(9, 0.7, 0.6), 1), { fein: 0.14, e: 0.05 })] } },
        davor: K => K.dazu(zotteln(K, "bommel", 60, (x, y) => [x, y - 6.6], { hell: "#FFF8E2", dunkel: "#7A6642", lang: 0.8, w: 2.8, saat: 3, rand: 0.6 }))
    },
    // Painted-on teeth, a dark window, adjusting knobs on the side
    k_schweiss: {
        z: 70, stoffe: { blech: metall("#6F8C74", { hell: "#A9C2A6", dunkel: "#4A6350", rost: 1, licht: 0.8 }), rahmen: metall("#4F5B5E", { hell: "#97A5A4", glanz: 0.4 }), glas: stoff("#23403C", { hell: "#4F8C7E", dunkel: "#162B2A", tief: "#0F1F20", glanz: 0.3, strich: null, kreuz: null }), leder: ST.leder, knopf: ST.messing },
        bau: () => { const Z = ansatz(), m = weich(1.4, ei([0, 0.4, 0.6], [8.9, 11.8, 12.6]), quader([0, -7.6, 7.4], [3.6, 3.4, 4.8], 1.6)), f = schnitt(0.3, m, halb([0, 0, 0.2], [0, 0.12, -1]), halb([0, -11.6, 0], [0, -1, 0])); return { geist: Z.geist, teile: [
            Z.T("blech", "blech", f, { fein: 0.14, e: 0.05 }), Z.T("band", "leder", vereint(riemen(dick(Z.sch, 0.6), [0, 6, 0], [0, 1, 0.2], 1.0, 0.4), riemen(dick(Z.sch, 0.6), [0, 0, -1.8], [0, 0.1, 1], 0.9, 0.4)), { fein: 0.14 }),
            Z.T("rahmen", "rahmen", ohne(0.1, weich(0.5, quader([0, 1.2, 12.8], [5.6, 2.9, 1.3], 0.5), quader([0, 1.2, 10.9], [6.2, 3.5, 1.6], 0.5)), quader([0, 1.2, 14.8], [4.6, 1.9, 1.6], 0.2)), { fein: 0.12, e: 0.04 }), Z.T("glas", "glas", quader([0, 1.2, 13.0], [4.8, 2.1, 0.4]), { fein: 0.12 }),
            Z.T("knopf", "knopf", spiegel(vereint(walze([8.4, 3.2, 1.8], [10.2, 3.2, 1.9], 1.7, 0.2), walze([10, 3.2, 1.9], [10.7, 3.2, 1.9], 0.8, 0.2))), { fein: 0.12, e: 0.04 })] } },
        malt: K => {
            const b = kz(K, "blech"), r = kz(K, "rahmen"), g = kz(K, "glas")
            // Teeth: two rows on a red mouth
            b.feld([[-5.6, -3.2], [0, -4.3], [5.6, -3.2], [4.4, -7.8], [0, -9.4], [-4.4, -7.8]], "#A3331F", { w: 3.6 })
            for (let i = 0; i < 6; i++) { const x = -4.7 + i * 1.62, y = -4.0 - (2.2 - abs(i - 2.5)) * 0.28; b.feld([[x, y + 0.55], [x + 1.5, y + 0.55], [x + 0.75, y - 1.75]], "#F6EDD2", { w: 2.4 }) } for (let i = 0; i < 5; i++) { const x = -3.7 + i * 1.56, y = -8.0 - (2 - abs(i - 2)) * 0.45; b.feld([[x, y - 0.5], [x + 1.4, y - 0.5], [x + 0.7, y + 1.4]], "#F6EDD2", { w: 2.4 }) }
            b.strich([[-7.4, 7.4], [-4.0, 9.2], [0, 9.9], [4.4, 9.1], [7.4, 7.2]], 2.6).strich([[3.0, 8.4], [5.6, 6.0]], 3, { farbe: "#D3DECB" }).strich([[4.4, 8.6], [6.4, 6.6]], 2, { farbe: "#D3DECB" }); b.nieten([[-7.2, 5.6], [7.2, 5.6], [-7.3, -2.2], [7.3, -2.2]], 0.55)
            r.nieten([[-5.3, 3.9], [5.3, 3.9], [-5.3, -1.5], [5.3, -1.5]], 0.5); g.fleck([[-3.8, 0.4], [-2.4, 2.6], [-1.2, 2.6], [-2.8, -0.2]], "#CFEFDD", 0.85).fleck([[-0.8, 0.2], [0.4, 2.6], [0.9, 2.6], [-0.2, -0.2]], "#CFEFDD", 0.7)
        }
    },
    // Deep hood with a short collar and a cloth over mouth and nose
    k_kapuze: {
        z: 70, stoffe: { moos: ST.moos, tuch: stoff("#D0A552", { hell: "#EFCE88", dunkel: "#9A7234" }), innen: stoff("#3E4A3B", { hell: "#5C6B55", dunkel: "#2C352B" }) },
        bau: () => { const Z = ansatz(), k = kapuze({ weit: 1.02, vor: 6.2, spitz: 2.2, kipp: 0.16, rillen: knitter(17, [0.16, 0.1, 0.16], 0.6) }), kr = beule(schnitt(0.2, weich(2, ei([0, -17.0, -1.2], [15.5, 7.2, 11.5]), ei([0, -12, -1.4], [10, 5, 9.5])), halb([0, -20.2, 0], [0, -1, 0])), knitter(23, [0.14, 0.09, 0.14], 0.8), 1.2); return { geist: Z.geist, k, teile: [
            Z.T("kapuze", "moos", weich(1.0, k, ohne(0.4, kr, ei([0, -8.5, 6.2], [5.6, 7.4, 6.4]))), { fein: 0.16, e: 0.06 }),
            Z.T("tuch", "tuch", beule(schnitt(0.2, weich(0.8, dick(Z.kf, 0.42), ei([0, -11.4, 3.6], [5.6, 4.4, 5.4])), (x, y, z) => (y + 2.6 - 0.05 * x * x) * 0.9, halb([0, 0, -1.5], [0, 0, -1]), halb([0, -16.4, 0], [0, -1, 0])), knitter(31, [0.24, 0.2, 0.2], 0.5), 1), { fein: 0.13, e: 0.05 })] } },
        malt: K => { const k = kz(K, "kapuze"), t = kz(K, "tuch"); k.naht([[-7.6, 9.6], [-8.8, 3], [-8.4, -4], [-6.2, -10]], { farbe: "#D8C894", w: 2.4 }).naht([[7.6, 9.6], [8.8, 3], [8.4, -4], [6.2, -10]], { farbe: "#D8C894", w: 2.4 }).strich([[0.2, 14.4], [0.1, 12.6], [0, 11.4]], 3.4); k.naht([[-12.6, -18.2], [-6, -19.0], [0, -19.4], [6, -19.0], [12.6, -18.2]], { farbe: "#D8C894", w: 2.4 })
            t.strich([[-4.6, -4.6], [-1.6, -5.4], [2.2, -5.0], [4.8, -4.2]], 2.6).strich([[-3.6, -8.4], [0, -9.2], [3.4, -8.2]], 2.6) },
        // Shadow of the hood on forehead and eyes
        hinter: K => { const R = S.kopf, k = S.kopfm, p = [[-7.4, 7.4], [-3, 9], [3, 9], [7.4, 7.4], [7.2, 1], [6.4, -2.4], [3.0, -1.6], [0, -2.4], [-3.0, -1.6], [-6.4, -2.4], [-7.2, 1]].map(q => K.P(auf(K.e.kf0 || (K.e.kf0 = kopf({}, {}).kf), q[0], q[1]).map(v => v * k), B.verbund(K.R, R), 9)); K.hinter(form("M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z", "#241F22", 0.5)) }
    },
    // Yellow hood with full-face mask, two lenses, two filters
    k_maske: {
        z: 70, stoffe: { gelb: ST.gelb, gummi: stoff("#5A5B58", { hell: "#9A9A90", dunkel: "#3D3E3D", tief: "#292A2A", strichab: 0.36, glanz: 0.42 }), dose: metall("#8D9A8C", { hell: "#CBD6C6", dunkel: "#5C6A5C" }), deckel: metall("#C9D0C6", { hell: "#F4F6EE" }), ring: ST.messing, glas: stoff("#6FB3A6", { hell: "#CDEEDF", dunkel: "#3C7A74", tief: "#285654", glanz: 0.3, strich: null, kreuz: null }), band: ST.gummi },
        bau: () => { const Z = ansatz(), fm = filtermaske(), h = beule(schnitt(0.3, weich(2.5, ei([0, 1.4, -1.6], [9.6, 12.6, 10.8]), ei([0, -14, -1.4], [9.8, 6.4, 9.0]), ei([0, -18.4, -1.2], [13.5, 4.4, 10.5])), halb([0, -20.6, 0], [0, -1, 0])), knitter(41, [0.17, 0.12, 0.17], 0.7), 1.2), maske = weich(1.0, ei([0, -0.6, 3.6], [7.2, 8.6, 6.8]), fm.gummi); return { geist: Z.geist, teile: [
            Z.T("haube", "gelb", ohne(0.5, h, ei([0, -1, 9.5], [6.9, 8.8, 6])), { fein: 0.16, e: 0.06 }), Z.T("maske", "gummi", maske, { fein: 0.14, e: 0.05 }), Z.T("dose", "dose", fm.dose, { fein: 0.12, e: 0.04 }), Z.T("deckel", "deckel", fm.deckel, { fein: 0.1, e: 0.04 }),
            Z.T("ring", "ring", spiegel(vereint(reif([3.6, 1.3, 9.7], [0.3, 0, 1], 2.6, 0.45), walze([3.2, 1.3, 8.0], [3.55, 1.3, 9.6], 2.6, 0.2))), { fein: 0.1, e: 0.04 }), Z.T("glas", "glas", spiegel(ei([3.62, 1.3, 9.5], [2.4, 2.4, 0.95])), { fein: 0.1, e: 0.04 }),
            Z.T("band", "band", vereint(riemen(h, [0, 5.4, 0], [0, 1, 0.1], 0.75, 0.32), riemen(h, [0, -13.2, 0], [0, 1, 0.2], 0.7, 0.32)), { fein: 0.12 })] } },
        malt: K => { const h = kz(K, "haube"), g = kz(K, "glas"), b = kz(K, "band"), m = kz(K, "maske"); h.strich([[0, 13.6], [0.1, 10], [0, 8.6]], 3).fleck([[-7.0, 8.4], [-5.6, 10.2], [-5.0, 9.6], [-6.4, 7.6]], "#FFF6D0", 0.9); h.naht([[-0.8, 13.2], [-0.7, 8.8]], { farbe: "#5B4218", w: 2.2 }); b.schnalle(6.6, 5.6, 2.2, 2.0, { farbe: "#C2CBC8" })
            for (const q of [-1, 1]) g.fleck([[q * 3.6 - 1.4, 1.2], [q * 3.6 - 0.4, 3.0], [q * 3.6 + 0.3, 3.1], [q * 3.6 - 0.8, 0.9]], "#FFFFFF", 0.85); m.strich([[-1.2, 6.8], [0, 6.4], [1.2, 6.8]], 2.4, { farbe: "#A9A99E" }) }
    },
    // Steel helmet of the Watch with wide brim, bar and chin strap
    k_stahl: {
        z: 70, stoffe: { stahl: metall("#7F939D", { hell: "#C0CDD0", dunkel: "#556770", rost: 1, licht: 0.8 }), rand: metall("#98A8AC", { hell: "#DEE6E2" }), leder: ST.leder, schnalle: ST.messing },
        bau: () => { const Z = ansatz(), dom = ei([0, 3.6, -1.2], [9.8, 10.8, 11.0]), krempe = weich(0.8, schnitt(0.4, ei([0, 1.6, -1.0], [12.8, 4.2, 13.4]), halb([0, 3.4, 0], [0, 1, 0.12])), dom), innen = ei([0, 1.0, -1.2], [8.4, 9.4, 9.6]); return { geist: Z.geist, teile: [
            Z.T("helm", "stahl", schnitt(0.25, ohne(0.2, krempe, innen), halb([0, 2.0, 0], [0, -1, -0.14])), { fein: 0.15, e: 0.05 }),
            Z.T("rand", "rand", (() => { const d = schnitt(0.05, krempe, (x, y, z) => abs(y + 0.14 * z - 2.1) - 0.45); return ohne(0, dick(d, 0.28), ei([0, 1.0, -1.2], [10.2, 11, 11.0])) })(), { fein: 0.12, e: 0.05 }),
            Z.T("kamm", "rand", schnitt(0.2, dick(dom, 0.55), (x, y, z) => abs(x) - 0.75, halb([0, 5.6, 0], [0, -1, -0.1])), { fein: 0.12 }),
            Z.T("riemen", "leder", vereint(riemen(Z.kf, [0, -7.6, 0], [0, 0.42, 1], 0.72, 0.42), spiegel(schlauch([[7.4, 2.4, 0.6, 0.62], [7.5, -2, 0.7, 0.62], [6.9, -6.2, 1.2, 0.62], [5.4, -9.4, 3.0, 0.62]]))), { fein: 0.12, e: 0.04 })] } },
        malt: K => { const h = kz(K, "helm"), r = kz(K, "riemen"); h.feld([[1.9, 9.4], [5.9, 8.2], [6.3, 6.3], [2.1, 7.4]], "#D7D9CB", { w: 3 }).feld([[2.0, 8.5], [6.1, 7.4], [6.2, 6.9], [2.05, 8.0]], "#A33A26").nieten([[-7.6, 5.4], [-4.2, 4.6], [0, 4.4], [4.2, 4.6], [7.6, 5.4]], 0.5).strich([[-6.6, 9.4], [-4.4, 7.2], [-3.6, 7.6]], 3, { farbe: "#4A585E" }).strich([[-6.3, 9.6], [-4.2, 7.4]], 2, { farbe: "#EDF2EC" }).strich([[-3.0, 11.2], [-2.4, 9.4]], 2.4, { farbe: "#4A585E" }); r.schnalle(-5.0, -8.6, 2.0, 1.6, { farbe: "#D6B565", w: 40 }) }
    },
    // Leather cap, two large lenses in front of the eyes, two magnifiers to flip down
    k_brille: {
        z: 70, stoffe: { leder: stoff("#A06538", { hell: "#D29A62", dunkel: "#6E4226" }), futter: stoff("#E1CF9F", { hell: "#F8ECC8", dunkel: "#AE9A68" }), messing: ST.messing, glas: stoff("#4E9C97", { hell: "#BDE8DC", dunkel: "#2F6B6B", tief: "#204C4E", glanz: 0.3, strich: null, kreuz: null }), lupe: stoff("#F0C25C", { hell: "#FFF1C2", dunkel: "#B98428", glanz: 0.35, strich: null, kreuz: null }), band: ST.blau },
        bau: () => { const Z = ansatz(), h = dick(Z.sch, 1.0), kappe = schnitt(0.3, weich(1.2, h, spiegel(ei([6.8, -3.2, -0.6], [1.7, 6.2, 4.4]))), (x, y, z) => { const a = min(1, max(0, (abs(x) - 5.0) / 1.6)); return ((z > 1.6 ? 5.4 * (1 - a) - 6 * a : -8.2) - y) * 0.7 }); return { geist: Z.geist, teile: [
            Z.T("kappe", "leder", kappe, { fein: 0.14, e: 0.05 }), Z.T("futter", "futter", beule(riemen(h, [0, 5.6, 0], [0, 1, 0.02], 0.85, 0.5), kn(5, 0.6, 0.35), 1), { fein: 0.12, e: 0.05 }),
            Z.T("band", "band", riemen(h, [0, 2.0, 0], [0, 1, -0.06], 1.15, 0.45), { fein: 0.12 }),
            Z.T("fassung", "messing", vereint(spiegel(vereint(walze([3.5, 0.1, 5.6], [3.9, 0.1, 9.4], 2.95, 0.3), reif([3.92, 0.1, 9.5], [0.12, 0, 1], 2.75, 0.45))), stab([-1.4, 0.8, 9.3], [1.4, 0.8, 9.3], 0.42), reif([7.0, 5.6, 9.6], [-0.25, -0.2, 1], 1.9, 0.34), reif([4.0, 8.2, 9.8], [-0.1, -0.35, 1], 1.55, 0.32), stab([6.6, 2.0, 8.6], [7.0, 3.8, 9.4], 0.36), stab([5.0, 2.6, 9.0], [4.4, 6.7, 9.6], 0.32)), { fein: 0.1, e: 0.04 }),
            Z.T("glas", "glas", spiegel(ei([3.9, 0.1, 9.2], [2.6, 2.6, 0.95])), { fein: 0.1, e: 0.04 }), Z.T("lupe", "lupe", vereint(ei([7.0, 5.6, 9.6], [1.7, 1.7, 0.3]), ei([4.0, 8.2, 9.8], [1.35, 1.35, 0.3])), { fein: 0.08, e: 0.04 })] } },
        malt: K => { const k = kz(K, "kappe"), g = kz(K, "glas"), l = kz(K, "lupe"), b = kz(K, "band"); k.strich([[0, 12.4], [0.1, 9], [0, 6.8]], 3).naht([[-0.8, 12.2], [-0.7, 7]], { farbe: "#EAD2A2" }).naht([[0.9, 12.2], [0.8, 7]], { farbe: "#EAD2A2" }).knopf(-7.6, -4.4, 0.75, "#D6B565").knopf(7.6, -4.4, 0.75, "#D6B565")
            for (const q of [-1, 1]) g.fleck([[q * 3.9 - 1.6, -0.2], [q * 3.9 - 0.5, 1.9], [q * 3.9 + 0.4, 2.0], [q * 3.9 - 0.8, -0.5]], "#FFFFFF", 0.85); g.strich([[-5.6, 1.4], [-4.4, 0.4], [-3.6, -0.2], [-2.6, -1.6]], 2.4).strich([[-4.4, 0.4], [-4.9, -1.4]], 2).strich([[-3.6, -0.2], [-2.2, 0.8]], 2)
            l.fleck([[6.1, 5.4], [6.7, 6.8], [7.2, 6.8], [6.6, 5.2]], "#FFFFFF", 0.9); b.schnalle(-6.6, 2.0, 1.8, 2.2) }
    },
    // Skull of a boar above the forehead, fur at the neck
    k_schaedel: {
        z: 70, stoffe: { knochen: ST.knochen, hauer: stoff("#F6EBCB", { hell: "#FFFBEC", dunkel: "#C2AE80", tief: "#8A7652", strich: null }), fell: ST.fell, hoehle: stoff("#3A2C24", { hell: "#5C483A", dunkel: "#261C17", strich: null, kreuz: null }), sehne: ST.sehne },
        bau: () => { const Z = ansatz(), a = [0, 9.4, 4], b = [0, 3.4, 15.2], roh = weich(1.6, ei([0, 9.6, -0.6], [8.6, 7.0, 8.6]), stab([0, 9.8, 5.0], [0, 4.6, 15.4], 4.0, 2.2), spiegel(stab([5.6, 8.2, 4.6], [8.4, 4.2, 2.6], 1.7, 1.3)), spiegel(stab([8.2, 4.4, 2.8], [4.2, 3.6, 10.2], 1.05, 1.25)), spiegel(stab([2.2, 3.8, 9.5], [1.7, 2.6, 15.0], 1.7, 1.4))), sch = ohne(0.5, roh, spiegel(ei([4.9, 7.4, 8.6], [1.9, 1.9, 2.4])), spiegel(ei([0.9, 4.9, 17.4], [0.75, 0.9, 1.6])), (x, y, z) => (y - 2.2) * 0.9 + max(0, z * 0.0), ei([0, 1.4, 3], [7.4, 6.4, 8.4])); return { geist: Z.geist, teile: [
            Z.T("schaedel", "knochen", sch, { fein: 0.13, e: 0.05 }), Z.T("hoehle", "hoehle", spiegel(ei([4.7, 7.4, 7.0], [2.0, 2.0, 1.6])), { fein: 0.13 }),
            Z.T("zaehne", "hauer", spiegel(vereint(...[[3.6, 9.6], [3.3, 11.4], [2.9, 13.0]].map(([x, z]) => stab([x, 2.8, z], [x, 0.7, z + 0.2], 0.72, 0.35)), stab([0.8, 2.8, 15.6], [0.7, 0.9, 16.0], 0.62, 0.3))), { fein: 0.09, e: 0.04 }),
            Z.T("hauer", "hauer", spiegel(schlauch([[2.6, 3.4, 14.0, 1.1], [4.9, 2.4, 15.2, 1.1], [7.0, 3.4, 14.8, 0.9], [8.2, 6.2, 13.4, 0.62], [8.0, 9.0, 12.2, 0.12]])), { fein: 0.1, e: 0.04 }),
            Z.T("fell", "fell", beule(schnitt(0.4, weich(2, ei([0, 2.4, -4.4], [10.2, 11.4, 8.4]), spiegel(ei([9.0, -11, -1.6], [4.4, 8.2, 5.2])), ei([0, -14, -5], [11, 6.4, 6.4])), (x, y, z) => z - 1.2 - max(0, -y - 4) * 0.25), knitter(71, [0.22, 0.14, 0.22], 0.9), 1.3), { fein: 0.18, e: 0.06 })] } },
        malt: K => { const s = kz(K, "schaedel"), h = kz(K, "hauer"); s.strich([[-0.2, 15.2], [0.4, 12.6], [-0.3, 10.4], [0.2, 8.4], [-0.1, 6.6]], 3).strich([[-3.6, 13.6], [-2.8, 11.6], [-3.6, 10.6]], 2.6).strich([[2.6, 14.4], [3.6, 12.2], [3.0, 11.0], [3.8, 9.9]], 2.6).strich([[-7.8, 10.4], [-6.4, 9.6]], 2.4).strich([[-1.8, 7.4], [-1.4, 5.6]], 2.4).strich([[1.8, 7.4], [1.4, 5.6]], 2.4).fleck([[-5.6, 12.6], [-4.4, 13.4], [-3.8, 12.4], [-5.0, 11.6]], "#C3AE80", 0.7); for (const q of [-1, 1]) h.strich([[q * 5.2, 1.8], [q * 7.2, 3.2], [q * 8.3, 6]], 2.4, { farbe: "#A8935F" }) },
        davor: K => K.dazu(zotteln(K, "fell", 150, (x, y) => [x * 0.25, -1], { hell: "#BFA280", dunkel: "#2B211B", lang: 1.4, w: 2.8, saat: 8, rand: 0.45 }))
    }
}
