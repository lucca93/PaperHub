// Computer opponent. Plans a whole turn in short slices.
//
//   const thinker = createThinker()
//   thinker.begin({ state, seed })               // level and character are those of the active player
//   thinker.begin({ state, seed, advice: true }) // advice for the player to move, calculated like a master
//   let a; do a = thinker.step(units) while (!a.done)
//   a = { done, actions: [action, …] }           // up to and including "ende"
//   a.advice                                     // only for advice, see advice.mjs
//
// One unit is one checked turn including all buildings, or a handful of roughly estimated spots.
//
// This is how an opponent thinks:
//   1. Roughly estimate every spot for every open tile (glance).
//   2. Calculate the best spots exactly, together with every possible building and the trade for it (judge).
//   3. Consider reserving, with Wendel's gift also the new display. What is revealed after that, it only learns after
//      this decision. It never buys a new display for gold: in experiments it did not pay off.
//   4. If it may build twice, it looks for the best second building for the best first ones.
//   5. The prince also checks, for the best turns, what it leaves lying for the next player.
//   6. Before finishing, it trades what would otherwise be lost or is of little use.
// The calculation is in points: certain points plus prospects up to the end.

import { TILES, RESOURCES, partsOf } from "./tiles.mjs"
import { BALANCE } from "./balance.mjs"
import { costOf, isOnLandmark, kindOf, pointsOf, yieldOf } from "./buildings.mjs"
import { giftOf } from "./gifts.mjs"
import { eventById } from "./events.mjs"
import { createRandom } from "./deck.mjs"
import { needOf, orderProgress } from "./orders.mjs"
import { characterById } from "./characters.mjs"
import { adviceOf } from "./advice.mjs"
import {
    AROUND, NEAR, NO_PLACE, allRegions, areaGains, buildCells, cellOf, createBoard, freshRoutes, frontier, influenceOf,
    placeOwner, placementsOf, pointOf, put, regionsAt, routeValue, setBuilding, take, touching
} from "./board.mjs"
import {
    apply, bankTerms, buildsLeft, closePoints, eventGains, income, openKinds, placements, planTrades, routeBoost, storeLimitOf,
    swapCostOf, totalTurns, whyNotHold, whyNotSwap
} from "./engine.mjs"

// Prospects, in points. Tried against each other with tools/landmarken/turnier.mjs.
export const HOPES = {
    good: 1,            // value of the first resources of a kind
    spare: 0.1,         // value of each further one
    demand: 1.7,        // this many resources per kind can be used for building in one turn
    flow: 0.65,         // deliveries only arrive bit by bit
    trader: 1.2,        // better exchange rate
    end: 0.6,           // share of a route that can still arise at an open end
    village: 1.5,       // a village can become a town
    mill: 0.3,          // free cell next to an own mill
    close: 7,           // the larger, the more rarely an area still gets closed
    order: 0.9,         // prospect of a started contract
    effort: 1,          // effort per step, times PURSUITS
    start: 0.65,        // share of it already before the first step
    usual: 1,           // points that one resource brings in ordinary buildings
    wait: 0.8,          // prospect of a masterpiece, per turn until then
    race: 0.5,          // if another player can pay for it first
    twice: 3,           // second building in the next round if there is enough in storage
    rival: 0.35         // points of the others count as much as own ones, divided by their number
}

// effort: turns until one further step, roughly.
// by: what progress depends on apart from placing. Without it, every building changes it.
const PURSUITS = {
    siedler: { effort: 1.6 }, stadtherr: { effort: 3 }, burgherr: { effort: 2 }, kornkammer: { effort: 1.3 }, waldwirt: { effort: 1.4 }, steinhauer: { effort: 1.4 },
    handelsnetz: { effort: 1, by: "routen" }, fernweg: { effort: 1.2, by: "routen" }, seefahrer: { effort: 1.5 }, wasserweg: { effort: 1.5, by: "routen" },
    waldhueter: { effort: 1, by: "gebiete" }, bergvogt: { effort: 1, by: "gebiete" }, schutzherr: { effort: 1.6 }, vielfalt: { effort: 1.3 },
    speicher: { effort: 0.4 }, schatzkammer: { effort: 0.9 }, grenzstein: { effort: 3, by: "legen" }, muellerin: { effort: 1.5 }, nachbarn: { effort: 1.2 },
    weitsicht: { effort: 0.6 }, bauherr: { effort: 1 }, baukunst: { effort: 0.4 }, haeuserzeile: { effort: 2 }, dorfplatz: { effort: 1.2 }, vierwinde: { effort: 2.2 },
    marktweg: { effort: 1.2, by: "orte" }, landvogt: { effort: 2, by: "gebiete" }, landeskunde: { effort: 1.5 }, genauigkeit: { effort: 4, by: "legen" }, heimathafen: { effort: 2 },
    grenzstreit: { effort: 5, by: "legen" }, grenznachbar: { effort: 1.2 }, landundwasser: { effort: 2, by: "routen" }, handelspartner: { effort: 1.2, by: "routen" },
    knotenpunkt: { effort: 1.3, by: "routen" }
}

// width   this many spots the level calculates exactly
// sight   share of the spots it sees at all
// noise   fuzziness of the judgement in points, one number or one per length. In long games mistakes even out, so the apprentice needs more there
// rival   how much it pays attention to the points of the others, times HOPES.rival
// keeps   uses the reserve slot and trades away the surplus
// saves   how much it saves up for masterpieces and the second building
// pairs   with two buildings: this many spots and this many first buildings it calculates further
// threats checks what comes next for this many turns: plan weighs the own next turn, deny that of the next player
export const SKILLS = {
    lehrling: { width: 2, sight: 0.15, noise: { kurz: 22, mittel: 28, lang: 40 }, rival: 0, keeps: false, saves: 0, pairs: [2, 1], threats: 0, plan: 0, deny: 0 },
    geselle: { width: 5, sight: 0.4, noise: { kurz: 7, mittel: 10, lang: 8 }, rival: 0, keeps: false, saves: 0.5, pairs: [2, 1], threats: 0, plan: 0, deny: 0 },
    meister: { width: 8, sight: 0.85, noise: 2.5, rival: 0.5, keeps: true, saves: 1, pairs: [4, 2], threats: 0, plan: 0, deny: 0 },
    fuerst: { width: 10, sight: 1, noise: 0, rival: 1, keeps: true, saves: 1, pairs: [5, 3], threats: 3, plan: 0.5, deny: 0.3 }
}
// advice: a master that overlooks nothing and does not roll dice
const ADVISER = Object.assign({}, SKILLS.meister, { sight: 1, noise: 0 })

const PLAIN = { kinds: {}, rubrics: {} }

