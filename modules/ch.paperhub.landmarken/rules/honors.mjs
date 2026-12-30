// Badges of honour. They apply to everyone on this tablet and are only checked when a game is finished, see save.mjs.
//
//   { id, name, text, medal, need, count(shelf) }              collected over many games, counted from storage
//   { id, name, text, medal, check(record, state, shelf) }     achievement in a single game
//
// Achievements only apply in games that also count for best scores: free games and the first attempt
// at the Map of the Day, without advice. record is the finished game entry, state the finished game, shelf the storage including this game.
// medal: image art/schmuck/medaille-<medal>.svg. The numbers are in balance.mjs under honors.

import { BALANCE } from "./balance.mjs"
import { BUILDINGS } from "./buildings.mjs"
import { CHARACTERS } from "./characters.mjs"
import { SCENARIOS } from "./scenarios.mjs"
import { WORKS } from "./works.mjs"
import { createBoard } from "./board.mjs"
import { orderById } from "./orders.mjs"
import { BOOKS, CHAPTERS, sealsOf } from "./chronicle.mjs"
import { weekdayOf } from "./daily.mjs"

const N = BALANCE.honors

// ---- Counting in storage ----

const withSeal = (shelf, book) => CHAPTERS.filter(chapter => chapter.book === book && sealsOf(shelf, chapter.id).indexOf(true) >= 0).length
const chaptersIn = book => CHAPTERS.filter(chapter => chapter.book === book).length
const positive = numbers => Object.keys(numbers).filter(key => numbers[key] > 0).length
const winsIn = entries => Object.keys(entries).filter(key => entries[key].won > 0).length
const bookText = book => "Erhalte in jedem Kapitel des Buches «" + BOOKS[book - 1].name + "» ein Siegel."

// ---- Achievements of a game ----

const humans = record => record.players.map((player, seat) => seat).filter(seat => record.players[seat].kind === "mensch")
const buildings = (state, seat, id) => state.tiles.filter(entry => entry.building !== null && entry.building.owner === seat && entry.building.kind === id).length
const reached = (id, need) => (record, state) => { const board = createBoard(state.tiles); return humans(record).some(seat => orderById(id).have(state, seat, board) >= need()) }

const isStrong = player => player.level === "meister" || player.level === "fuerst"

// seat of the only human if they won against at least one master or prince, otherwise -1
function champion(record) {
    const seats = humans(record)
    return seats.length === 1 && record.players.some(isStrong) && record.winners.indexOf(seats[0]) >= 0 ? seats[0] : -1
}
const winsWithout = ids => (record, state) => { const seat = champion(record); return seat >= 0 && ids.every(id => buildings(state, seat, id) === 0) }

