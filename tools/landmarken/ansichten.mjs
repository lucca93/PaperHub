// Generates saves for the screenshots: ansichten.ps1 calls this script.
//   node tools/landmarken/ansichten.mjs folder
// A simple player always takes the move with the most points. This produces believable maps.
import fs from "node:fs"
import path from "node:path"
import { apply, buildOptions, newGame, placements } from "../../modules/ch.paperhub.landmarken/rules/engine.mjs"
import * as Save from "../../modules/ch.paperhub.landmarken/rules/save.mjs"
import { chapterGame } from "../../modules/ch.paperhub.landmarken/rules/chronicle.mjs"

const target = process.argv[2]
const people = {
    anna: { name: "Anna", coat: "hirsch", kind: "mensch", character: "wendel" },
    lang: { name: "Maximiliane Wy", coat: "sonne", kind: "mensch", character: "vreni" },      // as wide as 14 characters can get
    beat: { name: "Beat", coat: "eule", kind: "mensch", character: "konrad" },
    gross: { name: "WWWWWWWWWWWWWW", coat: "eule", kind: "mensch", character: "jakob" },
    breit: { name: "WWWWWWW WWWWWW", coat: "fisch", kind: "mensch", character: "kunigunde" },
    weit: { name: "MMMMMMMMMMMMMM", coat: "distel", kind: "mensch", character: "adelheid" },
    jakob: { name: "Jakob", coat: "fisch", kind: "computer", character: "jakob", level: "meister" },
    kunigunde: { name: "Kunigunde", coat: "turm", kind: "computer", character: "kunigunde", level: "fuerst" },
    adelheid: { name: "Adelheid", coat: "distel", kind: "computer", character: "adelheid", level: "geselle" },
    vreni: { name: "Vreni", coat: "eule", kind: "computer", character: "vreni", level: "meister" }
}
const pointsIn = (items, seat) => items.reduce((sum, item) => sum + (item.player === seat ? item.points || 0 : -(item.points || 0) / 2), 0)

function best(state) {
    const seat = state.current
    let choice = null, most = -1e9
    const weigh = (action, extra) => {
        const answer = apply(state, action), value = answer.ok ? pointsIn(answer.items, seat) + extra : -1e9
        if (value > most) { most = value; choice = action }
    }
    if (state.phase === "legen") {
        for (const slot of [0, 1, 2, "merk"]) for (const spot of placements(state, slot)) for (const rot of spot.rots) {
            weigh({ type: "legen", slot, rot, x: spot.x, y: spot.y }, -0.05 * (Math.abs(spot.x - 7) + Math.abs(spot.y - 7)))
        }
        return choice
    }
    const worth = { hof: 2.5, saegewerk: 2.6, steinbruch: 2.6, muehle: 0.5, handelsposten: 3, dorf: 1, stadt: 1, burg: 1.5, hafen: 2.5, dom: 3, universitaet: 4, messe: 3, leuchtturm: 2, bergfeste: 3, jagdschloss: 4, zehntscheune: 2, muenze: 4, rathaus: 4 }
    choice = { type: "ende" }
    most = 0
    for (const option of buildOptions(state)) if (option.affordable && !option.reason) weigh({ type: "bauen", building: option.building, x: option.x, y: option.y }, worth[option.building])
    return choice
}
// Plays up to move number turn. stop(state) stops earlier.
function play(names, options, turn, stop) {
    let state = newGame({ scenario: "koenigreich", length: "mittel", events: true, works: true, gifts: true, ...options, players: names.map(name => people[name]) }, options.seed || 7)
    while (state.phase !== "ende" && state.turn < turn && !(stop && stop(state))) state = apply(state, best(state)).state
    return state
}
const now = Date.now()        // only just played, otherwise after a week "What has happened so far" would come first
function shelf(states, prefs) {
    let result = { ...Save.emptyShelf(), prefs: prefs || { hints: false } }
    states.forEach((state, at) => { result = Save.putGame(result, null, state, now - (states.length - at) * 5400000) })
    return result
}
const human = (state, phase) => state.players[state.current].kind === "mensch" && state.phase === (phase || "legen")
const until = (names, options, from, phase) => play(names, options, 999, state => state.turn >= from && human(state, phase))
const keep = (name, value) => fs.writeFileSync(path.join(target, name + ".json"), JSON.stringify(value))

fs.mkdirSync(target, { recursive: true })
const four = ["anna", "jakob", "kunigunde", "vreni"], duel = ["anna", "jakob"]
keep("anfang", shelf([until(duel, { seed: 11 }, 0)], {}))
keep("mitte", shelf([until(duel, { scenario: "fluss", seed: 5 }, 14)]))
keep("mitte-bau", shelf([until(duel, { scenario: "fluss", seed: 5 }, 14, "bauen")]))
keep("vier", shelf([until(four, { scenario: "alpen", seed: 9 }, 30)]))
keep("vier-bau", shelf([until(["lang", "gross", "kunigunde", "adelheid"], { scenario: "kueste", seed: 4 }, 33, "bauen")]))
keep("drei", shelf([until(["lang", "beat", "adelheid"], { scenario: "inseln", seed: 21 }, 21)]))
keep("spaet", shelf([until(four, { length: "lang", seed: 2 }, 84)]))
keep("spaet-bau", shelf([until(four, { length: "lang", seed: 2 }, 84, "bauen")]))
const wide = ["gross", "lang", "breit", "weit"]
keep("lang-namen", shelf([until(wide, { scenario: "inseln", length: "lang", seed: 6 }, 80)]))
keep("lang-namen-bau", shelf([until(wide, { scenario: "inseln", length: "lang", seed: 6 }, 80, "bauen")]))

// Building phase with as many buildings as possible on one space, rich enough for all or only by trading
const options = state => state.phase === "bauen" ? buildOptions(state).filter(option => !option.reason && option.x === state.placed.x && option.y === state.placed.y) : []
let many = null
for (let seed = 1; seed < 400 && (!many || options(many).length < 8); seed++) {
    const state = until(["lang", "gross"], { scenario: "kueste", length: "lang", seed }, 6 + seed % 5 * 2, "bauen")
    if (state.phase !== "ende" && options(state).length > (many ? options(many).length : 0)) many = state
}
const withGoods = (state, goods) => ({ ...state, players: state.players.map((player, seat) => seat === state.current ? { ...player, goods } : player) })
keep("viele", shelf([withGoods(many, [9, 9, 9, 9])]))
keep("tausch", shelf([withGoods(until(duel, { scenario: "koenigreich", seed: 5 }, 10, "bauen"), [9, 0, 6, 2])]))
const lesson = chapterGame("meisterstueck", { name: "Anna", coat: "hirsch", character: "wendel" })
if (lesson) {
    let state = newGame({ ...lesson.setup, players: lesson.players }, lesson.seed)
    while (state.turn < 16 || !human(state)) state = apply(state, best(state)).state
    keep("kapitel", shelf([state]))
}
