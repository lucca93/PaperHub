// Symbols 5: the seven symbols on the wheels of the symbol lock (rules/raetsel.mjs, SIGNS). Large simple shapes, unmistakable even without colour.
import { kreis, stern, viereck } from "./zeichenstift.mjs"

export const RAD = {
    "rad-welle": Z => [Z.l("M6 22C14 10 24 10 36 22C48 34 58 34 66 22", 11), Z.l("M6 22C14 10 24 10 36 22C48 34 58 34 66 22", 4, "P"), Z.l("M6 50C14 38 24 38 36 50C48 62 58 62 66 50", 11), Z.l("M6 50C14 38 24 38 36 50C48 62 58 62 66 50", 4, "P")],
    "rad-turm": Z => [Z.k("M16 8H26V16H31V8H41V16H46V8H56V26L51 30V66H21V30L16 26Z", "S"), Z.f("M31 66V50Q31 44 36 44Q41 44 41 50V66Z", "T")],
    "rad-auge": Z => [Z.k("M4 36C16 16 56 16 68 36C56 56 16 56 4 36Z", "W"), Z.k(kreis(36, 36, 12.5), "O", 5, 0), Z.punkt(36, 36, 5)],
    "rad-tor": Z => [Z.k("M10 66V30C10 0 62 0 62 30V66Z", "R"), Z.k("M24 66V36C24 20 48 20 48 36V66Z", "H", 5, 0), Z.l("M36 26V66", 4)],
    "rad-keim": Z => [Z.l("M36 68V34", 7), Z.k("M36 40C12 42 6 26 6 14C26 12 38 22 36 40Z", "G"), Z.k("M36 32C36 14 48 6 66 6C68 24 56 36 36 32Z", "G")],
    "rad-kreuz": Z => Z.k("M26 6H46V26H66V46H46V66H26V46H6V26H26Z", "B"),
    "rad-stern": Z => [Z.k(stern(36, 37, 32, 14, 5), "O"), Z.f(viereck(33, 34, 6, 6), "T")]
}