export const HONORS = [
    { id: "fuerst", medal: "krone", name: "Fürstlich", text: "Besiege allein einen Fürsten.", need: 1, count: shelf => Math.min(1, shelf.stats.levels.fuerst.won) },
    { id: "fuerstenjahre", medal: "krone", name: "Am Hof", text: bookText(3), need: chaptersIn(3), count: shelf => withSeal(shelf, 3) },
    { id: "landschaften", medal: "karte", name: "Weit gereist", text: "Beende in jeder der " + SCENARIOS.length + " Landschaften eine Partie.", need: SCENARIOS.length, count: shelf => positive(shelf.stats.scenarios) },
    { id: "tage", medal: "karte", name: "Kartensammlung", get text() { return "Spiele " + N.days + " verschiedene Karten des Tages." }, get need() { return N.days }, count: shelf => Object.keys(shelf.days).length },
    { id: "burgen", medal: "burg", name: "Burgenkranz", get text() { return "Besitze am Ende einer Partie " + N.castles + " Burgen." }, check: reached("burgherr", () => N.castles) },
    { id: "ohneburg", medal: "burg", name: "Offene Tore", text: "Gewinne allein gegen Meister oder Fürsten, ohne eine einzige Burg.", check: winsWithout(["burg"]) },
    { id: "fernweg", medal: "handel", name: "Seidenstrasse", get text() { return "Sei an einer Handelsroute über " + N.route + " Plättchen beteiligt." }, check: reached("fernweg", () => N.route) },
    { id: "ohnehandel", medal: "handel", name: "Aus eigener Kraft", text: "Gewinne allein gegen Meister oder Fürsten, ohne Handelsposten und ohne Hafen.", check: winsWithout(["handelsposten", "hafen"]) },
    { id: "grosserwald", medal: "natur", name: "Tausend Bäume", get text() { return "Habe am Ende den grössten Einfluss in einem Wald aus " + N.forest + " Plättchen." }, check: reached("waldhueter", () => N.forest) },
    { id: "muehlen", medal: "natur", name: "Goldenes Korn", get text() { return "Hole in einer Partie " + N.mills + " Punkte mit Mühlen." }, check: record => humans(record).some(seat => record.players[seat].tally.muehlen >= N.mills) },
    { id: "vielfalt", medal: "stadt", name: "Von allem etwas", text: "Besitze am Ende einer Partie alle " + BUILDINGS.length + " Arten von Gebäuden.", check: reached("vielfalt", () => BUILDINGS.length) },
    { id: "dorfleben", medal: "stadt", name: "Dorfleben", get text() { return "Gewinne allein gegen Meister oder Fürsten, mit " + N.villages + " Dörfern und ohne Stadt." },
      check: (record, state) => { const seat = champion(record); return seat >= 0 && buildings(state, seat, "dorf") >= N.villages && buildings(state, seat, "stadt") === 0 } },
    { id: "lehrjahre", medal: "buch", name: "Ausgelernt", text: bookText(1), need: chaptersIn(1), count: shelf => withSeal(shelf, 1) },
    { id: "wanderjahre", medal: "buch", name: "Weit gewandert", text: bookText(2), need: chaptersIn(2), count: shelf => withSeal(shelf, 2) },
    { id: "laengen", medal: "zeit", name: "Kurz und lang", text: "Gewinne eine kurze, eine mittlere und eine lange Partie.", need: 3, count: shelf => winsIn(shelf.stats.lengths) },
    { id: "wochentage", medal: "zeit", name: "Eine ganze Woche", text: "Gewinne an jedem Wochentag einmal die Karte des Tages, ohne Rat und in beliebiger Folge.", need: 7,
      count: shelf => [0, 1, 2, 3, 4, 5, 6].filter(weekday => Object.keys(shelf.days).some(key => { const best = shelf.days[key].best; return best.won && !best.advised && weekdayOf(key) === weekday })).length },
    { id: "figuren", medal: "figuren", name: "Sechs Gesichter", text: "Gewinne mit jeder der " + CHARACTERS.length + " Figuren.", need: CHARACTERS.length, count: shelf => winsIn(shelf.stats.characters) },
    { id: "tafel", medal: "figuren", name: "Volle Tafel", text: "Gewinne allein gegen drei Meister oder Fürsten.", check: record => champion(record) >= 0 && record.players.filter(isStrong).length === 3 },
    { id: "meisterwerke", medal: "werk", name: "Neun Wunder", text: "Baue jedes der " + WORKS.length + " Meisterwerke einmal.", need: WORKS.length, count: shelf => positive(shelf.stats.works) },
    { id: "doppelwerk", medal: "werk", name: "Zwei auf einen Streich", get text() { return "Baue in einer Partie " + N.works + " Meisterwerke." }, check: record => humans(record).some(seat => record.works.filter(work => work.owner === seat).length >= N.works) },
    { id: "landmarken", medal: "landmarke", name: "Alte Steine", get text() { return "Baue in einer Partie auf " + N.landmarks + " Landmarken das passende Gebäude." }, check: reached("schutzherr", () => N.landmarks) },
    { id: "auftraege", medal: "landmarke", name: "Alles erledigt", text: "Erfülle in einer Partie alle gemeinsamen und alle eigenen Aufträge.",
      check: (record, state) => humans(record).some(seat => state.orders.length > 0 && state.orders.every(order => order.done.indexOf(seat) >= 0) && state.players[seat].orders.every(order => order.done)) },
    { id: "punkte", medal: "stern", name: "Glanzpartie", get text() { return "Erreiche in einer kurzen Partie " + N.points.kurz + " Punkte, in einer mittleren " + N.points.mittel + " oder in einer langen " + N.points.lang + "." },
      check: record => humans(record).some(seat => record.players[seat].points >= N.points[record.length]) },
    { id: "siegel", medal: "stern", name: "Alle Siegel", text: "Erhalte alle " + CHAPTERS.length * 3 + " Siegel der Chronik.", need: CHAPTERS.length * 3,
      count: shelf => CHAPTERS.reduce((sum, chapter) => sum + sealsOf(shelf, chapter.id).filter(seal => seal).length, 0) }
]

export function honorById(id) { return typeof id === "string" && HONORS.find(honor => honor.id === id) || null }

// Badges of honour newly added with this finished game: [id]. ranked: the game counts for best scores.
export function freshHonors(record, state, shelf, ranked) {
    return HONORS.filter(honor => !Object.prototype.hasOwnProperty.call(shelf.honors, honor.id)
        && (honor.count ? honor.count(shelf) >= honor.need : ranked && honor.check(record, state, shelf))).map(honor => honor.id)
}

// All for display: at is the time of the award or null, have and need show the way there.
export function honorsFor(shelf) {
    return HONORS.map(honor => {
        const at = Object.prototype.hasOwnProperty.call(shelf.honors, honor.id) ? shelf.honors[honor.id] : null, need = honor.need || 1
        return { id: honor.id, name: honor.name, text: honor.text, medal: honor.medal, at: at, have: at !== null ? need : honor.count ? Math.min(need, honor.count(shelf)) : 0, need: need }
    })
}
