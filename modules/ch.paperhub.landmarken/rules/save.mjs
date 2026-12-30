// Game storage: open games, finished games, progress, statistics and settings in one file.
// It is written with writeShelf(shelf). It is only read through parseShelf, which takes over nothing unchecked.
//
//   shelf = { games: [{ id, savedAt, state }], active: id | null, finished: [record], stats, chronicle, days, honors, best, prefs, nextId }
//   record = { id, at, scenario, length, rounds, chapter, day, advised, works: [{ id, owner }], winners: [seat], ranking: [[seat]],
//                 players: [{ name, coat, kind, character, level, points, buildings, tally }],
//                 news: { honors: [id], seals: [0..2], best } }                                                        newest first
//   stats = { games, scenarios: { id: count }, lengths, levels, characters: { id: { played, won } }, works: { id: count },
//             record: null | { points, name, scenario, length, at } }
//     games, scenarios and works (masterpieces built by humans) count every finished game.
//     levels counts games with exactly one human, by the strongest level at the table. characters and lengths count all humans.
//     record is the highest score of a human.
//   chronicle = { chapter: { seals: [bool ×3], alone: [bool ×3], points } }       alone: without advice, points: highest score
//   days = { day: { first, best, plays } }, first and best: { points, won, advised }, at most MAX_DAYS
//   honors = { id: time of the award }
//   best = { "scenario/length/0|1": { points, name, at } }                        0 without, 1 with masterpieces
//   prefs belongs to the interface: an object of simple values, at most four levels deep.
//   Times are milliseconds (Date.now()), ids of games are integers from 1.
//
// What a finished game counts is decided by finishGame in one single place:
//                             games     levels, characters, lengths   best scores, achievements   day and seals
//   free game                 yes       yes                           yes                         –
//   day, first finish         yes       yes                           yes                         first and best
//   day, repeated             yes       only a first win              no                          best only
//   chapter, first finish     yes       yes                           no                          seals
//   chapter, repeated         yes       only a first win              no                          seals
//   with advice               yes       no                            no                          with a note
// "Only a first win" means: it counts where there is none yet. This way no badge of honour is lost on the second attempt.

import { TILES, plainRotation } from "./tiles.mjs"
import { BALANCE, LENGTHS, RUBRICS } from "./balance.mjs"
import { firstTurn, kindOf } from "./buildings.mjs"
import { giftOf } from "./gifts.mjs"
import { SCENARIOS, scenarioById } from "./scenarios.mjs"
import { EVENTS } from "./events.mjs"
import { CHARACTERS, LEVELS, characterById, coatById, levelById } from "./characters.mjs"
import { orderById } from "./orders.mjs"
import { WORKS } from "./works.mjs"
import { chapterById, chapterTitle, goalsOf, suitsChapter } from "./chronicle.mjs"
import { dayTitle, isDay } from "./daily.mjs"
import { freshHonors, honorById } from "./honors.mjs"
import { CELLS, SIZE, cellOf, createBoard, fits, fitsAnywhere, frontier, isPath, put } from "./board.mjs"
import { VERSION, resultOf, shortName, storeLimitOf, totalTurns } from "./engine.mjs"
import { listText } from "./words.mjs"

export const SCHEMA = 1
export const MAX_GAMES = 6
export const MAX_FINISHED = 30
export const MAX_DAYS = 400
const RESTING_LOG = 8       // games that are currently resting keep this many turns of the history

// ---- Checking ----

const isObject = value => typeof value === "object" && value !== null && !Array.isArray(value)
const isInt = (value, low, high) => typeof value === "number" && value >= low && value <= high && Math.floor(value) === value
const isList = (value, most, test) => Array.isArray(value) && value.length <= most && value.every(test)
const isText = (value, most) => typeof value === "string" && value.length > 0 && value.length <= most
const isName = value => typeof value === "string" && shortName(value) !== ""
const isLength = value => LENGTHS.some(length => length.id === value)
const isWork = value => WORKS.some(work => work.id === value)
const isTile = value => isInt(value, 0, TILES.length - 1)
const isEvent = value => value === null || EVENTS.some(event => event.id === value)
const allDifferent = list => list.every((value, at) => list.indexOf(value) === at)
const isTime = value => isInt(value, 0, 8e15)      // room for savedAt + 1 remains above it, see putGame
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
const BIG = 1e6

// Aborts the check of one part. Only attempt catches it.
function demand(condition) { if (!condition) throw new Error("ungültig") }
function attempt(read, raw) { try { return read(raw) } catch (error) { return null } }

