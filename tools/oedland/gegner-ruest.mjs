// Armoury: weapons, tyres, belts and clothes for the figures. All in body units (1 unit is about 3 cm).
import { beule, dick, ei, halb, kugel, ohne, quader, raum, reif, schlauch, schnitt, stab, teil, vereint, vieleck, walze, weich } from "./plastik.mjs"
import { buendel, knitter, metall, ringfeld, stoff, strichfeld, wickel } from "./kopf.mjs"
import { armform, beinform, dorn, eins, entlang, faust, glied, handoffen, kreuz, lappen, minus, mitte, plus, ringe, rock, seiten, setze, stiefel, streifen, weit } from "./gegnerbau.mjs"

const { abs, atan2, sin, cos, PI, max, min, hypot, sqrt, floor } = Math

// Board: polygon in x-y, thickness d in z
export const brett = (ecken, d, rund = 0.15) => { const v = vieleck(ecken); return (x, y, z) => { const a = v(x, y) + rund, b = abs(z) - d + rund, u = a > 0 ? a : 0, w = b > 0 ? b : 0; return sqrt(u * u + w * w) + min(0, max(a, b)) - rund } }

// ---------------------------------------------------------------- Firearms: x towards the muzzle, y up, origin at the trigger
//   art: gewehr, scharf, sturm. → { holz, stahl, dunkel, muendung: x }
export function gewehr({ art = "gewehr", g = 1, lauf = 17, schaft = 8.5, optik = 1 } = {}) {
    const G = f => (x, y, z) => f(x / g, y / g, z / g) * g
    if (art === "sturm") return {
        stahl: G(vereint(quader([2.2, 1.0, 0], [4.8, 1.05, 0.62], 0.2), walze([7, 1.3, 0], [lauf * 0.8, 1.3, 0], 0.4), walze([lauf * 0.72, 1.3, 0], [lauf * 0.82, 1.3, 0], 0.72, 0.1), walze([7, 2.1, 0], [10.6, 2.1, 0], 0.3), brett([[10.2, 1.4], [11.2, 1.4], [10.9, 3.2], [10.5, 3.2]], 0.2, 0.05), quader([-1, 2.25, 0], [0.7, 0.35, 0.3], 0.1))),
        dunkel: G(vereint(brett([[2.4, 0.4], [4.4, 0.4], [5.6, -4.6], [3.4, -5.2]], 0.45), brett([[-1.6, 0.2], [0.2, 0.2], [-0.5, -3.4], [-2.1, -3.2]], 0.5), brett([[-2.4, 1.8], [-2.4, 0.2], [-schaft, -1.8], [-schaft, 1.7]], 0.5), reif([1.2, -0.7, 0], [0, 0, 1], 0.95, 0.16))),
        holz: G(quader([8.4, 1.2, 0], [1.9, 0.85, 0.75], 0.25)), muendung: lauf * 0.82 * g
    }
    const scharf = art === "scharf"
    return {
        holz: G(vereint(brett([[-2.6, 1.0], [lauf * 0.45, 0.75], [lauf * 0.52, 0.35], [lauf * 0.45, -0.35], [2, -0.7], [-1.2, -0.7], [-2.8, -2.4], [-3.9, -1.7], [-schaft, -3.0], [-schaft - 0.3, 0.9], [-4.6, 0.75]], 0.62, 0.3))),
        stahl: G(vereint(walze([1, 1.25, 0], [lauf, 1.25, 0], 0.4), quader([1.4, 1.15, 0], [2.7, 0.62, 0.55], 0.2), walze([lauf - 0.9, 1.25, 0], [lauf + (scharf ? 2.6 : 0.2), 1.25, 0], scharf ? 0.72 : 0.56, 0.12), reif([0.9, -1.0, 0], [0, 0, 1], 0.95, 0.17), stab([0.8, -0.5, 0], [0.6, -1.4, 0], 0.14), walze([0, 1.3, 0.4], [-0.6, 0.7, 1.9], 0.2), kugel(-0.6, 0.6, 2.0, 0.4), reif([lauf * 0.42, 0.6, 0], [1, 0, 0], 0.95, 0.2), brett([[lauf - 1.6, 1.5], [lauf - 1.0, 1.5], [lauf - 1.1, 2.6], [lauf - 1.4, 2.6]], 0.13, 0.04))),
        dunkel: !optik ? G(vereint(brett([[lauf * 0.3, 1.5], [lauf * 0.3 + 1.6, 1.5], [lauf * 0.3 + 1.5, 2.5], [lauf * 0.3 + 1.2, 2.5], [lauf * 0.3 + 0.9, 1.9]], 0.25, 0.05), quader([-2.6, 1.3, 0], [0.8, 0.35, 0.4], 0.1))) : G(vereint(walze([-2.4, 2.9, 0], [scharf ? 7 : 4.6, 2.9, 0], 0.55, 0.1), walze([scharf ? 5.2 : 3.4, 2.9, 0], [scharf ? 7.4 : 5.2, 2.9, 0], 0.85, 0.15), walze([-2.6, 2.9, 0], [-1.4, 2.9, 0], 0.75, 0.12), quader([-0.4, 2.0, 0], [0.35, 0.7, 0.3], 0.1), quader([2.8, 2.0, 0], [0.35, 0.7, 0.3], 0.1), ...(scharf ? [quader([1.6, -0.9, 0], [1.1, 0.9, 0.42], 0.15)] : []))), muendung: (lauf + (scharf ? 2.6 : 0.2)) * g
    }
}
export const flinte = (R, o, namen = ["flinte-holz", "flinte-stahl", "flinte-dunkel"]) => { const w = gewehr(o); return [teil(namen[0], "holz", w.holz, R, { fein: 0.16, e: 0.04, sprung: 0.4 }), teil(namen[1], "stahl", w.stahl, R, { fein: 0.13, e: 0.03, sprung: 0.4 }), teil(namen[2], "dunkel", w.dunkel, R, { fein: 0.14, e: 0.03, sprung: 0.4 })] }