export function profileOf(player) {
    const character = characterById(player.character)
    return { skill: SKILLS[player.level] || SKILLS.meister, style: character && character.style || PLAIN, hopes: HOPES }
}

// per variant the sides with road and with water as a bit mask
const WAYS = { S: [], A: [] }
for (let i = 0; i < TILES.length; i++) {
    const parts = partsOf(TILES[i])
    for (let rot = 0; rot < 4; rot++) {
        for (const kind of ["S", "A"]) {
            let mask = 0
            for (const part of parts) if (part.kind === kind) for (const side of part.sides) mask |= 1 << (side + rot) % 4
            WAYS[kind].push(mask)
        }
    }
}

const sumOf = goods => goods[0] + goods[1] + goods[2] + goods[3]
// Math.exp and Math.pow round the last digit differently in Qt than in Node. Truncated, both keep calculating the same.
const even = value => Math.round(value * 1e10) / 1e10

// ---- What stays the same throughout the turn ----

// goals: already known prospects for masterpieces, otherwise they are calculated here
function createDesk(state, profile, goals) {
    const seat = state.current, count = state.players.length, player = state.players[seat], event = eventById(state.event)
    const board = createBoard(state.tiles), hopes = profile.hopes
    const ahead = totalTurns(state) - state.turn - 1, desk = {
        state: state, seat: seat, count: count, board: board, profile: profile, hopes: hopes,
        ahead: ahead,                                   // turns of all players after this one
        left: Math.floor(ahead / count),                // own turns after this one
        rival: profile.skill.rival * hopes.rival / (count - 1),
        bank: bankTerms(state), extra: routeBoost(state), event: event, kinds: openKinds(state), gift: giftOf(state, seat), limit: storeLimitOf(state, seat),
        builds: buildsLeft(state), twice: ahead >= count && (eventById(state.nextEvent).builds || 1) > 1,
        delivery: income(state, seat), rates: [0, 0, 0, 0], traders: 0, counts: {}, works: [], perOrder: 0,
        mine: [], settled: {}, orders: [], had: [], done: 0, goals: goals || [], closing: [1], at: [], plans: {}, near: {}, gains: []
    }
    for (let open = 1; open < 40; open++) desk.closing.push(even(Math.pow(ahead / (ahead + hopes.close), open)))
    for (const area of state.areas) desk.settled[area.key] = true
    for (const entry of state.tiles) {
        if (entry.building === null || entry.building.owner !== seat) continue
        const kind = entry.building.kind, building = kindOf(kind)
        desk.mine.push(entry)
        desk.counts[kind] = (desk.counts[kind] || 0) + 1
        addRates(desk, desk.rates, kind, TILES[entry.tile])
        if (building.trades) desk.traders++
        if (building.work) desk.works.push({ id: kind, cell: cellOf(entry.x, entry.y) })
        if (building.perOrder) desk.perOrder = BALANCE.buildings[kind].perOrder
    }
    for (const order of state.orders) {
        if (order.done.indexOf(seat) >= 0) continue
        // The lead only counts in the first player's round.
        const first = !order.rounds.length || order.rounds[0] === state.round
        desk.orders.push({
            id: order.id, need: needOf(order.id, state.setup.length), worth: first ? BALANCE.orderFirst : BALANCE.orderLater,
            hope: BALANCE.orderLater, lead: order.rounds.length ? 0 : BALANCE.orderFirst - BALANCE.orderLater, rush: order.rounds.length || !desk.rival ? 0 : rushOf(desk, order.id)
        })
    }
    for (const order of player.orders) if (!order.done) desk.orders.push({ id: order.id, need: needOf(order.id, state.setup.length), worth: BALANCE.orderOwn, hope: BALANCE.orderOwn, lead: 0, rush: 0 })
    if (!goals && desk.left && profile.skill.saves) setGoals(desk)
    return desk
}

const effortOf = (desk, id) => (PURSUITS[id] ? PURSUITS[id].effort : 1.5) * desk.hopes.effort

// turns until the fastest other player fulfils a shared contract, roughly
function rushOf(desk, id) {
    let least = 100
    for (let seat = 0; seat < desk.count; seat++) {
        if (seat === desk.seat) continue
        const now = orderProgress(id, desk.state, seat, desk.board)
        least = Math.min(least, Math.max(0.5, (now.need - now.have) * effortOf(desk, id)))
    }
    return least
}

function addRates(desk, rates, kind, tile) {
    const goods = BALANCE.buildings[kind].income, more = desk.gift.income && desk.gift.income[kind]
    for (let i = 0; i < 4; i++) rates[i] += goods[i] + (more ? more[i] / desk.gift.every : 0)
    if (kind === "steinbruch" && tile.landmark === "bergwerk") rates[3] += BALANCE.mineGold / 2
}

// new buildings per tile: [{ kind, cost, points, landmark, place, water }], terrain and event are checked
function plansFor(desk, number) {
    if (desk.plans[number]) return desk.plans[number]
    const tile = TILES[number], plans = []
    if (!desk.event.floods || !/[RM]/.test(tile.edges)) {
        for (const building of desk.kinds) {
            if (!building.fits(tile.edges)) continue
            plans.push({
                kind: building.id, from: building.from || null, cost: costOf(desk.state, desk.seat, building.id, tile), points: pointsOf(desk.state, building.id), work: !!building.work,
                landmark: isOnLandmark(building.id, tile), place: !!building.place, water: !!building.water, trades: !!building.trades
            })
        }
    }
    desk.plans[number] = plans
    return plans
}

const weightOf = (desk, rubric) => desk.profile.style.rubrics[rubric] || 1

// ---- Masterpieces ----

const kindsIn = counts => { let kinds = 0; for (const kind in counts) if (counts[kind] > 0 && !kindOf(kind).work) kinds++; return kinds }

// What an own masterpiece still brings after being built. cell is -1 while the place is open.
// Points per contract are in ordersWorth, influence and delivery count as for every building.
function workWorth(desk, id, cell, kinds, regions, changed) {
    const numbers = BALANCE.buildings[id], left = desk.left, work = kindOf(id)
    if (work.final === "arten") return numbers.perKind * (kinds + (9 - kinds) * 0.7 * left / (left + 7))
    if (work.final === "vorrat") return left ? 5 : Math.max(0, Math.min(numbers.cap, 6 * numbers.factor) - 6)
    if (work.final === "wald") return forestWorth(desk, numbers, regions, changed)
    if (work.final === "nachbarn") {
        if (cell < 0) return numbers.perNeighbour * 3
        let own = 0, room = 0
        for (let i = 0; i < AROUND[cell].length; i++) {
            const near = AROUND[cell][i]
            if (desk.board.variant[near] < 0 || desk.board.building[near] === null) room++
            else if (desk.board.owner[near] === desk.seat) own++
        }
        return numbers.perNeighbour * (own + room * 0.4 * left / (left + 4))
    }
    if (work.perRoute) return numbers.perRoute * left * (work.perRoute === "alle" ? 0.8 : 0.5)
    if (work.goldRate) return desk.hopes.trader * Math.min(1, left / 6)
    return 0
}

