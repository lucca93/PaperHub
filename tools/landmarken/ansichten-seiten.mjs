// Generates saves for the images of the pages outside the game: ansichten-seiten.ps1 calls this script.
//   node tools/landmarken/ansichten-seiten.mjs folder
// A simple player always takes the move with the most points. This produces believable maps.
import fs from "node:fs"
import path from "node:path"
import { apply, buildOptions, newGame, placements } from "../../modules/ch.paperhub.landmarken/rules/engine.mjs"
import * as Save from "../../modules/ch.paperhub.landmarken/rules/save.mjs"
import { CHAPTERS, chapterGame } from "../../modules/ch.paperhub.landmarken/rules/chronicle.mjs"
import { dayGame } from "../../modules/ch.paperhub.landmarken/rules/daily.mjs"
import { HONORS } from "../../modules/ch.paperhub.landmarken/rules/honors.mjs"

const target = process.argv[2]
const anna = { name: "Anna", coat: "hirsch", character: "wendel" }, broad = { name: "WWWWWWWWWWWWWW", coat: "sonne", character: "vreni" }
const human = person => Object.assign({ kind: "mensch", level: null }, person)
const rival = (name, coat, character, level) => ({ name, coat, kind: "computer", character, level })
const duel = [human(anna), rival("Jakob", "fisch", "jakob", "meister")]
const three = [human(anna), rival("Vreni", "sonne", "vreni", "lehrling"), rival("Konrad", "turm", "konrad", "geselle")]
const four = [human(broad), human({ name: "Maximiliane Wy", coat: "eule", character: "konrad" }), rival("Kunigunde", "hirsch", "kunigunde", "fuerst"), rival("Adelheid", "distel", "adelheid", "meister")]
const worth = { hof: 2.5, saegewerk: 2.6, steinbruch: 2.6, muehle: 0.5, handelsposten: 3, dorf: 4, stadt: 5, burg: 1.5, hafen: 2.5 }
const pointsIn = (items, seat) => items.reduce((sum, item) => sum + (item.player === seat ? item.points || 0 : -(item.points || 0) / 2), 0)

function best(state) {
    const seat = state.current
    let choice = { type: "ende" }, most = state.phase === "legen" ? -1e9 : 0
    const weigh = (action, extra) => {
        const answer = apply(state, action), value = answer.ok ? pointsIn(answer.items, seat) + extra : -1e9
        if (value > most) { most = value; choice = action }
    }
    if (state.phase === "legen") for (const slot of [0, 1, 2, "merk"]) for (const spot of placements(state, slot)) for (const rot of spot.rots) {
        weigh({ type: "legen", slot, rot, x: spot.x, y: spot.y }, -0.05 * (Math.abs(spot.x - 7) + Math.abs(spot.y - 7)))
    }
    else for (const option of buildOptions(state)) if (option.affordable && !option.reason) weigh({ type: "bauen", building: option.building, x: option.x, y: option.y }, worth[option.building] || 4)
    return choice
}
// plan: { setup, players, seed }. rounds: this many rounds are over, negative counts from the end
function play(plan, rounds, choose) {
    let state = newGame({ ...plan.setup, players: plan.players }, plan.seed)
    const end = rounds === undefined ? 999 : Math.round((rounds < 0 ? state.rounds + rounds : rounds) * plan.players.length)
    while (state.phase !== "ende" && state.turn < end) state = apply(state, (choose || best)(state)).state
    return state
}
const nearly = (plan, choose) => play(plan, -1 / plan.players.length, choose)       // only the last move is missing
const free = (players, scenario, length, seed, extra) => ({ setup: { scenario, length, events: true, works: true, gifts: true, chapter: null, day: null, ...extra }, players, seed })
// Everything is set to 28 December 2026, including the clock in ansichten-seiten.qml. So the images stay the same every year.
const now = new Date(2026, 11, 28, 9, 30).getTime(), hour = 3600000