function readTally(raw, points) {
    demand(isObject(raw) && isInt(points, 0, BIG))
    const tally = {}
    let sum = 0
    for (const rubric of RUBRICS) {
        demand(isInt(raw[rubric.id], 0, BIG))
        tally[rubric.id] = raw[rubric.id]
        sum += raw[rubric.id]
    }
    demand(sum === points)
    return tally
}

// Names that are too long are shortened.
function readPerson(raw) {
    demand(isObject(raw) && isName(raw.name) && coatById(raw.coat) && characterById(raw.character))
    demand(raw.kind === "computer" ? levelById(raw.level) : raw.kind === "mensch" && raw.level === null)
    return { name: shortName(raw.name), coat: raw.coat, kind: raw.kind, character: raw.character, level: raw.level }
}

// Every character and every coat of arms sits at the table at most once.
function readTable(raw, read) {
    demand(isList(raw, 4, isObject) && raw.length > 1)
    const players = raw.map(read)
    demand(allDifferent(players.map(player => player.coat)) && allDifferent(players.map(player => player.character)))
    return players
}

function readPlayer(raw) {
    const player = readPerson(raw)
    demand(isList(raw.goods, 4, amount => isInt(amount, 0, BIG)) && raw.goods.length === 4)       // the limit follows from the buildings
    demand(raw.hold === null || isTile(raw.hold))
    demand(isList(raw.orders, 5, order => isObject(order) && orderById(order.id) && typeof order.done === "boolean"))
    demand(isInt(raw.routes, 0, BIG) && isInt(raw.areas, 0, BIG))
    return Object.assign(player, {
        goods: raw.goods.slice(), points: raw.points, tally: readTally(raw.tally, raw.points), hold: raw.hold,
        orders: raw.orders.map(order => ({ id: order.id, done: order.done })), routes: raw.routes, areas: raw.areas
    })
}

// Building twice is only allowed in a round with an event.
function mostBuilds(state, turn) {
    return state.setup.events && (Math.floor(turn / state.players.length) + 1) % BALANCE.eventEvery === 0 ? BALANCE.events.zimmerleute.builds : 1
}

// Replays the placing: every tile must have fitted at its time.
function readTiles(raw, state) {
    const count = state.players.length, board = createBoard([]), builds = []
    demand(isList(raw, CELLS, isObject) && raw.length > 0)
    const starts = raw.filter(entry => entry.turn === -1).length
    demand(starts > 0 && raw.length - starts === state.turn + (state.phase === "bauen" ? 1 : 0))
    return raw.map((entry, at) => {
        demand(isInt(entry.x, 0, SIZE - 1) && isInt(entry.y, 0, SIZE - 1) && isTile(entry.tile) && isInt(entry.rot, 0, 3))
        const cell = cellOf(entry.x, entry.y), turn = at < starts ? -1 : at - starts, tile = TILES[entry.tile]
        demand(plainRotation(tile, entry.rot) === entry.rot && entry.turn === turn && entry.by === (turn < 0 ? -1 : turn % count))
        demand(at === 0 || fits(board, cell, entry.tile, entry.rot))
        put(board, cell, entry.tile, entry.rot)
        let building = null
        if (entry.building !== null) {
            const own = entry.building
            demand(isObject(own) && kindOf(own.kind) && kindOf(own.kind).fits(tile.edges))
            const first = firstTurn(own), turns = first === own.turn ? [first] : [first, own.turn]
            demand(isInt(own.turn, 0, state.turn) && isInt(first, Math.max(0, turn), own.turn) && (turns.length === 1 || kindOf(own.kind).from))
            for (const one of turns) {
                builds[one] = (builds[one] || 0) + 1
                demand(own.owner === one % count && builds[one] <= mostBuilds(state, one))
            }
            building = { kind: own.kind, owner: own.owner, turn: own.turn, first: first }
        }
        return { x: entry.x, y: entry.y, tile: entry.tile, rot: entry.rot, by: entry.by, turn: turn, building: building }
    })
}

// Every built masterpiece stands on exactly one tile, a free one on none.
function readWorks(raw, state) {
    demand(isList(raw, state.setup.works ? WORKS.length : 0, work => isObject(work) && isWork(work.id)) && allDifferent(raw.map(work => work.id)))
    for (const entry of state.tiles) if (entry.building !== null && kindOf(entry.building.kind).work) demand(raw.some(work => work.id === entry.building.kind))
    return raw.map(work => {
        const built = state.tiles.filter(entry => entry.building !== null && entry.building.kind === work.id)
        demand(work.owner === null ? work.turn === null && !built.length : built.length === 1 && built[0].building.owner === work.owner && built[0].building.turn === work.turn)
        return { id: work.id, owner: work.owner, turn: work.turn }
    })
}

