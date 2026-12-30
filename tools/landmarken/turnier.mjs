// LANDMARKS: computer opponents play against each other. The numbers in balance.mjs and ai.mjs come from this.
//
//   node tools/landmarken/turnier.mjs <experiment> [partien=200] [faeden=3] [stufe=meister] [laenge=…] [szenario=…] [spieler=…]
//        [ereignisse=ja|nein|teils] [werke=ja|nein|teils] [gaben=ja|nein|teils] [start=0] [zahlen=file.json] [gegen=folder]
//
// Experiments
//   stufen      every level against the next and Fürst against Geselle, in pairs, paar=geselle-lehrling only these
//   plaetze     wins and points by seat
//   strategien  one-sided play styles against balanced ones, in pairs, and all mixed together in fours
//   figuren     every figure against a balanced play style of the same level
//   uebersicht  points by category, buildings, resources, routes for all scenarios, lengths and player counts
//   verlauf     expired resources, changes of lead, who leads after two thirds
//   auftraege   how often a contract is fulfilled: on the side, as an own one, as a shared one
//   werke       when and by whom the masterpieces are built and what they bring
//   alles       these four and the seats from the same games. ablage=file.json keeps them, lesen=file.json evaluates them again
//   ziele       for every contract, how often which objective would be reached on the side, with lesen=
//   ereignisse  how often an event changes the best move, in its round and in the one before
//   gaben       every gift against the same play style without a gift
//   ki          this ai.mjs against another version, gegen=folder with its ai.mjs
//   werte       changed outlooks (HOPES) against the current ones, werte=mill:0.5;close:9+flow:0.8
//
// zahlen=file.json replaces individual values in BALANCE, for trying out. ± is twice the standard error of the mean.

import os from "node:os"
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads"
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath, pathToFileURL } from "node:url"

const RULES = "../../modules/ch.paperhub.landmarken/rules/"
const { BALANCE, RUBRICS } = await import(RULES + "balance.mjs")
const { BUILDINGS } = await import(RULES + "buildings.mjs")
const { WORKS } = await import(RULES + "works.mjs")
const { GIFTS } = await import(RULES + "gifts.mjs")
const { EVENTS } = await import(RULES + "events.mjs")
const { SCENARIOS } = await import(RULES + "scenarios.mjs")
const { CHARACTERS, LEVELS } = await import(RULES + "characters.mjs")
const { ORDERS, needOf, orderProgress, suits } = await import(RULES + "orders.mjs")
const { createBoard } = await import(RULES + "board.mjs")
const { RESOURCES } = await import(RULES + "tiles.mjs")
const { apply, newGame } = await import(RULES + "engine.mjs")

const KINDS = BUILDINGS.map(building => building.id), WORK_IDS = WORKS.map(work => work.id), RUBRIC_IDS = RUBRICS.map(rubric => rubric.id)
const LENGTHS = ["kurz", "mittel", "lang"], SCENES = SCENARIOS.map(scenario => scenario.id), PEOPLE = CHARACTERS.map(character => character.id)

// ---- Play styles ----

const only = (likes, dislike) => Object.fromEntries(KINDS.map(kind => [kind, likes[kind] || dislike]))
export const STYLES = {
    ausgewogen: { kinds: {}, rubrics: {} },
    gebiete: { kinds: only({ burg: 2.5, saegewerk: 0.5, steinbruch: 0.5 }, -0.7), rubrics: { wald: 1.6, gebirge: 1.6 } },
    routen: { kinds: only({ handelsposten: 1.5, hafen: 1.5, dorf: 0.5 }, -0.7), rubrics: { routen: 1.6 } },
    staedte: { kinds: only({ dorf: 1, stadt: 3 }, -0.7), rubrics: {} },
    betriebe: { kinds: only({ hof: 2, muehle: 2, saegewerk: 1, steinbruch: 1 }, -0.7), rubrics: { muehlen: 1.3 } },
    auftraege: { kinds: only({}, -0.3), rubrics: { auftraege: 2.2, landmarken: 1.5 } },
    karte: { kinds: only({}, -0.5), rubrics: { landschaft: 2.5 } },
    ohnebau: { kinds: Object.fromEntries(KINDS.concat(WORK_IDS).map(kind => [kind, -99])), rubrics: {} }          // for comparison: only places and never builds
}
const styleOf = name => STYLES[name] || CHARACTERS.find(one => one.id === name).style

