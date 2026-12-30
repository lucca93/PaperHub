// What the pages outside the running game say in common: names of games, scope, results.
// setup is everywhere the set-up of a game or a finished game from storage. Both name scenario, length, chapter and day.

import { BALANCE, LENGTHS } from "../rules/balance.mjs"
import { levelById } from "../rules/characters.mjs"
import { CHAPTERS, chapterById, chapterTitle, limitsOf, sealsOf } from "../rules/chronicle.mjs"
import { dayTitle } from "../rules/daily.mjs"
import { scenarioById } from "../rules/scenarios.mjs"
import { listText, pointsText } from "../rules/words.mjs"

export function dateOf(day) { return dayTitle(day).split(", ")[1] }                 // "28 December 2026"
export function titleOf(setup) { return setup.chapter ? chapterTitle(setup.chapter) : setup.day ? "Karte vom " + dateOf(setup.day) : scenarioById(setup.scenario).name }
export function lengthName(id) { return LENGTHS.find(length => length.id === id).name }
export function roundsOf(setup) { return limitsOf(setup).rounds || BALANCE.rounds[setup.length] }

// "With events and gifts"
export function extrasText(setup) {
    const words = [["events", "Ereignissen", "Ereignisse"], ["works", "Meisterwerken", "Meisterwerke"], ["gifts", "Gaben", "Gaben"]], on = words.filter(one => setup[one[0]])
    return on.length ? "Mit " + listText(on.map(one => one[1])) : "Ohne " + listText(words.map(one => one[2]))
}
// Special rule of the landscape as a full sentence, otherwise "". If it only affects buildings that the chapter forbids, the ban is given instead.
export function ruleText(setup) {
    const rule = scenarioById(setup.scenario).rule, allowed = limitsOf(setup).buildings, about = Object.keys(rule.cheaper || rule.points || {})
    if (allowed && about.length && about.every(id => allowed.indexOf(id) < 0)) return chapterById(setup.chapter).adds + "."
    return rule.text ? "Sonderregel: " + rule.text : ""
}
// What is new in a chapter, followed by the special rule
export function chapterNote(chapter, display = value => value) {
    return [chapter.adds ? chapter.adds + "." : "", ruleText({ scenario: chapter.setup.scenario, chapter: chapter.id })]
        .filter((text, at, all) => text !== "" && all.indexOf(text) === at).map(display).join(" ")
}
export function levelName(player) { return player.level ? levelById(player.level).name : "Mensch" }
export function namesText(players) { return listText(players.map(player => player.name)) }

// A number stays with the noun it counts ("2 points") and with the number it is traded against ("2 for 1"), otherwise with the word before ("at most 16").
export function tied(text) { return text.replace(/(\d) gegen (?=\d)/g, "$1\u00a0gegen\u00a0").replace(/(\d) (?=[A-ZÄÖÜ])/g, "$1\u00a0").replace(/ (?=\d+(?![\d\u00a0]))/g, "\u00a0") }

// Who won a finished game. If all are level, nobody wins. record: { players, winners }, see save.mjs
export function outcomeText(record) {
    const names = record.winners.map(seat => record.players[seat].name)
    return names.length === record.players.length ? "Unentschieden" : listText(names) + (names.length > 1 ? " gewinnen" : " gewinnt")
}

// What broke the tie on equal points, otherwise "". Order as in standings, see engine.mjs
export function edgeText(record) {
    const best = record.players[record.winners[0]], even = record.players.filter((player, seat) => record.winners.indexOf(seat) < 0 && player.points === best.points), same = even.filter(player => player.buildings === best.buildings).length
    return !even.length ? "" : "Gleich viele Punkte, aber mehr " + (!same ? "Gebäude" : same === even.length ? "übrige Rohstoffe" : "Gebäude oder Rohstoffe")
}

// result of an attempt at the Map of the Day
export function tryText(one) { return pointsText(one.points) + (one.won ? ", gewonnen" : ", verloren") + (one.advised ? ", mit Rat" : "") }

// Never played yet: the table then welcomes new players.
export function isBare(shelf) { return shelf.games.length === 0 && shelf.finished.length === 0 && Object.keys(shelf.chronicle).length === 0 && Object.keys(shelf.days).length === 0 }

export const SEALS = CHAPTERS.length * 3
export function sealCount(shelf) { return CHAPTERS.reduce((sum, chapter) => sum + sealsOf(shelf, chapter.id).filter(seal => seal).length, 0) }

// Points that only the final scoring brought, per seat. Empty while the game is running.
export function lateOf(match) {
    if (match.phase !== "ende" || !match.log.length) return []
    const items = match.log[match.log.length - 1].items, at = items.findIndex(item => item.kind === "ende")
    return match.players.map((player, seat) => at < 0 ? 0 : items.slice(at).filter(item => item.player === seat && item.points && item.rubric !== "auftraege").reduce((sum, item) => sum + item.points, 0))
}
