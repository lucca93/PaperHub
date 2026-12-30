// One game of LANDMARKS. The state is a pure JSON object, every action returns a new one.
// Structure of the state and the actions: docs/LANDMARKS-STRUCTURE.md, section 10.

import { TILES, LANDMARKS, RESOURCES, plainRotation } from "./tiles.mjs"
import { BALANCE, RUBRICS } from "./balance.mjs"
import { BUILDINGS, costOf, firstTurn, isOnLandmark, kindOf, landmarkPointsOf, pointsOf, yieldOf } from "./buildings.mjs"
import { WORKS } from "./works.mjs"
import { giftOf } from "./gifts.mjs"
import { ruleOf, scenarioById } from "./scenarios.mjs"
import { eventById, EVENTS } from "./events.mjs"
import { chapterById, limitsOf } from "./chronicle.mjs"
import { createRandom, buildStack } from "./deck.mjs"
import { dealOrders, needOf, orderById, orderProgress, orderText } from "./orders.mjs"
import {
    AROUND, SIZE, allRegions, areaGains, buildCells, cellOf, createBoard, fits, fitsAnywhere, freshRoutes, frontier,
    hasNeighbour, placementsOf, pointOf, put, regionFacts, regionsAt, setBuilding, tileAt, touching
} from "./board.mjs"
import { CHARACTERS, COATS, levelById } from "./characters.mjs"
import { GOODS, goodsText, listText, pointsText } from "./words.mjs"

export const VERSION = 1
export const NAME_LIMIT = 14
const LOG_TURNS = 40

// ---- State ----

export function totalTurns(state) { return state.rounds * state.players.length }

// rounds after the current one, 0 in the last
export function roundsLeft(state) { return state.rounds - state.round }

export function shortName(name) { return Array.from(String(name || "").trim()).slice(0, NAME_LIMIT).join("").trim() }

function copyOf(state) {
    const next = Object.assign({}, state)
    next.stack = state.stack.slice()
    next.display = state.display.slice()
    next.players = state.players.map(player => Object.assign({}, player, {
        goods: player.goods.slice(), tally: Object.assign({}, player.tally), orders: player.orders.map(order => Object.assign({}, order))
    }))
    next.orders = state.orders.map(order => ({ id: order.id, done: order.done.slice(), rounds: order.rounds.slice() }))
    next.works = state.works.slice()
    next.tiles = state.tiles.slice()
    next.routes = state.routes.slice()
    next.areas = state.areas.slice()
    next.used = Object.assign({}, state.used)
    next.log = state.log.slice()
    return next
}

// Events of the game in their order. They follow solely from start value and scenario.
export function eventIn(state, round) {
    if (!state.setup.events || round % BALANCE.eventEvery !== 0 || round > state.rounds) return null
    const banned = scenarioById(state.setup.scenario).without
    const row = createRandom(state.seed ^ 0x5EED).shuffle(EVENTS.map(event => event.id).filter(id => banned.indexOf(id) < 0))
    return row[(round / BALANCE.eventEvery - 1) % row.length]
}

// Every id at most once at the table: wishes apply in order, whoever misses out gets the first free one.
function allot(wishes, list) {
    const ids = list.map(entry => entry.id), given = wishes.map((id, at) => ids.indexOf(id) >= 0 && wishes.indexOf(id) === at ? id : null)
    for (let i = 0; i < given.length; i++) if (given[i] === null) given[i] = ids.find(id => given.indexOf(id) < 0)
    return given
}

const chosen = (value, usual) => value === undefined ? usual : value
const unused = () => ({ hold: false, swap: false, fair: false, builds: 0 })