// ---- One game ----

const brainOf = folder => import(folder ? pathToFileURL(folder).href + "/ai.mjs" : RULES + "ai.mjs")

function think(thinker, state, seed, profile) {
    thinker.begin({ state, seed, profile })
    let answer
    do answer = thinker.step(1000); while (!answer.done)
    return answer.actions
}
const planOf = actions => JSON.stringify(actions.filter(action => action.type !== "tauschen" && action.type !== "ende"))
const total = numbers => numbers.reduce((sum, value) => sum + value, 0)

// game: { scenario, length, events, works, gifts, seed, seats, probe }
// seats: [{ level, style, character?, noGift?, hopes?, skill?, brain? }]      brain: folder with another ai.mjs
// probe: "ereignisse" compares every move with the one without the event, "auftraege" also tracks contracts nobody has
export async function play(game) {
    const brains = []
    for (const seat of game.seats) brains.push(await brainOf(seat.brain))
    const profiles = game.seats.map((seat, at) => ({ skill: Object.assign({}, brains[at].SKILLS[seat.level], seat.skill), style: seat.styleData || styleOf(seat.style), hopes: Object.assign({}, brains[at].HOPES, seat.hopes) }))
    const players = game.seats.map((seat, at) => ({ name: "S" + at, kind: "computer", character: seat.character || PEOPLE[(at + game.seed) % 6], level: seat.level }))
    let state = newGame({ scenario: game.scenario, length: game.length, events: game.events, works: game.works, gifts: game.gifts, players }, game.seed)
    game.seats.forEach((seat, at) => { if (seat.noGift) state.players[at].character = null })
    const notes = game.seats.map(() => ({ kinds: {}, trades: 0, traded: [0, 0, 0, 0], gained: [0, 0, 0, 0], keeps: 0, swaps: 0, problems: 0 })), own = brains.map(brain => brain.createThinker())
    const turns = [], probes = [], reached = players.map(() => ({})), works = {}
    while (state.phase !== "ende") {
        const seat = state.current, note = notes[seat], seed = game.seed * 1000 + state.turn, row = { round: state.round, seat, lost: 0, built: 0, stock: total(state.players[seat].goods) }
        const actions = think(own[seat], state, seed, profiles[seat])
        if (actions.problem) { note.problems++; note.problem = actions.problem }
        if (game.probe === "ereignisse" && (state.event || state.nextEvent)) {
            const plain = think(own[seat], Object.assign({}, state, { event: null, nextEvent: null }), seed, profiles[seat])
            probes.push({ event: state.event || state.nextEvent, ahead: !state.event, changed: planOf(plain) !== planOf(actions) })
        }
        for (const action of actions) {
            const result = apply(state, action)
            if (!result.ok) throw new Error(JSON.stringify(action) + ": " + result.error)
            for (const item of result.items) {
                if (item.goods && item.kind !== "bauen" && item.kind !== "tauschen") item.goods.forEach((amount, i) => { if (amount > 0) notes[item.player].gained[i] += amount })
                if (item.kind === "verfall" && item.player === seat) row.lost++
                if (item.kind === "werk") for (const work of WORKS) if (works[work.id] && item.text.indexOf(work.the) === 0) works[work.id].end = item.points
            }
            if (action.type === "bauen") {
                row.built++
                note.kinds[action.building] = (note.kinds[action.building] || 0) + 1
                if (WORK_IDS.includes(action.building)) works[action.building] = { seat, round: state.round, now: total(result.items.map(item => item.player === seat && item.points || 0)), end: 0 }
            }
            if (action.type === "tauschen") { note.trades += action.times; note.traded[RESOURCES.indexOf(action.take)] += action.times }
            if (action.type === "merken") note.keeps++
            if (action.type === "auslage") note.swaps++
            state = result.state
        }
        row.points = state.players.map(player => player.points)
        turns.push(row)
        if (game.probe === "auftraege") {
            const board = createBoard(state.tiles), view = Object.assign({}, state, { areas: state.areas.filter(area => !area.open) })
            for (const order of ORDERS) if (suits(order, state.setup.scenario, state.setup.length)) state.players.forEach((player, at) => {
                const have = orderProgress(order.id, view, at, board).have, list = reached[at][order.id] = reached[at][order.id] || []
                if (have > (list.length ? list[list.length - 1][0] : 0)) list.push([have, row.round])
            })
        }
    }
    return {
        game, rounds: state.rounds, winners: state.result.winners, common: state.orders.map(order => ({ id: order.id, done: order.done })), turns, probes, reached, works, offered: state.works.map(work => work.id),
        lengths: state.routes.map(route => route.length), closed: state.areas.filter(area => !area.open).length,
        players: state.players.map((player, at) => ({ points: player.points, tally: player.tally, routes: player.routes, areas: player.areas, orders: player.orders, notes: notes[at] }))
    }
}