function readShares(raw, state) {
    const count = state.players.length
    demand(isObject(raw) && isInt(raw.turn, 0, state.turn) && isList(raw.players, count, seat => isInt(seat, 0, count - 1)) && raw.players.length > 0 && allDifferent(raw.players))
    demand(isList(raw.points, count, points => isInt(points, 0, BIG)) && raw.points.length === raw.players.length)
    return { turn: raw.turn, players: raw.players.slice(), points: raw.points.slice() }
}

function readRoutes(raw, state) {
    const board = createBoard(state.tiles), seen = []
    demand(Array.isArray(raw))
    const routes = raw.map(route => {
        const shares = readShares(route, state)
        demand((route.kind === "strasse" || route.kind === "wasser") && isInt(route.a, 0, CELLS - 1) && isInt(route.b, route.a + 1, CELLS - 1))
        demand(isList(route.path, CELLS, cell => isInt(cell, 0, CELLS - 1)) && allDifferent(route.path) && route.path.length === route.length && isPath(board, route.kind, route.path))
        demand(route.path[0] === route.a && route.path[route.length - 1] === route.b)
        for (const seat of shares.players) seen.push([route.kind, route.a, route.b, seat].join())
        return Object.assign({ kind: route.kind, a: route.a, b: route.b, length: route.length, path: route.path.slice() }, shares)
    })
    demand(allDifferent(seen))
    return routes
}

function readAreas(raw, state) {
    demand(Array.isArray(raw))
    const areas = raw.map(area => {
        const shares = readShares(area, state)
        demand((area.kind === "F" || area.kind === "B") && isInt(area.key, 0, CELLS * 4 - 1) && isInt(area.size, 1, state.tiles.length) && typeof area.open === "boolean")
        demand(!area.open || state.phase === "ende")
        return Object.assign({ key: area.key, kind: area.kind, size: area.size, open: area.open }, shares)
    })
    demand(allDifferent(areas.map(area => area.key)))
    return areas
}

// The history only serves the display. Unreadable entries are dropped, the game stays.
function readLog(raw, state) {
    const count = state.players.length
    if (!Array.isArray(raw)) return []
    const isPoint = point => isObject(point) && isInt(point.x, 0, SIZE - 1) && isInt(point.y, 0, SIZE - 1)
    const isItem = item => isObject(item) && isText(item.kind, 20) && isInt(item.player, 0, count - 1) && isText(item.text, 300)
        && (item.points === undefined ? item.rubric === undefined : isInt(item.points, 0, BIG) && RUBRICS.some(rubric => rubric.id === item.rubric))
        && (item.goods === undefined || isList(item.goods, 4, amount => isInt(amount, -99, 99)) && item.goods.length === 4)
        && (item.lost === undefined || isList(item.lost, 4, amount => isInt(amount, 0, 99)) && item.lost.length === 4)
        && (item.order === undefined || orderById(item.order) !== null && typeof item.common === "boolean" && typeof item.first === "boolean")
        && (item.cells === undefined || isList(item.cells, CELLS, isPoint))
    return raw.filter(entry => isObject(entry) && isInt(entry.turn, 0, state.turn) && isInt(entry.player, 0, count - 1) && isList(entry.items, 200, isItem))
        .slice(-40).map(entry => ({
            turn: entry.turn, player: entry.player, items: entry.items.map(item => {
                const line = { kind: item.kind, player: item.player }
                if (item.lost !== undefined) line.lost = item.lost.slice()
                if (item.points !== undefined) { line.rubric = item.rubric; line.points = item.points }
                if (item.goods !== undefined) line.goods = item.goods.slice()
                line.text = item.text
                if (item.cells !== undefined) line.cells = item.cells.map(point => ({ x: point.x, y: point.y }))
                if (item.order !== undefined) { line.order = item.order; line.common = item.common; line.first = item.first }
                return line
            })
        }))
}

