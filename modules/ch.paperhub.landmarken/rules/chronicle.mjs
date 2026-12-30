// Chronicle: three books of six chapters each. Every chapter is a game with a fixed starting position and three goals.
//
//   { id, number, book, name, teller, story, adds, setup, players, seed, limits, goals: [{ text, have(state, seat, board), need, aim }], needs, endings }
//   teller    character who tells the story  adds     what is new in this chapter, empty if nothing
//   setup     landscape, length and switches, whatever is missing is off
//   players   the human on seat 0, then the computer opponents
//   seed      fixed start value. In "wald" and "forst" chosen so that an area can really be closed
//   goals     aim names what it is about. Only tools/landmarken/eichen.mjs needs it
//   needs     number for each of the three goals, measured with tools/landmarken/eichen.mjs
//   endings   sentence of the character at the end without a seal, with one or two and with all three
//   limits    details that differ from the ordinary game, all optional:
//     rounds      number of rounds, the pile follows from it
//     orders      false: without contracts
//     common, own number of common and own contracts
//     buildings   permitted kinds of buildings
//     works       these masterpieces instead of drawn ones, only with setup.works
//     goods       starting stock [wood, stone, food, gold], the seat compensation comes on top
//
// Goals rely only on the state, never on the history: it does not reach back to the beginning.
// The standing at the end is what counts.

import { BALANCE } from "./balance.mjs"
import { BUILDINGS, firstTurn, kindOf } from "./buildings.mjs"
import { CHARACTERS, COATS, characterById, coatById } from "./characters.mjs"
import { allRegions, createBoard } from "./board.mjs"
import { orderById } from "./orders.mjs"

export const BOOKS = [
    { id: 1, name: "Lehrjahre", text: "Du lernst das Land kennen, Schritt für Schritt." },
    { id: 2, name: "Wanderjahre", text: "Sechs Landschaften, und überall wartet jemand, der sich dort auskennt." },
    { id: 3, name: "Fürstenjahre", text: "Knappe Vorräte, starke Gegner und am Ende eine Krone." }
]

// ---- Goals ----

const measure = id => orderById(id).have
const tally = rubric => (state, seat) => state.players[seat].tally[rubric]
const owned = (state, seat) => state.tiles.filter(entry => entry.building !== null && entry.building.owner === seat)
const countKinds = ids => (state, seat) => owned(state, seat).filter(entry => ids.indexOf(entry.building.kind) >= 0).length
const won = (state, seat) => state.result !== null && state.result.winners.indexOf(seat) >= 0 ? 1 : 0
const several = (need, one, more) => need === 1 ? one : need + " " + more

function ordersDone(state, seat) { return state.orders.filter(order => order.done.indexOf(seat) >= 0).length + state.players[seat].orders.filter(order => order.done).length }

// Areas that a player has closed: the tile placed last in them belongs to that player. board.index follows the placing order.
function closedBy(state, seat, board) {
    return allRegions(board).filter(region => region.size >= BALANCE.areaMinimum && region.open === 0
        && state.tiles[Math.max.apply(null, region.cells.map(cell => board.index[cell]))].by === seat).length
}

// comparison with a character at the table: 1 if the own number is larger
function above(rival, have) {
    return (state, seat, board) => {
        const other = state.players.findIndex(player => player.character === rival)
        return other >= 0 && have(state, seat, board) > have(state, other, board) ? 1 : 0
    }
}

const goal = (text, have, aim) => ({ text: typeof text === "string" ? () => text : text, have: have, aim: aim || "" })
const winning = text => goal(text, won)
const building = id => goal("Baue " + kindOf(id).a + ".", countKinds([id]), id)