// ---- Several threads ----

export function merge(target, change) {
    for (const key in change) if (change[key] && typeof change[key] === "object" && !Array.isArray(change[key])) merge(target[key], change[key]); else target[key] = change[key]
}

if (!isMainThread && workerData.turnier) {
    os.setPriority(os.constants.priority.PRIORITY_LOW)
    merge(BALANCE, workerData.numbers)
    parentPort.on("message", async games => {
        const done = []
        for (const game of games) done.push(await play(game))
        parentPort.postMessage(done)
    })
}

// Returns the results in the order of the games
export function playAll(games, threads, numbers = {}) {
    const packs = [], results = []
    for (let i = 0; i < games.length; i += 4) packs.push(i)
    return new Promise((resolve, reject) => {
        let open = Math.min(threads, packs.length)
        for (let n = 0; n < threads && n < packs.length; n++) {
            const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { turnier: true, numbers } })
            let from = 0
            const next = () => {
                if (packs.length) { from = packs.shift(); worker.postMessage(games.slice(from, from + 4)) }
                else { worker.terminate(); if (!--open) resolve(results) }
            }
            worker.on("message", done => { done.forEach((result, i) => { results[from + i] = result }); next() })
            worker.on("error", reject)
            next()
        }
    })
}

// ---- Evaluation ----

export const mean = list => list.length ? total(list) / list.length : 0
export const spread = list => list.length > 1 ? 2 * Math.sqrt(total(list.map(value => (value - mean(list)) ** 2)) / (list.length - 1) / list.length) : 0
export const median = list => list.length ? list.slice().sort((a, b) => a - b)[list.length >> 1] : 0
export const percent = value => (100 * value).toFixed(0) + " %"
const rate = list => list && list.length ? percent(mean(list)) : "–"
const share = list => percent(mean(list)) + " ±" + (100 * spread(list)).toFixed(0)
const around = list => mean(list).toFixed(1) + " ±" + spread(list).toFixed(1)
// Interim result for long experiments
const tell = (...cells) => { if (!isMainThread) return; console.log("  … " + cells.join("  ")) }
export function table(head, rows) {
    const all = [head, ...rows].map(row => row.map(String)), widths = head.map((_, at) => Math.max(...all.map(row => row[at].length)))
    console.log(all.map(row => row.map((cell, at) => at ? cell.padStart(widths[at]) : cell.padEnd(widths[at])).join("  ")).join("\n") + "\n")
}
// Shared wins count proportionally.
export const winOf = (result, seat) => result.winners.includes(seat) ? 1 / result.winners.length : 0