// options: the fields of setup and players: [{ name, coat, kind, character, level }]
export function newGame(options, seed) {
    const scenario = scenarioById(options.scenario), count = options.players.length
    if (!scenario || !BALANCE.rounds.hasOwnProperty(options.length) || count < 2 || count > 4) throw new Error("Ungültige Angaben für eine neue Partie")
    const setup = {
        scenario: scenario.id, length: options.length, events: !!options.events, works: !!options.works, gifts: !!options.gifts,
        chapter: chapterById(options.chapter) ? options.chapter : null, day: options.day || null
    }
    const limits = limitsOf(setup), rounds = limits.rounds || BALANCE.rounds[setup.length], random = createRandom(seed)
    const coats = allot(options.players.map(player => player.coat), COATS), characters = allot(options.players.map(player => player.character), CHARACTERS)
    // order of the fields as in save.mjs, so that reading and writing give the same text
    const state = {
        version: VERSION, seed: seed >>> 0, rng: 0, setup: setup, advised: false,
        round: 1, rounds: rounds, turn: 0, current: 0, phase: "legen",
        players: options.players.map((player, seat) => {
            const tally = {}, computer = player.kind === "computer"
            for (const rubric of RUBRICS) tally[rubric.id] = 0
            return {
                name: shortName(player.name) || "Person " + (seat + 1), coat: coats[seat], kind: computer ? "computer" : "mensch", character: characters[seat],
                level: computer ? (levelById(player.level) || { id: "meister" }).id : null,
                goods: (limits.goods || BALANCE.startGoods).map((amount, i) => Math.min(BALANCE.storeLimit, amount + BALANCE.seatBonus[seat][i])),
                points: 0, tally: tally, hold: null, orders: [], routes: 0, areas: 0
            }
        }),
        stack: buildStack(random, scenario.column, rounds * count + BALANCE.spareTiles + count), display: [null, null, null],
        tiles: scenario.start.map(entry => ({
            x: entry[1], y: entry[2], tile: TILES.findIndex(tile => tile.id === entry[0]), rot: entry[3], by: -1, turn: -1, building: null
        })),
        works: [], used: unused(), placed: null, orders: [], routes: [], areas: [], event: null, nextEvent: null, log: [], result: null
    }
    if (limits.orders !== false) {
        const own = chosen(limits.own, BALANCE.ownOrders[setup.length])
        const deal = dealOrders(random, scenario.id, setup.length, chosen(limits.common, BALANCE.commonOrders), state.players.map((player, seat) => own + (giftOf(state, seat).orders || 0)), limits.buildings)
        state.orders = deal.common.map(id => ({ id: id, done: [], rounds: [] }))
        state.players.forEach((player, seat) => { player.orders = deal.own[seat].map(id => ({ id: id, done: false })) })
    }
    if (setup.works) {
        const suited = WORKS.filter(work => !work.scenarios || work.scenarios.indexOf(scenario.id) >= 0).map(work => work.id)
        state.works = (limits.works || random.shuffle(suited).slice(0, BALANCE.workCount[setup.length])).map(id => ({ id: id, owner: null, turn: null }))
    }
    state.rng = random.value
    state.event = eventIn(state, 1)
    state.nextEvent = eventIn(state, 2)
    refill(state)
    ensureFit(state, [])
    return state
}

// ---- Bookings ----

// Books points and resources and records both in one line. entry.text receives "4 points and 1 gold" and returns the sentence.
// Whatever does not fit into storage is lost and gets its own line.
function award(state, items, entry) {
    const player = state.players[entry.player], item = { kind: entry.kind, player: entry.player }, lost = [0, 0, 0, 0], gains = []
    if (entry.points) {
        item.rubric = entry.rubric
        item.points = entry.points
        player.points += entry.points
        player.tally[entry.rubric] += entry.points
        gains.push(pointsText(entry.points))
    }
    if (entry.goods) {
        const limit = storeLimitOf(state, entry.player)
        item.goods = entry.goods.map((amount, i) => {
            const fitting = Math.min(amount, limit - player.goods[i])
            lost[i] = amount - fitting
            player.goods[i] += fitting
            return fitting
        })
        for (let i = 0; i < 4; i++) if (item.goods[i] > 0) gains.push(item.goods[i] + " " + GOODS[i])
    }
    item.text = entry.text(listText(gains) || "nichts")
    if (entry.cells) item.cells = entry.cells.map(pointOf)
    if (entry.order) Object.assign(item, entry.order)
    items.push(item)
    const amount = lost.reduce((sum, one) => sum + one, 0)
    if (amount) items.push({ kind: "verfall", player: entry.player, lost: lost, text: "Lager voll: " + goodsText(lost) + (amount === 1 ? " verfällt." : " verfallen.") })
}

const tell = (state, items, kind, text) => items.push({ kind: kind, player: state.current, text: text })

// ---- Property ----

// everything that belongs to a player, as entries from buildings.mjs and works.mjs
function ownKinds(state, seat) { return state.tiles.filter(entry => entry.building !== null && entry.building.owner === seat).map(entry => kindOf(entry.building.kind)) }

export function storeLimitOf(state, seat) {
    return ownKinds(state, seat).reduce((limit, kind) => kind.store ? Math.max(limit, BALANCE.buildings[kind.id].store) : limit, BALANCE.storeLimit)
}

export function income(state, player) {
    const sum = [0, 0, 0, 0]
    for (const entry of state.tiles) {
        if (entry.building === null || entry.building.owner !== player) continue
        const goods = yieldOf(state, player, entry.building.kind, TILES[entry.tile])
        for (let i = 0; i < 4; i++) sum[i] += goods[i]
    }
    return sum
}

// surcharges on new routes for freshRoutes
export function routeBoost(state) {
    const boost = { event: eventById(state.event).routeBonus || 0, long: ruleOf(state).route || null, roads: [], waters: [] }
    for (let seat = 0; seat < state.players.length; seat++) {
        const works = ownKinds(state, seat).filter(kind => kind.perRoute), sum = list => list.reduce((total, kind) => total + BALANCE.buildings[kind.id].perRoute, 0)
        boost.roads.push(sum(works.filter(kind => kind.perRoute === "alle")))
        boost.waters.push(sum(works))
    }
    return boost
}

// points for closing an area of this kind
export function closePoints(state, kind) { return chosen((ruleOf(state).close || {})[kind], BALANCE.areaClose) }

// ---- Bank ----