const GOALS = {
    gebaeude: goal(need => "Besitze " + need + " Gebäude.", measure("bauherr")),
    betriebe: goal("Besitze Bauernhof, Sägewerk und Steinbruch.", (state, seat) => ["hof", "saegewerk", "steinbruch"].filter(id => countKinds([id])(state, seat) > 0).length),
    punkte: goal(need => "Erreiche " + need + " Punkte.", (state, seat) => state.players[seat].points),
    routen: goal(need => "Sei an " + several(need, "einer Handelsroute", "Handelsrouten") + " beteiligt.", measure("handelsnetz")),
    laenge: goal(need => "Sei an einer Route über mindestens " + need + " Plättchen beteiligt.", measure("fernweg")),
    routenpunkte: goal(need => "Hole " + need + " Punkte mit Handelsrouten.", tally("routen")),
    wasserrouten: goal(need => "Sei an " + several(need, "einer Wasserroute", "Wasserrouten") + " beteiligt.", measure("wasserweg")),
    haefen: goal(need => "Besitze " + several(need, "einen Hafen", "Häfen") + ".", countKinds(["hafen"])),
    marktweg: goal(need => "Eine zusammenhängende Strasse verbindet " + need + " Orte, einer davon gehört dir.", measure("marktweg")),
    wald: goal(need => "Habe am Ende den grössten Einfluss in einem Wald aus mindestens " + need + " Plättchen.", measure("waldhueter")),
    gebirge: goal(need => "Habe am Ende den grössten Einfluss in einem Gebirge aus mindestens " + need + " Plättchen.", measure("bergvogt")),
    gebietspunkte: goal(need => "Hole " + need + " Punkte mit Gebieten.", tally("gebiete")),
    gebiete: goal(need => "Habe am Ende in " + several(need, "einem Gebiet", "Gebieten") + " ab " + BALANCE.areaMinimum + " Plättchen den grössten Einfluss.", measure("landvogt")),
    abschluss: goal(need => "Habe beim Schliessen " + several(need, "eines Gebiets", "Gebieten") + " den grössten Einfluss.", measure("grenzstein")),
    schliessen: goal(need => "Schliesse " + several(need, "ein Gebiet", "Gebiete") + " ab " + BALANCE.areaMinimum + " Plättchen.", closedBy),
    auftraege: goal(need => "Erfülle " + several(need, "einen Auftrag", "Aufträge") + ".", ordersDone),
    zuerst: goal(need => "Erfülle " + several(need, "einen gemeinsamen Auftrag", "gemeinsame Aufträge") + " zuerst.",
        (state, seat) => state.orders.filter(order => { const at = order.done.indexOf(seat); return at >= 0 && order.rounds[at] === order.rounds[0] }).length),
    burgen: goal(need => "Besitze " + several(need, "eine Burg", "Burgen") + ".", countKinds(["burg"])),
    staedte: goal(need => "Besitze " + several(need, "eine Stadt", "Städte") + ".", countKinds(["stadt"])),
    siedler: goal(need => "Besitze " + several(need, "ein Dorf oder eine Stadt", "Dörfer oder Städte") + ".", countKinds(["dorf", "stadt"])),
    arten: goal(need => "Besitze " + (need === BUILDINGS.length ? "alle " : "") + need + " " + (need === BUILDINGS.length ? "" : "verschiedene ") + "Arten von Gebäuden.", measure("vielfalt")),
    meisterwerk: goal(need => "Baue " + several(need, "ein Meisterwerk", "Meisterwerke") + ".", (state, seat) => state.works.filter(work => work.owner === seat).length),
    dorfplatz: goal(need => "Rund um eines deiner Dörfer oder eine deiner Städte stehen " + need + " Gebäude, auch fremde.", measure("dorfplatz")),
    muehlen: goal(need => "Hole " + need + " Punkte mit Mühlen.", tally("muehlen")),
    fruehstart: goal(need => "Baue in den ersten " + BALANCE.chapterRounds + " Runden " + need + " Gebäude.",
        (state, seat) => owned(state, seat).filter(entry => firstTurn(entry.building) < BALANCE.chapterRounds * state.players.length).length)
}

for (const id in GOALS) GOALS[id].aim = id

// ---- Chapters ----

const FARMS = ["hof", "saegewerk", "steinbruch"]
const human = { kind: "mensch" }
const rival = (character, level) => ({ kind: "computer", character: character, level: level })

