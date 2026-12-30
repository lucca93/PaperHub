// Hints: short sentences that appear exactly once at the right moment.
//
// The interface asks at the start of the own turn and again after placing. If one already appeared at the start,
// after placing only what concerns building right now follows (now). It remembers what was seen in prefs.seen.
//
//   { id, phase, urgent, now, when(state, seat, facts), text(state, seat, facts, found) }      in the order of their importance
//   when returns something truthy when the moment has come. text receives it as found.
//   facts calculates expensive things only on request and only once.
//   What is not urgent (urgent) waits until building or the bank is explained. Otherwise these two would come too late.

import { BALANCE } from "./balance.mjs"
import { costOf, kindOf } from "./buildings.mjs"
import { eventById } from "./events.mjs"
import { areaGains, createBoard, freshRoutes, frontier, placementsOf, put, regionsAt, take } from "./board.mjs"
import { bankTerms, buildOptions, closePoints, income, progress, roundsLeft, routeBoost, storeLimitOf, whyNotHold } from "./engine.mjs"
import { limitsOf } from "./chronicle.mjs"
import { pointsText } from "./words.mjs"

// An area that is closing: { kind: "F" | "B", leads: bool }, or null if someone else would gain more from it than the player to move
function closing(state, seat, board, region) {
    const gains = areaGains(board, region, state.players.length, false), sums = state.players.map((_, who) => who === seat ? closePoints(state, region.kind) : 0)
    for (const gain of gains) sums[gain.player] += gain.points
    return sums.some(sum => sum > sums[seat]) ? null : { kind: region.kind, leads: gains.some(gain => gain.player === seat) }
}

// What the open tiles could bring about on the map: { route: bool, area: as in closing }
function outlook(state, seat) {
    const board = createBoard(state.tiles), free = frontier(board), boost = routeBoost(state), found = { route: false, area: null }
    for (const tile of state.display.concat(state.players[seat].hold)) {
        if (tile === null) continue
        for (const spot of placementsOf(board, tile, free)) for (const rot of spot.rots) {
            put(board, spot.cell, tile, rot)
            if (!found.route) found.route = freshRoutes(board, spot.cell, state.routes, boost).some(route => route.gains.some(gain => gain.player === seat))
            if (!found.area) for (const region of regionsAt(board, spot.cell)) if (region.open === 0 && region.size >= BALANCE.areaMinimum) found.area = found.area || closing(state, seat, board, region)
            take(board, spot.cell)
            if (found.route && found.area) return found
        }
    }
    return found
}

function createFacts(state, seat) {
    let seen = null, options = null
    return {
        outlook() { return seen || (seen = outlook(state, seat)) },
        options() { return options || (options = buildOptions(state).filter(option => !option.reason)) }
    }
}

function nearWork(state, seat) {
    const short = id => costOf(state, seat, id).reduce((sum, amount, i) => sum + Math.max(0, amount - state.players[seat].goods[i]), 0)
    return state.works.filter(work => work.owner === null).map((work, at) => ({ id: work.id, missing: short(work.id), at: at })).filter(work => work.missing <= BALANCE.lessonReach).sort((a, b) => a.missing - b.missing || a.at - b.at)[0]
}

function bankText(state) {
    const terms = bankTerms(state), rate = Math.max.apply(null, terms.rates)
    return "Dir fehlt etwas zum Bauen? " + (rate === 1 ? "Die Bank tauscht jetzt 1 Rohstoff gegen 1 anderen." : "Die Bank nimmt " + rate + " gleiche Rohstoffe und gibt dir 1 anderen dafür."
        + (terms.fair ? " Dein erster Tausch im Zug kostet nur 1 Rohstoff." : ""))
}