// Terms of the active player for planTrades: { rates: [h, s, n, g], fair }. fair: one trade still goes 1 for 1.
export function bankTerms(state) {
    const kinds = ownKinds(state, state.current), rate = kinds.some(kind => kind.trades) ? BALANCE.bankRateTrader : BALANCE.bankRate
    const all = Math.max(1, rate + (eventById(state.event).bank || 0)), work = kinds.find(kind => kind.goldRate)
    return { rates: [all, all, all, work ? Math.min(all, BALANCE.buildings[work.id].goldRate) : all], fair: !!giftOf(state, state.current).fair && !state.used.fair }
}

// Rate per resource for the next trade: this many the bank takes for 1.
export function bankRates(state) { const terms = bankTerms(state); return terms.fair ? [1, 1, 1, 1] : terms.rates }
// give: "holz", "stein", "nahrung" or "gold"
export function bankRate(state, give) { return bankRates(state)[RESOURCES.indexOf(give)] }

// The smallest trade that covers the cost, otherwise null: { gives, gets, actions }. At equal rates the most plentiful is given.
// With terms.fair the first trade at a rate above 1 goes 1 for 1 instead.
export function planTrades(goods, cost, terms) {
    const rates = terms.rates, fair = terms.fair, spare = goods.map((amount, i) => amount - cost[i])
    const run = first => {
        const left = spare.slice(), plan = { gives: [0, 0, 0, 0], gets: [0, 0, 0, 0], actions: [] }
        let open = fair
        const price = i => open && rates[i] > 1 ? 1 : rates[i]
        for (let get = 0; get < 4; get++) while (left[get] < 0) {
            let give = -1
            for (let i = 0; i < 4; i++) {
                if (left[i] < price(i) || first >= 0 && first !== i) continue
                if (give < 0 || price(i) < price(give) || price(i) === price(give) && left[i] > left[give]) give = i
            }
            if (give < 0) return null
            const amount = price(give), last = plan.actions[plan.actions.length - 1]
            if (amount < rates[give]) open = false
            first = -1
            left[give] -= amount
            left[get]++
            plan.gives[give] += amount
            plan.gets[get]++
            if (last && last.give === RESOURCES[give] && last.take === RESOURCES[get]) last.times++
            else plan.actions.push({ type: "tauschen", give: RESOURCES[give], take: RESOURCES[get], times: 1 })
        }
        return plan
    }
    if (!fair) return run(-1)
    // Which resource gets the cheap trade can decide whether it is enough.
    const sum = plan => plan.gives.reduce((total, amount) => total + amount, 0)
    return [0, 1, 2, 3].sort((a, b) => spare[b] - spare[a] || a - b).map(run).reduce((best, plan) => plan && (!best || sum(plan) < sum(best)) ? plan : best, null)
}

// trade of the active player for this cost: { gives: [h, s, n, g], gets: [h, s, n, g], actions } or null
export function tradePlan(state, cost) { return planTrades(state.players[state.current].goods, cost, bankTerms(state)) }

// ---- Display ----

function refill(state) {
    for (let i = 0; i < 3; i++) if (state.display[i] === null && state.stack.length) state.display[i] = state.stack.shift()
}

function renewDisplay(state) {
    const old = state.display.filter(tile => tile !== null)
    state.display = [null, null, null]
    state.stack = state.stack.concat(old)
    refill(state)
}

// Makes sure that the active player can place. If nothing in the whole pile fits any more, the game ends.
function ensureFit(state, items) {
    const board = createBoard(state.tiles), free = frontier(board), known = {}
    const usable = tile => {
        if (tile === null) return false
        if (known[tile] === undefined) known[tile] = fitsAnywhere(board, tile, free)
        return known[tile]
    }
    const ready = () => usable(state.players[state.current].hold) || state.display.some(usable)
    if (ready()) return
    if (!state.stack.some(usable)) {
        tell(state, items, "ende", "Kein Plättchen passt mehr auf die Karte. Die Partie endet früher.")
        finish(state, items)
        return
    }
    while (!ready()) renewDisplay(state)
    tell(state, items, "austausch", "Kein Plättchen passte. Die Auslage wurde kostenlos getauscht.")
}

// ---- Information ----

const NOT_NOW = "Das geht jetzt nicht."

function tileIn(state, slot) {
    if (slot === "merk") return state.players[state.current].hold
    return slot === 0 || slot === 1 || slot === 2 ? state.display[slot] : null
}

export function placements(state, slot) {
    const tile = state.phase === "legen" ? tileIn(state, slot) : null
    if (tile === null) return []
    const board = createBoard(state.tiles)
    return placementsOf(board, tile, frontier(board)).map(spot => ({ x: spot.cell % SIZE, y: Math.floor(spot.cell / SIZE), rots: spot.rots }))
}

// gold for a new display
export function swapCostOf(state, seat) { return chosen(giftOf(state, seat).swapCost, BALANCE.swapCost) }

