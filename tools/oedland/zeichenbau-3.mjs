// Symbols 3: places on the route map, factions, combat actions, abilities, rooms, quests
import { bogen, eck, kreis, stern, tropfen, vieleck, viereck, zahnrad } from "./zeichenstift.mjs"
import { flamme } from "./zeichenbau-1.mjs"
import { blitz, machete, patrone, schild } from "./zeichenbau-2.mjs"

const schaedel = "M36 14C51 14 59 24 58 37C58 44 54 48 50 50V62H22V50C18 48 14 44 14 37C13 24 21 14 36 14Z"
const gesicht = Z => [Z.punkt(27, 37, 6), Z.punkt(45, 37, 6), Z.l("M36 46V49", 5), Z.l("M31 55V61M41 55V61", 4.5)]
const holz = Z => [Z.stab("M9 64L63 52", "L", 13, 5), Z.stab("M63 64L9 52", "L", 13, 5)]
const person = (Z, x, y, m, f = "T") => Z.g(`translate(${x} ${y}) scale(${m})`, Z.f("M0 -14A8 8 0 1 0 0.1 -14ZM-15 22C-15 9 -9 4 0 4C9 4 15 9 15 22Z", f))
const fahne = Z => [Z.l("M19 6V66", 6.5), Z.k("M20 8C32 2 42 16 66 8L58 22L66 37C44 45 33 31 20 38Z", "R")]
const ring = Z => [Z.k(`${kreis(36, 36, 31)}M36 22A14 14 0 1 0 36 50A14 14 0 1 0 36 22Z`, "H", 5, 0), [45, 135, 225, 315].map(a => Z.dreh(a, Z.k("M27 5.8C33 4.2 39 4.2 45 5.8L42 23.5C38 22 34 22 30 23.5Z", "R", 4.5, 0)))]
const burg = Z => [Z.k("M6 66V44H16V51H25V44H36V51H45V44H56V51H66V66Z", "S"), Z.l("M30 45V5", 6), Z.k("M31 6L61 15L31 28Z", "R")]