const lengthsOf = options => options.laenge ? options.laenge.split(",") : LENGTHS
const scenesOf = options => options.szenario ? options.szenario.split(",") : SCENES
const crowdsOf = options => options.spieler ? String(options.spieler).split(",").map(Number) : [2, 3, 4]
const even = (count, options) => new Array(count).fill({ level: options.stufe, style: "ausgewogen" })
// "teils" switches on two of three games, shifted per switch
const switched = (choice, at) => choice === "ja" || choice === "teils" && at % 3 > 0

// Distributes games across scenarios and lengths. each: this many games in a row with the same stack. seatsOf(n) returns the seating order.
export function schedule(count, options, seatsOf, each = 1) {
    const games = [], scenes = scenesOf(options), lengths = lengthsOf(options)
    for (let n = 0; n < count; n++) {
        const at = Math.floor(n / each), turn = at + Math.floor(at / scenes.length / lengths.length)      // shifts the switches until after three rounds everything occurs equally often
        games.push({
            scenario: scenes[at % scenes.length], length: lengths[Math.floor(at / scenes.length) % lengths.length], events: switched(options.ereignisse || "teils", turn), works: switched(options.werke, turn + 1), gifts: switched(options.gaben, turn + 2),
            seed: 7001 + at * 13 + Number(options.start || 0), seats: seatsOf(n)
        })
    }
    return games
}

// Two play styles against each other, two games each with the same stack and swapped seats
export async function duel(a, b, count, options, numbers) {
    const results = await playAll(schedule(count, options, n => n % 2 ? [b, a] : [a, b], 2), options.faeden, numbers)
    const rows = results.map((result, n) => ({ win: winOf(result, n % 2), gap: result.players[n % 2].points - result.players[1 - n % 2].points, own: result.players[n % 2], other: result.players[1 - n % 2] }))
    return { wins: rows.map(row => row.win), gaps: rows.map(row => row.gap), own: rows.map(row => row.own), other: rows.map(row => row.other), problems: total(rows.map(row => row.own.notes.problems + row.other.notes.problems)) }
}

// In which round did the seat have this much of a contract? 0 if never
const roundOf = (result, at, id, need) => { const step = (result.reached[at][id] || []).find(one => one[0] >= need); return step ? step[1] : 0 }
// All cases in which nobody pursued the contract
const passers = (all, order, length) => all.filter(result => result.game.length === length && suits(order, result.game.scenario, length)).flatMap(result => result.players.map((player, at) => ({ result, at, own: result.common.concat(player.orders).some(one => one.id === order.id) }))).filter(one => !one.own)

// Who leads alone at the end of each round? null on a tie
function leads(result) {
    const lead = []
    for (const turn of result.turns) lead[turn.round - 1] = turn.points
    return lead.map(points => { const most = Math.max(...points); return points.filter(value => value === most).length > 1 ? null : points.indexOf(most) })
}

const builtKinds = people => KINDS.map(kind => mean(people.map(one => one.notes.kinds[kind] || 0)).toFixed(1))
const shorts = KINDS.map(id => id.slice(0, 5)), rubrics = RUBRIC_IDS.map(id => id.slice(0, 6))
const about = people => [mean(people.map(one => one.points)).toFixed(0), ...RUBRIC_IDS.map(id => mean(people.map(one => one.tally[id])).toFixed(1)), ...builtKinds(people)]

// ---- Reports on played games ----