// why the active player may not reserve or may not redraw the display, empty if it is possible
export function whyNotHold(state) {
    if (state.phase !== "legen") return NOT_NOW
    if (state.used.hold) return "Du hast in diesem Zug schon ein Plättchen gemerkt."
    if (state.used.swap && !giftOf(state, state.current).both) return "Du hast in diesem Zug schon neu ausgelegt."
    return state.players[state.current].hold === null ? "" : "Dein Merkplatz ist besetzt."
}
export function whyNotSwap(state) {
    if (state.phase !== "legen") return NOT_NOW
    if (state.used.swap) return "Du hast in diesem Zug schon neu ausgelegt."
    if (state.used.hold && !giftOf(state, state.current).both) return "Du hast in diesem Zug schon ein Plättchen gemerkt."
    if (state.players[state.current].goods[3] < swapCostOf(state, state.current)) return "Dir fehlt Gold für eine neue Auslage."
    return state.stack.length ? "" : "Der Stapel ist leer."
}

const missingFor = (goods, cost) => cost.map((amount, i) => Math.max(0, amount - goods[i]))

// whether a player's stock is enough, without a trade, for a building or masterpiece on a cell without a matching landmark
export function canAfford(state, seat, id) { return missingFor(state.players[seat].goods, costOf(state, seat, id)).every(amount => amount === 0) }

// what can still be built in this game: permitted buildings and free masterpieces
export function openKinds(state) {
    const allowed = limitsOf(state.setup).buildings
    return BUILDINGS.filter(kind => !allowed || allowed.indexOf(kind.id) >= 0).concat(state.works.filter(work => work.owner === null).map(work => kindOf(work.id)))
}

// how often the active player may still build on this turn
export function buildsLeft(state) { return state.phase === "ende" ? 0 : Math.max(0, (eventById(state.event).builds || 1) - state.used.builds) }

const inReach = state => buildCells(cellOf(state.placed.x, state.placed.y), giftOf(state, state.current).reach || 1)

// Why building is not allowed here, empty if it is. Cost does not count.
function obstacle(state, entry, kind, cells) {
    const tile = TILES[entry.tile]
    if (kind.from) {
        if (entry.building === null || entry.building.kind !== kind.from || entry.building.owner !== state.current) return kind.ground
        if (entry.building.turn === state.turn) return "Dieses Dorf steht erst seit diesem Zug."
    } else {
        if (entry.building !== null) return "Hier steht schon ein Gebäude."
        if (cells.indexOf(cellOf(entry.x, entry.y)) < 0) return "Du baust nur auf dem neuen Plättchen oder direkt daneben."
        if (!kind.fits(tile.edges)) return kind.ground
    }
    if (eventById(state.event).floods && (tile.edges.includes("R") || tile.edges.includes("M"))) return "Überschwemmung: Hier wird diese Runde nicht gebaut."
    return ""
}

// Listed are cells without a building within reach and own villages for the upgrade to a town.
//   work        masterpiece
//   points      points for building and landmark, new routes are only shown by preview
//   affordable  affordable without a trade   trade   only a trade with the bank covers the cost, see tradePlan
//   reason      why it is not possible here, empty if it is
export function buildOptions(state) {
    if (state.phase !== "bauen" || !buildsLeft(state)) return []
    const seat = state.current, goods = state.players[seat].goods, kinds = openKinds(state), cells = inReach(state), terms = bankTerms(state), options = []
    for (const entry of state.tiles) {
        const upgrade = entry.building !== null
        if (upgrade ? entry.building.kind !== "dorf" || entry.building.owner !== seat : cells.indexOf(cellOf(entry.x, entry.y)) < 0) continue
        const tile = TILES[entry.tile]
        for (const kind of kinds) {
            if (!!kind.from !== upgrade) continue
            const cost = costOf(state, seat, kind.id, tile), missing = missingFor(goods, cost), affordable = missing.every(amount => amount === 0)
            options.push({
                building: kind.id, work: !!kind.work, x: entry.x, y: entry.y, cost: cost, missing: missing, affordable: affordable,
                trade: !affordable && planTrades(goods, cost, terms) !== null, landmark: isOnLandmark(kind.id, tile),
                points: pointsOf(state, kind.id) + landmarkPointsOf(kind.id, tile), reason: obstacle(state, entry, kind, cells)
            })
        }
    }
    return options
}

export function sites(state) {
    const found = []
    for (const option of buildOptions(state)) {
        const last = found[found.length - 1]
        if (last && last.x === option.x && last.y === option.y) last.options.push(option)
        else found.push({ x: option.x, y: option.y, options: [option] })
    }
    return found
}

// Whoever fulfils a common contract in the first player's round also counts as first.
const isFirst = (order, round) => !order.rounds.length || order.rounds[0] === round

// worth: for fulfilled contracts the points received, otherwise the possible ones, without festival and cathedral
// first: common contract that counts as first or would still count now
export function progress(state, player) {
    const board = createBoard(state.tiles)
    const line = (id, common, done, first, worth) => {
        const need = needOf(id, state.setup.length)
        return {
            id: id, name: orderById(id).name, text: orderText(id, state.setup.length), common: common,
            have: done ? need : Math.min(need, orderProgress(id, state, player, board).have), need: need, done: done, first: first, worth: worth
        }
    }
    return state.orders.map(order => {
        const at = order.done.indexOf(player), first = isFirst(order, at < 0 ? state.round : order.rounds[at])
        return line(order.id, true, at >= 0, first, first ? BALANCE.orderFirst : BALANCE.orderLater)
    }).concat(state.players[player].orders.map(order => line(order.id, false, order.done, false, BALANCE.orderOwn)))
}

