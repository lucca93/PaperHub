// Research projects in three branches of ten each. Row 1 to 5 requires the same level of the research station.
// Marks and days per row: balance/basis.mjs LAB_COST. Effects of a project:
//   stats: values from werte.mjs, apply to the player character (added up in data/basis.mjs baseBonus, evaluated by held.mjs heroStats)
//   perks: switches and percentages for base, crafting and trading (evaluated by basis.mjs, handwerk.mjs, handel.mjs, store also by inventar.mjs)
//   day: additional delivery per day (basis.mjs dailyYield) · plans: blueprints that the project reveals
import { plan } from "./plaene.mjs"
import { statText } from "../werte.mjs"
import { mat, use } from "./ausruestung.mjs"
import { ammoOf } from "./waffen.mjs"

export const BRANCHES = [
    { id: "eisen", name: "Eisen und Pulver", text: "Was knallt, was hält, was sich flicken lässt." },
    { id: "leib", name: "Leib und Brot", text: "Essen, Schlaf, saubere Nähte. Der Rest kommt von allein." },
    { id: "licht", name: "Licht und Vorzeit", text: "Alles, was summt und noch keine Erklärung hat." }
]

const P = (id, branch, row, name, need, mats, gives, text) =>
    ({ id, branch, row, name, need, mats, stats: gives.stats || null, perks: gives.perks || null, day: gives.day || null, plans: gives.plans || [], text })