// Pipe wrench: handle along x, jaws at the end at x = l
export function rohrzange(l = 18, g = 1) {
    return {
        griff: vereint(brett([[-4, 0.62], [l - 4, 0.8], [l - 4, -0.8], [-4, -0.62], [-5, -0.3], [-5, 0.3]], 0.5, 0.2)),
        // Fixed jaw across the handle, above it the hook with teeth
        backe: vereint(brett([[l - 5.4, -1.3], [l - 1.6, -1.3], [l - 1.5, 3.4], [l - 3.2, 3.7], [l - 3.9, 1.5], [l - 5.4, 1.3]], 0.85 * g, 0.2), brett([[l - 7, -0.9], [l + 1.8, -1.5], [l + 4.4, -0.7], [l + 5.2, 1.4], [l + 4.6, 4.2], [l + 3.1, 4.6], [l + 1.7, 3.6], [l + 1.8, 0.7], [l - 7, 0.4]], 0.6 * g, 0.2), ...[0, 1, 2, 3].map(i => quader([l + 1.75, 0.9 + i * 0.8, 0], [0.22, 0.2, 0.6 * g])), ...[0, 1, 2, 3].map(i => quader([l - 1.4, 0.6 + i * 0.8, 0], [0.22, 0.2, 0.8 * g]))),
        rad: ringe(walze([l - 3.2, -0.2, 0], [l - 1.2, -0.2, 0], 1.15 * g, 0.1), [1, 0, 0], 0.5, 0.12), farbe: brett([[-4.2, 0.72], [4.5, 0.82], [4.5, -0.82], [-4.2, -0.72]], 0.6, 0.2)
    }
}
// Tyre: ring with tread blocks. n axis
export function reifen(p, n, R, r, { quer = r * 0.95, stollen = 22, tief = 0.32 } = {}) {
    const T = entlang(p, plus(p, eins(n)), [0.02, 1, 0.03]), roh = reif([0, 0, 0], [1, 0, 0], R, r, quer)
    return setze((x, y, z) => { const d = roh(x, y, z); if (d > 1.2) return d - 0.3; const q = hypot(y, z), w = atan2(z, y) / (2 * PI) * stollen, s = x < 0 ? 0.5 : 0, aussen = q > R + r * 0.25 ? 1 : 0, a = abs(((w + s) % 1 + 1) % 1 - 0.5); return d - aussen * (a > 0.17 ? tief : 0) * (abs(x) < quer * 0.12 ? 0 : 1) }, T)
}
// Chain of links as its own shape, R link size
export { kette } from "./kopf.mjs"