// points, then buildings including masterpieces, then leftover resources
export function standings(state) {
    const rows = state.players.map((player, seat) => ({ player: seat, points: player.points, buildings: ownKinds(state, seat).length, goods: player.goods.reduce((sum, amount) => sum + amount, 0) }))
    const order = (a, b) => b.points - a.points || b.buildings - a.buildings || b.goods - a.goods
    return rows.map(row => ({ player: row.player, points: row.points, rank: 1 + rows.filter(other => order(other, row) < 0).length }))
        .sort((a, b) => a.rank - b.rank || a.player - b.player)
}

// ---- Routes and areas ----

function placeName(board, cell, water) {
    const kind = board.building[cell] === null ? null : kindOf(board.building[cell])
    return kind && (water ? kind.water : kind.place) ? kind.name : LANDMARKS[tileAt(board, cell).landmark].name
}

const EXTRAS = { kloster: "das Kloster", stadt: "die eigene Stadt", werk: "das Meisterwerk", laenge: "die Länge", ereignis: "den Handelsboom" }

function scoreRoutes(state, board, cell, items) {
    for (const route of freshRoutes(board, cell, state.routes, routeBoost(state))) {
        const water = route.kind === "wasser", names = placeName(board, route.a, water) + "–" + placeName(board, route.b, water)
        for (const gain of route.gains) {
            const extras = gain.extras.length ? ", davon " + listText(gain.extras.map(extra => extra.points + " für " + EXTRAS[extra.from])) : ""
            award(state, items, {
                kind: "route", player: gain.player, rubric: "routen", points: gain.points, goods: [0, 0, 0, BALANCE.routeGold], cells: route.path,
                text: gains => "Die " + (route.shared ? "geteilte " : "") + (water ? "Wasserroute " : "Handelsroute ") + names + " über " + route.length + " Plättchen bringt " + gains + extras + "."
            })
            state.players[gain.player].routes++
        }
        state.routes.push({
            kind: route.kind, a: route.a, b: route.b, length: route.length, path: route.path, turn: state.turn,
            players: route.gains.map(gain => gain.player), points: route.gains.map(gain => gain.points)
        })
    }
}

const regionName = (region, open) => (open ? "offenen " : "geschlossenen ") + (region.kind === "F" ? "Wald" : "Gebirge") + " aus " + region.size + " Plättchen"

function scoreArea(state, region, gains, open, items) {
    for (const gain of gains) {
        award(state, items, {
            kind: "gebiet", player: gain.player, rubric: "gebiete", points: gain.points, cells: region.cells,
            text: text => "Der " + (gains.length > 1 ? "geteilte" : "grösste") + " Einfluss im " + regionName(region, open) + " bringt " + text + "."
        })
        state.players[gain.player].areas++
    }
    state.areas.push({
        key: region.key, kind: region.kind, size: region.size, open: open, turn: state.turn,
        players: gains.map(gain => gain.player), points: gains.map(gain => gain.points)
    })
}

// ---- End ----

// What a masterpiece on this cell would bring at the end: { points, text, cells }, text is the sentence after "brings … points"
const FINALS = {
    arten(state, board, seat, numbers) {
        const own = ownKinds(state, seat).filter(kind => !kind.work), count = own.filter((kind, at) => own.indexOf(kind) === at).length
        return { points: count * numbers.perKind, text: " für " + (count === 1 ? "eine Art" : count + " Arten") + " von Gebäuden", cells: [] }
    },
    wald(state, board, seat, numbers) {
        const forests = regionFacts(board, state.players.length).filter(region => region.kind === "F" && region.leaders.indexOf(seat) >= 0)
        const best = forests.reduce((most, region) => region.size > most.size ? region : most, { size: 0, cells: [] })
        return { points: Math.min(numbers.cap, best.size * numbers.perTile), text: " für einen Wald aus " + best.size + " Plättchen", cells: best.cells }
    },
    vorrat(state, board, seat, numbers) {
        const plain = Math.floor(state.players[seat].goods.reduce((sum, amount) => sum + amount, 0) / BALANCE.goodsPerPoint)
        return { points: Math.max(0, Math.min(numbers.cap, plain * numbers.factor) - plain), text: " zusätzlich für den Vorrat", cells: [] }
    },
    nachbarn(state, board, seat, numbers, cell) {
        const near = AROUND[cell].filter(at => board.building[at] !== null && board.owner[at] === seat)
        return { points: near.length * numbers.perNeighbour, text: " für " + (near.length === 1 ? "ein eigenes Gebäude" : near.length + " eigene Gebäude") + " nebenan", cells: near }
    }
}

// Final points of the masterpiece id on this cell as things stand today. board must already contain it.
export function finalOf(state, board, seat, id, cell) {
    const kind = kindOf(id)
    return kind.final ? FINALS[kind.final](state, board, seat, BALANCE.buildings[id], cell) : { points: 0, text: "", cells: [] }
}

