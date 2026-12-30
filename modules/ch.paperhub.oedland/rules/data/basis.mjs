// The nine facilities of Post 9 and the small queries that other areas of the code also need.
// This file only loads data, it may be imported from anywhere (held.mjs, inventar.mjs, tour.mjs, beute.mjs).
//   stageOf(base, room)  level 0–5          perk(base, key)  sum of a research perk
//   baseBonus(base)      { key from werte.mjs: sum } from completed research. heroStats adds it to the player character
//   storeSize(base)      storage slots including research
//   rollPlan(d, { lv, known })  in plaene.mjs: id of an unknown blueprint for loot and reward, or null
import { DAILY, POWER, POWER_FROM, ROOM_MAX, ROOM_START } from "../balance/basis.mjs"
import { STASH_SLOTS } from "../balance/held.mjs"
import { addStats } from "../werte.mjs"
import { project } from "./forschung.mjs"

// stages: what you see after upgrading to this level. short: one sentence for the list
const N = (id, name, short, empty, stages) => ({ id, name, short, empty, stages })
export const ROOMS = [
    N("werkstatt", "Waffenwerkstatt", "Module herstellen, verbinden und alles zerlegen, was stört.", "Ein Tisch, ein Schraubstock, ein Vorgänger mit schlechter Handschrift.", [
        "Eine Werkbank aus zwei Türen. Drei ähnliche Teile ergeben hier mit etwas Geduld ein besseres.",
        "Der Schraubstock sitzt fest, das Licht flackert nicht mehr. Du kannst Module von Grund auf bauen.",
        "Eine Drehbank aus dem Güterbahnhof. Sie zieht Strom und lässt keine Ausreden gelten.",
        "Messuhren, Lötplatz, Schubladen mit Namen. Hier entsteht jetzt, was andere «Fundstück» nennen.",
        "Ein Arm aus Eisenmund hält still, was stillhalten muss. Er hat noch nie gefragt, wofür."
    ]),
    N("schmiede", "Schmiede", "Reparieren, heben, Waffen und Kleidung herstellen.", "Eine Feuerstelle ohne Feuer. Der Amboss dient als Türstopper.", [
        "Glut, Amboss, Wassereimer. Zum ersten Mal wird hier etwas wieder ganz.",
        "Ein Blasebalg aus Lastwagenplane. Das Eisen wird endlich so heiss, wie es im Buch steht.",
        "Der Fallhammer steht. Man hört ihn bis zur Strasse und spürt ihn bis in die Zähne.",
        "Ein Ölbad, ein Prüfstand, eine Lupe am Schwenkarm. Du nimmst fertige Stücke noch einmal auseinander und machst es besser.",
        "Der kleine Hochofen brennt mit fast weisser Flamme. Was hier hineingeht, kommt mit einem Ruf heraus."
    ]),
    N("lager", "Lagerraum", "Platz für alles, was du bestimmt noch einmal brauchst.", "Nackter Boden und eine Liste mit Dingen, die einmal hier waren.", [
        "Kisten, nach Grösse gestapelt. Man kommt an fast alles heran, ausser an das Unterste.",
        "Regale aus Leitplanken. Sie tragen mehr, als sie zugeben.",
        "Eine Laufkatze an der Decke hebt die schweren Kisten. Sie quietscht nur auf dem Rückweg.",
        "Käfige mit Schildern, ein zweiter Raum hinter der Wand. Jemand hatte ihn zugemauert, leer.",
        "Der alte Tunnel ist trocken und voller Fächer. Wer hier etwas verliert, hat es nie besessen."
    ]),
    N("kranken", "Krankenstation", "Heilen nach der Rückkehr, Arznei herstellen, umlernen.", "Eine Pritsche. Der Fleck darauf ist älter als du.", [
        "Ein sauberes Laken und kochendes Wasser. Mehr Medizin gab es hier seit Jahren nicht.",
        "Ein Schrank mit Schlüssel, eine Schale für Instrumente. Ilke hat genickt, einmal.",
        "Licht von oben, ein Tisch, den man abwaschen kann. Wer hier lange genug liegt, kann sich neu sortieren.",
        "Ein Tropf, zwei Betten, ein Gerät, das piept. Solange es piept, ist alles gut.",
        "Der Operationsraum aus Halmen, Stück für Stück getragen. Du kommst krumm hinein und gerade heraus."
    ]),
    N("handel", "Handelsstation", "Mehr Händler, mehr Ware, bessere Preise.", "Ein Platz vor dem Tor. Oda baut ihren Klapptisch auf, wenn es nicht regnet.", [
        "Ein Dach, ein Tresen, ein Haken für die Waage. Jarek hat ihn gemauert und bleibt gleich da.",
        "Zwei Standplätze und eine Bank. Ilke hat jetzt eine Ecke mit Vorhang.",
        "Rampe, Winde, Licht am Abend. Brack prüft die Winde, dann bringt er seine Kisten.",
        "Ein Kontor mit Büchern, die stimmen. Fenna hat den Tisch am Fenster verlangt und bekommen.",
        "Ein kleiner Markt unter Glas. Karren stehen bis zur Strasse, und niemand hat eine Waffe in der Hand."
    ]),
    N("forschung", "Forschungsstation", "Projekte in drei Zweigen, eines nach dem anderen.", "Eine Tafel. Darauf steht noch «Morgen weiter».", [
        "Tafel, Kreide, drei Bücher ohne Einband. Fragen hattest du schon, jetzt hast du auch einen Tisch.",
        "Ein Mikroskop mit Sprung. Der Sprung ist immer da, also zählt er nicht.",
        "Messgeräte an der Wand, und zwei davon sind sich einig.",
        "Eine Kammer, in die kein Ton dringt. Man hört das eigene Blut und denkt schneller.",
        "Das Terminal aus dem Institut läuft wieder. Es begrüsst dich mit einem Namen, der nicht deiner ist."
    ]),
    N("wasser", "Wasseraufbereitung", "Eintopf und Jod je Tag, weniger Strahlung.", "Ein Rohr, aus dem es tropft. Der Eimer darunter knackt am Zähler.", [
        "Sand, Kies, Tuch. Das Wasser ist nicht klar, aber ehrlich.",
        "Ein zweites Becken und ein Kessel. Es reicht für dich und für einen Topf auf dem Feuer.",
        "Eine Pumpe, die von selbst wieder anspringt. Beim Jod hat Ilke die Tropfen gezählt.",
        "Vier Tanks, einer davon nur zum Waschen. Du riechst nicht mehr nach der Strasse.",
        "Eine Anlage aus der Zeit davor, geputzt bis zum Typenschild. Das Wasser schmeckt nach nichts. Alle weinen ein bisschen."
    ]),
    N("generator", "Generator", "Strom für höhere Ausbaustufen, Energiezellen je Tag.", "Eine Kurbel. Die Glühbirne daneben hat aufgegeben.", [
        "Ein Traktormotor auf Holzbohlen. Er läuft mit allem, was brennt, und beschwert sich dabei.",
        "Zwei Motoren, die sich abwechseln. Die Lampen summen in derselben Tonlage, das ist Zufall.",
        "Schaltschrank, Sicherungen, ein Hebel, den nur du anfasst.",
        "Eine Turbine aus dem Stauwehr. Nachts leuchtet Posten 9, und die Wacht hat schon gefragt.",
        "Ein ruhender Kern in einem Bleimantel. Er macht kein Geräusch. Das ist das Unheimliche daran."
    ]),
    N("gewaechs", "Gewächshaus", "Stoff, Chemie und Moossalbe je Tag.", "Scherben und ein Topf mit Erde. Etwas Grünes hat es trotzdem versucht.", [
        "Autoscheiben auf einem Holzrahmen. Der Flachs wächst schief, aber er wächst.",
        "Ein Beet mehr und ein Fass Regenwasser. An der Nordwand gedeiht das gute Moos.",
        "Lampen über den Reihen. Die Pflanzen wissen nicht, dass draussen Winter ist.",
        "Rohre, Nährlösung, ein Schild «Nicht reden, sie hören zu».",
        "Ein Dschungel hinter Glas. Hedwig kommt manchmal, sagt nichts und steht eine Weile darin."
    ])
]
const ROOM_BY = {}
for (const one of ROOMS) ROOM_BY[one.id] = one
export const room = id => Object.prototype.hasOwnProperty.call(ROOM_BY, id) ? ROOM_BY[id] : null