function readChecked(raw) {
    demand(isObject(raw) && raw.version === VERSION && isInt(raw.seed, 0, 4294967295) && isInt(raw.rng, 0, 4294967295))
    demand(isObject(raw.setup) && scenarioById(raw.setup.scenario) && isLength(raw.setup.length))
    demand(["events", "works", "gifts"].every(key => typeof raw.setup[key] === "boolean") && typeof raw.advised === "boolean")
    demand(isInt(raw.rounds, 1, 99) && (raw.phase === "legen" || raw.phase === "bauen" || raw.phase === "ende"))
    const setup = { scenario: raw.setup.scenario, length: raw.setup.length, events: raw.setup.events, works: raw.setup.works, gifts: raw.setup.gifts, chapter: null, day: null }
    const state = {
        version: VERSION, seed: raw.seed, rng: raw.rng, setup: setup, advised: raw.advised,
        round: raw.round, rounds: raw.rounds, turn: raw.turn, current: raw.current, phase: raw.phase, players: readTable(raw.players, readPlayer)
    }
    // A chapter that no longer exists or does not match, and an invalid day, turn into a free game.
    if (suitsChapter(chapterById(raw.setup.chapter), setup, state.players)) setup.chapter = raw.setup.chapter
    else if (isDay(raw.setup.day) && state.players.every((player, seat) => (player.kind === "mensch") === (seat === 0))) setup.day = raw.setup.day
    const count = state.players.length, total = totalTurns(state), over = raw.phase === "ende"
    demand(isInt(raw.turn, 0, over ? total : total - 1))
    demand(raw.round === Math.min(state.rounds, Math.floor(raw.turn / count) + 1) && raw.current === (raw.turn === total ? count - 1 : raw.turn % count))

    demand(isList(raw.stack, 999, isTile) && isList(raw.display, 3, tile => tile === null || isTile(tile)) && raw.display.length === 3)
    state.stack = raw.stack.slice()
    state.display = raw.display.slice()
    state.tiles = readTiles(raw.tiles, state)
    state.works = readWorks(raw.works, state)
    state.players.forEach((player, seat) => demand(player.goods.every(amount => amount <= storeLimitOf(state, seat))))
    const holds = state.players.filter(player => player.hold !== null).length, laid = state.tiles.filter(entry => entry.turn >= 0).length
    demand(state.stack.length + state.display.filter(tile => tile !== null).length + holds + laid === total + BALANCE.spareTiles + count)

    const used = raw.used, gift = giftOf(state, state.current)
    demand(isObject(used) && ["hold", "swap", "fair"].every(key => typeof used[key] === "boolean") && (!used.fair || gift.fair) && (!used.hold || !used.swap || gift.both))
    demand(used.builds === state.tiles.filter(entry => entry.building !== null && entry.building.turn === state.turn).length)
    state.used = { hold: used.hold, swap: used.swap, fair: used.fair, builds: used.builds }
    const last = state.tiles[state.tiles.length - 1]
    if (raw.phase === "bauen") demand(isObject(raw.placed) && raw.placed.x === last.x && raw.placed.y === last.y)
    else demand(raw.placed === null)
    state.placed = raw.phase === "bauen" ? { x: last.x, y: last.y } : null

    demand(isList(raw.orders, 5, order => isObject(order) && orderById(order.id) && isList(order.done, count, seat => isInt(seat, 0, count - 1)) && allDifferent(order.done)))
    demand(raw.orders.every(order => isList(order.rounds, count, (round, at) => isInt(round, at ? order.rounds[at - 1] : 1, state.round)) && order.rounds.length === order.done.length))
    state.orders = raw.orders.map(order => ({ id: order.id, done: order.done.slice(), rounds: order.rounds.slice() }))
    demand(allDifferent(state.players.reduce((ids, player) => ids.concat(player.orders.map(order => order.id)), state.orders.map(order => order.id))))

    state.routes = readRoutes(raw.routes, state)
    state.areas = readAreas(raw.areas, state)
    state.players.forEach((player, seat) => {
        const mine = entry => entry.players.indexOf(seat) >= 0
        demand(player.routes === state.routes.filter(mine).length && player.areas === state.areas.filter(mine).length)
    })
    demand(isEvent(raw.event) && isEvent(raw.nextEvent) && (setup.events || raw.event === null && raw.nextEvent === null))
    state.event = raw.event
    state.nextEvent = raw.nextEvent
    // Whoever's turn it is must be able to place. A game is only over prematurely if nothing fits at all.
    if (raw.phase !== "bauen" && raw.turn < total) {
        const board = createBoard(state.tiles), free = frontier(board), usable = state.display.concat(state.players[state.current].hold)
        demand((over ? usable.concat(state.stack) : usable).some(tile => tile !== null && fitsAnywhere(board, tile, free)) !== over)
    }
    state.log = readLog(raw.log, state)
    state.result = over ? resultOf(state) : null
    return state
}

// Checked copy of a game or null. Never throws.
export function readState(raw) { return attempt(readChecked, raw) }