function finish(state, items) {
    const board = createBoard(state.tiles), count = state.players.length
    for (const region of allRegions(board)) {
        if (state.areas.some(area => area.key === region.key)) continue
        const gains = areaGains(board, region, count, region.open > 0)
        if (gains.length) scoreArea(state, region, gains, region.open > 0, items)
    }
    for (const entry of state.tiles) {
        if (entry.building === null || entry.building.kind !== "muehle") continue
        const cell = cellOf(entry.x, entry.y), farms = AROUND[cell].filter(near => board.building[near] === "hof")
        if (farms.length) award(state, items, {
            kind: "muehle", player: entry.building.owner, rubric: "muehlen", points: Math.min(BALANCE.millCap, farms.length * BALANCE.millPoints), cells: [cell].concat(farms),
            text: gains => "Die Mühle mit " + (farms.length === 1 ? "1 Bauernhof" : farms.length + " Bauernhöfen") + " nebenan bringt " + gains + "."
        })
    }
    for (const work of state.works) {
        const entry = work.owner === null ? null : state.tiles.find(one => one.building !== null && one.building.kind === work.id)
        if (!entry) continue
        const cell = cellOf(entry.x, entry.y), final = finalOf(state, board, work.owner, work.id, cell)
        if (final.points) award(state, items, {
            kind: "werk", player: work.owner, rubric: "werke", points: final.points, cells: [cell].concat(final.cells.filter(other => other !== cell)), text: gains => kindOf(work.id).the + " bringt " + gains + final.text + "."
        })
    }
    state.players.forEach((player, seat) => {
        const left = player.goods.reduce((sum, amount) => sum + amount, 0), points = Math.floor(left / BALANCE.goodsPerPoint)
        if (points) award(state, items, { kind: "vorrat", player: seat, rubric: "vorrat", points: points, text: gains => "Der Vorrat von " + left + " Rohstoffen bringt " + gains + "." })
    })
    state.phase = "ende"
    state.placed = null
    state.result = resultOf(state)
}

export function resultOf(state) {
    const ranking = []
    for (const row of standings(state)) {
        const last = ranking[ranking.length - 1]
        if (last && last.rank === row.rank) last.seats.push(row.player)
        else ranking.push({ rank: row.rank, seats: [row.player] })
    }
    return { ranking: ranking.map(group => group.seats), winners: ranking[0].seats.slice() }
}

// ---- Actions ----

const refuse = error => ({ ok: false, error: error })

function hold(next, action) {
    const player = next.players[next.current], reason = whyNotHold(next)
    if (reason) return reason
    if (action.slot === "merk" || tileIn(next, action.slot) === null) return "Wähle ein Plättchen aus der Auslage."
    player.hold = next.display[action.slot]
    next.display[action.slot] = null
    next.used.hold = true
    refill(next)
    return items => tell(next, items, "merken", "«" + TILES[player.hold].name + "» liegt jetzt auf dem Merkplatz.")
}

function swapDisplay(next) {
    const reason = whyNotSwap(next), cost = swapCostOf(next, next.current)
    if (reason) return reason
    next.used.swap = true
    return items => {
        award(next, items, { kind: "auslage", player: next.current, goods: [0, 0, 0, 0 - cost], text: () => "Die neue Auslage kostet " + (cost ? goodsText([0, 0, 0, cost]) : "nichts") + "." })
        renewDisplay(next)
        ensureFit(next, items)
    }
}

function lay(next, action) {
    const x = action.x, y = action.y
    if (next.phase !== "legen") return NOT_NOW
    const number = tileIn(next, action.slot)
    if (number === null) return "Wähle zuerst ein Plättchen."
    if (!isSmall(x, SIZE) || !isSmall(y, SIZE) || !isSmall(action.rot, 4)) return "Dieses Feld gibt es nicht."
    const board = createBoard(next.tiles), cell = cellOf(x, y), tile = TILES[number], rot = plainRotation(tile, action.rot)
    if (board.variant[cell] >= 0) return "Hier liegt schon ein Plättchen."
    if (!hasNeighbour(board, cell)) return "Das Plättchen muss an ein anderes grenzen."
    if (!fits(board, cell, number, rot)) return "Die Seiten passen hier nicht zusammen."
    return items => {
        if (action.slot === "merk") next.players[next.current].hold = null
        else next.display[action.slot] = null
        put(board, cell, number, rot)
        next.tiles.push({ x: x, y: y, tile: number, rot: rot, by: next.current, turn: next.turn, building: null })
        next.placed = { x: x, y: y }
        next.phase = "bauen"
        award(next, items, { kind: "legen", player: next.current, goods: tile.gain, cells: [cell], text: gains => "«" + tile.name + "» bringt " + gains + "." })
        const sides = touching(board, cell), found = eventGains(next.event, board, cell)
        if (sides) award(next, items, {
            kind: "anschluss", player: next.current, rubric: "landschaft", points: sides * BALANCE.touchPoints, cells: [cell],
            text: gains => (sides === 1 ? "Eine Landschaft wächst weiter und bringt " : "Landschaften wachsen an " + sides + " Seiten weiter und bringen ") + gains + "."
        })
        if (found) award(next, items, { kind: "ertrag", player: next.current, rubric: "landmarken", points: found.points, goods: found.goods, cells: [cell], text: gains => "«" + eventById(next.event).name + "» bringt " + gains + "." })
        scoreRoutes(next, board, cell, items)
        for (const region of regionsAt(board, cell)) {
            if (region.open || region.size < BALANCE.areaMinimum) continue
            const gains = areaGains(board, region, next.players.length, false), points = closePoints(next, region.kind)
            if (gains.length) scoreArea(next, region, gains, false, items)
            else items.push({
                kind: "gebiet", player: next.current, text: "Im " + regionName(region, false) + " steht noch kein Gebäude. " + (region.kind === "F" ? "Er" : "Es") + " zählt erst am Ende.",
                cells: region.cells.map(pointOf)
            })
            if (points) award(next, items, {
                kind: "schliessen", player: next.current, rubric: "gebiete", points: points, cells: region.cells,
                text: text => "Das Schliessen des " + (region.kind === "F" ? "Waldes" : "Gebirges") + " bringt " + text + "."
            })
        }
    }
}