function forestWorth(desk, numbers, regions, changed) {
    const loose = desk.ahead / (desk.ahead + 10)
    let most = 0
    for (let i = 0; i < regions.length; i++) {
        const region = regions[i]
        if (region.kind !== "F") continue
        const sums = changed && changed[i] || region.sums, own = sums[desk.seat]
        if (!own) continue
        let other = 0
        for (let seat = 0; seat < sums.length; seat++) if (seat !== desk.seat) other = Math.max(other, sums[seat])
        const lead = own - other, risk = region.open ? loose : loose * 0.3
        const chance = lead < 0 ? Math.max(0, 0.3 + lead * 0.1) * risk : 1 - risk * (lead > 2 ? 0.1 : lead > 0 ? 0.25 : 0.45)
        most = Math.max(most, chance * Math.min(numbers.cap, (region.size + region.open * 0.6 * loose) * numbers.perTile))
    }
    return most
}

// Turns until the cost can be paid. 0 means on the next own turn.
function turnsTo(goods, rates, cost, rate) {
    let before = 0
    for (let turns = 0; turns < 9; turns++) {
        let need = 0, spare = 1.3 * (turns + 1)
        for (let i = 0; i < 4; i++) {
            const have = goods[i] + rates[i] * turns - cost[i]
            if (have < 0) need -= have
            else spare += have / rate
        }
        if (need <= spare) return turns ? turns - 1 + before / (before + spare - need) : 0
        before = need - spare
    }
    return 9
}

// Free masterpieces that may be worth saving for: surplus is the gain over ordinary buildings,
// times for each other player the turns until they can pay for it, threat their prospect of it.
function setGoals(desk) {
    const calm = Object.assign({}, desk.state, { event: null }), regions = desk.state.works.length ? survey(desk).regions : []
    for (const building of desk.kinds) {
        if (!building.work) continue
        const cost = costOf(calm, desk.seat, building.id), numbers = BALANCE.buildings[building.id], times = []
        const more = building.perOrder ? numbers.perOrder * desk.orders.length * 0.6 * desk.left / (desk.left + 3) : workWorth(desk, building.id, -1, kindsIn(desk.counts), regions, null)
        const reach = building.reach ? 4 : 0, flow = sumOf(numbers.income) * desk.left * 0.6
        const surplus = numbers.points + more + reach + flow - sumOf(cost) * desk.hopes.usual
        if (surplus <= 0) continue
        let threat = 0
        for (let seat = 0; seat < desk.count; seat++) {
            if (seat === desk.seat) continue
            const turns = turnsTo(desk.state.players[seat].goods, income(desk.state, seat), cost, 3)
            times.push(turns)
            if (turns <= desk.left) threat += surplus * even(Math.pow(desk.hopes.wait, turns + 1))
        }
        desk.goals.push({ id: building.id, cost: cost, surplus: surplus, times: times, threat: threat })
    }
}

// prospect of the most rewarding still free masterpiece with this stock
function goalsWorth(desk, goods, rates, built) {
    let most = 0
    for (let g = 0; g < desk.goals.length; g++) {
        const goal = desk.goals[g]
        if (goal.id === built) continue
        const turns = turnsTo(goods, rates, goal.cost, desk.bank.rates[0])
        if (turns > desk.left - 1) continue
        let worth = goal.surplus * even(Math.pow(desk.hopes.wait, turns + 1))
        for (let i = 0; i < goal.times.length; i++) if (goal.times[i] <= turns) worth *= desk.hopes.race
        most = Math.max(most, worth)
    }
    return most * desk.profile.skill.saves
}

// ---- Prospects ----

// Value of resources and future deliveries. Only a certain amount of each kind can be used for building.
const SHARES = [0.9, 1, 1, 0.8]
function stockWorth(desk, goods, rates, built) {
    const left = desk.left, hopes = desk.hopes, sum = sumOf(goods)
    if (left === 0) return Math.floor(sum / BALANCE.goodsPerPoint) + sum * 0.01
    let worth = 0
    for (let i = 0; i < 4; i++) {
        const most = SHARES[i] * hopes.demand * (left + 1), amount = goods[i] + rates[i] * left * hopes.flow
        worth += hopes.good * most * (1 - even(Math.exp(-amount / most))) + hopes.spare * amount
    }
    if (desk.twice) worth += hopes.twice * desk.profile.skill.saves * Math.max(0, Math.min(1, (sum - 8) / 12))
    return worth * weightOf(desk, "vorrat") + goalsWorth(desk, goods, rates, built)
}

// Areas of the whole map with influence and prospect. desk.at leads from the cell to its areas.
function survey(desk) {
    const regions = allRegions(desk.board), cells = desk.board.cells
    for (let i = 0; i < cells.length; i++) if (desk.at[cells[i]]) desk.at[cells[i]].length = 0; else desk.at[cells[i]] = []
    let worth = 0
    for (let i = 0; i < regions.length; i++) {
        const region = regions[i]
        for (let c = 0; c < region.size; c++) desk.at[region.cells[c]].push(i)
        region.sums = influenceOf(desk.board, region, desk.count)
        region.worth = desk.settled[region.key] ? 0 : regionWorth(desk, region, region.sums)
        worth += region.worth
    }
    return { regions: regions, worth: worth }
}

function regionWorth(desk, region, sums) {
    let most = 0, second = 0, leaders = 0
    for (let i = 0; i < sums.length; i++) {
        if (sums[i] > most) { second = most; most = sums[i]; leaders = 1 }
        else if (sums[i] === most) leaders++
        else if (sums[i] > second) second = sums[i]
    }
    if (!most) return 0
    const ahead = desk.ahead, open = region.open, loose = ahead / (ahead + 10)
    let size = region.size, points
    if (open === 0) points = size < BALANCE.areaMinimum ? 0 : Math.min(BALANCE.areaCap, size * BALANCE.areaPoints)
    else if (ahead === 0) points = size < BALANCE.areaMinimum ? 0 : Math.floor(Math.min(BALANCE.areaCap, size * BALANCE.areaPoints) / 2)
    else {
        size += open * 0.6 * loose
        const chance = Math.min(1, size / BALANCE.areaMinimum), whole = Math.min(BALANCE.areaCap, size * BALANCE.areaPoints) * chance * chance
        const closing = desk.closing[Math.min(open, 39)]
        points = whole * (closing + (1 - closing) / 2)
    }
    let worth = 0
    for (let i = 0; i < sums.length; i++) {
        if (!sums[i]) continue
        const lead = sums[i] - (sums[i] === most ? second : most)
        let share = sums[i] < most ? Math.max(0, 0.3 + lead * 0.1) * loose : leaders > 1 ? 0.5 : 1 - loose * (lead > 2 ? 0.1 : lead > 1 ? 0.2 : 0.35)
        worth += share * points * (i === desk.seat ? weightOf(desk, region.kind === "F" ? "wald" : "gebirge") : -desk.rival)
    }
    return worth
}