export const PROJECTS = [
    // iron and powder
    P("f_presse", "eisen", 1, "Patronenpresse", [], { schrott: 30, leder: 4 }, { perks: { ammo: 1 } }, "Ein Wagenheber, zwei Matrizen und sehr ruhige Hände."),
    P("f_feilen", "eisen", 1, "Gute Feilen", [], { schrott: 26, stahl: 4 }, { perks: { repair: 12 } }, "Die Hälfte jeder Reparatur ist Geduld. Die andere Hälfte ist eine Feile, die noch Zähne hat."),
    P("f_sieb", "eisen", 2, "Schrottsieb", ["f_feilen"], { schrott: 50, stahl: 12 }, { perks: { salvage: 12 } }, "Was unten durchfällt, sind Schrauben. Was oben liegen bleibt, ist Meinung."),
    P("f_zuege", "eisen", 2, "Gezogene Läufe", ["f_presse"], { stahl: 20, feinteile: 6 }, { stats: { acc: 2 }, plans: ["pl_lauf", "pl_hebel"] }, "Vier Rillen im Rohr, und plötzlich fliegt das Ding dorthin, wohin du schaust."),
    P("f_ofen", "eisen", 3, "Härteofen", ["f_sieb"], { stahl: 30, chemie: 20, feinteile: 8 }, { perks: { raise: 12 } }, "Rot heisst warten. Gelb heisst jetzt. Weiss heisst von vorn."),
    P("f_tiegel", "eisen", 3, "Zweiter Tiegel", ["f_zuege"], { schrott: 50, stahl: 28, feinteile: 11 }, { perks: { weapon: 12 }, plans: ["pl_dienst"] }, "Der erste Tiegel kocht. Der zweite kühlt. Seither wartet hier niemand mehr."),
    P("f_stempel", "eisen", 4, "Prägestempel", ["f_ofen", "f_tiegel"], { stahl: 44, legierung: 3, feinteile: 23 }, { perks: { craftLv: 1 } }, "Eine kleine Neun im Metall. Wer sie trägt, hat besser gearbeitet als nötig."),
    P("f_kaliber", "eisen", 4, "Grosse Kaliber", ["f_tiegel"], { stahl: 36, chemie: 36, feinteile: 21 }, { stats: { dmg: 3 }, perks: { ammoMore: 25 } }, "Mehr Pulver, dickere Hülsen und ein Zettel an der Tür: «Nicht rauchen»."),
    P("f_blick", "eisen", 5, "Zweiter Blick", ["f_stempel"], { feinteile: 36, legierung: 6, elektronik: 17, tonkristall: 2 }, { perks: { reroll: 50 } }, "Erst messen, dann noch einmal messen, dann merken, dass man falsch gemessen hat."),
    P("f_meister", "eisen", 5, "Meisterbrief", ["f_stempel", "f_kaliber"], { stahl: 50, legierung: 7, energiekern: 6, tonkristall: 2 }, { stats: { dmg: 4, critd: 8 }, perks: { refine: 15, gear: 10 } }, "Es gibt niemanden mehr, der ihn unterschreiben dürfte. Du unterschreibst selbst."),
    // body and bread
    P("l_kessel", "leib", 1, "Grösserer Kessel", [], { schrott: 34, stoff: 4 }, { day: { uses: { ration: 1 } } }, "Früher eine Taufglocke. Jetzt mit Deckel."),
    P("l_naht", "leib", 1, "Saubere Nähte", [], { stoff: 20, chemie: 4 }, { perks: { heal: 10 } }, "Erst kochen, dann nähen. Den Faden, nicht die Suppe."),
    P("l_kompost", "leib", 2, "Kompost", ["l_kessel"], { schrott: 30, stoff: 20, chemie: 10 }, { day: { mats: { stoff: 3, chemie: 2 } } }, "Er lebt, er dampft, und er ist das Beste, was diesem Boden seit sechzig Jahren passiert ist."),
    P("l_betten", "leib", 2, "Doppelte Decken", ["l_naht"], { stoff: 36, leder: 18 }, { perks: { rest: 1 } }, "Wer warm schläft, isst weniger. Das ist keine Medizin, das ist Buchhaltung."),
    P("l_impfung", "leib", 3, "Bittere Tropfen", ["l_naht"], { chemie: 36, polymer: 12, stoff: 22 }, { stats: { res_gift: 6, res_strahl: 6 } }, "Schmeckt nach Batterie. Wirkt auch so."),
    P("l_drill", "leib", 3, "Morgenlauf", ["l_betten"], { leder: 36, stoff: 36, stahl: 20 }, { stats: { hpp: 4, trag: 4 } }, "Dreimal um den Posten, mit Steinen im Rucksack. Nele zählt mit und betrügt."),
    P("l_apotheke", "leib", 4, "Kleine Apotheke", ["l_impfung", "l_kompost"], { chemie: 56, polymer: 22, elektronik: 10 }, { perks: { med: 20 }, day: { uses: { binde: 1 } } }, "Vierzig Schubladen, neununddreissig beschriftet. Bei der letzten fragt man besser nicht."),
    P("l_kohle", "leib", 4, "Kohlefilter", ["l_kompost"], { stahl: 30, polymer: 34, chemie: 32 }, { perks: { rad: 20 }, day: { uses: { jod: 1 } } }, "Das Wasser kommt klar heraus. Was im Filter bleibt, vergraben wir weit weg."),
    P("l_herz", "leib", 5, "Zweites Herz", ["l_drill", "l_apotheke"], { chemie: 50, elektronik: 26, energiekern: 7, legierung: 4 }, { stats: { hpp: 6, heil: 8 } }, "Ein Schrittmacher aus einer Klinik ohne Dach. Er läuft im Takt von etwas, das weit weg ist."),
    P("l_schule", "leib", 5, "Abendschule", ["l_drill"], { stoff: 60, leder: 50, polymer: 40, elektronik: 14, tonkristall: 2 }, { stats: { xp: 7 } }, "Lesen, Rechnen, Schiessen. Wer zu spät kommt, spült."),
    // light and the past age
    P("v_lupe", "licht", 1, "Lupe und Lötzinn", [], { schrott: 20, stahl: 4, chemie: 3 }, { perks: { mod: 12 } }, "Zwei Drähte, ein Tropfen, und etwas Totes blinkt."),
    P("v_katalog", "licht", 1, "Aushang am Tor", [], { stoff: 14, leder: 10 }, { perks: { stock: 1 } }, "Eine Liste, was hier gesucht wird. Seit sie hängt, bringen die Karren das Richtige."),
    P("v_spulen", "licht", 2, "Spulenkunde", ["v_lupe"], { stahl: 16, feinteile: 8 }, { stats: { dmg_energie: 4 }, plans: ["pl_glimm", "pl_zelle"] }, "Kupfer, tausendmal um sich selbst gewickelt. Danach hat es etwas zu sagen."),
    P("v_regale", "licht", 2, "Rollregale", ["v_katalog"], { stahl: 22, schrott: 26 }, { perks: { store: 30 } }, "Aus dem Archiv von Halmen. Man muss nur wissen, wer gerade dazwischen steht."),
    P("v_puffer", "licht", 3, "Pufferbank", ["v_spulen"], { elektronik: 14, chemie: 18, stahl: 18 }, { perks: { power: 3 }, day: { ammo: { zelle: 3 } } }, "Vierzig Autobatterien, in Reihe. Bitte nicht mit beiden Händen anfassen."),
    P("v_luftbild", "licht", 3, "Luftbilder", ["v_regale"], { polymer: 18, elektronik: 12, feinteile: 9 }, { stats: { sicht: 5, fund: 4 } }, "Aufgenommen am Tag davor. Auf den Strassen fahren noch Autos."),
    P("v_funk", "licht", 4, "Händlerfunk", ["v_luftbild"], { elektronik: 26, feinteile: 18, polymer: 18 }, { perks: { trade: 4, visits: 1 } }, "Kanal vier, jeden Abend. Preise, Gerüchte, und Moos singt."),
    P("v_kaelte", "licht", 4, "Kältekreislauf", ["v_puffer"], { elektronik: 24, polymer: 20, energiekern: 5 }, { stats: { res_energie: 6 }, plans: ["pl_linse", "pl_strom"] }, "Der erste Kühlschrank seit einundsechzig Jahren. Niemand hat etwas hineingelegt, alle haben hineingeschaut."),
    P("v_kerne", "licht", 5, "Zahme Kerne", ["v_kaelte"], { energiekern: 10, elektronik: 24, legierung: 6, tonkristall: 1 }, { day: { mats: { energiekern: 1 } } }, "Man füttert sie mit Dunkelheit, und am Morgen liegt einer mehr im Fach."),
    P("v_gegenton", "licht", 5, "Gegenton", ["v_kaelte", "v_funk"], { elektronik: 24, legierung: 6, tonkristall: 5 }, { stats: { crit: 3, res_strahl: 6 }, plans: ["pl_versuch", "pl_echo"] }, "Dieselbe Welle, eine halbe Länge später. Für einen Atemzug ist es wirklich still.")
]