// extra yield of the event for a just-placed tile: { points, goods } or null
export function eventGains(event, board, cell) {
    const lay = eventById(event).lay, abbey = eventById(event).abbey, isAbbey = at => board.variant[at] >= 0 && tileAt(board, at).landmark === "kloster"
    if (lay && tileAt(board, cell).edges.includes(lay.edges)) return { points: 0, goods: lay.goods }
    return abbey && (isAbbey(cell) || AROUND[cell].some(isAbbey)) ? { points: abbey.points, goods: abbey.goods } : null
}

function build(next, action) {
    const kind = kindOf(action.building), player = next.players[next.current]
    if (next.phase !== "bauen") return NOT_NOW
    if (!buildsLeft(next)) return "Du hast in diesem Zug schon gebaut."
    if (!kind) return "Dieses Gebäude gibt es nicht."
    if (openKinds(next).indexOf(kind) < 0) return kind.work && next.works.some(work => work.id === kind.id) ? kind.the + " steht schon." : kind.the + " gehört nicht zu dieser Partie."
    const at = next.tiles.findIndex(entry => entry.x === action.x && entry.y === action.y)
    if (at < 0) return "Hier liegt kein Plättchen."
    const entry = next.tiles[at], tile = TILES[entry.tile], reason = obstacle(next, entry, kind, inReach(next))
    if (reason) return reason
    const cost = costOf(next, next.current, kind.id, tile), missing = missingFor(player.goods, cost)
    if (missing.some(amount => amount > 0)) return (missing.reduce((sum, amount) => sum + amount, 0) === 1 ? "Dir fehlt " : "Dir fehlen ") + goodsText(missing) + "."
    return items => {
        const board = createBoard(next.tiles), cell = cellOf(entry.x, entry.y)
        // first: the first building at this place. A town keeps the turn of its village.
        next.tiles[at] = Object.assign({}, entry, { building: { kind: kind.id, owner: next.current, turn: next.turn, first: kind.from ? firstTurn(entry.building) : next.turn } })
        if (kind.work) next.works = next.works.map(work => work.id === kind.id ? { id: work.id, owner: next.current, turn: next.turn } : work)
        next.used.builds++
        setBuilding(board, cell, kind.id, next.current)
        award(next, items, {
            kind: "bauen", player: next.current, rubric: kind.work ? "werke" : "gebaeude", points: pointsOf(next, kind.id), goods: cost.map(amount => 0 - amount), cells: [cell],
            text: gains => (kind.from ? "Aus dem Dorf wird eine Stadt. Sie" : kind.the) + " bringt " + gains + " und kostet " + (goodsText(cost) || "nichts") + "."
        })
        if (landmarkPointsOf(kind.id, tile)) award(next, items, {
            kind: "landmarke", player: next.current, rubric: "landmarken", points: landmarkPointsOf(kind.id, tile), cells: [cell], text: gains => "Die Landmarke «" + LANDMARKS[tile.landmark].name + "» passt dazu und bringt " + gains + "."
        })
        if (kind.place || kind.water) scoreRoutes(next, board, cell, items)
    }
}

function trade(next, action) {
    const goods = next.players[next.current].goods, times = action.times === undefined ? 1 : action.times
    const give = RESOURCES.indexOf(action.give), get = RESOURCES.indexOf(action.take)
    if (next.phase !== "legen" && next.phase !== "bauen") return NOT_NOW
    if (give < 0 || get < 0 || give === get || !isSmall(times, 15) || times < 1) return "Wähle zwei verschiedene Rohstoffe."
    const terms = bankTerms(next), rate = terms.rates[give], fair = rate > 1 && terms.fair, amount = rate * times - (fair ? rate - 1 : 0)
    if (goods[give] < amount) return "Dir fehlt " + GOODS[give] + ". Die Bank nimmt " + amount + " und gibt " + times + "."
    if (goods[get] + times > storeLimitOf(next, next.current)) return "Dein Lager für " + GOODS[get] + " ist voll."
    const change = [0, 0, 0, 0]
    change[give] = 0 - amount
    change[get] = times
    if (fair) next.used.fair = true
    return items => award(next, items, { kind: "tauschen", player: next.current, goods: change, text: gains => "Die Bank nimmt " + amount + " " + GOODS[give] + " und gibt " + gains + "." })
}