function readFinished(raw) {
    demand(isObject(raw) && isInt(raw.id, 1, 9e15) && isTime(raw.at) && scenarioById(raw.scenario) && isLength(raw.length) && isInt(raw.rounds, 1, 99))
    const players = readTable(raw.players, readPerson), count = players.length, isSeat = seat => isInt(seat, 0, count - 1)
    demand(isList(raw.ranking, count, group => isList(group, count, isSeat) && group.length > 0))
    const seats = raw.ranking.reduce((all, group) => all.concat(group), []), news = raw.news
    demand(seats.length === count && allDifferent(seats) && typeof raw.advised === "boolean")
    demand(isList(raw.works, WORKS.length, work => isObject(work) && isWork(work.id) && (work.owner === null || isSeat(work.owner))) && allDifferent(raw.works.map(work => work.id)))
    demand(isObject(news) && Array.isArray(news.honors) && isList(news.seals, 3, seal => isInt(seal, 0, 2)) && allDifferent(news.seals) && typeof news.best === "boolean")
    return {
        id: raw.id, at: raw.at, scenario: raw.scenario, length: raw.length, rounds: raw.rounds,
        chapter: chapterById(raw.chapter) ? raw.chapter : null, day: isDay(raw.day) ? raw.day : null, advised: raw.advised, works: raw.works.map(work => ({ id: work.id, owner: work.owner })),
        winners: raw.ranking[0].slice(), ranking: raw.ranking.map(group => group.slice()),
        players: raw.players.map((player, seat) => {
            demand(isInt(player.buildings, 0, CELLS))
            return Object.assign(players[seat], { points: player.points, buildings: player.buildings, tally: readTally(player.tally, player.points) })
        }),
        news: { honors: news.honors.filter((id, at) => honorById(id) !== null && news.honors.indexOf(id) === at), seals: news.seals.slice(), best: news.best }
    }
}

const SCORED = [["lengths", LENGTHS], ["levels", LEVELS], ["characters", CHARACTERS]]       // { played, won } per id

function emptyStats() {
    const stats = { games: 0, scenarios: {}, lengths: {}, levels: {}, characters: {}, works: {}, record: null }
    for (const scenario of SCENARIOS) stats.scenarios[scenario.id] = 0
    for (const pair of SCORED) for (const entry of pair[1]) stats[pair[0]][entry.id] = { played: 0, won: 0 }
    for (const work of WORKS) stats.works[work.id] = 0
    return stats
}

function readStats(raw) {
    const stats = emptyStats(), number = value => isInt(value, 0, 9e15) ? value : 0
    if (!isObject(raw)) return stats
    stats.games = number(raw.games)
    for (const key of ["scenarios", "works"]) if (isObject(raw[key])) for (const id of Object.keys(stats[key])) stats[key][id] = number(raw[key][id])
    for (const pair of SCORED) if (isObject(raw[pair[0]])) for (const one of pair[1]) {
        const entry = raw[pair[0]][one.id]
        if (isObject(entry)) stats[pair[0]][one.id] = { played: number(entry.played), won: Math.min(number(entry.won), number(entry.played)) }
    }
    const best = raw.record
    if (isObject(best) && isInt(best.points, 0, BIG) && isName(best.name) && scenarioById(best.scenario) && isLength(best.length) && isTime(best.at)) {
        stats.record = { points: best.points, name: shortName(best.name), scenario: best.scenario, length: best.length, at: best.at }
    }
    return stats
}

// ---- Reading progress: every entry is checked individually and dropped individually. ----

function readEntries(raw, isKey, read) {
    const entries = {}
    if (isObject(raw)) for (const key of Object.keys(raw)) {
        const entry = isKey(key) ? attempt(read, raw[key]) : null
        if (entry !== null) entries[key] = entry
    }
    return entries
}

function readChapter(raw) {
    const isSeals = list => isList(list, 3, seal => typeof seal === "boolean") && list.length === 3
    demand(isObject(raw) && isSeals(raw.seals) && isSeals(raw.alone) && raw.alone.every((seal, at) => !seal || raw.seals[at]) && isInt(raw.points, 0, BIG))
    return { seals: raw.seals.slice(), alone: raw.alone.slice(), points: raw.points }
}

function readTry(raw) {
    demand(isObject(raw) && isInt(raw.points, 0, BIG) && typeof raw.won === "boolean" && typeof raw.advised === "boolean")
    return { points: raw.points, won: raw.won, advised: raw.advised }
}

// Order of two attempts: without advice before with advice, then win before loss, then points
function isBetter(one, other) {
    if (one.advised !== other.advised) return other.advised
    return one.won === other.won ? one.points > other.points : one.won
}

function readDay(raw) {
    demand(isObject(raw) && isInt(raw.plays, 1, 9e15))
    const entry = { first: readTry(raw.first), best: readTry(raw.best), plays: raw.plays }
    demand(!isBetter(entry.first, entry.best))
    return entry
}

function readBest(raw) {
    demand(isObject(raw) && isInt(raw.points, 0, BIG) && isName(raw.name) && isTime(raw.at))
    return { points: raw.points, name: shortName(raw.name), at: raw.at }
}
const isBestKey = key => { const parts = key.split("/"); return parts.length === 3 && scenarioById(parts[0]) !== null && isLength(parts[1]) && (parts[2] === "0" || parts[2] === "1") }