// ---- Description of the effect, always from the numbers

const PERK_TEXT = {
    ammo: () => "Munition herstellen in der Werkstatt",
    repair: n => "Reparaturen kosten " + n + " % weniger",
    salvage: n => n + " % mehr Rohstoffe beim Zerlegen",
    raise: n => "Heben kostet " + n + " % weniger",
    weapon: n => "Waffen herstellen kostet " + n + " % weniger",
    gear: n => "Kleidung und Zubehör herstellen kostet " + n + " % weniger",
    mod: n => "Module herstellen und verbinden kostet " + n + " % weniger",
    med: n => "Arznei herstellen kostet " + n + " % weniger",
    refine: n => "Seltenheit heben kostet " + n + " % weniger",
    craftLv: n => "Selbst Hergestelltes liegt " + n + " Stufe über dir",
    ammoMore: n => n + " % mehr Munition je Durchgang",
    reroll: n => "Neu gewürfelte Zusätze liegen immer in den oberen " + n + " % ihres Bereichs",
    heal: n => n + " % mehr Lebenspunkte nach jeder Rückkehr",
    rest: n => "Ausruhen kostet " + n + " Eintopfdose weniger",
    rad: n => n + " Strahlung mehr vergeht nach jeder Rückkehr",
    stock: n => "Jeder Händler bringt " + n + " Ware mehr",
    store: n => n + " Lagerplätze mehr",
    power: n => n + " Strom mehr",
    trade: n => "Alle Preise " + n + " % besser",
    visits: () => "Moos und Die Stille kommen doppelt so oft"
}
export function effectLines(project) {
    const out = []
    if (project.stats) for (const id of Object.keys(project.stats)) out.push(statText(id, project.stats[id]))
    if (project.perks) for (const id of Object.keys(project.perks)) out.push(PERK_TEXT[id](project.perks[id]))
    if (project.day) {
        const d = project.day
        for (const id of Object.keys(d.mats || {})) out.push("Je Tag " + d.mats[id] + " " + mat(id).name)
        for (const id of Object.keys(d.uses || {})) out.push("Je Tag " + d.uses[id] + " " + use(id).name)
        for (const id of Object.keys(d.ammo || {})) out.push("Je Tag " + d.ammo[id] + " " + ammoOf(id).name)
    }
    for (const id of project.plans) out.push("Bauplan «" + plan(id).name + "»")
    return out
}

const BY_ID = {}
for (const one of PROJECTS) BY_ID[one.id] = one
export const project = id => Object.prototype.hasOwnProperty.call(BY_ID, id) ? BY_ID[id] : null
