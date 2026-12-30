// Symbols 2: weapon types, equipment slots, module slots, combat states, enemy intentions
import { HERZ, bogen, eck, kreis, stern, tropfen, vieleck, viereck, zahnrad } from "./zeichenstift.mjs"

const auge = "M4 37C16 17 56 17 68 37C56 57 16 57 4 37Z"
export const blitz = "M43 4L13 40H31L26 68L59 29H40Z"
export const schild = "M36 5C46 11 56 13 65 12C67 38 58 57 36 68C14 57 5 38 7 12C16 13 26 11 36 5Z"
// Machete vertical, tip up, centre (36, 36)
export const machete = (Z, f = "S") => [Z.k("M29 45V16C29 9 36 3 45 -2C49 10 47 26 45 45Z", f), Z.k(viereck(31, 47, 12, 24, 4), "L"), Z.l("M25 46H49", 6)]
// Cartridge to the right, length 34 from (x, y)
export const patrone = (Z, x, y, f = "O") => Z.g(`translate(${x} ${y})`, Z.k("M0 -7H21C29 -7 34 -3 36 0C34 3 29 7 21 7H0Z", f, 4.5, 3), Z.l("M21 -6V6", 3.6), Z.l("M5 -6V6", 3))
const chevron = (Z, y, f) => Z.stab(`M15 ${y + 17}L36 ${y}L57 ${y + 17}`, f, 13, 5)
const kreuzform = (x, y, r, b) => eck([[x - b, y - r], [x + b, y - r], [x + b, y - b], [x + r, y - b], [x + r, y + b], [x + b, y + b], [x + b, y + r], [x - b, y + r], [x - b, y + b], [x - r, y + b], [x - r, y - b], [x - b, y - b]])

const hilfe = Z => [Z.k(kreuzform(36, 23, 19, 7), "G", 5, 3), Z.k("M5 47C13 43 20 45 26 50H40C46 50 46 57 40 57H31M40 56L58 46C64 43 69 49 64 54L47 66H20L5 63Z", "H", 5, 0)]
const mündung = Z => [Z.k("M43 25H69V47H43Z", "D"), Z.l("M56 26V46", 4), Z.k(eck([[2, 36], [16, 30], [10, 14], [25, 23], [33, 7], [38, 24], [43, 30], [43, 42], [38, 48], [33, 65], [25, 49], [10, 58], [16, 42]]), "O"), Z.f(eck([[16, 36], [28, 31], [38, 32], [38, 40], [28, 41]]), "R")]
const feld = Z => {
    const rot = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]
    return [Z.k(viereck(6, 6, 60, 60, 2), "H", 5, 0), rot.map(([x, y]) => Z.f(viereck(6 + x * 20, 6 + y * 20, 20, 20), "R")), Z.l("M26 6V66M46 6V66M6 26H66M6 46H66", 4), Z.l(viereck(6, 6, 60, 60, 2), 5), Z.punkt(36, 36, 4.5)]
}
const megafon = Z => [Z.k("M17 42L24 62H34L30 42Z", "L"), Z.k("M5 25H18L45 9V58L18 43H5Z", "R"), Z.l("M18 26V42", 4), Z.l("M54 24C58 30 58 38 54 44M62 15C70 26 70 42 62 53", 5.5)]
const bombe = Z => [Z.k(kreis(31, 43, 24), "D"), Z.k("M38 13L52 21L48 30L33 21Z", "S", 5, 2), Z.l("M46 17C48 9 54 9 57 13", 5), Z.k(stern(60, 17, 10.5, 5, 6), "O", 3.6, 0), Z.l("M17 41C17 34 21 30 27 29", 4.5, "W")]

