// Symbols 1: UI, tabs, attributes, talent trees, damage types, origins
import { HERZ, bogen, eck, kreis, stern, stift, tropfen, viereck, vieleck, zahnrad } from "./zeichenstift.mjs"

const pfeil = Z => [Z.m("M7 36L33 11V26H65L58 36L65 46H33V61Z", 4), Z.punkt(42, 36, 3.4, "H")]
const klee = "M0 0C-5 -8 -17 -8 -16 -19C-15 -28 -4 -28 0 -21C4 -28 15 -28 16 -19C17 -8 5 -8 0 0Z"
const auge = "M4 37C16 17 56 17 68 37C56 57 16 57 4 37Z"
export const schraubenschluessel = Z => Z.k("M30 5V16L36 20L42 16V5C52 9 53 24 42 29V61A6 6 0 0 1 30 61V29C19 24 20 9 30 5Z", "S")
export const hammer = Z => [Z.k(viereck(31.5, 20, 9, 47, 4), "L"), Z.k("M15 7H51L56 12V19L51 24H15Z", "D")]
export const flamme = "M38 4C40 18 59 26 58 46C58 59 48 67 36 67C24 67 14 59 14 47C14 36 22 31 23 20C29 25 32 30 32 35C38 28 40 17 38 4Z"