export const CHAPTERS = [
    // book 1: introduces exactly one thing per chapter
    {
        id: "feld", book: 1, name: "Das erste Feld", teller: "vreni", seed: 1112,
        story: "Das Land ist leer, aber der Boden ist gut. Lege Plättchen an und baue deine ersten Betriebe. Sie liefern dir jeden Zug etwas.",
        adds: "Neu: Plättchen legen und Betriebe bauen",
        setup: { scenario: "koenigreich", length: "kurz" }, players: [human, rival("vreni", "lehrling")],
        limits: { rounds: 6, orders: false, buildings: FARMS },
        goals: [GOALS.gebaeude, GOALS.betriebe, GOALS.punkte],
        needs: [3, 3, 30],
        endings: ["Macht nichts. Mein erstes Feld war auch ganz krumm.", "Schau, es wächst. Morgen pflügen wir weiter.", "Drei Betriebe und volle Körbe. Du hast einen grünen Daumen."]
    },
    {
        id: "markt", book: 1, name: "Der Weg zum Markt", teller: "jakob", seed: 1205,
        story: "Waren wollen reisen. Verbinde zwei Orte mit einer Strasse, dann bringt der Weg Punkte. Gehört ein Ende mir, verdiene ich mit.",
        adds: "Neu: Handelsposten, Dorf und Handelsrouten",
        setup: { scenario: "koenigreich", length: "kurz" }, players: [human, rival("jakob", "lehrling")],
        limits: { rounds: 8, orders: false, buildings: FARMS.concat(["handelsposten", "dorf"]) },
        goals: [GOALS.routen, GOALS.routenpunkte, GOALS.laenge],
        needs: [2, 6, 4],
        endings: ["Mein Karren steckt noch im Schlamm. Verbinde zwei Orte, dann rollt er.", "Die ersten Waren sind unterwegs. Das riecht nach guten Geschäften.", "Überall auf der Strasse sehe ich dein Wappen. Wir sollten zusammenarbeiten."]
    },
    {
        id: "wald", book: 1, name: "Wem gehört der Wald?", teller: "wendel", seed: 1307,
        story: "Kunigunde sagt, der Wald gehöre ihr. Recht behält, wer dort den grössten Einfluss hat. Eine Burg zählt so viel wie drei Betriebe.",
        adds: "Neu: Burg, Einfluss und Gebiete",
        setup: { scenario: "forst", length: "kurz" }, players: [human, rival("kunigunde", "lehrling")],
        limits: { rounds: 10, orders: false, goods: [2, 3, 3, 3], buildings: FARMS.concat(["handelsposten", "dorf", "burg"]) },
        goals: [GOALS.burgen, GOALS.wald, GOALS.abschluss],
        needs: [1, 7, 1],
        endings: ["Der Wald wartet. Er hat Zeit, und du hast sie auch.", "Die Bäume kennen dich jetzt. Kunigunde schaut schon ganz ernst.", "Klare Grenzen, ruhiger Wald. So mag ich das."]
    },
    {
        id: "stadtrecht", book: 1, name: "Stadtrecht", teller: "konrad", seed: 1423,
        story: "Aus einem Dorf kann eine Stadt werden. Dazu kommen jetzt Aufträge. Wer einen gemeinsamen zuerst erfüllt, erhält mehr.",
        adds: "Neu: Stadt, Mühle, Hafen und Aufträge",
        setup: { scenario: "koenigreich", length: "kurz" }, players: [human, rival("konrad", "geselle")],
        limits: { rounds: 9 },
        goals: [GOALS.auftraege, GOALS.auftraege, GOALS.staedte],
        needs: [2, 3, 1],
        endings: ["Kein Haus steht am ersten Tag. Messen, sägen, neu anfangen.", "Das Fundament hält. Jetzt fehlt nur noch das Dach.", "Eine Stadt mit Toren und Türmen. Davor ziehe ich den Hut."]
    },
    {
        id: "wetter", book: 1, name: "Launen des Wetters", teller: "adelheid", seed: 1502,
        story: "Am Fluss bleibt nichts, wie es ist. Was kommt, erfährst du eine Runde früher. Nutze die Zeit.",
        adds: "Neu: Ereignisse und Wasserrouten, dazu ein zweiter Gegner",
        setup: { scenario: "fluss", length: "kurz", events: true }, players: [human, rival("adelheid", "geselle"), rival("konrad", "geselle")],
        limits: {},
        goals: [GOALS.haefen, GOALS.wasserrouten, winning("Gewinne gegen Adelheid und Konrad.")],
        needs: [1, 3, 1],
        endings: ["Regen kommt, Regen geht. Beim nächsten Mal kennst du die Wolken besser.", "Du liest das Wetter schon recht gut.", "Trockene Felder, volle Häfen. Du nimmst das Wetter, wie es kommt."]
    },
    {
        id: "meisterstueck", book: 1, name: "Das Meisterstück", teller: "kunigunde", seed: 1612,
        story: "Deine Lehrzeit ist vorbei. Zwei grosse Bauten warten, und jeden gibt es nur einmal. Ich schenke dir nichts.",
        adds: "Neu: Meisterwerke und eine längere Partie",
        setup: { scenario: "koenigreich", length: "mittel", events: true, works: true }, players: [human, rival("kunigunde", "meister")],
        limits: { works: ["universitaet", "muenze"] },
        goals: [GOALS.arten, GOALS.meisterwerk, winning("Gewinne gegen Kunigunde.")],
        needs: [7, 1, 1],
        endings: ["Heute war ich stärker. Steh auf, mein Tor bleibt offen.", "Gut gekämpft. In die Lehre musst du nicht mehr.", "Besiegt, auf meinem eigenen Land. Geh hinaus und zeig es allen."]
    },

    // book 2: six landscapes, masters everywhere
    {
        id: "gabe", book: 2, name: "Was du gut kannst", teller: "jakob", seed: 2112,
        story: "Wer wandert, braucht eine Gabe. Ich handle, Konrad baut, Vreni erntet. Finde am grossen Fluss heraus, was deine Figur am besten kann.",
        adds: "Neu: Jede Figur hat eine Gabe",
        setup: { scenario: "fluss", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("jakob", "meister")],
        limits: {},
        goals: [GOALS.haefen, GOALS.wasserrouten, goal("Hole mehr Punkte mit Handelsrouten als Jakob.", above("jakob", tally("routen")), "routenpunkte")],
        needs: [2, 5, 1],
        endings: ["Der Fluss trägt dich noch nicht. Bau dir zuerst einen Hafen.", "Du hast deine Gabe gefunden. Jetzt musst du sie nur noch üben.", "Du handelst besser als ich. Das erzähle ich bestimmt niemandem."]
    },
    {
        id: "pass", book: 2, name: "Der hohe Pass", teller: "kunigunde", seed: 2203,
        story: "Hier oben zählt jeder Stein. Wer den Pass hält, hält das Land. Meine Burgen sind schon geplant. Und deine?",
        adds: "",
        setup: { scenario: "alpen", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("kunigunde", "meister")],
        limits: {},
        goals: [GOALS.gebirge, GOALS.burgen, goal("Hole mehr Punkte mit Gebieten als Kunigunde.", above("kunigunde", tally("gebiete")), "gebietspunkte")],
        needs: [3, 2, 1],
        endings: ["Der Berg hat dich abgeschüttelt. Komm wieder, er läuft nicht weg.", "Du stehst fest auf dem Fels. Das können nicht viele.", "Der Pass gehört dir. Ich verneige mich, aber nur kurz."]
    },
    {
        id: "leuchtturm", book: 2, name: "Ein Licht im Sturm", teller: "adelheid", seed: 2303,
        story: "Jede Nacht suchen Schiffe den Weg nach Hause. Ein Leuchtturm würde ihnen helfen. Baue ihn, bevor es jemand anderes tut.",
        adds: "",
        setup: { scenario: "kueste", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("adelheid", "meister"), rival("jakob", "meister")],
        limits: { works: ["leuchtturm", "zehntscheune", "universitaet"] },
        goals: [GOALS.auftraege, building("leuchtturm"), winning("Gewinne gegen Adelheid und Jakob.")],
        needs: [4, 1, 1],
        endings: ["Die Nacht war dunkel. Die Schiffe warten auf dich.", "Ein erstes Licht brennt. Die Fischer winken dir zu.", "Dein Licht reicht bis zum Horizont. Heute schlafen alle ruhig."]
    },
    {
        id: "inseln", book: 2, name: "Zwischen den Inseln", teller: "vreni", seed: 2408,
        story: "Auf den Inseln ist kein Platz zu verschenken. Rücke deine Häuser zusammen, dann hilft jeder jedem. So machen wir das hier.",
        adds: "",
        setup: { scenario: "inseln", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("vreni", "meister"), rival("adelheid", "meister")],
        limits: {},
        goals: [GOALS.staedte, GOALS.dorfplatz, winning("Gewinne gegen Vreni und Adelheid.")],
        needs: [1, 6, 1],
        endings: ["Die Flut hat deine Pläne geholt. Morgen ist wieder Ebbe.", "Auf deiner Insel riecht es schon nach frischem Brot.", "So viele Häuser auf so wenig Land. Ich komme gern zu Besuch."]
    },
    {
        id: "salz", book: 2, name: "Die Salzstrasse", teller: "jakob", seed: 2504,
        story: "Salz ist weit gereist und darum teuer. Lange Wege bringen hier besonders viel. Warte also, bevor du zwei Orte verbindest.",
        adds: "",
        setup: { scenario: "salz", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("jakob", "meister"), rival("konrad", "meister")],
        limits: {},
        goals: [GOALS.laenge, GOALS.marktweg, goal("Hole mehr Punkte mit Handelsrouten als Jakob.", above("jakob", tally("routen")), "routenpunkte")],
        needs: [5, 16, 1],
        endings: ["Dein Salz ist nass geworden. Das passiert auch grossen Händlern.", "Die Wagen rollen. Noch ein Stück weiter, dann lohnt es sich richtig.", "Du hast den längsten Atem auf der ganzen Strasse."]
    },
    {
        id: "forst", book: 2, name: "Im dunklen Forst", teller: "wendel", seed: 2610,
        story: "Der Wald hat keine Grenze, bis jemand sie zieht. Schliesse ihn, auch wenn er dir nicht gehört. Wer Ordnung schafft, wird belohnt.",
        adds: "",
        setup: { scenario: "forst", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("wendel", "meister"), rival("vreni", "meister")],
        limits: {},
        goals: [GOALS.wald, GOALS.schliessen, winning("Gewinne gegen Wendel und Vreni.")],
        needs: [4, 1, 1],
        endings: ["Du hast dich verlaufen. Folge beim nächsten Mal den Eulen.", "Die ersten Grenzsteine stehen. Der Wald atmet auf.", "Du kennst den Forst so gut wie ich. Pass gut auf ihn auf."]
    },

    // book 3: scarce stocks and princes
    {
        id: "speicher", book: 3, name: "Leere Speicher", teller: "vreni", seed: 3105,
        story: "Der Winter war hart, die Speicher sind leer. Fang klein an und verschwende nichts. Ein Hof zur rechten Zeit rettet das ganze Jahr.",
        adds: "Fast leere Speicher, und niemand hat eine Gabe",
        setup: { scenario: "fluss", length: "mittel", events: true, works: true }, players: [human, rival("vreni", "fuerst")],
        limits: { goods: [0, 0, 2, 0] },
        goals: [GOALS.fruehstart, GOALS.muehlen, winning("Gewinne gegen Vreni.")],
        needs: [3, 20, 1],
        endings: ["Ein karges Jahr. Ich gebe dir Saatgut für das nächste.", "Niemand muss hungern. Das ist mehr, als viele schaffen.", "Aus fast nichts hast du alles gemacht. Meine Mühle steht dir offen."]
    },
    {
        id: "frieden", book: 3, name: "Der Burgfrieden", teller: "kunigunde", seed: 314,
        story: "Der König hat Frieden befohlen, niemand darf Burgen bauen. Das Land will trotzdem geführt sein. Zeig mir, wie das ohne Mauern geht.",
        adds: "In diesem Kapitel gibt es keine Burgen",
        setup: { scenario: "alpen", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("kunigunde", "fuerst"), rival("wendel", "meister")],
        limits: { buildings: BUILDINGS.map(kind => kind.id).filter(id => id !== "burg"), works: ["jagdschloss", "rathaus", "muenze"] },
        goals: [GOALS.gebiete, GOALS.gebietspunkte, winning("Gewinne gegen Kunigunde und Wendel.")],
        needs: [3, 30, 1],
        endings: ["Ohne Mauern ist es schwer. Ich weiss, wovon ich rede.", "Die Leute hören auf dich, ganz ohne Zugbrücke.", "Kein Schwert, keine Mauer, und doch gehört dir das Land. Beeindruckend."]
    },
    {
        id: "boten", book: 3, name: "Fünf Boten", teller: "adelheid", seed: 3301,
        story: "Fünf Boten bringen fünf Aufträge, und alle hören zu. Hier zählt nicht, wer viel baut. Hier zählt, wer zuerst fertig ist.",
        adds: "Fünf gemeinsame Aufträge, keine eigenen",
        setup: { scenario: "inseln", length: "kurz", events: true, works: true }, players: [human, rival("adelheid", "fuerst"), rival("wendel", "fuerst")],
        limits: { common: 5, own: 0 },
        goals: [GOALS.auftraege, GOALS.zuerst, winning("Gewinne gegen Adelheid und Wendel.")],
        needs: [4, 3, 1],
        endings: ["Die Boten sind weitergeritten. Sie kommen wieder.", "Zwei Boten haben gelächelt. Einer hat sogar geklatscht.", "Kaum ausgesprochen, schon erledigt. Dich schicke ich zum König."]
    },
    {
        id: "messe", book: 3, name: "Die grosse Messe", teller: "jakob", seed: 3407,
        story: "Einmal im Leben eine Messehalle, davon träumt jeder Händler. Leider habe ich genau denselben Traum. Wir fangen beide mit leeren Taschen an.",
        adds: "",
        setup: { scenario: "salz", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("jakob", "fuerst")],
        limits: { goods: [1, 0, 2, 0], works: ["messe", "dom"] },
        goals: [GOALS.routenpunkte, building("messe"), winning("Gewinne gegen Jakob.")],
        needs: [35, 1, 1],
        endings: ["Leere Taschen, müde Füsse. Morgen ist wieder Markt.", "Man kennt deinen Namen auf der Messe. Das ist bares Gold.", "Die Halle ist voll, und alle kommen zu dir. Sogar ich."]
    },
    {
        id: "rat", book: 3, name: "Der grosse Rat", teller: "konrad", seed: 3505,
        story: "Vier Häuser sitzen an einem Tisch, und alle reden vom Bauen. Reden ist billig, sage ich immer. Lass deine Städte sprechen.",
        adds: "",
        setup: { scenario: "forst", length: "mittel", events: true, works: true, gifts: true }, players: [human, rival("konrad", "fuerst"), rival("wendel", "meister"), rival("adelheid", "meister")],
        limits: {},
        goals: [GOALS.siedler, GOALS.staedte, winning("Gewinne gegen alle drei.")],
        needs: [2, 2, 1],
        endings: ["Der Rat hat geredet, und du hast zugehört. Auch das ist ein Anfang.", "Dein Wort hat Gewicht am Tisch. Sie rücken schon zusammen.", "Alle Pläne liegen auf dem Tisch, und deiner liegt zuoberst."]
    },
    {
        id: "krone", book: 3, name: "Die Krone", teller: "kunigunde", seed: 3601,
        story: "Der alte König sucht jemanden, der das ganze Land versteht. Felder, Wege, Wälder, Städte. Du hast alles gesehen. Zeig es uns ein letztes Mal.",
        adds: "Eine lange Partie gegen zwei Fürsten",
        setup: { scenario: "koenigreich", length: "lang", events: true, works: true, gifts: true }, players: [human, rival("kunigunde", "fuerst"), rival("konrad", "fuerst")],
        limits: {},
        goals: [GOALS.arten, GOALS.meisterwerk, winning("Gewinne die Krone.")],
        needs: [8, 2, 1],
        endings: ["Die Krone kann warten. Wir anderen warten gern mit.", "Der König nickt dir zu. Er hat noch lange nicht alles gesehen.", "Die Krone sitzt. Und das erste Feld, das du gelegt hast, blüht noch immer."]
    }
]