function checkOrders(state, items) {
    const board = createBoard(state.tiles), count = state.players.length, extra = eventById(state.event).orderBonus || 0
    const reached = (id, seat) => { const now = orderProgress(id, state, seat, board); return now.have >= now.need }
    const reward = (seat, id, common, first) => {
        const points = common ? first ? BALANCE.orderFirst : BALANCE.orderLater : BALANCE.orderOwn, dom = ownKinds(state, seat).find(kind => kind.perOrder)
        award(state, items, {
            kind: "auftrag", player: seat, rubric: "auftraege", points: points + extra, order: { order: id, common: common, first: first },
            text: gains => "Der " + (common ? "gemeinsame" : "eigene") + " Auftrag «" + orderById(id).name + "» ist " + (first ? "zuerst " : "") + "erfüllt und bringt " + gains + (extra ? ", davon " + extra + " für das Volksfest" : "") + "."
        })
        if (dom) award(state, items, { kind: "dom", player: seat, rubric: "werke", points: BALANCE.buildings[dom.id].perOrder, text: gains => dom.the + " bringt " + gains + " für den Auftrag «" + orderById(id).name + "»." })
    }
    for (let i = 0; i < count; i++) {
        const seat = (state.current + i) % count
        for (const order of state.orders) {
            if (order.done.indexOf(seat) >= 0 || !reached(order.id, seat)) continue
            const first = isFirst(order, state.round)
            order.done.push(seat)
            order.rounds.push(state.round)
            reward(seat, order.id, true, first)
        }
        for (const order of state.players[seat].orders) {
            if (order.done || !reached(order.id, seat)) continue
            order.done = true
            reward(seat, order.id, false, false)
        }
    }
}

function endTurn(next) {
    if (next.phase === "legen") return "Lege zuerst ein Plättchen."
    if (next.phase !== "bauen") return NOT_NOW
    return items => {
        const goods = income(next, next.current)
        if (goods.some(amount => amount > 0)) award(next, items, { kind: "lieferung", player: next.current, goods: goods, text: gains => "Die eigenen Betriebe liefern " + gains + "." })
        checkOrders(next, items)
        refill(next)
        next.turn++
        next.used = unused()
        if (next.turn >= totalTurns(next)) {
            tell(next, items, "ende", "Alle Runden sind gespielt.")
            finish(next, items)
            return
        }
        next.current = next.turn % next.players.length
        next.phase = "legen"
        next.placed = null
        if (next.current === 0) startRound(next, items)
        ensureFit(next, items)
    }
}

// The announced event always applies, only the one after next is determined anew.
function startRound(next, items) {
    next.round++
    next.event = next.nextEvent
    next.nextEvent = eventIn(next, next.round + 1)
    if (next.event) tell(next, items, "ereignis", "Jetzt gilt «" + eventById(next.event).name + "»: " + eventById(next.event).text)
    if (next.nextEvent) tell(next, items, "ankuendigung", "Nächste Runde gilt «" + eventById(next.nextEvent).name + "»: " + eventById(next.nextEvent).text)
}

function isSmall(value, limit) { return typeof value === "number" && value >= 0 && value < limit && Math.floor(value) === value }

const ACTIONS = { merken: hold, auslage: swapDisplay, legen: lay, bauen: build, tauschen: trade, ende: endTurn }

export function apply(state, action) {
    const type = action && typeof action.type === "string" ? action.type : ""
    if (!ACTIONS.hasOwnProperty(type)) return refuse("Diese Aktion gibt es nicht.")
    const next = copyOf(state), step = ACTIONS[type](next, action)
    if (typeof step === "string") return refuse(step)
    const items = [], turn = state.turn
    step(items)
    // All lines of a turn are in one entry.
    const last = next.log[next.log.length - 1]
    if (last && last.turn === turn) next.log[next.log.length - 1] = { turn: turn, player: last.player, items: last.items.concat(items) }
    else next.log.push({ turn: turn, player: state.current, items: items })
    if (next.log.length > LOG_TURNS) next.log.shift()
    return { ok: true, state: next, items: items }
}

const OPEN_ACTIONS = ["legen", "bauen", "tauschen"]
const OPEN_ITEMS = ["merken", "auslage", "lieferung", "verfall", "auftrag", "dom", "ereignis", "ankuendigung"]

// Like apply. If an action reveals new tiles, state is null, and no line gives anything away about the pile.
export function preview(state, action) {
    const answer = apply(state, action)
    if (!answer.ok || OPEN_ACTIONS.indexOf(action.type) >= 0 || action.type === "ende" && state.turn + 1 === totalTurns(state)) return answer
    return { ok: true, state: null, items: answer.items.filter(item => OPEN_ITEMS.indexOf(item.kind) >= 0) }
}