export const BAU = {
    // ---- UI
    marken: Z => [Z.k(kreis(46, 26, 20), "O"), Z.k(kreis(28, 43, 23), "O"), Z.k(viereck(21, 36, 14, 14, 2), "H", 5, 0)],
    tag: Z => [Z.k("M17 50A19 19 0 0 1 55 50Z", "O"), Z.l("M36 9V20M12 21L20 28M60 21L52 28M5 38L13 40M67 38L59 40", 5), Z.l("M5 50H67", 5), Z.l("M17 62H55", 5)],
    pause: Z => [Z.m(viereck(15, 12, 14, 48, 2), 4), Z.m(viereck(43, 12, 14, 48, 2), 4), [[22, 19], [22, 53], [50, 19], [50, 53]].map(p => Z.punkt(p[0], p[1], 2.8, "H"))],
    zurueck: pfeil,
    weiter: Z => Z.spiegel(pfeil(Z)),
    hoch: Z => Z.dreh(90, pfeil(Z)),
    runter: Z => Z.dreh(-90, pfeil(Z)),
    schloss: Z => [Z.l("M21 34V23A15 15 0 0 1 51 23V34", 8), Z.k(viereck(10, 32, 52, 34, 4), "O"), Z.punkt(36, 45, 5), Z.l("M36 46V56", 5.5)],
    offen: Z => [Z.l("M21 38V20A14 14 0 0 1 49 17V20", 8), Z.k(viereck(10, 36, 52, 30, 4), "H"), Z.punkt(36, 47, 5), Z.l("M36 48V57", 5.5)],
    liebling: Z => [Z.k("M17 7H55V65L36 49L17 65Z", "B"), Z.l("M27 17H45", 4)],
    "liebling-leer": Z => [Z.k("M17 7H55V65L36 49L17 65Z", "H", 5), Z.l("M27 17H45", 4)],
    plus: Z => Z.stab("M36 13V59M13 36H59", "O", 16, 7),
    minus: Z => Z.stab("M13 36H59", "O", 16, 7),
    info: Z => [Z.k(kreis(36, 36, 29), "P"), Z.punkt(36, 21, 5), Z.l("M36 35V53", 8.5)],
    warnung: Z => [Z.k("M36 8L67 63H5Z", "O"), Z.l("M36 28V43", 8), Z.punkt(36, 54, 4.4)],
    haken: Z => Z.stab("M12 38L29 55L60 17", "G", 16, 7),
    kreuz: Z => Z.stab("M15 15L57 57M57 15L15 57", "B", 16, 7),
    sortieren: Z => [Z.l("M7 15H42M7 35H33M7 55H24", 8.5), Z.l("M54 13V56M42 45L54 58L66 45", 6.5)],
    tausch: Z => [Z.k(eck([[5, 14], [39, 14], [39, 5], [67, 20], [39, 36], [39, 27], [5, 27]]), "O"), Z.k(eck([[67, 45], [33, 45], [33, 36], [5, 52], [33, 67], [33, 58], [67, 58]]), "H")],
    gewicht: Z => [Z.l(kreis(36, 17, 9), 6.5), Z.k("M19 29H53L66 64H6Z", "S"), Z.l("M25 48H47", 5)],
    haltbar: Z => [Z.k(vieleck(36, 36, 31, 6, 30), "S"), Z.k(kreis(36, 36, 13), "H"), Z.l("M31 41A7 7 0 0 1 36 29", 3)],
    kaputt: Z => {
        const riss = "M41 4L33 20L42 31L30 43L38 54L32 68"
        return Z.g("translate(36 36) scale(.94) translate(-36 -36)", Z.aus([Z.k(vieleck(36, 36, 32, 6, 30), "B"), Z.k(kreis(36, 36, 12), "H", 5, 0), Z.l("M39 12L33 20L42 31L30 43L38 54L35 60", 13)], riss, 5))
    },
    stufe: Z => [Z.k("M5 65V51H21V38H37V25H53V12H67V65Z", "S"), Z.l("M19 31V8M9 17L19 7L29 17", 6)],
    speichern: Z => [Z.k("M8 8H54L64 18V64H8Z", "D"), Z.k(viereck(21, 8, 26, 19), "S", 4, 3), Z.l("M39 14V20", 5), Z.k(viereck(17, 37, 38, 27), "H", 4, 0), Z.l("M25 46H47M25 55H40", 3.6)],
    papierkorb: Z => [Z.l("M27 16V9H45V16", 5), Z.k("M14 21H58L53 66H19Z", "S"), Z.l("M8 18H64", 7), Z.l("M27 32L29 55M36 32V55M45 32L43 55", 4)],
    buch: Z => [Z.k("M36 20C28 11 16 10 5 13V57C16 54 28 55 36 63C44 55 56 54 67 57V13C56 10 44 11 36 20Z", "H"), Z.l("M36 20V62", 5), Z.l("M14 25C20 24 24 25 28 28M14 37C20 36 24 37 28 40", 4), Z.k("M46 13L46 40L52 35L58 38V12", "R", 4, 0)],
    uhr: Z => [Z.k(kreis(36, 36, 30), "H"), Z.l("M36 11V15M36 57V61M11 36H15M57 36H61", 4), Z.l("M36 36L19 26", 5.5), Z.l("M36 36L48.5 42", 7.5), Z.punkt(36, 36, 3, "R")],
    hilfe: Z => [Z.k("M11 6H61Q67 6 67 12V46Q67 52 61 52H42L25 67V52H11Q5 52 5 46V12Q5 6 11 6Z", "H"), Z.l("M27 22C27 12 46 12 46 22.5C46 30 36 28 36 35", 6.5), Z.punkt(36, 44, 3.8)],
    drehen: Z => [Z.l("M60 41A24 24 0 1 1 52 19", 8.5), Z.m("M63 7V31H39Z", 3), Z.punkt(36, 37, 4, "R")],
    auge: Z => [Z.k(auge, "H"), Z.k(kreis(36, 37, 12), "P"), Z.punkt(36, 37, 5), Z.l("M14 16C27 7 45 7 58 16", 5)],
    geschenk: Z => [Z.k(viereck(10, 30, 52, 35, 2), "L"), Z.k("M30 32H42V65H30Z", "R", 4, 0), Z.k(viereck(5, 21, 62, 13, 2), "L"), Z.k("M36 21C22 21 12 14 19 7C26 1 34 10 36 21C38 10 46 1 53 7C60 14 50 21 36 21Z", "R")],
    zeit: Z => [Z.k("M17 11H55C55 27 43 30 41 36C43 42 55 45 55 61H17C17 45 29 42 31 36C29 30 17 27 17 11Z", "H", 5, 0), Z.f("M25 22H47C44 29 38 31 36 35C34 31 28 29 25 22Z", "R"), Z.f("M22 60C24 51 32 49 36 43C40 49 48 51 50 60Z", "R"), Z.l("M11 9H61M11 63H61", 7)],
    leben: Z => [Z.k(HERZ, "B"), Z.l("M17 26C17 20 21 17 25 18", 4.5, "W"), Z.l("M44 33L57 41M51 30L46 41", 3.6)],
    strahlung: Z => {
        const blatt = a => { const p = (r, w) => { const x = (a + w) * Math.PI / 180; return (36 + r * Math.sin(x)).toFixed(1) + " " + (36 - r * Math.cos(x)).toFixed(1) }; return `M${p(9, -30)}L${p(24, -30)}A24 24 0 0 1 ${p(24, 30)}L${p(9, 30)}A9 9 0 0 0 ${p(9, -30)}Z` }
        return [Z.k(kreis(36, 36, 31), "Y"), [180, 60, 300].map(a => Z.m(blatt(a), 1)), Z.punkt(36, 36, 5)]
    },
    ap: Z => [Z.k("M36 4L68 36L36 68L4 36Z", "O"), Z.m("M41 14L23 39H34L31 58L50 32H38Z", 2)],
    ruestung: Z => [Z.k("M17 8L25 14C30 21 42 21 47 14L55 8L67 18L61 33L60 60C45 67 27 67 12 60L11 33L5 18Z", "S"), Z.l("M36 22V62", 4), Z.l("M13 43C28 49 44 49 59 43", 4), Z.punkt(24, 30, 3), Z.punkt(48, 30, 3)],
    erfahrung: Z => [Z.l("M14 11V61M28.5 11V61M43 11V61M57.5 11V61", 7.5), Z.stab("M8 52L64 20", "R", 14, 6)],

    // ---- Tabs
    basis: Z => [Z.l("M50 32V9", 5.5), Z.l("M42 7C36 13 36 19 41 24M58 7C64 13 64 19 59 24", 4.5), Z.punkt(50, 10, 5, "R"), Z.k("M8 63L14 40H58L64 63Z", "S"), Z.k("M4 41C8 24 64 24 68 41Z", "G"), Z.k("M27 63V48H43V63", "D", 5, 0), Z.l("M4 64H68", 6)],
    charakter: Z => [Z.k("M6 66C7 51 20 45 36 45C52 45 65 51 66 66Z", "G"), Z.k("M36 5C52 5 57 17 56 28C55 41 46 49 36 49C26 49 17 41 16 28C15 17 20 5 36 5Z", "H"), Z.k(viereck(15, 20, 42, 14, 6), "P"), Z.l("M36 20V33", 4)],
    ausruestung: Z => [Z.k(viereck(12, 5, 48, 14, 7), "G"), Z.k("M16 19H56Q62 24 62 34V60Q62 66 56 66H16Q10 66 10 60V34Q10 24 16 19Z", "L"), Z.l("M24 19V37M48 19V37", 5), Z.k(viereck(20, 40, 32, 18, 4), "L", 4.5), Z.l("M36 40V47", 4)],
    werkstatt: Z => Z.g("translate(36 36) scale(.93) translate(-36 -36)", Z.dreh(-45, hammer(Z)), Z.dreh(45, schraubenschluessel(Z))),
    karte: Z => [Z.k("M5 15L25 8L47 15L67 8V57L47 64L25 57L5 64Z", "H"), Z.l("M25 9V56M47 16V63", 3.6), Z.l("M12 48L18 43M24 38L31 38M37 40L43 35", 4.5, "R"), Z.l("M50 21L61 32M61 21L50 32", 5.5, "B")],
    journal: Z => [Z.k(viereck(9, 6, 48, 60, 4), "R"), Z.l("M19 7V65", 5), Z.k(viereck(27, 17, 21, 14, 1), "H", 4, 0), Z.g("translate(-3 0) rotate(26 58 40)", Z.k("M52 20H63V52L57.5 62L52 52Z", "O", 4.5, 3), Z.l("M52 51H63", 3.5))],

    // ---- Attributes
    "attr-st": Z => [Z.l("M4 36H68", 7.5), Z.k(viereck(9, 9, 13, 54, 5), "D"), Z.k(viereck(50, 9, 13, 54, 5), "D"), Z.k(viereck(21, 18, 10, 36, 4), "S"), Z.k(viereck(41, 18, 10, 36, 4), "S")],
    "attr-au": Z => [Z.k("M30 28C24 16 9 30 6 53C5 64 14 67 23 62C29 58 31 54 31 44Z", "R"), Z.k("M42 28C48 16 63 30 66 53C67 64 58 67 49 62C43 58 41 54 41 44Z", "R"), Z.l("M36 5V24L29 34M36 24L43 34", 6.5)],
    "attr-wa": Z => [Z.k(viereck(28, 22, 16, 16), "S"), Z.k("M13 15H29L34 57H5Z", "D"), Z.k("M59 15H43L38 57H67Z", "D"), Z.k(viereck(11, 5, 19, 12, 3), "S"), Z.k(viereck(42, 5, 19, 12, 3), "S"), Z.k(kreis(19, 57, 14, 8), "P"), Z.k(kreis(53, 57, 14, 8), "P")],
    "attr-be": Z => [Z.l("M40 21C31 15 24 21 12 15", 6.5, "R"), Z.punkt(47, 12, 7.5), Z.l("M42 25L34 41", 12.5), Z.l("M43 25L55 34L64 27", 7), Z.l("M39 25L25 27L20 38", 7), Z.l("M35 42L48 49L46 65", 8.5), Z.l("M33 42L27 55L10 54", 8.5)],
    "attr-in": Z => [Z.k("M22 67V54C10 48 5 36 7 25C10 10 26 4 40 6C54 8 61 20 60 31L67 43L59 46V54C59 59 54 60 47 59L45 67Z", "H"), Z.k(zahnrad(33, 29, 16, 11, 7), "P", 4.5, 3), Z.punkt(33, 29, 3.6)],
    "attr-te": Z => [Z.k(zahnrad(36, 36, 32, 23.5, 8), "S"), Z.k(kreis(36, 36, 11), "O"), Z.punkt(36, 36, 3.2)],
    "attr-gl": Z => [Z.l("M35 34C37 48 43 58 55 65", 6), [[45, "G"], [135, "G"], [225, "R"], [315, "G"]].map(([a, f]) => Z.g(`translate(35 31) rotate(${a})`, Z.k(klee, f, 5, a === 45 ? 3 : 0)))],

    // ---- Talent trees
    "baum-fernkampf": Z => [Z.k(kreis(36, 36, 22), "H", 6, 0), Z.l("M36 4V24M36 48V68M4 36H24M48 36H68", 6), Z.punkt(36, 36, 5, "B")],
    "baum-nahkampf": Z => Z.g("translate(5 10) scale(.81) rotate(38 36 36)", Z.k(viereck(30, 6, 12, 64, 5), "L", 5.8), Z.k("M27 6H44V28H27C20 34 10 36 3 34C6 22 6 14 3 3C11 0 20 1 27 6Z", "B", 5.8), Z.k("M44 8L57 17L44 26Z", "S", 5.8), Z.l("M31 52H41M31 60H41", 4.5)),
    "baum-ueberleben": Z => [Z.l("M29 5L36 15L43 5", 5), Z.k("M36 12L68 62H4Z", "G"), Z.m("M36 27L50 62H22Z", 2), Z.k(viereck(52, 44, 0.1, 0.1), "R", 0), Z.l("M3 63H69", 5), Z.l("M15 52L22 41", 4, "R")],
    "baum-technik": Z => [Z.l("M25 26V7M47 26V7", 8), Z.k("M12 25H60V37C60 49 49 55 36 55C23 55 12 49 12 37Z", "P"), Z.l("M36 55C36 66 47 66 52 62C57 58 62 60 67 65", 6.5), Z.l("M27 38H45", 4.5)],
    "baum-medizin": Z => [Z.stab("M44 34L61 7", "S", 14, 6), Z.k("M7 33H65C65 47 58 55 48 58L53 67H19L24 58C14 55 7 47 7 33Z", "H"), Z.l("M4 33H68", 6.5), Z.k("M20 32C10 24 13 11 24 6C34 14 33 25 24 32Z", "G", 5, 3), Z.l("M22 30L23 17", 3.6)],
    "baum-handel": Z => [Z.l("M36 7V62M21 64H51", 6.5), Z.l("M14 20L58 13", 6), Z.l("M16 21L8 44M16 21L25 44M56 14L47 36M56 14L64 36", 3.8), Z.k("M4 44H29C27 57 6 57 4 44Z", "O"), Z.k("M43 36H68C66 49 45 49 43 36Z", "H")],
    "baum-heimlichkeit": Z => [Z.k("M36 4C57 7 66 32 64 66H8C6 32 15 7 36 4Z", "D"), Z.m("M36 21C47 21 52 31 51 41C50 53 43 58 36 58C29 58 22 53 21 41C20 31 25 21 36 21Z", 2), Z.f("M24 37L34 41.5L32 46C27 46 24 42 24 37Z", "H"), Z.f("M48 37L38 41.5L40 46C45 46 48 42 48 37Z", "H")],

    // ---- Damage types

    // ---- Origins
    "herkunft-kurier": Z => [Z.k("M16 16H66V58H16Z", "H"), Z.l("M16 17L41.5 41L66 17", 5), Z.k(kreis(41.5, 42, 7.5), "B", 5, 2), Z.l("M3 28H9M3 38H9M3 48H9", 5)],
    "herkunft-werkhof": Z => [Z.k("M12 10C24 3 48 3 60 10C64 28 63 46 54 56C46 67 26 67 18 56C9 46 8 28 12 10Z", "S"), Z.k(viereck(17, 22, 38, 16, 2), "P"), Z.l("M24 33L32 26", 4, "W"), Z.l("M28 52H44", 5), Z.l("M4 25V37M68 25V37", 6)],
    "herkunft-kaserne": Z => [Z.k("M4 27C6 8 66 8 68 27L59 43H13Z", "G"), Z.k("M12 40H60V50H12Z", "D"), Z.m("M10 50H62C58 63 48 67 36 67C24 67 14 63 10 50Z", 3), Z.k(stern(36, 28, 9, 9, 4), "O", 4.5, 2)],
    "herkunft-lazarett": Z => [Z.l("M24 24V11H48V24", 7), Z.k("M10 24H62L68 64H4Z", "L"), Z.k(kreis(36, 44, 14), "W", 4.5, 0), Z.l("M36 36V52M28 44H44", 7, "B")],
    "herkunft-kontor": Z => [Z.k(viereck(6, 8, 60, 56, 3), "H"), Z.l("M8 22H64M8 36H64M8 50H64", 3.6), [[18, 22, "R"], [27, 22, "R"], [50, 22, "R"], [20, 36, "O"], [44, 36, "O"], [53, 36, "O"], [27, 50, "R"], [36, 50, "R"], [53, 50, "R"]].map(([x, y, f]) => Z.k(kreis(x, y, 4, 5.4), f, 3.4, 0))],
    "herkunft-wildnis": Z => [Z.k("M7 5L25 18C32 15 40 15 47 18L65 5L64 35C61 49 49 56 44 66H28C23 56 11 49 8 35Z", "S"), Z.l("M20 34L30 39M52 34L42 39", 6), Z.m("M30 55H42L36 63Z", 3), Z.l("M15 15L18 26M57 15L54 26", 4)]
}
export { stift, tropfen }