function readHonor(raw) { demand(isTime(raw)); return raw }

// Too many days: the earliest dates go first.
function latestDays(days) {
    const keys = Object.keys(days)
    if (keys.length <= MAX_DAYS) return days
    const oldest = keys.slice().sort().slice(0, keys.length - MAX_DAYS), rest = {}
    for (const key of keys) if (oldest.indexOf(key) < 0) rest[key] = days[key]
    return rest
}

function readValue(raw, depth) {
    if (raw === null || typeof raw === "boolean") return raw
    if (typeof raw === "number") return isFinite(raw) ? raw : null
    if (typeof raw === "string") return raw.slice(0, 200)
    if (depth === 0 || typeof raw !== "object") return null
    if (Array.isArray(raw)) return raw.slice(0, 40).map(value => readValue(value, depth - 1))
    const copy = {}
    for (const key of Object.keys(raw).slice(0, 40)) if (key !== "__proto__") copy[key] = readValue(raw[key], depth - 1)
    return copy
}

// ---- Storage ----

export function emptyShelf() { return { games: [], active: null, finished: [], stats: emptyStats(), chronicle: {}, days: {}, honors: {}, best: {}, prefs: {}, nextId: 1 } }

// What did not exist in older stores: the first building turn and the counter of the easiest level. If it is missing, nothing is damaged.
const ADDED = ["first", "lehrling"]

// repaired means: something was unusable and is now missing or set to its initial value.
export function parseShelf(text) {
    let raw = null
    try { raw = JSON.parse(text) } catch (error) { return null }
    if (!isObject(raw)) return null
    const shelf = emptyShelf(), ids = []
    for (const entry of Array.isArray(raw.games) ? raw.games : []) {
        const state = isObject(entry) && isInt(entry.id, 1, 9e15) && isTime(entry.savedAt) && ids.indexOf(entry.id) < 0 ? readState(entry.state) : null
        if (!state || shelf.games.length >= MAX_GAMES) continue
        if (gameOf(shelf, state.setup)) state.setup.chapter = state.setup.day = null       // at most one open one per chapter and day
        ids.push(entry.id)
        shelf.games.push({ id: entry.id, savedAt: entry.savedAt, state: state })
    }
    for (const entry of Array.isArray(raw.finished) ? raw.finished : []) {
        const record = attempt(readFinished, entry)
        if (!record || ids.indexOf(record.id) >= 0 || shelf.finished.length >= MAX_FINISHED) continue
        ids.push(record.id)
        shelf.finished.push(record)
    }
    shelf.active = shelf.games.some(game => game.id === raw.active) ? raw.active : null
    shelf.stats = readStats(raw.stats)
    shelf.chronicle = readEntries(raw.chronicle, key => chapterById(key) !== null, readChapter)
    shelf.days = latestDays(readEntries(raw.days, isDay, readDay))
    shelf.honors = readEntries(raw.honors, key => honorById(key) !== null, readHonor)
    shelf.best = readEntries(raw.best, isBestKey, readBest)
    shelf.prefs = isObject(raw.prefs) ? readValue(raw.prefs, 4) : {}
    shelf.nextId = ids.reduce((next, id) => Math.max(next, id + 1), isInt(raw.nextId, 1, 9e15) ? raw.nextId : 1)
    return { shelf: shelf, repaired: !isSame(shelf, raw) }
}

function isSame(a, b) {
    if (a === b) return true
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) return false
    return Object.keys(b).every(key => has(a, key)) && Object.keys(a).every(key => has(b, key) ? isSame(a[key], b[key]) : ADDED.indexOf(key) >= 0)
}

// ---- Writing ----

// The last written state as a tree { value, text, parts }. What has been the same object since then is taken over including its text.
// This works because nothing is changed in place. No WeakMap: it makes Qt 6.10.3 crash during garbage collection.
let written = null

// Only here does one look into the parts, everything else is a piece of text.
const SHAPE = { games: [{ state: { tiles: [], routes: [], log: [] } }], finished: [] }

function write(value, shape, former) {
    if (former && former.value === value) return former
    if (!shape || typeof value !== "object" || value === null) return { value: value, text: JSON.stringify(value), parts: [] }
    const old = former ? former.parts : []
    if (Array.isArray(value)) {
        let next = 0            // Lists grow at the front or back and lose entries, their order stays.
        const parts = value.map((item, index) => {
            for (let at = next; at < old.length; at++) if (old[at].value === item) { next = at + 1; return old[at] }
            return write(item, shape[0], old[index])
        })
        return { value: value, text: "[" + parts.map(part => part.text).join(",") + "]", parts: parts }
    }
    const parts = {}, keys = Object.keys(value).filter(key => value[key] !== undefined)
    for (const key of keys) parts[key] = write(value[key], shape[key], old[key])
    return { value: value, text: "{" + keys.map(key => JSON.stringify(key) + ":" + parts[key].text).join(",") + "}", parts: parts }
}