// Open ends of roads or waters that a place reaches without a detour through other places.
// ends[length] counts them by the number of tiles already lying.
const seen = [], away = [], ends = []
let round = 0
function findEnds(desk, from, water) {
    const board = desk.board, masks = WAYS[water ? "A" : "S"], waiting = [from], last = ends.length - 1
    round++
    seen[from] = round
    away[from] = 1
    for (let i = 0; i < waiting.length; i++) {
        const cell = waiting[i], mask = masks[board.variant[cell]]
        for (let d = 0; d < 4; d++) {
            if (!(mask & 1 << d)) continue
            const near = NEAR[cell * 4 + d]
            if (near < 0 || seen[near] === round) continue
            seen[near] = round
            away[near] = away[cell] + 1
            if (board.variant[near] < 0) ends[Math.min(away[cell], last)]++
            else if (placeOwner(board, near, water) === NO_PLACE) waiting.push(near)
        }
    }
}

// The longer the open path, the more the resulting route brings. Further ends count less and less.
function endsWorth(desk, cell, water) {
    const most = BALANCE.routePoints.length
    ends.length = 0
    for (let length = 0; length < most; length++) ends.push(0)
    findEnds(desk, cell, false)
    if (water) findEnds(desk, cell, true)
    let worth = 0, share = 1
    for (let length = most - 1; length > 0; length--) for (let n = 0; n < ends[length]; n++) {
        worth += share * (routeValue(length + 1) + routeValue(length + 2) + 1) / 2
        share *= 0.6
    }
    return desk.hopes.end * worth * Math.min(1, desk.left / 5) * weightOf(desk, "routen")
}

// Share of the hope for each contract, certainly fulfilled = full value. bonus adds per contract (cathedral).
// after names what a building changed: { routes, place, changed }. Without after, the position after placing applies, desk.had records it.
// desk.done afterwards holds the points of the certainly fulfilled ones.
function ordersWorth(desk, slim, regions, after, bonus) {
    let worth = 0
    desk.done = 0
    for (let i = 0; i < desk.orders.length; i++) {
        const order = desk.orders[i], id = order.id, by = PURSUITS[id] && PURSUITS[id].by
        let have = desk.had[i]
        if (!after || !by || by === "routen" && after.routes || by === "orte" && after.place || by === "gebiete") {
            have = by === "gebiete" ? realmsFor(desk, id, regions, after && after.changed) : orderProgress(id, slim, desk.seat, desk.board).have
            if (!after) desk.had[i] = have
        }
        if (have >= order.need) {
            const gained = order.worth + bonus + (desk.event.orderBonus || 0)
            worth += gained
            desk.done += gained
        } else {
            const effort = (order.need - have) * effortOf(desk, id), chance = 1 - effort / (desk.left + 1)
            if (chance <= 0) continue
            const hope = order.hope + bonus + (order.lead ? order.lead * (order.rush ? order.rush / (order.rush + effort) : 0.5) : 0)
            worth += hope * desk.hopes.order * chance * (desk.hopes.start + (1 - desk.hopes.start) * have / order.need)
        }
    }
    return worth * weightOf(desk, "auftraege")
}

// progress of the contracts that ask for the greatest influence, from areas already known
function realmsFor(desk, id, regions, changed) {
    let most = 0, count = 0
    for (let i = 0; i < regions.length; i++) {
        const region = regions[i]
        if (id === "landvogt" ? region.size < BALANCE.areaMinimum : region.kind !== (id === "waldhueter" ? "F" : "B") || region.size <= most) continue
        const sums = changed && changed[i] || region.sums, own = sums[desk.seat]
        if (own > 0 && own === Math.max.apply(null, sums)) { most = Math.max(most, region.size); count++ }
    }
    return id === "landvogt" ? count : most
}

// ---- Placing ----

// Immediate consequences of a just-placed tile for one seat. put has already happened.
function layGains(desk, cell, number, seat, routes) {
    const tile = TILES[number], gains = { points: touching(desk.board, cell) * BALANCE.touchPoints * weightOf(desk, "landschaft"), others: 0, goods: tile.gain.slice(), routes: [], areas: [] }
    const found = eventGains(desk.state.event, desk.board, cell)
    if (found) {
        gains.points += found.points
        for (let i = 0; i < 4; i++) gains.goods[i] += found.goods[i]
    }
    addRoutes(desk, cell, seat, routes, gains)
    const regions = regionsAt(desk.board, cell)
    for (let r = 0; r < regions.length; r++) {
        if (regions[r].open || regions[r].size < BALANCE.areaMinimum) continue
        const shares = areaGains(desk.board, regions[r], desk.count, false), weight = weightOf(desk, regions[r].kind === "F" ? "wald" : "gebirge")
        gains.points += closePoints(desk.state, regions[r].kind) * weight
        if (!shares.length) continue
        gains.areas.push({ key: regions[r].key, open: false, turn: desk.state.turn, players: shares.map(share => share.player) })
        for (let i = 0; i < shares.length; i++) {
            if (shares[i].player === seat) gains.points += shares[i].points * weight
            else gains.others += shares[i].points
        }
    }
    return gains
}

function addRoutes(desk, cell, seat, routes, gains) {
    const fresh = freshRoutes(desk.board, cell, routes, desk.extra)
    for (let r = 0; r < fresh.length; r++) {
        const route = fresh[r], players = []
        for (let i = 0; i < route.gains.length; i++) {
            const gain = route.gains[i]
            players.push(gain.player)
            if (gain.player === seat) {
                gains.points += gain.points * weightOf(desk, "routen")
                gains.goods[3] += BALANCE.routeGold
            } else gains.others += gain.points + 0.5
        }
        gains.routes.push({ kind: route.kind, a: route.a, b: route.b, length: route.length, players: players })
    }
}

// all spots for a tile: [{ slot, tile, cell, rot, rough }]
function spotsFor(desk, number, slot, free) {
    const found = []
    for (const spot of placementsOf(desk.board, number, free)) for (const rot of spot.rots) found.push({ slot: slot, tile: number, cell: spot.cell, rot: rot, rough: 0, value: 0, plan: null })
    return found
}