export const BAU = {
    // ---- Places on the route map
    "ort-kampf": Z => [Z.g("rotate(42 36 36) translate(0 2) scale(.96)", machete(Z)), Z.g("translate(72 0) scale(-1 1) rotate(42 36 36) translate(0 2) scale(.96)", machete(Z))],
    "ort-elite": Z => [Z.k("M20 24C8 24 3 14 5 4C10 11 16 14 26 14Z", "O"), Z.k("M52 24C64 24 69 14 67 4C62 11 56 14 46 14Z", "O"), Z.k(schaedel, "H"), gesicht(Z)],
    "ort-fund": Z => [Z.k("M9 34C9 12 63 12 63 34Z", "L"), Z.k(viereck(5, 34, 62, 31, 2), "L"), Z.l("M19 18V64M53 18V64", 4.5), Z.k(viereck(28, 28, 16, 17, 2), "O"), Z.punkt(36, 36, 3)],
    "ort-ereignis": Z => [Z.l("M34 6V67M23 67H46", 6.5), Z.k("M10 10H54L66 20L54 30H10Z", "O"), Z.k("M60 34H20L7 43L20 52H60Z", "H"), Z.l("M22 20H43", 4.5), Z.l("M28 43H50", 4.5)],
    "ort-raetsel": Z => Z.k("M7 21H23C17 9 29 3 36 5C45 6 47 14 42 21H57V36C66 31 69 40 68 45C66 53 60 53 57 49V66H42C46 56 40 52 34 53C27 54 24 59 28 66H7V49C15 53 20 48 19 42C18 36 12 34 7 38Z", "P"),
    "ort-haendler": Z => [Z.k("M7 24C7 2 53 2 53 24Z", "R"), Z.l("M22 9V23M38 9V23", 4.5), Z.l("M12 24V36M48 24V36", 5), Z.k("M4 36H56L52 52H8Z", "L"), Z.l("M56 38L69 27", 6), Z.k(kreis(30, 55, 12), "H"), Z.punkt(30, 55, 3.4)],
    "ort-rast": Z => [Z.k("M37 3C39 14 54 20 53 36C52 46 45 52 36 52C27 52 19 46 19 36C19 27 26 23 27 14C32 18 34 22 34 26C38 20 39 12 37 3Z", "R"), Z.f("M36 30C40 36 44 38 43 43C42 48 39 49 36 49C32 49 29 47 29 43C29 38 34 36 36 30Z", "O"), holz(Z)],
    "ort-versteck": Z => [Z.k("M4 65C8 50 20 43 34 43C50 43 63 50 68 65Z", "L"), Z.g("translate(2 5) scale(.93) rotate(16 44 34)", Z.k(viereck(39, 6, 10, 32, 2), "L", 5, 2), Z.k("M34 -2H54V8H34Z", "S", 5, 2), Z.k("M32 33H56V46C56 54 49 58 44 63C39 58 32 54 32 46Z", "S")), Z.l("M11 21L22 32M22 21L11 32", 6.5), Z.l("M4 65H68", 5.5)],
    "ort-boss": Z => [Z.k("M11 25L6 3L21 12L36 2L51 12L66 3L61 25Z", "O"), Z.g("translate(0 6)", Z.k("M36 14C54 14 63 24 62 37C62 44 57 48 53 50V60H19V50C15 48 10 44 10 37C9 24 18 14 36 14Z", "B")), Z.g("translate(0 6)", Z.punkt(25, 36, 7), Z.punkt(47, 36, 7), Z.l("M36 46V48", 5.5), Z.l("M29 54V60M36 54V60M43 54V60", 4.5))],
    "ort-ziel": fahne,
    "ort-unbekannt": Z => [Z.aus(Z.k("M20 58C3 58 1 38 16 35C13 15 38 6 46 20C62 16 72 34 62 44C64 54 55 60 47 57C39 66 26 66 20 58Z", "D"), "M0 0", 0), Z.l("M27 30C27 20 45 20 45 30C45 37 36 36 36 43", 7, "W"), Z.punkt(36, 52, 4, "W")],
    "ort-start": Z => [Z.k("M36 68C24 52 11 41 11 27C11 12 23 4 36 4C49 4 61 12 61 27C61 41 48 52 36 68Z", "P"), Z.k("M22 36V25L36 14L50 25V36Z", "H", 4.5, 0), Z.l("M36 35V29", 5)],

    // ---- Factions
    "fraktion-gilde": Z => Z.g("translate(36 36) scale(.86) translate(-36 -36)", Z.dreh(-45, Z.stab(viereck(-3, 24, 41, 24, 12), "O", 15, 6), Z.stab(viereck(34, 24, 41, 24, 12), "O", 15, 6), Z.stab("M20 24H26Q38 24 38 36", "O", 15, 6))),
    "fraktion-ziegel": Z => [Z.l("M36 38V8", 5.5), [[36, 9, 0], [27, 15, -38], [45, 15, 38], [27, 27, -38], [45, 27, 38]].map(([x, y, a]) => Z.g(`translate(${x} ${y}) rotate(${a})`, Z.k(kreis(0, 0, 4.4, 7), "O", 4, 0))), Z.k(viereck(5, 38, 31, 14), "R"), Z.k(viereck(36, 38, 31, 14), "R"), Z.k(viereck(5, 52, 15, 14), "R"), Z.k(viereck(20, 52, 32, 14), "R"), Z.k(viereck(52, 52, 15, 14), "R")],
    "fraktion-lampe": Z => [Z.l("M21 18C21 -1 51 -1 51 18", 5.5), Z.k("M21 16H51L56 25H16Z", "D"), Z.k("M19 25H53L56 55H16Z", "P"), Z.f("M36 30C40 37 44 39 43 45C42 50 39 51 36 51C33 51 30 50 29 45C28 39 34 37 36 30Z", "W"), Z.k(viereck(12, 55, 48, 11, 2), "D"), Z.l("M19 25L16 55M53 25L56 55", 5)],
    "fraktion-wacht": Z => [Z.k("M10 5H62V46L36 68L10 46Z", "S"), Z.m(viereck(10, 24, 52, 13), 2), Z.l("M36 8V22M36 40V64", 5)],
    "fraktion-rost": Z => {
        const p = []; for (let i = 0; i < 11; i++) { const s = 2 * Math.PI / 11, a = i * s; p.push([36 + 32 * Math.sin(a), 36 - 32 * Math.cos(a)], [36 + 22 * Math.sin(a + s * 0.42), 36 - 22 * Math.cos(a + s * 0.42)]) }
        return [Z.k(eck(p), "R"), Z.k(kreis(36, 36, 7), "H", 5, 0), Z.l("M22 31L27 25M45 47L50 41", 4)]
    },
    "fraktion-asche": Z => [Z.l("M15 8H57", 7), Z.k("M36 9C55 9 53 32 56 42L65 55H7L16 42C19 32 17 9 36 9Z", "H"), Z.k("M27 56C27 69 45 69 45 56Z", "D", 5, 0), Z.l("M43 13L37 25L45 33L39 44", 4.5), Z.l("M8 55H64", 6)],

    // ---- Combat actions
    "tat-bewegen": Z => {
        const sohle = [Z.k("M-9 5C-13 -8 -10 -23 0 -23C10 -23 13 -8 9 5Z", "L", 5, 3), Z.k("M-8 11H8C10 21 6 26 0 26C-6 26 -10 21 -8 11Z", "L", 5, 3), Z.l("M-4 -11H4M-4 -3H4", 4)]
        return [Z.g("translate(20 41) rotate(-8)", sohle), Z.g("translate(52 29) rotate(8)", sohle)]
    },
    "tat-angriff": Z => [Z.g("translate(36 36) rotate(-45) translate(-34 0)", Z.k("M0 -10H40C54 -10 63 -4 67 0C63 4 54 10 40 10H0Z", "O", 5, 3), Z.l("M40 -9V9M9 -9V9", 4)), Z.g("rotate(-45 36 36)", Z.k("M29 41V7L36 -2L43 7V41Z", "S"), Z.k(viereck(30, 43, 12, 26, 4), "R", 5, 2), Z.l("M21 42H51", 7))],
    "tat-nachladen": Z => [Z.k("M12 25H34C34 40 38 51 46 60L26 68C16 56 12 42 12 25Z", "D"), Z.k("M14 11H26C33 11 37 14 39 18C37 22 33 25 26 25H14Z", "O", 4.5, 2), Z.l("M57 62V18M46 30L57 16L68 30", 7)],
    "tat-deckung": Z => [Z.k("M23 34C21 14 28 6 38 6C48 6 55 14 53 34Z", "G"), Z.l("M19 26H57", 5.5), [[4, 34, 31], [37, 34, 31], [4, 50, 18], [21, 50, 30], [51, 50, 17]].map(([x, y, w]) => Z.k(viereck(x, y, w, 16, 7), "H", 5, 3))],
    "tat-wechsel": Z => [Z.k("M5 23H19L16 38H3Z", "L", 5, 2), Z.k("M4 7H40V23H4Z", "S", 5, 3), Z.l("M21 25C22 32 30 32 30 25", 4), Z.k("M39 51L62 45C70 44 71 51 65 54L43 64Z", "S", 5, 2), Z.k("M22 57L38 50L43 63L27 69Z", "R", 5, 2), Z.l("M50 9C60 10 64 18 62 28", 6.5), Z.m("M52 28L70 30L60 40Z", 2), Z.l("M14 65C6 62 5 57 7 52", 6.5), Z.m("M0 53L17 52L9 42Z", 2)],
    "tat-mittel": Z => [Z.k("M21 32V14H19V6H35V14H33V32Z", "G"), Z.k("M41 32V18C41 12 53 12 53 18V32Z", "R"), Z.k("M10 30H62V60Q62 66 56 66H16Q10 66 10 60Z", "L"), Z.k("M7 29H65V41C50 49 22 49 7 41Z", "L"), Z.punkt(36, 45, 3.8, "O"), Z.l("M36 41V50", 5)],
    "tat-faehigkeit": Z => [Z.k("M29 6C32 24 38 31 58 37C38 43 32 50 29 68C26 50 21 43 4 37C21 31 26 24 29 6Z", "O"), Z.k("M56 4C57 12 60 15 68 18C60 21 57 24 56 32C55 24 52 21 45 18C52 15 55 12 56 4Z", "P", 4, 0)],
    "tat-flucht": Z => [Z.k("M7 5H45V66H7Z", "H", 5, 0), Z.k("M7 5L27 15V69L7 63Z", "L"), Z.punkt(21, 41, 3), Z.l("M36 38H66M54 26L67 38L54 50", 7)],
    "tat-ende": Z => [Z.k("M8 9L49 36L8 63Z", "O"), Z.k(viereck(52, 9, 14, 54, 2), "O")],

    // ---- Abilities
    "kann-gezielt": Z => [Z.k(kreis(31, 41, 26), "H", 5, 0), Z.f(kreis(31, 41, 17), "B"), Z.f(kreis(31, 41, 8), "H"), Z.l(kreis(31, 41, 17), 4), Z.l("M31 41L56 16", 6.5), Z.k("M49 23V12L58 3L60 12L69 14L60 23Z", "O", 4.5, 0)],
    "kann-dauerfeuer": Z => [patrone(Z, 30, 13), patrone(Z, 14, 36), patrone(Z, 30, 59), Z.l("M6 13H19M4 59H19M3 36H4", 5)],
    "kann-bereit": Z => [Z.k("M4 26C16 5 56 5 68 26C56 47 16 47 4 26Z", "H"), Z.k(kreis(36, 26, 11), "O"), Z.punkt(36, 26, 4.6), Z.g("translate(16 60) scale(1.05)", patrone(Z, 0, 0, "O"))],
    "kann-wuchtschlag": Z => [Z.g("translate(11 11) scale(.82) rotate(-40 36 36) translate(4 -4)", Z.k(viereck(30, 18, 11, 54, 4), "L", 5.5), Z.k(viereck(10, 1, 51, 24, 3), "D", 5.5), Z.l("M22 2V24M49 2V24", 4)), Z.l("M5 48L15 50M7 64L15 59M22 68L26 60", 6.5, "R")],
    "kann-rundum": Z => Z.g("translate(36 36) scale(.9) translate(-36 -36)", [0, 180].map(a => Z.dreh(a, Z.k("M5 41C1 19 17 3 37 3C52 3 62 11 67 24C57 17 45 15 35 18C22 22 16 30 17 43L23 41L12 56L-1 44Z", "S", 5.4, 3))), Z.k(kreis(36, 36, 8), "R", 5.4, 2)),
    "kann-ansturm": Z => [Z.k("M48 4H67V22H48ZM48 50H67V68H48Z", "R"), Z.k("M48 25H60L67 32", "R", 0), Z.l("M57 4V22M57 50V68", 4), Z.k("M4 26H28V12L56 36L28 60V46H4L12 36Z", "O"), Z.l("M63 30L68 27M64 37H70M63 43L68 46", 4.5)],
    "kann-zaehne": Z => [Z.k("M5 36C8 17 22 11 36 16C50 11 64 17 67 36C64 55 50 62 36 57C22 62 8 55 5 36Z", "B"), Z.k("M13 36C15 25 25 23 36 25C47 23 57 25 59 36C57 47 47 50 36 48C25 50 15 47 13 36Z", "H", 4.5, 0), Z.l("M14 36H58M25 26V47M36 26V47M47 26V47", 4)],
    "kann-faehrte": Z => [Z.k("M36 34C48 34 58 47 55 57C52 66 44 60 36 60C28 60 20 66 17 57C14 47 24 34 36 34Z", "L"), [[11, 32, -24], [27, 16, -8], [45, 16, 8], [61, 32, 24]].map(([x, y, a]) => Z.g(`translate(${x} ${y}) rotate(${a})`, Z.k(kreis(0, 0, 7, 10.5), "L", 5, 3)))],
    "kann-geschuetz": Z => [Z.l("M31 38L12 66M31 38V66M31 38L52 66", 6.5), Z.k(viereck(8, 34, 16, 15, 1), "O", 5, 3), Z.l("M57 26H68", 7.5), Z.k(viereck(35, 19, 24, 14, 1), "S", 5, 3), Z.l("M43 26H44M51 26H52", 5), Z.k("M4 16H37V36H4Z", "D", 5, 3), Z.l("M15 16V7H25", 5), Z.k(kreis(27, 7, 4.5), "B", 4, 0), Z.l("M12 26H26", 4)],
    "kann-mine": Z => [Z.l("M36 24V12M18 29L11 18M54 29L61 18", 6), Z.k(kreis(36, 9, 5), "B", 4, 0), Z.k("M14 40C14 20 58 20 58 40Z", "S"), Z.k("M4 39H68V52H4Z", "D"), Z.l("M22 46H50", 4.5, "O"), Z.k("M3 66C3 56 12 50 20 54C26 58 32 50 40 54C48 58 54 50 60 53C67 56 69 60 69 66Z", "L", 5, 3)],
    "kann-stoerimpuls": Z => [Z.l("M21 20C14 30 14 42 21 52M51 20C58 30 58 42 51 52", 6), Z.l("M11 11C0 27 0 45 11 61M61 11C72 27 72 45 61 61", 6), Z.k("M41 12L23 39H34L30 61L50 33H38Z", "P")],
    "kann-ueberladen": Z => [Z.k(viereck(28, 14, 16, 10, 1), "S", 5, 0), Z.k("M20 23H52V66H20Z", "P"), Z.m("M39 30L27 46H35L33 60L46 42H38Z", 2), Z.l("M36 4V7M18 7L22 14M54 7L50 14M7 24L13 28M65 24L59 28M6 43H12M66 43H60", 6)],
    "kann-notverband": Z => [Z.k("M26 18H56C66 18 66 57 56 57H26Z", "H"), Z.k("M26 56H60L68 67H34Z", "H", 5, 2), Z.k(kreis(25, 37.5, 18, 20), "H", 5, 0), Z.l("M25 27V48M15 37.5H35", 8, "B")],
    "kann-stimulans": Z => Z.dreh(45, Z.l("M36 51V74", 5), Z.k(viereck(25, 14, 22, 38, 2), "H", 5, 0), Z.f(viereck(28, 30, 16, 19), "O"), Z.l("M25 24H33M25 34H33M25 43H33", 3.6), Z.l("M36 13V1M27 0H45", 6), Z.l("M19 14H53", 6)),
    "kann-bestechen": Z => [Z.k(kreis(38, 17, 13.5), "O"), Z.k(viereck(34, 13, 8, 8, 1), "H", 3.6, 0), Z.k("M4 45L20 38L36 43H47C54 43 54 51 47 51H36L49 50L61 41C67 38 71 45 66 50L48 66H18L4 63Z", "H"), Z.l("M34 51H46", 4.5)],
    "kann-anheuern": Z => Z.g("scale(.95) translate(0 3)", Z.k("M4 66C5 51 14 46 27 46C40 46 49 51 50 66Z", "G"), Z.k(kreis(27, 29, 14.5, 17), "H"), Z.k("M9 26C8 1 46 1 45 26Z", "D"), Z.l("M7 27H47", 5), Z.stab("M59 25V47M48 36H70", "O", 13.5, 5.5)),
    "kann-verschwinden": Z => {
        const kopf = "M36 5C52 5 57 20 54 34C64 39 67 50 67 66H5C5 50 8 39 18 34C15 20 20 5 36 5Z"
        return [Z.aus([Z.k(kopf, "D"), Z.m("M36 18C44 18 46 25 45 31C44 38 40 41 36 41C32 41 28 38 27 31C26 25 28 18 36 18Z", 1)], "M36 -10H80V80H36Z", 0.1, true), `<g stroke-dasharray="7.5 9">${Z.l("M40 6C52 8 57 21 54 34C64 39 67 50 67 65", 5.5)}</g>`, Z.l("M42 65H50", 5.5), Z.punkt(48, 49, 3), Z.punkt(45, 31, 3)]
    },
    "kann-rauchwand": Z => [Z.k("M18 58C2 58 0 40 14 37C12 21 28 16 34 24C38 8 62 12 59 30C72 32 71 56 56 56C50 66 38 65 34 59C30 63 23 62 18 58Z", "S"), Z.l("M14 37C18 36 22 38 23 42M34 24C38 26 39 30 38 33M59 30C54 30 51 34 52 38M34 59C32 55 33 51 37 49", 4.5)],
    "kann-kehlschnitt": Z => [Z.k("M23 33C30 13 48 4 68 7C54 15 49 26 47 41Z", "S", 5, 3), Z.k("M22 31L47 40L39 56C35 65 24 69 15 65C6 61 5 50 10 43Z", "L"), Z.k(kreis(20, 55, 4.5), "H", 4, 0), Z.l("M19 32L50 43", 6), Z.k(tropfen(59, 57, 8.5, 18), "B", 5, 2)],
    "kann-werfer": Z => [Z.g("rotate(-42 36 36) translate(3 2)", Z.k("M14 24H42C54 24 62 30 65 37C62 44 54 50 42 50H14Z", "G"), Z.k(viereck(3, 22, 13, 30, 1), "O"), Z.l("M40 25V49", 5), Z.l("M27 25V49", 4)), Z.l("M4 40C5 27 10 17 19 10", 5.5), Z.l("M4 51V52", 6)],

    // ---- Rooms of Post 9

    // ---- Contracts
    "auftrag-jagd": Z => [Z.k("M9 6H63V66L52 60L43 66L33 61L22 66L9 61Z", "H", 5, 2), Z.g("translate(16.5 15) scale(.54)", Z.k("M7 5L25 18C32 15 40 15 47 18L65 5L64 35C61 49 49 56 44 66H28C23 56 11 49 8 35Z", "R", 8, 3), Z.l("M20 34L30 39M52 34L42 39", 8)), Z.punkt(36, 7, 5)],
    "auftrag-sammeln": Z => [Z.l("M14 35C14 -1 58 -1 58 35", 6), Z.k(kreis(26, 32, 11), "R"), Z.k(kreis(45, 31, 11), "O"), Z.k("M6 36H66L58 66H14Z", "L"), Z.l("M10 46H62M13 56H59M24 37L27 65M48 37L45 65", 4)],
    "auftrag-bergen": Z => [Z.l("M36 3V12", 6), Z.l("M36 13C46 13 46 26 36 26C31 26 29 23 29 20", 6), Z.l("M36 26L13 41M36 26L59 41", 4.5), Z.k(viereck(9, 40, 54, 26, 2), "L"), Z.l("M10 53H62M26 41V65M46 41V65", 4)],
    "auftrag-schutz": Z => [Z.k(schild, "P"), Z.k(kreis(36, 25, 8.5), "H", 4.5, 0), Z.k("M21 50C21 40 28 37 36 37C44 37 51 40 51 50C46 54 41 57 36 59C31 57 26 54 21 50Z", "H", 4.5, 0)],
    "auftrag-erobern": burg,
    "auftrag-retten": ring,
    "auftrag-daten": Z => [Z.k(viereck(4, 12, 64, 48, 4), "D"), Z.k(viereck(12, 19, 48, 24, 3), "H", 4.5, 0), Z.k(kreis(24, 31, 7), "O", 4.5, 0), Z.k(kreis(48, 31, 7), "O", 4.5, 0), Z.k("M20 60L24 50H48L52 60Z", "S", 4.5, 0)],
    "auftrag-haupt": Z => [Z.l("M54 26L62 8", 5.5), Z.punkt(63, 7, 4.6, "R"), Z.k(viereck(5, 25, 62, 40, 5), "G"), Z.k(kreis(23, 45, 12), "D", 5, 0), Z.l("M17 45H29M23 39V51", 3.4, "W"), Z.k(viereck(41, 33, 19, 11, 1), "O", 4.5, 0), Z.punkt(45, 55, 4), Z.punkt(57, 55, 4), Z.l("M7 14C12 6 16 20 22 14C28 6 32 20 38 14", 5.5, "O")]
}
export { blitz, bogen, flamme, stern, vieleck, zahnrad, person }