// the text of the storage for the file, character-identical to JSON.stringify(shelf)
export function writeShelf(shelf) {
    written = write(shelf, SHAPE, written)
    return written.text
}

// ---- Open games ----

export function isFull(shelf) { return shelf.games.length >= MAX_GAMES }

// The current game, the same for "Continue", table and library: { id, savedAt, state } or null
export function currentGame(shelf) {
    return shelf.games.find(game => game.id === shelf.active) || shelf.games.reduce((latest, game) => !latest || game.savedAt > latest.savedAt ? game : latest, null)
}

// The game not played for the longest time. It gives way when the storage is full.
export function oldestGame(shelf) { return shelf.games.reduce((old, game) => !old || game.savedAt < old.savedAt ? game : old, null) }

// The open game of the same chapter or day, or null. Free games have none.
export function gameOf(shelf, setup) {
    return shelf.games.find(game => setup.chapter && game.state.setup.chapter === setup.chapter || setup.day && game.state.setup.day === setup.day) || null
}

function rested(game) {
    return game.state.log.length <= RESTING_LOG ? game : { id: game.id, savedAt: game.savedAt, state: Object.assign({}, game.state, { log: game.state.log.slice(-RESTING_LOG) }) }
}

// Saves a game and makes it the active one. id null creates a new one, its id is then in active.
// A new game replaces the open one of the same chapter or day. If the storage is full, the one not played for longest gives way.
// The interface asks beforehand with gameOf and isFull. A game already counted does not come back.
export function putGame(shelf, id, state, now) {
    if (id !== null && shelf.finished.some(entry => entry.id === id)) return shelf
    const own = id === null ? shelf.nextId : id, twin = gameOf(shelf, state.setup)
    // If the clock jumps back, the game played last still counts as the newest.
    const entry = { id: own, savedAt: shelf.games.reduce((latest, game) => Math.max(latest, game.savedAt + 1), now), state: state }
    let games = shelf.games.filter(game => game.id === own || game !== twin).map(game => game.id === own ? entry : rested(game))
    if (games.indexOf(entry) < 0) {
        if (games.length >= MAX_GAMES) { const oldest = oldestGame({ games: games }); games = games.filter(game => game !== oldest) }
        games.push(entry)
    }
    return Object.assign({}, shelf, { games: games, active: own, nextId: Math.max(shelf.nextId, own + 1) })
}

export function dropGame(shelf, id) {
    return Object.assign({}, shelf, { games: shelf.games.filter(game => game.id !== id), active: shelf.active === id ? null : shelf.active })
}

// The same game again: { setup, players, seed } for newGame. Chapters and days begin exactly the same again.
// A free game gets the new start value seed, and on a rematch (rematch) the next player begins.
export function againOf(state, seed, rematch) {
    const players = state.players.map(player => ({ name: player.name, coat: player.coat, kind: player.kind, character: player.character, level: player.level }))
    if (state.setup.chapter || state.setup.day) return { setup: state.setup, players: players, seed: state.seed }
    return { setup: state.setup, players: rematch ? players.slice(1).concat(players[0]) : players, seed: seed }
}

// ---- Finishing ----

// setup.works is a switch, in the finished game entry a list of the masterpieces.
function bestKey(setup) { return setup.scenario + "/" + setup.length + "/" + (setup.works === true || setup.works.length > 0 ? 1 : 0) }

// Best score for this landscape and length, with or without masterpieces: { points, name, at } or null.
// setup: set-up of a game or a finished game from finished
export function bestOf(shelf, setup) { return shelf.best[bestKey(setup)] || null }