// ---------------------------------------------------------------- Clothes
const kn = (saat, je, h) => knitter(saat, [je, je * 0.8, je], h)
export const hose = (S, i, { r = [4.0, 2.9, 2.0], saat = 3, falten = 0.55, bis = 0.7, wade = 0.2 } = {}) => beule(beinform(S, i, { r, bis, wade }), kn(saat + i * 7, 0.34, falten), 1.4)
export const aermel = (S, i, { r = [2.6, 2.15, 1.65], saat = 5, falten = 0.45, bis = 0.88 } = {}) => beule(armform(S, i, { r, bis }), kn(saat + i * 9, 0.42, falten), 1.3)
export const buendchen = (S, i, r = 1.5, bis = 0.88) => { const a = S.ellbogen[i], b = S.hand[i], p = mitte(a, b, bis); return reif(p, minus(b, a), r * S.g, 0.32, 0.6) }
// Pair of boots as parts: leder, sohle, stulpe
export function stiefelpaar(S, a, b, stoffe = ["leder", "sohle", "leder"]) {
    const s = [stiefel(S, 0, a), stiefel(S, 1, b)]
    return [teil("stiefel", stoffe[0], vereint(s[0].leder, s[1].leder), undefined, { fein: 0.2, e: 0.05 }), teil("sohlen", stoffe[1], vereint(s[0].sohle, s[1].sohle), undefined, { fein: 0.18 }), stoffe[2] ? teil("stulpen", stoffe[2], vereint(s[0].stulpe, s[1].stulpe), undefined, { fein: 0.2 }) : null]
}
export const schal = (p, R, r, { n = [0.05, 1, 0.3], zahl = 7, dreh = 1.2, tiefe = 0.3, saat = 5 } = {}) => wickel(p, n, R, r, { zahl, dreh, tiefe, saat })
// Pocket on a shape: small box with flap. p centre, n outward direction
export function tasche(p, n, [b, h, t] = [1.7, 1.9, 0.9]) {
    const R = raumauf(p, n)
    return { sack: setze(quader([0, 0, 0], [b, h, t], 0.35), R), klappe: setze(vereint(quader([0, h * 0.62, t * 0.18], [b + 0.14, h * 0.45, t + 0.08], 0.3)), R), knopf: R.hin([0, h * 0.32, t + 0.35]), R }
}
// Space with z towards n, y upwards as far as possible
export function raumauf(p, n) { const z = eins(n), x = eins(kreuz([0, 1, 0.001], z)), y = kreuz(z, x), m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; return { m, um: [0, 0, 0], o: p, hin: ([a, b, c]) => [m[0] * a + m[1] * b + m[2] * c + p[0], m[3] * a + m[4] * b + m[5] * c + p[1], m[6] * a + m[7] * b + m[8] * c + p[2]], her: ([a, b, c]) => { a -= p[0]; b -= p[1]; c -= p[2]; return [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c] } } }
// Tatters on the hem: irregular tongues
export const fetzen = (saat, tief = 1.2, je = 0.7) => { const h = i => { let v = Math.imul(i + saat * 57, 374761393); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296 }; return w => { const u = w * je, i = floor(u), t = u - i; return tief * (h(i) * (1 - t) + h(i + 1) * t) + tief * 0.35 * abs(((u * 2.7) % 1 + 1) % 1 - 0.5) } }

// ---------------------------------------------------------------- Materials that many wear
export const KLEID = {
    leder: stoff("#8A6340", { hell: "#C0966A" }), sohle: stoff("#4B433C", { hell: "#7D7266", strich: null, kreuz: null }), stahl: metall("#839093", { rost: 1, hell: "#C3CDCB", licht: 0.8 }), dunkel: stoff("#55595C", { hell: "#9AA3A4", dunkel: "#383B3F", glanz: 0.4 }), holz: stoff("#A9713F", { hell: "#D5A268", strich: strichfeld(0.1, 1.2, 0.2, 0.45), strichab: 0.55 }),
    gummi: stoff("#5F5C59", { hell: "#918C84", dunkel: "#413E3E", tief: "#2B292B", strichab: 0.34 }), seil: stoff("#C2A066", { strich: strichfeld(1.2, 1, 0.3, 0.4), strichab: 0.8, kreuz: null }), messing: metall("#D0A24A")
}