function shelf(states, base) {
    let result = { ...Save.emptyShelf(), prefs: { hints: false, person: anna }, ...base }
    states.forEach((state, at) => {
        const time = now - (states.length - at) * 7 * hour
        result = Save.putGame(result, null, state, time)
        if (state.phase === "ende") result = Save.finishGame(result, result.active, time)
    })
    return result
}
// The same store, but in the completion at these seats are tied in the lead.
function level(base, at, seats) {
    const finished = base.finished.map((record, n) => {
        if (n !== at) return record
        const most = Math.max(...record.players.map(player => player.points)), group = record.ranking.flat().filter(seat => !seats.includes(seat))
        const players = record.players.map((player, seat) => seats.includes(seat) ? { ...player, points: most, tally: { ...player.tally, routen: player.tally.routen + most - player.points } } : player)
        return { ...record, players, winners: seats, ranking: [seats, ...group.map(seat => [seat])] }
    })
    return { ...base, finished }
}
const keep = (name, value) => fs.writeFileSync(path.join(target, name + ".json"), JSON.stringify(value))
// Seals for the first chapters: count[i] seals in chapter i
const chronicle = counts => Object.fromEntries(counts.map((count, at) => [CHAPTERS[at].id, { seals: [0, 1, 2].map(n => n < count), alone: [0, 1, 2].map(n => n < count), points: 31 + at * 3 }]))
const days = {}
for (const day of [1, 2, 4, 5, 6, 9, 10, 13, 14, 15, 16, 19, 20, 22, 24, 26, 27]) {
    const first = { points: 38 + day * 7 % 40, won: day % 3 !== 0, advised: day % 8 === 0 }
    days["2026-12-" + String(day).padStart(2, "0")] = { first, best: day % 4 ? first : { points: first.points + 12, won: true, advised: false }, plays: day % 4 ? 1 : 3 }
}

fs.mkdirSync(target, { recursive: true })
const plans = [free(duel, "koenigreich", "kurz", 3, { works: false }), free(four, "alpen", "kurz", 4), free(three, "inseln", "kurz", 5), chapterGame("feld", anna), dayGame("2026-12-27", anna), free(four, "salz", "mittel", 9), free(duel, "forst", "kurz", 12)]
const ended = plans.map(plan => play(plan))
const open = [play(chapterGame("wetter", anna), 3), play(dayGame("2026-12-26", anna), 4), play(free(four, "kueste", "mittel", 4), 7), play(free(three, "fluss", "kurz", 31), 5), play(free(duel, "alpen", "lang", 8), 12), play(free(four, "koenigreich", "lang", 2), 9)]
const middle = { chronicle: chronicle([3, 3, 2, 1, 1, 1, 2, 1]), days }
const allHonors = Object.fromEntries(HONORS.map((honor, at) => [honor.id, now - at * 40 * hour])), allSeals = count => chronicle(CHAPTERS.slice(0, count).map(() => 3))

keep("leer", Save.emptyShelf())
keep("eine", shelf([...ended.slice(0, 3), open[3]], { chronicle: chronicle([2]) }))
keep("voll", shelf([...ended, ...open], middle))
keep("ohne", level(level(shelf(ended, middle), 1, [1, 3]), 0, [0, 1]))
keep("viele", shelf([...ended, ...ended, ...ended], middle))
keep("fertig", shelf(ended.slice(0, 2), { chronicle: allSeals(18), days, honors: allHonors }))
keep("kapitel-offen", shelf([open[0]], middle))
keep("tag-offen", shelf([play(dayGame("2026-12-28", anna), 5)], middle))

// Winner pages: the last move is still missing, ansichten-seiten.qml plays it.
// The best score is the first of its kind in the duel, with three higher than the result, with four it is exceeded.
keep("sieg-duell", shelf([nearly(plans[0])]))
keep("sieg-drei", shelf([nearly(plans[2])], { best: { "inseln/kurz/1": { points: 199, name: "Maximiliane Wy", at: now - 90 * hour } }, honors: allHonors }))
keep("sieg-vier", shelf([nearly(plans[5])], { best: { "salz/mittel/1": { points: 61, name: "Anna", at: now - 90 * hour } } }))
keep("sieg-tag", shelf([nearly(plans[4])], { days: { "2026-12-27": { first: { points: 31, won: false, advised: true }, best: { points: 44, won: true, advised: false }, plays: 2 } } }))
keep("sieg-kapitel", shelf([nearly(plans[3])]))
keep("sieg-kapitel-letztes", shelf([nearly(chapterGame("krone", anna))], { chronicle: allSeals(17) }))
// Whoever only places and never builds hardly reaches any objective.
keep("sieg-kapitel-ohne", shelf([nearly(chapterGame("pass", { ...anna, name: "Maximiliane Wy" }), state => state.phase === "bauen" && state.current === 0 ? { type: "ende" } : best(state))], { chronicle: chronicle([1, 1, 1, 1, 1, 1, 1]) }))