CHAPTERS.forEach((chapter, at) => {
    chapter.number = at + 1
    chapter.goals = chapter.goals.map((entry, n) => ({ get text() { return entry.text(chapter.needs[n]) }, have: entry.have, aim: entry.aim, get need() { return chapter.needs[n] } }))
})

export function chapterById(id) { return typeof id === "string" && CHAPTERS.find(chapter => chapter.id === id) || null }

// "Chapter 2: The Road to the Market"
export function chapterTitle(id) { const chapter = chapterById(id); return chapter ? "Kapitel " + chapter.number + ": " + chapter.name : "" }

export function limitsOf(setup) { const chapter = chapterById(setup.chapter); return chapter && chapter.limits || {} }

const SWITCHES = ["events", "works", "gifts"]

// Whether a game really plays this chapter: same landscape, length, switches and seats
export function suitsChapter(chapter, setup, players) {
    return chapter !== null && setup.scenario === chapter.setup.scenario && setup.length === chapter.setup.length && SWITCHES.every(key => setup[key] === !!chapter.setup[key])
        && players.length === chapter.players.length && players.every((player, seat) => {
            const seated = chapter.players[seat]
            return player.kind === seated.kind && (!seated.character || player.character === seated.character)
        })
}

// Advice is recorded everywhere except in the "Years of training".
export function notesAdvice(setup) { const chapter = chapterById(setup.chapter); return !chapter || chapter.book !== 1 }