const REPORTS = {
    uebersicht(all) {
        const rows = []
        const row = (name, results) => {
            const people = results.flatMap(result => result.players), points = mean(people.map(one => one.points)), routes = results.flatMap(result => result.lengths), count = key => mean(people.map(one => one.notes[key])).toFixed(1)
            if (people.length) rows.push([name, results.length, points.toFixed(0), ...RUBRIC_IDS.map(id => percent(mean(people.map(one => one.tally[id])) / points)), ...builtKinds(people), mean(people.map(one => one.routes)).toFixed(1), rate(routes.map(length => length >= 4 ? 1 : 0)), mean(results.map(result => result.closed)).toFixed(1), count("trades"), count("keeps"), count("swaps")])
        }
        row("all", all)
        for (const length of LENGTHS) row(length, all.filter(result => result.game.length === length))
        for (const scene of SCENES) row(scene, all.filter(result => result.game.scenario === scene))
        for (const players of [2, 3, 4]) row(players + " players", all.filter(result => result.players.length === players))
        for (const [name, key] of [["events", "events"], ["works", "works"], ["gifts", "gifts"]]) for (const on of [true, false]) row((on ? "with " : "without ") + name, all.filter(result => result.game[key] === on))
        table(["", "games", "points", ...rubrics, ...shorts, "routes", "4 and up", "closed", "trades", "keeps", "swaps"], rows)
        const people = all.flatMap(result => result.players), each = key => RESOURCES.map((_, i) => mean(people.map(one => one.notes[key][i])).toFixed(1))
        table(["resources per person", ...RESOURCES], [["received", ...each("gained")], ["traded in", ...each("traded")]])
        console.log("Calculation problems: " + total(people.map(one => one.notes.problems)), people.map(one => one.notes.problem).find(Boolean) || "")
        table(["points", "10 %", "50 %", "90 %"], LENGTHS.map(length => { const list = all.filter(result => result.game.length === length).flatMap(result => result.players.map(one => one.points)).sort((a, b) => a - b); return [length, ...[0.1, 0.5, 0.9].map(part => list[Math.floor(part * list.length)] || "–")] }))
    },

    verlauf(all) {
        const rows = []
        for (const length of LENGTHS) for (const players of [2, 3, 4]) {
            const results = all.filter(result => result.game.length === length && result.players.length === players)
            if (!results.length) continue
            const late = results.flatMap(result => result.turns.filter(turn => turn.round > result.rounds * 2 / 3)), turns = results.flatMap(result => result.turns)
            const changes = results.map(result => leads(result).filter(seat => seat !== null).reduce((sum, seat, at, list) => sum + (at && list[at - 1] !== seat ? 1 : 0), 0))
            const ahead = results.map(result => { const seat = leads(result)[Math.floor(result.rounds * 2 / 3) - 1]; return typeof seat === "number" ? winOf(result, seat) : null }).filter(value => value !== null)
            const gaps = results.map(result => { const row = result.players.map(one => one.points).sort((a, b) => b - a); return row[0] - row[1] })
            rows.push([length, players, results.length, share(late.map(turn => turn.lost ? 1 : 0)), around(changes), share(ahead), mean(turns.map(turn => turn.built)).toFixed(2), mean(late.map(turn => turn.stock)).toFixed(1), mean(gaps).toFixed(1), mean(results.flatMap(result => result.players.map(one => one.points))).toFixed(0)])
        }
        table(["length", "players", "games", "expires in last third", "changes of lead", "leader after 2/3 wins", "builds per move", "stock late", "gap", "points"], rows)
    },

    auftraege(all) {
        const lists = { nebenbei: {}, eigen: {}, gemeinsam: {}, "Runde 1": {} }, lengths = LENGTHS.filter(length => all.some(result => result.game.length === length))
        const note = (name, id, length, value) => { const list = lists[name][id] = lists[name][id] || {}; (list[length] = list[length] || []).push(value) }
        for (const result of all) {
            const length = result.game.length
            result.players.forEach((player, at) => {
                for (const order of player.orders) note("eigen", order.id, length, order.done ? 1 : 0)
                for (const order of ORDERS) {
                    if (!suits(order, result.game.scenario, length)) continue
                    const round = roundOf(result, at, order.id, needOf(order.id, length))
                    note("Runde 1", order.id, length, round === 1 ? 1 : 0)
                    if (!result.common.concat(player.orders).some(one => one.id === order.id)) note("nebenbei", order.id, length, round ? 1 : 0)
                }
            })
            for (const order of result.common) note("gemeinsam", order.id, length, order.done.length / result.players.length)
        }
        const labels = { nebenbei: "incidental", eigen: "own", gemeinsam: "shared", "Runde 1": "round 1" }
        table(["contract", ...Object.keys(lists).flatMap(name => lengths.map(length => labels[name] + " " + length)), "cases"],
            ORDERS.map(order => [order.id, ...Object.keys(lists).flatMap(name => lengths.map(length => rate((lists[name][order.id] || {})[length]))), lengths.map(length => ((lists.nebenbei[order.id] || {})[length] || []).length).join("/")]))
    },

    plaetze(all) {
        const rows = []
        for (const players of [2, 3, 4]) for (const length of LENGTHS.concat("all")) {
            const results = all.filter(result => result.players.length === players && (length === "all" || result.game.length === length))
            if (results.length) rows.push([players + " players", length, results.length, ...[0, 1, 2, 3].map(seat => seat < players ? percent(mean(results.map(result => winOf(result, seat)))) + " / " + mean(results.map(result => result.players[seat].points)).toFixed(1) : ""), "±" + (100 * spread(results.map(result => winOf(result, 0)))).toFixed(0)])
        }
        table(["wins / points", "length", "games", "seat 1", "seat 2", "seat 3", "seat 4", ""], rows)
    },

    werke(all) {
        for (const length of LENGTHS) for (const players of [2, 3, 4]) {
            const results = all.filter(result => result.game.works && result.game.length === length && result.players.length === players), stats = {}
            if (!results.length) continue
            for (const id of WORK_IDS) stats[id] = { offered: 0, rounds: [], now: [], end: [], wins: [], margin: [] }
            for (const result of results) {
                const average = mean(result.players.map(one => one.points))
                for (const id of result.offered) {
                    const row = stats[id], work = result.works[id]
                    row.offered++
                    if (!work) continue
                    row.rounds.push(work.round)
                    row.now.push(work.now)
                    row.end.push(work.end)
                    row.wins.push(winOf(result, work.seat))
                    row.margin.push(result.players[work.seat].points - average)
                }
            }
            const built = Object.values(stats).flatMap(row => row.rounds), upTo = limit => rate(built.map(round => round <= limit ? 1 : 0))
            console.log(length + ", " + players + " players: built " + percent(built.length / total(Object.values(stats).map(row => row.offered))) + ", median round " + median(built) + ", of these in rounds 1 to 2 " + upTo(2) + ", 1 to 5 " + upTo(5) + ", 1 to 11 " + upTo(11))
            table(["work", "in game", "built", "round", "immediate", "final", "wins, fair " + percent(1 / players), "above average"], WORK_IDS.map(id => { const row = stats[id]; return [id, row.offered, row.offered ? percent(row.rounds.length / row.offered) : "–", median(row.rounds), mean(row.now).toFixed(1), mean(row.end).toFixed(1), rate(row.wins), around(row.margin)] }))
        }
    }
}

