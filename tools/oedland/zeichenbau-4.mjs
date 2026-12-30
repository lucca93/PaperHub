// Symbols 4: rework. These versions take precedence over those from zeichenbau-2 and zeichenbau-3.
// Plus short names that data uses under sign (rules/data/auftraege.mjs, rules/data/fraktionen.mjs): same drawing, second name.
import { kreis, tropfen, viereck } from "./zeichenstift.mjs"

// Point on a circle around (36, 36), angle in degrees, 0 = right, clockwise
const um = (r, grad) => [36 + r * Math.cos(grad * Math.PI / 180), 36 + r * Math.sin(grad * Math.PI / 180)]
const zug = p => "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z"

export const NEU = {
    // Rifle with a sagging carry strap
    "platz-prim": Z => Z.g("translate(37.5 36) scale(.9) translate(-36 -36) rotate(-24 36 36) translate(0 2)", Z.stab("M9 38C14 66 50 66 56 32", "R", 12, 4.5), Z.l("M58 23H72", 8), Z.l("M37 18V9H45", 5.5), Z.k("M0 24L20 18H31V33H22L2 43Z", "L"), Z.k(viereck(46, 17, 15, 13, 1), "L"), Z.k(viereck(27, 15, 22, 18, 1), "S"), Z.l("M33 24H42", 4)),
    // Brass compass with an eyelet
    "platz-zub": Z => [Z.l(kreis(36, 9.5, 6), 5.5), Z.k(kreis(36, 43, 25), "O"), Z.k(kreis(36, 43, 16.5), "H", 4.5, 0), Z.k("M49 30L41 48L23 56L31 38Z", "R", 4, 0), Z.f("M41 48L23 56L31 38Z", "W"), Z.l("M49 30L41 48L23 56L31 38Z", 4)],
    // Sweeping blow: blade draws a trail around the centre
    "kann-rundum": Z => {
        const aussen = [], innen = []
        for (let i = 0; i <= 26; i++) { const t = i / 26, a = -40 - t * 262; aussen.push(um(31.5, a)); innen.push(um(13 + 18 * Math.pow(t, 0.85), a)) }
        return Z.g("translate(33.5 37) scale(.93) translate(-36 -36)", Z.k(zug(aussen.concat(innen.reverse())), "R", 5, 3), Z.g("rotate(46 36 36) translate(0 2)", Z.k("M26 38V9C26 2 34 -4 47 -8C51 6 49 22 46 38Z", "S", 5.4, 4), Z.k(viereck(30, 40, 12, 27, 4), "L"), Z.l("M22 39H51", 6.5)))
    },
    // Dagger with the tip down, blood on the edge, one drop
    "kann-kehlschnitt": Z => [Z.g("rotate(38 36 36) translate(-3 1)", Z.k("M26 27H46V50L36 70L26 50Z", "S"), Z.f("M28.5 46H43.5V49.5L36 64.5L28.5 49.5Z", "B"), Z.l("M36 31V41", 4), Z.k(viereck(29.5, 0, 13, 24, 5), "L"), Z.l("M18 26H54", 7.5), Z.l("M31 9H41M31 16H41", 3.6)), Z.k(tropfen(57, 56, 9.5, 21), "B", 5, 3)],
    // Sticking plaster with pad and cross
    "kann-notverband": Z => Z.g("rotate(-36 36 36)", Z.k(viereck(-1, 21, 74, 30, 14), "L", 5.2, 4), Z.k(viereck(19, 21, 34, 30), "H", 5, 0), Z.l("M36 28V44M28 36H44", 7, "B"), Z.punkt(9, 31, 2.7), Z.punkt(9, 41, 2.7), Z.punkt(63, 31, 2.7), Z.punkt(63, 41, 2.7))
}

// Short name → symbol whose image it shows
export const GLEICH = {
    gilde: "fraktion-gilde", ziegel: "fraktion-ziegel", lampe: "fraktion-lampe", wacht: "fraktion-wacht",
    ziel: "auftrag-jagd", kiste: "auftrag-sammeln", rucksack: "auftrag-bergen", schild: "auftrag-schutz", fahne: "auftrag-erobern", hand: "auftrag-retten"
}