export const BAU = {
    // ---- Weapon types, muzzle to the right
    "art-pistole": Z => [Z.k("M12 32H34L28 65H7Z", "L"), Z.l("M33 34C34 48 47 48 47 33", 5), Z.l("M39 35V41", 4), Z.k("M7 13H66V32H7Z", "S"), Z.l("M15 18V27M22 18V27", 4), Z.m(viereck(38, 17, 13, 5), 1)],
    "art-gewehr": Z => Z.g("rotate(-38 36 36) translate(3 5) scale(.95)", Z.k("M-5 37L16 29H28V42L14 46L-3 53Z", "L", 5, 3), Z.l("M54 35H74", 6.5), Z.k("M26 28H56V42H26Z", "S", 5, 3), Z.l("M33 27V20M46 27V20", 5), Z.k(viereck(24, 11, 32, 10, 2), "D", 5, 2), Z.l("M27 43C28 53 39 53 40 43", 4.5)),
    "art-flinte": Z => [Z.g("rotate(-38 36 36) translate(0 -2) scale(.93)", Z.k("M29 26L14 29L-4 44L3 56L18 45L29 45Z", "L"), Z.k(viereck(38, 24, 38, 10), "S"), Z.k(viereck(38, 34, 38, 10), "S"), Z.k(viereck(25, 23, 17, 22, 1), "D"), Z.k(viereck(46, 42, 16, 8, 2), "L"), Z.l("M27 45C28 54 38 54 39 46", 4.5)), Z.g("translate(48 42) rotate(14)", Z.k("M0 0H14V15H0Z", "R", 4.5, 2), Z.k("M-1 15H15V22H-1Z", "O", 4.5, 2))],
    "art-auto": Z => [Z.l("M58 29H69", 6.5), Z.k("M3 22L19 26V36L3 47Z", "D"), Z.k("M30 36H43C43 47 46 55 52 62L40 69C33 60 30 49 30 36Z", "D"), Z.k("M16 37H28L23 55H12Z", "L"), Z.k("M43 22H60V36H43Z", "L"), Z.k("M17 20H46V38H17Z", "S"), Z.l("M24 20V11H40V20", 5), Z.l("M27 29H36", 4)],
    "art-energie": Z => [Z.k("M9 38H28L22 66H4Z", "D"), Z.l("M42 30H66", 8), Z.k("M5 19H44V40H5Z", "S"), Z.k(viereck(12, 8, 23, 14, 3), "P"), [46, 54.5].map(x => Z.k(kreis(x, 30, 4, 13), "P", 4.5, 0)), Z.k(kreis(65, 30, 4, 7), "O", 4.5, 0), Z.l("M28 41C29 51 40 50 40 41", 4.5)],
    "art-nah": Z => Z.g("rotate(40 36 36) translate(-1 1)", machete(Z), Z.f("M33 40V18C33 13 37 9 42 6L41 22Z", "W")),
    "art-improv": Z => [Z.k("M12 38H29L22 66H5Z", "L"), Z.k("M50 22L68 13V47L50 38Z", "S"), Z.k(viereck(5, 22, 48, 17, 2), "R"), Z.k("M16 7H34Q39 7 39 13V22H11V13Q11 7 16 7Z", "G"), Z.l("M20 24V37M42 24V37", 5), Z.l("M39 13C51 9 57 14 52 22", 4.5), Z.l("M29 41C31 51 41 50 41 41", 4.5)],
    "art-exper": Z => [Z.k("M10 44H27L21 67H5Z", "D"), Z.l("M33 17H66M33 47H66", 8.5), Z.k("M5 13H35V51H5Z", "D"), Z.k(kreis(20, 31, 9), "H", 4.5, 0), Z.l("M20 31L24 26", 3.6, "R"), Z.k(kreis(55, 32, 8), "P", 4.5, 2), Z.l("M41 27L36 32L42 36", 3.6)],

    // ---- Equipment slots
    "platz-helm": Z => [Z.l("M15 50C17 69 55 69 57 50", 5), Z.k("M9 44C7 19 21 6 36 6C51 6 65 19 63 44Z", "G"), Z.k(viereck(4, 42, 64, 11, 5), "G"), Z.k(viereck(15, 21, 42, 15, 7), "P"), Z.l("M36 22V35", 4.5)],
    "platz-koerper": Z => [Z.k("M23 7L36 15L49 7L68 19L62 43L54 40V66H18V40L10 43L4 19Z", "L"), Z.l("M36 16V65M18 41V28M54 41V28", 4.5), Z.l("M24 50H31M41 50H48", 4.5), Z.l("M23 8L29 25L36 16L43 25L49 8", 4)],
    "platz-hose": Z => [Z.k("M17 6H55L62 66H42L36 32L30 66H10Z", "G"), Z.l("M16 16H56", 5), Z.k(viereck(44, 39, 12, 12), "R", 4, 0), Z.l("M36 17V30", 4)],
    "platz-hand": Z => [Z.k("M25 50L7 38C2 31 9 23 17 28L27 35Z", "H"), [[21, 11], [30.5, 6], [40, 8], [49.5, 14]].map(([x, y]) => Z.k(viereck(x, y, 10, 32, 5), "H", 5, 0)), Z.f(viereck(22, 32, 37, 20), "H"), Z.k("M21 30V53H60V30", "H", 5, 0), Z.f(viereck(24, 26, 33, 9), "H"), Z.k(viereck(18, 52, 44, 13, 2), "R"), Z.l("M31 38H50", 4)],
    "platz-schuh": Z => [Z.k("M19 5H46V32C54 40 67 41 67 55H11C11 44 19 36 19 5Z", "L"), Z.k(viereck(6, 55, 63, 11, 3), "D"), Z.l("M33 17H46M33 27H46M39 38L49 34", 4.5)],
    "platz-ruck": Z => [Z.l("M55 28C70 32 71 52 58 61", 6), Z.k("M21 24C7 34 4 62 15 66H53C64 62 61 34 47 24Z", "L"), Z.k("M17 6L26 11L34 5L42 11L51 6L46 24H22Z", "L"), Z.l("M21 24H47", 6.5, "T"), Z.l("M24 24H44", 3, "R"), Z.l("M22 46H46M34 36V56", 4)],
    "platz-prim": Z => Z.g("rotate(-38 36 36) translate(3 -1) scale(.95)", Z.l("M3 47C14 66 54 66 60 40", 5), Z.k("M-5 35L16 27H28V40L14 44L-3 51Z", "L", 5, 3), Z.l("M54 33H74", 6.5), Z.k("M26 26H56V40H26Z", "S", 5, 3), Z.l("M37 26V39", 4)),
    "platz-sek": Z => [Z.k("M13 27L6 7H25L33 27Z", "D"), Z.l("M13 12H21", 4), Z.k("M9 25H57V42H48L43 62C41 69 30 69 28 62L23 43H9Z", "L"), Z.l("M57 27V8H46V25", 5.5), Z.k(viereck(28, 31, 14, 9, 2), "O", 4, 0)],
    "platz-nah": Z => Z.g("rotate(38 36 36)", Z.k("M26 26H46V56L36 71L26 56Z", "L"), Z.k(viereck(30, 0, 12, 22, 4), "D"), Z.l("M22 24H50", 7), Z.l("M36 35V38M36 46V49M36 56V58", 4.5)),
    "platz-zub": Z => [Z.l("M36 29C6 21 12 4 36 4C60 4 66 21 36 29Z", 5.5), Z.k(kreis(36, 48, 19), "H"), Z.k("M44 36L40 51L28 60L32 45Z", "R", 3.6, 0), Z.punkt(36, 48, 2.4)],

    // ---- Module slots
    "modul-optik": Z => [Z.k("M23 47H49V58H23Z", "S"), Z.k("M29 14H43V26H29Z", "S"), Z.k(viereck(14, 25, 44, 22, 1), "D"), Z.k("M4 20H17V52H4Z", "D"), Z.k("M52 17H63V55H52Z", "D"), Z.k(kreis(64, 36, 4, 18), "P", 4.5, 0)],
    "modul-lauf": Z => Z.g("translate(36 36) scale(.88) rotate(-38) translate(-36 -36)", Z.k(viereck(-4, 27, 48, 18, 1), "S"), Z.k(viereck(41, 21, 34, 30, 3), "D"), Z.l("M52 29V43M63 29V43", 5.5, "T"), Z.l("M3 28V44M10 28V44", 4)),
    "modul-griff": Z => [Z.k("M4 8H67V23H4Z", "H", 5, 0), Z.k("M8 23H36C32 34 34 40 31 46C33 52 32 60 32 67H7C3 54 10 38 8 23Z", "L"), Z.l("M36 24C36 43 54 43 54 24", 5), Z.l("M44 24V33", 4.5), Z.l("M14 34L26 44M12 45L24 56M26 32L14 44M25 45L13 57", 3.4)],
    "modul-magazin": Z => [Z.k("M18 6H34C42 6 47 10 49 14C47 18 42 21 34 21H18Z", "O"), Z.k("M14 21H46C46 38 51 50 61 59L35 68C21 55 14 40 14 21Z", "D"), Z.l("M27 28C27 40 32 51 39 58", 4), Z.l("M30 7V20", 4)],
    "modul-schaft": Z => [Z.k("M67 17V37H48L38 49L28 63L9 60L10 24L33 25L49 17Z", "L"), Z.k(viereck(4, 21, 9, 43, 2), "D"), Z.l("M58 17V37", 4.5), Z.l("M21 35L35 34", 4)],
    "modul-gehaeuse": Z => [Z.k("M5 19H53L67 29V46H45L40 58H22L18 46H5Z", "S"), Z.m(viereck(27, 26, 20, 9), 2), Z.l("M31 30H37", 3.2, "O"), Z.punkt(13, 27, 3), Z.punkt(13, 38, 3), Z.punkt(57, 38, 3)],
    "modul-energie": Z => [Z.k(viereck(25, 4, 22, 13, 2), "S"), Z.k(viereck(13, 15, 46, 52, 5), "P"), Z.m("M40 24L25 43H35L32 59L48 38H38Z", 2)],
    "modul-spezial": Z => [Z.k(kreis(36, 36, 31), "D"), Z.k(stern(36, 36, 21, 12.5, 6), "O", 5, 3), Z.punkt(36, 36, 4)],

    // ---- Combat states
    "zustand-blut": Z => [Z.k(tropfen(29, 43, 22, 38), "B"), Z.k(tropfen(57, 22, 9, 18), "B", 4.5, 2), Z.l("M17 45C18 51 21 54 26 55", 4.5, "W")],
    "zustand-brand": Z => [Z.k("M9 65C1 48 9 40 11 28C18 33 20 39 21 43C25 34 29 24 30 5C42 16 46 32 46 42C50 38 53 31 53 22C65 34 71 50 63 65Z", "R"), Z.f("M20 63C16 55 21 50 25 46C27 50 28 53 29 55C32 50 35 45 35 38C43 46 44 52 44 55C46 54 47 52 48 49C54 55 55 59 52 63Z", "O"), Z.l("M6 65H66", 5.5)],
    "zustand-gift": Z => [Z.k(tropfen(36, 43, 25, 38), "Y"), Z.punkt(26.5, 40, 6), Z.punkt(45.5, 40, 6), Z.l("M29 57V60M36 56V61M43 57V60", 4.5)],
    "zustand-schock": Z => [Z.aus(Z.l(kreis(36, 36, 27), 7), blitz, 12, true), Z.k(blitz, "P")],
    "zustand-frost": Z => [[0, 60, 120].map(a => Z.dreh(a, Z.l("M36 4V68M26 10L36 20L46 10M26 62L36 52L46 62", 6))), Z.k(vieleck(36, 36, 8.5, 6), "P", 4, 0)],
    "zustand-fessel": Z => [Z.stab(kreis(25, 46, 16.5), "S", 14, 5.5), Z.k(viereck(31, 27, 16, 15, 3), "D", 4.5, 2), Z.g("rotate(-45 54 18)", Z.l(viereck(41, 12, 16, 11, 5.5), 5), Z.l(viereck(54, 12, 16, 11, 5.5), 5))],
    "zustand-blind": Z => [Z.k(kreis(33, 37, 28), "H"), Z.k("M5 24H62V42H5Z", "D"), Z.k("M58 27L69 15V33L69 54L58 40Z", "D", 5, 2), Z.l("M25 54C30 51 36 51 41 54", 5)],
    "zustand-mark": Z => [Z.l("M6 21V6H21M51 6H66V21M66 51V66H51M21 66H6V51", 7), Z.k("M36 17C48 17 53 26 52 34C52 39 49 42 46 43V52H26V43C23 42 20 39 20 34C19 26 24 17 36 17Z", "B"), Z.punkt(29.5, 34, 4.4), Z.punkt(42.5, 34, 4.4)],
    "zustand-eisen": Z => [Z.k(schild, "S"), Z.l("M36 7V66M9 32H63", 5), Z.punkt(21, 21, 3), Z.punkt(51, 21, 3), Z.punkt(26, 44, 3), Z.punkt(46, 44, 3)],
    "zustand-adler": Z => [Z.k("M7 66C4 38 11 6 38 6C50 6 57 13 58 23C52 22 46 27 46 34C41 45 45 56 53 66Z", "L"), Z.k("M46 21C58 18 69 25 68 43C62 36 55 36 46 36Z", "O"), Z.l("M27 20L42 24", 5), Z.punkt(36, 28, 4.6), Z.l("M17 43C17 52 19 58 22 63", 4)],
    "zustand-zorn": Z => [Z.k(kreis(36, 36, 31), "B"), Z.l("M15 21L31 31M57 21L41 31", 7), Z.punkt(24, 35, 4), Z.punkt(48, 35, 4), Z.k(viereck(20, 45, 32, 12, 3), "H", 4.5, 0), Z.l("M30.5 46V56M41.5 46V56", 4)],
    "zustand-regen": Z => [Z.k(HERZ, "G"), Z.l("M36 25V48M24.5 36.5H47.5", 9.5, "W")],
    "zustand-verborgen": Z => [Z.aus([Z.k(auge, "H"), Z.k(kreis(36, 37, 12), "D"), Z.punkt(36, 37, 5)], "M11 62L62 10", 17), Z.l("M11 62L62 10", 7.5)],
    "zustand-koeder": Z => [Z.stab("M42 43L57 58", "H", 13, 5), Z.k("M52 65C48 60 52 55 57 57C54 51 61 48 65 53C71 59 58 71 52 65Z", "H", 4.5, 0), Z.k("M10 41C1 23 17 3 36 7C54 11 58 30 47 42C38 52 17 55 10 41Z", "R"), Z.l("M17 27C19 19 25 15 31 15", 5, "W")],

    // ---- Enemy intentions
    "absicht-nah": Z => [[[25, 4], [16, 20], [12, 38], [5, 60]], [[44, 6], [35, 24], [29, 43], [18, 66]], [[63, 9], [53, 28], [46, 47], [36, 67]]].map(p => { const [a, b, c, d] = p; return Z.k(`M${a[0]} ${a[1]}C${b[0] + 9} ${b[1] + 4} ${c[0] + 11} ${c[1] + 2} ${d[0]} ${d[1]}C${c[0] - 1} ${c[1] + 2} ${b[0] - 4} ${b[1] + 3} ${a[0]} ${a[1]}Z`, "B", 5, 2) }),
    "absicht-schuss": mündung, "absicht-fern": mündung,
    "absicht-gross": feld,
    "absicht-heilen": hilfe,
    "absicht-rufen": megafon,
    "absicht-bewegen": Z => [Z.stab("M13 13L34 36L13 59", "O", 14, 6), Z.stab("M37 13L58 36L37 59", "O", 14, 6)],
    "absicht-naehern": Z => [Z.k("M4 27H34V11L67 36L34 61V45H4Z", "O"), Z.l("M12 36H22M30 36H34", 5)],
    "absicht-warten": Z => [Z.k("M10 9H62Q68 9 68 15V46Q68 52 62 52H34L20 66V52H10Q4 52 4 46V15Q4 9 10 9Z", "H"), Z.punkt(20, 31, 5), Z.punkt(36, 31, 5), Z.punkt(52, 31, 5)],
    "absicht-zuenden": bombe,
    "absicht-sprung": Z => [Z.l("M10 50C12 8 48 4 54 38", 8), Z.m("M40 35H68L55 54Z", 3), Z.punkt(10, 51, 5.5), Z.l("M40 65H67M5 65H16", 6)],
    "absicht-panzern": Z => [Z.k(schild, "S"), Z.k("M36 17L54 37H44V54H28V37H18Z", "O", 5, 3)],
    "absicht-staerken": Z => [chevron(Z, 7, "R"), chevron(Z, 26, "O"), Z.k(kreis(36, 60, 7), "H", 5, 2)],
    "absicht-versetzen": Z => [`<g stroke-dasharray="7.5 9.5">${Z.l(kreis(18, 47, 13.5), 5.5)}</g>`, Z.k(kreis(53, 47, 15), "P"), Z.l("M16 24C22 8 42 6 51 17", 6.5), Z.m("M59 8V26L41 22Z", 3)],
    "absicht-koeder": Z => [Z.k(HERZ, "H")]
}
BAU["absicht-koeder"] = BAU["zustand-koeder"]
export { zahnrad }