// best affordable building on a tile, roughly
function bestPoints(desk, number) {
    if (desk.near[number] !== undefined) return desk.near[number]
    const goods = desk.state.players[desk.seat].goods, plans = plansFor(desk, number)
    let most = 0
    for (let i = 0; i < plans.length; i++) {
        const plan = plans[i], points = plan.points + (plan.landmark ? BALANCE.landmarkPoints + 1 : 0)
        if (!plan.from && points > most && planTrades(goods.map(amount => amount + 1), plan.cost, desk.bank) !== null) most = points
    }
    desk.near[number] = most
    return most
}

// Quick estimate without buildings. hub[cell] tells what can be built nearby.
function glance(desk, spot, hub) {
    const number = spot.tile, cell = spot.cell
    put(desk.board, cell, number, spot.rot)
    const gains = layGains(desk, cell, number, desk.seat, desk.state.routes)
    let rough = gains.points - gains.others * desk.rival
    for (let i = 0; i < 4; i++) rough += gains.goods[i] * (desk.left ? 0.6 : 0.3)
    take(desk.board, cell)
    let near = bestPoints(desk, number)
    const around = buildCells(cell, desk.gift.reach || 1)
    for (let i = 0; i < around.length; i++) near = Math.max(near, hub[around[i]] || 0)
    spot.rough = rough + near * 0.6
}

// best building per free building site of the laid map, roughly
function hubOf(desk) {
    const hub = []
    for (const entry of desk.state.tiles) if (entry.building === null) hub[cellOf(entry.x, entry.y)] = bestPoints(desk, entry.tile)
    return hub
}

// ---- Building ----

// Trade with the bank until the cost is covered: { goods, trades } or null. goods applies after paying.
function pay(goods, cost, bank) {
    if (goods[0] >= cost[0] && goods[1] >= cost[1] && goods[2] >= cost[2] && goods[3] >= cost[3]) return { goods: goods.map((amount, i) => amount - cost[i]), trades: [] }
    if (sumOf(goods) < sumOf(cost)) return null
    const plan = planTrades(goods, cost, bank)
    return plan && { goods: goods.map((amount, i) => amount - cost[i] - plan.gives[i] + plan.gets[i]), trades: plan.actions }
}

function delivered(desk, goods, kind, tile) {
    const sum = [], own = kind ? yieldOf(desk.state, desk.seat, kind, tile) : null, limit = kind ? Math.max(desk.limit, BALANCE.buildings[kind].store || 0) : desk.limit
    for (let i = 0; i < 4; i++) sum.push(Math.min(limit, goods[i] + desk.delivery[i] + (own ? own[i] : 0)))
    return sum
}

// sort is not stable in Qt 6.10.3. On a tie the original position (at) therefore always decides.
const byValue = (a, b) => b.value - a.value || a.at - b.at
const byGuess = (a, b) => b.guess - a.guess || a.at - b.at
const sorted = (list, compare) => list.map((one, at) => ({ one: one, at: at })).sort((a, b) => compare(a.one, b.one) || a.at - b.at).map(pair => pair.one)
const MARGIN = 4        // this many points the same building can be better after a different placement

