// Wanderer: the player character from behind, drawn large (title image, banners, scenes). Hood, radio, rifle, lantern, red scarf.
//   wanderer(M, x, y, h, { saat, wind })   foot point (x, y), height h in pixels up to the crown
// Dimensions in thousandths of the height: a to the right, b up.
import * as L from "./landschaft.mjs"

const { F, zufall, misch, dunkler, heller, eckig, form, linie, kreisPfad, linienzug, voll, umriss, strichlage, glatt, textur, zug, streifen, schnitt, zacken } = L

export function wanderer(M, x, y, h, { saat = 5, wind = 1, w = Math.max(1.6, h * 0.0072), mantel = "#8A6E50", schal = "#C8432B", sack = "#7F8648", rolle = "#C08A48", hose = "#5C6468", laterne = "#F8BE4C" } = {}) {
    const e = h / 1000, r = zufall(saat), t = F.tinte, out = []; let Pv = q => q; const P = (a, b) => { const q = Pv([a, b]); return [x + q[0] * e, y - q[1] * e] }, fein = Math.max(2, 7 * e)
    const S = (pts, zu = true) => glatt(pts.map(p => [...P(p[0], p[1]), p[2]]), zu, fein)
    const sage = (...a) => out.push(...a)
    // Part: area, grain, shadow to the right of the edge (from a0 at the top to a1 at the bottom), hatching, light edge, outline
    const teil = (pts, farbe, { von = null, bis = von, hell = 0.5, dreck = 0.35, dick = 1, abstand = 7.5, winkel = 62, licht = 1, roh = false } = {}) => {
        const p = roh ? pts : S(pts), out2 = [voll(p, M.ton(farbe, hell)), textur(p), dreck ? textur(p, "schmutz", dreck) : ""]
        if (von !== null) { const s = schnitt(p, [P(von, 1100), P(700, 1100), P(700, -60), P(bis, -60)]); if (s.length > 2) out2.push(voll(s, M.ton(farbe, 0)), strichlage(s, { winkel, abstand: Math.max(3.4, abstand * e * 1.7), w: Math.max(0.8, w * 0.42), o: 0.62, saat: Math.round(von + pts.length * 7) })) }
        if (licht) { const id = "wl" + (++nr); out2.push(`<clipPath id="${id}"><path d="${eckig(p)}"/></clipPath><g clip-path="url(#${id})">${linie(eckig(p), w * 1.7, heller(farbe, 0.7), 0.55).replace("<path", `<path transform="translate(${(w * 1.1).toFixed(1)} ${(w * 0.9).toFixed(1)})"`)}</g>`) }
        out2.push(umriss(p, w * dick, t, { betont: 1.45 })); return out2.join("")
    }
    const falten = (liste, dick = 1.5) => form(liste.map(q => zug(P(q[0], q[1]), P(q[2], q[3]), w * dick * (q[5] || 0.5), (q[4] || 0) * e)).join(""), t, 0.9)
    const naht = (pts, o = 0.75) => `<path d="${linienzug(S(pts, false))}" fill="none" stroke="${t}" stroke-width="${(w * 0.42).toFixed(1)}" stroke-dasharray="${(7 * e).toFixed(1)} ${(6 * e).toFixed(1)}" opacity="${o}"/>`
    const riemen = (pts, br, farbe = "#6A4630") => { const q = streifen(S(pts, false), br * e, br * e); return voll(q, M.ton(farbe, 0.4)) + umriss(q, w * 0.7, t, { betont: 1.4 }) }
    const schnalle = (a, b, br = 24, ho = 20) => { const q = [P(a - br / 2, b + ho / 2), P(a + br / 2, b + ho / 2), P(a + br / 2, b - ho / 2), P(a - br / 2, b - ho / 2)]; return voll(q, M.ton("#C9B68A", 0.6)) + umriss(q, w * 0.7) + linie(linienzug([P(a, b + ho / 2), P(a, b - ho / 2)]), w * 0.5, t) }

    // Shadow on the ground, falls to the front right
    const sh = S([[-130, 6], [40, 22], [210, 10], [420, -34], [470, -62], [330, -66], [120, -38], [-90, -18]]); sage(voll(sh, t, 0.34), strichlage(sh, { winkel: 4, abstand: 6, w: 1.3, o: 0.5, saat: 4 }))

    // Rifle, bottom: butt below the roll
    const lauf = b => -176 + (1060 - b) * 0.11, G = (b, d) => [lauf(b) + d, b + d * 0.11]
    const kolben = [G(470, -16), G(470, 18), G(352, 36), [...G(300, 40), 1], [...G(296, -26), 1], G(372, -22)]

    // Legs and boots
    for (const [bein, stiefel, sohle, k] of [
        [[[-122, 420], [-112, 300], [-104, 200], [-100, 104, 1], [-18, 100, 1], [-12, 220], [2, 420]], [[-104, 148, 1], [-60, 140], [-16, 146, 1], [-20, 84], [-12, 40], [-10, 4, 1], [-110, 2, 1], [-112, 36], [-102, 84]], [[-114, 20], [-8, 22], [-6, -5], [-52, -6], [-54, 3], [-62, 3], [-64, -6], [-116, -7]], -1],
        [[[0, 420], [16, 300], [26, 200], [28, 108, 1], [112, 104, 1], [118, 220], [128, 420]], [[24, 152, 1], [66, 142], [114, 150, 1], [116, 88], [140, 50], [160, 22], [160, 4, 1], [30, 2, 1], [24, 40]], [[26, 20], [164, 20], [168, -5], [28, -7]], 1]]) {
        Pv = k < 0 ? q => q : q => [q[0] * 0.98 + 4, q[1] + 16]
        sage(teil(bein, hose, { von: k < 0 ? -52 : 74, dreck: 0.6 }))
        sage(falten(k < 0 ? [[-96, 236, -40, 222, 8], [-20, 200, -66, 186, -7], [-94, 176, -52, 170, 6], [-100, 300, -58, 278, 9]] : [[34, 230, 86, 214, 8], [110, 196, 62, 178, -7], [36, 172, 72, 166, 5]]))
        sage(teil(stiefel, "#6B4A34", { von: k < 0 ? -46 : 84, dreck: 0.7 }), voll(sohle.map(q => P(...q)), M.ton("#3E342C", 0.3)), umriss(sohle.map(q => P(...q)), w * 0.9))
        const a0 = k < 0 ? -60 : 70; sage(falten([[a0 - 38, 112, a0 + 36, 108, -5], [a0 - 40, 78, a0 + 38, 74, -5]], 1.2), linie(linienzug([P(a0, 140), P(a0 + 2, 26)]), w * 0.5, t, 0.8), riemen([[a0 - 44, 122], [a0, 116], [a0 + 42, 121]], 13, "#4A3426"))
    }
    Pv = q => q

    // Coat: skirt with a slit, pushed to the right by the wind
    const saum = (a, b, z) => zacken(r, P(...a), P(...b), z * e, 26 * e)
    const li = [...S([[-128, 620, 1], [-150, 500], [-172, 360], [-194, 246, 1]], false), ...saum([-194, 246], [-108, 226], 11), ...saum([-108, 226], [-20, 210], 13), P(-14, 250), P(-4, 330), P(2, 470), P(4, 620)]
    const re = [...S([[-6, 620, 1], [0, 460], [8, 340], [22, 232, 1]], false), ...saum([22, 232], [120, 206], 13), ...saum([120, 206], [226, 238], 12), ...S([[226, 238, 1], [196, 350], [166, 490], [132, 620, 1]], false)]
    sage(teil(re, mantel, { roh: true, von: 60, bis: 108, dreck: 0.7 }), teil(li, mantel, { roh: true, von: -40, bis: -66, dreck: 0.7 }))
    sage(falten([[-122, 540, -152, 262, -8, 0.7], [-84, 520, -98, 250, 6], [-50, 500, -46, 240, -5, 0.7], [56, 520, 86, 236, -8, 0.7], [102, 540, 158, 240, -10], [128, 470, 196, 262, -8, 0.6], [30, 480, 46, 290, 4]], 2))
    sage(naht([[-186, 266], [-104, 246], [-30, 232]]), naht([[30, 252], [120, 228], [214, 258]]))
    // Patches on the coat
    const fl = S([[116, 330, 1], [164, 324, 1], [172, 278, 1], [122, 284, 1]]); sage(voll(fl, M.ton("#B0663E", 0.3)), textur(fl), linie(eckig(fl), w * 0.5, t)); let st = ""; for (let i = 0; i < 4; i++) st += linienzug([P(122 + i * 13, 336 - i * 1.4), P(125 + i * 13, 322 - i * 1.4)]) + linienzug([P(128 + i * 13, 290 - i * 1.4), P(130 + i * 13, 276 - i * 1.4)]); sage(linie(st, w * 0.55, t))
    sage(voll(kolben.map(q => P(q[0], q[1])), M.ton(F.holz, 0.3)), strichlage(kolben.map(q => P(q[0], q[1])), { winkel: 82, abstand: 5, w: 1, o: 0.5 }), umriss(kolben.map(q => P(q[0], q[1])), w))

    // Scarf: two ends in the wind, behind head and sack
    const fahne = (pts, b0, b1, s) => { const m = S(pts.map(p => [p[0] * wind + (1 - wind) * 60, p[1]]), false), p = streifen(m, b0 * e, b1 * e), n = m.length, c = M.ton(schal, 0.5), d = M.ton(schal, 0), i0 = p.slice(0, n), i1 = p.slice(n).reverse(), o = [voll(p, c), textur(p)]
        const hal = m.map((q, i) => { const k = 0.5 + 0.5 * Math.sin(i / n * 7.5 + s); return [i1[i], [i1[i][0] + (i0[i][0] - i1[i][0]) * k * 0.72, i1[i][1] + (i0[i][1] - i1[i][1]) * k * 0.72]] }), du = hal.map(q => q[0]).concat(hal.map(q => q[1]).reverse()); o.push(voll(du, d), strichlage(du, { winkel: 78, abstand: Math.max(3.4, 9 * e), w: Math.max(0.8, w * 0.4), o: 0.5, saat: s + 3 }))
        for (const u of [0.72, 0.8, 0.88]) { const i = Math.round(u * (n - 1)), j = Math.min(n - 1, i + Math.max(1, Math.round(n * 0.035))); o.push(voll([i0[i], i0[j], i1[j], i1[i]], M.ton("#EBCB8A", 0.5))) }
        const a = i0[n - 1], b = i1[n - 1], vx = (m[n - 1][0] - m[n - 3][0]), vy = (m[n - 1][1] - m[n - 3][1]), vl = Math.hypot(vx, vy) || 1; let fr = ""; for (let i = 0; i <= 7; i++) { const q = [a[0] + (b[0] - a[0]) * i / 7, a[1] + (b[1] - a[1]) * i / 7], l = e * r.von(22, 46); fr += linienzug([q, [q[0] + vx / vl * l, q[1] + vy / vl * l + r.um(8 * e)]]) } o.push(linie(fr, w * 1.7, t), linie(fr, w * 0.75, c), umriss(p, w, t, { betont: 1.4 })); return o.join("") }
    sage(fahne([[40, 838], [120, 822], [200, 776], [276, 786], [344, 742]], 44, 40, 2), fahne([[40, 852], [128, 872], [216, 838], [310, 872], [398, 842], [462, 862]], 54, 50, 0))

    // Torso and arms
    sage(teil([[-58, 856], [-116, 832], [-160, 790], [-156, 660], [-140, 590], [140, 590], [156, 660], [160, 790], [116, 832], [58, 856]], mantel, { von: 40 }))
    sage(teil([[146, 806], [190, 764], [226, 700], [254, 640], [244, 596], [208, 580], [168, 596], [132, 640]], mantel, { von: 176, dreck: 0.5 }), falten([[240, 624, 196, 650, 8], [234, 604, 188, 616, 6], [206, 742, 176, 700, 5]], 1.6))
    sage(teil([[-142, 812], [-186, 776], [-208, 690], [-222, 590], [-218, 512, 1], [-160, 506, 1], [-150, 600], [-134, 700]], mantel, { von: -176, dreck: 0.5 }), falten([[-216, 640, -170, 656, -7], [-218, 616, -174, 624, -6], [-206, 706, -168, 690, 5], [-214, 566, -180, 578, -5]], 1.6))
    sage(teil([[-222, 540, 1], [-158, 534, 1], [-158, 500, 1], [-222, 504, 1]], dunkler(mantel, 0.12), { von: -180, licht: 0 }))
    // Hand with mask strap, protective mask
    sage(teil([[-216, 504, 1], [-220, 470], [-212, 440], [-190, 428], [-168, 438], [-162, 470], [-164, 502, 1]], F.haut, { von: -186, dreck: 0.2, dick: 0.9 }), falten([[-206, 470, -204, 440, 0], [-192, 466, -190, 432, 0], [-178, 468, -177, 438, 0]], 1))
    sage(riemen([[-204, 446], [-228, 392], [-222, 348]], 9, "#4A3A30"), riemen([[-178, 442], [-166, 392], [-176, 346]], 9, "#4A3A30"))
    sage(teil([[-240, 340], [-226, 366], [-196, 372], [-166, 364], [-156, 336], [-162, 296], [-178, 268], [-200, 258], [-222, 270], [-238, 300]], "#6B7462", { von: -194, dreck: 0.3 }))
    for (const a of [-219, -178]) sage(form(kreisPfad(...P(a, 326), 17 * e), t), form(kreisPfad(...P(a, 326), 12.5 * e), M.ton("#A9CFC8", 0.5)), linie(linienzug([P(a - 7, 330), P(a - 1, 335)]), w * 0.7, F.knochen))
    sage(form(kreisPfad(...P(-200, 274), 21 * e), t), form(kreisPfad(...P(-200, 274), 16.5 * e), M.ton("#B9B08E", 0.5)), linie([-9, 0, 9].map(v => linienzug([P(-212, 274 + v), P(-188, 274 + v)])).join(""), w * 0.55, t))

    // Barrel of the rifle above the left shoulder
    const GP = q => q.map(v => P(v[0], v[1])), schaftholz = GP([G(640, -17), G(640, 17), G(914, 13), G(914, -14)]), rohr = GP([G(900, -8), G(900, 8), G(1078, 6), G(1078, -7)])
    sage(voll(rohr, M.ton(F.stahl, 0.3)), umriss(rohr, w), voll(GP([G(1060, 6), G(1060, 26), G(1082, 8)]), t), voll(GP([G(1072, -10), G(1072, 10), G(1100, 9), G(1100, -11)]), M.ton(F.stahldunkel, 0.3)), umriss(GP([G(1072, -10), G(1072, 10), G(1100, 9), G(1100, -11)]), w * 0.9))
    sage(voll(schaftholz, M.ton(F.holz, 0.5)), textur(schaftholz), voll(GP([G(640, 3), G(640, 17), G(914, 13), G(914, 2)]), M.ton(F.holz, 0)), umriss(schaftholz, w), riemen([[lauf(890) - 4, 890], [lauf(890) + 14, 884]], 16, "#46555D"), riemen([[lauf(836) - 14, 838], [lauf(836) + 14, 834]], 12, "#46555D"))

    // Head: hood with goggle strap, turned slightly up to the right
    const kw = -0.075, kc = Math.cos(kw), ks = Math.sin(kw); Pv = ([a, b]) => { const u = a * 0.93, v = (b - 840) * 0.93; return [u * kc - v * ks + 4, 846 + u * ks + v * kc] }
    const kap = [[-66, 826], [-104, 852], [-112, 892], [-97, 934], [-92, 976], [-62, 1016], [-14, 1034], [34, 1026], [76, 990], [96, 938], [104, 890], [98, 852], [66, 826]]
    sage(teil(kap, heller(mantel, 0.1), { von: 22, bis: 22, dreck: 0.4 }), falten([[-100, 892, -34, 852, -12, 0.8], [-92, 868, -20, 838, -8, 0.6], [98, 884, 36, 850, 12, 0.8], [-60, 1000, -78, 952, 6], [58, 1000, 78, 950, -6], [-40, 884, 10, 862, -8, 0.6]], 2), naht([[-10, 1030], [-16, 985], [-18, 944]]), naht([[-3, 1030], [-9, 985], [-11, 944]]), falten([[-14, 1030, -15, 944, 3, 0.4]], 1.2))
    const band = [...S([[-95, 944], [-50, 926], [0, 920], [52, 926], [93, 942]], false), ...S([[92, 914], [52, 896], [0, 890], [-50, 896], [-94, 914]], false)]; sage(voll(band, M.ton("#4B4038", 0.4)), umriss(band, w * 0.85), linie(linienzug(S([[-92, 930], [-48, 912], [0, 906], [50, 912], [92, 928]], false)), w * 0.45, "#B9A98A", 0.8), schnalle(-26, 908, 30, 26))
    Pv = q => q
    // Scarf around the neck
    sage(teil([[-110, 858], [-66, 878], [0, 868], [66, 880], [112, 858], [116, 818], [64, 790], [-64, 790], [-114, 818]], schal, { von: 26, dreck: 0.1 }), falten([[-96, 846, -20, 858, -8, 0.7], [-70, 824, 20, 838, -8, 0.6], [30, 870, 92, 846, -6, 0.7], [20, 828, 84, 834, -5]], 1.8))

    // Pack frame and backpack
    Pv = ([a, b]) => [a, b - 40]
    const rahm = [[-92, 404], [-94, 640], [-92, 850], [-70, 874, 1], [-50, 878], [50, 878], [70, 874, 1], [92, 850], [94, 640], [92, 404]]; sage(linie(linienzug(S(rahm, false)), 17 * e + w * 1.6, t), linie(linienzug(S(rahm, false)), 17 * e, M.ton(F.stahlhell, 0.4)), linie(linienzug(S(rahm.map(q => [q[0] - 3, q[1] + 2]), false)), 4 * e, F.knochen, 0.8))
    for (const s of [-1, 1]) sage(teil([[s * 128, 516], [s * 170, 522], [s * 182, 580], [s * 176, 654], [s * 132, 668]], sack, { von: s < 0 ? -140 : 128, dreck: 0.5 }), teil([[s * 126, 676, 1], [s * 184, 664, 1], [s * 182, 632], [s * 154, 620], [s * 128, 632]], heller(sack, 0.08), { von: s < 0 ? -140 : 128, dreck: 0.3, dick: 0.85 }))
    sage(teil([[-126, 496], [-142, 560], [-142, 690], [-124, 790], [0, 800], [124, 790], [142, 690], [142, 560], [126, 496], [70, 484], [-70, 484]], sack, { von: 46, bis: 60, dreck: 0.6 }))
    sage(falten([[-126, 720, -96, 660, 10], [-130, 560, -100, 548, -6], [128, 730, 100, 668, -10], [126, 556, 96, 540, 6]], 1.8), naht([[-128, 510], [-70, 498], [70, 498], [128, 510]]))
    // Outer pocket
    sage(teil([[-84, 640, 1], [84, 640, 1], [90, 580], [84, 512], [-84, 512], [-90, 580]], heller(sack, 0.06), { von: 34, dreck: 0.4 }), naht([[-78, 524], [78, 524]]), teil([[-90, 652, 1], [90, 652, 1], [92, 604], [48, 584], [0, 578], [-48, 584], [-92, 604]], heller(sack, 0.14), { von: 34, dreck: 0.3 }), naht([[-82, 610], [-44, 594], [0, 589], [44, 594], [82, 610]]), riemen([[0, 640], [0, 560]], 16), schnalle(0, 582))
    // Lid with two straps
    sage(teil([[-134, 748], [-150, 796], [-128, 838], [-60, 852], [60, 852], [128, 838], [150, 796], [136, 746], [66, 722], [-66, 724]], heller(sack, 0.1), { von: 50, bis: 40, dreck: 0.5 }), naht([[-128, 760], [-62, 736], [62, 734], [130, 758]]), falten([[-120, 826, -60, 812, -6], [-20, 846, 30, 818, 6], [116, 826, 70, 806, 6]], 1.6))
    for (const a of [-66, 66]) sage(riemen([[a, 846], [a * 1.02, 760], [a, 664]], 18), schnalle(a, 692))
    // Patches, tin tag, sewn-on symbol
    const f2 = S([[-28, 822, 1], [26, 824, 1], [30, 776, 1], [-30, 774, 1]]); sage(voll(f2, M.ton("#C9622F", 0.4)), textur(f2), linie(eckig(f2), w * 0.55, t)); sage(linie(kreisPfad(...P(0, 799), 15 * e), w * 0.9, F.knochen), linie(linienzug([P(0, 799), P(0, 809)]) + linienzug([P(0, 799), P(-7, 795)]), w * 0.8, F.knochen))
    // Bedroll with end faces and straps
    sage(teil([[-158, 494, 1], [158, 494, 1], [174, 482], [179, 452], [174, 422], [158, 410, 1], [-158, 410, 1], [-174, 422], [-179, 452], [-174, 482]], rolle, { von: 90, bis: 110, dreck: 0.4 }))
    const ru = S([[-168, 440, 1], [172, 440, 1], [172, 424], [162, 412, 1], [-162, 412, 1], [-170, 424]]); sage(voll(ru, M.ton(rolle, 0)), strichlage(ru, { winkel: 3, abstand: 4.5, w: 1.1, o: 0.6 })); for (const a of [-132, -30, 34, 134]) { const q = S([[a, 494, 1], [a + 12, 494, 1], [a + 14, 410, 1], [a + 2, 410, 1]]); sage(voll(q, M.ton("#8E3F2A", 0.4))) } sage(falten([[-150, 474, -60, 478, 4], [-20, 470, 70, 476, 4], [90, 478, 160, 472, 3]], 1.2), umriss(S([[-158, 494, 1], [158, 494, 1], [174, 482], [179, 452], [174, 422], [158, 410, 1], [-158, 410, 1], [-174, 422], [-179, 452], [-174, 482]]), w))
    sage(form(kreisPfad(...P(-172, 452), 15 * e, 41 * e), M.ton(heller(rolle, 0.2), 0.6)), linie(kreisPfad(...P(-172, 452), 15 * e, 41 * e) + kreisPfad(...P(-171, 452), 9 * e, 27 * e) + kreisPfad(...P(-170, 452), 4 * e, 12 * e), w * 0.75, t))
    for (const a of [-88, 88]) sage(riemen([[a, 512], [a, 400]], 20), schnalle(a, 462, 26, 22))

    // Radio on the right side, whip antenna in the wind
    const rute = S([[186, 730], [192, 900], [206, 1050], [236, 1190], [262, 1262]], false); sage(linie(linienzug(rute), w * 1.5, t), form(kreisPfad(...rute[rute.length - 1], 6.5 * e), t), form(kreisPfad(...rute[rute.length - 1], 3.6 * e), "#E4572E"))
    const fu = [P(134, 726), P(204, 722), P(206, 560), P(136, 556)], fs = [P(204, 722), P(222, 734), P(224, 574), P(206, 560)], fd = [P(134, 726), P(152, 738), P(222, 734), P(204, 722)]
    sage(voll(fu, M.ton("#8C9488", 0.4)), textur(fu), textur(fu, "rost1", 0.9), voll(fs, M.ton("#8C9488", 0)), voll(fd, M.ton("#8C9488", 0.7)), umriss(fu, w), umriss(fs, w * 0.9), umriss(fd, w * 0.9))
    sage(form(kreisPfad(...P(170, 676), 23 * e), t), form(kreisPfad(...P(170, 676), 18 * e), M.ton("#4B544E", 0.4)), linie([-10, -3, 4, 11].map(v => linienzug([P(156, 676 + v), P(184, 676 + v)])).join(""), w * 0.5, "#B9C0B0"), form(kreisPfad(...P(152, 616), 9 * e), t), form(kreisPfad(...P(152, 616), 6 * e), "#F2A63A"), form(kreisPfad(...P(184, 612), 14 * e), t), form(kreisPfad(...P(184, 612), 10 * e), M.ton("#D9CFB2", 0.5)), linie(linienzug([P(184, 612), P(191, 619)]), w * 0.7, t), linie(linienzug([P(144, 584), P(196, 586)]), w * 0.8, t))
    sage(riemen([[130, 590], [172, 584], [212, 596]], 12), riemen([[130, 712], [172, 708], [212, 716]], 12))
    // Lantern on the bedroll
    Pv = ([a, b]) => [a, b - 26]
    const lx = 138, ly = 330; sage(linie(linienzug([P(lx - 4, 396), P(lx - 1, 380)]) + `M${P(lx - 22, ly + 34).map(v => v.toFixed(1)).join(" ")}Q${P(lx, ly + 86).map(v => v.toFixed(1)).join(" ")} ${P(lx + 22, ly + 34).map(v => v.toFixed(1)).join(" ")}`, w * 0.9, t))
    const gl = S([[lx - 20, ly + 26, 1], [lx + 20, ly + 26, 1], [lx + 26, ly], [lx + 20, ly - 26, 1], [lx - 20, ly - 26, 1], [lx - 26, ly]]); sage(voll(gl, laterne), form(kreisPfad(...P(lx, ly - 4), 9 * e, 15 * e), "#FFF3C4"), linie(eckig(gl) + linienzug([P(lx - 8, ly + 26), P(lx - 9, ly - 26)]) + linienzug([P(lx + 10, ly + 26), P(lx + 11, ly - 26)]), w * 0.75, t))
    for (const [b0, b1, br, bo] of [[ly + 26, ly + 44, 25, 13], [ly - 40, ly - 26, 27, 25]]) { const q = [P(lx - bo, b1), P(lx + bo, b1), P(lx + br, b0), P(lx - br, b0)]; sage(voll(q, M.ton("#7E5A3A", 0.4)), umriss(q, w * 0.85)) }
    return out.join("")
}
let nr = 0