// Which objectives would someone reach on the side? Share of games, in brackets already in round 1
function needs(all) {
    for (const order of ORDERS) for (const length of LENGTHS) {
        const cases = passers(all, order, length)
        if (!cases.length) continue
        const highest = cases.map(one => { const list = one.result.reached[one.at][order.id] || []; return list.length ? list[list.length - 1][0] : 0 }), most = Math.max(...highest), step = most > 40 ? 5 : 1, cells = []
        for (let need = 1; need <= most; need += need === 1 && step > 1 ? step - 1 : step) {
            const part = mean(highest.map(have => have >= need ? 1 : 0)), early = mean(cases.map(one => roundOf(one.result, one.at, order.id, need) === 1 ? 1 : 0))
            if (part > 0.03 && part < 0.985) cells.push(need + ": " + percent(part) + (early > 0.004 ? " (" + percent(early) + ")" : ""))
        }
        console.log((order.id + " " + length).padEnd(24) + ("now " + needOf(order.id, length)).padEnd(11) + (cases.length + " cases").padEnd(12) + cells.join("   "))
    }
}

// Plays this many games for every requested player count. extra supplements each of them.
async function field(count, options, numbers, start, extra) {
    const games = []
    for (const players of crowdsOf(options)) games.push(...schedule(count, { ...options, start: start + players * 100000 + Number(options.start || 0) }, () => even(players, options)).map(game => ({ ...game, ...extra })))
    return playAll(games, options.faeden, numbers)
}

