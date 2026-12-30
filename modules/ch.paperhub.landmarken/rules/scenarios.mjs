// Scenarios as data. Another one needs an entry here and a weight column in tiles.mjs.
//
// column   column in weight
// start    starting tiles: [id, x, y, rotation]
// rule     special rule: text for display, plus, with numbers from balance.mjs
//            cheaper: { gebäude: [h, s, n, g] }   discount
//            points: { gebäude: zahl }            extra points on building
//            route: { from, points }              extra points per route from from tiles on
//            close: { F: zahl, B: zahl }          points for closing instead of areaClose
// without  events that do not occur here

import { BALANCE } from "./balance.mjs"
import { goodsText, pointsText } from "./words.mjs"

const N = BALANCE.scenarios

export const SCENARIOS = [
    {
        id: "koenigreich", name: "Mittelalterliches Königreich", column: 0,
        text: "Felder, Wälder und Strassen halten sich die Waage. Ideal für die erste Partie.",
        start: [["marktplatz", 7, 7, 0], ["landstrasse", 8, 7, 1], ["dorfende", 7, 6, 2], ["waldbogen", 6, 7, 0], ["steinbruecke", 7, 8, 1], ["waldfluss", 6, 8, 1]],
        rule: { text: "" }, without: []
    },
    {
        id: "fluss", name: "Flusslandschaft", column: 1,
        text: "Breite Flüsse durchziehen das Land. Häfen und Mühlen haben viel Platz.",
        start: [["steinbruecke", 7, 7, 0], ["flusslauf", 7, 6, 0], ["flussbogen", 7, 8, 0], ["flusslaende", 8, 8, 1], ["strassenkurve", 8, 7, 3], ["dorfende", 6, 7, 1]],
        rule: { get text() { return "Jede Mühle bringt " + pointsText(N.fluss.points.muehle) + " mehr." }, get points() { return N.fluss.points } }, without: ["pilger"]
    },
    {
        id: "alpen", name: "Alpenregion", column: 2,
        text: "Hohe Berge und schmale Pässe prägen die Karte. Stein ist reichlich da, Nahrung ist knapp.",
        start: [["passstrasse", 7, 7, 0], ["bergkessel", 8, 7, 1], ["bergwerk", 6, 7, 0], ["dorfbogen", 7, 6, 1], ["bergstrasse", 7, 8, 0], ["felsenweg", 8, 8, 3]],
        rule: { get text() { return "Burgen kosten " + goodsText(N.alpen.cheaper.burg) + " weniger." }, get cheaper() { return N.alpen.cheaper } }, without: []
    },
    {
        id: "kueste", name: "Nordische Küste", column: 3,
        text: "Wälder und Fjorde liegen an einer rauen See. Wer Häfen baut, kommt weit herum.",
        start: [["hafenweg", 7, 7, 0], ["offenersee", 7, 6, 0], ["seebucht", 6, 6, 0], ["waldecke", 6, 7, 2], ["fjord", 8, 6, 3], ["strassenkurve", 7, 8, 0]],
        rule: { get text() { return "Jeder Hafen bringt " + pointsText(N.kueste.points.hafen) + " mehr." }, get points() { return N.kueste.points } }, without: []
    },
    {
        id: "inseln", name: "Inselwelt", column: 4,
        text: "Kleine Inseln liegen verstreut im Meer. Schiffe verbinden, was Strassen nicht erreichen.",
        start: [["seebruecke", 7, 7, 0], ["dorfende", 8, 7, 3], ["hafenweg", 6, 7, 3], ["offenersee", 7, 6, 0], ["ankerbucht", 7, 8, 0], ["seebucht", 8, 6, 3]],
        rule: { get text() { return "Dörfer und Städte bringen " + pointsText(N.inseln.points.dorf) + " mehr." }, get points() { return N.inseln.points } }, without: ["flut", "fund", "pilger"]
    },
    {
        id: "salz", name: "Salzstrasse", column: 5,
        text: "Eine alte Handelsstrasse führt durch das Land, überall zweigen Wege ab. Wer sie verlängert, verdient mehr.",
        start: [["felsenweg", 7, 7, 1], ["gabelung", 6, 7, 3], ["landstrasse", 5, 7, 1], ["forststrasse", 8, 7, 3], ["landstrasse", 9, 7, 1], ["bergecke", 7, 8, 0], ["waldecke", 8, 6, 1], ["dorfende", 6, 8, 2]],
        rule: { get text() { return "Routen ab " + N.salz.route.from + " Plättchen bringen " + pointsText(N.salz.route.points) + " mehr." }, get route() { return N.salz.route } }, without: []
    },
    {
        id: "forst", name: "Dunkler Forst", column: 6,
        text: "Tiefe Wälder bedecken das Land, Wege sind selten. Wer Grenzen zieht, wird belohnt.",
        start: [["tiefwald", 7, 7, 0], ["waldbucht", 8, 7, 2], ["waldbogen", 6, 7, 3], ["holzweg", 7, 6, 0], ["dorfende", 5, 7, 1], ["bergwald", 8, 6, 0], ["waldrand", 7, 8, 0]],
        rule: { get text() { return "Wer einen Wald schliesst, erhält " + pointsText(N.forst.close.F) + " statt " + BALANCE.areaClose + "." }, get close() { return N.forst.close } }, without: []
    }
]

export function scenarioById(id) { return SCENARIOS.find(scenario => scenario.id === id) || null }

export function ruleOf(state) { return scenarioById(state.setup.scenario).rule }
