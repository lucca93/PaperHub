// Machines that appear in several scenes. They look as in the fight (gegner*.mjs), only in the image space of the scenes.
import * as S from "./szenenbau.mjs"
const { dunkler, heller, zufall, eckig, form, linie, kreisPfad, voll, umriss, linienzug, blatt2, beschnitten, klemme, mix, reihe } = S

// Patch spider as in the fight: blue-green body, rust thighs, steel tips. Units: 40 wide, 24 high, feet at 0
export function flickspinne(M, x, y, s, { k = 1, w = klemme(s * 0.4, 1.4, 3.6), fern = 0, licht, funke = true } = {}) {
    const B = blatt2(M, x, y, s, { k, w, fern, ...(licht ? { licht } : {}) }), ro = "#B5703A", st = "#87929A", o = []
    const bein = (a, kn, f, d, h) => B.glied([a, kn], [3 * d, 2.5 * d], h ? dunkler(ro, 0.24) : ro) + B.teil([[kn[0] - 1.5 * d, kn[1] + 1.2 * d], [kn[0] + 1.5 * d, kn[1] + 1 * d], [mix(kn[0], f[0], 0.5) + 1.2 * d, mix(kn[1], f[1], 0.5)], [f[0] + 0.35, f[1], 1], [f[0] - 0.45, f[1], 1], [mix(kn[0], f[0], 0.5) - 1.2 * d, mix(kn[1], f[1], 0.5)]], h ? dunkler(st, 0.24) : st, { tiefe: 0.9 }) + B.kreis(kn[0], kn[1], 1.8 * d, h ? dunkler(st, 0.2) : heller(st, 0.1))
    o.push(S.schatten(M, x, y + s * 0.4, s * 19, s * 1.8, 0.36, 0.1), bein([-4, 11], [-10, 17], [-13, 2.4], 0.86, 1), bein([4, 11], [11, 18], [15, 2.6], 0.86, 1))
    // Welding arm: at the back of the body, reaches forward over the head
    o.push(B.glied([[3, 13], [6.4, 22]], [3, 2.6], ro), B.kreis(6.4, 22.4, 1.9, st), B.glied([[6.4, 22.4], [-3, 24]], [2.6, 2.2], ro), B.kreis(-3, 24, 1.6, st), B.glied([[-3, 24], [-8.4, 18.6]], [1.8, 1.1], heller(st, 0.2)), B.strich([[5.6, 13], [10, 18], [7, 23.6], [2, 25.6], [-2.6, 25]], w * 1.2))
    o.push(B.teil([[-7.6, 9.6], [-6.6, 13.4], [-2, 15.6], [4, 14.8], [8.6, 11.4], [8, 7.6], [3.4, 5], [-3, 4.8], [-6.8, 6.6]], "#4F7F86", { tiefe: 2.6, rost: 0.5, glanz: 0.6 }), B.striche([[[1.4, 15.2], [2.6, 10], [1.4, 5]], [[5.6, 13.8], [6.2, 10], [5, 6]]], w * 0.45))
    o.push(bein([-5, 8.6], [-14, 14.6], [-18.6, 0], 1, 0))
    for (const [a, c, q] of [[-5.6, 9.6, 2.1], [-1.4, 10, 2.2]]) o.push(B.kreis(a, c, q, "#5E666C", { tiefe: 0.4 }), B.kreis(a, c, q * 0.62, "#F6C04A", { tiefe: 0, w: w * 0.6 }), B.punkt(a - 0.2, c + 0.2, q * 0.26, "#FFF3C8"))
    for (const [a, c] of [[-4.4, 13], [-1.6, 13.6]]) o.push(B.kreis(a, c, 0.8, "#F6C04A", { tiefe: 0, w: w * 0.6 }))
    o.push(bein([6, 8.4], [15.4, 14.8], [19.4, 0], 1, 0), B.glied([[-4, 6.4], [-8.4, 3.6], [-7, 0.8]], [1.8, 1.6, 1], st))
    if (funke) { const q = B.P(-9.4, 17.4), z = zufall(Math.round(x)), p = reihe(16, i => { const a = i * Math.PI / 8, l = (i % 2 ? 1.1 : z.von(2.6, 4.4)) * s; return [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l] }); o.push(form(eckig(p), "#F9C24A"), linie(eckig(p), w * 0.5, "#8E4A1E"), form(kreisPfad(q[0], q[1], s * 1.1), "#FFF8DC")) }
    return o.join("")
}
// Sweeper drone as in the fight: yellow hood, warning stripes, one red eye, two brushes. Units: 26 wide, 22 high
export function kehrdrohne(M, x, y, s, { k = 1, w = klemme(s * 0.42, 1.4, 3.6), fern = 0 } = {}) {
    const B = blatt2(M, x, y, s, { k, w, fern }), o = [], g = "#D9A840", ha = [[-9, 3, 1], [-9, 6.4], [-7, 11.4], [-2.4, 14.6], [3, 14.8], [8, 12], [10.4, 7], [10.6, 3, 1]], um = B.G(ha)
    o.push(S.schatten(M, x + s * 2, y + s * 0.3, s * 13.5, s * 1.7, 0.4, 0.1), B.glied([[9.4, 3.4], [9.6, 3.2]], [6.4, 6.4], "#5A544E"), B.eck([[-8, 0.6], [9, 0.6], [9.6, 3.4], [-8.6, 3.4]], "#5E666C", { tiefe: 0.5 }), B.strich([[4, 14], [5, 19], [4.4, 22]], w * 1.1), B.punkt(4.4, 22.2, 0.6), B.teil(ha, g, { tiefe: 3, rost: 0.5, glanz: 0.5 }))
    const st = []; for (let i = -2; i < 7; i++) st.push([B.P(-11 + i * 3.6, 2.8), B.P(-9.2 + i * 3.6, 2.8), B.P(-7.2 + i * 3.6, 6.8), B.P(-9 + i * 3.6, 6.8)]); const bd = [B.P(-9.2, 2.8), B.P(10.8, 2.8), B.P(10.6, 6.8), B.P(-9.2, 6.8)]
    o.push(beschnitten(um, [voll(bd, "#EBC66A"), voll(st, "#4A443E"), linie(linienzug([bd[3], bd[2]]), w * 0.7)]), umriss(um, w), B.teil([[-1.6, 14.4, 1], [4, 14.4, 1], [3.4, 16.4, 1], [-1, 16.4, 1]], "#93A0A2", { tiefe: 0.6 }), B.kreis(-3.6, 9.6, 2.9, "#6E777C", { tiefe: 0.7 }), B.kreis(-3.6, 9.6, 1.7, "#E9DDC0", { tiefe: 0, w: w * 0.6 }), B.kreis(-3.6, 9.6, 1.05, "#D8402E", { tiefe: 0, w: w * 0.5 }))
    for (const [a, q] of [[-9, 1], [3.6, 0.92]]) o.push(B.teil([[a - 1.6 * q, 5.4 * q, 1], [a + 1.6 * q, 5.4 * q, 1], [a + 4.4 * q, 0.2, 1], [a, -0.6, 1], [a - 4.4 * q, 0.2, 1]], "#B5603E", { tiefe: 1.2 }), B.striche(reihe(6, i => [[a + (i - 2.5) * 0.5 * q, 4.6 * q], [a + (i - 2.5) * 1.5 * q, 0.2]]), w * 0.45), B.eck([[a - 1.9 * q, 5 * q], [a + 1.9 * q, 5 * q], [a + 1.6 * q, 6.6 * q], [a - 1.6 * q, 6.6 * q]], "#87929A", { tiefe: 0.5 }))
    return o.join("")
}