// Evaluates the position after placing on cell and every possible building. Returns the best plan:
//   { value, sure, points, steps: [action, …], built: number of buildings, rich, firsts }
// sure is the part without prospects, points are the own points of this turn, for characters weighted by their preference.
// rich is the plan with the most points. firsts are the best single buildings, only if two are still allowed.
function judge(desk, cell, gains, noise) {
    const board = desk.board, state = desk.state, seat = desk.seat, style = desk.profile.style
    for (let i = 0; i < gains.areas.length; i++) desk.settled[gains.areas[i].key] = true
    const view = survey(desk), goods = []
    for (let i = 0; i < 4; i++) goods.push(Math.min(desk.limit, state.players[seat].goods[i] + gains.goods[i]))
    const tally = state.players[seat].tally.gebaeude, holder = { goods: goods, tally: { gebaeude: tally } }, seats = state.players.slice(), at = pointOf(cell)
    seats[seat] = holder
    const laid = board.index[cell] < 0 ? state.tiles.concat([{ x: at.x, y: at.y, tile: board.variant[cell] >> 2, rot: board.variant[cell] & 3, by: seat, turn: state.turn, building: null }]) : state.tiles
    // After a building, the own tiles are enough for the contracts, everything else they read from board, routes and areas.
    const slim = {
        tiles: laid, players: seats, setup: state.setup,
        routes: gains.routes.length ? state.routes.concat(gains.routes) : state.routes, areas: gains.areas.length ? state.areas.concat(gains.areas) : state.areas
    }
    const worksWorth = (kinds, changed) => { let worth = 0; for (let i = 0; i < desk.works.length; i++) worth += workWorth(desk, desk.works[i].id, desk.works[i].cell, kinds, view.regions, changed); return worth }
    const sure = gains.points - gains.others * desk.rival, villages = desk.counts.dorf || 0, kinds = kindsIn(desk.counts)
    let ground = sure + view.worth
    for (let i = 0; i < desk.mine.length; i++) {
        const entry = desk.mine[i], building = kindOf(entry.building.kind)
        if (building.place || building.water) ground += endsWorth(desk, cellOf(entry.x, entry.y), !!building.water)
    }
    if (villages) ground += desk.hopes.village * Math.min(1, desk.left / 3) * Math.min(2, villages)
    if (desk.traders) ground += desk.hopes.trader * Math.min(1, desk.left / 6)

    holder.goods = delivered(desk, goods, null, null)
    const plain = { value: ground + worksWorth(kinds, null) + stockWorth(desk, holder.goods, desk.rates, null) + ordersWorth(desk, slim, view.regions, null, desk.perOrder), sure: sure, points: gains.points + desk.done, steps: [], built: 0 }, found = [], tries = []
    const base = plain.value
    plain.value += noise()
    let top = 0

    const tryPlan = (site, number, plan, old) => {
        const paid = pay(goods, plan.cost, desk.bank)
        if (!paid) return
        const before = board.building[site], tile = TILES[number], extra = { points: 0, others: 0, goods: paid.goods, routes: [] }, numbers = BALANCE.buildings[plan.kind]
        let gained = plan.points * weightOf(desk, "gebaeude") + (plan.landmark ? BALANCE.landmarkPoints * weightOf(desk, "landmarken") : 0) + (style.kinds[plan.kind] || 0), value = ground
        setBuilding(board, site, plan.kind, seat)
        if (plan.place || plan.water) {
            addRoutes(desk, site, seat, slim.routes, extra)
            if (!old) value += endsWorth(desk, site, plan.water)
        }
        gained += extra.points - extra.others * desk.rival
        value += gained

        // Influence changes only in the areas of this cell, with reach also in those around it.
        const touched = desk.at[site].slice(), changed = {}
        if (kindOf(plan.kind).reach) for (let i = 0; i < AROUND[site].length; i++) {
            const more = desk.at[AROUND[site][i]]
            if (board.variant[AROUND[site][i]] >= 0) for (let k = 0; k < more.length; k++) if (touched.indexOf(more[k]) < 0) touched.push(more[k])
        }
        const influence = numbers.influence - (old ? BALANCE.buildings[old.building.kind].influence : 0)
        for (let i = 0; i < touched.length; i++) {
            const region = view.regions[touched[i]], sums = region.sums.slice()
            sums[seat] += influence
            changed[touched[i]] = sums
            if (!desk.settled[region.key]) value += regionWorth(desk, region, sums) - region.worth
        }

        const rates = desk.rates.slice()
        addRates(desk, rates, plan.kind, tile)
        if (plan.trades && !desk.traders) value += desk.hopes.trader * Math.min(1, desk.left / 6)
        if (plan.kind === "dorf" && villages < 2) value += desk.hopes.village * Math.min(1, desk.left / 3)
        if (old && villages < 3) value -= desk.hopes.village * Math.min(1, desk.left / 3)
        if (plan.kind === "hof" || plan.kind === "muehle") value += millWorth(desk, site, plan.kind)
        let variety = kinds
        if (!plan.work && !desk.counts[plan.kind]) variety++
        if (old && villages === 1) variety--
        value += worksWorth(variety, changed)
        if (plan.work) {
            value += workWorth(desk, plan.kind, site, variety, view.regions, changed)
            for (let i = 0; i < desk.goals.length; i++) if (desk.goals[i].id === plan.kind) value += desk.goals[i].threat * desk.rival
        }

        const spot = pointOf(site), fresh = { x: spot.x, y: spot.y, tile: number, building: { kind: plan.kind, owner: seat, turn: state.turn } }
        slim.tiles = old ? desk.mine.map(entry => entry === old ? fresh : entry) : desk.mine.concat(fresh)
        const routesBefore = slim.routes
        if (extra.routes.length) slim.routes = slim.routes.concat(extra.routes)
        holder.goods = delivered(desk, extra.goods, plan.kind, tile)
        holder.tally.gebaeude = tally + (plan.work ? 0 : plan.points)
        value += stockWorth(desk, holder.goods, rates, plan.kind) + ordersWorth(desk, slim, view.regions, { routes: extra.routes.length > 0, place: plan.place, changed: changed }, desk.perOrder || numbers.perOrder || 0)
        top = Math.max(top, value - base)
        if (site !== cell) (desk.gains[site] = desk.gains[site] || {})[plan.kind] = value - base
        value += noise()
        slim.tiles = laid
        slim.routes = routesBefore
        holder.tally.gebaeude = tally
        setBuilding(board, site, before, old ? seat : -1)
        found.push({ at: found.length, value: value, sure: sure + gained, points: gains.points + gained + extra.others * desk.rival + desk.done, steps: paid.trades.concat({ type: "bauen", building: plan.kind, x: spot.x, y: spot.y }), built: 1 })
    }

    // A building that brought clearly less on other spots than the best one here is not calculated again.
    const consider = (site, number, plan, old) => tries.push({ at: tries.length, site: site, number: number, plan: plan, old: old, guess: site !== cell && desk.gains[site] && desk.gains[site][plan.kind] !== undefined ? desk.gains[site][plan.kind] : 1000 })
    const around = buildCells(cell, desk.gift.reach || 1)
    for (let i = 0; i < around.length; i++) {
        const site = around[i]
        if (board.variant[site] < 0 || board.building[site] !== null) continue
        const number = board.variant[site] >> 2, plans = plansFor(desk, number)
        for (let p = 0; p < plans.length; p++) if (!plans[p].from) consider(site, number, plans[p], null)
    }
    for (let i = 0; i < desk.mine.length; i++) {
        const entry = desk.mine[i]
        if (entry.building.kind !== "dorf" || entry.building.turn === state.turn) continue
        const plans = plansFor(desk, entry.tile)
        for (let p = 0; p < plans.length; p++) if (plans[p].from) consider(cellOf(entry.x, entry.y), entry.tile, plans[p], entry)
    }
    tries.sort(byGuess)
    for (let i = 0; i < tries.length && tries[i].guess + MARGIN > top; i++) tryPlan(tries[i].site, tries[i].number, tries[i].plan, tries[i].old)
    for (let i = 0; i < gains.areas.length; i++) desk.settled[gains.areas[i].key] = false
    if (desk.builds > 1) found.sort(byValue)
    let best = plain, rich = plain
    for (let i = 0; i < found.length; i++) {
        if (found[i].value > best.value) best = found[i]
        if (found[i].points > rich.points) rich = found[i]
    }
    return Object.assign({}, best, { rich: rich, firsts: desk.builds > 1 ? found.slice(0, desk.profile.skill.pairs[1]) : [] })
}

// what a farm or a mill brings in the mill scoring
function millWorth(desk, site, kind) {
    const board = desk.board, ring = AROUND[site], weight = weightOf(desk, "muehlen")
    const farmsAt = cell => { let farms = 0; for (let i = 0; i < AROUND[cell].length; i++) if (board.building[AROUND[cell][i]] === "hof") farms++; return farms }
    if (kind === "hof") {
        let worth = 0
        for (let i = 0; i < ring.length; i++) {
            if (board.building[ring[i]] !== "muehle" || (farmsAt(ring[i]) - 1) * BALANCE.millPoints >= BALANCE.millCap) continue
            worth += BALANCE.millPoints * (board.owner[ring[i]] === desk.seat ? weight : -desk.rival)
        }
        return worth
    }
    const sure = Math.min(BALANCE.millCap, farmsAt(site) * BALANCE.millPoints)
    let room = 0
    for (let i = 0; i < ring.length; i++) if (board.variant[ring[i]] < 0 || board.building[ring[i]] === null) room++
    return (sure + Math.min(BALANCE.millCap - sure, room * desk.hopes.mill * Math.min(1, desk.left / 6))) * weight
}

// The most useful single trade before finishing, or null. Pays off mainly if something would otherwise be lost.
function usefulTrade(desk) {
    const own = desk.state.players[desk.seat].goods, terms = desk.bank, holder = { goods: own }, players = desk.state.players.slice()
    players[desk.seat] = holder
    const slim = { players: players, setup: desk.state.setup }
    const worthOf = goods => {
        let worth = stockWorth(desk, delivered(desk, goods, null, null), desk.rates, null)
        for (let i = 0; i < desk.orders.length; i++) {
            const order = desk.orders[i]
            if (order.id !== "speicher" && order.id !== "schatzkammer") continue
            holder.goods = delivered(desk, goods, null, null)
            if (orderProgress(order.id, slim, desk.seat, desk.board).have >= order.need) worth += order.worth
        }
        return worth
    }
    let most = worthOf(own) + 0.3, best = null
    for (let give = 0; give < 4; give++) {
        const price = terms.fair ? 1 : terms.rates[give]
        if (own[give] < price) continue
        for (let get = 0; get < 4; get++) {
            if (get === give || own[get] >= desk.limit) continue
            const goods = own.slice()
            goods[give] -= price
            goods[get]++
            const worth = worthOf(goods)
            if (worth > most) { most = worth; best = { type: "tauschen", give: RESOURCES[give], take: RESOURCES[get], times: 1 } }
        }
    }
    return best
}