// ---- Game of a chapter ----

// Seats for newGame: the human first, then the opponents [{ character, level }]. person: { name, coat, character }, all optional.
// The opponents keep their character, the human their coat of arms. Whatever would be double gives way to the first free one.
export function tableOf(person, rivals) {
    const wish = person || {}, figures = rivals.map(one => one.character), isFree = id => figures.indexOf(id) < 0
    const coats = [coatById(wish.coat) ? wish.coat : COATS[0].id].concat(figures.map(id => characterById(id).coat)), twin = coats.indexOf(coats[0], 1)
    if (twin > 0) coats[twin] = COATS.find(coat => coats.indexOf(coat.id) < 0).id
    return [{
        name: wish.name || "", coat: coats[0], kind: "mensch", level: null,
        character: characterById(wish.character) && isFree(wish.character) ? wish.character : CHARACTERS.find(one => isFree(one.id)).id
    }].concat(rivals.map((one, at) => ({ name: characterById(one.character).name.split(" ").pop(), coat: coats[at + 1], kind: "computer", character: one.character, level: one.level })))
}

// input for newGame: { setup, players, seed } or null
export function chapterGame(id, person) {
    const chapter = chapterById(id)
    if (!chapter) return null
    const setup = { scenario: chapter.setup.scenario, length: chapter.setup.length }
    for (const key of SWITCHES) setup[key] = !!chapter.setup[key]
    setup.chapter = id
    setup.day = null
    return { setup: setup, players: tableOf(person, chapter.players.slice(1)), seed: chapter.seed }
}

