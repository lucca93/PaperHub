// Details for a new game: defaults, checking the remembered choice, playing time.
//
//   setup  = { scenario, length, events, works, gifts, seats: [seat | null ×4] }         scenario is a landscape or RANDOM
//   seat   = { kind: "mensch" | "computer", name, coat, character, level }               name only for humans, level only for computers
//   person = { name, coat, character }                                                   who plays chapters and Maps of the Day
//   plan   = { setup, players, seed }                                                    input for newGame, as from chronicle.mjs and daily.mjs

import { SCENARIOS, scenarioById } from "../rules/scenarios.mjs"
import { BALANCE } from "../rules/balance.mjs"
import { CHARACTERS, COATS, LEVELS, characterById, coatById, levelById } from "../rules/characters.mjs"
import { NAME_LIMIT, shortName } from "../rules/engine.mjs"

export const NAME_LENGTH = NAME_LIMIT
export const RANDOM = "zufall"
export const SWITCHES = [
    { id: "events", name: "Ereignisse", sign: "ernte", get text() { return "Alle " + BALANCE.eventEvery + " Runden gilt etwas Neues" } },
    { id: "works", name: "Meisterwerke", sign: "werk", text: "Grosse Bauten, jeder nur einmal" },
    { id: "gifts", name: "Gaben", sign: "gabe", text: "Jede Figur kann etwas Eigenes" }
]

// Own player: as last chosen, otherwise the first human of the last free game
export function personOf(prefs) {
    const seats = prefs.setup && Array.isArray(prefs.setup.seats) ? prefs.setup.seats : []
    const raw = prefs.person || seats.find(seat => seat && seat.kind === "mensch") || {}
    return { name: typeof raw.name === "string" ? shortName(raw.name) : "", coat: coatById(raw.coat) ? raw.coat : "hirsch", character: characterById(raw.character) ? raw.character : "wendel" }
}

// The first free game is short, the opponent easy, and nothing is added.
export function defaults(person) {
    const own = person || personOf({}), seats = [{ kind: "mensch", name: own.name, coat: own.coat, character: own.character, level: null }, null, null, null]
    seats[1] = newSeat(seats, 1, "computer")
    return { scenario: SCENARIOS[0].id, length: "kurz", events: false, works: false, gifts: false, seats: seats }
}

export function freeCoats(seats, except) { return COATS.filter(coat => !seats.some((seat, at) => seat && at !== except && seat.coat === coat.id)) }
export function freeCharacters(seats, except) { return CHARACTERS.filter(one => !seats.some((seat, at) => seat && at !== except && seat.character === one.id)) }
export function countOf(setup) { return setup.seats.filter(seat => seat !== null).length }
export function isReady(setup) { return countOf(setup) >= 2 && setup.seats.some(seat => seat && seat.kind === "mensch") }

// New seat with a free character and a free coat of arms. A computer wears its character's coat of arms if it is still free. It plays as strong as the others, the first one on the easiest level.
export function newSeat(seats, at, kind) {
    const coats = freeCoats(seats, at), free = freeCharacters(seats, at), computer = kind === "computer"
    const character = computer && free.find(one => one.id === "jakob") || free[0], own = computer && coats.find(coat => coat.id === character.coat)
    const other = seats.find((seat, n) => seat && n !== at && seat.kind === "computer")
    return { kind: kind, name: "", coat: (own || coats[0]).id, character: character.id, level: computer ? other ? other.level : LEVELS[0].id : null }
}

// Remembered choice from storage. Anything unusable is replaced by the default.
export function readSetup(raw, person) {
    const setup = defaults(person)
    if (!raw || typeof raw !== "object") return setup
    if (scenarioById(raw.scenario) || raw.scenario === RANDOM) setup.scenario = raw.scenario
    if (typeof raw.length === "string" && BALANCE.rounds.hasOwnProperty(raw.length)) setup.length = raw.length
    for (const one of SWITCHES) if (typeof raw[one.id] === "boolean") setup[one.id] = raw[one.id]
    if (!Array.isArray(raw.seats)) return setup
    const seats = [null, null, null, null]
    for (let i = 0; i < 4; i++) {
        const seat = raw.seats[i]
        if (!seat || typeof seat !== "object" || !freeCoats(seats, i).some(coat => coat.id === seat.coat)) continue
        const free = freeCharacters(seats, i), known = free.some(one => one.id === seat.character)
        if (seat.kind === "mensch") seats[i] = { kind: "mensch", name: shortName(typeof seat.name === "string" ? seat.name : ""), coat: seat.coat, character: known ? seat.character : free[0].id, level: null }
        else if (known && levelById(seat.level)) seats[i] = { kind: "computer", name: "", coat: seat.coat, character: seat.character, level: seat.level }
    }
    const wish = Object.assign({}, setup, { seats: seats })
    return isReady(wish) ? wish : setup
}

// "Knightess Kunigunde" is called Kunigunde at the game table.
export function figureName(id) { return characterById(id).name.split(" ").pop() }
export function seatName(seat, at) { return seat.kind === "computer" ? figureName(seat.character) : seat.name || "Person " + (at + 1) }

export function playersOf(setup) {
    const players = []
    setup.seats.forEach((seat, at) => {
        if (seat) players.push({ name: seatName(seat, at), coat: seat.coat, kind: seat.kind, character: seat.character, level: seat.level })
    })
    return players
}

export function planOf(setup, seed) {
    const plan = { setup: { scenario: setup.scenario === RANDOM ? SCENARIOS[seed % SCENARIOS.length].id : setup.scenario, length: setup.length, chapter: null, day: null }, players: playersOf(setup), seed: seed }
    for (const one of SWITCHES) plan.setup[one.id] = setup[one.id]
    return plan
}

// estimated playing time in minutes, rounded to five
export function minutesOf(players, rounds) {
    const humans = players.filter(player => player.kind === "mensch").length
    return Math.max(5, Math.round(rounds * (humans * 1.1 + (players.length - humans) * 0.25) / 5) * 5)
}