// ---- Queries. base is always the section state.base

export const newBase = () => ({ rooms: ROOMS.reduce((out, one) => { out[one.id] = ROOM_START[one.id] || 0; return out }, {}), research: { done: [], active: null }, known: [], yield: null })
export const stageOf = (base, id) => Math.max(0, Math.min(ROOM_MAX, base.rooms[id] || 0))
export const isDone = (base, id) => base.research.done.indexOf(id) >= 0
export function perk(base, key) {
    let total = 0
    for (const id of base.research.done) { const one = project(id); if (one && one.perks && one.perks[key]) total += one.perks[key] }
    return total
}
// values of the player character from completed research
export function baseBonus(base) {
    const out = {}
    for (const id of base.research.done) { const one = project(id); if (one) addStats(out, one.stats) }
    return out
}
export const storeSize = base => STASH_SLOTS[stageOf(base, "lager")] + perk(base, "store")

// power: every level from 3 on occupies one unit
export const drawOf = (id, stage) => id === "generator" ? 0 : Math.max(0, stage - POWER_FROM + 1)
export const powerMade = base => POWER[stageOf(base, "generator")] + perk(base, "power")
export const powerUsed = base => ROOMS.reduce((n, one) => n + drawOf(one.id, stageOf(base, one.id)), 0)

// delivery of a day: { money, mats, ammo, uses } from facilities and research
export function dayYield(base) {
    const out = { money: 0, mats: {}, ammo: {}, uses: {} }
    for (const id of Object.keys(DAILY)) {
        const stage = stageOf(base, id), gives = DAILY[id]
        if (gives.money) out.money += gives.money[stage]
        for (const part of ["mats", "ammo", "uses"]) if (gives[part]) for (const what of Object.keys(gives[part])) add(out[part], what, gives[part][what][stage])
    }
    for (const id of base.research.done) {
        const one = project(id)
        if (one && one.day) for (const part of ["mats", "ammo", "uses"]) if (one.day[part]) for (const what of Object.keys(one.day[part])) add(out[part], what, one.day[part][what])
    }
    return out
}
function add(into, id, n) { if (n > 0) into[id] = (into[id] || 0) + n }