// Counts a finished game exactly once and removes it from the open ones. The entry is then in finished[0], what is new in news.
export function finishGame(shelf, id, now) {
    const game = shelf.games.find(entry => entry.id === id)
    if (!game || game.state.phase !== "ende") return shelf
    const next = dropGame(shelf, id)
    if (shelf.finished.some(entry => entry.id === id)) return next
    const state = game.state, setup = state.setup, stats = next.stats = readStats(shelf.stats)
    const record = {
        id: id, at: now, scenario: setup.scenario, length: setup.length, rounds: state.rounds,
        chapter: setup.chapter, day: setup.day, advised: state.advised, works: state.works.map(work => ({ id: work.id, owner: work.owner })),
        winners: state.result.winners.slice(), ranking: state.result.ranking.map(group => group.slice()),
        players: state.players.map((player, seat) => ({
            name: player.name, coat: player.coat, kind: player.kind, character: player.character, level: player.level, points: player.points,
            buildings: state.tiles.filter(entry => entry.building !== null && entry.building.owner === seat).length, tally: Object.assign({}, player.tally)
        })),
        news: { honors: [], seals: [], best: false }
    }
    const humans = record.players.map((player, seat) => seat).filter(seat => record.players[seat].kind === "mensch"), hasWon = seat => record.winners.indexOf(seat) >= 0
    const known = setup.chapter ? has(shelf.chronicle, setup.chapter) : setup.day ? has(shelf.days, setup.day) : false
    const counts = !state.advised && !known, ranked = counts && !setup.chapter && state.rounds === BALANCE.rounds[setup.length]
    const score = (entry, won) => { if (counts || won && !entry.won) { entry.played++; if (won) entry.won++ } }

    stats.games++
    stats.scenarios[setup.scenario]++
    for (const work of record.works) if (humans.indexOf(work.owner) >= 0) stats.works[work.id]++
    if (!state.advised && humans.length) {
        score(stats.lengths[setup.length], humans.some(hasWon))
        for (const seat of humans) score(stats.characters[record.players[seat].character], hasWon(seat))
        if (humans.length === 1) score(stats.levels[LEVELS.filter(level => record.players.some(player => player.level === level.id)).pop().id], hasWon(humans[0]))
    }
    if (ranked && humans.length) {
        const top = record.players[humans.reduce((best, seat) => record.players[seat].points > record.players[best].points ? seat : best)], former = bestOf(shelf, setup)
        if (!stats.record || top.points > stats.record.points) stats.record = { points: top.points, name: top.name, scenario: setup.scenario, length: setup.length, at: now }
        if (!former || top.points > former.points) {
            record.news.best = former !== null          // the first entry of a class is not yet a record
            next.best = Object.assign({}, shelf.best)
            next.best[bestKey(setup)] = { points: top.points, name: top.name, at: now }
        }
    }
    if (setup.day) {
        const own = { points: record.players[0].points, won: hasWon(0), advised: state.advised }, before = known ? shelf.days[setup.day] : null
        next.days = Object.assign({}, shelf.days)
        next.days[setup.day] = before ? { first: before.first, best: isBetter(own, before.best) ? own : before.best, plays: before.plays + 1 } : { first: own, best: own, plays: 1 }
        next.days = latestDays(next.days)
    }
    if (setup.chapter) {
        const before = known ? shelf.chronicle[setup.chapter] : { seals: [false, false, false], alone: [false, false, false], points: 0 }, reached = goalsOf(state).map(goal => goal.done)
        record.news.seals = [0, 1, 2].filter(n => reached[n] && !before.seals[n])
        next.chronicle = Object.assign({}, shelf.chronicle)
        next.chronicle[setup.chapter] = {
            seals: before.seals.map((seal, n) => seal || reached[n] === true), alone: before.alone.map((seal, n) => seal || reached[n] === true && !state.advised),
            points: Math.max(before.points, record.players[0].points)
        }
    }
    next.finished = [record].concat(shelf.finished).slice(0, MAX_FINISHED)
    // Badges of honour last: they read everything that this game has just changed.
    record.news.honors = freshHonors(record, state, next, ranked)
    if (record.news.honors.length) {
        next.honors = Object.assign({}, shelf.honors)
        for (const honor of record.news.honors) next.honors[honor] = now
    }
    return next
}

// One line for the library: first progress and whose turn it is, then which game
export function summaryOf(shelf) {
    const game = currentGame(shelf), others = shelf.games.length - 1
    let text = ""
    if (game) {
        const state = game.state, setup = state.setup
        text = (state.phase === "ende" ? "Partie beendet" : "Runde " + state.round + " von " + state.rounds + ", " + state.players[state.current].name + " am Zug")
        text += ", " + (setup.chapter ? chapterTitle(setup.chapter) : setup.day ? "Karte vom " + dayTitle(setup.day).split(", ")[1] : scenarioById(setup.scenario).name)
        if (others > 0) text += others === 1 ? ", 1 weitere Partie" : ", " + others + " weitere Partien"
    } else if (shelf.finished.length) {
        const last = shelf.finished[0], names = last.winners.map(seat => last.players[seat].name)
        text = "Letzte Partie: " + (names.length === last.players.length ? "Unentschieden" : listText(names) + (names.length > 1 ? " gewinnen" : " gewinnt")) + " mit " + last.players[last.winners[0]].points + " Punkten"
    }
    return text.length <= 120 ? text : text.slice(0, 119) + "…"
}