const EXPERIMENTS = {
    async uebersicht(count, options, numbers) { REPORTS.uebersicht(await field(count, options, numbers, 43000)) },
    async verlauf(count, options, numbers) { REPORTS.verlauf(await field(count, options, numbers, 13000)) },
    async auftraege(count, options, numbers) { REPORTS.auftraege(await field(count, options, numbers, 23000, { probe: "auftraege" })) },
    async werke(count, options, numbers) { REPORTS.werke(await field(count, { ...options, werke: "ja" }, numbers, 33000)) },
    async alles(count, options, numbers) {
        const all = options.lesen ? JSON.parse(readFileSync(options.lesen, "utf8")) : await field(count, options, numbers, 63000, { probe: "auftraege" })
        if (options.ablage) writeFileSync(options.ablage, JSON.stringify(all))
        for (const name of Object.keys(REPORTS)) REPORTS[name](all)
    },
    async ziele(count, options) { needs(JSON.parse(readFileSync(options.lesen, "utf8"))) },

    async stufen(count, options, numbers) {
        const rows = []
        for (const [a, b] of [["geselle", "lehrling"], ["meister", "geselle"], ["fuerst", "meister"], ["fuerst", "geselle"]].filter(pair => !options.paar || options.paar === pair.join("-"))) for (const length of lengthsOf(options)) {
            const { wins, gaps } = await duel({ level: a, style: "ausgewogen" }, { level: b, style: "ausgewogen" }, count, { ...options, laenge: length }, numbers)
            rows.push([a + " vs " + b, length, share(wins), around(gaps)])
            tell(...rows[rows.length - 1])
        }
        table(["pairing", "length", "wins", "lead"], rows)
    },

    async plaetze(count, options, numbers) { REPORTS.plaetze(await field(count, options, numbers, 83000)) },

    async strategien(count, options, numbers) {
        const names = Object.keys(STYLES), rows = [], chosen = options.stil ? options.stil.split(",") : names.slice(1)
        for (const name of chosen) {
            const wins = [], all = []
            for (const length of lengthsOf(options)) {
                const result = await duel({ level: options.stufe, style: name }, { level: options.stufe, style: "ausgewogen" }, count, { ...options, laenge: length }, numbers)
                wins.push(share(result.wins))
                all.push(...result.own)
            }
            rows.push([name, ...wins, ...about(all)])
            tell(name, ...wins)
        }
        table(["play style", ...lengthsOf(options), "points", ...rubrics, ...shorts], rows)
        if (options.stil) return
        const games = schedule(count * 2, options, n => [0, 1, 2, 3].map(i => ({ level: options.stufe, style: names[(n + i * (Math.floor(n / 7) % 6 + 1)) % 7] }))), wins = {}
        for (const result of await playAll(games, options.faeden, numbers)) result.game.seats.forEach((seat, at) => (wins[seat.style] = wins[seat.style] || []).push(winOf(result, at)))
        table(["four players, fair 25 %", "wins", "appearances"], names.filter(name => wins[name]).map(name => [name, share(wins[name]), wins[name].length]))
    },

    async figuren(count, options, numbers) {
        const rows = []
        for (const level of options.stufe ? [options.stufe] : LEVELS.map(level => level.id)) {
            const plain = []
            for (const character of CHARACTERS) {
                const { wins, own, other } = await duel({ level, style: character.id, character: character.id }, { level, style: "ausgewogen" }, count, options, numbers)
                plain.push(...other)
                rows.push([level + " " + character.id, share(wins), ...about(own)])
            }
            rows.push([level + " ausgewogen", "", ...about(plain)])
        }
        table(["figure", "wins", "points", ...rubrics, ...shorts], rows)
    },

    async ereignisse(count, options, numbers) {
        const now = {}, before = {}
        for (const players of crowdsOf(options)) for (const result of await playAll(schedule(count, { ...options, ereignisse: "ja", start: 53000 + Number(options.start || 0) }, () => new Array(players).fill({ level: options.stufe, style: "ausgewogen", skill: { noise: 0, sight: 1 } })).map(game => ({ ...game, probe: "ereignisse" })), options.faeden, numbers)) {
            for (const probe of result.probes) { const list = probe.ahead ? before : now; (list[probe.event] = list[probe.event] || []).push(probe.changed ? 1 : 0) }
        }
        table(["event", "changes the best move", "cases", "in the round before", "cases"], EVENTS.map(event => [event.id, share(now[event.id] || []), (now[event.id] || []).length, share(before[event.id] || []), (before[event.id] || []).length]))
    },

    async gaben(count, options, numbers) {
        for (const length of lengthsOf(options)) {
            const rows = []
            for (const gift of GIFTS) {
                if (options.gabe && !options.gabe.split(",").includes(gift.id)) continue
                // The other person loses their figure right after dealing. Adelheid's contract they would already have by then.
                const other = PEOPLE.find(id => id !== gift.id && id !== "adelheid")
                const { wins, gaps, own } = await duel({ level: options.stufe, style: "ausgewogen", character: gift.id }, { level: options.stufe, style: "ausgewogen", character: other, noGift: true }, count, { ...options, laenge: length, gaben: "ja" }, numbers)
                tell(gift.id, share(wins), around(gaps))
                rows.push([gift.id, share(wins), around(gaps), mean(own.map(one => one.notes.swaps)).toFixed(1), mean(own.map(one => one.notes.trades)).toFixed(1), ...builtKinds(own)])
            }
            console.log(length)
            table(["gift", "wins", "lead", "swaps", "trades", ...shorts], rows)
        }
    },

    async ki(count, options, numbers) {
        const rows = []
        for (const length of lengthsOf(options)) {
            const { wins, gaps, problems } = await duel({ level: options.stufe, style: "ausgewogen" }, { level: options.stufe, style: "ausgewogen", brain: options.gegen }, count, { ...options, laenge: length }, numbers)
            rows.push([length, share(wins), around(gaps), problems])
        }
        table(["length", "wins", "lead", "problems"], rows)
    },

    async werte(count, options, numbers) {
        const rows = []
        for (const text of options.werte.split(";")) {
            const hopes = Object.fromEntries(text.split("+").map(one => { const [name, value] = one.split(":"); return [name, Number(value)] }))
            const { wins, gaps } = await duel({ level: options.stufe, style: "ausgewogen", hopes }, { level: options.stufe, style: "ausgewogen" }, count, options, numbers)
            rows.push([text, share(wins), around(gaps)])
            tell(...rows[rows.length - 1])
        }
        table(["value", "wins", "lead"], rows)
    }
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
    const name = process.argv[2], options = { partien: 200, faeden: 3, stufe: name === "figuren" ? "" : "meister" }
    for (const text of process.argv.slice(3)) { const [key, value] = text.split("="); options[key] = value }
    options.faeden = Math.min(4, Number(options.faeden))
    if (!EXPERIMENTS[name]) { console.log("Experiments: " + Object.keys(EXPERIMENTS).join(", ")); process.exit(1) }
    const numbers = options.zahlen ? JSON.parse(readFileSync(options.zahlen, "utf8")) : {}, begun = Date.now()
    console.log("Experiment \"" + name + "\", " + options.partien + " games per row, " + JSON.stringify(options) + "\n")
    await EXPERIMENTS[name](Number(options.partien), options, numbers)
    console.log(((Date.now() - begun) / 1000).toFixed(0) + " s")
}