const LESSONS = [
    { id: "legen", phase: "legen", urgent: true, when: (state, seat) => state.turn < state.players.length,
      text: () => "Wähle unten ein Plättchen und dann ein markiertes Feld. Seiten, die sich berühren, müssen zusammenpassen." },
    { id: "schluss", phase: "legen", urgent: true, when: state => roundsLeft(state) === 1,
      text: state => { const allowed = limitsOf(state.setup).buildings; return "Noch zwei Runden. Am Schluss bringen offene Gebiete" + (allowed && allowed.indexOf("muehle") < 0 ? "" : ", Mühlen") + " und übriger Vorrat noch Punkte." } },
    { id: "auftraege", phase: "legen", when: (state, seat) => state.orders.length + state.players[seat].orders.length,
      text: (state, seat, facts, count) => "In dieser Partie gibt es " + count + " Aufträge für dich. Die Schriftrolle oben zeigt sie. Jeder bringt bis zu " + pointsText(Math.max(BALANCE.orderFirst, BALANCE.orderOwn)) + "." },
    { id: "ereignis", phase: "legen", when: state => state.nextEvent !== null,
      text: state => "Nächste Runde gilt «" + eventById(state.nextEvent).name + "»: " + eventById(state.nextEvent).text + " Du kannst dich darauf vorbereiten." },
    { id: "gebiet", phase: "legen", when: (state, seat, facts) => facts.outlook().area,
      text: (state, seat, facts, area) => (area.kind === "F" ? "Einen Wald" : "Ein Gebirge") + " kannst du jetzt schliessen. Das bringt dir " + pointsText(closePoints(state, area.kind)) + ". " + (area.leads ? "Für den grössten Einfluss dort erhältst du noch mehr." : "Wer dort den grössten Einfluss hat, erhält noch mehr.") },
    { id: "route", phase: "legen", when: (state, seat, facts) => facts.outlook().route,
      text: () => "Mit einem dieser Plättchen verbindest du zwei Orte. Das bringt Punkte und Gold. Je länger der Weg, desto mehr." },
    { id: "werk", phase: "legen", when: nearWork,
      text: (state, seat, facts, work) => "«" + kindOf(work.id).name + "» ist nahe: " + (work.missing === 0 ? "Deine Rohstoffe reichen." : work.missing === 1 ? "Dir fehlt nur noch 1 Rohstoff." : "Dir fehlen nur noch " + work.missing + " Rohstoffe.") + " Jedes Meisterwerk gibt es nur einmal." },
    { id: "auftrag", phase: "legen", when: (state, seat) => progress(state, seat).find(order => !order.done && order.need > 1 && order.have === order.need - 1),
      text: (state, seat, facts, order) => "Der Auftrag «" + order.name + "» ist fast erfüllt. " + order.text },
    { id: "voll", phase: "legen", when: (state, seat) => { const more = income(state, seat), limit = storeLimitOf(state, seat); return state.players[seat].goods.some((amount, i) => more[i] > 0 && amount + more[i] > limit) },
      text: (state, seat) => "Dein Lager ist fast voll. Mehr als " + storeLimitOf(state, seat) + " von einer Sorte passen nicht hinein. Baue etwas oder tausche bei der Bank." },
    { id: "merken", phase: "legen", when: state => state.round >= 3 && whyNotHold(state) === "" && state.display.filter(tile => tile !== null).length === 3,
      text: () => "Gefallen dir zwei Plättchen? Lege eines auf deinen Merkplatz und spiele es später. Das ist kostenlos." },
    { id: "bauen", phase: "bauen", urgent: true, now: true, when: (state, seat, facts) => facts.options().some(option => option.affordable),
      text: () => "Jetzt darfst du bauen: auf dem neuen Plättchen oder auf einem Feld darum. Du kannst auch sparen." },
    { id: "stadt", phase: "bauen", when: (state, seat, facts) => facts.options().some(option => option.building === "stadt" && (option.affordable || option.trade)),
      text: () => "Aus deinem Dorf kann jetzt eine Stadt werden, egal, wo auf der Karte es liegt." },
    { id: "einfluss", phase: "bauen", now: true, when: (state, seat, facts) => facts.options().some(option => option.building === "burg" && (option.affordable || option.trade)),
      text: () => "Eine Burg bringt dir Einfluss " + BALANCE.buildings.burg.influence + ", auch in Wäldern und Gebirgen auf den Feldern darum. Wer in einem Gebiet am meisten hat, erhält beim Schliessen und am Schluss Punkte." },
    { id: "bank", phase: "bauen", urgent: true, now: true, when: (state, seat, facts) => !facts.options().some(option => option.affordable) && facts.options().some(option => option.trade), text: bankText }
]

export const LESSON_IDS = LESSONS.map(lesson => lesson.id)

// The most important hint not yet seen for this moment: { id, text } or null. seen is the list from prefs.seen.
// second: one already appeared on this turn.
export function lessonFor(state, seat, seen, second) {
    if (state.current !== seat || state.phase === "ende") return null
    const known = Array.isArray(seen) ? seen : [], facts = createFacts(state, seat)
    const ready = known.indexOf("bauen") >= 0 || known.indexOf("bank") >= 0
    for (const lesson of LESSONS) {
        if (lesson.phase !== state.phase || known.indexOf(lesson.id) >= 0 || !lesson.urgent && !ready || second && !lesson.now) continue
        const found = lesson.when(state, seat, facts)
        if (found) return { id: lesson.id, text: lesson.text(state, seat, facts, found) }
    }
    return null
}