// state of the three goals for the human on seat 0: [{ text, have, need, done }], empty in other games
export function goalsOf(state, board) {
    const chapter = chapterById(state.setup.chapter)
    if (!chapter || !chapter.goals) return []
    const map = board || createBoard(state.tiles)
    return chapter.goals.map(entry => {
        const have = entry.have(state, 0, map), need = entry.need
        return { text: entry.text, have: Math.min(have, need), need: need, done: have >= need }
    })
}

// ---- Progress ----

// seals of a chapter: [bool ×3]
export function sealsOf(shelf, id) {
    const entry = Object.prototype.hasOwnProperty.call(shelf.chronicle, id) ? shelf.chronicle[id] : null
    return entry ? entry.seals : [false, false, false]
}

// A chapter opens with the first seal of the previous one and stays open.
export function isOpen(shelf, id) {
    const at = CHAPTERS.findIndex(chapter => chapter.id === id), has = chapter => sealsOf(shelf, chapter.id).indexOf(true) >= 0
    return at === 0 || at > 0 && (has(CHAPTERS[at - 1]) || has(CHAPTERS[at]))
}

// What tempts next: { chapter: id, text } or null if all seals are there.
// First the newest open chapter without a seal, then the first missing seal.
export function nextGoal(shelf) {
    const fresh = CHAPTERS.find(chapter => isOpen(shelf, chapter.id) && sealsOf(shelf, chapter.id).indexOf(true) < 0)
    const chapter = fresh || CHAPTERS.find(one => isOpen(shelf, one.id) && sealsOf(shelf, one.id).indexOf(false) >= 0)
    return chapter ? { chapter: chapter.id, text: chapter.goals[sealsOf(shelf, chapter.id).indexOf(false)].text } : null
}

// Sentence of the character at the end. seals: the goals of this game as [bool ×3]
export function closing(id, seals) {
    const chapter = chapterById(id), count = seals.filter(seal => seal).length
    return chapter ? chapter.endings[count === 0 ? 0 : count < seals.length ? 1 : 2] : ""
}