// ---- Sequence ----

const GLANCES = 12       // rough estimates per task
const NOTHING = { points: 0, others: 0, goods: [0, 0, 0, 0], routes: [], areas: [] }

// A turn as a list of small tasks. next() does one of them and reports whether the turn is settled.
// others() afterwards returns the turns that would have brought the most points at once.
// brief: for advice that ends at the first reveal and trades nothing on the side
// No generators: with them the JavaScript engine of Qt 6.10.3 crashed during garbage collection.
function createTurn(state, profile, random, actions, brief) {
    const skill = profile.skill, blur = typeof skill.noise === "number" ? skill.noise : skill.noise[state.setup.length], noise = blur ? () => (random.next() + random.next() - 1) * blur : () => 0
    const desk = createDesk(state, profile), known = [[], [], [], []], tasks = [], others = []
    let hub = null, free = null, finalists = []

    const go = action => {
        const answer = apply(state, action)
        if (!answer.ok) throw new Error(answer.error)
        actions.push(action)
        state = answer.state
        desk.state = state
    }
    // Advice ends after revealing. If the game ends, there is nothing left to do.
    const reveal = action => {
        go(action)
        if (brief || state.phase !== "legen") tasks.length = 0
        return tasks.length > 0
    }
    const finishTurn = plan => {
        plan.steps.forEach(go)
        if (brief) return
        if (skill.keeps || desk.gift.fair) for (let n = 0; n < 4; n++) {
            const trade = usefulTrade(createDesk(state, profile))
            if (!trade) break
            go(trade)
        }
        actions.push({ type: "ende" })
    }
    const first = list => { for (let i = list.length - 1; i >= 0; i--) tasks.unshift(list[i]) }

    const layOf = spot => Object.assign({ type: "legen", slot: spot.slot, rot: spot.rot }, pointOf(spot.cell))
    const look = spot => {
        put(desk.board, spot.cell, spot.tile, spot.rot)
        const plan = judge(desk, spot.cell, layGains(desk, spot.cell, spot.tile, desk.seat, state.routes), noise)
        take(desk.board, spot.cell)
        others.push({ points: plan.rich.points, actions: [layOf(spot)].concat(plan.rich.steps) })
        return plan
    }

    // Checks a tile: all spots roughly, the best ones exactly. at is the position in known, 3 the reserve slot.
    const study = at => {
        const number = at < 3 ? state.display[at] : state.players[state.current].hold
        known[at] = []
        if (number === null) return
        let spots = spotsFor(desk, number, at < 3 ? at : "merk", free)
        if (skill.sight < 1 && spots.length > 3) spots = random.shuffle(spots).slice(0, Math.max(3, Math.ceil(spots.length * skill.sight)))
        const list = []
        for (let from = 0; from < spots.length; from += GLANCES) list.push(() => { for (let i = from; i < spots.length && i < from + GLANCES; i++) glance(desk, spots[i], hub) })
        list.push(() => {
            spots.sort((a, b) => b.rough - a.rough || a.cell - b.cell || a.rot - b.rot)
            first(spots.slice(0, skill.width).map(spot => () => {
                spot.plan = look(spot)
                spot.value = spot.plan.value
                known[at].push(spot)
            }))
        })
        first(list)
    }
    const top = at => known[at].reduce((most, spot) => Math.max(most, spot.value), -1000)

    // Reserve the second-best tile: it is certain for the next turn, and a new one is revealed.
    // If the new display is then free, it reserves the best one and swaps the rest.
    const consider = () => {
        const both = !!desk.gift.both && swapCostOf(state, state.current) === 0
        const renew = () => {
            if (!both || whyNotSwap(state) || Math.max(top(0), top(1), top(2)) > top(3) + 1) return
            if (reveal({ type: "auslage" })) first([0, 1, 2].map(at => () => study(at)))
        }
        if (!skill.keeps && !both) return
        const order = [0, 1, 2].filter(at => known[at].length).sort((a, b) => top(b) - top(a) || a - b)
        if (whyNotHold(state) || order.length < 2) { renew(); return }
        const kept = order[both && !whyNotSwap(state) ? 0 : 1]
        if (!reveal({ type: "merken", slot: kept })) return
        known[3] = known[kept]
        for (const spot of known[3]) spot.slot = "merk"
        first([() => study(kept), renew])
    }
    const inOrder = (a, b) => b.value - a.value || a.cell - b.cell || a.rot - b.rot
    const ranked = () => sorted(known[0].concat(known[1], known[2], known[3]), inOrder)
    const after = (from, steps) => {
        let now = from
        for (const step of steps) {
            const answer = apply(now, step)
            if (!answer.ok) throw new Error(answer.error)
            now = answer.state
        }
        return now
    }
    // second building: search once more from each of the best first ones
    const pairUp = (spot, before) => {
        const firsts = spot.plan.firsts
        first(firsts.map(plan => () => {
            const next = judge(createDesk(after(state, before.concat(plan.steps)), profile), spot.cell, NOTHING, noise), value = plan.sure + next.value
            if (next.built && value > spot.value) {
                spot.plan = { value: value, sure: plan.sure + next.sure, steps: plan.steps.concat(next.steps), built: 2, firsts: [] }
                spot.value = value
            }
        }))
    }
    const pairs = () => { if (desk.builds > 1) first(ranked().slice(0, skill.pairs[0]).map(spot => () => pairUp(spot, [layOf(spot)]))) }

    // Lookahead: what does the next player make of this map, and what do I do myself on my next turn?
    const lookAhead = () => {
        if (!skill.threats) return
        const seat = state.current, count = state.players.length
        finalists = ranked().slice(0, skill.threats)
        first(finalists.map(spot => () => {
            const then = after(state, [layOf(spot)].concat(spot.plan.steps)), list = [], goods = income(then, seat)
            then.players[seat].goods = then.players[seat].goods.map((amount, i) => Math.min(storeLimitOf(then, seat), amount + goods[i]))
            const reply = (who, turn, weight, share, depth) => {
                if (turn >= totalTurns(state) || !weight) return
                const later = Math.floor(turn / count) + 1 > state.round
                const view = Object.assign({}, then, {
                    current: who, turn: turn, phase: "legen", placed: null, used: { hold: false, swap: false, fair: false, builds: 0 },
                    round: later ? state.round + 1 : state.round, event: later ? state.nextEvent : state.event, nextEvent: null
                })
                let other = null, ways = null, places = null, most = -1000
                list.push(() => { other = createDesk(view, { skill: skill, style: who === seat ? profile.style : PLAIN, hopes: profile.hopes }, who === seat ? desk.goals.filter(goal => then.works.some(work => work.id === goal.id && work.owner === null)) : []); other.builds = 1; ways = hubOf(other); places = frontier(other.board) })
                for (const number of view.display.concat([view.players[who].hold])) if (number !== null) list.push(() => {
                    const spots = spotsFor(other, number, 0, places)
                    for (let i = 0; i < spots.length; i++) glance(other, spots[i], ways)
                    spots.sort((a, b) => b.rough - a.rough || a.cell - b.cell || a.rot - b.rot)
                    for (let i = 0; i < spots.length && i < depth; i++) {
                        put(other.board, spots[i].cell, number, spots[i].rot)
                        most = Math.max(most, judge(other, spots[i].cell, layGains(other, spots[i].cell, number, who, view.routes), noise).value)
                        take(other.board, spots[i].cell)
                    }
                })
                list.push(() => { if (most > -1000) spot.value += weight * (share + most) })
            }
            reply(seat, state.turn + count, skill.plan, spot.plan.sure - spot.plan.value, 2)
            reply((seat + 1) % count, state.turn + 1, -skill.deny / (count - 1), 0, 1)
            first(list)
        }))
    }
    const decide = () => {
        const best = finalists.length ? sorted(finalists, inOrder)[0] : ranked()[0]
        go(layOf(best))
        finishTurn(best.plan)
    }

    if (state.phase === "bauen" && !desk.builds) tasks.push(() => finishTurn({ steps: [] }))
    else if (state.phase === "bauen") {
        const here = { cell: cellOf(state.placed.x, state.placed.y), value: 0, plan: null }
        tasks.push(() => {
            here.plan = judge(desk, here.cell, NOTHING, noise)
            here.value = here.plan.value
            others.push({ points: here.plan.rich.points, actions: here.plan.rich.steps })
            pairUp(here, [])
        }, () => finishTurn(here.plan))
    } else {
        tasks.push(() => { hub = hubOf(desk); free = frontier(desk.board) })
        for (let at = 0; at < 4; at++) tasks.push(() => study(at))
        tasks.push(consider, pairs, lookAhead, decide)
    }
    return {
        next() { tasks.shift()(); return !tasks.length },
        others() { return sorted(others, (a, b) => b.points - a.points).slice(0, 3).map(one => one.actions) }
    }
}

// any permitted turn, in case something goes wrong while calculating
export function plainTurn(state) {
    const actions = []
    if (state.phase === "ende") return actions
    if (state.phase === "legen") {
        for (const slot of ["merk", 0, 1, 2]) {
            const spots = placements(state, slot)
            if (!spots.length) continue
            actions.push({ type: "legen", slot: slot, rot: spots[0].rots[0], x: spots[0].x, y: spots[0].y })
            break
        }
    }
    actions.push({ type: "ende" })
    return actions
}

// ---- Advice ----

// what advice.mjs needs for its reasoning. others: other checked turns
function helpFor(state, profile, others) {
    const goals = createDesk(state, profile).goals, deskOf = now => createDesk(now, profile, goals.filter(goal => now.works.some(work => work.id === goal.id && work.owner === null)))
    return {
        others: others,
        goalFor(now) {
            const desk = deskOf(now), near = desk.goals.filter(goal => turnsTo(now.players[desk.seat].goods, desk.rates, goal.cost, desk.bank.rates[0]) < 4)
            return near.length ? sorted(near, (a, b) => b.surplus - a.surplus)[0].id : null
        },
        // The same prospects as in judge, separated by origin. now is the position before "ende".
        weigh(now) {
            const desk = deskOf(now), view = survey(desk), none = [0, 0, 0, 0], goods = delivered(desk, now.players[desk.seat].goods, null, null), kinds = kindsIn(desk.counts), soon = Math.min(1, desk.left / 6)
            const later = now.players.map((player, seat) => seat === desk.seat ? Object.assign({}, player, { goods: goods }) : player), saved = goalsWorth(desk, goods, desk.rates, null)
            const worth = {
                supply: 0, area: view.worth, routes: 0, orders: ordersWorth(desk, Object.assign({}, now, { players: later }), view.regions, null, desk.perOrder), stock: stockWorth(desk, goods, none, null) - goalsWorth(desk, goods, none, null), goals: saved,
                village: desk.hopes.village * Math.min(1, desk.left / 3) * Math.min(2, desk.counts.dorf || 0), mills: 0, works: 0, bank: desk.traders ? desk.hopes.trader * soon : 0, rivals: desk.rival, ways: 0
            }
            worth.supply = stockWorth(desk, goods, desk.rates, null) - saved - worth.stock
            for (const work of desk.works) worth.works += workWorth(desk, work.id, work.cell, kinds, view.regions, null)
            const free = frontier(desk.board), reached = {}
            for (const entry of desk.mine) {
                const cell = cellOf(entry.x, entry.y), building = kindOf(entry.building.kind)
                if (building.id === "muehle") worth.mills += millWorth(desk, cell, "muehle")
                if (!building.place && !building.water) continue
                worth.routes += endsWorth(desk, cell, !!building.water)
                for (const water of building.water ? [false, true] : [false]) {
                    findEnds(desk, cell, water)
                    for (const near of free) if (seen[near] === round) reached[near * 2 + (water ? 1 : 0)] = true
                }
            }
            worth.ways = Object.keys(reached).length
            return worth
        }
    }
}

export function createThinker() {
    let order = null, turn = null, actions = [], done = true
    return {
        // profile replaces level and character, only for experiments
        begin(task) {
            order = task
            turn = null
            actions = []
            done = order.state.phase === "ende"
        },
        step(units) {
            const profile = () => order.advice ? { skill: ADVISER, style: PLAIN, hopes: HOPES } : order.profile || profileOf(order.state.players[order.state.current])
            try {
                if (!turn && !done) turn = createTurn(order.state, profile(), createRandom(order.seed), actions, !!order.advice)
                for (let n = 0; n < units && !done; n++) done = turn.next()
            } catch (error) {
                actions = plainTurn(order.state)
                actions.problem = String(error)
                done = true
            }
            const answer = { done: done, actions: done ? actions : [] }
            if (done && order.advice && order.state.phase !== "ende") answer.advice = adviceOf(order.state, actions, helpFor(order.state, profile(), turn ? turn.others() : []))
            return answer
        }
    }
}
